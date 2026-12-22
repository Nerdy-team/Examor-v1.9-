// Shapes blended together (a signed distance: < 0 inside) and turned into one smooth surface by "surface nets" (a vertex in
// each grid cell the surface crosses, a quad across each grid edge it crosses): the brain, and the leg of the nervous
// lessons. (The self / non-self lesson's body is a scanned one: human/.)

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

// ── the brain ──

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
