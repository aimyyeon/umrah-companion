import { useCallback } from 'react';
import { useSettings, type Language } from '../context/SettingsContext';

export type { Language };

/** Pick English or Bahasa Melayu text based on active language. */
export function pick<T>(lang: Language, en: T, ms: T): T {
  return lang === 'ms' ? ms : en;
}

/**
 * Lightweight translation hook synced with SettingsContext.
 * Keeps all Arabic text untouched while translating UI & content EN ↔ BM.
 */
export function useT() {
  const { settings, setLanguage, toggleLanguage } = useSettings();
  const lang = settings.language;
  const isMs = lang === 'ms';

  const t = useCallback(
    (en: string, ms: string): string => (lang === 'ms' ? ms : en),
    [lang],
  );

  return { lang, isMs, t, setLanguage, toggleLanguage };
}
