// A human body for the self / non-self lesson, modelled as shapes blended together (a signed distance: < 0 inside) and
// turned into one smooth surface by "surface nets" (a vertex in each grid cell the surface crosses, a quad across each
// grid edge it crosses). Units: the lesson's (about 35 tall), the body facing +z, its left side at +x. The organs are
// meshed the same way, each from its own small distance function.

import * as THREE from "three";

type V3 = [number, number, number];

// ── distance functions ──

/** an ellipsoid at c with radii r (a good approximation) */
function ellipsoid(x: number, y: number, z: number, c: V3, r: V3): number {
  const px = (x - c[0]) / r[0];
  const py = (y - c[1]) / r[1];
  const pz = (z - c[2]) / r[2];
  const k0 = Math.hypot(px, py, pz);
  const k1 = Math.hypot(px / r[0], py / r[1], pz / r[2]);
  return k1 > 1e-9 ? (k0 * (k0 - 1)) / k1 : -Math.min(r[0], r[1], r[2]);
}
/** a segment from a to b, its radius going from r1 to r2 */
function cone(x: number, y: number, z: number, a: V3, b: V3, r1: number, r2: number): number {
  const bx = b[0] - a[0];
  const by = b[1] - a[1];
  const bz = b[2] - a[2];
  const px = x - a[0];
  const py = y - a[1];
  const pz = z - a[2];
  const t = Math.max(0, Math.min(1, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz)));
  return Math.hypot(px - bx * t, py - by * t, pz - bz * t) - (r1 + (r2 - r1) * t);
}
/** the smooth union of two distances (k: how far the blend reaches) */
export function smin(a: number, b: number, k: number): number {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}

interface Prim {
  d: (x: number, y: number, z: number) => number;
  /** a sphere holding it: no need to work it out farther than that */
  c: V3;
  br: number;
  k: number;
}
const E = (c: V3, r: V3, k: number): Prim => ({ d: (x, y, z) => ellipsoid(x, y, z, c, r), c, br: Math.max(...r), k });
const C = (a: V3, b: V3, r1: number, r2: number, k: number): Prim => ({
  d: (x, y, z) => cone(x, y, z, a, b, r1, r2),
  c: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2],
  br: Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 2 + Math.max(r1, r2),
  k,
});

/** the body's right half and middle (x ≥ 0; the left is its mirror), biggest parts first */
const BODY: Prim[] = [
  E([0, 8.5, 0], [3.55, 2.9, 2.05], 0.8), // chest
  E([0, 5.4, 0.15], [3.05, 3.2, 1.85], 0.9), // ribs, upper belly
  E([0, 3.0, 0.45], [2.75, 2.0, 1.75], 0.8), // belly
  E([0, 0.4, 0], [3.45, 2.05, 1.95], 0.8), // hips
  E([1.55, -0.6, -0.85], [1.75, 1.75, 1.4], 0.6), // buttock
  E([1.65, 8.75, 1.0], [1.75, 1.25, 1.1], 0.5), // pectoral
  E([0, 15.0, 0.05], [1.72, 2.2, 2.0], 0.5), // skull
  E([0, 13.75, 0.5], [1.3, 1.15, 1.45], 0.5), // jaw, cheeks
  E([0, 13.0, 0.95], [0.55, 0.45, 0.55], 0.35), // chin
  C([0, 15.0, 1.95], [0, 14.35, 2.22], 0.2, 0.3, 0.2), // nose
  E([1.72, 14.85, -0.05], [0.22, 0.55, 0.38], 0.15), // ear
  C([0, 13.2, -0.15], [0, 11.2, -0.1], 0.82, 0.92, 0.45), // neck
  C([0.3, 11.5, -0.45], [3.5, 10.75, -0.35], 0.75, 0.8, 0.6), // shoulder slope
  E([4.15, 10.15, -0.1], [1.15, 1.35, 1.1], 0.5), // deltoid
  C([4.3, 9.8, -0.1], [5.15, 4.6, -0.25], 1.0, 0.72, 0.45), // upper arm
  E([4.85, 7.2, 0.2], [0.75, 1.6, 0.75], 0.4), // biceps
  C([5.15, 4.6, -0.25], [5.75, -0.9, 0.45], 0.72, 0.45, 0.35), // forearm
  E([5.3, 3.0, 0.05], [0.68, 1.5, 0.62], 0.35), // forearm muscles
  E([5.95, -2.3, 0.6], [0.33, 1.25, 0.7], 0.3), // hand
  C([5.85, -1.4, 1.1], [5.8, -2.3, 1.4], 0.2, 0.17, 0.15), // thumb
  C([1.75, -0.7, 0.1], [1.95, -8.5, 0.25], 1.7, 1.0, 0.7), // thigh
  E([1.85, -3.6, 0.55], [1.3, 2.7, 1.2], 0.5), // front of the thigh
  E([1.98, -8.6, 0.35], [0.95, 1.0, 0.95], 0.4), // knee
  C([1.98, -8.6, 0.25], [2.08, -15.9, -0.15], 0.95, 0.5, 0.45), // shin
  E([2.03, -10.7, -0.45], [0.95, 2.2, 0.95], 0.45), // calf
  C([2.08, -16.6, -0.45], [2.25, -16.95, 1.7], 0.55, 0.42, 0.35), // foot
  E([2.08, -16.75, -0.5], [0.5, 0.5, 0.55], 0.2), // heel
];

/** a distance from a list of parts, blended (each skipped where it is too far to matter) */
function blend(prims: Prim[], x: number, y: number, z: number): number {
  let d = 1e9;
  for (const p of prims) {
    const lower = Math.hypot(x - p.c[0], y - p.c[1], z - p.c[2]) - p.br;
    if (lower > d + p.k) continue;
    d = d === 1e9 ? p.d(x, y, z) : smin(d, p.d(x, y, z), p.k);
  }
  return d;
}
export const bodyDistance = (x: number, y: number, z: number) => blend(BODY, Math.abs(x), y, z);

// ── surface nets ──

/** the surface f = 0 in the box [min, max], cells of size h: an indexed mesh with smooth normals, facing out */
export function surfaceNets(f: (x: number, y: number, z: number) => number, min: V3, max: V3, h: number, mirrorX = false): THREE.BufferGeometry {
  const n = [0, 1, 2].map((a) => Math.max(2, Math.round((max[a] - min[a]) / h) + 1));
  const [nx, ny, nz] = n;
  const v = new Float32Array(nx * ny * nz);
  const at = (i: number, j: number, k: number) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++)
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const x = min[0] + i * h;
        // a body the same both sides: its left half copied from its right
        if (mirrorX && x < -1e-6) {
          const m = Math.round(-min[0] / h) * 2 - i;
          if (m >= 0 && m < nx && m > i) continue;
        }
        v[at(i, j, k)] = f(x, min[1] + j * h, min[2] + k * h);
      }
  if (mirrorX)
    for (let k = 0; k < nz; k++)
      for (let j = 0; j < ny; j++)
        for (let i = 0; i < nx; i++) {
          const x = min[0] + i * h;
          if (x >= -1e-6) continue;
          const m = Math.round(-min[0] / h) * 2 - i;
          if (m > i && m < nx) v[at(i, j, k)] = v[at(m, j, k)];
        }
  const cx = nx - 1;
  const cy = ny - 1;
  const cz = nz - 1;
  const cell = new Int32Array(cx * cy * cz).fill(-1);
  const ci = (i: number, j: number, k: number) => i + cx * (j + cy * k);
  const pos: number[] = [];
  const CORNERS = [0, 1, 2, 3, 4, 5, 6, 7].map((c) => [c & 1, (c >> 1) & 1, (c >> 2) & 1]);
  const EDGES: [number, number][] = [];
  for (let a = 0; a < 8; a++) for (let b = a + 1; b < 8; b++) if ([0, 1, 2].filter((d) => CORNERS[a][d] !== CORNERS[b][d]).length === 1) EDGES.push([a, b]);
  const val = new Float32Array(8);
  for (let k = 0; k < cz; k++)
    for (let j = 0; j < cy; j++)
      for (let i = 0; i < cx; i++) {
        let mask = 0;
        for (let c = 0; c < 8; c++) {
          val[c] = v[at(i + CORNERS[c][0], j + CORNERS[c][1], k + CORNERS[c][2])];
          if (val[c] < 0) mask |= 1 << c;
        }
        if (mask === 0 || mask === 255) continue;
        let sx = 0;
        let sy = 0;
        let sz = 0;
        let m = 0;
        for (const [a, b] of EDGES) {
          if (val[a] < 0 === val[b] < 0) continue;
          const t = val[a] / (val[a] - val[b]);
          sx += CORNERS[a][0] + (CORNERS[b][0] - CORNERS[a][0]) * t;
          sy += CORNERS[a][1] + (CORNERS[b][1] - CORNERS[a][1]) * t;
          sz += CORNERS[a][2] + (CORNERS[b][2] - CORNERS[a][2]) * t;
          m++;
        }
        cell[ci(i, j, k)] = pos.length / 3;
        pos.push(min[0] + (i + sx / m) * h, min[1] + (j + sy / m) * h, min[2] + (k + sz / m) * h);
      }
  // a quad across each grid edge the surface crosses: the four cells round it
  const idx: number[] = [];
  const g = [0, 0, 0];
  for (let k = 0; k < cz; k++)
    for (let j = 0; j < cy; j++)
      for (let i = 0; i < cx; i++) {
        if (cell[ci(i, j, k)] < 0) continue;
        g[0] = i;
        g[1] = j;
        g[2] = k;
        const inside = v[at(i, j, k)] < 0;
        for (let d = 0; d < 3; d++) {
          const u = (d + 1) % 3;
          const w = (d + 2) % 3;
          if (g[u] === 0 || g[w] === 0) continue;
          const e = [i, j, k];
          e[d] += 1;
          if (v[at(e[0], e[1], e[2])] < 0 === inside) continue;
          const c0 = cell[ci(i, j, k)];
          const q = [i, j, k];
          q[u] -= 1;
          const c1 = cell[ci(q[0], q[1], q[2])];
          q[w] -= 1;
          const c2 = cell[ci(q[0], q[1], q[2])];
          q[u] += 1;
          const c3 = cell[ci(q[0], q[1], q[2])];
          if (c1 < 0 || c2 < 0 || c3 < 0) continue;
          if (inside) idx.push(c0, c1, c2, c0, c2, c3);
          else idx.push(c0, c2, c1, c0, c3, c2);
        }
      }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  // facing out: the normal of the highest point must point up (else turn every triangle round)
  let top = 0;
  for (let p = 1; p < pos.length / 3; p++) if (pos[p * 3 + 1] > pos[top * 3 + 1]) top = p;
  if (geo.getAttribute("normal").getY(top) < 0) {
    for (let t = 0; t < idx.length; t += 3) [idx[t + 1], idx[t + 2]] = [idx[t + 2], idx[t + 1]];
    geo.setIndex(idx);
    geo.computeVertexNormals();
  }
  geo.computeBoundingSphere();
  return geo;
}

const kept = new Map<string, THREE.BufferGeometry>();
function keep(key: string, make: () => THREE.BufferGeometry) {
  let g = kept.get(key);
  if (!g) kept.set(key, (g = make()));
  return g;
}

const BOX_MIN: V3 = [-7.05, -17.85, -2.85];
const BOX_MAX: V3 = [7.05, 17.7, 2.85];
/** the skin, fine */
export const skinGeometry = () => keep("skin", () => surfaceNets(bodyDistance, BOX_MIN, BOX_MAX, 0.15, true));
/** the skin, coarse and a little outside it: drawn as a wire mesh over it */
export const wireGeometry = () => keep("wire", () => surfaceNets((x, y, z) => bodyDistance(x, y, z) - 0.05, BOX_MIN, BOX_MAX, 0.75, true));

// ── organs (for the picture of the body: around the lesson's immune organs) ──

const organ = (key: string, prims: Prim[], h: number, extra?: (x: number, y: number, z: number, d: number) => number) =>
  keep(key, () => {
    let lo: V3 = [1e9, 1e9, 1e9];
    let hi: V3 = [-1e9, -1e9, -1e9];
    for (const p of prims) {
      lo = lo.map((m, a) => Math.min(m, p.c[a] - p.br - 0.3)) as V3;
      hi = hi.map((m, a) => Math.max(m, p.c[a] + p.br + 0.3)) as V3;
    }
    return surfaceNets((x, y, z) => {
      const d = blend(prims, x, y, z);
      return extra ? extra(x, y, z, d) : d;
    }, lo, hi, h);
  });

/** the brain: two hemispheres, folded */
export const brainGeometry = () =>
  organ("brain", [E([0.62, 15.6, 0.05], [0.8, 1.05, 1.55], 0.3), E([-0.62, 15.6, 0.05], [0.8, 1.05, 1.55], 0.3), E([0, 14.55, -0.75], [0.75, 0.45, 0.6], 0.3)], 0.07, (x, y, z, d) =>
    Math.max(d + 0.05 * Math.sin(x * 9) * Math.sin(y * 8) * Math.sin(z * 7), 0.06 - Math.abs(x)),
  );
/** a lung (side ±1): tall, flat against the heart */
export const lungGeometry = (side: 1 | -1) =>
  organ(`lung${side}`, [E([1.85 * side, 7.9, -0.1], [1.35, 2.7, 1.35], 0.4), E([1.95 * side, 6.2, -0.1], [1.45, 1.4, 1.4], 0.4)], 0.09, (x, _y, _z, d) => Math.max(d, 0.55 - x * side));
export const heartGeometry = () => organ("heart", [E([0.5, 7.2, 0.75], [0.95, 1.15, 0.85], 0.4), E([0.15, 7.85, 0.6], [0.55, 0.5, 0.5], 0.4), E([0.8, 6.4, 0.85], [0.5, 0.55, 0.45], 0.4)], 0.07);
export const liverGeometry = () =>
  organ("liver", [E([-1.1, 4.55, 0.4], [2.2, 1.1, 1.35], 0.5), E([0.7, 4.85, 0.55], [1.2, 0.6, 0.85], 0.5)], 0.09, (_x, y, _z, d) => Math.max(d, y - 5.4));
export const stomachGeometry = () => organ("stomach", [E([1.5, 4.25, 0.75], [0.95, 1.15, 0.7], 0.5), E([0.75, 3.55, 0.85], [0.75, 0.5, 0.5], 0.5)], 0.08);

/** the small intestine: a tube folded back and forth in the belly */
export function smallGut(): THREE.CatmullRomCurve3 {
  const pts: THREE.Vector3[] = [];
  for (let r = 0; r < 7; r++) {
    const y = 2.35 - r * 0.5;
    for (let s = 0; s <= 6; s++) {
      const u = r % 2 ? 1 - s / 6 : s / 6;
      pts.push(new THREE.Vector3(-1.45 + u * 2.9, y + Math.sin(s * 2.1 + r) * 0.14, 0.95 + Math.cos(s * 1.7 + r * 1.3) * 0.3));
    }
  }
  return new THREE.CatmullRomCurve3(pts);
}
/** the large intestine: up the right, across, down the left */
export const colon = () =>
  new THREE.CatmullRomCurve3(
    (
      [
        [-1.0, -1.1, 0.8],
        [-2.15, -0.7, 0.6],
        [-2.25, 1.2, 0.6],
        [-2.05, 2.95, 0.75],
        [0, 3.05, 1.25],
        [2.05, 2.95, 0.75],
        [2.25, 1.2, 0.6],
        [2.15, -0.6, 0.6],
        [1.1, -1.2, 0.6],
        [0.2, -1.5, 0.2],
      ] as V3[]
    ).map((p) => new THREE.Vector3(...p)),
  );
