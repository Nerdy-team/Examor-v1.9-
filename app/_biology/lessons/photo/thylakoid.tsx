"use client";
// Photosynthesis, style preview — a piece of thylakoid membrane (the stroma above, the lumen below, the disc's other
// membrane far below): the chain in the textbook order, PSII with its antenna and the water-splitting complex,
// plastoquinone in the membrane, cytochrome b6f, plastocyanin in the lumen, PSI, ferredoxin and NADP⁺ reductase in the
// stroma, then ATP synthase. Proteins are space-filling clusters of beads. Light falls on the antennas, electrons run
// along the chain, H⁺ pile up in the lumen and go back out through ATP synthase, whose rotor turns.

import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { clock } from "../../core/clock";
import type { Vec3 } from "../../core/lesson";
import { Instances, Pen } from "../../view3d/inst";
import { Label } from "../../view3d/Label";
import { Pick } from "../../view3d/Pick";
import {
  ATP_COLOR,
  B6F_COLOR,
  BALL_GEO,
  CF0_COLOR,
  CF1A_COLOR,
  CF1B_COLOR,
  ELECTRON_COLOR,
  FD_COLOR,
  FNR_COLOR,
  type Item,
  LHC_COLOR,
  LIGHT_COLOR,
  LIPID_COLOR,
  type Lobe,
  NADPH_COLOR,
  OEC_COLOR,
  OXYGEN_COLOR,
  PC_COLOR,
  PQ_COLOR,
  PROTON_COLOR,
  PSI_COLOR,
  PSII_COLOR,
  Still,
  cluster,
} from "./shared";

export const HX = 64;
export const HZ = 17;
export const HEAD_Y = 2.4;
/** the disc's other membrane, below the lumen */
export const FLOOR_Y = -19;

export const X = { psii: -44, b6f: -16, psi: 10, fnr: 25, atp: 45 };

// ── the complexes (still): lobes filled with beads ──
const L = (c: Vec3, r: Vec3, color: string): Lobe => ({ c, r, color });
const PSII: Lobe[] = [L([X.psii, 0, 0], [8, 4.4, 5.6], PSII_COLOR), L([X.psii, 4.9, 0], [5, 1.6, 3.6], "#62e08a")];
const LHCII: Lobe[] = [L([X.psii - 1, 0, 9], [5.4, 3.8, 3], LHC_COLOR), L([X.psii + 1, 0, -9], [5.4, 3.8, 3], LHC_COLOR), L([X.psii - 10.5, 0, 0], [3, 3.8, 5.2], LHC_COLOR)];
const OEC: Lobe[] = [L([X.psii, -5.8, 0], [4.8, 2.2, 3.4], OEC_COLOR)];
const B6F: Lobe[] = [L([X.b6f, 0, 0], [5.2, 4.4, 4.6], B6F_COLOR), L([X.b6f, -5.6, 0], [3.2, 2.2, 2.6], "#ff6a3d"), L([X.b6f, 4.8, 0], [3, 1.4, 3], "#ffbf5a")];
const PSI: Lobe[] = [L([X.psi, 0, 0], [7, 4.4, 6], PSI_COLOR), L([X.psi, 5.4, 0], [3.6, 1.7, 3.2], "#45e3d6"), L([X.psi, -5, 0], [3, 1.3, 3], "#00a39b")];
const LHCI: Lobe[] = [L([X.psi, 0, -8.8], [7.2, 3.8, 2.6], LHC_COLOR)];
const FNR: Lobe[] = [L([X.fnr, 6.4, 0], [3.2, 2.4, 3.2], FNR_COLOR)];
const ATP_STILL: Lobe[] = [
  // a subunit beside the rotor, the peripheral stalk, the α3β3 head, the δ cap
  L([X.atp + 5.6, 0, 0], [2, 3.8, 2.6], CF0_COLOR),
  L([X.atp + 6.2, 8, 0], [0.9, 5.5, 0.9], "#e0b04a"),
  ...Array.from({ length: 6 }, (_, i) => {
    const a = (i / 6) * Math.PI * 2;
    return L([X.atp + Math.cos(a) * 3.1, 15, Math.sin(a) * 3.1], [2.3, 3.1, 2.3], i % 2 ? CF1B_COLOR : CF1A_COLOR);
  }),
  L([X.atp + 1.5, 19.2, 0], [2.4, 1.2, 2], "#ffe08a"),
];

export const BEADS = {
  psii: cluster(PSII, 1),
  lhc: [...cluster(LHCII, 2), ...cluster(LHCI, 3)],
  oec: cluster(OEC, 4),
  b6f: cluster(B6F, 5),
  psi: cluster(PSI, 6),
  fnr: cluster(FNR, 7),
  atp: cluster(ATP_STILL, 8),
};

// ── the membrane: heads of the lipids on both faces, the tails between; none where a complex is ──
const HOLES: { x: number; z: number; r: number }[] = [
  { x: X.psii, z: 0, r: 8.4 },
  { x: X.psii - 1, z: 9, r: 5.6 },
  { x: X.psii + 1, z: -9, r: 5.6 },
  { x: X.psii - 10.5, z: 0, r: 5 },
  { x: X.b6f, z: 0, r: 5.4 },
  { x: X.psi, z: 0, r: 7.2 },
  { x: X.psi, z: -8.8, r: 7 },
  { x: X.atp, z: 0, r: 4.6 },
  { x: X.atp + 5.6, z: 0, r: 2.8 },
];
export const HEADS: Item[] = (() => {
  const out: Item[] = [];
  const s = 1.55;
  for (let x = -HX + s / 2; x < HX; x += s)
    for (let z = -HZ + s / 2; z < HZ; z += s) {
      for (const side of [1, -1]) {
        const xx = x + (side < 0 ? s / 2 : 0);
        const zz = z + Math.sin(x * 0.7) * 0.2;
        if (HOLES.some((h) => Math.hypot((xx - h.x) / h.r, (zz - h.z) / h.r) < 1)) continue;
        out.push({ p: [xx, side * HEAD_Y, zz], s: [0.72, 0.72, 0.72], c: LIPID_COLOR });
      }
    }
  return out;
})();

/** the disc's other membrane, far below: only its face toward the lumen */
export const FLOOR: Item[] = (() => {
  const out: Item[] = [];
  for (let x = -HX + 1; x < HX; x += 2.2) for (let z = -HZ + 1; z < HZ; z += 2.2) out.push({ p: [x, FLOOR_Y, z], s: [0.85, 0.85, 0.85], c: LIPID_COLOR });
  return out;
})();

// ── moving things ──
const moving = new Pen(null);
const glow = new Pen(null);
const light = new Pen(null);
const rotor = new Pen(null);
const V = new THREE.Vector3();
const W = new THREE.Vector3();

/** a point along a path of points, k 0…1 at even speed (by the lengths of its parts) */
function along(path: Vec3[], k: number, out: THREE.Vector3) {
  let total = 0;
  for (let i = 1; i < path.length; i++) total += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1], path[i][2] - path[i - 1][2]);
  let d = k * total;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1];
    const b = path[i];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    if (d <= len) {
      const u = d / len;
      return out.set(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u);
    }
    d -= len;
  }
  const e = path[path.length - 1];
  return out.set(e[0], e[1], e[2]);
}

/** the electrons' way: P680 → plastoquinone → b6f → plastocyanin → P700 → ferredoxin → NADP⁺ reductase */
const E_PATH: Vec3[] = [
  [X.psii, -2.5, 0],
  [X.psii + 4, 1.4, 1],
  [X.psii + 9, 0.6, 2],
  [X.b6f - 5.5, 0.4, 2],
  [X.b6f, -2.5, 1],
  [X.b6f + 1, -7.4, 1],
  [X.psi - 2, -7.6, 1],
  [X.psi, -2.5, 0],
  [X.psi + 1, 5.4, 0.5],
  [X.psi + 7, 8.6, 1],
  [X.fnr, 6.6, 0.5],
];
const pong = (k: number) => (k < 0.5 ? k * 2 : 2 - k * 2);
const sm = (k: number) => k * k * (3 - 2 * k);

/** a small molecule of beads in a ring (plastoquinone's head) with its tail */
function pq(at: THREE.Vector3, turn: number) {
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    moving.ball(W.set(at.x + Math.cos(a) * 0.75, at.y + Math.sin(a) * 0.75, at.z), 0.42, PQ_COLOR);
  }
  for (let i = 1; i <= 5; i++) moving.ball(W.set(at.x + Math.cos(turn) * (0.6 + i * 0.75), at.y - 0.25 * i, at.z + Math.sin(turn) * 0.4 * i), 0.34, "#e0b800");
}

/** a small globular protein: a ball of beads */
function blob(at: THREE.Vector3, r: number, color: string, seed: number) {
  for (let i = 0; i < 14; i++) {
    const a = i * 2.39996 + seed;
    const y = 1 - (2 * (i + 0.5)) / 14;
    const s = Math.sqrt(1 - y * y);
    moving.ball(W.set(at.x + Math.cos(a) * s * r * 0.7, at.y + y * r * 0.7, at.z + Math.sin(a) * s * r * 0.7), r * 0.48, color);
  }
}

/** H⁺ wandering in the lumen (deterministic) */
const LUMEN_H = Array.from({ length: 34 }, (_, i) => ({ x: -HX + 6 + ((i * 37.7) % (HX * 2 - 12)), y: -8 - ((i * 5.3) % 8), z: -HZ + 3 + ((i * 11.3) % (HZ * 2 - 6)) }));

function Moving() {
  useFrame(() => {
    const t = clock.get().t;
    // light on the two antennas
    for (const [tx, tz, ph] of [
      [X.psii - 3, 9, 0],
      [X.psi, -8.8, 0.5],
    ]) {
      for (let j = 0; j < 3; j++) {
        const k = (t * 0.45 + ph + j / 3) % 1;
        for (let s = 0; s < 9; s++) {
          const u = k - s * 0.018;
          if (u < 0 || u > 1) continue;
          const wob = Math.sin((u * 30 + j) * 2) * 0.9;
          V.set(tx - 26 * (1 - u) + wob * 0.5, 4 + 30 * (1 - u), tz + 6 * (1 - u) + wob);
          const u2 = u + 0.018;
          const wob2 = Math.sin((u2 * 30 + j) * 2) * 0.9;
          W.set(tx - 26 * (1 - u2) + wob2 * 0.5, 4 + 30 * (1 - u2), tz + 6 * (1 - u2) + wob2);
          light.stick(V, W, 0.3, LIGHT_COLOR);
        }
      }
    }
    light.done();
    // electrons along the chain
    for (let i = 0; i < 7; i++) glow.ball(along(E_PATH, (t * 0.07 + i / 7) % 1, V), 0.85, ELECTRON_COLOR);
    // H⁺ in the lumen, pumped in by b6f, out through ATP synthase
    for (const h of LUMEN_H) {
      const a = t * 0.6 + h.x;
      glow.ball(V.set(h.x + Math.sin(a) * 1.5, h.y + Math.sin(a * 1.3) * 0.8, h.z + Math.cos(a * 0.9) * 1.5), 0.48, PROTON_COLOR);
    }
    for (let i = 0; i < 3; i++) {
      const k = (t * 0.25 + i / 3) % 1;
      glow.ball(V.set(X.b6f + 2 + i, 9 - 17 * k, 2.5 - i), 0.48, PROTON_COLOR);
      const j = (t * 0.22 + i / 3) % 1;
      glow.ball(V.set(X.atp + 3.2 * Math.cos(t * 3 + i * 2), -9 + 18 * j, 3.2 * Math.sin(t * 3 + i * 2)), 0.48, PROTON_COLOR);
    }
    glow.done();
    // plastoquinone between PSII and b6f (inside the membrane)
    for (let i = 0; i < 2; i++) {
      const k = sm(pong((t * 0.11 + i * 0.5) % 1));
      V.set(X.psii + 9 + (X.b6f - 5.5 - X.psii - 9) * k, 0.2, -3 + i * 6);
      pq(V, t * 0.8 + i);
    }
    // plastocyanin in the lumen, b6f → PSI; ferredoxin in the stroma, PSI → reductase
    const kc = sm(pong((t * 0.09) % 1));
    blob(V.set(X.b6f + 1 + (X.psi - 3 - X.b6f - 1) * kc, -9, 0), 1.6, PC_COLOR, 1);
    const kf = sm(pong((t * 0.12 + 0.3) % 1));
    blob(V.set(X.psi + 3 + (X.fnr - 3.5 - X.psi - 3) * kf, 9.4, -1), 1.5, FD_COLOR, 2);
    // water split at PSII's lumen side: H₂O comes, O₂ goes
    for (let i = 0; i < 3; i++) {
      const k = (t * 0.2 + i / 3) % 1;
      V.set(X.psii - 6 + i * 3, -16 + 8 * k, 2 - i * 2);
      moving.ball(V, 0.6, OXYGEN_COLOR);
      moving.ball(W.set(V.x + 0.6, V.y - 0.45, V.z), 0.36, "#f2f2f7");
      moving.ball(W.set(V.x - 0.6, V.y - 0.45, V.z), 0.36, "#f2f2f7");
      const j = (t * 0.15 + i / 3) % 1;
      V.set(X.psii + 5 + j * 10, -9 - j * 6, -2 + i);
      moving.ball(W.set(V.x - 0.45, V.y, V.z), 0.55, OXYGEN_COLOR);
      moving.ball(W.set(V.x + 0.45, V.y, V.z), 0.55, OXYGEN_COLOR);
    }
    // NADP⁺ comes to the reductase and leaves as NADPH; ADP + Pi leave the head as ATP
    for (let i = 0; i < 2; i++) {
      const k = (t * 0.14 + i / 2) % 1;
      const done = k > 0.5;
      V.set(X.fnr + (done ? (k - 0.5) * 22 : -10 + k * 20), done ? 10 + (k - 0.5) * 14 : 17 - k * 14, -2 + i * 4);
      for (let b = 0; b < 5; b++) moving.ball(W.set(V.x + b * 0.7, V.y + Math.sin(b) * 0.3, V.z), 0.38, done ? NADPH_COLOR : "#b07ab0");
      const j = (t * 0.16 + i / 2) % 1;
      V.set(X.atp + 4 + j * 12, 16 + j * 8, -3 + i * 6);
      for (let b = 0; b < 3; b++) moving.ball(W.set(V.x + b * 0.75, V.y, V.z), 0.4, b === 2 && j < 0.1 ? "#ffffff" : ATP_COLOR);
    }
    moving.done();
    // ATP synthase's rotor: the c ring in the membrane and the central stalk, turning
    const a0 = t * 1.6;
    for (let i = 0; i < 14; i++) {
      const a = a0 + (i / 14) * Math.PI * 2;
      for (const y of [-2.4, -0.8, 0.8, 2.4]) rotor.ball(V.set(X.atp + Math.cos(a) * 3.2, y, Math.sin(a) * 3.2), 0.95, i % 2 ? CF0_COLOR : "#c48f10");
    }
    for (let y = 3; y <= 12.5; y += 1.1) rotor.ball(V.set(X.atp + Math.cos(a0) * 0.6 * (y / 12), y, Math.sin(a0) * 0.6 * (y / 12)), 0.85, "#7d6bff");
    rotor.done();
  });
  return (
    <group>
      <Pick id="photon">
        <Instances tinted kind="stick" max={60} pen={light} emissive={1.5} />
      </Pick>
      <Pick id="electron">
        <Instances tinted kind="ball" max={60} pen={glow} emissive={1.1} />
      </Pick>
      <Instances tinted kind="ball" max={140} pen={moving} emissive={0.45} />
      <Pick id="atpsynthase">
        <Instances tinted kind="ball" max={80} pen={rotor} emissive={0.35} />
      </Pick>
    </group>
  );
}

export function ThylakoidScene() {
  return (
    <group>
      <Pick id="thylakoidmembrane">
        <Still items={HEADS} geo={BALL_GEO} emissive={0.2} roughness={0.3} glass={0.3} />
        <mesh>
          <boxGeometry args={[HX * 2, HEAD_Y * 1.5, HZ * 2]} />
          <meshStandardMaterial color="#c9a85a" transparent opacity={0.35} depthWrite={false} emissive="#6b5320" emissiveIntensity={0.4} />
        </mesh>
      </Pick>
      <Pick id="lumen">
        <Still items={FLOOR} geo={BALL_GEO} emissive={0.12} opacity={0.35} />
      </Pick>
      <Pick id="psii">
        <Still items={BEADS.psii} geo={BALL_GEO} emissive={0.28} roughness={0.3} glass={0.35} />
      </Pick>
      <Pick id="antenna">
        <Still items={BEADS.lhc} geo={BALL_GEO} emissive={0.28} roughness={0.3} glass={0.35} />
      </Pick>
      <Pick id="oec">
        <Still items={BEADS.oec} geo={BALL_GEO} emissive={0.28} roughness={0.3} glass={0.35} />
      </Pick>
      <Pick id="b6f">
        <Still items={BEADS.b6f} geo={BALL_GEO} emissive={0.28} roughness={0.3} glass={0.35} />
      </Pick>
      <Pick id="psi">
        <Still items={BEADS.psi} geo={BALL_GEO} emissive={0.28} roughness={0.3} glass={0.35} />
      </Pick>
      <Pick id="fnr">
        <Still items={BEADS.fnr} geo={BALL_GEO} emissive={0.28} roughness={0.3} glass={0.35} />
      </Pick>
      <Pick id="atpsynthase">
        <Still items={BEADS.atp} geo={BALL_GEO} emissive={0.28} roughness={0.3} glass={0.35} />
      </Pick>
      <Moving />
      <Label id="psii" at={[X.psii + 3, 6.6, 3]} side="above" />
      <Label id="antenna" at={[X.psii - 11, 3.8, 3]} side="left" />
      <Label id="oec" at={[X.psii - 3, -8, 3]} side="left" />
      <Label id="water" at={[X.psii - 6, -15, 2]} side="left" />
      <Label id="o2" at={[X.psii + 14, -14.5, -1]} side="below" />
      <Label id="pq" at={[X.psii + 16, 1.2, 4]} side="above" />
      <Label id="b6f" at={[X.b6f, 6.4, 2]} side="above" />
      <Label id="pc" at={[(X.b6f + X.psi) / 2, -11, 1]} side="below" />
      <Label id="psi" at={[X.psi + 2, 7.2, 2]} side="above" />
      <Label id="fd" at={[X.psi + 8, 11.5, 0]} side="above" />
      <Label id="fnr" at={[X.fnr + 2.5, 8.6, 2]} side="right" />
      <Label id="nadph" at={[X.fnr + 9, 15, 2]} side="above" />
      <Label id="atpsynthase" at={[X.atp - 3.5, 15, 3]} side="left" />
      <Label id="atp" at={[X.atp + 13, 22, 3]} side="right" />
      <Label id="proton" at={[X.atp - 14, -12, 6]} side="below" />
      <Label id="electron" at={[X.b6f - 7, 1.2, 2]} side="below" />
      <Label id="photon" at={[X.psi - 14, 22, -5]} side="left" />
      <Label id="stroma" at={[-HX + 8, 12, 0]} side="right" />
      <Label id="lumen" at={[-HX + 8, -11, 0]} side="right" />
      <Label id="thylakoidmembrane" at={[HX - 16, -HEAD_Y, HZ]} side="below" />
    </group>
  );
}
