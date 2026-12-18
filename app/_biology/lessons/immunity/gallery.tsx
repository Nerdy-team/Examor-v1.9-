"use client";
// Immunity, style preview — blood and a virus (not to scale): a B lymphocyte (translucent, a little bumpy, its big
// nucleus and the granules of its cytoplasm seen through, a few antibodies standing on its membrane as receptors);
// glossy red cells; a virus glowing, its envelope bumpy, crowned spikes all round.

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { clock } from "../../core/clock";
import type { Vec3 } from "../../core/lesson";
import { blobGeometry, spreadOnSphere } from "../../view3d/geometry";
import { Instances, Pen } from "../../view3d/inst";
import { Label } from "../../view3d/Label";
import { glowMaterial } from "../../view3d/materials";
import { Pick } from "../../view3d/Pick";
import { discGeometry } from "../structure/blood";

export const BCELL_COLOR = "#cfe8ff";
export const NUCLEUS_COLOR = "#5b5bd6";
export const RBC_COLOR = "#d0202f";
export const VIRUS_COLOR = "#233a9e";
export const SPIKE_COLOR = "#ff5a4a";

const BCELL: Vec3 = [-13, 0, 0];
const VIRUS: Vec3 = [13, 1, 0];
const RBCS: Vec3[] = [
  [2, 9, -6],
  [-3, -9, -4],
  [5, -6, 3],
  [22, -9, -6],
  [-26, 8, -8],
  [1, 2, -12],
];

const rnd = (i: number, k: number) => {
  const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

// ── the B lymphocyte ──
const R_CELL = 6;
const GRANULES: { p: Vec3; r: number; c: string }[] = Array.from({ length: 150 }, (_, i) => {
  const u = rnd(i, 1) * 2 - 1;
  const a = rnd(i, 2) * Math.PI * 2;
  const rr = 4.6 + rnd(i, 3) * 0.9;
  const s = Math.sqrt(1 - u * u);
  return { p: [rr * s * Math.cos(a), rr * u, rr * s * Math.sin(a)], r: 0.18 + rnd(i, 4) * 0.22, c: rnd(i, 5) > 0.5 ? "#ff9fcf" : "#8fb0ff" };
});
/** the antibodies standing on its membrane (its receptors) */
const BCR = spreadOnSphere(16, R_CELL + 0.1, 7, 0.2);

const granules = new Pen(null);
const ys = new Pen(null);
const A = new THREE.Vector3();
const B = new THREE.Vector3();
const N = new THREE.Vector3();
const T1 = new THREE.Vector3();

/** a little Y on the surface at p (pointing out): stem, two arms */
function yAt(p: Vec3, s: number) {
  N.set(...p).normalize();
  T1.set(-N.y, N.x, 0.3).normalize().cross(N).normalize();
  A.set(...p);
  B.copy(A).addScaledVector(N, 0.8 * s);
  ys.stick(A, B, 0.09 * s, "#3a6ff0");
  for (const side of [-1, 1]) {
    A.copy(B).addScaledVector(N, 0.55 * s).addScaledVector(T1, side * 0.45 * s);
    ys.stick(B, A, 0.09 * s, "#a97bff");
  }
}

function BCell() {
  const g = useRef<THREE.Group>(null);
  const membrane = useMemo(() => blobGeometry(R_CELL, 0.25, 11, 5), []);
  const nucleus = useMemo(() => blobGeometry(4.1, 0.35, 3, 4), []);
  const rim = useMemo(() => glowMaterial({ color: "#9fd4ff", power: 2.4, strength: 0.9, base: 0.03 }), []);
  useFrame(() => {
    const t = clock.get().t;
    if (g.current) {
      g.current.rotation.y = t * 0.12;
      g.current.position.y = BCELL[1] + Math.sin(t * 0.6) * 0.4;
    }
    for (const q of GRANULES) granules.ball(A.set(...q.p), q.r, q.c);
    for (const p of BCR) yAt(p, 1);
    granules.done();
    ys.done();
  });
  return (
    <group ref={g} position={BCELL}>
      <Pick id="bcell" rim={0.5}>
        <mesh geometry={membrane}>
          <meshStandardMaterial color={BCELL_COLOR} transparent opacity={0.13} roughness={0.25} depthWrite={false} />
        </mesh>
        <mesh geometry={membrane} material={rim} scale={1.005} />
      </Pick>
      <Pick id="nucleus">
        <mesh geometry={nucleus}>
          <meshStandardMaterial color={NUCLEUS_COLOR} roughness={0.5} emissive={NUCLEUS_COLOR} emissiveIntensity={0.25} />
        </mesh>
      </Pick>
      <Pick id="granules">
        <Instances tinted kind="ball" max={GRANULES.length} pen={granules} emissive={0.35} />
      </Pick>
      <Pick id="bcr">
        <Instances tinted kind="stick" max={BCR.length * 3} pen={ys} emissive={0.3} />
      </Pick>
    </group>
  );
}

// ── red cells ──
function RedCells() {
  const disc = useMemo(() => discGeometry(), []);
  const refs = useRef<(THREE.Mesh | null)[]>([]);
  useFrame(() => {
    const t = clock.get().t;
    refs.current.forEach((m, i) => {
      if (!m) return;
      m.rotation.set(0.7 + Math.sin(t * 0.3 + i) * 0.3, t * 0.15 + i, 0.4 * i);
      m.position.set(RBCS[i][0], RBCS[i][1] + Math.sin(t * 0.5 + i * 2) * 0.6, RBCS[i][2]);
    });
  });
  return (
    <Pick id="rbc">
      {RBCS.map((_, i) => (
        <mesh key={i} ref={(m) => void (refs.current[i] = m)} geometry={disc} scale={0.95}>
          <meshPhysicalMaterial color={RBC_COLOR} roughness={0.32} clearcoat={1} clearcoatRoughness={0.25} emissive="#3a0006" />
        </mesh>
      ))}
    </Pick>
  );
}

// ── the virus ──
const R_VIRUS = 3.4;
const SPIKES = spreadOnSphere(46, R_VIRUS, 21, 0.18);
const DOTS = spreadOnSphere(70, R_VIRUS * 1.01, 5, 0.6);
const stalks = new Pen(null);
const crowns = new Pen(null);
const dots = new Pen(null);

function Virus() {
  const g = useRef<THREE.Group>(null);
  const env = useMemo(() => blobGeometry(R_VIRUS, 0.18, 17, 5), []);
  const rim = useMemo(() => glowMaterial({ color: "#5fa8ff", power: 2, strength: 1.1, base: 0.06 }), []);
  useFrame(() => {
    const t = clock.get().t;
    if (g.current) {
      g.current.rotation.set(t * 0.1, t * 0.18, 0);
      g.current.position.y = VIRUS[1] + Math.sin(t * 0.7 + 1) * 0.5;
    }
    for (const p of SPIKES) {
      N.set(...p).normalize();
      A.copy(N).multiplyScalar(R_VIRUS * 0.95);
      B.copy(N).multiplyScalar(R_VIRUS + 0.9);
      stalks.stick(A, B, 0.12, "#c24a3e");
      // the crown: three knobs round the tip, one on it
      T1.set(-N.y, N.x, 0.2).normalize();
      const T2 = new THREE.Vector3().crossVectors(N, T1);
      for (let k = 0; k < 3; k++) {
        const a = (k * 2 * Math.PI) / 3;
        A.copy(B).addScaledVector(T1, Math.cos(a) * 0.32).addScaledVector(T2, Math.sin(a) * 0.32).addScaledVector(N, 0.1);
        crowns.ball(A, 0.3, SPIKE_COLOR);
      }
      crowns.ball(A.copy(B).addScaledVector(N, 0.35), 0.28, "#ff8a6a");
    }
    for (const p of DOTS) dots.ball(A.set(...p), 0.16, "#7fd0ff");
    stalks.done();
    crowns.done();
    dots.done();
  });
  return (
    <group ref={g} position={VIRUS}>
      <Pick id="virus">
        <mesh geometry={env}>
          <meshStandardMaterial color={VIRUS_COLOR} roughness={0.45} emissive={VIRUS_COLOR} emissiveIntensity={0.35} />
        </mesh>
        <mesh geometry={env} material={rim} scale={1.02} />
        <Instances tinted kind="ball" max={DOTS.length} pen={dots} emissive={0.8} />
      </Pick>
      <Pick id="spikes">
        <Instances tinted kind="stick" max={SPIKES.length} pen={stalks} emissive={0.3} />
        <Instances tinted kind="ball" max={SPIKES.length * 4} pen={crowns} emissive={0.45} />
      </Pick>
    </group>
  );
}

export function GalleryScene() {
  return (
    <group>
      <BCell />
      <RedCells />
      <Virus />
      <Label id="bcell" at={[BCELL[0] - 3, BCELL[1] + R_CELL + 1.2, 0]} />
      <Label id="nucleus" at={[BCELL[0] + 1.5, BCELL[1] + 1, 4.2]} />
      <Label id="bcr" at={[BCELL[0] + R_CELL * 0.75, BCELL[1] - R_CELL * 0.6, 3]} />
      <Label id="rbc" at={[RBCS[2][0], RBCS[2][1] + 2.4, RBCS[2][2]]} />
      <Label id="virus" at={[VIRUS[0] - 2, VIRUS[1] + R_VIRUS + 1.8, 0]} />
      <Label id="spikes" at={[VIRUS[0] + 3.2, VIRUS[1] - 2.6, 2]} />
    </group>
  );
}
