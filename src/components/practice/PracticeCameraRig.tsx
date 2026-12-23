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
  isMoving: boolean;
  inGreenLights: boolean;
  pilgrimPos: THREE.Vector3;
  pilgrimYaw: number;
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
const TAWAF_CZ = 0;
const TAWAF_RX = 9.4;
const TAWAF_RZ = 9.6;
const WADA_RX = 11.4;
const WADA_RZ = 11.6;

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
        EYE_HEIGHT,
        TAWAF_CZ + WADA_RZ * Math.sin(theta),
      ),
    );
  }

  // Full journey from Miqat outside Mecca -> Bus highway across Tanah Haram border
  // -> Outer Haram Entrance Colonnade (First Sight across spacious courtyard!) -> Walk across Mataf to Hajar Aswad
  const miqatToHaram = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(-76.0, 2.8, 60.0), // t=0.00: Miqat prayer gate (outside Mecca)
      new THREE.Vector3(-69.5, 2.5, 55.0), // t~0.10: Miqat Niyyah & bus bay
      new THREE.Vector3(-61.5, 3.0, 49.0), // t~0.22: Departing Miqat by bus
      new THREE.Vector3(-49.0, 3.4, 39.5), // t~0.38: Crossing Tanah Haram border arch
      new THREE.Vector3(-34.5, 2.8, 29.0), // t~0.58: Haram Outer Bus Drop-off Plaza
      new THREE.Vector3(-21.2, 1.95, 19.2), // t~0.74: Inside Grand Haram Entrance (First Sight!)
      new THREE.Vector3(-7.5, 1.75, 12.2), // t~0.88: Crossing wide Mataf courtyard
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
      new THREE.Vector3(10.2, EYE_HEIGHT, 0.8),
      new THREE.Vector3(15.4, EYE_HEIGHT, 7.6),
      new THREE.Vector3(20.2, 1.85, 13.8),
      new THREE.Vector3(24.5, 2.25, 18.0),
    ],
    false,
    'catmullrom',
    0.5,
  );

  // Mas'a outbound lane: Safa (z=+18.0) -> Green Lights (z=+5.5..-5.5) -> Marwa (z=-18.0)
  const saiOutbound = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(24.5, 2.25, 18.0),
      new THREE.Vector3(22.7, EYE_HEIGHT, 13.0),
      new THREE.Vector3(22.7, EYE_HEIGHT, 5.5),
      new THREE.Vector3(22.7, EYE_HEIGHT, -5.5),
      new THREE.Vector3(22.7, EYE_HEIGHT, -13.0),
      new THREE.Vector3(24.5, 2.25, -18.0),
    ],
    false,
    'catmullrom',
    0.35,
  );

  // Mas'a return lane: Marwa (z=-18.0) -> Green Lights -> Safa (z=+18.0)
  const saiReturn = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(24.5, 2.25, -18.0),
      new THREE.Vector3(26.3, EYE_HEIGHT, -13.0),
      new THREE.Vector3(26.3, EYE_HEIGHT, -5.5),
      new THREE.Vector3(26.3, EYE_HEIGHT, 5.5),
      new THREE.Vector3(26.3, EYE_HEIGHT, 13.0),
      new THREE.Vector3(24.5, 2.25, 18.0),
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

interface ThirdPersonPose {
  pilgrimPos: THREE.Vector3;
  pilgrimYaw: number;
  camPos: THREE.Vector3;
  camLook: THREE.Vector3;
}

const _splinePos = new THREE.Vector3();
const _tangent = new THREE.Vector3();
const _forward = new THREE.Vector3();
const _toKaaba = new THREE.Vector3();
const _outward = new THREE.Vector3();

/**
 * Computes the pilgrim's grounded position & facing yaw, plus the elevated
 * 3rd-person chase camera behind the pilgrim's back so floor lines, Hijr Ismail,
 * Hajar Aswad line, Green Lights, and landmark tags remain clearly visible.
 */
function computeThirdPersonPose(
  splineId: PracticeSplineId,
  curve: THREE.CatmullRomCurve3,
  t: number,
  scene: PracticeCheckpoint['scene'],
  out: ThirdPersonPose,
): void {
  const clamped = Math.max(0, Math.min(1, t));
  curve.getPointAt(clamped, _splinePos);
  curve.getTangentAt(clamped, _tangent);

  // Horizontal tangent
  _tangent.y = 0;
  if (_tangent.lengthSq() < 1e-6) {
    _tangent.set(0, 0, -1);
  } else {
    _tangent.normalize();
  }

  // Grounded floor elevation (0 on flat terrain/Mataf/corridor, smoothly rises to 0.7 on Safa/Marwa mounds)
  let floorY = 0;
  if (splineId === 'haram_to_sai' || splineId === 'sai_outbound' || splineId === 'sai_return') {
    floorY = Math.max(0, Math.min(0.7, ((_splinePos.y - EYE_HEIGHT) / 0.6) * 0.7));
  }
  out.pilgrimPos.set(_splinePos.x, floorY, _splinePos.z);

  // Unit horizontal vector from pilgrim toward Kaaba (0, 0, 0)
  _toKaaba.set(-out.pilgrimPos.x, 0, -out.pilgrimPos.z);
  if (_toKaaba.lengthSq() > 1e-6) {
    _toKaaba.normalize();
  } else {
    _toKaaba.set(0, 0, -1);
  }
  _outward.copy(_toKaaba).negate();

  // ---- 1. Tawaf Orbit (Anti-clockwise, Kaaba strictly to the pilgrim's LEFT) ----
  if (splineId === 'tawaf_orbit') {
    _forward.copy(_tangent);
    out.pilgrimYaw = Math.atan2(_forward.x, _forward.z);

    // 3rd-person behind the pilgrim's back & slightly outward so both the pilgrim,
    // the Kaaba on their left, Hajar Aswad line, and Hijr Ismail are framed clearly.
    out.camPos
      .copy(out.pilgrimPos)
      .addScaledVector(_forward, -4.6)
      .addScaledVector(_outward, 1.5);
    out.camPos.y = floorY + 3.85;

    out.camLook
      .copy(out.pilgrimPos)
      .addScaledVector(_forward, 3.2)
      .addScaledVector(_toKaaba, 2.2);
    out.camLook.y = floorY + 1.35;
    return;
  }

  // ---- 2. Tawaf Wada' (Farewell wide orbit) ----
  if (splineId === 'wada_orbit') {
    _forward.copy(_tangent);
    out.pilgrimYaw = Math.atan2(_forward.x, _forward.z);

    out.camPos
      .copy(out.pilgrimPos)
      .addScaledVector(_forward, -4.8)
      .addScaledVector(_outward, 1.6);
    out.camPos.y = floorY + 4.0;

    out.camLook.set(0, 1.85, 0).lerp(out.pilgrimPos, 0.32);
    out.camLook.y = 1.6;
    return;
  }

  // ---- 3. Miqat -> Bus Highway -> Masjid al-Haram Entrance -> Mataf ----
  if (splineId === 'miqat_to_haram') {
    if (clamped < 0.16) {
      // Standing at Miqat courtyard facing the Miqat Ihram gate & waiting bus
      _forward.copy(_tangent);
      out.pilgrimYaw = Math.atan2(_forward.x, _forward.z);

      out.camPos.copy(out.pilgrimPos).addScaledVector(_forward, -4.3);
      out.camPos.y = floorY + 3.0;

      out.camLook.copy(out.pilgrimPos).addScaledVector(_forward, 5.5);
      out.camLook.y = floorY + 1.55;
      return;
    }

    if (clamped < 0.58) {
      // Bus ride along Mecca highway toward Tanah Haram border (camera trails behind coach bus)
      _forward.copy(_tangent);
      out.pilgrimYaw = Math.atan2(_forward.x, _forward.z);

      out.camPos.copy(out.pilgrimPos).addScaledVector(_forward, -5.0);
      out.camPos.y = 3.6;

      out.camLook.copy(out.pilgrimPos).addScaledVector(_forward, 9.0);
      out.camLook.y = 1.55;
      return;
    }

    // Entering Masjid al-Haram (First Sight of Kaaba) & walking across Mataf to Hajar Aswad line
    _forward.copy(clamped < 0.8 ? _toKaaba : _tangent);
    out.pilgrimYaw = Math.atan2(_forward.x, _forward.z);

    // Stay slightly below the 5.4 colonnade arcade beam so camera looks cleanly past pilgrim at Kaaba
    out.camPos.copy(out.pilgrimPos).addScaledVector(_forward, -4.4);
    out.camPos.y = floorY + 3.25;

    out.camLook.set(0, 2.0, 0).lerp(out.pilgrimPos, 0.25);
    out.camLook.y = 1.8;
    return;
  }

  // ---- 4. Post-Tawaf (Maqam Ibrahim -> Zamzam -> Approaching Safa) ----
  if (splineId === 'haram_to_sai') {
    if (scene === 'maqam_ibrahim' || scene === 'zamzam' || clamped < 0.68) {
      // Pilgrim faces Qibla (Kaaba) behind Maqam Ibrahim or at Zamzam
      _forward.copy(_toKaaba);
      out.pilgrimYaw = Math.atan2(_forward.x, _forward.z);

      out.camPos.copy(out.pilgrimPos).addScaledVector(_forward, -4.2);
      out.camPos.y = floorY + 3.2;

      out.camLook.set(0, 1.8, 0).lerp(out.pilgrimPos, 0.3);
      out.camLook.y = 1.5;
      return;
    }

    // Walking toward Safa mound
    _forward.copy(_tangent);
    out.pilgrimYaw = Math.atan2(_forward.x, _forward.z);

    out.camPos.copy(out.pilgrimPos).addScaledVector(_forward, -4.3);
    out.camPos.y = floorY + 3.2;

    out.camLook.copy(out.pilgrimPos).addScaledVector(_forward, 5.0);
    out.camLook.y = floorY + 1.3;
    return;
  }

  // ---- 5. Mas'a Sa'ie Outbound & Return Lanes ----
  // Along the corridor: walk forward with 3rd-person camera cleanly underneath the 4.15 green light arches.
  // At Safa / Marwa hilltops: smoothly turn the pilgrim & camera to face the Kaaba (Qibla).
  let qiblaBlend = 0;
  if (clamped <= 0.08) {
    qiblaBlend = 1 - clamped / 0.08;
  } else if (clamped >= 0.88) {
    qiblaBlend = (clamped - 0.88) / 0.12;
  }

  _forward.copy(_tangent).lerp(_toKaaba, qiblaBlend);
  if (_forward.lengthSq() < 1e-6) {
    _forward.copy(_toKaaba);
  } else {
    _forward.normalize();
  }
  out.pilgrimYaw = Math.atan2(_forward.x, _forward.z);

  const backDist = 4.5;
  // Keep corridor camera height around 3.15 so it glides cleanly below the 4.6 Green Light arch beams
  const camHeight = 3.15 + qiblaBlend * 0.35;
  out.camPos.copy(out.pilgrimPos).addScaledVector(_forward, -backDist);
  out.camPos.y = floorY + camHeight;

  const corridorLook = out.pilgrimPos.clone().addScaledVector(_tangent, 7.0);
  corridorLook.y = floorY + 1.25;
  const kaabaLook = new THREE.Vector3(0, 2.1, 0).lerp(out.pilgrimPos, 0.35);
  kaabaLook.y = 1.75;
  out.camLook.lerpVectors(corridorLook, kaabaLook, qiblaBlend);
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
  const currentLookRef = useRef(new THREE.Vector3(-70, 1.5, 55));
  const poseRef = useRef<ThirdPersonPose>({
    pilgrimPos: new THREE.Vector3(-76, 0, 60),
    pilgrimYaw: 0,
    camPos: new THREE.Vector3(-79.5, 3.0, 62.5),
    camLook: new THREE.Vector3(-70, 1.5, 55),
  });
  const initializedRef = useRef(false);

  const onCompleteRef = useRef(onSegmentComplete);
  onCompleteRef.current = onSegmentComplete;
  const onGreenRef = useRef(onGreenLightChange);
  onGreenRef.current = onGreenLightChange;
  const onBusRef = useRef(onBusTransitChange);
  onBusRef.current = onBusTransitChange;

  const { cameraSegment } = checkpoint;

  // Sync camera & pilgrim pose when checkpoint changes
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
    const pose = poseRef.current;
    computeThirdPersonPose(cameraSegment.splineId, curve, initialT, checkpoint.scene, pose);

    motionRef.current.splineId = cameraSegment.splineId;
    motionRef.current.t = initialT;
    motionRef.current.isBusMoving = isBus && playbackStatus === 'animating';
    motionRef.current.isMoving = playbackStatus === 'animating';
    motionRef.current.inGreenLights = false;
    motionRef.current.pilgrimPos.copy(pose.pilgrimPos);
    motionRef.current.pilgrimYaw = pose.pilgrimYaw;

    if (!initializedRef.current) {
      initializedRef.current = true;
      camera.position.copy(pose.camPos);
      currentLookRef.current.copy(pose.camLook);
      camera.lookAt(pose.camLook);
      if (controlsRef.current) {
        controlsRef.current.target.set(
          pose.pilgrimPos.x,
          pose.pilgrimPos.y + 1.35,
          pose.pilgrimPos.z,
        );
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
    if (
      playbackStatus === 'paused_at_checkpoint' ||
      playbackStatus === 'completed' ||
      playbackStatus === 'wudu_break_drill'
    ) {
      const curve = splines[cameraSegment.splineId];
      const snapT =
        playbackStatus === 'wudu_break_drill' ? progressTRef.current : cameraSegment.endT;
      progressTRef.current = snapT;

      const pose = poseRef.current;
      computeThirdPersonPose(cameraSegment.splineId, curve, snapT, checkpoint.scene, pose);

      motionRef.current.splineId = cameraSegment.splineId;
      motionRef.current.t = snapT;
      motionRef.current.isBusMoving = false;
      motionRef.current.isMoving = false;
      motionRef.current.inGreenLights = false;
      motionRef.current.pilgrimPos.copy(pose.pilgrimPos);
      motionRef.current.pilgrimYaw = pose.pilgrimYaw;

      camera.position.copy(pose.camPos);
      currentLookRef.current.copy(pose.camLook);
      camera.lookAt(pose.camLook);
      if (controlsRef.current) {
        // Orbit around the pilgrim when paused so dragging smoothly inspects surroundings
        controlsRef.current.target.set(
          pose.pilgrimPos.x,
          pose.pilgrimPos.y + 1.35,
          pose.pilgrimPos.z,
        );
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
    const pose = poseRef.current;

    if (distance < 0.0001 || durationMs <= 0) {
      computeThirdPersonPose(splineId, curve, endT, checkpoint.scene, pose);
      motionRef.current.splineId = splineId;
      motionRef.current.t = endT;
      motionRef.current.isMoving = false;
      motionRef.current.isBusMoving = false;
      motionRef.current.pilgrimPos.copy(pose.pilgrimPos);
      motionRef.current.pilgrimYaw = pose.pilgrimYaw;

      const blend = 1 - Math.exp(-8 * dt);
      camera.position.lerp(pose.camPos, blend);
      currentLookRef.current.lerp(pose.camLook, blend);
      camera.lookAt(currentLookRef.current);
      if (camera.position.distanceTo(pose.camPos) < 0.12 && !completedRef.current) {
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
    computeThirdPersonPose(splineId, curve, clampedT, checkpoint.scene, pose);

    motionRef.current.splineId = splineId;
    motionRef.current.t = clampedT;
    motionRef.current.isBusMoving =
      splineId === 'miqat_to_haram' && clampedT >= 0.16 && clampedT < 0.58;
    motionRef.current.isMoving = !reachedEnd;
    motionRef.current.inGreenLights = inGreenZone;
    motionRef.current.pilgrimPos.copy(pose.pilgrimPos);
    motionRef.current.pilgrimYaw = pose.pilgrimYaw;

    // Smoothly interpolate back onto the guided 3rd-person chase camera
    const smooth = 1 - Math.exp(-7.5 * dt);
    camera.position.lerp(pose.camPos, smooth);
    currentLookRef.current.lerp(pose.camLook, smooth);
    camera.lookAt(currentLookRef.current);

    if (controlsRef.current) {
      controlsRef.current.target.set(
        pose.pilgrimPos.x,
        pose.pilgrimPos.y + 1.35,
        pose.pilgrimPos.z,
      );
    }

    if (reachedEnd && !completedRef.current) {
      completedRef.current = true;
      motionRef.current.isMoving = false;
      motionRef.current.inGreenLights = false;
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
      maxDistance={26}
      minPolarAngle={0.2}
      maxPolarAngle={Math.PI * 0.45}
    />
  );
}

export default PracticeCameraRig;
