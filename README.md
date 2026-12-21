# **Product Requirements Document (PRD): Personal Umrah Companion App (Mazhab Syafi'i Edition)**

**Jurisprudential Baseline:** Mazhab Imam al-Syafi'i (aligned with Pejabat Mufti Wilayah Persekutuan & Lembaga Tabung Haji Malaysia)  
**Target Build Environment:** OpenCode (AI Coding Agent) — Local-First Progressive Web App (PWA)  
Mode: Single-User, 100% Offline-FirstCritical Guardrail for Building with OpenCode:  
Do not let OpenCode generate or invent religious text (Arabic Quran verses, Prophetic duas, Fiqh rulings, or Seerah facts). LLMs routinely drop Arabic diacritics (tashkeel), fabricate weak hadiths, and mix incompatible Madhhab rulings (e.g., blending Hanbali/Salafi fatwas with Shafi'i rulings on Tawaf Wada' or skin contact). Use OpenCode strictly to build the application shell, UI components, IndexedDB persistence, Service Worker offline caching, and placeholder JSON files. Populate the actual religious data manually from the verified Malaysian official references listed in Section 8\.

# **1\. Product Overview**

## **1.1 Objective**

Build a 100% offline-first, single-user Progressive Web App (PWA) that serves as a calm, distraction-free companion before and during Umrah. The app consolidates verified Mazhab Syafi'i Umrah rituals (Makkah) and a dedicated Madinah Rawdah & Ziarah Maqam guide, a one-handed ritual companion (Miqat through Tawaf Wada'), a fully editable Dua Vault on-the-go throughout the pilgrimage, and Umrah-linked Seerah history for Mecca, Madinah, and Taif.

## **1.2 Architectural Decision (Why PWA)**

* **Zero App Store Friction:** Installs directly to iOS/Android Home Screen with no review delays and instant pre-trip edits.  
* **High Agent Reliability in OpenCode:** Standard React \+ TypeScript \+ Tailwind codebases minimize build errors and keep agent context clean.  
* **Strict Offline Requirement:** Zero backend servers, zero login walls, zero external runtime APIs or CDNs. Every asset—including local `.woff2` Arabic fonts—is precached by the Service Worker.

## **1.3 Technical Reality Checks (Web Platform Constraints)**

* **No Physical Volume-Button Hijacking:** Mobile browsers (especially iOS Safari) block web apps from intercepting hardware volume buttons for lap counting. **Solution:** Build a large, thumb-reachable tap zone on the lower 40% of the screen with a 2-second accidental-tap debounce and an explicit Undo button.  
* **Browser Storage Eviction Protection:** Mobile OSes can evict `localStorage` under storage pressure. **Solution:** Store all user-created data (Personal Duas, checklists, permits) in **IndexedDB** (via Dexie.js) and ship a mandatory 1-click **Export / Import JSON Backup** feature before departure.

# **2\. Recommended Tech Stack**

| Layer | Technology | Rationale |
| :---- | :---- | :---- |
| Framework | React 18 \+ Vite \+ TypeScript | Fast builds and strict schema validation for JSON data files. |
| Styling | Tailwind CSS | Predictable styling for Sunlight high-contrast mode, OLED night mode, and RTL Arabic typography. |
| Offline / PWA | vite-plugin-pwa (Workbox) | Precaches all JS, CSS, JSON datasets, icons, and local `.woff2` font files for Airplane Mode reliability. |
| Local Database | Dexie.js (IndexedDB wrapper) | Persistent offline storage for Personal Dua Vault, ritual state, and offline travel screenshots. |
| Static Religious Content | Local JSON files in `src/data/` | Clean separation of code vs. vetted religious rulings; easy to proofread manually. |
| Icons | lucide-react | Lightweight SVG icons bundled locally with zero external calls. |
| Arabic Typography | Local `.woff2` (Amiri or Scheherazade New) | Bundled in `public/fonts/` so Arabic diacritics (tashkeel) render accurately offline. |

# **3\. Core Functional Requirements (Adjusted for Mazhab Syafi'i)**

## **Module 1: Rules, Fiqh & Regulations (`/rules`)**

Strictly separates immutable Mazhab Syafi'i jurisprudence (aligned with Malaysian Mufti & Tabung Haji standards) from dynamic Saudi travel logistics.

### **Tab A — Mazhab Syafi'i Umrah Framework (Rukun, Wajib & Syarat Sah)**

Display a fixed jurisdiction header: **"Mazhab Syafi'i (Rujukan: Pejabat Mufti WP & Tabung Haji)"** with mandatory source links per entry. Every item is tagged as RUKUN, WAJIB, SYARAT\_SAH, or `SUNNAH`.

* **5 Rukun Umrah (Pillars — missing any invalidates Umrah):**  
  1. Niat Ihram  
  2. Tawaf (7 circuits)  
  3. Sa'ie (7 laps, Safa to Marwa)  
  4. Bercukur / Bergunting (Tahallul — minimum **3 strands of hair** in Mazhab Syafi'i, per [Bayan Li al-Haj Siri 17](https://muftiwp.gov.my/ms/artikel/bayan-li-al-haj/709-bayan-li-al-haj-siri-17-mencukur-atau-menggunting-rambut-orang-lain) and [Siri 22](https://muftiwp.gov.my/ms/artikel/bayan-li-al-haj/703-bayan-li-al-haj-siri-22-tahallul-dengan-mencabut-rambut-tanpa-menggunakan-gunting-atau-pencukur))  
  5. Tertib (Strict sequential execution of all pillars, as emphasized by Imam al-Nawawi in [Irsyad Hukum Siri 30](https://muftiwp.gov.my/index.php?option=com_content&view=article&id=3948&catid=87&Itemid=424&lang=ms))  
* **2 Wajib Umrah (Obligations — Umrah remains valid if missed, but requires Dam):**  
  1. Niat Ihram di Miqat (e.g., Qarn al-Manazil / Bir Ali / Yalamlam / Tan'im / Ji'ranah, per [Tabung Haji Nota Minggu 3](https://assets.tabunghaji.gov.my/uploads/Nota_M3_1447_H_FULL_small_6c03397aae.pdf))  
  2. Meninggalkan 13 Larangan Ihram ([Tabung Haji Nota Minggu 10](https://assets.tabunghaji.gov.my/uploads/Nota_M10_1447_H_FULL_small_1586907ca5.pdf))  
* **Syarat Sah Tawaf (Critical Mazhab Syafi'i Checks):**  
  * Purity from hadas (wudu) and najis on body, clothing, and carried items such as shoe bags ([Al-Kafi \#1541](http://muftiwp.gov.my/ar/artikel/al-kafi-li-al-fatawi/4018-al-kafi-1541-adakah-sah-sekiranya-membawa-beg-berisi-kasut-ketika-mengerjakan-tawaf)).  
  * **Skin-to-Skin Contact Warning (Muktamad Syafi'i):** Direct skin contact with non-mahram (ajnabi) invalidates wudu even without desire ([Al-Kafi \#421](https://muftiwp.gov.my/ms/artikel/al-kafi-li-al-fatawi/1331-al-kafi-421-bersentuhan-antara-lelaki-dan-wanita-ketika-tawaf-adakah-membatalkan-wudhu)). Include an expandable note detailing Malaysian Mufti/Tabung Haji guidance on renewing wudu or valid conditions for taqlid in extreme crowds.  
  * **Kaaba Alignment & Boundaries:** Left shoulder must remain parallel to the Kaaba throughout (avoid turning chest toward Kaaba for photos mid-circuit, per [Al-Kafi \#1628](https://www.muftiwp.gov.my/ar/artikel/al-kafi-li-al-fatawi/1628-bertawaf-dengan-menggunakan-go-pro?templateStyle=16)), and body/limbs must remain strictly outside the Syazarwan and Hijr Ismail ([Irsyad Hukum Siri 79](https://www.muftiwp.gov.my/ms/artikel/irsyad-hukum/edisi-haji-korban/5725-irsyad-al-fatwa-khas-haji-dan-korban-siri-ke-79-penjelasan-isu-memegang-kaabah-ketika-tawaf-bagi-amalan-umrah-yang-telah-lepas)).  
* **Tawaf Wada' (Mazhab Syafi'i Requirement — Including Taif Trips):**  
  * Unlike some other madhhabs, Mazhab Syafi'i treats Tawaf Wada' as **Wajib** before leaving Mecca for a journey exceeding 2 marhalah (\~81–89 km), including traveling to **Taif**, Madinah, or Jeddah, unless exempted (e.g., menstruating women) ([Al-Kafi \#1789: Hukum Tawaf Wada' Musafir ke Taif](https://www.muftiwp.gov.my/ms/artikel/al-kafi-li-al-fatawi/4756-al-kafi-1789-hukum-tawaf-wada-musafir-ke-taif)).  
  * Include a scannable **Post-Tawaf Wada' Permissible Actions List** based on [Bayan Li al-Haj Siri 37](https://muftiwp.gov.my/en/artikel/bayan-li-al-haj/2747-bayan-li-al-haj-series-37-what-is-permissible-after-tawaf-wada) (allowed: sunnah tawaf prayer, Multazam dua, obligatory congregational prayer, grabbing hotel luggage, eating, waiting for delayed transport; disallowed: lingering for shopping or sightseeing).  
* **Women-Specific Shafi'i Section (Dedicated First-Class View):**  
  * **Niat Bersyarat (Isytirat):** Exact Arabic wording and strict Malaysian Mufti conditions for women expecting menstruation with tight return flights ([Irsyad Hukum Siri 32](https://www.muftiwp.gov.my/ms/artikel/irsyad-al-hadith/4194-irsyad-al-fatwa-haji-dan-korban-siri-ke-32-niat-bersyarat-ketika-mengerjakan-ibadah-umrah)).  
  * **Haid vs. Istihadhah (24-Hour Minimum Rule):** Quick decision guide for spotting under 24 hours vs. valid menstruation ([Al-Kafi \#894](https://muftiwp.gov.my/en/artikel/al-kafi-li-al-fatawi/2759-al-kafi-894-tompokan-darah-kurang-daripada-24-jam-sewaktu-umrah)) and exemption from Tawaf Wada' ([Irsyad Hukum Siri 104](https://www.muftiwp.gov.my/ms/artikel/irsyad-hukum/edisi-haji-korban/6267-irsyad-hukum-khas-haji-dan-korban-siri-ke-104-status-darah-selepas-putus-haid-ketika-menunaikan-haji)).  
  * **Rawdah & Masjid an-Nabawi Entry (Haid Ruling):** Because the Rawdah is located inside Masjid an-Nabawi, Mazhab Syafi'i strictly prohibits women in haid from entering or staying inside the mosque ([Pejabat Mufti WP — Al-Kafi \#906](https://muftiwp.gov.my/ms/artikel/al-kafi-li-al-fatawi/2781-al-kafi-906-hukum-wanita-haidh-masuk-ke-masjid)). Women experiencing haid should not enter the Rawdah slot even if permitted by Nusuk; instead, convey Selawat and Salam from the outer mosque courtyard.  
  * **Ihram Dress Rules:** Prohibition of gloves (sarung tangan) and face covering/face masks (niqab/pelitup muka) in Ihram and the fidyah/exemption nuances ([Irsyad Hukum Siri 68](https://muftiwp.gov.my/en/artikel/irsyad-fatwa/irsyad-fatwa-haji-korban-cat/5336-irsyad-al-fatwa-khas-haji-dan-korban-siri-ke-68-hukum-memakai-pelitup-muka-ketika-dalam-ihram)).  
  * **Tahallul:** Cutting a minimum of 3 strands of hair cleanly while maintaining aurah.

### **Tab B — 13 Larangan Ihram & Dam Quick-Lookup**

* Instant client-side search (e.g., `"sabun"`, `"pelitup muka"`, `"kuku"`, `"rambut gugur"`, `"minyak wangi"`).  
* **Shafi'i Penalty Logic Tagging (Itlaf vs. Taroffuh):** Explicitly indicate whether forgetting/unintentional action still incurs Dam/Fidyah:  
  * *Itlaf* (destructive acts: removing hair/nails, hunting) — incurs Fidyah even if done forgetfully, while mere doubt (*syak*) of hair falling does not incur Dam ([Irsyad Hukum Siri 109](https://muftiwp.gov.my/en/artikel/irsyad-fatwa/irsyad-fatwa-haji-korban-cat/6594-irsyad-hukum-khas-haji-dan-korban-siri-ke-109-melanggar-larangan-ihram-kerana-terlupa-adakah-dikenakan-fidyah-2), [Irsyad Hukum Siri 38](https://muftiwp.gov.my/en/artikel/irsyad-fatwa/irsyad-fatwa-haji-korban-cat/4304-irsyad-al-fatwa-haji-dan-korban-siri-ke-38-adakah-dikenakan-dam-sekiranya-syak-rambut-gugur)).  
  * *Taroffuh* (comfort/adornment acts: perfume, stitched garments for men, gloves/face cover for women) — excused if genuinely forgotten or done out of ignorance, once removed immediately upon remembering.

### **Tab C — Dynamic Travel Regulations & Logistics (Editable)**

* Local IndexedDB checklist for Nusuk app permits (Rawdah slots), Zamzam 5L airline luggage rules, Saudi prohibited medications, power bank airline limits, and pre-flight packing list.

## **Module 2: Context-Aware Ritual Companion (`/ritual`)**

A linear, one-handed execution mode built specifically for use inside Masjid al-Haram.

* **7-Stage Linear Progression:**  
  1. `Miqat & Niyyah` (Standard Niyyah \+ optional toggle for Niat Bersyarat \+ Talbiyah)  
  2. `Entering Masjid al-Haram & First Sight of Kaaba`  
  3. `Tawaf (7 Circuits)`  
  4. `Post-Tawaf` (2 Raka'at Sunnah Tawaf behind Maqam Ibrahim \+ Zamzam drinking dua)  
  5. `Sa'ie (7 Laps: Safa <-> Marwa)`  
  6. `End of Marwa & Tahallul` (3-strand hair-cutting verification \+ exit Ihram confirmation)  
  7. `Tawaf Wada'` (Dedicated standalone/final stage before departing Mecca to Taif, Madinah, or Jeddah, including the Post-Wada' Do's & Don'ts card)  
* **Tawaf Interactive Mode (Shafi'i-Safe):**  
  * **Circuit Counter (1 to 7\)** with large bottom tap zone, 2-second debounce, and Undo button.  
  * **"Pause / Renew Wudu" Button:** Crucial for Mazhab Syafi'i. If wudu breaks mid-Tawaf (e.g., skin contact), tapping Pause locks your exact circuit count and shows a quick reminder to resume from the exact stopping point (or Rukun Hajar Aswad) after taking wudu.  
  * **Authentic Stage Cues (No Invented Mandatory Round Scripts):**  
    * Starting point (Hajar Aswad): Istilam cue (*Bismillahi Allahu Akbar*).  
    * Between Rukun Yamani and Hajar Aswad: Highlighted Sunnah dua (*Rabbana atina fid-dunya...*).  
    * Men's optional toggle for Rounds 1–3 (*Raml* & *Idtiba'* badges; hidden by default if Female profile is selected in Settings).  
    * **Circuit Body Switcher:** Seamless toggle between **\[Verified General Quranic/Prophetic Duas\]** and **\[My Pinned Personal Duas\]**.  
    * **In-Ritual Quick-Edit & Quick-Add:** Compact `+ Add Dua` and inline `Edit` pencil action directly on the active Tawaf card so the user can quickly tweak personal duas or append urgent prayer requests while queuing without leaving the ritual flow.  
* **Sa'ie Interactive Mode:**  
  * **Lap Counter (1 to 7\) \+ Direction Indicator:** Odd laps (1, 3, 5, 7\) show `Safa -> Marwa`; Even laps (2, 4, 6\) show `Marwa -> Safa`.  
  * **Positional Prompts:** Approaching Safa verse (*Innas-Safa wal-Marwata...* on Lap 1), Top of Safa/Marwa Qibla-facing prompt with 3x Sunnah Takbir/Tahlil repetition tracker \+ inline **Pinned Personal Duas**, and End of Lap 7 (Marwa) transition straight into **Tahallul**.  
  * **In-Ritual Dua Quick-Edit & Quick-Add:** Identical inline `+ Add Dua` and edit pencil buttons during Sa'ie pauses atop Safa and Marwa.  
* **Focus Utilities (Pinned Top Bar):**  
  * **Screen Wake Lock Toggle:** Uses `navigator.wakeLock.request('screen')` with graceful fallback notice.  
  * **Independent Font Steppers:** `A-` / `A+` for Arabic and translation/Malay/English text.  
  * **Display Mode Toggle:** Instant switch between **Sunlight Mode** (high-contrast white/black for marble glare) and **OLED Night Mode** (true `#000000` black).  
* **Madinah Companion Mode: Rawdah & Ziarah Maqam Guide (**`/ritual/rawdah`):  
  * A specialized, time-boxed execution flow designed for the strict 10-to-15 minute Nusuk Rawdah entry window.  
  * **Pre-Entry Checklist:** Quick-button to open saved Nusuk Rawdah permit screenshot from Emergency Drawer, wudu confirmation, women's gate/session note (editable locally since gate assignments shift), and explicit Mazhab Syafi'i haid reminder prohibiting entry inside the mosque.  
  * **Time-Boxed Inside-Rawdah Execution View:**  
    * **1\. Calm 2-Raka'at Sunnah / Tahiyyatul Masjid:** Prompt to pray calmly without pushing, crowding, or stepping over worshippers.  
    * **2\. Instant Pinned Rawdah Duas:** Auto-surfaces all duas pinned to `rawdah` at the very top of the screen with compact inline `+ Add Dua` and edit pencil icons so the user does not freeze under guard time pressure.  
    * **3\. Ziarah Maqam & Giving Salam (Mazhab Syafi'i Adab per** [Al-Kafi \#462](https://muftiwp.gov.my/ms/artikel/al-kafi-li-al-fatawi/1843-al-kafi-li-al-fatawi-462-adab-adab-menziarahi-makam-rasulullah-saw)**):** Exact Arabic \+ translation cards for greeting Rasulullah SAW, stepping slightly right for Sayyidina Abu Bakr al-Siddiq RA, and Sayyidina Umar al-Khattab RA, plus a dedicated **Salam Requests Checklist** (editable list of family/friends who entrusted salam messages, with checkboxes).  
    * **4\. Adab & What to Avoid Card:** Lower voice, face Qibla (not the grave) when making personal dua, and avoid touching, wiping, or kissing the tomb enclosure or pillars.

## **Module 3: Personal Dua Vault — Live Editable Dua Manager (`/duas`)**

Your private prayer manager for personal intentions, seeded verified duas, and entrusted prayer requests—fully editable offline on-the-go throughout the pilgrimage.

* **Full CRUD:** Create, read, edit, delete custom duas (Title, Body Text, optional Arabic text, Requester Name).  
* **Categorization Tags:** `Self (Akhirah)`, `Self (Dunia)`, `Parents & Family`, `Requests from Others`, `Ummah`.  
* **Location Pinning:** Pin any dua to one or more high-acceptance ritual locations (`first_sight_kaaba`, `tawaf`, `multazam`, `zamzam`, `safa_marwa`, `end_of_marwa`, `rawdah`, `taif`). Pinned duas automatically surface inside Module 2 during the active stage.  
* **Completion Tracking:** Per-dua checkbox ("Prayed") with a 1-click "Reset All Checkboxes" option for subsequent Tawafs or Umrah trips.  
* **Bulk Import & Backup:**  
* **Seeded Editable Verified Duas \+ Personal Duas (Unified IndexedDB Layer):** On first load, `src/data/verifiedDuas.json` seeds into Dexie IndexedDB alongside personal duas. Users can edit wording, adjust translations/transliterations, attach personal notes (e.g., from a Mutawif's tazkirah), reorder priority via drag/move controls, and re-pin any dua to any ritual location offline.  
* **Safe Guardrail for Authentic Arabic Text:** Seeded verified duas lock their original Arabic text behind an explicit "Unlock to Edit" toggle and always retain `originalArabicBackup` with a 1-click **"Restore Original Verified Text"** button so authentic Quranic/Prophetic wording is never corrupted.  
* **Auto-Save Drafts on Every Keystroke:** Editing a dua auto-saves locally to IndexedDB immediately, ensuring that locking the phone mid-edit in the mosque never results in lost text.  
* **Editable Salam Entrustment List:** Dedicated quick-list inside the vault (synced directly to the Rawdah screen) for names of people who sent "sampaikan salam kepada Rasulullah SAW" messages.  
  * **Bulk Paste Modal:** Paste multi-line WhatsApp/Notes lists to batch-create individual Dua cards under a selected category.  
  * **JSON Export / Import:** Download entire IndexedDB vault as `my-umrah-duas-YYYY-MM-DD.json` and restore offline.

## **Module 4: Seerah & Ziyarah Guide (`/history`)**

Historical context linked directly to Umrah rituals and locations.

* **City Tabs:** `Mecca` \| `Madinah` \| `Taif`  
* **Dual Reading Mode Toggle (Per Entry):**  
  * `Pre-Trip Study`: Deep narrative, Quran/Hadith context, and reflection notes.  
  * `On-Site Card`: 60-second scannable card for standing at the location (*What happened here*, *Link to Umrah*, *Recommended Adab*, and *Common Misconceptions/Bid'ah to Avoid*).  
* **Core Seed Topics:**  
  * **Mecca:** Ibrahim, Hajar & Ismail (Kaaba, Zamzam, Sa'ie); Treaty of Hudaybiyyah & *Umrat al-Qada*; Conquest of Mecca (*Fath Makkah*); Jabal al-Noor (Hira); Jabal Thawr; Jannat al-Mu'alla.  
  * **Madinah:** Masjid an-Nabawi & Rawdah Adab; Masjid Quba (linked to Umrah reward); Battle of Uhud & Martyrs; Masjid al-Qiblatayn.  
  * **Taif:** Year of Sorrow (*Am al-Huzn*); The complete **Dua of Taif**; Masjid Addas; **Qarn al-Manazil (As-Sayl al-Kabir)** Miqat connection \+ cross-link to the Shafi'i Tawaf Wada' reminder before traveling Mecca \-\> Taif.  
* **Read Progress Tracking:** Mark entries as read during pre-trip preparation.

## **Module 5: Quick Travel & Emergency Drawer (Global Access)**

Pinned top-right drawer accessible from any screen.

* **Full-Screen Arabic Taxi Card:** Displays hotel name and address in oversized Arabic script alongside English to show directly to drivers.  
* **Emergency Contacts:** Tap-to-call numbers for Mutawif/group leader, travel companions, Malaysian Embassy/Consulate in Jeddah/Riyadh, and Saudi emergency services (911 / 997).  
* **Offline Document Vault (IndexedDB Blobs):** Local image storage for Nusuk Rawdah permit screenshots, flight boarding pass, and visa copy.

# **4\. Non-Functional Requirements**

| Requirement | Specification |
| :---- | :---- |
| Offline Reliability | 100% functional in Airplane Mode after first load. Zero external CDNs, zero Google Fonts CDN links, zero remote images. |
| Arabic Typography | Dedicated `ArabicText` component enforcing `dir="rtl"`, `lang="ar"`, local `.woff2` Naskh/Uthmanic font, minimum `line-height: 2.1`, default `font-size >= 24px`. |
| Gender-Aware Ritual UI | Settings toggle (`Profile: Female / Male`) to tailor default displays (e.g., showing Niat Bersyarat & women's Tahallul tips cleanly, hiding men-only Raml/Idtiba' cues unless toggled). |
| One-Handed Ergonomics | 4-tab bottom navigation (`Ritual`, `My Duas`, `Rules`, `Seerah`). Primary tap actions in bottom 40% of screen; minimum touch target `48px x 48px`. |
| Contrast & Glare | Sunlight Mode (`#FFFFFF` bg, `#0A0A0A` text, `#D97706` accents) and OLED Night Mode (`#000000` bg, `#EAEAEA` text, `#10B981` accents). |
| Performance | Initial load under 1.5s on 3G; total precached app shell under 5MB (excluding user screenshots). |

# **5\. Core Data Schemas (`src/types/umrah.ts`)**

Provide these exact TypeScript interfaces to OpenCode so the UI and static JSON files remain strictly typed:

```
export type RuleLevel = 'RUKUN' | 'WAJIB' | 'SYARAT_SAH' | 'SUNNAH' | 'PROHIBITION';

export type ProhibitionType = 'ITLAF' | 'TAROFFUH' | 'NIKAH_HUNTING';

export type LocationPin =
  | 'miqat'
  | 'first_sight_kaaba'
  | 'tawaf'
  | 'multazam'
  | 'zamzam'
  | 'safa_marwa'
  | 'end_of_marwa'
  | 'tawaf_wada'
  | 'rawdah'
  | 'taif';

export interface FiqhRule {
  id: string;
  madhhab: 'shafii';
  stage: 'pre_ihram' | 'ihram' | 'tawaf' | 'sai' | 'tahallul' | 'tawaf_wada' | 'women_specific';
  title: string;
  level: RuleLevel;
  prohibitionType?: ProhibitionType; // Distinguishes Itlaf (forgetting still incurs Dam) vs Taroffuh
  summary: string;
  details: string;
  penaltyIfViolated?: string;        // e.g., "Invalidates Umrah", "Dam Takhyir & Taqdir", "None if forgotten"
  sourceCitation: string;            // e.g., "Pejabat Mufti WP - Al-Kafi #421"
  sourceUrl?: string;                // Official muftiwp.gov.my or tabunghaji.gov.my URL
  keywords: string[];
}

export interface UnifiedDuaItem {
  id: string;
  title: string;
  body?: string;                     // Personal reflections, notes from Mutawif, or dua text
  arabic?: string;
  originalArabicBackup?: string;     // Immutable baseline for seeded duas; enables 1-click restore
  transliteration?: string;
  translation?: string;
  category: 'verified_sunnah' | 'self_akhirah' | 'self_dunia' | 'family' | 'others_requests' | 'ummah';
  pinnedLocations: LocationPin[];
  requesterName?: string;
  personalNotes?: string;            // On-the-fly notes from live tazkirah or personal reflections
  isCustom: boolean;                 // true if user-created, false if seeded from verifiedDuas.json
  isSunnahSpecific?: boolean;        // Distinguishes fixed Sunnah formulas from general recommended duas
  sourceCitation?: string;           // Malaysian Mufti WP / TH citation for verified duas
  sortOrder: number;                 // Order within location/category views (for drag & drop)
  isCompleted: boolean;
  createdAt: number;
  updatedAt: number;                 // Timestamp updated on every keystroke auto-save
}

export interface SalamRequest {
  id: string;
  senderName: string;                // e.g., "Mak Teh", "Ahmad"
  note?: string;                     // e.g., "Minta doakan kesihatan & zuriat"
  isConveyed: boolean;               // Checkbox for completed salam at Maqam Rasulullah SAW
  createdAt: number;
}

export interface SeerahEntry {
  id: string;
  city: 'mecca' | 'madinah' | 'taif';
  title: string;
  umrahConnection: string;
  onSiteCard: {
    summary: string;
    recommendedAdab: string[];
    avoidMisconceptions: string[];
  };
  studyDeepDive: string;
  relatedDuaIds?: string[];
  relatedRuleIds?: string[];         // e.g., Taif entry links to Tawaf Wada' Shafi'i ruling
  isRead?: boolean;
}

export interface RitualProgressState {
  currentStage: 'miqat' | 'haram_entry' | 'tawaf' | 'post_tawaf' | 'sai' | 'tahallul' | 'tawaf_wada' | 'rawdah';
  tawafLap: number;                  // 1..7
  tawafPausedForWudu: boolean;       // Shafi'i wudu-renewal pause state
  tawafPauseNote?: string;           // Optional note on exact stopping point
  saiLap: number;                    // 1..7
  saiTopCounter: number;             // 0..3 for 3x Sunnah repetition at Safa/Marwa
  usedNiatBersyarat: boolean;
  lastUpdated: number;
}
```

# **6\. Strict Non-Goals (Scope Guardrails for OpenCode)**

Instruct OpenCode explicitly NOT to implement:

1. **No GPS / Geofencing / Live Maps:** GPS drifts 30–100m inside Masjid al-Haram's concrete and marble structure. Manual controls only.  
2. **No Backend, Cloud Sync, or User Authentication:** Zero Firebase/Supabase dependencies. Local IndexedDB \+ JSON export/import only.  
3. **No Prayer Time Calculator or Qibla Compass:** Keep scope tight; native OS/dedicated apps handle this better.  
4. **No Audio Streaming or AI Chatbots:** Keeps battery drain minimal and guarantees offline stability.  
5. **No Fabricated Round-by-Round Tawaf Scripts:** Never assign mandatory distinct duas to circuits 1–7.

# **7\. Phased Implementation Plan (For OpenCode Execution)**

Instruct OpenCode to execute **one phase at a time** and verify acceptance criteria before proceeding.

* **Phase 1 — Foundation, PWA & Arabic Typography:** Scaffold Vite \+ React \+ TypeScript \+ Tailwind \+ `vite-plugin-pwa` \+ Dexie.js. Bundle local `.woff2` Arabic font. Implement bottom nav, Sunlight/OLED theme toggle, Female/Male ritual profile toggle, font-size context, and `src/types/umrah.ts`. *Pass test:* Installs as PWA, renders Arabic tashkeel crisply, loads in Airplane Mode.  
* **Phase 2 — Live Editable Dua Vault & Salam Entrustments:** Build Dexie IndexedDB tables for unified duas and salam requests. Seed `verifiedDuas.json` into IndexedDB on first load. Implement on-the-fly editing with keystroke auto-save, Unlock-to-Edit guardrail \+ "Restore Original" button for authentic Arabic, drag/priority reordering, category filters, location pinning, Bulk Paste modal, dedicated Salam Requests checklist, and 1-click JSON Export/Import. *Pass test:* Seed duas load into IndexedDB, edit a verified dua's translation offline, verify auto-save survives refresh, restore original Arabic with 1 click, and export/re-import backup with 100% data integrity.  
* **Phase 3 — Context-Aware Ritual Companion & Madinah Rawdah Guide:** Build the 7-stage linear ritual engine (including Tawaf Wada'), Tawaf counter with **Pause / Renew Wudu** state, Sa'ie directional counter, 2-second tap debounce \+ Undo, Wake Lock toggle, and live inline display of pinned duas. Build dedicated `/ritual/rawdah` (Nusuk pre-entry checklist, time-boxed prayer/dua cards, Al-Kafi \#462 Ziarah Maqam salam cards, and Salam Requests checklist). Implement inline `+ Add / Edit Dua` pencil action across all ritual screens. *Pass test:* Complete simulated Tawaf \+ Wudu Pause \+ Sa'ie one-handed; open Rawdah view and check off Salam requests; test inline dua quick-edit while in Tawaf view in Airplane Mode.  
* **Phase 4 — Mazhab Syafi'i Rules, Seerah Guide & Emergency Drawer:** Build `/rules` (5 Rukun, 2 Wajib, Syarat Sah, Women's section, 13 Larangan Ihram with Itlaf/Taroffuh tags & instant search, editable logistics checklist), `/history` (Mecca/Madinah/Taif with Study vs. On-Site Card toggle), and Emergency Drawer (Arabic Taxi View \+ IndexedDB permit screenshots). *Pass test:* Search `"pelitup muka"` and `"rambut"` returns accurate tagged cards; Taif Seerah card links to Tawaf Wada' reminder.  
* **Phase 5 — Manual Content Population & Field Testing (Human Only — Not OpenCode):** Populate `src/data/*.json` strictly from the verified Malaysian Mufti & Tabung Haji sources in Section 8\. Proofread every Arabic line on your actual phone, then run a 15-minute outdoor midday sunlight walk test in Airplane Mode.

# **8\. Trusted Malaysian Official Reference Sources (For Manual Data Entry)**

Use these verified Malaysian official sources when populating `src/data/fiqhRules.json` and `src/data/verifiedDuas.json`:

* **Rukun Umrah & Tertib (Mazhab Syafi'i):** [Pejabat Mufti WP — Bayan Li al-Haj Siri 2](https://www.muftiwp.gov.my/ms/artikel/bayan-li-al-haj/724-bayan-li-al-haj-siri-2-pengertian-haji-dan-umrah-serta-perbezaannya) and [Irsyad Hukum Haji & Korban Siri 30](https://muftiwp.gov.my/index.php?option=com_content&view=article&id=3948&catid=87&Itemid=424&lang=ms)  
* **Wajib Umrah & 13 Larangan Ihram:** [Lembaga Tabung Haji — Nota Kursus Asas Haji Minggu 3](https://assets.tabunghaji.gov.my/uploads/Nota_M3_1447_H_FULL_small_6c03397aae.pdf) and [Nota Minggu 10: Ibadat Umrah, Niat Bersyarat & Tawaf Wada'](https://assets.tabunghaji.gov.my/uploads/Nota_M10_1447_H_FULL_small_1586907ca5.pdf)  
* **Wudu & Skin Contact During Tawaf:** [Pejabat Mufti WP — Al-Kafi \#421: Bersentuhan Antara Lelaki dan Wanita Ketika Tawaf](https://muftiwp.gov.my/ms/artikel/al-kafi-li-al-fatawi/1331-al-kafi-421-bersentuhan-antara-lelaki-dan-wanita-ketika-tawaf-adakah-membatalkan-wudhu)  
* **Syarat Sah Tawaf (Kaaba Wall, Alignment & Shoe Bags):** [Pejabat Mufti WP — Irsyad Hukum Siri 79 (Memegang Kaabah)](https://www.muftiwp.gov.my/ms/artikel/irsyad-hukum/edisi-haji-korban/5725-irsyad-al-fatwa-khas-haji-dan-korban-siri-ke-79-penjelasan-isu-memegang-kaabah-ketika-tawaf-bagi-amalan-umrah-yang-telah-lepas), [Al-Kafi \#1628 (Bahu Kiri Sejajar Kaabah)](https://www.muftiwp.gov.my/ar/artikel/al-kafi-li-al-fatawi/1628-bertawaf-dengan-menggunakan-go-pro?templateStyle=16), and [Al-Kafi \#1541 (Beg Kasut Ketika Tawaf)](http://muftiwp.gov.my/ar/artikel/al-kafi-li-al-fatawi/4018-al-kafi-1541-adakah-sah-sekiranya-membawa-beg-berisi-kasut-ketika-mengerjakan-tawaf)  
* **Tahallul (Minimum 3 Strands of Hair):** [Pejabat Mufti WP — Bayan Li al-Haj Siri 17](https://muftiwp.gov.my/ms/artikel/bayan-li-al-haj/709-bayan-li-al-haj-siri-17-mencukur-atau-menggunting-rambut-orang-lain) and [Bayan Li al-Haj Siri 22](https://muftiwp.gov.my/ms/artikel/bayan-li-al-haj/703-bayan-li-al-haj-siri-22-tahallul-dengan-mencabut-rambut-tanpa-menggunakan-gunting-atau-pencukur)  
* **Larangan Ihram (Forgetfulness, Hair-Fall Doubt & Face Masks/Gloves):** [Pejabat Mufti WP — Irsyad Hukum Siri 109 (Terlupa Larangan Ihram)](https://muftiwp.gov.my/en/artikel/irsyad-fatwa/irsyad-fatwa-haji-korban-cat/6594-irsyad-hukum-khas-haji-dan-korban-siri-ke-109-melanggar-larangan-ihram-kerana-terlupa-adakah-dikenakan-fidyah-2), [Irsyad Hukum Siri 38 (Syak Rambut Gugur)](https://muftiwp.gov.my/en/artikel/irsyad-fatwa/irsyad-fatwa-haji-korban-cat/4304-irsyad-al-fatwa-haji-dan-korban-siri-ke-38-adakah-dikenakan-dam-sekiranya-syak-rambut-gugur), and [Irsyad Hukum Siri 68 (Pelitup Muka & Sarung Tangan)](https://muftiwp.gov.my/en/artikel/irsyad-fatwa/irsyad-fatwa-haji-korban-cat/5336-irsyad-al-fatwa-khas-haji-dan-korban-siri-ke-68-hukum-memakai-pelitup-muka-ketika-dalam-ihram)  
* **Tawaf Wada' (Including Taif Travel & Post-Wada' Rules):** [Pejabat Mufti WP — Al-Kafi \#1789 (Tawaf Wada' Musafir ke Taif)](https://www.muftiwp.gov.my/ms/artikel/al-kafi-li-al-fatawi/4756-al-kafi-1789-hukum-tawaf-wada-musafir-ke-taif) and [Bayan Li al-Haj Siri 37 (Permissible Actions After Tawaf Wada')](https://muftiwp.gov.my/en/artikel/bayan-li-al-haj/2747-bayan-li-al-haj-series-37-what-is-permissible-after-tawaf-wada)  
* **Women's Rulings (Niat Bersyarat & Haid/Spotting):** [Pejabat Mufti WP — Irsyad Hukum Siri 32 (Niat Bersyarat)](https://www.muftiwp.gov.my/ms/artikel/irsyad-al-hadith/4194-irsyad-al-fatwa-haji-dan-korban-siri-ke-32-niat-bersyarat-ketika-mengerjakan-ibadah-umrah), [Al-Kafi \#894 (Tompokan Darah Kurang 24 Jam)](https://muftiwp.gov.my/en/artikel/al-kafi-li-al-fatawi/2759-al-kafi-894-tompokan-darah-kurang-daripada-24-jam-sewaktu-umrah), and [Irsyad Hukum Siri 104 (Haid & Tawaf Wada')](https://www.muftiwp.gov.my/ms/artikel/irsyad-hukum/edisi-haji-korban/6267-irsyad-hukum-khas-haji-dan-korban-siri-ke-104-status-darah-selepas-putus-haid-ketika-menunaikan-haji)  
* **Rawdah, Ziarah Maqam Rasulullah SAW & Women's Mosque Entry:**[Pejabat Mufti WP — Al-Kafi \#462: Adab-Adab Menziarahi Makam Rasulullah SAW & Bacaan Salam](https://muftiwp.gov.my/ms/artikel/al-kafi-li-al-fatawi/1843-al-kafi-li-al-fatawi-462-adab-adab-menziarahi-makam-rasulullah-saw) and [Al-Kafi \#906: Hukum Wanita Haidh Masuk ke Masjid](https://muftiwp.gov.my/ms/artikel/al-kafi-li-al-fatawi/2781-al-kafi-906-hukum-wanita-haidh-masuk-ke-masjid)

# **9\. Suggested Repository Structure**

```
umrah-companion/
├── public/
│   ├── fonts/                  # Local .woff2 Arabic + UI fonts (NO CDN)
│   └── icons/                  # PWA manifest icons (192x192, 512x512)
├── src/
│   ├── data/                   # Manually verified static content (Shafi'i / Mufti WP / TH)
│   │   ├── fiqhRules.json
│   │   ├── verifiedDuas.json
│   │   └── seerahGuide.json
│   ├── db/
│   │   └── dexieDb.ts          # IndexedDB tables (personalDuas, ritualState, travelDocs)
│   ├── types/
│   │   └── umrah.ts            # Strict TS interfaces from Section 5
│   ├── context/
│   │   └── SettingsContext.tsx # Theme (Sunlight/OLED), Font scale, Profile (Female/Male)
│   ├── components/
│   │   ├── ArabicText.tsx      # Enforces dir="rtl", lang="ar", bundled font, scaling
│   │   ├── EmergencyDrawer.tsx
│   │   └── BottomNav.tsx
│   └── pages/
│       ├── RitualPage.tsx
│       ├── DuaVaultPage.tsx
│       ├── RulesPage.tsx
│       └── SeerahPage.tsx
├── vite.config.ts              # Configured with vite-plugin-pwa precaching
└── PRD.md                      # Source of truth for OpenCode
```

