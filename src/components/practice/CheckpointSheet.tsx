import { useEffect, useMemo, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  AlertTriangle,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Droplets,
  ExternalLink,
  FastForward,
  Heart,
  Info,
  Maximize2,
  Minimize2,
  RotateCcw,
} from 'lucide-react';
import verifiedDuasRaw from '../../data/verifiedDuas.json';
import verifiedDuasMsRaw from '../../data/verifiedDuasMs.json';
import fiqhRulesRaw from '../../data/fiqhRules.json';
import fiqhRulesMsRaw from '../../data/fiqhRulesMs.json';
import { db } from '../../db/dexieDb';
import type { Profile } from '../../context/SettingsContext';
import {
  getCategoryFlagTheme,
  getCategoryLabel,
  PERSONAL_CATEGORIES,
} from '../../lib/duaConstants';
import { useT } from '../../lib/i18n';
import type { FiqhRule, UnifiedDuaItem } from '../../types/umrah';
import type {
  PracticeBadge,
  PracticeCheckpoint,
  PracticeSessionState,
} from '../../types/practice';
import { ArabicText } from '../ArabicText';

interface DuaMsOverride {
  title?: string;
  translation?: string;
  body?: string;
  placementReason?: string;
}

interface RuleMsOverride {
  details?: string;
  penaltyIfViolated?: string;
}

interface RawDuaRecord {
  id: string;
  title: string;
  arabic?: string;
  transliteration?: string;
  translation?: string;
  body?: string;
  sourceCitation?: string;
  sourceUrl?: string;
  placementReason?: string;
}

const VERIFIED_DUAS_BY_ID = new Map<string, RawDuaRecord>(
  (verifiedDuasRaw as RawDuaRecord[]).map((d) => [d.id, d]),
);
const VERIFIED_DUAS_MS = verifiedDuasMsRaw as Record<string, DuaMsOverride>;

const FIQH_RULES_BY_ID = new Map<string, FiqhRule>(
  (fiqhRulesRaw as FiqhRule[]).map((r) => [r.id, r]),
);
const FIQH_RULES_MS = fiqhRulesMsRaw as Record<string, RuleMsOverride>;

const BADGE_STYLES: Record<PracticeBadge, string> = {
  RUKUN: 'border-danger/40 bg-danger/15 text-danger',
  WAJIB: 'border-amber-500/40 bg-amber-500/15 text-amber-700 dark:text-amber-300',
  SYARAT_SAH: 'border-accent/40 bg-accent-soft text-accent',
  SUNNAH: 'border-line bg-surface-2 text-muted',
};

const BADGE_LABELS: Record<PracticeBadge, string> = {
  RUKUN: 'RUKUN',
  WAJIB: 'WAJIB',
  SYARAT_SAH: 'SYARAT SAH',
  SUNNAH: 'SUNNAH',
};

export interface CheckpointSheetProps {
  checkpoint: PracticeCheckpoint;
  session: PracticeSessionState;
  profile: Profile;
  totalCheckpoints: number;
  readingExpanded?: boolean;
  onToggleReadingExpanded?: () => void;
  onContinue: () => void;
  onSkipAnimation: () => void;
  onSkipToLapSeven: (targetId: string) => void;
  onStartWuduBreakDrill: () => void;
  onResumeWuduBreak: (fromStart: boolean) => void;
  onTapHilltopCounter: () => void;
  onResetHilltopCounter: () => void;
  onToggleNiatBersyarat: () => void;
  onRestartPractice: () => void;
}

export function CheckpointSheet({
  checkpoint,
  session,
  profile,
  totalCheckpoints,
  readingExpanded = false,
  onToggleReadingExpanded,
  onContinue,
  onSkipAnimation,
  onSkipToLapSeven,
  onStartWuduBreakDrill,
  onResumeWuduBreak,
  onTapHilltopCounter,
  onResetHilltopCounter,
  onToggleNiatBersyarat,
  onRestartPractice,
}: CheckpointSheetProps) {
  const { lang, t } = useT();
  const [rulesExpanded, setRulesExpanded] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setRulesExpanded(false);
    scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'auto' });
  }, [checkpoint.id]);

  // Strictly READ-ONLY preview of user's own personal duas (never writes to Dexie!)
  // Ordered strictly from myself (Akhirah -> Dunia) -> Family -> Ummah -> Requests from Others.
  const personalDuas = useLiveQuery<UnifiedDuaItem[]>(async () => {
    if (!checkpoint.showPersonalDuasPreview) return [];
    const all = await db.duas.orderBy('sortOrder').toArray();
    return all
      .filter((d) => d.category !== 'verified_sunnah')
      .sort((a, b) => {
        const rankA = PERSONAL_CATEGORIES.indexOf(a.category);
        const rankB = PERSONAL_CATEGORIES.indexOf(b.category);
        const normalizedA = rankA === -1 ? PERSONAL_CATEGORIES.length : rankA;
        const normalizedB = rankB === -1 ? PERSONAL_CATEGORIES.length : rankB;
        return normalizedA - normalizedB || a.sortOrder - b.sortOrder;
      });
  }, [checkpoint.showPersonalDuasPreview]);

  const resolvedDuas = useMemo(() => {
    const ids = [...(checkpoint.duaIds ?? [])];
    if (
      profile === 'female' &&
      checkpoint.optionalFemaleDuaId &&
      session.usedNiatBersyaratInPractice
    ) {
      ids.push(checkpoint.optionalFemaleDuaId);
    }
    return ids.map((id) => {
      const base = VERIFIED_DUAS_BY_ID.get(id);
      if (!base) {
        return {
          id,
          missing: true as const,
          title: `[PLACEHOLDER — Missing dua ID: ${id}]`,
        };
      }
      const ms = lang === 'ms' ? VERIFIED_DUAS_MS[id] : undefined;
      return {
        id,
        missing: false as const,
        title: ms?.title ?? base.title,
        arabic: base.arabic,
        transliteration: base.transliteration,
        translation: ms?.translation ?? base.translation,
        body: ms?.body ?? base.body,
        sourceCitation: base.sourceCitation,
        sourceUrl: base.sourceUrl,
        placementReason: ms?.placementReason ?? base.placementReason,
      };
    });
  }, [checkpoint.duaIds, checkpoint.optionalFemaleDuaId, profile, session.usedNiatBersyaratInPractice, lang]);

  const resolvedRules = useMemo(() => {
    return (checkpoint.ruleIds ?? []).map((id) => {
      const base = FIQH_RULES_BY_ID.get(id);
      if (!base) {
        return {
          id,
          missing: true as const,
          title: `[PLACEHOLDER — Missing rule ID: ${id}]`,
          summary: '',
          sourceCitation: '',
        };
      }
      const ms = lang === 'ms' ? FIQH_RULES_MS[id] : undefined;
      return {
        id,
        missing: false as const,
        title: lang === 'ms' && base.titleMs ? base.titleMs : base.title,
        summary: lang === 'ms' && base.summaryMs ? base.summaryMs : base.summary,
        details: ms?.details ?? base.details,
        penalty: ms?.penaltyIfViolated ?? base.penaltyIfViolated,
        sourceCitation: base.sourceCitation,
        sourceUrl: base.sourceUrl,
        level: base.level,
      };
    });
  }, [checkpoint.ruleIds, lang]);

  const wuduRule = FIQH_RULES_BY_ID.get('tawaf-skin-contact');
  const wuduRuleMs = lang === 'ms' ? FIQH_RULES_MS['tawaf-skin-contact'] : undefined;

  const title = lang === 'ms' ? checkpoint.titleMs : checkpoint.title;
  const badgeClarification =
    lang === 'ms' ? checkpoint.badgeClarificationMs : checkpoint.badgeClarification;
  const fiqhNote = lang === 'ms' ? checkpoint.fiqhNoteMs : checkpoint.fiqhNote;
  const prayerNote = lang === 'ms' ? checkpoint.prayerNoteMs : checkpoint.prayerNote;
  const profileCue =
    profile === 'male'
      ? lang === 'ms'
        ? checkpoint.maleOnlyCueMs
        : checkpoint.maleOnlyCue
      : lang === 'ms'
        ? checkpoint.femaleOnlyCueMs
        : checkpoint.femaleOnlyCue;
  const actionLabel = lang === 'ms' ? checkpoint.actionButtonLabelMs : checkpoint.actionButtonLabel;

  const isAnimating = session.playbackStatus === 'animating';
  const isWuduDrill = session.playbackStatus === 'wudu_break_drill';
  const isCompleted = session.playbackStatus === 'completed';

  return (
    <section
      aria-label={t('Checkpoint guidance', 'Panduan hentian latihan')}
      className="flex min-h-0 flex-1 flex-col border-t border-line bg-surface"
    >
      {/* Compact Header Row */}
      <div className="shrink-0 border-b border-line px-3.5 py-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {checkpoint.badges.map((badge) => (
            <span
              key={badge}
              className={`rounded-md border px-1.5 py-0.5 text-[10px] font-extrabold tracking-wide ${BADGE_STYLES[badge]}`}
            >
              {BADGE_LABELS[badge]}
            </span>
          ))}
          <div className="ml-auto flex items-center gap-1.5">
            <span className="text-[11px] font-semibold tabular-nums text-muted">
              {session.currentCheckpointIndex + 1} / {totalCheckpoints}
            </span>
            {onToggleReadingExpanded && (
              <button
                type="button"
                onClick={onToggleReadingExpanded}
                aria-expanded={readingExpanded}
                aria-label={
                  readingExpanded
                    ? t('Restore animation height', 'Pulihkan saiz animasi')
                    : t('Expand reading area', 'Besarkan ruang bacaan')
                }
                title={
                  readingExpanded
                    ? t('Show more animation', 'Papar lebih animasi')
                    : t('More reading space', 'Lebih ruang bacaan')
                }
                className="inline-flex items-center gap-1 rounded-md border border-line bg-bg px-1.5 py-0.5 text-[10px] font-bold text-muted transition-colors hover:border-accent hover:text-fg"
              >
                {readingExpanded ? (
                  <>
                    <Minimize2 aria-hidden="true" size={11} />
                    {t('Split', 'Biasa')}
                  </>
                ) : (
                  <>
                    <Maximize2 aria-hidden="true" size={11} />
                    {t('Expand', 'Besar')}
                  </>
                )}
              </button>
            )}
          </div>
        </div>
        <h1 className="mt-1 text-[15px] font-bold leading-snug text-fg">{title}</h1>
      </div>

      {/* Generous Scrollable Content Area (Duas & Guidance) */}
      <div
        ref={scrollContainerRef}
        className="min-h-0 flex-1 space-y-3 overflow-y-auto px-3.5 py-3"
      >
        {badgeClarification && (
          <p className="text-xs leading-relaxed text-muted">{badgeClarification}</p>
        )}
        {/* Completed Banner */}
        {isCompleted && (
          <div className="space-y-2 rounded-2xl border border-accent/40 bg-accent-soft p-3.5 text-center">
            <p className="text-sm font-bold text-fg">
              {t(
                'Alhamdulillah — Practice Walkthrough Complete!',
                'Alhamdulillah — Latihan Umrah Selesai!',
              )}
            </p>
            <p className="text-xs leading-relaxed text-muted">
              {t(
                'Your live ritual progress was never modified. You can restart anytime or exit back to the live Ritual Companion.',
                'Kemajuan ibadah sebenar anda tidak diubah. Anda boleh mulakan semula bila-bila masa atau kembali ke Panduan Ibadah.',
              )}
            </p>
            <button
              type="button"
              onClick={onRestartPractice}
              className="tap-target inline-flex items-center justify-center gap-1.5 rounded-xl bg-accent px-4 text-xs font-bold text-accent-fg"
            >
              <RotateCcw aria-hidden="true" size={15} />
              {t('Practice Again from Miqat', 'Latih Semula dari Miqat')}
            </button>
          </div>
        )}

        {/* Wudu Break Drill Card (Shafi'i Skin-Contact Practice) */}
        {isWuduDrill && (
          <div className="space-y-2.5 rounded-2xl border border-amber-500/50 bg-amber-500/10 p-3.5">
            <div className="flex items-start gap-2">
              <AlertTriangle aria-hidden="true" size={18} className="mt-0.5 shrink-0 text-amber-500" />
              <div className="min-w-0">
                <p className="text-sm font-bold text-fg">
                  {t(
                    `Wudu Break Drill — Paused on Round ${checkpoint.lapNumber ?? 1}`,
                    `Latihan Batal Wuduk — Dijeda pada Pusingan ${checkpoint.lapNumber ?? 1}`,
                  )}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-muted">
                  {wuduRule
                    ? lang === 'ms'
                      ? wuduRule.summaryMs ?? wuduRule.summary
                      : wuduRule.summary
                    : t(
                        '[PLACEHOLDER: Refer to Al-Kafi #421 on skin-contact wudu renewal during Tawaf.]',
                        '[PLACEHOLDER: Rujuk Al-Kafi #421 berkaitan perbaharui wuduk semasa Tawaf.]',
                      )}
                </p>
                {wuduRule && (
                  <p className="mt-1 text-[11px] leading-relaxed text-muted">
                    {wuduRuleMs?.details ?? wuduRule.details}
                  </p>
                )}
              </div>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => onResumeWuduBreak(false)}
                className="tap-target rounded-xl bg-accent px-3 text-xs font-bold text-accent-fg"
              >
                {t('Wudu Renewed · Resume Exact Spot', 'Wuduk Baharu · Sambung Tempat Berhenti')}
              </button>
              <button
                type="button"
                onClick={() => onResumeWuduBreak(true)}
                className="tap-target rounded-xl border border-line bg-surface px-3 text-xs font-bold text-fg"
              >
                {t('Resume from Hajar Aswad Line', 'Sambung dari Garisan Hajar Aswad')}
              </button>
            </div>
          </div>
        )}

        {/* Profile-Specific Cue (Male / Female switch) */}
        {profileCue && (
          <div className="rounded-xl border border-accent/30 bg-accent-soft/60 px-3 py-2 text-[13px] leading-relaxed text-fg">
            <span className="font-bold text-accent">
              {profile === 'male'
                ? t('Male Profile · ', 'Profil Lelaki · ')
                : t('Female Profile · ', 'Profil Wanita · ')}
            </span>
            {profileCue}
          </div>
        )}

        {/* Female Niat Bersyarat Toggle at Miqat */}
        {profile === 'female' && checkpoint.optionalFemaleDuaId && (
          <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-line bg-bg px-3 py-2.5 text-xs">
            <input
              type="checkbox"
              checked={session.usedNiatBersyaratInPractice}
              onChange={onToggleNiatBersyarat}
              className="mt-0.5 h-4 w-4 accent-accent"
            />
            <span>
              <span className="font-bold text-fg">
                {t(
                  'Include Niat Bersyarat (Isytirat — Irsyad Hukum Siri 32)',
                  'Sertakan Niat Bersyarat (Isytirat — Irsyad Hukum Siri 32)',
                )}
              </span>
              <span className="mt-0.5 block text-muted">
                {t(
                  'Practice adding the conditional clause immediately after Niat Umrah.',
                  'Latih menambah lafaz syarat sejurus selepas Niat Umrah.',
                )}
              </span>
            </span>
          </label>
        )}

        {/* Vetted Duas / Recitations (referenced strictly by ID from verifiedDuas.json) */}
        {resolvedDuas.map((dua) => (
          <article
            key={dua.id}
            className="space-y-2.5 rounded-2xl border border-line bg-bg p-4"
          >
            <p className="text-[13px] font-bold text-accent">{dua.title}</p>
            {!dua.missing && dua.arabic && (
              <ArabicText className="text-right text-fg">{dua.arabic}</ArabicText>
            )}
            {!dua.missing && dua.transliteration && (
              <p className="text-[13px] italic leading-relaxed text-fg/90 sm:text-sm">
                {dua.transliteration}
              </p>
            )}
            {!dua.missing && dua.translation && (
              <p className="text-[13px] leading-relaxed text-fg/80 sm:text-sm">
                {dua.translation}
              </p>
            )}
            {!dua.missing && dua.placementReason && (
              <div className="flex items-start gap-1.5 rounded-xl border border-line/80 bg-surface px-3 py-2 text-xs leading-relaxed text-fg/90">
                <Info aria-hidden="true" size={13} className="mt-0.5 shrink-0 text-accent" />
                <p>
                  <span className="font-bold text-fg">
                    {t('Why placed here:', 'Mengapa diletakkan di sini:')}
                  </span>{' '}
                  {dua.placementReason}
                </p>
              </div>
            )}
            {!dua.missing && (dua.sourceCitation || dua.sourceUrl) && (
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-medium text-muted/90">
                {dua.sourceCitation && (
                  <span>
                    {t('Source:', 'Sumber:')} {dua.sourceCitation}
                  </span>
                )}
                {dua.sourceUrl && (
                  <a
                    href={dua.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-accent underline underline-offset-2 hover:opacity-80"
                  >
                    {t('Official reference', 'Rujukan rasmi')}
                    <ExternalLink aria-hidden="true" size={11} />
                  </a>
                )}
              </div>
            )}
          </article>
        ))}

        {/* Interactive 3x Takbir / Tahlil Counter (Safa & Marwa Hilltops) */}
        {checkpoint.requiresThreeTapCounter && (
          <div className="rounded-2xl border border-line bg-bg p-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold text-fg">
                  {t('3× Takbir & Tahlil Tap Counter', 'Pengira Ketikan 3× Takbir & Tahlil')}
                </p>
                <p className="text-[11px] text-muted">
                  {t(
                    'Tap each circle after reciting and making personal dua.',
                    'Ketik setiap bulatan selepas membaca dan berdoa peribadi.',
                  )}
                </p>
              </div>
              {session.hilltopTapCount > 0 && (
                <button
                  type="button"
                  onClick={onResetHilltopCounter}
                  className="text-[11px] font-semibold text-muted underline hover:text-fg"
                >
                  {t('Reset', 'Set semula')}
                </button>
              )}
            </div>
            <div className="mt-2.5 flex items-center gap-2">
              {[1, 2, 3].map((dot) => {
                const done = session.hilltopTapCount >= dot;
                return (
                  <button
                    key={dot}
                    type="button"
                    onClick={onTapHilltopCounter}
                    aria-label={t(`Repetition ${dot} of 3`, `Ulangan ${dot} daripada 3`)}
                    className={[
                      'tap-target flex flex-1 items-center justify-center gap-1.5 rounded-xl border text-xs font-bold transition-colors',
                      done
                        ? 'border-accent bg-accent text-accent-fg'
                        : 'border-line bg-surface text-fg hover:border-accent',
                    ].join(' ')}
                  >
                    {done && <Check aria-hidden="true" size={14} />}
                    <span>{dot}×</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Concise Mazhab Syafi'i Note + Prayer Note */}
        <div className="space-y-1.5 rounded-xl border border-line bg-bg/70 px-3.5 py-2.5 text-[13px] leading-relaxed text-muted sm:text-sm">
          <p className="text-fg/90">{fiqhNote}</p>
          {prayerNote && <p className="text-xs text-muted">{prayerNote}</p>}
        </div>

        {/* Tawaf Optional Wudu Break Drill Trigger */}
        {checkpoint.supportsWuduBreakDrill && !isWuduDrill && (
          <button
            type="button"
            onClick={onStartWuduBreakDrill}
            className="tap-target flex w-full items-center justify-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 text-xs font-bold text-amber-700 transition-colors hover:bg-amber-500/20 dark:text-amber-300"
          >
            <Droplets aria-hidden="true" size={16} />
            {t('Simulate Wudu Break (Shafi’i Drill)', 'Simulasi Batal Wuduk (Latihan Syafi’i)')}
          </button>
        )}

        {/* Read-Only Personal Duas Preview (Tawaf & Safa/Marwa) — Myself -> Family -> Ummah -> Others */}
        {checkpoint.showPersonalDuasPreview && personalDuas && personalDuas.length > 0 && (
          <div className="space-y-2 rounded-xl border border-line bg-bg px-3 py-2.5">
            <div className="flex items-center justify-between gap-2 text-xs font-bold text-fg">
              <span className="flex items-center gap-1.5">
                <Heart aria-hidden="true" size={14} className="text-accent" />
                <span>
                  {t('Your Personal Duas (Myself → Others)', 'Doa Peribadi (Diri → Orang Lain)')}
                </span>
              </span>
              <span className="text-[10px] font-semibold tabular-nums text-muted">
                {personalDuas.length}
              </span>
            </div>
            <ul className="space-y-1.5">
              {personalDuas.map((item) => {
                const flag = getCategoryFlagTheme(item.category);
                return (
                  <li
                    key={item.id}
                    className={`rounded-lg border border-l-4 border-line bg-surface px-2.5 py-2 text-xs text-fg/90 ${flag.borderLeftClass}`}
                  >
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${flag.badgeClass}`}
                      >
                        <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${flag.dotClass}`} />
                        {getCategoryLabel(item.category, lang)}
                      </span>
                      <span className="font-semibold text-fg">{item.title}</span>
                      {item.requesterName && (
                        <span className="text-[10px] text-accent">
                          ({t('from', 'daripada')} {item.requesterName})
                        </span>
                      )}
                    </div>
                    {item.body && (
                      <p className="mt-1 whitespace-pre-line text-xs leading-relaxed text-fg/80">
                        {item.body}
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {/* Collapsible Vetted Shafi'i Rule References */}
        {resolvedRules.length > 0 && (
          <div className="rounded-xl border border-line bg-bg">
            <button
              type="button"
              onClick={() => setRulesExpanded((v) => !v)}
              aria-expanded={rulesExpanded}
              className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left text-xs font-bold text-fg"
            >
              <span className="flex items-center gap-1.5">
                <BookOpen aria-hidden="true" size={14} className="text-accent" />
                {t(
                  `Mazhab Syafi’i References (${resolvedRules.length})`,
                  `Rujukan Mazhab Syafi’i (${resolvedRules.length})`,
                )}
              </span>
              {rulesExpanded ? (
                <ChevronUp aria-hidden="true" size={15} className="text-muted" />
              ) : (
                <ChevronDown aria-hidden="true" size={15} className="text-muted" />
              )}
            </button>
            {rulesExpanded && (
              <div className="space-y-2 border-t border-line px-3 py-2.5">
                {resolvedRules.map((rule) => (
                  <div key={rule.id} className="space-y-0.5 text-xs">
                    <p className="font-semibold text-fg">{rule.title}</p>
                    {!rule.missing && (
                      <>
                        <p className="leading-relaxed text-muted">{rule.summary}</p>
                        {rule.penalty && (
                          <p className="text-[11px] font-medium text-danger">{rule.penalty}</p>
                        )}
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-muted/85">
                          <span>{rule.sourceCitation}</span>
                          {rule.sourceUrl && (
                            <a
                              href={rule.sourceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 font-semibold text-accent underline underline-offset-2 hover:opacity-80"
                            >
                              {t('Official reference', 'Rujukan rasmi')}
                              <ExternalLink aria-hidden="true" size={10} />
                            </a>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Compact Single-Row Sticky Action Bar */}
      <div className="safe-bottom shrink-0 border-t border-line bg-surface px-3 py-1.5">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={isWuduDrill}
            onClick={isAnimating ? onSkipAnimation : isCompleted ? onRestartPractice : onContinue}
            className="flex min-h-[38px] flex-1 items-center justify-center rounded-xl bg-accent px-3 py-1.5 text-center text-xs font-bold leading-tight text-accent-fg shadow-sm transition-opacity hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-45 sm:text-[13px]"
          >
            {isAnimating
              ? t('Moving… Tap to arrive now', 'Bergerak… Ketik untuk tiba segera')
              : isCompleted
                ? t('Restart Practice Walkthrough', 'Mula Semula Latihan')
                : actionLabel}
          </button>

          {checkpoint.canSkipToLapSeven && checkpoint.skipTargetId && !isWuduDrill && !isCompleted && (
            <button
              type="button"
              onClick={() => onSkipToLapSeven(checkpoint.skipTargetId!)}
              aria-label={
                checkpoint.scene === 'tawaf'
                  ? t('Skip to Round 7', 'Langkau ke Pusingan 7')
                  : t('Skip to Lap 7', 'Langkau ke Pusingan 7')
              }
              title={
                checkpoint.scene === 'tawaf'
                  ? t('Skip to Round 7', 'Langkau ke Pusingan 7')
                  : t('Skip to Lap 7', 'Langkau ke Pusingan 7')
              }
              className="flex min-h-[38px] shrink-0 items-center justify-center gap-1 rounded-xl border border-accent/40 bg-accent-soft px-2.5 py-1.5 text-[11px] font-bold text-accent transition-colors hover:bg-accent hover:text-accent-fg"
            >
              <FastForward aria-hidden="true" size={13} />
              <span>{t('Skip → 7', 'Langkau → 7')}</span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

export default CheckpointSheet;
