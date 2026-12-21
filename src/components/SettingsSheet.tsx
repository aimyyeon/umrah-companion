import { useState, type ReactNode } from 'react';
import {
  Check,
  Download,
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
  type Profile,
  type Theme,
} from '../context/SettingsContext';
import { isStandalone, useInstallPrompt, useOnlineStatus } from '../lib/pwa';
import { ArabicText } from './ArabicText';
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
}: {
  label: string;
  hint?: string;
  display: string;
  canDecrease: boolean;
  canIncrease: boolean;
  onDecrease: () => void;
  onIncrease: () => void;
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
          aria-label={`Decrease ${label}`}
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
          aria-label={`Increase ${label}`}
          className="tap-target flex items-center justify-center rounded-xl border border-line bg-bg text-fg transition-colors hover:border-accent disabled:cursor-not-allowed disabled:opacity-35"
        >
          <Plus aria-hidden="true" size={18} />
        </button>
      </div>
    </div>
  );
}

export function SettingsSheet({ open, onClose }: SettingsSheetProps) {
  const { settings, setTheme, setProfile, adjustArabicScale, adjustTextScale, resetTypography } =
    useSettings();
  const { canInstall, promptInstall } = useInstallPrompt();
  const online = useOnlineStatus();
  const [installMessage, setInstallMessage] = useState<string | null>(null);

  const handleInstall = async () => {
    const outcome = await promptInstall();
    if (outcome === 'accepted') setInstallMessage('Installing\u2026');
    else if (outcome === 'dismissed')
      setInstallMessage('Install dismissed. You can try again from your browser menu.');
    else setInstallMessage('Install prompt is not available right now.');
  };

  const standalone = isStandalone();
  const arabicPct = Math.round(settings.arabicScale * 100);
  const textPct = Math.round(settings.textScale * 100);

  return (
    <Sheet open={open} onClose={onClose} title="Settings">
      <div className="space-y-7">
        {/* Appearance */}
        <section className="space-y-3">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted">Display mode</h3>
            <p className="mt-0.5 text-xs text-muted">
              Sunlight for marble glare, OLED Night for true-black battery saving.
            </p>
          </div>
          <Segmented<Theme>
            label="Display mode"
            value={settings.theme}
            onChange={setTheme}
            options={[
              {
                value: 'sunlight',
                label: 'Sunlight',
                icon: <Sun aria-hidden="true" size={17} />,
              },
              {
                value: 'night',
                label: 'OLED Night',
                icon: <Moon aria-hidden="true" size={17} />,
              },
            ]}
          />
        </section>

        {/* Ritual profile */}
        <section className="space-y-3">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted">Ritual profile</h3>
            <p className="mt-0.5 text-xs text-muted">
              Tailors the ritual guide to you. Men-only cues (Raml, Idtiba&rsquo;) stay hidden unless
              you choose Male.
            </p>
          </div>
          <Segmented<Profile>
            label="Ritual profile"
            value={settings.profile}
            onChange={setProfile}
            options={[
              {
                value: 'female',
                label: 'Female',
                icon: <UserRound aria-hidden="true" size={17} />,
              },
              {
                value: 'male',
                label: 'Male',
                icon: <UserRound aria-hidden="true" size={17} />,
              },
            ]}
          />
          <p className="rounded-xl border border-line bg-bg px-3.5 py-2.5 text-xs leading-relaxed text-muted">
            {settings.profile === 'female' ? (
              <>
                <span className="font-semibold text-fg">Female profile:</span> women&rsquo;s rulings
                (Niat Bersyarat, haid guidance, Rawdah entry) are surfaced first; men&rsquo;s Raml
                and Idtiba&rsquo; cues are hidden.
              </>
            ) : (
              <>
                <span className="font-semibold text-fg">Male profile:</span> Raml and Idtiba&rsquo;
                cues become available in Tawaf; women&rsquo;s rulings remain readable under Rules.
              </>
            )}
          </p>
        </section>

        {/* Typography */}
        <section className="space-y-4">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted">Text size</h3>
            <p className="mt-0.5 text-xs text-muted">
              Arabic and translation sizes adjust independently.
            </p>
          </div>

          <FontStepper
            label="Arabic text"
            hint="Amiri, line-height 2.1"
            display={`${arabicPct}%`}
            canDecrease={settings.arabicScale > ARABIC_SCALE_MIN}
            canIncrease={settings.arabicScale < ARABIC_SCALE_MAX}
            onDecrease={() => adjustArabicScale(-1)}
            onIncrease={() => adjustArabicScale(1)}
          />

          <div className="rounded-2xl border border-line bg-bg px-4 py-3">
            <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-muted">
              Arabic type specimen
            </p>
            <ArabicText className="text-center">
              بَ تَ ثَ جَ حَ خَ&nbsp;&nbsp;بُ بِ بْ بَّ
            </ArabicText>
          </div>

          <FontStepper
            label="Translation & UI text"
            hint="Malay / English body copy"
            display={`${textPct}%`}
            canDecrease={settings.textScale > TEXT_SCALE_MIN}
            canIncrease={settings.textScale < TEXT_SCALE_MAX}
            onDecrease={() => adjustTextScale(-1)}
            onIncrease={() => adjustTextScale(1)}
          />

          {(settings.arabicScale !== 1 || settings.textScale !== 1) && (
            <button
              type="button"
              onClick={resetTypography}
              className="tap-target w-full rounded-xl border border-line bg-bg px-3 text-sm font-semibold text-muted transition-colors hover:border-accent hover:text-fg"
            >
              Reset text sizes to 100%
            </button>
          )}
        </section>

        {/* Offline & install */}
        <section className="space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-muted">Offline &amp; install</h3>
          <div className="space-y-3 rounded-2xl border border-line bg-bg p-4">
            <div className="flex items-center gap-2.5 text-sm">
              {online ? (
                <Wifi aria-hidden="true" size={18} className="text-accent" />
              ) : (
                <WifiOff aria-hidden="true" size={18} className="text-accent" />
              )}
              <span className="font-semibold">{online ? 'Online' : 'Offline'}</span>
              <span className="text-muted">
                {online
                  ? 'The app shell is cached for Airplane Mode after first load.'
                  : 'Running from the local cache. Everything you need is on this device.'}
              </span>
            </div>
            <div className="flex items-center gap-2.5 text-sm">
              <Smartphone aria-hidden="true" size={18} className="text-accent" />
              <span className="font-semibold">
                {standalone ? 'Installed app' : 'Browser tab'}
              </span>
              <span className="text-muted">
                {standalone
                  ? 'Running in standalone mode.'
                  : 'Add to Home Screen to launch full-screen.'}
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
                  Install app
                </button>
                {!canInstall && (
                  <p className="text-xs leading-relaxed text-muted">
                    {installMessage ??
                      'On iPhone/iPad: tap Share \u2192 Add to Home Screen. On Android/desktop: use the browser menu or the install icon in the address bar.'}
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
        <section className="space-y-1.5 pb-2 text-xs leading-relaxed text-muted">
          <h3 className="text-xs font-bold uppercase tracking-wider text-muted">About</h3>
          <p className="font-semibold text-fg">Umrah Companion · v0.2.0 · Phase 2</p>
          <p>
            Mazhab Syafi&rsquo;i baseline (Pejabat Mufti Wilayah Persekutuan &amp; Lembaga Tabung
            Haji). 100% local: no account, no server, no analytics.
          </p>
          <p>
            Religious text is never generated by the app. It is added manually from vetted official
            sources.
          </p>
        </section>
      </div>
    </Sheet>
  );
}

export default SettingsSheet;
