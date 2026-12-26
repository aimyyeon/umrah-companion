import verifiedDuasMs from '../data/verifiedDuasMs.json';
import type { Language } from '../context/SettingsContext';
import type { LocationPin, UnifiedDuaItem } from '../types/umrah';

export type DuaCategory = UnifiedDuaItem['category'];

/** All categories, in display order. `verified_sunnah` is seed-only. */
export const ALL_CATEGORIES: DuaCategory[] = [
  'verified_sunnah',
  'self_akhirah',
  'self_dunia',
  'family',
  'ummah',
  'others_requests',
];

/** Categories a user can pick for their own duas. */
export const PERSONAL_CATEGORIES: DuaCategory[] = [
  'self_akhirah',
  'self_dunia',
  'family',
  'ummah',
  'others_requests',
];

/**
 * Display priority when viewing "All" in My Duas:
 * Sunnah on top -> Self (Akhirah / Dunia) second -> Family & Ummah -> Requests from Others at bottom.
 */
const DUA_ALL_GROUP_RANK: Record<DuaCategory, number> = {
  verified_sunnah: 0,
  self_akhirah: 1,
  self_dunia: 1,
  family: 2,
  ummah: 3,
  others_requests: 4,
};

export function getDuaGroupRank(category: DuaCategory): number {
  return DUA_ALL_GROUP_RANK[category];
}

export const CATEGORY_LABELS: Record<DuaCategory, string> = {
  verified_sunnah: 'Verified Sunnah',
  self_akhirah: 'Self \u00b7 Akhirah',
  self_dunia: 'Self \u00b7 Dunia',
  family: 'Parents & Family',
  others_requests: 'Requests from Others',
  ummah: 'Ummah',
};

export const CATEGORY_LABELS_MS: Record<DuaCategory, string> = {
  verified_sunnah: 'Sunnah Sahih',
  self_akhirah: 'Diri \u00b7 Akhirat',
  self_dunia: 'Diri \u00b7 Dunia',
  family: 'Ibu Bapa & Keluarga',
  others_requests: 'Kiriman Doa',
  ummah: 'Ummah',
};

export function getCategoryLabel(category: DuaCategory, lang: Language = 'en'): string {
  return lang === 'ms' ? CATEGORY_LABELS_MS[category] : CATEGORY_LABELS[category];
}

export interface CategoryFlagTheme {
  badgeClass: string;
  dotClass: string;
  borderLeftClass: string;
}

const SELF_FLAG: CategoryFlagTheme = {
  badgeClass:
    'border-[rgb(var(--flag-self-border)/0.65)] bg-[rgb(var(--flag-self-bg))] text-[rgb(var(--flag-self-fg))]',
  dotClass: 'bg-[rgb(var(--flag-self-dot))]',
  borderLeftClass: 'border-l-[rgb(var(--flag-self-dot))]',
};

const CATEGORY_FLAG_THEMES: Record<DuaCategory, CategoryFlagTheme> = {
  verified_sunnah: {
    badgeClass:
      'border-[rgb(var(--flag-sunnah-border)/0.65)] bg-[rgb(var(--flag-sunnah-bg))] text-[rgb(var(--flag-sunnah-fg))]',
    dotClass: 'bg-[rgb(var(--flag-sunnah-dot))]',
    borderLeftClass: 'border-l-[rgb(var(--flag-sunnah-dot))]',
  },
  self_akhirah: SELF_FLAG,
  self_dunia: SELF_FLAG,
  family: {
    badgeClass:
      'border-[rgb(var(--flag-family-border)/0.65)] bg-[rgb(var(--flag-family-bg))] text-[rgb(var(--flag-family-fg))]',
    dotClass: 'bg-[rgb(var(--flag-family-dot))]',
    borderLeftClass: 'border-l-[rgb(var(--flag-family-dot))]',
  },
  ummah: {
    badgeClass:
      'border-[rgb(var(--flag-ummah-border)/0.65)] bg-[rgb(var(--flag-ummah-bg))] text-[rgb(var(--flag-ummah-fg))]',
    dotClass: 'bg-[rgb(var(--flag-ummah-dot))]',
    borderLeftClass: 'border-l-[rgb(var(--flag-ummah-dot))]',
  },
  others_requests: {
    badgeClass:
      'border-[rgb(var(--flag-others-border)/0.65)] bg-[rgb(var(--flag-others-bg))] text-[rgb(var(--flag-others-fg))]',
    dotClass: 'bg-[rgb(var(--flag-others-dot))]',
    borderLeftClass: 'border-l-[rgb(var(--flag-others-dot))]',
  },
};

export function getCategoryFlagTheme(category: DuaCategory): CategoryFlagTheme {
  return CATEGORY_FLAG_THEMES[category];
}

/** Every LocationPin in ritual order (matches PRD Section 5). */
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

export const LOCATION_LABELS_MS: Record<LocationPin, string> = {
  miqat: 'Miqat',
  first_sight_kaaba: 'Melihat Kaabah Kali Pertama',
  tawaf: 'Tawaf',
  multazam: 'Multazam',
  zamzam: 'Zamzam',
  safa_marwa: "Sa'ie (Safa \u2194 Marwa)",
  end_of_marwa: 'Hujung Marwa',
  tawaf_wada: "Tawaf Wada'",
  rawdah: 'Raudhah',
  taif: 'Taif',
};

export function getLocationLabel(location: LocationPin, lang: Language = 'en'): string {
  return lang === 'ms' ? LOCATION_LABELS_MS[location] : LOCATION_LABELS[location];
}

interface DuaMsOverlay {
  title?: string;
  translation?: string;
  body?: string;
  placementReason?: string;
}

const VERIFIED_DUAS_MS_MAP = verifiedDuasMs as Record<string, DuaMsOverlay>;

/**
 * Returns display-localized title/translation/body/placementReason for seeded verified duas
 * when Bahasa Melayu is active. Arabic & transliteration are never touched,
 * and user-created custom duas always show the exact text the user typed.
 */
export function localizeDuaForDisplay(dua: UnifiedDuaItem, lang: Language): UnifiedDuaItem {
  if (lang !== 'ms' || dua.isCustom) return dua;
  const overlay = VERIFIED_DUAS_MS_MAP[dua.id];
  if (!overlay) return dua;
  return {
    ...dua,
    title: overlay.title ?? dua.title,
    translation: overlay.translation ?? dua.translation,
    body: overlay.body ?? dua.body,
    placementReason: overlay.placementReason ?? dua.placementReason,
  };
}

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

/** Case-insensitive search across every text field of a dua (EN & BM). */
export function matchesDuaQuery(item: UnifiedDuaItem, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const ms = !item.isCustom ? VERIFIED_DUAS_MS_MAP[item.id] : undefined;
  const haystack = [
    item.title,
    ms?.title,
    item.arabic,
    item.transliteration,
    item.translation,
    ms?.translation,
    item.body,
    ms?.body,
    item.personalNotes,
    item.requesterName,
    item.sourceCitation,
    item.placementReason,
    ms?.placementReason,
    ...item.pinnedLocations.map((p) => LOCATION_LABELS[p]),
    ...item.pinnedLocations.map((p) => LOCATION_LABELS_MS[p]),
    CATEGORY_LABELS[item.category],
    CATEGORY_LABELS_MS[item.category],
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
