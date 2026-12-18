"use client";
// The summation bench (a diagram, not to scale): the quadriceps' motor neuron seen closer — cell body, dendrites, the
// hillock and the myelinated axon going right — with three fibres ending on it: two excitatory (E1, E2, sensory neurons'
// axons, on two dendrites) and one inhibitory (I, an interneuron's, on the cell body near the hillock). A stimulator on
// each fibre, a recording microelectrode in the cell body. A shock sends an impulse along its fibre, the button flashes,
// a postsynaptic potential spreads over the cell body (the cell body's glow follows the potential); when the sum reaches
// the threshold the hillock lights and an action potential runs down the axon.

import { useFrame } from "@react-three/fiber";
import { useMemo, useSyncExternalStore } from "react";
import * as THREE from "three";
import { clock } from "../../core/clock";
import type { Tx, Vec3 } from "../../core/lesson";
import { ramp } from "../../core/math";
import { view } from "../../core/view";
import { tx, useLang } from "../../i18n";
import { blobGeometry } from "../../view3d/geometry";
import { Instances, Pen, textMaterial } from "../../view3d/inst";
import { Label } from "../../view3d/Label";
import { glowMaterial } from "../../view3d/materials";
import { Pick } from "../../view3d/Pick";
import { MYELIN_COLOR, sheathGeometry } from "../nerve/race";
import { EXC_COLOR, INH_COLOR, SOMA_COLOR, SOMA_R, taperGeometry } from "./motoneuron";
import { DELAY, type Fibre, firesOf, MS_PER_S, REST, RESULT_MS, RUN_LEAD, somaMv, spikeAt, SUM_MS, sumStepAt, TRAVEL } from "./sum";
import { runAt, sumStore } from "./sumState";
import { span } from "./timing";

export const E2_COLOR = "#8fd3ff";
export const ELECTRODE_COLOR = "#cfe8ff";
const AXON_R = 0.75;
const AXON_END = 40;
const STIM_X = -42;

/** the dendrites (points, radius at the cell body, at the tip) */
const DENDRITES: { pts: Vec3[]; r0: number; r1: number }[] = [
  { pts: [[-4, 3.6, 0], [-10, 8.5, 0.4], [-17, 12, 0], [-22, 15, -0.5]], r0: 1.9, r1: 0.35 },
  { pts: [[-4, -3.6, 0], [-10, -8.5, -0.3], [-17, -12, 0], [-22, -15, 0.4]], r0: 1.9, r1: 0.35 },
  { pts: [[-0.6, 5.2, 0], [-1.5, 11, 0.3], [-0.6, 17, 0]], r0: 1.7, r1: 0.35 },
  { pts: [[-0.8, -5.2, 0], [-2.2, -11, -0.3], [-3.5, -17, 0]], r0: 1.7, r1: 0.35 },
  { pts: [[-13.5, 10.5, 0.2], [-18, 8.2, 0], [-22, 7.6, 0]], r0: 0.8, r1: 0.25 },
  { pts: [[-12.6, -10.2, 0], [-12.5, -14, 0.2], [-12, -18, 0]], r0: 0.8, r1: 0.25 },
  { pts: [[-1.5, 11, 0.3], [2.5, 14, 0], [3.5, 18, 0]], r0: 0.75, r1: 0.25 },
  { pts: [[-2.2, -11, -0.3], [-6.5, -13, 0], [-9, -16.5, 0]], r0: 0.75, r1: 0.25 },
];
/** the three fibres: from their stimulator to their button */
export const FIBRE: Record<Fibre, { pts: Vec3[]; button: Vec3; color: string; name: string }> = {
  e1: { pts: [[STIM_X + 1.5, 20, 0], [-30, 20.5, 0.5], [-19, 19.5, 1], [-12.5, 13.8, 1], [-9.4, 11.0, 0.7]], button: [-8.8, 10.1, 0.6], color: EXC_COLOR, name: "E1" },
  e2: { pts: [[STIM_X + 1.5, -1, 0], [-30, -1.5, 0.5], [-21, -3, 1], [-15, -5, 0.8], [-11.9, -6.3, 0.2]], button: [-11.2, -7.0, -0.1], color: E2_COLOR, name: "E2" },
  i: { pts: [[STIM_X + 1.5, -22, 0], [-22, -23, 0.5], [0, -21, 1.2], [6, -14, 1.4], [5.1, -6.4, 1.0]], button: [4.6, -5.4, 0.8], color: INH_COLOR, name: "I" },
};
const CURVES = Object.fromEntries(Object.entries(FIBRE).map(([k, f]) => [k, new THREE.CatmullRomCurve3(f.pts.map((p) => new THREE.Vector3(...p)))])) as Record<Fibre, THREE.CatmullRomCurve3>;
/** the recording microelectrode: its tip in the cell body, its wide end up to the right */
const E_TIP: Vec3 = [2.4, 5.0, 1.6];
const E_TOP: Vec3 = [15, 30, 3];
const E_AXIS = new THREE.Vector3(E_TOP[0] - E_TIP[0], E_TOP[1] - E_TIP[1], E_TOP[2] - E_TIP[2]);
const E_LEN = E_AXIS.length();
E_AXIS.normalize();

function Word({ at, text, color, h }: { at: Vec3; text: string; color: string; h: number }) {
  const m = useMemo(() => textMaterial(text, color, 56), [text, color]);
  return <sprite position={at} material={m} scale={[h * (m.userData.aspect as number), h, 1]} renderOrder={6} />;
}

const fibres: Record<"e" | "i", Pen> = { e: new Pen(null), i: new Pen(null) };
const E_QUAT = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), E_AXIS);
const bulbs = new Pen(null);
const glows = new Pen(null);
const P = new THREE.Vector3();
const C = new THREE.Color();
const WHITE = new THREE.Color("#ffffff");
const WARM = new THREE.Color("#f4ffb0");
const COOL = new THREE.Color("#64b5ff");
const BASE = new THREE.Color(SOMA_COLOR);

let mats: { rim: THREE.ShaderMaterial; fill: THREE.MeshStandardMaterial; hillock: THREE.MeshStandardMaterial } | null = null;
/** the cell body's materials follow its potential (changed every frame) */
function sumMats() {
  if (!mats)
    mats = {
      rim: glowMaterial({ color: SOMA_COLOR, power: 2.2, strength: 0.85, base: 0.04 }),
      fill: new THREE.MeshStandardMaterial({ color: SOMA_COLOR, emissive: SOMA_COLOR, emissiveIntensity: 0.12, transparent: true, opacity: 0.18, depthWrite: false }),
      hillock: new THREE.MeshStandardMaterial({ color: SOMA_COLOR, emissive: SOMA_COLOR, emissiveIntensity: 0.25, transparent: true, opacity: 0.55, depthWrite: false }),
    };
  return mats;
}

/** the caption's key: the step and whether its result is told, or the student's run and its outcome */
const snap = () => {
  const raw = clock.get().t;
  const r = runAt(raw);
  if (r?.bench) {
    const ms = (raw - r.at) * MS_PER_S;
    return ms < SUM_MS - 2 ? "bench" : firesOf(r.shocks).length ? "bench:1" : "bench:0";
  }
  const st = sumStepAt(raw);
  if (!st) return "sumsetup";
  return `${st}:${(raw - span(st).start - RUN_LEAD) * MS_PER_S >= RESULT_MS[st] ? 1 : 0}`;
};
const subscribe = (f: () => void) => {
  const a = clock.subscribe(f);
  const b = view.subscribe(f);
  const c = sumStore.subscribe(f);
  return () => {
    a();
    b();
    c();
  };
};

export function SumScene() {
  const lang = useLang();
  const key = useSyncExternalStore(subscribe, snap, () => "sumsetup");
  const [step] = key.split(":");
  const soma = useMemo(() => blobGeometry(SOMA_R, 0.45, 3), []);
  const dendrites = useMemo(() => DENDRITES.map((d) => taperGeometry(d.pts, d.r0, d.r1).g), []);
  const hillock = useMemo(() => taperGeometry([[SOMA_R - 0.6, 0, 0], [8, 0, 0.05], [11, 0, 0]], 2.4, AXON_R).g, []);
  const axon = useMemo(() => taperGeometry([[11, 0, 0], [25, 0.3, 0.2], [AXON_END, 0, 0]], AXON_R, AXON_R).g, []);
  const sheath = useMemo(() => sheathGeometry(5.6, 1.2, AXON_R + 0.05), []);
  const sheathMat = useMemo(() => new THREE.MeshStandardMaterial({ color: MYELIN_COLOR, emissive: MYELIN_COLOR, emissiveIntensity: 0.1, transparent: true, opacity: 0.3, depthWrite: false }), []);
  const glass = useMemo(() => new THREE.CylinderGeometry(0.9, 0.07, E_LEN, 24, 1, true), []);
  const glassMat = useMemo(() => glowMaterial({ color: ELECTRODE_COLOR, power: 1.4, strength: 1.1, base: 0.1 }), []);
  const boxMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#2c2c2e", emissive: "#3a3a3c", emissiveIntensity: 0.4, roughness: 0.5 }), []);
  const M = sumMats();
  useFrame(() => {
    const raw = clock.get().t;
    const S = sumMats();
    const r = runAt(raw);
    const ms = r ? (raw - r.at) * MS_PER_S : -1;
    const shocks = r && ms >= 0 ? r.shocks : [];
    // the fibres and their stimulators' prongs (drawn every frame: cheap)
    for (const id of ["e1", "e2", "i"] as Fibre[]) {
      const f = FIBRE[id];
      const pen = fibres[id === "i" ? "i" : "e"];
      const pts = CURVES[id].getPoints(40);
      for (let i = 0; i < pts.length - 1; i++) pen.stick(pts[i].toArray() as Vec3, pts[i + 1].toArray() as Vec3, 0.22, f.color);
      const y = f.pts[0][1];
      pen.stick([STIM_X + 1.2, y + 0.5, 0.6], [STIM_X + 3.2, y + 0.25, 0.3], 0.1, "#d1d1d6");
      pen.stick([STIM_X + 1.2, y - 0.5, 0.6], [STIM_X + 4.6, y - 0.15, 0.3], 0.1, "#d1d1d6");
    }
    fibres.e.done();
    fibres.i.done();
    // each shock: a spark at the stimulator, an impulse along the fibre, the button flashing, the potential spreading
    const flash: Record<Fibre, number> = { e1: 0, e2: 0, i: 0 };
    for (const s of shocks) {
      const f = FIBRE[s.fibre];
      const u = ms - s.ms;
      if (u >= 0 && u < 0.6) glows.ball([STIM_X + 3.6, f.pts[0][1], 0.6], 0.9 * (1 - u / 0.6), "#ffd60a");
      if (u >= 0 && u < TRAVEL) {
        CURVES[s.fibre].getPointAt(u / TRAVEL, P);
        glows.ball([P.x, P.y, P.z], 0.6, "#ffffff");
      }
      const b = u - TRAVEL;
      if (b >= 0 && b < 1.5) flash[s.fibre] = Math.max(flash[s.fibre], 1 - b / 1.5);
      const x = u - DELAY;
      if (x >= 0 && x < 7) {
        const rad = 1.4 + x * 1.5;
        const k = 1 - x / 7;
        for (let j = 0; j < 22; j++) {
          const a = (j / 22) * Math.PI * 2;
          glows.ball([f.button[0] + rad * Math.cos(a), f.button[1] + rad * Math.sin(a), f.button[2] + 1.2], 0.36 * k, s.fibre === "i" ? "#ff9aa8" : "#bfe6ff");
        }
      }
    }
    for (const id of ["e1", "e2", "i"] as Fibre[]) {
      const f = FIBRE[id];
      C.set(f.color).lerp(WHITE, 0.7 * flash[id]);
      bulbs.ball(f.button, 0.95 * (1 + 0.35 * flash[id]), `#${C.getHexString()}`);
    }
    bulbs.done();
    // the cell body's potential: warmer as it depolarises toward the threshold, bluer when hyperpolarised
    const v = shocks.length ? somaMv(shocks, Math.min(ms, SUM_MS)) : REST;
    const d = THREE.MathUtils.clamp((v - REST) / 15, -1, 1);
    C.copy(BASE).lerp(d >= 0 ? WARM : COOL, Math.min(1, Math.abs(d)));
    S.fill.emissive.copy(C);
    S.fill.emissiveIntensity = 0.12 + 0.4 * Math.abs(d);
    S.rim.uniforms.uColor.value.copy(C);
    S.rim.uniforms.uStrength.value = 0.85 + 0.7 * Math.abs(d);
    // the hillock fires: an action potential down the axon
    const x = shocks.length ? spikeAt(shocks, ms) : -1;
    S.hillock.emissiveIntensity = 0.25 + 1.8 * (x >= 0 ? 1 - ramp(x, 1.2, 2.6) : 0);
    for (const f of shocks.length ? firesOf(shocks) : []) {
      const run = (ms - f) * 10;
      if (run >= 0 && 11 + run < AXON_END) glows.ball([11 + run, 0, 0.3], 0.75, "#c8ffd6");
    }
    glows.done();
  });
  const cap = CAPTION[key] ?? CAPTION[step];
  return (
    <group>
      <Pick id="cellbody">
        <mesh geometry={soma} material={M.fill} />
        <mesh geometry={soma} material={M.rim} scale={1.01} />
      </Pick>
      <Pick id="dendrite">
        {dendrites.map((g, i) => (
          <group key={i}>
            <mesh geometry={g} material={M.fill} />
            <mesh geometry={g} material={M.rim} />
          </group>
        ))}
      </Pick>
      <Pick id="hillock">
        <mesh geometry={hillock} material={M.hillock} />
        <mesh geometry={hillock} material={M.rim} />
      </Pick>
      <Pick id="motoraxon">
        <mesh geometry={axon} material={M.fill} />
        <mesh geometry={axon} material={M.rim} />
        {[17.5, 24.5, 31.5].map((x) => (
          <mesh key={x} geometry={sheath} material={sheathMat} position={[x, 0.15, 0.1]} />
        ))}
      </Pick>
      <Pick id="efibre">
        <Instances tinted kind="stick" max={2 * 42} pen={fibres.e} emissive={0.5} />
      </Pick>
      <Pick id="ifibre">
        <Instances tinted kind="stick" max={42} pen={fibres.i} emissive={0.5} />
      </Pick>
      <Instances tinted kind="ball" max={3} pen={bulbs} emissive={0.7} />
      <Instances tinted kind="ball" max={400} pen={glows} emissive={1} />
      <Pick id="stimulator">
        {(["e1", "e2", "i"] as Fibre[]).map((id) => (
          <mesh key={id} position={[STIM_X - 0.6, FIBRE[id].pts[0][1], 0]} material={boxMat}>
            <boxGeometry args={[3.4, 2.4, 2.2]} />
          </mesh>
        ))}
      </Pick>
      <Pick id="recelectrode">
        <mesh geometry={glass} material={glassMat} position={[(E_TIP[0] + E_TOP[0]) / 2, (E_TIP[1] + E_TOP[1]) / 2, (E_TIP[2] + E_TOP[2]) / 2]} quaternion={E_QUAT} />
      </Pick>
      {(["e1", "e2", "i"] as Fibre[]).map((id) => (
        <Word key={id} at={[STIM_X - 0.6, FIBRE[id].pts[0][1] + 2.6, 0.5]} text={FIBRE[id].name} color={FIBRE[id].color} h={2.2} />
      ))}
      {cap && <Word at={[-2, -27, 6]} text={tx(cap.text, lang)} color={cap.color} h={1.75} />}
      {step === "sumsetup" && (
        <>
          <Label id="stimulator" side="below" at={[STIM_X - 0.6, FIBRE.i.pts[0][1] - 1.2, 0]} />
          <Label id="efibre" side="above" at={[-26, 20.3, 0.8]} />
          <Label id="ifibre" side="below" at={[-12, -22.4, 1]} />
          <Label id="recelectrode" side="right" at={[10, 20, 2.5]} />
          <Label id="hillock" side="above" at={[8.5, 2.2, 0.3]} />
          <Label id="cellbody" side="left" at={[-SOMA_R + 0.4, 1.2, 1]} />
        </>
      )}
      {step === "single" && (
        <>
          <Label id="epsp" side="above" at={[FIBRE.e1.button[0] + 1, FIBRE.e1.button[1] + 1.4, 1]} />
          <Label id="ipsp" side="right" at={[FIBRE.i.button[0] + 1.4, FIBRE.i.button[1] - 0.6, 1]} />
        </>
      )}
      {step === "temporal" && <Label id="temporal" side="above" at={[FIBRE.e1.button[0] + 1, FIBRE.e1.button[1] + 1.4, 1]} />}
      {step === "spatial" && <Label id="spatial" side="left" at={[-SOMA_R + 0.4, 1.2, 1]} />}
      {step === "inhibit" && <Label id="ipsp" side="right" at={[FIBRE.i.button[0] + 1.4, FIBRE.i.button[1] - 0.6, 1]} />}
      {key === "inhibit:1" && <Label id="integration" side="above" at={[8.5, 2.2, 0.3]} />}
      {(key === "temporal:1" || key === "spatial:1" || key === "bench:1") && <Label id="actionpotential" side="above" at={[26, 1.6, 0.5]} />}
    </group>
  );
}

const T = (en: string, fr: string, ar: string): Tx => ({ en, fr, ar });
/** the captions: each step, then its result; the student's run's outcome */
const CAPTION: Record<string, { text: Tx; color: string }> = {
  sumsetup: {
    text: T(
      "Two excitatory fibres (E1, E2) and one inhibitory (I), each with a stimulator; an electrode in the cell body",
      "Deux fibres excitatrices (E1, E2) et une inhibitrice (I), chacune avec un stimulateur ; une électrode dans le corps cellulaire",
      "ليفان منبهان ⁦(E1، E2)⁩ وليف مثبط ⁦(I)⁩ لكل منها منبه، ومسرى في الجسم الخلوي",
    ),
    color: SOMA_COLOR,
  },
  "single:0": { text: T("One shock on E1, then one on I", "Un choc sur E1, puis un sur I", "صدمة على ⁦E1⁩ ثم صدمة على ⁦I⁩"), color: "#f5f5f7" },
  "single:1": {
    text: T(
      "Alone, an EPSP stays below the threshold; an IPSP takes the potential further from it: no action potential",
      "Seul, un PPSE reste sous le seuil ; un PPSI éloigne le potentiel du seuil : pas de potentiel d'action",
      "وحده يبقى الكمون بعد المشبكي التنبيهي تحت العتبة، ويبعد التثبيطي الكمون عنها: لا كمون عمل",
    ),
    color: "#f5f5f7",
  },
  "temporal:0": { text: T("Shocks on E1 alone: far apart, then close together", "Des chocs sur E1 seule : espacés, puis rapprochés", "صدمات على ⁦E1⁩ وحده: متباعدة ثم متقاربة"), color: EXC_COLOR },
  "temporal:1": {
    text: T(
      "Close together, the EPSPs add up and reach the threshold: an action potential — temporal summation",
      "Rapprochés, les PPSE s'additionnent et atteignent le seuil : un potentiel d'action — sommation temporelle",
      "متقاربة تتجمع الكمونات بعد المشبكية التنبيهية وتبلغ العتبة: كمون عمل — تجميع زمني",
    ),
    color: EXC_COLOR,
  },
  "spatial:0": { text: T("E2 alone, then E1 and E2 at the same time", "E2 seule, puis E1 et E2 en même temps", "تنبيه ⁦E2⁩ وحده ثم ⁦E1⁩ و⁦E2⁩ في آن واحد"), color: E2_COLOR },
  "spatial:1": {
    text: T(
      "Two fibres at once: their EPSPs add up to the threshold — spatial summation",
      "Deux fibres à la fois : leurs PPSE s'additionnent jusqu'au seuil — sommation spatiale",
      "ليفان في آن واحد: تتجمع كموناتهما بعد المشبكية حتى العتبة — تجميع فضائي",
    ),
    color: E2_COLOR,
  },
  "inhibit:0": { text: T("E1 and E2 together; then E1 and E2 with I", "E1 et E2 ensemble ; puis E1 et E2 avec I", "تنبيه ⁦E1⁩ و⁦E2⁩ معا ثم ⁦E1⁩ و⁦E2⁩ مع ⁦I⁩"), color: INH_COLOR },
  "inhibit:1": {
    text: T(
      "The IPSP subtracts from the EPSPs: the sum stays below the threshold — the motor neuron integrates",
      "Le PPSI se soustrait aux PPSE : la somme reste sous le seuil — le motoneurone intègre",
      "يطرح الكمون بعد المشبكي التثبيطي من التنبيهية: يبقى المجموع تحت العتبة — يدمج العصبون الحركي الرسائل",
    ),
    color: INH_COLOR,
  },
  "bench:1": {
    text: T("The sum reached the threshold at the hillock: action potential", "La somme a atteint le seuil au cône d'émergence : potentiel d'action", "بلغ المجموع العتبة عند المخروط المحوري: كمون عمل"),
    color: "#c8ffd6",
  },
  "bench:0": {
    text: T("The sum stayed below the threshold: no action potential", "La somme est restée sous le seuil : pas de potentiel d'action", "بقي المجموع تحت العتبة: لا كمون عمل"),
    color: "#f5f5f7",
  },
};
