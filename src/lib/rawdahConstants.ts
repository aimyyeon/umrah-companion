import rawdahSalamData from '../data/rawdahSalam.json';
import rawdahSalamMs from '../data/rawdahSalamMs.json';
import type { Language } from '../context/SettingsContext';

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

export interface RawdahSalamItem {
  id: string;
  arabic: string;
  transliteration?: string;
  translation: string;
  sourceCitation: string;
}

interface RawdahSalamMsEntry {
  title: string;
  cue: string;
  translation: string;
}

const MS_MAP = rawdahSalamMs as Record<string, RawdahSalamMsEntry>;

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

export const RAWDAH_SALAM_CARDS: RawdahSalamItem[] = (
  Array.isArray(rawdahSalamData) ? (rawdahSalamData as unknown[]) : []
).filter(isRawdahSalamItem);

export function getRawdahSalamSlot(slot: RawdahSalamSlot, lang: Language): RawdahSalamSlot {
  if (lang !== 'ms') return slot;
  const ms = MS_MAP[slot.id];
  if (!ms) return slot;
  return { id: slot.id, title: ms.title, cue: ms.cue };
}

export function getRawdahSalamCard(id: string, lang: Language = 'en'): RawdahSalamItem | undefined {
  const card = RAWDAH_SALAM_CARDS.find((c) => c.id === id);
  if (!card) return undefined;
  if (lang !== 'ms') return card;
  const ms = MS_MAP[id];
  return ms ? { ...card, translation: ms.translation } : card;
}
