import { useCallback, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Gauge, Map as MapIcon, ShieldCheck } from 'lucide-react';
import { useSettings } from '../context/SettingsContext';
import { useT } from '../lib/i18n';
import {
  PRACTICE_CHECKPOINTS,
  PRACTICE_STAGE_TABS,
  findCheckpointIndexById,
} from '../data/practiceFlow';
import type { PracticeSessionState } from '../types/practice';
import { Practice2DFallback } from '../components/practice/Practice2DFallback';
import { CheckpointSheet } from '../components/practice/CheckpointSheet';

const INITIAL_SESSION: PracticeSessionState = {
  currentCheckpointIndex: 0,
  playbackStatus: 'animating',
  speedMultiplier: 1,
  viewMode: '2d',
  hilltopTapCount: 0,
  usedNiatBersyaratInPractice: false,
};

/**
 * Interactive Umrah Practice Mode (`/ritual/practice`).
 *
 * Strictly isolated in ephemeral React state — NEVER reads from or writes to
 * Dexie `ritualProgressState`.
 */
export default function PracticePage() {
  const navigate = useNavigate();
  const { settings } = useSettings();
  const { lang, t } = useT();
  const [session, setSession] = useState<PracticeSessionState>(INITIAL_SESSION);

  const checkpoint = useMemo(
    () =>
      PRACTICE_CHECKPOINTS[session.currentCheckpointIndex] ?? PRACTICE_CHECKPOINTS[0]!,
    [session.currentCheckpointIndex],
  );

  const handleSegmentComplete = useCallback(() => {
    setSession((prev) =>
      prev.playbackStatus === 'animating'
        ? { ...prev, playbackStatus: 'paused_at_checkpoint' }
        : prev,
    );
  }, []);

  const handleSkipAnimation = useCallback(() => {
    setSession((prev) =>
      prev.playbackStatus === 'animating'
        ? { ...prev, playbackStatus: 'paused_at_checkpoint' }
        : prev,
    );
  }, []);

  const handleContinue = useCallback(() => {
    setSession((prev) => {
      const nextIdx = prev.currentCheckpointIndex + 1;
      if (nextIdx >= PRACTICE_CHECKPOINTS.length) {
        return {
          ...prev,
          playbackStatus: 'completed',
        };
      }
      return {
        ...prev,
        currentCheckpointIndex: nextIdx,
        playbackStatus: 'animating',
        hilltopTapCount: 0,
      };
    });
  }, []);

  const handleJumpToCheckpointId = useCallback((checkpointId: string) => {
    const idx = findCheckpointIndexById(checkpointId);
    setSession((prev) => ({
      ...prev,
      currentCheckpointIndex: idx,
      playbackStatus: 'animating',
      hilltopTapCount: 0,
    }));
  }, []);

  const handleToggleSpeed = useCallback(() => {
    setSession((prev) => ({
      ...prev,
      speedMultiplier: prev.speedMultiplier === 1 ? 2 : 1,
    }));
  }, []);

  const handleStartWuduBreakDrill = useCallback(() => {
    setSession((prev) => ({
      ...prev,
      playbackStatus: 'wudu_break_drill',
    }));
  }, []);

  const handleResumeWuduBreak = useCallback((fromStart: boolean) => {
    setSession((prev) => {
      if (!fromStart) {
        return {
          ...prev,
          playbackStatus: 'paused_at_checkpoint',
        };
      }
      const current = PRACTICE_CHECKPOINTS[prev.currentCheckpointIndex];
      const lap = current?.lapNumber ?? 1;
      const lapMidIdx = findCheckpointIndexById(`3b_tawaf_${lap}_mid`);
      return {
        ...prev,
        currentCheckpointIndex: lapMidIdx,
        playbackStatus: 'animating',
      };
    });
  }, []);

  const handleTapHilltopCounter = useCallback(() => {
    setSession((prev) => ({
      ...prev,
      hilltopTapCount: Math.min(3, prev.hilltopTapCount + 1),
    }));
  }, []);

  const handleResetHilltopCounter = useCallback(() => {
    setSession((prev) => ({
      ...prev,
      hilltopTapCount: 0,
    }));
  }, []);

  const handleToggleNiatBersyarat = useCallback(() => {
    setSession((prev) => ({
      ...prev,
      usedNiatBersyaratInPractice: !prev.usedNiatBersyaratInPractice,
    }));
  }, []);

  const handleRestartPractice = useCallback(() => {
    setSession((prev) => ({
      ...INITIAL_SESSION,
      speedMultiplier: prev.speedMultiplier,
    }));
  }, []);

  return (
    <div className="flex h-dvh w-full justify-center bg-bg text-fg">
      <div className="flex h-full w-full max-w-lg flex-col overflow-hidden border-x border-line/50 bg-bg">
        {/* Top 55% — Interactive Viewport (2D SVG Prototype in Phase 6A) */}
        <div className="relative flex h-[54%] min-h-[250px] shrink-0 flex-col">
          {/* Minimal Top Overlay Bar */}
          <header className="safe-top z-10 shrink-0 border-b border-line bg-surface/95 px-2.5 py-2 backdrop-blur-sm">
            <div className="flex items-center justify-between gap-1.5">
              <button
                type="button"
                onClick={() => navigate('/ritual')}
                aria-label={t('Exit practice mode', 'Keluar mod latihan')}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-line bg-bg px-2.5 text-xs font-bold text-fg transition-colors hover:border-accent"
              >
                <ArrowLeft aria-hidden="true" size={15} />
                {t('Exit', 'Keluar')}
              </button>

              <span className="inline-flex min-w-0 items-center gap-1 truncate rounded-full bg-surface-2 px-2.5 py-1 text-[10px] font-bold text-muted">
                <ShieldCheck aria-hidden="true" size={12} className="shrink-0 text-accent" />
                <span className="truncate">
                  {t('Practice · Live safe', 'Latihan · Data selamat')}
                </span>
              </span>

              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={handleToggleSpeed}
                  aria-label={t(
                    `Playback speed ${session.speedMultiplier}x`,
                    `Kelajuan main balik ${session.speedMultiplier}x`,
                  )}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-line bg-bg px-2 text-xs font-extrabold tabular-nums text-fg transition-colors hover:border-accent"
                >
                  <Gauge aria-hidden="true" size={13} className="text-accent" />
                  {session.speedMultiplier}x
                </button>
                <span
                  title={t(
                    '2D SVG floorplan mode (3D WebGL arrives in Phase 6B)',
                    'Mod pelan 2D SVG (3D WebGL akan ditambah pada Fasa 6B)',
                  )}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-accent/40 bg-accent-soft px-2 text-[11px] font-extrabold text-accent"
                >
                  <MapIcon aria-hidden="true" size={13} />
                  2D
                </span>
              </div>
            </div>

            {/* Stage Scrubber */}
            <nav
              aria-label={t('Practice stages', 'Tahap latihan')}
              className="mt-2 flex gap-1 overflow-x-auto pb-0.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {PRACTICE_STAGE_TABS.map((tab) => {
                const active = checkpoint.stageKey === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => handleJumpToCheckpointId(tab.firstCheckpointId)}
                    aria-current={active ? 'step' : undefined}
                    className={[
                      'shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors',
                      active
                        ? 'bg-accent text-accent-fg'
                        : 'bg-surface-2 text-muted hover:text-fg',
                    ].join(' ')}
                  >
                    {lang === 'ms' ? tab.labelMs : tab.label}
                  </button>
                );
              })}
            </nav>
          </header>

          {/* Animated Top-Down SVG Floorplan */}
          <div className="min-h-0 flex-1">
            <Practice2DFallback
              checkpoint={checkpoint}
              playbackStatus={session.playbackStatus}
              speedMultiplier={session.speedMultiplier}
              profile={settings.profile}
              theme={settings.theme}
              onSegmentComplete={handleSegmentComplete}
            />
          </div>
        </div>

        {/* Bottom 46% — Checkpoint Action & Recitation Sheet */}
        <div className="flex min-h-0 flex-1 flex-col">
          <CheckpointSheet
            checkpoint={checkpoint}
            session={session}
            profile={settings.profile}
            totalCheckpoints={PRACTICE_CHECKPOINTS.length}
            onContinue={handleContinue}
            onSkipAnimation={handleSkipAnimation}
            onSkipToLapSeven={handleJumpToCheckpointId}
            onStartWuduBreakDrill={handleStartWuduBreakDrill}
            onResumeWuduBreak={handleResumeWuduBreak}
            onTapHilltopCounter={handleTapHilltopCounter}
            onResetHilltopCounter={handleResetHilltopCounter}
            onToggleNiatBersyarat={handleToggleNiatBersyarat}
            onRestartPractice={handleRestartPractice}
          />
        </div>
      </div>
    </div>
  );
}
