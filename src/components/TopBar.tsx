import { BriefcaseMedical, Moon, Settings, Sun } from 'lucide-react';
import { useEmergencyDrawer } from '../context/EmergencyDrawerContext';
import { useSettings } from '../context/SettingsContext';

function BrandMark() {
  return (
    <span
      aria-hidden="true"
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-surface-2 ring-1 ring-line"
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
        <rect x="6.5" y="5" width="11" height="14" rx="1.2" fill="#D9A441" />
        <rect x="6.5" y="8.2" width="11" height="1.6" fill="#1C1917" />
        <rect x="13.2" y="12.2" width="2.6" height="4.4" rx="0.4" fill="#1C1917" />
      </svg>
    </span>
  );
}

export function TopBar({ onOpenSettings }: { onOpenSettings: () => void }) {
  const { settings, toggleTheme } = useSettings();
  const { openDrawer } = useEmergencyDrawer();
  const nextThemeLabel =
    settings.theme === 'night' ? 'Switch to Sunlight mode' : 'Switch to OLED Night mode';

  return (
    <header className="safe-top sticky top-0 z-30 border-b border-line bg-bg/95 backdrop-blur supports-[backdrop-filter]:bg-bg/85">
      <div className="mx-auto flex max-w-lg items-center justify-between gap-2 px-4 py-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <BrandMark />
          <div className="min-w-0">
            <p className="truncate text-sm font-bold leading-tight">Umrah Companion</p>
            <p className="truncate text-[11px] leading-tight text-muted">
              Mazhab Syafi&rsquo;i &middot; Offline
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-0.5">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={nextThemeLabel}
            title={nextThemeLabel}
            className="tap-target flex items-center justify-center rounded-xl text-muted transition-colors hover:text-fg"
          >
            {settings.theme === 'night' ? (
              <Sun aria-hidden="true" size={21} />
            ) : (
              <Moon aria-hidden="true" size={21} />
            )}
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Open settings"
            title="Settings"
            className="tap-target flex items-center justify-center rounded-xl text-muted transition-colors hover:text-fg"
          >
            <Settings aria-hidden="true" size={21} />
          </button>
          <button
            type="button"
            onClick={() => openDrawer('taxi')}
            aria-label="Open travel and emergency drawer"
            title="Travel & Emergency"
            className="tap-target flex items-center justify-center rounded-xl border border-accent/40 bg-accent-soft px-2.5 text-accent transition-colors hover:bg-accent hover:text-accent-fg"
          >
            <BriefcaseMedical aria-hidden="true" size={20} />
          </button>
        </div>
      </div>
    </header>
  );
}

export default TopBar;
