import { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { TAP_DEBOUNCE_MS } from '../../lib/ritualConstants';

export interface TapCounterBarProps {
  /** Label of the big button while ready, e.g. "Circuit 3 done — tap here". */
  actionLabel: string;
  /** Confirmation captured at tap time, e.g. "Circuit 3 recorded". */
  recordedLabel: string;
  /** Called on an accepted tap (writes to IndexedDB). */
  onTap: () => Promise<unknown> | unknown;
  /** Called when Undo is pressed. */
  onUndo: () => Promise<unknown> | void;
  /** Enables the Undo button (e.g. a lap has been counted). */
  canUndo: boolean;
  /** Locks the big tap zone (paused for wudu, or the stage item is finished). */
  tapDisabled?: boolean;
  /** Label shown on the locked tap zone. */
  disabledLabel?: string;
  /** Accidental-tap debounce window. */
  debounceMs?: number;
}

/**
 * Large, thumb-reachable bottom tap zone with a 2-second accidental-tap
 * debounce and an explicit Undo button (PRD §1.3 + Module 2). Sticks just
 * above the fixed BottomNav; the parent renders it as the last page element.
 */
export function TapCounterBar({
  actionLabel,
  recordedLabel,
  onTap,
  onUndo,
  canUndo,
  tapDisabled = false,
  disabledLabel = 'Locked',
  debounceMs = TAP_DEBOUNCE_MS,
}: TapCounterBarProps) {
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

  // Locking the zone (pause, completion) cancels any running debounce.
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
  const primaryText = tapDisabled
    ? disabledLabel
    : cooling
      ? recordedText || 'Recorded'
      : actionLabel;
  const primaryHint = tapDisabled
    ? null
    : cooling
      ? `Next tap in ${remainingSec}s \u00b7 ${debounceSec}s debounce`
      : `Tap once \u00b7 ${debounceSec}s debounce`;

  return (
    <div className="sticky bottom-[calc(61px+env(safe-area-inset-bottom,0px))] z-20 -mx-4 mt-5 border-t border-line bg-bg/95 px-4 pb-2.5 pt-2.5 backdrop-blur supports-[backdrop-filter]:bg-bg/85">
      <div className="mx-auto flex max-w-lg items-stretch gap-2">
        <button
          type="button"
          onClick={() => void handleTap()}
          disabled={tapDisabled || cooling}
          aria-label={primaryText}
          className={[
            'tap-target flex min-h-[72px] flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl px-4 text-center transition-colors',
            tapDisabled
              ? 'cursor-not-allowed border border-line bg-surface-2 text-muted'
              : cooling
                ? 'border-2 border-accent bg-accent-soft text-accent'
                : 'bg-accent text-accent-fg shadow-lg hover:opacity-95 active:scale-[0.99]',
          ].join(' ')}
        >
          <span className="text-base font-extrabold leading-snug">{primaryText}</span>
          {primaryHint && (
            <span className="text-[11px] font-medium opacity-80">{primaryHint}</span>
          )}
        </button>

        <button
          type="button"
          onClick={() => void handleUndo()}
          disabled={!canUndo}
          aria-label="Undo last count"
          className="tap-target flex w-[84px] shrink-0 flex-col items-center justify-center gap-1 rounded-2xl border border-line bg-surface text-xs font-bold text-fg transition-colors hover:border-accent disabled:cursor-not-allowed disabled:opacity-35"
        >
          <RotateCcw aria-hidden="true" size={19} />
          Undo
        </button>
      </div>

      <p aria-live="polite" className="sr-only">
        {tapDisabled ? disabledLabel : cooling ? `${recordedText} recorded` : ''}
      </p>
    </div>
  );
}

export default TapCounterBar;
