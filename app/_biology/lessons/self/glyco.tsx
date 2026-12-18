"use client";
// Self and non-self — destroying the membrane glycoproteins (the program's experiment). Lymphocytes are taken from a
// mouse (units: cm) into two tubes; glycosidase is added to one: it cuts the sugar chains off the membrane's
// glycoproteins (units: nm). Both are put back into the same mouse: its macrophages leave the untreated lymphocytes
// alone and engulf the treated ones (units: µm) — without their glycoproteins they are no longer recognised as self.

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, useSyncExternalStore } from "react";
import * as THREE from "three";
import { clock } from "../../core/clock";
import type { Tx, Vec3 } from "../../core/lesson";
import { ramp } from "../../core/math";
import { tx, useLang } from "../../i18n";
import { textMaterial } from "../../view3d/inst";
import { Label } from "../../view3d/Label";
import { Pick } from "../../view3d/Pick";
import { MOUSE_COLOR, Rodent } from "../dna/mouse";
import { Dropper } from "./labelling";
import { CHAIN_BASES, MembraneModel } from "./membrane";
import { Macrophage } from "../immunity/cells";
import { blobGeometry, spreadOnSphere } from "../../view3d/geometry";
import { glowMaterial } from "../../view3d/materials";
import { SUGAR_COLOR } from "./membraneArt";
import { lumpGeometry } from "./membraneArt";
import { enzymeAt, stepU } from "./timing";
import { dotTexture } from "../../view3d/materials";

export const GLASS_COLOR = "#dbeeff";
export const ENZYME_COLOR = "#ff6fb4";
export const CELLS_COLOR = "#f3dfe2";
export const PAD_COLOR = "#2e3440";

const W: Record<string, Tx> = {
  untreated: { en: "Untreated", fr: "Non traités", ar: "دون معالجة" },
  treated: { en: "+ glycosidase", fr: "+ glycosidase", ar: "+ غليكوزيداز" },
  enzyme: { en: "Glycosidase", fr: "Glycosidase", ar: "غليكوزيداز" },
  enzyme2: { en: "(cuts sugar chains)", fr: "(coupe les chaînes de sucres)", ar: "(يقطع السلاسل السكرية)" },
};

function Word({ at, text, color, h, stroke = true }: { at: Vec3; text: string; color: string; h: number; stroke?: boolean }) {
  const m = useMemo(() => textMaterial(text, color, 56, stroke), [text, color, stroke]);
  return <sprite position={at} material={m} scale={[h * (m.userData.aspect as number), h, 1]} renderOrder={6} />;
}

// ── the bench (cm) ──
export const MOUSE_AT: Vec3 = [-9, 1.45, 1];
const MOUSE_K = 1.1;
export const RACK: Vec3 = [2, 0, 0];
export const TUBE_A: Vec3 = [RACK[0] - 1.4, 0.35, RACK[2]];
export const TUBE_B: Vec3 = [RACK[0] + 1.4, 0.35, RACK[2]];
export const TUBE_H = 7;
const TUBE_R = 0.62;
export const VIAL_AT: Vec3 = [8.2, 0, -1.4];
const VIAL_H = 3.6;

/** a test tube standing at p: glass, round at the bottom, its liquid up to `level` (0 … 1) of its height */
export function TestTube({ level, color, glow = 0 }: { level: number; color: string; glow?: number }) {
  const h = TUBE_H * level;
  return (
    <group>
      <mesh position={[0, TUBE_H / 2 + TUBE_R, 0]}>
        <cylinderGeometry args={[TUBE_R, TUBE_R, TUBE_H, 28, 1, true]} />
        <meshPhysicalMaterial color={GLASS_COLOR} roughness={0.05} transparent opacity={0.32} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <mesh position={[0, TUBE_R, 0]}>
        <sphereGeometry args={[TUBE_R, 28, 14, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
        <meshPhysicalMaterial color={GLASS_COLOR} roughness={0.05} transparent opacity={0.32} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      {/* the rim */}
      <mesh position={[0, TUBE_H + TUBE_R, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[TUBE_R, 0.05, 8, 28]} />
        <meshPhysicalMaterial color={GLASS_COLOR} roughness={0.05} transparent opacity={0.6} />
      </mesh>
      {level > 0.005 && (
        <>
          <mesh position={[0, TUBE_R, 0]}>
            <sphereGeometry args={[TUBE_R - 0.05, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
            <meshStandardMaterial color={color} roughness={0.3} transparent opacity={0.85} emissive={color} emissiveIntensity={0.15 + glow} />
          </mesh>
          <mesh position={[0, TUBE_R + h / 2, 0]}>
            <cylinderGeometry args={[TUBE_R - 0.05, TUBE_R - 0.05, h, 24]} />
            <meshStandardMaterial color={color} roughness={0.3} transparent opacity={0.85} emissive={color} emissiveIntensity={0.15 + glow} />
          </mesh>
        </>
      )}
    </group>
  );
}

/** the glycosidase: a glass vial of purple liquid, its black cap */
export function EnzymeVial() {
  return (
    <group>
      <mesh position={[0, VIAL_H / 2, 0]}>
        <cylinderGeometry args={[0.95, 0.95, VIAL_H, 32, 1, true]} />
        <meshPhysicalMaterial color={GLASS_COLOR} roughness={0.05} transparent opacity={0.32} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <mesh position={[0, 1.15, 0]}>
        <cylinderGeometry args={[0.88, 0.88, 2.2, 32]} />
        <meshStandardMaterial color={ENZYME_COLOR} roughness={0.3} transparent opacity={0.85} emissive={ENZYME_COLOR} emissiveIntensity={0.35} />
      </mesh>
      <mesh position={[2.1, 0.3, 0.7]}>
        <cylinderGeometry args={[0.98, 0.98, 0.6, 32]} />
        <meshStandardMaterial color="#1c1c1e" roughness={0.6} />
      </mesh>
    </group>
  );
}

function Rack() {
  return (
    <group position={RACK}>
      <mesh position={[0, 1.1, 0]}>
        <boxGeometry args={[6.4, 0.25, 2.2]} />
        <meshStandardMaterial color="#e5e5ea" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.12, 0]}>
        <boxGeometry args={[6.4, 0.25, 2.2]} />
        <meshStandardMaterial color="#e5e5ea" roughness={0.5} />
      </mesh>
      {[-3.05, 3.05].map((x) => (
        <mesh key={x} position={[x, 0.62, 0]}>
          <boxGeometry args={[0.25, 1.2, 2.2]} />
          <meshStandardMaterial color="#d1d1d6" roughness={0.5} />
        </mesh>
      ))}
    </group>
  );
}

// ── the choreography ──
export type Key = [number, Vec3, Vec3];
const UP: Vec3 = [0, 1, 0];
const HOME: Vec3 = [-3, 6, 4.2];
/** on the mouse's flank, facing the viewer; the syringe slanting up and out */
const FLANK: Vec3 = [MOUSE_AT[0] - 0.5, MOUSE_AT[1] + 1.15, MOUSE_AT[2] + 1.05];
const FLANK_DIR: Vec3 = [0.5, 0.78, 0.36];
const mouthOf = (p: Vec3, deep = 0): Vec3 => [p[0], lerpN(TUBE_H * 0.62, TUBE_R + 0.35, deep), p[2]];
const lerpN = (a: number, b: number, k: number) => a + (b - a) * k;
const TAKE: Key[] = [
  [0.4, HOME, UP],
  [1.6, FLANK, FLANK_DIR],
  [3.0, FLANK, FLANK_DIR],
  [4.2, mouthOf(TUBE_A), UP],
  [5.3, mouthOf(TUBE_A), UP],
  [6.0, mouthOf(TUBE_B), UP],
  [7.1, mouthOf(TUBE_B), UP],
  [8.0, HOME, UP],
];
const BACK: Key[] = [
  [0.2, HOME, UP],
  [1.0, mouthOf(TUBE_A, 1), UP],
  [2.0, mouthOf(TUBE_A, 1), UP],
  [3.2, FLANK, FLANK_DIR],
  [4.0, FLANK, FLANK_DIR],
  [5.0, mouthOf(TUBE_B, 1), UP],
  [5.8, mouthOf(TUBE_B, 1), UP],
  [6.9, FLANK, FLANK_DIR],
  [7.5, FLANK, FLANK_DIR],
  [8.0, HOME, UP],
];
const KA = new THREE.Vector3();
const KB = new THREE.Vector3();
/** where along its keys the syringe is at u: its tip and its direction (tip → plunger) */
export function along(keys: Key[], u: number, tip: THREE.Vector3, dir: THREE.Vector3) {
  if (u <= keys[0][0]) {
    tip.set(...keys[0][1]);
    dir.set(...keys[0][2]);
    return;
  }
  for (let i = 1; i < keys.length; i++) {
    if (u <= keys[i][0]) {
      const k = ramp(u, keys[i - 1][0], keys[i][0]);
      tip.lerpVectors(KA.set(...keys[i - 1][1]), KB.set(...keys[i][1]), k);
      dir.lerpVectors(KA.set(...keys[i - 1][2]), KB.set(...keys[i][2]), k).normalize();
      return;
    }
  }
  const last = keys[keys.length - 1];
  tip.set(...last[1]);
  dir.set(...last[2]);
}
export interface Lab {
  /** the syringe: shown (0 … 1), how full (0 … 1), its liquid treated or not */
  on: number;
  fill: number;
  treatedLiquid: boolean;
  levelA: number;
  levelB: number;
  /** how much of the enzyme is in tube B (0 … 1) */
  tint: number;
}
/** the bench at time t (the syringe's place written to tip and dir) */
export function labAt(t: number, tip: THREE.Vector3, dir: THREE.Vector3): Lab {
  const a = stepU("takecells", t);
  const b = stepU("reinject", t);
  if (b >= 0) {
    along(BACK, b, tip, dir);
    const fill = b < 3.2 ? 0.5 * ramp(b, 1.0, 2.0) : b < 5.0 ? 0.5 * (1 - ramp(b, 3.2, 4.0)) : b < 6.9 ? 0.5 * ramp(b, 5.0, 5.8) : 0.5 * (1 - ramp(b, 6.9, 7.5));
    return { on: ramp(b, 0, 0.3) * (1 - ramp(b, 7.7, 8)), fill, treatedLiquid: b >= 4.4, levelA: 0.3 * (1 - ramp(b, 1.0, 2.0)), levelB: 0.33 * (1 - ramp(b, 5.0, 5.8)), tint: 1 };
  }
  if (a < 0) {
    along(TAKE, 0, tip, dir);
    return { on: 0, fill: 0, treatedLiquid: false, levelA: 0, levelB: 0, tint: 0 };
  }
  along(TAKE, a, tip, dir);
  const fill = a < 4.2 ? ramp(a, 1.6, 3.0) : a < 6.0 ? 1 - 0.5 * ramp(a, 4.2, 5.3) : 0.5 * (1 - ramp(a, 6.0, 7.1));
  return { on: ramp(a, 0, 0.4) * (1 - ramp(a, 7.7, 8.2)), fill, treatedLiquid: false, levelA: 0.3 * ramp(a, 4.2, 5.3), levelB: 0.3 * ramp(a, 6.0, 7.1) + 0.03 * ramp(a, 10.0, 10.6), tint: ramp(a, 10.0, 10.8) };
}

/** the syringe (cm): needle, glass barrel with its liquid, plunger; its tip at the origin, along +y */
export function Syringe({ fill, color }: { fill: number; color: string }) {
  const L = 3.4 * fill;
  return (
    <group>
      <mesh position={[0, 1.0, 0]}>
        <cylinderGeometry args={[0.04, 0.028, 2.0, 8]} />
        <meshStandardMaterial color="#d9dee5" metalness={0.35} roughness={0.25} emissive="#3a4048" />
      </mesh>
      <mesh position={[0, 2.15, 0]}>
        <cylinderGeometry args={[0.2, 0.12, 0.35, 16]} />
        <meshStandardMaterial color="#5ac8fa" roughness={0.4} />
      </mesh>
      <mesh position={[0, 4.3, 0]}>
        <cylinderGeometry args={[0.42, 0.42, 3.9, 24, 1, true]} />
        <meshPhysicalMaterial color={GLASS_COLOR} roughness={0.06} transparent opacity={0.3} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      {L > 0.02 && (
        <mesh position={[0, 2.45 + L / 2, 0]}>
          <cylinderGeometry args={[0.37, 0.37, L, 20]} />
          <meshStandardMaterial color={color} roughness={0.3} emissive={color} emissiveIntensity={0.25} />
        </mesh>
      )}
      <group position={[0, 2.45 + L, 0]}>
        <mesh position={[0, 0.12, 0]}>
          <cylinderGeometry args={[0.38, 0.38, 0.24, 20]} />
          <meshStandardMaterial color="#2c2c2e" roughness={0.6} />
        </mesh>
        <mesh position={[0, 2.1, 0]}>
          <boxGeometry args={[0.16, 3.8, 0.45]} />
          <meshStandardMaterial color="#f2f2f7" roughness={0.4} transparent opacity={0.85} />
        </mesh>
        <mesh position={[0, 4.05, 0]}>
          <cylinderGeometry args={[0.7, 0.7, 0.1, 24]} />
          <meshStandardMaterial color="#f2f2f7" roughness={0.4} />
        </mesh>
      </group>
      <mesh position={[0, 6.2, 0]}>
        <boxGeometry args={[1.7, 0.1, 0.65]} />
        <meshStandardMaterial color="#f2f2f7" roughness={0.4} transparent opacity={0.7} />
      </mesh>
    </group>
  );
}

// the dropper: from its place to the vial (dipped in), to above tube B, a drop falls, back
const D_HOME: Vec3 = [11.5, 3.6, 2.6];
const D_ABOVE_VIAL: Vec3 = [VIAL_AT[0], VIAL_H + 1.4, VIAL_AT[2]];
const D_IN_VIAL: Vec3 = [VIAL_AT[0], 1.6, VIAL_AT[2]];
const D_ABOVE_B: Vec3 = [TUBE_B[0], TUBE_H * 0.86, TUBE_B[2]];
const DROP_KEYS: Key[] = [
  [7.4, D_HOME, UP],
  [8.2, D_ABOVE_VIAL, UP],
  [8.6, D_IN_VIAL, UP],
  [9.0, D_ABOVE_VIAL, UP],
  [9.8, D_ABOVE_B, UP],
  [10.4, D_ABOVE_B, UP],
  [11, D_HOME, UP],
];
/** the dropper at time t (its tip written to tip): shown, how full, the falling drop's way down (0 … 1) */
export function dropperAt(t: number, tip: THREE.Vector3): { on: number; full: number; drop: number } {
  const a = stepU("takecells", t);
  if (a < 0 || a >= 11) return { on: 0, full: 0, drop: 0 };
  along(DROP_KEYS, a, tip, KD);
  return { on: ramp(a, 7.0, 7.4) * (1 - ramp(a, 10.6, 11)), full: ramp(a, 8.45, 8.85) * (1 - ramp(a, 9.85, 10.1)), drop: ramp(a, 9.85, 10.35) };
}
const KD = new THREE.Vector3();
const DROP_FROM = new THREE.Vector3();
const DROP_TO = new THREE.Vector3();

const TIP = new THREE.Vector3();
const DIR = new THREE.Vector3();
const Yv = new THREE.Vector3(0, 1, 0);
const TREATED_LIQUID = "#f4a8cf";
/** the parts of the bench that change, in steps (so React re-renders only when they do) */
const labSnap = () => {
  const s = labAt(clock.get().t, TIP, DIR);
  return [Math.round(s.fill * 20), s.treatedLiquid ? 1 : 0, Math.round(s.levelA * 60), Math.round(s.levelB * 60), Math.round(s.tint * 10)].join(",");
};

export function GlycoLabScene() {
  const lang = useLang();
  const snap = useSyncExternalStore(clock.subscribe, labSnap, () => "0,0,18,20,10");
  const [fill20, treatedLiquid, a60, b60, tint10] = snap.split(",").map(Number);
  const syringe = useRef<THREE.Group>(null);
  const dropper = useRef<THREE.Group>(null);
  const drop = useRef<THREE.Mesh>(null);
  const full = useSyncExternalStore(clock.subscribe, () => Math.round(dropperAt(clock.get().t, KD).full * 10) / 10, () => 0);
  useFrame(() => {
    const t = clock.get().t;
    const d = dropperAt(t, DROP_FROM);
    const dg = dropper.current;
    if (dg) {
      dg.visible = d.on > 0.02;
      dg.position.copy(DROP_FROM);
      dg.scale.setScalar(Math.max(1e-3, d.on * 1.3));
    }
    if (drop.current) {
      drop.current.visible = d.drop > 0 && d.drop < 1;
      DROP_TO.set(TUBE_B[0], TUBE_R + TUBE_H * 0.32, TUBE_B[2]);
      drop.current.position.lerpVectors(DROP_FROM.set(...D_ABOVE_B), DROP_TO, d.drop * d.drop);
    }
    const g = syringe.current;
    if (!g) return;
    const s = labAt(clock.get().t, TIP, DIR);
    g.visible = s.on > 0.02;
    g.position.copy(TIP);
    g.quaternion.setFromUnitVectors(Yv, DIR);
    g.scale.setScalar(Math.max(1e-3, s.on * 0.72));
  });
  const bColor = `#${new THREE.Color(CELLS_COLOR).lerp(new THREE.Color(TREATED_LIQUID), tint10 / 10).getHexString()}`;
  return (
    <group>
      <mesh position={[0, -0.3, 0]}>
        <boxGeometry args={[30, 0.6, 13]} />
        <meshStandardMaterial color="#1d1d24" roughness={0.85} />
      </mesh>
      <mesh position={[MOUSE_AT[0], 0.05, MOUSE_AT[2]]}>
        <boxGeometry args={[9.5, 0.1, 6.5]} />
        <meshStandardMaterial color={PAD_COLOR} roughness={0.9} />
      </mesh>
      <Pick id="glycomouse">
        <group position={MOUSE_AT} scale={MOUSE_K} rotation={[0, -0.25, 0]}>
          <Rodent color={MOUSE_COLOR} />
        </group>
      </Pick>
      <Rack />
      <Pick id="untreated">
        <group position={TUBE_A}>
          <TestTube level={a60 / 60} color={CELLS_COLOR} />
        </group>
      </Pick>
      <Pick id="treated">
        <group position={TUBE_B}>
          <TestTube level={b60 / 60} color={bColor} glow={0.15 * (tint10 / 10)} />
        </group>
      </Pick>
      <Pick id="glycosyringe">
        <group ref={syringe} visible={false}>
          <Syringe key="s" fill={fill20 / 20} color={treatedLiquid ? TREATED_LIQUID : CELLS_COLOR} />
        </group>
      </Pick>
      <Pick id="glycodropper">
        <group ref={dropper} visible={false}>
          <Dropper full={full} color={ENZYME_COLOR} />
        </group>
      </Pick>
      <mesh ref={drop} visible={false} scale={0.16}>
        <sphereGeometry args={[1, 16, 12]} />
        <meshStandardMaterial color={ENZYME_COLOR} emissive={ENZYME_COLOR} emissiveIntensity={0.8} />
      </mesh>
      <Pick id="glycosidase">
        <group position={VIAL_AT}>
          <EnzymeVial />
        </group>
      </Pick>
      <Word at={[TUBE_A[0], 1.1, RACK[2] + 1.15]} text={tx(W.untreated, lang)} color="#3a3a3c" h={0.42} stroke={false} />
      <Word at={[TUBE_B[0], 1.1, RACK[2] + 1.15]} text={tx(W.treated, lang)} color="#c2186b" h={0.42} stroke={false} />
      <Word at={[VIAL_AT[0], VIAL_H + 1.2, VIAL_AT[2]]} text={tx(W.enzyme, lang)} color="#ff9fcc" h={0.55} />
      <Word at={[VIAL_AT[0], VIAL_H + 0.65, VIAL_AT[2]]} text={tx(W.enzyme2, lang)} color="#d1d1d6" h={0.36} />
      <Label id="glycomouse" at={[MOUSE_AT[0] + 2.1, MOUSE_AT[1] + 1.6, MOUSE_AT[2] - 0.6]} />
      <Label id="untreated" at={[TUBE_A[0], TUBE_H * 0.9, TUBE_A[2]]} />
      <Label id="treated" at={[TUBE_B[0], TUBE_H * 0.6, TUBE_B[2]]} />
      <Label id="glycosidase" at={[VIAL_AT[0] + 0.9, 1.6, VIAL_AT[2] + 0.9]} />
    </group>
  );
}

// ── the glycosidase at work (nm) ──
export const enzymeGeometry = () => lumpGeometry("glycosidase", 1.25, 1.0, 1.1, 0.45, 13, 30);
/** where the enzyme docks: beside the chain's base, a little out toward the viewer */
const DOCK: Vec3 = [0.95, 0.55, 0.55];
const FROM: Vec3 = [3.5, 10, 5];
const AWAY: Vec3 = [-4, 8, 6];
const EP = new THREE.Vector3();

function Glycosidase({ i }: { i: number }) {
  const g = useRef<THREE.Group>(null);
  const flash = useRef<THREE.Sprite>(null);
  const halo = useMemo(() => new THREE.SpriteMaterial({ map: dotTexture(), color: "#ffffff", transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), []);
  const mat = useMemo(() => new THREE.MeshPhysicalMaterial({ color: ENZYME_COLOR, roughness: 0.45, clearcoat: 0.5, emissive: new THREE.Color(ENZYME_COLOR).multiplyScalar(0.25) }), []);
  const b = CHAIN_BASES[i];
  useFrame(() => {
    const o = g.current;
    if (!o) return;
    const t = clock.get().t;
    const e = enzymeAt(i, t);
    o.visible = e.come > 0.001 && e.leave < 0.999;
    // in from above, docked at the base, then off again
    EP.set(b[0] + DOCK[0] + FROM[0] * (1 - e.come) + AWAY[0] * e.leave, b[1] + DOCK[1] + FROM[1] * (1 - e.come) + AWAY[1] * e.leave, b[2] + DOCK[2] + FROM[2] * (1 - e.come) + AWAY[2] * e.leave);
    o.position.copy(EP);
    o.rotation.set(0.6 * Math.sin(t * 0.7 + i), t * 0.4 + i, 0.3 * Math.cos(t * 0.5 + i));
    o.scale.setScalar(Math.max(1e-3, Math.min(e.come * 1.4, 1) * (1 - e.leave)));
    if (flash.current) {
      flash.current.visible = e.flash > 0.01;
      flash.current.scale.setScalar(0.5 + 2.6 * e.flash);
    }
  });
  return (
    <>
      <group ref={g} visible={false}>
        <mesh geometry={enzymeGeometry()} material={mat} />
        {i === 0 && <Label id="glycosidase" at={[0, 1.2, 0]} />}
      </group>
      <sprite ref={flash} position={[b[0] + 0.3, b[1] + 0.2, b[2] + 0.3]} material={halo} visible={false} />
    </>
  );
}

const chainCut = (i: number) => enzymeAt(i, clock.get().t).cut;

const intactSnap = () => chainCut(0) < 0.2;

export function GlycoMolScene() {
  const intact = useSyncExternalStore(clock.subscribe, intactSnap, () => false);
  return (
    <group>
      <MembraneModel labels={false} cut={chainCut} />
      <Pick id="glycosidase">
        {CHAIN_BASES.map((_, i) => (
          <Glycosidase key={i} i={i} />
        ))}
      </Pick>
      <Label id="sugarchain" at={[CHAIN_BASES[0][0] - 1.4, CHAIN_BASES[0][1] + 2.6, CHAIN_BASES[0][2]]} visible={intact} />
      <Label id="glycoprotein" at={[CHAIN_BASES[2][0] - 1.6, CHAIN_BASES[2][1] - 0.6, CHAIN_BASES[2][2] + 1.1]} />
    </group>
  );
}
// ── in the mouse's blood (µm): the macrophage sorts them ──
const CELL_R = 3.4;
type Path = [number, Vec3, number][];
/** each lymphocyte: treated or not, and its way (seconds into the step, place, size) */
const LYMPHS: { treated: boolean; path: Path; touch?: number; eat?: [number, number] }[] = [
  // untreated: comes to the macrophage, touches it, is let go
  { treated: false, path: [[0, [-23, 7, 0], 1], [2.8, [-12.6, 3.4, 2], 1], [3.8, [-12.4, 3.6, 2], 1], [9, [-21, 10, 2], 1]], touch: 3.3 },
  { treated: false, path: [[0, [-18, -9, 1], 1], [10, [-15, -6.5, 2.5], 1]] },
  // treated: comes, is wrapped, pulled in, small inside (a vacuole)
  { treated: true, path: [[0, [23, 6, 0], 1], [3.4, [12.3, 3.2, 2], 1], [4.2, [12.3, 3.2, 2], 1], [6.2, [3.6, 1.8, 1.6], 0.42]], eat: [3.6, 6.2] },
  { treated: true, path: [[0, [21, -10, 1], 1], [6.0, [10.6, -5.2, 2], 1], [6.8, [10.6, -5.2, 2], 1], [8.8, [2.6, -2.4, 1.6], 0.42]], eat: [6.2, 8.8] },
];
const LP = new THREE.Vector3();
const LQ = new THREE.Vector3();
/** a lymphocyte's place and size at u seconds into the step */
function lymphAt(path: Path, u: number, out: THREE.Vector3): number {
  if (u <= path[0][0]) {
    out.set(...path[0][1]);
    return path[0][2];
  }
  for (let i = 1; i < path.length; i++)
    if (u <= path[i][0]) {
      const k = ramp(u, path[i - 1][0], path[i][0]);
      out.lerpVectors(LP.set(...path[i - 1][1]), LQ.set(...path[i][1]), k);
      return path[i - 1][2] + (path[i][2] - path[i - 1][2]) * k;
    }
  const last = path[path.length - 1];
  out.set(...last[1]);
  return last[2];
}
/** the sugar coat: short chains of beads all over the membrane (the untreated cells') */
const COAT = (() => {
  const out: { p: Vec3; r: number }[] = [];
  spreadOnSphere(46, 1, 77, 0.25).forEach((d) => {
    const n = new THREE.Vector3(...d).normalize();
    for (let k = 0; k < 3; k++) {
      const p = n.clone().multiplyScalar(CELL_R + 0.12 + k * 0.32);
      out.push({ p: [p.x, p.y, p.z], r: 0.17 - k * 0.03 });
    }
  });
  return out;
})();

function Coat() {
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: SUGAR_COLOR, roughness: 0.35, emissive: new THREE.Color(SUGAR_COLOR).multiplyScalar(0.35) }), []);
  return (
    <instancedMesh
      ref={(m) => {
        if (!m || m.userData.done) return;
        const M = new THREE.Matrix4();
        COAT.forEach((c, i) => m.setMatrixAt(i, M.makeScale(c.r, c.r, c.r).setPosition(...c.p)));
        m.instanceMatrix.needsUpdate = true;
        m.userData.done = true;
      }}
      args={[new THREE.IcosahedronGeometry(1, 1), mat, COAT.length]}
    />
  );
}

const PINK = new THREE.Color(ENZYME_COLOR);
function Lymph({ i }: { i: number }) {
  const l = LYMPHS[i];
  const g = useRef<THREE.Group>(null);
  const wrap = useRef<THREE.Mesh>(null);
  const flash = useRef<THREE.Sprite>(null);
  const membrane = useMemo(() => blobGeometry(CELL_R, CELL_R * 0.05, 40 + i, 4), [i]);
  const rim = useMemo(() => glowMaterial({ color: l.treated ? "#ffc1de" : "#cfe8ff", power: 2.4, strength: 0.9, base: 0.03 }), [l.treated]);
  const cup = useMemo(() => glowMaterial({ color: "#ffc48a", power: 1.8, strength: 1.0, base: 0.06 }), []);
  const halo = useMemo(() => new THREE.SpriteMaterial({ map: dotTexture(), color: SUGAR_COLOR, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), []);
  useFrame(() => {
    const o = g.current;
    if (!o) return;
    const t = clock.get().t;
    const u = stepU("phago", t);
    const s = lymphAt(l.path, u < 0 ? 0 : u, EP);
    o.position.set(EP.x, EP.y + 0.35 * Math.sin(t * 0.7 + i), EP.z);
    o.rotation.y = t * 0.15 + i;
    o.scale.setScalar(s);
    // being engulfed: the macrophage's membrane closes round it
    const w = l.eat ? ramp(u, l.eat[0], l.eat[0] + 0.9) : 0;
    if (wrap.current) {
      wrap.current.visible = w > 0.01;
      wrap.current.scale.setScalar(CELL_R * (1.05 + 0.25 * w));
    }
    // touched and let go: a flash of recognition
    if (flash.current) {
      const f = l.touch !== undefined ? ramp(u, l.touch - 0.4, l.touch) * (1 - ramp(u, l.touch + 0.2, l.touch + 0.9)) : 0;
      flash.current.visible = f > 0.01;
      flash.current.scale.setScalar(4 + 8 * f);
    }
  });
  return (
    <group ref={g}>
      <mesh geometry={membrane}>
        <meshStandardMaterial color={l.treated ? PINK.clone().lerp(new THREE.Color("#ffffff"), 0.6) : "#e5f2ff"} transparent opacity={0.16} roughness={0.25} depthWrite={false} />
      </mesh>
      <mesh geometry={membrane} material={rim} scale={1.005} />
      <mesh scale={CELL_R * 0.68}>
        <sphereGeometry args={[1, 28, 20]} />
        <meshStandardMaterial color="#5b5bd6" roughness={0.5} emissive="#5b5bd6" emissiveIntensity={0.25} />
      </mesh>
      {!l.treated && <Coat />}
      <mesh ref={wrap} material={cup} visible={false}>
        <sphereGeometry args={[1, 32, 20]} />
      </mesh>
      <sprite ref={flash} material={halo} visible={false} position={[-CELL_R * 0.0, 0, 0]} />
      {i === 0 && <Label id="selfcell" at={[0, CELL_R + 1.2, 0]} />}
      {i === 2 && <Label id="nonselfcell" at={[0, CELL_R + 0.6, 0]} />}
    </group>
  );
}

const B_W: Record<string, Tx> = {
  self: { en: "Untreated: recognised as self, left alone", fr: "Non traités : reconnus comme soi, épargnés", ar: "غير المعالجة: تُعرف كذات فتُترك" },
  nonself: { en: "Treated: no longer self, engulfed", fr: "Traités : plus reconnus comme soi, phagocytés", ar: "المعالجة: لم تعد ذاتا فتُبلعم" },
};

export function GlycoBloodScene() {
  const lang = useLang();
  return (
    <group>
      <Macrophage at={[0, 0, 0]} pick="macrophage" />
      <Pick id="selfcell">
        <Lymph i={0} />
        <Lymph i={1} />
      </Pick>
      <Pick id="nonselfcell">
        <Lymph i={2} />
        <Lymph i={3} />
      </Pick>
      <Word at={[-17, -15.5, 2]} text={tx(B_W.self, lang)} color="#b5f07a" h={1.25} />
      <Word at={[17, -15.5, 2]} text={tx(B_W.nonself, lang)} color="#ff9fcc" h={1.25} />
      <Label id="macrophage" at={[0, 10, 0]} />
    </group>
  );
}
