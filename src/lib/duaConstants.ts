import type { LocationPin, UnifiedDuaItem } from '../types/umrah';

export type DuaCategory = UnifiedDuaItem['category'];

/** All categories, in display order. `verified_sunnah` is seed-only. */
export const ALL_CATEGORIES: DuaCategory[] = [
  'verified_sunnah',
  'self_akhirah',
  'self_dunia',
  'family',
  'others_requests',
  'ummah',
];

/** Categories a user can pick for their own duas. */
export const PERSONAL_CATEGORIES: DuaCategory[] = [
  'self_akhirah',
  'self_dunia',
  'family',
  'others_requests',
  'ummah',
];

export const CATEGORY_LABELS: Record<DuaCategory, string> = {
  verified_sunnah: 'Verified Sunnah',
  self_akhirah: 'Self \u00b7 Akhirah',
  self_dunia: 'Self \u00b7 Dunia',
  family: 'Parents & Family',
  others_requests: 'Requests from Others',
  ummah: 'Ummah',
};

/** Every LocationPin in ritual order (matches README Section 5). */
export const ALL_LOCATIONS: LocationPin[] = [
  'miqat',
  'first_sight_kaaba',
  'tawaf',
  'multazam',
  'zamzam',
  'safa_marwa',
  'end_of_marwa',
  'tawaf_wada',
  'rawdah',
  'taif',
];

export const LOCATION_LABELS: Record<LocationPin, string> = {
  miqat: 'Miqat',
  first_sight_kaaba: 'First sight of Kaaba',
  tawaf: 'Tawaf',
  multazam: 'Multazam',
  zamzam: 'Zamzam',
  safa_marwa: "Sa'ie (Safa \u2194 Marwa)",
  end_of_marwa: 'End of Marwa',
  tawaf_wada: "Tawaf Wada'",
  rawdah: 'Rawdah',
  taif: 'Taif',
};

export function isDuaCategory(value: unknown): value is DuaCategory {
  return typeof value === 'string' && (ALL_CATEGORIES as string[]).includes(value);
}

export function isLocationPin(value: unknown): value is LocationPin {
  return typeof value === 'string' && (ALL_LOCATIONS as string[]).includes(value);
}

export function isPersonalCategory(value: unknown): value is DuaCategory {
  return typeof value === 'string' && (PERSONAL_CATEGORIES as string[]).includes(value);
}

/** True when a dua has any user-visible content worth persisting. */
export function hasDuaContent(item: UnifiedDuaItem): boolean {
  const fields = [
    item.title,
    item.arabic,
    item.transliteration,
    item.translation,
    item.body,
    item.personalNotes,
    item.requesterName,
  ];
  return fields.some((f) => typeof f === 'string' && f.trim().length > 0);
}

/** Case-insensitive search across every text field of a dua. */
export function matchesDuaQuery(item: UnifiedDuaItem, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const haystack = [
    item.title,
    item.arabic,
    item.transliteration,
    item.translation,
    item.body,
    item.personalNotes,
    item.requesterName,
    item.sourceCitation,
    ...item.pinnedLocations.map((p) => LOCATION_LABELS[p]),
    CATEGORY_LABELS[item.category],
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
  return q.split(/\s+/).every((token) => haystack.includes(token));
}

/** Max characters of a title when auto-titling bulk-pasted lines. */
export const BULK_TITLE_MAX = 64;

export function titleFromLine(line: string): string {
  const clean = line.replace(/\s+/g, ' ').trim();
  if (clean.length <= BULK_TITLE_MAX) return clean;
  return `${clean.slice(0, BULK_TITLE_MAX - 1).trimEnd()}\u2026`;
}
