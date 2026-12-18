// The plasma membrane, its shapes (units: nm), after the textbooks' fluid mosaic model: built once and kept.
// Phospholipids: a round head and two thin wavy tails (one bent where it has a double bond). Cholesterol: a small
// flat rigid ring with a short tail. Proteins: lumpy crumpled globules (glycoprotein, peripheral), smooth glossy
// capsules with a seam (integral), two ribbed halves round a pore (channel). Sugar chains: beads on branching chains.

import * as THREE from "three";
import { mergeBufferGeometries, mergeVertices } from "three-stdlib";
import type { Vec3 } from "../../core/lesson";
import { rng } from "../../core/math";

export const HEAD_R = 0.42;
/** the heads' centres: +HEAD_Y on the outer face, −HEAD_Y on the inner */
export const HEAD_Y = 2.35;
export const X0 = -20;
export const X1 = 20;
export const Z0 = -5.6;
export const Z1 = 5.6;
const DX = 0.86;
const DZ = 0.745;

export const HEAD_COLORS = ["#b3172f", "#c4243d", "#d1354c", "#a2142b", "#bd1e37"];
export const TAIL_COLOR = "#dc9f24";
export const CHOL_COLOR = "#f4d21a";
export const INTEGRAL_COLOR = "#2b80e6";
export const CHANNEL_COLOR = "#2f9f45";
export const GLYCO_COLOR = "#6a3fe2";
export const PERIPHERAL_COLOR = "#6a38d0";
export const PERIPHERAL_B_COLOR = "#2f6fdc";
export const SUGAR_COLOR = "#9fd12e";
export const GLYCO_SUGAR_COLOR = "#a660f0";
export const GLYCOLIPID_HEAD = "#f2a01c";
export const CYTO_COLOR = "#c4522c";

// ── where things are (x, z on the membrane) ──
export const SPOT = {
  glycolipid: [-14.5, 1.4],
  glycoprotein: [-8, -0.6],
  integralA: [-2, 4.75],
  channel: [3.8, 4.9],
  integralB: [11, 0.4],
  peripheralA: [-9.6, 4.5],
  peripheralB: [8.2, 4.3],
} as const satisfies Record<string, readonly [number, number]>;

/** the places with no phospholipid: a protein (or the glycolipid) is there, on one face or both */
export const FOOT: { x: number; z: number; r: number; top: boolean; bottom: boolean }[] = [
  { x: SPOT.integralA[0], z: SPOT.integralA[1], r: 1.75, top: true, bottom: true },
  { x: SPOT.integralB[0], z: SPOT.integralB[1], r: 1.75, top: true, bottom: true },
  { x: SPOT.channel[0], z: SPOT.channel[1], r: 1.85, top: true, bottom: true },
  { x: SPOT.glycoprotein[0], z: SPOT.glycoprotein[1], r: 1.45, top: true, bottom: false },
  { x: SPOT.glycolipid[0], z: SPOT.glycolipid[1], r: 0.45, top: true, bottom: false },
];
const free = (x: number, z: number, top: boolean, pad: number) => FOOT.every((f) => !(top ? f.top : f.bottom) || Math.hypot(x - f.x, z - f.z) > f.r + pad);

export interface Lipid {
  x: number;
  z: number;
  /** +1 outer layer, −1 inner */
  s: 1 | -1;
  /** its tails' shape: 0 straight, 1 and 2 one tail bent */
  v: 0 | 1 | 2;
  ph: number;
  turn: number;
  color: string;
}

/** the phospholipids of both layers, packed as tight as balls can be */
export const LIPIDS: Lipid[] = (() => {
  const r = rng(41);
  const out: Lipid[] = [];
  const rows = Math.floor((Z1 - Z0) / DZ + 1e-6) + 1;
  for (const s of [1, -1] as const)
    for (let j = 0; j < rows; j++)
      for (let i = 0; ; i++) {
        const x = X0 + (i + (j % 2 ? 0.5 : 0)) * DX + (r() - 0.5) * 0.06;
        if (x > X1 + 1e-6) break;
        const z = Z0 + j * DZ + (r() - 0.5) * 0.05;
        const v = (r() < 0.55 ? 0 : r() < 0.5 ? 1 : 2) as 0 | 1 | 2;
        const ph = r() * Math.PI * 2;
        const turn = r() * Math.PI * 2;
        const color = HEAD_COLORS[Math.floor(r() * HEAD_COLORS.length)];
        if (free(x, z, s > 0, HEAD_R * 0.55)) out.push({ x, z, s, v, ph, turn, color });
      }
  return out;
})();

/** cholesterol among the tails of both layers (more toward the cut edges, where it is seen) */
export const CHOLESTEROL: { p: Vec3; turn: number; tilt: number }[] = (() => {
  const r = rng(77);
  const out: { p: Vec3; turn: number; tilt: number }[] = [];
  for (const s of [1, -1])
    for (let k = 0; k < 46; k++) {
      const edge = r() < 0.75;
      const x = X0 + 0.6 + r() * (X1 - X0 - 1.2);
      const z = edge ? Z1 - 0.35 - r() * 1.1 : Z0 + 0.4 + r() * (Z1 - Z0 - 0.8);
      if (!free(x, z, s > 0, 0.5)) continue;
      out.push({ p: [x, s * 1.3, z], turn: r() * Math.PI * 2, tilt: (r() - 0.5) * 0.3 });
    }
  // the one named (at the front edge, in the outer layer)
  out.push({ p: [-5.4, 1.3, Z1 - 0.3], turn: 0.4, tilt: 0.05 });
  return out;
})();
export const CHOL_NAMED: Vec3 = [-5.4, 1.3, Z1 - 0.3];

// ── shapes ──
const cache = new Map<string, THREE.BufferGeometry>();
function keep<T extends THREE.BufferGeometry>(key: string, make: () => T): T {
  const hit = cache.get(key);
  if (hit) return hit as T;
  const g = make();
  cache.set(key, g);
  return g;
}

export const headGeometry = () => keep("head", () => new THREE.IcosahedronGeometry(1, 3));

/**
 * A phospholipid's two tails, in its own frame (its head's centre at 0, the tails going down −y to the bilayer's middle):
 * wavy (the zigzag of the carbon chain), a little apart; `bent` (−1, +1): that tail bent half-way (a double bond).
 */
export function tailGeometry(bent: -1 | 0 | 1) {
  return keep(`tails|${bent}`, () => {
    const top = -0.3;
    const len = HEAD_Y - 0.1 + top;
    const parts = [-1, 1].map((side) => {
      const pts: THREE.Vector3[] = [];
      const n = 12;
      for (let k = 0; k <= n; k++) {
        const f = k / n;
        let x = side * (0.07 + 0.11 * Math.min(1, f * 4)) + (k > 1 ? (k % 2 ? 0.05 : -0.05) : 0);
        if (side === bent && f > 0.42) x += side * 0.2 * Math.min(1, (f - 0.42) * 4);
        pts.push(new THREE.Vector3(x, top - f * len, k > 1 ? (k % 2 ? 0.025 : -0.025) : 0));
      }
      return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, "centripetal"), 44, 0.034, 5, false);
    });
    return mergeBufferGeometries(parts)!;
  });
}

/** cholesterol: a flat rigid ring plate (its four rings), a small head (OH) on top, a short tail under it */
export function cholesterolGeometry() {
  return keep("chol", () => {
    const plate = new THREE.CapsuleGeometry(0.11, 0.42, 4, 12);
    plate.scale(1.6, 1, 0.7);
    const oh = new THREE.SphereGeometry(0.11, 12, 8);
    oh.translate(0, 0.38, 0);
    const tail = new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([new THREE.Vector3(0, -0.38, 0), new THREE.Vector3(0.05, -0.55, 0.02), new THREE.Vector3(-0.04, -0.72, 0), new THREE.Vector3(0.03, -0.86, 0)]),
      12,
      0.045,
      5,
      false,
    );
    [plate, oh, tail].forEach((g) => {
      g.deleteAttribute("uv");
    });
    return mergeBufferGeometries([plate, oh, tail])!;
  });
}

// ridged noise: creases all over (a protein's crumpled surface)
const DIRS = (() => {
  const r = rng(5);
  return Array.from({ length: 16 }, (_, k) => {
    const v = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize();
    return { v, f: 2.2 + k * 0.55, a: 1 / (1 + k * 0.28), p: r() * 6.28 };
  });
})();
function crumple(n: THREE.Vector3, seed: number): number {
  let s = 0;
  for (const d of DIRS) s += d.a * (0.5 - Math.abs(Math.sin(n.dot(d.v) * d.f + d.p + seed * 1.3)));
  return s / 4;
}

/** a crumpled globule (radii rx, ry, rz) */
export function lumpGeometry(key: string, rx: number, ry: number, rz: number, amp: number, seed: number, detail = 36) {
  return keep(`lump|${key}`, () => {
    let g: THREE.BufferGeometry = new THREE.IcosahedronGeometry(1, detail);
    g.deleteAttribute("normal");
    g.deleteAttribute("uv");
    g = mergeVertices(g);
    const p = g.attributes.position as THREE.BufferAttribute;
    const v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).normalize();
      const k = 1 + amp * crumple(v, seed) + 0.05 * Math.sin(v.x * 3 + seed) * Math.cos(v.z * 2.5 - seed);
      p.setXYZ(i, v.x * rx * k, v.y * ry * k, v.z * rz * k);
    }
    g.computeVertexNormals();
    return g;
  });
}

/** an integral protein: a smooth tall capsule (higher than the bilayer is thick), a seam down it and fine ribs */
export function integralGeometry() {
  return keep("integral", () => {
    let g: THREE.BufferGeometry = new THREE.CapsuleGeometry(1, 5.6, 14, 56);
    g.deleteAttribute("normal");
    g.deleteAttribute("uv");
    g = mergeVertices(g);
    const p = g.attributes.position as THREE.BufferAttribute;
    const v = new THREE.Vector3();
    const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const th = Math.atan2(v.z, v.x);
      const side = Math.min(1, Math.hypot(v.x, v.z) * 1.5);
      const tw = th + v.y * 0.09;
      const groove = 0.12 * Math.exp(-(wrap(tw - Math.PI / 2) ** 2) / 0.015) + 0.08 * Math.exp(-(wrap(tw + Math.PI / 2) ** 2) / 0.015);
      const k = 1 - side * (groove + 0.1 * (1 - Math.abs(Math.cos(tw * 3.5))) - 0.025 * Math.sin(v.y * 1.4 + th * 2));
      p.setXYZ(i, v.x * 1.5 * k, v.y, v.z * 1.2 * k);
    }
    g.computeVertexNormals();
    return g;
  });
}

/** one half of a channel protein: a tall ribbed lobe (the two halves stand round the pore) */
export function channelHalfGeometry() {
  return keep("channelHalf", () => {
    let g: THREE.BufferGeometry = new THREE.IcosahedronGeometry(1, 30);
    g.deleteAttribute("normal");
    g.deleteAttribute("uv");
    g = mergeVertices(g);
    const p = g.attributes.position as THREE.BufferAttribute;
    const v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).normalize();
      const th = Math.atan2(v.z, v.x);
      const k = 1 + 0.045 * Math.sin(th * 9) * (1 - v.y * v.y) + 0.35 * crumple(v, 9) * 0.25;
      p.setXYZ(i, v.x * 1.3 * k, v.y * 3.5 * (1 + 0.02 * Math.sin(th * 3)), v.z * 1.5 * k);
    }
    g.computeVertexNormals();
    return g;
  });
}

/** a filament of the cytoskeleton */
export function filamentGeometry(key: string, pts: Vec3[], r: number, wave = 0.3) {
  return keep(`fil|${key}`, () => {
    const base = new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q)));
    const n = pts.length * 5;
    const wavy = Array.from({ length: n + 1 }, (_, i) => {
      const p = base.getPoint(i / n);
      const s = i === 0 || i === n ? 0 : wave;
      return p.add(new THREE.Vector3(Math.sin(i * 0.7 + pts.length) * s, Math.cos(i * 0.9) * s * 0.6, Math.sin(i * 0.55 + 1) * s));
    });
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(wavy), n * 6, r, 6, false);
  });
}

/** the cytoskeleton under the membrane: long filaments and the ones that hold the proteins */
export const FILAMENTS: { pts: Vec3[]; r: number }[] = [
  { pts: [[-22, -5.4, 2.5], [-15, -5.9, 4.2], [-9.6, -5.2, 4.9], [-3, -6.1, 6.4], [3.8, -5.5, 5.4], [10, -6.3, 6.8], [17, -5.7, 5.6], [23, -6.2, 6.4]], r: 0.081 },
  { pts: [[-21, -6.7, 6.8], [-14, -7.4, 8.4], [-7, -6.8, 9.2], [0, -7.6, 10], [7, -7, 9.4], [14, -7.8, 10.2], [22, -7.2, 9.6]], r: 0.074 },
  { pts: [[-21, -4.6, -2.5], [-12, -5, -0.6], [-3, -4.5, -1.6], [6, -4.9, 0.6], [14, -4.6, -1], [22, -5, 0.2]], r: 0.068 },
  { pts: [[-16, -4.2, -4.5], [-11, -5.6, 0.6], [-8.5, -6.6, 5.4], [-7.6, -8, 10.5], [-7, -9.4, 14]], r: 0.062 },
  { pts: [[4, -4.2, -3.5], [4.6, -5.6, 1.4], [6, -6.8, 6.2], [8.4, -8.6, 11.5]], r: 0.062 },
  { pts: [[13, -4.4, -4], [12, -5.1, 0.2], [13.5, -6.5, 5.2], [16, -8.2, 10]], r: 0.062 },
  { pts: [[-19, -6.2, 0], [-16, -7, 4.4], [-18, -8.2, 9], [-20, -9.6, 13]], r: 0.056 },
  // to the proteins: the peripheral ones, the channel, the integral ones
  { pts: [[-9.6, -4.3, 4.5], [-9.2, -5.1, 4.8], [-9.6, -5.25, 4.9]], r: 0.056 },
  { pts: [[SPOT.channel[0], -4.6, SPOT.channel[1]], [3.9, -5.1, 4.8], [3.8, -5.5, 5.4]], r: 0.05 },
  { pts: [[SPOT.integralA[0], -3.9, SPOT.integralA[1]], [-2.4, -5, 5], [-3, -6.1, 6.4]], r: 0.05 },
  { pts: [[SPOT.integralB[0], -3.9, SPOT.integralB[1]], [11.6, -4.6, 0.3], [12.4, -5, 0.4], [14, -4.6, -1]], r: 0.05 },
  { pts: [[SPOT.peripheralB[0], -4.3, SPOT.peripheralB[1]], [8.8, -5.4, 5.6], [10, -6.3, 6.8]], r: 0.05 },
  { pts: [[-12, -5, -0.6], [-13.5, -6.2, 2.6], [-15, -5.9, 4.2]], r: 0.043 },
  { pts: [[6, -4.9, 0.6], [7.5, -6, 3.6], [10, -6.3, 6.8]], r: 0.043 },
  { pts: [[-22, -8.4, 4], [-16, -8.8, 6.6], [-11, -8.2, 8.8], [-5, -9, 11.6]], r: 0.05 },
  { pts: [[2, -6.2, 6], [0, -8, 9.2], [-2, -9.6, 12.4]], r: 0.05 },
  { pts: [[14, -6.6, 6.6], [17, -8, 8.4], [20, -9.4, 11]], r: 0.05 },
  { pts: [[-5.6, -6.2, 6.8], [-4, -7.4, 8.8], [0, -7.6, 10]], r: 0.045 },
  { pts: [[8, -4.6, -3], [9, -5.6, 0.4], [7.6, -6.6, 3.4], [7, -7, 9.4]], r: 0.05 },
];

// ── sugar chains: beads on branching chains ──
export interface Branch {
  n: number;
  /** turned from the chain it leaves: about z, then about x (radians) */
  turn?: [number, number];
  /** a gentle curve at each bead (about z) */
  bend?: number;
  /** leaves its chain after this bead (default: the last) */
  at?: number;
  kids?: Branch[];
}
export const BEAD_R = 0.22;
const STEP = 0.4;

/** the beads of a chain from `base` going `dir`, each with its distance from the base (in beads) */
export function beads(base: Vec3, spec: Branch, dir: Vec3 = [0, 1, 0]): { p: Vec3; g: number }[] {
  const out: { p: Vec3; g: number }[] = [];
  const grow = (from: THREE.Vector3, d: THREE.Vector3, b: Branch, g0: number) => {
    const dd = d.clone();
    if (b.turn) dd.applyAxisAngle(new THREE.Vector3(0, 0, 1), b.turn[0]).applyAxisAngle(new THREE.Vector3(1, 0, 0), b.turn[1]);
    const p = from.clone();
    const at: THREE.Vector3[] = [];
    const dirs: THREE.Vector3[] = [];
    for (let i = 0; i < b.n; i++) {
      if (b.bend) dd.applyAxisAngle(new THREE.Vector3(0, 0, 1), b.bend);
      p.addScaledVector(dd, STEP);
      out.push({ p: [p.x, p.y, p.z], g: g0 + i + 1 });
      at.push(p.clone());
      dirs.push(dd.clone());
    }
    for (const k of b.kids ?? []) {
      const i = Math.min(b.n - 1, k.at ?? b.n - 1);
      grow(at[i], dirs[i], k, g0 + i + 1);
    }
  };
  grow(new THREE.Vector3(...base), new THREE.Vector3(...dir).normalize(), spec, 0);
  return out.sort((a, b) => a.g - b.g);
}

/** the glycoprotein's chain: a stem, two arms, each forked */
export const GLYCO_CHAIN: Branch = {
  n: 3,
  kids: [
    { n: 3, turn: [0.62, 0.1], kids: [{ n: 2, turn: [0.5, 0] }, { n: 2, turn: [-0.45, 0.35] }] },
    { n: 3, turn: [-0.62, -0.1], kids: [{ n: 2, turn: [-0.5, 0] }, { n: 2, turn: [0.45, -0.35] }] },
  ],
};
/** the long chain on the integral protein: curving up, branched near its top and once on the way */
export const LONG_CHAIN: Branch = {
  n: 8,
  bend: -0.07,
  kids: [
    { n: 2, at: 3, turn: [-0.95, 0.2] },
    { n: 4, turn: [-0.5, 0], bend: -0.05, kids: [{ n: 2, turn: [-0.6, 0.2] }, { n: 2, at: 1, turn: [0.7, -0.3] }] },
    { n: 3, turn: [0.6, 0.1], kids: [{ n: 2, turn: [0.5, 0] }] },
  ],
};
/** the glycolipid's chain: straight up, beads off its side */
export const LIPID_CHAIN: Branch = {
  n: 5,
  bend: 0.03,
  kids: [
    { n: 2, at: 1, turn: [0.9, 0] },
    { n: 2, at: 3, turn: [-0.9, 0.2] },
    { n: 3, turn: [0.55, 0], kids: [{ n: 2, turn: [0.6, 0] }] },
    { n: 2, turn: [-0.6, -0.2] },
  ],
};
/** a short chain on the far integral protein */
export const SHORT_CHAIN: Branch = { n: 2, kids: [{ n: 2, turn: [0.6, 0] }, { n: 2, turn: [-0.6, 0.2] }] };

// the globules, the same in the scene and in the windows
export const glycoGeometry = () => lumpGeometry("glyco", 1.55, 1.3, 1.45, 0.55, 3);
export const peripheralGeometry = () => lumpGeometry("periA", 1.4, 1.1, 1.3, 0.5, 7);
export const peripheralBGeometry = () => lumpGeometry("periB", 1.0, 0.85, 0.95, 0.28, 11, 28);
