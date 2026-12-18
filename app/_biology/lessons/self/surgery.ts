// Skin grafts, the surgery's shapes: everything lies on the mouse's back (the haunch of `Rodent`, an ellipsoid) in the
// mouse's own frame. A graft is a rounded square there (|u|⁴ + |v|⁴ = 1 in the back's own coordinates), so the cut,
// the piece taken, the bed it leaves, the stitches and the swelling all follow the curve of the body.

import * as THREE from "three";

/** the haunch of the rodent (centre, radii), as drawn by `Rodent` */
const C = new THREE.Vector3(-0.7, 0.2, 0);
const R = new THREE.Vector3(1.55, 1.4, 1.35);
/** how far the graft reaches over the back (radians from the top, along the body and across it) */
const AX = 0.42;
const BZ = 0.42;

const U = new THREE.Vector3();
/** the point of the back at (u, v) (0, 0: the top), raised by `off` along the skin's normal; its normal in `n` */
export function surf(u: number, v: number, off: number, p: THREE.Vector3, n: THREE.Vector3): THREE.Vector3 {
  const a = u * AX;
  const b = v * BZ;
  U.set(Math.sin(a) * Math.cos(b), Math.cos(a) * Math.cos(b), Math.sin(b));
  n.set(U.x / R.x, U.y / R.y, U.z / R.z).normalize();
  return p.set(C.x + R.x * U.x, C.y + R.y * U.y, C.z + R.z * U.z).addScaledVector(n, off);
}

/** the edge of the graft at s (0 … 1 round it): a rounded square */
export function edge(s: number): [number, number] {
  const f = s * Math.PI * 2;
  const c = Math.cos(f);
  const sn = Math.sin(f);
  return [Math.sign(c) * Math.sqrt(Math.abs(c)), Math.sign(sn) * Math.sqrt(Math.abs(sn))];
}

/** a disc of the back: rings from ρ0 to ρ1 of the rounded square (ρ0 = 0: filled), `segs` round; its (u, v, ρ) kept */
export interface Sheet {
  geo: THREE.BufferGeometry;
  uvr: Float32Array;
}
export function sheet(rho0: number, rho1: number, rings: number, segs: number): Sheet {
  const uvr: number[] = [];
  const filled = rho0 === 0;
  if (filled) uvr.push(0, 0, 0);
  const first = filled ? 1 : 0;
  for (let k = first; k <= rings; k++) {
    const rho = rho0 + ((rho1 - rho0) * k) / rings;
    for (let j = 0; j < segs; j++) {
      const [u, v] = edge(j / segs);
      uvr.push(u * rho, v * rho, rho);
    }
  }
  const ring = (k: number, j: number) => (filled ? 1 : 0) + (k - first) * segs + (((j % segs) + segs) % segs);
  const idx: number[] = [];
  if (filled) for (let j = 0; j < segs; j++) idx.push(0, ring(1, j), ring(1, j + 1));
  for (let k = first; k < rings; k++)
    for (let j = 0; j < segs; j++) {
      const a = ring(k, j);
      const b = ring(k, j + 1);
      const c = ring(k + 1, j);
      const d = ring(k + 1, j + 1);
      idx.push(a, c, b, b, c, d);
    }
  const geo = new THREE.BufferGeometry();
  const n = uvr.length / 3;
  geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  geo.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  geo.setAttribute("color", new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3));
  geo.setIndex(idx);
  const s: Sheet = { geo, uvr: new Float32Array(uvr) };
  lay(s, () => 0);
  // facing out: the first triangle's turn must agree with the skin's normal (else turn them all)
  const p = geo.getAttribute("position");
  const nm = geo.getAttribute("normal");
  const [i0, i1, i2] = [idx[idx.length - 3], idx[idx.length - 2], idx[idx.length - 1]];
  const e1 = new THREE.Vector3().fromBufferAttribute(p, i1).sub(new THREE.Vector3().fromBufferAttribute(p, i0));
  const e2 = new THREE.Vector3().fromBufferAttribute(p, i2).sub(new THREE.Vector3().fromBufferAttribute(p, i0));
  if (e1.cross(e2).dot(new THREE.Vector3().fromBufferAttribute(nm, i0)) < 0) {
    for (let t = 0; t < idx.length; t += 3) [idx[t + 1], idx[t + 2]] = [idx[t + 2], idx[t + 1]];
    geo.setIndex(idx);
  }
  return s;
}

const P = new THREE.Vector3();
const N = new THREE.Vector3();
/** lay a sheet on the back, each point raised by off(ρ) (swelling, or a skin's thickness) */
export function lay(s: Sheet, off: (rho: number) => number) {
  const pos = s.geo.getAttribute("position") as THREE.BufferAttribute;
  const nor = s.geo.getAttribute("normal") as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    surf(s.uvr[i * 3], s.uvr[i * 3 + 1], off(s.uvr[i * 3 + 2]), P, N);
    pos.setXYZ(i, P.x, P.y, P.z);
    nor.setXYZ(i, N.x, N.y, N.z);
  }
  pos.needsUpdate = true;
  nor.needsUpdate = true;
  s.geo.computeBoundingSphere();
}

/** the band round a piece of skin (its cut side), from its top (raised by top) down to under the skin (by depth) */
export function rim(segs: number, top: number, depth: number): THREE.BufferGeometry {
  const pos: number[] = [];
  const idx: number[] = [];
  for (let j = 0; j < segs; j++) {
    const [u, v] = edge(j / segs);
    surf(u, v, top, P, N);
    pos.push(P.x, P.y, P.z);
    surf(u, v, -depth, P, N);
    pos.push(P.x, P.y, P.z);
    const a = j * 2;
    const b = ((j + 1) % segs) * 2;
    idx.push(a, a + 1, b, b, a + 1, b + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** the top of the graft, where it is lifted from: the pivot the piece turns round when peeled and carried */
export const TOP = surf(0, 0, 0, new THREE.Vector3(), new THREE.Vector3()).clone();
