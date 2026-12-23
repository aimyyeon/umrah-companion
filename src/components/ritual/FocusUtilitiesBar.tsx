import { Eye, EyeOff, Minus, Plus, RotateCcw } from 'lucide-react';
import {
  ARABIC_SCALE_MAX,
  ARABIC_SCALE_MIN,
  TEXT_SCALE_MAX,
  TEXT_SCALE_MIN,
  useSettings,
} from '../../context/SettingsContext';
import { useT } from '../../lib/i18n';
import { useWakeLock } from '../../lib/wakeLock';

function CompactStepper({
  shortLabel,
  longLabel,
  percent,
  canDecrease,
  canIncrease,
  onDecrease,
  onIncrease,
  decreaseAria,
  increaseAria,
}: {
  shortLabel: string;
  longLabel: string;
  percent: number;
  canDecrease: boolean;
  canIncrease: boolean;
  onDecrease: () => void;
  onIncrease: () => void;
  decreaseAria: string;
  increaseAria: string;
}) {
  return (
    <div
      role="group"
      aria-label={longLabel}
      className="flex shrink-0 items-center rounded-lg border border-line bg-surface p-0.5"
    >
      <button
        type="button"
        onClick={onDecrease}
        disabled={!canDecrease}
        aria-label={decreaseAria}
        title={decreaseAria}
        className="flex h-7 w-7 items-center justify-center rounded-md text-fg transition-colors hover:bg-surface-2 disabled:cursor-not-allowed disabled:opacity-35"
      >
        <Minus aria-hidden="true" size={13} />
      </button>
      <span
        title={`${longLabel}: ${percent}%`}
        className="min-w-[40px] px-0.5 text-center leading-none"
      >
        <span className="block text-[9px] font-bold uppercase tracking-wide text-fg">
          {shortLabel}
        </span>
        <span className="mt-0.5 block text-[10px] font-semibold tabular-nums text-muted">
          {percent}%
        </span>
      </span>
      <button
        type="button"
        onClick={onIncrease}
        disabled={!canIncrease}
        aria-label={increaseAria}
        title={increaseAria}
        className="flex h-7 w-7 items-center justify-center rounded-md text-fg transition-colors hover:bg-surface-2 disabled:cursor-not-allowed disabled:opacity-35"
      >
        <Plus aria-hidden="true" size={13} />
      </button>
    </div>
  );
}

export function FocusUtilitiesBar() {
  const { settings, adjustArabicScale, adjustTextScale, resetTypography } = useSettings();
  const { t } = useT();
  const wake = useWakeLock();

  const arabicPercent = Math.round(settings.arabicScale * 100);
  const textPercent = Math.round(settings.textScale * 100);
  const isZoomed = settings.arabicScale !== 1 || settings.textScale !== 1;

  const wakeLabel = wake.enabled
    ? t('Turn off screen wake lock', 'Matikan kekal skrin menyala')
    : wake.supported
      ? t('Keep the screen awake (screen wake lock)', 'Kekalkan skrin menyala (wake lock)')
      : t(
          'Screen wake lock unavailable in this browser',
          'Kekal skrin tidak tersedia pada pelayar ini',
        );

  return (
    <div className="border-b border-line bg-bg/95 px-2.5 py-1 backdrop-blur supports-[backdrop-filter]:bg-bg/85">
      <div className="mx-auto flex max-w-lg items-center justify-center gap-1.5">
        <CompactStepper
          shortLabel={t('Arabic', 'Arab')}
          longLabel={t('Arabic zoom', 'Zum tulisan Arab')}
          percent={arabicPercent}
          canDecrease={settings.arabicScale > ARABIC_SCALE_MIN}
          canIncrease={settings.arabicScale < ARABIC_SCALE_MAX}
          onDecrease={() => adjustArabicScale(-1)}
          onIncrease={() => adjustArabicScale(1)}
          decreaseAria={t('Zoom out Arabic text', 'Kecilkan tulisan Arab')}
          increaseAria={t('Zoom in Arabic text', 'Besarkan tulisan Arab')}
        />

        <CompactStepper
          shortLabel={t('Text', 'Teks')}
          longLabel={t('Text zoom', 'Zum teks bacaan')}
          percent={textPercent}
          canDecrease={settings.textScale > TEXT_SCALE_MIN}
          canIncrease={settings.textScale < TEXT_SCALE_MAX}
          onDecrease={() => adjustTextScale(-1)}
          onIncrease={() => adjustTextScale(1)}
          decreaseAria={t('Zoom out reading text', 'Kecilkan teks bacaan')}
          increaseAria={t('Zoom in reading text', 'Besarkan teks bacaan')}
        />

        {isZoomed && (
          <button
            type="button"
            onClick={resetTypography}
            aria-label={t('Reset text size to 100%', 'Tetapkan semula saiz teks ke 100%')}
            title={t('Reset zoom', 'Set semula zum')}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-line bg-surface text-muted transition-colors hover:border-accent hover:text-fg"
          >
            <RotateCcw aria-hidden="true" size={14} />
          </button>
        )}

        <button
          type="button"
          onClick={wake.toggle}
          aria-pressed={wake.enabled}
          aria-label={wakeLabel}
          title={wakeLabel}
          className={[
            'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors',
            wake.enabled
              ? 'border-accent bg-accent text-accent-fg'
              : 'border-line bg-surface text-muted hover:border-accent hover:text-fg',
          ].join(' ')}
        >
          {wake.enabled ? (
            <Eye aria-hidden="true" size={15} />
          ) : (
            <EyeOff aria-hidden="true" size={15} />
          )}
        </button>
      </div>

      {wake.message && (
        <p
          role="status"
          aria-live="polite"
          className="mx-auto mt-1 max-w-lg rounded-lg border border-line bg-surface px-2.5 py-1 text-[11px] leading-relaxed text-muted"
        >
          {t(
            wake.message,
            'Ciri kekal skrin (Wake Lock) tidak disokong pelayar ini. Pastikan skrin kekal hidup secara manual.',
          )}
        </p>
      )}
    </div>
  );
}

export default FocusUtilitiesBar;
