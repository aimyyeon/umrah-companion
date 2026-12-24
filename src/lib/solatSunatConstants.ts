import type { Language } from '../context/SettingsContext';
import type {
  SolatPriorityFlag,
  SolatStagePin,
  SolatSunatItem,
  SolatWhenFlag,
  SolatWhereFlag,
} from '../types/umrah';

export const ALL_WHEN_FLAGS: SolatWhenFlag[] = [
  'before_travel',
  'at_miqat',
  'entering_mosque',
  'after_tawaf',
  'after_wudu',
  'around_fardhu',
  'morning_duha',
  'night_tahajjud',
  'before_leaving_makkah',
  'anytime',
];

export const ALL_WHERE_FLAGS: SolatWhereFlag[] = [
  'home_hotel',
  'miqat',
  'masjidil_haram',
  'maqam_ibrahim',
  'hijr_ismail',
  'masjid_nabawi',
  'rawdah',
  'masjid_quba',
  'anywhere',
];

export const ALL_PRIORITY_FLAGS: SolatPriorityFlag[] = [
  'ritual_key',
  'daily_haramain',
  'travel_personal',
];

export const ALL_SOLAT_STAGE_PINS: SolatStagePin[] = [
  'miqat',
  'haram_entry',
  'post_tawaf',
  'tawaf_wada',
  'rawdah',
];

export const WHEN_LABELS: Record<SolatWhenFlag, { en: string; ms: string }> = {
  before_travel: { en: 'Before Departure', ms: 'Sebelum Bertolak' },
  at_miqat: { en: 'At Miqat (Pre-Ihram)', ms: 'Di Miqat (Sebelum Ihram)' },
  entering_mosque: { en: 'Entering Mosque', ms: 'Sebaik Masuk Masjid' },
  after_tawaf: { en: 'After Tawaf', ms: 'Selepas Tawaf' },
  after_wudu: { en: 'After Wudu', ms: 'Selepas Berwuduk' },
  around_fardhu: { en: 'Around Fardhu', ms: 'Sekitar Solat Fardu' },
  morning_duha: { en: 'Morning (Dhuha)', ms: 'Pagi (Waktu Dhuha)' },
  night_tahajjud: { en: 'Last Third of Night', ms: 'Sepertiga Malam' },
  before_leaving_makkah: { en: "After Tawaf Wada'", ms: "Selepas Tawaf Wada'" },
  anytime: { en: 'Any Permissible Time', ms: 'Bila-bila Masa Harus' },
};

export const WHERE_LABELS: Record<SolatWhereFlag, { en: string; ms: string }> = {
  home_hotel: { en: 'Home / Hotel', ms: 'Rumah / Hotel' },
  miqat: { en: 'Miqat', ms: 'Miqat' },
  masjidil_haram: { en: 'Masjidil Haram', ms: 'Masjidil Haram' },
  maqam_ibrahim: { en: 'Behind Maqam Ibrahim', ms: 'Belakang Maqam Ibrahim' },
  hijr_ismail: { en: 'Hijr Ismail (Hatim)', ms: 'Hijir Ismail (Hatim)' },
  masjid_nabawi: { en: 'Masjid an-Nabawi', ms: 'Masjid an-Nabawi' },
  rawdah: { en: 'Rawdah', ms: 'Raudhah' },
  masjid_quba: { en: "Masjid Quba'", ms: "Masjid Quba'" },
  anywhere: { en: 'Any Clean Place', ms: 'Mana-mana Tempat Suci' },
};

export const PRIORITY_LABELS: Record<SolatPriorityFlag, { en: string; ms: string }> = {
  ritual_key: { en: 'Key Umrah Sunnah', ms: 'Sunat Utama Umrah' },
  daily_haramain: { en: 'Daily in Haramain', ms: 'Harian di Tanah Suci' },
  travel_personal: { en: 'Travel & Personal', ms: 'Musafir & Peribadi' },
};

export const SOLAT_STAGE_LABELS: Record<SolatStagePin, { en: string; ms: string }> = {
  miqat: { en: 'Stage 1 · Miqat', ms: 'Tahap 1 · Miqat' },
  haram_entry: { en: 'Stage 2 · Entering Haram', ms: 'Tahap 2 · Masuk Haram' },
  post_tawaf: { en: 'Stage 4 · Post-Tawaf', ms: 'Tahap 4 · Selepas Tawaf' },
  tawaf_wada: { en: "Stage 7 · Tawaf Wada'", ms: "Tahap 7 · Tawaf Wada'" },
  rawdah: { en: 'Rawdah Guide', ms: 'Panduan Raudhah' },
};

export function getWhenLabel(flag: SolatWhenFlag, lang: Language = 'en'): string {
  return lang === 'ms' ? WHEN_LABELS[flag].ms : WHEN_LABELS[flag].en;
}

export function getWhereLabel(flag: SolatWhereFlag, lang: Language = 'en'): string {
  return lang === 'ms' ? WHERE_LABELS[flag].ms : WHERE_LABELS[flag].en;
}

export function getPriorityLabel(flag: SolatPriorityFlag, lang: Language = 'en'): string {
  return lang === 'ms' ? PRIORITY_LABELS[flag].ms : PRIORITY_LABELS[flag].en;
}

export function getSolatStageLabel(pin: SolatStagePin, lang: Language = 'en'): string {
  return lang === 'ms' ? SOLAT_STAGE_LABELS[pin].ms : SOLAT_STAGE_LABELS[pin].en;
}

export interface FlagTheme {
  badgeClass: string;
  dotClass: string;
  borderLeftClass: string;
}

/** Priority flag color themes (reuses the app's Sunlight & OLED Night CSS variables). */
export const PRIORITY_THEMES: Record<SolatPriorityFlag, FlagTheme> = {
  ritual_key: {
    badgeClass:
      'border-[rgb(var(--flag-sunnah-border)/0.65)] bg-[rgb(var(--flag-sunnah-bg))] text-[rgb(var(--flag-sunnah-fg))]',
    dotClass: 'bg-[rgb(var(--flag-sunnah-dot))]',
    borderLeftClass: 'border-l-[rgb(var(--flag-sunnah-dot))]',
  },
  daily_haramain: {
    badgeClass:
      'border-[rgb(var(--flag-family-border)/0.65)] bg-[rgb(var(--flag-family-bg))] text-[rgb(var(--flag-family-fg))]',
    dotClass: 'bg-[rgb(var(--flag-family-dot))]',
    borderLeftClass: 'border-l-[rgb(var(--flag-family-dot))]',
  },
  travel_personal: {
    badgeClass:
      'border-[rgb(var(--flag-self-border)/0.65)] bg-[rgb(var(--flag-self-bg))] text-[rgb(var(--flag-self-fg))]',
    dotClass: 'bg-[rgb(var(--flag-self-dot))]',
    borderLeftClass: 'border-l-[rgb(var(--flag-self-dot))]',
  },
};

/** Distinct color token classes for the WHEN and WHERE flag chips. */
export const WHEN_FLAG_BADGE_CLASS =
  'border-[rgb(var(--flag-ummah-border)/0.7)] bg-[rgb(var(--flag-ummah-bg))] text-[rgb(var(--flag-ummah-fg))]';

export const WHERE_FLAG_BADGE_CLASS =
  'border-[rgb(var(--flag-family-border)/0.7)] bg-[rgb(var(--flag-family-bg))] text-[rgb(var(--flag-family-fg))]';

export function isSolatWhenFlag(v: unknown): v is SolatWhenFlag {
  return typeof v === 'string' && (ALL_WHEN_FLAGS as string[]).includes(v);
}

export function isSolatWhereFlag(v: unknown): v is SolatWhereFlag {
  return typeof v === 'string' && (ALL_WHERE_FLAGS as string[]).includes(v);
}

export function isSolatPriorityFlag(v: unknown): v is SolatPriorityFlag {
  return typeof v === 'string' && (ALL_PRIORITY_FLAGS as string[]).includes(v);
}

export function isSolatStagePin(v: unknown): v is SolatStagePin {
  return typeof v === 'string' && (ALL_SOLAT_STAGE_PINS as string[]).includes(v);
}

/** Localizes a seeded Solat Sunat item to EN or BM; custom items always display exact user text. */
export function localizeSolatForDisplay(
  item: SolatSunatItem,
  lang: Language,
): {
  title: string;
  rakaat: string;
  whenNote?: string;
  whereNote?: string;
  niatMeaning?: string;
  recommendedSurahs?: string;
  notes?: string;
} {
  if (lang !== 'ms' || item.isCustom) {
    return {
      title: item.title,
      rakaat: item.rakaat,
      whenNote: item.whenNote,
      whereNote: item.whereNote,
      niatMeaning: item.niatMeaning,
      recommendedSurahs: item.recommendedSurahs,
      notes: item.notes,
    };
  }
  return {
    title: item.titleMs ?? item.title,
    rakaat: item.rakaatMs ?? item.rakaat,
    whenNote: item.whenNoteMs ?? item.whenNote,
    whereNote: item.whereNoteMs ?? item.whereNote,
    niatMeaning: item.niatMeaningMs ?? item.niatMeaning,
    recommendedSurahs: item.recommendedSurahsMs ?? item.recommendedSurahs,
    notes: item.notesMs ?? item.notes,
  };
}

export function hasSolatContent(item: SolatSunatItem): boolean {
  return [
    item.title,
    item.whenNote,
    item.whereNote,
    item.niatArabic,
    item.niatTransliteration,
    item.niatMeaning,
    item.notes,
  ].some((f) => typeof f === 'string' && f.trim().length > 0);
}

export function matchesSolatQuery(item: SolatSunatItem, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const haystack = [
    item.title,
    item.titleMs,
    item.rakaat,
    item.rakaatMs,
    item.whenNote,
    item.whenNoteMs,
    item.whereNote,
    item.whereNoteMs,
    item.niatArabic,
    item.niatTransliteration,
    item.niatMeaning,
    item.niatMeaningMs,
    item.recommendedSurahs,
    item.recommendedSurahsMs,
    item.notes,
    item.notesMs,
    item.sourceCitation,
    WHEN_LABELS[item.whenFlag].en,
    WHEN_LABELS[item.whenFlag].ms,
    PRIORITY_LABELS[item.priority].en,
    PRIORITY_LABELS[item.priority].ms,
    ...item.whereFlags.map((w) => `${WHERE_LABELS[w].en} ${WHERE_LABELS[w].ms}`),
    ...item.pinnedStages.map((s) => `${SOLAT_STAGE_LABELS[s].en} ${SOLAT_STAGE_LABELS[s].ms}`),
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
  return q.split(/\s+/).every((token) => haystack.includes(token));
}

/** High-level place groupings for quick filtering on the Solat Sunat page. */
export type PlaceGroupFilter = 'all' | 'makkah' | 'madinah' | 'travel';

export function matchesPlaceGroup(item: SolatSunatItem, group: PlaceGroupFilter): boolean {
  if (group === 'all') return true;
  if (group === 'makkah') {
    return item.whereFlags.some((w) =>
      w === 'masjidil_haram' || w === 'maqam_ibrahim' || w === 'hijr_ismail',
    );
  }
  if (group === 'madinah') {
    return item.whereFlags.some((w) =>
      w === 'masjid_nabawi' || w === 'rawdah' || w === 'masjid_quba',
    );
  }
  return item.whereFlags.some((w) => w === 'home_hotel' || w === 'miqat' || w === 'anywhere');
}
