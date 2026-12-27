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
  titleMs?: string; // Optional Bahasa Melayu title shown below English
  level: RuleLevel;
  prohibitionType?: ProhibitionType; // Distinguishes Itlaf (forgetting still incurs Dam) vs Taroffuh
  summary: string;
  summaryMs?: string; // Optional Bahasa Melayu summary shown below English
  details: string;
  penaltyIfViolated?: string; // e.g., "Invalidates Umrah", "Dam Takhyir & Taqdir", "None if forgotten"
  sourceCitation: string; // e.g., "Pejabat Mufti WP - Al-Kafi #421"
  sourceUrl?: string; // Official muftiwp.gov.my or tabunghaji.gov.my URL
  keywords: string[];
}

export interface UnifiedDuaItem {
  id: string;
  title: string;
  body?: string; // Personal reflections, notes from Mutawif, or dua text
  arabic?: string;
  originalArabicBackup?: string; // Immutable baseline for seeded duas; enables 1-click restore
  transliteration?: string;
  translation?: string;
  category: 'verified_sunnah' | 'self_akhirah' | 'self_dunia' | 'family' | 'others_requests' | 'ummah';
  pinnedLocations: LocationPin[];
  requesterName?: string;
  personalNotes?: string; // On-the-fly notes from live tazkirah or personal reflections
  isCustom: boolean; // true if user-created, false if seeded from verifiedDuas.json
  isSunnahSpecific?: boolean; // Distinguishes fixed Sunnah formulas from general recommended duas
  sourceCitation?: string; // Malaysian Mufti WP / TH citation for verified duas
  sourceUrl?: string; // Official muftiwp.gov.my or tabunghaji.gov.my URL
  placementReason?: string; // Explains why this niyyah/dua is placed at this specific ritual moment
  sortOrder: number; // Order within location/category views (for drag & drop)
  isCompleted: boolean;
  createdAt: number;
  updatedAt: number; // Timestamp updated on every keystroke auto-save
}

export interface SalamRequest {
  id: string;
  senderName: string; // e.g., "Mak Teh", "Ahmad"
  note?: string; // e.g., "Minta doakan kesihatan & zuriat"
  isConveyed: boolean; // Checkbox for completed salam at Maqam Rasulullah SAW
  createdAt: number;
  updatedAt?: number;
}

export interface SeerahQuote {
  text: string;
  speaker: string;
}

export interface SeerahStorySection {
  heading: string;
  paragraphs: string[];
}

export interface SeerahStoryBridge {
  /** Short recap explaining what happened immediately before this chapter so the reader never wonders "why?". */
  previously?: string;
  /** Short lead-in showing what this chapter triggered next in the chronological arc. */
  nextUp?: string;
}

export interface SeerahEntry {
  id: string;
  city: 'mecca' | 'madinah' | 'taif';
  /** Chronological chapter number across the full 14-part Seerah journey (1..14). */
  chapterNumber?: number;
  /** Historical arc label (e.g., "Foundations", "Early Mecca", "The Taif Turning Point"). */
  timelinePhase?: string;
  title: string;
  era?: string;
  readTime?: string;
  highlightQuote?: SeerahQuote;
  storyBridge?: SeerahStoryBridge;
  umrahConnection: string;
  onSiteCard: {
    summary: string;
    recommendedAdab: string[];
    avoidMisconceptions: string[];
  };
  studyDeepDive: string;
  storySections?: SeerahStorySection[];
  /** Trusted primary and classical sources verified for this chapter. */
  sources?: string[];
  relatedDuaIds?: string[];
  relatedRuleIds?: string[]; // e.g., Taif entry links to Tawaf Wada' Shafi'i ruling
  isRead?: boolean;
}

export interface RitualProgressState {
  currentStage:
    | 'miqat'
    | 'haram_entry'
    | 'tawaf'
    | 'post_tawaf'
    | 'sai'
    | 'tahallul'
    | 'tawaf_wada'
    | 'rawdah';
  tawafLap: number; // 1..7
  tawafPausedForWudu: boolean; // Shafi'i wudu-renewal pause state
  tawafPauseNote?: string; // Optional note on exact stopping point
  saiLap: number; // 1..7
  saiTopCounter: number; // 0..3 for 3x Sunnah repetition at Safa/Marwa
  usedNiatBersyarat: boolean;
  lastUpdated: number;
}

export type SolatWhenFlag =
  | 'before_travel'
  | 'at_miqat'
  | 'entering_mosque'
  | 'after_tawaf'
  | 'after_wudu'
  | 'around_fardhu'
  | 'morning_duha'
  | 'night_tahajjud'
  | 'before_leaving_makkah'
  | 'anytime';

export type SolatWhereFlag =
  | 'home_hotel'
  | 'miqat'
  | 'masjidil_haram'
  | 'maqam_ibrahim'
  | 'hijr_ismail'
  | 'masjid_nabawi'
  | 'rawdah'
  | 'masjid_quba'
  | 'anywhere';

export type SolatPriorityFlag = 'ritual_key' | 'daily_haramain' | 'travel_personal';

export type SolatStagePin = 'miqat' | 'haram_entry' | 'post_tawaf' | 'tawaf_wada' | 'rawdah';

export interface SolatSunatItem {
  id: string;
  title: string;
  titleMs?: string;
  rakaat: string; // e.g., "2 raka'at", "2–12 raka'at"
  rakaatMs?: string;
  priority: SolatPriorityFlag;
  whenFlag: SolatWhenFlag;
  whenNote?: string; // Specific timing detail / reminder
  whenNoteMs?: string;
  whereFlags: SolatWhereFlag[];
  whereNote?: string; // Specific spot detail (e.g. Gate / floor / behind Maqam Ibrahim)
  whereNoteMs?: string;
  pinnedStages: SolatStagePin[]; // Surfaces automatically as a flag inside these Umrah / Rawdah stages
  niatArabic?: string;
  niatTransliteration?: string;
  niatMeaning?: string;
  niatMeaningMs?: string;
  recommendedSurahs?: string;
  recommendedSurahsMs?: string;
  notes?: string;
  notesMs?: string;
  sourceCitation?: string;
  isCustom: boolean;
  isCompleted: boolean;
  sortOrder: number;
  createdAt: number;
  updatedAt: number;
}

export type SouvenirKind = 'requested' | 'gift' | 'self';

export type SouvenirCity = 'makkah' | 'madinah' | 'taif' | 'jeddah' | 'any';

export type SouvenirStatus = 'to_buy' | 'bought' | 'packed' | 'handed_over';

export type SouvenirPaymentStatus = 'unpaid' | 'paid' | 'treat';

export interface SouvenirItem {
  id: string;
  name: string;
  kind: SouvenirKind;
  personName?: string; // Requester (for 'requested') or recipient (for 'gift')
  quantity: number;
  unit?: string; // e.g. 'pcs', 'kg', 'box', 'bottle'
  city: SouvenirCity;
  shopHint?: string; // Optional shop or landmark hint, e.g. "Clock Tower", "Ladang Kurma"
  priceSar?: number; // Optional estimated or actual total cost in SAR
  paymentStatus?: SouvenirPaymentStatus; // For 'requested': unpaid / paid / treat
  status: SouvenirStatus;
  note?: string;
  createdAt: number;
  updatedAt: number;
}
