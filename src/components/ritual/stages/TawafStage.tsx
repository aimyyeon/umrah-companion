import { useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { mutateRitual } from '../../../db/ritualRepository';
import { useT } from '../../../lib/i18n';
import { AutoSaveInput } from '../AutoSaveInput';
import { NiyyahCard } from '../NiyyahCard';
import { PinnedDuas, type PinnedDuasVariant } from '../PinnedDuas';
import { TapCounterBar } from '../TapCounterBar';
import type { LocationPin } from '../../../types/umrah';
import type { StageProps } from './stageTypes';

const TAWAF_LOCATIONS: LocationPin[] = ['tawaf'];

type BodyTab = Extract<PinnedDuasVariant, 'verified' | 'personal'>;

const tabClass = (active: boolean) =>
  [
    'tap-target flex items-center justify-center rounded-xl px-3 text-sm font-semibold transition-colors',
    active ? 'bg-accent text-accent-fg shadow-sm' : 'text-muted hover:text-fg',
  ].join(' ');

/** Stage 3 — Tawaf (7 circuits) interactive view. */
export function TawafStage({ record, profile }: StageProps) {
  const { isMs, t } = useT();
  const [bodyTab, setBodyTab] = useState<BodyTab>('verified');

  const lap = record.tawafLap;
  const completed = record.tawafCompleted;
  const paused = record.tawafPausedForWudu;
  const showRamlCue = profile === 'male' && !completed && lap <= 3;

  return (
    <div
      id="tawaf-lap-start"
      className="scroll-mt-[calc(108px+env(safe-area-inset-top,0px))] space-y-3.5"
    >
      {/* Circuit counter */}
      <section className="rounded-2xl border border-line bg-surface p-4">
        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-wider text-muted">
              {t('Circuit counter', 'Pengira pusingan')}
            </p>
            <p className="mt-1 flex items-baseline gap-1.5">
              <span className="text-4xl font-extrabold leading-none tabular-nums">
                {completed ? 7 : lap}
              </span>
              <span className="text-lg font-bold text-muted">/ 7</span>
            </p>
            <p className="mt-1.5 text-sm text-muted">
              {completed
                ? t('Tawaf complete — 7 circuits done.', 'Tawaf selesai — 7 pusingan sempurna.')
                : paused
                  ? t(`Paused at circuit ${lap}.`, `Dijeda pada pusingan ${lap}.`)
                  : t(`On circuit ${lap} of 7`, `Sedang pusingan ${lap} daripada 7`)}
            </p>
          </div>
          {completed && (
            <span className="shrink-0 rounded-full bg-accent px-2.5 py-1 text-[11px] font-bold text-accent-fg">
              {t('Complete', 'Selesai')}
            </span>
          )}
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
                  done
                    ? 'bg-accent'
                    : current
                      ? paused
                        ? 'bg-accent/30'
                        : 'bg-accent/60'
                      : 'bg-surface-2',
                ].join(' ')}
              />
            );
          })}
        </ol>

        {paused && (
          <div className="mt-3 rounded-xl border border-accent/50 bg-accent-soft/50 p-3.5">
            <p className="flex items-center gap-2 text-sm font-bold text-fg">
              <Pause aria-hidden="true" size={15} className="text-accent" />
              {t('Paused for wudu renewal', 'Dijeda untuk memperbaharui wuduk')}
            </p>
            <p className="mt-1 text-sm leading-relaxed text-fg/90">
              {t(
                `Your count is locked at circuit ${lap}. Renew your wudu, then resume from this exact stopping point (or from Rukun Hajar Aswad).`,
                `Kiraan dikunci pada pusingan ${lap}. Perbaharui wuduk anda, kemudian sambung semula dari tempat berhenti ini (atau dari sudut Hajar Aswad).`,
              )}
            </p>
            <label
              htmlFor="tawaf-pause-note"
              className="mt-3 block text-xs font-semibold text-fg"
            >
              {t('Optional note: where did you stop?', 'Nota pilihan: di mana anda berhenti?')}
            </label>
            <AutoSaveInput
              id="tawaf-pause-note"
              value={record.tawafPauseNote ?? ''}
              onSave={(next) =>
                mutateRitual(() => ({ tawafPauseNote: next.trim() ? next : undefined }))
              }
              placeholder={t('e.g. Just after Rukun Yamani', 'cth. Selepas Rukun Yamani')}
              maxLength={120}
              className="mt-1 w-full rounded-xl border border-line bg-bg px-3 py-2.5 text-base text-fg placeholder:text-muted/70 focus:border-accent focus:outline-none"
            />
            <p className="mt-1 text-[11px] text-muted">
              {t('Saved automatically on this device.', 'Disimpan automatik di peranti ini.')}
            </p>
          </div>
        )}

        {!completed && (
          <button
            type="button"
            onClick={() =>
              void mutateRitual((r) => ({ tawafPausedForWudu: !r.tawafPausedForWudu }))
            }
            className={[
              'tap-target mt-3 flex w-full items-center justify-center gap-2 rounded-xl border px-3 text-sm font-bold transition-colors',
              paused
                ? 'border-accent bg-accent text-accent-fg hover:opacity-90'
                : 'border-line bg-bg text-fg hover:border-accent',
            ].join(' ')}
          >
            {paused ? (
              <Play aria-hidden="true" size={17} />
            ) : (
              <Pause aria-hidden="true" size={17} />
            )}
            {paused
              ? t(`Resume from circuit ${lap}`, `Sambung dari pusingan ${lap}`)
              : t('Pause / Renew Wudu', 'Jeda / Perbaharui Wuduk')}
          </button>
        )}
      </section>

      {/* Niyyah for Tawaf Umrah — expanded before/on Circuit 1, 1-tap expandable on later circuits */}
      <NiyyahCard
        duaId="dua-tawaf-niat"
        statusBadge="SUNNAH · QASAD"
        statusBadgeMs="SUNAT · QASAD"
        statusTone="recommended"
        whereCue="At Hajar Aswad · Before Circuit 1"
        whereCueMs="Di Hajar Aswad · Sebelum Pusingan 1"
        defaultExpanded={!completed && lap === 1}
      />

      {/* Stage cues */}
      <section className="rounded-2xl border border-line bg-surface p-4">
        <p className="text-xs font-bold uppercase tracking-wider text-muted">
          {t('Stage cues', 'Panduan pusingan')}
        </p>
        <ul className="mt-2 space-y-2">
          <li className="flex gap-2.5 text-sm leading-relaxed text-fg/90">
            <span
              aria-hidden="true"
              className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-accent"
            />
            <span>
              <span className="font-semibold">
                {t('Before Circuit 1 (Hajar Aswad):', 'Sebelum Pusingan 1 (Hajar Aswad):')}
              </span>{' '}
              {t(
                'Make Niat Tawaf Umrah (above) aligned with the green light marker, then Istilam — “Bismillahi Allahu Akbar”.',
                'Niatkan Tawaf Umrah (di atas) sejajar lampu hijau Hajar Aswad, kemudian Istilam — “Bismillahi Allahu Akbar”.',
              )}
            </span>
          </li>
          <li className="flex gap-2.5 text-sm leading-relaxed text-fg/90">
            <span
              aria-hidden="true"
              className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-accent"
            />
            <span>
              <span className="font-semibold">
                {t(
                  'Between Rukun Yamani and Hajar Aswad:',
                  'Antara Rukun Yamani dan Hajar Aswad:',
                )}
              </span>{' '}
              {t(
                'Recite the Sunnah dua Rabbana Atina in the Verified tab below.',
                'Baca doa sunnah Rabbana Atina pada tab Sahih di bawah.',
              )}
            </span>
          </li>
        </ul>

        {showRamlCue && (
          <div className="mt-3 rounded-xl border border-accent/40 bg-accent-soft/50 px-3 py-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-accent px-2.5 py-0.5 text-[11px] font-bold text-accent-fg">
                Raml
              </span>
              <span className="rounded-full bg-accent px-2.5 py-0.5 text-[11px] font-bold text-accent-fg">
                Idtiba&rsquo;
              </span>
              <span className="text-xs font-semibold text-fg">
                {t('Rounds 1–3', 'Pusingan 1–3')}
              </span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-muted">
              {t(
                "Men's cue for the first three circuits. Hidden on the Female profile.",
                'Sunat bagi lelaki pada 3 pusingan pertama. Disembunyikan pada profil Wanita.',
              )}
            </p>
          </div>
        )}
      </section>

      {/* Circuit body switcher */}
      <div className="space-y-2.5">
        <div
          role="tablist"
          aria-label={t('Tawaf duas source', 'Sumber doa Tawaf')}
          className="grid grid-cols-2 gap-1.5 rounded-2xl border border-line bg-surface p-1.5"
        >
          <button
            type="button"
            role="tab"
            id="tawaf-tab-verified"
            aria-selected={bodyTab === 'verified'}
            aria-controls="tawaf-panel-verified"
            onClick={() => setBodyTab('verified')}
            className={tabClass(bodyTab === 'verified')}
          >
            {t('Verified', 'Sahih')}
          </button>
          <button
            type="button"
            role="tab"
            id="tawaf-tab-personal"
            aria-selected={bodyTab === 'personal'}
            aria-controls="tawaf-panel-personal"
            onClick={() => setBodyTab('personal')}
            className={tabClass(bodyTab === 'personal')}
          >
            {t('My pinned', 'Doa dipin')}
          </button>
        </div>

        {bodyTab === 'verified' ? (
          <div id="tawaf-panel-verified" role="tabpanel" aria-labelledby="tawaf-tab-verified">
            <PinnedDuas
              title={t('Verified general duas & zikr', 'Doa & zikir umum yang sahih')}
              hint={
                isMs
                  ? 'Doa al-Quran & Nabawi yang sahih termasuk doa antara Rukun Yamani dan Hajar Aswad.'
                  : 'Quranic and Prophetic duas with trusted sources, including the Sunnah dua between Rukun Yamani and Hajar Aswad.'
              }
              locations={TAWAF_LOCATIONS}
              defaultPin="tawaf"
              variant="verified"
            />
          </div>
        ) : (
          <div id="tawaf-panel-personal" role="tabpanel" aria-labelledby="tawaf-tab-personal">
            <PinnedDuas
              title={t('My pinned personal duas', 'Doa peribadi saya untuk Tawaf')}
              hint={t(
                'Your own duas pinned to Tawaf. Edit or add one right here while you queue.',
                'Doa peribadi anda yang dipin untuk Tawaf. Tambah atau sunting terus di sini.',
              )}
              locations={TAWAF_LOCATIONS}
              defaultPin="tawaf"
              variant="personal"
            />
          </div>
        )}
      </div>
    </div>
  );
}

export function TawafTapBar({ record }: { record: StageProps['record'] }) {
  const { t } = useT();
  const lap = record.tawafLap;
  const completed = record.tawafCompleted;
  const paused = record.tawafPausedForWudu;

  const actionLabel =
    lap >= 7
      ? t('Circuit 7 done — finish Tawaf', 'Pusingan 7 selesai — tamatkan Tawaf')
      : t(`Circuit ${lap} done — tap here`, `Pusingan ${lap} selesai — ketik sini`);
  const recordedLabel = t(`Circuit ${lap} recorded`, `Pusingan ${lap} direkod`);
  const disabledLabel = paused
    ? t(`Paused — count locked at circuit ${lap}`, `Dijeda — kiraan dikunci pada pusingan ${lap}`)
    : t('Tawaf complete · 7 circuits', 'Tawaf selesai · 7 pusingan');
  const canUndo = !paused && (completed || lap > 1);

  const handleTap = async () => {
    await mutateRitual((r) => {
      if (r.tawafCompleted || r.tawafPausedForWudu) return {};
      if (r.tawafLap >= 7) return { tawafCompleted: true };
      return { tawafLap: r.tawafLap + 1 };
    });
    window.requestAnimationFrame(() => {
      const anchor = document.getElementById('tawaf-lap-start');
      if (anchor) {
        anchor.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
  };

  const handleUndo = async () => {
    await mutateRitual((r) => {
      if (r.tawafPausedForWudu) return {};
      if (r.tawafCompleted) return { tawafCompleted: false };
      if (r.tawafLap > 1) return { tawafLap: r.tawafLap - 1 };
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
      tapDisabled={paused || completed}
      disabledLabel={disabledLabel}
    />
  );
}

export default TawafStage;
