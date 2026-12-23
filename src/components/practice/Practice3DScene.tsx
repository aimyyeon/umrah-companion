import { useCallback, useEffect, useMemo, useRef, useState, type MutableRefObject } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import type { Profile, Theme } from '../../context/SettingsContext';
import { useT } from '../../lib/i18n';
import type { PracticeCheckpoint, PracticeSessionState } from '../../types/practice';
import {
  PracticeCameraRig,
  buildPracticeSplines,
  type PracticeMotionState,
} from './PracticeCameraRig';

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
    <Html position={position} center distanceFactor={16} zIndexRange={[10, 0]}>
      <span
        className={`pointer-events-none whitespace-nowrap rounded-full border px-2 py-0.5 text-[10px] font-bold shadow-sm backdrop-blur-sm ${toneClass}`}
      >
        {label}
      </span>
    </Html>
  );
}

/**
 * 100% procedural stylized pilgrim coach bus that waits at the Miqat outside
 * Mecca, drives down the Mecca highway across the Tanah Haram border during
 * `1c_talbiyah`, and parks outside the Masjid al-Haram outer drop-off plaza.
 */
function PilgrimBus({
  spline,
  motionRef,
  isNight,
}: {
  spline: THREE.CatmullRomCurve3;
  motionRef: MutableRefObject<PracticeMotionState>;
  isNight: boolean;
}) {
  const busRef = useRef<THREE.Group>(null);
  const posRef = useRef(new THREE.Vector3());
  const tangentRef = useRef(new THREE.Vector3());
  const lookRef = useRef(new THREE.Vector3());

  useFrame(() => {
    const group = busRef.current;
    if (!group) return;

    const { splineId, t } = motionRef.current;
    let busT = 0.2; // Parked at Miqat boarding bay ahead of the pilgrim
    let sideOffset = 0;

    if (splineId !== 'miqat_to_haram') {
      // Once inside Tawaf / Post-Tawaf / Sa'ie / etc., bus stays parked aside at Haram outer plaza
      busT = 0.55;
      sideOffset = 2.6;
    } else if (t < 0.16) {
      busT = 0.2;
    } else if (t < 0.58) {
      // Drive right in front of the 3rd-person chase camera along the Mecca highway
      busT = Math.min(0.57, t + 0.025);
    } else {
      // Dropped off at Masjid al-Haram outer plaza — parked neatly to the side so path is clear
      busT = 0.55;
      sideOffset = 2.6;
    }

    spline.getPointAt(busT, posRef.current);
    spline.getTangentAt(busT, tangentRef.current);

    if (sideOffset !== 0) {
      const tx = tangentRef.current.x;
      const tz = tangentRef.current.z;
      const len = Math.hypot(tx, tz) || 1;
      // Right-hand side perpendicular to highway direction
      posRef.current.x += (-tz / len) * sideOffset;
      posRef.current.z += (tx / len) * sideOffset;
    }

    group.position.set(posRef.current.x, 0.04, posRef.current.z);
    lookRef.current.set(
      posRef.current.x + tangentRef.current.x,
      0.04,
      posRef.current.z + tangentRef.current.z,
    );
    group.lookAt(lookRef.current);
  });

  return (
    <group ref={busRef}>
      {/* Main white coach body (oriented along +Z forward) */}
      <mesh position={[0, 1.05, 0]}>
        <boxGeometry args={[1.55, 1.35, 4.1]} />
        <meshStandardMaterial color={isNight ? '#E5E7EB' : '#FFFFFF'} roughness={0.45} />
      </mesh>
      {/* Emerald & gold Umrah coach accent stripe */}
      <mesh position={[0, 0.85, 0]}>
        <boxGeometry args={[1.59, 0.24, 4.12]} />
        <meshStandardMaterial
          color="#10B981"
          emissive="#10B981"
          emissiveIntensity={isNight ? 0.45 : 0.1}
        />
      </mesh>
      <mesh position={[0, 0.68, 0]}>
        <boxGeometry args={[1.59, 0.08, 4.12]} />
        <meshStandardMaterial color="#D4A017" />
      </mesh>
      {/* Side & front tinted cabin windows */}
      <mesh position={[0, 1.3, 0.15]}>
        <boxGeometry args={[1.58, 0.52, 3.45]} />
        <meshStandardMaterial color="#1E293B" roughness={0.2} metalness={0.5} />
      </mesh>
      {/* Front windshield */}
      <mesh position={[0, 1.28, 2.06]}>
        <boxGeometry args={[1.38, 0.58, 0.05]} />
        <meshStandardMaterial color="#334155" roughness={0.15} metalness={0.6} />
      </mesh>
      {/* Roof AC unit */}
      <mesh position={[0, 1.8, -0.1]}>
        <boxGeometry args={[0.95, 0.18, 1.6]} />
        <meshStandardMaterial color="#CBD5E1" roughness={0.6} />
      </mesh>
      {/* Headlights (+Z front) */}
      {[-0.52, 0.52].map((x) => (
        <mesh key={x} position={[x, 0.62, 2.07]}>
          <boxGeometry args={[0.26, 0.16, 0.06]} />
          <meshStandardMaterial
            color="#FEF08A"
            emissive="#FDE047"
            emissiveIntensity={isNight ? 1.4 : 0.4}
          />
        </mesh>
      ))}
      {/* Taillights (-Z rear) */}
      {[-0.52, 0.52].map((x) => (
        <mesh key={x} position={[x, 0.68, -2.07]}>
          <boxGeometry args={[0.26, 0.18, 0.06]} />
          <meshStandardMaterial
            color="#EF4444"
            emissive="#EF4444"
            emissiveIntensity={isNight ? 1.1 : 0.35}
          />
        </mesh>
      ))}
      {/* 4 Wheels */}
      {(
        [
          [-0.76, 1.25],
          [0.76, 1.25],
          [-0.76, -1.25],
          [0.76, -1.25],
        ] as const
      ).map(([wx, wz], idx) => (
        <mesh key={idx} position={[wx, 0.36, wz]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.36, 0.36, 0.22, 16]} />
          <meshStandardMaterial color="#18181B" roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
}

/**
 * 100% procedural stylized 3rd-person pilgrim figure.
 * Local forward is +Z (so +X is the pilgrim's LEFT shoulder, -X is RIGHT shoulder).
 * - Male profile: two unstitched white Ihram cloths (Izar + Rida'), uncovered head,
 *   open sandals, and Idtiba' (right shoulder uncovered) strictly during Tawaf!
 * - Female profile: modest full-length white/pearl Abaya/Jubah, long sleeves covering wrists,
 *   modest draped Hijab/Khimar/Telekung over head, neck & shoulders, face uncovered (no niqab in Ihram).
 */
function PilgrimAvatar({
  profile,
  checkpoint,
  isNight,
  motionRef,
}: {
  profile: Profile;
  checkpoint: PracticeCheckpoint;
  isNight: boolean;
  motionRef: MutableRefObject<PracticeMotionState>;
}) {
  const rootRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const phaseRef = useRef(0);

  const showIdtiba = profile === 'male' && checkpoint.scene === 'tawaf';
  const skinColor = isNight ? '#D4A57A' : '#DCAA7E';
  const clothWhite = isNight ? '#E8E6E1' : '#FFFFFF';
  const clothSoft = isNight ? '#D8D4CC' : '#F4F1EA';
  const clothTrim = isNight ? '#C2B9A7' : '#DDD6C7';

  useFrame((_, rawDelta) => {
    const root = rootRef.current;
    if (!root) return;

    const motion = motionRef.current;
    // Hide the walking pilgrim figure while seated inside the coach bus on the Mecca highway
    const insideBus =
      motion.splineId === 'miqat_to_haram' && motion.t >= 0.16 && motion.t < 0.58;
    root.visible = !insideBus;
    if (insideBus) return;

    root.position.copy(motion.pilgrimPos);

    // Smooth angular wrap toward target yaw
    let deltaYaw = motion.pilgrimYaw - root.rotation.y;
    while (deltaYaw > Math.PI) deltaYaw -= Math.PI * 2;
    while (deltaYaw < -Math.PI) deltaYaw += Math.PI * 2;
    const dt = Math.min(0.06, rawDelta);
    root.rotation.y += deltaYaw * Math.min(1, dt * 12);

    const body = bodyRef.current;
    const leftArm = leftArmRef.current;
    const rightArm = rightArmRef.current;

    if (motion.isMoving) {
      const jogging = profile === 'male' && motion.inGreenLights;
      const rate = jogging ? 11.5 : 6.4;
      const swing = jogging ? 0.58 : 0.3;
      const bob = jogging ? 0.065 : 0.028;
      phaseRef.current += dt * rate;
      const s = Math.sin(phaseRef.current);
      if (body) body.position.y = Math.abs(s) * bob;
      if (leftArm) leftArm.rotation.x = s * swing;
      if (rightArm) rightArm.rotation.x = -s * swing;
    } else {
      const damp = Math.min(1, dt * 10);
      if (body) body.position.y += (0 - body.position.y) * damp;
      if (leftArm) leftArm.rotation.x += (0 - leftArm.rotation.x) * damp;
      if (rightArm) rightArm.rotation.x += (0 - rightArm.rotation.x) * damp;
    }
  });

  return (
    <group ref={rootRef}>
      {/* Ground contact shadow disc so pilgrim reads clearly over marble & floor lines */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <circleGeometry args={[0.38, 24]} />
        <meshBasicMaterial color="#000000" transparent opacity={isNight ? 0.42 : 0.22} />
      </mesh>

      <group ref={bodyRef}>
        {profile === 'male' ? (
          /* ================= MALE PILGRIM IN IHRAM ================= */
          <>
            {/* Open sandals & ankles */}
            {[-0.11, 0.11].map((x) => (
              <group key={x} position={[x, 0, 0]}>
                <mesh position={[0, 0.03, 0.03]}>
                  <boxGeometry args={[0.11, 0.05, 0.24]} />
                  <meshStandardMaterial color="#78350F" roughness={0.85} />
                </mesh>
                <mesh position={[0, 0.1, 0]}>
                  <cylinderGeometry args={[0.052, 0.05, 0.12, 10]} />
                  <meshStandardMaterial color={skinColor} roughness={0.75} />
                </mesh>
              </group>
            ))}

            {/* Lower Ihram wrap (Izar) — unstitched white cloth waist to above ankles */}
            <mesh position={[0, 0.54, 0]}>
              <cylinderGeometry args={[0.23, 0.27, 0.82, 20]} />
              <meshStandardMaterial color={clothWhite} roughness={0.82} />
            </mesh>
            {/* Ihram waist fold / belt */}
            <mesh position={[0, 0.94, 0]}>
              <cylinderGeometry args={[0.24, 0.24, 0.08, 20]} />
              <meshStandardMaterial color={clothTrim} roughness={0.8} />
            </mesh>

            {/* Torso base */}
            <mesh position={[0, 1.18, 0]}>
              <cylinderGeometry args={[0.22, 0.21, 0.44, 18]} />
              <meshStandardMaterial
                color={showIdtiba ? skinColor : clothWhite}
                roughness={0.8}
              />
            </mesh>

            {/* Upper Ihram wrap (Rida') */}
            {showIdtiba ? (
              /* Idtiba' during Tawaf: diagonal white wrap over LEFT (+X) shoulder, RIGHT (-X) shoulder uncovered */
              <>
                <mesh position={[0.04, 1.19, 0]} rotation={[0, 0, -0.48]}>
                  <boxGeometry args={[0.3, 0.56, 0.42]} />
                  <meshStandardMaterial color={clothWhite} roughness={0.82} />
                </mesh>
                {/* Left shoulder drape (+X) */}
                <mesh position={[0.19, 1.35, 0]}>
                  <sphereGeometry args={[0.135, 14, 12]} />
                  <meshStandardMaterial color={clothWhite} roughness={0.82} />
                </mesh>
                {/* Uncovered right shoulder (-X) */}
                <mesh position={[-0.22, 1.33, 0]}>
                  <sphereGeometry args={[0.1, 14, 12]} />
                  <meshStandardMaterial color={skinColor} roughness={0.75} />
                </mesh>
              </>
            ) : (
              /* Both shoulders draped with white Rida' outside Tawaf */
              <>
                <mesh position={[0, 1.24, 0]}>
                  <cylinderGeometry args={[0.26, 0.24, 0.38, 20]} />
                  <meshStandardMaterial color={clothWhite} roughness={0.82} />
                </mesh>
                <mesh position={[0, 1.4, 0]} scale={[1.25, 0.48, 0.85]}>
                  <sphereGeometry args={[0.24, 16, 12]} />
                  <meshStandardMaterial color={clothSoft} roughness={0.82} />
                </mesh>
              </>
            )}

            {/* Left Arm (+X) */}
            <group ref={leftArmRef} position={[0.27, 1.32, 0]}>
              <mesh position={[0, -0.14, 0]}>
                <cylinderGeometry args={[0.068, 0.062, 0.24, 12]} />
                <meshStandardMaterial color={clothWhite} roughness={0.82} />
              </mesh>
              <mesh position={[0, -0.34, 0.02]}>
                <cylinderGeometry args={[0.054, 0.045, 0.26, 10]} />
                <meshStandardMaterial color={skinColor} roughness={0.75} />
              </mesh>
            </group>

            {/* Right Arm (-X) */}
            <group ref={rightArmRef} position={[-0.27, 1.32, 0]}>
              <mesh position={[0, -0.14, 0]}>
                <cylinderGeometry args={[0.068, 0.062, 0.24, 12]} />
                <meshStandardMaterial
                  color={showIdtiba ? skinColor : clothWhite}
                  roughness={0.8}
                />
              </mesh>
              <mesh position={[0, -0.34, 0.02]}>
                <cylinderGeometry args={[0.054, 0.045, 0.26, 10]} />
                <meshStandardMaterial color={skinColor} roughness={0.75} />
              </mesh>
            </group>

            {/* Neck & Uncovered Head (Male Ihram — no cap/head covering) */}
            <mesh position={[0, 1.44, 0]}>
              <cylinderGeometry args={[0.07, 0.08, 0.1, 12]} />
              <meshStandardMaterial color={skinColor} roughness={0.75} />
            </mesh>
            <mesh position={[0, 1.6, 0]}>
              <sphereGeometry args={[0.165, 18, 16]} />
              <meshStandardMaterial color={skinColor} roughness={0.72} />
            </mesh>
            {/* Dark hair cap on top & back of head */}
            <mesh position={[0, 1.63, -0.025]}>
              <sphereGeometry args={[0.168, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
              <meshStandardMaterial color="#1C1917" roughness={0.9} />
            </mesh>
          </>
        ) : (
          /* ================= FEMALE PILGRIM IN MODEST ABAYA & HIJAB/TELEKUNG ================= */
          <>
            {/* Modest closed footwear */}
            {[-0.1, 0.1].map((x) => (
              <mesh key={x} position={[x, 0.035, 0.03]}>
                <boxGeometry args={[0.1, 0.06, 0.22]} />
                <meshStandardMaterial color="#334155" roughness={0.85} />
              </mesh>
            ))}

            {/* Flowing full-length modest white/pearl Abaya / Jubah */}
            <mesh position={[0, 0.68, 0]}>
              <cylinderGeometry args={[0.2, 0.36, 1.24, 24]} />
              <meshStandardMaterial color={clothSoft} roughness={0.82} />
            </mesh>
            {/* Subtle hem trim */}
            <mesh position={[0, 0.09, 0]}>
              <cylinderGeometry args={[0.355, 0.365, 0.05, 24]} />
              <meshStandardMaterial color={clothTrim} roughness={0.8} />
            </mesh>

            {/* Long loose modest sleeves + exposed hands (no gloves in Ihram) */}
            <group ref={leftArmRef} position={[0.24, 1.27, 0]}>
              <mesh position={[0.02, -0.22, 0]}>
                <cylinderGeometry args={[0.075, 0.085, 0.44, 12]} />
                <meshStandardMaterial color={clothSoft} roughness={0.82} />
              </mesh>
              <mesh position={[0.02, -0.47, 0.02]}>
                <sphereGeometry args={[0.048, 10, 10]} />
                <meshStandardMaterial color={skinColor} roughness={0.75} />
              </mesh>
            </group>

            <group ref={rightArmRef} position={[-0.24, 1.27, 0]}>
              <mesh position={[-0.02, -0.22, 0]}>
                <cylinderGeometry args={[0.075, 0.085, 0.44, 12]} />
                <meshStandardMaterial color={clothSoft} roughness={0.82} />
              </mesh>
              <mesh position={[-0.02, -0.47, 0.02]}>
                <sphereGeometry args={[0.048, 10, 10]} />
                <meshStandardMaterial color={skinColor} roughness={0.75} />
              </mesh>
            </group>

            {/* Draped Hijab / Khimar / Telekung covering shoulders, upper back, neck & chest */}
            <mesh position={[0, 1.2, 0]}>
              <cylinderGeometry args={[0.17, 0.34, 0.46, 24]} />
              <meshStandardMaterial color={clothWhite} roughness={0.78} />
            </mesh>
            {/* Back khimar rounded hem drape */}
            <mesh position={[0, 1.0, -0.04]} scale={[1.05, 0.5, 0.95]}>
              <sphereGeometry args={[0.32, 18, 12, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55]} />
              <meshStandardMaterial color={clothWhite} roughness={0.78} />
            </mesh>
            {/* Hijab head wrap */}
            <mesh position={[0, 1.56, -0.01]}>
              <sphereGeometry args={[0.185, 20, 18]} />
              <meshStandardMaterial color={clothWhite} roughness={0.78} />
            </mesh>
            {/* Uncovered face (+Z front — no niqab in Ihram) */}
            <mesh position={[0, 1.55, 0.095]} scale={[0.78, 0.88, 0.65]}>
              <sphereGeometry args={[0.145, 16, 14]} />
              <meshStandardMaterial color={skinColor} roughness={0.72} />
            </mesh>
          </>
        )}
      </group>
    </group>
  );
}

function ProceduralHaramDiorama({
  checkpoint,
  profile,
  isNight,
  motionRef,
}: {
  checkpoint: PracticeCheckpoint;
  profile: Profile;
  isNight: boolean;
  motionRef: MutableRefObject<PracticeMotionState>;
}) {
  const { t } = useT();
  const splines = useMemo(() => buildPracticeSplines(), []);

  // Build procedural tube geometries for highway road, Tawaf ring, Rukun Yamani arc & Sa'ie lanes
  const { highwayTube, tawafTube, yamaniTube, saiOutTube, saiRetTube } = useMemo(() => {
    // Highway from Miqat (-62, 47.5) to Haram Outer Plaza (-24.5, 20)
    const roadPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 24; i += 1) {
      const f = (i / 24) * 0.62;
      const p = splines.miqat_to_haram.getPointAt(f);
      roadPts.push(new THREE.Vector3(p.x, 0.015, p.z));
    }
    const highway = new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(roadPts),
      40,
      0.08,
      6,
      false,
    );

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
      highwayTube: highway,
      tawafTube: tawaf,
      yamaniTube: yamani,
      saiOutTube: lowerPath(splines.sai_outbound),
      saiRetTube: lowerPath(splines.sai_return),
    };
  }, [splines]);

  // Clean up procedural geometries on unmount
  useEffect(() => {
    return () => {
      highwayTube.dispose();
      tawafTube.dispose();
      yamaniTube.dispose();
      saiOutTube.dispose();
      saiRetTube.dispose();
    };
  }, [highwayTube, tawafTube, yamaniTube, saiOutTube, saiRetTube]);

  const colors = isNight
    ? {
        sky: '#050505',
        desert: '#0E0D0B',
        road: '#1F2126',
        marble: '#141414',
        outerPlaza: '#111214',
        marbleRing: '#262626',
        corridor: '#171717',
        syazarwan: '#2D2D2D',
        hijrWall: '#3F3F46',
        mound: '#262626',
        arch: '#27272A',
        colonnade: '#262626',
        pathIdle: '#2F3632',
        pathActive: '#10B981',
      }
    : {
        sky: '#FAF9F6',
        desert: '#EFE9DD',
        road: '#4B5563',
        marble: '#F3F1EC',
        outerPlaza: '#ECE8DF',
        marbleRing: '#DFD9CE',
        corridor: '#EEEAE2',
        syazarwan: '#E5E2DC',
        hijrWall: '#DDD8CE',
        mound: '#E6E1D7',
        arch: '#E4DFD5',
        colonnade: '#E6E1D6',
        pathIdle: '#C9C4BA',
        pathActive: '#2E7D32',
      };

  const isMiqat = checkpoint.scene === 'miqat';
  const showHaramInterior = !isMiqat;
  const showHaramEntrance = !isMiqat || checkpoint.id === '1c_talbiyah';
  const isTawaf = checkpoint.scene === 'tawaf' || checkpoint.scene === 'tawaf_wada';
  const isSai = checkpoint.scene === 'sai' || checkpoint.scene === 'tahallul';

  // Exact highway geometry & perpendicular archway yaw from Miqat (-62, 47.5) -> Haram Plaza (-24.5, 20)
  const roadDx = -24.5 - -62.0;
  const roadDz = 20.0 - 47.5;
  const roadLength = Math.hypot(roadDx, roadDz);
  const roadPlaneRotZ = Math.atan2(-roadDz, roadDx); // plane +X aligns with (roadDx, roadDz)
  const roadYaw = Math.atan2(roadDx, roadDz); // group +Z aligns directly down the highway
  const entranceYaw = Math.atan2(16.8, -15.0); // entrance colonnade faces directly toward Kaaba (0,0,0)

  return (
    <group>
      {/* Sky / Background & atmospheric fog (tighter horizon haze at Miqat so Mecca feels truly far away) */}
      <color attach="background" args={[colors.sky]} />
      <fog attach="fog" args={[colors.sky, isMiqat ? 34 : 48, isMiqat ? 88 : 125]} />

      {/* Lighting — calm Sunlight or gentle OLED Night */}
      <ambientLight intensity={isNight ? 0.55 : 0.9} />
      <directionalLight
        position={[18, 28, 16]}
        intensity={isNight ? 0.85 : 1.15}
        color={isNight ? '#E2E8F0' : '#FFFDF7'}
      />
      <directionalLight
        position={[-24, 14, 20]}
        intensity={isNight ? 0.35 : 0.4}
        color={isNight ? '#34D399' : '#FDE68A'}
      />

      {/* Wide Ground Terrain (covers Miqat outside Mecca -> Masjid al-Haram -> Mas'a) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-20, -0.04, 15]}>
        <planeGeometry args={[240, 240]} />
        <meshStandardMaterial color={colors.desert} roughness={0.96} />
      </mesh>

      {/* ================= MECCA HIGHWAY (MIQAT -> HARAM OUTER PLAZA) ================= */}
      <mesh
        position={[-43.25, -0.01, 33.75]}
        rotation={[-Math.PI / 2, 0, roadPlaneRotZ]}
      >
        <planeGeometry args={[roadLength + 6, 4.6]} />
        <meshStandardMaterial color={colors.road} roughness={0.9} />
      </mesh>
      {/* Dashed center guide ribbon along highway */}
      <mesh geometry={highwayTube}>
        <meshStandardMaterial
          color="#D4A017"
          emissive="#D4A017"
          emissiveIntensity={isNight ? 0.45 : 0.15}
        />
      </mesh>

      {/* ================= MIQAT STATION (OUTSIDE MECCA BORDER) ================= */}
      <group position={[-57.5, 0, 44.2]} rotation={[0, roadYaw, 0]}>
        {/* Miqat marble courtyard pad */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
          <planeGeometry args={[12, 12]} />
          <meshStandardMaterial color={colors.outerPlaza} roughness={0.85} />
        </mesh>
        {/* Stylized Miqat Mosque building beside the Ihram gate */}
        <mesh position={[-4.4, 1.5, -0.8]}>
          <boxGeometry args={[3.8, 3.0, 4.6]} />
          <meshStandardMaterial color={colors.arch} roughness={0.75} />
        </mesh>
        <mesh position={[-4.4, 3.4, -0.8]}>
          <sphereGeometry args={[1.35, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#D4A017" roughness={0.4} metalness={0.45} />
        </mesh>
        {/* Minaret */}
        <mesh position={[-5.8, 3.6, 1.0]}>
          <cylinderGeometry args={[0.28, 0.36, 7.2, 14]} />
          <meshStandardMaterial color={colors.arch} roughness={0.7} />
        </mesh>
        <mesh position={[-5.8, 7.4, 1.0]}>
          <coneGeometry args={[0.35, 0.9, 14]} />
          <meshStandardMaterial color="#D4A017" roughness={0.4} metalness={0.5} />
        </mesh>
        {/* Miqat Ihram Boundary Archway over the departure road */}
        <mesh position={[-2.7, 2.2, 1.6]}>
          <boxGeometry args={[0.55, 4.4, 0.55]} />
          <meshStandardMaterial color={colors.arch} roughness={0.7} />
        </mesh>
        <mesh position={[2.7, 2.2, 1.6]}>
          <boxGeometry args={[0.55, 4.4, 0.55]} />
          <meshStandardMaterial color={colors.arch} roughness={0.7} />
        </mesh>
        <mesh position={[0, 4.45, 1.6]}>
          <boxGeometry args={[6.0, 0.6, 0.65]} />
          <meshStandardMaterial
            color="#D4A017"
            emissive="#D4A017"
            emissiveIntensity={isNight ? 0.35 : 0.1}
            roughness={0.4}
            metalness={0.45}
          />
        </mesh>
        <LandmarkLabel
          position={[0, 5.4, 1.6]}
          label={t('Miqat Border (Outside Mecca)', 'Sempadan Miqat (Luar Makkah)')}
          tone="gold"
        />
      </group>

      {/* ================= TANAH HARAM BORDER ARCHWAY (MID-HIGHWAY) ================= */}
      <group position={[-37.0, 0, 29.0]} rotation={[0, roadYaw, 0]}>
        <mesh position={[-3.0, 2.6, 0]}>
          <boxGeometry args={[0.55, 5.2, 0.55]} />
          <meshStandardMaterial color={colors.arch} roughness={0.7} />
        </mesh>
        <mesh position={[3.0, 2.6, 0]}>
          <boxGeometry args={[0.55, 5.2, 0.55]} />
          <meshStandardMaterial color={colors.arch} roughness={0.7} />
        </mesh>
        <mesh position={[0, 5.2, 0]}>
          <boxGeometry args={[6.6, 0.55, 0.6]} />
          <meshStandardMaterial
            color="#10B981"
            emissive="#10B981"
            emissiveIntensity={isNight ? 0.7 : 0.25}
          />
        </mesh>
        <LandmarkLabel
          position={[0, 6.2, 0]}
          label={t('Tanah Haram Border', 'Sempadan Tanah Haram')}
          tone="emerald"
        />
      </group>

      {/* ================= ANIMATED PROCEDURAL PILGRIM BUS & 3RD-PERSON PILGRIM ================= */}
      <PilgrimBus spline={splines.miqat_to_haram} motionRef={motionRef} isNight={isNight} />
      <PilgrimAvatar
        profile={profile}
        checkpoint={checkpoint}
        isNight={isNight}
        motionRef={motionRef}
      />

      {/* Distant desert mountains/dunes visible during Miqat (emphasizes distance from Masjid al-Haram) */}
      {isMiqat && (
        <group>
          {(
            [
              [-28, 8, 52, 16, 7],
              [-52, 6, 12, 18, 6],
              [-14, 7, 22, 14, 6.5],
              [-76, 8, 28, 17, 7.5],
              [-36, 5, 62, 15, 5.5],
            ] as const
          ).map(([hx, hy, hz, r, h], idx) => (
            <mesh key={idx} position={[hx, hy / 2 - 0.5, hz]}>
              <coneGeometry args={[r, h, 7]} />
              <meshStandardMaterial
                color={isNight ? '#1A1815' : '#DFD5C3'}
                roughness={0.96}
              />
            </mesh>
          ))}
        </group>
      )}

      {/* ================= GRAND MASJID AL-HARAM OUTER PLAZA & ENTRANCE COLONNADE ================= */}
      {showHaramEntrance && (
        <>
          {/* Outer Masjid al-Haram Marble Courtyard extending far out to radius 22 */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.015, 0]}>
            <circleGeometry args={[22.5, 64]} />
            <meshStandardMaterial color={colors.outerPlaza} roughness={0.86} />
          </mesh>

          {/* Grand Haram Entrance Archway / Colonnade at (-16.8, 0, 15.0) — ~22.5 units from Kaaba! */}
          <group position={[-16.8, 0, 15.0]} rotation={[0, entranceYaw, 0]}>
            {/* Flanking marble colonnade walls & columns framing the distant Kaaba */}
            {[-6.5, -4.3, -2.4, 2.4, 4.3, 6.5].map((cx) => (
              <mesh key={cx} position={[cx, 2.6, 0]}>
                <cylinderGeometry args={[0.34, 0.4, 5.2, 16]} />
                <meshStandardMaterial color={colors.colonnade} roughness={0.65} />
              </mesh>
            ))}
            {/* Upper arcade beam */}
            <mesh position={[0, 5.4, 0]}>
              <boxGeometry args={[14.2, 0.75, 1.1]} />
              <meshStandardMaterial color={colors.colonnade} roughness={0.65} />
            </mesh>
            {/* Gold entrance frieze band */}
            <mesh position={[0, 5.85, 0]}>
              <boxGeometry args={[14.3, 0.2, 1.15]} />
              <meshStandardMaterial
                color="#D4A017"
                emissive="#D4A017"
                emissiveIntensity={isNight ? 0.35 : 0.1}
                metalness={0.45}
              />
            </mesh>
            {/* Twin stylized Haram minarets flanking the entrance */}
            {[-7.2, 7.2].map((mx) => (
              <group key={mx} position={[mx, 0, 0]}>
                <mesh position={[0, 5.5, 0]}>
                  <cylinderGeometry args={[0.42, 0.55, 11.0, 16]} />
                  <meshStandardMaterial color={colors.colonnade} roughness={0.65} />
                </mesh>
                <mesh position={[0, 11.4, 0]}>
                  <coneGeometry args={[0.48, 1.2, 16]} />
                  <meshStandardMaterial color="#D4A017" roughness={0.35} metalness={0.55} />
                </mesh>
              </group>
            ))}
            <LandmarkLabel
              position={[0, 6.7, 0]}
              label={t('Masjid al-Haram Entrance', 'Pintu Masuk Masjidil Haram')}
              tone="gold"
            />
          </group>
        </>
      )}

      {/* ================= MASJID AL-HARAM INTERIOR (HIDDEN AT MIQAT UNTIL HARAM ENTRY!) ================= */}
      {showHaramInterior && (
        <group>
          {/* ================= INNER MATAF MARBLE FLOOR ================= */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <circleGeometry args={[12.5, 64]} />
        <meshStandardMaterial color={colors.marble} roughness={0.82} />
      </mesh>

      {/* Subtle Radial Marble Guide Rings */}
      {[5.0, 7.6, 10.2, 15.0].map((radius) => (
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
      <LandmarkLabel position={[-4.5, 0.55, 4.6]} label="Rukun Yamani" tone="gold" />

      {/* ================= HIJR ISMAIL (HATIM) ================= */}
      {/* North (-Z) semi-circular low marble wall + translucent "Keep Outside" floor tint */}
      <group position={[0, 0, -1.7]}>
        <mesh position={[0, 0.55, 0]} rotation={[Math.PI / 2, 0, Math.PI]}>
          <torusGeometry args={[2.0, 0.22, 12, 36, Math.PI]} />
          <meshStandardMaterial color={colors.hijrWall} roughness={0.65} />
        </mesh>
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
        <mesh position={[0, 0.25, 0]}>
          <cylinderGeometry args={[0.65, 0.78, 0.5, 24]} />
          <meshStandardMaterial color={colors.syazarwan} roughness={0.6} />
        </mesh>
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

      {/* ================= MAS'A (SA'IE CORRIDOR) ================= */}
      <group position={[15.5, 0, 0]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
          <planeGeometry args={[5.4, 27.0]} />
          <meshStandardMaterial color={colors.corridor} roughness={0.82} />
        </mesh>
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
      <mesh geometry={tawafTube} position={[0, -1.61, 0]}>
        <meshStandardMaterial
          color={isTawaf ? colors.pathActive : colors.pathIdle}
          emissive={isTawaf ? '#10B981' : '#000000'}
          emissiveIntensity={isTawaf ? (isNight ? 0.55 : 0.18) : 0}
          roughness={0.5}
        />
      </mesh>

      <mesh geometry={yamaniTube}>
        <meshStandardMaterial
          color="#D4A017"
          emissive="#D4A017"
          emissiveIntensity={isTawaf ? (isNight ? 0.65 : 0.22) : 0.05}
        />
      </mesh>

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
      )}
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
  const [inBusTransit, setInBusTransit] = useState(false);
  const isNight = theme === 'night';

  const motionRef = useRef<PracticeMotionState>({
    splineId: checkpoint.cameraSegment.splineId,
    t: checkpoint.cameraSegment.startT,
    isBusMoving: false,
    isMoving: false,
    inGreenLights: false,
    pilgrimPos: new THREE.Vector3(-62.0, 0, 47.5),
    pilgrimYaw: 0,
  });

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
  } else if (inBusTransit) {
    statusChipText = t('Bus to Mecca · Crossing Tanah Haram', 'Bas ke Makkah · Masuk Tanah Haram');
  } else if (inGreenLights) {
    statusChipText =
      profile === 'male'
        ? t('Green Lights · Brisk Jog (Male)', 'Lampu Hijau · Berlari Anak (Lelaki)')
        : t('Green Lights · Normal Walk (Female)', 'Lampu Hijau · Jalan Biasa (Wanita)');
  } else if (playbackStatus === 'animating') {
    statusChipText = isTawafScene
      ? t('Anti-clockwise · Kaaba on left', 'Lawan jam · Kaabah di kiri')
      : checkpoint.scene === 'haram_entry'
        ? t('Entering Masjid al-Haram…', 'Memasuki Masjidil Haram…')
        : t('Moving to next checkpoint…', 'Bergerak ke hentian seterusnya…');
  } else if (checkpoint.scene === 'miqat') {
    statusChipText = t('Miqat Border (Outside Mecca) · Drag to look', 'Sempadan Miqat (Luar Makkah)');
  } else if (checkpoint.scene === 'haram_entry') {
    statusChipText = t('Haram Entrance · First Sight of Kaaba', 'Pintu Masuk Haram · Pandangan Pertama');
  } else if (isPaused) {
    statusChipText = t('Paused · Drag to orbit', 'Dijeda · Seret untuk lihat');
  }

  return (
    <div className="relative h-full w-full overflow-hidden">
      <Canvas
        dpr={[1, 1.75]}
        camera={{ fov: 50, near: 0.1, far: 200, position: [-65.5, 3.0, 50.0] }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
        onCreated={handleCreated}
      >
        <ProceduralHaramDiorama
          checkpoint={checkpoint}
          profile={profile}
          isNight={isNight}
          motionRef={motionRef}
        />
        <PracticeCameraRig
          checkpoint={checkpoint}
          playbackStatus={playbackStatus}
          speedMultiplier={speedMultiplier}
          profile={profile}
          motionRef={motionRef}
          onSegmentComplete={onSegmentComplete}
          onGreenLightChange={setInGreenLights}
          onBusTransitChange={setInBusTransit}
        />
      </Canvas>

      {/* Bottom-left live status chip */}
      <div className="pointer-events-none absolute bottom-2 left-2.5 flex items-center gap-1.5 rounded-full border border-line bg-surface/90 px-2.5 py-1 text-[11px] font-semibold text-fg backdrop-blur-sm">
        <span
          className={[
            'h-2 w-2 rounded-full',
            playbackStatus === 'wudu_break_drill'
              ? 'bg-amber-500'
              : inBusTransit
                ? 'animate-pulse bg-amber-400'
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
