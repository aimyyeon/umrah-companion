import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import type { Profile } from '../../context/SettingsContext';
import type {
  PracticeCheckpoint,
  PracticeSessionState,
  PracticeSplineId,
} from '../../types/practice';

export interface PracticeCameraRigProps {
  checkpoint: PracticeCheckpoint;
  playbackStatus: PracticeSessionState['playbackStatus'];
  speedMultiplier: 1 | 2;
  profile: Profile;
  onSegmentComplete: () => void;
  onGreenLightChange?: (active: boolean) => void;
}

const EYE_HEIGHT = 1.65;
const TAWAF_CX = 0;
const TAWAF_CZ = -0.5;
const TAWAF_RX = 6.2;
const TAWAF_RZ = 6.6;
const WADA_RX = 7.6;
const WADA_RZ = 7.8;

/**
 * Generates deterministic 3D spline curves matching every `PracticeSplineId`.
 *
 * Coordinate convention (right-handed Y-up):
 * - Kaaba center: (0, 0, 0)
 * - +X = East (Kaaba door, Maqam Ibrahim, Mas'a corridor at x=15.5)
 * - -Z = North (Hijr Ismail extends to z = -3.7)
 * - +Z = South (Hajar Aswad is SE (+X,+Z); Rukun Yamani is SW (-X,+Z))
 *
 * Anti-clockwise Tawaf (looking down from +Y):
 * theta(t) = +PI/4 - t * 2*PI -> keeps the Kaaba strictly to the pilgrim's LEFT
 * and stays > 3.4 units outside Hijr Ismail at z = -7.1.
 */
export function buildPracticeSplines(): Record<PracticeSplineId, THREE.CatmullRomCurve3> {
  const startRad = Math.PI / 4;

  // Anti-clockwise closed Tawaf spline strictly outside Hijr Ismail
  const tawafPoints: THREE.Vector3[] = [];
  const tawafSamples = 32;
  for (let i = 0; i <= tawafSamples; i += 1) {
    const frac = i / tawafSamples;
    const theta = startRad - frac * Math.PI * 2;
    tawafPoints.push(
      new THREE.Vector3(
        TAWAF_CX + TAWAF_RX * Math.cos(theta),
        EYE_HEIGHT,
        TAWAF_CZ + TAWAF_RZ * Math.sin(theta),
      ),
    );
  }
  const tawafStart = tawafPoints[0]!;

  // Farewell orbit (slightly elevated wide arc looking gently back at the Kaaba)
  const wadaPoints: THREE.Vector3[] = [];
  for (let i = 0; i <= 24; i += 1) {
    const frac = i / 24;
    const theta = startRad - frac * Math.PI * 1.35;
    wadaPoints.push(
      new THREE.Vector3(
        TAWAF_CX + WADA_RX * Math.cos(theta),
        2.35 + Math.sin(frac * Math.PI) * 0.65,
        TAWAF_CZ + WADA_RZ * Math.sin(theta),
      ),
    );
  }

  // Miqat elevated overview -> glides through Haram approach -> Hajar Aswad start line
  const miqatToHaram = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(-12.8, 6.2, 13.5),
      new THREE.Vector3(-9.8, 4.4, 11.2),
      new THREE.Vector3(-6.2, 3.1, 8.8),
      new THREE.Vector3(-1.2, 2.3, 7.2),
      new THREE.Vector3(tawafStart.x, EYE_HEIGHT, tawafStart.z),
    ],
    false,
    'catmullrom',
    0.5,
  );

  // Hajar Aswad line -> Behind Maqam Ibrahim -> Zamzam -> Safa mound
  const haramToSai = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(tawafStart.x, EYE_HEIGHT, tawafStart.z),
      new THREE.Vector3(6.6, EYE_HEIGHT, 0.5),
      new THREE.Vector3(9.4, EYE_HEIGHT, 4.4),
      new THREE.Vector3(12.6, 1.85, 8.8),
      new THREE.Vector3(15.5, 2.25, 11.8),
    ],
    false,
    'catmullrom',
    0.5,
  );

  // Mas'a outbound lane: Safa (z=+11.8) -> Green Lights (z=+3.4..-3.4) -> Marwa (z=-11.8)
  const saiOutbound = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(15.5, 2.25, 11.8),
      new THREE.Vector3(14.3, EYE_HEIGHT, 8.4),
      new THREE.Vector3(14.3, EYE_HEIGHT, 3.4),
      new THREE.Vector3(14.3, EYE_HEIGHT, -3.4),
      new THREE.Vector3(14.3, EYE_HEIGHT, -8.4),
      new THREE.Vector3(15.5, 2.25, -11.8),
    ],
    false,
    'catmullrom',
    0.35,
  );

  // Mas'a return lane: Marwa (z=-11.8) -> Green Lights -> Safa (z=+11.8)
  const saiReturn = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(15.5, 2.25, -11.8),
      new THREE.Vector3(16.7, EYE_HEIGHT, -8.4),
      new THREE.Vector3(16.7, EYE_HEIGHT, -3.4),
      new THREE.Vector3(16.7, EYE_HEIGHT, 3.4),
      new THREE.Vector3(16.7, EYE_HEIGHT, 8.4),
      new THREE.Vector3(15.5, 2.25, 11.8),
    ],
    false,
    'catmullrom',
    0.35,
  );

  return {
    miqat_to_haram: miqatToHaram,
    tawaf_orbit: new THREE.CatmullRomCurve3(tawafPoints, false, 'catmullrom', 0.5),
    haram_to_sai: haramToSai,
    sai_outbound: saiOutbound,
    sai_return: saiReturn,
    wada_orbit: new THREE.CatmullRomCurve3(wadaPoints, false, 'catmullrom', 0.5),
  };
}

function computeLookTarget(
  splineId: PracticeSplineId,
  curve: THREE.CatmullRomCurve3,
  t: number,
  pos: THREE.Vector3,
  scene: PracticeCheckpoint['scene'],
  out: THREE.Vector3,
): void {
  const clamped = Math.max(0, Math.min(1, t));

  if (splineId === 'tawaf_orbit') {
    // Look ahead along the anti-clockwise tangent angled gently inward so the
    // Kaaba stays prominently to the camera's LEFT while keeping the path clear.
    const tangent = curve.getTangentAt(clamped).normalize();
    const toKaaba = new THREE.Vector3(0, 1.9, 0).sub(pos).normalize();
    const blendedDir = tangent.multiplyScalar(0.85).add(toKaaba.multiplyScalar(0.35)).normalize();
    out.copy(pos).addScaledVector(blendedDir, 6.5);
    out.y = 1.85;
    return;
  }

  if (splineId === 'wada_orbit') {
    out.set(0, 2.0, 0);
    return;
  }

  if (splineId === 'miqat_to_haram') {
    // Frame the full Kaaba, Hijr Ismail, Maqam Ibrahim & Mas'a vista right away
    out.set(1.8 * (1 - clamped), 1.9, -0.4 * (1 - clamped));
    return;
  }

  if (splineId === 'haram_to_sai') {
    if (scene === 'maqam_ibrahim' || scene === 'zamzam' || clamped < 0.68) {
      out.set(0, 1.9, 0);
    } else {
      out.set(15.5, 1.8, 12.2);
    }
    return;
  }

  if (splineId === 'sai_outbound' || splineId === 'sai_return') {
    // At the summit of Safa or Marwa, smoothly face the Kaaba direction;
    // along the corridor, look forward down the lane toward the opposite mound.
    const kaabaTarget = new THREE.Vector3(0, 2.0, 0);
    const lookT = Math.min(1, clamped + 0.15);
    const forwardTarget = curve.getPointAt(lookT);
    forwardTarget.y = 1.7;

    if (clamped <= 0.08) {
      const k = 1 - clamped / 0.08;
      out.lerpVectors(forwardTarget, kaabaTarget, k);
      return;
    }
    if (clamped >= 0.88) {
      const k = (clamped - 0.88) / 0.12;
      out.lerpVectors(forwardTarget, kaabaTarget, k);
      return;
    }
    out.copy(forwardTarget);
  }
}

export function PracticeCameraRig({
  checkpoint,
  playbackStatus,
  speedMultiplier,
  profile,
  onSegmentComplete,
  onGreenLightChange,
}: PracticeCameraRigProps) {
  const { camera } = useThree();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const splines = useMemo(() => buildPracticeSplines(), []);

  const progressTRef = useRef(checkpoint.cameraSegment.startT);
  const completedRef = useRef(false);
  const greenActiveRef = useRef(false);
  const currentLookRef = useRef(new THREE.Vector3(0, 1.8, 0));
  const desiredPosRef = useRef(new THREE.Vector3());
  const desiredLookRef = useRef(new THREE.Vector3());
  const initializedRef = useRef(false);

  const onCompleteRef = useRef(onSegmentComplete);
  onCompleteRef.current = onSegmentComplete;
  const onGreenRef = useRef(onGreenLightChange);
  onGreenRef.current = onGreenLightChange;

  const { cameraSegment } = checkpoint;

  // Sync camera & spline parameter when checkpoint changes
  useEffect(() => {
    completedRef.current = false;
    const curve = splines[cameraSegment.splineId];
    const initialT =
      playbackStatus === 'paused_at_checkpoint' || playbackStatus === 'completed'
        ? cameraSegment.endT
        : cameraSegment.startT;
    progressTRef.current = initialT;

    const pos = curve.getPointAt(Math.max(0, Math.min(1, initialT)));
    const target = new THREE.Vector3();
    computeLookTarget(cameraSegment.splineId, curve, initialT, pos, checkpoint.scene, target);

    if (!initializedRef.current) {
      initializedRef.current = true;
      camera.position.copy(pos);
      currentLookRef.current.copy(target);
      camera.lookAt(target);
      if (controlsRef.current) {
        controlsRef.current.target.copy(target);
        controlsRef.current.update();
      }
    }

    if (greenActiveRef.current) {
      greenActiveRef.current = false;
      onGreenRef.current?.(false);
    }
  }, [checkpoint.id, checkpoint.scene, cameraSegment.splineId, cameraSegment.startT, cameraSegment.endT, splines, camera]);

  // Snap target when user skips animation or enters paused/completed state
  useEffect(() => {
    if (playbackStatus === 'paused_at_checkpoint' || playbackStatus === 'completed') {
      const curve = splines[cameraSegment.splineId];
      progressTRef.current = cameraSegment.endT;
      const pos = curve.getPointAt(Math.max(0, Math.min(1, cameraSegment.endT)));
      const target = new THREE.Vector3();
      computeLookTarget(
        cameraSegment.splineId,
        curve,
        cameraSegment.endT,
        pos,
        checkpoint.scene,
        target,
      );
      camera.position.copy(pos);
      currentLookRef.current.copy(target);
      camera.lookAt(target);
      if (controlsRef.current) {
        controlsRef.current.target.copy(target);
        controlsRef.current.update();
      }
      if (greenActiveRef.current) {
        greenActiveRef.current = false;
        onGreenRef.current?.(false);
      }
    }
  }, [playbackStatus, checkpoint.scene, cameraSegment.splineId, cameraSegment.endT, splines, camera]);

  useFrame((_, rawDelta) => {
    if (playbackStatus !== 'animating') {
      return;
    }

    const dt = Math.min(0.06, rawDelta);
    const { splineId, startT, endT, durationMs, greenLightRange } = cameraSegment;
    const curve = splines[splineId];
    const distance = Math.abs(endT - startT);

    if (distance < 0.0001 || durationMs <= 0) {
      const endPos = curve.getPointAt(Math.max(0, Math.min(1, endT)));
      computeLookTarget(splineId, curve, endT, endPos, checkpoint.scene, desiredLookRef.current);
      const blend = 1 - Math.exp(-8 * dt);
      camera.position.lerp(endPos, blend);
      currentLookRef.current.lerp(desiredLookRef.current, blend);
      camera.lookAt(currentLookRef.current);
      if (camera.position.distanceTo(endPos) < 0.08 && !completedRef.current) {
        completedRef.current = true;
        onCompleteRef.current();
      }
      return;
    }

    const currentT = progressTRef.current;
    const inGreenZone =
      greenLightRange !== undefined &&
      currentT >= greenLightRange[0] &&
      currentT <= greenLightRange[1];

    if (inGreenZone !== greenActiveRef.current) {
      greenActiveRef.current = inGreenZone;
      onGreenRef.current?.(inGreenZone);
    }

    // Male profile speeds up strictly inside Milain al-Akhdarain; Female profile stays calm.
    const paceFactor = inGreenZone && profile === 'male' ? 1.65 : 1;
    const direction = endT >= startT ? 1 : -1;
    const ratePerSec = distance / (durationMs / 1000);

    let nextT = currentT + direction * ratePerSec * dt * speedMultiplier * paceFactor;
    const reachedEnd = direction > 0 ? nextT >= endT : nextT <= endT;
    if (reachedEnd) {
      nextT = endT;
    }
    progressTRef.current = nextT;

    const clampedT = Math.max(0, Math.min(1, nextT));
    curve.getPointAt(clampedT, desiredPosRef.current);
    computeLookTarget(
      splineId,
      curve,
      clampedT,
      desiredPosRef.current,
      checkpoint.scene,
      desiredLookRef.current,
    );

    // Smoothly interpolate back onto the guided spline after user drag-to-orbit
    const smooth = 1 - Math.exp(-7.5 * dt);
    camera.position.lerp(desiredPosRef.current, smooth);
    currentLookRef.current.lerp(desiredLookRef.current, smooth);
    camera.lookAt(currentLookRef.current);

    if (controlsRef.current) {
      controlsRef.current.target.copy(currentLookRef.current);
    }

    if (reachedEnd && !completedRef.current) {
      completedRef.current = true;
      if (greenActiveRef.current) {
        greenActiveRef.current = false;
        onGreenRef.current?.(false);
      }
      onCompleteRef.current();
    }
  });

  const canOrbit =
    playbackStatus === 'paused_at_checkpoint' ||
    playbackStatus === 'wudu_break_drill' ||
    playbackStatus === 'completed';

  return (
    <OrbitControls
      ref={controlsRef}
      enabled={canOrbit}
      enableDamping
      dampingFactor={0.08}
      enablePan={false}
      minDistance={2.8}
      maxDistance={24}
      minPolarAngle={0.22}
      maxPolarAngle={Math.PI * 0.46}
    />
  );
}

export default PracticeCameraRig;
