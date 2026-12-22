import { db } from '../db/dexieDb';
import { uid } from './id';

const KEYPAIR_META_KEY = 'kirim.keypair.v1';
const CONFIG_META_KEY = 'kirim.config.v1';
const TOKEN_PREFIX = 'KD1.';
const HKDF_INFO = new TextEncoder().encode('umrah-companion-kirim-v1');

export interface StoredKirimKeypair {
  publicKeyRawB64: string;
  privateKeyJwk: JsonWebKey;
  createdAt: number;
}

export interface KirimConfig {
  pilgrimName: string;
  relayUrl: string;
  inboxId: string;
  readToken: string;
}

export interface KirimPayload {
  v: 1;
  id: string;
  senderName: string;
  duaText: string;
  includeSalam: boolean;
  salamNote?: string;
  submittedAt: number;
}

/* ------------------------------------------------------------------ */
/* Base64url helpers                                                   */
/* ------------------------------------------------------------------ */

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]!);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(str: string): Uint8Array {
  const clean = str.trim().replace(/-/g, '+').replace(/_/g, '/');
  const padded = clean + '='.repeat((4 - (clean.length % 4)) % 4);
  const binary = atob(padded);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

function toArrayBuffer(view: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(view.byteLength);
  copy.set(view);
  return copy.buffer;
}

function getSubtle(): SubtleCrypto {
  if (typeof crypto === 'undefined' || !crypto.subtle) {
    throw new Error('Web Crypto requires a secure context (HTTPS or localhost).');
  }
  return crypto.subtle;
}

/* ------------------------------------------------------------------ */
/* Pilgrim Keypair & Config Persistence (IndexedDB meta)               */
/* ------------------------------------------------------------------ */

export async function getOrCreateKirimKeypair(): Promise<StoredKirimKeypair> {
  const existing = await db.meta.get(KEYPAIR_META_KEY);
  if (existing?.value) {
    try {
      const parsed = JSON.parse(existing.value) as StoredKirimKeypair;
      if (parsed.publicKeyRawB64 && parsed.privateKeyJwk) return parsed;
    } catch {
      // Regenerate below if corrupt
    }
  }

  const subtle = getSubtle();
  const keypair = await subtle.generateKey(
    { name: 'ECDH', namedCurve: 'P-256' },
    true,
    ['deriveBits'],
  );

  const [pubRaw, privJwk] = await Promise.all([
    subtle.exportKey('raw', keypair.publicKey),
    subtle.exportKey('jwk', keypair.privateKey),
  ]);

  const stored: StoredKirimKeypair = {
    publicKeyRawB64: toBase64Url(new Uint8Array(pubRaw)),
    privateKeyJwk: privJwk,
    createdAt: Date.now(),
  };

  await db.meta.put({ key: KEYPAIR_META_KEY, value: JSON.stringify(stored) });
  return stored;
}

export async function loadKirimConfig(): Promise<KirimConfig> {
  const existing = await db.meta.get(CONFIG_META_KEY);
  if (existing?.value) {
    try {
      const parsed = JSON.parse(existing.value) as Partial<KirimConfig>;
      return {
        pilgrimName: typeof parsed.pilgrimName === 'string' ? parsed.pilgrimName : '',
        relayUrl: typeof parsed.relayUrl === 'string' ? parsed.relayUrl : '',
        inboxId: typeof parsed.inboxId === 'string' && parsed.inboxId ? parsed.inboxId : uid(),
        readToken:
          typeof parsed.readToken === 'string' && parsed.readToken
            ? parsed.readToken
            : `${uid()}${uid()}`,
      };
    } catch {
      // Fall through to defaults
    }
  }

  const fresh: KirimConfig = {
    pilgrimName: '',
    relayUrl: '',
    inboxId: uid(),
    readToken: `${uid()}${uid()}`,
  };
  await db.meta.put({ key: CONFIG_META_KEY, value: JSON.stringify(fresh) });
  return fresh;
}

export async function saveKirimConfig(config: KirimConfig): Promise<void> {
  await db.meta.put({ key: CONFIG_META_KEY, value: JSON.stringify(config) });
}

/* ------------------------------------------------------------------ */
/* ECIES End-to-End Encryption (ECDH P-256 + HKDF-SHA-256 + AES-GCM)   */
/* ------------------------------------------------------------------ */

async function deriveAesKey(
  privateKey: CryptoKey,
  otherPublicKey: CryptoKey,
  salt: Uint8Array,
  usage: KeyUsage[],
): Promise<CryptoKey> {
  const subtle = getSubtle();
  const sharedBits = await subtle.deriveBits(
    { name: 'ECDH', public: otherPublicKey },
    privateKey,
    256,
  );
  const hkdfKey = await subtle.importKey('raw', sharedBits, 'HKDF', false, ['deriveKey']);
  return subtle.deriveKey(
    {
      name: 'HKDF',
      hash: 'SHA-256',
      salt: toArrayBuffer(salt),
      info: toArrayBuffer(HKDF_INFO),
    },
    hkdfKey,
    { name: 'AES-GCM', length: 256 },
    false,
    usage,
  );
}

/**
 * Encrypts a friend's Kirim Doa submission using ONLY the pilgrim's public key.
 * Returns an authenticated `KD1.<base64url>` token that ONLY the pilgrim's
 * device can decrypt.
 */
export async function encryptKirimPayload(
  payload: KirimPayload,
  pilgrimPublicKeyRawB64: string,
): Promise<string> {
  const subtle = getSubtle();
  const pilgrimPubBytes = fromBase64Url(pilgrimPublicKeyRawB64);
  const pilgrimPubKey = await subtle.importKey(
    'raw',
    toArrayBuffer(pilgrimPubBytes),
    { name: 'ECDH', namedCurve: 'P-256' },
    false,
    [],
  );

  // Fresh ephemeral keypair per submission for forward secrecy
  const eph = await subtle.generateKey(
    { name: 'ECDH', namedCurve: 'P-256' },
    true,
    ['deriveBits'],
  );
  const ephPubRaw = new Uint8Array(await subtle.exportKey('raw', eph.publicKey));
  if (ephPubRaw.length !== 65) {
    throw new Error('Unexpected P-256 public key length.');
  }

  const aesKey = await deriveAesKey(eph.privateKey, pilgrimPubKey, ephPubRaw, ['encrypt']);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const plaintext = new TextEncoder().encode(JSON.stringify(payload));
  const cipherBuf = await subtle.encrypt(
    { name: 'AES-GCM', iv: toArrayBuffer(iv) },
    aesKey,
    toArrayBuffer(plaintext),
  );
  const cipherBytes = new Uint8Array(cipherBuf);

  // Binary frame: [1B version=1][65B ephPub][12B iv][NB ciphertext+tag]
  const frame = new Uint8Array(1 + 65 + 12 + cipherBytes.length);
  frame[0] = 1;
  frame.set(ephPubRaw, 1);
  frame.set(iv, 66);
  frame.set(cipherBytes, 78);

  return `${TOKEN_PREFIX}${toBase64Url(frame)}`;
}

/**
 * Extracts a `KD1.<base64url>` token from either a raw code or a shared URL.
 */
export function extractKirimToken(input: string): string | null {
  const match = input.match(/KD1\.[A-Za-z0-9_-]+/);
  return match ? match[0] : null;
}

/**
 * Decrypts a `KD1.<base64url>` token using this device's private key.
 * Throws if tampered with or encrypted for a different pilgrim's device.
 */
export async function decryptKirimToken(rawInput: string): Promise<KirimPayload> {
  const token = extractKirimToken(rawInput);
  if (!token || !token.startsWith(TOKEN_PREFIX)) {
    throw new Error('Not a valid encrypted Kirim Doa code.');
  }

  const stored = await getOrCreateKirimKeypair();
  const subtle = getSubtle();
  const frame = fromBase64Url(token.slice(TOKEN_PREFIX.length));
  if (frame.length < 78 + 16 || frame[0] !== 1) {
    throw new Error('Unsupported or corrupted Kirim Doa code.');
  }

  const ephPubRaw = frame.slice(1, 66);
  const iv = frame.slice(66, 78);
  const cipherBytes = frame.slice(78);

  const [privateKey, ephPubKey] = await Promise.all([
    subtle.importKey(
      'jwk',
      stored.privateKeyJwk,
      { name: 'ECDH', namedCurve: 'P-256' },
      false,
      ['deriveBits'],
    ),
    subtle.importKey(
      'raw',
      toArrayBuffer(ephPubRaw),
      { name: 'ECDH', namedCurve: 'P-256' },
      false,
      [],
    ),
  ]);

  const aesKey = await deriveAesKey(privateKey, ephPubKey, ephPubRaw, ['decrypt']);
  const plainBuf = await subtle.decrypt(
    { name: 'AES-GCM', iv: toArrayBuffer(iv) },
    aesKey,
    toArrayBuffer(cipherBytes),
  );

  const parsed = JSON.parse(new TextDecoder().decode(plainBuf)) as Partial<KirimPayload>;
  if (
    parsed.v !== 1 ||
    typeof parsed.id !== 'string' ||
    typeof parsed.senderName !== 'string' ||
    !parsed.senderName.trim()
  ) {
    throw new Error('Decrypted payload is missing required fields.');
  }

  return {
    v: 1,
    id: parsed.id,
    senderName: parsed.senderName.trim(),
    duaText: typeof parsed.duaText === 'string' ? parsed.duaText.trim() : '',
    includeSalam: Boolean(parsed.includeSalam),
    salamNote: typeof parsed.salamNote === 'string' && parsed.salamNote.trim() ? parsed.salamNote.trim() : undefined,
    submittedAt: typeof parsed.submittedAt === 'number' ? parsed.submittedAt : Date.now(),
  };
}

/* ------------------------------------------------------------------ */
/* Link Builders & Parsers                                             */
/* ------------------------------------------------------------------ */

function appBaseOriginPath(): string {
  const base = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '');
  return `${window.location.origin}${base}`;
}

/** Builds the shareable friend link for `/kirim`. */
export function buildShareableKirimUrl(
  publicKeyRawB64: string,
  config: KirimConfig,
  lang: 'en' | 'ms',
): string {
  const hashParams = new URLSearchParams();
  hashParams.set('pk', publicKeyRawB64);
  if (config.pilgrimName.trim()) {
    hashParams.set('to', config.pilgrimName.trim());
  }
  if (config.relayUrl.trim()) {
    const cleanRelay = config.relayUrl.trim().replace(/\/+$/, '');
    hashParams.set('relay', cleanRelay);
    hashParams.set('box', config.inboxId);
  }
  hashParams.set('lang', lang);
  return `${appBaseOriginPath()}/kirim#${hashParams.toString()}`;
}

export interface ParsedKirimInvite {
  publicKeyRawB64: string;
  pilgrimName: string;
  relayUrl: string;
  inboxId: string;
  lang: 'en' | 'ms' | null;
}

/** Parses `#pk=...&to=...&relay=...&box=...` from the `/kirim` URL hash. */
export function parseKirimInviteFromHash(hash: string): ParsedKirimInvite | null {
  const raw = hash.startsWith('#') ? hash.slice(1) : hash;
  const params = new URLSearchParams(raw);
  const pk = params.get('pk')?.trim() ?? '';
  if (!pk) return null;
  const langParam = params.get('lang');
  return {
    publicKeyRawB64: pk,
    pilgrimName: params.get('to')?.trim() ?? '',
    relayUrl: params.get('relay')?.trim().replace(/\/+$/, '') ?? '',
    inboxId: params.get('box')?.trim() ?? '',
    lang: langParam === 'ms' || langParam === 'en' ? langParam : null,
  };
}

/** Builds the encrypted return link that opens directly into the pilgrim's `/duas`. */
export function buildEncryptedReturnUrl(token: string): string {
  return `${appBaseOriginPath()}/duas#kirim=${encodeURIComponent(token)}`;
}

/* ------------------------------------------------------------------ */
/* Saving Decrypted Submission into IndexedDB (Deduplicated)           */
/* ------------------------------------------------------------------ */

export interface KirimImportOutcome {
  senderName: string;
  addedDua: boolean;
  addedSalam: boolean;
  alreadyImported: boolean;
}

export async function importDecryptedKirim(payload: KirimPayload): Promise<KirimImportOutcome> {
  const duaId = `kirim-dua-${payload.id}`;
  const salamId = `kirim-salam-${payload.id}`;

  return db.transaction('rw', db.duas, db.salamRequests, async () => {
    let addedDua = false;
    let addedSalam = false;
    let alreadyImported = false;

    if (payload.duaText.trim()) {
      const existingDua = await db.duas.get(duaId);
      if (existingDua) {
        alreadyImported = true;
      } else {
        const allDuas = await db.duas.toArray();
        const maxSort = allDuas.reduce((max, d) => Math.max(max, d.sortOrder), -1);
        const now = Date.now();
        await db.duas.add({
          id: duaId,
          title: `Doa for ${payload.senderName}`,
          body: payload.duaText.trim(),
          requesterName: payload.senderName,
          category: 'others_requests',
          pinnedLocations: [],
          isCustom: true,
          isCompleted: false,
          sortOrder: maxSort + 1,
          createdAt: payload.submittedAt || now,
          updatedAt: now,
        });
        addedDua = true;
      }
    }

    if (payload.includeSalam) {
      const existingSalam = await db.salamRequests.get(salamId);
      if (existingSalam) {
        if (!addedDua) alreadyImported = true;
      } else {
        await db.salamRequests.add({
          id: salamId,
          senderName: payload.senderName,
          note: payload.salamNote || (payload.duaText.trim() ? undefined : undefined),
          isConveyed: false,
          createdAt: payload.submittedAt || Date.now(),
        });
        addedSalam = true;
      }
    }

    return {
      senderName: payload.senderName,
      addedDua,
      addedSalam,
      alreadyImported,
    };
  });
}

/* ------------------------------------------------------------------ */
/* Optional Write-Only Zero-Knowledge Relay Sync                       */
/* ------------------------------------------------------------------ */

export async function postEncryptedToRelay(
  relayUrl: string,
  inboxId: string,
  token: string,
): Promise<void> {
  const cleanUrl = relayUrl.replace(/\/+$/, '');
  const res = await fetch(`${cleanUrl}/inbox/${encodeURIComponent(inboxId)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token }),
  });
  if (!res.ok) {
    throw new Error(`Relay rejected submission (${res.status}).`);
  }
}

export interface RelaySyncResult {
  importedCount: number;
  skippedCount: number;
  failedCount: number;
}

export async function syncKirimInboxFromRelay(config: KirimConfig): Promise<RelaySyncResult> {
  const cleanUrl = config.relayUrl.trim().replace(/\/+$/, '');
  if (!cleanUrl || !config.inboxId || !config.readToken) {
    throw new Error('Relay URL is not configured.');
  }

  const res = await fetch(`${cleanUrl}/inbox/${encodeURIComponent(config.inboxId)}`, {
    headers: { Authorization: `Bearer ${config.readToken}` },
  });
  if (!res.ok) {
    throw new Error(`Could not fetch inbox (${res.status}).`);
  }

  const data = (await res.json()) as { items?: { id: string; token: string }[] };
  const items = Array.isArray(data.items) ? data.items : [];

  let importedCount = 0;
  let skippedCount = 0;
  let failedCount = 0;

  for (const item of items) {
    try {
      const payload = await decryptKirimToken(item.token);
      const outcome = await importDecryptedKirim(payload);
      if (outcome.addedDua || outcome.addedSalam) importedCount += 1;
      else skippedCount += 1;

      // Remove from relay once safely persisted in IndexedDB
      await fetch(
        `${cleanUrl}/inbox/${encodeURIComponent(config.inboxId)}/${encodeURIComponent(item.id)}`,
        {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${config.readToken}` },
        },
      ).catch(() => undefined);
    } catch {
      failedCount += 1;
    }
  }

  return { importedCount, skippedCount, failedCount };
}
