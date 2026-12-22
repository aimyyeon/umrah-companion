import { useEffect, useRef } from 'react';
import { Check } from 'lucide-react';
import {
  RITUAL_STAGES,
  STAGE_META,
  type RitualStage,
} from '../../lib/ritualConstants';

export interface StageStepperProps {
  stage: RitualStage;
  onSelect: (stage: RitualStage) => void;
}

/**
 * Horizontal, thumb-scrollable 7-stage stepper. Stages before the current one
 * show a tick; any stage can be tapped to jump straight to it.
 */
export function StageStepper({ stage, onSelect }: StageStepperProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const currentIndex = (RITUAL_STAGES as readonly string[]).indexOf(stage);

  // Keep the active pill in view when the stage changes or on first mount.
  useEffect(() => {
    const active = scrollerRef.current?.querySelector<HTMLElement>('[aria-current="step"]');
    if (!active) return;
    const reduce =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    active.scrollIntoView({
      inline: 'center',
      block: 'nearest',
      behavior: reduce ? 'auto' : 'smooth',
    });
  }, [stage]);

  return (
    <nav aria-label="Ritual stages">
      <div ref={scrollerRef} className="no-scrollbar -mx-4 overflow-x-auto px-4">
        <ol className="flex min-w-max items-center gap-1.5 pb-1">
          {RITUAL_STAGES.map((s, index) => {
            const meta = STAGE_META[s];
            const active = s === stage;
            const passed = index < currentIndex;
            return (
              <li key={s}>
                <button
                  type="button"
                  onClick={() => onSelect(s)}
                  aria-current={active ? 'step' : undefined}
                  aria-label={`Stage ${meta.step}: ${meta.title}${passed ? ' (passed)' : ''}`}
                  className={[
                    'flex min-h-[48px] items-center gap-2 rounded-full border px-3 text-xs font-bold transition-colors',
                    active
                      ? 'border-accent bg-accent text-accent-fg shadow-sm'
                      : 'border-line bg-surface text-muted hover:border-accent hover:text-fg',
                  ].join(' ')}
                >
                  <span
                    aria-hidden="true"
                    className={[
                      'flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-extrabold tabular-nums',
                      active
                        ? 'bg-black/15 text-accent-fg'
                        : passed
                          ? 'bg-accent-soft text-accent'
                          : 'bg-surface-2 text-muted',
                    ].join(' ')}
                  >
                    {passed ? <Check size={13} strokeWidth={3} /> : meta.step}
                  </span>
                  {meta.shortTitle}
                </button>
              </li>
            );
          })}
        </ol>
      </div>
    </nav>
  );
}

export default StageStepper;
