import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// Served from a GitHub Pages project subpath in every mode (dev, preview and
// production build) so routing, the PWA scope and asset URLs always match the
// deployed app at https://aimyyeon.github.io/umrah-companion/.
export default defineConfig(() => {
  const base = '/umrah-companion/';

  return {
    base,
    plugins: [
      react(),
      VitePWA({
        registerType: 'prompt',
        injectRegister: null,
        includeAssets: [
          'favicon.svg',
          'umrah-companion-logo.jpeg',
          'icons/favicon-32x32.png',
          'icons/apple-touch-icon.png',
          'icons/pwa-192x192.png',
          'icons/pwa-512x512.png',
        ],
        manifest: {
          name: 'Umrah Companion',
          short_name: 'Umrah',
          description:
            'Offline-first Umrah companion (Mazhab Syafi\u2019i): ritual guide, dua vault, fiqh rules and seerah.',
          lang: 'en',
          dir: 'ltr',
          start_url: base,
          scope: base,
          display: 'standalone',
          orientation: 'portrait',
          background_color: '#000000',
          theme_color: '#0A0A0A',
          categories: ['lifestyle', 'travel', 'education'],
          icons: [
            {
              src: 'icons/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: 'icons/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any maskable',
            },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,svg,png,woff2,json}'],
          navigateFallback: 'index.html',
          cleanupOutdatedCaches: true,
          clientsClaim: true,
          // App shell only. User content lives in IndexedDB, never in the cache.
          maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        },
        devOptions: {
          enabled: true,
          type: 'module',
        },
      }),
    ],
    build: {
      target: 'es2020',
      sourcemap: false,
      rollupOptions: {
        output: {
          manualChunks: {
            three_vendor: ['three', '@react-three/fiber', '@react-three/drei'],
          },
        },
      },
    },
  };
});
