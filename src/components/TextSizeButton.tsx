import { useCallback, useEffect, useRef, useState } from 'react';
import { Minus, Plus, RotateCcw } from 'lucide-react';
import {
  ARABIC_SCALE_MAX,
  ARABIC_SCALE_MIN,
  TEXT_SCALE_MAX,
  TEXT_SCALE_MIN,
  useSettings,
} from '../context/SettingsContext';
import { useT } from '../lib/i18n';

export interface TextSizeButtonProps {
  /** Compact variant for dense toolbars like the 3D Practice header. */
  compact?: boolean;
  /** Whether to include the Arabic font-size row (defaults to true). */
  showArabic?: boolean;
  /** Optional language override for isolated pages like Kirim Doa. */
  langOverride?: 'en' | 'ms';
}

const POPOVER_WIDTH = 228;

export function TextSizeButton({
  compact = false,
  showArabic = true,
  langOverride,
}: TextSizeButtonProps) {
  const { settings, adjustArabicScale, adjustTextScale, resetTypography } = useSettings();
  const { lang: appLang } = useT();
  const lang = langOverride ?? appLang;
  const t = (en: string, ms: string) => (lang === 'ms' ? ms : en);

  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number } | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  const isCustomized =
    (showArabic && settings.arabicScale !== 1) || settings.textScale !== 1;

  const updateCoords = useCallback(() => {
    const btn = buttonRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const top = Math.min(rect.bottom + 6, window.innerHeight - 160);
    const desiredLeft = rect.right - POPOVER_WIDTH;
    const left = Math.max(
      12,
      Math.min(desiredLeft, window.innerWidth - POPOVER_WIDTH - 12),
    );
    setCoords({ top, left });
  }, []);

  const handleToggle = () => {
    if (!open) {
      updateCoords();
      setOpen(true);
    } else {
      setOpen(false);
    }
  };

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (
        target &&
        (buttonRef.current?.contains(target) || popoverRef.current?.contains(target))
      ) {
        return;
      }
      setOpen(false);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };

    const onResize = () => updateCoords();

    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onResize);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onResize);
    };
  }, [open, updateCoords]);

  const arabicPct = Math.round(settings.arabicScale * 100);
  const textPct = Math.round(settings.textScale * 100);
  const buttonLabel = t('Adjust text size', 'Laraskan saiz teks');

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={handleToggle}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={buttonLabel}
        title={buttonLabel}
        className={[
          'relative inline-flex shrink-0 items-center justify-center border font-extrabold tracking-tight transition-colors',
          compact
            ? 'min-h-[30px] rounded-lg px-2 text-[11px]'
            : 'min-h-[38px] min-w-[38px] rounded-xl px-2 text-xs',
          open || isCustomized
            ? 'border-accent/50 bg-accent-soft text-accent'
            : 'border-line bg-surface text-fg hover:border-accent',
        ].join(' ')}
      >
        <span>Aa</span>
      </button>

      {open && coords && (
        <div
          ref={popoverRef}
          role="dialog"
          aria-label={t('Text size controls', 'Kawalan saiz teks')}
          style={{ top: coords.top, left: coords.left, width: POPOVER_WIDTH }}
          className="fixed z-[70] rounded-2xl border border-line bg-surface p-3 text-fg shadow-xl"
        >
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted">
              {t('Text size', 'Saiz teks')}
            </span>
            {isCustomized && (
              <button
                type="button"
                onClick={resetTypography}
                className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-semibold text-accent hover:bg-accent-soft"
              >
                <RotateCcw aria-hidden="true" size={11} />
                {t('Reset', 'Asal')}
              </button>
            )}
          </div>

          <div className="space-y-2">
            {showArabic && (
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-fg">
                  {t('Arabic', 'Arab')}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => adjustArabicScale(-1)}
                    disabled={settings.arabicScale <= ARABIC_SCALE_MIN}
                    aria-label={t('Decrease Arabic text size', 'Kecilkan tulisan Arab')}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-bg text-fg transition-colors hover:border-accent disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    <Minus aria-hidden="true" size={14} />
                  </button>
                  <span className="w-10 text-center text-xs font-bold tabular-nums text-muted">
                    {arabicPct}%
                  </span>
                  <button
                    type="button"
                    onClick={() => adjustArabicScale(1)}
                    disabled={settings.arabicScale >= ARABIC_SCALE_MAX}
                    aria-label={t('Increase Arabic text size', 'Besarkan tulisan Arab')}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-bg text-fg transition-colors hover:border-accent disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    <Plus aria-hidden="true" size={14} />
                  </button>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-fg">
                {t('Text', 'Teks')}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => adjustTextScale(-1)}
                  disabled={settings.textScale <= TEXT_SCALE_MIN}
                  aria-label={t('Decrease reading text size', 'Kecilkan teks bacaan')}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-bg text-fg transition-colors hover:border-accent disabled:cursor-not-allowed disabled:opacity-35"
                >
                  <Minus aria-hidden="true" size={14} />
                </button>
                <span className="w-10 text-center text-xs font-bold tabular-nums text-muted">
                  {textPct}%
                </span>
                <button
                  type="button"
                  onClick={() => adjustTextScale(1)}
                  disabled={settings.textScale >= TEXT_SCALE_MAX}
                  aria-label={t('Increase reading text size', 'Besarkan teks bacaan')}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-bg text-fg transition-colors hover:border-accent disabled:cursor-not-allowed disabled:opacity-35"
                >
                  <Plus aria-hidden="true" size={14} />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default TextSizeButton;
