"use client";
// The humoral response — from one B cell (units: µm). In a lymph node, B lymphocytes each carry their own receptors
// (membrane antibodies), each fitting one antigen. The tetanus toxin binds only to the B cell whose receptors fit it:
// clonal selection. That cell multiplies into a clone of identical cells; some become plasma cells (rough reticulum,
// antibody factories), others memory cells. Then the antibody curves of a first and a second contact.

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, useSyncExternalStore } from "react";
import * as THREE from "three";
import { clock } from "../../core/clock";
import type { Tx, Vec3 } from "../../core/lesson";
import { rng } from "../../core/math";
import { tx, useLang } from "../../i18n";
import { textMaterial } from "../../view3d/inst";
import { Label } from "../../view3d/Label";
import { spreadOnSphere } from "../../view3d/geometry";
import { glowMaterial } from "../../view3d/materials";
import { Lit, Pick } from "../../view3d/Pick";
import { Lymphocyte } from "../immunity/cells";
import { RoughER } from "../proteins/parts";
import { CH_COLOR, VH_COLOR } from "../immunity/antibody";
import { blobGeometry } from "../../view3d/geometry";
import { TOXIN_COLOR, ToxinMolecule } from "./complex";
import { antigenAt, curvesAt, divisionsAt, plasmaAt, selectedAt, stepU } from "./timing";

function Word({ at, text, color, h }: { at: Vec3; text: string; color: string; h: number }) {
  const m = useMemo(() => textMaterial(text, color, 56), [text, color]);
  return <sprite position={at} material={m} scale={[h * (m.userData.aspect as number), h, 1]} renderOrder={6} />;
}

// ── the B cells in the lymph node ──
export const B_R = 3.4;
export const CENTRE: Vec3 = [0, -1, 0];
/** the other B cells: their places and the colour of their receptors' tips (other antigens) */
const OTHERS: { at: Vec3; tip: string }[] = [
  { at: [-13, 6, 0], tip: "#30d158" },
  { at: [0, 9.6, -1], tip: "#ffd60a" },
  { at: [13, 6, 0], tip: "#64d2ff" },
  { at: [-14, -7, 1], tip: "#ff9f0a" },
  { at: [14, -7, 1], tip: "#5e5ce6" },
  { at: [0, -12, 0], tip: "#a2845e" },
];
/** each toxin molecule: from the left, past another B cell (it does not fit), onto the selected one */
const PATHS = (() => {
  const r = rng(66);
  const spots = spreadOnSphere(24, B_R + 1.1, 4, 0.2).filter((p) => p[2] > -0.5 && p[0] < 2.5);
  return Array.from({ length: 12 }, (_, i) => {
    const o = OTHERS[i % OTHERS.length].at;
    const s = spots[i % spots.length];
    const start = new THREE.Vector3(-32, (r() - 0.5) * 24, (r() - 0.5) * 6);
    const past = new THREE.Vector3(o[0] + (r() - 0.5) * 3 + 4, o[1] + (r() - 0.5) * 3 - 3, o[2] + 4.5);
    const end = new THREE.Vector3(CENTRE[0] + s[0], CENTRE[1] + s[1], CENTRE[2] + s[2]);
    return new THREE.CatmullRomCurve3([start, past, end]);
  });
})();

// ── the clone: the selected cell divides three times (1 → 2 → 4 → 8) ──
const SLOTS: Vec3[] = [-10.6, -3.55, 3.55, 10.6].flatMap((x): Vec3[] => [
  [CENTRE[0] + x, CENTRE[1] + 3.7, 0.5],
  [CENTRE[0] + x, CENTRE[1] - 4.3, 0.5],
]);
/** slot j's place after g divisions: the middle of the slots that will come from that cell */
function placeAt(j: number, g: number, out: THREE.Vector3) {
  const span = 2 ** (3 - g);
  const first = Math.floor(j / span) * span;
  out.set(0, 0, 0);
  for (let k = first; k < first + span; k++) out.add(new THREE.Vector3(...SLOTS[k]));
  if (g === 0) return out.set(...CENTRE);
  return out.multiplyScalar(1 / span);
}
const PA = new THREE.Vector3();
const PB = new THREE.Vector3();

function Daughter({ j }: { j: number }) {
  const g = useRef<THREE.Group>(null);
  useFrame(() => {
    const o = g.current;
    if (!o) return;
    const t = clock.get().t;
    const on = stepU("clone", t) >= 0;
    const d = divisionsAt(t);
    const lo = Math.floor(d);
    const f = d - lo;
    const next = Math.min(3, f > 0.001 ? lo + 1 : lo);
    // shown once the division that makes it has begun (it starts on its parent, then moves apart)
    o.visible = on && j % 2 ** (3 - next) === 0;
    placeAt(j, lo, PA);
    placeAt(j, Math.min(3, lo + 1), PB);
    o.position.lerpVectors(PA, PB, lo >= 3 ? 0 : f);
  });
  return (
    <group ref={g} visible={false}>
      <Lymphocyte kind="B" at={[0, 0, 0]} r={B_R} seed={3 + j} pick="clone" receptorPick="bcr" tip={TOXIN_COLOR} receptorK={1.9} />
    </group>
  );
}

function Antigen({ i }: { i: number }) {
  const g = useRef<THREE.Group>(null);
  useFrame(() => {
    const o = g.current;
    if (!o) return;
    const t = clock.get().t;
    const k = antigenAt(i, t);
    o.visible = k > 0.001 && stepU("clone", t) < 0.4;
    PATHS[i].getPoint(k, o.position);
    o.rotation.set(t * 0.6 * (1 - k) + i, t * 0.5 * (1 - k) + i * 2, 0);
  });
  return (
    <group ref={g} visible={false}>
      <group scale={0.42}>
        <ToxinMolecule />
      </group>
      {i === 2 && <Label id="toxinmol" at={[0, 1.2, 0]} />}
    </group>
  );
}

const W: Record<string, Tx> = {
  many: { en: "Each B cell has its own receptors: each fits one antigen", fr: "Chaque lymphocyte B a ses propres récepteurs : chacun correspond à un antigène", ar: "لكل لمفاوية B مستقبلاتها: كل منها يوافق مولد ضد واحدا" },
  clone: { en: "It multiplies: 1 → 2 → 4 → 8 identical B cells (a clone)", fr: "Il se multiplie : 1 → 2 → 4 → 8 lymphocytes B identiques (un clone)", ar: "تتكاثر: 1 → 2 → 4 → 8 لمفاويات B متماثلة (لمة)" },
  chosen: { en: "Selected: the B cell whose receptors fit the tetanus toxin", fr: "Sélectionné : le lymphocyte B dont les récepteurs correspondent à la toxine tétanique", ar: "انتقاء: اللمفاوية B التي توافق مستقبلاتها الذيفان الكزازي" },
};
const chosenSnap = () => {
  const t = clock.get().t;
  return stepU("clone", t) >= 0 ? 2 : selectedAt(t) > 0.5 ? 1 : 0;
};

export function LymphNodeScene() {
  const lang = useLang();
  const stage = useSyncExternalStore(clock.subscribe, chosenSnap, () => 2);
  const chosen = stage === 1;
  const node = useMemo(() => glowMaterial({ color: "#9fe8c0", power: 2.6, strength: 0.45, base: 0.012 }), []);
  const sel = useRef<THREE.Group>(null);
  const others = useRef<THREE.Group>(null);
  useFrame(() => {
    const t = clock.get().t;
    const k = selectedAt(t);
    const cloning = stepU("clone", t) >= 0;
    if (sel.current) {
      sel.current.visible = !cloning;
      sel.current.scale.setScalar(1 + 0.12 * k);
    }
    // the others make room for the clone
    const room = cloning ? Math.min(1, divisionsAt(t) / 2) : 0;
    if (others.current) others.current.children.forEach((c, i) => {
      const a = OTHERS[i].at;
      c.position.set(a[0] * (1 + 0.32 * room), a[1] * (1 + 0.25 * room), a[2]);
      c.scale.setScalar(1 - 0.28 * room);
    });
  });
  return (
    <group>
      <Pick id="lymphnode" rim={0.4}>
        <mesh scale={[34, 21, 12]} material={node}>
          <sphereGeometry args={[1, 48, 32]} />
        </mesh>
      </Pick>
      <group ref={others}>
        {OTHERS.map((o, i) => (
          <group key={i} position={o.at}>
            <Lymphocyte kind="B" at={[0, 0, 0]} r={B_R} seed={30 + i} pick="bcell" receptorPick="bcr" tip={o.tip} receptorK={1.9} />
          </group>
        ))}
      </group>
      <Pick id="clone">
        {SLOTS.map((_, j) => (
          <Daughter key={j} j={j} />
        ))}
      </Pick>
      <Lit id="bcell" k={() => selectedAt(clock.get().t)}>
        <group ref={sel} position={CENTRE}>
          <Lymphocyte kind="B" at={[0, 0, 0]} r={B_R} seed={3} pick="bcell" receptorPick="bcr" tip={TOXIN_COLOR} receptorK={1.9} />
        </group>
      </Lit>
      <Pick id="toxinmol">
        {PATHS.map((_, i) => (
          <Antigen key={i} i={i} />
        ))}
      </Pick>
      <Word at={[0, -18, 2]} text={tx(stage === 2 ? W.clone : chosen ? W.chosen : W.many, lang)} color={stage > 0 ? "#ffd60a" : "#e5e5ea"} h={1.4} />
      {stage === 2 && <Label id="clone" at={[SLOTS[6][0], SLOTS[6][1] + B_R + 1, 1]} />}
      <Label id="bcell" at={[OTHERS[0].at[0], OTHERS[0].at[1] + B_R + 1, 0]} />
      <Label id="bcr" at={[OTHERS[2].at[0] + B_R, OTHERS[2].at[1] + 1.5, 1]} />
      <Label id="lymphnode" at={[-26, 13, 0]} />
    </group>
  );
}

// ── a plasma cell and a memory cell (µm) ──
const PLASMA: Vec3 = [4, 0, 0];
const PLASMA_R = 8;
const MEMORY: Vec3 = [-17, -1, 0];
/** a small antibody: a Y */
function SmallY() {
  return (
    <group scale={0.8}>
      <mesh position={[0, -0.55, 0]}>
        <capsuleGeometry args={[0.14, 0.8, 4, 8]} />
        <meshStandardMaterial color={CH_COLOR} emissive={CH_COLOR} emissiveIntensity={0.4} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.32, 0.38, 0]} rotation={[0, 0, -s * 0.7]}>
          <capsuleGeometry args={[0.14, 0.7, 4, 8]} />
          <meshStandardMaterial color={VH_COLOR} emissive={VH_COLOR} emissiveIntensity={0.4} />
        </mesh>
      ))}
    </group>
  );
}
/** the antibodies released: each from a point of the right side of the cell, outward, again and again */
const RELEASE = (() => {
  const r = rng(48);
  return Array.from({ length: 26 }, () => {
    const a = (r() - 0.5) * 2.2;
    const b = (r() - 0.5) * 1.4;
    const d = new THREE.Vector3(Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b), Math.sin(b)).normalize();
    return { d, ph: r(), spin: r() * 6 };
  });
})();
function Released({ i }: { i: number }) {
  const g = useRef<THREE.Group>(null);
  const a = RELEASE[i];
  useFrame(() => {
    const o = g.current;
    if (!o) return;
    const t = clock.get().t;
    const s = plasmaAt(t);
    const k = (s.release * 0.33 + a.ph) % 1;
    o.visible = s.release > 0.01;
    o.position.set(PLASMA[0] + a.d.x * (PLASMA_R + 13 * k), PLASMA[1] + a.d.y * (PLASMA_R + 13 * k), PLASMA[2] + a.d.z * (PLASMA_R + 13 * k));
    o.rotation.set(t + a.spin, t * 0.7 + a.spin, 0);
    o.scale.setScalar(Math.min(1, k * 6));
  });
  return (
    <group ref={g} visible={false}>
      <SmallY />
      {i === 3 && <Label id="antibody" at={[0, 1.2, 0]} />}
    </group>
  );
}

/** the plasma cell's chromatin: clumps near the nuclear envelope (a cartwheel) */
const CHROMATIN: Vec3[] = spreadOnSphere(14, 2.75, 12, 0.3).filter((p) => p[2] > -0.6);

function PlasmaCell() {
  const g = useRef<THREE.Group>(null);
  const body = useMemo(() => blobGeometry(PLASMA_R, 0.35, 21, 5), []);
  const rim = useMemo(() => glowMaterial({ color: "#c7f0ff", power: 2.2, strength: 0.85, base: 0.03 }), []);
  useFrame(() => {
    const k = plasmaAt(clock.get().t).grow;
    if (g.current) {
      g.current.visible = k > 0.02;
      g.current.scale.setScalar(0.42 + 0.58 * k);
    }
  });
  return (
    <group ref={g} position={PLASMA}>
      <Pick id="plasmacell" rim={0.5}>
        <mesh geometry={body}>
          <meshStandardMaterial color="#d8f2ff" transparent opacity={0.12} depthWrite={false} roughness={0.3} />
        </mesh>
        <mesh geometry={body} material={rim} scale={1.005} />
        {/* the nucleus, pushed to one side, its chromatin in clumps */}
        <mesh position={[-4.4, 0.4, 0]} scale={2.9}>
          <sphereGeometry args={[1, 28, 20]} />
          <meshStandardMaterial color="#5b5bd6" emissive="#5b5bd6" emissiveIntensity={0.3} roughness={0.5} />
        </mesh>
        {CHROMATIN.map((p, i) => (
          <mesh key={i} position={[-4.4 + p[0], 0.4 + p[1], p[2]]} scale={0.42}>
            <sphereGeometry args={[1, 12, 8]} />
            <meshStandardMaterial color="#2e2a8a" emissive="#2e2a8a" emissiveIntensity={0.3} />
          </mesh>
        ))}
      </Pick>
      <Pick id="rer">
        <RoughER center={[-1.6, 0, 0]} radii={[3.9, 4.7, 5.5, 6.3, 7.0]} theta={[0.55, 2.6]} phi={[-1.35, 1.35]} ribos={80} riboScale={0.14} seed={5} />
      </Pick>
    </group>
  );
}

const P_W: Record<string, Tx> = {
  plasma: { en: "Plasma cell: its rough reticulum makes antibodies, released into the blood", fr: "Plasmocyte : son réticulum granuleux fabrique des anticorps, libérés dans le sang", ar: "خلية بلازمية: شبكتها الهيولية المحببة تصنع أجساما مضادة تُطرح في الدم" },
  memory: { en: "Memory cell: it stays, ready for a second contact", fr: "Cellule mémoire : elle reste, prête pour un second contact", ar: "خلية ذاكرة: تبقى جاهزة لتماس ثان" },
};
const growSnap = () => plasmaAt(clock.get().t).grow > 0.6;

export function PlasmaScene() {
  const lang = useLang();
  const grown = useSyncExternalStore(clock.subscribe, growSnap, () => true);
  const b = useRef<THREE.Group>(null);
  useFrame(() => {
    const k = plasmaAt(clock.get().t).grow;
    if (b.current) {
      b.current.visible = k < 0.6;
      b.current.scale.setScalar(1 + 0.6 * k);
    }
  });
  return (
    <group>
      <group ref={b} position={PLASMA}>
        <Lymphocyte kind="B" at={[0, 0, 0]} r={B_R} seed={7} pick="bcell" receptorPick="bcr" tip={TOXIN_COLOR} receptorK={1.9} />
      </group>
      <PlasmaCell />
      <Pick id="antibody">
        {RELEASE.map((_, i) => (
          <Released key={i} i={i} />
        ))}
      </Pick>
      <group position={MEMORY}>
        <Lymphocyte kind="B" at={[0, 0, 0]} r={B_R} seed={9} pick="memorycell" receptorPick="bcr" tip={TOXIN_COLOR} receptorK={1.9} />
      </group>
      {grown && <Word at={[PLASMA[0] + 2, -13, 2]} text={tx(P_W.plasma, lang)} color="#c7f0ff" h={1.15} />}
      <Word at={[MEMORY[0], -7.5, 2]} text={tx(P_W.memory, lang)} color="#ffd60a" h={1.0} />
      <Label id="memorycell" at={[MEMORY[0], MEMORY[1] + B_R + 1.2, 0]} />
      {grown && <Label id="plasmacell" at={[PLASMA[0] - 4, PLASMA[1] + PLASMA_R + 1, 0]} />}
      {grown && <Label id="rer" at={[PLASMA[0] + 4.6, PLASMA[1] + 3.2, 3]} />}
    </group>
  );
}
// ── the two responses: antibodies in the blood against time (a graph in the scene) ──
const DAYS = 60;
const GX0 = -18;
const GX1 = 20;
const GY0 = -8;
const GY1 = 9;
const AMAX = 6.6;
const dayX = (d: number) => GX0 + ((GX1 - GX0) * d) / DAYS;
const amtY = (a: number) => GY0 + ((GY1 - GY0) * a) / AMAX;
const smoothstep = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
/** antibodies in the blood on day d: a first contact on day 0 (slow, weak), a second on day 30 (fast, strong, lasting) */
export function antibodyLevel(d: number): number {
  const p = d < 5 ? 0 : d < 12 ? smoothstep((d - 5) / 7) : Math.exp(-(d - 12) / 8);
  const s = d < 31.5 ? 0 : d < 36.5 ? 6 * smoothstep((d - 31.5) / 5) : 6 * Math.exp(-(d - 36.5) / 45);
  return p + s;
}
let curve: THREE.TubeGeometry | null = null;
function curveGeometry() {
  if (curve) return curve;
  const pts: THREE.Vector3[] = [];
  for (let d = 0; d <= DAYS; d += 0.25) pts.push(new THREE.Vector3(dayX(d), amtY(antibodyLevel(d)), 0));
  curve = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 480, 0.16, 8, false);
  return curve;
}
const CURVE_COLOR = "#64d2ff";

function Axes() {
  const lines = useMemo(() => {
    const seg: THREE.Vector3[] = [new THREE.Vector3(GX0, GY0, 0), new THREE.Vector3(GX1 + 1, GY0, 0), new THREE.Vector3(GX0, GY0, 0), new THREE.Vector3(GX0, GY1 + 1, 0)];
    for (let d = 10; d <= DAYS; d += 10) seg.push(new THREE.Vector3(dayX(d), GY0, 0), new THREE.Vector3(dayX(d), GY0 - 0.5, 0));
    const grid: THREE.Vector3[] = [];
    for (let d = 10; d <= DAYS; d += 10) grid.push(new THREE.Vector3(dayX(d), GY0, -0.1), new THREE.Vector3(dayX(d), GY1, -0.1));
    return { axes: new THREE.BufferGeometry().setFromPoints(seg), grid: new THREE.BufferGeometry().setFromPoints(grid) };
  }, []);
  return (
    <>
      <lineSegments geometry={lines.grid}>
        <lineBasicMaterial color="#2c2c34" />
      </lineSegments>
      <lineSegments geometry={lines.axes}>
        <lineBasicMaterial color="#aeaeb2" />
      </lineSegments>
    </>
  );
}

const R_W: Record<string, Tx> = {
  y: { en: "Antibodies in the blood", fr: "Anticorps dans le sang", ar: "الأجسام المضادة في الدم" },
  x: { en: "Time (days)", fr: "Temps (jours)", ar: "الزمن (أيام)" },
  first: { en: "1st contact", fr: "1er contact", ar: "التماس الأول" },
  second: { en: "2nd contact (same antigen)", fr: "2e contact (même antigène)", ar: "التماس الثاني (نفس مولد الضد)" },
  primary: { en: "Primary response: slow, weak", fr: "Réponse primaire : lente, faible", ar: "الاستجابة الأولية: بطيئة وضعيفة" },
  secondary: { en: "Secondary response: fast, strong, lasting", fr: "Réponse secondaire : rapide, forte, durable", ar: "الاستجابة الثانوية: سريعة وقوية ودائمة" },
  why: { en: "The memory cells answer at once: immunological memory", fr: "Les cellules mémoire répondent aussitôt : la mémoire immunitaire", ar: "تستجيب خلايا الذاكرة فورا: الذاكرة المناعية" },
};
const daySnap = () => Math.floor(curvesAt(clock.get().t) * DAYS);
const curveMat = new THREE.MeshStandardMaterial({ color: CURVE_COLOR, emissive: CURVE_COLOR, emissiveIntensity: 0.6, roughness: 0.4 });

export function ResponseScene() {
  const lang = useLang();
  const day = useSyncExternalStore(clock.subscribe, daySnap, () => DAYS);
  const dot = useRef<THREE.Mesh>(null);
  useFrame(() => {
    const k = curvesAt(clock.get().t);
    const g = curveGeometry();
    g.setDrawRange(0, k >= 1 ? Infinity : Math.floor((g.index!.count * k) / 6) * 6);
    const d = k * DAYS;
    if (dot.current) {
      dot.current.visible = k > 0.002 && k < 0.999;
      dot.current.position.set(dayX(d), amtY(antibodyLevel(d)), 0);
    }
  });
  return (
    <group>
      <Axes />
      <Pick id="antibodycurve">
        <mesh geometry={curveGeometry()} material={curveMat} />
      </Pick>
      <mesh ref={dot} scale={0.45}>
        <sphereGeometry args={[1, 16, 12]} />
        <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={1} />
      </mesh>
      {[0, 10, 20, 30, 40, 50, 60].map((d) => (
        <Word key={d} at={[dayX(d), GY0 - 1.4, 0]} text={String(d)} color="#8e8e93" h={0.75} />
      ))}
      <Word at={[GX0 + 2.2, GY1 + 2.2, 0]} text={tx(R_W.y, lang)} color="#d1d1d6" h={0.9} />
      <Word at={[GX1 - 2, GY0 - 3, 0]} text={tx(R_W.x, lang)} color="#d1d1d6" h={0.85} />
      {/* the two contacts with the antigen */}
      <mesh position={[dayX(0), GY0 + 0.9, 0.2]} rotation={[0, 0, Math.PI]}>
        <coneGeometry args={[0.5, 1.4, 16]} />
        <meshStandardMaterial color={TOXIN_COLOR} emissive={TOXIN_COLOR} emissiveIntensity={0.5} />
      </mesh>
      <Word at={[dayX(0) + 2.6, GY0 + 2.6, 0]} text={tx(R_W.first, lang)} color={TOXIN_COLOR} h={0.8} />
      {day >= 30 && (
        <>
          <mesh position={[dayX(30), GY0 + 0.9, 0.2]} rotation={[0, 0, Math.PI]}>
            <coneGeometry args={[0.5, 1.4, 16]} />
            <meshStandardMaterial color={TOXIN_COLOR} emissive={TOXIN_COLOR} emissiveIntensity={0.5} />
          </mesh>
          <Word at={[dayX(30) - 5.6, GY0 + 2.6, 0]} text={tx(R_W.second, lang)} color={TOXIN_COLOR} h={0.8} />
        </>
      )}
      {day >= 14 && <Word at={[dayX(12), amtY(1) + 1.6, 0]} text={tx(R_W.primary, lang)} color="#e5e5ea" h={0.85} />}
      {day >= 40 && <Word at={[dayX(42), amtY(6) + 1.4, 0]} text={tx(R_W.secondary, lang)} color="#ffd60a" h={0.9} />}
      {day >= DAYS && <Word at={[1, GY0 - 5, 0]} text={tx(R_W.why, lang)} color="#ffd60a" h={1.05} />}
      <Label id="antibodycurve" at={[dayX(50), amtY(antibodyLevel(50)), 0]} visible={day >= 52} />
    </group>
  );
}
