"use client";
// Immunity, style preview — HIV, layer by layer (units: nm, a virion ≈ 100 nm). It opens into its layers and closes
// again: the envelope (taken from the cell it came out of) with its spikes (gp120 on gp41) above and below, the lipid
// bilayer, the matrix proteins (p17) under it, the cone-shaped capsid (p24), and inside it the genetic material (two
// RNA molecules) with the reverse transcriptase.

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, useSyncExternalStore } from "react";
import * as THREE from "three";
import { clock } from "../../core/clock";
import type { Vec3 } from "../../core/lesson";
import { spreadOnSphere } from "../../view3d/geometry";
import { Instances, MovingLabel, Pen } from "../../view3d/inst";
import { glowMaterial } from "../../view3d/materials";
import { Pick } from "../../view3d/Pick";

export const ENV_COLOR = "#2b3a8f";
export const GP_COLOR = "#ff5a4a";
export const LIPID_COLOR = "#c070ff";
export const MATRIX_COLOR = "#ff9f0a";
export const CAPSID_COLOR = "#3a6ff0";
export const RNA_COLOR = "#30d158";
export const RT_COLOR = "#ffd60a";

const R = 50;
/** how far apart the layers are (0 assembled … 1 apart): open, hold, close, hold, over and over */
export const openAt = (t: number) => {
  const u = t % 20;
  const s = (x: number) => x * x * (3 - 2 * x);
  if (u < 3) return 0;
  if (u < 7) return s((u - 3) / 4);
  if (u < 13) return 1;
  if (u < 17) return 1 - s((u - 13) / 4);
  return 0;
};
/** each layer's height once apart */
const Y = { top: 88, lipid: 50, matrix: 14, capsid: -24, rna: -60, bottom: -98 };

const SPIKES_TOP = spreadOnSphere(26, R, 4, 0.2).filter((p) => p[1] > 6);
const SPIKES_BOT = spreadOnSphere(26, R, 9, 0.2).filter((p) => p[1] < -6);
const MATRIX = spreadOnSphere(620, R - 5, 2, 0.1);
/** the capsid: a cone of hexagon-like rows of units */
const CAPSID: Vec3[] = (() => {
  const out: Vec3[] = [];
  for (let row = 0; row <= 14; row++) {
    const u = row / 14;
    const y = -30 + u * 60;
    const r = 9 + 15 * u;
    const n = Math.round((2 * Math.PI * r) / 4.6);
    for (let k = 0; k < n; k++) {
      const a = (k + (row % 2) * 0.5) * ((2 * Math.PI) / n);
      out.push([r * Math.cos(a), y, r * Math.sin(a)]);
    }
  }
  return out;
})();
/** two RNA molecules wound together, and the enzymes with them */
const RNA: Vec3[][] = [0, Math.PI].map((ph) => Array.from({ length: 70 }, (_, i): Vec3 => [7 * Math.cos(i * 0.45 + ph), -24 + i * 0.7, 7 * Math.sin(i * 0.45 + ph)]));
const RT: Vec3[] = [
  [5, -14, 6],
  [-6, 4, -4],
  [4, 16, -6],
];

const spikes = new Pen(null);
const knobs = new Pen(null);
const lipids = new Pen(null);
const tails = new Pen(null);
const matrix = new Pen(null);
const capsid = new Pen(null);
const rna = new Pen(null);
const rt = new Pen(null);
const A = new THREE.Vector3();
const B = new THREE.Vector3();
const N = new THREE.Vector3();

/** a spike (gp41 stalk, gp120 knobs) on the envelope at p, the envelope moved by dy */
function spike(p: Vec3, dy: number) {
  N.set(...p).normalize();
  A.set(p[0], p[1] + dy, p[2]);
  B.copy(A).addScaledVector(N, 7);
  spikes.stick(A, B, 1.1, "#c24a3e");
  const T = new THREE.Vector3(-N.y, N.x, 0.3).normalize();
  const T2 = new THREE.Vector3().crossVectors(N, T);
  for (let k = 0; k < 3; k++) {
    const a = (k * 2 * Math.PI) / 3;
    knobs.ball(A.copy(B).addScaledVector(T, Math.cos(a) * 2.6).addScaledVector(T2, Math.sin(a) * 2.6).addScaledVector(N, 1.5), 2.5, GP_COLOR);
  }
}

/** the prototype's scene: opening and closing over and over */
export function HivScene() {
  return <HivModel />;
}

/** HIV, opening into its layers as `open` says (0 assembled … 1 apart) */
export function HivModel({ open = openAt }: { open?: (t: number) => number }) {
  const top = useMemo(() => new THREE.SphereGeometry(R, 64, 32, 0, Math.PI * 2, 0, Math.PI / 2), []);
  const bot = useMemo(() => new THREE.SphereGeometry(R, 64, 32, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), []);
  const rim = useMemo(() => glowMaterial({ color: "#6f8cff", power: 2, strength: 1, base: 0.05 }), []);
  const topRef = useRef<THREE.Group>(null);
  const botRef = useRef<THREE.Group>(null);
  useFrame(() => {
    const t = clock.get().t;
    const e = open(t);
    const dyTop = Y.top * e;
    const dyBot = Y.bottom * e;
    if (topRef.current) topRef.current.position.y = dyTop;
    if (botRef.current) botRef.current.position.y = dyBot;
    for (const p of SPIKES_TOP) spike(p, dyTop);
    for (const p of SPIKES_BOT) spike(p, dyBot);
    // the lipid bilayer: shown as its own layer once apart (a ring of heads, their tails inward)
    if (e > 0.25) {
      const k = Math.min(1, (e - 0.25) / 0.5);
      for (let row = -2; row <= 2; row++)
        for (let i = 0; i < 72; i++) {
          const a = (i * 2 * Math.PI) / 72;
          const y = Y.lipid * e + row * 2.6;
          for (const [r, inward] of [
            [R, -1],
            [R - 8, 1],
          ] as const) {
            A.set(r * Math.cos(a), y, r * Math.sin(a));
            lipids.ball(A, 1.25 * k, i % 9 === 0 ? "#ffd60a" : LIPID_COLOR);
            B.copy(A).add(new THREE.Vector3(Math.cos(a), 0, Math.sin(a)).multiplyScalar(inward * 3.2));
            tails.stick(A, B, 0.35 * k, "#e5c8ff");
          }
        }
    }
    // the matrix: a shell under the envelope; apart, the band of it round the middle (as the layers are drawn)
    for (const p of MATRIX) if (e < 0.25 || Math.abs(p[1]) < 9) matrix.ball(A.set(p[0], p[1] + Y.matrix * e, p[2]), 2.6, MATRIX_COLOR);
    for (const p of CAPSID) capsid.ball(A.set(p[0], p[1] + Y.capsid * e, p[2]), 2.5, CAPSID_COLOR);
    for (const strand of RNA) for (const p of strand) rna.ball(A.set(p[0], p[1] + Y.rna * e, p[2]), 1.4, RNA_COLOR);
    for (const p of RT) rt.ball(A.set(p[0], p[1] + Y.rna * e, p[2]), 3.2, RT_COLOR);
    for (const pen of [spikes, knobs, lipids, tails, matrix, capsid, rna, rt]) pen.done();
  });
  return (
    // a little smaller than its nm, so the open layers fit in view (the camera cannot go farther)
    <group rotation={[0.25, 0, 0]} scale={0.78}>
      <Pick id="envelope">
        <group ref={topRef}>
          <mesh geometry={top}>
            <meshStandardMaterial color={ENV_COLOR} transparent opacity={0.5} roughness={0.4} side={THREE.DoubleSide} depthWrite={false} emissive={ENV_COLOR} emissiveIntensity={0.3} />
          </mesh>
          <mesh geometry={top} material={rim} scale={1.01} />
        </group>
        <group ref={botRef}>
          <mesh geometry={bot}>
            <meshStandardMaterial color={ENV_COLOR} transparent opacity={0.5} roughness={0.4} side={THREE.DoubleSide} depthWrite={false} emissive={ENV_COLOR} emissiveIntensity={0.3} />
          </mesh>
          <mesh geometry={bot} material={rim} scale={1.01} />
        </group>
      </Pick>
      <Pick id="gp120">
        <Instances tinted kind="stick" max={60} pen={spikes} emissive={0.3} />
        <Instances tinted kind="ball" max={180} pen={knobs} emissive={0.45} />
      </Pick>
      <Pick id="bilayer">
        <Instances tinted kind="ball" max={72 * 5 * 2} pen={lipids} emissive={0.3} />
        <Instances tinted kind="stick" max={72 * 5 * 2} pen={tails} emissive={0.2} />
      </Pick>
      <Pick id="matrix">
        <Instances tinted kind="ball" max={MATRIX.length} pen={matrix} emissive={0.3} />
      </Pick>
      <Pick id="capsid">
        <Instances tinted kind="ball" max={CAPSID.length} pen={capsid} emissive={0.3} />
      </Pick>
      <Pick id="rna">
        <Instances tinted kind="ball" max={140} pen={rna} emissive={0.45} />
      </Pick>
      <Pick id="rt">
        <Instances tinted kind="ball" max={RT.length} pen={rt} emissive={0.5} />
      </Pick>
      <HivLabels open={open} />
    </group>
  );
}

function HivLabels({ open: openFn }: { open: (t: number) => number }) {
  const openAt = openFn;
  const at = (y: number, x: number) => (t: number, out: THREE.Vector3) => out.set(x, y * openAt(t), 0);
  // the inner layers named once the virus has opened
  const open = useSyncExternalStore(clock.subscribe, () => openFn(clock.get().t) > 0.6, () => false);
  return (
    <group>
      <MovingLabel unscaled side="left" id="gp120" where={(t, out) => out.set(-44, Y.top * openAt(t) + 28, 8)} />
      <MovingLabel unscaled side="right" id="envelope" where={(t, out) => out.set(47, Y.top * openAt(t) + 14, 0)} />
      <MovingLabel unscaled side="right" id="bilayer" visible={open} where={(t, out) => at(Y.lipid, 51)(t, out)} />
      <MovingLabel unscaled side="right" id="matrix" visible={open} where={(t, out) => at(Y.matrix, 46)(t, out)} />
      <MovingLabel unscaled side="right" id="capsid" visible={open} where={(t, out) => at(Y.capsid, 18)(t, out).add(new THREE.Vector3(0, -4, 0))} />
      <MovingLabel unscaled side="left" id="rna" visible={open} where={(t, out) => at(Y.rna, -7)(t, out).add(new THREE.Vector3(0, -10, 0))} />
      <MovingLabel unscaled side="right" id="rt" visible={open} where={(t, out) => at(Y.rna, 8)(t, out).add(new THREE.Vector3(0, -14, 6))} />
    </group>
  );
}
