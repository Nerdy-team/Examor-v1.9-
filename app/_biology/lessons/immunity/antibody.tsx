"use client";
// Immunity, style preview — an antibody (IgG, units: Å), space-filling: each of its 12 domains a cluster of small
// spheres (its atoms' surface), coloured by domain as in the textbooks' models: the variable domains (VH, VL) purple,
// the light chain's constant one (CL) cyan, the heavy chain's constant ones (CH1, CH2, CH3) blue; the disulfide bridges
// gold (between the two heavy chains at the hinge, and between each heavy and light chain). Two Fab arms (each ending in
// an antigen-binding site), one Fc stem.

import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";
import { clock } from "../../core/clock";
import type { Vec3 } from "../../core/lesson";
import { Instances, Pen } from "../../view3d/inst";
import { Label } from "../../view3d/Label";
import { Pick } from "../../view3d/Pick";

export const VH_COLOR = "#7c4dff";
export const VL_COLOR = "#a97bff";
export const CL_COLOR = "#3ec8d8";
export const CH_COLOR = "#3a6ff0";
export const SS_COLOR = "#ffcc33";

export type Kind = "vh" | "vl" | "cl" | "ch1" | "ch2" | "ch3";
const COLOR: Record<Kind, string> = { vh: VH_COLOR, vl: VL_COLOR, cl: CL_COLOR, ch1: CH_COLOR, ch2: CH_COLOR, ch3: CH_COLOR };

export interface Domain {
  kind: Kind;
  c: THREE.Vector3;
  /** its long axis */
  axis: THREE.Vector3;
}

const ARM = (40 * Math.PI) / 180;
const HINGE = new THREE.Vector3(0, 8, 0);
/** the 12 domains: the Fc stem (CH2, CH3 of each heavy chain), then each Fab arm (heavy: CH1, VH; light: CL, VL) */
export const DOMAINS: Domain[] = (() => {
  const out: Domain[] = [];
  const up = new THREE.Vector3(0, 1, 0);
  for (const s of [-1, 1]) {
    out.push({ kind: "ch2", c: new THREE.Vector3(s * 12, -22, 0), axis: up });
    out.push({ kind: "ch3", c: new THREE.Vector3(s * 11, -58, 0), axis: up });
    const dir = new THREE.Vector3(s * Math.sin(ARM), Math.cos(ARM), 0);
    // the heavy chain on the inner side of the arm, the light chain outside it
    const side = new THREE.Vector3(dir.y * s, -dir.x * s, 0);
    out.push({ kind: "ch1", c: HINGE.clone().addScaledVector(dir, 26), axis: dir });
    out.push({ kind: "vh", c: HINGE.clone().addScaledVector(dir, 60), axis: dir });
    out.push({ kind: "cl", c: HINGE.clone().addScaledVector(dir, 26).addScaledVector(side, 23), axis: dir });
    out.push({ kind: "vl", c: HINGE.clone().addScaledVector(dir, 60).addScaledVector(side, 23), axis: dir });
  }
  return out;
})();

const rnd = (i: number, k: number) => {
  const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

/** each domain's spheres: spread over an ellipsoid (long along its axis), a little uneven, each its own shade */
export interface Bead {
  p: THREE.Vector3;
  r: number;
  color: string;
  kind: Kind;
}
export const BEADS: Bead[] = (() => {
  const out: Bead[] = [];
  const g = Math.PI * (3 - Math.sqrt(5));
  const shade = new THREE.Color();
  DOMAINS.forEach((d, di) => {
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.axis);
    const n = 130;
    for (let i = 0; i < n; i++) {
      const y = 1 - (2 * (i + 0.5)) / n;
      const rr = Math.sqrt(1 - y * y);
      const a = i * g;
      const k = 0.86 + 0.14 * rnd(di * 1000 + i, 1);
      const p = new THREE.Vector3(Math.cos(a) * rr * 12.5 * k, y * 19 * k, Math.sin(a) * rr * 12 * k).applyQuaternion(q).add(d.c);
      shade.set(COLOR[d.kind]).offsetHSL(0, 0, (rnd(di * 1000 + i, 2) - 0.5) * 0.14);
      out.push({ p, r: 3.3 + 1.4 * rnd(di * 1000 + i, 3), color: `#${shade.getHexString()}`, kind: d.kind });
    }
  });
  // the hinge: a short strand of each heavy chain from CH2 up to CH1
  for (const s of [-1, 1])
    for (let i = 0; i <= 7; i++) {
      const u = i / 7;
      out.push({ p: new THREE.Vector3(s * (12 - 6 * Math.sin(u * Math.PI)), -6 + u * 20, 0), r: 3, color: CH_COLOR, kind: "ch2" });
    }
  return out;
})();

/** the disulfide bridges: two between the heavy chains at the hinge, one heavy–light in each arm */
export const BRIDGES: [Vec3, Vec3][] = (() => {
  const out: [Vec3, Vec3][] = [
    [
      [-7, 2, 3],
      [7, 2, 3],
    ],
    [
      [-7.5, 7, 3],
      [7.5, 7, 3],
    ],
  ];
  for (const s of [-1, 1]) {
    const dir = new THREE.Vector3(s * Math.sin(ARM), Math.cos(ARM), 0);
    const side = new THREE.Vector3(dir.y * s, -dir.x * s, 0);
    const a = HINGE.clone().addScaledVector(dir, 12).addScaledVector(side, 6).setZ(8);
    const b = a.clone().addScaledVector(side, 12);
    out.push([a.toArray() as Vec3, b.toArray() as Vec3]);
  }
  return out;
})();

const pens: Record<Kind | "ss", Pen> = { vh: new Pen(null), vl: new Pen(null), cl: new Pen(null), ch1: new Pen(null), ch2: new Pen(null), ch3: new Pen(null), ss: new Pen(null) };
const ssBalls = new Pen(null);
const A = new THREE.Vector3();
const B = new THREE.Vector3();

export function AntibodyScene() {
  const g = useRef<THREE.Group>(null);
  useFrame(() => {
    const t = clock.get().t;
    if (g.current) g.current.rotation.y = Math.sin(t * 0.25) * 0.45;
    for (const b of BEADS) pens[b.kind].ball(b.p, b.r, b.color);
    for (const [a, b] of BRIDGES) {
      pens.ss.stick(A.set(...a), B.set(...b), 1.1, SS_COLOR);
      ssBalls.ball(A, 2, SS_COLOR);
      ssBalls.ball(B, 2, SS_COLOR);
    }
    for (const p of Object.values(pens)) p.done();
    ssBalls.done();
  });
  return (
    <group ref={g}>
      {(["vh", "vl", "cl", "ch1", "ch2", "ch3"] as Kind[]).map((k) => (
        <Pick key={k} id={k}>
          <Instances tinted kind="ball" max={140 * 2 + 20} pen={pens[k]} emissive={0.08} roughness={0.55} />
        </Pick>
      ))}
      <Pick id="disulfide">
        <Instances tinted kind="stick" max={8} pen={pens.ss} emissive={0.45} />
        <Instances tinted kind="ball" max={16} pen={ssBalls} emissive={0.45} />
      </Pick>
      <AntibodyLabels />
    </group>
  );
}

function AntibodyLabels() {
  const at = (k: Kind, s: number, lift = 0): Vec3 => {
    const d = DOMAINS.find((x) => x.kind === k && Math.sign(x.c.x) === s)!;
    return [d.c.x + s * 14, d.c.y + lift, 8];
  };
  return (
    <group>
      <Label id="vl" at={at("vl", -1, 4)} />
      <Label id="cl" at={at("cl", -1)} />
      <Label id="vh" at={at("vh", 1, 6)} />
      <Label id="ch1" at={at("ch1", 1)} />
      <Label id="ch2" at={at("ch2", 1)} />
      <Label id="ch3" at={at("ch3", 1)} />
      <Label id="bindingsite" at={[-56, 70, 6]} />
      <Label id="hinge" at={[-10, 4, 8]} />
      <Label id="disulfide" at={[8, 7, 6]} />
      <Label id="fab" at={[46, 40, 0]} />
      <Label id="fc" at={[-26, -40, 0]} />
    </group>
  );
}
