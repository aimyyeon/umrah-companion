import { db } from '../db/dexieDb';
import { SEED_META_KEY, SEED_VERSION } from '../db/seed';
import { SOLAT_SEED_META_KEY, SOLAT_SEED_VERSION } from '../db/solatSunatRepository';
import { getKirimApiUrl } from './kirimConfig';
import { KIRIM_PROFILE_META_KEY } from './kirimInbox';
import type {
  SalamRequest,
  SolatSunatItem,
  SouvenirItem,
  UnifiedDuaItem,
} from '../types/umrah';

export const VAULT_SYNC_CONFIG_KEY = 'vault.sync.config.v1';
export const VAULT_SYNC_TOMBSTONES_KEY = 'vault.sync.tombstones.v1';

const SYNC_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const SYNC_CODE_LENGTH = 20;
const TOMBSTONE_MAX_AGE_MS = 180 * 24 * 60 * 60 * 1000; // 180 days
const AUTO_PUSH_DEBOUNCE_MS = 2500;

export type SyncCollectionKey = 'duas' | 'salamRequests' | 'solatSunat' | 'souvenirs';

export interface VaultTombstones {
  duas: Record<string, number>;
  salamRequests: Record<string, number>;
  solatSunat: Record<string, number>;
  souvenirs: Record<string, number>;
}

export interface VaultSyncConfig {
  code: string;
  connectedAt: number;
  lastSyncedAt: number | null;
  lastRemoteRevision: string | null;
  lastSyncedHash: string | null;
}

export interface VaultSyncSnapshot {
  format: 'umrah-companion-sync';
  version: 1;
  savedAt: number;
  duas: UnifiedDuaItem[];
  salamRequests: SalamRequest[];
  solatSunat: SolatSunatItem[];
  souvenirs: SouvenirItem[];
  kirimProfileJson?: string;
  tombstones: VaultTombstones;
}

export type VaultSyncErrorCode =
  | 'NOT_CONFIGURED'
  | 'INVALID_CODE'
  | 'ENDPOINT_NOT_DEPLOYED'
  | 'UNAUTHORIZED'
  | 'DECRYPT_FAILED'
  | 'OFFLINE'
  | 'NETWORK';

export class VaultSyncError extends Error {
  readonly code: VaultSyncErrorCode;

  constructor(code: VaultSyncErrorCode, message: string) {
    super(message);
    this.name = 'VaultSyncError';
    this.code = code;
  }
}

export interface VaultSyncResult {
  status: 'disabled' | 'offline' | 'up_to_date' | 'pushed' | 'pulled' | 'merged';
  updatedAt: number | null;
  counts?: {
    duas: number;
    salamRequests: number;
    solatSunat: number;
    souvenirs: number;
  };
}

export interface VaultSyncState {
  connected: boolean;
  code: string | null;
  formattedCode: string | null;
  syncing: boolean;
  lastSyncedAt: number | null;
  lastError: VaultSyncError | null;
}

/* ------------------------------------------------------------------ */
/* Code generation & formatting                                        */
/* ------------------------------------------------------------------ */

export function normalizeSyncCode(raw: string): string {
  return raw.replace(/[\s-]+/g, '').toUpperCase();
}

export function isValidSyncCode(raw: string): boolean {
  const normalized = normalizeSyncCode(raw);
  return /^[A-Z0-9]{12,64}$/.test(normalized);
}

export function formatSyncCode(raw: string): string {
  const normalized = normalizeSyncCode(raw);
  return normalized.replace(/(.{4})(?=.)/g, '$1-');
}

export function generateSyncCode(): string {
  const bytes = new Uint8Array(SYNC_CODE_LENGTH);
  crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < SYNC_CODE_LENGTH; i += 1) {
    out += SYNC_ALPHABET[bytes[i]! % SYNC_ALPHABET.length]!;
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Web Crypto helpers (end-to-end AES-GCM-256)                         */
/* ------------------------------------------------------------------ */

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function bytesToBase64Url(bytes: Uint8Array): string {
  return bytesToBase64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64ToBytes(b64: string): Uint8Array<ArrayBuffer> {
  const binary = atob(b64);
  const buffer = new ArrayBuffer(binary.length);
  const out = new Uint8Array(buffer);
  for (let i = 0; i < binary.length; i += 1) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

async function sha256Bytes(text: string): Promise<Uint8Array<ArrayBuffer>> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return new Uint8Array(digest);
}

export async function deriveSyncCredentials(rawCode: string): Promise<{
  normalizedCode: string;
  authToken: string;
  syncId: string;
  encKey: CryptoKey;
}> {
  const normalizedCode = normalizeSyncCode(rawCode);
  if (!isValidSyncCode(normalizedCode)) {
    throw new VaultSyncError(
      'INVALID_CODE',
      'Sync code must be at least 12 letters or numbers.',
    );
  }

  const authBytes = await sha256Bytes(`umrah-vault-auth-v1:${normalizedCode}`);
  const authToken = bytesToBase64Url(authBytes);
  const syncIdBytes = await sha256Bytes(`umrah-vault-id-v1:${authToken}`);
  const syncId = bytesToBase64Url(syncIdBytes).slice(0, 22);
  const encKeyBytes = await sha256Bytes(`umrah-vault-enc-v1:${normalizedCode}`);
  const encKey = await crypto.subtle.importKey(
    'raw',
    encKeyBytes,
    { name: 'AES-GCM' },
    false,
    ['encrypt', 'decrypt'],
  );

  return { normalizedCode, authToken, syncId, encKey };
}

export async function encryptVaultSnapshot(
  encKey: CryptoKey,
  snapshot: VaultSyncSnapshot,
): Promise<{ v: 1; iv: string; ciphertext: string }> {
  const ivBuffer = new ArrayBuffer(12);
  const iv = new Uint8Array(ivBuffer);
  crypto.getRandomValues(iv);
  const encoded = new TextEncoder().encode(JSON.stringify(snapshot));
  const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, encKey, encoded);
  return {
    v: 1,
    iv: bytesToBase64(iv),
    ciphertext: bytesToBase64(new Uint8Array(encrypted)),
  };
}

export async function decryptVaultSnapshot(
  encKey: CryptoKey,
  ivB64: string,
  ciphertextB64: string,
): Promise<VaultSyncSnapshot> {
  try {
    const iv = base64ToBytes(ivB64);
    const ciphertext = base64ToBytes(ciphertextB64);
    const decrypted = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, encKey, ciphertext);
    const parsed = JSON.parse(new TextDecoder().decode(decrypted)) as Partial<VaultSyncSnapshot>;
    if (
      !parsed ||
      parsed.format !== 'umrah-companion-sync' ||
      parsed.version !== 1 ||
      !Array.isArray(parsed.duas) ||
      !Array.isArray(parsed.salamRequests)
    ) {
      throw new Error('Malformed sync snapshot');
    }
    return {
      format: 'umrah-companion-sync',
      version: 1,
      savedAt: typeof parsed.savedAt === 'number' ? parsed.savedAt : Date.now(),
      duas: parsed.duas,
      salamRequests: parsed.salamRequests,
      solatSunat: Array.isArray(parsed.solatSunat) ? parsed.solatSunat : [],
      souvenirs: Array.isArray(parsed.souvenirs) ? parsed.souvenirs : [],
      ...(typeof parsed.kirimProfileJson === 'string' && parsed.kirimProfileJson
        ? { kirimProfileJson: parsed.kirimProfileJson }
        : {}),
      tombstones: normalizeTombstones(parsed.tombstones),
    };
  } catch (error) {
    if (error instanceof VaultSyncError) throw error;
    throw new VaultSyncError(
      'DECRYPT_FAILED',
      'Could not decrypt synced vault. Please verify your sync code.',
    );
  }
}

/* ------------------------------------------------------------------ */
/* Tombstones & local config                                           */
/* ------------------------------------------------------------------ */

export function emptyTombstones(): VaultTombstones {
  return {
    duas: {},
    salamRequests: {},
    solatSunat: {},
    souvenirs: {},
  };
}

function pruneMap(
  raw: unknown,
  cutoff: number,
): Record<string, number> {
  const out: Record<string, number> = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof value === 'number' && Number.isFinite(value) && value >= cutoff) {
      out[key] = value;
    }
  }
  return out;
}

export function normalizeTombstones(raw: unknown, now = Date.now()): VaultTombstones {
  const cutoff = now - TOMBSTONE_MAX_AGE_MS;
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return emptyTombstones();
  const obj = raw as Partial<Record<SyncCollectionKey, unknown>>;
  return {
    duas: pruneMap(obj.duas, cutoff),
    salamRequests: pruneMap(obj.salamRequests, cutoff),
    solatSunat: pruneMap(obj.solatSunat, cutoff),
    souvenirs: pruneMap(obj.souvenirs, cutoff),
  };
}

export async function loadTombstones(): Promise<VaultTombstones> {
  const row = await db.meta.get(VAULT_SYNC_TOMBSTONES_KEY);
  if (!row?.value) return emptyTombstones();
  try {
    return normalizeTombstones(JSON.parse(row.value));
  } catch {
    return emptyTombstones();
  }
}

export async function recordSyncTombstone(
  collection: SyncCollectionKey,
  id: string,
  deletedAt = Date.now(),
): Promise<void> {
  if (!id || isApplyingRemoteSync) return;
  try {
    await db.transaction('rw', db.meta, async () => {
      const current = await loadTombstones();
      current[collection][id] = Math.max(current[collection][id] ?? 0, deletedAt);
      await db.meta.put({
        key: VAULT_SYNC_TOMBSTONES_KEY,
        value: JSON.stringify(current),
      });
    });
  } catch {
    // Never fail a local delete because of tombstone bookkeeping.
  }
}

export async function getVaultSyncConfig(): Promise<VaultSyncConfig | null> {
  const row = await db.meta.get(VAULT_SYNC_CONFIG_KEY);
  if (!row?.value) return null;
  try {
    const parsed = JSON.parse(row.value) as Partial<VaultSyncConfig>;
    if (typeof parsed.code !== 'string' || !isValidSyncCode(parsed.code)) return null;
    return {
      code: normalizeSyncCode(parsed.code),
      connectedAt: typeof parsed.connectedAt === 'number' ? parsed.connectedAt : Date.now(),
      lastSyncedAt: typeof parsed.lastSyncedAt === 'number' ? parsed.lastSyncedAt : null,
      lastRemoteRevision:
        typeof parsed.lastRemoteRevision === 'string' ? parsed.lastRemoteRevision : null,
      lastSyncedHash: typeof parsed.lastSyncedHash === 'string' ? parsed.lastSyncedHash : null,
    };
  } catch {
    return null;
  }
}

async function saveVaultSyncConfig(config: VaultSyncConfig): Promise<void> {
  await db.meta.put({ key: VAULT_SYNC_CONFIG_KEY, value: JSON.stringify(config) });
}

/* ------------------------------------------------------------------ */
/* Snapshot building, canonical hashing, and smart merge               */
/* ------------------------------------------------------------------ */

export async function readLocalSnapshot(): Promise<VaultSyncSnapshot> {
  const [duas, salamRequests, solatSunat, souvenirs, profileRow, tombstones] = await Promise.all([
    db.duas.orderBy('sortOrder').toArray(),
    db.salamRequests.orderBy('createdAt').toArray(),
    db.solatSunat.orderBy('sortOrder').toArray(),
    db.souvenirs.orderBy('createdAt').toArray(),
    db.meta.get(KIRIM_PROFILE_META_KEY),
    loadTombstones(),
  ]);

  return {
    format: 'umrah-companion-sync',
    version: 1,
    savedAt: Date.now(),
    duas,
    salamRequests,
    solatSunat,
    souvenirs,
    ...(profileRow?.value ? { kirimProfileJson: profileRow.value } : {}),
    tombstones,
  };
}

function sortById<T extends { id: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => a.id.localeCompare(b.id));
}

function sortRecord(record: Record<string, number>): Record<string, number> {
  const out: Record<string, number> = {};
  for (const key of Object.keys(record).sort()) {
    out[key] = record[key]!;
  }
  return out;
}

export async function computeSnapshotHash(snapshot: VaultSyncSnapshot): Promise<string> {
  const canonical = {
    duas: sortById(snapshot.duas),
    salamRequests: sortById(snapshot.salamRequests),
    solatSunat: sortById(snapshot.solatSunat),
    souvenirs: sortById(snapshot.souvenirs),
    kirimProfileJson: snapshot.kirimProfileJson ?? null,
    tombstones: {
      duas: sortRecord(snapshot.tombstones.duas),
      salamRequests: sortRecord(snapshot.tombstones.salamRequests),
      solatSunat: sortRecord(snapshot.tombstones.solatSunat),
      souvenirs: sortRecord(snapshot.tombstones.souvenirs),
    },
  };
  const hashBytes = await sha256Bytes(JSON.stringify(canonical));
  return bytesToBase64Url(hashBytes);
}

function isUntouchedSeededDua(dua: UnifiedDuaItem): boolean {
  if (dua.isCustom) return false;
  if (dua.isCompleted) return false;
  if (dua.personalNotes && dua.personalNotes.trim().length > 0) return false;
  if (dua.originalArabicBackup && dua.arabic !== dua.originalArabicBackup) return false;
  return true;
}

function isUntouchedSeededSolat(solat: SolatSunatItem): boolean {
  return !solat.isCustom && !solat.isCompleted;
}

export function hasLocalUserData(snapshot: VaultSyncSnapshot): boolean {
  if (snapshot.duas.some((d) => d.isCustom || !isUntouchedSeededDua(d))) return true;
  if (snapshot.salamRequests.length > 0) return true;
  if (snapshot.souvenirs.length > 0) return true;
  if (snapshot.solatSunat.some((s) => s.isCustom || !isUntouchedSeededSolat(s))) return true;
  return false;
}

function mergeTombstoneMaps(
  a: Record<string, number>,
  b: Record<string, number>,
  cutoff: number,
): Record<string, number> {
  const merged: Record<string, number> = {};
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const key of keys) {
    const ts = Math.max(a[key] ?? 0, b[key] ?? 0);
    if (ts >= cutoff) merged[key] = ts;
  }
  return merged;
}

function mergeCollection<T extends { id: string }>(
  localItems: T[],
  remoteItems: T[],
  tombstones: Record<string, number>,
  getUpdatedAt: (item: T) => number,
  pickConflict: (localItem: T, remoteItem: T) => T,
): T[] {
  const localMap = new Map<string, T>();
  const remoteMap = new Map<string, T>();
  for (const item of localItems) localMap.set(item.id, item);
  for (const item of remoteItems) remoteMap.set(item.id, item);

  const ids = new Set<string>([...localMap.keys(), ...remoteMap.keys()]);
  const result: T[] = [];

  for (const id of ids) {
    const deletedAt = tombstones[id] ?? 0;
    const rawLocal = localMap.get(id);
    const rawRemote = remoteMap.get(id);

    const localAlive = rawLocal && getUpdatedAt(rawLocal) >= deletedAt ? rawLocal : undefined;
    const remoteAlive = rawRemote && getUpdatedAt(rawRemote) >= deletedAt ? rawRemote : undefined;

    if (localAlive && remoteAlive) {
      result.push(pickConflict(localAlive, remoteAlive));
    } else if (localAlive) {
      result.push(localAlive);
    } else if (remoteAlive) {
      result.push(remoteAlive);
    }
  }

  return result;
}

function pickKirimProfileJson(
  localJson: string | undefined,
  remoteJson: string | undefined,
  preferRemote: boolean,
  localSavedAt: number,
  remoteSavedAt: number,
): string | undefined {
  if (!localJson) return remoteJson;
  if (!remoteJson) return localJson;
  if (localJson === remoteJson) return localJson;
  if (preferRemote) return remoteJson;

  try {
    const localObj = JSON.parse(localJson) as { boxId?: string; pilgrimName?: string };
    const remoteObj = JSON.parse(remoteJson) as { boxId?: string; pilgrimName?: string };
    // Same inbox identity: keep whichever was saved more recently (e.g. updated pilgrimName).
    if (localObj.boxId && localObj.boxId === remoteObj.boxId) {
      return remoteSavedAt >= localSavedAt ? remoteJson : localJson;
    }
  } catch {
    // Fallback below.
  }

  // Different inbox identities: converge onto remote so linked devices share one inbox.
  return remoteJson;
}

export function mergeVaultSnapshots(
  local: VaultSyncSnapshot,
  remote: VaultSyncSnapshot,
  options: { preferRemoteOnFreshLocal?: boolean; preferRemoteKirim?: boolean } = {},
): VaultSyncSnapshot {
  const now = Date.now();
  const cutoff = now - TOMBSTONE_MAX_AGE_MS;

  // Fresh Home Screen app (no user-created data yet): adopt remote cleanly so newly-seeded
  // ritual timestamps on the fresh device never overwrite Safari's data.
  if (options.preferRemoteOnFreshLocal && !hasLocalUserData(local)) {
    return {
      ...remote,
      tombstones: normalizeTombstones(remote.tombstones, now),
    };
  }

  const tombstones: VaultTombstones = {
    duas: mergeTombstoneMaps(local.tombstones.duas, remote.tombstones.duas, cutoff),
    salamRequests: mergeTombstoneMaps(
      local.tombstones.salamRequests,
      remote.tombstones.salamRequests,
      cutoff,
    ),
    solatSunat: mergeTombstoneMaps(
      local.tombstones.solatSunat,
      remote.tombstones.solatSunat,
      cutoff,
    ),
    souvenirs: mergeTombstoneMaps(local.tombstones.souvenirs, remote.tombstones.souvenirs, cutoff),
  };

  const duas = mergeCollection(
    local.duas,
    remote.duas,
    tombstones.duas,
    (d) => d.updatedAt || d.createdAt || 0,
    (l, r) => {
      const lUntouched = isUntouchedSeededDua(l);
      const rUntouched = isUntouchedSeededDua(r);
      if (lUntouched && !rUntouched) return r;
      if (!lUntouched && rUntouched) return l;
      return (l.updatedAt || 0) > (r.updatedAt || 0) ? l : r;
    },
  ).sort((a, b) => a.sortOrder - b.sortOrder || a.createdAt - b.createdAt);

  const salamRequests = mergeCollection(
    local.salamRequests,
    remote.salamRequests,
    tombstones.salamRequests,
    (s) => s.updatedAt ?? s.createdAt ?? 0,
    (l, r) => {
      const lt = l.updatedAt ?? l.createdAt ?? 0;
      const rt = r.updatedAt ?? r.createdAt ?? 0;
      if (lt !== rt) return lt > rt ? l : r;
      return l.isConveyed && !r.isConveyed ? l : r;
    },
  ).sort((a, b) => a.createdAt - b.createdAt);

  const solatSunat = mergeCollection(
    local.solatSunat,
    remote.solatSunat,
    tombstones.solatSunat,
    (s) => s.updatedAt || s.createdAt || 0,
    (l, r) => {
      const lUntouched = isUntouchedSeededSolat(l);
      const rUntouched = isUntouchedSeededSolat(r);
      if (lUntouched && !rUntouched) return r;
      if (!lUntouched && rUntouched) return l;
      return (l.updatedAt || 0) > (r.updatedAt || 0) ? l : r;
    },
  ).sort((a, b) => a.sortOrder - b.sortOrder || a.createdAt - b.createdAt);

  const souvenirs = mergeCollection(
    local.souvenirs,
    remote.souvenirs,
    tombstones.souvenirs,
    (s) => s.updatedAt || s.createdAt || 0,
    (l, r) => ((l.updatedAt || 0) > (r.updatedAt || 0) ? l : r),
  ).sort((a, b) => a.createdAt - b.createdAt);

  const kirimProfileJson = pickKirimProfileJson(
    local.kirimProfileJson,
    remote.kirimProfileJson,
    Boolean(options.preferRemoteKirim),
    local.savedAt,
    remote.savedAt,
  );

  return {
    format: 'umrah-companion-sync',
    version: 1,
    savedAt: Math.max(local.savedAt, remote.savedAt, now),
    duas,
    salamRequests,
    solatSunat,
    souvenirs,
    ...(kirimProfileJson ? { kirimProfileJson } : {}),
    tombstones,
  };
}

let isApplyingRemoteSync = false;

async function applySnapshotLocally(snapshot: VaultSyncSnapshot): Promise<void> {
  isApplyingRemoteSync = true;
  try {
    await db.transaction(
      'rw',
      [db.duas, db.salamRequests, db.solatSunat, db.souvenirs, db.meta],
      async () => {
        await db.duas.clear();
        if (snapshot.duas.length > 0) await db.duas.bulkAdd(snapshot.duas);

        await db.salamRequests.clear();
        if (snapshot.salamRequests.length > 0) await db.salamRequests.bulkAdd(snapshot.salamRequests);

        await db.solatSunat.clear();
        if (snapshot.solatSunat.length > 0) await db.solatSunat.bulkAdd(snapshot.solatSunat);

        await db.souvenirs.clear();
        if (snapshot.souvenirs.length > 0) await db.souvenirs.bulkAdd(snapshot.souvenirs);

        if (snapshot.kirimProfileJson) {
          await db.meta.put({ key: KIRIM_PROFILE_META_KEY, value: snapshot.kirimProfileJson });
        }

        await db.meta.put({
          key: VAULT_SYNC_TOMBSTONES_KEY,
          value: JSON.stringify(normalizeTombstones(snapshot.tombstones)),
        });

        await db.meta.put({ key: SEED_META_KEY, value: SEED_VERSION });
        await db.meta.put({ key: SOLAT_SEED_META_KEY, value: SOLAT_SEED_VERSION });
      },
    );
  } finally {
    isApplyingRemoteSync = false;
  }
}

/* ------------------------------------------------------------------ */
/* Remote Worker API calls                                             */
/* ------------------------------------------------------------------ */

interface RemoteSyncGetResponse {
  ok: boolean;
  exists: boolean;
  v?: number;
  iv?: string;
  ciphertext?: string;
  updatedAt?: number;
  revision?: string;
}

interface RemoteSyncPutResponse {
  ok: boolean;
  updatedAt: number;
  revision: string;
}

function getSyncApiUrl(): string {
  const apiUrl = getKirimApiUrl();
  if (!apiUrl) {
    throw new VaultSyncError('NOT_CONFIGURED', 'Cloud sync service is not configured.');
  }
  return apiUrl;
}

async function fetchRemoteEncrypted(
  syncId: string,
  authToken: string,
): Promise<RemoteSyncGetResponse> {
  const apiUrl = getSyncApiUrl();
  let res: Response;
  try {
    res = await fetch(`${apiUrl}/sync/${encodeURIComponent(syncId)}`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${authToken}`,
      },
      cache: 'no-store',
    });
  } catch {
    throw new VaultSyncError(
      'NETWORK',
      'Could not reach the sync server. Check your internet connection or Worker deployment.',
    );
  }

  if (res.status === 404) {
    throw new VaultSyncError(
      'ENDPOINT_NOT_DEPLOYED',
      'Cloud sync is not yet enabled on your Cloudflare Worker. Update the Worker with the latest relay/worker.js first.',
    );
  }
  if (res.status === 403) {
    throw new VaultSyncError('UNAUTHORIZED', 'Sync authorization failed for this code.');
  }
  if (!res.ok) {
    throw new VaultSyncError('NETWORK', `Sync server error (HTTP ${res.status}).`);
  }

  return (await res.json()) as RemoteSyncGetResponse;
}

async function pushRemoteEncrypted(
  syncId: string,
  authToken: string,
  payload: { v: 1; iv: string; ciphertext: string },
): Promise<RemoteSyncPutResponse> {
  const apiUrl = getSyncApiUrl();
  let res: Response;
  try {
    res = await fetch(`${apiUrl}/sync/${encodeURIComponent(syncId)}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new VaultSyncError(
      'NETWORK',
      'Could not reach the sync server. Check your internet connection or Worker deployment.',
    );
  }

  if (res.status === 404 || res.status === 405) {
    throw new VaultSyncError(
      'ENDPOINT_NOT_DEPLOYED',
      'Cloud sync is not yet enabled on your Cloudflare Worker. Update the Worker with the latest relay/worker.js first.',
    );
  }
  if (res.status === 403) {
    throw new VaultSyncError('UNAUTHORIZED', 'Sync authorization failed for this code.');
  }
  if (!res.ok) {
    throw new VaultSyncError('NETWORK', `Sync upload failed (HTTP ${res.status}).`);
  }

  return (await res.json()) as RemoteSyncPutResponse;
}

/* ------------------------------------------------------------------ */
/* Live state subscribers & debounced auto-sync                        */
/* ------------------------------------------------------------------ */

type StateListener = (state: VaultSyncState) => void;
const listeners = new Set<StateListener>();

let currentState: VaultSyncState = {
  connected: false,
  code: null,
  formattedCode: null,
  syncing: false,
  lastSyncedAt: null,
  lastError: null,
};

function emitState(patch: Partial<VaultSyncState>): void {
  currentState = { ...currentState, ...patch };
  for (const listener of listeners) {
    listener(currentState);
  }
}

export function getVaultSyncState(): VaultSyncState {
  return currentState;
}

export function subscribeVaultSyncState(listener: StateListener): () => void {
  listeners.add(listener);
  listener(currentState);
  void refreshVaultSyncState();
  return () => {
    listeners.delete(listener);
  };
}

export async function refreshVaultSyncState(): Promise<VaultSyncState> {
  const config = await getVaultSyncConfig();
  if (!config) {
    emitState({
      connected: false,
      code: null,
      formattedCode: null,
      lastSyncedAt: null,
    });
  } else {
    emitState({
      connected: true,
      code: config.code,
      formattedCode: formatSyncCode(config.code),
      lastSyncedAt: config.lastSyncedAt,
    });
  }
  return currentState;
}

/* ------------------------------------------------------------------ */
/* High-level actions: Enable, Connect, Disconnect, Sync Now           */
/* ------------------------------------------------------------------ */

let inFlightSync: Promise<VaultSyncResult> | null = null;
let pendingResync = false;
let debounceTimer: number | null = null;
let hooksInstalled = false;

/**
 * Enables Private Encrypted Sync on this device with a brand-new random Sync Code
 * and immediately uploads this device's current vault.
 */
export async function enableNewVaultSync(): Promise<{
  code: string;
  formattedCode: string;
  result: VaultSyncResult;
}> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new VaultSyncError('OFFLINE', 'Connect to the internet to enable sync.');
  }

  const code = generateSyncCode();
  const { authToken, syncId, encKey } = await deriveSyncCredentials(code);

  emitState({ syncing: true, lastError: null });
  try {
    const localSnapshot = await readLocalSnapshot();
    const localHash = await computeSnapshotHash(localSnapshot);
    const encrypted = await encryptVaultSnapshot(encKey, localSnapshot);
    const putRes = await pushRemoteEncrypted(syncId, authToken, encrypted);

    const config: VaultSyncConfig = {
      code,
      connectedAt: Date.now(),
      lastSyncedAt: putRes.updatedAt,
      lastRemoteRevision: putRes.revision,
      lastSyncedHash: localHash,
    };
    await saveVaultSyncConfig(config);

    emitState({
      connected: true,
      code,
      formattedCode: formatSyncCode(code),
      syncing: false,
      lastSyncedAt: putRes.updatedAt,
      lastError: null,
    });

    return {
      code,
      formattedCode: formatSyncCode(code),
      result: {
        status: 'pushed',
        updatedAt: putRes.updatedAt,
        counts: {
          duas: localSnapshot.duas.length,
          salamRequests: localSnapshot.salamRequests.length,
          solatSunat: localSnapshot.solatSunat.length,
          souvenirs: localSnapshot.souvenirs.length,
        },
      },
    };
  } catch (error) {
    const syncErr =
      error instanceof VaultSyncError
        ? error
        : new VaultSyncError('NETWORK', 'Could not enable sync right now.');
    emitState({ syncing: false, lastError: syncErr });
    throw syncErr;
  }
}

/**
 * Connects this device (e.g. a freshly added iOS Home Screen app) to an existing
 * Sync Code from another browser/device, pulling & merging all synced data.
 */
export async function connectWithSyncCode(rawCode: string): Promise<VaultSyncResult> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new VaultSyncError('OFFLINE', 'Connect to the internet to link your sync code.');
  }

  const { normalizedCode, authToken, syncId, encKey } = await deriveSyncCredentials(rawCode);

  emitState({ syncing: true, lastError: null });
  try {
    const remoteRes = await fetchRemoteEncrypted(syncId, authToken);
    const localSnapshot = await readLocalSnapshot();
    const localHash = await computeSnapshotHash(localSnapshot);

    if (!remoteRes.exists || !remoteRes.iv || !remoteRes.ciphertext) {
      // No cloud snapshot exists for this code yet — upload local vault so this code is initialized.
      const encrypted = await encryptVaultSnapshot(encKey, localSnapshot);
      const putRes = await pushRemoteEncrypted(syncId, authToken, encrypted);
      await saveVaultSyncConfig({
        code: normalizedCode,
        connectedAt: Date.now(),
        lastSyncedAt: putRes.updatedAt,
        lastRemoteRevision: putRes.revision,
        lastSyncedHash: localHash,
      });
      emitState({
        connected: true,
        code: normalizedCode,
        formattedCode: formatSyncCode(normalizedCode),
        syncing: false,
        lastSyncedAt: putRes.updatedAt,
        lastError: null,
      });
      return {
        status: 'pushed',
        updatedAt: putRes.updatedAt,
        counts: {
          duas: localSnapshot.duas.length,
          salamRequests: localSnapshot.salamRequests.length,
          solatSunat: localSnapshot.solatSunat.length,
          souvenirs: localSnapshot.souvenirs.length,
        },
      };
    }

    const remoteSnapshot = await decryptVaultSnapshot(encKey, remoteRes.iv, remoteRes.ciphertext);
    const remoteHash = await computeSnapshotHash(remoteSnapshot);

    const merged = mergeVaultSnapshots(localSnapshot, remoteSnapshot, {
      preferRemoteOnFreshLocal: true,
      preferRemoteKirim: true,
    });
    const mergedHash = await computeSnapshotHash(merged);

    if (mergedHash !== localHash) {
      await applySnapshotLocally(merged);
    }

    let finalRevision = remoteRes.revision ?? null;
    let finalUpdatedAt = remoteRes.updatedAt ?? Date.now();
    let status: VaultSyncResult['status'] = 'pulled';

    if (mergedHash !== remoteHash) {
      const encrypted = await encryptVaultSnapshot(encKey, merged);
      const putRes = await pushRemoteEncrypted(syncId, authToken, encrypted);
      finalRevision = putRes.revision;
      finalUpdatedAt = putRes.updatedAt;
      status = 'merged';
    }

    await saveVaultSyncConfig({
      code: normalizedCode,
      connectedAt: Date.now(),
      lastSyncedAt: finalUpdatedAt,
      lastRemoteRevision: finalRevision,
      lastSyncedHash: mergedHash,
    });

    emitState({
      connected: true,
      code: normalizedCode,
      formattedCode: formatSyncCode(normalizedCode),
      syncing: false,
      lastSyncedAt: finalUpdatedAt,
      lastError: null,
    });

    return {
      status,
      updatedAt: finalUpdatedAt,
      counts: {
        duas: merged.duas.length,
        salamRequests: merged.salamRequests.length,
        solatSunat: merged.solatSunat.length,
        souvenirs: merged.souvenirs.length,
      },
    };
  } catch (error) {
    const syncErr =
      error instanceof VaultSyncError
        ? error
        : new VaultSyncError('NETWORK', 'Could not connect with that sync code.');
    emitState({ syncing: false, lastError: syncErr });
    throw syncErr;
  }
}

/**
 * Disconnects this device from cloud sync without deleting any local data.
 */
export async function disconnectVaultSync(): Promise<void> {
  if (debounceTimer !== null) {
    window.clearTimeout(debounceTimer);
    debounceTimer = null;
  }
  await db.meta.delete(VAULT_SYNC_CONFIG_KEY);
  emitState({
    connected: false,
    code: null,
    formattedCode: null,
    syncing: false,
    lastSyncedAt: null,
    lastError: null,
  });
}

/**
 * Runs a full two-way sync cycle (pull if remote changed, merge safely, push only if local differs).
 */
export function syncVaultNow(options: { silent?: boolean } = {}): Promise<VaultSyncResult> {
  if (inFlightSync) {
    pendingResync = true;
    return inFlightSync;
  }

  inFlightSync = (async (): Promise<VaultSyncResult> => {
    const config = await getVaultSyncConfig();
    if (!config) {
      return { status: 'disabled', updatedAt: null };
    }

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return { status: 'offline', updatedAt: config.lastSyncedAt };
    }

    emitState({
      connected: true,
      code: config.code,
      formattedCode: formatSyncCode(config.code),
      syncing: true,
      ...(options.silent ? {} : { lastError: null }),
    });

    try {
      const { authToken, syncId, encKey } = await deriveSyncCredentials(config.code);
      const [remoteRes, localSnapshot] = await Promise.all([
        fetchRemoteEncrypted(syncId, authToken),
        readLocalSnapshot(),
      ]);
      const localHash = await computeSnapshotHash(localSnapshot);

      // Case 1: Remote doesn't exist yet -> push local.
      if (!remoteRes.exists || !remoteRes.iv || !remoteRes.ciphertext) {
        const encrypted = await encryptVaultSnapshot(encKey, localSnapshot);
        const putRes = await pushRemoteEncrypted(syncId, authToken, encrypted);
        await saveVaultSyncConfig({
          ...config,
          lastSyncedAt: putRes.updatedAt,
          lastRemoteRevision: putRes.revision,
          lastSyncedHash: localHash,
        });
        emitState({ syncing: false, lastSyncedAt: putRes.updatedAt, lastError: null });
        return { status: 'pushed', updatedAt: putRes.updatedAt };
      }

      const remoteUnchanged =
        Boolean(config.lastRemoteRevision) && remoteRes.revision === config.lastRemoteRevision;
      const localUnchanged = Boolean(config.lastSyncedHash) && localHash === config.lastSyncedHash;

      // Case 2: Neither side changed -> 0 writes, 0 decrypts!
      if (remoteUnchanged && localUnchanged) {
        emitState({
          syncing: false,
          lastSyncedAt: config.lastSyncedAt ?? remoteRes.updatedAt ?? Date.now(),
          lastError: null,
        });
        return {
          status: 'up_to_date',
          updatedAt: config.lastSyncedAt ?? remoteRes.updatedAt ?? null,
        };
      }

      // Case 3: Only local changed -> push local directly.
      if (remoteUnchanged && !localUnchanged) {
        const encrypted = await encryptVaultSnapshot(encKey, localSnapshot);
        const putRes = await pushRemoteEncrypted(syncId, authToken, encrypted);
        await saveVaultSyncConfig({
          ...config,
          lastSyncedAt: putRes.updatedAt,
          lastRemoteRevision: putRes.revision,
          lastSyncedHash: localHash,
        });
        emitState({ syncing: false, lastSyncedAt: putRes.updatedAt, lastError: null });
        return { status: 'pushed', updatedAt: putRes.updatedAt };
      }

      // Case 4: Remote changed (and local may or may not have changed) -> decrypt & merge.
      const remoteSnapshot = await decryptVaultSnapshot(encKey, remoteRes.iv, remoteRes.ciphertext);
      const remoteHash = await computeSnapshotHash(remoteSnapshot);

      const merged = localUnchanged
        ? remoteSnapshot
        : mergeVaultSnapshots(localSnapshot, remoteSnapshot);
      const mergedHash = localUnchanged ? remoteHash : await computeSnapshotHash(merged);

      if (mergedHash !== localHash) {
        await applySnapshotLocally(merged);
      }

      let finalRevision = remoteRes.revision ?? null;
      let finalUpdatedAt = remoteRes.updatedAt ?? Date.now();
      let status: VaultSyncResult['status'] = 'pulled';

      if (mergedHash !== remoteHash) {
        const encrypted = await encryptVaultSnapshot(encKey, merged);
        const putRes = await pushRemoteEncrypted(syncId, authToken, encrypted);
        finalRevision = putRes.revision;
        finalUpdatedAt = putRes.updatedAt;
        status = 'merged';
      }

      await saveVaultSyncConfig({
        ...config,
        lastSyncedAt: finalUpdatedAt,
        lastRemoteRevision: finalRevision,
        lastSyncedHash: mergedHash,
      });

      emitState({ syncing: false, lastSyncedAt: finalUpdatedAt, lastError: null });
      return {
        status,
        updatedAt: finalUpdatedAt,
        counts: {
          duas: merged.duas.length,
          salamRequests: merged.salamRequests.length,
          solatSunat: merged.solatSunat.length,
          souvenirs: merged.souvenirs.length,
        },
      };
    } catch (error) {
      const syncErr =
        error instanceof VaultSyncError
          ? error
          : new VaultSyncError('NETWORK', 'Sync failed. Will retry when online.');
      emitState({ syncing: false, lastError: syncErr });
      if (!options.silent) throw syncErr;
      return { status: 'offline', updatedAt: config.lastSyncedAt };
    }
  })().finally(() => {
    inFlightSync = null;
    if (pendingResync) {
      pendingResync = false;
      scheduleVaultSyncPush();
    }
  });

  return inFlightSync;
}

/**
 * Schedules a debounced background sync push after a local IndexedDB edit.
 * Safe to call synchronously inside Dexie hooks (performs zero DB calls inline).
 */
export function scheduleVaultSyncPush(): void {
  if (isApplyingRemoteSync || typeof window === 'undefined') return;
  if (debounceTimer !== null) {
    window.clearTimeout(debounceTimer);
  }
  debounceTimer = window.setTimeout(() => {
    debounceTimer = null;
    void syncVaultNow({ silent: true });
  }, AUTO_PUSH_DEBOUNCE_MS);
}

/**
 * Attaches lightweight Dexie hooks once so any local edit (duas, salam, solat sunat,
 * souvenirs) automatically triggers a debounced sync push when cloud sync is enabled.
 */
export function installVaultSyncHooks(): void {
  if (hooksInstalled) return;
  hooksInstalled = true;

  const tables = [db.duas, db.salamRequests, db.solatSunat, db.souvenirs] as const;
  for (const table of tables) {
    table.hook('creating', () => {
      if (!isApplyingRemoteSync) scheduleVaultSyncPush();
    });
    table.hook('updating', () => {
      if (!isApplyingRemoteSync) scheduleVaultSyncPush();
    });
    table.hook('deleting', () => {
      if (!isApplyingRemoteSync) scheduleVaultSyncPush();
    });
  }
}
