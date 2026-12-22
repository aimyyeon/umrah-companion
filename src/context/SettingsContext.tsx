import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

export type Theme = 'sunlight' | 'night';
export type Profile = 'female' | 'male';
export type Language = 'en' | 'ms';

export interface Settings {
  theme: Theme;
  profile: Profile;
  language: Language;
  /** Multiplier applied to Arabic text only (0.8 – 1.6, step 0.1). */
  arabicScale: number;
  /** Multiplier applied to UI / translation text (0.85 – 1.3, step 0.05). */
  textScale: number;
}

export const ARABIC_SCALE_MIN = 0.8;
export const ARABIC_SCALE_MAX = 1.6;
export const ARABIC_SCALE_STEP = 0.1;

export const TEXT_SCALE_MIN = 0.85;
export const TEXT_SCALE_MAX = 1.3;
export const TEXT_SCALE_STEP = 0.05;

const STORAGE_KEY = 'umrah.settings.v1';
const LEGACY_SEERAH_LANG_KEY = 'umrah.seerah.lang.v1';

const THEME_COLORS: Record<Theme, string> = {
  sunlight: '#FFFFFF',
  night: '#000000',
};

function prefersNight(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return true;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export const DEFAULT_SETTINGS: Settings = {
  theme: 'night',
  profile: 'female',
  language: 'en',
  arabicScale: 1,
  textScale: 1,
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function roundTo(value: number, step: number): number {
  const decimals = Math.max(0, Math.ceil(-Math.log10(step)));
  return Number((Math.round(value / step) * step).toFixed(decimals));
}

function isTheme(v: unknown): v is Theme {
  return v === 'sunlight' || v === 'night';
}

function isProfile(v: unknown): v is Profile {
  return v === 'female' || v === 'male';
}

function isLanguage(v: unknown): v is Language {
  return v === 'en' || v === 'ms';
}

function loadSettings(): Settings {
  const fallback: Settings = {
    ...DEFAULT_SETTINGS,
    theme: prefersNight() ? 'night' : 'sunlight',
  };
  if (typeof window === 'undefined') return fallback;
  try {
    const legacyLang = window.localStorage.getItem(LEGACY_SEERAH_LANG_KEY);
    const defaultLang: Language = isLanguage(legacyLang) ? legacyLang : 'en';
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...fallback, language: defaultLang };
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return { ...fallback, language: defaultLang };
    const p = parsed as Partial<Record<keyof Settings, unknown>>;
    return {
      theme: isTheme(p.theme) ? p.theme : fallback.theme,
      profile: isProfile(p.profile) ? p.profile : fallback.profile,
      language: isLanguage(p.language) ? p.language : defaultLang,
      arabicScale:
        typeof p.arabicScale === 'number' && Number.isFinite(p.arabicScale)
          ? clamp(roundTo(p.arabicScale, ARABIC_SCALE_STEP), ARABIC_SCALE_MIN, ARABIC_SCALE_MAX)
          : DEFAULT_SETTINGS.arabicScale,
      textScale:
        typeof p.textScale === 'number' && Number.isFinite(p.textScale)
          ? clamp(roundTo(p.textScale, TEXT_SCALE_STEP), TEXT_SCALE_MIN, TEXT_SCALE_MAX)
          : DEFAULT_SETTINGS.textScale,
    };
  } catch {
    return fallback;
  }
}

function applySettings(settings: Settings): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.dataset.theme = settings.theme;
  root.lang = settings.language;
  root.style.setProperty('--arabic-scale', String(settings.arabicScale));
  root.style.setProperty('--text-scale', String(settings.textScale));

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', THEME_COLORS[settings.theme]);
}

export interface SettingsContextValue {
  settings: Settings;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
  setProfile: (profile: Profile) => void;
  setLanguage: (language: Language) => void;
  toggleLanguage: () => void;
  adjustArabicScale: (direction: 1 | -1) => void;
  adjustTextScale: (direction: 1 | -1) => void;
  resetTypography: () => void;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(() => loadSettings());

  useEffect(() => {
    applySettings(settings);
  }, [settings]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Storage full or blocked (private mode): keep in-memory settings.
    }
  }, [settings]);

  useEffect(() => {
    if (!window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => {
      try {
        if (window.localStorage.getItem(STORAGE_KEY)) return;
      } catch {
        return;
      }
      setSettings((prev) => ({ ...prev, theme: e.matches ? 'night' : 'sunlight' }));
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const setTheme = useCallback((theme: Theme) => {
    setSettings((prev) => (prev.theme === theme ? prev : { ...prev, theme }));
  }, []);

  const toggleTheme = useCallback(() => {
    setSettings((prev) => ({ ...prev, theme: prev.theme === 'night' ? 'sunlight' : 'night' }));
  }, []);

  const setProfile = useCallback((profile: Profile) => {
    setSettings((prev) => (prev.profile === profile ? prev : { ...prev, profile }));
  }, []);

  const setLanguage = useCallback((language: Language) => {
    setSettings((prev) => (prev.language === language ? prev : { ...prev, language }));
  }, []);

  const toggleLanguage = useCallback(() => {
    setSettings((prev) => ({ ...prev, language: prev.language === 'en' ? 'ms' : 'en' }));
  }, []);

  const adjustArabicScale = useCallback((direction: 1 | -1) => {
    setSettings((prev) => {
      const next = clamp(
        roundTo(prev.arabicScale + direction * ARABIC_SCALE_STEP, ARABIC_SCALE_STEP),
        ARABIC_SCALE_MIN,
        ARABIC_SCALE_MAX,
      );
      return next === prev.arabicScale ? prev : { ...prev, arabicScale: next };
    });
  }, []);

  const adjustTextScale = useCallback((direction: 1 | -1) => {
    setSettings((prev) => {
      const next = clamp(
        roundTo(prev.textScale + direction * TEXT_SCALE_STEP, TEXT_SCALE_STEP),
        TEXT_SCALE_MIN,
        TEXT_SCALE_MAX,
      );
      return next === prev.textScale ? prev : { ...prev, textScale: next };
    });
  }, []);

  const resetTypography = useCallback(() => {
    setSettings((prev) => ({ ...prev, arabicScale: 1, textScale: 1 }));
  }, []);

  const value = useMemo<SettingsContextValue>(
    () => ({
      settings,
      setTheme,
      toggleTheme,
      setProfile,
      setLanguage,
      toggleLanguage,
      adjustArabicScale,
      adjustTextScale,
      resetTypography,
    }),
    [
      settings,
      setTheme,
      toggleTheme,
      setProfile,
      setLanguage,
      toggleLanguage,
      adjustArabicScale,
      adjustTextScale,
      resetTypography,
    ],
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings(): SettingsContextValue {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used inside <SettingsProvider>.');
  return ctx;
}
