import { useCallback, useEffect, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Box, ChevronLeft, ChevronRight, Play } from 'lucide-react';
import { useSettings } from '../context/SettingsContext';
import { GuardrailNote, PageHeader, ProfileToggle } from '../components/ui';
import { StageStepper } from '../components/ritual/StageStepper';
import { PinnedDuas } from '../components/ritual/PinnedDuas';
import { PinnedSolatSunat } from '../components/ritual/PinnedSolatSunat';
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
import { useT } from '../lib/i18n';
import {
  RITUAL_STAGES,
  TOTAL_STAGES,
  getStageMeta,
  isRitualStage,
  stageIndex,
  type RitualStage,
} from '../lib/ritualConstants';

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

export default function RitualPage() {
  const { settings } = useSettings();
  const { lang, t } = useT();
  const profile = settings.profile;
  const [searchParams, setSearchParams] = useSearchParams();

  const requestedStage = searchParams.get('stage');
  useEffect(() => {
    if (requestedStage && isRitualStage(requestedStage)) {
      void mutateRitual(() => ({ currentStage: requestedStage }));
      const next = new URLSearchParams(searchParams);
      next.delete('stage');
      setSearchParams(next, { replace: true });
    }
  }, [requestedStage, searchParams, setSearchParams]);

  const loaded = useLiveQuery(async () => ({ record: await loadRitualRecord() }), []);
  const isLoading = loaded === undefined;
  const record = useMemo(() => loaded?.record ?? defaultRitualRecord(), [loaded]);

  const stage: RitualStage = isRitualStage(record.currentStage)
    ? record.currentStage
    : RITUAL_STAGES[0];
  const meta = getStageMeta(stage, lang);
  const index = stageIndex(stage);
  const prevStage = index > 0 ? RITUAL_STAGES[index - 1] : null;
  const nextStage = index < TOTAL_STAGES - 1 ? RITUAL_STAGES[index + 1] : null;
  const done = isStageDone(stage, record);

  const goToStage = useCallback((target: RitualStage) => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    void mutateRitual(() => ({ currentStage: target }));
  }, []);

  const hasTapCounter = stage === 'tawaf' || stage === 'sai';

  return (
    <div className={hasTapCounter ? 'pb-28' : 'pb-16'}>
      {/* Always-visible bright 3D Practice Mode CTA at the very top of /ritual */}
      <div className="mb-4">
        <Link
          to="/ritual/practice"
          className="tap-target flex w-full items-center justify-between gap-3 rounded-2xl bg-accent px-4 py-3 text-accent-fg shadow-md transition-opacity hover:opacity-95 active:opacity-90"
        >
          <span className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-black/15">
              <Box aria-hidden="true" size={19} />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-extrabold leading-tight">
                {t("Let's Practice Now (3D)", 'Latihan Sekarang (3D)')}
              </span>
              <span className="block truncate text-[11px] font-medium opacity-85">
                {t(
                  'Interactive 3D Umrah walkthrough · Safe rehearsal mode',
                  'Panduan latihan 3D interaktif · Tidak ubah rekod ibadah',
                )}
              </span>
            </span>
          </span>
          <Play aria-hidden="true" size={18} className="shrink-0 fill-current" />
        </Link>
      </div>

      <PageHeader
        title={t('Ritual Companion', 'Panduan Ibadah')}
        action={<ProfileToggle />}
        subtitle={t(
          "One-handed guide from Miqat to Tawaf Wada'. Every tap and tick is saved on this device.",
          "Panduan sebelah tangan dari Miqat hingga Tawaf Wada'. Setiap ketikan disimpan di peranti ini.",
        )}
      />

      <div className="mb-4">
        <StageStepper stage={stage} onSelect={goToStage} />
      </div>

      {isLoading ? (
        <p className="rounded-2xl border border-line bg-surface px-4 py-8 text-center text-sm text-muted">
          {t('Loading your ritual progress…', 'Memuatkan kemajuan ibadah…')}
        </p>
      ) : (
        <>
          <section aria-labelledby="stage-heading">
            <div className="mb-3">
              <p className="text-xs font-bold uppercase tracking-wider text-accent">
                {t(`Stage ${meta.step} of ${TOTAL_STAGES}`, `Tahap ${meta.step} daripada ${TOTAL_STAGES}`)}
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
                  <PinnedSolatSunat stage="miqat" />
                  <PinnedDuas
                    title={t('Duas at the Miqat', 'Doa & lafaz di Miqat')}
                    hint={t(
                      'Niat Umrah, Niat Bersyarat, Talbiyah, and your own Miqat duas.',
                      'Niat Umrah, Niat Bersyarat, Talbiyah dan doa peribadi Miqat anda.',
                    )}
                    locations={meta.locations}
                    defaultPin="miqat"
                  />
                </>
              )}

              {stage === 'haram_entry' && (
                <>
                  <HaramEntryStage />
                  <PinnedSolatSunat stage="haram_entry" />
                  <PinnedDuas
                    title={t('At the first sight of the Kaaba', 'Doa masuk masjid & melihat Kaabah')}
                    hint={t(
                      'Duas pinned to First sight of Kaaba — verified and personal.',
                      'Doa sahih dan peribadi untuk pandangan pertama Kaabah.',
                    )}
                    locations={meta.locations}
                    defaultPin="first_sight_kaaba"
                  />
                </>
              )}

              {stage === 'tawaf' && <TawafStage record={record} profile={profile} />}

              {stage === 'post_tawaf' && (
                <>
                  <PostTawafStage />
                  <PinnedSolatSunat stage="post_tawaf" />
                  <PinnedDuas
                    title={t('Multazam & Zamzam duas', 'Doa Multazam & Zamzam')}
                    hint={t(
                      'Duas pinned to Multazam or Zamzam.',
                      'Doa sahih dan peribadi untuk Multazam dan air Zamzam.',
                    )}
                    locations={meta.locations}
                    defaultPin="multazam"
                  />
                </>
              )}

              {stage === 'sai' && <SaiStage record={record} profile={profile} />}

              {stage === 'tahallul' && (
                <>
                  <TahallulStage record={record} profile={profile} />
                  <PinnedDuas
                    title={t('Duas at the end of Marwa', 'Doa di hujung Marwa')}
                    hint={t('Duas pinned to End of Marwa.', 'Doa yang dipin untuk hujung Marwa.')}
                    locations={meta.locations}
                    defaultPin="end_of_marwa"
                  />
                </>
              )}

              {stage === 'tawaf_wada' && (
                <>
                  <TawafWadaStage />
                  <PinnedSolatSunat stage="tawaf_wada" />
                  <PinnedDuas
                    title={t("Duas for Tawaf Wada'", "Doa untuk Tawaf Wada'")}
                    hint={t("Duas pinned to Tawaf Wada'.", "Doa yang dipin untuk Tawaf Wada'.")}
                    locations={meta.locations}
                    defaultPin="tawaf_wada"
                  />
                </>
              )}
            </div>

          </section>

          <GuardrailNote>
            {t(
              'Counters, checklist ticks, and personal duas save automatically on this device and work in Airplane Mode.',
              'Pengira pusingan, semakan dan doa peribadi disimpan automatik di peranti ini dan berfungsi dalam Mod Pesawat.',
            )}
          </GuardrailNote>

          {/* Always-visible bottom dock above BottomNav: Tawaf/Sa'ie lap button + Stage navigation */}
          <div className="fixed inset-x-0 bottom-[calc(60px+env(safe-area-inset-bottom,0px))] z-30 border-t border-line bg-bg/95 px-3 py-2 backdrop-blur supports-[backdrop-filter]:bg-bg/90">
            <div className="mx-auto max-w-lg space-y-1.5">
              {stage === 'tawaf' && <TawafTapBar record={record} />}
              {stage === 'sai' && <SaiTapBar record={record} />}

              <div className="flex items-stretch gap-1.5">
                {prevStage && (
                  <button
                    type="button"
                    onClick={() => goToStage(prevStage)}
                    aria-label={`${t('Previous stage', 'Tahap sebelum')}: ${getStageMeta(prevStage, lang).title}`}
                    className="inline-flex min-h-[36px] shrink-0 items-center justify-center gap-1 rounded-xl border border-line bg-surface px-3 text-xs font-bold text-fg transition-colors hover:border-accent"
                  >
                    <ChevronLeft aria-hidden="true" size={15} />
                    {t('Back', 'Kembali')}
                  </button>
                )}
                {nextStage ? (
                  <button
                    type="button"
                    onClick={() => goToStage(nextStage)}
                    className={[
                      'inline-flex min-h-[36px] min-w-0 flex-1 items-center justify-between gap-2 rounded-xl px-3 py-1 text-left transition-colors',
                      done
                        ? 'bg-accent text-accent-fg hover:opacity-90'
                        : 'border border-line bg-surface text-fg hover:border-accent',
                    ].join(' ')}
                  >
                    <span className="flex min-w-0 items-baseline gap-1.5 truncate">
                      <span className="shrink-0 text-[10px] font-bold uppercase tracking-wide opacity-75">
                        {t('Next:', 'Seterusnya:')}
                      </span>
                      <span className="truncate text-xs font-bold">{meta.nextLabel}</span>
                    </span>
                    <ChevronRight aria-hidden="true" size={16} className="shrink-0" />
                  </button>
                ) : (
                  <p className="flex min-h-[36px] flex-1 items-center justify-center rounded-xl border border-dashed border-line px-3 text-center text-[11px] font-medium text-muted">
                    {t(
                      'Final stage of the 7-step Umrah flow.',
                      'Tahap akhir aliran 7 langkah Umrah.',
                    )}
                  </p>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
