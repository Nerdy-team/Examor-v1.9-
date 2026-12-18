"use client";
// The cell-mediated response — the transfer experiment (units: cm): three mice on a bench. A receives the BCG; from its
// blood, its serum goes to B and its T lymphocytes to C; then B and C receive the virulent tuberculosis bacillus. B falls
// ill, C stays healthy.

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, useSyncExternalStore } from "react";
import * as THREE from "three";
import { clock } from "../../core/clock";
import type { Tx, Vec3 } from "../../core/lesson";
import { ramp } from "../../core/math";
import { glowMaterial } from "../../view3d/materials";
import { tx, useLang } from "../../i18n";
import { textMaterial } from "../../view3d/inst";
import { Label } from "../../view3d/Label";
import { Pick } from "../../view3d/Pick";
import { MOUSE_COLOR, Rodent } from "../dna/mouse";
import { along, GLASS_COLOR, type Key, Syringe, TestTube } from "../self/glyco";
import { MICE, type MouseId, stepU } from "./timing";

export const BCG_COLOR = "#9be38f";
export const KOCH_COLOR = "#ff453a";
export const SERUM_COLOR = "#f4d36b";
export const TCELLS_COLOR = "#bfe9ff";

function Word({ at, text, color, h, stroke = true }: { at: Vec3; text: string; color: string; h: number; stroke?: boolean }) {
  const m = useMemo(() => textMaterial(text, color, 56, stroke), [text, color, stroke]);
  return <sprite position={at} material={m} scale={[h * (m.userData.aspect as number), h, 1]} renderOrder={6} />;
}

// ── the bench ──
export const MOUSE_AT: Record<MouseId, Vec3> = { A: [-10.5, 1.45, 1.2], B: [0, 1.45, 1.2], C: [10.5, 1.45, 1.2] };
const MOUSE_K = 0.95;
export const VIAL_AT: Record<"bcg" | "koch", Vec3> = { bcg: [-15.5, 0, -5], koch: [15.5, 0, -5] };
export const TUBE_AT: Record<"serum" | "tcells", Vec3> = { serum: [-2.6, 0.35, -7.4], tcells: [2.6, 0.35, -7.4] };
const VIAL_H = 3.4;

/** a glass vial of a coloured liquid, its cap */
export function Vial({ color, cap }: { color: string; cap: string }) {
  return (
    <group>
      <mesh position={[0, VIAL_H / 2, 0]}>
        <cylinderGeometry args={[0.85, 0.85, VIAL_H, 32, 1, true]} />
        <meshPhysicalMaterial color={GLASS_COLOR} roughness={0.05} transparent opacity={0.32} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <mesh position={[0, 1.05, 0]}>
        <cylinderGeometry args={[0.78, 0.78, 2.0, 32]} />
        <meshStandardMaterial color={color} roughness={0.3} transparent opacity={0.85} emissive={color} emissiveIntensity={0.3} />
      </mesh>
      <mesh position={[0, VIAL_H + 0.15, 0]}>
        <cylinderGeometry args={[0.9, 0.9, 0.3, 32]} />
        <meshStandardMaterial color={cap} roughness={0.5} />
      </mesh>
    </group>
  );
}

// ── the syringe's way through the experiment ──
const UP: Vec3 = [0, 1, 0];
const HOME: Vec3 = [-5, 6.5, 5];
const BACK_DIR: Vec3 = [0.42, 0.82, 0.38];
/** on a mouse's back, the syringe slanting up and out */
const backOf = (m: MouseId): Vec3 => [MOUSE_AT[m][0] - 0.2, MOUSE_AT[m][1] + 1.25, MOUSE_AT[m][2] - 0.4];
const aboveVial = (v: "bcg" | "koch"): Vec3 => [VIAL_AT[v][0], VIAL_H + 2.2, VIAL_AT[v][2]];
const inVial = (v: "bcg" | "koch"): Vec3 => [VIAL_AT[v][0], 1.4, VIAL_AT[v][2]];
const BCG_KEYS: Key[] = [
  [0.3, HOME, UP],
  [1.4, aboveVial("bcg"), UP],
  [1.9, inVial("bcg"), UP],
  [2.6, inVial("bcg"), UP],
  [3.0, aboveVial("bcg"), UP],
  [4.2, backOf("A"), BACK_DIR],
  [5.2, backOf("A"), BACK_DIR],
  [6.0, HOME, UP],
];
const mouthOf = (k: "serum" | "tcells", deep = 0): Vec3 => [TUBE_AT[k][0], deep ? 1.2 : 4.3, TUBE_AT[k][2]];
const SPLIT_KEYS: Key[] = [
  [0.2, HOME, UP],
  [1.0, backOf("A"), BACK_DIR],
  [1.8, backOf("A"), BACK_DIR],
  [2.8, mouthOf("serum"), UP],
  [3.4, mouthOf("serum"), UP],
  [4.2, backOf("A"), BACK_DIR],
  [5.0, backOf("A"), BACK_DIR],
  [5.8, mouthOf("tcells"), UP],
  [6.4, mouthOf("tcells"), UP],
  [7.2, mouthOf("serum", 1), UP],
  [7.8, mouthOf("serum", 1), UP],
  [8.8, backOf("B"), BACK_DIR],
  [9.4, backOf("B"), BACK_DIR],
  [10.2, mouthOf("tcells", 1), UP],
  [10.8, mouthOf("tcells", 1), UP],
  [11.8, backOf("C"), BACK_DIR],
  [12.4, backOf("C"), BACK_DIR],
  [13, HOME, UP],
];
const INFECT_KEYS: Key[] = [
  [0.2, HOME, UP],
  [1.2, aboveVial("koch"), UP],
  [1.6, inVial("koch"), UP],
  [2.2, inVial("koch"), UP],
  [2.6, aboveVial("koch"), UP],
  [3.8, backOf("C"), BACK_DIR],
  [4.4, backOf("C"), BACK_DIR],
  [5.6, backOf("B"), BACK_DIR],
  [6.2, backOf("B"), BACK_DIR],
  [7.0, HOME, UP],
];
/** the tubes' levels (0 … 0.35): filled from A, emptied into B and C */
export function tubesAt(t: number): { serum: number; tcells: number } {
  const u = stepU("split", t);
  if (u < 0) return { serum: 0, tcells: 0 };
  return { serum: 0.35 * ramp(u, 2.8, 3.4) * (1 - ramp(u, 7.2, 7.8)), tcells: 0.35 * ramp(u, 5.8, 6.4) * (1 - ramp(u, 10.2, 10.8)) };
}
/** the result: how ill B is, how plainly C is protected (0 … 1) */
export function resultAt(t: number): { ill: number; healthy: number } {
  const u = stepU("result", t);
  if (u < 0) return { ill: 0, healthy: 0 };
  return { ill: ramp(u, 0.5, 3.5), healthy: ramp(u, 2.0, 4.0) };
}

export interface Shot {
  on: number;
  fill: number;
  color: string;
}
/** the syringe at time t (its tip and direction written to tip and dir) */
export function syringeAt(t: number, tip: THREE.Vector3, dir: THREE.Vector3): Shot {
  const a = stepU("bcg", t);
  if (a >= 0 && a < 6.4 && a < 11) {
    along(BCG_KEYS, a, tip, dir);
    const fill = a < 4.2 ? ramp(a, 1.9, 2.6) : 1 - ramp(a, 4.3, 5.2);
    return { on: ramp(a, 0, 0.3) * (1 - ramp(a, 6.0, 6.4)), fill, color: BCG_COLOR };
  }
  const b = stepU("split", t);
  if (b >= 0 && b < 13) {
    along(SPLIT_KEYS, b, tip, dir);
    const seg = (a0: number, a1: number, b0: number, b1: number) => ramp(b, a0, a1) * (1 - ramp(b, b0, b1));
    const fill = Math.max(seg(1.0, 1.8, 2.8, 3.4), seg(4.2, 5.0, 5.8, 6.4), seg(7.2, 7.8, 8.8, 9.4), seg(10.2, 10.8, 11.8, 12.4));
    const color = b < 4.0 || (b >= 6.6 && b < 10.0) ? SERUM_COLOR : TCELLS_COLOR;
    return { on: ramp(b, 0, 0.2) * (1 - ramp(b, 12.6, 13)), fill, color };
  }
  const c = stepU("infect", t);
  if (c >= 0 && c < 7.3) {
    along(INFECT_KEYS, c, tip, dir);
    const fill = c < 3.8 ? ramp(c, 1.6, 2.2) : c < 5.6 ? 1 - 0.5 * ramp(c, 3.9, 4.4) : 0.5 * (1 - ramp(c, 5.7, 6.2));
    return { on: ramp(c, 0, 0.2) * (1 - ramp(c, 7.0, 7.3)), fill, color: KOCH_COLOR };
  }
  along(BCG_KEYS, 0, tip, dir);
  return { on: 0, fill: 0, color: BCG_COLOR };
}
/** the days after A's vaccine (0 … 15), and how protected A looks (0 … 1) */
export function immuneAt(t: number): { day: number; shield: number } {
  const a = stepU("bcg", t);
  if (a < 0) return { day: 0, shield: 0 };
  return { day: Math.round(15 * ramp(a, 6.2, 9.6)), shield: ramp(a, 8, 10) };
}

const TIP = new THREE.Vector3();
const DIR = new THREE.Vector3();
const Yv = new THREE.Vector3(0, 1, 0);
const shotSnap = () => {
  const s = syringeAt(clock.get().t, TIP, DIR);
  return `${Math.round(s.fill * 20)}|${s.color}`;
};
const daySnap = () => immuneAt(clock.get().t).day;
const tubeSnap = () => {
  const s = tubesAt(clock.get().t);
  return `${Math.round(s.serum * 60)}|${Math.round(s.tcells * 60)}`;
};
const illSnap = () => Math.round(resultAt(clock.get().t).ill * 4);
const DULL = new THREE.Color("#a59d93");

/** a mouse: breathing; B, ill: its coat dull, hunched, trembling, red lesions */
function Mouse({ id }: { id: MouseId }) {
  const g = useRef<THREE.Group>(null);
  const ill = useSyncExternalStore(clock.subscribe, illSnap, () => 0) / 4;
  const k = id === "B" ? ill : 0;
  const coat = `#${new THREE.Color(MOUSE_COLOR).lerp(DULL, k).getHexString()}`;
  useFrame(() => {
    const o = g.current;
    if (!o) return;
    const t = clock.get().t;
    const s = id === "B" ? resultAt(t).ill : 0;
    const tremble = s * Math.sin(t * 40 + 1) * 0.04;
    o.position.set(MOUSE_AT[id][0], MOUSE_AT[id][1] - 0.15 * s, MOUSE_AT[id][2]);
    o.rotation.set(tremble, -Math.PI / 2 + 0.35, 0.1 * s + tremble);
    const breathe = 1 + 0.025 * Math.sin(t * (4 + MICE.indexOf(id)));
    o.scale.set(MOUSE_K, MOUSE_K * breathe * (1 - 0.06 * s), MOUSE_K);
  });
  return (
    <Pick id={`mouse${id}`}>
      <group ref={g} position={MOUSE_AT[id]} scale={MOUSE_K}>
        <Rodent color={coat} />
        {k > 0.2 &&
          LESIONS.map((p, i) => (
            <mesh key={i} position={p} scale={0.16 + 0.12 * k}>
              <sphereGeometry args={[1, 12, 8]} />
              <meshStandardMaterial color="#b3121f" emissive="#ff2d2d" emissiveIntensity={0.5 * k} roughness={0.6} />
            </mesh>
          ))}
      </group>
    </Pick>
  );
}
/** where B's lesions show on its fur */
const LESIONS: Vec3[] = [
  [-0.6, 1.35, 0.7],
  [0.4, 1.1, -0.9],
  [-1.2, 0.8, -0.6],
  [0.9, 0.9, 0.85],
  [-0.2, 1.5, -0.2],
];

function TheSyringe() {
  const g = useRef<THREE.Group>(null);
  const [fill, color] = useSyncExternalStore(clock.subscribe, shotSnap, () => `0|${BCG_COLOR}`).split("|");
  useFrame(() => {
    const o = g.current;
    if (!o) return;
    const s = syringeAt(clock.get().t, TIP, DIR);
    o.visible = s.on > 0.02;
    o.position.copy(TIP);
    o.quaternion.setFromUnitVectors(Yv, DIR);
    o.scale.setScalar(Math.max(1e-3, s.on * 0.72));
  });
  return (
    <Pick id="syringe">
      <group ref={g} visible={false}>
        <Syringe fill={Number(fill) / 20} color={color} />
      </group>
    </Pick>
  );
}

/** a soft green glow round a protected mouse (A once immunised; C after the bacillus) */
function Shield({ id }: { id: MouseId }) {
  const m = useRef<THREE.Mesh>(null);
  const mat = useMemo(() => glowMaterial({ color: "#7dff9a", power: 1.6, strength: 0.75, base: 0.05 }), []);
  useFrame(() => {
    const o = m.current;
    if (!o) return;
    const t = clock.get().t;
    const k = id === "A" ? immuneAt(t).shield : resultAt(t).healthy;
    o.visible = k > 0.01;
    o.scale.set(2.9 * (0.85 + 0.15 * k), 2.3 * (0.85 + 0.15 * k), 3.3 * (0.85 + 0.15 * k));
  });
  return (
    <mesh ref={m} position={[MOUSE_AT[id][0], MOUSE_AT[id][1] + 0.1, MOUSE_AT[id][2] - 0.2]} material={mat} visible={false}>
      <sphereGeometry args={[1, 32, 20]} />
    </mesh>
  );
}

const W: Record<string, Tx> = {
  day: { en: "Day", fr: "Jour", ar: "اليوم" },
  immune: { en: "A is immunised", fr: "A est immunisée", ar: "الفأر A ممنع" },
  sick: { en: "Tuberculosis", fr: "Tuberculose", ar: "السل" },
  well: { en: "Healthy: protected", fr: "En bonne santé : protégée", ar: "سليم: محمي" },
  end: { en: "The protection is carried by the T lymphocytes, not the serum: a cell-mediated immunity", fr: "La protection est transmise par les lymphocytes T, pas par le sérum : une immunité à médiation cellulaire", ar: "تنقل الحماية اللمفاويات T وليس المصل: مناعة ذات وساطة خلوية" },
  bcg: { en: "BCG", fr: "BCG", ar: "BCG" },
  bcg2: { en: "(weakened bacillus)", fr: "(bacille atténué)", ar: "(عصية مضعفة)" },
  koch: { en: "Tuberculosis bacillus", fr: "Bacille tuberculeux", ar: "عصية السل" },
  koch2: { en: "(virulent)", fr: "(virulent)", ar: "(ممرضة)" },
  serum: { en: "Serum of A", fr: "Sérum de A", ar: "مصل A" },
  tcells: { en: "T lymphocytes of A", fr: "Lymphocytes T de A", ar: "لمفاويات T من A" },
};

export function BenchScene() {
  const lang = useLang();
  const day = useSyncExternalStore(clock.subscribe, daySnap, () => 0);
  const [serum60, t60] = useSyncExternalStore(clock.subscribe, tubeSnap, () => "0|0").split("|").map(Number);
  const res = useSyncExternalStore(clock.subscribe, illSnap, () => 0);
  return (
    <group>
      <mesh position={[0, -0.3, -1]}>
        <boxGeometry args={[40, 0.6, 16]} />
        <meshStandardMaterial color="#1d1d24" roughness={0.85} />
      </mesh>
      {MICE.map((m) => (
        <group key={m}>
          <mesh position={[MOUSE_AT[m][0], 0.05, MOUSE_AT[m][2] + 0.4]}>
            <boxGeometry args={[8.6, 0.1, 6.6]} />
            <meshStandardMaterial color="#2e3440" roughness={0.9} />
          </mesh>
          <Mouse id={m} />
          <Word at={[MOUSE_AT[m][0], 0.75, MOUSE_AT[m][2] + 3.6]} text={m} color="#f5f5f7" h={1.1} />
          <Label id={`mouse${m}`} at={[MOUSE_AT[m][0] + 1.6, MOUSE_AT[m][1] + 3.1, MOUSE_AT[m][2] - 0.6]} />
        </group>
      ))}
      <Pick id="bcg">
        <group position={VIAL_AT.bcg}>
          <Vial color={BCG_COLOR} cap="#1c1c1e" />
        </group>
      </Pick>
      <Pick id="koch">
        <group position={VIAL_AT.koch}>
          <Vial color={KOCH_COLOR} cap="#8a0c18" />
        </group>
      </Pick>
      <Pick id="serum">
        <group position={TUBE_AT.serum}>
          <TestTube level={serum60 / 60} color={SERUM_COLOR} />
        </group>
      </Pick>
      <Pick id="tcells">
        <group position={TUBE_AT.tcells}>
          <TestTube level={t60 / 60} color={TCELLS_COLOR} />
        </group>
      </Pick>
      <Word at={[VIAL_AT.bcg[0], VIAL_H + 1.4, VIAL_AT.bcg[2]]} text={tx(W.bcg, lang)} color={BCG_COLOR} h={0.75} />
      <Word at={[VIAL_AT.bcg[0], VIAL_H + 0.85, VIAL_AT.bcg[2]]} text={tx(W.bcg2, lang)} color="#d1d1d6" h={0.42} />
      <Word at={[VIAL_AT.koch[0], VIAL_H + 1.4, VIAL_AT.koch[2]]} text={tx(W.koch, lang)} color="#ff8a80" h={0.62} />
      <Word at={[VIAL_AT.koch[0], VIAL_H + 0.85, VIAL_AT.koch[2]]} text={tx(W.koch2, lang)} color="#d1d1d6" h={0.42} />
      <Word at={[TUBE_AT.serum[0], 8.6, TUBE_AT.serum[2]]} text={tx(W.serum, lang)} color={SERUM_COLOR} h={0.5} />
      <Word at={[TUBE_AT.tcells[0], 8.6, TUBE_AT.tcells[2]]} text={tx(W.tcells, lang)} color={TCELLS_COLOR} h={0.5} />
      <TheSyringe />
      {res >= 3 && <Word at={[MOUSE_AT.B[0], 0.7, MOUSE_AT.B[2] + 5.4]} text={tx(W.sick, lang)} color="#ff6b62" h={0.7} />}
      {res >= 3 && <Word at={[MOUSE_AT.C[0], 0.7, MOUSE_AT.C[2] + 5.4]} text={tx(W.well, lang)} color="#7dff9a" h={0.7} />}
      {res >= 4 && <Word at={[-3.4, -0.6, 7.6]} text={tx(W.end, lang)} color="#ffd60a" h={0.85} />}
      <Shield id="A" />
      <Shield id="C" />
      {day > 0 && <Word at={[MOUSE_AT.A[0], 8.3, MOUSE_AT.A[2]]} text={`${tx(W.day, lang)} ${day}`} color="#ffffff" h={0.85} />}
      {day >= 15 && <Word at={[MOUSE_AT.A[0], 7.3, MOUSE_AT.A[2]]} text={tx(W.immune, lang)} color="#7dff9a" h={0.7} />}
    </group>
  );
}
