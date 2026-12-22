# Status — Phases 1–5 Content Populated (Ready for Phone Proofreading & Field Test)

_Last updated: 2026-12-22_

All application phases (**Phases 1, 2, 3, and 4**) and **Phase 5 content datasets** (25 Umrah duas
& zikr, 3 Rawdah Ziarah Maqam greetings, 30 Mazhab Syafi'i rulings, and 14 Mecca/Madinah/Taif
Seerah stories) are built, populated, and verified end-to-end (including Airplane Mode).

## Run it

```bash
npm install
npm run dev        # http://localhost:5173/umrah-companion/ (service worker also enabled in dev)
npm run build      # typecheck + production build to dist/
npm run preview    # serve dist/ at http://localhost:4173/umrah-companion/
npm run typecheck  # tsc --noEmit
```

> On this WSL `/mnt/c` drive a production build takes ~1–2 minutes wall-clock, so use a generous
> timeout.
>
> Every mode uses Vite `base: '/umrah-companion/'` so local behaviour matches the deployed GitHub
> Pages app at <https://aimyyeon.github.io/umrah-companion/>.

To install on a phone, open <https://aimyyeon.github.io/umrah-companion/> (or serve `dist/` over
HTTPS) and tap **Add to Home Screen**. Service workers require a secure context.

## What is in place

### Phase 1 — Foundation, PWA & Arabic typography

| PRD Phase 1 item | Where |
| --- | --- |
| Vite + React 18 + TypeScript + Tailwind + `vite-plugin-pwa` + Dexie | `package.json`, `vite.config.ts`, `tailwind.config.js`, `tsconfig.json` |
| Strict TS interfaces from PRD Section 5 | `src/types/umrah.ts` (verbatim) |
| Sunlight / OLED Night theme | CSS variable tokens in `src/index.css`, `data-theme` on `<html>`, pre-paint script in `index.html` |
| Female / Male ritual profile | `src/context/SettingsContext.tsx` + Settings sheet |
| Independent Arabic & text font steppers | `--arabic-scale` / `--text-scale` CSS variables, persisted |
| Local Arabic font (Amiri 400 + 700, Arabic subset) | `public/fonts/amiri-*.woff2` (SIL OFL), `@font-face` in `src/index.css` |
| `ArabicText` component (`dir="rtl"`, `lang="ar"`, Amiri, line-height 2.1, 26px base) | `src/components/ArabicText.tsx` |
| 4-tab bottom navigation (Ritual / My Duas / Rules / Seerah) | `src/components/BottomNav.tsx` |
| Settings sheet | `src/components/SettingsSheet.tsx` (uses shared `Sheet`) |
| Service worker registration + offline-ready / update toasts | `src/components/PwaStatus.tsx`, `src/lib/pwa.ts` |
| PWA manifest + icons | `vite.config.ts`, `public/icons/`, `public/favicon.svg` |

### Phase 2 — Live editable Dua Vault & Salam entrustments

| PRD Phase 2 item | Where |
| --- | --- |
| IndexedDB schema (v1 → v2) | `src/db/dexieDb.ts` |
| Seed `verifiedDuas.json` → IndexedDB once per seed version | `src/db/seed.ts`, `src/App.tsx`, `src/data/verifiedDuas.json` (`[]`), `src/data/README.md` |
| Repository: save/delete dua, prayed toggle, reset all, swap order, restore original Arabic, salam add/toggle/delete | `src/db/duaRepository.ts` |
| Backup: `my-umrah-duas-YYYY-MM-DD.json` export; validated replace-import in one transaction | `src/db/backup.ts`, `src/components/duas/BackupPanel.tsx` |
| Shared bottom `Sheet` (overlay click, Escape, scroll lock, focus trap/restore) | `src/components/Sheet.tsx` |
| Dua cards, Editor sheet (400 ms auto-save, flush on close, Unlock-to-Edit + Restore), Bulk paste, Salam checklist | `src/components/duas/*`, `src/pages/DuaVaultPage.tsx` |

### Phase 3 — Context-aware Ritual Companion & Madinah Rawdah Guide

| PRD Phase 3 item | Where |
| --- | --- |
| 7-stage linear ritual engine (`miqat` → `haram_entry` → `tawaf` → `post_tawaf` → `sai` → `tahallul` → `tawaf_wada`), persisted in `ritualState` (`id: 'current'`) | `src/pages/RitualPage.tsx`, `src/db/ritualRepository.ts`, `src/lib/ritualConstants.ts`, `src/components/ritual/StageStepper.tsx`, `src/components/ritual/stages/*` |
| Pinned Focus Utilities bar (Wake Lock toggle with graceful fallback + visibility re-acquire, independent AR / Aa steppers, Sunlight ↔ OLED Night switch) | `src/components/ritual/FocusUtilitiesBar.tsx`, `src/components/ritual/RitualLayout.tsx`, `src/lib/wakeLock.ts` |
| Tawaf interactive mode: 1–7 circuit counter, sticky thumb-zone tap bar with 2-second debounce & Undo, **Pause / Renew Wudu** lock + auto-saved stopping note, men's Raml / Idtiba' cue on rounds 1–3 (hidden on Female profile), Verified / My Pinned switcher | `src/components/ritual/stages/TawafStage.tsx`, `src/components/ritual/TapCounterBar.tsx`, `src/components/ritual/AutoSaveInput.tsx` |
| Sa'ie interactive mode: 1–7 lap counter, odd/even direction indicator (`Safa → Marwa` / `Marwa → Safa`), Lap 1 Safa prompt, 3× Sunnah Takbir/Tahlil repetition tracker, Tahallul transition | `src/components/ritual/stages/SaiStage.tsx` |
| Tahallul (3-strand + aurah verification) & Tawaf Wada' (Taif/Madinah/Jeddah Al-Kafi #1789 reminder, Bayan Li al-Haj Siri 37 do's & don'ts, two-tap reset for next Umrah) | `src/components/ritual/stages/TahallulStage.tsx`, `src/components/ritual/stages/TawafWadaStage.tsx` |
| Live inline pinned duas + inline `+ Add Dua` / Edit pencil across all ritual screens (reuses `DuaEditorSheet`, auto-pins current location) | `src/components/ritual/PinnedDuas.tsx`, `src/components/duas/DuaEditorSheet.tsx` |
| Dedicated `/ritual/rawdah`: Al-Kafi #906 Haid reminder, Nusuk permit quick-open button, pre-entry checklist + editable gate/session note, Step 1 (2 raka'at), Step 2 (instant pinned Rawdah duas), Step 3 (3 Al-Kafi #462 Ziarah Maqam salam cards + shared `SalamPanel`), Step 4 (Adab & avoid card) | `src/pages/RawdahPage.tsx`, `src/lib/rawdahConstants.ts`, `src/data/rawdahSalam.json` (`[]`) |

### Phase 4 — Mazhab Syafi'i Rules, Seerah Guide & Emergency Drawer

| PRD Phase 4 item | Where |
| --- | --- |
| Dexie schema v2 (`logisticsItems`, `seerahRead`, `taxiCards`, `emergencyContacts` alongside v1 tables) & travel repository | `src/db/dexieDb.ts`, `src/db/travelRepository.ts` |
| `/rules` — Fixed jurisdiction header (`Mazhab Syafi'i (Rujukan: Pejabat Mufti WP & Tabung Haji)`), Tab A (5 Rukun, 2 Wajib, Syarat Sah Tawaf, Tawaf Wada' + Post-Wada' permissible actions card, Women-Specific section with Female-profile quick-jump), Tab B (13 Larangan Ihram with `ITLAF` / `TAROFFUH` / `NIKAH_HUNTING` tags, instant search, quick-search chips & forgetfulness legend), Tab C (editable IndexedDB Travel Logistics checklist) | `src/pages/RulesPage.tsx`, `src/lib/fiqhConstants.ts`, `src/components/rules/RuleCard.tsx`, `src/components/rules/LogisticsTab.tsx`, `src/data/fiqhRules.json` (`[]`) |
| `/history` — Mecca / Madinah / Taif city tabs with per-city read counts, per-entry Dual Reading Mode (`On-Site Card (60s)` vs `Pre-Trip Study`), persistent read progress in `seerahRead`, and Taif Qarn al-Manazil cross-links directly to `/rules?rule=tawaf-wada-taif` and `/ritual?stage=tawaf_wada` | `src/pages/SeerahPage.tsx`, `src/lib/seerahConstants.ts`, `src/components/seerah/SeerahCard.tsx`, `src/data/seerahGuide.json` (`[]`) |
| Global Travel & Emergency Drawer (pinned top-right in `TopBar`): editable Arabic + English hotel Taxi Cards with full-screen oversized RTL driver view, tap-to-call Emergency Contacts (`911`, `997`, Mutawif, companions, Embassy), and Offline Document Vault (IndexedDB `Blob` storage for Nusuk Rawdah permit, boarding pass & visa screenshots with full-screen viewer + direct deep-open from `/ritual/rawdah`) | `src/components/EmergencyDrawer.tsx`, `src/context/EmergencyDrawerContext.tsx`, `src/components/TopBar.tsx` |

## Verification

### Build

- `npm run typecheck` (`tsc --noEmit`): clean, 0 errors.
- `npm run build` (`vite build` with `base: '/umrah-companion/'`):
  - **15 precache entries, 1003.56 KiB** (well within the 5 MB budget).
  - Verified font URLs in built CSS & `index.html` are properly prefixed with `/umrah-companion/fonts/amiri-*.woff2`.

### End-to-end Chrome verification — 29/29 checks passed

Headless Chrome (Windows Chrome via CDP, fresh profile, 390×844 @ 2x, production `dist/` served by
`vite preview` at `/umrah-companion/`):

1. App loads & Service Worker activates and controls the page.
2. `FocusUtilitiesBar` renders on `/ritual` (wake lock, font steppers, theme toggle).
3. Stage 1 Miqat: Female profile shows `Niat Bersyarat` switch and toggles cleanly; recommended verified duas & trusted sources auto-surface in Tawaf pinned panel.
4. Stage 3 Tawaf: tapping bottom tap zone advances to circuit 2 and engages the 2-second debounce lock.
5. Tawaf Undo returns to circuit 1 cleanly.
6. **Pause / Renew Wudu** locks the tap bar at circuit 2 and persists both paused state and stopping note across reload.
7. Inline `+ Add Dua` in Tawaf saves and surfaces immediately in `My pinned`.
8. **Airplane Mode** (`Network.emulateNetworkConditions offline: true`): inline dua edit (including flush-on-unmount inside debounce) survives an offline reload.
9. Stage 5 Sa'ie: 3× Takbir/Tahlil top counter completes `3 of 3`; completing lap 1 switches direction from `Safa → Marwa` to `Marwa → Safa` and resets the top counter.
10. `/ritual/rawdah` renders the Al-Kafi #906 Haid reminder and all 3 Al-Kafi #462 Ziarah Maqam greeting slots.
11. Rawdah Salam Requests checklist adds an entrustment and ticks it off (`1 of 1 conveyed`).
12. `/rules` renders English on top with Bahasa Melayu translation at the bottom (0 placeholders).
13. `/rules` 13 Larangan instant search for `"pelitup muka"` returns the English-top / BM-bottom `TAROFFUH`-tagged card.
14. `/rules` 13 Larangan instant search for `"rambut"` returns the `ITLAF`-tagged hair removal card.
15. `/rules` Travel Logistics tab seeds and renders the editable offline checklist.
16. `/history` per-entry Dual Reading Mode (`On-Site Card` ↔ `Pre-Trip Study`), Bahasa Melayu translation, persistent Read Progress (`1 / 14 read`), and `/duas` filtering of ritual-page duas all work.
17. Taif `Qarn al-Manazil` Seerah card cross-links directly to `/rules?rule=tawaf-wada-taif` and highlights/expands the Al-Kafi #1789 Tawaf Wada' card.
18. Emergency Drawer Full-Screen Arabic Taxi Card renders oversized RTL Arabic (`dir="rtl"`, `lang="ar"`) alongside English.
19. Emergency Contacts tab provides tap-to-call `tel:911` and `tel:997` links.
20. Offline Document Vault stores a PNG image Blob in IndexedDB (`travelDocs`) and renders its preview.
21. **Airplane Mode**: navigating to `/ritual/rawdah` offline shows `1 permit screenshot saved offline` and tapping `Open Nusuk Rawdah permit` opens the Emergency Drawer with the saved image loaded from IndexedDB.
22. **Full-app Bahasa Melayu toggle (offline):** switches every tab (Ritual, Rawdah, My Duas, Rules, Seerah) cleanly while preserving all Arabic text & tashkeel.
23. **Kirim Doa (`/kirim`) isolation & direct submit:** standalone friend form hides all personal vault data/navigation and submits name + dua + Salam directly (no keys or copy-back step).
24. **Kirim Doa strict privacy & auto-appear:** unauthorized `GET /inbox/:boxId` returns `403 Forbidden`, while the pilgrim's phone automatically receives Sarah's dua & Salam on screen.
24b. **Multi-user isolation:** a second phone (e.g. Mother) automatically gets a different `/kirim#box=...` link and completely separate inbox.
25. **Zero console errors and zero uncaught page errors** across the entire run.

## Populated content datasets (Phase 5 — proofread on device before travel)

- `src/data/verifiedDuas.json` (**25 entries**, `SEED_VERSION = '2'`): Niat Umrah, Niat Bersyarat (Irsyad Siri 32), Talbiyah, Entering Masjid, First Sight of Kaaba, Hajar Aswad Istilam, Rabbana Atina (2:201), Tawaf zikr & istighfar, Sayyidul Istighfar (Sahih al-Bukhari #6306), Dua of Yunus AS (21:87), Quranic Parents dua (17:24), Quranic Family dua (25:74), Steadfast Heart dua, Multazam 'Afiyah dua, Zamzam dua, Safa verse & 3× Safa/Marwa Takbir/Tahlil (Sahih Muslim #1218), Green Lights zikr, End of Marwa acceptance dua (2:127–128), Tawaf Wada' farewell dua, Salawat Ibrahimiyyah, Guidance/Piety dua, Complete Dua of Taif, and daily light-on-tongue zikr — every entry pinned to its matching ritual locations with trusted source citations.
- `src/data/rawdahSalam.json` (**3 entries**): Al-Kafi #462 Arabic greetings + transliterations + translations for Rasulullah SAW, Sayyidina Abu Bakr al-Siddiq RA, and Sayyidina Umar al-Khattab RA.
- `src/data/fiqhRules.json` (**30 entries**): All 5 Rukun, 2 Wajib, 3 Syarat Sah Tawaf, 2 Tawaf Wada', 5 Women-Specific rulings, and all 13 Larangan Ihram with `ITLAF` / `TAROFFUH` / `NIKAH_HUNTING` tags and official Pejabat Mufti WP & Tabung Haji citations/links.
- `src/data/seerahGuide.json` (**14 entries**): 6 Mecca, 4 Madinah, and 4 Taif entries (both 60-second On-Site Cards and deep Pre-Trip Study reflections focused on why we love and respect the Prophets, Sahabah, Mothers of the Believers, Ansar, Muhajirin, and humble people of that era).

## Remaining field checklist (on your phone)

1. Open <https://aimyyeon.github.io/umrah-companion/> on your phone and tap **Add to Home Screen**.
2. Proofread the Arabic tashkeel on your actual phone screen in both Sunlight and OLED Night modes (any seeded dua can also be customised locally while keeping its original Arabic backed up).
3. Add your personal trip info locally on-device (never committed to git):
   - Makkah & Madinah Arabic/English Taxi Cards in the Emergency Drawer
   - Mutawif, travel companion & Malaysian Consulate phone numbers
   - Offline screenshots of your Nusuk Rawdah permit, boarding pass & e-Visa
   - Export a spare `my-umrah-duas-YYYY-MM-DD.json` backup from My Duas
4. Run a 15-minute outdoor midday sunlight walk test in Airplane Mode.
