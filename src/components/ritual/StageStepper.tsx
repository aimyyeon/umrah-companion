import { useEffect, useRef } from 'react';
import { Check } from 'lucide-react';
import { useT } from '../../lib/i18n';
import {
  RITUAL_STAGES,
  getStageMeta,
  type RitualStage,
} from '../../lib/ritualConstants';

export interface StageStepperProps {
  stage: RitualStage;
  onSelect: (stage: RitualStage) => void;
}

export function StageStepper({ stage, onSelect }: StageStepperProps) {
  const { lang, t } = useT();
  const scrollerRef = useRef<HTMLDivElement>(null);
  const currentIndex = (RITUAL_STAGES as readonly string[]).indexOf(stage);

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
    <nav aria-label={t('Ritual stages', 'Tahap ibadah')}>
      <div ref={scrollerRef} className="no-scrollbar -mx-4 overflow-x-auto px-4">
        <ol className="flex min-w-max items-center gap-1.5 pb-1">
          {RITUAL_STAGES.map((s, index) => {
            const meta = getStageMeta(s, lang);
            const active = s === stage;
            const passed = index < currentIndex;
            return (
              <li key={s}>
                <button
                  type="button"
                  onClick={() => onSelect(s)}
                  aria-current={active ? 'step' : undefined}
                  aria-label={`${t('Stage', 'Tahap')} ${meta.step}: ${meta.title}${passed ? t(' (passed)', ' (selesai)') : ''}`}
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
