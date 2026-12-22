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
        className="flex min-h-[44px] min-w-[36px] items-center justify-center rounded-lg text-fg transition-colors hover:bg-surface-2 disabled:cursor-not-allowed disabled:opacity-35 sm:min-w-[44px]"
      >
        <Minus aria-hidden="true" size={16} />
      </button>
      <span
        title={`${longLabel}: ${percent}%`}
        className="min-w-[42px] px-1 text-center text-[11px] font-bold leading-tight text-fg"
      >
        <span className="block">{shortLabel}</span>
        <span className="block text-[10px] font-semibold tabular-nums text-muted">{percent}%</span>
      </span>
      <button
        type="button"
        onClick={onIncrease}
        disabled={!canIncrease}
        aria-label={increaseAria}
        title={increaseAria}
        className="flex min-h-[44px] min-w-[36px] items-center justify-center rounded-lg text-fg transition-colors hover:bg-surface-2 disabled:cursor-not-allowed disabled:opacity-35 sm:min-w-[44px]"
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
    <div className="sticky top-[calc(55px+env(safe-area-inset-top,0px))] z-20 -mx-4 mb-4 border-b border-line bg-bg/95 px-2.5 py-1.5 backdrop-blur supports-[backdrop-filter]:bg-bg/85">
      <div className="mx-auto flex max-w-lg flex-wrap items-center justify-center gap-1.5">
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={themeLabel}
          title={themeLabel}
          className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border border-line bg-surface text-fg transition-colors hover:border-accent"
        >
          {settings.theme === 'night' ? (
            <Sun aria-hidden="true" size={19} />
          ) : (
            <Moon aria-hidden="true" size={19} />
          )}
        </button>

        <StepperGroup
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

        <StepperGroup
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

        <button
          type="button"
          onClick={wake.toggle}
          aria-pressed={wake.enabled}
          aria-label={wakeLabel}
          title={wakeLabel}
          className={[
            'flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border transition-colors',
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
