import type { ReactNode } from 'react';
import { useSettings, type Profile } from '../context/SettingsContext';
import { useT } from '../lib/i18n';

export function PageHeader({
  title,
  subtitle,
  badge,
  action,
}: {
  title: string;
  subtitle: string;
  badge?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-5">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        {action ?? (
          badge && (
            <span className="mt-1 shrink-0 rounded-full border border-line bg-surface px-2.5 py-1 text-[11px] font-semibold text-muted">
              {badge}
            </span>
          )
        )}
      </div>
      <p className="mt-1.5 text-sm leading-relaxed text-muted">{subtitle}</p>
    </div>
  );
}

/** Compact inline Female / Male profile switcher for page headers. */
export function ProfileToggle() {
  const { settings, setProfile } = useSettings();
  const { t } = useT();

  const options: { value: Profile; label: string }[] = [
    { value: 'female', label: t('Female', 'Wanita') },
    { value: 'male', label: t('Male', 'Lelaki') },
  ];

  return (
    <div
      role="group"
      aria-label={t('Switch ritual profile', 'Tukar profil ibadah')}
      className="inline-flex shrink-0 items-center rounded-full border border-line bg-surface p-0.5"
    >
      {options.map((opt) => {
        const active = settings.profile === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            aria-pressed={active}
            onClick={() => setProfile(opt.value)}
            className={[
              'rounded-full px-2.5 py-1 text-[11px] font-bold leading-none transition-colors',
              active
                ? 'bg-accent text-accent-fg shadow-sm'
                : 'text-muted hover:text-fg',
            ].join(' ')}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

export function SectionCard({
  title,
  children,
  className = '',
}: {
  title?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`rounded-2xl border border-line bg-surface p-4 ${className}`.trim()}>
      {title && (
        <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-muted">{title}</h2>
      )}
      {children}
    </section>
  );
}

export function PlannedList({ items }: { items: string[] }) {
  return (
    <ul className="space-y-2.5">
      {items.map((item) => (
        <li key={item} className="flex gap-2.5 text-sm leading-relaxed text-fg/90">
          <span
            aria-hidden="true"
            className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-accent"
          />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

export function GuardrailNote({ children }: { children: ReactNode }) {
  return (
    <p className="mt-5 rounded-2xl border border-dashed border-line px-4 py-3 text-xs leading-relaxed text-muted">
      {children}
    </p>
  );
}
