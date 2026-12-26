import { db } from './dexieDb';
import type { UnifiedDuaItem } from '../types/umrah';

/** Bump when vetted entries or metadata are added to verifiedDuas.json. */
export const SEED_VERSION = '3';

export const SEED_META_KEY = 'verifiedDuas.seedVersion';

/**
 * Shape of an entry in `src/data/verifiedDuas.json`. It is the unified dua
 * item minus the fields the app owns (ids are provided, timestamps/flags are
 * filled at seed time).
 */
export type VerifiedDuaSeed = Omit<
  UnifiedDuaItem,
  'isCustom' | 'isCompleted' | 'createdAt' | 'updatedAt' | 'originalArabicBackup'
> & {
  originalArabicBackup?: string;
};

function asSeeds(raw: unknown): VerifiedDuaSeed[] {
  return Array.isArray(raw) ? (raw as VerifiedDuaSeed[]) : [];
}

/**
 * Seeds vetted duas from the local JSON file into IndexedDB.
 *
 * - Idempotent: tracked by a version key in the `meta` table and wrapped in a
 *   single read-write transaction.
 * - Never overwrites user-edited fields (arabic, translation, body, personalNotes,
 *   pinnedLocations, isCompleted) on existing rows, while backfilling new vetted
 *   metadata (`sourceCitation`, `sourceUrl`, `placementReason`, `sortOrder`) on
 *   seeded non-custom rows when `SEED_VERSION` bumps.
 * - `originalArabicBackup` is captured once so "Restore original" can always
 *   recover the vetted Arabic text.
 */
export async function seedVerifiedDuas(rawSeeds?: unknown): Promise<void> {
  const seeds = asSeeds(rawSeeds);
  const now = Date.now();

  await db.transaction('rw', db.duas, db.meta, async () => {
    const current = await db.meta.get(SEED_META_KEY);
    if (current?.value === SEED_VERSION) return;

    for (let i = 0; i < seeds.length; i++) {
      const seed = seeds[i];
      if (!seed || typeof seed.id !== 'string' || !seed.id) continue;
      const existing = await db.duas.get(seed.id);
      if (existing) {
        if (!existing.isCustom) {
          await db.duas.update(seed.id, {
            sourceCitation: seed.sourceCitation ?? existing.sourceCitation,
            sourceUrl: seed.sourceUrl ?? existing.sourceUrl,
            placementReason: seed.placementReason ?? existing.placementReason,
            sortOrder: typeof seed.sortOrder === 'number' ? seed.sortOrder : i,
          });
        }
        continue;
      }

      const item: UnifiedDuaItem = {
        ...seed,
        category: seed.category ?? 'verified_sunnah',
        pinnedLocations: Array.isArray(seed.pinnedLocations) ? seed.pinnedLocations : [],
        sortOrder: typeof seed.sortOrder === 'number' ? seed.sortOrder : i,
        isCustom: false,
        isCompleted: false,
        originalArabicBackup: seed.originalArabicBackup ?? seed.arabic,
        createdAt: now,
        updatedAt: now,
      };
      await db.duas.add(item);
    }

    await db.meta.put({ key: SEED_META_KEY, value: SEED_VERSION });
  });
}
