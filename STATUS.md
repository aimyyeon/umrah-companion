# Status — Phase 1 complete

_Last updated: 2026-12-21_

Phase 1 (Foundation, PWA & Arabic Typography) is scaffolded and verified. The app lives at the
root of this folder; `PRD.md` is the PRD / source of truth, and `README.md` is the project overview.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173 (service worker also enabled in dev)
npm run build      # typecheck + production build to dist/
npm run preview    # serve dist/ at http://localhost:4173
```

> Note: on this WSL `/mnt/c` drive a production build takes ~3 minutes wall-clock (disk I/O), so
> use a generous timeout.

To install on a phone, serve `dist/` over HTTPS (or `localhost`) and use "Add to Home Screen".
Service workers require a secure context.

## What is in place

| PRD Phase 1 item | Where |
| --- | --- |
| Vite + React 18 + TypeScript + Tailwind + `vite-plugin-pwa` + Dexie | `package.json`, `vite.config.ts`, `tailwind.config.js`, `tsconfig.json` |
| Strict TS interfaces from PRD Section 5 | `src/types/umrah.ts` (verbatim) |
| Sunlight / OLED Night theme | CSS variable tokens in `src/index.css`, applied via `data-theme` on `<html>` |
| Female / Male ritual profile | `src/context/SettingsContext.tsx` + Settings sheet |
| Independent Arabic & text font steppers | `--arabic-scale` / `--text-scale` CSS variables, persisted |
| Local Arabic font (Amiri 400 + 700, Arabic subset) | `public/fonts/amiri-*.woff2` (SIL OFL), `@font-face` in `src/index.css` |
| `ArabicText` component (`dir="rtl"`, `lang="ar"`, Amiri, line-height 2.1, 26px base) | `src/components/ArabicText.tsx` |
| 4-tab bottom navigation (Ritual / My Duas / Rules / Seerah) | `src/components/BottomNav.tsx` |
| Settings sheet (theme, profile, text sizes, install/offline status) | `src/components/SettingsSheet.tsx` |
| Service worker registration + offline-ready / update toasts | `src/components/PwaStatus.tsx`, `src/lib/pwa.ts` |
| PWA manifest + icons (192, 512, maskable, apple-touch, favicon) | `vite.config.ts`, `public/icons/`, `public/favicon.svg` |
| Placeholder module screens (honest "Phase N" states, no invented content) | `src/pages/*.tsx` |

## Verification (headless Chrome, 390×844 mobile emulation, against `vite preview`)

- Service worker registers, activates, and controls the page after reload.
- Precache: 15 entries, **497.66 KiB** total (budget: 5 MB).
- Airplane Mode test: network emulated offline → full reload of `/history` renders (heading, 4 nav
  tabs, app shell); navigating offline to `/ritual` works. `navigator.onLine === false`.
- Arabic specimen: computed `font-family: Amiri, …`, `dir="rtl"`, `lang="ar"`, `26px`, line-height
  `54.6px` (2.1), `document.fonts.check('26px Amiri') === true`, tashkeel renders cleanly in
  screenshots (both themes).
- Theme toggle Sunlight ↔ OLED Night updates `data-theme`, `<meta name="theme-color">` and persists
  across reload. Profile and font scales persist too (verified `arabicScale 1.2` → 31.2px,
  `textScale 1.05` → root 16.8px).
- Settings sheet closes on Escape; focus returns to the opener.
- Zero console messages and zero page errors across all tabs and the offline reload.

## Decisions & notes

- **No religious text exists in the repo yet** — by design. `src/data/*.json` is not created in
  Phase 1; content is added manually in Phase 5 from the official sources in PRD Section 8. The only
  Arabic in the UI is a non-religious typography specimen (isolated letters with harakat) in
  Settings, used to prove the font renders diacritics.
- **Settings persistence:** small preferences (theme, profile, font scales) live in `localStorage`
  under `umrah.settings.v1`, with an inline pre-paint script in `index.html` to avoid theme flash.
  All user-authored content (duas, salam list, ritual state, documents) will go to IndexedDB via
  Dexie from Phase 2 — Dexie is installed but no tables exist yet.
- **Routing:** `BrowserRouter` with `/`, `/ritual`, `/duas`, `/rules`, `/history`; Workbox
  `navigateFallback` serves `index.html` for deep links offline.
- **UI language:** English labels matching the PRD module names, with Malay fiqh terms kept as-is
  (Niat Bersyarat, Tawaf Wada', Larangan Ihram, etc.).
- **Versions:** React 18.3.1 (per PRD), Vite 7, TypeScript 5.9, Tailwind 3.4, vite-plugin-pwa 1.3,
  Dexie 4, lucide-react 1.94.
- **PWA update flow:** `registerType: 'prompt'` — an update toast appears when a new SW is waiting
  and reloads on tap (avoids swapping code mid-ritual).

## Next: Phase 2 — Live Editable Dua Vault & Salam Entrustments

1. `src/db/dexieDb.ts`: `duas` and `salamRequests` tables (plus later `ritualState`, `travelDocs`).
2. Seed `src/data/verifiedDuas.json` into IndexedDB on first load (file starts as an empty array
   until Phase 5 content is added).
3. Build `/duas`: CRUD, keystroke auto-save, category filters, location pinning, drag/priority
   reorder, Unlock-to-Edit + Restore Original for seeded Arabic, bulk paste modal, Salam Requests
   checklist, JSON export/import.
