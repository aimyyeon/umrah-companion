import { useState, type ReactNode } from 'react';
import {
  Check,
  Download,
  Languages,
  Minus,
  Moon,
  Plus,
  Smartphone,
  Sun,
  UserRound,
  Wifi,
  WifiOff,
} from 'lucide-react';
import {
  ARABIC_SCALE_MAX,
  ARABIC_SCALE_MIN,
  TEXT_SCALE_MAX,
  TEXT_SCALE_MIN,
  useSettings,
  type Language,
  type Profile,
  type Theme,
} from '../context/SettingsContext';
import { useT } from '../lib/i18n';
import { isStandalone, useInstallPrompt, useOnlineStatus } from '../lib/pwa';
import { ArabicText } from './ArabicText';
import { LogoPreviewModal } from './LogoPreviewModal';
import { Sheet } from './Sheet';

interface SettingsSheetProps {
  open: boolean;
  onClose: () => void;
}

interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  icon?: ReactNode;
}

function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="grid grid-cols-2 gap-2">
      {options.map((opt) => {
        const selected = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(opt.value)}
            className={[
              'tap-target flex items-center justify-center gap-2 rounded-2xl border px-3 py-2.5 text-sm font-semibold transition-colors',
              selected
                ? 'border-accent bg-accent-soft text-fg'
                : 'border-line bg-bg text-muted hover:text-fg',
            ].join(' ')}
          >
            {opt.icon}
            <span>{opt.label}</span>
            {selected && <Check aria-hidden="true" size={16} className="text-accent" />}
          </button>
        );
      })}
    </div>
  );
}

function FontStepper({
  label,
  hint,
  display,
  canDecrease,
  canIncrease,
  onDecrease,
  onIncrease,
  decreaseAria,
  increaseAria,
}: {
  label: string;
  hint?: string;
  display: string;
  canDecrease: boolean;
  canIncrease: boolean;
  onDecrease: () => void;
  onIncrease: () => void;
  decreaseAria: string;
  increaseAria: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0">
        <p className="text-sm font-semibold">{label}</p>
        {hint && <p className="text-xs text-muted">{hint}</p>}
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          onClick={onDecrease}
          disabled={!canDecrease}
          aria-label={decreaseAria}
          className="tap-target flex items-center justify-center rounded-xl border border-line bg-bg text-fg transition-colors hover:border-accent disabled:cursor-not-allowed disabled:opacity-35"
        >
          <Minus aria-hidden="true" size={18} />
        </button>
        <span
          aria-live="polite"
          className="w-12 text-center text-sm font-semibold tabular-nums text-muted"
        >
          {display}
        </span>
        <button
          type="button"
          onClick={onIncrease}
          disabled={!canIncrease}
          aria-label={increaseAria}
          className="tap-target flex items-center justify-center rounded-xl border border-line bg-bg text-fg transition-colors hover:border-accent disabled:cursor-not-allowed disabled:opacity-35"
        >
          <Plus aria-hidden="true" size={18} />
        </button>
      </div>
    </div>
  );
}

export function SettingsSheet({ open, onClose }: SettingsSheetProps) {
  const {
    settings,
    setTheme,
    setProfile,
    setLanguage,
    adjustArabicScale,
    adjustTextScale,
    resetTypography,
  } = useSettings();
  const { t } = useT();
  const { canInstall, promptInstall } = useInstallPrompt();
  const online = useOnlineStatus();
  const [installMessage, setInstallMessage] = useState<string | null>(null);
  const [logoPreviewOpen, setLogoPreviewOpen] = useState(false);

  const handleInstall = async () => {
    const outcome = await promptInstall();
    if (outcome === 'accepted') setInstallMessage(t('Installing…', 'Sedang memasang…'));
    else if (outcome === 'dismissed')
      setInstallMessage(
        t(
          'Install dismissed. You can try again from your browser menu.',
          'Pemasangan dibatalkan. Anda boleh cuba lagi dari menu pelayar.',
        ),
      );
    else
      setInstallMessage(
        t(
          'Install prompt is not available right now.',
          'Gesaan pemasangan tidak tersedia buat masa ini.',
        ),
      );
  };

  const standalone = isStandalone();
  const arabicPct = Math.round(settings.arabicScale * 100);
  const textPct = Math.round(settings.textScale * 100);

  return (
    <Sheet open={open} onClose={onClose} title={t('Settings', 'Tetapan')}>
      <div className="space-y-7">
        {/* Language */}
        <section className="space-y-3">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted">
              {t('App language', 'Bahasa aplikasi')}
            </h3>
            <p className="mt-0.5 text-xs text-muted">
              {t(
                'Translates menus, guides, rules & Seerah. Arabic duas and zikr stay untouched.',
                'Menterjemah menu, panduan, hukum & Sirah. Teks Arab doa dan zikir kekal asli.',
              )}
            </p>
          </div>
          <Segmented<Language>
            label={t('App language', 'Bahasa aplikasi')}
            value={settings.language}
            onChange={setLanguage}
            options={[
              {
                value: 'en',
                label: 'English',
                icon: <Languages aria-hidden="true" size={17} />,
              },
              {
                value: 'ms',
                label: 'Bahasa Melayu',
                icon: <Languages aria-hidden="true" size={17} />,
              },
            ]}
          />
        </section>

        {/* Appearance */}
        <section className="space-y-3">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted">
              {t('Display mode', 'Mod paparan')}
            </h3>
            <p className="mt-0.5 text-xs text-muted">
              {t(
                'Sunlight for marble glare, OLED Night for true-black battery saving.',
                'Siang (Sunlight) untuk silau marmar, Malam OLED untuk jimat bateri hitam pekat.',
              )}
            </p>
          </div>
          <Segmented<Theme>
            label={t('Display mode', 'Mod paparan')}
            value={settings.theme}
            onChange={setTheme}
            options={[
              {
                value: 'sunlight',
                label: t('Sunlight', 'Siang'),
                icon: <Sun aria-hidden="true" size={17} />,
              },
              {
                value: 'night',
                label: t('OLED Night', 'Malam OLED'),
                icon: <Moon aria-hidden="true" size={17} />,
              },
            ]}
          />
        </section>

        {/* Ritual profile */}
        <section className="space-y-3">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted">
              {t('Ritual profile', 'Profil ibadah')}
            </h3>
            <p className="mt-0.5 text-xs text-muted">
              {t(
                "Tailors the ritual guide to you. Men-only cues (Raml, Idtiba') stay hidden unless you choose Male.",
                "Menyesuaikan panduan ibadah untuk anda. Panduan khusus lelaki (Raml, Idtiba') disembunyikan kecuali anda memilih Lelaki.",
              )}
            </p>
          </div>
          <Segmented<Profile>
            label={t('Ritual profile', 'Profil ibadah')}
            value={settings.profile}
            onChange={setProfile}
            options={[
              {
                value: 'female',
                label: t('Female', 'Wanita'),
                icon: <UserRound aria-hidden="true" size={17} />,
              },
              {
                value: 'male',
                label: t('Male', 'Lelaki'),
                icon: <UserRound aria-hidden="true" size={17} />,
              },
            ]}
          />
          <p className="rounded-xl border border-line bg-bg px-3.5 py-2.5 text-xs leading-relaxed text-muted">
            {settings.profile === 'female' ? (
              <>
                <span className="font-semibold text-fg">
                  {t('Female profile:', 'Profil wanita:')}
                </span>{' '}
                {t(
                  "women's rulings (Niat Bersyarat, haid guidance, Rawdah entry) are surfaced first; men's Raml and Idtiba' cues are hidden.",
                  "hukum wanita (Niat Bersyarat, panduan haid, kemasukan Raudhah) diutamakan; panduan Raml dan Idtiba' lelaki disembunyikan.",
                )}
              </>
            ) : (
              <>
                <span className="font-semibold text-fg">
                  {t('Male profile:', 'Profil lelaki:')}
                </span>{' '}
                {t(
                  "Raml and Idtiba' cues become available in Tawaf; women's rulings remain readable under Rules.",
                  "panduan Raml dan Idtiba' dipaparkan semasa Tawaf; hukum wanita masih boleh dibaca di halaman Hukum.",
                )}
              </>
            )}
          </p>
        </section>

        {/* Typography */}
        <section className="space-y-4">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted">
              {t('Text zoom', 'Zum teks')}
            </h3>
            <p className="mt-0.5 text-xs text-muted">
              {t(
                'Zoom Arabic script and reading text separately.',
                'Laraskan zum tulisan Arab dan teks bacaan secara berasingan.',
              )}
            </p>
          </div>

          <FontStepper
            label={t('Arabic', 'Tulisan Arab')}
            hint={t('Duas, Quran & zikr (Amiri)', 'Doa, al-Quran & zikir (Amiri)')}
            display={`${arabicPct}%`}
            canDecrease={settings.arabicScale > ARABIC_SCALE_MIN}
            canIncrease={settings.arabicScale < ARABIC_SCALE_MAX}
            onDecrease={() => adjustArabicScale(-1)}
            onIncrease={() => adjustArabicScale(1)}
            decreaseAria={t('Zoom out Arabic text', 'Kecilkan tulisan Arab')}
            increaseAria={t('Zoom in Arabic text', 'Besarkan tulisan Arab')}
          />

          <div className="rounded-2xl border border-line bg-bg px-4 py-3">
            <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-muted">
              {t('Arabic preview', 'Pratonton tulisan Arab')}
            </p>
            <ArabicText className="text-center">
              بَ تَ ثَ جَ حَ خَ&nbsp;&nbsp;بُ بِ بْ بَّ
            </ArabicText>
          </div>

          <FontStepper
            label={t('Reading text', 'Teks bacaan')}
            hint={t('English & Bahasa Melayu labels and guides', 'Terjemahan, panduan & menu')}
            display={`${textPct}%`}
            canDecrease={settings.textScale > TEXT_SCALE_MIN}
            canIncrease={settings.textScale < TEXT_SCALE_MAX}
            onDecrease={() => adjustTextScale(-1)}
            onIncrease={() => adjustTextScale(1)}
            decreaseAria={t('Zoom out reading text', 'Kecilkan teks bacaan')}
            increaseAria={t('Zoom in reading text', 'Besarkan teks bacaan')}
          />

          {(settings.arabicScale !== 1 || settings.textScale !== 1) && (
            <button
              type="button"
              onClick={resetTypography}
              className="tap-target w-full rounded-xl border border-line bg-bg px-3 text-sm font-semibold text-muted transition-colors hover:border-accent hover:text-fg"
            >
              {t('Reset zoom to 100%', 'Tetapkan semula zum ke 100%')}
            </button>
          )}
        </section>

        {/* Offline & install */}
        <section className="space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-muted">
            {t('Offline & install', 'Luar talian & pemasangan')}
          </h3>
          <div className="space-y-3 rounded-2xl border border-line bg-bg p-4">
            <div className="flex items-center gap-2.5 text-sm">
              {online ? (
                <Wifi aria-hidden="true" size={18} className="text-accent" />
              ) : (
                <WifiOff aria-hidden="true" size={18} className="text-accent" />
              )}
              <span className="font-semibold">
                {online ? t('Online', 'Dalam talian') : t('Offline', 'Luar talian')}
              </span>
              <span className="text-muted">
                {online
                  ? t(
                      'The app shell is cached for Airplane Mode after first load.',
                      'Aplikasi disimpan dalam cache untuk Mod Pesawat selepas muatan pertama.',
                    )
                  : t(
                      'Running from the local cache. Everything you need is on this device.',
                      'Beroperasi daripada cache tempatan. Semua data berada di peranti ini.',
                    )}
              </span>
            </div>
            <div className="flex items-center gap-2.5 text-sm">
              <Smartphone aria-hidden="true" size={18} className="text-accent" />
              <span className="font-semibold">
                {standalone
                  ? t('Installed app', 'Aplikasi dipasang')
                  : t('Browser tab', 'Tab pelayar')}
              </span>
              <span className="text-muted">
                {standalone
                  ? t('Running in standalone mode.', 'Berjalan dalam mod aplikasi penuh.')
                  : t(
                      'Add to Home Screen to launch full-screen.',
                      'Tambah ke Skrin Utama untuk paparan skrin penuh.',
                    )}
              </span>
            </div>
            {!standalone && (
              <>
                <button
                  type="button"
                  onClick={handleInstall}
                  disabled={!canInstall}
                  className="tap-target flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 text-sm font-bold text-accent-fg transition-opacity disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <Download aria-hidden="true" size={18} />
                  {t('Install app', 'Pasang aplikasi')}
                </button>
                {!canInstall && (
                  <p className="text-xs leading-relaxed text-muted">
                    {installMessage ??
                      t(
                        'On iPhone/iPad: tap Share → Add to Home Screen. Note: iOS keeps Safari and Home Screen storage separate — use Sync & backup in My Duas to sync them automatically.',
                        'Di iPhone/iPad: ketik Kongsi → Tambah ke Skrin Utama. Nota: iOS mengasingkan storan Safari dan Skrin Utama — guna Segerak & sandaran di Doa Saya untuk menyegerakkannya secara automatik.',
                      )}
                  </p>
                )}
                {canInstall && installMessage && (
                  <p className="text-xs text-muted">{installMessage}</p>
                )}
              </>
            )}
          </div>
        </section>

        {/* About */}
        <section className="space-y-2 pb-2 text-xs leading-relaxed text-muted">
          <h3 className="text-xs font-bold uppercase tracking-wider text-muted">
            {t('About', 'Perihal')}
          </h3>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setLogoPreviewOpen(true)}
              aria-label={t('Preview app logo', 'Pratonton logo aplikasi')}
              title={t('Preview app logo', 'Pratonton logo aplikasi')}
              className="flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-white p-1 ring-1 ring-line transition-transform hover:ring-accent active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <img
                src={`${import.meta.env.BASE_URL}icons/pwa-192x192.png`}
                alt={t('Umrah Companion logo', 'Logo Teman Umrah')}
                width={48}
                height={48}
                decoding="async"
                className="h-full w-full object-contain"
              />
            </button>
            <div className="min-w-0">
              <p className="font-semibold text-fg">
                {t('Umrah Companion · v0.4.0', 'Teman Umrah · v0.4.0')}
              </p>
              <p className="text-[11px] text-muted">
                {t("Shafi'i · Offline-first PWA", "Mazhab Syafi'i · PWA Luar Talian")}
              </p>
            </div>
          </div>
          <p>
            {t(
              "Shafi'i baseline (Pejabat Mufti Wilayah Persekutuan & Lembaga Tabung Haji). 100% local: no account, no server, no analytics.",
              "Berpandukan Mazhab Syafi'i (Pejabat Mufti Wilayah Persekutuan & Lembaga Tabung Haji). 100% luar talian: tiada akaun, tiada pelayan, tiada penjejakan.",
            )}
          </p>
        </section>
      </div>
      <LogoPreviewModal open={logoPreviewOpen} onClose={() => setLogoPreviewOpen(false)} />
    </Sheet>
  );
}

export default SettingsSheet;
