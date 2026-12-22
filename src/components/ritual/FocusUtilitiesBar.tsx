import { Eye, EyeOff, Minus, Moon, Plus, Sun } from 'lucide-react';
import {
  ARABIC_SCALE_MAX,
  ARABIC_SCALE_MIN,
  TEXT_SCALE_MAX,
  TEXT_SCALE_MIN,
  useSettings,
} from '../../context/SettingsContext';
import { useT } from '../../lib/i18n';
import { useWakeLock } from '../../lib/wakeLock';

function StepperGroup({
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
      className="flex shrink-0 items-center rounded-xl border border-line bg-surface p-0.5"
    >
      <button
        type="button"
        onClick={onDecrease}
        disabled={!canDecrease}
        aria-label={decreaseAria}
        title={decreaseAria}
        className="tap-target flex items-center justify-center rounded-lg text-fg transition-colors hover:bg-surface-2 disabled:cursor-not-allowed disabled:opacity-35"
      >
        <Minus aria-hidden="true" size={16} />
      </button>
      <span
        title={`${longLabel}: ${percent}%`}
        className="w-7 text-center text-[10px] font-bold leading-tight text-muted"
      >
        <span className="block uppercase tracking-wide">{shortLabel}</span>
        <span className="block tabular-nums">{percent}%</span>
      </span>
      <button
        type="button"
        onClick={onIncrease}
        disabled={!canIncrease}
        aria-label={increaseAria}
        title={increaseAria}
        className="tap-target flex items-center justify-center rounded-lg text-fg transition-colors hover:bg-surface-2 disabled:cursor-not-allowed disabled:opacity-35"
      >
        <Plus aria-hidden="true" size={16} />
      </button>
    </div>
  );
}

export function FocusUtilitiesBar() {
  const { settings, toggleTheme, adjustArabicScale, adjustTextScale } = useSettings();
  const { t } = useT();
  const wake = useWakeLock();

  const arabicPercent = Math.round(settings.arabicScale * 100);
  const textPercent = Math.round(settings.textScale * 100);
  const themeLabel =
    settings.theme === 'night'
      ? t('Switch to Sunlight mode', 'Tukar ke mod Siang')
      : t('Switch to OLED Night mode', 'Tukar ke mod Malam OLED');
  const wakeLabel = wake.enabled
    ? t('Turn off screen wake lock', 'Matikan kekal skrin menyala')
    : wake.supported
      ? t('Keep the screen awake (screen wake lock)', 'Kekalkan skrin menyala (wake lock)')
      : t('Screen wake lock unavailable in this browser', 'Kekal skrin tidak tersedia pada pelayar ini');

  return (
    <div className="sticky top-[calc(64px+env(safe-area-inset-top,0px))] z-20 -mx-4 mb-4 border-b border-line bg-bg/95 px-2.5 py-1.5 backdrop-blur supports-[backdrop-filter]:bg-bg/85">
      <div className="mx-auto flex max-w-lg flex-wrap items-center justify-center gap-1">
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={themeLabel}
          title={themeLabel}
          className="tap-target flex shrink-0 items-center justify-center rounded-xl border border-line bg-surface text-fg transition-colors hover:border-accent"
        >
          {settings.theme === 'night' ? (
            <Sun aria-hidden="true" size={19} />
          ) : (
            <Moon aria-hidden="true" size={19} />
          )}
        </button>

        <StepperGroup
          shortLabel="AR"
          longLabel={t('Arabic text size', 'Saiz teks Arab')}
          percent={arabicPercent}
          canDecrease={settings.arabicScale > ARABIC_SCALE_MIN}
          canIncrease={settings.arabicScale < ARABIC_SCALE_MAX}
          onDecrease={() => adjustArabicScale(-1)}
          onIncrease={() => adjustArabicScale(1)}
          decreaseAria={t('Decrease arabic text size', 'Kecilkan saiz teks Arab')}
          increaseAria={t('Increase arabic text size', 'Besarkan saiz teks Arab')}
        />

        <StepperGroup
          shortLabel="Aa"
          longLabel={t('Translation text size', 'Saiz teks terjemahan')}
          percent={textPercent}
          canDecrease={settings.textScale > TEXT_SCALE_MIN}
          canIncrease={settings.textScale < TEXT_SCALE_MAX}
          onDecrease={() => adjustTextScale(-1)}
          onIncrease={() => adjustTextScale(1)}
          decreaseAria={t('Decrease translation text size', 'Kecilkan saiz teks terjemahan')}
          increaseAria={t('Increase translation text size', 'Besarkan saiz teks terjemahan')}
        />

        <button
          type="button"
          onClick={wake.toggle}
          aria-pressed={wake.enabled}
          aria-label={wakeLabel}
          title={wakeLabel}
          className={[
            'tap-target flex shrink-0 items-center justify-center rounded-xl border transition-colors',
            wake.enabled
              ? 'border-accent bg-accent text-accent-fg'
              : 'border-line bg-surface text-fg hover:border-accent',
          ].join(' ')}
        >
          {wake.enabled ? (
            <Eye aria-hidden="true" size={19} />
          ) : (
            <EyeOff aria-hidden="true" size={19} />
          )}
        </button>
      </div>

      {wake.message && (
        <p
          role="status"
          aria-live="polite"
          className="mx-auto mt-1.5 max-w-lg rounded-lg border border-line bg-surface px-2.5 py-1.5 text-[11px] leading-relaxed text-muted"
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
