"use client";
// The synapse and integration — an excitatory synapse cut open (a diagram, not to scale). Above, the button (the end of a
// sensory neuron's axon branch): vesicles full of neurotransmitter, mitochondria, voltage-gated Ca²⁺ channels in its
// membrane. The synaptic cleft. Below, the motor neuron's membrane with its receptor-channels. One impulse, slowed right
// down: it reaches the button, Ca²⁺ comes in, the vesicles waiting at the membrane fuse with it (exocytosis), the
// neurotransmitter crosses the cleft and binds the receptor-channels, they open and Na⁺ comes in (an EPSP, under the
// synapse). Then the neurotransmitter is removed — broken down by an enzyme in the cleft or taken back into the button —
// the channels close, and vesicles form again from the button's membrane.

import { useFrame } from "@react-three/fiber";
import { useCallback, useMemo, useRef, useSyncExternalStore } from "react";
import * as THREE from "three";
import { clock } from "../../core/clock";
import type { Tx, Vec3 } from "../../core/lesson";
import { lerp, ramp, rng, seg, wobble } from "../../core/math";
import { tx, useLang } from "../../i18n";
import { Instances, Pen, TextPool, Texts, textMaterial } from "../../view3d/inst";
import { Label } from "../../view3d/Label";
import { glowMaterial } from "../../view3d/materials";
import { Pick } from "../../view3d/Pick";
import { CL_COLOR, gatedBalls, ION_R, LIPID_COLOR, NA_COLOR } from "../nerve/membrane";
import { EXC_COLOR, INH_COLOR, SOMA_COLOR } from "./motoneuron";
import {
  ANTIBODY_N,
  antibodyAt,
  apArriveAt,
  bindX,
  BINDERS,
  caFlowsAt,
  caOpenAt,
  DOCKED_N,
  endoAt,
  EPSP_MV,
  EPP_MV,
  eppMv,
  type Cond,
  type Expt,
  caScale,
  condEpspMv,
  releasedM,
  vesOn,
  exptAt,
  exptContraction,
  exptFront,
  EXPT_RESULT,
  FATE_TRIP,
  fateX,
  IPSP_MV,
  ipspMv,
  MUSCLE_AP,
  naFlowsAt,
  NT_N,
  NT_PER,
  ntRelease,
  openX,
  preGlowAt,
  puffAt,
  span,
  synMsAt,
  vesicleAt,
} from "./timing";

export const CA_COLOR = "#f2f2f7";
export const CACH_COLOR = "#8e8cf0";
export const NT_COLOR = "#5ef2c2";
export const VESICLE_COLOR = "#9fd8ff";
export const RECEPTOR_COLOR = "#7ee08f";
export const ENZYME_COLOR = "#ff7ab8";
export const REUPTAKE_COLOR = "#ffd479";
export const MITO_COLOR = "#ff9f6a";
export const GABA_COLOR = "#ffd60a";
export const GABAR_COLOR = "#64b5ff";
export const ACH_COLOR = "#e0a3ff";
export const ACETATE_COLOR = "#c7c7cc";
export const ACHR_COLOR = "#40c8e0";
export const MYOFIBRIL_COLOR = "#ff6b81";
export const CURARE_COLOR = "#a2845e";
export const ESERINE_COLOR = "#2f8bff";
export const ANTIBODY_COLOR = "#d4ff3a";
export const PIPETTE_COLOR = "#cfe8ff";
/** the pain synapse (drugs lesson): the pain fibre's button, substance P, its receptors on the relay neuron */
export const PAINBUTTON_COLOR = "#ffcc00";
export const SP_COLOR = "#ff4d6d";
export const SPR_COLOR = "#c58cff";
const RELAY_SIDE = "#bf5af2";

/** what changes between the two synapses: the button, the neurotransmitter, the receptor-channels and the ion they let in */
export type SynKind = "exc" | "inh" | "nmj" | "sp";
const KIND = {
  exc: { dome: EXC_COLOR, nt: NT_COLOR, piece: "#b6f7e3", rec: RECEPTOR_COLOR, recIn: "#c8ffd6", site: "#b8f5c4", ion: "na" as const, ionColor: NA_COLOR, ionR: ION_R.na, word: "Na⁺" },
  nmj: { dome: SOMA_COLOR, nt: ACH_COLOR, piece: ACETATE_COLOR, rec: ACHR_COLOR, recIn: "#bdf1fa", site: "#c5f3fb", ion: "na" as const, ionColor: NA_COLOR, ionR: ION_R.na, word: "Na⁺" },
  sp: { dome: PAINBUTTON_COLOR, nt: SP_COLOR, piece: "#ffb3c1", rec: SPR_COLOR, recIn: "#ead6ff", site: "#e2c8ff", ion: "na" as const, ionColor: NA_COLOR, ionR: ION_R.na, word: "Na⁺" },
  inh: { dome: INH_COLOR, nt: GABA_COLOR, piece: "#fff1a8", rec: GABAR_COLOR, recIn: "#c6e2ff", site: "#bcdcff", ion: "cl" as const, ionColor: CL_COLOR, ionR: ION_R.cl, word: "Cl⁻" },
};
const CA_R = 0.6;
const NT_R = 0.32;

// ── the layout: the button's membrane above (heads at y 3 and 7), the motor neuron's below (−3 and −7) ──
export const PRE = { out: 3, in: 7, mid: 5 };
export const POST = { out: -3, in: -7, mid: -5 };
/** half the width of the button's flat face */
const FLAT = 16;
export const RECEPTORS = [-11.25, -3.75, 3.75, 11.25];
export const CA_CH = [-8.8, 8.8];
export const DOCKED_X = [-5.2, -2.6, 0, 2.6, 5.2];
export const ENZYMES: Vec3[] = [
  [-16.6, -1.3, 1.2],
  [16.6, -1.3, 1.2],
];
export const REUPTAKE_X = 14;
const VES_R = 1.15;
const WAIT_Y = PRE.in + 0.5 + VES_R + 0.15;
const ROWS = [-4.6, -1.55, 1.55, 4.6];

export function Word({ at, text, color, h }: { at: Vec3; text: string; color: string; h: number }) {
  const m = useMemo(() => textMaterial(text, color, 56), [text, color]);
  return <sprite position={at} material={m} scale={[h * (m.userData.aspect as number), h, 1]} renderOrder={6} />;
}

/** the button's outline (radius at each height, turned round the y axis, flattened front to back) */
const DOME: [number, number][] = [
  [FLAT + 0.4, PRE.out - 0.4],
  [FLAT + 1.5, PRE.mid + 1],
  [FLAT + 1.3, 10],
  [14, 14.2],
  [9, 17.6],
  [4, 19.6],
  [2.6, 21.5],
  [2.3, 23.5],
];
const DOME_Z = 0.36;
/** the dome's radius at height y (inside it, for placing things) */
export function domeR(y: number): number {
  if (y <= DOME[0][1]) return DOME[0][0];
  for (let i = 1; i < DOME.length; i++) if (y <= DOME[i][1]) return lerp(DOME[i - 1][0], DOME[i][0], (y - DOME[i - 1][1]) / (DOME[i][1] - DOME[i - 1][1]));
  return DOME[DOME.length - 1][0];
}

// ── things placed once ──
const MITOS = [
  { p: [-8.4, 12.4, -1] as Vec3, rot: 0.55 },
  { p: [9.6, 11.2, -1] as Vec3, rot: -0.45 },
];
/** the vesicles further in (not released this time): centre and the molecules' offsets */
const STORE: Vec3[] = (() => {
  const r = rng(12);
  const out: Vec3[] = [[4.5, 12.6, 1.5]];
  for (let n = 0; out.length < 17 && n < 500; n++) {
    const y = 9.6 + r() * 8.2;
    const R = domeR(y) - 2.6;
    const x = (r() * 2 - 1) * R;
    const z = (r() * 2 - 1) * 2.4;
    const p: Vec3 = [x, y, z];
    if (MITOS.some((m) => Math.hypot(m.p[0] - x, m.p[1] - y) < 3.4)) continue;
    if (out.some((q) => Math.hypot(q[0] - x, q[1] - y, q[2] - z) < 2.6)) continue;
    out.push(p);
  }
  return out;
})();
const DOTS: Vec3[] = [0, 1, 2, 3, 4, 5].map((i) => {
  const a = i * 2.39996;
  const y = 1 - (i + 0.5) / 3;
  const k = Math.sqrt(1 - y * y);
  return [0.55 * k * Math.cos(a), 0.55 * y, 0.55 * k * Math.sin(a)];
});

/** the crowds of ions outside the cells (cleft and around) and a few Na⁺ inside the motor neuron */
type Ion = "na" | "ca" | "cl";
export const NAMED: Record<Ion, Vec3> = { na: [-13.2, 0.4, 2.4], ca: [-22, 5, 2], cl: [-7.5, 0.7, 2.6] };
const CROWD: { kind: Ion; p: Vec3; seed: number; inside?: boolean }[] = (() => {
  const r = rng(5);
  const out: { kind: Ion; p: Vec3; seed: number; inside?: boolean }[] = [
    { kind: "na", p: NAMED.na, seed: 1 },
    { kind: "ca", p: NAMED.ca, seed: 2 },
    { kind: "cl", p: NAMED.cl, seed: 3 },
  ];
  const add = (kind: Ion, n: number, where: "cleft" | "out" | "in") => {
    for (let i = 0; i < n; ) {
      let p: Vec3;
      if (where === "cleft") p = [(r() * 2 - 1) * 15, -1.2 + r() * 2.6, (r() * 2 - 1) * 4];
      else if (where === "out") {
        const side = r() < 0.5 ? -1 : 1;
        p = [side * (19 + r() * 8), -1.6 + r() * 13, (r() * 2 - 1) * 4];
      } else p = [-22 + r() * 44, POST.in - 2.2 - r() * 5, (r() * 2 - 1) * 4];
      // the channels' and the receptors' ways kept clear
      if (where === "cleft" && [...RECEPTORS, ...CA_CH, REUPTAKE_X].some((x) => Math.abs(p[0] - x) < 1.6)) continue;
      out.push({ kind, p, seed: out.length + 1, inside: where === "in" });
      i++;
    }
  };
  add("na", 9, "cleft");
  add("na", 16, "out");
  add("na", 4, "in");
  add("ca", 5, "cleft");
  add("ca", 12, "out");
  // Cl⁻ drawn at the inhibitory synapse only
  add("cl", 8, "cleft");
  add("cl", 14, "out");
  add("cl", 3, "in");
  return out;
})();
/** where each released molecule settles in the cleft before it binds or is removed */
const SPOT: Vec3[] = (() => {
  const r = rng(9);
  return Array.from({ length: NT_N }, (_, m) => {
    const x0 = DOCKED_X[Math.floor(m / NT_PER)];
    return [THREE.MathUtils.clamp(x0 + (r() * 2 - 1) * 10, -15, 15), -1.0 + r() * 2.8, (r() * 2 - 1) * 3] as Vec3;
  });
})();

/** curare or eserine molecules about in the cleft (besides those holding the receptors or the enzyme) */
const FREE: Vec3[] = (() => {
  const r = rng(21);
  const out: Vec3[] = [];
  while (out.length < 10) {
    const p: Vec3 = [(r() * 2 - 1) * 15, -1.3 + r() * 2.8, (r() * 2 - 1) * 3.5];
    if (RECEPTORS.some((x) => Math.abs(p[0] - x) < 1.8)) continue;
    out.push(p);
  }
  return out;
})();
/** where curare sits: the acetylcholine's own sites on the receptor-channels */
const CURARE_AT: Vec3[] = RECEPTORS.flatMap((x) => [-0.95, 0.95].map((s) => [x + s, POST.out + 1.65, 1.6] as Vec3));
/** where eserine sits: in the enzyme's groove */
const ESERINE_AT: Vec3[] = ENZYMES.flatMap((e) => [-0.6, 0.6].map((s) => [e[0] + s, e[1] + 1.25, e[2] + 0.6] as Vec3));
/** the antibodies that find nothing to bind (near the terminal's membrane) */
const AB_FREE: Vec3[] = [
  [-7, 1.7, 2.6],
  [6.5, 1.9, -1.5],
  [13.2, 1.2, 2.4],
];
/** an antibody: a Y, its two arms down on what it binds, its stem up with the fluorescent dye */
function antibody(fork: THREE.Vector3, tilt: number, glow: number, stick: (a: Vec3, b: Vec3) => void, dye: (p: Vec3, r: number) => void) {
  const f: Vec3 = [fork.x, fork.y, fork.z];
  const up: Vec3 = [f[0] - 1.5 * Math.sin(tilt), f[1] + 1.5 * Math.cos(tilt), f[2]];
  stick(f, up);
  for (const a of [-0.6, 0.6]) stick(f, [f[0] + 1.3 * Math.sin(tilt + a), f[1] - 1.3 * Math.cos(tilt + a), f[2]]);
  dye(up, 0.4 + 0.15 * glow);
}

// ── pens ──
const lipids = new Pen(null);
const tails = new Pen(null);
const preLipids = new Pen(null);
const preTails = new Pen(null);
const ions: Record<Ion, Pen> = { na: new Pen(null), ca: new Pen(null), cl: new Pen(null) };
const vesicles = new Pen(null);
const nt = new Pen(null);
const cach = new Pen(null);
const recs = new Pen(null);
const sites = new Pen(null);
const reup = new Pen(null);
const fibrils = new Pen(null);
const xBalls = new Pen(null);
const xSticks = new Pen(null);
const words = new Texts();
const P = new THREE.Vector3();
const Q = new THREE.Vector3();
const C = new THREE.Color();
const WHITE = new THREE.Color("#ffffff");

/** the motor neuron's membrane: drawn once */
function PostBilayer({ id }: { id: string }) {
  const drawn = useRef(false);
  useFrame(() => {
    if (drawn.current || !lipids.mesh || !tails.mesh) return;
    drawn.current = true;
    for (let x = -36; x <= 42; x += 1.15)
      for (const z of ROWS) {
        if (RECEPTORS.some((h) => Math.abs(x - h) < 2.9) && Math.abs(z) < 2.4) continue;
        for (const [y, s] of [
          [POST.out, 1],
          [POST.in, -1],
        ]) {
          lipids.ball([x, y, z], 0.5, LIPID_COLOR);
          for (const dx of [-0.18, 0.18]) tails.stick([x + dx, y - s * 0.4, z], [x + dx * 1.4, POST.mid + s * 0.25, z], 0.09, "#e8c79a");
        }
      }
    lipids.done();
    tails.done();
  });
  return (
    <Pick id={id}>
      <Instances tinted kind="ball" max={600} pen={lipids} emissive={0.25} />
      <Instances tinted kind="stick" max={1200} pen={tails} emissive={0.12} />
    </Pick>
  );
}

/** the reuptake transporter: two halves round a way through, open toward the cleft (o 0) or the button (o 1) */
function reuptakeBalls(o: number, out: (p: Vec3, r: number) => void) {
  for (const sx of [-1, 1])
    for (const z of [-0.8, 0.8])
      for (let j = 0; j < 6; j++) {
        const y = -2.6 + (5.2 * j) / 5;
        const gap = 0.1 + 0.7 * (y < 0 ? (1 - o) * (-y / 2.6) : o * (y / 2.6));
        out([sx * (0.75 + gap), y, z], 0.55);
      }
}
/** an enzyme in the cleft: a lump of spheres with a groove on top */
const ENZ_BALLS: { p: Vec3; r: number }[] = (() => {
  const out: { p: Vec3; r: number }[] = [];
  const r = rng(3);
  for (let i = 0; i < 12; i++) {
    const a = i * 2.39996;
    const y = -0.6 + (i / 11) * 1.2;
    out.push({ p: [1.2 * Math.cos(a), y, 1.0 * Math.sin(a)], r: 0.55 + 0.15 * r() });
  }
  return out;
})();

/** a docked vesicle in an experiment: none fuses without Ca²⁺, nor when the nerve is not stimulated */
const vesX = (i: number, t: number, x: Cond | null) => (vesOn(i, x) ? vesicleAt(i, t) : { sink: 0, open: 0 });
/** the micropipette (the injection): its tip in the cleft, its wide end up to the left */
export const TIP: Vec3 = [-15.2, 0.6, 2];
const BASE: Vec3 = [-34, 6.6, 2];
const AXIS = new THREE.Vector3(BASE[0] - TIP[0], BASE[1] - TIP[1], 0).normalize();
const PIPE_LEN = Math.hypot(BASE[0] - TIP[0], BASE[1] - TIP[1]);
/** a molecule's place before its end (in its vesicle — or in the micropipette — crossing the cleft, settled, bound) */
function ntBase(m: number, t: number, out: THREE.Vector3, x: Cond | null): THREE.Vector3 {
  const v = Math.floor(m / NT_PER);
  const x0 = DOCKED_X[v];
  const rel = releasedM(m, x) ? ntRelease(m) : Infinity;
  const d = DOTS[m % NT_PER];
  const sp = SPOT[m];
  if (x === "inject") {
    // queued in the micropipette, then puffed out toward its place in the cleft
    const a = puffAt(m);
    if (t < a) {
      const gone = THREE.MathUtils.clamp(Math.floor((t - puffAt(0)) / 0.04) + 1, 0, NT_N);
      const q = m - gone;
      out.set(TIP[0], TIP[1], TIP[2]).addScaledVector(AXIS, 0.7 + 0.42 * q);
      return out.add(Q.set(0.12 * Math.sin(m * 2.1), 0.12 * Math.cos(m * 1.7), 0.25 * Math.sin(m * 1.3)));
    }
    const u = t - a;
    const k = ramp(u, 0, 1.1);
    if (u < 1.1) out.set(TIP[0], TIP[1], TIP[2]).lerp(Q.set(sp[0], sp[1], sp[2]), 1 - (1 - k) * (1 - k));
    else out.set(sp[0] + 0.5 * wobble(t, m + 1), sp[1] + 0.35 * wobble(t + 3, m + 1.5), sp[2] + 0.5 * wobble(t + 7, m + 2));
  } else if (t < rel) {
    const s = vesX(v, t, x);
    return out.set(x0 + d[0] * (1 - s.open), lerp(WAIT_Y, PRE.in, s.sink) - 1.2 * s.open + d[1], 0.5 + d[2]);
  } else {
    const u = t - rel;
    if (u < 0.45) out.set(x0 + d[0], lerp(PRE.in - 1.2, PRE.out - 0.8, u / 0.45), 0.5 + d[2]);
    else if (u < 2.2) out.set(x0 + d[0], PRE.out - 0.8, 0.5 + d[2]).lerp(Q.set(sp[0], sp[1], sp[2]), ramp(u, 0.45, 2.2));
    else out.set(sp[0] + 0.5 * wobble(t, m + 1), sp[1] + 0.35 * wobble(t + 3, m + 1.5), sp[2] + 0.5 * wobble(t + 7, m + 2));
  }
  const b = bindX(m, x);
  if (b && t >= b.at - 1) {
    const site = Q.set(RECEPTORS[b.k] + (BINDERS[b.k][0] === m ? -0.95 : 0.95), POST.out + 1.65, 1.6);
    if (t < b.at) out.lerp(site, ramp(t, b.at - 1, b.at));
    else out.copy(site);
  }
  return out;
}
const R0 = new THREE.Vector3();
/** a molecule now: where, how big, and pieces after the enzyme (null: gone) */
/** (`enz`: every molecule broken down in the cleft, none taken back — substance P) */
function ntNow(m: number, t: number, color: string, piece: string, ache: boolean, put: (p: THREE.Vector3, r: number, color: string) => void, x: Cond | null = null, enz = false) {
  const f0 = fateX(m, x);
  const f = ache || enz ? { ...f0, by: "enzyme" as const } : f0;
  if (t < f.at) return void put(ntBase(m, t, P, x), NT_R, color);
  ntBase(m, f.at, R0, x);
  const u = t - f.at;
  if (f.by === "enzyme") {
    const e = ENZYMES[R0.x < 0 ? 0 : 1];
    const site = Q.set(e[0] + (R0.x < 0 ? 0.6 : -0.6), e[1] + 1.25, e[2] + 0.6);
    if (u < FATE_TRIP) return void put(P.copy(R0).lerp(site, ramp(u, 0, FATE_TRIP)), NT_R, color);
    const k = seg(u, FATE_TRIP + 0.3, FATE_TRIP + 1.6);
    if (k >= 1 && !ache) return;
    if (k <= 0) return void put(P.copy(site), NT_R, color);
    if (ache) {
      // acetylcholine → choline (taken back into the terminal) + acetate (drifts off)
      const v = u - FATE_TRIP - 0.3;
      if (v < 1.3) put(P.copy(site).add(Q.set(1.2 * k, 1.0 * k, -0.3 * k)), 0.22 * (1 - ramp(v, 0.8, 1.3)), piece);
      if (v < 0) return void put(P.copy(site), NT_R, color);
      const mouth = Q.set(REUPTAKE_X, PRE.out - 1.3, 1.2);
      if (v < 2.6) return void put(P.copy(site).lerp(mouth, ramp(v, 0, 2.6)), 0.26, color);
      const w = seg(v, 2.6, 3.8);
      if (w >= 1) return;
      return void put(P.set(REUPTAKE_X, lerp(PRE.out - 1.3, PRE.in + 2.2, w), 1.2 - 0.6 * w), 0.26 * (1 - ramp(w, 0.75, 1)), color);
    }
    // broken in two: the pieces drift off and fade
    const s = 0.24 * (1 - ramp(k, 0.6, 1));
    put(P.copy(site).add(Q.set(-1.4 * k, 0.9 * k, 0.4 * k)), s, piece);
    put(P.copy(site).add(Q.set(1.4 * k, 1.1 * k, -0.3 * k)), s, piece);
    return;
  }
  const mouth = Q.set(REUPTAKE_X, PRE.out - 1.3, 1.2);
  if (u < FATE_TRIP) return void put(P.copy(R0).lerp(mouth, ramp(u, 0, FATE_TRIP)), NT_R, color);
  const k = seg(u, FATE_TRIP, FATE_TRIP + 1.4);
  if (k >= 1) return;
  put(P.set(REUPTAKE_X, lerp(PRE.out - 1.3, PRE.in + 2.2, k), 1.2 - 0.6 * k), NT_R * (1 - ramp(k, 0.75, 1)), color);
}

/** a Ca²⁺ ion through a channel: up from the cleft, through the pore, into the button toward the vesicles, then gone */
function caPath(ch: number, f: number, i: number, out: THREE.Vector3) {
  const x = CA_CH[ch];
  const fan = 3.2 * Math.sin(i * 2.39);
  if (f < 0.32) {
    const u = f / 0.32;
    return out.set(x + fan * (1 - u) * (1 - u), lerp(-1.4, PRE.out - 1, u), 1.2 + 0.6 * Math.cos(i) * (1 - u));
  }
  if (f < 0.62) return out.set(x + 0.25 * Math.sin(i + f * 9), lerp(PRE.out - 1, PRE.in + 1, (f - 0.32) / 0.3), 1.2);
  const u = (f - 0.62) / 0.38;
  const goal = DOCKED_X[(i * 3) % DOCKED_N] + (ch ? 1 : -1) * 0.8;
  return out.set(lerp(x, goal, u), PRE.in + 1 + 0.9 * Math.sin(u * Math.PI), 1.2 + 0.6 * u);
}
/** a Na⁺ ion through a receptor-channel, from the cleft into the motor neuron */
function naPath(k: number, f: number, i: number, out: THREE.Vector3) {
  const x = RECEPTORS[k];
  const fan = 2.4 * Math.sin(i * 2.39 + k);
  if (f < 0.3) {
    const u = f / 0.3;
    return out.set(x + fan * (1 - u) * (1 - u), lerp(0.8, POST.out + 1, u), 1.0 + 0.4 * (1 - u));
  }
  if (f < 0.62) return out.set(x + 0.25 * Math.sin(i + f * 9), lerp(POST.out + 1, POST.in - 1, (f - 0.3) / 0.32), 0.4);
  const u = (f - 0.62) / 0.38;
  return out.set(x - fan * u * 1.4, lerp(POST.in - 1, POST.in - 5, u), 0.4 + 0.8 * u);
}

type Mats = { dome: THREE.ShaderMaterial; fill: THREE.MeshStandardMaterial; wave: THREE.MeshBasicMaterial; enz: THREE.MeshStandardMaterial; ap: THREE.MeshBasicMaterial };
const mats: Partial<Record<SynKind, Mats>> = {};
function synMats(kind: SynKind): Mats {
  const c = KIND[kind].dome;
  if (!mats[kind])
    mats[kind] = {
      dome: glowMaterial({ color: c, power: 2.4, strength: 0.75, base: 0.03 }),
      fill: new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.1, transparent: true, opacity: 0.07, depthWrite: false, side: THREE.DoubleSide }),
      wave: new THREE.MeshBasicMaterial({ color: "#c8f1ff", transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }),
      enz: new THREE.MeshStandardMaterial({ color: ENZYME_COLOR, emissive: ENZYME_COLOR, emissiveIntensity: 0.35, roughness: 0.45 }),
      ap: new THREE.MeshBasicMaterial({ color: "#ff9f5a", transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }),
    };
  return mats[kind]!;
}

const PLUS_X = Array.from({ length: 23 }, (_, i) => -27 + i * 3);
const stepOf = (t: number) => {
  for (const id of ["removal", "binding", "exocytosis", "calcium"]) if (t >= span(id).start) return id;
  return "structure";
};
/** at the junction during the experiments: the experiment and whether its result is shown ("curare:1") */
const exptStep = (raw: number) => {
  const e = exptAt(raw);
  return e ? `${e.id}:${e.local >= EXPT_RESULT[e.id] ? 1 : 0}` : null;
};
const same = (t: number) => t;

/** the synapse: excitatory (its own phase) or inhibitory (`map`: the inhibitory phase's time → this time line); `cond`:
 *  played under a condition (enkephalin); `bare`: without its caption and step labels (a scene drawn over it has its own) */
export function SynapseScene({ kind = "exc", map = same, cond = null, bare = false }: { kind?: SynKind; map?: (t: number) => number; cond?: Cond | null; bare?: boolean }) {
  const lang = useLang();
  const K = KIND[kind];
  const snap = useCallback(() => (kind === "nmj" && exptStep(clock.get().t)) || stepOf(map(clock.get().t)), [map, kind]);
  const step = useSyncExternalStore(clock.subscribe, snap, () => "structure");
  const [exId, exPart] = step.split(":");
  const ex = exPart === undefined ? null : (exId as Expt);
  const dome = useMemo(() => {
    const g = new THREE.LatheGeometry(
      DOME.map(([r, y]) => new THREE.Vector2(r, y)),
      64,
    );
    g.scale(1, 1, DOME_Z);
    return g;
  }, []);
  const mito = useMemo(() => new THREE.CapsuleGeometry(1.25, 3.4, 8, 20), []);
  const mitoRim = useMemo(() => glowMaterial({ color: MITO_COLOR, power: 2, strength: 0.9, base: 0.08 }), []);
  const pipe = useMemo(() => new THREE.CylinderGeometry(1.45, 0.14, PIPE_LEN, 28, 1, true), []);
  const pipeRim = useMemo(() => glowMaterial({ color: PIPETTE_COLOR, power: 1.4, strength: 1.1, base: 0.1 }), []);
  const plus = useRef<(THREE.Sprite | null)[]>([]);
  const minus = useRef<(THREE.Sprite | null)[]>([]);
  const flipPlus = useRef<(THREE.Sprite | null)[]>([]);
  const flipMinus = useRef<(THREE.Sprite | null)[]>([]);
  const plusMat = useMemo(() => textMaterial("+", "#ff9f6a", 64), []);
  const minusMat = useMemo(() => textMaterial("−", "#7ab8ff", 64), []);
  const M = synMats(kind);
  const waveRef = useRef<THREE.Mesh>(null);
  const apRefs = useRef<(THREE.Mesh | null)[]>([]);
  useFrame(({ camera }) => {
    const raw = clock.get().t;
    const t = map(raw);
    const e = kind === "nmj" ? exptAt(raw) : null;
    const x: Cond | null = e?.id ?? cond;
    const MM = synMats(kind);
    words.toward.copy(camera.position).normalize();
    // the impulse coming down into the button, the button's membrane lit
    const a = x === "inject" ? -1 : apArriveAt(t);
    const glow = x === "inject" ? 0 : preGlowAt(t);
    MM.dome.uniforms.uStrength.value = 0.75 + 0.9 * glow;
    if (waveRef.current) {
      waveRef.current.visible = a >= 0;
      waveRef.current.position.set(0, lerp(27, PRE.in + 1, a), 0);
      MM.wave.opacity = a >= 0 ? 0.55 * (1 - ramp(a, 0.85, 1)) : 0;
    }
    // the button's membrane: the pores opened by fusing vesicles
    const pores = DOCKED_X.map((px, i) => {
      const v = vesX(i, t, x);
      return { x: px, w: 1.7 * ramp(v.sink, 0.6, 1) * (1 - ramp(v.open, 0.7, 1)) };
    });
    for (let x = -FLAT; x <= FLAT + 0.01; x += 1.15)
      for (const z of ROWS) {
        if ((CA_CH.some((h) => Math.abs(x - h) < 2.9) || (kind !== "sp" && Math.abs(x - REUPTAKE_X) < 2.1)) && Math.abs(z) < 2.4) continue;
        // where a vesicle fuses the membrane opens (all the way to the front, so the fusion is seen)
        if (pores.some((p) => p.w > 0 && Math.abs(x - p.x) < p.w && z > -2)) continue;
        for (const [y, s] of [
          [PRE.in, 1],
          [PRE.out, -1],
        ]) {
          C.set(LIPID_COLOR).lerp(WHITE, 0.4 * glow);
          preLipids.ball([x, y, z], 0.5, `#${C.getHexString()}`);
          for (const dx of [-0.18, 0.18]) preTails.stick([x + dx, y - s * 0.4, z], [x + dx * 1.4, PRE.mid + s * 0.25, z], 0.09, "#e8c79a");
        }
      }
    preLipids.done();
    preTails.done();
    // the Ca²⁺ channels and the reuptake transporter
    const co = x === "inject" ? 0 : caOpenAt(t) * caScale(x);
    for (const x of CA_CH) gatedBalls(co, (p, r, inner) => cach.ball([x + p[0], PRE.mid + p[1], p[2]], r, inner ? "#cfcdff" : CACH_COLOR));
    cach.done();
    const rmv = span("removal").start;
    const ro = x === "noca" || x === "eserine" ? 0.5 : 0.5 + 0.5 * Math.sin(Math.max(0, t - rmv - 2.2) * 2.6) * ramp(t, rmv + 2, rmv + 2.6) * (1 - ramp(t, rmv + 9.8, rmv + 10.8));
    if (kind !== "sp") reuptakeBalls(ro, (p, r) => reup.ball([REUPTAKE_X + p[0], PRE.mid + p[1], p[2]], r, REUPTAKE_COLOR));
    reup.done();
    // the receptor-channels, their binding sites
    RECEPTORS.forEach((rx, k) => {
      const o = openX(k, t, x);
      gatedBalls(o, (p, r, inner) => recs.ball([rx + p[0], POST.mid + p[1], p[2]], r, inner ? K.recIn : K.rec));
      for (const sx of [-0.95, 0.95])
        for (let j = 0; j < 3; j++) {
          const an = (j / 3) * Math.PI * 2;
          sites.ball([rx + sx + 0.42 * Math.cos(an), POST.out + 1.15, 1.6 + 0.42 * Math.sin(an)], 0.26, K.site);
        }
    });
    recs.done();
    sites.done();
    // the crowds and the ions passing
    for (const c of CROWD) {
      if ((c.kind === "cl" && kind !== "inh") || (c.inside && kind === "nmj") || (c.kind === "ca" && x === "noca")) continue;
      const j = 0.35;
      ions[c.kind].ball([c.p[0] + j * wobble(t, c.seed), c.p[1] + j * wobble(t + 3, c.seed + 0.5), c.p[2] + j * wobble(t + 7, c.seed + 0.25)], ION_SIZE[c.kind], ION_COLOR[c.kind]);
    }
    // under enkephalin (or a dose of morphine) fewer Ca²⁺ come in
    const cs = caScale(x);
    const cf = x === "noca" || x === "inject" ? [] : caFlowsAt(t).filter((_, i) => (i * cs) % 1 < cs - 1e-9 || cs >= 1);
    cf.forEach((c, i) => {
      const fade = c.f > 0.9 ? 1 - (c.f - 0.9) / 0.1 : 1;
      ions.ca.ball(caPath(c.ch, c.f, i, P), CA_R * fade, CA_COLOR);
    });
    if (cf.length > 2) words.put("Ca²⁺", [CA_CH[1] + 3.6, 0.2, 2.5], 1.3, CA_COLOR, 0.4);
    const nf = naFlowsAt(t, x);
    nf.forEach((n, i) => ions[K.ion].ball(naPath(n.k, n.f, i, P), K.ionR, K.ionColor));
    if (nf.length > 2) words.put(K.word, [RECEPTORS[3] + 3.4, -11, 2.5], 1.3, K.ionColor, 0.4);
    ions.na.done();
    ions.ca.done();
    ions.cl.done();
    // the vesicles: those further in, the docked ones (moving on, fusing), and those formed again
    for (const s of STORE) {
      vesicles.ball(s, VES_R, VESICLE_COLOR);
      for (const d of DOTS) nt.ball([s[0] + d[0], s[1] + d[1], s[2] + d[2]], NT_R, K.nt);
    }
    DOCKED_X.forEach((dx, i) => {
      const v = vesX(i, t, x);
      if (v.open >= 1) return;
      vesicles.ball([dx, lerp(WAIT_Y, PRE.in, v.sink) - 1.2 * v.open, 0.5], VES_R * (1 - 0.85 * v.open), VESICLE_COLOR);
      // with the injection the docked vesicles keep their molecules (those released come from the micropipette)
      if (x === "inject") for (const d of DOTS) nt.ball([dx + d[0], WAIT_Y + d[1], 0.5 + d[2]], NT_R, K.nt);
    });
    for (let k = 0; k < 2 && x !== "noca" && x !== "inject"; k++) {
      const e = endoAt(k, t);
      if (e < 0) continue;
      const x = DOCKED_X[k === 0 ? 1 : 3];
      vesicles.ball([x, lerp(PRE.in - 0.2, WAIT_Y + 1.6, ramp(e, 0.1, 1)), 0.5], VES_R * ramp(e, 0, 0.3), VESICLE_COLOR);
      // filled again
      const fill = ramp(e, 0.55, 1);
      if (fill > 0) for (const d of DOTS) nt.ball([x + d[0], WAIT_Y + 1.6 + d[1], 0.5 + d[2]], NT_R * fill, K.nt);
    }
    vesicles.done();
    // the docked vesicles' molecules: released, settled, bound, removed
    for (let m = 0; m < NT_N; m++) ntNow(m, t, K.nt, K.piece, kind === "nmj", (p, r, color) => nt.ball(p, r, color), x, kind === "sp");
    nt.done();
    // the enzymes (a flash as they cut)
    let cut = 0;
    for (let m = 0; m < NT_N; m++) {
      const f = fateX(m, x);
      if (f.by === "enzyme" || kind === "nmj" || kind === "sp") cut = Math.max(cut, ramp(t, f.at + FATE_TRIP + 0.1, f.at + FATE_TRIP + 0.35) * (1 - ramp(t, f.at + FATE_TRIP + 0.6, f.at + FATE_TRIP + 1)));
    }
    MM.enz.emissiveIntensity = 0.35 + 0.8 * cut;
    // the potential under the synapse: the charges near the receptors flip a little during the EPSP
    // (at the inhibitory one the inside gets more negative: the charges near the receptors grow)
    const inPhase = t >= span("excitatory").start;
    const ms = synMsAt(t);
    const blocked = x === "noca" || x === "curare";
    const k = !inPhase || blocked ? 0 : kind === "exc" || kind === "sp" ? (condEpspMv(ms, x) + 70) / EPSP_MV : kind === "nmj" && ms < MUSCLE_AP ? (0.6 * (eppMv(ms) + 70)) / EPP_MV : x === "eserine" ? 0.5 : 0;
    const more = !inPhase || kind !== "inh" ? 0 : (-70 - ipspMv(ms)) / IPSP_MV;
    // at the junction the muscle action potential then runs both ways along the fibre: the charges flip where it is
    const front = kind === "nmj" && inPhase ? exptFront(e?.id ?? null, ms) : -1;
    PLUS_X.forEach((x, i) => {
      const nearX = Math.abs(x + 1.5) < 14;
      const d = Math.abs(x + 1.5);
      const ap = front >= 0 && d < front + 1 && d > front - 13 ? Math.min(1, (front + 1 - d) / 3) : 0;
      const near = Math.max(nearX ? k : 0, ap);
      const sz = 1.2 * (1 - 0.75 * near) * (1 + 0.7 * (nearX ? more : 0));
      plus.current[i]?.scale.set(sz, sz, 1);
      minus.current[i]?.scale.set(sz, sz, 1);
      flipPlus.current[i]?.scale.set(1.2 * near * 0.8, 1.2 * near * 0.8, 1);
      flipMinus.current[i]?.scale.set(1.2 * near * 0.8, 1.2 * near * 0.8, 1);
    });
    // the muscle fibre: the action potential's two fronts, the myofibrils shortening
    if (kind === "nmj") {
      apRefs.current.forEach((m, j) => {
        if (!m) return;
        m.visible = front >= 0 && front < 40;
        m.position.set((j ? 1 : -1) * front - 1.5, POST.mid, 1);
      });
      MM.ap.opacity = front >= 0 ? 0.32 * (1 - ramp(front, 30, 40)) : 0;
      const con = inPhase ? exptContraction(e?.id ?? null, ms) : 0;
      const sar = 4 - 0.9 * con;
      const ib = (1.6 - 0.9 * con) / 2 - 0.06;
      for (const [y, z] of [
        [-10.2, -1],
        [-11.9, 1],
      ])
        for (let n = -9; n <= 9; n++) {
          const cx = n * sar - 1.5;
          fibrils.box([cx, y, z], 0.1, 1.0, 1.0, "#ffffff");
          fibrils.box([cx + sar / 2, y, z], 2.4, 1.0, 1.0, MYOFIBRIL_COLOR);
          fibrils.box([cx + 0.05 + ib / 2, y, z], ib, 0.9, 0.9, "#ffd1dc");
          fibrils.box([cx + sar - 0.05 - ib / 2, y, z], ib, 0.9, 0.9, "#ffd1dc");
        }
    }
    fibrils.done();
    // the experiments' own molecules: curare on the receptors, eserine in the enzyme, the fluorescent antibodies
    if (e && (x === "curare" || x === "eserine")) {
      const at = x === "curare" ? CURARE_AT : ESERINE_AT;
      const color = x === "curare" ? CURARE_COLOR : ESERINE_COLOR;
      const put = (p: THREE.Vector3) => {
        if (x === "curare") {
          // a long molecule with two heads
          xBalls.ball([p.x - 0.38, p.y, p.z], 0.44, color);
          xBalls.ball([p.x + 0.38, p.y, p.z], 0.44, color);
        } else xBalls.ball([p.x, p.y, p.z], 0.5, color);
      };
      at.forEach((q, j) => {
        const from = Q.set(q[0] + 3 * Math.sin(j * 2.3), 1.6 + 0.5 * Math.cos(j * 1.9), q[2] + 1.5 * Math.sin(j * 1.4));
        put(P.copy(from).lerp(R0.set(q[0], q[1], q[2]), ramp(e.local, 0.3 + 0.08 * j, 1.7 + 0.08 * j)));
      });
      FREE.forEach((q, j) => put(P.set(q[0] + 0.5 * wobble(raw, j + 11), q[1] + 0.35 * wobble(raw + 3, j + 11.5), q[2] + 0.5 * wobble(raw + 7, j + 12))));
    }
    if (e && x === "immuno") {
      const stick = (p: Vec3, q: Vec3) => xSticks.stick(p, q, 0.18, ANTIBODY_COLOR);
      const dye = (p: Vec3, r: number) => xBalls.ball(p, r, ANTIBODY_COLOR);
      for (let j = 0; j < ANTIBODY_N; j++) {
        const sd = j % 2 ? 1 : -1;
        const x0 = RECEPTORS[Math.floor(j / 2)] + sd * 1.7;
        const f = antibodyAt(j, e.local);
        P.set(x0 + 2.5 * Math.sin(j * 2.3), 1.6 + 0.3 * Math.cos(j), 1.4 + 2 * Math.sin(j * 1.7)).lerp(Q.set(x0, POST.out + 2.25, 1.4), 1 - (1 - f) * (1 - f));
        antibody(P, lerp(j * 1.3, sd * 0.3, f), f, stick, dye);
      }
      AB_FREE.forEach((q, j) => antibody(P.set(q[0] + 0.5 * wobble(raw, j + 21), q[1] + 0.3 * wobble(raw + 3, j + 21.5), q[2]), 2.6 + j + 0.3 * wobble(raw, j + 22), 0, stick, dye));
    }
    xBalls.done();
    xSticks.done();
    words.done();
  });
  return (
    <group>
      <Pick id={kind === "nmj" ? "endplate" : kind === "sp" ? "painbutton" : "button"}>
        <mesh geometry={dome} material={M.fill} />
        <mesh geometry={dome} material={M.dome} />
      </Pick>
      <mesh ref={waveRef} material={M.wave} visible={false}>
        <sphereGeometry args={[3.2, 24, 16]} />
      </mesh>
      <Pick id="presyn">
        <Instances tinted kind="ball" max={260} pen={preLipids} emissive={0.25} />
        <Instances tinted kind="stick" max={520} pen={preTails} emissive={0.12} />
      </Pick>
      <PostBilayer id={kind === "nmj" ? "sarcolemma" : "postsyn"} />
      <Pick id="mitochondrion">
        {MITOS.map((m, i) => (
          <mesh key={i} geometry={mito} material={mitoRim} position={m.p} rotation={[0, 0, m.rot + Math.PI / 2]} />
        ))}
      </Pick>
      <Pick id="vesicle">
        <Instances tinted kind="ball" max={STORE.length + DOCKED_N + 2} pen={vesicles} emissive={0.3} opacity={0.32} />
      </Pick>
      <Pick id={kind === "exc" ? "neurotransmitter" : kind === "inh" ? "gaba" : kind === "sp" ? "substancep" : "ach"}>
        <Instances tinted kind="ball" max={(STORE.length + 2) * NT_PER + NT_N * 3} pen={nt} emissive={0.7} />
      </Pick>
      <Pick id="cachannel">
        <Instances tinted kind="ball" max={130} pen={cach} emissive={0.4} />
      </Pick>
      {kind !== "sp" && (
        <Pick id={kind === "nmj" ? "cholineup" : "reuptake"}>
          <Instances tinted kind="ball" max={30} pen={reup} emissive={0.4} />
        </Pick>
      )}
      <Pick id={kind === "exc" ? "receptor" : kind === "inh" ? "gabareceptor" : kind === "sp" ? "spreceptor" : "achreceptor"}>
        <Instances tinted kind="ball" max={4 * 56} pen={recs} emissive={0.4} />
        <Instances tinted kind="ball" max={4 * 6} pen={sites} emissive={0.4} />
      </Pick>
      <Pick id={kind === "nmj" ? "ache" : "enzyme"}>
        {ENZYMES.map((e, i) => (
          <group key={i} position={e}>
            {ENZ_BALLS.map((b, j) => (
              <mesh key={j} position={b.p} scale={b.r} material={M.enz}>
                <icosahedronGeometry args={[1, 2]} />
              </mesh>
            ))}
          </group>
        ))}
      </Pick>
      <Pick id="na">
        <Instances tinted kind="ball" max={80} pen={ions.na} emissive={0.55} />
      </Pick>
      <Pick id="ca">
        <Instances tinted kind="ball" max={60} pen={ions.ca} emissive={0.55} />
      </Pick>
      <Pick id="cl">
        <Instances tinted kind="ball" max={80} pen={ions.cl} emissive={0.55} />
      </Pick>
      {PLUS_X.map((x, i) => (
        <sprite key={`p${i}`} ref={(s) => void (plus.current[i] = s)} position={[x + 1.5, POST.out + 1.1, 5.4]} material={plusMat} scale={[1.2, 1.2, 1]} renderOrder={7} />
      ))}
      {PLUS_X.map((x, i) => (
        <sprite key={`m${i}`} ref={(s) => void (minus.current[i] = s)} position={[x + 1.5, POST.in - 1.1, 5.4]} material={minusMat} scale={[1.2, 1.2, 1]} renderOrder={7} />
      ))}
      {PLUS_X.map((x, i) => (
        <sprite key={`fp${i}`} ref={(s) => void (flipPlus.current[i] = s)} position={[x + 1.5, POST.in - 1.1, 5.4]} material={plusMat} scale={[0, 0, 1]} renderOrder={7} />
      ))}
      {PLUS_X.map((x, i) => (
        <sprite key={`fm${i}`} ref={(s) => void (flipMinus.current[i] = s)} position={[x + 1.5, POST.out + 1.1, 5.4]} material={minusMat} scale={[0, 0, 1]} renderOrder={7} />
      ))}
      {kind === "nmj" && (
        <>
          <Pick id="myofibril">
            <Instances tinted kind="box" max={2 * 19 * 4} pen={fibrils} emissive={0.18} opacity={0.85} />
          </Pick>
          {[0, 1].map((j) => (
            <mesh key={j} ref={(m) => void (apRefs.current[j] = m)} material={M.ap} visible={false}>
              <boxGeometry args={[1.4, 5.2, 9.6]} />
            </mesh>
          ))}
        </>
      )}
      {(ex === "curare" || ex === "eserine" || ex === "immuno") && (
        <Pick id={ex === "immuno" ? "antibody" : ex}>
          <Instances tinted kind="ball" max={40} pen={xBalls} emissive={ex === "immuno" ? 1.2 : 0.45} />
          <Instances tinted kind="stick" max={40} pen={xSticks} emissive={0.9} />
        </Pick>
      )}
      {ex === "inject" && (
        <Pick id="micropipette">
          <mesh geometry={pipe} material={pipeRim} position={[(TIP[0] + BASE[0]) / 2, (TIP[1] + BASE[1]) / 2, TIP[2]]} rotation={[0, 0, Math.atan2(-AXIS.x, AXIS.y)]} />
        </Pick>
      )}
      <TextPool max={3} pool={words} />
      <Word at={bare ? [21, 21.5, 0] : [-22, 17, 0]} text={tx(TEXT[kind].pre, lang)} color={K.dome} h={1.3} />
      <Word at={kind === "nmj" ? [-24, -14.4, 6] : [-22, -13.4, 2]} text={tx(TEXT[kind].post, lang)} color={kind === "nmj" ? MYOFIBRIL_COLOR : kind === "sp" ? RELAY_SIDE : SOMA_COLOR} h={1.3} />
      {!bare && (
        <Word
          at={[1, kind === "nmj" ? -16.6 : -15.4, 6]}
          text={tx(ex ? W_EXPT[ex][exPart === "1" ? 1 : 0] : TEXT[kind].W[step], lang)}
          color={ex ? EXPT_COLOR[ex] : (TEXT[kind].color[step] ?? "#f5f5f7")}
          h={1.25}
        />
      )}
      {ex === "noca" && <Label id="cachannel" side="left" at={[CA_CH[0] - 3.3, PRE.mid, 1]} />}
      {ex === "inject" && <Label id="micropipette" side="above" at={[lerp(TIP[0], BASE[0], 0.5), lerp(TIP[1], BASE[1], 0.5) + 1, TIP[2]]} />}
      {ex === "immuno" && <Label id="antibody" side="right" at={[RECEPTORS[3] + 2.6, POST.out + 3.4, 1.4]} />}
      {ex === "curare" && <Label id="curare" side="right" at={[RECEPTORS[3] + 1.4, POST.out + 1.65, 1.6]} />}
      {ex === "eserine" && <Label id="eserine" side="left" at={[ENZYMES[0][0] - 1.2, ENZYMES[0][1] + 1.25, ENZYMES[0][2] + 0.6]} />}
      {kind === "nmj" && step === "structure" && (
        <>
          <Label id="endplate" side="left" at={[-domeR(13.6) * 1.02, 13.6, 0]} />
          <Label id="ach" side="left" at={[DOCKED_X[0] - 0.4, WAIT_Y, 1.2]} />
          <Label id="achreceptor" side="right" at={[RECEPTORS[3] + 2.6, POST.mid, 1.5]} />
          <Label id="ache" side="left" at={[ENZYMES[0][0] - 1.4, ENZYMES[0][1], ENZYMES[0][2]]} />
          <Label id="sarcolemma" side="above" at={[25, POST.out + 0.5, 4.6]} />
          <Label id="myofibril" side="right" at={[27, -10.2, 0]} />
        </>
      )}
      {kind === "nmj" && step === "binding" && (
        <>
          <Label id="achreceptor" side="right" at={[RECEPTORS[3] + 2.6, POST.mid, 1.5]} />
          <Label id="epp" side="left" at={[-15.5, POST.in - 1.1, 5.4]} />
          <Label id="muscleap" side="above" at={[25, POST.out + 1.4, 5]} />
        </>
      )}
      {kind === "nmj" && step === "removal" && (
        <>
          <Label id="ache" side="left" at={[ENZYMES[0][0] - 1.4, ENZYMES[0][1], ENZYMES[0][2]]} />
          <Label id="cholineup" side="right" at={[REUPTAKE_X + 1.6, PRE.in + 0.8, 1]} />
        </>
      )}
      {kind === "inh" && step === "structure" && (
        <>
          <Label id="inhibitory" side="left" at={[-domeR(13.6) * 1.02, 13.6, 0]} />
          <Label id="gaba" side="left" at={[DOCKED_X[0] - 0.4, WAIT_Y, 1.2]} />
          <Label id="gabareceptor" side="right" at={[RECEPTORS[3] + 2.6, POST.mid, 1.5]} />
          <Label id="cl" side="left" at={[NAMED.cl[0] - 0.6, NAMED.cl[1], NAMED.cl[2]]} />
        </>
      )}
      {kind === "inh" && step === "binding" && (
        <>
          <Label id="gabareceptor" side="right" at={[RECEPTORS[3] + 2.6, POST.mid, 1.5]} />
          <Label id="ipsp" side="below" at={[-12, POST.in - 1.6, 5.4]} />
        </>
      )}
      {kind === "sp" && !bare && step === "structure" && (
        <>
          <Label id="painbutton" side="left" at={[-FLAT - 1.2, 10, 0]} />
          <Label id="substancep" side="left" at={[DOCKED_X[0] - 0.4, WAIT_Y, 1.2]} />
          <Label id="spreceptor" side="right" at={[RECEPTORS[3] + 2.6, POST.mid, 1.5]} />
          <Label id="postsyn" side="below" at={[24, POST.in - 0.4, 4.6]} />
        </>
      )}
      {kind === "sp" && !bare && step === "calcium" && <Label id="cachannel" side="left" at={[CA_CH[0] - 3.3, PRE.mid, 1]} />}
      {kind === "sp" && !bare && step === "exocytosis" && <Label id="exocytosis" side="left" at={[DOCKED_X[0] - 1.3, PRE.in - 0.3, 1.5]} />}
      {kind === "sp" && !bare && step === "binding" && (
        <>
          <Label id="spreceptor" side="right" at={[RECEPTORS[3] + 2.6, POST.mid, 1.5]} />
          <Label id="epsp" side="below" at={[-12, POST.in - 1.6, 5.4]} />
        </>
      )}
      {kind === "sp" && !bare && step === "removal" && <Label id="enzyme" side="left" at={[ENZYMES[0][0] - 1.4, ENZYMES[0][1], ENZYMES[0][2]]} />}
      {kind === "exc" && step === "structure" && (
        <>
          <Label id="button" side="left" at={[-FLAT - 1.2, 10, 0]} />
          <Label id="vesicle" side="right" at={[STORE[0][0] + VES_R, STORE[0][1], STORE[0][2]]} />
          <Label id="neurotransmitter" side="left" at={[DOCKED_X[0] - 0.4, WAIT_Y, 1.2]} />
          <Label id="mitochondrion" side="left" at={[MITOS[0].p[0] - 2, MITOS[0].p[1] + 0.8, 0]} />
          <Label id="presyn" side="right" at={[FLAT - 0.6, PRE.in + 0.4, 4.6]} />
          <Label id="cleft" side="left" at={[-FLAT + 0.6, 0.2, 2]} />
          <Label id="postsyn" side="below" at={[24, POST.in - 0.4, 4.6]} />
          <Label id="receptor" side="right" at={[RECEPTORS[3] + 2.6, POST.mid, 1.5]} />
        </>
      )}
      {kind === "exc" && step === "calcium" && (
        <>
          <Label id="cachannel" side="left" at={[CA_CH[0] - 3.3, PRE.mid, 1]} />
          <Label id="ca" side="above" at={[NAMED.ca[0], NAMED.ca[1] + 0.7, NAMED.ca[2]]} />
        </>
      )}
      {kind === "exc" && step === "exocytosis" && <Label id="exocytosis" side="left" at={[DOCKED_X[0] - 1.3, PRE.in - 0.3, 1.5]} />}
      {kind === "exc" && step === "binding" && (
        <>
          <Label id="receptor" side="right" at={[RECEPTORS[3] + 2.6, POST.mid, 1.5]} />
          <Label id="na" side="left" at={[NAMED.na[0] - 0.6, NAMED.na[1], NAMED.na[2]]} />
          <Label id="epsp" side="below" at={[-12, POST.in - 1.6, 5.4]} />
        </>
      )}
      {kind === "exc" && step === "removal" && (
        <>
          <Label id="enzyme" side="left" at={[ENZYMES[0][0] - 1.4, ENZYMES[0][1], ENZYMES[0][2]]} />
          <Label id="reuptake" side="right" at={[REUPTAKE_X + 1.6, PRE.in + 0.8, 1]} />
        </>
      )}
    </group>
  );
}

const SIDE_W: Record<"pre" | "post" | "inhPre" | "nmjPre" | "nmjPost" | "spPre" | "spPost", Tx> = {
  spPre: { en: "Pain fibre's button (presynaptic)", fr: "Bouton de la fibre de la douleur (présynaptique)", ar: "زر ليف الألم (قبل مشبكي)" },
  spPost: { en: "Relay neuron (postsynaptic)", fr: "Neurone relais (postsynaptique)", ar: "العصبون الناقل (بعد مشبكي)" },
  nmjPre: { en: "Motor neuron's axon terminal (presynaptic)", fr: "Terminaison de l'axone du motoneurone (présynaptique)", ar: "نهاية محور العصبون الحركي (قبل مشبكي)" },
  nmjPost: { en: "Muscle fibre of the quadriceps (postsynaptic)", fr: "Fibre musculaire du quadriceps (postsynaptique)", ar: "ليف عضلي من رباعية الرؤوس (بعد مشبكي)" },
  pre: { en: "Button (presynaptic)", fr: "Bouton (présynaptique)", ar: "الزر (قبل مشبكي)" },
  post: { en: "Motor neuron (postsynaptic)", fr: "Motoneurone (postsynaptique)", ar: "العصبون الحركي (بعد مشبكي)" },
  inhPre: { en: "Interneuron's button (presynaptic)", fr: "Bouton de l'interneurone (présynaptique)", ar: "زر العصبون الجامع (قبل مشبكي)" },
};
const ION_SIZE: Record<Ion, number> = { na: ION_R.na, ca: CA_R, cl: ION_R.cl };
const ION_COLOR: Record<Ion, string> = { na: NA_COLOR, ca: CA_COLOR, cl: CL_COLOR };
const W: Record<string, Tx> = {
  structure: { en: "Two membranes and a gap: the message cannot jump it as an electric current", fr: "Deux membranes et une fente : le message ne peut pas la franchir sous forme de courant électrique", ar: "غشاءان بينهما شق: لا تستطيع الرسالة عبوره في شكل تيار كهربائي" },
  calcium: { en: "The action potential opens the voltage-gated Ca²⁺ channels: Ca²⁺ enters the button", fr: "Le potentiel d'action ouvre les canaux Ca²⁺ voltage-dépendants : Ca²⁺ entre dans le bouton", ar: "يفتح كمون العمل قنوات ⁦Ca²⁺⁩ المرتبطة بالفولطية: يدخل ⁦Ca²⁺⁩ إلى الزر" },
  exocytosis: { en: "Ca²⁺ makes the vesicles fuse with the membrane: the neurotransmitter is poured into the cleft", fr: "Ca²⁺ provoque la fusion des vésicules avec la membrane : le neurotransmetteur est déversé dans la fente", ar: "يؤدي ⁦Ca²⁺⁩ إلى اندماج الحويصلات مع الغشاء: يطرح المبلغ العصبي في الشق المشبكي" },
  binding: { en: "Bound to the receptors, it opens their channels: Na⁺ enters — a local depolarisation, the EPSP", fr: "Fixé sur les récepteurs, il ouvre leurs canaux : Na⁺ entre — une dépolarisation locale, le PPSE", ar: "بتثبته على المستقبلات يفتح قنواتها: يدخل ⁦Na⁺⁩ — زوال استقطاب موضعي هو الكمون بعد المشبكي التنبيهي" },
  removal: { en: "Broken down by an enzyme or taken back into the button: the channels close, the membrane returns to rest", fr: "Dégradé par une enzyme ou recapté par le bouton : les canaux se ferment, la membrane revient au repos", ar: "يفكك بإنزيم أو يعاد امتصاصه إلى الزر: تنغلق القنوات ويعود الغشاء إلى الراحة" },
};
const STEP_COLOR: Record<string, string> = { calcium: CA_COLOR, exocytosis: NT_COLOR, binding: NA_COLOR, removal: ENZYME_COLOR };
const W_INH: Record<string, Tx> = {
  structure: { en: "The interneuron's button: the same parts, but its neurotransmitter is GABA and its receptors are Cl⁻ channels", fr: "Le bouton de l'interneurone : les mêmes éléments, mais son neurotransmetteur est le GABA et ses récepteurs sont des canaux Cl⁻", ar: "زر العصبون الجامع: نفس العناصر لكن مبلغه العصبي هو GABA ومستقبلاته قنوات ⁦Cl⁻⁩" },
  calcium: { en: "An impulse arrives: the Ca²⁺ channels open and Ca²⁺ enters, as at every synapse", fr: "Un influx arrive : les canaux Ca²⁺ s'ouvrent et Ca²⁺ entre, comme à toute synapse", ar: "تصل سيالة: تنفتح قنوات ⁦Ca²⁺⁩ ويدخل ⁦Ca²⁺⁩ كما في كل مشبك" },
  exocytosis: { en: "Exocytosis: GABA is released into the cleft", fr: "Exocytose : le GABA est libéré dans la fente", ar: "إطراح خلوي: يتحرر GABA في الشق المشبكي" },
  binding: { en: "GABA opens the Cl⁻ channels: Cl⁻ enters, the inside more negative — a hyperpolarisation, the IPSP", fr: "Le GABA ouvre les canaux Cl⁻ : Cl⁻ entre, l'intérieur plus négatif — une hyperpolarisation, le PPSI", ar: "يفتح GABA قنوات ⁦Cl⁻⁩: يدخل ⁦Cl⁻⁩ فيصبح الداخل أكثر سلبية — فرط استقطاب هو الكمون بعد المشبكي التثبيطي" },
  removal: { en: "GABA is removed, the channels close: the IPSP took the motor neuron further from its threshold", fr: "Le GABA est éliminé, les canaux se ferment : le PPSI a éloigné le motoneurone de son seuil", ar: "يزال GABA وتنغلق القنوات: أبعد الكمون بعد المشبكي التثبيطي العصبون الحركي عن عتبته" },
};
const STEP_COLOR_INH: Record<string, string> = { structure: INH_COLOR, calcium: CA_COLOR, exocytosis: GABA_COLOR, binding: CL_COLOR, removal: ENZYME_COLOR };
const W_NMJ: Record<string, Tx> = {
  structure: { en: "The motor end plate: the motor neuron's terminal on a muscle fibre; its neurotransmitter is acetylcholine (ACh)", fr: "La plaque motrice : la terminaison du motoneurone sur une fibre musculaire ; son neurotransmetteur est l'acétylcholine (ACh)", ar: "اللوحة المحركة: نهاية العصبون الحركي على ليف عضلي؛ مبلغها العصبي هو الأستيل كولين ⁦(ACh)⁩" },
  calcium: { en: "An impulse arrives from the spinal cord: the Ca²⁺ channels open, Ca²⁺ enters", fr: "Un influx arrive de la moelle épinière : les canaux Ca²⁺ s'ouvrent, Ca²⁺ entre", ar: "تصل سيالة من النخاع الشوكي: تنفتح قنوات ⁦Ca²⁺⁩ ويدخل ⁦Ca²⁺⁩" },
  exocytosis: { en: "Exocytosis: acetylcholine is released into the cleft", fr: "Exocytose : l'acétylcholine est libérée dans la fente", ar: "إطراح خلوي: يتحرر الأستيل كولين في الشق المشبكي" },
  binding: { en: "ACh opens the channels, Na⁺ enters: the end-plate potential reaches the threshold — a muscle action potential", fr: "L'ACh ouvre les canaux, Na⁺ entre : le potentiel de plaque atteint le seuil — un potentiel d'action musculaire", ar: "يفتح ⁦ACh⁩ القنوات ويدخل ⁦Na⁺⁩: يبلغ كمون اللوحة العتبة — كمون عمل عضلي" },
  removal: { en: "The fibre contracts, then AChE splits ACh into choline and acetate; choline is taken back — the fibre relaxes", fr: "La fibre se contracte, puis l'AChE hydrolyse l'ACh en choline et acétate ; la choline est recaptée — la fibre se relâche", ar: "يتقلص الليف ثم يحلل الإنزيم ⁦ACh⁩ إلى كولين وأسيتات؛ يعاد امتصاص الكولين — يرتخي الليف" },
};
const STEP_COLOR_NMJ: Record<string, string> = { structure: SOMA_COLOR, calcium: CA_COLOR, exocytosis: ACH_COLOR, binding: NA_COLOR, removal: ENZYME_COLOR };
const W_SP: Record<string, Tx> = {
  structure: { en: "In the dorsal horn: the pain fibre's button on the relay neuron; its neurotransmitter is substance P", fr: "Dans la corne dorsale : le bouton de la fibre de la douleur sur le neurone relais ; son neurotransmetteur est la substance P", ar: "في القرن الخلفي: زر ليف الألم على العصبون الناقل؛ مبلغه العصبي هو المادة ⁦P⁩" },
  calcium: { en: "The pain impulses arrive: the Ca²⁺ channels open, Ca²⁺ enters the button", fr: "Les influx de la douleur arrivent : les canaux Ca²⁺ s'ouvrent, Ca²⁺ entre dans le bouton", ar: "تصل سيالات الألم: تنفتح قنوات ⁦Ca²⁺⁩ ويدخل ⁦Ca²⁺⁩ إلى الزر" },
  exocytosis: { en: "Exocytosis: substance P is released into the cleft", fr: "Exocytose : la substance P est libérée dans la fente", ar: "إطراح خلوي: تتحرر المادة ⁦P⁩ في الشق المشبكي" },
  binding: { en: "Substance P binds its receptors: Na⁺ enters, an EPSP — the relay neuron sends the message to the brain", fr: "La substance P se fixe sur ses récepteurs : Na⁺ entre, un PPSE — le neurone relais envoie le message au cerveau", ar: "تتثبت المادة ⁦P⁩ على مستقبلاتها: يدخل ⁦Na⁺⁩ — كمون بعد مشبكي تنبيهي، ويرسل العصبون الناقل الرسالة إلى الدماغ" },
  removal: { en: "An enzyme in the cleft breaks substance P down: the receptors are freed, the membrane returns to rest", fr: "Une enzyme de la fente dégrade la substance P : les récepteurs sont libérés, la membrane revient au repos", ar: "يفكك إنزيم في الشق المادة ⁦P⁩: تتحرر المستقبلات ويعود الغشاء إلى الراحة" },
};
const STEP_COLOR_SP: Record<string, string> = { structure: PAINBUTTON_COLOR, calcium: CA_COLOR, exocytosis: SP_COLOR, binding: NA_COLOR, removal: ENZYME_COLOR };
/** the words of each synapse */
const TEXT: Record<SynKind, { pre: Tx; post: Tx; W: Record<string, Tx>; color: Record<string, string> }> = {
  exc: { pre: SIDE_W.pre, post: SIDE_W.post, W, color: STEP_COLOR },
  inh: { pre: SIDE_W.inhPre, post: SIDE_W.post, W: W_INH, color: STEP_COLOR_INH },
  nmj: { pre: SIDE_W.nmjPre, post: SIDE_W.nmjPost, W: W_NMJ, color: STEP_COLOR_NMJ },
  sp: { pre: SIDE_W.spPre, post: SIDE_W.spPost, W: W_SP, color: STEP_COLOR_SP },
};
/** the experiments' words: what is done, then what is seen */
const W_EXPT: Record<Expt, [Tx, Tx]> = {
  noca: [
    { en: "Ca²⁺ removed from the medium, the motor nerve stimulated", fr: "Le Ca²⁺ retiré du milieu, le nerf moteur stimulé", ar: "ينزع ⁦Ca²⁺⁩ من الوسط وينبه العصب الحركي" },
    { en: "The impulse reaches the terminal, but without Ca²⁺ no exocytosis: no end-plate potential", fr: "L'influx atteint la terminaison, mais sans Ca²⁺ pas d'exocytose : pas de potentiel de plaque", ar: "تصل السيالة إلى النهاية لكن دون ⁦Ca²⁺⁩ لا إطراح خلوي: لا كمون لوحة" },
  ],
  inject: [
    { en: "Acetylcholine injected into the cleft with a micropipette, the nerve not stimulated", fr: "De l'acétylcholine injectée dans la fente par une micropipette, le nerf non stimulé", ar: "يحقن الأستيل كولين في الشق بماصة دقيقة دون تنبيه العصب" },
    { en: "With no impulse, ACh alone opens the channels: an end-plate potential, a muscle action potential", fr: "Sans influx, l'ACh seule ouvre les canaux : un potentiel de plaque, un potentiel d'action musculaire", ar: "دون سيالة يفتح ⁦ACh⁩ وحده القنوات: كمون لوحة ثم كمون عمل عضلي" },
  ],
  immuno: [
    { en: "Fluorescent antibodies made against the acetylcholine receptors are added", fr: "On ajoute des anticorps fluorescents dirigés contre les récepteurs de l'acétylcholine", ar: "تضاف أجسام مضادة مفلورة موجهة ضد مستقبلات الأستيل كولين" },
    { en: "They fix only on the fibre's membrane under the terminal: the receptors are postsynaptic", fr: "Ils se fixent seulement sur la membrane de la fibre sous la terminaison : les récepteurs sont postsynaptiques", ar: "تتثبت فقط على غشاء الليف تحت النهاية: المستقبلات بعد مشبكية" },
  ],
  curare: [
    { en: "Curare added to the medium, the nerve stimulated", fr: "Du curare ajouté au milieu, le nerf stimulé", ar: "يضاف الكورار إلى الوسط وينبه العصب" },
    { en: "Curare holds the receptors: ACh is released but cannot bind — no end-plate potential, paralysis", fr: "Le curare occupe les récepteurs : l'ACh est libérée mais ne s'y fixe pas — pas de potentiel de plaque, paralysie", ar: "يحتل الكورار المستقبلات: يتحرر ⁦ACh⁩ لكنه لا يتثبت — لا كمون لوحة، شلل" },
  ],
  eserine: [
    { en: "Eserine added to the medium, the nerve stimulated once", fr: "De l'ésérine ajoutée au milieu, le nerf stimulé une fois", ar: "يضاف الإيزيرين إلى الوسط وينبه العصب مرة واحدة" },
    { en: "Eserine blocks AChE: ACh stays on the receptors — action potentials again and again, the fibre stays contracted", fr: "L'ésérine bloque l'AChE : l'ACh reste sur les récepteurs — des potentiels d'action répétés, la fibre reste contractée", ar: "يثبط الإيزيرين الإنزيم: يبقى ⁦ACh⁩ على المستقبلات — كمونات عمل متتالية ويبقى الليف متقلصا" },
  ],
};
const EXPT_COLOR: Record<Expt, string> = { noca: CA_COLOR, inject: ACH_COLOR, immuno: ANTIBODY_COLOR, curare: CURARE_COLOR, eserine: ESERINE_COLOR };
