import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { useT } from '../lib/i18n';

const PREVIEW_LOGO_SRC = `${import.meta.env.BASE_URL}icons/pwa-512x512.png`;

export interface LogoPreviewModalProps {
  open: boolean;
  onClose: () => void;
}

/**
 * Centered lightbox preview for the Umrah Companion app logo.
 *
 * Rendered into `document.body` via a portal so backdrop-filter headers
 * (`TopBar`) never clip it, and layered above `Sheet` (`z-[60]`).
 */
export function LogoPreviewModal({ open, onClose }: LogoPreviewModalProps) {
  const { t } = useT();
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();

  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    closeBtnRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        onClose();
      }
    };

    document.addEventListener('keydown', onKeyDown, true);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', onKeyDown, true);
      document.body.style.overflow = prevOverflow;
      previouslyFocused?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-5">
      <button
        type="button"
        aria-label={t('Close logo preview', 'Tutup pratonton logo')}
        tabIndex={-1}
        onClick={onClose}
        className="absolute inset-0 bg-black/75 backdrop-blur-sm"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative flex w-full max-w-xs flex-col items-center rounded-3xl border border-line bg-surface p-5 text-center shadow-2xl"
      >
        <button
          ref={closeBtnRef}
          type="button"
          onClick={onClose}
          aria-label={t('Close logo preview', 'Tutup pratonton logo')}
          className="tap-target absolute right-2.5 top-2.5 flex items-center justify-center rounded-xl text-muted transition-colors hover:text-fg"
        >
          <X aria-hidden="true" size={20} />
        </button>

        <div className="mt-4 flex h-60 w-60 items-center justify-center rounded-3xl bg-white p-4 shadow-md ring-1 ring-line">
          <img
            src={PREVIEW_LOGO_SRC}
            alt={t('Umrah Companion logo', 'Logo Teman Umrah')}
            width={512}
            height={512}
            className="h-full w-full object-contain"
          />
        </div>

        <h2 id={titleId} className="mt-4 text-base font-bold text-fg">
          {t('Umrah Companion', 'Teman Umrah')}
        </h2>
        <p className="mt-0.5 text-xs text-muted">
          {t("Shafi'i · Offline-first PWA", "Mazhab Syafi'i · PWA Luar Talian")}
        </p>
      </div>
    </div>,
    document.body,
  );
}

export default LogoPreviewModal;
