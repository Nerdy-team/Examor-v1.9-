"use client";
// The small models of the immunity style preview, about 2 units across.

import { useMemo } from "react";
import * as THREE from "three";
import type { Vec3 } from "../../core/lesson";
import { CH_COLOR, CL_COLOR, SS_COLOR, VH_COLOR, VL_COLOR } from "./antibody";
import { BCELL_COLOR, NUCLEUS_COLOR, SPIKE_COLOR, VIRUS_COLOR } from "./gallery";
import { CAPSID_COLOR, LIPID_COLOR, MATRIX_COLOR, RNA_COLOR, RT_COLOR } from "./hiv";

const std = (color: string, emissive = "#000000") => <meshStandardMaterial color={color} roughness={0.45} emissive={emissive} />;
const BALL = new THREE.SphereGeometry(1, 16, 12);

function Stick({ a, b, r, color }: { a: Vec3; b: Vec3; r: number; color: string }) {
  const { mid, q, len } = useMemo(() => {
    const A = new THREE.Vector3(...a);
    const B = new THREE.Vector3(...b);
    return { mid: A.clone().add(B).multiplyScalar(0.5), q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()), len: A.distanceTo(B) };
  }, [a, b]);
  return (
    <mesh position={mid} quaternion={q} scale={[r, len, r]}>
      <cylinderGeometry args={[1, 1, 1, 10]} />
      {std(color)}
    </mesh>
  );
}

/** an antibody: a Y, its arms' tips purple, the light chains cyan, the rest blue */
export function AntibodyMini() {
  return (
    <group position={[0, -0.1, 0]}>
      <Stick a={[0, -0.9, 0]} b={[0, 0, 0]} r={0.16} color={CH_COLOR} />
      {[-1, 1].map((s) => (
        <group key={s}>
          <Stick a={[0, 0, 0]} b={[s * 0.45, 0.45, 0]} r={0.15} color={CH_COLOR} />
          <Stick a={[s * 0.45, 0.45, 0]} b={[s * 0.8, 0.8, 0]} r={0.15} color={VH_COLOR} />
          <Stick a={[s * 0.62, 0.25, 0]} b={[s * 1.0, 0.62, 0]} r={0.12} color={CL_COLOR} />
        </group>
      ))}
      <Stick a={[-0.15, -0.05, 0.12]} b={[0.15, -0.05, 0.12]} r={0.05} color={SS_COLOR} />
    </group>
  );
}

/** a domain: a cluster of small spheres of its colour */
export const domain = (color: string) =>
  function DomainMini() {
    const pts = useMemo(() => Array.from({ length: 40 }, (_, i): Vec3 => {
      const y = 1 - (2 * (i + 0.5)) / 40;
      const r = Math.sqrt(1 - y * y);
      const a = i * 2.4;
      return [r * Math.cos(a) * 0.55, y * 0.85, r * Math.sin(a) * 0.55];
    }), []);
    return (
      <group>
        {pts.map((p, i) => (
          <mesh key={i} geometry={BALL} position={p} scale={0.2}>
            {std(color)}
          </mesh>
        ))}
      </group>
    );
  };
export const VhMini = domain(VH_COLOR);
export const VlMini = domain(VL_COLOR);
export const ClMini = domain(CL_COLOR);
export const ChMini = domain(CH_COLOR);
export const SsMini = () => (
  <group>
    <Stick a={[-0.6, 0, 0]} b={[0.6, 0, 0]} r={0.12} color={SS_COLOR} />
    {[-0.6, 0.6].map((x) => (
      <mesh key={x} geometry={BALL} position={[x, 0, 0]} scale={0.25}>
        {std(SS_COLOR)}
      </mesh>
    ))}
  </group>
);

export function CellMini() {
  return (
    <group>
      <mesh geometry={BALL} scale={0.95}>
        <meshStandardMaterial color={BCELL_COLOR} transparent opacity={0.25} depthWrite={false} />
      </mesh>
      <mesh geometry={BALL} scale={0.62}>
        {std(NUCLEUS_COLOR, NUCLEUS_COLOR)}
      </mesh>
    </group>
  );
}
export const NucleusMini = () => (
  <mesh geometry={BALL} scale={0.8}>
    {std(NUCLEUS_COLOR, NUCLEUS_COLOR)}
  </mesh>
);
export const GranulesMini = () => (
  <group>
    {[...Array(12)].map((_, i) => (
      <mesh key={i} geometry={BALL} position={[Math.sin(i * 2.1) * 0.6, Math.cos(i * 1.7) * 0.6, Math.sin(i * 3.3) * 0.3]} scale={0.14}>
        {std(i % 2 ? "#ff9fcf" : "#8fb0ff")}
      </mesh>
    ))}
  </group>
);

export function VirusMini() {
  const pts = useMemo(() => Array.from({ length: 22 }, (_, i): Vec3 => {
    const y = 1 - (2 * (i + 0.5)) / 22;
    const r = Math.sqrt(1 - y * y);
    return [r * Math.cos(i * 2.4), y, r * Math.sin(i * 2.4)];
  }), []);
  return (
    <group>
      <mesh geometry={BALL} scale={0.6}>
        {std(VIRUS_COLOR, VIRUS_COLOR)}
      </mesh>
      {pts.map((p, i) => (
        <mesh key={i} geometry={BALL} position={[p[0] * 0.82, p[1] * 0.82, p[2] * 0.82]} scale={0.1}>
          {std(SPIKE_COLOR)}
        </mesh>
      ))}
    </group>
  );
}
export const SpikeMini = () => (
  <group>
    <Stick a={[0, -0.7, 0]} b={[0, 0.2, 0]} r={0.08} color="#c24a3e" />
    {[0, 1, 2].map((k) => (
      <mesh key={k} geometry={BALL} position={[0.28 * Math.cos((k * 2 * Math.PI) / 3), 0.38, 0.28 * Math.sin((k * 2 * Math.PI) / 3)]} scale={0.26}>
        {std(SPIKE_COLOR)}
      </mesh>
    ))}
  </group>
);
export const dots = (color: string, n = 10) =>
  function DotsMini() {
    return (
      <group>
        {[...Array(n)].map((_, i) => (
          <mesh key={i} geometry={BALL} position={[Math.cos(i * 0.63) * 0.7, Math.sin(i * 1.3) * 0.25, Math.sin(i * 0.63) * 0.7]} scale={0.18}>
            {std(color)}
          </mesh>
        ))}
      </group>
    );
  };
export const LipidMini = dots(LIPID_COLOR, 14);
export const MatrixMini = dots(MATRIX_COLOR, 12);
export const CapsidMini = dots(CAPSID_COLOR, 14);
export const RnaMini = dots(RNA_COLOR, 14);
export const RtMini = () => (
  <mesh geometry={BALL} scale={0.6}>
    {std(RT_COLOR, "#3a3000")}
  </mesh>
);
