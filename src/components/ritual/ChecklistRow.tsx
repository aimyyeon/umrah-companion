import { Check } from 'lucide-react';

export interface ChecklistRowProps {
  checked: boolean;
  onToggle: () => void;
  title: string;
  subtitle?: string;
}

/**
 * Full-width tappable checkbox row (role="checkbox") shared by the Rawdah
 * pre-entry checklist and the Tahallul verification checks.
 */
export function ChecklistRow({ checked, onToggle, title, subtitle }: ChecklistRowProps) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      onClick={onToggle}
      className={[
        'flex w-full items-start gap-3 rounded-2xl border p-3.5 text-left transition-colors',
        checked
          ? 'border-accent/50 bg-accent-soft/40'
          : 'border-line bg-bg hover:border-accent',
      ].join(' ')}
    >
      <span
        aria-hidden="true"
        className={[
          'mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border-2 transition-colors',
          checked
            ? 'border-accent bg-accent text-accent-fg'
            : 'border-line bg-bg text-transparent',
        ].join(' ')}
      >
        <Check size={15} strokeWidth={3} />
      </span>
      <span className="min-w-0 flex-1">
        <span
          className={[
            'block text-sm font-bold leading-snug break-words',
            checked ? 'text-fg' : 'text-fg',
          ].join(' ')}
        >
          {title}
        </span>
        {subtitle && (
          <span className="mt-0.5 block text-xs leading-relaxed text-muted">{subtitle}</span>
        )}
      </span>
    </button>
  );
}

export default ChecklistRow;
