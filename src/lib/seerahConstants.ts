import seerahGuideData from '../data/seerahGuide.json';
import type { SeerahEntry } from '../types/umrah';

export type SeerahCity = SeerahEntry['city'];

export interface DisplaySeerahEntry extends SeerahEntry {
  /** True when rendered from the PRD topic outline before Phase 5 manual entry. */
  isPlaceholder: boolean;
}

export const SEERAH_CITIES: { id: SeerahCity; label: string }[] = [
  { id: 'mecca', label: 'Mecca' },
  { id: 'madinah', label: 'Madinah' },
  { id: 'taif', label: 'Taif' },
];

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
 * Core topic slots strictly matching PRD §3 Module 4.
 * Contains ONLY structural titles, Umrah link labels and cross-links — ZERO
 * generated Seerah narratives or hadith text. Replaced automatically by
 * matching `id` rows in `src/data/seerahGuide.json` (Phase 5).
 */
const SEERAH_SLOTS: SeerahEntry[] = [
  // Mecca
  {
    id: 'mecca-ibrahim-hajar-ismail',
    city: 'mecca',
    title: 'Ibrahim, Hajar & Ismail AS',
    umrahConnection: "Directly linked to the Kaaba, Zamzam, and Sa'ie between Safa and Marwa.",
    onSiteCard: {
      summary: '',
      recommendedAdab: [],
      avoidMisconceptions: [],
    },
    studyDeepDive: '',
  },
  {
    id: 'mecca-hudaybiyyah',
    city: 'mecca',
    title: "Treaty of Hudaybiyyah & 'Umrat al-Qada",
    umrahConnection: "Historical background to the Prophet's Umrah and Tahallul at Hudaybiyyah.",
    onSiteCard: {
      summary: '',
      recommendedAdab: [],
      avoidMisconceptions: [],
    },
    studyDeepDive: '',
  },
  {
    id: 'mecca-fath-makkah',
    city: 'mecca',
    title: 'Conquest of Mecca (Fath Makkah)',
    umrahConnection: 'Purification of the Kaaba and Masjid al-Haram.',
    onSiteCard: {
      summary: '',
      recommendedAdab: [],
      avoidMisconceptions: [],
    },
    studyDeepDive: '',
  },
  {
    id: 'mecca-jabal-al-noor',
    city: 'mecca',
    title: 'Jabal al-Noor (Cave of Hira)',
    umrahConnection: 'Mecca ziyarah landmark — reflections on the first revelation.',
    onSiteCard: {
      summary: '',
      recommendedAdab: [],
      avoidMisconceptions: [],
    },
    studyDeepDive: '',
  },
  {
    id: 'mecca-jabal-thawr',
    city: 'mecca',
    title: 'Jabal Thawr',
    umrahConnection: 'Mecca ziyarah landmark — the Hijrah departure.',
    onSiteCard: {
      summary: '',
      recommendedAdab: [],
      avoidMisconceptions: [],
    },
    studyDeepDive: '',
  },
  {
    id: 'mecca-jannat-mualla',
    city: 'mecca',
    title: "Jannat al-Mu'alla",
    umrahConnection: 'Historic cemetery of Mecca visited during ziyarah.',
    onSiteCard: {
      summary: '',
      recommendedAdab: [],
      avoidMisconceptions: [],
    },
    studyDeepDive: '',
  },

  // Madinah
  {
    id: 'madinah-nabawi-rawdah',
    city: 'madinah',
    title: 'Masjid an-Nabawi & Rawdah Adab',
    umrahConnection: 'Links directly to the Madinah Rawdah & Ziarah Maqam guide.',
    onSiteCard: {
      summary: '',
      recommendedAdab: [],
      avoidMisconceptions: [],
    },
    studyDeepDive: '',
    relatedRuleIds: ['women-rawdah-haid'],
  },
  {
    id: 'madinah-masjid-quba',
    city: 'madinah',
    title: 'Masjid Quba',
    umrahConnection: 'Linked to the reward of Umrah when praying there after wudu.',
    onSiteCard: {
      summary: '',
      recommendedAdab: [],
      avoidMisconceptions: [],
    },
    studyDeepDive: '',
  },
  {
    id: 'madinah-uhud',
    city: 'madinah',
    title: 'Battle of Uhud & the Martyrs',
    umrahConnection: 'Madinah ziyarah site — adab of visiting the martyrs of Uhud.',
    onSiteCard: {
      summary: '',
      recommendedAdab: [],
      avoidMisconceptions: [],
    },
    studyDeepDive: '',
  },
  {
    id: 'madinah-qiblatayn',
    city: 'madinah',
    title: 'Masjid al-Qiblatayn',
    umrahConnection: 'Historic change of Qiblah toward the Kaaba in Mecca.',
    onSiteCard: {
      summary: '',
      recommendedAdab: [],
      avoidMisconceptions: [],
    },
    studyDeepDive: '',
  },

  // Taif
  {
    id: 'taif-year-of-sorrow',
    city: 'taif',
    title: "The Year of Sorrow ('Am al-Huzn)",
    umrahConnection: 'Context behind the journey to Taif.',
    onSiteCard: {
      summary: '',
      recommendedAdab: [],
      avoidMisconceptions: [],
    },
    studyDeepDive: '',
  },
  {
    id: 'taif-dua-of-taif',
    city: 'taif',
    title: 'The Complete Dua of Taif',
    umrahConnection: 'Reflect on this dua during your Taif visit; pin personal Taif duas in My Duas.',
    onSiteCard: {
      summary: '',
      recommendedAdab: [],
      avoidMisconceptions: [],
    },
    studyDeepDive: '',
  },
  {
    id: 'taif-masjid-addas',
    city: 'taif',
    title: 'Masjid Addas',
    umrahConnection: 'Taif ziyarah stop remembering the encounter at the orchard.',
    onSiteCard: {
      summary: '',
      recommendedAdab: [],
      avoidMisconceptions: [],
    },
    studyDeepDive: '',
  },
  {
    id: 'taif-qarn-al-manazil',
    city: 'taif',
    title: 'Qarn al-Manazil (As-Sayl al-Kabir)',
    umrahConnection:
      "Miqat for pilgrims entering Mecca from Taif — and remember Mazhab Syafi'i Tawaf Wada' before departing Mecca for Taif.",
    onSiteCard: {
      summary: '',
      recommendedAdab: [],
      avoidMisconceptions: [],
    },
    studyDeepDive: '',
    relatedRuleIds: ['tawaf-wada-taif', 'wajib-miqat'],
  },
];

export const VETTED_SEERAH_ENTRIES: SeerahEntry[] = (
  Array.isArray(seerahGuideData) ? (seerahGuideData as unknown[]) : []
).filter(isSeerahEntry);

export const SEERAH_ENTRIES: DisplaySeerahEntry[] = (() => {
  const vettedById = new Map(VETTED_SEERAH_ENTRIES.map((e) => [e.id, e]));
  const used = new Set<string>();

  const merged: DisplaySeerahEntry[] = SEERAH_SLOTS.map((slot) => {
    const match = vettedById.get(slot.id);
    if (match) {
      used.add(match.id);
      return { ...match, isPlaceholder: false };
    }
    return { ...slot, isPlaceholder: true };
  });

  for (const entry of VETTED_SEERAH_ENTRIES) {
    if (!used.has(entry.id)) {
      merged.push({ ...entry, isPlaceholder: false });
    }
  }

  return merged;
})();
