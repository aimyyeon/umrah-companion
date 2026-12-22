import { Suspense, lazy, useCallback, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Box, Gauge, Map as MapIcon, ShieldCheck } from 'lucide-react';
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
import { TextSizeButton } from '../components/TextSizeButton';

const Practice3DScene = lazy(() => import('../components/practice/Practice3DScene'));

function detectWebGLSupport(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const ctx =
      canvas.getContext('webgl2') ||
      canvas.getContext('webgl') ||
      canvas.getContext('experimental-webgl');
    return Boolean(ctx);
  } catch {
    return false;
  }
}

function createInitialSession(webglSupported: boolean): PracticeSessionState {
  return {
    currentCheckpointIndex: 0,
    playbackStatus: 'animating',
    speedMultiplier: 1,
    viewMode: webglSupported ? '3d' : '2d',
    hilltopTapCount: 0,
    usedNiatBersyaratInPractice: false,
  };
}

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
  const webglSupported = useMemo(() => detectWebGLSupport(), []);
  const [session, setSession] = useState<PracticeSessionState>(() =>
    createInitialSession(webglSupported),
  );
  const [readingExpanded, setReadingExpanded] = useState(false);
  const [fallbackNotice, setFallbackNotice] = useState<string | null>(() =>
    webglSupported
      ? null
      : 'WebGL unavailable on this device — using lightweight 2D floorplan.',
  );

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

  const handleToggleViewMode = useCallback(() => {
    if (!webglSupported) return;
    setFallbackNotice(null);
    setSession((prev) => ({
      ...prev,
      viewMode: prev.viewMode === '3d' ? '2d' : '3d',
    }));
  }, [webglSupported]);

  const handleWebGLContextLost = useCallback(() => {
    setSession((prev) => ({
      ...prev,
      viewMode: '2d',
    }));
    setFallbackNotice(
      '3D graphics context paused by browser — switched to 2D floorplan.',
    );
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
      ...createInitialSession(webglSupported),
      speedMultiplier: prev.speedMultiplier,
      viewMode: prev.viewMode,
    }));
  }, [webglSupported]);

  const handleToggleReadingExpanded = useCallback(() => {
    setReadingExpanded((prev) => !prev);
  }, []);

  return (
    <div className="flex h-dvh w-full justify-center bg-bg text-fg">
      <div className="flex h-full w-full max-w-lg flex-col overflow-hidden border-x border-line/50 bg-bg">
        {/* Compact Top Bar + Stage Scrubber */}
        <header className="safe-top z-10 shrink-0 border-b border-line bg-surface/95 px-2.5 py-1.5 backdrop-blur-sm">
          <div className="flex items-center justify-between gap-1.5">
            <button
              type="button"
              onClick={() => navigate('/ritual')}
              aria-label={t('Exit practice mode', 'Keluar mod latihan')}
              className="inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-line bg-bg px-2 text-xs font-bold text-fg transition-colors hover:border-accent"
            >
              <ArrowLeft aria-hidden="true" size={14} />
              {t('Exit', 'Keluar')}
            </button>

            <span className="inline-flex min-w-0 items-center gap-1 truncate rounded-full bg-surface-2 px-2 py-0.5 text-[10px] font-bold text-muted">
              <ShieldCheck aria-hidden="true" size={11} className="shrink-0 text-accent" />
              <span className="truncate">
                {t('Practice · Live safe', 'Latihan · Data selamat')}
              </span>
            </span>

            <div className="flex shrink-0 items-center gap-1">
              <TextSizeButton compact />
              <button
                type="button"
                onClick={handleToggleSpeed}
                aria-label={t(
                  `Playback speed ${session.speedMultiplier}x`,
                  `Kelajuan main balik ${session.speedMultiplier}x`,
                )}
                className="inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-line bg-bg px-2 text-[11px] font-extrabold tabular-nums text-fg transition-colors hover:border-accent"
              >
                <Gauge aria-hidden="true" size={12} className="text-accent" />
                {session.speedMultiplier}x
              </button>
              <button
                type="button"
                onClick={handleToggleViewMode}
                disabled={!webglSupported}
                aria-label={
                  session.viewMode === '3d'
                    ? t('Switch to 2D battery-saver floorplan', 'Tukar ke pelan 2D jimat bateri')
                    : t('Switch to 3D interactive diorama', 'Tukar ke diorama 3D interaktif')
                }
                title={
                  session.viewMode === '3d'
                    ? t('Switch to 2D floorplan', 'Tukar ke pelan 2D')
                    : t('Switch to 3D view', 'Tukar ke paparan 3D')
                }
                className="inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-accent/40 bg-accent-soft px-2 text-[11px] font-extrabold text-accent transition-colors hover:bg-accent hover:text-accent-fg disabled:cursor-not-allowed disabled:opacity-50"
              >
                {session.viewMode === '3d' ? (
                  <>
                    <Box aria-hidden="true" size={12} />
                    3D
                  </>
                ) : (
                  <>
                    <MapIcon aria-hidden="true" size={12} />
                    2D
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Stage Scrubber */}
          <nav
            aria-label={t('Practice stages', 'Tahap latihan')}
            className="mt-1.5 flex gap-1 overflow-x-auto pb-0.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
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
                    'shrink-0 rounded-md px-2 py-0.5 text-[11px] font-bold transition-colors',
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

        {/* Non-blocking WebGL fallback notice */}
        {fallbackNotice && (
          <div className="z-10 flex shrink-0 items-center justify-between gap-2 border-b border-line bg-amber-500/15 px-3 py-1 text-[11px] font-medium text-fg">
            <span className="truncate">{fallbackNotice}</span>
            <button
              type="button"
              onClick={() => setFallbackNotice(null)}
              className="shrink-0 text-[10px] font-bold underline"
            >
              {t('Dismiss', 'Tutup')}
            </button>
          </div>
        )}

        {/* Interactive Viewport (3D Diorama or 2D SVG Fallback) — compact so Dua & Guidance have generous reading room */}
        <div
          className={[
            'relative shrink-0 transition-[height,min-height,max-height] duration-200',
            readingExpanded
              ? 'h-[15%] min-h-[96px] max-h-[130px]'
              : 'h-[30%] min-h-[155px] max-h-[250px]',
          ].join(' ')}
        >
          {session.viewMode === '3d' && webglSupported ? (
            <Suspense
              fallback={
                <Practice2DFallback
                  checkpoint={checkpoint}
                  playbackStatus={session.playbackStatus}
                  speedMultiplier={session.speedMultiplier}
                  profile={settings.profile}
                  theme={settings.theme}
                  onSegmentComplete={handleSegmentComplete}
                />
              }
            >
              <Practice3DScene
                checkpoint={checkpoint}
                playbackStatus={session.playbackStatus}
                speedMultiplier={session.speedMultiplier}
                profile={settings.profile}
                theme={settings.theme}
                onSegmentComplete={handleSegmentComplete}
                onWebGLContextLost={handleWebGLContextLost}
              />
            </Suspense>
          ) : (
            <Practice2DFallback
              checkpoint={checkpoint}
              playbackStatus={session.playbackStatus}
              speedMultiplier={session.speedMultiplier}
              profile={settings.profile}
              theme={settings.theme}
              onSegmentComplete={handleSegmentComplete}
            />
          )}
        </div>

        {/* Expanded Bottom Sheet — Checkpoint Action & Recitation Sheet */}
        <div className="flex min-h-0 flex-1 flex-col">
          <CheckpointSheet
            checkpoint={checkpoint}
            session={session}
            profile={settings.profile}
            totalCheckpoints={PRACTICE_CHECKPOINTS.length}
            readingExpanded={readingExpanded}
            onToggleReadingExpanded={handleToggleReadingExpanded}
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
