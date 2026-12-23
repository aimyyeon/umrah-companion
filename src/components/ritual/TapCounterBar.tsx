import { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { useT } from '../../lib/i18n';
import { TAP_DEBOUNCE_MS } from '../../lib/ritualConstants';

export interface TapCounterBarProps {
  actionLabel: string;
  recordedLabel: string;
  onTap: () => Promise<unknown> | unknown;
  onUndo: () => Promise<unknown> | void;
  canUndo: boolean;
  tapDisabled?: boolean;
  disabledLabel?: string;
  debounceMs?: number;
}

export function TapCounterBar({
  actionLabel,
  recordedLabel,
  onTap,
  onUndo,
  canUndo,
  tapDisabled = false,
  disabledLabel,
  debounceMs = TAP_DEBOUNCE_MS,
}: TapCounterBarProps) {
  const { t } = useT();
  const [remainingSec, setRemainingSec] = useState(0);
  const [recordedText, setRecordedText] = useState('');

  const lockedUntilRef = useRef(0);
  const busyRef = useRef(false);
  const timeoutRef = useRef<number | null>(null);
  const intervalRef = useRef<number | null>(null);

  const stopTimers = useCallback(() => {
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const endCooldown = useCallback(() => {
    stopTimers();
    lockedUntilRef.current = 0;
    setRemainingSec(0);
    setRecordedText('');
  }, [stopTimers]);

  useEffect(() => stopTimers, [stopTimers]);

  useEffect(() => {
    if (tapDisabled) endCooldown();
  }, [tapDisabled, endCooldown]);

  const cooling = remainingSec > 0;

  const beginCooldown = () => {
    stopTimers();
    const until = Date.now() + debounceMs;
    lockedUntilRef.current = until;
    setRemainingSec(Math.ceil(debounceMs / 1000));
    intervalRef.current = window.setInterval(() => {
      const left = until - Date.now();
      if (left <= 0) endCooldown();
      else setRemainingSec(Math.ceil(left / 1000));
    }, 150);
    timeoutRef.current = window.setTimeout(endCooldown, debounceMs);
  };

  const handleTap = async () => {
    if (tapDisabled) return;
    const now = Date.now();
    if (now < lockedUntilRef.current || busyRef.current) return;

    busyRef.current = true;
    setRecordedText(recordedLabel);
    beginCooldown();
    try {
      await onTap();
    } catch (error) {
      console.error('[ritual] counter tap failed:', error);
      endCooldown();
    } finally {
      busyRef.current = false;
    }
  };

  const handleUndo = async () => {
    if (!canUndo || busyRef.current) return;
    busyRef.current = true;
    endCooldown();
    try {
      await onUndo();
    } catch (error) {
      console.error('[ritual] counter undo failed:', error);
    } finally {
      busyRef.current = false;
    }
  };

  const debounceSec = Math.round(debounceMs / 1000);
  const resolvedDisabled = disabledLabel ?? t('Locked', 'Dikunci');
  const primaryText = tapDisabled
    ? resolvedDisabled
    : cooling
      ? recordedText || t('Recorded', 'Direkod')
      : actionLabel;
  const primaryHint = tapDisabled
    ? null
    : cooling
      ? t(
          `Next tap in ${remainingSec}s · ${debounceSec}s debounce`,
          `Ketikan seterusnya dalam ${remainingSec}s · jeda ${debounceSec}s`,
        )
      : t(`Tap once · ${debounceSec}s debounce`, `Ketik sekali · jeda ${debounceSec}s`);

  return (
    <div>
      <div className="flex items-stretch gap-1.5">
        <button
          type="button"
          onClick={() => void handleTap()}
          disabled={tapDisabled || cooling}
          aria-label={primaryText}
          className={[
            'flex min-h-[48px] flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-3 py-1.5 text-center transition-colors',
            tapDisabled
              ? 'cursor-not-allowed border border-line bg-surface-2 text-muted'
              : cooling
                ? 'border-2 border-accent bg-accent-soft text-accent'
                : 'bg-accent text-accent-fg shadow-md hover:opacity-95 active:scale-[0.99]',
          ].join(' ')}
        >
          <span className="text-sm font-extrabold leading-tight">{primaryText}</span>
          {primaryHint && (
            <span className="text-[10px] font-medium opacity-80">{primaryHint}</span>
          )}
        </button>

        <button
          type="button"
          onClick={() => void handleUndo()}
          disabled={!canUndo}
          aria-label={t('Undo last count', 'Undur kiraan terakhir')}
          className="flex min-h-[48px] w-[66px] shrink-0 flex-col items-center justify-center gap-0.5 rounded-xl border border-line bg-surface text-[11px] font-bold text-fg transition-colors hover:border-accent disabled:cursor-not-allowed disabled:opacity-35"
        >
          <RotateCcw aria-hidden="true" size={16} />
          {t('Undo', 'Undur')}
        </button>
      </div>

      <p aria-live="polite" className="sr-only">
        {tapDisabled ? resolvedDisabled : cooling ? `${recordedText}` : ''}
      </p>
    </div>
  );
}

export default TapCounterBar;
