import { useEffect, useRef, useState } from 'react';
import { ExternalLink, RotateCcw } from 'lucide-react';
import { resetRitualProgress } from '../../../db/ritualRepository';
import { useT } from '../../../lib/i18n';
import { NiyyahCard } from '../NiyyahCard';

/** Stage 7 — Tawaf Wada' (final stage before leaving Mecca). */
export function TawafWadaStage() {
  const { isMs, t } = useT();
  const [resetArmed, setResetArmed] = useState(false);
  const resetTimer = useRef<number | null>(null);

  const allowed = isMs
    ? [
        'Solat sunat Tawaf',
        'Berdoa di Multazam',
        'Solat fardu berjemaah',
        'Mengambil bagasi di hotel',
        'Makan atau minum',
        'Menunggu bas / pengangkutan yang lewat',
      ]
    : [
        'Sunnah tawaf prayer',
        'Dua at Multazam',
        'Obligatory congregational prayer',
        'Collecting luggage at the hotel',
        'Eating',
        'Waiting for delayed transport',
      ];

  const disallowed = isMs
    ? ['Berlengah untuk membeli-belah atau bersiar-siar']
    : ['Lingering for shopping or sightseeing'];

  useEffect(() => {
    return () => {
      if (resetTimer.current !== null) window.clearTimeout(resetTimer.current);
    };
  }, []);

  const handleReset = () => {
    if (!resetArmed) {
      setResetArmed(true);
      if (resetTimer.current !== null) window.clearTimeout(resetTimer.current);
      resetTimer.current = window.setTimeout(() => setResetArmed(false), 4000);
      return;
    }
    if (resetTimer.current !== null) window.clearTimeout(resetTimer.current);
    resetTimer.current = null;
    setResetArmed(false);
    void resetRitualProgress();
  };

  return (
    <div className="space-y-3.5">
      <section className="rounded-2xl border border-line bg-surface p-4">
        <p className="text-xs font-bold uppercase tracking-wider text-muted">
          {t('Before leaving Mecca', 'Sebelum meninggalkan Makkah')}
        </p>
        <p className="mt-1.5 text-sm leading-relaxed text-fg/90">
          {isMs ? (
            <>
              Tunaikan Tawaf Wada&rsquo; sebagai tawaf selamat tinggal sebelum bertolak dari Makkah
              &mdash; termasuk perjalanan ke <span className="font-semibold">Taif</span>,{' '}
              <span className="font-semibold">Madinah</span>, atau{' '}
              <span className="font-semibold">Jeddah</span>.
            </>
          ) : (
            <>
              Perform Tawaf Wada&rsquo; as your farewell tawaf before departing Mecca — including
              trips to <span className="font-semibold">Taif</span>,{' '}
              <span className="font-semibold">Madinah</span>, or{' '}
              <span className="font-semibold">Jeddah</span>.
            </>
          )}
        </p>
        <div className="mt-2 rounded-xl bg-surface-2 px-3 py-2 text-xs leading-relaxed text-muted">
          <p>
            {t(
              "Shafi'i ruling: Tawaf Wada' is Wajib before leaving Mecca for a journey beyond 2 marhalah (~81–89 km), including Taif, Madinah and Jeddah, unless exempted (e.g. menstruating women). Source: Pejabat Mufti WP — Al-Kafi #1789.",
              "Hukum Mazhab Syafi'i: Tawaf Wada' adalah Wajib sebelum keluar dari Makkah sejauh melebihi 2 marhalah (~81–91 km), termasuk ke Taif, Madinah dan Jeddah, kecuali golongan uzur seperti wanita haid. Sumber: Pejabat Mufti WP — Al-Kafi #1789.",
            )}
          </p>
          <a
            href="https://www.muftiwp.gov.my/ms/artikel/al-kafi-li-al-fatawi/4756-al-kafi-1789-hukum-tawaf-wada-musafir-ke-taif"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1 inline-flex items-center gap-1 font-semibold text-accent underline underline-offset-2 hover:opacity-80"
          >
            {t('Pejabat Mufti WP — Al-Kafi #1789', 'Pejabat Mufti WP — Al-Kafi #1789')}
            <ExternalLink aria-hidden="true" size={11} />
          </a>
        </div>
      </section>

      {/* Niyyah for Tawaf Wada' — Syarat Sah in Mazhab Syafi'i */}
      <NiyyahCard
        duaId="dua-tawaf-wada-niat"
        statusBadge="SYARAT SAH"
        statusBadgeMs="SYARAT SAH"
        statusTone="required"
        whereCue="At Hajar Aswad · Before Circuit 1"
        whereCueMs="Di Hajar Aswad · Sebelum Pusingan 1"
        defaultExpanded={true}
      />

      <section className="rounded-2xl border border-line bg-surface p-4">
        <h3 className="text-sm font-bold">
          {t("Post-Tawaf Wada' do's & don'ts", "Perkara dibenarkan & dielakkan selepas Tawaf Wada'")}
        </h3>
        <p className="mt-0.5 text-xs leading-relaxed text-muted">
          {t(
            'Based on Bayan Li al-Haj Siri 37 (Pejabat Mufti WP).',
            'Berdasarkan Bayan Li al-Haj Siri 37 (Pejabat Mufti WP).',
          )}
        </p>

        <div className="mt-3 rounded-xl border border-accent/40 bg-accent-soft/40 p-3.5">
          <p className="text-xs font-bold uppercase tracking-wide text-accent">
            {t("Permissible after Tawaf Wada'", "Diharuskan selepas Tawaf Wada'")}
          </p>
          <ul className="mt-2 space-y-1.5">
            {allowed.map((item) => (
              <li key={item} className="flex gap-2 text-sm leading-relaxed text-fg/90">
                <span
                  aria-hidden="true"
                  className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-accent"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-2.5 rounded-xl border border-danger/40 bg-danger/10 p-3.5">
          <p className="text-xs font-bold uppercase tracking-wide text-danger">
            {t('Avoid', 'Elakkan')}
          </p>
          <ul className="mt-2 space-y-1.5">
            {disallowed.map((item) => (
              <li key={item} className="flex gap-2 text-sm leading-relaxed text-fg/90">
                <span
                  aria-hidden="true"
                  className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-danger"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="rounded-2xl border border-dashed border-line p-4">
        <h3 className="text-sm font-bold">
          {t('Completed your Umrah?', 'Sudah selesai Umrah?')}
        </h3>
        <p className="mt-1 text-sm leading-relaxed text-muted">
          {t(
            'Start fresh for your next Umrah. This clears the stage, lap counters, Tahallul checks and the Rawdah checklist on this device. Your duas are never touched.',
            'Mula baharu untuk Umrah seterusnya. Ini hanya mengosongkan tahap, pengira pusingan, semakan Tahallul dan senarai Raudhah. Doa anda tidak disentuh.',
          )}
        </p>
        <button
          type="button"
          onClick={handleReset}
          className={[
            'tap-target mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl border px-4 text-sm font-bold transition-colors',
            resetArmed
              ? 'border-danger bg-danger text-white'
              : 'border-line bg-bg text-fg hover:border-accent',
          ].join(' ')}
        >
          <RotateCcw aria-hidden="true" size={16} />
          {resetArmed
            ? t('Tap again to reset progress', 'Ketik lagi untuk set semula kemajuan')
            : t('Start a new Umrah (reset progress)', 'Mula Umrah baharu (set semula)')}
        </button>
      </section>
    </div>
  );
}

export default TawafWadaStage;
