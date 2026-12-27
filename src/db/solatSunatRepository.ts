import solatSunatSeeds from '../data/solatSunatSeeds.json';
import { db } from './dexieDb';
import { recordSyncTombstone } from '../lib/vaultSync';
import type { SolatSunatItem } from '../types/umrah';

export const SOLAT_SEED_VERSION = '1';
export const SOLAT_SEED_META_KEY = 'solatSunat.seedVersion';

type SolatSunatSeed = Omit<
  SolatSunatItem,
  'isCustom' | 'isCompleted' | 'createdAt' | 'updatedAt'
>;

function asSeeds(raw: unknown): SolatSunatSeed[] {
  return Array.isArray(raw) ? (raw as SolatSunatSeed[]) : [];
}

/**
 * Idempotently seeds verified Mazhab Syafi'i Solat Sunat items into IndexedDB.
 * Never overwrites an existing row with the same id so user edits survive updates.
 */
export async function seedSolatSunat(rawSeeds: unknown = solatSunatSeeds): Promise<void> {
  const seeds = asSeeds(rawSeeds);
  const now = Date.now();

  await db.transaction('rw', db.solatSunat, db.meta, async () => {
    const current = await db.meta.get(SOLAT_SEED_META_KEY);
    if (current?.value === SOLAT_SEED_VERSION) return;

    for (let i = 0; i < seeds.length; i++) {
      const seed = seeds[i];
      if (!seed || typeof seed.id !== 'string' || !seed.id) continue;
      const existing = await db.solatSunat.get(seed.id);
      if (existing) continue;

      const item: SolatSunatItem = {
        ...seed,
        whereFlags: Array.isArray(seed.whereFlags) ? seed.whereFlags : ['anywhere'],
        pinnedStages: Array.isArray(seed.pinnedStages) ? seed.pinnedStages : [],
        sortOrder: typeof seed.sortOrder === 'number' ? seed.sortOrder : i,
        isCustom: false,
        isCompleted: false,
        createdAt: now,
        updatedAt: now,
      };
      await db.solatSunat.add(item);
    }

    await db.meta.put({ key: SOLAT_SEED_META_KEY, value: SOLAT_SEED_VERSION });
  });
}

export async function nextSolatSortOrder(): Promise<number> {
  const last = await db.solatSunat.orderBy('sortOrder').last();
  return (last?.sortOrder ?? -1) + 1;
}

export async function saveSolatSunat(item: SolatSunatItem): Promise<void> {
  await db.solatSunat.put(item);
}

export async function deleteSolatSunat(id: string): Promise<void> {
  await db.solatSunat.delete(id);
  await recordSyncTombstone('solatSunat', id);
}

export async function setSolatCompleted(id: string, isCompleted: boolean): Promise<void> {
  await db.solatSunat.update(id, { isCompleted, updatedAt: Date.now() });
}

export async function resetAllSolatCompletions(): Promise<number> {
  const now = Date.now();
  return db.solatSunat.toCollection().modify((item) => {
    item.isCompleted = false;
    item.updatedAt = now;
  });
}

export async function swapSolatOrder(a: SolatSunatItem, b: SolatSunatItem): Promise<void> {
  const now = Date.now();
  await db.transaction('rw', db.solatSunat, async () => {
    await db.solatSunat.update(a.id, { sortOrder: b.sortOrder, updatedAt: now });
    await db.solatSunat.update(b.id, { sortOrder: a.sortOrder, updatedAt: now });
  });
}
