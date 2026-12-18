"use client";
// Self and non-self — the CMH molecules (units: Å, space-filling as the textbooks' models, coloured by domain), in the
// membrane of a cell. Class I: one heavy chain (α1, α2, α3) with β2-microglobulin beside it; α1 and α2 make a platform
// with a groove between them where a short peptide (8–10 amino acids) is held. Class II: two chains (α, β), α1 and β1
// making the groove, open at its ends (a longer peptide). The peptide comes into each groove: what the cell shows.

import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";
import { clock } from "../../core/clock";
import type { Vec3 } from "../../core/lesson";
import { ramp } from "../../core/math";
import { Instances, Pen } from "../../view3d/inst";
import { Label } from "../../view3d/Label";
import { Pick } from "../../view3d/Pick";
import { T_PEPTIDE } from "./timing";

export const A1_COLOR = "#ff9f0a";
export const A2_COLOR = "#ffc46b";
export const A3_COLOR = "#ff6a3d";
export const B2M_COLOR = "#64d2ff";
export const II_A_COLOR = "#bf5af2";
export const II_B_COLOR = "#ff6482";
export const PEPTIDE_COLOR = "#30d158";
export const MEMBRANE_COLOR = "#f5c26b";

const I_AT: Vec3 = [-26, 0, 0];
const II_AT: Vec3 = [26, 0, 0];

const rnd = (i: number, k: number) => {
  const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return x - Math.floor(x);
};
interface Bead {
  p: Vec3;
  r: number;
  c: string;
}
const shade = new THREE.Color();
/** a domain: spheres over an ellipsoid (radii rx, ry, rz) at c, each its own shade */
function domain(out: Bead[], c: Vec3, rad: Vec3, color: string, seed: number, n = 110, br = 3) {
  const g = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < n; i++) {
    const y = 1 - (2 * (i + 0.5)) / n;
    const rr = Math.sqrt(1 - y * y);
    const k = 0.86 + 0.14 * rnd(seed * 1000 + i, 1);
    shade.set(color).offsetHSL(0, 0, (rnd(seed * 1000 + i, 2) - 0.5) * 0.14);
    out.push({ p: [c[0] + Math.cos(i * g) * rr * rad[0] * k, c[1] + y * rad[1] * k, c[2] + Math.sin(i * g) * rr * rad[2] * k], r: br + br * 0.4 * rnd(seed * 1000 + i, 3), c: `#${shade.getHexString()}` });
  }
}
/** a strand down through the membrane */
function stalk(out: Bead[], from: Vec3, to: Vec3, color: string) {
  for (let i = 0; i <= 10; i++) {
    const u = i / 10;
    out.push({ p: [from[0] + (to[0] - from[0]) * u, from[1] + (to[1] - from[1]) * u, from[2] + (to[2] - from[2]) * u], r: 2.4, c: color });
  }
}

// Built with the groove along z, then drawn turned (x, y, z) → (z, y, -x): the groove runs left–right in the view.
const CLASS_I: Bead[] = (() => {
  const b: Bead[] = [];
  domain(b, [-8, 19, 0], [3.6, 4.5, 17], A1_COLOR, 1, 110, 2.4);
  domain(b, [8, 19, 0], [3.6, 4.5, 17], A2_COLOR, 2, 110, 2.4);
  // the groove's floor (a sheet under the two helices)
  domain(b, [-4, 13, 0], [6, 2.4, 15], A1_COLOR, 3, 70, 2.4);
  domain(b, [4, 13, 0], [6, 2.4, 15], A2_COLOR, 4, 70, 2.4);
  domain(b, [0, -3, -4], [8, 10, 8], A3_COLOR, 5);
  domain(b, [-8, -2, 11], [7, 8.5, 7], B2M_COLOR, 6, 90);
  stalk(b, [0, -13, -4], [0, -38, -4], A3_COLOR);
  return b;
})();
const CLASS_II: Bead[] = (() => {
  const b: Bead[] = [];
  domain(b, [-8, 19, 0], [3.6, 4.5, 18], II_A_COLOR, 11, 110, 2.4);
  domain(b, [8, 19, 0], [3.6, 4.5, 18], II_B_COLOR, 12, 110, 2.4);
  domain(b, [-4, 13, 0], [6, 2.4, 16], II_A_COLOR, 13, 70, 2.4);
  domain(b, [4, 13, 0], [6, 2.4, 16], II_B_COLOR, 14, 70, 2.4);
  domain(b, [0, -3, 7], [7, 10, 7], II_A_COLOR, 15);
  domain(b, [0, -3, -7], [7, 10, 7], II_B_COLOR, 16);
  stalk(b, [0, -13, 7], [0, -38, 7], II_A_COLOR);
  stalk(b, [0, -13, -7], [0, -38, -7], II_B_COLOR);
  return b;
})();

/** the peptide in each groove (class I: 9 amino acids, held at both ends; class II: 15, its ends out of the groove) */
const PEP_I: Vec3[] = Array.from({ length: 9 }, (_, i) => [-12 + i * 3, 19.5 + Math.sin(i * 1.2) * 0.6, 0]);
const PEP_II: Vec3[] = Array.from({ length: 15 }, (_, i) => [-22 + i * 3.15, 19.5 + Math.sin(i * 1.1) * 0.6, 0]);

const pens = { i: new Pen(null), ii: new Pen(null), pep: new Pen(null), lipid: new Pen(null) };
const A = new THREE.Vector3();

export function CmhScene() {
  const g = useRef<THREE.Group>(null);
  useFrame(() => {
    const t = clock.get().t;
    if (g.current) g.current.rotation.y = Math.sin(t * 0.2) * 0.12;
    for (const b of CLASS_I) pens.i.ball(A.set(b.p[2] + I_AT[0], b.p[1], -b.p[0]), b.r, b.c);
    for (const b of CLASS_II) pens.ii.ball(A.set(b.p[2] + II_AT[0], b.p[1], -b.p[0]), b.r, b.c);
    // the peptides come down into their grooves
    const k = ramp(t, T_PEPTIDE[0], T_PEPTIDE[1]);
    const drop = (1 - k) * 22;
    for (const p of PEP_I) pens.pep.ball(A.set(p[0] + I_AT[0], p[1] + drop, p[2]), 2.1, PEPTIDE_COLOR);
    for (const p of PEP_II) pens.pep.ball(A.set(p[0] + II_AT[0], p[1] + drop * 1.1, p[2]), 2.1, PEPTIDE_COLOR);
    // the membrane: two rows of lipid heads
    for (let x = -54; x <= 54; x += 3.2)
      for (let z = -18; z <= 18; z += 4)
        for (const y of [-24, -33]) {
          const near = Math.abs(x - I_AT[0] + 4) < 4 || Math.abs(x - II_AT[0] - 7) < 4 || Math.abs(x - II_AT[0] + 7) < 4;
          if (near && Math.abs(z) < 4) continue;
          pens.lipid.ball(A.set(x + (y < -30 ? 1.6 : 0), y, z), 1.5, MEMBRANE_COLOR);
        }
    for (const p of Object.values(pens)) p.done();
  });
  return (
    <group ref={g}>
      <Pick id="cmh1">
        <Instances tinted kind="ball" max={CLASS_I.length} pen={pens.i} emissive={0.08} roughness={0.55} />
      </Pick>
      <Pick id="cmh2">
        <Instances tinted kind="ball" max={CLASS_II.length} pen={pens.ii} emissive={0.08} roughness={0.55} />
      </Pick>
      <Pick id="peptide">
        <Instances tinted kind="ball" max={PEP_I.length + PEP_II.length} pen={pens.pep} emissive={0.4} />
      </Pick>
      <Pick id="membrane">
        <Instances tinted kind="ball" max={1000} pen={pens.lipid} emissive={0.15} />
      </Pick>
      <Label id="cmh1" at={[I_AT[0] - 21, 10, 0]} />
      <Label id="cmh2" at={[II_AT[0] + 22, 6, 0]} />
      <Label id="groove" at={[I_AT[0] - 16, 24, 0]} />
      <Label id="peptide" at={[II_AT[0] + 24, 22, 0]} />
      <Label id="b2m" at={[I_AT[0] + 14, -2, 10]} />
      <Label id="alpha3" at={[I_AT[0] - 12, -3, 2]} />
      <Label id="membrane" at={[0, -24, 16]} />
    </group>
  );
}
