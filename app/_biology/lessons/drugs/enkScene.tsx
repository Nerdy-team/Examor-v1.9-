"use client";
// The enkephalin synapse: lesson 2's synapse scene with the pain fibre's button (substance P), played under enkephalin,
// and over it the enkephalin neuron's button resting on the pain button's flank — an axo-axonic synapse. An impulse comes
// down its axon, its vesicles release enkephalin, which binds the opioid receptors of the pain button; their signal
// reaches the button's Ca²⁺ channels, so when the next pain impulse arrives fewer open, fewer vesicles fuse, less
// substance P is released and the relay neuron's EPSP is smaller.

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, useSyncExternalStore } from "react";
import * as THREE from "three";
import { clock } from "../../core/clock";
import type { Tx, Vec3 } from "../../core/lesson";
import { lerp, ramp, rng, wobble } from "../../core/math";
import { tx, useLang } from "../../i18n";
import { Instances, Pen } from "../../view3d/inst";
import { Label } from "../../view3d/Label";
import { dotTexture, glowMaterial } from "../../view3d/materials";
import { Pick } from "../../view3d/Pick";
import { CA_CH, CA_COLOR, domeR, POST, PRE, RECEPTORS, SP_COLOR, SynapseScene, Word } from "../synapse/synapseScene";
import { ENK_COLOR } from "./painScene";
import { doseEffect, type DoseEffect } from "./dose";
import { doseRunAt, subscribeRun } from "./doseState";
import { dayAt, depGone, doseOn, enkMade, withdrawing, RUN_BIND, DRUG_N, ENK_N, enkBindAt, enkFuseAt, enkImpulseAt, enkOut, HER_N, HER_TRIP, herBindAt, herIn, herShedAt, MORPH_TRIP, morphBindAt, morphGone, morphIn, opioidBound, opioidDampAt, opioidSignalAt, opioidTime, OPIOID_N, span } from "./timing";

export const OPIOIDR_COLOR = "#5e9cff";
export const MORPHINE_COLOR = "#c8ff5a";
export const ACETYL_COLOR = "#d1d1d6";
export const NALOXONE_COLOR = "#e040fb";

// ── the layout: the contact on the pain button's upper left flank ──
const V2 = (x: number, y: number) => new THREE.Vector2(x, y);
/** the pain button's surface (left side) at height y */
const surf = (y: number) => V2(-domeR(y), y);
const CY = 11.6;
const C = surf(CY);
/** along the surface, upward, and the outward normal */
const T = surf(CY + 0.1).sub(surf(CY - 0.1)).normalize();
const N = V2(-T.y, T.x);
const v3 = (p: THREE.Vector2, z = 0): Vec3 => [p.x, p.y, z];
/** the face of the enkephalin button (across a narrow cleft) and its centre */
const FACE = C.clone().addScaledVector(N, 1.8);
const BODY = FACE.clone().addScaledVector(N, 2.9);
const ROT = Math.atan2(N.y, N.x) - Math.PI / 2;
/** the opioid receptors on the pain button's membrane */
const OPIOID: THREE.Vector2[] = [-1.7, 0, 1.7].map((s) => C.clone().addScaledVector(T, s).addScaledVector(N, 0.25));
/** the axon, from far up to the button */
const AXON = new THREE.CatmullRomCurve3(
  [BODY.clone().addScaledVector(N, 9).add(V2(-9, -1)), BODY.clone().addScaledVector(N, 5.5).add(V2(-1.5, 0)), BODY.clone().addScaledVector(N, 2.6)].map((p) => new THREE.Vector3(p.x, p.y, 0)),
);
/** the vesicles in the button: two by the face (they fuse), one further in */
const VES: THREE.Vector2[] = [FACE.clone().addScaledVector(N, 1.1).addScaledVector(T, -1.1), FACE.clone().addScaledVector(N, 1.1).addScaledVector(T, 1.1), BODY.clone().addScaledVector(N, 1.2)];
const DOT6: Vec3[] = [0, 1, 2, 3, 4, 5].map((i) => {
  const a = i * 2.39996;
  const y = 1 - (i + 0.5) / 3;
  const k = Math.sqrt(1 - y * y);
  return [0.42 * k * Math.cos(a), 0.42 * y, 0.42 * k * Math.sin(a)];
});
/** where the molecules not binding settle in the cleft between the two buttons */
const SPOTS: Vec3[] = (() => {
  const r = rng(31);
  return Array.from({ length: ENK_N }, () => {
    const p = C.clone().addScaledVector(N, 0.7 + r() * 0.8).addScaledVector(T, (r() * 2 - 1) * 3.2);
    return [p.x, p.y, (r() * 2 - 1) * 1.8] as Vec3;
  });
})();
/** the drugs: where they come in (from the blood, on the left), where those not binding settle round the contact */
const DRUG_SPOTS: Vec3[] = (() => {
  const r = rng(41);
  return Array.from({ length: HER_N }, (_, i) => {
    const gap = i % 3 === 0;
    const side = r() < 0.5 ? -1 : 1;
    const p = gap ? C.clone().addScaledVector(N, 0.6 + r() * 0.9).addScaledVector(T, (r() * 2 - 1) * 3) : C.clone().addScaledVector(N, 0.8 + r() * 3).addScaledVector(T, side * (4.8 + r() * 2.2));
    return [p.x, p.y, (r() * 2 - 1) * 2.2] as Vec3;
  });
})();
const ENTRY: Vec3[] = Array.from({ length: HER_N }, (_, i) => [-38 - (i % 3), 2 + ((i * 7) % 15), ((i * 5) % 7) - 3]);
/** the bound place on receptor j */
const site = (j: number, out: THREE.Vector3) => out.set(OPIOID[j].x + N.x * 0.75, OPIOID[j].y + N.y * 0.75, 0);
/** morphine: a compact ring of atoms groups; heroin: the same with two acetyl groups */
const MORPH_SHAPE: Vec3[] = [0, 1, 2, 3, 4].map((i) => [0.38 * Math.cos((i / 5) * Math.PI * 2), 0.38 * Math.sin((i / 5) * Math.PI * 2), 0]);
const ACETYL: Vec3[] = [
  [-0.75, 0.3, 0.1],
  [0.75, 0.3, -0.1],
];
/** the signal's way inside the pain button, from the receptors to each Ca²⁺ channel */
const SIGNAL = CA_CH.map((x) => new THREE.QuadraticBezierCurve3(new THREE.Vector3(C.x + 1.2, C.y - 1.4, 1), new THREE.Vector3(x * 0.4 - 2, 11.5, 1.2), new THREE.Vector3(x, PRE.in + 1.4, 1.2)));

const balls = new Pen(null);
const mols = new Pen(null);
const recs = new Pen(null);
const sparks = new Pen(null);
const drugs = new Pen(null);
const heroin = new Pen(null);
const nalox = new Pen(null);
const NALOX_SHAPE: Vec3[] = [0, 1, 2, 3].map((i) => [0.34 * Math.cos((i / 4) * Math.PI * 2), 0.34 * Math.sin((i / 4) * Math.PI * 2), 0] as Vec3).concat([[0.7, 0, 0]]);
const P = new THREE.Vector3();
const R3 = new THREE.Vector3();
const Q = new THREE.Vector3();
const COL = new THREE.Color();
const WHITE = new THREE.Color("#ffffff");

type Mats = { dome: THREE.ShaderMaterial; fill: THREE.MeshStandardMaterial; axon: THREE.MeshStandardMaterial; imp: THREE.SpriteMaterial; halo: THREE.SpriteMaterial };
let mats: Mats | null = null;
function enkMats(): Mats {
  if (!mats) {
    const spot = (c: string) => new THREE.SpriteMaterial({ map: dotTexture(), color: c, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, opacity: 0 });
    mats = {
      dome: glowMaterial({ color: ENK_COLOR, power: 2.2, strength: 0.8, base: 0.04 }),
      fill: new THREE.MeshStandardMaterial({ color: ENK_COLOR, emissive: ENK_COLOR, emissiveIntensity: 0.12, transparent: true, opacity: 0.08, depthWrite: false, side: THREE.DoubleSide }),
      axon: new THREE.MeshStandardMaterial({ color: ENK_COLOR, emissive: ENK_COLOR, emissiveIntensity: 0.4, roughness: 0.4, transparent: true, opacity: 0.5 }),
      imp: spot("#c9fff8"),
      halo: spot(ENK_COLOR),
    };
  }
  return mats;
}

/** the step of the phase now */
const STEPS = ["benchnalox", "benchmorph", "benchnone", "benchsetup", "depwithdraw", "depneed", "depdays", "depfirst", "heroin", "drugpain", "drugbind", "drugarrive", "enkless", "enkca", "enkrelease"];
const stepNow = () => {
  const t = clock.get().t;
  for (const id of STEPS) if (t >= span(id).start) return id;
  return "enkstructure";
};

/** the enkephalin button and its molecules over the synapse (`Mol`: what binds the opioid receptors — enkephalin here) */
/** the day of the calendar shown (0: not in the dependence phase) */
const dayNow = () => {
  const t = clock.get().t;
  return t >= span("dependence").start && t < span("dependence").end ? Math.floor(dayAt(t)) : 0;
};
/** the bench's run now, as a key (doses, the student's or not) */
const runKey = () => {
  const r = doseRunAt(clock.get().t);
  return r ? `${r.m}:${r.n}:${r.bench ? 1 : 0}` : "";
};
function EnkButton() {
  const lang = useLang();
  const key = useSyncExternalStore(subscribeRun, runKey, () => "");
  const [km, kn, kb] = key ? key.split(":").map(Number) : [0, 0, 0];
  const day = useSyncExternalStore(clock.subscribe, dayNow, () => 0);
  const step = useSyncExternalStore(clock.subscribe, stepNow, () => "enkstructure");
  const M = enkMats();
  const axonGeo = useMemo(() => new THREE.TubeGeometry(AXON, 40, 0.75, 12, false), []);
  const impRef = useRef<THREE.Sprite>(null);
  useFrame(() => {
    const t = clock.get().t;
    const S = enkMats();
    // the impulse down the axon, the button lit as it arrives
    const a = enkImpulseAt(t);
    if (impRef.current) {
      impRef.current.visible = a >= 0;
      if (a >= 0) {
        AXON.getPoint(Math.min(1, a), P);
        impRef.current.position.set(P.x, P.y, 1.2);
      }
    }
    S.imp.opacity = a >= 0 ? 0.9 * (1 - ramp(a, 0.85, 1)) : 0;
    const lit = ramp(t, span("enkrelease").start + 2.4, span("enkrelease").start + 2.7) * (1 - ramp(t, span("enkrelease").start + 4, span("enkrelease").start + 5.5));
    // in the dependence phase the enkephalin button makes less and less: it dims, its vesicles go
    const benchOn = t >= span("dosebench").start;
    const depOn = t >= span("dependence").start && !benchOn;
    const run = benchOn ? doseRunAt(t) : null;
    const eff: DoseEffect | null = run ? doseEffect(run.m, run.n) : null;
    const local = run ? t - run.at : 0;
    const made = depOn ? enkMade(dayAt(t)) : 1;
    S.dome.uniforms.uStrength.value = (0.8 + 1.1 * lit) * (0.3 + 0.7 * made);
    S.fill.opacity = 0.08 * (0.35 + 0.65 * made);
    // the vesicles: two move onto the face and fuse
    // (in the morphine phase the enkephalin button rests, its vesicles full again)
    const drugOn = t >= span("morphine").start;
    const fuse = drugOn ? 0 : enkFuseAt(t);
    VES.forEach((v, i) => {
      const k = i < 2 ? fuse : 0;
      P.set(v.x, v.y, 0.4).lerp(Q.set(lerp(v.x, FACE.x, 0.85), lerp(v.y, FACE.y, 0.85), 0.4), ramp(k, 0, 0.5));
      const vis = THREE.MathUtils.clamp(3 * made - i, 0, 1);
      if (k < 1 && vis > 0) balls.ball([P.x, P.y, P.z], 0.95 * vis * (1 - 0.85 * ramp(k, 0.5, 1)), "#9fd8ff");
    });
    balls.done();
    // the molecules: in their vesicles, out across the cleft, settled or bound
    for (let j = 0; j < ENK_N; j++) {
      const v = VES[j < 6 ? 0 : 1];
      const d = DOT6[j % 6];
      const out = drugOn ? Infinity : enkOut(j);
      const vk = ramp(fuse, 0, 0.5);
      if (t < out) {
        const vis = THREE.MathUtils.clamp(3 * made - (j < 6 ? 0 : 1), 0, 1);
        if (vis <= 0) continue;
        mols.ball([lerp(v.x, FACE.x, 0.85 * vk) + d[0], lerp(v.y, FACE.y, 0.85 * vk) + d[1], 0.4 + d[2]], 0.3 * vis, ENK_COLOR);
        continue;
      }
      const goal = j < OPIOID_N ? Q.set(OPIOID[j].x, OPIOID[j].y, 0).addScaledVector(new THREE.Vector3(N.x, N.y, 0), 0.75) : Q.set(SPOTS[j][0], SPOTS[j][1], SPOTS[j][2]);
      const end = j < OPIOID_N ? enkBindAt(j) : out + 1.4;
      const k = ramp(t, out, end);
      P.set(FACE.x, FACE.y, 0.4).lerp(goal, 1 - (1 - k) * (1 - k));
      if (j >= OPIOID_N && k >= 1) P.add(Q.set(0.3 * wobble(t, j + 1), 0.3 * wobble(t + 3, j + 1.5), 0.4 * wobble(t + 7, j + 2)));
      mols.ball([P.x, P.y, P.z], 0.3, ENK_COLOR);
    }
    mols.done();
    // the opioid receptors: a ring of subunits in the pain button's membrane, lit once bound
    OPIOID.forEach((o, j) => {
      const on = eff ? (j < eff.boundM ? ramp(local, RUN_BIND - 0.4, RUN_BIND) : 0) : benchOn ? 0 : opioidBound(j, t);
      COL.set(OPIOIDR_COLOR).lerp(WHITE, 0.45 * on);
      const c = `#${COL.getHexString()}`;
      for (let i = 0; i < 6; i++) {
        const an = (i / 6) * Math.PI * 2;
        const s = 0.55 * Math.cos(an);
        recs.ball([o.x + T.x * s, o.y + T.y * s, 0.55 * Math.sin(an)], 0.36, c);
      }
      recs.ball([o.x - N.x * 0.55, o.y - N.y * 0.55, 0], 0.42, c);
    });
    recs.done();
    // the signal inside the button, to the Ca²⁺ channels; the channels held back
    const sg = eff ? (eff.boundM > 0 && local >= RUN_BIND + 0.1 && local < RUN_BIND + 1.3 ? (local - RUN_BIND - 0.1) / 1.2 : -1) : benchOn ? -1 : opioidSignalAt(t);
    if (sg >= 0)
      for (const curve of SIGNAL)
        for (let i = 0; i < 5; i++) {
          const u = sg * 1.25 - i * 0.06;
          if (u < 0 || u > 1) continue;
          curve.getPoint(u, P);
          sparks.ball([P.x, P.y, P.z], 0.3 - 0.04 * i, ENK_COLOR);
        }
    sparks.done();
    S.halo.opacity = eff ? 0.32 * Math.min(1, eff.occM / 0.65) * ramp(local, RUN_BIND + 1.1, RUN_BIND + 1.5) : benchOn ? 0 : 0.32 * opioidDampAt(t);
    // morphine: in from the blood, settled or bound, then gone; heroin: in faster, its acetyl groups shed, bound
    const shape = (pen: Pen, p: THREE.Vector3, j: number, s: number) => {
      const a = j * 1.7 + 0.3 * wobble(t, j + 5);
      for (const d of MORPH_SHAPE) pen.ball([p.x + s * (d[0] * Math.cos(a) - d[1] * Math.sin(a)), p.y + s * (d[0] * Math.sin(a) + d[1] * Math.cos(a)), p.z + s * d[2]], 0.24 * s, MORPHINE_COLOR);
      return a;
    };
    if (drugOn) {
      const gone = morphGone(t);
      for (let j = 0; j < DRUG_N && gone < 1; j++) {
        const a0 = morphIn(j);
        if (t < a0) continue;
        const e = ENTRY[j];
        const k = ramp(t, a0, a0 + MORPH_TRIP);
        P.set(e[0], e[1], e[2]).lerp(j < OPIOID_N ? site(j, Q).addScaledVector(R3.set(N.x, N.y, 0), 1.6) : Q.set(...DRUG_SPOTS[j]), 1 - (1 - k) * (1 - k));
        if (j < OPIOID_N) P.lerp(site(j, Q), ramp(t, morphBindAt(j) - 0.8, morphBindAt(j)));
        else if (k >= 1) P.add(Q.set(0.3 * wobble(t, j + 1), 0.3 * wobble(t + 3, j + 1.5), 0.4 * wobble(t + 7, j + 2)));
        if (gone > 0) P.lerp(Q.set(e[0], e[1], e[2]), gone * gone);
        shape(drugs, P, j, 1 - 0.6 * gone);
      }
      for (let j = 0; j < HER_N && !depOn && !benchOn; j++) {
        const a0 = herIn(j);
        if (t < a0) continue;
        const e = ENTRY[j];
        const k = ramp(t, a0, a0 + HER_TRIP);
        P.set(e[0], e[1], e[2]).lerp(j < OPIOID_N ? site(j, Q).addScaledVector(R3.set(N.x, N.y, 0), 1.6) : Q.set(...DRUG_SPOTS[j]), 1 - (1 - k) * (1 - k));
        if (j < OPIOID_N) P.lerp(site(j, Q), ramp(t, herBindAt(j) - 0.6, herBindAt(j)));
        else if (k >= 1) P.add(Q.set(0.3 * wobble(t, j + 11), 0.3 * wobble(t + 3, j + 11.5), 0.4 * wobble(t + 7, j + 12)));
        const a = shape(drugs, P, j + 20, 1);
        // the two acetyl groups: attached, then let go and drift off
        const sh = ramp(t, herShedAt(j), herShedAt(j) + 1.6);
        if (sh < 1)
          for (const [n, d] of ACETYL.entries()) {
            const x = d[0] * Math.cos(a) - d[1] * Math.sin(a);
            const y = d[0] * Math.sin(a) + d[1] * Math.cos(a);
            const f = 1 + 4 * sh;
            heroin.ball([P.x + x * f, P.y + y * f + (n ? 1 : -1) * 0.8 * sh, P.z + d[2] + 1.2 * sh], 0.22 * (1 - ramp(sh, 0.6, 1)), ACETYL_COLOR);
          }
      }
    }
    if (depOn) {
      // more and more morphine (bigger doses), three molecules on the receptors; gone when it is stopped
      const many = 3 + 3.6 * (doseOn(Math.min(dayAt(t), 30)) - 1);
      const gone = depGone(t);
      for (let j = 0; j < HER_N; j++) {
        const s = THREE.MathUtils.clamp(many - j + 1, 0, 1) * (1 - gone);
        if (s <= 0.02) continue;
        if (j < OPIOID_N) site(j, P);
        else P.set(...DRUG_SPOTS[j]).add(Q.set(0.3 * wobble(t, j + 1), 0.3 * wobble(t + 3, j + 1.5), 0.4 * wobble(t + 7, j + 2)));
        if (gone > 0) P.lerp(Q.set(...ENTRY[j]), gone * gone);
        shape(drugs, P, j, s);
      }
    }
    if (eff) {
      // the bench: the doses come in, morphine and naloxone share the receptors (naloxone first: it binds more strongly)
      const comeIn = (e: Vec3, goal: THREE.Vector3, j: number) => {
        const k = ramp(local, 0.05 * j, 0.05 * j + 1.6);
        return P.set(e[0], e[1], e[2]).lerp(goal, 1 - (1 - k) * (1 - k));
      };
      const nM = Math.min(HER_N, Math.round(3 * run!.m));
      for (let j = 0; j < nM; j++) {
        const bound = j < eff.boundM;
        const goal = bound ? site(j, R3) : R3.set(...DRUG_SPOTS[j]);
        comeIn(ENTRY[j], goal, j);
        if (!bound && local > 1.8) P.add(Q.set(0.3 * wobble(t, j + 1), 0.3 * wobble(t + 3, j + 1.5), 0.4 * wobble(t + 7, j + 2)));
        shape(drugs, P, j, 1);
      }
      const nN = Math.min(9, Math.round(3 * run!.n));
      for (let k = 0; k < nN; k++) {
        const bound = k < eff.boundN;
        const sp = DRUG_SPOTS[(k + 6) % HER_N];
        const goal = bound ? site(eff.boundM + k, R3) : R3.set(sp[0] + 0.6, sp[1] - 0.5, -sp[2]);
        comeIn(ENTRY[(k + 5) % HER_N], goal, k + 2);
        if (!bound && local > 1.8) P.add(Q.set(0.3 * wobble(t, k + 31), 0.3 * wobble(t + 3, k + 31.5), 0.4 * wobble(t + 7, k + 32)));
        const a = k * 2.1 + 0.3 * wobble(t, k + 40);
        for (const d of NALOX_SHAPE) nalox.ball([P.x + d[0] * Math.cos(a) - d[1] * Math.sin(a), P.y + d[0] * Math.sin(a) + d[1] * Math.cos(a), P.z + d[2]], 0.24, NALOXONE_COLOR);
      }
    }
    drugs.done();
    heroin.done();
    nalox.done();
  });
  return (
    <group>
      <Pick id="enkbutton">
        <group position={v3(BODY)} rotation={[0, 0, ROT]} scale={[4.2, 3, 2.6]}>
          <mesh material={M.fill}>
            <sphereGeometry args={[1, 32, 20]} />
          </mesh>
          <mesh material={M.dome}>
            <sphereGeometry args={[1, 32, 20]} />
          </mesh>
        </group>
        <mesh geometry={axonGeo} material={M.axon} />
        <Instances tinted kind="ball" max={4} pen={balls} emissive={0.3} opacity={0.32} />
      </Pick>
      <sprite ref={impRef} material={M.imp} scale={[3.2, 3.2, 1]} renderOrder={8} visible={false} />
      <Pick id="enkephalin">
        <Instances tinted kind="ball" max={ENK_N} pen={mols} emissive={0.8} />
      </Pick>
      <Pick id="opioidreceptor">
        <Instances tinted kind="ball" max={OPIOID.length * 7} pen={recs} emissive={0.45} />
      </Pick>
      <Instances tinted kind="ball" max={10} pen={sparks} emissive={1.2} />
      <Pick id="morphine">
        <Instances tinted kind="ball" max={(DRUG_N + HER_N) * MORPH_SHAPE.length} pen={drugs} emissive={0.6} />
      </Pick>
      <Pick id="naloxone">
        <Instances tinted kind="ball" max={9 * NALOX_SHAPE.length} pen={nalox} emissive={0.6} />
      </Pick>
      <Pick id="heroin">
        <Instances tinted kind="ball" max={HER_N * 2} pen={heroin} emissive={0.4} />
      </Pick>
      {CA_CH.map((x, i) => (
        <sprite key={i} position={[x, PRE.mid, 2]} material={M.halo} scale={[5.5, 5.5, 1]} renderOrder={7} />
      ))}
      <Word at={[1, -15.4, 6]} text={kb ? benchWords(km, kn, lang) : tx(W[step], lang)} color={kb ? "#f5f5f7" : COLOR[step]} h={1.25} />
      {day > 0 && <Word at={[30, 13, 0]} text={tx({ en: `Day ${day}`, fr: `Jour ${day}`, ar: `اليوم ${day}` }, lang)} color={day > 30 ? "#ff453a" : "#f5f5f7"} h={2.4} />}
      {step === "enkstructure" && (
        <>
          <Label id="enkbutton" side="left" at={[BODY.x - 3.2, BODY.y + 0.6, 0]} />
          <Label id="opioidreceptor" side="left" at={[OPIOID[0].x - 0.8, OPIOID[0].y - 0.4, 0]} />
          <Label id="painbutton" side="right" at={[domeR(9) + 0.6, 9, 0]} />
        </>
      )}
      {step === "enkrelease" && <Label id="enkephalin" side="left" at={[SPOTS[5][0] - 0.6, SPOTS[5][1], SPOTS[5][2]]} />}
      {step === "enkca" && <Label id="cachannel" side="left" at={[CA_CH[0] - 3.3, PRE.mid, 1]} />}
      {step === "drugarrive" && <Label id="morphine" side="above" at={[DRUG_SPOTS[4][0], DRUG_SPOTS[4][1] + 0.6, DRUG_SPOTS[4][2]]} />}
      {step === "drugbind" && (
        <>
          <Label id="morphine" side="above" at={[DRUG_SPOTS[4][0], DRUG_SPOTS[4][1] + 0.6, DRUG_SPOTS[4][2]]} />
          <Label id="opioidreceptor" side="left" at={[OPIOID[0].x - 0.8, OPIOID[0].y - 0.4, 0]} />
        </>
      )}
      {step === "drugpain" && (
        <>
          <Label id="cachannel" side="left" at={[CA_CH[0] - 3.3, PRE.mid, 1]} />
          <Label id="epsp" side="below" at={[-12, POST.in - 1.6, 5.4]} />
        </>
      )}
      {step === "heroin" && <Label id="heroin" side="above" at={[DRUG_SPOTS[7][0], DRUG_SPOTS[7][1] + 0.6, DRUG_SPOTS[7][2]]} />}
      {(step === "depfirst" || step === "depneed") && <Label id="morphine" side="above" at={[DRUG_SPOTS[4][0], DRUG_SPOTS[4][1] + 0.6, DRUG_SPOTS[4][2]]} />}
      {step === "depdays" && <Label id="enkbutton" side="left" at={[BODY.x - 3.2, BODY.y + 0.6, 0]} />}
      {step === "depwithdraw" && (
        <>
          <Label id="cachannel" side="left" at={[CA_CH[0] - 3.3, PRE.mid, 1]} />
          <Label id="epsp" side="below" at={[-12, POST.in - 1.6, 5.4]} />
        </>
      )}
      {step === "benchmorph" && <Label id="morphine" side="above" at={[DRUG_SPOTS[4][0], DRUG_SPOTS[4][1] + 0.6, DRUG_SPOTS[4][2]]} />}
      {step === "benchnalox" && !kb && <Label id="naloxone" side="left" at={[OPIOID[2].x - 1.2, OPIOID[2].y + 0.6, 0]} />}
      {step === "enkless" && (
        <>
          <Label id="spreceptor" side="right" at={[RECEPTORS[3] + 2.6, POST.mid, 1.5]} />
          <Label id="epsp" side="below" at={[-12, POST.in - 1.6, 5.4]} />
        </>
      )}
    </group>
  );
}

const noOpioid = () => withdrawing(clock.get().t);
export function EnkSynapseScene() {
  // in withdrawal there is neither morphine nor enkephalin: the synapse plays in full; on the bench, as the doses say
  const wd = useSyncExternalStore(clock.subscribe, noOpioid, () => false);
  const key = useSyncExternalStore(subscribeRun, runKey, () => "");
  const cond = useMemo(() => {
    if (!key) return null;
    const [m, n] = key.split(":").map(Number);
    return doseEffect(m, n).cond;
  }, [key]);
  return (
    <group>
      <SynapseScene kind="sp" map={opioidTime} cond={cond ?? (wd ? null : "enk")} bare />
      <EnkButton />
    </group>
  );
}

const W: Record<string, Tx> = {
  enkstructure: { en: "An axo-axonic synapse: the enkephalin neuron's button on the pain button, with opioid receptors", fr: "Une synapse axo-axonique : le bouton du neurone à enképhaline sur le bouton de la douleur, avec des récepteurs opioïdes", ar: "مشبك محوري-محوري: زر العصبون الإنكيفاليني على زر الألم، مع مستقبلات أفيونية" },
  enkrelease: { en: "Enkephalin is released and binds the opioid receptors: their signal reaches the Ca²⁺ channels", fr: "L'enképhaline est libérée et se fixe sur les récepteurs opioïdes : leur signal atteint les canaux Ca²⁺", ar: "يتحرر الإنكيفالين ويتثبت على المستقبلات الأفيونية: تصل إشارتها إلى قنوات ⁦Ca²⁺⁩" },
  enkca: { en: "A pain impulse arrives: fewer Ca²⁺ channels open, few Ca²⁺ enter — only two vesicles fuse", fr: "Un influx de la douleur arrive : moins de canaux Ca²⁺ s'ouvrent, peu de Ca²⁺ entre — seules deux vésicules fusionnent", ar: "تصل سيالة ألم: تنفتح قنوات ⁦Ca²⁺⁩ أقل ويدخل القليل من ⁦Ca²⁺⁩ — يندمج حويصلان فقط" },
  drugarrive: { en: "Morphine, from the opium poppy, is injected: the blood brings it to the dorsal horn", fr: "La morphine, tirée du pavot, est injectée : le sang l'amène dans la corne dorsale", ar: "يحقن المورفين المستخلص من الخشخاش: يحمله الدم إلى القرن الخلفي" },
  drugbind: { en: "Its shape is close to enkephalin's: morphine binds the same opioid receptors", fr: "Sa forme est proche de celle de l'enképhaline : la morphine se fixe sur les mêmes récepteurs opioïdes", ar: "شكله قريب من شكل الإنكيفالين: يتثبت المورفين على نفس المستقبلات الأفيونية" },
  drugpain: { en: "A pain impulse: less substance P, a smaller EPSP — morphine relieves pain, for hours", fr: "Un influx de la douleur : moins de substance P, un PPSE plus petit — la morphine soulage, pendant des heures", ar: "سيالة ألم: مادة ⁦P⁩ أقل وكمون بعد مشبكي تنبيهي أصغر — يسكن المورفين الألم لساعات" },
  heroin: { en: "Heroin enters the brain faster and in greater amount, then becomes morphine: a stronger effect", fr: "L'héroïne entre plus vite et en plus grande quantité dans le cerveau, puis devient morphine : un effet plus fort", ar: "يدخل الهيروين الدماغ أسرع وبكمية أكبر ثم يصبح مورفينا: تأثير أقوى" },
  depfirst: { en: "Day 1: a dose of morphine on the opioid receptors — pain relieved, a feeling of well-being", fr: "Jour 1 : une dose de morphine sur les récepteurs opioïdes — douleur soulagée, sensation de bien-être", ar: "اليوم 1: جرعة مورفين على المستقبلات الأفيونية — يسكن الألم مع إحساس بالراحة" },
  depdays: { en: "Day after day of morphine: the enkephalin neuron makes less and less enkephalin", fr: "Jour après jour de morphine : le neurone à enképhaline en fabrique de moins en moins", ar: "يوما بعد يوم من المورفين: يركب العصبون الإنكيفاليني إنكيفالينا أقل فأقل" },
  depneed: { en: "Bigger doses are needed for the same effect (tolerance): the body depends on morphine", fr: "Il faut des doses plus fortes pour le même effet (tolérance) : le corps dépend de la morphine", ar: "تلزم جرعات أكبر لنفس التأثير (التعود): يصبح الجسم تابعا للمورفين" },
  depwithdraw: { en: "Morphine stopped: no enkephalin left, much substance P — strong pain: withdrawal", fr: "Arrêt de la morphine : plus d'enképhaline, beaucoup de substance P — forte douleur : le manque", ar: "التوقف عن المورفين: لا إنكيفالين، مادة ⁦P⁩ كثيرة — ألم شديد: أعراض الحرمان" },
  benchsetup: { en: "The dose bench: choose a dose of morphine and of naloxone, then run a pain impulse", fr: "Le banc des doses : choisir une dose de morphine et de naloxone, puis lancer un influx de douleur", ar: "منصة الجرعات: اختر جرعة من المورفين ومن النالوكسون ثم أطلق سيالة ألم" },
  benchnone: { en: "No drug: all the Ca²⁺ channels open, much substance P — the relay neuron fires fast", fr: "Sans drogue : tous les canaux Ca²⁺ s'ouvrent, beaucoup de substance P — le neurone relais décharge vite", ar: "دون مخدر: تنفتح كل قنوات ⁦Ca²⁺⁩ ومادة ⁦P⁩ كثيرة — يصدر العصبون الناقل سيالات بتواتر كبير" },
  benchmorph: { en: "Morphine: fewer Ca²⁺ channels open, little substance P — few impulses to the brain", fr: "Morphine : moins de canaux Ca²⁺ ouverts, peu de substance P — peu d'influx vers le cerveau", ar: "المورفين: قنوات ⁦Ca²⁺⁩ مفتوحة أقل ومادة ⁦P⁩ قليلة — سيالات قليلة نحو الدماغ" },
  benchnalox: { en: "Naloxone takes the receptors from morphine without acting: the pain message comes back", fr: "La naloxone prend les récepteurs à la morphine sans agir : le message de la douleur revient", ar: "يأخذ النالوكسون المستقبلات من المورفين دون أن يؤثر: تعود رسالة الألم" },
  enkless: { en: "Less substance P: fewer receptors open, a smaller EPSP — fewer pain impulses go to the brain", fr: "Moins de substance P : moins de récepteurs s'ouvrent, un PPSE plus petit — moins d'influx de douleur vers le cerveau", ar: "مادة ⁦P⁩ أقل: تنفتح مستقبلات أقل، كمون بعد مشبكي تنبيهي أصغر — سيالات ألم أقل نحو الدماغ" },
};
/** the caption of a student's run */
function benchWords(m: number, n: number, lang: "en" | "fr" | "ar") {
  const e = doseEffect(m, n);
  if (lang === "fr") return `Morphine ${m}, naloxone ${n} : ${e.ves} vésicules sur 5 libèrent la substance P — ${e.rate} influx/s vers le cerveau`;
  if (lang === "ar") return `المورفين ⁦${m}⁩، النالوكسون ⁦${n}⁩ — تحرر ⁦${e.ves}⁩ حويصلات من ⁦5⁩ المادة ⁦P⁩، ⁦${e.rate}⁩ سيالة في الثانية نحو الدماغ`;
  return `Morphine ${m}, naloxone ${n}: ${e.ves} of 5 vesicles release substance P — ${e.rate} impulses/s to the brain`;
}
const COLOR: Record<string, string> = { enkstructure: ENK_COLOR, enkrelease: ENK_COLOR, enkca: CA_COLOR, enkless: SP_COLOR, drugarrive: MORPHINE_COLOR, drugbind: MORPHINE_COLOR, drugpain: SP_COLOR, heroin: MORPHINE_COLOR, depfirst: MORPHINE_COLOR, depdays: ENK_COLOR, depneed: MORPHINE_COLOR, depwithdraw: "#ff453a", benchsetup: "#f5f5f7", benchnone: SP_COLOR, benchmorph: MORPHINE_COLOR, benchnalox: NALOXONE_COLOR };
