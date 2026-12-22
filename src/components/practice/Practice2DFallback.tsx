import { useEffect, useMemo, useRef, useState } from 'react';
import type { Profile, Theme } from '../../context/SettingsContext';
import { useT } from '../../lib/i18n';
import type {
  PracticeCheckpoint,
  PracticeSessionState,
  PracticeSplineId,
} from '../../types/practice';

interface Point2D {
  x: number;
  y: number;
  angleDeg: number;
}

export interface Practice2DFallbackProps {
  checkpoint: PracticeCheckpoint;
  playbackStatus: PracticeSessionState['playbackStatus'];
  speedMultiplier: 1 | 2;
  profile: Profile;
  theme: Theme;
  onSegmentComplete: () => void;
}

/**
 * Evaluates a point + forward heading angle (in degrees) along the 2D SVG
 * floorplan splines (`viewBox="0 0 420 260"`).
 *
 * Coordinate landmarks:
 * - Kaaba center: (155, 130), half-size 22 (133..177, 108..152)
 * - Hajar Aswad (SE corner): (177, 152), green start line extends SE
 * - Rukun Yamani (SW corner): (133, 152)
 * - Hijr Ismail (North semi-circle): center (155, 106), radius 24 -> outer edge y ~ 82
 * - Tawaf orbit ellipse: center (155, 126), rx = 68, ry = 66 (strictly outside Hijr Ismail!)
 * - Anti-clockwise in SVG screen coords (y-down): angle DECREASES from +45deg (Hajar Aswad SE)
 *   -> 0deg (East/Door) -> -90deg (North, outside Hijr Ismail) -> -180deg (West)
 *   -> -225deg (SW / Rukun Yamani, t = 0.75) -> -315deg (+45deg, Hajar Aswad, t = 1.0).
 * - Maqam Ibrahim: (206, 130)
 * - Zamzam marker: (234, 154)
 * - Mas'a corridor: Safa (344, 218) <-> Marwa (344, 42)
 *   - Outbound lane (Safa -> Marwa): x = 330
 *   - Return lane (Marwa -> Safa): x = 358
 *   - Green light zone (Milain al-Akhdarain): y in [104, 156] (t in [0.35, 0.65])
 */
function sampleSplinePoint(splineId: PracticeSplineId, rawT: number): Point2D {
  const t = Math.max(0, Math.min(1, rawT));

  switch (splineId) {
    case 'miqat_to_haram': {
      // Piecewise path matching 3D:
      // t=0.00..0.16: Miqat outside Mecca (24, 240)
      // t=0.16..0.58: Bus highway across Tanah Haram border (54, 224) -> Haram outer plaza (86, 206)
      // t=0.58..0.74: Grand Haram Entrance Archway (102, 194) — far from Kaaba!
      // t=0.74..1.00: Walk across Mataf -> Hajar Aswad line (203, 173)
      const pts: [number, number][] = [
        [20, 242], // 0.00 Miqat
        [36, 234], // 0.16 Miqat bus stop
        [58, 222], // 0.38 Tanah Haram border
        [84, 208], // 0.58 Haram outer bus drop-off
        [104, 194], // 0.74 Haram entrance (First Sight — far from Kaaba!)
        [156, 186], // 0.87 Crossing Mataf
        [203, 173], // 1.00 Hajar Aswad start line
      ];
      const stops = [0, 0.16, 0.38, 0.58, 0.74, 0.87, 1.0];
      let idx = 0;
      for (let i = 0; i < stops.length - 1; i += 1) {
        if (t >= stops[i]!) idx = i;
      }
      const span = stops[idx + 1]! - stops[idx]!;
      const local = span > 0 ? (t - stops[idx]!) / span : 0;
      const [x0, y0] = pts[idx]!;
      const [x1, y1] = pts[idx + 1]!;
      const x = x0 + (x1 - x0) * local;
      const y = y0 + (y1 - y0) * local;
      const angleDeg = (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI;
      return { x, y, angleDeg };
    }

    case 'tawaf_orbit':
    case 'wada_orbit': {
      const cx = 155;
      const cy = 126;
      const rx = splineId === 'wada_orbit' ? 76 : 68;
      const ry = splineId === 'wada_orbit' ? 72 : 66;
      // Start at +45 deg (SE / Hajar Aswad) and sweep -360 deg (anti-clockwise in screen coords)
      const startRad = (45 * Math.PI) / 180;
      const theta = startRad - t * Math.PI * 2;
      const x = cx + rx * Math.cos(theta);
      const y = cy + ry * Math.sin(theta);
      // Tangent vector d/dt (theta decreasing): dx = rx * sin(theta), dy = -ry * cos(theta)
      const dx = rx * Math.sin(theta);
      const dy = -ry * Math.cos(theta);
      const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
      return { x, y, angleDeg };
    }

    case 'haram_to_sai': {
      // Hajar Aswad line (203, 173) -> Behind Maqam (222, 130) -> Zamzam (248, 160) -> Safa (344, 218)
      const pts: [number, number][] = [
        [203, 173],
        [222, 130],
        [248, 162],
        [300, 198],
        [344, 218],
      ];
      const scaled = t * (pts.length - 1);
      const idx = Math.min(pts.length - 2, Math.floor(scaled));
      const local = scaled - idx;
      const [x0, y0] = pts[idx]!;
      const [x1, y1] = pts[idx + 1]!;
      const x = x0 + (x1 - x0) * local;
      const y = y0 + (y1 - y0) * local;
      const angleDeg = (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI;
      return { x, y, angleDeg };
    }

    case 'sai_outbound': {
      // Safa (344, 218) -> outbound lane x=330 -> Marwa (344, 42)
      const y = 218 - t * (218 - 42);
      const laneBlend = Math.sin(t * Math.PI);
      const x = 344 - 14 * Math.min(1, laneBlend * 2.5);
      return { x, y, angleDeg: -90 };
    }

    case 'sai_return': {
      // Marwa (344, 42) -> return lane x=358 -> Safa (344, 218)
      const y = 42 + t * (218 - 42);
      const laneBlend = Math.sin(t * Math.PI);
      const x = 344 + 14 * Math.min(1, laneBlend * 2.5);
      return { x, y, angleDeg: 90 };
    }
  }
}

export function Practice2DFallback({
  checkpoint,
  playbackStatus,
  speedMultiplier,
  profile,
  theme,
  onSegmentComplete,
}: Practice2DFallbackProps) {
  const { t } = useT();
  const { cameraSegment } = checkpoint;
  const [progressT, setProgressT] = useState(cameraSegment.startT);
  const completedRef = useRef(false);
  const onCompleteRef = useRef(onSegmentComplete);
  onCompleteRef.current = onSegmentComplete;

  // Reset t when checkpoint changes
  useEffect(() => {
    completedRef.current = false;
    setProgressT(
      playbackStatus === 'paused_at_checkpoint' || playbackStatus === 'completed'
        ? cameraSegment.endT
        : cameraSegment.startT,
    );
  }, [checkpoint.id, cameraSegment.startT, cameraSegment.endT]);

  // Snap to endT if user skips animation or enters paused/completed state
  useEffect(() => {
    if (playbackStatus === 'paused_at_checkpoint' || playbackStatus === 'completed') {
      setProgressT(cameraSegment.endT);
    }
  }, [playbackStatus, cameraSegment.endT]);

  // Deterministic frame-rate-independent delta animation
  useEffect(() => {
    if (playbackStatus !== 'animating') return;

    const { startT, endT, durationMs, greenLightRange } = cameraSegment;
    const distance = Math.abs(endT - startT);
    if (distance < 0.0001 || durationMs <= 0) {
      setProgressT(endT);
      if (!completedRef.current) {
        completedRef.current = true;
        onCompleteRef.current();
      }
      return;
    }

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      setProgressT(endT);
      if (!completedRef.current) {
        completedRef.current = true;
        onCompleteRef.current();
      }
      return;
    }

    let rafId = 0;
    let lastTime = performance.now();
    let currentT = startT;
    const direction = endT >= startT ? 1 : -1;
    const baseRatePerMs = distance / durationMs;

    const step = (now: number) => {
      const dt = Math.min(64, now - lastTime);
      lastTime = now;

      // Male profile speeds up strictly inside the Green Light zone (Milain al-Akhdarain);
      // Female profile maintains calm walking speed throughout.
      const inGreenZone =
        greenLightRange !== undefined &&
        currentT >= greenLightRange[0] &&
        currentT <= greenLightRange[1];
      const paceFactor = inGreenZone && profile === 'male' ? 1.65 : 1;

      currentT += direction * baseRatePerMs * dt * speedMultiplier * paceFactor;

      const reachedEnd = direction > 0 ? currentT >= endT : currentT <= endT;
      if (reachedEnd) {
        currentT = endT;
        setProgressT(endT);
        if (!completedRef.current) {
          completedRef.current = true;
          onCompleteRef.current();
        }
        return;
      }

      setProgressT(currentT);
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [checkpoint.id, playbackStatus, speedMultiplier, profile, cameraSegment]);

  const marker = useMemo(
    () => sampleSplinePoint(cameraSegment.splineId, progressT),
    [cameraSegment.splineId, progressT],
  );

  const inGreenLights =
    cameraSegment.greenLightRange !== undefined &&
    progressT >= cameraSegment.greenLightRange[0] &&
    progressT <= cameraSegment.greenLightRange[1];

  const isNight = theme === 'night';
  const palette = isNight
    ? {
        bg: '#050505',
        floor: '#141414',
        ring: '#262626',
        corridor: '#181818',
        label: '#A3A3A3',
        labelStrong: '#EAEAEA',
        kaaba: '#1A1A1A',
        kaabaStroke: '#D4A017',
        syazarwan: '#3A3A3A',
        hijrWall: '#525252',
        hijrTint: 'rgba(239, 68, 68, 0.22)',
        hijrText: '#FCA5A5',
        pathBase: '#333333',
        pathActive: '#10B981',
        yamaniArc: '#D4A017',
        greenLine: '#10B981',
        mound: '#262626',
        moundStroke: '#525252',
      }
    : {
        bg: '#FAF9F6',
        floor: '#F3F1EC',
        ring: '#E4E0D8',
        corridor: '#EFECE6',
        label: '#6B665F',
        labelStrong: '#1C1917',
        kaaba: '#1A1A1A',
        kaabaStroke: '#D4A017',
        syazarwan: '#D6D1C7',
        hijrWall: '#B8B2A6',
        hijrTint: 'rgba(220, 38, 38, 0.14)',
        hijrText: '#B91C1C',
        pathBase: '#D6D1C7',
        pathActive: '#2E7D32',
        yamaniArc: '#D97706',
        greenLine: '#2E7D32',
        mound: '#E7E3DB',
        moundStroke: '#C9C3B8',
      };

  const isTawafScene =
    checkpoint.scene === 'tawaf' || checkpoint.scene === 'tawaf_wada';
  const isSaiScene =
    checkpoint.scene === 'sai' || checkpoint.scene === 'tahallul';

  let statusChipText = t('Ready at checkpoint', 'Sedia di hentian');
  if (playbackStatus === 'wudu_break_drill') {
    statusChipText = t('Paused · Wudu Break Drill', 'Dijeda · Latihan Batal Wuduk');
  } else if (playbackStatus === 'completed') {
    statusChipText = t('Walkthrough complete', 'Latihan selesai');
  } else if (inGreenLights) {
    statusChipText =
      profile === 'male'
        ? t('Green Lights · Brisk Jog (Male)', 'Lampu Hijau · Berlari Anak (Lelaki)')
        : t('Green Lights · Normal Walk (Female)', 'Lampu Hijau · Jalan Biasa (Wanita)');
  } else if (playbackStatus === 'animating') {
    statusChipText = isTawafScene
      ? t('Anti-clockwise · Kaaba on left', 'Lawan jam · Kaabah di kiri')
      : isSaiScene
        ? t("Walking Mas'a corridor…", "Berjalan di laluan Mas'a…")
        : t('Moving to next checkpoint…', 'Bergerak ke hentian seterusnya…');
  }

  return (
    <div
      className="relative flex h-full w-full items-center justify-center overflow-hidden select-none"
      style={{ backgroundColor: palette.bg }}
    >
      <svg
        viewBox="0 0 420 260"
        className="h-full w-full max-h-full max-w-full"
        role="img"
        aria-label={t(
          'Top-down floorplan of Masjid al-Haram showing the Kaaba, Hijr Ismail, Hajar Aswad line, Maqam Ibrahim, and Safa-Marwa corridor.',
          'Pelan lantai atas Masjidil Haram menunjukkan Kaabah, Hijr Ismail, garisan Hajar Aswad, Maqam Ibrahim dan laluan Safa-Marwa.',
        )}
      >
        <defs>
          <filter id="practice-glow" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="2.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Background */}
        <rect x="0" y="0" width="420" height="260" fill={palette.bg} />

        {/* Mataf Marble Floor */}
        <circle cx="155" cy="130" r="112" fill={palette.floor} stroke={palette.ring} strokeWidth="1.5" />
        <circle cx="155" cy="130" r="90" fill="none" stroke={palette.ring} strokeWidth="0.9" strokeDasharray="3 4" />
        <circle cx="155" cy="130" r="56" fill="none" stroke={palette.ring} strokeWidth="0.9" strokeDasharray="3 4" />

        {/* Miqat highway outside Mecca -> Tanah Haram border -> Haram Entrance -> Mataf */}
        <path
          d="M 20 242 L 84 208 L 104 194 L 156 186 L 203 173"
          fill="none"
          stroke={checkpoint.scene === 'miqat' || checkpoint.scene === 'haram_entry' ? palette.pathActive : palette.pathBase}
          strokeWidth={checkpoint.scene === 'miqat' || checkpoint.scene === 'haram_entry' ? 2.5 : 1.5}
          strokeDasharray="4 4"
        />
        {/* Tanah Haram border tick */}
        <line x1="52" y1="214" x2="64" y2="230" stroke="#10B981" strokeWidth="2" />
        <text x="56" y="210" textAnchor="middle" fontSize="5.5" fontWeight="700" fill="#10B981">
          HARAM BORDER
        </text>
        {/* Haram Outer Entrance Arch marker */}
        <rect x="97" y="187" width="14" height="14" rx="3" fill={palette.mound} stroke="#D4A017" strokeWidth="1.2" />
        <text x="104" y="182" textAnchor="middle" fontSize="5.5" fontWeight="700" fill={palette.labelStrong}>
          ENTRANCE
        </text>
        {/* Miqat station (clearly outside Mecca) */}
        <g transform="translate(22, 242)">
          <rect x="-19" y="-9" width="38" height="18" rx="5" fill={palette.mound} stroke="#D4A017" strokeWidth="1.2" />
          <text x="0" y="3" textAnchor="middle" fontSize="7" fontWeight="800" fill={palette.labelStrong}>
            MIQAT
          </text>
        </g>

        {/* Anti-clockwise Tawaf path ring (strictly outside Hijr Ismail!) */}
        <ellipse
          cx="155"
          cy="126"
          rx="68"
          ry="66"
          fill="none"
          stroke={isTawafScene ? palette.pathActive : palette.pathBase}
          strokeWidth={isTawafScene ? 2.5 : 1.5}
          strokeDasharray="6 4"
          opacity={isTawafScene ? 0.9 : 0.6}
        />

        {/* Highlighted Rukun Yamani -> Hajar Aswad Sunnah dua arc (bottom segment of ellipse) */}
        <path
          d="M 107 173 A 68 66 0 0 0 203 173"
          fill="none"
          stroke={palette.yamaniArc}
          strokeWidth={isTawafScene ? 3.2 : 1.8}
          strokeLinecap="round"
          opacity={isTawafScene ? 0.95 : 0.55}
        />

        {/* Anti-clockwise direction arrows on the Tawaf ring */}
        <path
          d="M 159 56 L 151 60 L 159 64"
          fill="none"
          stroke={isTawafScene ? palette.pathActive : palette.label}
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M 226 129 L 223 121 L 220 129"
          fill="none"
          stroke={isTawafScene ? palette.pathActive : palette.label}
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Hijr Ismail (Hatim) — North semi-circle with translucent "Keep Outside" floor tint */}
        <path
          d="M 133 108 A 23 23 0 0 1 177 108 Z"
          fill={palette.hijrTint}
        />
        <path
          d="M 133 108 A 23 23 0 0 1 177 108"
          fill="none"
          stroke={palette.hijrWall}
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <text x="155" y="99" textAnchor="middle" fontSize="6.5" fontWeight="700" fill={palette.hijrText}>
          HIJR ISMAIL
        </text>
        <text x="155" y="106" textAnchor="middle" fontSize="5.5" fontWeight="600" fill={palette.hijrText}>
          (Keep Outside)
        </text>

        {/* Hajar Aswad Emerald Green Start Line (SE corner extending outward) */}
        <line
          x1="177"
          y1="152"
          x2="230"
          y2="196"
          stroke={palette.greenLine}
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <text x="233" y="205" textAnchor="start" fontSize="7" fontWeight="700" fill={palette.greenLine}>
          Hajar Aswad Line
        </text>

        {/* Syazarwan base plinth around Kaaba */}
        <rect
          x="130"
          y="105"
          width="50"
          height="50"
          rx="4"
          fill="none"
          stroke={palette.syazarwan}
          strokeWidth="2.5"
        />

        {/* Kaaba Cube + Mustard-Gold Kiswah accent + Gold Door */}
        <rect
          x="133"
          y="108"
          width="44"
          height="44"
          rx="2.5"
          fill={palette.kaaba}
          stroke={palette.kaabaStroke}
          strokeWidth="2.2"
        />
        {/* Gold Kaaba Door (East face) */}
        <rect x="174.5" y="124" width="3.5" height="12" rx="1" fill="#E0AC2B" />
        {/* Hajar Aswad stone corner dot (SE) */}
        <circle cx="177" cy="152" r="3.4" fill="#111111" stroke="#E5E7EB" strokeWidth="1.2" />
        {/* Rukun Yamani corner dot (SW) */}
        <circle cx="133" cy="152" r="2.6" fill="#D4A017" />
        <text x="155" y="133" textAnchor="middle" fontSize="8" fontWeight="800" fill="#F5E6C4" letterSpacing="0.8">
          KAABA
        </text>
        <text x="128" y="164" textAnchor="end" fontSize="6.5" fontWeight="700" fill={palette.yamaniArc}>
          Rukun Yamani
        </text>

        {/* Maqam Ibrahim (Gold miniature dome off the East/Door side) */}
        <g transform="translate(206, 130)">
          <circle
            cx="0"
            cy="0"
            r="7.5"
            fill={checkpoint.scene === 'maqam_ibrahim' ? '#D4A017' : '#B48811'}
            stroke="#FDE68A"
            strokeWidth="1.4"
          />
          <circle cx="0" cy="0" r="2.5" fill="#FEF3C7" />
          <text x="0" y="-11" textAnchor="middle" fontSize="6.5" fontWeight="700" fill={palette.labelStrong}>
            Maqam
          </text>
        </g>

        {/* Zamzam marker */}
        <g transform="translate(248, 162)">
          <circle
            cx="0"
            cy="0"
            r="6.5"
            fill={checkpoint.scene === 'zamzam' ? '#0EA5E9' : '#0284C7'}
            opacity={checkpoint.scene === 'zamzam' ? 1 : 0.75}
          />
          <text x="0" y="14" textAnchor="middle" fontSize="6.5" fontWeight="700" fill={palette.label}>
            Zamzam
          </text>
        </g>

        {/* Path from Haram -> Mas'a (Safa) */}
        <path
          d="M 222 130 L 248 162 L 300 198 L 344 218"
          fill="none"
          stroke={checkpoint.scene === 'maqam_ibrahim' || checkpoint.scene === 'zamzam' ? palette.pathActive : palette.pathBase}
          strokeWidth="1.6"
          strokeDasharray="4 4"
        />

        {/* Mas'a (Sa'ie Two-Lane Corridor) */}
        <g>
          <rect
            x="312"
            y="26"
            width="64"
            height="208"
            rx="16"
            fill={palette.corridor}
            stroke={isSaiScene ? palette.pathActive : palette.ring}
            strokeWidth={isSaiScene ? 2 : 1.3}
          />

          {/* Center divider between outbound (Safa->Marwa) and return (Marwa->Safa) */}
          <line
            x1="344"
            y1="58"
            x2="344"
            y2="202"
            stroke={palette.ring}
            strokeWidth="1"
            strokeDasharray="3 3"
          />

          {/* Green Light Zone (Milain al-Akhdarain) — y in [104, 156] */}
          <rect
            x="314"
            y="104"
            width="60"
            height="52"
            fill="#10B981"
            opacity={inGreenLights ? 0.28 : 0.14}
          />
          <line
            x1="313"
            y1="104"
            x2="375"
            y2="104"
            stroke="#10B981"
            strokeWidth="3"
            filter="url(#practice-glow)"
          />
          <line
            x1="313"
            y1="156"
            x2="375"
            y2="156"
            stroke="#10B981"
            strokeWidth="3"
            filter="url(#practice-glow)"
          />
          <text x="344" y="133" textAnchor="middle" fontSize="6.5" fontWeight="800" fill="#10B981">
            GREEN LIGHTS
          </text>

          {/* Marwa Mound (Top) */}
          <rect
            x="319"
            y="30"
            width="50"
            height="24"
            rx="8"
            fill={checkpoint.scene === 'tahallul' ? '#D4A017' : palette.mound}
            stroke={checkpoint.scene === 'tahallul' ? '#FDE68A' : palette.moundStroke}
            strokeWidth="1.2"
          />
          <text
            x="344"
            y="45"
            textAnchor="middle"
            fontSize="8"
            fontWeight="800"
            fill={checkpoint.scene === 'tahallul' ? '#111111' : palette.labelStrong}
          >
            MARWA
          </text>

          {/* Safa Mound (Bottom) */}
          <rect
            x="319"
            y="206"
            width="50"
            height="24"
            rx="8"
            fill={palette.mound}
            stroke={palette.moundStroke}
            strokeWidth="1.2"
          />
          <text x="344" y="221" textAnchor="middle" fontSize="8" fontWeight="800" fill={palette.labelStrong}>
            SAFA
          </text>

          {/* Lane direction hints */}
          <text x="328" y="88" textAnchor="middle" fontSize="9" fill={palette.label}>
            ↑
          </text>
          <text x="360" y="182" textAnchor="middle" fontSize="9" fill={palette.label}>
            ↓
          </text>
        </g>

        {/* Animated Pilgrim Position Marker */}
        <g transform={`translate(${marker.x.toFixed(1)}, ${marker.y.toFixed(1)})`}>
          {/* Outer pulse ring */}
          <circle
            cx="0"
            cy="0"
            r={playbackStatus === 'wudu_break_drill' ? 13 : 11}
            fill={
              playbackStatus === 'wudu_break_drill'
                ? '#F59E0B'
                : inGreenLights
                  ? '#10B981'
                  : '#D4A017'
            }
            opacity="0.28"
          />
          {/* Core dot */}
          <circle
            cx="0"
            cy="0"
            r="6.5"
            fill={
              playbackStatus === 'wudu_break_drill'
                ? '#F59E0B'
                : inGreenLights
                  ? '#10B981'
                  : palette.pathActive
            }
            stroke="#FFFFFF"
            strokeWidth="2"
          />
          {/* Forward heading chevron */}
          <g transform={`rotate(${marker.angleDeg.toFixed(1)})`}>
            <path d="M 3.5 -2.5 L 9.5 0 L 3.5 2.5 Z" fill="#FFFFFF" />
          </g>
        </g>
      </svg>

      {/* Bottom-left live status chip */}
      <div className="pointer-events-none absolute bottom-2 left-2.5 flex items-center gap-1.5 rounded-full border border-line bg-surface/90 px-2.5 py-1 text-[11px] font-semibold text-fg backdrop-blur-sm">
        <span
          className={[
            'h-2 w-2 rounded-full',
            playbackStatus === 'wudu_break_drill'
              ? 'bg-amber-500'
              : inGreenLights
                ? 'bg-emerald-500'
                : playbackStatus === 'animating'
                  ? 'animate-pulse bg-accent'
                  : 'bg-accent',
          ].join(' ')}
        />
        <span>{statusChipText}</span>
        {checkpoint.lapNumber && (
          <span className="ml-0.5 rounded bg-surface-2 px-1.5 py-0.5 text-[10px] font-bold text-accent">
            {checkpoint.scene === 'tawaf'
              ? t(`Round ${checkpoint.lapNumber}/7`, `Pusingan ${checkpoint.lapNumber}/7`)
              : t(`Lap ${checkpoint.lapNumber}/7`, `Pusingan ${checkpoint.lapNumber}/7`)}
          </span>
        )}
      </div>
    </div>
  );
}

export default Practice2DFallback;
