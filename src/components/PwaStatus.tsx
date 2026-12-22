import { useEffect, useRef, useState } from 'react';
import { registerSW } from 'virtual:pwa-register';
import { RefreshCw, WifiOff, X } from 'lucide-react';
import { useT } from '../lib/i18n';

/**
 * Registers the Workbox service worker and surfaces two small toasts:
 *  - "Ready to work offline" once precaching completes.
 *  - "New version available" when an updated SW is waiting.
 */
export function PwaStatus() {
  const { t } = useT();
  const [offlineReady, setOfflineReady] = useState(false);
  const [needRefresh, setNeedRefresh] = useState(false);
  const updateRef = useRef<((reloadPage?: boolean) => Promise<void>) | null>(null);

  useEffect(() => {
    const update = registerSW({
      immediate: true,
      onOfflineReady() {
        setOfflineReady(true);
      },
      onNeedRefresh() {
        setNeedRefresh(true);
      },
      onRegisterError(error) {
        console.warn('[PWA] Service worker registration failed:', error);
      },
    });
    updateRef.current = update;
  }, []);

  useEffect(() => {
    if (!offlineReady) return;
    const timer = window.setTimeout(() => setOfflineReady(false), 6000);
    return () => window.clearTimeout(timer);
  }, [offlineReady]);

  if (!offlineReady && !needRefresh) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-[calc(76px+env(safe-area-inset-bottom,0px))] z-40 flex justify-center px-4"
    >
      <div className="pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-3 shadow-2xl">
        {needRefresh ? (
          <>
            <RefreshCw aria-hidden="true" size={18} className="shrink-0 text-accent" />
            <p className="min-w-0 flex-1 text-sm font-medium">
              {t('A new version is available.', 'Versi baharu tersedia.')}
            </p>
            <button
              type="button"
              onClick={() => void updateRef.current?.(true)}
              className="tap-target shrink-0 rounded-xl bg-accent px-3 text-sm font-bold text-accent-fg"
            >
              {t('Reload', 'Muat semula')}
            </button>
          </>
        ) : (
          <>
            <WifiOff aria-hidden="true" size={18} className="shrink-0 text-accent" />
            <p className="min-w-0 flex-1 text-sm font-medium">
              {t(
                'Ready to work offline. You can switch on Airplane Mode.',
                'Sedia digunakan luar talian. Anda boleh hidupkan Mod Pesawat.',
              )}
            </p>
            <button
              type="button"
              onClick={() => setOfflineReady(false)}
              aria-label={t('Dismiss', 'Tutup')}
              className="tap-target -mr-2 flex shrink-0 items-center justify-center rounded-xl text-muted hover:text-fg"
            >
              <X aria-hidden="true" size={18} />
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export default PwaStatus;
