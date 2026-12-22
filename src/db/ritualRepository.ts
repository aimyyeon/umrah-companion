import { db, type RawdahChecklistState, type RitualRecord } from './dexieDb';
import { isRitualStage } from '../lib/ritualConstants';

/** Single-row key for the in-progress ritual state. */
export const RITUAL_RECORD_ID = 'current' as const;

const DEFAULT_RAWDAH_CHECKLIST: RawdahChecklistState = {
  permitReady: false,
  wuduConfirmed: false,
  gateNoteReviewed: false,
  prayedTwoRakaat: false,
};

export function defaultRitualRecord(): RitualRecord {
  return {
    id: 'current',
    currentStage: 'miqat',
    tawafLap: 1,
    tawafPausedForWudu: false,
    tawafPauseNote: undefined,
    saiLap: 1,
    saiTopCounter: 0,
    usedNiatBersyarat: false,
    lastUpdated: 0,
    tawafCompleted: false,
    saiCompleted: false,
    tahallulStrands: false,
    tahallulAurah: false,
    rawdahChecklist: { ...DEFAULT_RAWDAH_CHECKLIST },
    rawdahGateNote: '',
  };
}

function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.round(value)));
}

/** Merge any stored/legacy partial record over defaults, clamping ranges. */
export function normalizeRitualRecord(
  raw: Partial<RitualRecord> | null | undefined,
): RitualRecord {
  const base = defaultRitualRecord();
  if (!raw) return base;

  const checklist = { ...base.rawdahChecklist, ...(raw.rawdahChecklist ?? {}) };
  const stage = raw.currentStage;

  return {
    ...base,
    ...raw,
    id: 'current',
    currentStage: isRitualStage(stage) || stage === 'rawdah' ? stage : 'miqat',
    tawafLap: clampInt(raw.tawafLap, 1, 7, 1),
    tawafPausedForWudu: Boolean(raw.tawafPausedForWudu),
    tawafPauseNote: typeof raw.tawafPauseNote === 'string' ? raw.tawafPauseNote : undefined,
    saiLap: clampInt(raw.saiLap, 1, 7, 1),
    saiTopCounter: clampInt(raw.saiTopCounter, 0, 3, 0),
    usedNiatBersyarat: Boolean(raw.usedNiatBersyarat),
    lastUpdated: typeof raw.lastUpdated === 'number' ? raw.lastUpdated : 0,
    tawafCompleted: Boolean(raw.tawafCompleted),
    saiCompleted: Boolean(raw.saiCompleted),
    tahallulStrands: Boolean(raw.tahallulStrands),
    tahallulAurah: Boolean(raw.tahallulAurah),
    rawdahChecklist: {
      permitReady: Boolean(checklist.permitReady),
      wuduConfirmed: Boolean(checklist.wuduConfirmed),
      gateNoteReviewed: Boolean(checklist.gateNoteReviewed),
      prayedTwoRakaat: Boolean(checklist.prayedTwoRakaat),
    },
    rawdahGateNote: typeof raw.rawdahGateNote === 'string' ? raw.rawdahGateNote : '',
  };
}

export async function loadRitualRecord(): Promise<RitualRecord> {
  const stored = await db.ritualState.get(RITUAL_RECORD_ID);
  return normalizeRitualRecord(stored as Partial<RitualRecord> | undefined);
}

/**
 * Atomic read-modify-write in one IndexedDB transaction so fast taps never
 * clobber each other. Only the returned patch is merged over the stored row.
 */
export async function mutateRitual(
  recipe: (current: RitualRecord) => Partial<RitualRecord>,
): Promise<RitualRecord> {
  return db.transaction('rw', db.ritualState, async () => {
    const stored = await db.ritualState.get(RITUAL_RECORD_ID);
    const current = normalizeRitualRecord(stored as Partial<RitualRecord> | undefined);
    const patch = recipe(current);
    const next: RitualRecord = { ...current, ...patch, id: 'current', lastUpdated: Date.now() };
    await db.ritualState.put(next);
    return next;
  });
}

/** Start a fresh Umrah: clears the stage, counters, ticks and Rawdah notes. */
export async function resetRitualProgress(): Promise<RitualRecord> {
  const fresh = defaultRitualRecord();
  return mutateRitual(() => ({ ...fresh, lastUpdated: Date.now() }));
}
