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

export type PracticeStageKey =
  | 'miqat'
  | 'haram_entry'
  | 'tawaf'
  | 'post_tawaf'
  | 'sai'
  | 'tahallul'
  | 'tawaf_wada';

export type PracticeCheckpointKind =
  | 'recitation'
  | 'prayer'
  | 'physical_action'
  | 'optional_pause';

export type PracticeSplineId =
  | 'miqat_to_haram'
  | 'tawaf_orbit'
  | 'haram_to_sai'
  | 'sai_outbound'
  | 'sai_return'
  | 'wada_orbit';

export interface CameraSegment {
  splineId: PracticeSplineId;
  startT: number; // 0..1 along spline
  endT: number; // 0..1 along spline
  durationMs: number; // Base duration at 1x speed
  lookAtTarget: [number, number, number];
  /** Sub-range of t where Male profile speeds up (Milain al-Akhdarain). */
  greenLightRange?: [number, number];
}

export interface PracticeCheckpoint {
  id: string;
  scene: PracticeSceneId;
  stageKey: PracticeStageKey;
  order: number;
  title: string;
  titleMs: string;
  badges: PracticeBadge[];
  badgeClarification?: string;
  badgeClarificationMs?: string;
  kind: PracticeCheckpointKind;
  actionButtonLabel: string;
  actionButtonLabelMs: string;
  /** References verifiedDuas.json / UnifiedDuaItem IDs only. */
  duaIds?: string[];
  /** Optional conditional dua ID (e.g., Niat Bersyarat toggle for Female profile). */
  optionalFemaleDuaId?: string;
  /** References fiqhRules.json IDs only. */
  ruleIds?: string[];
  /** Concise structural guidance referencing vetted Shafi'i framework (never invented fatwa). */
  fiqhNote: string;
  fiqhNoteMs: string;
  /** Optional prayer specifics (explicitly SUNNAH where applicable). */
  prayerNote?: string;
  prayerNoteMs?: string;
  cameraSegment: CameraSegment;
  /** 1..7 for Tawaf / Sa'ie checkpoints. */
  lapNumber?: number;
  /** Shown only when SettingsContext profile === 'male'. */
  maleOnlyCue?: string;
  maleOnlyCueMs?: string;
  /** Shown only when SettingsContext profile === 'female'. */
  femaleOnlyCue?: string;
  femaleOnlyCueMs?: string;
  /** True on Safa & Marwa hilltops (3x Takbir/Tahlil interactive dots). */
  requiresThreeTapCounter?: boolean;
  /** True when read-only user personal duas should be previewed inline. */
  showPersonalDuasPreview?: boolean;
  /** True during Tawaf circuits (Shafi'i skin-contact wudu break drill). */
  supportsWuduBreakDrill?: boolean;
  /** Allows jumping from Laps 2..6 straight to Lap 7. */
  canSkipToLapSeven?: boolean;
  /** Checkpoint ID to jump to when Skip to Round/Lap 7 is clicked. */
  skipTargetId?: string;
}

export interface PracticeSessionState {
  currentCheckpointIndex: number;
  playbackStatus: 'animating' | 'paused_at_checkpoint' | 'wudu_break_drill' | 'completed';
  speedMultiplier: 1 | 2;
  viewMode: '3d' | '2d';
  hilltopTapCount: number; // 0..3 for Safa/Marwa 3x prompt
  usedNiatBersyaratInPractice: boolean;
}
