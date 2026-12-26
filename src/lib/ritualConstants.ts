import type { Language } from '../context/SettingsContext';
import type { LocationPin } from '../types/umrah';

/** Accidental-tap guard for the large lap / circuit tap zone (PRD §1.3). */
export const TAP_DEBOUNCE_MS = 2000;

/** The 7 linear stages of the Umrah ritual engine, in order. */
export const RITUAL_STAGES = [
  'miqat',
  'haram_entry',
  'tawaf',
  'post_tawaf',
  'sai',
  'tahallul',
  'tawaf_wada',
] as const;

export type RitualStage = (typeof RITUAL_STAGES)[number];

export const TOTAL_STAGES = RITUAL_STAGES.length;

export interface StageMeta {
  step: number;
  title: string;
  shortTitle: string;
  nextLabel: string;
  subtitle: string;
  locations: LocationPin[];
}

export const STAGE_META: Record<RitualStage, StageMeta> = {
  miqat: {
    step: 1,
    title: 'Miqat & Niyyah',
    shortTitle: 'Miqat',
    nextLabel: 'Entering Masjid al-Haram',
    subtitle: 'Ihram intention at the miqat, optional Niat Bersyarat, and Talbiyah.',
    locations: ['miqat'],
  },
  haram_entry: {
    step: 2,
    title: 'Entering Masjid al-Haram & First Sight of Kaaba',
    shortTitle: 'First sight',
    nextLabel: 'Tawaf (7 circuits)',
    subtitle: 'Entering Masjid al-Haram and the first sight of the Kaaba.',
    locations: ['first_sight_kaaba'],
  },
  tawaf: {
    step: 3,
    title: 'Tawaf (7 Circuits)',
    shortTitle: 'Tawaf',
    nextLabel: 'Post-Tawaf',
    subtitle: 'Set your Niat Tawaf at Hajar Aswad and count each circuit. Pause safely if wudu breaks.',
    locations: ['tawaf'],
  },
  post_tawaf: {
    step: 4,
    title: 'Post-Tawaf',
    shortTitle: 'Post-Tawaf',
    nextLabel: "Sa'ie (7 laps)",
    subtitle: "Two raka'at Sunnah Tawaf behind Maqam Ibrahim, Zamzam, and Multazam.",
    locations: ['multazam', 'zamzam'],
  },
  sai: {
    step: 5,
    title: "Sa'ie (7 Laps: Safa \u2194 Marwa)",
    shortTitle: "Sa'ie",
    nextLabel: 'End of Marwa & Tahallul',
    subtitle: "Set your Niat Sa'ie at Safa. Odd laps go Safa \u2192 Marwa; even laps go Marwa \u2192 Safa.",
    locations: ['safa_marwa'],
  },
  tahallul: {
    step: 6,
    title: 'End of Marwa & Tahallul',
    shortTitle: 'Tahallul',
    nextLabel: "Tawaf Wada'",
    subtitle: 'Three-strand hair-cutting verification and exit from Ihram.',
    locations: ['end_of_marwa'],
  },
  tawaf_wada: {
    step: 7,
    title: "Tawaf Wada'",
    shortTitle: "Wada'",
    nextLabel: '',
    subtitle: "Make Niat Tawaf Wada' (Syarat Sah) and complete 7 farewell circuits before leaving Mecca for Taif, Madinah, or Jeddah.",
    locations: ['tawaf_wada'],
  },
};

export const STAGE_META_MS: Record<RitualStage, StageMeta> = {
  miqat: {
    step: 1,
    title: 'Miqat & Niat Ihram',
    shortTitle: 'Miqat',
    nextLabel: 'Masuk Masjidil Haram',
    subtitle: 'Niat Ihram Umrah di Miqat, pilihan Niat Bersyarat, dan Talbiyah.',
    locations: ['miqat'],
  },
  haram_entry: {
    step: 2,
    title: 'Masuk Masjidil Haram & Melihat Kaabah',
    shortTitle: 'Lihat Kaabah',
    nextLabel: 'Tawaf (7 pusingan)',
    subtitle: 'Melangkah masuk ke Masjidil Haram dan pandangan pertama Kaabah.',
    locations: ['first_sight_kaaba'],
  },
  tawaf: {
    step: 3,
    title: 'Tawaf (7 Pusingan)',
    shortTitle: 'Tawaf',
    nextLabel: 'Selepas Tawaf',
    subtitle: 'Niatkan Tawaf di Hajar Aswad dan kira setiap pusingan. Jeda dengan selamat jika batal wuduk.',
    locations: ['tawaf'],
  },
  post_tawaf: {
    step: 4,
    title: 'Selepas Tawaf',
    shortTitle: 'Pasca Tawaf',
    nextLabel: "Sa'ie (7 kali)",
    subtitle: 'Solat sunat Tawaf 2 rakaat di belakang Maqam Ibrahim, Zamzam dan Multazam.',
    locations: ['multazam', 'zamzam'],
  },
  sai: {
    step: 5,
    title: "Sa'ie (7 Kali: Safa \u2194 Marwa)",
    shortTitle: "Sa'ie",
    nextLabel: 'Hujung Marwa & Tahallul',
    subtitle: "Niatkan Sa'ie di Bukit Safa. Pusingan ganjil Safa \u2192 Marwa; pusingan genap Marwa \u2192 Safa.",
    locations: ['safa_marwa'],
  },
  tahallul: {
    step: 6,
    title: 'Hujung Marwa & Tahallul',
    shortTitle: 'Tahallul',
    nextLabel: "Tawaf Wada'",
    subtitle: 'Pengesahan bergunting sekurang-kurangnya 3 helai rambut dan keluar daripada Ihram.',
    locations: ['end_of_marwa'],
  },
  tawaf_wada: {
    step: 7,
    title: "Tawaf Wada'",
    shortTitle: "Wada'",
    nextLabel: '',
    subtitle: "Niatkan Tawaf Wada' (Syarat Sah) dan sempurnakan 7 pusingan sebelum keluar Makkah ke Taif, Madinah atau Jeddah.",
    locations: ['tawaf_wada'],
  },
};

export function getStageMeta(stage: RitualStage, lang: Language = 'en'): StageMeta {
  return lang === 'ms' ? STAGE_META_MS[stage] : STAGE_META[stage];
}

export function isRitualStage(value: unknown): value is RitualStage {
  return typeof value === 'string' && (RITUAL_STAGES as readonly string[]).includes(value);
}

export function stageIndex(stage: string): number {
  const index = (RITUAL_STAGES as readonly string[]).indexOf(stage);
  return index === -1 ? 0 : index;
}
