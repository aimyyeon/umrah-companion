# Umrah Companion

An offline-first, single-user Progressive Web App (PWA) for Umrah according to **Mazhab Syafi'i** — a calm ritual companion, an editable dua vault, fiqh rules and seerah notes that all keep working with no network connection.

Built with **React 18 + TypeScript + Vite + Tailwind CSS** and installable to the phone's home screen. Every asset, including Arabic `.woff2` fonts, is precached by a service worker. There is no backend, no login, no analytics and no CDN.

**Live app:** <https://aimyyeon.github.io/umrah-companion/>

> **Source of truth:** [`PRD.md`](./PRD.md) — product requirements, jurisprudential baseline and the trusted reference sources used for manual content entry.

## Status

- ✅ **Phase 1 — Foundation, PWA & Arabic typography:** app shell, bottom navigation, Sunlight / OLED Night themes, female / male ritual profile, independent Arabic and text font scales, local Amiri font, installable PWA with offline precache.
- ✅ **Phase 2 — Dua Vault & Salam requests:** IndexedDB (Dexie) CRUD, keystroke auto-save, Unlock-to-Edit guardrail for verified Arabic, drag/priority ordering, category filters, location pinning, bulk paste, Salam Requests checklist and one-click JSON export/import backup.
- 🚧 **Later phases:** context-aware Ritual companion, Madinah Rawdah guide, Rules & Seerah content and emergency drawer. Those screens currently show honest "planned" states — the app never invents religious text.

See [`STATUS.md`](./STATUS.md) for verification notes and the latest phase progress.

## Modules

| Module | Route | Purpose |
| --- | --- | --- |
| Ritual companion | `/ritual` | Stage-by-stage Umrah guide (Miqat → Tahallul → Tawaf Wada') with counters and inline duas |
| Dua Vault | `/duas` | Personal + verified duas, categories, location pins, ordering, Salam Requests, JSON backup |
| Rules & Fiqh | `/rules` | Rukun, Wajib, Syarat Sah, Ihram prohibitions and travel logistics |
| Seerah & Ziyarah | `/history` | Mecca / Madinah / Taif — study notes and on-site cards |
| Settings | top bar sheet | Theme, ritual profile, Arabic and text font scale, install/offline status |

## Tech stack

| Layer | Technology |
| --- | --- |
| Framework | React 18 · Vite 7 · TypeScript 5.9 |
| Styling | Tailwind CSS 3.4 (CSS-variable theme tokens) |
| Offline / PWA | `vite-plugin-pwa` (Workbox), `registerType: 'prompt'` |
| Local database | Dexie 4 (IndexedDB) |
| Icons | `lucide-react` |
| Arabic typography | Amiri 400 / 700, bundled locally as `.woff2` (`public/fonts/`) |

## Getting started

Requires **Node 20.19+ or 22.12+** (Vite 7).

```bash
npm install
npm run dev        # http://localhost:5173/umrah-companion/ — service worker also enabled in dev
npm run build      # typecheck + production build → dist/ (base path /umrah-companion/)
npm run preview    # serve dist/ at http://localhost:4173/umrah-companion/
npm run typecheck  # tsc --noEmit
```

The app is served from the `/umrah-companion/` base path in every mode (dev, preview and production build) so local behaviour matches the GitHub Pages project URL **<https://aimyyeon.github.io/umrah-companion/>**. The dev server's bare root (`/`) shows nothing — open the `/umrah-companion/` path.

### Install on a phone

Service workers require a secure context. Open **<https://aimyyeon.github.io/umrah-companion/>** (or serve `dist/` from any HTTPS host) in the mobile browser, then choose **Add to Home Screen**. After the first load the app works in Airplane Mode.

## Project structure

```
umrah-companion/
├── public/
│   ├── fonts/               # Local Arabic .woff2 (Amiri, SIL OFL) — no CDN
│   └── icons/               # PWA manifest icons (192, 512, maskable, apple-touch, favicon)
├── src/
│   ├── components/          # App shell, bottom nav, settings sheet, dua UI components
│   ├── context/             # SettingsContext (theme, profile, font scales)
│   ├── data/                # Manually verified static JSON + content rules (data/README.md)
│   ├── db/                  # Dexie schema, repositories, seeding, backup/restore
│   ├── lib/                 # Constants, ids, PWA helpers
│   ├── pages/               # Ritual, Dua Vault, Rules, Seerah
│   ├── types/               # Strict TypeScript interfaces from PRD §5
│   └── index.css            # Theme tokens + @font-face
├── .github/workflows/       # CI (typecheck, build, dist artifact) + GitHub Pages deploy
├── PRD.md                   # Product requirements (source of truth)
├── STATUS.md                # Phase progress and verification notes
└── vite.config.ts           # Vite + PWA manifest + Workbox precache config
```

## Offline-first design

- **All user data stays on the device** in IndexedDB via Dexie (duas, salam requests, and later ritual state and travel documents). Nothing is uploaded anywhere.
- **Settings** (theme, profile, font scales) live in `localStorage` under `umrah.settings.v1`, with an inline pre-paint script in `index.html` to avoid a theme flash.
- **Backups:** the Dua Vault has 1-click JSON export/import so data survives clearing browser storage or moving to a new phone.
- **Cached app shell only:** the service worker precaches the app shell, fonts, icons and static data (`maximumFileSizeToCacheInBytes: 3 MB`). User content is never put in the cache.
- **Prompt-based updates:** a new service worker waits for the user's tap instead of swapping code mid-ritual.

## Content guardrail

Religious content is **never generated by the app or an AI agent**. `src/data/*.json` files are populated manually from the verified Malaysian sources listed in PRD §8 (Pejabat Mufti Wilayah Persekutuan, Lembaga Tabung Haji). `src/data/verifiedDuas.json` deliberately ships as an empty array until that manual entry happens; see [`src/data/README.md`](./src/data/README.md) for the file format and rules.

## Continuous integration & deployment

- **`.github/workflows/ci.yml`** runs on every push to `main`, on pull requests and on manual dispatch: `npm ci` → `npm run typecheck` → `npm run build` → uploads `dist/` as a downloadable build artifact (kept 14 days).
- **`.github/workflows/deploy.yml`** runs on every push to `main` (and manual dispatch): builds the app, uploads the Pages artifact and deploys it to **GitHub Pages** → <https://aimyyeon.github.io/umrah-companion/>.

To publish to another static host, copy the contents of `dist/` to a `umrah-companion` subpath (or change the `base` in `vite.config.ts` and the `basename` logic in `src/main.tsx`).
