import fiqhRulesData from '../data/fiqhRules.json';
import type { FiqhRule, ProhibitionType, RuleLevel } from '../types/umrah';
import type { LogisticsCategory } from '../db/dexieDb';

export interface DisplayFiqhRule extends FiqhRule {
  /** True when rendered from the PRD structural skeleton before Phase 5 manual entry. */
  isPlaceholder: boolean;
}

export const RULE_LEVEL_META: Record<
  RuleLevel,
  { label: string; shortLabel: string; tone: 'accent' | 'danger' | 'neutral' }
> = {
  RUKUN: { label: 'Rukun', shortLabel: 'RUKUN', tone: 'danger' },
  WAJIB: { label: 'Wajib', shortLabel: 'WAJIB', tone: 'accent' },
  SYARAT_SAH: { label: 'Syarat Sah', shortLabel: 'SYARAT SAH', tone: 'accent' },
  SUNNAH: { label: 'Sunnah', shortLabel: 'SUNNAH', tone: 'neutral' },
  PROHIBITION: { label: 'Larangan Ihram', shortLabel: 'LARANGAN', tone: 'danger' },
};

export const PROHIBITION_TYPE_META: Record<
  ProhibitionType,
  { label: string; shortLabel: string; forgetRule: string }
> = {
  ITLAF: {
    label: 'Itlaf (Destructive)',
    shortLabel: 'ITLAF',
    forgetRule: 'Incurs Fidyah even if done forgetfully (mere syak does not incur Dam).',
  },
  TAROFFUH: {
    label: 'Taroffuh (Comfort / Adornment)',
    shortLabel: 'TAROFFUH',
    forgetRule: 'Excused if genuinely forgotten or done out of ignorance — remove immediately upon remembering.',
  },
  NIKAH_HUNTING: {
    label: 'Nikah / Intimacy / Hunting',
    shortLabel: 'NIKAH / HUNTING',
    forgetRule: 'Refer to the vetted Mazhab Syafi’i source ruling for exact conditions and penalty.',
  },
};

export type FrameworkSectionId =
  | 'all'
  | 'rukun'
  | 'wajib'
  | 'tawaf'
  | 'tawaf_wada'
  | 'women_specific';

export const FRAMEWORK_SECTIONS: { id: FrameworkSectionId; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'rukun', label: '5 Pillars (Rukun)' },
  { id: 'wajib', label: '2 Obligations (Wajib)' },
  { id: 'tawaf', label: "Tawaf & Sa'ie" },
  { id: 'tawaf_wada', label: "Farewell Tawaf" },
  { id: 'women_specific', label: 'Women' },
];

export const LOGISTICS_CATEGORIES: { id: LogisticsCategory; label: string }[] = [
  { id: 'nusuk', label: 'Nusuk & Permits' },
  { id: 'zamzam', label: 'Zamzam 5L' },
  { id: 'medications', label: 'Medications' },
  { id: 'power_bank', label: 'Power Banks' },
  { id: 'packing', label: 'Packing' },
];

export const LOGISTICS_CATEGORY_LABELS: Record<LogisticsCategory, string> = {
  nusuk: 'Nusuk & Permits',
  zamzam: 'Zamzam 5L',
  medications: 'Medications',
  power_bank: 'Power Banks',
  packing: 'Packing',
};

const VALID_LEVELS = new Set<string>(['RUKUN', 'WAJIB', 'SYARAT_SAH', 'SUNNAH', 'PROHIBITION']);
const VALID_STAGES = new Set<string>([
  'pre_ihram',
  'ihram',
  'tawaf',
  'sai',
  'tahallul',
  'tawaf_wada',
  'women_specific',
]);
const VALID_PROHIBITION_TYPES = new Set<string>(['ITLAF', 'TAROFFUH', 'NIKAH_HUNTING']);

function isFiqhRule(value: unknown): value is FiqhRule {
  if (!value || typeof value !== 'object') return false;
  const r = value as Record<string, unknown>;
  return (
    typeof r.id === 'string' &&
    r.id.trim().length > 0 &&
    r.madhhab === 'shafii' &&
    typeof r.stage === 'string' &&
    VALID_STAGES.has(r.stage) &&
    typeof r.title === 'string' &&
    r.title.trim().length > 0 &&
    typeof r.level === 'string' &&
    VALID_LEVELS.has(r.level) &&
    typeof r.summary === 'string' &&
    typeof r.details === 'string' &&
    typeof r.sourceCitation === 'string' &&
    Array.isArray(r.keywords) &&
    (r.prohibitionType === undefined ||
      (typeof r.prohibitionType === 'string' && VALID_PROHIBITION_TYPES.has(r.prohibitionType)))
  );
}

/**
 * Structural skeleton slots derived directly from PRD §3 Module 1 & §8.
 * Contains ONLY structural topic headings, level/penalty tags, search keywords
 * and official Malaysian reference URLs — ZERO generated religious rulings or
 * fatwa prose. Replaced automatically by matching `id` rows in `fiqhRules.json`
 * once populated manually in Phase 5.
 */
const FRAMEWORK_SLOTS: FiqhRule[] = [
  // 5 Rukun Umrah
  {
    id: 'rukun-niat-ihram',
    madhhab: 'shafii',
    stage: 'ihram',
    title: '1. Niat Ihram',
    level: 'RUKUN',
    summary: 'Pillar 1 of 5 — missing any Rukun invalidates Umrah.',
    details: '',
    penaltyIfViolated: 'Invalidates Umrah',
    sourceCitation: 'Pejabat Mufti WP — Bayan Li al-Haj Siri 2',
    sourceUrl:
      'https://www.muftiwp.gov.my/ms/artikel/bayan-li-al-haj/724-bayan-li-al-haj-siri-2-pengertian-haji-dan-umrah-serta-perbezaannya',
    keywords: ['rukun', 'niat', 'ihram'],
  },
  {
    id: 'rukun-tawaf',
    madhhab: 'shafii',
    stage: 'tawaf',
    title: '2. Tawaf (7 circuits)',
    level: 'RUKUN',
    summary: 'Pillar 2 of 5 — seven circuits around the Kaaba.',
    details: '',
    penaltyIfViolated: 'Invalidates Umrah',
    sourceCitation: 'Pejabat Mufti WP — Bayan Li al-Haj Siri 2',
    sourceUrl:
      'https://www.muftiwp.gov.my/ms/artikel/bayan-li-al-haj/724-bayan-li-al-haj-siri-2-pengertian-haji-dan-umrah-serta-perbezaannya',
    keywords: ['rukun', 'tawaf', '7 circuits', 'kaaba'],
  },
  {
    id: 'rukun-sai',
    madhhab: 'shafii',
    stage: 'sai',
    title: "3. Sa'ie (7 laps, Safa to Marwa)",
    level: 'RUKUN',
    summary: 'Pillar 3 of 5 — seven laps between Safa and Marwa.',
    details: '',
    penaltyIfViolated: 'Invalidates Umrah',
    sourceCitation: 'Pejabat Mufti WP — Bayan Li al-Haj Siri 2',
    sourceUrl:
      'https://www.muftiwp.gov.my/ms/artikel/bayan-li-al-haj/724-bayan-li-al-haj-siri-2-pengertian-haji-dan-umrah-serta-perbezaannya',
    keywords: ['rukun', 'sai', "sa'ie", 'safa', 'marwa'],
  },
  {
    id: 'rukun-tahallul',
    madhhab: 'shafii',
    stage: 'tahallul',
    title: '4. Bercukur / Bergunting (Tahallul — min. 3 strands)',
    level: 'RUKUN',
    summary: "Pillar 4 of 5 — minimum 3 strands of hair in Mazhab Syafi'i.",
    details: '',
    penaltyIfViolated: 'Invalidates Umrah',
    sourceCitation: 'Pejabat Mufti WP — Bayan Li al-Haj Siri 17 & Siri 22',
    sourceUrl:
      'https://muftiwp.gov.my/ms/artikel/bayan-li-al-haj/709-bayan-li-al-haj-siri-17-mencukur-atau-menggunting-rambut-orang-lain',
    keywords: ['rukun', 'tahallul', 'bercukur', 'bergunting', 'rambut', '3 strands'],
  },
  {
    id: 'rukun-tertib',
    madhhab: 'shafii',
    stage: 'tahallul',
    title: '5. Tertib (Strict sequential order)',
    level: 'RUKUN',
    summary: 'Pillar 5 of 5 — sequential execution of all pillars.',
    details: '',
    penaltyIfViolated: 'Invalidates Umrah',
    sourceCitation: 'Pejabat Mufti WP — Irsyad Hukum Siri 30',
    sourceUrl:
      'https://muftiwp.gov.my/index.php?option=com_content&view=article&id=3948&catid=87&Itemid=424&lang=ms',
    keywords: ['rukun', 'tertib', 'sequence', 'order'],
  },

  // 2 Wajib Umrah
  {
    id: 'wajib-miqat',
    madhhab: 'shafii',
    stage: 'pre_ihram',
    title: '1. Niat Ihram di Miqat',
    level: 'WAJIB',
    summary:
      "Wajib 1 of 2 — Qarn al-Manazil, Bir Ali, Yalamlam, Tan'im, Ji'ranah. Umrah remains valid if missed, but requires Dam.",
    details: '',
    penaltyIfViolated: 'Dam (Umrah remains valid)',
    sourceCitation: 'Lembaga Tabung Haji — Nota Kursus Asas Haji Minggu 3',
    sourceUrl: 'https://assets.tabunghaji.gov.my/uploads/Nota_M3_1447_H_FULL_small_6c03397aae.pdf',
    keywords: ['wajib', 'miqat', 'bir ali', 'qarn al-manazil', 'yalamlam', 'tanim'],
  },
  {
    id: 'wajib-larangan-ihram',
    madhhab: 'shafii',
    stage: 'ihram',
    title: '2. Meninggalkan 13 Larangan Ihram',
    level: 'WAJIB',
    summary: 'Wajib 2 of 2 — see the 13 Larangan Ihram tab for instant search & Itlaf/Taroffuh tags.',
    details: '',
    penaltyIfViolated: 'Dam / Fidyah (varies by Itlaf vs Taroffuh)',
    sourceCitation: 'Lembaga Tabung Haji — Nota Kursus Asas Haji Minggu 10',
    sourceUrl: 'https://assets.tabunghaji.gov.my/uploads/Nota_M10_1447_H_FULL_small_1586907ca5.pdf',
    keywords: ['wajib', 'larangan', 'ihram', 'dam', 'fidyah'],
  },

  // Syarat Sah Tawaf
  {
    id: 'tawaf-purity-najis',
    madhhab: 'shafii',
    stage: 'tawaf',
    title: 'Purity from hadas (wudu) & najis (body, clothes, shoe bags)',
    level: 'SYARAT_SAH',
    summary: 'Includes carried items such as shoe bags during Tawaf.',
    details: '',
    sourceCitation: 'Pejabat Mufti WP — Al-Kafi #1541',
    sourceUrl:
      'http://muftiwp.gov.my/ar/artikel/al-kafi-li-al-fatawi/4018-al-kafi-1541-adakah-sah-sekiranya-membawa-beg-berisi-kasut-ketika-mengerjakan-tawaf',
    keywords: ['tawaf', 'syarat sah', 'wudu', 'najis', 'beg kasut', 'shoe bag'],
  },
  {
    id: 'tawaf-skin-contact',
    madhhab: 'shafii',
    stage: 'tawaf',
    title: "Skin-to-skin contact with non-mahram (Muktamad Syafi'i)",
    level: 'SYARAT_SAH',
    summary:
      'Direct skin contact with ajnabi invalidates wudu; includes Malaysian Mufti/TH guidance on renewing wudu or taqlid conditions.',
    details: '',
    sourceCitation: 'Pejabat Mufti WP — Al-Kafi #421',
    sourceUrl:
      'https://muftiwp.gov.my/ms/artikel/al-kafi-li-al-fatawi/1331-al-kafi-421-bersentuhan-antara-lelaki-dan-wanita-ketika-tawaf-adakah-membatalkan-wudhu',
    keywords: ['tawaf', 'wudu', 'skin contact', 'bersentuhan', 'ajnabi', 'non-mahram', 'taqlid'],
  },
  {
    id: 'tawaf-alignment-hijr',
    madhhab: 'shafii',
    stage: 'tawaf',
    title: 'Kaaba alignment (left shoulder) & Syazarwan / Hijr Ismail boundaries',
    level: 'SYARAT_SAH',
    summary: 'Keep left shoulder parallel to Kaaba and stay outside Syazarwan and Hijr Ismail.',
    details: '',
    sourceCitation: 'Pejabat Mufti WP — Al-Kafi #1628 & Irsyad Hukum Siri 79',
    sourceUrl:
      'https://www.muftiwp.gov.my/ms/artikel/irsyad-hukum/edisi-haji-korban/5725-irsyad-al-fatwa-khas-haji-dan-korban-siri-ke-79-penjelasan-isu-memegang-kaabah-ketika-tawaf-bagi-amalan-umrah-yang-telah-lepas',
    keywords: ['tawaf', 'bahu kiri', 'kaaba', 'syazarwan', 'hijr ismail', 'memegang kaabah'],
  },

  // Tawaf Wada'
  {
    id: 'tawaf-wada-taif',
    madhhab: 'shafii',
    stage: 'tawaf_wada',
    title: "Tawaf Wada' before leaving Mecca (including Taif, Madinah & Jeddah)",
    level: 'WAJIB',
    summary:
      "Mazhab Syafi'i treats Tawaf Wada' as Wajib before leaving Mecca beyond 2 marhalah (~81–89 km), including trips to Taif, unless exempted.",
    details: '',
    penaltyIfViolated: 'Dam (unless exempted, e.g. menstruating women)',
    sourceCitation: 'Pejabat Mufti WP — Al-Kafi #1789',
    sourceUrl:
      'https://www.muftiwp.gov.my/ms/artikel/al-kafi-li-al-fatawi/4756-al-kafi-1789-hukum-tawaf-wada-musafir-ke-taif',
    keywords: ['tawaf wada', 'taif', 'madinah', 'jeddah', '2 marhalah', 'musafir'],
  },
  {
    id: 'tawaf-wada-post-actions',
    madhhab: 'shafii',
    stage: 'tawaf_wada',
    title: "Permissible & disallowed actions after Tawaf Wada'",
    level: 'SYARAT_SAH',
    summary: 'Scannable guidance on what is permitted vs. lingering for shopping or sightseeing.',
    details: '',
    sourceCitation: 'Pejabat Mufti WP — Bayan Li al-Haj Siri 37',
    sourceUrl:
      'https://muftiwp.gov.my/en/artikel/bayan-li-al-haj/2747-bayan-li-al-haj-series-37-what-is-permissible-after-tawaf-wada',
    keywords: ['tawaf wada', 'permissible', 'shopping', 'luggage', 'multazam'],
  },

  // Women-Specific Shafi'i Section
  {
    id: 'women-niat-bersyarat',
    madhhab: 'shafii',
    stage: 'women_specific',
    title: 'Niat Bersyarat (Isytirat)',
    level: 'SUNNAH',
    summary:
      'Exact wording and strict Malaysian Mufti conditions for women expecting menstruation with tight return flights.',
    details: '',
    sourceCitation: 'Pejabat Mufti WP — Irsyad Hukum Siri 32',
    sourceUrl:
      'https://www.muftiwp.gov.my/ms/artikel/irsyad-al-hadith/4194-irsyad-al-fatwa-haji-dan-korban-siri-ke-32-niat-bersyarat-ketika-mengerjakan-ibadah-umrah',
    keywords: ['women', 'wanita', 'niat bersyarat', 'isytirat', 'haid', 'flight'],
  },
  {
    id: 'women-haid-istihadhah',
    madhhab: 'shafii',
    stage: 'women_specific',
    title: "Haid vs. Istihadhah (24-Hour Minimum) & Tawaf Wada' Exemption",
    level: 'SYARAT_SAH',
    summary: "Quick reference for spotting under 24 hours vs. valid haid, and Tawaf Wada' exemption.",
    details: '',
    sourceCitation: 'Pejabat Mufti WP — Al-Kafi #894 & Irsyad Hukum Siri 104',
    sourceUrl:
      'https://muftiwp.gov.my/en/artikel/al-kafi-li-al-fatawi/2759-al-kafi-894-tompokan-darah-kurang-daripada-24-jam-sewaktu-umrah',
    keywords: ['women', 'wanita', 'haid', 'istihadhah', '24 jam', 'spotting', 'tawaf wada'],
  },
  {
    id: 'women-rawdah-haid',
    madhhab: 'shafii',
    stage: 'women_specific',
    title: 'Rawdah & Masjid an-Nabawi entry during Haid',
    level: 'PROHIBITION',
    summary:
      "Rawdah is inside Masjid an-Nabawi; Mazhab Syafi'i prohibits women in haid from entering or staying inside the mosque.",
    details: '',
    sourceCitation: 'Pejabat Mufti WP — Al-Kafi #906',
    sourceUrl:
      'https://muftiwp.gov.my/ms/artikel/al-kafi-li-al-fatawi/2781-al-kafi-906-hukum-wanita-haidh-masuk-ke-masjid',
    keywords: ['women', 'wanita', 'haid', 'rawdah', 'masjid an-nabawi', 'nusuk'],
  },
  {
    id: 'women-ihram-dress',
    madhhab: 'shafii',
    stage: 'women_specific',
    title: 'Ihram dress rules: gloves (sarung tangan) & face cover (pelitup muka / niqab)',
    level: 'PROHIBITION',
    prohibitionType: 'TAROFFUH',
    summary: 'Prohibition of gloves and face covering/masks in Ihram and fidyah/exemption nuances.',
    details: '',
    sourceCitation: 'Pejabat Mufti WP — Irsyad Hukum Siri 68',
    sourceUrl:
      'https://muftiwp.gov.my/en/artikel/irsyad-fatwa/irsyad-fatwa-haji-korban-cat/5336-irsyad-al-fatwa-khas-haji-dan-korban-siri-ke-68-hukum-memakai-pelitup-muka-ketika-dalam-ihram',
    keywords: ['women', 'wanita', 'pelitup muka', 'mask', 'niqab', 'sarung tangan', 'gloves'],
  },
  {
    id: 'women-tahallul',
    madhhab: 'shafii',
    stage: 'women_specific',
    title: 'Tahallul for women (minimum 3 strands while maintaining aurah)',
    level: 'RUKUN',
    summary: 'Cutting at least 3 strands of hair cleanly while maintaining aurah.',
    details: '',
    sourceCitation: 'Pejabat Mufti WP — Bayan Li al-Haj Siri 17 & Siri 22',
    sourceUrl:
      'https://muftiwp.gov.my/ms/artikel/bayan-li-al-haj/709-bayan-li-al-haj-siri-17-mencukur-atau-menggunting-rambut-orang-lain',
    keywords: ['women', 'wanita', 'tahallul', 'rambut', 'aurah', '3 strands'],
  },
];

/**
 * Structural index for the 13 Larangan Ihram (Tab B) with Shafi'i Itlaf /
 * Taroffuh / Nikah-Hunting tags and search keywords from PRD §3 & §8.
 * Detailed rulings are populated manually in `src/data/fiqhRules.json` (Phase 5).
 */
const LARANGAN_SLOTS: FiqhRule[] = [
  {
    id: 'larangan-1-pakaian-berjahit',
    madhhab: 'shafii',
    stage: 'ihram',
    title: '1. Stitched / tailored garments (men)',
    level: 'PROHIBITION',
    prohibitionType: 'TAROFFUH',
    summary: 'Pakaian bersarung / berjahit bagi lelaki dalam Ihram.',
    details: '',
    sourceCitation: 'Lembaga Tabung Haji — Nota Minggu 10 & Mufti WP Irsyad Siri 109',
    sourceUrl: 'https://assets.tabunghaji.gov.my/uploads/Nota_M10_1447_H_FULL_small_1586907ca5.pdf',
    keywords: ['pakaian', 'berjahit', 'bersarung', 'stitched', 'lelaki', 'men', 'baju', 'seluar'],
  },
  {
    id: 'larangan-2-tutup-kepala',
    madhhab: 'shafii',
    stage: 'ihram',
    title: '2. Covering the head (men)',
    level: 'PROHIBITION',
    prohibitionType: 'TAROFFUH',
    summary: 'Menutup kepala atau sebahagiannya bagi lelaki.',
    details: '',
    sourceCitation: 'Lembaga Tabung Haji — Nota Minggu 10 & Mufti WP Irsyad Siri 109',
    sourceUrl: 'https://assets.tabunghaji.gov.my/uploads/Nota_M10_1447_H_FULL_small_1586907ca5.pdf',
    keywords: ['kepala', 'tutup kepala', 'songkok', 'kopiah', 'topi', 'cap', 'head', 'lelaki'],
  },
  {
    id: 'larangan-3-tutup-muka',
    madhhab: 'shafii',
    stage: 'ihram',
    title: '3. Covering the face — niqab / pelitup muka (women)',
    level: 'PROHIBITION',
    prohibitionType: 'TAROFFUH',
    summary: 'Menutup muka (niqab / purdah / pelitup muka / face mask) bagi wanita dalam Ihram.',
    details: '',
    sourceCitation: 'Pejabat Mufti WP — Irsyad Hukum Siri 68',
    sourceUrl:
      'https://muftiwp.gov.my/en/artikel/irsyad-fatwa/irsyad-fatwa-haji-korban-cat/5336-irsyad-al-fatwa-khas-haji-dan-korban-siri-ke-68-hukum-memakai-pelitup-muka-ketika-dalam-ihram',
    keywords: ['pelitup muka', 'face mask', 'mask', 'niqab', 'purdah', 'muka', 'wanita', 'women'],
  },
  {
    id: 'larangan-4-sarung-tangan',
    madhhab: 'shafii',
    stage: 'ihram',
    title: '4. Wearing gloves (sarung tangan)',
    level: 'PROHIBITION',
    prohibitionType: 'TAROFFUH',
    summary: 'Memakai sarung tangan dalam Ihram.',
    details: '',
    sourceCitation: 'Pejabat Mufti WP — Irsyad Hukum Siri 68 & Tabung Haji Nota Minggu 10',
    sourceUrl:
      'https://muftiwp.gov.my/en/artikel/irsyad-fatwa/irsyad-fatwa-haji-korban-cat/5336-irsyad-al-fatwa-khas-haji-dan-korban-siri-ke-68-hukum-memakai-pelitup-muka-ketika-dalam-ihram',
    keywords: ['sarung tangan', 'gloves', 'tangan', 'handsock', 'wanita'],
  },
  {
    id: 'larangan-5-wangi-wangian',
    madhhab: 'shafii',
    stage: 'ihram',
    title: '5. Perfume, scented soap & fragrances (minyak wangi / sabun wangi)',
    level: 'PROHIBITION',
    prohibitionType: 'TAROFFUH',
    summary: 'Memakai bau-bauan / minyak wangi / sabun berbau wangi pada badan, pakaian atau makanan.',
    details: '',
    sourceCitation: 'Lembaga Tabung Haji — Nota Minggu 10 & Mufti WP Irsyad Siri 109',
    sourceUrl:
      'https://muftiwp.gov.my/en/artikel/irsyad-fatwa/irsyad-fatwa-haji-korban-cat/6594-irsyad-hukum-khas-haji-dan-korban-siri-ke-109-melanggar-larangan-ihram-kerana-terlupa-adakah-dikenakan-fidyah-2',
    keywords: [
      'minyak wangi',
      'wangi',
      'sabun',
      'soap',
      'perfume',
      'deodorant',
      'lotion',
      'shampoo',
      'fragrance',
      'ubat gigi',
    ],
  },
  {
    id: 'larangan-6-minyak-rambut',
    madhhab: 'shafii',
    stage: 'ihram',
    title: '6. Applying oil to hair or beard (minyak di kepala / janggut)',
    level: 'PROHIBITION',
    prohibitionType: 'TAROFFUH',
    summary: 'Memakai minyak pada rambut kepala, janggut dan bulu muka.',
    details: '',
    sourceCitation: 'Lembaga Tabung Haji — Nota Minggu 10',
    sourceUrl: 'https://assets.tabunghaji.gov.my/uploads/Nota_M10_1447_H_FULL_small_1586907ca5.pdf',
    keywords: ['minyak', 'minyak rambut', 'oil', 'rambut', 'janggut', 'beard', 'gel', 'pomade'],
  },
  {
    id: 'larangan-7-rambut-bulu',
    madhhab: 'shafii',
    stage: 'ihram',
    title: '7. Removing hair or body hair (rambut / rambut gugur)',
    level: 'PROHIBITION',
    prohibitionType: 'ITLAF',
    summary:
      'Menanggalkan rambut atau bulu badan. Mere doubt (syak) of hair falling does not incur Dam.',
    details: '',
    sourceCitation: 'Pejabat Mufti WP — Irsyad Hukum Siri 109 & Siri 38',
    sourceUrl:
      'https://muftiwp.gov.my/en/artikel/irsyad-fatwa/irsyad-fatwa-haji-korban-cat/4304-irsyad-al-fatwa-haji-dan-korban-siri-ke-38-adakah-dikenakan-dam-sekiranya-syak-rambut-gugur',
    keywords: ['rambut', 'rambut gugur', 'hair', 'bulu', 'sikat', 'syak', 'cabut', 'cukur'],
  },
  {
    id: 'larangan-8-kuku',
    madhhab: 'shafii',
    stage: 'ihram',
    title: '8. Cutting or removing nails (mengerat kuku)',
    level: 'PROHIBITION',
    prohibitionType: 'ITLAF',
    summary: 'Mengerat atau menanggalkan kuku tangan atau kaki.',
    details: '',
    sourceCitation: 'Pejabat Mufti WP — Irsyad Hukum Siri 109 & Tabung Haji Nota Minggu 10',
    sourceUrl:
      'https://muftiwp.gov.my/en/artikel/irsyad-fatwa/irsyad-fatwa-haji-korban-cat/6594-irsyad-hukum-khas-haji-dan-korban-siri-ke-109-melanggar-larangan-ihram-kerana-terlupa-adakah-dikenakan-fidyah-2',
    keywords: ['kuku', 'nail', 'nails', 'potong kuku', 'mengerat kuku'],
  },
  {
    id: 'larangan-9-pokok-tanah-haram',
    madhhab: 'shafii',
    stage: 'ihram',
    title: '9. Cutting or uprooting plants in Tanah Haram',
    level: 'PROHIBITION',
    prohibitionType: 'ITLAF',
    summary: 'Menebang, memotong atau mencabut pokok / tumbuhan di Tanah Haram.',
    details: '',
    sourceCitation: 'Lembaga Tabung Haji — Nota Minggu 10',
    sourceUrl: 'https://assets.tabunghaji.gov.my/uploads/Nota_M10_1447_H_FULL_small_1586907ca5.pdf',
    keywords: ['pokok', 'tumbuhan', 'plants', 'trees', 'tanah haram', 'cabut'],
  },
  {
    id: 'larangan-10-memburu',
    madhhab: 'shafii',
    stage: 'ihram',
    title: '10. Hunting or harming wild land animals (memburu)',
    level: 'PROHIBITION',
    prohibitionType: 'ITLAF',
    summary: 'Memburu atau membunuh binatang buruan darat yang halal dimakan.',
    details: '',
    sourceCitation: 'Lembaga Tabung Haji — Nota Minggu 10',
    sourceUrl: 'https://assets.tabunghaji.gov.my/uploads/Nota_M10_1447_H_FULL_small_1586907ca5.pdf',
    keywords: ['memburu', 'hunting', 'burung', 'merpati', 'pigeon', 'binatang', 'animal'],
  },
  {
    id: 'larangan-11-nikah',
    madhhab: 'shafii',
    stage: 'ihram',
    title: '11. Marriage contract (bernikah / menikahkan / menerima wakil nikah)',
    level: 'PROHIBITION',
    prohibitionType: 'NIKAH_HUNTING',
    summary: 'Melakukan akad nikah, menikahkan orang lain, atau menerima wakil nikah.',
    details: '',
    sourceCitation: 'Lembaga Tabung Haji — Nota Minggu 10',
    sourceUrl: 'https://assets.tabunghaji.gov.my/uploads/Nota_M10_1447_H_FULL_small_1586907ca5.pdf',
    keywords: ['nikah', 'kahwin', 'marriage', 'akad', 'wali'],
  },
  {
    id: 'larangan-12-pendahuluan-jimak',
    madhhab: 'shafii',
    stage: 'ihram',
    title: '12. Intimate foreplay with desire (pendahuluan persetubuhan)',
    level: 'PROHIBITION',
    prohibitionType: 'NIKAH_HUNTING',
    summary: 'Melakukan pendahuluan persetubuhan dengan syahwat.',
    details: '',
    sourceCitation: 'Lembaga Tabung Haji — Nota Minggu 10',
    sourceUrl: 'https://assets.tabunghaji.gov.my/uploads/Nota_M10_1447_H_FULL_small_1586907ca5.pdf',
    keywords: ['syahwat', 'sentuh', 'suami isteri', 'intimacy', 'foreplay', 'jimak'],
  },
  {
    id: 'larangan-13-jimak',
    madhhab: 'shafii',
    stage: 'ihram',
    title: '13. Marital intercourse (bersetubuh / jimak)',
    level: 'PROHIBITION',
    prohibitionType: 'NIKAH_HUNTING',
    summary: 'Bersetubuh sebelum Tahallul.',
    details: '',
    sourceCitation: 'Lembaga Tabung Haji — Nota Minggu 10',
    sourceUrl: 'https://assets.tabunghaji.gov.my/uploads/Nota_M10_1447_H_FULL_small_1586907ca5.pdf',
    keywords: ['jimak', 'bersetubuh', 'intercourse', 'suami isteri'],
  },
];

/** Validated, manually-entered rules from `src/data/fiqhRules.json` (empty until Phase 5). */
export const VETTED_FIQH_RULES: FiqhRule[] = (
  Array.isArray(fiqhRulesData) ? (fiqhRulesData as unknown[]) : []
).filter(isFiqhRule);

function mergeSlotsWithVetted(
  slots: FiqhRule[],
  vetted: FiqhRule[],
  includeExtras: (rule: FiqhRule) => boolean,
): DisplayFiqhRule[] {
  const vettedById = new Map(vetted.map((r) => [r.id, r]));
  const usedIds = new Set<string>();

  const merged: DisplayFiqhRule[] = slots.map((slot) => {
    const match = vettedById.get(slot.id);
    if (match) {
      usedIds.add(match.id);
      return { ...match, isPlaceholder: false };
    }
    return { ...slot, isPlaceholder: true };
  });

  for (const rule of vetted) {
    if (!usedIds.has(rule.id) && includeExtras(rule)) {
      merged.push({ ...rule, isPlaceholder: false });
    }
  }

  return merged;
}

const LARANGAN_SLOT_IDS = new Set(LARANGAN_SLOTS.map((s) => s.id));

export const FRAMEWORK_RULES: DisplayFiqhRule[] = mergeSlotsWithVetted(
  FRAMEWORK_SLOTS,
  VETTED_FIQH_RULES,
  (rule) => !(rule.level === 'PROHIBITION' && rule.stage === 'ihram') && !LARANGAN_SLOT_IDS.has(rule.id),
);

export const LARANGAN_RULES: DisplayFiqhRule[] = mergeSlotsWithVetted(
  LARANGAN_SLOTS,
  VETTED_FIQH_RULES,
  (rule) => rule.level === 'PROHIBITION' && rule.stage === 'ihram',
);

export function matchesFiqhQuery(rule: DisplayFiqhRule, rawQuery: string): boolean {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return true;
  const haystack = [
    rule.title,
    rule.titleMs ?? '',
    rule.summary,
    rule.summaryMs ?? '',
    rule.details,
    rule.penaltyIfViolated ?? '',
    rule.sourceCitation,
    rule.prohibitionType ?? '',
    rule.level,
    ...rule.keywords,
  ]
    .join(' ')
    .toLowerCase();
  return q.split(/\s+/).every((token) => haystack.includes(token));
}

export function ruleMatchesFrameworkSection(
  rule: DisplayFiqhRule,
  section: FrameworkSectionId,
): boolean {
  switch (section) {
    case 'all':
      return true;
    case 'rukun':
      return rule.level === 'RUKUN' && rule.stage !== 'women_specific';
    case 'wajib':
      return rule.level === 'WAJIB' && rule.stage !== 'tawaf_wada';
    case 'tawaf':
      return (
        (rule.stage === 'tawaf' && rule.level === 'SYARAT_SAH') ||
        (rule.stage === 'sai' && rule.level !== 'RUKUN')
      );
    case 'tawaf_wada':
      return rule.stage === 'tawaf_wada';
    case 'women_specific':
      return rule.stage === 'women_specific';
  }
}

export const LARANGAN_QUICK_SEARCHES = [
  'pelitup muka',
  'rambut',
  'kuku',
  'sabun',
  'minyak wangi',
  'sarung tangan',
];
