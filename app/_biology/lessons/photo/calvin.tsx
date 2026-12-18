"use client";
// Photosynthesis, style preview — the Calvin cycle in the stroma, molecules as carbon beads (a diagram, not to scale):
// RuBP (5 carbons, a phosphate at each end) meets CO₂ on Rubisco → two APG (3 carbons + a phosphate) → reduced with ATP
// and NADPH (from the thylakoids) → triose phosphate; some leave to make glucose and starch, the rest rebuild RuBP.

import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import * as THREE from "three";
import { clock } from "../../core/clock";
import type { Vec3 } from "../../core/lesson";
import { Instances, Pen } from "../../view3d/inst";
import { Label } from "../../view3d/Label";
import { Pick } from "../../view3d/Pick";
import { ATP_COLOR, BALL_GEO, CARBON_COLOR, NADPH_COLOR, OXYGEN_COLOR, PHOSPHATE_COLOR, RUBISCO_COLOR, STARCH_COLOR, Still, cluster } from "./shared";

const RING = 17;
/** where each stage is on the ring (angle, clockwise from the top) */
const AT = { rubp: Math.PI / 2, rubisco: Math.PI / 2 - 0.75, apg: -0.35, reduce: -Math.PI / 2, triose: -Math.PI / 2 - 0.8, out: -Math.PI / 2 - 1.25, regen: Math.PI };
const onRing = (a: number, r = RING): Vec3 => [Math.cos(a) * r, Math.sin(a) * r, 0];
const RUBISCO = onRing(AT.rubisco);
const BEADS = cluster([{ c: RUBISCO, r: [4, 4, 4], color: RUBISCO_COLOR }], 21, 0.95);
const STARCH: Vec3 = onRing(AT.out, RING + 18);

const mol = new Pen(null);
const V = new THREE.Vector3();
const T = new THREE.Vector3();
const N = new THREE.Vector3();

/** a chain of n carbons centred at p along the direction d, phosphates at the ends asked */
function chain(p: THREE.Vector3, d: THREE.Vector3, n: number, pStart: boolean, pEnd: boolean) {
  const step = 1.25;
  const first = -((n - 1) / 2) * step;
  for (let i = 0; i < n; i++) mol.ball(V.copy(p).addScaledVector(d, first + i * step), 0.62, CARBON_COLOR);
  if (pStart) mol.ball(V.copy(p).addScaledVector(d, first - step), 0.6, PHOSPHATE_COLOR);
  if (pEnd) mol.ball(V.copy(p).addScaledVector(d, -first + step), 0.6, PHOSPHATE_COLOR);
}

/** the angle a travels from the stage at angle `from` going clockwise */
const cw = (a: number, from: number) => {
  let d = from - a;
  while (d < 0) d += Math.PI * 2;
  while (d >= Math.PI * 2) d -= Math.PI * 2;
  return d;
};

function Moving() {
  useFrame(() => {
    const t = clock.get().t;
    // molecules going round clockwise, drawn as what they are at that point of the cycle
    const n = 9;
    for (let i = 0; i < n; i++) {
      const a = AT.rubp - ((t * 0.12 + i / n) % 1) * Math.PI * 2;
      const p = onRing(a);
      V.set(...p);
      T.set(Math.sin(a), -Math.cos(a), 0);
      N.set(Math.cos(a), Math.sin(a), 0);
      const past = cw(a, AT.rubp);
      const sP = V.clone();
      if (past < cw(AT.rubisco, AT.rubp) - 0.25) chain(sP, T, 5, true, true);
      else if (past < cw(AT.reduce, AT.rubp)) {
        // two APG side by side
        chain(sP.clone().addScaledVector(N, 1.2), T, 3, false, true);
        chain(sP.clone().addScaledVector(N, -1.2), T, 3, false, true);
      } else if (past < cw(AT.regen, AT.rubp) - 0.2) {
        chain(sP.clone().addScaledVector(N, 1.2), T, 3, false, true);
        chain(sP.clone().addScaledVector(N, -1.2), T, 3, false, true);
      } else chain(sP, T, 5, true, true);
    }
    // CO₂ coming to Rubisco from outside the ring
    for (let i = 0; i < 3; i++) {
      const k = (t * 0.2 + i / 3) % 1;
      const p = onRing(AT.rubisco + 0.15 * (i - 1), RING + 10 - 5 * k);
      V.set(...p);
      mol.ball(V, 0.62, CARBON_COLOR);
      mol.ball(T.set(p[0] + 0.95, p[1], 0), 0.52, OXYGEN_COLOR);
      mol.ball(T.set(p[0] - 0.95, p[1], 0), 0.52, OXYGEN_COLOR);
    }
    // ATP and NADPH coming from the thylakoids to the reduction; ATP also to the regeneration
    for (let i = 0; i < 2; i++) {
      const k = (t * 0.18 + i / 2) % 1;
      const p = onRing(AT.reduce - 0.25 + i * 0.5, RING + 9 - 5 * k);
      for (let b = 0; b < 3; b++) mol.ball(V.set(p[0] + (b - 1) * 0.85, p[1], 0), 0.45, i ? NADPH_COLOR : ATP_COLOR);
      const j = (t * 0.16 + i / 2 + 0.25) % 1;
      const q = onRing(AT.regen + 0.2 - i * 0.4, RING + 9 - 5 * j);
      for (let b = 0; b < 3; b++) mol.ball(V.set(q[0], q[1] + (b - 1) * 0.85, 0), 0.45, ATP_COLOR);
    }
    // a triose phosphate leaving the cycle toward glucose and starch
    for (let i = 0; i < 2; i++) {
      const k = (t * 0.12 + i / 2) % 1;
      const p = onRing(AT.out, RING + 2 + 7 * k);
      chain(V.set(...p), T.set(1, 0, 0), 3, false, true);
    }
    mol.done();
  });
  return <Instances tinted kind="ball" max={220} pen={mol} emissive={0.4} />;
}

/** glucose: a ring of six carbon beads */
function Glucose({ at }: { at: Vec3 }) {
  const pts = useMemo(() => Array.from({ length: 6 }, (_, i) => [at[0] + Math.cos((i / 6) * Math.PI * 2) * 1.4, at[1] + Math.sin((i / 6) * Math.PI * 2) * 1.4, 0] as Vec3), [at]);
  return (
    <group>
      {pts.map((p, i) => (
        <mesh key={i} geometry={BALL_GEO} position={p} scale={0.6}>
          <meshStandardMaterial color={CARBON_COLOR} emissive={CARBON_COLOR} emissiveIntensity={0.3} />
        </mesh>
      ))}
    </group>
  );
}

export function CalvinScene() {
  const ring = useMemo(() => new THREE.TorusGeometry(RING, 0.12, 8, 160), []);
  const glu = onRing(AT.out, RING + 11);
  return (
    <group>
      <Pick id="calvincycle">
        <mesh geometry={ring}>
          <meshBasicMaterial color="#3a5a40" />
        </mesh>
      </Pick>
      <Pick id="rubisco">
        <Still items={BEADS} geo={BALL_GEO} emissive={0.3} roughness={0.3} glass={0.4} />
      </Pick>
      <Pick id="glucose">
        <Glucose at={glu} />
      </Pick>
      <Pick id="starch">
        <mesh geometry={BALL_GEO} position={STARCH} scale={[3.2, 2, 2]}>
          <meshPhysicalMaterial color={STARCH_COLOR} roughness={0.3} clearcoat={1} emissive={STARCH_COLOR} emissiveIntensity={0.15} />
        </mesh>
      </Pick>
      <Moving />
      <Label id="rubisco" at={[RUBISCO[0] + 2, RUBISCO[1] + 4.6, 0]} side="right" />
      <Label id="co2" at={onRing(AT.rubisco + 0.2, RING + 9)} side="right" />
      <Label id="rubp" at={onRing(AT.rubp + 0.45, RING + 3)} side="above" />
      <Label id="apg" at={onRing(AT.apg, RING + 3.5)} side="right" />
      <Label id="nadph" at={onRing(AT.reduce + 0.35, RING + 9)} side="right" />
      <Label id="atp" at={onRing(AT.regen - 0.3, RING + 9)} side="left" />
      <Label id="triosep" at={onRing(AT.triose + 0.2, RING - 4)} side="right" />
      <Label id="glucose" at={[glu[0] + 1.6, glu[1] + 1, 0]} side="right" />
      <Label id="starch" at={[STARCH[0], STARCH[1] - 2.4, 0]} side="below" />
      <Label id="calvincycle" at={[0, 0, 0]} side="above" />
    </group>
  );
}
