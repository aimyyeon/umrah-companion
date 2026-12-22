import { CheckCircle2 } from 'lucide-react';
import { mutateRitual } from '../../../db/ritualRepository';
import { ChecklistRow } from '../ChecklistRow';
import type { StageProps } from './stageTypes';

/** Stage 6 — End of Marwa & Tahallul. */
export function TahallulStage({ record, profile }: StageProps) {
  const confirmed = record.tahallulStrands && record.tahallulAurah;

  return (
    <div className="space-y-3.5">
      <section className="rounded-2xl border border-line bg-surface p-4">
        <p className="text-xs font-bold uppercase tracking-wider text-muted">
          Tahallul verification
        </p>
        <p className="mt-1 text-sm leading-relaxed text-muted">
          Tick both checks before you continue. In Mazhab Syafi&rsquo;i, Tahallul is cutting at least
          three strands of hair cleanly.
        </p>

        <ul className="mt-3 space-y-2.5">
          <li>
            <ChecklistRow
              checked={record.tahallulStrands}
              onToggle={() =>
                void mutateRitual((r) => ({ tahallulStrands: !r.tahallulStrands }))
              }
              title="At least 3 strands of hair are cut"
              subtitle="The minimum in Mazhab Syafi'i."
            />
          </li>
          <li>
            <ChecklistRow
              checked={record.tahallulAurah}
              onToggle={() => void mutateRitual((r) => ({ tahallulAurah: !r.tahallulAurah }))}
              title="Cut cleanly while maintaining aurah"
              subtitle="Hair is cut cleanly and modesty is kept."
            />
          </li>
        </ul>

        <div
          role="status"
          aria-live="polite"
          className={[
            'mt-3 flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-sm leading-relaxed',
            confirmed
              ? 'border-accent/50 bg-accent-soft/60 text-fg'
              : 'border-dashed border-line bg-bg text-muted',
          ].join(' ')}
        >
          {confirmed && (
            <CheckCircle2 aria-hidden="true" size={18} className="mt-0.5 shrink-0 text-accent" />
          )}
          <span>
            {confirmed
              ? 'Confirmed — Tahallul complete. You may now exit the state of Ihram.'
              : 'Not yet confirmed. Tick both checks above to complete Tahallul.'}
          </span>
        </div>
      </section>

      {profile === 'female' && (
        <p className="rounded-2xl border border-dashed border-line px-4 py-3 text-xs leading-relaxed text-muted">
          Women: Ihram and Tahallul rulings (including the minimum three strands and keeping aurah)
          are detailed on the Rules page once vetted content is added.
        </p>
      )}
    </div>
  );
}

export default TahallulStage;
