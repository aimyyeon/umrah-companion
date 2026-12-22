import rawdahSalamData from '../data/rawdahSalam.json';

/**
 * Fixed Ziarah Maqam steps (UI labels only — no religious wording here).
 * The matching Arabic + translation cards live in `src/data/rawdahSalam.json`
 * and are populated manually from Al-Kafi #462 (Pejabat Mufti WP).
 */
export interface RawdahSalamSlot {
  id: string;
  title: string;
  cue: string;
}

export const RAWDAH_SALAM_SLOTS: RawdahSalamSlot[] = [
  {
    id: 'salam-rasulullah',
    title: 'Greeting Rasulullah SAW',
    cue: 'At the noble grave',
  },
  {
    id: 'salam-abu-bakr',
    title: 'Sayyidina Abu Bakr al-Siddiq RA',
    cue: 'Step slightly to the right',
  },
  {
    id: 'salam-umar',
    title: 'Sayyidina Umar al-Khattab RA',
    cue: 'Step slightly to the right again',
  },
];

/** Shape of one vetted Ziarah Maqam salam card. */
export interface RawdahSalamItem {
  /** Must match one of the RAWDAH_SALAM_SLOTS ids. */
  id: string;
  arabic: string;
  transliteration?: string;
  translation: string;
  sourceCitation: string;
}

function isRawdahSalamItem(value: unknown): value is RawdahSalamItem {
  if (!value || typeof value !== 'object') return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.id === 'string' &&
    typeof item.arabic === 'string' &&
    item.arabic.trim().length > 0 &&
    typeof item.translation === 'string' &&
    item.translation.trim().length > 0 &&
    typeof item.sourceCitation === 'string' &&
    item.sourceCitation.trim().length > 0 &&
    (item.transliteration === undefined || typeof item.transliteration === 'string')
  );
}

/** Validated, vetted cards from the data file (empty until Phase 5). */
export const RAWDAH_SALAM_CARDS: RawdahSalamItem[] = (
  Array.isArray(rawdahSalamData) ? rawdahSalamData : []
).filter(isRawdahSalamItem);

export function getRawdahSalamCard(id: string): RawdahSalamItem | undefined {
  return RAWDAH_SALAM_CARDS.find((card) => card.id === id);
}
