# **Sub-PRD: "Let's Practice Now" — Interactive 3D Umrah Walkthrough Mode**

**Parent PRD:** PRD: Personal Umrah Companion App (Mazhab Syafi'i Edition)  
**Feature Route:** `/ritual/practice` (launched from top of `/ritual`)  
**Jurisprudential Baseline:** Mazhab Imam al-Syafi'i (Pejabat Mufti Wilayah Persekutuan & Lembaga Tabung Haji Malaysia)  
**Target Build Environment:** OpenCode / Antigravity CLI (`agy`) — Procedural WebGL (Three.js) \+ 2D SVG Fallback**Critical Guardrails for OpenCode / `agy`:**

1. **Zero LLM-Generated Religious Content:** Never hardcode Arabic Quranic verses, Prophetic duas, Lafaz Niat, or fatwa rulings inside 3D components. Every checkpoint must reference existing IDs from `src/data/verifiedDuas.json` (Dexie `UnifiedDuaItem`) and `src/data/fiqhRules.json` (or clearly labeled `[PLACEHOLDER]` slots until manually populated).  
2. **React 18 Dependency Pinning:** The parent app uses React 18\. Install `@react-three/fiber@^8` and `@react-three/drei@^9`. Do **not** install `@react-three/fiber` v9 (which requires React 19 and breaks builds).  
3. **100% Procedural & Offline-First:** Zero external `.glb`/`.gltf` downloads, zero external HDRI/environment maps, zero CDN textures or fonts. All 3D geometry is generated procedurally in Three.js so the app stays lightweight and works 100% offline in Airplane Mode.  
4. **Strict State Isolation:** Practice Mode uses ephemeral React state only. It must **never** read from or overwrite the live `ritualProgressState` table in Dexie IndexedDB.

# **1\. Objective & Problem Statement**

# **1.1 Purpose**

Provide an interactive, guided 3D walkthrough inside the Umrah Companion PWA that allows the user to rehearse the complete sequence of Umrah before flying—combining spatial orientation (where Hajar Aswad, Hijr Ismail, Maqam Ibrahim, Safa, Marwa, and the Green Lights sit relative to each other) with active recitation, prayer checkpoints, and Mazhab Syafi'i ruling badges (RUKUN, WAJIB, SYARAT\_SAH, SUNNAH).

# **1.2 Religious & UX Guardrails (Preventing Common Misconceptions)**

* **Correct Terminology (No "Ayah of Niyyah"):** Niyyah is not a Quranic ayah. Label the Miqat card as **"Lafaz Niat Umrah"**. Under Mazhab Syafi'i, the intention in the heart (*qasad*) is `RUKUN`, entering Ihram at the Miqat is `WAJIB`, and uttering the verbal lafaz aloud is `SUNNAH`.  
* **No Fabricated Round-by-Round Tawaf Duas:** Never force mandatory distinct duas for Tawaf rounds 1 through 7\. Only highlight authentic fixed cues at **Hajar Aswad** (*Istilam*) and **Rukun Yamani to Hajar Aswad** (*Rabbana atina...*). Label mid-circuit personal/dhikr pauses explicitly as **Optional**.  
* **Gender-Accurate Sa'ie Movement:** Only men perform brisk jogging (*berlari anak*) strictly between the two green light markers (*Milain al-Akhdarain*). Women walk at a normal pace throughout all 7 laps. The 3D camera speed and on-screen cues must respect the app's `Female / Male` setting from `SettingsContext`.  
* **Accurate Prayer Classifications:** Both *Solat Sunat Ihram* (pre-Miqat) and *Solat Sunat Tawaf* (2 raka'at behind Maqam Ibrahim) are **`SUNNAH`** in Mazhab Syafi'i—never flag them as `WAJIB`. Reserve `WAJIB` strictly for obligations whose omission incurs *Dam* (Niat at Miqat, avoiding 13 *Larangan Ihram*, and *Tawaf Wada'* before departing Mecca \> 2 *marhalah*).

# **2\. Entry Point, Safety Isolation & Screen Layout**

# **2.1 Entry Button on `/ritual` (`RitualPage.tsx`)**

* **Placement:** A clean, compact pill CTA button at the top of `/ritual` labeled **"Let's Practice Now"** (with a subtle play/cube icon).  
* **Live-Ritual Safety Lock:** When the user has an active live ritual in progress in Dexie (`tawafLap > 0` or `saiLap > 0`), hide the top button (or collapse it into the page's overflow menu behind a confirmation modal) so the user never accidentally launches a heavy 3D scene while walking in Masjid al-Haram.

# **2.2 Mobile Portrait Ergonomics (One-Handed Layout)**

* **Top 55% — Interactive Viewport (3D Canvas or 2D SVG Fallback):**  
  * Displays the stylized Masjid al-Haram diorama in the app's brand palette (white marble, black/charcoal Kaaba, mustard-gold Kiswah accents, emerald green path markers).  
  * **Top Overlay Bar (Minimal):**  
    * `Exit` button (returns to `/ritual`).  
    * **Stage Scrubber:** Compact selector allowing instant jumps to any stage (`Miqat`, `Haram Entry`, `Tawaf`, `Post-Tawaf`, `Sa'ie`, `Tahallul`, `Tawaf Wada'`).  
    * **Speed Toggle:** `1x` (calm rehearsal) / `2x` (quick review).  
    * **View Mode Switch:** `3D` / `2D` (manual toggle into lightweight top-down SVG mode to save battery).  
  * **Look-Around Control:** When paused at a checkpoint, allow touch drag-to-orbit (`OrbitControls`, clamped polar angle so the camera cannot clip beneath the floor). When the user taps Continue, smoothly interpolate back onto the guided spline.  
* **Bottom 45% — Checkpoint Action & Recitation Sheet:**  
  * Automatically slides up / updates whenever the animation pauses at a checkpoint.  
  * **Header Row:** Checkpoint Title \+ color-coded Mazhab Syafi'i ruling badges (`RUKUN`, `WAJIB`, `SYARAT_SAH`, `SUNNAH`).  
  * **Content Area:**  
    * Arabic text rendered via `<ArabicText />` (local `.woff2`, `dir="rtl"`, `lang="ar"`, honoring global font scale).  
    * Transliteration, translation, and concise Mazhab Syafi'i note (e.g., *Syarat Sah* checklist or prayer guidance).  
    * **Interactive Mini-Widgets (Context-Dependent):**  
      * *Tawaf:* Optional **"Simulate Wudu Break"** button (practices Mazhab Syafi'i skin-contact pause: freezes current lap, shows reminder to renew wudu and resume from exact stopping point or Hajar Aswad).  
      * *Safa / Marwa Tops:* Interactive **3x Takbir / Tahlil** tap dots \+ inline view of user's pinned Personal Duas (read-only preview in Practice Mode).  
  * **Bottom Sticky Action Bar (Bottom 40% Reachable, min `48px x 48px`):**  
    * Primary Tap Button: e.g., **"I've Recited This \-\> Continue"**, **"Prayer Completed \-\> Next"**, or **"Complete Hair Cut (3 Strands) \-\> Finish"**.  
    * Secondary Fast-Forward Link (shown on Laps 2–6 of Tawaf and Sa'ie): **"Skip to Round 7"** so repeat learners do not have to sit through 7 identical loops.

# **3\. Complete Walkthrough Sequence & Mazhab Syafi'i Badge Matrix**

Every checkpoint drives a deterministic camera transition and pauses until the user taps the action card.

| Step ID | Stage | 3D Camera / Diorama Movement | Stop Prompt & Interactive Action | Mazhab Syafi'i Badge(s) |
| :---- | :---- | :---- | :---- | :---- |
| `1a_ihram_prayer` | Miqat (Pre-Ihram) | Calm elevated view at Miqat boundary gate. | **Solat Sunat Ihram (2 Raka'at)** — notes avoiding makruh prayer times. Tap **"Prayer Done / Skip"**. | `SUNNAH` |
| `1b_niyyah` | Miqat (Niyyah) | Zooms forward to Miqat ihram line. | **Lafaz Niat Umrah** (heart intention \+ optional verbal lafaz; Female profile shows optional *Niat Bersyarat* toggle per [Irsyad Hukum Siri 32](https://www.muftiwp.gov.my/ms/artikel/irsyad-al-hadith/4194-irsyad-al-fatwa-haji-dan-korban-siri-ke-32-niat-bersyarat-ketika-mengerjakan-ibadah-umrah)) \+ concise reminder of 13 *Larangan Ihram*. Tap card to enter Ihram. | `RUKUN (Heart Intention) · WAJIB (At Miqat & 13 Prohibitions) · SUNNAH (Verbal Lafaz)` |
| `1c_talbiyah` | En Route to Mecca | Gentle forward glide along path toward Masjid al-Haram archway. | **Talbiyah** recitation card (tap counter to repeat or continue). | `SUNNAH` |
| `2_haram_entry` | Entering Masjid al-Haram | Archway opens; camera rises smoothly to reveal the Kaaba. | **Masjid Entry Dua & First Sight of Kaaba Dua**. Tap to glide to Hajar Aswad start line. | `SUNNAH` |
| `3a_tawaf_start` | Tawaf — Start Line | Camera aligns at the green floor line opposite Hajar Aswad with the **left shoulder facing the Kaaba**. | **Syarat Sah Tawaf Quick Check** (wudu, aurah, clean shoe bag per [Al-Kafi \#1541](http://muftiwp.gov.my/ar/artikel/al-kafi-li-al-fatawi/4018-al-kafi-1541-adakah-sah-sekiranya-membawa-beg-berisi-kasut-ketika-mengerjakan-tawaf), left shoulder parallel per [Al-Kafi \#1628](https://www.muftiwp.gov.my/ar/artikel/al-kafi-li-al-fatawi/1628-bertawaf-dengan-menggunakan-go-pro?templateStyle=16), stay outside *Syazarwan* & *Hijr Ismail* per [Irsyad Hukum Siri 79](https://www.muftiwp.gov.my/ms/artikel/irsyad-hukum/edisi-haji-korban/5725-irsyad-al-fatwa-khas-haji-dan-korban-siri-ke-79-penjelasan-isu-memegang-kaabah-ketika-tawaf-bagi-amalan-umrah-yang-telah-lepas)). Tap **Istilam** (*Bismillahi Allahu Akbar*) to begin Round 1\. | `SYARAT_SAH · SUNNAH (Istilam)` |
| `3b_tawaf_loop` | Tawaf — Circuits 1 to 7 | Smooth **anti-clockwise** orbit strictly outside the curved *Hijr Ismail* wall. Male profile displays Rounds 1–3 *Raml* & *Idtiba'* cue (hidden for Female profile). | Optional mid-circuit card (**"Optional — No Fixed Round Dua"**: personal/general dhikr \+ **"Simulate Wudu Break"** button per [Al-Kafi \#421](https://muftiwp.gov.my/ms/artikel/al-kafi-li-al-fatawi/1331-al-kafi-421-bersentuhan-antara-lelaki-dan-wanita-ketika-tawaf-adakah-membatalkan-wudhu)). Auto-stops at **Rukun Yamani \-\> Hajar Aswad** for *Rabbana atina...*, then updates counter `Round X / 7` at the green line. Offers **"Skip to Round 7"** from Round 2 onward. | `RUKUN (7 Valid Circuits) · SUNNAH (Rukun Yamani Dua & Istilam)` |
| `4a_maqam_prayer` | Post-Tawaf Prayer | Camera glides to stop behind the gold **Maqam Ibrahim** monument facing the Kaaba. | **Solat Sunat Tawaf (2 Raka'at)** — Surah al-Kafirun & al-Ikhlas; explicitly notes it may be prayed anywhere in Masjid al-Haram if behind Maqam Ibrahim is crowded. Tap **"Prayer Completed"**. | `SUNNAH` |
| `4b_zamzam` | Drinking Zamzam | Camera pans to a clean Zamzam marker facing the Kaaba. | Facing Qibla \+ **Zamzam Drinking Dua**. Tap to transition to Safa. | `SUNNAH` |
| `5a_sai_safa_approach` | Sa'ie — Approaching Safa | Camera glides into the Mas'a corridor and climbs gently toward the **Safa** mound. | Quranic verse *Innas-Safa wal-Marwata...* (**Lap 1 only**). Tap to ascend Safa. | `SUNNAH` |
| `5b_sai_hilltop` | Sa'ie — Top of Safa & Marwa | Camera turns to face the Kaaba direction from the hilltop. | **3x Takbir / Tahlil** interactive tap dots \+ brief personal dua reminder. Tap to begin next lap. | `SUNNAH` |
| `5c_sai_laps` | Sa'ie — Laps 1 to 7 | Glides linearly along dedicated track: odd laps (1, 3, 5, 7\) `Safa -> Marwa`; even laps (2, 4, 6\) `Marwa -> Safa`. Passing under the **Green Light Arches (*Milain al-Akhdarain*)** increases movement pace **only when Male profile is active**; Female profile maintains calm walking speed with a clear label. | Stops at each hilltop until **Lap 7 finishes at Marwa**. Offers **"Skip to Lap 7"** from Lap 2 onward. | `RUKUN (7 Laps) · SUNNAH (Male Jog Between Green Lights)` |
| `6_tahallul` | End of Marwa — Tahallul | Camera settles calmly on Marwa with soft mustard-gold highlight. | **Bercukur / Bergunting** — Mazhab Syafi'i minimum **3 strands of hair** ([Bayan Li al-Haj Siri 17](https://muftiwp.gov.my/ms/artikel/bayan-li-al-haj/709-bayan-li-al-haj-siri-17-mencukur-atau-menggunting-rambut-orang-lain)), aurah reminder for women. Tap **"Tahallul Complete"** to exit Ihram. | `RUKUN` |
| `7_tawaf_wada` | Farewell (Optional Final Drill) | Gentle farewell orbit looking back at the Kaaba. | **Tawaf Wada'** — Mandatory in Mazhab Syafi'i before departing Mecca \> 2 *marhalah* (including **Taif**, Madinah, Jeddah; [Al-Kafi \#1789](https://www.muftiwp.gov.my/ms/artikel/al-kafi-li-al-fatawi/4756-al-kafi-1789-hukum-tawaf-wada-musafir-ke-taif)), exempted for women in *haid*, plus scannable Post-Wada' Do's & Don'ts ([Bayan Li al-Haj Siri 37](https://muftiwp.gov.my/en/artikel/bayan-li-al-haj/2747-bayan-li-al-haj-series-37-what-is-permissible-after-tawaf-wada)). | `WAJIB (Exempt if Haid)` |

# **4\. Procedural 3D Diorama Specification (Three.js / R3F)**

Build a calm, stylized architectural miniature—no realistic human avatars, no heavy textures.

# **4.1 Visual Palette (Aligned with App Logo & Theme Context)**

* **Sunlight Mode (Default):**  
  * Background / Sky dome: soft warm off-white `#FAF9F6`.  
  * Mataf Marble Floor: `#F3F1EC` with crisp subtle radial guide rings.  
  * Kaaba Cube: matte charcoal `#1A1A1A` with raised mustard-gold Kiswah belt (`#D4A017`), gold Kaaba door (`#E0AC2B`), subtle *Syazarwan* white base plinth (`#E5E2DC`), and black/silver **Hajar Aswad** corner indicator.  
  * Hajar Aswad Floor Start Line: crisp emerald green strip `#2E7D32` extending straight outward on the floor.  
  * **Hijr Ismail (*Hatim*):** Semi-circular low white marble wall (`TorusGeometry` arc) with a soft translucent red/amber "Keep Outside" floor tint inside the arc so the visual rule is unmistakable.  
  * **Maqam Ibrahim:** Stylized gold/glass miniature dome (`CylinderGeometry` \+ `SphereGeometry` cap) positioned off the Kaaba door side.  
  * **Mas'a (Sa'ie Corridor):** Clean two-lane marble corridor linking raised stylized **Safa** and **Marwa** mounds, with two bright emerald glowing overhead arch strips (`#10B981`) marking the *Milain al-Akhdarain* green-light zone.  
  * **Active Path Ribbon:** Subtle glowing dashed or solid tube path (`#2E7D32` / `#D4A017`) showing the user's anti-clockwise Tawaf path and directional Sa'ie track.  
* **OLED Night Mode (`#000000`):**  
  * Deep obsidian sky `#050505`, muted charcoal marble `#141414`, soft warm illumination on the Kiswah gold band and emerald green markers to preserve zero-glare comfort.

# **4.2 Camera & Spline Mechanics**

* **Tawaf Spline:** Closed `THREE.CatmullRomCurve3` oriented **anti-clockwise** with control points mathematically placed outside the *Hijr Ismail* arc radius (zero clipping). Camera eye height `y = 1.65`; look-ahead tangent ensures the Kaaba remains to the camera's **left** throughout the orbit.  
* **Sa'ie Spline:** Separate outbound (`Safa -> Marwa`) and return (`Marwa -> Safa`) linear lane splines with gentle elevation ramps onto each hilltop and smooth 180-degree rotation at the summit to face the Kaaba direction.  
* **Deterministic Playback:** Frame-rate-independent delta animation (`useFrame`) advancing parameter `t` from `cameraSegment.startT` to `cameraSegment.endT` scaled by `speedMultiplier` (`1` or `2`). Automatically transitions to `state = 'paused_at_checkpoint'` upon reaching `endT`.

# **4.3 WebGL Resilience & 2D SVG Fallback (`Practice2DFallback.tsx`)**

* Attach a `webglcontextlost` event listener to the WebGL canvas element. If context is lost (common on mobile Safari/Chrome after backgrounding) or WebGL is unavailable, automatically switch to `Practice2DFallback.tsx` with a non-blocking notice.  
* `Practice2DFallback.tsx` renders a crisp, animated top-down SVG floorplan (Kaaba, Hijr Ismail arc, Hajar Aswad green line, Maqam Ibrahim, Safa/Marwa corridor, green light band, and animated position dot) driven by the **exact same `PracticeCheckpoint` state machine**.

# **5\. Technical Architecture & Data Schemas**

# **5.1 Dependencies & Vite/Workbox Offline Config**

* Install strictly React 18-compatible packages:  
  * `three`  
  * `@types/three` (devDependency)  
  * `@react-three/fiber@^8.17.10`  
  * `@react-three/drei@^9.114.0`  
* **Lazy Loading:** Import `PracticePage` via `React.lazy(() => import('./pages/PracticePage'))` so `/ritual`, `/duas`, `/rules`, and `/history` incur zero Three.js parse overhead.  
* **Workbox Precache Configuration (`vite.config.ts`):** Ensure the lazy Three.js chunk is split cleanly and precached for 100% Airplane Mode availability:

```
// Inside vite.config.ts
build: {
  rollupOptions: {
    output: {
      manualChunks: {
        three_vendor: ['three', '@react-three/fiber', '@react-three/drei'],
      },
    },
  },
},
// Inside VitePWA({ workbox: { ... } })
workbox: {
  globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2,json}'],
  maximumFileSizeToCacheInBytes: 4 * 1024 * 1024, // Allows precaching lazy 3D vendor chunk offline
}
```

# **5.2 Core TypeScript Interfaces (`src/types/practice.ts`)**

```
export type PracticeBadge = 'RUKUN' | 'WAJIB' | 'SYARAT_SAH' | 'SUNNAH';

export type PracticeSceneId =
  | 'miqat'
  | 'haram_entry'
  | 'tawaf'
  | 'maqam_ibrahim'
  | 'zamzam'
  | 'sai'
  | 'tahallul'
  | 'tawaf_wada';

export type PracticeCheckpointKind =
  | 'recitation'
  | 'prayer'
  | 'physical_action'
  | 'optional_pause';

export interface CameraSegment {
  splineId: 'miqat_to_haram' | 'tawaf_orbit' | 'haram_to_sai' | 'sai_outbound' | 'sai_return' | 'wada_orbit';
  startT: number;                      // 0..1 along spline
  endT: number;                        // 0..1 along spline
  durationMs: number;                  // Base duration at 1x speed
  lookAtTarget: [number, number, number];
  greenLightRange?: [number, number];  // Sub-range of t where Male profile speeds up (Milain al-Akhdarain)
}

export interface PracticeCheckpoint {
  id: string;
  scene: PracticeSceneId;
  order: number;
  title: string;
  badges: PracticeBadge[];             // Supports multi-tag e.g. ['RUKUN', 'WAJIB', 'SUNNAH']
  kind: PracticeCheckpointKind;
  actionButtonLabel: string;           // e.g., "I've Recited This -> Continue"
  duaIds?: string[];                   // References UnifiedDuaItem / verifiedDuas.json IDs
  ruleIds?: string[];                  // References fiqhRules.json IDs
  fiqhNote: string;                    // Concise Mazhab Syafi'i guidance
  prayerNote?: string;                 // Optional prayer specifics (e.g., 2 raka'at Sunnah Tawaf)
  cameraSegment: CameraSegment;
  lapNumber?: number;                  // 1..7 for Tawaf / Sa'ie checkpoints
  maleOnlyCue?: string;                // Shown only when SettingsContext profile === 'male'
  femaleOnlyCue?: string;              // Shown only when SettingsContext profile === 'female'
  requiresThreeTapCounter?: boolean;   // True on Safa & Marwa hilltops (3x Takbir/Tahlil)
  supportsWuduBreakDrill?: boolean;    // True during Tawaf circuits (Shafi'i skin-contact drill)
  canSkipToLapSeven?: boolean;         // Allows jumping from Laps 2..6 straight to Lap 7
}

export interface PracticeSessionState {
  currentCheckpointIndex: number;
  playbackStatus: 'animating' | 'paused_at_checkpoint' | 'wudu_break_drill' | 'completed';
  speedMultiplier: 1 | 2;
  viewMode: '3d' | '2d';
  hilltopTapCount: number;             // 0..3 for Safa/Marwa 3x prompt
  usedNiatBersyaratInPractice: boolean;
}
```

# **5.3 Repository Additions**

```
src/
├── types/
│   └── practice.ts                 # PracticeCheckpoint & PracticeSessionState
├── data/
│   └── practiceFlow.ts             # Ordered Mazhab Syafi'i checkpoint sequence (ID references only)
├── components/
│   └── practice/
│       ├── Practice3DScene.tsx     # Lazy-loaded R3F Canvas + procedural Kaaba/Mas'a diorama
│       ├── PracticeCameraRig.tsx   # Spline interpolation + OrbitControls when paused
│       ├── Practice2DFallback.tsx  # Animated top-down SVG floorplan (WebGL fallback + battery saver)
│       └── CheckpointSheet.tsx     # Bottom sheet with badges, ArabicText, action CTA & drills
└── pages/
    └── PracticePage.tsx            # Orchestrates state machine, top controls & lazy scene
```

# **6\. Strict Non-Goals (Scope Guardrails)**

Instruct OpenCode explicitly **NOT** to build:

* **No Human Avatars or Crowd Simulations:** No rigged characters, walking figures, or animated crowds (avoids visual awkwardness, massive bundle bloat, and mobile GPU overheating).  
* **No Downloaded `.glb` / `.gltf` 3D Models or External Textures:** Pure procedural Three.js geometry only.  
* **No Audio Narration Streaming or Speech Recognition:** Manual tap confirmation keeps the rehearsal calm, fast, and 100% offline.  
* **No Persistence Into Live Ritual State:** Practice sessions reset cleanly on exit and never touch Dexie's `ritualProgressState`.  
* **No Madinah Rawdah 3D Scene in v1:** Keep v1 strictly focused on the Makkah Umrah flow (Miqat \-\> Tahallul \-\> Tawaf Wada'); Rawdah 3D can be a separate v2 Sub-PRD once v1 passes mobile field tests.

# **7\. Phased Implementation Plan (Phase 6A – 6D)**

Execute strictly one sub-phase at a time in OpenCode:

* **Phase 6A — State Machine, Practice Data & 2D SVG Prototype:**  
  * Create `src/types/practice.ts`, `src/data/practiceFlow.ts` (referencing existing rule/dua IDs with placeholders where unpopulated), `CheckpointSheet.tsx`, `Practice2DFallback.tsx`, and `PracticePage.tsx`.  
  * Add the **"Let's Practice Now"** pill button to the top of `RitualPage.tsx` (hidden/guarded whenever live `tawafLap > 0` or `saiLap > 0`).  
  * *Acceptance Criteria:* Complete an entire rehearsal from Miqat \-\> Tahallul \-\> Tawaf Wada' in 2D SVG mode, verify Male/Female profile cues switch properly, test "Simulate Wudu Break" and "Skip to Round 7", and confirm live Dexie `ritualProgressState` remains untouched.  
* **Phase 6B — Procedural 3D Diorama & Spline Camera:**  
  * Install `three`, `@types/three`, `@react-three/fiber@^8`, and `@react-three/drei@^9`.  
  * Build `Practice3DScene.tsx` and `PracticeCameraRig.tsx` (Kaaba \+ mustard-gold Kiswah belt, Hajar Aswad green line, Hijr Ismail wall, Maqam Ibrahim, Safa/Marwa corridor, glowing green light arches, path ribbons).  
  * Wire lazy loading \+ `3D / 2D` view switch \+ Sunlight/OLED lighting adaptation.  
  * *Acceptance Criteria:* Anti-clockwise Tawaf orbit keeps the Kaaba on the left and never clips inside Hijr Ismail; Male profile speeds up strictly inside the green light zone while Female profile stays at walking speed; drag-to-orbit works when paused and smoothly resumes along the spline on Continue.  
* **Phase 6C — Offline PWA Precaching, WebGL Fallback & Mobile Audit:**  
  * Update `vite.config.ts` with `manualChunks` and Workbox `maximumFileSizeToCacheInBytes`.  
  * Wire `webglcontextlost` automatic fallback to `Practice2DFallback.tsx`.  
  * Run `npm run build` and test on phone in **Airplane Mode**.  
  * *Acceptance Criteria:* Zero network requests in Airplane Mode; smooth 30–60fps playback on mobile; clean fallback when WebGL context is forcibly lost; crisp Arabic *tashkeel* rendering inside `CheckpointSheet`.  
* **Phase 6D — Manual Verification (Human Only — Not OpenCode):**  
  * Cross-check every checkpoint's Arabic text, Lafaz Niat, prayer note, and Mazhab Syafi'i badge against the verified Pejabat Mufti WP & Tabung Haji links in the Parent PRD before relying on Practice Mode for pre-Umrah rehearsal.

# **8\. Ready-to-Use Starter Prompt for OpenCode (Phase 6A Only)**

Copy and paste this exact prompt once Phases 1–4 of the Parent PRD are built:

```
Read `PRD_PRACTICE_3D.md` carefully and implement **Phase 6A ONLY** (do NOT install Three.js or build the 3D canvas yet).

Strict rules:
1. Do NOT generate or invent Arabic Quran verses, Prophetic duas, Lafaz Niat, or Fiqh text. Reference existing IDs from `src/data/verifiedDuas.json` / Dexie and `src/data/fiqhRules.json` (use clear `[PLACEHOLDER]` text if an ID does not exist yet).
2. Keep Practice Mode state 100% isolated in React state — NEVER write to Dexie `ritualProgressState`.
3. Add the "Let's Practice Now" pill button at the top of `RitualPage.tsx`, hidden when a live Tawaf/Sa'ie ritual is active.
4. Build `src/types/practice.ts`, `src/data/practiceFlow.ts`, `Practice2DFallback.tsx` (clean animated top-down SVG floorplan of Kaaba, Hijr Ismail, Hajar Aswad line, Maqam Ibrahim, and Safa-Marwa with green lights), `CheckpointSheet.tsx` (with RUKUN/WAJIB/SYARAT_SAH/SUNNAH badges, `<ArabicText />`, Simulate Wudu Break drill, 3x Safa/Marwa counter, and Skip to Round 7), and `/ritual/practice`.
5. Respect `SettingsContext` (Sunlight/OLED theme, font scale, and Female/Male ritual profile).

Verify `npm run build` passes cleanly with zero TypeScript errors before stopping.
```

