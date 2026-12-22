/**
 * Single public endpoint for the shared multi-user Kirim Doa Cloudflare Worker.
 *
 * Once you deploy `relay/worker.js` on Cloudflare's free tier (takes ~2 minutes,
 * see `relay/README.md`), paste your `https://....workers.dev` URL below (or set
 * `VITE_KIRIM_API_URL` at build time).
 *
 * That single URL serves unlimited pilgrims (you, your mother, anyone) — each
 * phone automatically creates its own private inbox and unique share link.
 */
export const DEFAULT_KIRIM_API_URL = 'https://umrah-kirim-doa.aimibakri11.workers.dev';

const LOCAL_TEST_OVERRIDE_KEY = '__umrah_kirim_test_api__';

function isLocalHostname(): boolean {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname;
  return host === 'localhost' || host === '127.0.0.1';
}

export function getKirimApiUrl(): string {
  const fromEnv = (import.meta.env.VITE_KIRIM_API_URL as string | undefined)?.trim();
  if (fromEnv) return fromEnv.replace(/\/+$/, '');

  if (isLocalHostname()) {
    try {
      const override = window.localStorage.getItem(LOCAL_TEST_OVERRIDE_KEY)?.trim();
      if (override) return override.replace(/\/+$/, '');
    } catch {
      // Ignore storage restrictions.
    }
  }

  return DEFAULT_KIRIM_API_URL.trim().replace(/\/+$/, '');
}

export function isKirimServiceConfigured(): boolean {
  return getKirimApiUrl().length > 0;
}
