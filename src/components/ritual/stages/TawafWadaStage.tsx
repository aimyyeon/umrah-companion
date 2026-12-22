import { useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { resetRitualProgress } from '../../../db/ritualRepository';

const ALLOWED_AFTER_WADA = [
  'Sunnah tawaf prayer',
  'Dua at Multazam',
  'Obligatory congregational prayer',
  'Collecting luggage at the hotel',
  'Eating',
  'Waiting for delayed transport',
];

const DISALLOWED_AFTER_WADA = ['Lingering for shopping or sightseeing'];

/** Stage 7 — Tawaf Wada' (final stage before leaving Mecca). */
export function TawafWadaStage() {
  const [resetArmed, setResetArmed] = useState(false);
  const resetTimer = useRef<number | null>(null);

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
          Before leaving Mecca
        </p>
        <p className="mt-1.5 text-sm leading-relaxed text-fg/90">
          Perform Tawaf Wada&rsquo; as your farewell tawaf before departing Mecca — including trips
          to <span className="font-semibold">Taif</span>,{' '}
          <span className="font-semibold">Madinah</span>, or{' '}
          <span className="font-semibold">Jeddah</span>.
        </p>
        <p className="mt-2 rounded-xl bg-surface-2 px-3 py-2 text-xs leading-relaxed text-muted">
          Mazhab Syafi&rsquo;i: Tawaf Wada&rsquo; is <span className="font-bold text-fg">Wajib</span>{' '}
          before leaving Mecca for a journey beyond 2 marhalah (~81–89 km), including Taif, Madinah
          and Jeddah, unless exempted (e.g. menstruating women). Source: Pejabat Mufti WP — Al-Kafi
          #1789.
        </p>
      </section>

      <section className="rounded-2xl border border-line bg-surface p-4">
        <h3 className="text-sm font-bold">Post-Tawaf Wada&rsquo; do&rsquo;s &amp; don&rsquo;ts</h3>
        <p className="mt-0.5 text-xs leading-relaxed text-muted">
          Based on Bayan Li al-Haj Siri 37 (Pejabat Mufti WP).
        </p>

        <div className="mt-3 rounded-xl border border-accent/40 bg-accent-soft/40 p-3.5">
          <p className="text-xs font-bold uppercase tracking-wide text-accent">
            Permissible after Tawaf Wada&rsquo;
          </p>
          <ul className="mt-2 space-y-1.5">
            {ALLOWED_AFTER_WADA.map((item) => (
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
          <p className="text-xs font-bold uppercase tracking-wide text-danger">Avoid</p>
          <ul className="mt-2 space-y-1.5">
            {DISALLOWED_AFTER_WADA.map((item) => (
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
        <h3 className="text-sm font-bold">Completed your Umrah?</h3>
        <p className="mt-1 text-sm leading-relaxed text-muted">
          Start fresh for your next Umrah. This clears the stage, lap counters, Tahallul checks and
          the Rawdah checklist on this device. Your duas are never touched.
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
          {resetArmed ? 'Tap again to reset progress' : 'Start a new Umrah (reset progress)'}
        </button>
      </section>
    </div>
  );
}

export default TawafWadaStage;
