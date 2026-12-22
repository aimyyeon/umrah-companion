import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

/**
 * Minimal shape of the Screen Wake Lock API so the app compiles on browsers
 * whose DOM typings do not include it yet.
 */
interface WakeLockSentinelLike {
  released: boolean;
  release: () => Promise<void>;
  addEventListener: (type: 'release', listener: () => void) => void;
  removeEventListener: (type: 'release', listener: () => void) => void;
}

interface WakeLockApiLike {
  request: (type: 'screen') => Promise<WakeLockSentinelLike>;
}

function getWakeLockApi(): WakeLockApiLike | null {
  if (typeof navigator === 'undefined') return null;
  const nav = navigator as Navigator & { wakeLock?: WakeLockApiLike };
  const api = nav.wakeLock;
  return api && typeof api.request === 'function' ? api : null;
}

export interface UseWakeLockResult {
  /** False when the browser has no Screen Wake Lock API. */
  supported: boolean;
  /** The user has asked the screen to stay awake. */
  enabled: boolean;
  /** A sentinel is currently held (the OS may release it when hidden). */
  active: boolean;
  /** Graceful fallback / error notice, if any. */
  message: string | null;
  toggle: () => void;
}

const FALLBACK_MESSAGE =
  'Screen Wake Lock is not available in this browser. Keep the screen on manually.';

/**
 * Screen Wake Lock toggle for the pinned ritual utility bar.
 *
 * - Requests `navigator.wakeLock.request('screen')` on demand.
 * - Re-acquires the lock when the tab becomes visible again (the browser
 *   silently releases it when the page is hidden).
 * - Falls back to a visible notice instead of failing silently.
 */
export function useWakeLock(): UseWakeLockResult {
  const api = useMemo(getWakeLockApi, []);
  const supported = api !== null;

  const [enabled, setEnabled] = useState(false);
  const [active, setActive] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const enabledRef = useRef(false);
  const sentinelRef = useRef<WakeLockSentinelLike | null>(null);
  const requestIdRef = useRef(0);

  const releaseCurrent = useCallback(async () => {
    const sentinel = sentinelRef.current;
    sentinelRef.current = null;
    if (!sentinel) return;
    try {
      await sentinel.release();
    } catch {
      // The browser may already have released it (e.g. tab hidden).
    }
  }, []);

  const acquire = useCallback(async () => {
    if (!api) return;
    if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;

    const requestId = ++requestIdRef.current;
    try {
      const sentinel = await api.request('screen');
      if (requestId !== requestIdRef.current || !enabledRef.current) {
        // The user turned the toggle off while the request was in flight.
        void sentinel.release().catch(() => undefined);
        return;
      }
      sentinelRef.current = sentinel;
      setActive(true);
      setMessage(null);
      sentinel.addEventListener('release', () => {
        if (sentinelRef.current === sentinel) {
          sentinelRef.current = null;
          setActive(false);
        }
      });
    } catch (error) {
      console.warn('[wake-lock] request failed:', error);
      if (requestId !== requestIdRef.current) return;
      enabledRef.current = false;
      setEnabled(false);
      setActive(false);
      setMessage(FALLBACK_MESSAGE);
    }
  }, [api]);

  const toggle = useCallback(() => {
    if (!api) {
      setMessage(FALLBACK_MESSAGE);
      return;
    }

    const next = !enabledRef.current;
    enabledRef.current = next;
    setEnabled(next);
    setMessage(null);

    if (next) {
      void acquire();
    } else {
      requestIdRef.current += 1;
      setActive(false);
      void releaseCurrent();
    }
  }, [acquire, api, releaseCurrent]);

  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible' && enabledRef.current && !sentinelRef.current) {
        void acquire();
      }
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      requestIdRef.current += 1;
      enabledRef.current = false;
      void releaseCurrent();
    };
  }, [acquire, releaseCurrent]);

  return { supported, enabled, active, message, toggle };
}

export default useWakeLock;
