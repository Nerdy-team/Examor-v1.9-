"use client";
// Self and non-self — a body cell, whole (units: µm): bounded by its plasma membrane (glowing), its cytoplasm, its
// nucleus, mitochondria, small vesicles. A ring marks the piece of membrane the view goes into (the fluid mosaic model).

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { clock } from "../../core/clock";
import type { Vec3 } from "../../core/lesson";
import { rng } from "../../core/math";
import { blobBump, blobGeometry } from "../../view3d/geometry";
import { Instances, Pen } from "../../view3d/inst";
import { Label } from "../../view3d/Label";
import { glowMaterial } from "../../view3d/materials";
import { Pick } from "../../view3d/Pick";
import { cellAt } from "./timing";

const R = 10;
const AMP = 0.45;
const SEED = 12;
/** the cell, a little flattened */
const S: Vec3 = [1.2, 0.82, 1.05];
export const CELL_MEMBRANE_COLOR = "#ff5d73";
export const NUCLEUS_COLOR = "#8d8dff";
export const MITO_COLOR = "#ff9f43";
const NUC: Vec3 = [2.2, 0.4, -2.4];
const NUC_R = 3.4;

/** a point of the membrane in a direction, and the membrane's outward direction there */
function onMembrane(d: Vec3): { p: Vec3; n: Vec3 } {
  const v = new THREE.Vector3(...d).normalize();
  const rad = R + AMP * blobBump(v.x, v.y, v.z, SEED);
  const p: Vec3 = [v.x * rad * S[0], v.y * rad * S[1], v.z * rad * S[2]];
  const n = new THREE.Vector3(p[0] / S[0] ** 2, p[1] / S[1] ** 2, p[2] / S[2] ** 2).normalize();
  return { p, n: [n.x, n.y, n.z] };
}
/** where the view goes in: the membrane facing the viewer, up and to the left */
export const INTO = onMembrane([-0.45, 0.42, 0.79]);

const r0 = rng(23);
/** a point inside the cell (scaled), away from the nucleus */
function inside(rMax: number): Vec3 {
  for (let k = 0; k < 60; k++) {
    const p = new THREE.Vector3(r0() * 2 - 1, r0() * 2 - 1, r0() * 2 - 1);
    if (p.length() > 1) continue;
    p.multiplyScalar(rMax).multiply(new THREE.Vector3(...S));
    if (p.distanceTo(new THREE.Vector3(...NUC)) > NUC_R + 1.6) return [p.x, p.y, p.z];
  }
  return [-4, -2, 2];
}
const MITOS = Array.from({ length: 10 }, () => ({ p: inside(7.6), rot: [r0() * 3, r0() * 3, r0() * 3] as Vec3, s: 0.8 + r0() * 0.4 }));
const VESICLES = Array.from({ length: 46 }, () => ({ p: inside(8.4), r: 0.18 + r0() * 0.22 }));
const GRAINS = Array.from({ length: 160 }, () => inside(8.9));

const pens = { ves: new Pen(null), grain: new Pen(null) };
const Q = new THREE.Quaternion();
const Z = new THREE.Vector3(0, 0, 1);

export function CellScene() {
  const membrane = useMemo(() => blobGeometry(R, AMP, SEED, 5), []);
  const rim = useMemo(() => glowMaterial({ color: CELL_MEMBRANE_COLOR, power: 2.0, strength: 1.05, base: 0.04 }), []);
  const nucGlow = useMemo(() => glowMaterial({ color: NUCLEUS_COLOR, power: 1.8, strength: 0.9, base: 0.08 }), []);
  const ring = useRef<THREE.Group>(null);
  useFrame(() => {
    const t = clock.get().t;
    VESICLES.forEach((v, i) => pens.ves.ball(v.p, v.r * (1 + 0.06 * Math.sin(t * 1.3 + i)), i % 3 ? "#b8b6ff" : "#ffd60a"));
    pens.ves.done();
    GRAINS.forEach((p) => pens.grain.ball(p, 0.07, "#9fe8ff"));
    pens.grain.done();
    const g = ring.current;
    if (g) {
      const k = cellAt(t).ring;
      g.visible = k > 0.01;
      g.scale.setScalar(Math.max(1e-3, k * (1 + 0.08 * Math.sin(t * 5))));
    }
  });
  const ringQ = useMemo(() => Q.clone().setFromUnitVectors(Z, new THREE.Vector3(...INTO.n)), []);
  return (
    <group>
      <Pick id="membrane" rim={0.45}>
        <mesh geometry={membrane} scale={S}>
          <meshStandardMaterial color="#ffd9d2" transparent opacity={0.08} roughness={0.3} depthWrite={false} />
        </mesh>
        <mesh geometry={membrane} material={rim} scale={[S[0] * 1.004, S[1] * 1.004, S[2] * 1.004]} />
      </Pick>
      <Pick id="bodycell">
        {MITOS.map((m, i) => (
          <mesh key={i} position={m.p} rotation={m.rot} scale={m.s}>
            <capsuleGeometry args={[0.45, 1.3, 6, 14]} />
            <meshStandardMaterial color={MITO_COLOR} roughness={0.4} emissive={MITO_COLOR} emissiveIntensity={0.3} />
          </mesh>
        ))}
        <Instances tinted kind="ball" max={VESICLES.length} pen={pens.ves} emissive={0.4} />
        <Instances tinted kind="ball" max={GRAINS.length} pen={pens.grain} emissive={0.5} />
      </Pick>
      <Pick id="nucleus">
        <mesh position={NUC} scale={NUC_R}>
          <sphereGeometry args={[1, 40, 28]} />
          <meshStandardMaterial color={NUCLEUS_COLOR} transparent opacity={0.16} depthWrite={false} />
        </mesh>
        <mesh position={NUC} scale={NUC_R * 1.01} material={nucGlow}>
          <sphereGeometry args={[1, 40, 28]} />
        </mesh>
        <mesh position={[NUC[0] - 0.6, NUC[1] + 0.5, NUC[2] + 0.4]} scale={1.05}>
          <sphereGeometry args={[1, 24, 16]} />
          <meshStandardMaterial color="#5b5bd6" roughness={0.5} emissive="#5b5bd6" emissiveIntensity={0.4} />
        </mesh>
      </Pick>
      <group ref={ring} position={INTO.p} quaternion={ringQ}>
        <mesh>
          <torusGeometry args={[1.5, 0.08, 10, 48]} />
          <meshBasicMaterial color="#ffd0d6" toneMapped={false} />
        </mesh>
        <mesh>
          <circleGeometry args={[1.45, 40]} />
          <meshBasicMaterial color={CELL_MEMBRANE_COLOR} transparent opacity={0.25} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
        </mesh>
      </group>
      <Label id="membrane" at={INTO.p} />
      <Label id="nucleus" at={[NUC[0], NUC[1] + NUC_R, NUC[2]]} />
      <Label id="bodycell" at={[6.5, -5.2, 5]} />
    </group>
  );
}
