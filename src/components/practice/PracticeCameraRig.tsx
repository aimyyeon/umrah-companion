import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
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

export interface PracticeMotionState {
  splineId: PracticeSplineId;
  t: number;
  isBusMoving: boolean;
}

export interface PracticeCameraRigProps {
  checkpoint: PracticeCheckpoint;
  playbackStatus: PracticeSessionState['playbackStatus'];
  speedMultiplier: 1 | 2;
  profile: Profile;
  motionRef: MutableRefObject<PracticeMotionState>;
  onSegmentComplete: () => void;
  onGreenLightChange?: (active: boolean) => void;
  onBusTransitChange?: (active: boolean) => void;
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
 * - Miqat station (OUTSIDE Mecca / Tanah Haram border): (-60, 0, 46)
 * - Tanah Haram Border Archway along Mecca highway: (-37, 0, 29)
 * - Haram Outer Bus Drop-off Plaza: (-24, 0, 19.5)
 * - Grand Masjid al-Haram Entrance Colonnade (First Sight of Kaaba ~21 units away!): (-15.2, 0, 13.8)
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

  // Full journey from Miqat outside Mecca -> Bus highway across Tanah Haram border
  // -> Outer Haram Entrance Colonnade (First Sight far away!) -> Walk across Mataf to Hajar Aswad
  // Segment breakdown:
  // - t = 0.00..0.07: Miqat Mosque / Pre-Ihram gate (-60, 46)
  // - t = 0.07..0.16: Miqat Ihram line & waiting Pilgrim Bus (-52, 40)
  // - t = 0.16..0.58: Bus drives down highway through Tanah Haram border (-37, 29) -> Haram Outer Plaza (-24, 19.5)
  // - t = 0.58..0.74: Walk from plaza into Grand Haram Entrance Colonnade (-15.2, 13.8) — First Sight of Kaaba ~21 units away!
  // - t = 0.74..1.00: Walk across wide Mataf floor from Entrance -> Hajar Aswad green start line (4.38, 4.17)
  const miqatToHaram = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(-62.0, 2.8, 47.5), // t=0.00: Miqat prayer gate (outside Mecca)
      new THREE.Vector3(-56.0, 2.5, 43.0), // t~0.10: Miqat Niyyah & bus bay
      new THREE.Vector3(-48.5, 3.0, 37.5), // t~0.22: Departing Miqat by bus
      new THREE.Vector3(-37.0, 3.4, 29.0), // t~0.38: Crossing Tanah Haram border arch
      new THREE.Vector3(-24.5, 2.8, 20.0), // t~0.58: Haram Outer Bus Drop-off Plaza
      new THREE.Vector3(-15.2, 1.95, 13.8), // t~0.74: Inside Grand Haram Entrance (First Sight — far from Kaaba!)
      new THREE.Vector3(-5.5, 1.75, 8.6), // t~0.88: Crossing wide Mataf courtyard
      new THREE.Vector3(tawafStart.x, EYE_HEIGHT, tawafStart.z), // t=1.00: Hajar Aswad start line
    ],
    false,
    'catmullrom',
    0.35,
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
    if (clamped < 0.16) {
      // At Miqat outside Mecca: look toward the Miqat Ihram gate & waiting pilgrim bus
      curve.getPointAt(Math.min(0.24, clamped + 0.09), out);
      out.y = 1.7;
    } else if (clamped < 0.58) {
      // Bus journey along Mecca highway: follow the moving bus driving toward the Haram horizon
      curve.getPointAt(Math.min(0.64, clamped + 0.08), out);
      out.y = 1.6;
    } else if (clamped < 0.76) {
      // Entering Masjid al-Haram Entrance Colonnade: look straight across the wide courtyard
      // at the Kaaba appearing majestically in the distance (~21 units away!)
      out.set(0, 2.15, 0);
    } else {
      // Walking across the Mataf to Hajar Aswad line: smoothly look toward the Kaaba
      out.set(0, 1.9, 0);
    }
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
  motionRef,
  onSegmentComplete,
  onGreenLightChange,
  onBusTransitChange,
}: PracticeCameraRigProps) {
  const { camera } = useThree();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const splines = useMemo(() => buildPracticeSplines(), []);

  const progressTRef = useRef(checkpoint.cameraSegment.startT);
  const completedRef = useRef(false);
  const greenActiveRef = useRef(false);
  const busActiveRef = useRef(false);
  const currentLookRef = useRef(new THREE.Vector3(-54, 1.7, 41));
  const desiredPosRef = useRef(new THREE.Vector3());
  const desiredLookRef = useRef(new THREE.Vector3());
  const initializedRef = useRef(false);

  const onCompleteRef = useRef(onSegmentComplete);
  onCompleteRef.current = onSegmentComplete;
  const onGreenRef = useRef(onGreenLightChange);
  onGreenRef.current = onGreenLightChange;
  const onBusRef = useRef(onBusTransitChange);
  onBusRef.current = onBusTransitChange;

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

    const isBus =
      cameraSegment.splineId === 'miqat_to_haram' && initialT >= 0.16 && initialT <= 0.58;
    motionRef.current = {
      splineId: cameraSegment.splineId,
      t: initialT,
      isBusMoving: isBus && playbackStatus === 'animating',
    };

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
    if (busActiveRef.current !== (isBus && playbackStatus === 'animating')) {
      busActiveRef.current = isBus && playbackStatus === 'animating';
      onBusRef.current?.(busActiveRef.current);
    }
  }, [
    checkpoint.id,
    checkpoint.scene,
    cameraSegment.splineId,
    cameraSegment.startT,
    cameraSegment.endT,
    splines,
    camera,
    motionRef,
  ]);

  // Snap target when user skips animation or enters paused/completed state
  useEffect(() => {
    if (playbackStatus === 'paused_at_checkpoint' || playbackStatus === 'completed') {
      const curve = splines[cameraSegment.splineId];
      progressTRef.current = cameraSegment.endT;
      motionRef.current = {
        splineId: cameraSegment.splineId,
        t: cameraSegment.endT,
        isBusMoving: false,
      };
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
      if (busActiveRef.current) {
        busActiveRef.current = false;
        onBusRef.current?.(false);
      }
    }
  }, [
    playbackStatus,
    checkpoint.scene,
    cameraSegment.splineId,
    cameraSegment.endT,
    splines,
    camera,
    motionRef,
  ]);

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

    const isBusNow = splineId === 'miqat_to_haram' && currentT >= 0.16 && currentT < 0.58;
    if (isBusNow !== busActiveRef.current) {
      busActiveRef.current = isBusNow;
      onBusRef.current?.(isBusNow);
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
    motionRef.current = {
      splineId,
      t: clampedT,
      isBusMoving: splineId === 'miqat_to_haram' && clampedT >= 0.16 && clampedT < 0.58,
    };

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
      if (busActiveRef.current) {
        busActiveRef.current = false;
        onBusRef.current?.(false);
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
      maxDistance={32}
      minPolarAngle={0.2}
      maxPolarAngle={Math.PI * 0.46}
    />
  );
}

export default PracticeCameraRig;
