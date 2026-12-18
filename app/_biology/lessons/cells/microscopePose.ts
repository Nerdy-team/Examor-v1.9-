// Where the opening's microscope stands at each moment (no React, so it can be tested): placed in the frame of the beings
// level's home camera, it turns on the bench, then its eyepiece's lens comes straight at the eye until its black fills
// the view. The lens and the eyepiece's way come from the model (sculta/models/microscope.sculta: keep them in step).

import * as THREE from "three";
import type { Vec3 } from "../../core/lesson";
import { lerp, ramp, seg } from "../../core/math";
import { T_INTO } from "./timing";

/** where the beings level's camera starts (the dive is aimed at it) */
export const BEINGS_CAMERA = { position: [0, 4.5, 76] as Vec3, target: [0, 1.4, 0] as Vec3 };

/** the model (metres, Y-up): its eyepiece lens's top face, and the way the eyepiece looks out (up, toward the arm) */
export const LENS = new THREE.Vector3(0, 0.3032, -0.0582);
/** scene units per metre: the 32 cm microscope stands about 17 units tall */
const SIZE = 55;
/** how far in front of the camera it stands, and its turn on the bench (radians about its upright) */
const AWAY = 52;
const TURN: [number, number] = [1.95, 2.45];
/** how far from the eye the lens ends (its black fills the whole view) */
export const LENS_END = 0.35;

export const HOME = new THREE.Matrix4()
  .lookAt(new THREE.Vector3(...BEINGS_CAMERA.position), new THREE.Vector3(...BEINGS_CAMERA.target), new THREE.Vector3(0, 1, 0))
  .setPosition(...BEINGS_CAMERA.position);

// at the end of the dive the eyepiece looks straight at the eye: turned to face it, then tipped 45° forward
const Q_END = new THREE.Quaternion()
  .setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 4)
  .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI));
const STAND = new THREE.Vector3(0, -0.16 * SIZE - 2.6, -AWAY);

const S = {
  q: new THREE.Quaternion(),
  q0: new THREE.Quaternion(),
  y: new THREE.Vector3(0, 1, 0),
  lens: new THREE.Vector3(),
  start: new THREE.Vector3(),
  p: new THREE.Vector3(),
  scale: new THREE.Vector3(SIZE, SIZE, SIZE),
};

/** the microscope's place at time t, in the home camera's frame (the camera looks down −z) */
export function poseAt(t: number, out: THREE.Matrix4) {
  const turn = lerp(TURN[0], TURN[1], ramp(t, 0, T_INTO[0]));
  S.q0.setFromAxisAngle(S.y, turn);
  const k = seg(t, T_INTO[0], T_INTO[1]);
  if (k <= 0) return out.compose(STAND, S.q0, S.scale);
  // the lens goes straight to the eye, coming nearer at a quickening pace, while the microscope turns round it
  const r = ramp(t, T_INTO[0], T_INTO[0] + 0.7 * (T_INTO[1] - T_INTO[0]));
  S.q.slerpQuaternions(S.q0, Q_END, r);
  S.start.copy(LENS).multiplyScalar(SIZE).applyQuaternion(S.q0).add(STAND);
  const d0 = -S.start.z;
  const d = d0 * Math.pow(LENS_END / d0, k * k);
  S.lens.set(lerp(S.start.x, 0, r), lerp(S.start.y, 0, r), -d);
  S.p.copy(LENS).multiplyScalar(SIZE).applyQuaternion(S.q);
  S.p.subVectors(S.lens, S.p);
  return out.compose(S.p, S.q, S.scale);
}
