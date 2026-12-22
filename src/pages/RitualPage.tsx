import { useCallback, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useSettings } from '../context/SettingsContext';
import { GuardrailNote, PageHeader } from '../components/ui';
import { StageStepper } from '../components/ritual/StageStepper';
import { PinnedDuas } from '../components/ritual/PinnedDuas';
import { MiqatStage } from '../components/ritual/stages/MiqatStage';
import { HaramEntryStage } from '../components/ritual/stages/HaramEntryStage';
import { TawafStage, TawafTapBar } from '../components/ritual/stages/TawafStage';
import { PostTawafStage } from '../components/ritual/stages/PostTawafStage';
import { SaiStage, SaiTapBar } from '../components/ritual/stages/SaiStage';
import { TahallulStage } from '../components/ritual/stages/TahallulStage';
import { TawafWadaStage } from '../components/ritual/stages/TawafWadaStage';
import {
  defaultRitualRecord,
  loadRitualRecord,
  mutateRitual,
} from '../db/ritualRepository';
import type { RitualRecord } from '../db/dexieDb';
import {
  RITUAL_STAGES,
  STAGE_META,
  TOTAL_STAGES,
  isRitualStage,
  stageIndex,
  type RitualStage,
} from '../lib/ritualConstants';

/** True once the current stage's own checks are satisfied. */
function isStageDone(stage: RitualStage, record: RitualRecord): boolean {
  switch (stage) {
    case 'tawaf':
      return record.tawafCompleted;
    case 'sai':
      return record.saiCompleted;
    case 'tahallul':
      return record.tahallulStrands && record.tahallulAurah;
    default:
      return true;
  }
}

/**
 * Context-aware ritual companion: a 7-stage linear flow from Miqat to Tawaf
 * Wada' with a persisted current stage, Tawaf and Sa'ie counters, and pinned
 * duas at every step. The Rawdah companion lives on `/ritual/rawdah`.
 */
export default function RitualPage() {
  const { settings } = useSettings();
  const profile = settings.profile;
  const [searchParams, setSearchParams] = useSearchParams();

  // Allow cross-links (e.g. Taif Seerah → Tawaf Wada') to jump directly to a stage.
  const requestedStage = searchParams.get('stage');
  useEffect(() => {
    if (requestedStage && isRitualStage(requestedStage)) {
      void mutateRitual(() => ({ currentStage: requestedStage }));
      const next = new URLSearchParams(searchParams);
      next.delete('stage');
      setSearchParams(next, { replace: true });
    }
  }, [requestedStage, searchParams, setSearchParams]);

  // Wrapped so `undefined` means "still loading" (no row is also a valid state).
  const loaded = useLiveQuery(async () => ({ record: await loadRitualRecord() }), []);
  const isLoading = loaded === undefined;
  const record = useMemo(() => loaded?.record ?? defaultRitualRecord(), [loaded]);

  const stage: RitualStage = isRitualStage(record.currentStage)
    ? record.currentStage
    : RITUAL_STAGES[0];
  const meta = STAGE_META[stage];
  const index = stageIndex(stage);
  const prevStage = index > 0 ? RITUAL_STAGES[index - 1] : null;
  const nextStage = index < TOTAL_STAGES - 1 ? RITUAL_STAGES[index + 1] : null;
  const done = isStageDone(stage, record);

  const goToStage = useCallback((target: RitualStage) => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    void mutateRitual(() => ({ currentStage: target }));
  }, []);

  return (
    <div>
      <PageHeader
        title="Ritual Companion"
        badge={`${profile === 'female' ? 'Female' : 'Male'} profile`}
        subtitle="One-handed guide from Miqat to Tawaf Wada'. Every tap and tick is saved on this device."
      />

      <div className="mb-4">
        <StageStepper stage={stage} onSelect={goToStage} />
      </div>

      {isLoading ? (
        <p className="rounded-2xl border border-line bg-surface px-4 py-8 text-center text-sm text-muted">
          Loading your ritual progress&hellip;
        </p>
      ) : (
        <>
          <section aria-labelledby="stage-heading">
            <div className="mb-3">
              <p className="text-xs font-bold uppercase tracking-wider text-accent">
                Stage {meta.step} of {TOTAL_STAGES}
              </p>
              <h2 id="stage-heading" className="mt-0.5 text-xl font-bold leading-snug">
                {meta.title}
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-muted">{meta.subtitle}</p>
            </div>

            <div className="space-y-3.5">
              {stage === 'miqat' && (
                <>
                  <MiqatStage record={record} profile={profile} />
                  <PinnedDuas
                    title="Duas at the Miqat"
                    hint="Talbiyah and Niyyah wording from vetted sources appears here once added, alongside your own Miqat duas."
                    locations={STAGE_META.miqat.locations}
                    defaultPin="miqat"
                  />
                </>
              )}

              {stage === 'haram_entry' && (
                <>
                  <HaramEntryStage />
                  <PinnedDuas
                    title="At the first sight of the Kaaba"
                    hint="Duas pinned to First sight of Kaaba — verified and personal."
                    locations={STAGE_META.haram_entry.locations}
                    defaultPin="first_sight_kaaba"
                  />
                </>
              )}

              {stage === 'tawaf' && <TawafStage record={record} profile={profile} />}

              {stage === 'post_tawaf' && (
                <>
                  <PostTawafStage />
                  <PinnedDuas
                    title="Multazam & Zamzam duas"
                    hint="Duas pinned to Multazam or Zamzam."
                    locations={STAGE_META.post_tawaf.locations}
                    defaultPin="multazam"
                  />
                </>
              )}

              {stage === 'sai' && <SaiStage record={record} profile={profile} />}

              {stage === 'tahallul' && (
                <>
                  <TahallulStage record={record} profile={profile} />
                  <PinnedDuas
                    title="Duas at the end of Marwa"
                    hint="Duas pinned to End of Marwa."
                    locations={STAGE_META.tahallul.locations}
                    defaultPin="end_of_marwa"
                  />
                </>
              )}

              {stage === 'tawaf_wada' && (
                <>
                  <TawafWadaStage />
                  <PinnedDuas
                    title="Duas for Tawaf Wada'"
                    hint="Duas pinned to Tawaf Wada'."
                    locations={STAGE_META.tawaf_wada.locations}
                    defaultPin="tawaf_wada"
                  />
                </>
              )}
            </div>

            {/* Stage navigation */}
            <div className="mt-5 flex items-stretch gap-2">
              {prevStage && (
                <button
                  type="button"
                  onClick={() => goToStage(prevStage)}
                  aria-label={`Previous stage: ${STAGE_META[prevStage].title}`}
                  className="tap-target inline-flex shrink-0 items-center justify-center gap-1 rounded-xl border border-line bg-surface px-3.5 text-sm font-bold text-fg transition-colors hover:border-accent"
                >
                  <ChevronLeft aria-hidden="true" size={18} />
                  Back
                </button>
              )}
              {nextStage ? (
                <button
                  type="button"
                  onClick={() => goToStage(nextStage)}
                  className={[
                    'tap-target inline-flex min-w-0 flex-1 items-center justify-between gap-2 rounded-xl px-4 py-2 text-left transition-colors',
                    done
                      ? 'bg-accent text-accent-fg hover:opacity-90'
                      : 'border border-line bg-surface text-fg hover:border-accent',
                  ].join(' ')}
                >
                  <span className="min-w-0">
                    <span className="block text-[10px] font-bold uppercase tracking-wide opacity-80">
                      Next stage
                    </span>
                    <span className="block truncate text-sm font-bold">{meta.nextLabel}</span>
                  </span>
                  <ChevronRight aria-hidden="true" size={18} className="shrink-0" />
                </button>
              ) : (
                <p className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-line px-4 py-3 text-center text-xs leading-relaxed text-muted">
                  Final stage of the 7-step Umrah flow.
                </p>
              )}
            </div>
          </section>

          <GuardrailNote>
            Counters and checklist ticks save automatically on this device. Religious wording is
            never generated by the app &mdash; vetted duas and rulings come from the official
            Malaysian sources in <span className="font-mono">src/data/*.json</span>.
          </GuardrailNote>

          {/* Large thumb-zone tap bars stay pinned above the BottomNav. */}
          {stage === 'tawaf' && <TawafTapBar record={record} />}
          {stage === 'sai' && <SaiTapBar record={record} />}
        </>
      )}
    </div>
  );
}
