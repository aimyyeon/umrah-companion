import { useT } from '../../../lib/i18n';

/** Stage 2 — Entering Masjid al-Haram & First Sight of Kaaba. */
export function HaramEntryStage() {
  const { isMs, t } = useT();

  return (
    <section className="rounded-2xl border border-line bg-surface p-4">
      <p className="text-xs font-bold uppercase tracking-wider text-muted">
        {t('First sight', 'Pandangan pertama')}
      </p>
      <p className="mt-1.5 text-sm leading-relaxed text-fg/90">
        {isMs ? (
          <>
            Sebaik melangkah masuk ke Masjidil Haram dan Kaabah mula kelihatan, berhenti sejenak di
            tempat selamat untuk berdoa. Semua doa yang dipin pada{' '}
            <span className="font-semibold">Melihat Kaabah Kali Pertama</span> dipaparkan secara
            automatik di bawah.
          </>
        ) : (
          <>
            As you enter Masjid al-Haram and the Kaaba first comes into view, pause and make your
            duas for this moment. Anything pinned to{' '}
            <span className="font-semibold">First sight of Kaaba</span> is surfaced automatically
            below.
          </>
        )}
      </p>
    </section>
  );
}

export default HaramEntryStage;
