import { useState } from 'react';
import { BriefcaseMedical, Moon, Settings, Sun } from 'lucide-react';
import { useEmergencyDrawer } from '../context/EmergencyDrawerContext';
import { useSettings } from '../context/SettingsContext';
import { useT } from '../lib/i18n';
import { LogoPreviewModal } from './LogoPreviewModal';
import { TextSizeButton } from './TextSizeButton';

const APP_LOGO_SRC = `${import.meta.env.BASE_URL}icons/pwa-192x192.png`;

function BrandMark({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-white p-1 ring-1 ring-line transition-transform hover:ring-accent active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
    >
      <img
        src={APP_LOGO_SRC}
        alt=""
        width={36}
        height={36}
        decoding="async"
        className="h-full w-full object-contain"
      />
    </button>
  );
}

export function TopBar({ onOpenSettings }: { onOpenSettings: () => void }) {
  const { settings, toggleTheme } = useSettings();
  const { lang, toggleLanguage, t } = useT();
  const { openDrawer } = useEmergencyDrawer();
  const [logoPreviewOpen, setLogoPreviewOpen] = useState(false);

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
          <BrandMark
            onClick={() => setLogoPreviewOpen(true)}
            label={t('Preview app logo', 'Pratonton logo aplikasi')}
          />
          <div className="min-w-0">
            <p className="truncate text-sm font-bold leading-tight">
              {t('Umrah Companion', 'Teman Umrah')}
            </p>
            <p className="truncate text-[11px] leading-tight text-muted">
              {t("Shafi'i · Offline", "Mazhab Syafi'i · Luar talian")}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <TextSizeButton />
          <button
            type="button"
            onClick={toggleLanguage}
            aria-label={nextLangLabel}
            title={nextLangLabel}
            className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl border border-line bg-surface px-2 text-xs font-extrabold tracking-wide text-fg transition-colors hover:border-accent"
          >
            {lang === 'en' ? 'BM' : 'EN'}
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={nextThemeLabel}
            title={nextThemeLabel}
            className="flex min-h-[38px] min-w-[36px] items-center justify-center rounded-xl text-muted transition-colors hover:text-fg"
          >
            {settings.theme === 'night' ? (
              <Sun aria-hidden="true" size={19} />
            ) : (
              <Moon aria-hidden="true" size={19} />
            )}
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label={t('Open settings', 'Buka tetapan')}
            title={t('Settings', 'Tetapan')}
            className="flex min-h-[38px] min-w-[36px] items-center justify-center rounded-xl text-muted transition-colors hover:text-fg"
          >
            <Settings aria-hidden="true" size={19} />
          </button>
          <button
            type="button"
            onClick={() => openDrawer('taxi')}
            aria-label={t('Open travel and emergency drawer', 'Buka laci perjalanan dan kecemasan')}
            title={t('Travel & Emergency', 'Perjalanan & Kecemasan')}
            className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl border border-accent/40 bg-accent-soft px-2 text-accent transition-colors hover:bg-accent hover:text-accent-fg"
          >
            <BriefcaseMedical aria-hidden="true" size={18} />
          </button>
        </div>
      </div>
      <LogoPreviewModal open={logoPreviewOpen} onClose={() => setLogoPreviewOpen(false)} />
    </header>
  );
}

export default TopBar;
