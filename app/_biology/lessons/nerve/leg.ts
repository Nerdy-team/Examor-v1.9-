// The stretch reflex's shapes (units: about a centimetre; a diagram, the cord drawn much bigger than it is). A seated
// person's right leg seen from the side: the thigh level (hip at −x, knee at +x), the shank hanging from the knee. The
// shank turns about the knee when the leg kicks, so its skin and bones are apart from the thigh's. Beside the hip, a
// cross-section of the spinal cord, magnified, with its roots; the neurons run from there along one nerve to the thigh.

import * as THREE from "three";
import type { Vec3 } from "../../core/lesson";
import { smin, surfaceNets } from "../self/anatomy";

type Sdf = (x: number, y: number, z: number) => number;
function ellipsoid(x: number, y: number, z: number, c: Vec3, r: Vec3): number {
  const px = (x - c[0]) / r[0];
  const py = (y - c[1]) / r[1];
  const pz = (z - c[2]) / r[2];
  const k0 = Math.hypot(px, py, pz);
  const k1 = Math.hypot(px / r[0], py / r[1], pz / r[2]);
  return k1 > 1e-9 ? (k0 * (k0 - 1)) / k1 : -Math.min(...r);
}
function cone(x: number, y: number, z: number, a: Vec3, b: Vec3, r1: number, r2: number): number {
  const bx = b[0] - a[0];
  const by = b[1] - a[1];
  const bz = b[2] - a[2];
  const px = x - a[0];
  const py = y - a[1];
  const pz = z - a[2];
  const t = Math.max(0, Math.min(1, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz)));
  return Math.hypot(px - bx * t, py - by * t, pz - bz * t) - (r1 + (r2 - r1) * t);
}

export const HIP: Vec3 = [-24, 8, 0];
/** the knee's turning point (the shank's own origin) */
export const KNEE: Vec3 = [21, 8, 0];
/** how far the leg kicks (radians, about the knee) */
export const KICK = 0.5;

const kept = new Map<string, THREE.BufferGeometry>();
function keep(key: string, make: () => THREE.BufferGeometry) {
  let g = kept.get(key);
  if (!g) kept.set(key, (g = make()));
  return g;
}

/** the thigh with the buttock and the knee */
const thigh: Sdf = (x, y, z) => {
  let d = cone(x, y, z, [-23, 8, 0], [21, 8.2, 0], 7.4, 5.1);
  d = smin(d, ellipsoid(x, y, z, [-22.5, 7.6, 0], [7.6, 7.4, 7.8]), 2.5);
  d = smin(d, ellipsoid(x, y, z, [-4, 10.8, 0.6], [15, 4.2, 5.6]), 2.0);
  d = smin(d, ellipsoid(x, y, z, [21.8, 8, 0], [5.0, 5.2, 4.9]), 1.6);
  d = smin(d, ellipsoid(x, y, z, [25.0, 8.8, 0], [1.6, 2.3, 2.4]), 0.8);
  return d;
};
/** the shank and the foot, in the shank's own frame (origin at the knee, hanging down −y) */
const shank: Sdf = (x, y, z) => {
  let d = cone(x, y, z, [0.8, -2.5, 0], [0.4, -38, 0], 4.5, 2.5);
  d = smin(d, ellipsoid(x, y, z, [-1.3, -12, 0], [3.6, 8.4, 3.9]), 1.8);
  d = smin(d, ellipsoid(x, y, z, [1.9, -4.2, 0], [2.6, 2.6, 3.6]), 1.2);
  d = smin(d, cone(x, y, z, [-0.8, -39.6, 0], [11.5, -40.6, 0], 2.7, 1.9), 1.2);
  d = smin(d, ellipsoid(x, y, z, [-1.2, -40, 0], [2.5, 2.3, 2.6]), 0.8);
  return d;
};
export const thighSkin = () => keep("thigh", () => surfaceNets(thigh, [-31.5, -0.5, -8.5], [27.5, 16.5, 8.5], 0.35));
export const thighWire = () => keep("thighw", () => surfaceNets((x, y, z) => thigh(x, y, z) - 0.06, [-31.5, -0.5, -8.5], [27.5, 16.5, 8.5], 1.4));
export const shankSkin = () => keep("shank", () => surfaceNets(shank, [-6, -44, -6], [14.5, 0.5, 6], 0.32));
export const shankWire = () => keep("shankw", () => surfaceNets((x, y, z) => shank(x, y, z) - 0.06, [-6, -44, -6], [14.5, 0.5, 6], 1.3));

/** a muscle's belly: a spindle-shaped body between two ends, fattest in the middle */
export function bellyGeometry(len: number, r: number, flat = 0.82): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 24; i++) {
    const u = i / 24;
    pts.push(new THREE.Vector2(Math.max(0.05, r * Math.pow(Math.sin(Math.PI * u), 0.75)), (u - 0.5) * len));
  }
  const g = new THREE.LatheGeometry(pts, 32);
  g.rotateZ(-Math.PI / 2);
  g.scale(1, 1, flat);
  return g;
}

/** the quadriceps (on top of the femur) and the hamstring (under it): middle, length, thickness */
export const QUAD = { c: [-1.5, 11.6, 0.3] as Vec3, len: 38, r: 3.3 };
export const HAM = { c: [-3, 4.3, -0.2] as Vec3, len: 36, r: 2.9 };
/** the muscle spindle in the quadriceps (the receptor) */
export const SPINDLE: Vec3 = [2.5, 12.0, 1.9];
/** the patella and the patellar tendon's two ends (the lower one on the shank, in its own frame) */
export const PATELLA: Vec3 = [25.0, 9.2, 0];
export const TENDON_TOP: Vec3 = [25.4, 7.3, 0];
export const TENDON_LOW_LOCAL: Vec3 = [3.1, -4.9, 0];
/** where the hammer meets the tendon */
export const STRIKE: Vec3 = [26.9, 5.4, 0];

// ── the spinal cord, magnified (a cross-section facing the camera, dorsal side up, its roots to the right) ──

export const CORD: Vec3 = [-55, 20, 0];
/** how much bigger the section is drawn than its own numbers below (x, y of the cut) */
export const CORD_K = 1.3;
export const CORD_RX = 8.2 * CORD_K;
export const CORD_RY = 6.8 * CORD_K;
/** the cord's slice: from its back face to its front face (the cut, facing the camera) */
export const CORD_Z0 = 1;
export const CORD_Z1 = 5;
export const INSET_R = 11.6 * CORD_K;
/** a point of the cord's cross-section (x, y from its middle) on its cut face */
export const cw = (x: number, y: number, z = CORD_Z1 + 0.3): Vec3 => [CORD[0] + x * CORD_K, CORD[1] + y * CORD_K, z];

/** the grey matter: the butterfly (H) shape, dorsal horns up, ventral horns down */
export function greyShape(): THREE.Shape {
  const half: [number, number][] = [
    [0, 1.05],
    [1.0, 1.5],
    [2.2, 3.0],
    [3.1, 4.6],
    [3.9, 5.0],
    [4.2, 4.4],
    [3.5, 2.6],
    [3.3, 1.2],
    [3.95, 0.1],
    [4.75, -1.4],
    [4.75, -3.2],
    [3.7, -4.45],
    [2.2, -4.2],
    [1.1, -2.9],
    [0, -2.35],
  ];
  const pts = [...half, ...half.slice(1, -1).reverse().map(([x, y]): [number, number] => [-x, y])];
  const s = new THREE.Shape();
  const v = pts.map(([x, y]) => new THREE.Vector2(x * CORD_K, y * CORD_K));
  s.moveTo(v[0].x, v[0].y);
  s.splineThru([...v.slice(1), v[0]]);
  return s;
}

/** the roots: the dorsal one (with its ganglion) and the ventral one meet in the spinal nerve */
export const GANGLION: Vec3 = cw(11.8, 6.0, 3.6);
export const JUNCTION: Vec3 = cw(15.4, 1.8, 3.2);
const DORSAL_ROOT: Vec3[] = [cw(6.4, 5.4, 3.6), cw(9.4, 6.4, 3.6), GANGLION, cw(14.0, 4.4, 3.4), JUNCTION];
const VENTRAL_ROOT: Vec3[] = [cw(6.8, -2.6, 3.6), cw(10.5, -2.4, 3.5), cw(13.8, -0.4, 3.3), JUNCTION];
/** the nerve from the roots to the thigh, then its two branches (to the quadriceps above, the hamstring below) */
const NERVE: Vec3[] = [JUNCTION, [-32.4, 18.2, 2.9], [-27.6, 14.4, 2.6]];
const NERVE_UP: Vec3[] = [[-27.6, 14.4, 2.6], [-21, 13.6, 2.6], [-12, 13.2, 2.6], [-3, 13.1, 2.5]];
const NERVE_DOWN: Vec3[] = [[-27.6, 14.4, 2.6], [-24.2, 9.4, 2.5], [-18, 5.0, 2.4], [-9, 3.5, 2.3]];
export const SHEATHS: Vec3[][] = [DORSAL_ROOT, VENTRAL_ROOT, NERVE, NERVE_UP, NERVE_DOWN];

/** the neurons' cell bodies */
export const BODY_Q: Vec3 = cw(3.7, -2.75);
export const BODY_H: Vec3 = cw(1.9, -3.5);
export const BODY_I: Vec3 = cw(1.45, -0.6);
export const BODY_S: Vec3 = cw(11.8, 7.3, 3.8);
/** the motor end plates (where each motor neuron ends on its muscle) */
export const PLATE_Q: Vec3 = [6.5, 13.3, 2.3];
export const PLATE_H: Vec3 = [2.5, 3.2, 2.2];

/** the neurons, each a path the impulses follow (from where its message starts) */
export const PATHS: Record<"sensory" | "motorq" | "inter" | "motorh", Vec3[]> = {
  sensory: [SPINDLE, [-6, 12.85, 2.3], [-14, 13.35, 2.45], [-21, 13.75, 2.45], [-27.2, 14.75, 2.7], [-32.0, 18.6, 3.0], cw(15.1, 2.3, 3.35), cw(13.8, 4.9, 3.5), cw(11.8, 6.25, 3.7), cw(9.4, 6.65, 3.9), cw(6.9, 5.6, 5.1), cw(4.3, 4.1), cw(3.1, 1.6), cw(3.15, -0.9), cw(3.45, -2.05)],
  inter: [cw(3.1, 0.7), cw(2.3, -0.05), BODY_I, cw(1.35, -1.6), cw(1.65, -2.75)],
  motorq: [BODY_Q, cw(5.6, -2.55), cw(8.0, -2.35, 4.6), cw(11.0, -1.9, 3.9), cw(14.1, 0.6, 3.45), cw(15.4, 1.5, 3.25), [-32.7, 17.9, 2.85], [-27.6, 14.15, 2.6], [-21, 13.3, 2.7], [-12, 12.95, 2.7], [-2, 13.0, 2.55], PLATE_Q],
  motorh: [BODY_H, cw(4.0, -4.2), cw(8.0, -3.05, 4.6), cw(11.0, -2.55, 3.9), cw(14.2, 0.15, 3.45), cw(15.5, 1.15, 3.25), [-33.0, 17.5, 2.85], [-27.9, 13.7, 2.6], [-24.4, 9.2, 2.55], [-18.2, 4.8, 2.4], [-8, 3.4, 2.3], PLATE_H],
};
const curves = new Map<string, THREE.CatmullRomCurve3>();
export function curveOf(pts: Vec3[], key: string): THREE.CatmullRomCurve3 {
  let c = curves.get(key);
  if (!c) curves.set(key, (c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, "centripetal")));
  return c;
}
