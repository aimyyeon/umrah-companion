import { RotateCcw } from 'lucide-react';
import { mutateRitual } from '../../../db/ritualRepository';
import { PinnedDuas } from '../PinnedDuas';
import { TapCounterBar } from '../TapCounterBar';
import type { LocationPin } from '../../../types/umrah';
import type { StageProps } from './stageTypes';

const SAI_LOCATIONS: LocationPin[] = ['safa_marwa'];

/** Stage 5 — Sa'ie (7 laps: Safa ↔ Marwa). */
export function SaiStage({ record }: StageProps) {
  const lap = record.saiLap;
  const completed = record.saiCompleted;
  const odd = lap % 2 === 1;
  const from = odd ? 'Safa' : 'Marwa';
  const to = odd ? 'Marwa' : 'Safa';
  const topCount = record.saiTopCounter;

  const bumpTop = () => {
    void mutateRitual((r) => {
      if (r.saiCompleted || r.saiTopCounter >= 3) return {};
      return { saiTopCounter: r.saiTopCounter + 1 };
    });
  };

  const resetTop = () => {
    void mutateRitual((r) => (r.saiTopCounter === 0 ? {} : { saiTopCounter: 0 }));
  };

  return (
    <div className="space-y-3.5">
      {/* Lap counter + direction indicator */}
      <section className="rounded-2xl border border-line bg-surface p-4">
        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-wider text-muted">Lap counter</p>
            <p className="mt-1 flex items-baseline gap-1.5">
              <span className="text-4xl font-extrabold leading-none tabular-nums">
                {completed ? 7 : lap}
              </span>
              <span className="text-lg font-bold text-muted">/ 7</span>
            </p>
            <p className="mt-1.5 text-sm text-muted">
              {completed
                ? "Sa'ie complete — 7 laps done."
                : `Lap ${lap} of 7 \u00b7 ${from} \u2192 ${to}`}
            </p>
          </div>
          {completed && (
            <span className="shrink-0 rounded-full bg-accent px-2.5 py-1 text-[11px] font-bold text-accent-fg">
              Complete
            </span>
          )}
        </div>

        <div
          role="group"
          aria-label="Lap direction indicator"
          className="mt-3 grid grid-cols-2 gap-1.5"
        >
          <div
            className={[
              'rounded-xl border px-2.5 py-2 text-center text-xs font-bold transition-colors',
              !completed && odd
                ? 'border-accent bg-accent-soft text-fg'
                : 'border-line bg-bg text-muted',
            ].join(' ')}
          >
            Safa <span aria-hidden="true">&rarr;</span> Marwa
            <span className="mt-0.5 block text-[10px] font-semibold uppercase tracking-wide opacity-70">
              Odd laps &middot; 1, 3, 5, 7
            </span>
          </div>
          <div
            className={[
              'rounded-xl border px-2.5 py-2 text-center text-xs font-bold transition-colors',
              !completed && !odd
                ? 'border-accent bg-accent-soft text-fg'
                : 'border-line bg-bg text-muted',
            ].join(' ')}
          >
            Marwa <span aria-hidden="true">&rarr;</span> Safa
            <span className="mt-0.5 block text-[10px] font-semibold uppercase tracking-wide opacity-70">
              Even laps &middot; 2, 4, 6
            </span>
          </div>
        </div>

        <ol className="mt-3 flex items-center gap-1.5" aria-hidden="true">
          {Array.from({ length: 7 }, (_, index) => {
            const step = index + 1;
            const done = completed || step < lap;
            const current = !completed && step === lap;
            return (
              <li
                key={step}
                className={[
                  'h-2 flex-1 rounded-full transition-colors',
                  done ? 'bg-accent' : current ? 'bg-accent/60' : 'bg-surface-2',
                ].join(' ')}
              />
            );
          })}
        </ol>
      </section>

      {completed ? (
        <section
          role="status"
          className="rounded-2xl border border-accent/50 bg-accent-soft/50 p-4"
        >
          <p className="text-sm font-bold">End of lap 7 — you are at Marwa.</p>
          <p className="mt-1 text-sm leading-relaxed text-fg/90">
            Sa&rsquo;ie is complete. Continue to Tahallul to verify your hair-cutting and exit
            Ihram.
          </p>
        </section>
      ) : (
        <>
          {lap === 1 && (
            <section className="rounded-2xl border border-accent/40 bg-accent-soft/40 p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-accent">
                Approaching Safa &middot; Lap 1
              </p>
              <p className="mt-1 text-sm leading-relaxed text-fg/90">
                The Safa verse cue is shown from vetted content in the pinned Sa&rsquo;ie duas below
                once added from official sources. The app never generates religious wording.
              </p>
            </section>
          )}

          <section className="rounded-2xl border border-line bg-surface p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-muted">
              At the top of {from} &middot; before lap {lap}
            </p>
            <p className="mt-1 text-sm leading-relaxed text-fg/90">
              Face the Qibla and use the 3&times; Sunnah Takbir / Tahlil repetition tracker.
            </p>

            <div className="mt-3 flex items-center gap-2">
              {[1, 2, 3].map((n) => {
                const filled = topCount >= n;
                return (
                  <span
                    key={n}
                    aria-hidden="true"
                    className={[
                      'flex h-9 flex-1 items-center justify-center rounded-xl border text-sm font-extrabold tabular-nums transition-colors',
                      filled
                        ? 'border-accent bg-accent text-accent-fg'
                        : 'border-line bg-bg text-muted',
                    ].join(' ')}
                  >
                    {n}
                  </span>
                );
              })}
            </div>

            <div className="mt-2.5 flex items-center gap-2">
              <button
                type="button"
                onClick={bumpTop}
                disabled={topCount >= 3}
                className="tap-target flex flex-1 items-center justify-center rounded-xl bg-accent px-3 text-sm font-bold text-accent-fg transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-35"
              >
                {topCount >= 3 ? '3 of 3 complete' : `Tap repetition ${topCount + 1} of 3`}
              </button>
              <button
                type="button"
                onClick={resetTop}
                disabled={topCount === 0}
                aria-label="Reset repetition tracker"
                title="Reset repetition tracker"
                className="tap-target flex shrink-0 items-center justify-center rounded-xl border border-line bg-bg px-3 text-fg transition-colors hover:border-accent disabled:cursor-not-allowed disabled:opacity-35"
              >
                <RotateCcw aria-hidden="true" size={17} />
              </button>
            </div>

            <p aria-live="polite" className="mt-2 text-xs text-muted">
              {topCount >= 3
                ? '3 of 3 recorded. Begin the lap when ready.'
                : `${topCount} of 3 recorded at ${from}.`}
            </p>
          </section>
        </>
      )}

      <PinnedDuas
        title="Pinned Sa'ie duas"
        hint="Duas pinned to Sa'ie (Safa ↔ Marwa), including your personal duas. Add or edit inline while you pause at Safa or Marwa."
        locations={SAI_LOCATIONS}
        defaultPin="safa_marwa"
        variant="all"
      />
    </div>
  );
}

/**
 * Sticky bottom tap zone for Sa'ie. Odd laps end at Marwa, even laps at Safa.
 */
export function SaiTapBar({ record }: { record: StageProps['record'] }) {
  const lap = record.saiLap;
  const completed = record.saiCompleted;
  const odd = lap % 2 === 1;
  const destination = odd ? 'Marwa' : 'Safa';

  const actionLabel =
    lap >= 7
      ? 'Reached Marwa — finish lap 7'
      : `Reached ${destination} — complete lap ${lap}`;
  const recordedLabel = `Lap ${lap} recorded`;
  const canUndo = completed || lap > 1;

  const handleTap = async () => {
    await mutateRitual((r) => {
      if (r.saiCompleted) return {};
      if (r.saiLap >= 7) return { saiCompleted: true, saiTopCounter: 0 };
      return { saiLap: r.saiLap + 1, saiTopCounter: 0 };
    });
  };

  const handleUndo = async () => {
    await mutateRitual((r) => {
      if (r.saiCompleted) return { saiCompleted: false };
      if (r.saiLap > 1) return { saiLap: r.saiLap - 1, saiTopCounter: 0 };
      return {};
    });
  };

  return (
    <TapCounterBar
      actionLabel={actionLabel}
      recordedLabel={recordedLabel}
      onTap={handleTap}
      onUndo={handleUndo}
      canUndo={canUndo}
      tapDisabled={completed}
      disabledLabel="Sa'ie complete · 7 laps"
    />
  );
}

export default SaiStage;
