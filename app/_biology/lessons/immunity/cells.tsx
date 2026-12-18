"use client";
// The immunity lessons' cells, in their look (from the user's reference pictures): translucent, a little bumpy, a
// glowing edge, the nucleus and granules seen through, a few receptors standing out. A lymphocyte B (its receptors:
// antibodies, Y-shaped) or T (its receptors: two short arms); a macrophage (bigger, uneven, reaching out pseudopods,
// full of lysosomes); glossy red cells.

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { clock } from "../../core/clock";
import type { Vec3 } from "../../core/lesson";
import { blobGeometry, spreadOnSphere } from "../../view3d/geometry";
import { Instances, Pen } from "../../view3d/inst";
import { glowMaterial } from "../../view3d/materials";
import { Pick } from "../../view3d/Pick";
import { discGeometry } from "../structure/blood";

export const B_COLOR = "#cfe8ff";
export const T_COLOR = "#cffff0";
export const NUCLEUS_COLOR = "#5b5bd6";
export const MACRO_COLOR = "#ffd9b0";
export const RBC_COLOR = "#d0202f";

const rnd = (i: number, k: number) => {
  const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return x - Math.floor(x);
};
/** points in a shell (between r0 and r1), the same for a seed */
function shell(n: number, r0: number, r1: number, seed: number): Vec3[] {
  return Array.from({ length: n }, (_, i) => {
    const u = rnd(i + seed * 97, 1) * 2 - 1;
    const a = rnd(i + seed * 97, 2) * Math.PI * 2;
    const r = r0 + rnd(i + seed * 97, 3) * (r1 - r0);
    const s = Math.sqrt(1 - u * u);
    return [r * s * Math.cos(a), r * u, r * s * Math.sin(a)];
  });
}

const A = new THREE.Vector3();
const B = new THREE.Vector3();
const N = new THREE.Vector3();
const T1 = new THREE.Vector3();

/** a lymphocyte: B (antibodies on its membrane) or T (its own receptors); `pick` names it */
export function Lymphocyte({ kind, at, seed = 1, r = 6, pick, receptorPick, children, receptors = true, tip = "#a97bff", receptorK = 1, glow }: { kind: "B" | "T"; at: Vec3; seed?: number; r?: number; pick: string; receptorPick: string; children?: React.ReactNode; receptors?: boolean; tip?: string; receptorK?: number; glow?: string }) {
  const g = useRef<THREE.Group>(null);
  const membrane = useMemo(() => blobGeometry(r, r * 0.04, 11 + seed, 5), [r, seed]);
  const nucleus = useMemo(() => blobGeometry(r * 0.68, r * 0.06, 3 + seed, 4), [r, seed]);
  const rim = useMemo(() => glowMaterial({ color: glow ?? (kind === "B" ? "#9fd4ff" : "#8ff0d0"), power: 2.4, strength: 0.9, base: 0.03 }), [kind, glow]);
  const pens = useMemo(() => ({ granules: new Pen(null), receptors: new Pen(null) }), []);
  const granules = useMemo(() => shell(140, r * 0.76, r * 0.92, seed).map((p, i) => ({ p, s: (0.03 + rnd(i, 4) * 0.035) * r, c: rnd(i + seed, 5) > 0.5 ? "#ff9fcf" : "#8fb0ff" })), [r, seed]);
  const spots = useMemo(() => spreadOnSphere(16, r + 0.05, 7 + seed, 0.2), [r, seed]);
  useFrame(() => {
    const t = clock.get().t;
    if (g.current) {
      g.current.rotation.y = t * 0.12 + seed;
      g.current.position.set(at[0], at[1] + Math.sin(t * 0.6 + seed) * 0.4, at[2]);
    }
    for (const q of granules) pens.granules.ball(A.set(...q.p), q.s, q.c);
    for (const p of receptors ? spots : []) {
      N.set(...p).normalize();
      T1.set(-N.y, N.x, 0.3).normalize().cross(N).normalize();
      A.set(...p);
      const k = (r / 6) * receptorK;
      B.copy(A).addScaledVector(N, 0.8 * k);
      if (kind === "B") {
        // an antibody: stem, two arms
        pens.receptors.stick(A, B, 0.09 * k, "#3a6ff0");
        for (const side of [-1, 1]) pens.receptors.stick(B, A.copy(B).addScaledVector(N, 0.55 * k).addScaledVector(T1, side * 0.45 * k), 0.09 * k, tip);
      } else {
        // a T receptor: two short chains side by side
        for (const side of [-1, 1]) pens.receptors.stick(A.set(...p).addScaledVector(T1, side * 0.14 * k), B.copy(A).addScaledVector(N, 0.9 * k), 0.08 * k, side < 0 ? "#30d158" : "#64d2ff");
      }
    }
    pens.granules.done();
    pens.receptors.done();
  });
  return (
    <group ref={g} position={at}>
      <Pick id={pick} rim={0.5}>
        <mesh geometry={membrane}>
          <meshStandardMaterial color={kind === "B" ? B_COLOR : T_COLOR} transparent opacity={0.13} roughness={0.25} depthWrite={false} />
        </mesh>
        <mesh geometry={membrane} material={rim} scale={1.005} />
        <mesh geometry={nucleus}>
          <meshStandardMaterial color={kind === "B" ? NUCLEUS_COLOR : "#3a8f9e"} roughness={0.5} emissive={kind === "B" ? NUCLEUS_COLOR : "#3a8f9e"} emissiveIntensity={0.25} />
        </mesh>
        <Instances tinted kind="ball" max={granules.length} pen={pens.granules} emissive={0.35} />
      </Pick>
      <Pick id={receptorPick}>
        <Instances tinted kind="stick" max={spots.length * 3} pen={pens.receptors} emissive={0.35} />
      </Pick>
      {children}
    </group>
  );
}

let macroBody: THREE.BufferGeometry | null = null;
/** the macrophage's body: a bumpy ball with six rounded pseudopods (one geometry for all) */
export function macrophageBody(): THREE.BufferGeometry {
  if (!macroBody) {
    const geo = blobGeometry(7.5, 0.5, 31, 6).clone();
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const v = new THREE.Vector3();
    const arms = spreadOnSphere(6, 1, 13, 0.3).map((p) => new THREE.Vector3(...p).normalize());
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      const n = v.clone().normalize();
      let out = 0;
      // smooth, rounded pseudopods
      for (const a of arms) {
        const k = Math.max(0, (n.dot(a) - 0.78) / 0.22);
        out += k * k * (3 - 2 * k);
      }
      v.multiplyScalar(1 + out * 0.28);
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    geo.computeVertexNormals();
    macroBody = geo;
  }
  return macroBody;
}
/** n places on the macrophage's surface (with their outward normals), spread apart, the same for a seed */
export function macrophageSpots(n: number, seed: number): { p: Vec3; n: Vec3 }[] {
  const geo = macrophageBody();
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const nor = geo.attributes.normal as THREE.BufferAttribute;
  const out: { p: Vec3; n: Vec3 }[] = [];
  for (const d of spreadOnSphere(n, 1, seed, 0.2)) {
    // the vertex whose direction is closest to d
    let best = 0;
    let bestDot = -2;
    for (let i = 0; i < pos.count; i++) {
      A.fromBufferAttribute(pos, i).normalize();
      const k = A.x * d[0] + A.y * d[1] + A.z * d[2];
      if (k > bestDot) {
        bestDot = k;
        best = i;
      }
    }
    out.push({ p: [pos.getX(best), pos.getY(best), pos.getZ(best)], n: [nor.getX(best), nor.getY(best), nor.getZ(best)] });
  }
  return out;
}

/** a macrophage: bigger, uneven, pseudopods reaching out, full of lysosomes; its nucleus bean-shaped */
export function Macrophage({ at, pick, children, lysoColors = ["#ffb340", "#ff7aa0"] }: { at: Vec3; pick: string; children?: React.ReactNode; lysoColors?: [string, string] }) {
  const g = useRef<THREE.Group>(null);
  const body = macrophageBody();
  const rim = useMemo(() => glowMaterial({ color: "#ffc48a", power: 3, strength: 0.6, base: 0.02 }), []);
  const pens = useMemo(() => ({ lys: new Pen(null) }), []);
  const lys = useMemo(() => shell(90, 2.5, 6, 5), []);
  useFrame(() => {
    const t = clock.get().t;
    if (g.current) {
      g.current.rotation.set(Math.sin(t * 0.2) * 0.2, t * 0.08, 0);
      g.current.position.set(at[0], at[1] + Math.sin(t * 0.5) * 0.4, at[2]);
    }
    lys.forEach((p, i) => pens.lys.ball(A.set(...p), 0.28 + rnd(i, 8) * 0.2, i % 3 ? lysoColors[0] : lysoColors[1]));
    pens.lys.done();
  });
  return (
    <group ref={g} position={at}>
      <Pick id={pick} rim={0.5}>
        <mesh geometry={body}>
          <meshStandardMaterial color={MACRO_COLOR} transparent opacity={0.14} roughness={0.3} depthWrite={false} />
        </mesh>
        <mesh geometry={body} material={rim} scale={1.005} />
        <mesh position={[-1, 0.5, 0]} scale={[3, 2.2, 2]} rotation={[0, 0, 0.6]}>
          <sphereGeometry args={[1, 28, 20]} />
          <meshStandardMaterial color="#7a5bd6" roughness={0.5} emissive="#7a5bd6" emissiveIntensity={0.25} />
        </mesh>
        <Instances tinted kind="ball" max={lys.length} pen={pens.lys} emissive={0.4} />
      </Pick>
      {children}
    </group>
  );
}

/** glossy red cells floating at these places */
export function RedCells({ at, pick }: { at: Vec3[]; pick: string }) {
  const disc = useMemo(() => discGeometry(), []);
  const refs = useRef<(THREE.Mesh | null)[]>([]);
  useFrame(() => {
    const t = clock.get().t;
    refs.current.forEach((m, i) => {
      if (!m) return;
      m.rotation.set(0.7 + Math.sin(t * 0.3 + i) * 0.3, t * 0.15 + i, 0.4 * i);
      m.position.set(at[i][0], at[i][1] + Math.sin(t * 0.5 + i * 2) * 0.6, at[i][2]);
    });
  });
  return (
    <Pick id={pick}>
      {at.map((_, i) => (
        <mesh key={i} ref={(m) => void (refs.current[i] = m)} geometry={disc} scale={0.95}>
          <meshPhysicalMaterial color={RBC_COLOR} roughness={0.32} clearcoat={1} clearcoatRoughness={0.25} emissive="#3a0006" />
        </mesh>
      ))}
    </Pick>
  );
}

export const CMH1_COLOR = "#ff9f0a";
export const CMH2_COLOR = "#bf5af2";

/** markers standing on a cell's membrane: CMH I (a stalk and a round head) or CMH II (a stalk and a two-lobed head) */
export function Markers({ r, n, kind, seed, pick, tint }: { r: number; n: number; kind: "cmh1" | "cmh2"; seed: number; pick: string; tint?: string }) {
  const pens = useMemo(() => ({ stalks: new Pen(null), heads: new Pen(null) }), []);
  const spots = useMemo(() => spreadOnSphere(n, r, seed, 0.25), [n, r, seed]);
  const color = tint ?? (kind === "cmh1" ? CMH1_COLOR : CMH2_COLOR);
  useFrame(() => {
    const k = r / 6;
    for (const p of spots) {
      N.set(...p).normalize();
      A.set(...p);
      B.copy(A).addScaledVector(N, 0.7 * k);
      pens.stalks.stick(A, B, 0.08 * k, color);
      if (kind === "cmh1") pens.heads.ball(A.copy(B).addScaledVector(N, 0.25 * k), 0.3 * k, color);
      else {
        T1.set(-N.y, N.x, 0.3).normalize().cross(N).normalize();
        for (const side of [-1, 1]) pens.heads.ball(A.copy(B).addScaledVector(N, 0.25 * k).addScaledVector(T1, side * 0.2 * k), 0.24 * k, color);
      }
    }
    pens.stalks.done();
    pens.heads.done();
  });
  return (
    <Pick id={pick}>
      <Instances tinted kind="stick" max={n} pen={pens.stalks} emissive={0.35} />
      <Instances tinted kind="ball" max={n * 2} pen={pens.heads} emissive={0.45} />
    </Pick>
  );
}

/** an ordinary body cell (nucleated): translucent, its nucleus, a few organelles; markers are put on it */
export function BodyCell({ at, r = 6, pick, children }: { at: Vec3; r?: number; pick: string; children?: React.ReactNode }) {
  const g = useRef<THREE.Group>(null);
  const membrane = useMemo(() => blobGeometry(r, r * 0.06, 41, 5), [r]);
  const rim = useMemo(() => glowMaterial({ color: "#9fe8c0", power: 2.4, strength: 0.85, base: 0.03 }), []);
  const pens = useMemo(() => ({ org: new Pen(null) }), []);
  const orgs = useMemo(() => shell(40, r * 0.45, r * 0.85, 9), [r]);
  useFrame(() => {
    const t = clock.get().t;
    if (g.current) {
      g.current.rotation.y = t * 0.1 + 2;
      g.current.position.set(at[0], at[1] + Math.sin(t * 0.55 + 2) * 0.4, at[2]);
    }
    orgs.forEach((p, i) => pens.org.ball(A.set(...p), (0.25 + rnd(i, 9) * 0.25) * (r / 6), i % 2 ? "#ffd60a" : "#64d2ff"));
    pens.org.done();
  });
  return (
    <group ref={g} position={at}>
      <Pick id={pick} rim={0.5}>
        <mesh geometry={membrane}>
          <meshStandardMaterial color="#c8f5dc" transparent opacity={0.12} roughness={0.3} depthWrite={false} />
        </mesh>
        <mesh geometry={membrane} material={rim} scale={1.005} />
        <mesh scale={r * 0.42}>
          <sphereGeometry args={[1, 28, 20]} />
          <meshStandardMaterial color="#3a8f6e" roughness={0.5} emissive="#3a8f6e" emissiveIntensity={0.25} />
        </mesh>
        <Instances tinted kind="ball" max={orgs.length} pen={pens.org} emissive={0.35} />
      </Pick>
      {children}
    </group>
  );
}
