import { Eye, EyeOff, Minus, Moon, Plus, Sun } from 'lucide-react';
import {
  ARABIC_SCALE_MAX,
  ARABIC_SCALE_MIN,
  TEXT_SCALE_MAX,
  TEXT_SCALE_MIN,
  useSettings,
} from '../../context/SettingsContext';
import { useWakeLock } from '../../lib/wakeLock';

function StepperGroup({
  shortLabel,
  longLabel,
  percent,
  canDecrease,
  canIncrease,
  onDecrease,
  onIncrease,
}: {
  shortLabel: string;
  longLabel: string;
  percent: number;
  canDecrease: boolean;
  canIncrease: boolean;
  onDecrease: () => void;
  onIncrease: () => void;
}) {
  return (
    <div
      role="group"
      aria-label={`${longLabel} text size`}
      className="flex shrink-0 items-center rounded-xl border border-line bg-surface p-0.5"
    >
      <button
        type="button"
        onClick={onDecrease}
        disabled={!canDecrease}
        aria-label={`Decrease ${longLabel.toLowerCase()} text size`}
        title={`Decrease ${longLabel.toLowerCase()} text size`}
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
        aria-label={`Increase ${longLabel.toLowerCase()} text size`}
        title={`Increase ${longLabel.toLowerCase()} text size`}
        className="tap-target flex items-center justify-center rounded-lg text-fg transition-colors hover:bg-surface-2 disabled:cursor-not-allowed disabled:opacity-35"
      >
        <Plus aria-hidden="true" size={16} />
      </button>
    </div>
  );
}

/**
 * Pinned top utility bar for the ritual guide (PRD Module 2 Focus Utilities):
 * wake lock toggle, independent Arabic / translation font steppers, and an
 * instant Sunlight ↔ OLED Night switch. Sits directly under the app TopBar.
 */
export function FocusUtilitiesBar() {
  const { settings, toggleTheme, adjustArabicScale, adjustTextScale } = useSettings();
  const wake = useWakeLock();

  const arabicPercent = Math.round(settings.arabicScale * 100);
  const textPercent = Math.round(settings.textScale * 100);
  const themeLabel =
    settings.theme === 'night' ? 'Switch to Sunlight mode' : 'Switch to OLED Night mode';
  const wakeLabel = wake.enabled
    ? 'Turn off screen wake lock'
    : wake.supported
      ? 'Keep the screen awake (screen wake lock)'
      : 'Screen wake lock unavailable in this browser';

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
          longLabel="Arabic"
          percent={arabicPercent}
          canDecrease={settings.arabicScale > ARABIC_SCALE_MIN}
          canIncrease={settings.arabicScale < ARABIC_SCALE_MAX}
          onDecrease={() => adjustArabicScale(-1)}
          onIncrease={() => adjustArabicScale(1)}
        />

        <StepperGroup
          shortLabel="Aa"
          longLabel="Translation"
          percent={textPercent}
          canDecrease={settings.textScale > TEXT_SCALE_MIN}
          canIncrease={settings.textScale < TEXT_SCALE_MAX}
          onDecrease={() => adjustTextScale(-1)}
          onIncrease={() => adjustTextScale(1)}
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
          {wake.message}
        </p>
      )}
    </div>
  );
}

export default FocusUtilitiesBar;
