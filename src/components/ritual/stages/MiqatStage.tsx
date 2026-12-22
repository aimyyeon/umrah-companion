import { mutateRitual } from '../../../db/ritualRepository';
import type { StageProps } from './stageTypes';

function ToggleSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className="tap-target -my-2 -mr-2 flex shrink-0 items-center justify-center rounded-xl px-2"
    >
      <span
        aria-hidden="true"
        className={[
          'relative inline-flex h-7 w-12 items-center rounded-full border transition-colors',
          checked ? 'border-accent bg-accent' : 'border-line bg-surface-2',
        ].join(' ')}
      >
        <span
          className={[
            'inline-block h-5 w-5 rounded-full bg-bg shadow-sm transition-transform',
            checked ? 'translate-x-6' : 'translate-x-1',
          ].join(' ')}
        />
      </span>
    </button>
  );
}

const MIQAT_PROMPTS = [
  'Make your Ihram intention (Niyyah) for Umrah at the miqat.',
  'Recite the Talbiyah after entering Ihram.',
  'Verified Niyyah and Talbiyah wording appears in the pinned duas below once added from official sources.',
];

/** Stage 1 — Miqat & Niyyah. */
export function MiqatStage({ record, profile }: StageProps) {
  const usingBersyarat = record.usedNiatBersyarat;

  return (
    <div className="space-y-3.5">
      <section className="rounded-2xl border border-line bg-surface p-4">
        <p className="text-xs font-bold uppercase tracking-wider text-muted">At the miqat</p>
        <ul className="mt-2.5 space-y-2.5">
          {MIQAT_PROMPTS.map((prompt) => (
            <li key={prompt} className="flex gap-2.5 text-sm leading-relaxed text-fg/90">
              <span
                aria-hidden="true"
                className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-accent"
              />
              <span>{prompt}</span>
            </li>
          ))}
        </ul>
      </section>

      {profile === 'female' && (
        <section className="rounded-2xl border border-line bg-surface p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="text-sm font-bold">Niat Bersyarat</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted">
                Optional conditional intention for women expecting menses with a tight return
                flight. The vetted wording and strict conditions are shown here once added from
                official sources.
              </p>
            </div>
            <ToggleSwitch
              checked={usingBersyarat}
              onChange={(next) => void mutateRitual(() => ({ usedNiatBersyarat: next }))}
              label="Niat Bersyarat"
            />
          </div>
          <p
            aria-live="polite"
            className="mt-3 rounded-xl bg-surface-2 px-3 py-2 text-xs leading-relaxed text-muted"
          >
            {usingBersyarat
              ? 'Niat Bersyarat is ON for this Umrah. You can change this any time.'
              : 'Niat Bersyarat is off (standard Niyyah).'}
          </p>
        </section>
      )}
    </div>
  );
}

export default MiqatStage;
