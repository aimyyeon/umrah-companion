import { db } from '../db/dexieDb';
import { getKirimApiUrl } from './kirimConfig';
import { scheduleVaultSyncPush } from './vaultSync';
import type { SalamRequest, UnifiedDuaItem } from '../types/umrah';

export const KIRIM_PROFILE_META_KEY = 'kirim.profile.v2';

export interface KirimProfile {
  /** Public 16-char write-only inbox ID placed in your shareable link. */
  boxId: string;
  /** Random secret that never leaves your phone; authorizes reading your own inbox. */
  ownerSecret: string;
  /** Optional display name shown to friends (e.g. "Ibu", "Aimi"). */
  pilgrimName: string;
}

export interface KirimInvite {
  boxId: string;
  pilgrimName?: string;
  lang?: 'en' | 'ms';
}

export interface IncomingKirimItem {
  id: string;
  key?: string;
  name: string;
  dua: string;
  includeSalam?: boolean;
  salamNote?: string;
  createdAt?: number;
}

export interface SyncKirimResult {
  imported: number;
  senders: string[];
  configured: boolean;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]!);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function deriveBoxId(ownerSecret: string): Promise<string> {
  const input = new TextEncoder().encode(`kirim-doa-v2:${ownerSecret}`);
  const digest = await crypto.subtle.digest('SHA-256', input);
  return bytesToBase64Url(new Uint8Array(digest)).slice(0, 16);
}

function generateOwnerSecret(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return bytesToBase64Url(bytes);
}

/**
 * Loads (or silently creates on first run) this phone's unique private Kirim Doa profile.
 * Each phone gets a completely different `boxId` and `ownerSecret` automatically.
 */
export async function getOrCreateKirimProfile(): Promise<KirimProfile> {
  const row = await db.meta.get(KIRIM_PROFILE_META_KEY);
  if (row?.value) {
    try {
      const parsed = JSON.parse(row.value) as Partial<KirimProfile>;
      if (
        typeof parsed.boxId === 'string' &&
        parsed.boxId.length >= 12 &&
        typeof parsed.ownerSecret === 'string' &&
        parsed.ownerSecret.length >= 16
      ) {
        return {
          boxId: parsed.boxId,
          ownerSecret: parsed.ownerSecret,
          pilgrimName: typeof parsed.pilgrimName === 'string' ? parsed.pilgrimName : '',
        };
      }
    } catch {
      // Regenerate below if corrupted.
    }
  }

  const ownerSecret = generateOwnerSecret();
  const boxId = await deriveBoxId(ownerSecret);
  const profile: KirimProfile = { boxId, ownerSecret, pilgrimName: '' };
  await db.meta.put({ key: KIRIM_PROFILE_META_KEY, value: JSON.stringify(profile) });
  return profile;
}

export async function updatePilgrimName(pilgrimName: string): Promise<KirimProfile> {
  const current = await getOrCreateKirimProfile();
  const next: KirimProfile = { ...current, pilgrimName: pilgrimName.trim() };
  await db.meta.put({ key: KIRIM_PROFILE_META_KEY, value: JSON.stringify(next) });
  scheduleVaultSyncPush();
  return next;
}

export function buildShareableKirimUrl(profile: KirimProfile, lang?: 'en' | 'ms'): string {
  const basePath = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '');
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const params = new URLSearchParams();
  if (profile.pilgrimName.trim()) {
    params.set('to', profile.pilgrimName.trim());
  }
  if (lang === 'ms') {
    params.set('lang', 'ms');
  }
  const qs = params.toString();
  return `${origin}${basePath}/kirim/${encodeURIComponent(profile.boxId)}${qs ? `?${qs}` : ''}`;
}

function cleanBoxId(raw: string | null | undefined): string {
  if (!raw) return '';
  // Strip trailing slashes or stray punctuation that messaging apps sometimes attach
  const trimmed = decodeURIComponent(raw).trim().replace(/[/?#.,;!)\]]+$/g, '');
  return /^[A-Za-z0-9_-]{12,64}$/.test(trimmed) ? trimmed : '';
}

export function parseKirimInviteFromLocation(
  pathname: string,
  search = '',
  hash = '',
): KirimInvite | null {
  const cleanedSearch = search.replace(/^\?/, '');
  const cleanedHash = hash.replace(/^#/, '');

  const searchParams = new URLSearchParams(cleanedSearch);
  const hashParams = new URLSearchParams(cleanedHash);

  // 1. Primary: path segment /kirim/<boxId> (immune to WhatsApp/app fragment stripping)
  const pathMatch = pathname.match(/\/kirim\/([^/?#]+)/);
  let boxId = cleanBoxId(pathMatch?.[1]);

  // 2. Fallback: ?box=<boxId>
  if (!boxId) {
    boxId = cleanBoxId(searchParams.get('box'));
  }

  // 3. Backward-compatible fallback: #box=<boxId>
  if (!boxId) {
    boxId = cleanBoxId(hashParams.get('box'));
  }

  if (!boxId) return null;

  const pilgrimName =
    searchParams.get('to')?.trim() || hashParams.get('to')?.trim() || undefined;
  const rawLang = searchParams.get('lang') || hashParams.get('lang');
  const lang = rawLang === 'ms' || rawLang === 'en' ? rawLang : undefined;

  return { boxId, pilgrimName, lang };
}

/**
 * Friend-side submission: sends the friend's name & dua to the pilgrim's
 * write-only inbox. Friends can NEVER read any existing duas in the inbox.
 */
export async function submitFriendDua(input: {
  boxId: string;
  name: string;
  dua: string;
  includeSalam: boolean;
  salamNote?: string;
}): Promise<{ id: string }> {
  const apiUrl = getKirimApiUrl();
  if (!apiUrl) {
    throw new Error('NOT_CONFIGURED');
  }

  const res = await fetch(`${apiUrl}/inbox/${encodeURIComponent(input.boxId)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: input.name.trim(),
      dua: input.dua.trim(),
      includeSalam: input.includeSalam,
      salamNote: input.includeSalam ? (input.salamNote?.trim() ?? '') : '',
    }),
  });

  if (!res.ok) {
    let detail = `HTTP ${res.status}`;
    try {
      const data = (await res.json()) as { error?: string };
      if (data?.error) detail = data.error;
    } catch {
      // Ignore parse errors
    }
    throw new Error(detail);
  }

  const data = (await res.json()) as { id?: string };
  return { id: data.id || String(Date.now()) };
}

/**
 * Saves an incoming friend submission into local IndexedDB (deduplicated by ID).
 */
async function saveIncomingItemLocally(
  item: IncomingKirimItem,
): Promise<{ addedDua: boolean; addedSalam: boolean }> {
  const duaId = `kirim-dua-${item.id}`;
  const salamId = `kirim-salam-${item.id}`;
  const now = item.createdAt && Number.isFinite(item.createdAt) ? item.createdAt : Date.now();
  const senderName = item.name.trim();
  const duaBody = item.dua.trim();

  let addedDua = false;
  let addedSalam = false;

  await db.transaction('rw', db.duas, db.salamRequests, async () => {
    const existingDua = await db.duas.get(duaId);
    if (!existingDua && duaBody) {
      const allDuas = await db.duas.toArray();
      let maxSort = -1;
      for (const d of allDuas) {
        if (d.sortOrder > maxSort) maxSort = d.sortOrder;
      }

      const newDua: UnifiedDuaItem = {
        id: duaId,
        title: senderName,
        body: duaBody,
        requesterName: senderName,
        category: 'others_requests',
        pinnedLocations: ['tawaf', 'multazam', 'rawdah'],
        isCustom: true,
        isCompleted: false,
        sortOrder: maxSort + 1,
        createdAt: now,
        updatedAt: now,
      };
      await db.duas.put(newDua);
      addedDua = true;
    }

    if (item.includeSalam) {
      const existingSalam = await db.salamRequests.get(salamId);
      if (!existingSalam) {
        const newSalam: SalamRequest = {
          id: salamId,
          senderName,
          note: item.salamNote?.trim() || undefined,
          isConveyed: false,
          createdAt: now,
        };
        await db.salamRequests.put(newSalam);
        addedSalam = true;
      }
    }
  });

  return { addedDua, addedSalam };
}

let inFlightSync: Promise<SyncKirimResult> | null = null;

/**
 * Pilgrim-side sync: fetches any new duas waiting in THIS phone's private inbox,
 * saves them offline into IndexedDB (`My Duas` + `Salam`), and removes the
 * delivered items from the temporary cloud inbox.
 */
export function syncKirimInbox(): Promise<SyncKirimResult> {
  if (inFlightSync) return inFlightSync;

  inFlightSync = (async (): Promise<SyncKirimResult> => {
    const apiUrl = getKirimApiUrl();
    if (!apiUrl) {
      return { imported: 0, senders: [], configured: false };
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return { imported: 0, senders: [], configured: true };
    }

    const profile = await getOrCreateKirimProfile();
    const res = await fetch(`${apiUrl}/inbox/${encodeURIComponent(profile.boxId)}`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${profile.ownerSecret}`,
      },
      cache: 'no-store',
    });

    if (!res.ok) {
      throw new Error(`Sync failed (HTTP ${res.status})`);
    }

    const data = (await res.json()) as { items?: IncomingKirimItem[] };
    const items = Array.isArray(data?.items) ? data.items : [];
    if (items.length === 0) {
      return { imported: 0, senders: [], configured: true };
    }

    let imported = 0;
    const senders: string[] = [];
    const ackKeys: string[] = [];

    for (const item of items) {
      if (!item || typeof item.id !== 'string' || typeof item.name !== 'string') continue;
      const outcome = await saveIncomingItemLocally(item);
      if (outcome.addedDua || outcome.addedSalam) {
        imported += 1;
        if (!senders.includes(item.name.trim())) {
          senders.push(item.name.trim());
        }
      }
      if (typeof item.key === 'string' && item.key.length > 0) {
        ackKeys.push(item.key);
      }
    }

    // Best-effort cleanup of delivered items from the temporary cloud inbox
    if (ackKeys.length > 0) {
      void fetch(`${apiUrl}/inbox/${encodeURIComponent(profile.boxId)}/ack`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${profile.ownerSecret}`,
        },
        body: JSON.stringify({ keys: ackKeys }),
      }).catch(() => {
        // Safe to ignore; deduplicated by deterministic ID on next sync.
      });
    }

    return { imported, senders, configured: true };
  })().finally(() => {
    inFlightSync = null;
  });

  return inFlightSync;
}
