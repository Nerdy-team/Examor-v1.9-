"use client";
// The nerve message — the resting potential, in the membrane (a diagram, not to scale). A strip of the axon's membrane
// (a lipid bilayer), the seawater side above, the axoplasm below. Ions as small glowing balls: Na⁺ (orange) many
// outside, few inside; K⁺ (purple) many inside, few outside; Cl⁻ (green) outside; big organic anions (A⁻) inside.
// Leak channels: two for K⁺, one for Na⁺; K⁺ leaves far more often than Na⁺ comes in, so the outside face gathers
// + charges and the inside face − charges: −70 mV. Then the Na⁺/K⁺ pump: it takes 3 Na⁺ from inside, splits an ATP,
// turns, lets them out, takes 2 K⁺ from outside, turns back and lets them in — the unequal spread is kept.

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, useSyncExternalStore } from "react";
import * as THREE from "three";
import { clock } from "../../core/clock";
import type { Tx, Vec3 } from "../../core/lesson";
import { lerp, ramp, rng, seg, wobble } from "../../core/math";
import { tx, useLang } from "../../i18n";
import { Instances, Pen, TextPool, Texts, textMaterial } from "../../view3d/inst";
import { Label } from "../../view3d/Label";
import { Pick } from "../../view3d/Pick";
import { apMsAt, apMv, flowsAt, gatesAt, leaksAt, membraneAt, pumpAt, span } from "./timing";

export const NA_COLOR = "#ff9f0a";
export const K_COLOR = "#bf5af2";
export const CL_COLOR = "#30d158";
export const ANION_COLOR = "#8e9bb5";
export const LIPID_COLOR = "#ffd8a8";
export const KCH_COLOR = "#5e5ce6";
export const NACH_COLOR = "#40c8e0";
export const PUMP_COLOR = "#ff7ab8";
export const ATP_COLOR = "#ffd60a";
export const ION_R = { na: 0.55, k: 0.7, cl: 0.75, a: 1.05 };

/** the channels' and the pump's places along the membrane */
export const K_CH = [-14, -6];
export const NA_CH = 2;
export const PUMP_X = 13;
/** the voltage-gated channels (closed at rest) */
export const GNA_X = -21;
export const GK_X = 22;
export const GNA_COLOR = "#ff5e3a";
export const GK_COLOR = "#e05cff";
const HEAD_Y = 2.0;
const SIDE = { near: 3.6, far: 11 };

function Word({ at, text, color, h }: { at: Vec3; text: string; color: string; h: number }) {
  const m = useMemo(() => textMaterial(text, color, 56), [text, color]);
  return <sprite position={at} material={m} scale={[h * (m.userData.aspect as number), h, 1]} renderOrder={6} />;
}

// ── the crowds of ions (fixed places, each jiggling a little); the first of each kind is the one named ──
type Kind = "na" | "k" | "cl" | "a";
const ION_COLOR: Record<Kind, string> = { na: NA_COLOR, k: K_COLOR, cl: CL_COLOR, a: ANION_COLOR };
export const NAMED: Record<Kind, Vec3> = { na: [6, 8.2, 2], k: [-10, -7.6, 2], cl: [-19, 7.2, 1], a: [21, -8.2, 1] };
const CROWD: { kind: Kind; p: Vec3; seed: number }[] = (() => {
  const r = rng(7);
  const out: { kind: Kind; p: Vec3; seed: number }[] = [];
  const add = (kind: Kind, n: number, outside: boolean) => {
    // the pump's and the channels' ways are kept clear
    for (let i = 0; i < n; ) {
      const y = SIDE.near + 0.8 + r() * (SIDE.far - SIDE.near - 0.8);
      const x = -26 + 52 * r();
      const z = -5 + 10 * r();
      if (Math.abs(x - PUMP_X) < 5.5 || [GNA_X, GK_X].some((c) => Math.abs(x - c) < 2.8) || [...K_CH, NA_CH].some((c) => Math.abs(x - c) < 1.8 && Math.abs(z) < 2.5)) continue;
      out.push({ kind, p: [x, outside ? y : -y, z], seed: out.length + 1 });
      i++;
    }
  };
  for (const k of ["na", "k", "cl", "a"] as Kind[]) out.push({ kind: k, p: NAMED[k], seed: out.length + 1 });
  add("na", 40, true);
  add("cl", 32, true);
  add("k", 3, true);
  add("k", 38, false);
  add("na", 5, false);
  add("cl", 4, false);
  add("a", 12, false);
  return out;
})();

// ── proteins as clusters of small spheres ──
/** a leak channel: five columns of spheres round a pore, across the membrane */
function channelBalls(): { p: Vec3; r: number }[] {
  const out: { p: Vec3; r: number }[] = [];
  for (let c = 0; c < 5; c++) {
    const a = (c / 5) * Math.PI * 2 + 0.3;
    for (let j = 0; j < 6; j++) {
      const y = -2.6 + (5.2 * j) / 5;
      const bulge = 1.0 + 0.18 * Math.cos((y / 2.6) * Math.PI * 0.5);
      out.push({ p: [1.35 * bulge * Math.cos(a), y, 1.35 * bulge * Math.sin(a)], r: 0.58 });
    }
  }
  return out;
}
/** a cluster of spheres in one material, built once */
export function Cluster({ balls, material }: { balls: { p: Vec3; r: number }[]; material: THREE.Material }) {
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), material, balls.length);
    const M = new THREE.Matrix4();
    balls.forEach((b, i) => m.setMatrixAt(i, M.compose(new THREE.Vector3(...b.p), new THREE.Quaternion(), new THREE.Vector3(b.r, b.r, b.r))));
    m.instanceMatrix.needsUpdate = true;
    return m;
  }, [balls, material]);
  return <primitive object={mesh} />;
}
export const CHANNEL_BALLS = channelBalls();
/** the pump's spheres: two halves round a cleft, open inward (o = 0) or outward (o = 1) */
export function pumpBalls(o: number, out: (p: Vec3, r: number, inner: boolean) => void) {
  for (const sign of [-1, 1])
    for (const cx of [0.65, 1.55])
      for (const z of [-1.2, 0, 1.2])
        for (let j = 0; j < 6; j++) {
          const y = -2.7 + (5.4 * j) / 5;
          const gap = 0.15 + 1.3 * (y < 0 ? (1 - o) * (-y / 2.7) : o * (y / 2.7));
          out([sign * (cx + gap), y, z], 0.6, cx < 1);
        }
}

/** a voltage-gated channel: four domains (columns of spheres) round a pore, pinched shut at rest, wide open at o = 1 */
export function gatedBalls(o: number, out: (p: Vec3, r: number, inner: boolean) => void) {
  for (let d = 0; d < 4; d++) {
    const a = (d / 4) * Math.PI * 2 + Math.PI / 4;
    for (let j = 0; j < 7; j++) {
      const y = -2.9 + (5.8 * j) / 6;
      const R = 1.55 + 0.55 * o - (1 - o) * 0.7 * Math.exp(-y * y);
      out([R * Math.cos(a), y, R * Math.sin(a)], 0.64, j === 3);
      out([(R + 0.85) * Math.cos(a + 0.35), y * 0.92, (R + 0.85) * Math.sin(a + 0.35)], 0.5, false);
    }
  }
}
/** the Na⁺ channel's inactivation gate: a ball on a chain under the pore, swung in at h = 1 */
export function inactivationBall(h: number, out: (p: Vec3, r: number) => void) {
  const anchor: Vec3 = [1.6, -3.2, 1.2];
  const hang: Vec3 = [2.6, -5.2, 1.6];
  const plug: Vec3 = [0, -3.5, 0.6];
  const ball: Vec3 = [lerp(hang[0], plug[0], h), lerp(hang[1], plug[1], h), lerp(hang[2], plug[2], h)];
  for (let i = 1; i <= 4; i++) {
    const k = i / 5;
    out([lerp(anchor[0], ball[0], k), lerp(anchor[1], ball[1], k) - 0.5 * Math.sin(k * Math.PI) * (1 - h), lerp(anchor[2], ball[2], k)], 0.2);
  }
  out(ball, 0.72);
}
/** an ion rushing through a voltage-gated channel at x: drawn in from the crowd on one side, down the pore, out into
 * the other side (dir 1: outside → inside, −1: inside → outside); f 0 … 1 */
const rushP: Vec3 = [0, 0, 0];
function rush(x: number, f: number, i: number, dir: number): Vec3 {
  const fan = 4.5 * Math.sin(i * 2.39);
  const deep = 0.6 * Math.cos(i * 1.7);
  if (f < 0.3) {
    const u = f / 0.3;
    rushP[0] = x + fan * (1 - u) * (1 - u);
    rushP[1] = dir * (11 - 7.4 * u);
    rushP[2] = 1.2 + deep * (1 - u);
  } else if (f < 0.6) {
    rushP[0] = x + 0.3 * Math.sin(i + f * 9);
    rushP[1] = dir * (3.6 - 7.2 * ((f - 0.3) / 0.3));
    rushP[2] = 1.2;
  } else {
    const u = (f - 0.6) / 0.4;
    rushP[0] = x - fan * u * (2 - u);
    rushP[1] = -dir * (3.6 + 7.4 * u);
    rushP[2] = 1.2 + deep * u;
  }
  return rushP;
}
const gna = new Pen(null);
const gk = new Pen(null);
const ballPen = new Pen(null);

// ── the materials changed every frame ──
let mats: { kch: THREE.MeshStandardMaterial[]; nach: THREE.MeshStandardMaterial } | null = null;
function memMats() {
  if (!mats) {
    const m = (c: string) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.3, roughness: 0.45 });
    mats = { kch: [m(KCH_COLOR), m(KCH_COLOR)], nach: m(NACH_COLOR) };
  }
  return mats;
}

const lipids = new Pen(null);
const tails = new Pen(null);
/** one pen per kind of ion (the crowd and the ones passing), one for the ATP */
const ionPens: Record<Kind, Pen> = { na: new Pen(null), k: new Pen(null), cl: new Pen(null), a: new Pen(null) };
const atp = new Pen(null);
const pump = new Pen(null);
const words = new Texts();
const P = new THREE.Vector3();
const Q = new THREE.Vector3();

/** the bilayer: drawn once */
function Bilayer() {
  const drawn = useRef(false);
  useFrame(() => {
    if (drawn.current || !lipids.mesh || !tails.mesh) return;
    drawn.current = true;
    const holes = [...K_CH, NA_CH, PUMP_X, GNA_X, GK_X];
    for (let x = -42; x <= 36; x += 1.15)
      for (const z of [-4.6, -1.55, 1.55, 4.6]) {
        if (holes.some((h) => Math.abs(x - h) < (h === PUMP_X || h === GNA_X || h === GK_X ? 2.9 : 2.0) && Math.abs(z) < 2.4)) continue;
        for (const s of [1, -1]) {
          lipids.ball([x, s * HEAD_Y, z], 0.5, LIPID_COLOR);
          for (const dx of [-0.18, 0.18]) tails.stick([x + dx, s * (HEAD_Y - 0.4), z], [x + dx * 1.4, s * 0.25, z], 0.09, "#e8c79a");
        }
      }
    lipids.done();
    tails.done();
  });
  return (
    <Pick id="membrane">
      <Instances tinted kind="ball" max={1200} pen={lipids} emissive={0.25} />
      <Instances tinted kind="stick" max={2400} pen={tails} emissive={0.12} />
    </Pick>
  );
}

const PLUS_X = Array.from({ length: 18 }, (_, i) => -25 + i * 3);

export function MembraneScene() {
  const lang = useLang();
  const plus = useRef<(THREE.Sprite | null)[]>([]);
  const minus = useRef<(THREE.Sprite | null)[]>([]);
  const flipPlus = useRef<(THREE.Sprite | null)[]>([]);
  const flipMinus = useRef<(THREE.Sprite | null)[]>([]);
  const plusMat = useMemo(() => textMaterial("+", "#ff9f6a", 64), []);
  const minusMat = useMemo(() => textMaterial("−", "#7ab8ff", 64), []);
  useFrame(({ camera }) => {
    const t = clock.get().t;
    const m = membraneAt(t);
    // the crowds
    for (const c of CROWD) {
      const j = 0.35;
      ionPens[c.kind].ball([c.p[0] + j * wobble(t, c.seed), c.p[1] + j * wobble(t + 3, c.seed + 0.5), c.p[2] + j * wobble(t + 7, c.seed + 0.25)], ION_R[c.kind], ION_COLOR[c.kind]);
    }
    // the charges on either face: at rest + outside and − inside; during the action potential they follow the potential
    const inAp = t >= span("action").start;
    const ms = apMsAt(t);
    const mv = inAp ? apMv(ms) : -70;
    const k = inAp ? Math.max(0, -mv) / 70 : m.charges;
    const kr = inAp ? Math.max(0, mv) / 30 : 0;
    plus.current.forEach((s) => s?.scale.set(1.3 * k, 1.3 * k, 1));
    minus.current.forEach((s) => s?.scale.set(1.3 * k, 1.3 * k, 1));
    flipPlus.current.forEach((s) => s?.scale.set(1.3 * kr, 1.3 * kr, 1));
    flipMinus.current.forEach((s) => s?.scale.set(1.3 * kr, 1.3 * kr, 1));
    // the voltage-gated channels and the ions rushing through them
    const gt = inAp ? gatesAt(ms) : { m: 0, h: 0, k: 0 };
    gatedBalls(gt.m, (p, r, inner) => gna.ball([GNA_X + p[0], p[1], p[2]], r, inner ? "#ffb39e" : GNA_COLOR));
    gatedBalls(gt.k, (p, r, inner) => gk.ball([GK_X + p[0], p[1], p[2]], r, inner ? "#f3b8ff" : GK_COLOR));
    inactivationBall(gt.h, (p, r) => ballPen.ball([GNA_X + p[0], p[1], p[2]], r, "#ffd0c0"));
    gna.done();
    gk.done();
    ballPen.done();
    const fl = flowsAt(t);
    fl.na.forEach((f, i) => ionPens.na.ball(rush(GNA_X, f, i, 1), ION_R.na, NA_COLOR));
    fl.k.forEach((f, i) => ionPens.k.ball(rush(GK_X, f, i, -1), ION_R.k, K_COLOR));
    if (fl.na.length > 2) words.put("Na⁺", [GNA_X - 3.6, 6.2, 2.5], 1.3, NA_COLOR, 0.4);
    if (fl.k.length > 2) words.put("K⁺", [GK_X - 3.6, 6.2, 2.5], 1.3, K_COLOR, 0.4);
    // the leaks
    const M = memMats();
    const lk = leaksAt(t);
    const inPore = [0, 0];
    for (const l of lk.k) {
      const x = K_CH[l.ch];
      const y = -6.5 + 13 * l.f;
      ionPens.k.ball([x + 0.6 * Math.sin(l.f * 3), y, 0], ION_R.k, K_COLOR);
      if (Math.abs(y) < 2.8) inPore[l.ch] = 1;
    }
    let naIn = 0;
    for (const f of lk.na) {
      const y = 6.5 - 13 * f;
      ionPens.na.ball([NA_CH - 0.5 * Math.sin(f * 3), y, 0], ION_R.na, NA_COLOR);
      if (Math.abs(y) < 2.8) naIn = 1;
    }
    M.kch.forEach((mat, i) => (mat.emissiveIntensity = 0.3 + 0.7 * inPore[i]));
    M.nach.emissiveIntensity = 0.3 + 0.7 * naIn;
    // the pump
    const u = pumpAt(t);
    const o = u < 0 ? 0 : ramp(u, 0.32, 0.45) * (1 - ramp(u, 0.72, 0.84));
    pumpBalls(o, (p, r, inner) => pump.ball([PUMP_X + p[0], p[1], p[2]], r, inner ? "#ffc2de" : PUMP_COLOR));
    pump.done();
    words.toward.copy(camera.position).normalize();
    if (u >= 0) {
      const siteY = lerp(-0.7, 0.7, o);
      // the binding sites at the front of the cleft (so the ions carried are seen)
      const NA_SITES: Vec3[] = [
        [-0.55, -0.35, 2.1],
        [0.55, -0.35, 2.1],
        [0, 0.45, 2.1],
      ];
      NA_SITES.forEach((d, i) => {
        const site = Q.set(PUMP_X + d[0], siteY + d[1], d[2]);
        if (u < 0.2) P.set(PUMP_X - 2.5 + 2.5 * i, -6.5, 2.2).lerp(site, ramp(u, 0, 0.2));
        else if (u < 0.45) P.copy(site);
        else if (u < 0.62) P.copy(site).lerp(Q.set(PUMP_X - 3 + 3 * i, 8, 2 - i), ramp(u, 0.45, 0.62));
        else return;
        ionPens.na.ball(P, ION_R.na, NA_COLOR);
      });
      [-0.42, 0.42].forEach((dx, i) => {
        const site = Q.set(PUMP_X + dx, siteY, 2.1);
        if (u < 0.6) return;
        if (u < 0.72) P.set(PUMP_X - 2.5 + 5 * i, 7.5, 2.2).lerp(site, ramp(u, 0.6, 0.72));
        else if (u < 0.84) P.copy(site);
        else P.copy(site).lerp(Q.set(PUMP_X - 3 + 6 * i, -8, 1), ramp(u, 0.84, 1));
        ionPens.k.ball(P, ION_R.k, K_COLOR);
      });
      // ATP: comes, is split (the phosphate stays on the pump, ADP goes), the phosphate leaves when the pump turns back
      const dock = Q.set(PUMP_X + 1.3, -3.5, 1.0);
      if (u > 0.16 && u < 0.5) {
        const come = ramp(u, 0.16, 0.3);
        const go = seg(u, 0.32, 0.48);
        P.set(PUMP_X + 6, -10.5, 2).lerp(dock, come);
        if (go > 0) P.lerp(new THREE.Vector3(PUMP_X + 6.5, -10, 3), go);
        const s = 1 - go;
        atp.ball([P.x + 0.9, P.y - 0.4, P.z], 0.75 * s, "#ffe8a3");
        atp.ball([P.x, P.y, P.z], 0.38 * s, ATP_COLOR);
        atp.ball([P.x - 0.65, P.y + 0.2, P.z], 0.38 * s, ATP_COLOR);
        if (u < 0.32) atp.ball([P.x - 1.3, P.y + 0.4, P.z], 0.38, ATP_COLOR);
      }
      if (u >= 0.32 && u < 0.86) {
        const off = seg(u, 0.72, 0.86);
        P.set(PUMP_X + 0.0, -3.1, 1.0).lerp(new THREE.Vector3(PUMP_X + 2.5, -8.5, 1.5), off);
        atp.ball(P, 0.42 * (1 - off), ATP_COLOR);
      }
      if (u > 0.45 && u < 0.64) words.put("3 Na⁺", [PUMP_X + 4.4, 5.2, 2], 1.1, NA_COLOR, 0.4);
      if (u > 0.84) words.put("2 K⁺", [PUMP_X + 4.4, -5.2, 2], 1.1, K_COLOR, 0.4);
      if (u > 0.28 && u < 0.5) words.put("ATP → ADP + P", [PUMP_X + 6.5, -6.8, 2], 1.0, ATP_COLOR, 0.4);
    }
    for (const pen of Object.values(ionPens)) pen.done();
    atp.done();
    words.done();
  });
  const step = useSyncExternalStore(clock.subscribe, snap, () => "hyper");
  const M = memMats();
  return (
    <group>
      <Bilayer />
      {(["na", "k", "cl", "a"] as Kind[]).map((k) => (
        <Pick key={k} id={k === "a" ? "anion" : k}>
          <Instances tinted kind="ball" max={70} pen={ionPens[k]} emissive={0.55} />
        </Pick>
      ))}
      <Pick id="atp">
        <Instances tinted kind="ball" max={8} pen={atp} emissive={0.6} />
      </Pick>
      {K_CH.map((x, i) => (
        <Pick key={i} id="kleak">
          <group position={[x, 0, 0]}>
            <Cluster balls={CHANNEL_BALLS} material={M.kch[i]} />
          </group>
        </Pick>
      ))}
      <Pick id="naleak">
        <group position={[NA_CH, 0, 0]}>
          <Cluster balls={CHANNEL_BALLS} material={M.nach} />
        </group>
      </Pick>
      <Pick id="pump">
        <Instances tinted kind="ball" max={80} pen={pump} emissive={0.35} />
      </Pick>
      {PLUS_X.map((x, i) => (
        <sprite key={`p${i}`} ref={(s) => void (plus.current[i] = s)} position={[x + 1.5, HEAD_Y + 1.25, 5.4]} material={plusMat} scale={[0, 0, 1]} renderOrder={7} />
      ))}
      {PLUS_X.map((x, i) => (
        <sprite key={`m${i}`} ref={(s) => void (minus.current[i] = s)} position={[x + 1.5, -HEAD_Y - 1.25, 5.4]} material={minusMat} scale={[0, 0, 1]} renderOrder={7} />
      ))}
      {PLUS_X.map((x, i) => (
        <sprite key={`fp${i}`} ref={(s) => void (flipPlus.current[i] = s)} position={[x + 1.5, -HEAD_Y - 1.25, 5.4]} material={plusMat} scale={[0, 0, 1]} renderOrder={7} />
      ))}
      {PLUS_X.map((x, i) => (
        <sprite key={`fm${i}`} ref={(s) => void (flipMinus.current[i] = s)} position={[x + 1.5, HEAD_Y + 1.25, 5.4]} material={minusMat} scale={[0, 0, 1]} renderOrder={7} />
      ))}
      <Pick id="gatedna">
        <Instances tinted kind="ball" max={60} pen={gna} emissive={0.4} />
        <Instances tinted kind="ball" max={6} pen={ballPen} emissive={0.5} />
      </Pick>
      <Pick id="gatedk">
        <Instances tinted kind="ball" max={60} pen={gk} emissive={0.4} />
      </Pick>
      <TextPool max={3} pool={words} />
      <Word at={[-19, 12.6, 2]} text={tx(SIDE_W.outside, lang)} color="#9fd8ff" h={1.3} />
      <Word at={[-19, -12.6, 2]} text={tx(SIDE_W.inside, lang)} color="#ffd8a8" h={1.3} />
      <Word at={[1, -15.6, 6]} text={tx(W[step], lang)} color={STEP_COLOR[step] ?? "#f5f5f7"} h={1.25} />
      {step === "ions" && (
        <>
          <Label id="membrane" side="below" at={[-21, -HEAD_Y - 0.3, 4.6]} />
          <Label id="na" at={[NAMED.na[0], NAMED.na[1] + 0.6, NAMED.na[2]]} />
          <Label id="cl" at={[NAMED.cl[0], NAMED.cl[1] + 0.7, NAMED.cl[2]]} />
          <Label id="k" side="below" at={[NAMED.k[0], NAMED.k[1] - 0.7, NAMED.k[2]]} />
          <Label id="anion" side="below" at={[NAMED.a[0], NAMED.a[1] - 1.2, NAMED.a[2]]} />
          <Label id="kleak" side="left" at={[K_CH[0] - 1.8, 0, 1]} />
          <Label id="naleak" side="right" at={[NA_CH + 1.8, 0, 1]} />
        </>
      )}
      {(step === "depol" || step === "repol" || step === "hyper") && (
        <>
          <Label id="gatedna" side="above" at={[GNA_X + 1.2, 3.4, 1.5]} />
          <Label id="gatedk" side="above" at={[GK_X - 1.2, 3.4, 1.5]} />
          {step === "repol" && <Label id="inactivation" side="right" at={[GNA_X + 0.8, -4.2, 1.2]} />}
        </>
      )}
      {step === "pump" && (
        <>
          <Label id="pump" side="right" at={[PUMP_X + 3.2, 1.2, 1]} />
          <Label id="atp" side="right" at={[PUMP_X + 3.6, -6.2, 2]} />
        </>
      )}
    </group>
  );
}

const SIDE_W: Record<"outside" | "inside", Tx> = {
  outside: { en: "Outside (seawater side)", fr: "Extérieur (côté eau de mer)", ar: "الخارج (جهة ماء البحر)" },
  inside: { en: "Inside (axoplasm)", fr: "Intérieur (axoplasme)", ar: "الداخل (الهيولى المحورية)" },
};
const W: Record<string, Tx> = {
  ions: { en: "More K⁺ inside, more Na⁺ outside; K⁺ leaks out more easily, leaving the inside negative", fr: "Plus de K⁺ dedans, plus de Na⁺ dehors ; K⁺ fuit plus facilement et laisse l'intérieur négatif", ar: "في الداخل ⁦K⁺⁩ أكثر وفي الخارج ⁦Na⁺⁩ أكثر؛ يتسرب ⁦K⁺⁩ بسهولة أكبر فيبقى الداخل سالبا" },
  pump: { en: "Each turn: 3 Na⁺ out, 2 K⁺ in, one ATP used — the unequal spread is kept", fr: "À chaque tour : 3 Na⁺ sortent, 2 K⁺ entrent, un ATP utilisé — l'inégalité est maintenue", ar: "في كل دورة: تخرج 3 ⁦Na⁺⁩ وتدخل 2 ⁦K⁺⁩ باستهلاك ATP — يبقى التوزيع غير متساو" },
  depol: { en: "The Na⁺ channels open: Na⁺ rushes in — the inside becomes positive (+30 mV)", fr: "Les canaux Na⁺ s'ouvrent : Na⁺ entre en masse — l'intérieur devient positif (+30 mV)", ar: "تنفتح قنوات ⁦Na⁺⁩: يدخل ⁦Na⁺⁩ بكثرة — يصبح الداخل موجبا (‎+30 mV)" },
  repol: { en: "The Na⁺ channels are blocked; the K⁺ channels open: K⁺ goes out — the inside is negative again", fr: "Les canaux Na⁺ sont bloqués ; les canaux K⁺ s'ouvrent : K⁺ sort — l'intérieur redevient négatif", ar: "تتعطل قنوات ⁦Na⁺⁩ وتنفتح قنوات ⁦K⁺⁩: يخرج ⁦K⁺⁩ — يعود الداخل سالبا" },
  hyper: { en: "The K⁺ channels close late: a little too much K⁺ leaves (−80 mV), then rest returns", fr: "Les canaux K⁺ se ferment tard : un peu trop de K⁺ sort (−80 mV), puis le repos revient", ar: "تنغلق قنوات ⁦K⁺⁩ متأخرة: يخرج ⁦K⁺⁩ أكثر قليلا (‎−80 mV) ثم تعود الراحة" },
};
const STEP_COLOR: Record<string, string> = { pump: PUMP_COLOR, depol: GNA_COLOR, repol: GK_COLOR, hyper: "#9fd8ff" };
const snap = () => {
  const t = clock.get().t;
  for (const id of ["hyper", "repol", "depol", "pump"]) if (t >= span(id).start) return id;
  return "ions";
};
