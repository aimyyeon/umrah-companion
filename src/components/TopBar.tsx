import { BriefcaseMedical, Moon, Settings, Sun } from 'lucide-react';
import { useEmergencyDrawer } from '../context/EmergencyDrawerContext';
import { useSettings } from '../context/SettingsContext';
import { useT } from '../lib/i18n';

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
  const { lang, toggleLanguage, t } = useT();
  const { openDrawer } = useEmergencyDrawer();

  const nextThemeLabel =
    settings.theme === 'night'
      ? t('Switch to Sunlight mode', 'Tukar ke mod Siang (Sunlight)')
      : t('Switch to OLED Night mode', 'Tukar ke mod Malam OLED');

  const nextLangLabel =
    lang === 'en' ? 'Switch language to Bahasa Melayu' : 'Tukar bahasa ke Bahasa Inggeris (English)';

  return (
    <header className="safe-top sticky top-0 z-30 border-b border-line bg-bg/95 backdrop-blur supports-[backdrop-filter]:bg-bg/85">
      <div className="mx-auto flex max-w-lg items-center justify-between gap-1.5 px-3 py-2 sm:px-4">
        <div className="flex min-w-0 items-center gap-2">
          <BrandMark />
          <div className="min-w-0">
            <p className="truncate text-sm font-bold leading-tight">
              {t('Umrah Companion', 'Teman Umrah')}
            </p>
            <p className="truncate text-[11px] leading-tight text-muted">
              {t("Shafi'i · Offline", "Mazhab Syafi'i · Luar talian")}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-0.5">
          <button
            type="button"
            onClick={toggleLanguage}
            aria-label={nextLangLabel}
            title={nextLangLabel}
            className="tap-target flex items-center justify-center rounded-xl border border-line bg-surface px-2 text-xs font-extrabold tracking-wide text-fg transition-colors hover:border-accent"
          >
            {lang === 'en' ? 'BM' : 'EN'}
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={nextThemeLabel}
            title={nextThemeLabel}
            className="tap-target flex items-center justify-center rounded-xl text-muted transition-colors hover:text-fg"
          >
            {settings.theme === 'night' ? (
              <Sun aria-hidden="true" size={20} />
            ) : (
              <Moon aria-hidden="true" size={20} />
            )}
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label={t('Open settings', 'Buka tetapan')}
            title={t('Settings', 'Tetapan')}
            className="tap-target flex items-center justify-center rounded-xl text-muted transition-colors hover:text-fg"
          >
            <Settings aria-hidden="true" size={20} />
          </button>
          <button
            type="button"
            onClick={() => openDrawer('taxi')}
            aria-label={t('Open travel and emergency drawer', 'Buka laci perjalanan dan kecemasan')}
            title={t('Travel & Emergency', 'Perjalanan & Kecemasan')}
            className="tap-target flex items-center justify-center rounded-xl border border-accent/40 bg-accent-soft px-2.5 text-accent transition-colors hover:bg-accent hover:text-accent-fg"
          >
            <BriefcaseMedical aria-hidden="true" size={19} />
          </button>
        </div>
      </div>
    </header>
  );
}

export default TopBar;
