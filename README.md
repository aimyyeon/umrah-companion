# Umrah Companion

An offline-first, single-user Progressive Web App (PWA) for Umrah according to **Mazhab Syafi'i** — a calm ritual companion, an editable dua vault, fiqh rules, seerah notes, and a quick travel & emergency drawer that all keep working with no network connection.

Built with **React 18 + TypeScript + Vite + Tailwind CSS** and installable to the phone's home screen. Every asset, including Arabic `.woff2` fonts, is precached by a service worker. There is no backend, no login, no analytics and no CDN.

**Live app:** <https://aimyyeon.github.io/umrah-companion/>

> **Source of truth:** [`PRD.md`](./PRD.md) — product requirements, jurisprudential baseline and the trusted reference sources used for manual content entry.

## Status

- ✅ **Phase 1 — Foundation, PWA & Arabic typography:** app shell, bottom navigation, Sunlight / OLED Night themes, female / male ritual profile, independent Arabic and text font scales, local Amiri font, installable PWA with offline precache.
- ✅ **Phase 2 — Dua Vault & Salam requests:** IndexedDB (Dexie) CRUD, keystroke auto-save, Unlock-to-Edit guardrail for verified Arabic, priority reordering, category filters, location pinning, bulk paste, Salam Requests checklist and one-click JSON export/import backup.
- ✅ **Phase 3 — Context-aware Ritual Companion & Madinah Rawdah Guide:** 7-stage linear ritual engine (Miqat → Tawaf Wada'), Tawaf counter with **Pause / Renew Wudu**, Sa'ie directional counter + 3× Safa/Marwa repetition tracker, 2-second tap debounce & Undo, Wake Lock + Focus Utilities bar, inline `+ Add / Edit Dua` everywhere, and dedicated `/ritual/rawdah` guide (Al-Kafi #906 Haid reminder, Nusuk permit quick-open, pre-entry checklist, time-boxed steps, Al-Kafi #462 Ziarah Maqam slots & synced Salam Requests checklist).
- ✅ **Phase 4 — Mazhab Syafi'i Rules, Seerah Guide & Emergency Drawer:** `/rules` (5 Rukun, 2 Wajib, Syarat Sah Tawaf, Tawaf Wada', Women-Specific section, 13 Larangan Ihram with Itlaf/Taroffuh tags & instant search, editable offline Travel Logistics checklist), `/history` (Mecca / Madinah / Taif with per-entry Pre-Trip Study vs. 60-second On-Site Card toggle, read progress & Taif → Tawaf Wada' cross-links), and global **Travel & Emergency Drawer** (full-screen Arabic Taxi Card, tap-to-call emergency contacts, and IndexedDB Blob offline document vault).
- ✅ **Phase 5 (Content Populated — Ready for Personal Proofreading & Walk Test):** populated all four local datasets from Pejabat Mufti WP, Lembaga Tabung Haji, Sahih al-Bukhari, Sahih Muslim, and Quranic sources:
  - [`src/data/verifiedDuas.json`](./src/data/verifiedDuas.json) — 25 recommended Umrah duas & zikr with full Arabic tashkeel, transliteration, translation, trusted Quran/Sahih/Mufti WP/Tabung Haji citations, and location pins across every ritual stage (Miqat through Rawdah & Taif).
  - [`src/data/rawdahSalam.json`](./src/data/rawdahSalam.json) — 3 Al-Kafi #462 Ziarah Maqam greetings (Rasulullah SAW, Abu Bakr RA, Umar RA).
  - [`src/data/fiqhRules.json`](./src/data/fiqhRules.json) — 30 Mazhab Syafi'i rulings (5 Rukun, 2 Wajib, Syarat Sah Tawaf, Tawaf Wada', Women's rulings, and all 13 Larangan Ihram with Itlaf/Taroffuh tags).
  - [`src/data/seerahGuide.json`](./src/data/seerahGuide.json) — 14 Mecca, Madinah & Taif Seerah stories (both 60-second On-Site Cards and deep Pre-Trip Study reflections showing why we love and respect the people of that era).
  - _Recommended before departure:_ proofread Arabic tashkeel on your actual phone and run a 15-minute outdoor midday sunlight walk test in Airplane Mode.

- ✅ **Bilingual UI (English ↔ Bahasa Melayu):** 1-tap `BM`/`EN` language toggle in the top bar & Settings translating all screens, ritual guidance, fiqh rules, Seerah stories, Rawdah greetings, and drawers offline while keeping every Arabic text & tashkeel untouched.
- ✅ **Private Encrypted Kirim Doa Portal (`/kirim`):** shareable friend link secured with browser **ECDH P-256 + AES-256-GCM** end-to-end encryption — friends submit their name, dua, and optional Kirim Salam on an isolated page where nobody else can read anyone else's dua; only your device holds the private key to unlock requests directly into **My Duas** & **Salam**. Includes an optional zero-knowledge Cloudflare Worker relay ([`relay/worker.js`](./relay/worker.js)) for hands-free inbox sync.

See [`STATUS.md`](./STATUS.md) for detailed verification results (28/28 headless Chrome E2E checks passed, including Airplane Mode, full BM translation, and Kirim Doa E2E encryption) and the Phase 5 checklist.

## Modules

| Module | Route | Purpose |
| --- | --- | --- |
| Ritual companion | `/ritual` | 7-stage Umrah guide (Miqat → Tahallul → Tawaf Wada') with debounced counters, Wudu Pause, Wake Lock & inline duas |
| Madinah Rawdah guide | `/ritual/rawdah` | Time-boxed 10–15 min Rawdah flow, Al-Kafi #906 Haid reminder, Al-Kafi #462 salam slots & synced Salam checklist |
| Dua Vault & Kirim Doa | `/duas` | Personal duas, categories, location pins, ordering, Salam Requests, private Kirim Doa portal, JSON backup |
| Friend Kirim Doa form | `/kirim` | Isolated friend-facing form that encrypts each dua to the pilgrim's public key before sharing |
| Rules & Fiqh | `/rules` | Mazhab Syafi'i Rukun, Wajib, Syarat Sah, Women's rulings, 13 Larangan Ihram search & editable Travel Logistics |
| Seerah & Ziyarah | `/history` | Mecca / Madinah / Taif — Pre-Trip Study & 60-second On-Site Cards, read progress & Fiqh cross-links |
| Travel & Emergency | top-right drawer | Full-screen Arabic Taxi Card, tap-to-call contacts & IndexedDB offline permit/document screenshots |
| Settings | top bar sheet | Theme, ritual profile, Arabic and text font scale, install/offline status |

## Tech stack

| Layer | Technology |
| --- | --- |
| Framework | React 18 · Vite 7 · TypeScript 5.9 |
| Styling | Tailwind CSS 3.4 (CSS-variable theme tokens) |
| Offline / PWA | `vite-plugin-pwa` (Workbox), `registerType: 'prompt'` |
| Local database | Dexie 4 (IndexedDB, v2 schema) |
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
│   ├── components/          # App shell, bottom nav, settings, emergency drawer, dua/ritual/rules/seerah UI
│   ├── context/             # SettingsContext (theme, profile, font scales) & EmergencyDrawerContext
│   ├── data/                # Manually verified static JSON (shipped as []) + schema guide (data/README.md)
│   ├── db/                  # Dexie v2 schema, dua/ritual/travel repositories, seeding, backup/restore
│   ├── lib/                 # Constants, wake lock, search/slot helpers, ids, PWA helpers
│   ├── pages/               # Ritual, Rawdah, Dua Vault, Rules, Seerah
│   ├── types/               # Strict TypeScript interfaces from PRD §5
│   └── index.css            # Theme tokens + @font-face
├── .github/workflows/       # CI (typecheck, build, dist artifact) + GitHub Pages deploy
├── PRD.md                   # Product requirements (source of truth)
├── STATUS.md                # Phase progress, verification log & Phase 5 checklist
└── vite.config.ts           # Vite + PWA manifest + Workbox precache config
```

## Offline-first design

- **All user data stays on the device** in IndexedDB via Dexie (duas, salam requests, ritual progress, logistics checklist, Seerah read state, taxi cards, emergency contacts, and offline permit/visa image Blobs). Nothing is uploaded anywhere.
- **Settings** (theme, profile, font scales) live in `localStorage` under `umrah.settings.v1`, with an inline pre-paint script in `index.html` to avoid a theme flash.
- **Backups:** the Dua Vault has 1-click JSON export/import so data survives clearing browser storage or moving to a new phone.
- **Cached app shell only:** the service worker precaches the app shell, fonts, icons and static data (`maximumFileSizeToCacheInBytes: 3 MB`). User content is never put in the cache.
- **Prompt-based updates:** a new service worker waits for the user's tap instead of swapping code mid-ritual.

## Content & proofreading

All four `src/data/*.json` files (`verifiedDuas.json`, `rawdahSalam.json`, `fiqhRules.json`, `seerahGuide.json`) are stored as clean local JSON for easy human proofreading against the official Malaysian sources in `PRD.md` §8 (Pejabat Mufti Wilayah Persekutuan & Lembaga Tabung Haji). Seeded duas keep their original Arabic protected behind **Unlock to Edit** + **Restore Original** in the Dua Vault. See [`src/data/README.md`](./src/data/README.md) for the schemas and editing rules.

## Continuous integration & deployment

- **`.github/workflows/ci.yml`** runs on every push to `main`, on pull requests and on manual dispatch: `npm ci` → `npm run typecheck` → `npm run build` → uploads `dist/` as a downloadable build artifact (kept 14 days).
- **`.github/workflows/deploy.yml`** runs on every push to `main` (and manual dispatch): builds the app, uploads the Pages artifact and deploys it to **GitHub Pages** → <https://aimyyeon.github.io/umrah-companion/>.
