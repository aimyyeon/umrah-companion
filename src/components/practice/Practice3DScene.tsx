import { useCallback, useEffect, useMemo, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import type { Profile, Theme } from '../../context/SettingsContext';
import { useT } from '../../lib/i18n';
import type { PracticeCheckpoint, PracticeSessionState } from '../../types/practice';
import { PracticeCameraRig, buildPracticeSplines } from './PracticeCameraRig';

export interface Practice3DSceneProps {
  checkpoint: PracticeCheckpoint;
  playbackStatus: PracticeSessionState['playbackStatus'];
  speedMultiplier: 1 | 2;
  profile: Profile;
  theme: Theme;
  onSegmentComplete: () => void;
  onWebGLContextLost: () => void;
}

function LandmarkLabel({
  position,
  label,
  tone = 'default',
}: {
  position: [number, number, number];
  label: string;
  tone?: 'default' | 'emerald' | 'gold' | 'danger';
}) {
  const toneClass =
    tone === 'emerald'
      ? 'border-emerald-500/50 bg-emerald-950/85 text-emerald-200'
      : tone === 'gold'
        ? 'border-amber-500/50 bg-stone-900/85 text-amber-200'
        : tone === 'danger'
          ? 'border-red-500/50 bg-red-950/85 text-red-200'
          : 'border-line bg-surface/90 text-fg';

  return (
    <Html position={position} center distanceFactor={14} zIndexRange={[10, 0]}>
      <span
        className={`pointer-events-none whitespace-nowrap rounded-full border px-2 py-0.5 text-[10px] font-bold shadow-sm backdrop-blur-sm ${toneClass}`}
      >
        {label}
      </span>
    </Html>
  );
}

function ProceduralHaramDiorama({
  checkpoint,
  isNight,
}: {
  checkpoint: PracticeCheckpoint;
  isNight: boolean;
}) {
  const { t } = useT();
  const splines = useMemo(() => buildPracticeSplines(), []);

  // Build procedural tube geometries for active path ribbons & Rukun Yamani arc
  const { tawafTube, yamaniTube, saiOutTube, saiRetTube } = useMemo(() => {
    const tawaf = new THREE.TubeGeometry(splines.tawaf_orbit, 96, 0.055, 6, false);

    // Rukun Yamani -> Hajar Aswad arc (t in [0.72, 1.0])
    const yamaniPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 20; i += 1) {
      const tFrac = 0.72 + (i / 20) * 0.28;
      const p = splines.tawaf_orbit.getPointAt(tFrac);
      yamaniPts.push(new THREE.Vector3(p.x, 0.06, p.z));
    }
    const yamani = new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(yamaniPts),
      28,
      0.08,
      6,
      false,
    );

    const lowerPath = (curve: THREE.CatmullRomCurve3) => {
      const pts = curve.getPoints(32).map((p) => new THREE.Vector3(p.x, 0.06, p.z));
      return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.05, 6, false);
    };

    return {
      tawafTube: tawaf,
      yamaniTube: yamani,
      saiOutTube: lowerPath(splines.sai_outbound),
      saiRetTube: lowerPath(splines.sai_return),
    };
  }, [splines]);

  // Clean up procedural geometries on unmount
  useEffect(() => {
    return () => {
      tawafTube.dispose();
      yamaniTube.dispose();
      saiOutTube.dispose();
      saiRetTube.dispose();
    };
  }, [tawafTube, yamaniTube, saiOutTube, saiRetTube]);

  const colors = isNight
    ? {
        sky: '#050505',
        marble: '#141414',
        marbleRing: '#262626',
        corridor: '#171717',
        syazarwan: '#2D2D2D',
        hijrWall: '#3F3F46',
        mound: '#262626',
        arch: '#27272A',
        pathIdle: '#2F3632',
        pathActive: '#10B981',
      }
    : {
        sky: '#FAF9F6',
        marble: '#F3F1EC',
        marbleRing: '#E2DDD4',
        corridor: '#EEEAE2',
        syazarwan: '#E5E2DC',
        hijrWall: '#DDD8CE',
        mound: '#E6E1D7',
        arch: '#E4DFD5',
        pathIdle: '#C9C4BA',
        pathActive: '#2E7D32',
      };

  const isTawaf = checkpoint.scene === 'tawaf' || checkpoint.scene === 'tawaf_wada';
  const isSai = checkpoint.scene === 'sai' || checkpoint.scene === 'tahallul';

  return (
    <group>
      {/* Sky / Background & soft atmospheric fog */}
      <color attach="background" args={[colors.sky]} />
      <fog attach="fog" args={[colors.sky, 28, 62]} />

      {/* Lighting — calm Sunlight or gentle OLED Night */}
      <ambientLight intensity={isNight ? 0.55 : 0.9} />
      <directionalLight
        position={[14, 22, 12]}
        intensity={isNight ? 0.85 : 1.15}
        color={isNight ? '#E2E8F0' : '#FFFDF7'}
      />
      <directionalLight
        position={[-12, 10, -10]}
        intensity={isNight ? 0.35 : 0.4}
        color={isNight ? '#34D399' : '#FDE68A'}
      />

      {/* Ground Plane */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[4, -0.02, 0]}>
        <planeGeometry args={[90, 90]} />
        <meshStandardMaterial color={colors.sky} roughness={0.95} />
      </mesh>

      {/* Mataf Circular Marble Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <circleGeometry args={[12.5, 64]} />
        <meshStandardMaterial color={colors.marble} roughness={0.82} />
      </mesh>

      {/* Subtle Radial Marble Guide Rings */}
      {[5.0, 7.6, 10.2].map((radius) => (
        <mesh key={radius} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, 0]}>
          <ringGeometry args={[radius - 0.04, radius + 0.04, 64]} />
          <meshBasicMaterial color={colors.marbleRing} />
        </mesh>
      ))}

      {/* ================= KAABA ================= */}
      <group position={[0, 0, 0]}>
        {/* Syazarwan base plinth */}
        <mesh position={[0, 0.1, 0]}>
          <boxGeometry args={[3.9, 0.2, 3.9]} />
          <meshStandardMaterial color={colors.syazarwan} roughness={0.7} />
        </mesh>

        {/* Kaaba Main Cube (matte charcoal) */}
        <mesh position={[0, 2.2, 0]}>
          <boxGeometry args={[3.4, 4.0, 3.4]} />
          <meshStandardMaterial color="#1A1A1A" roughness={0.85} metalness={0.08} />
        </mesh>

        {/* Raised Mustard-Gold Kiswah Belt (Hizam) */}
        <mesh position={[0, 3.15, 0]}>
          <boxGeometry args={[3.48, 0.42, 3.48]} />
          <meshStandardMaterial
            color="#D4A017"
            emissive="#D4A017"
            emissiveIntensity={isNight ? 0.32 : 0.08}
            roughness={0.38}
            metalness={0.55}
          />
        </mesh>

        {/* Gold Kaaba Door (East +X face) */}
        <mesh position={[1.72, 1.85, 0.55]}>
          <boxGeometry args={[0.08, 1.75, 0.9]} />
          <meshStandardMaterial
            color="#E0AC2B"
            emissive="#D4A017"
            emissiveIntensity={isNight ? 0.25 : 0.05}
            roughness={0.32}
            metalness={0.65}
          />
        </mesh>

        {/* Hajar Aswad Corner Indicator (SE: +X, +Z) */}
        <group position={[1.72, 1.35, 1.72]}>
          <mesh>
            <sphereGeometry args={[0.22, 16, 16]} />
            <meshStandardMaterial color="#0A0A0A" roughness={0.25} metalness={0.3} />
          </mesh>
          <mesh rotation={[0, Math.PI / 4, 0]}>
            <torusGeometry args={[0.25, 0.045, 10, 24]} />
            <meshStandardMaterial color="#E5E7EB" roughness={0.2} metalness={0.8} />
          </mesh>
        </group>

        {/* Rukun Yamani Corner Indicator (SW: -X, +Z) */}
        <mesh position={[-1.72, 1.35, 1.72]}>
          <sphereGeometry args={[0.16, 12, 12]} />
          <meshStandardMaterial
            color="#D4A017"
            emissive="#D4A017"
            emissiveIntensity={isNight ? 0.35 : 0.1}
          />
        </mesh>

        <LandmarkLabel position={[0, 4.75, 0]} label={t('Kaaba', 'Kaabah')} tone="gold" />
      </group>

      {/* Hajar Aswad Emerald Green Start Line extending straight SE on the floor */}
      <mesh position={[5.05, 0.02, 5.05]} rotation={[-Math.PI / 2, 0, -Math.PI / 4]}>
        <planeGeometry args={[8.4, 0.26]} />
        <meshStandardMaterial
          color="#2E7D32"
          emissive="#10B981"
          emissiveIntensity={isNight ? 0.65 : 0.2}
        />
      </mesh>
      <LandmarkLabel
        position={[6.8, 0.55, 6.8]}
        label={t('Hajar Aswad Line', 'Garisan Hajar Aswad')}
        tone="emerald"
      />
      <LandmarkLabel
        position={[-4.5, 0.55, 4.6]}
        label="Rukun Yamani"
        tone="gold"
      />

      {/* ================= HIJR ISMAIL (HATIM) ================= */}
      {/* North (-Z) semi-circular low marble wall + translucent "Keep Outside" floor tint */}
      <group position={[0, 0, -1.7]}>
        {/* Semi-circular marble wall (curved toward -Z) */}
        <mesh position={[0, 0.55, 0]} rotation={[Math.PI / 2, 0, Math.PI]}>
          <torusGeometry args={[2.0, 0.22, 12, 36, Math.PI]} />
          <meshStandardMaterial color={colors.hijrWall} roughness={0.65} />
        </mesh>
        {/* Translucent red/amber "Keep Outside" interior floor tint */}
        <mesh position={[0, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[1.92, 32, 0, Math.PI]} />
          <meshBasicMaterial
            color={isNight ? '#EF4444' : '#DC2626'}
            transparent
            opacity={isNight ? 0.28 : 0.18}
          />
        </mesh>
        <LandmarkLabel
          position={[0, 1.35, -1.3]}
          label={t('Hijr Ismail · Keep Outside', 'Hijr Ismail · Di Luar')}
          tone="danger"
        />
      </group>

      {/* ================= MAQAM IBRAHIM ================= */}
      <group position={[4.3, 0, 0.4]}>
        {/* Marble pedestal */}
        <mesh position={[0, 0.25, 0]}>
          <cylinderGeometry args={[0.65, 0.78, 0.5, 24]} />
          <meshStandardMaterial color={colors.syazarwan} roughness={0.6} />
        </mesh>
        {/* Glass enclosure */}
        <mesh position={[0, 1.05, 0]}>
          <cylinderGeometry args={[0.45, 0.45, 1.1, 24]} />
          <meshStandardMaterial
            color="#FDE68A"
            transparent
            opacity={0.48}
            roughness={0.15}
            metalness={0.3}
          />
        </mesh>
        {/* Gold dome cap */}
        <mesh position={[0, 1.62, 0]}>
          <sphereGeometry args={[0.48, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial
            color="#D4A017"
            emissive="#D4A017"
            emissiveIntensity={isNight ? 0.4 : 0.12}
            roughness={0.28}
            metalness={0.7}
          />
        </mesh>
        <LandmarkLabel position={[0, 2.55, 0]} label="Maqam Ibrahim" tone="gold" />
      </group>

      {/* ================= ZAMZAM STATION ================= */}
      <group position={[8.6, 0, 3.8]}>
        <mesh position={[0, 0.4, 0]}>
          <cylinderGeometry args={[0.7, 0.8, 0.8, 20]} />
          <meshStandardMaterial color={colors.syazarwan} roughness={0.65} />
        </mesh>
        <mesh position={[0, 0.84, 0]}>
          <cylinderGeometry args={[0.55, 0.55, 0.08, 20]} />
          <meshStandardMaterial
            color="#0EA5E9"
            emissive="#0284C7"
            emissiveIntensity={isNight ? 0.55 : 0.15}
            roughness={0.2}
          />
        </mesh>
        <LandmarkLabel position={[0, 1.45, 0]} label="Zamzam" />
      </group>

      {/* ================= MIQAT ARCHWAY ================= */}
      <group position={[-13.5, 0, 13.2]} rotation={[0, Math.PI / 4, 0]}>
        <mesh position={[-1.6, 1.8, 0]}>
          <boxGeometry args={[0.45, 3.6, 0.45]} />
          <meshStandardMaterial color={colors.arch} roughness={0.75} />
        </mesh>
        <mesh position={[1.6, 1.8, 0]}>
          <boxGeometry args={[0.45, 3.6, 0.45]} />
          <meshStandardMaterial color={colors.arch} roughness={0.75} />
        </mesh>
        <mesh position={[0, 3.65, 0]}>
          <boxGeometry args={[3.8, 0.5, 0.55]} />
          <meshStandardMaterial color="#D4A017" roughness={0.45} metalness={0.4} />
        </mesh>
        <LandmarkLabel position={[0, 4.4, 0]} label="Miqat" tone="gold" />
      </group>

      {/* ================= MAS'A (SA'IE CORRIDOR) ================= */}
      <group position={[15.5, 0, 0]}>
        {/* Corridor marble floor */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
          <planeGeometry args={[5.4, 27.0]} />
          <meshStandardMaterial color={colors.corridor} roughness={0.82} />
        </mesh>
        {/* Center lane divider */}
        <mesh position={[0, 0.12, 0]}>
          <boxGeometry args={[0.18, 0.24, 20.5]} />
          <meshStandardMaterial color={colors.marbleRing} roughness={0.7} />
        </mesh>

        {/* Safa Mound (+Z end) */}
        <group position={[0, 0, 12.2]}>
          <mesh position={[0, 0.35, 0]}>
            <cylinderGeometry args={[2.1, 2.7, 0.7, 24]} />
            <meshStandardMaterial color={colors.mound} roughness={0.85} />
          </mesh>
          <LandmarkLabel position={[0, 1.55, 0]} label="Safa" tone="gold" />
        </group>

        {/* Marwa Mound (-Z end) */}
        <group position={[0, 0, -12.2]}>
          <mesh position={[0, 0.35, 0]}>
            <cylinderGeometry args={[2.1, 2.7, 0.7, 24]} />
            <meshStandardMaterial
              color={checkpoint.scene === 'tahallul' ? '#D4A017' : colors.mound}
              roughness={0.85}
            />
          </mesh>
          <LandmarkLabel position={[0, 1.55, 0]} label="Marwa" tone="gold" />
        </group>

        {/* Two Glowing Green Light Arches (Milain al-Akhdarain) at z = +3.45 & z = -3.45 */}
        {[3.45, -3.45].map((zPos) => (
          <group key={zPos} position={[0, 0, zPos]}>
            <mesh position={[-2.6, 2.1, 0]}>
              <boxGeometry args={[0.24, 4.2, 0.24]} />
              <meshStandardMaterial
                color="#10B981"
                emissive="#10B981"
                emissiveIntensity={isNight ? 0.9 : 0.45}
              />
            </mesh>
            <mesh position={[2.6, 2.1, 0]}>
              <boxGeometry args={[0.24, 4.2, 0.24]} />
              <meshStandardMaterial
                color="#10B981"
                emissive="#10B981"
                emissiveIntensity={isNight ? 0.9 : 0.45}
              />
            </mesh>
            <mesh position={[0, 4.15, 0]}>
              <boxGeometry args={[5.5, 0.26, 0.3]} />
              <meshStandardMaterial
                color="#10B981"
                emissive="#10B981"
                emissiveIntensity={isNight ? 1.15 : 0.6}
              />
            </mesh>
          </group>
        ))}

        {/* Soft glowing emerald floor strip between the two Green Light Arches */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 0]}>
          <planeGeometry args={[5.1, 6.9]} />
          <meshBasicMaterial color="#10B981" transparent opacity={isNight ? 0.2 : 0.14} />
        </mesh>

        <LandmarkLabel
          position={[0, 4.75, 0]}
          label={t('Green Lights (Milain)', 'Lampu Hijau')}
          tone="emerald"
        />
      </group>

      {/* ================= ACTIVE PATH RIBBONS ================= */}
      {/* Anti-clockwise Tawaf path ring (placed along floor y=0.04) */}
      <mesh geometry={tawafTube} position={[0, -1.61, 0]}>
        <meshStandardMaterial
          color={isTawaf ? colors.pathActive : colors.pathIdle}
          emissive={isTawaf ? '#10B981' : '#000000'}
          emissiveIntensity={isTawaf ? (isNight ? 0.55 : 0.18) : 0}
          roughness={0.5}
        />
      </mesh>

      {/* Highlighted Rukun Yamani -> Hajar Aswad Sunnah dua ribbon */}
      <mesh geometry={yamaniTube}>
        <meshStandardMaterial
          color="#D4A017"
          emissive="#D4A017"
          emissiveIntensity={isTawaf ? (isNight ? 0.65 : 0.22) : 0.05}
        />
      </mesh>

      {/* Mas'a directional track ribbons */}
      <mesh geometry={saiOutTube}>
        <meshStandardMaterial
          color={isSai ? colors.pathActive : colors.pathIdle}
          emissive={isSai ? '#10B981' : '#000000'}
          emissiveIntensity={isSai ? (isNight ? 0.45 : 0.15) : 0}
        />
      </mesh>
      <mesh geometry={saiRetTube}>
        <meshStandardMaterial
          color={isSai ? '#D4A017' : colors.pathIdle}
          emissive={isSai ? '#D4A017' : '#000000'}
          emissiveIntensity={isSai ? (isNight ? 0.35 : 0.1) : 0}
        />
      </mesh>
    </group>
  );
}

export function Practice3DScene({
  checkpoint,
  playbackStatus,
  speedMultiplier,
  profile,
  theme,
  onSegmentComplete,
  onWebGLContextLost,
}: Practice3DSceneProps) {
  const { t } = useT();
  const [inGreenLights, setInGreenLights] = useState(false);
  const isNight = theme === 'night';

  const handleCreated = useCallback(
    ({ gl }: { gl: THREE.WebGLRenderer }) => {
      const canvas = gl.domElement;
      const onLost = (e: Event) => {
        e.preventDefault();
        onWebGLContextLost();
      };
      canvas.addEventListener('webglcontextlost', onLost, false);
    },
    [onWebGLContextLost],
  );

  const isTawafScene =
    checkpoint.scene === 'tawaf' || checkpoint.scene === 'tawaf_wada';
  const isPaused =
    playbackStatus === 'paused_at_checkpoint' || playbackStatus === 'completed';

  let statusChipText = t('Drag to look around', 'Seret untuk lihat sekeliling');
  if (playbackStatus === 'wudu_break_drill') {
    statusChipText = t('Paused · Wudu Break Drill', 'Dijeda · Latihan Batal Wuduk');
  } else if (inGreenLights) {
    statusChipText =
      profile === 'male'
        ? t('Green Lights · Brisk Jog (Male)', 'Lampu Hijau · Berlari Anak (Lelaki)')
        : t('Green Lights · Normal Walk (Female)', 'Lampu Hijau · Jalan Biasa (Wanita)');
  } else if (playbackStatus === 'animating') {
    statusChipText = isTawafScene
      ? t('Anti-clockwise · Kaaba on left', 'Lawan jam · Kaabah di kiri')
      : t('Moving to next checkpoint…', 'Bergerak ke hentian seterusnya…');
  } else if (isPaused) {
    statusChipText = t('Paused · Drag to orbit', 'Dijeda · Seret untuk lihat');
  }

  return (
    <div className="relative h-full w-full overflow-hidden">
      <Canvas
        dpr={[1, 1.75]}
        camera={{ fov: 50, near: 0.1, far: 120, position: [-12.8, 6.2, 13.5] }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
        onCreated={handleCreated}
      >
        <ProceduralHaramDiorama checkpoint={checkpoint} isNight={isNight} />
        <PracticeCameraRig
          checkpoint={checkpoint}
          playbackStatus={playbackStatus}
          speedMultiplier={speedMultiplier}
          profile={profile}
          onSegmentComplete={onSegmentComplete}
          onGreenLightChange={setInGreenLights}
        />
      </Canvas>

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

export default Practice3DScene;
