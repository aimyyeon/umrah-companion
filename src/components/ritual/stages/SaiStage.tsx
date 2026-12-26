import { RotateCcw } from 'lucide-react';
import { mutateRitual } from '../../../db/ritualRepository';
import { useT } from '../../../lib/i18n';
import { NiyyahCard } from '../NiyyahCard';
import { PinnedDuas } from '../PinnedDuas';
import { TapCounterBar } from '../TapCounterBar';
import type { LocationPin } from '../../../types/umrah';
import type { StageProps } from './stageTypes';

const SAI_LOCATIONS: LocationPin[] = ['safa_marwa'];

/** Stage 5 — Sa'ie (7 laps: Safa ↔ Marwa). */
export function SaiStage({ record }: StageProps) {
  const { t } = useT();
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
    <div
      id="sai-lap-start"
      className="scroll-mt-[calc(108px+env(safe-area-inset-top,0px))] space-y-3.5"
    >
      {/* Lap counter + direction indicator */}
      <section className="rounded-2xl border border-line bg-surface p-4">
        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-wider text-muted">
              {t('Lap counter', 'Pengira pusingan')}
            </p>
            <p className="mt-1 flex items-baseline gap-1.5">
              <span className="text-4xl font-extrabold leading-none tabular-nums">
                {completed ? 7 : lap}
              </span>
              <span className="text-lg font-bold text-muted">/ 7</span>
            </p>
            <p className="mt-1.5 text-sm text-muted">
              {completed
                ? t("Sa'ie complete — 7 laps done.", "Sa'ie selesai — 7 pusingan sempurna.")
                : t(`Lap ${lap} of 7 · ${from} → ${to}`, `Pusingan ${lap} daripada 7 · ${from} → ${to}`)}
            </p>
          </div>
          {completed && (
            <span className="shrink-0 rounded-full bg-accent px-2.5 py-1 text-[11px] font-bold text-accent-fg">
              {t('Complete', 'Selesai')}
            </span>
          )}
        </div>

        <div
          role="group"
          aria-label={t('Lap direction indicator', 'Penunjuk arah pusingan')}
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
              {t('Odd laps · 1, 3, 5, 7', 'Ganjil · 1, 3, 5, 7')}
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
              {t('Even laps · 2, 4, 6', 'Genap · 2, 4, 6')}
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

      {/* Niyyah for Sa'ie Umrah — expanded on Lap 1 at Safa, 1-tap expandable on Laps 2..7 */}
      <NiyyahCard
        duaId="dua-sai-niat"
        statusBadge="SUNNAH · QASAD"
        statusBadgeMs="SUNAT · QASAD"
        statusTone="recommended"
        whereCue="At Bukit Safa · Before Lap 1"
        whereCueMs="Di Bukit Safa · Sebelum Pusingan 1"
        defaultExpanded={!completed && lap === 1}
      />

      {completed ? (
        <section
          role="status"
          className="rounded-2xl border border-accent/50 bg-accent-soft/50 p-4"
        >
          <p className="text-sm font-bold">
            {t('End of lap 7 — you are at Marwa.', 'Tamat pusingan 7 — anda berada di Marwa.')}
          </p>
          <p className="mt-1 text-sm leading-relaxed text-fg/90">
            {t(
              "Sa'ie is complete. Continue to Tahallul to verify your hair-cutting and exit Ihram.",
              "Sa'ie telah selesai. Teruskan ke tahap Tahallul untuk mengesahkan guntingan rambut dan keluar daripada Ihram.",
            )}
          </p>
        </section>
      ) : (
        <>
          {lap === 1 && (
            <section className="rounded-2xl border border-accent/40 bg-accent-soft/40 p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-accent">
                {t('Approaching Safa · Lap 1', 'Menghampiri Safa · Pusingan 1')}
              </p>
              <p className="mt-1 text-sm leading-relaxed text-fg/90">
                {t(
                  "Recite the Safa verse (Surah al-Baqarah 2:158) from the pinned Sa'ie duas below as you approach Safa.",
                  "Baca ayat Safa (Surah al-Baqarah 2:158) daripada kad doa Sa'ie di bawah ketika menghampiri Bukit Safa.",
                )}
              </p>
            </section>
          )}

          <section className="rounded-2xl border border-line bg-surface p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-muted">
              {t(`At the top of ${from} · before lap ${lap}`, `Di atas ${from} · sebelum pusingan ${lap}`)}
            </p>
            <p className="mt-1 text-sm leading-relaxed text-fg/90">
              {t(
                'Face the Qibla and use the 3× Sunnah Takbir / Tahlil repetition tracker.',
                'Hadap kiblat dan gunakan pengira 3× ulangan Takbir / Tahlil Sunnah di bawah.',
              )}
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
                {topCount >= 3
                  ? t('3 of 3 complete', '3 daripada 3 selesai')
                  : t(`Tap repetition ${topCount + 1} of 3`, `Ketik ulangan ${topCount + 1} daripada 3`)}
              </button>
              <button
                type="button"
                onClick={resetTop}
                disabled={topCount === 0}
                aria-label={t('Reset repetition tracker', 'Set semula pengira ulangan')}
                title={t('Reset repetition tracker', 'Set semula pengira ulangan')}
                className="tap-target flex shrink-0 items-center justify-center rounded-xl border border-line bg-bg px-3 text-fg transition-colors hover:border-accent disabled:cursor-not-allowed disabled:opacity-35"
              >
                <RotateCcw aria-hidden="true" size={17} />
              </button>
            </div>

            <p aria-live="polite" className="mt-2 text-xs text-muted">
              {topCount >= 3
                ? t(
                    '3 of 3 recorded. Begin the lap when ready.',
                    '3 daripada 3 direkod. Mulakan langkah apabila bersedia.',
                  )
                : t(`${topCount} of 3 recorded at ${from}.`, `${topCount} daripada 3 direkod di ${from}.`)}
            </p>
          </section>
        </>
      )}

      <PinnedDuas
        title={t("Pinned Sa'ie duas", "Doa & zikir Sa'ie")}
        hint={t(
          "Duas pinned to Sa'ie (Safa ↔ Marwa), including your personal duas. Add or edit inline while you pause at Safa or Marwa.",
          "Doa yang dipin untuk Sa'ie (Safa ↔ Marwa) termasuk doa peribadi anda. Tambah atau sunting terus di sini.",
        )}
        locations={SAI_LOCATIONS}
        defaultPin="safa_marwa"
        variant="all"
      />
    </div>
  );
}

export function SaiTapBar({ record }: { record: StageProps['record'] }) {
  const { t } = useT();
  const lap = record.saiLap;
  const completed = record.saiCompleted;
  const odd = lap % 2 === 1;
  const destination = odd ? 'Marwa' : 'Safa';

  const actionLabel =
    lap >= 7
      ? t('Reached Marwa — finish lap 7', 'Tiba di Marwa — tamatkan pusingan 7')
      : t(`Reached ${destination} — complete lap ${lap}`, `Tiba di ${destination} — selesai pusingan ${lap}`);
  const recordedLabel = t(`Lap ${lap} recorded`, `Pusingan ${lap} direkod`);
  const canUndo = completed || lap > 1;

  const handleTap = async () => {
    await mutateRitual((r) => {
      if (r.saiCompleted) return {};
      if (r.saiLap >= 7) return { saiCompleted: true, saiTopCounter: 0 };
      return { saiLap: r.saiLap + 1, saiTopCounter: 0 };
    });
    window.requestAnimationFrame(() => {
      const anchor = document.getElementById('sai-lap-start');
      if (anchor) {
        anchor.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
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
      disabledLabel={t("Sa'ie complete · 7 laps", "Sa'ie selesai · 7 pusingan")}
    />
  );
}

export default SaiStage;
