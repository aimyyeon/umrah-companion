import seerahGuideEnData from '../data/seerahGuide.json';
import seerahGuideMsData from '../data/seerahGuideMs.json';
import type { SeerahEntry } from '../types/umrah';

export type SeerahCity = SeerahEntry['city'];
export type SeerahFilter = 'all' | SeerahCity;
export type SeerahLang = 'en' | 'ms';

export interface DisplaySeerahEntry extends SeerahEntry {
  /** True when rendered from the PRD topic outline before manual entry. */
  isPlaceholder: boolean;
}

export const SEERAH_CITIES: { id: SeerahCity; label: string; labelMs: string }[] = [
  { id: 'mecca', label: 'Mecca', labelMs: 'Makkah' },
  { id: 'taif', label: 'Taif', labelMs: 'Taif' },
  { id: 'madinah', label: 'Madinah', labelMs: 'Madinah' },
];

export const SEERAH_CITY_LABELS: Record<SeerahCity, { en: string; ms: string }> = {
  mecca: { en: 'Mecca', ms: 'Makkah' },
  taif: { en: 'Taif', ms: 'Taif' },
  madinah: { en: 'Madinah', ms: 'Madinah' },
};

function isStringArray(v: unknown): v is string[] {
  return Array.isArray(v) && v.every((item) => typeof item === 'string');
}

function isSeerahEntry(value: unknown): value is SeerahEntry {
  if (!value || typeof value !== 'object') return false;
  const e = value as Record<string, unknown>;
  const onSite = e.onSiteCard as Record<string, unknown> | undefined;
  return (
    typeof e.id === 'string' &&
    e.id.trim().length > 0 &&
    (e.city === 'mecca' || e.city === 'madinah' || e.city === 'taif') &&
    typeof e.title === 'string' &&
    e.title.trim().length > 0 &&
    typeof e.umrahConnection === 'string' &&
    typeof e.studyDeepDive === 'string' &&
    Boolean(onSite && typeof onSite === 'object') &&
    typeof onSite?.summary === 'string' &&
    isStringArray(onSite?.recommendedAdab) &&
    isStringArray(onSite?.avoidMisconceptions)
  );
}

/**
 * Master chronological order across Mecca, Taif, and Madinah (Chapters 1–14).
 * Filtering to a single city preserves strict chronological sequence within that city as well.
 */
const SEERAH_SLOTS: SeerahEntry[] = [
  {
    id: 'mecca-ibrahim-hajar-ismail',
    city: 'mecca',
    chapterNumber: 1,
    title: 'Ibrahim, Hajar & Ismail AS',
    umrahConnection: "Directly linked to the Kaaba, Zamzam, and Sa'ie between Safa and Marwa.",
    onSiteCard: { summary: '', recommendedAdab: [], avoidMisconceptions: [] },
    studyDeepDive: '',
  },
  {
    id: 'mecca-jabal-al-noor',
    city: 'mecca',
    chapterNumber: 2,
    title: 'Jabal al-Noor (Cave of Hira)',
    umrahConnection: 'Mecca ziyarah landmark — reflections on the first revelation.',
    onSiteCard: { summary: '', recommendedAdab: [], avoidMisconceptions: [] },
    studyDeepDive: '',
  },
  {
    id: 'mecca-jannat-mualla',
    city: 'mecca',
    chapterNumber: 3,
    title: "Jannat al-Mu'alla",
    umrahConnection: 'Historic cemetery of Mecca visited during ziyarah.',
    onSiteCard: { summary: '', recommendedAdab: [], avoidMisconceptions: [] },
    studyDeepDive: '',
  },
  {
    id: 'taif-year-of-sorrow',
    city: 'taif',
    chapterNumber: 4,
    title: "The Year of Sorrow ('Am al-Huzn) & Journey to Taif",
    umrahConnection: 'Context behind the journey to Taif.',
    onSiteCard: { summary: '', recommendedAdab: [], avoidMisconceptions: [] },
    studyDeepDive: '',
  },
  {
    id: 'taif-dua-of-taif',
    city: 'taif',
    chapterNumber: 5,
    title: 'The Complete Dua of Taif',
    umrahConnection: 'Reflect on this dua during your Taif visit; pin personal Taif duas in My Duas.',
    onSiteCard: { summary: '', recommendedAdab: [], avoidMisconceptions: [] },
    studyDeepDive: '',
  },
  {
    id: 'taif-masjid-addas',
    city: 'taif',
    chapterNumber: 6,
    title: 'Masjid Addas',
    umrahConnection: 'Taif ziyarah stop remembering the encounter at the orchard.',
    onSiteCard: { summary: '', recommendedAdab: [], avoidMisconceptions: [] },
    studyDeepDive: '',
  },
  {
    id: 'taif-qarn-al-manazil',
    city: 'taif',
    chapterNumber: 7,
    title: 'Qarn al-Manazil (As-Sayl al-Kabir)',
    umrahConnection:
      "Miqat for pilgrims entering Mecca from Taif — and remember Mazhab Syafi'i Tawaf Wada' before departing Mecca for Taif.",
    onSiteCard: { summary: '', recommendedAdab: [], avoidMisconceptions: [] },
    studyDeepDive: '',
    relatedRuleIds: ['tawaf-wada-taif', 'wajib-miqat'],
  },
  {
    id: 'mecca-jabal-thawr',
    city: 'mecca',
    chapterNumber: 8,
    title: 'Jabal Thawr (The Hijrah Escape)',
    umrahConnection: 'Mecca ziyarah landmark — the Hijrah departure.',
    onSiteCard: { summary: '', recommendedAdab: [], avoidMisconceptions: [] },
    studyDeepDive: '',
  },
  {
    id: 'madinah-masjid-quba',
    city: 'madinah',
    chapterNumber: 9,
    title: 'Masjid Quba',
    umrahConnection: 'Linked to the reward of Umrah when praying there after wudu.',
    onSiteCard: { summary: '', recommendedAdab: [], avoidMisconceptions: [] },
    studyDeepDive: '',
  },
  {
    id: 'madinah-nabawi-rawdah',
    city: 'madinah',
    chapterNumber: 10,
    title: 'Masjid an-Nabawi & Rawdah Adab',
    umrahConnection: 'Links directly to the Madinah Rawdah & Ziarah Maqam guide.',
    onSiteCard: { summary: '', recommendedAdab: [], avoidMisconceptions: [] },
    studyDeepDive: '',
    relatedRuleIds: ['women-rawdah-haid'],
  },
  {
    id: 'madinah-qiblatayn',
    city: 'madinah',
    chapterNumber: 11,
    title: 'Masjid al-Qiblatayn',
    umrahConnection: 'Historic change of Qiblah toward the Kaaba in Mecca.',
    onSiteCard: { summary: '', recommendedAdab: [], avoidMisconceptions: [] },
    studyDeepDive: '',
  },
  {
    id: 'madinah-uhud',
    city: 'madinah',
    chapterNumber: 12,
    title: 'Battle of Uhud & the Martyrs',
    umrahConnection: 'Madinah ziyarah site — adab of visiting the martyrs of Uhud.',
    onSiteCard: { summary: '', recommendedAdab: [], avoidMisconceptions: [] },
    studyDeepDive: '',
  },
  {
    id: 'mecca-hudaybiyyah',
    city: 'mecca',
    chapterNumber: 13,
    title: "Treaty of Hudaybiyyah & 'Umrat al-Qada",
    umrahConnection: "Historical background to the Prophet's Umrah and Tahallul at Hudaybiyyah.",
    onSiteCard: { summary: '', recommendedAdab: [], avoidMisconceptions: [] },
    studyDeepDive: '',
  },
  {
    id: 'mecca-fath-makkah',
    city: 'mecca',
    chapterNumber: 14,
    title: 'Conquest of Mecca (Fath Makkah)',
    umrahConnection: 'Purification of the Kaaba and Masjid al-Haram.',
    onSiteCard: { summary: '', recommendedAdab: [], avoidMisconceptions: [] },
    studyDeepDive: '',
  },
];

function buildMergedEntries(rawData: unknown): DisplaySeerahEntry[] {
  const vetted = (Array.isArray(rawData) ? (rawData as unknown[]) : []).filter(isSeerahEntry);
  const vettedById = new Map(vetted.map((e) => [e.id, e]));
  const used = new Set<string>();

  const merged: DisplaySeerahEntry[] = SEERAH_SLOTS.map((slot) => {
    const match = vettedById.get(slot.id);
    if (match) {
      used.add(match.id);
      return { ...match, isPlaceholder: false };
    }
    return { ...slot, isPlaceholder: true };
  });

  for (const entry of vetted) {
    if (!used.has(entry.id)) {
      merged.push({ ...entry, isPlaceholder: false });
    }
  }

  return merged;
}

export const SEERAH_ENTRIES_EN: DisplaySeerahEntry[] = buildMergedEntries(seerahGuideEnData);
export const SEERAH_ENTRIES_MS: DisplaySeerahEntry[] = buildMergedEntries(seerahGuideMsData);
export const SEERAH_ENTRIES: DisplaySeerahEntry[] = SEERAH_ENTRIES_EN;

export function getSeerahEntries(lang: SeerahLang): DisplaySeerahEntry[] {
  return lang === 'ms' ? SEERAH_ENTRIES_MS : SEERAH_ENTRIES_EN;
}
