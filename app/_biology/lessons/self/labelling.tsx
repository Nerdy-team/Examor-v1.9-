"use client";
// Self and non-self — immune labelling (the experiment of the program: lymphocytes incubated with fluorescent
// antibodies against membrane proteins). The bench (units: cm): a drop of lymphocytes on a slide, the antibodies
// (carrying fluorescein) added with a dropper, 30 min at 4 °C, rinsed, a coverslip. The fluorescence microscope
// (units: µm): under white light, grey cells; under the fluorescence light, only their surface glows green. The
// molecules (units: nm): the antibodies bind to proteins of the membrane's outer face (none reach the inner face).
// At 37 °C the labelled proteins move in the fluid membrane: patches, then a cap at one pole.

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, useSyncExternalStore } from "react";
import * as THREE from "three";
import { clock } from "../../core/clock";
import type { Tx, Vec3 } from "../../core/lesson";
import { lerp, ramp, rng } from "../../core/math";
import { tx, useLang } from "../../i18n";
import { BALL, textMaterial } from "../../view3d/inst";
import { Label } from "../../view3d/Label";
import { dotTexture, glowMaterial } from "../../view3d/materials";
import { Pick } from "../../view3d/Pick";
import { BEADS } from "../immunity/antibody";
import { MembraneModel } from "./membrane";
import * as A from "./membraneArt";
import { boundAt, fieldAt, prepAt } from "./timing";

export const FLUO_COLOR = "#5dff7a";
export const GLASS_COLOR = "#dbeeff";
export const ANTIBODY_LIQUID = "#35e86a";

const W: Record<string, Tx> = {
  vial1: { en: "Fluorescent antibodies", fr: "Anticorps fluorescents", ar: "أجسام مضادة مفلورة" },
  vial2: { en: "(against membrane proteins)", fr: "(anti-protéines membranaires)", ar: "(ضد بروتينات غشائية)" },
  cold: { en: "30 min · 4 °C", fr: "30 min · 4 °C", ar: "30 د · 4 °م" },
  rinse: { en: "Rinsed: unbound antibodies washed away", fr: "Rincé : les anticorps non fixés sont éliminés", ar: "غسل: إزالة الأجسام المضادة غير المثبتة" },
  white: { en: "White light", fr: "Lumière blanche", ar: "ضوء أبيض" },
  fluo: { en: "Fluorescence", fr: "Fluorescence", ar: "التفلور" },
  warm: { en: "37 °C", fr: "37 °C", ar: "37 °م" },
  coldTag: { en: "4 °C", fr: "4 °C", ar: "4 °م" },
};

function Word({ at, text, color, h, op = 1 }: { at: Vec3; text: string; color: string; h: number; op?: number }) {
  const m = useMemo(() => textMaterial(text, color, 56), [text, color]);
  if (op <= 0.01) return null;
  return <sprite position={at} material={m} scale={[h * (m.userData.aspect as number), h, 1]} renderOrder={6} />;
}
/** a word shown while `k(t)` > 0 (re-rendered only when it turns on or off) */
function TimedWord({ k, ...p }: { k: (t: number) => boolean; at: Vec3; text: string; color: string; h: number }) {
  const on = useSyncExternalStore(clock.subscribe, () => k(clock.get().t), () => false);
  return on ? <Word {...p} /> : null;
}

// ── the bench ──
const SLIDE = { w: 7.6, h: 0.1, d: 2.6 };
export const DROP: Vec3 = [0.5, SLIDE.h, 0];
const VIAL: Vec3 = [2.9, 0, -2.4];
const HOME: Vec3 = [4.4, 1.7, -0.2];
const ABOVE_VIAL: Vec3 = [VIAL[0], 2.3, VIAL[2]];
const IN_VIAL: Vec3 = [VIAL[0], 0.85, VIAL[2]];
const ABOVE_DROP: Vec3 = [DROP[0], 1.2, DROP[2]];
const SPECKS: Vec3[] = (() => {
  const r = rng(61);
  return Array.from({ length: 28 }, () => {
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r()) * 0.48;
    return [Math.cos(a) * d, 0.04 + r() * 0.1, Math.sin(a) * d] as Vec3;
  });
})();

const V1 = new THREE.Vector3();
const V2 = new THREE.Vector3();
const mix = (out: THREE.Vector3, a: Vec3, b: Vec3, k: number) => out.set(lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k));
/** the dropper's tip at u seconds into the preparation */
function tipAt(u: number, out: THREE.Vector3) {
  if (u < 1.4) return mix(out, HOME, ABOVE_VIAL, ramp(u, 0.4, 1.4));
  if (u < 2.0) return mix(out, ABOVE_VIAL, IN_VIAL, ramp(u, 1.4, 1.9));
  if (u < 2.5) return mix(out, IN_VIAL, ABOVE_VIAL, ramp(u, 2.0, 2.5));
  if (u < 3.4) return mix(out, ABOVE_VIAL, ABOVE_DROP, ramp(u, 2.5, 3.4));
  return mix(out, ABOVE_DROP, HOME, ramp(u, 4.0, 4.9));
}

export function Dropper({ full, color = ANTIBODY_LIQUID }: { full: number; color?: string }) {
  return (
    <group>
      <mesh position={[0, 1.15, 0]}>
        <cylinderGeometry args={[0.13, 0.03, 2.3, 18, 1, true]} />
        <meshPhysicalMaterial color={GLASS_COLOR} roughness={0.08} transparent opacity={0.4} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      {full > 0.01 && (
        <mesh position={[0, 0.45, 0]} scale={[1, full, 1]}>
          <cylinderGeometry args={[0.07, 0.025, 0.9, 14]} />
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.7} />
        </mesh>
      )}
      <mesh position={[0, 2.65, 0]}>
        <capsuleGeometry args={[0.2, 0.5, 6, 16]} />
        <meshStandardMaterial color="#3a6ff0" roughness={0.5} />
      </mesh>
    </group>
  );
}

export function SlideGlass() {
  return (
    <group>
      <mesh position={[0, SLIDE.h / 2, 0]}>
        <boxGeometry args={[SLIDE.w, SLIDE.h, SLIDE.d]} />
        <meshPhysicalMaterial color={GLASS_COLOR} roughness={0.06} transparent opacity={0.38} depthWrite={false} />
      </mesh>
      <mesh position={[-SLIDE.w / 2 + 0.95, SLIDE.h / 2 + 0.003, 0]}>
        <boxGeometry args={[1.8, SLIDE.h + 0.004, SLIDE.d]} />
        <meshStandardMaterial color="#e9edf2" roughness={0.9} />
      </mesh>
    </group>
  );
}

export function Vial() {
  return (
    <group>
      <mesh position={[0, 0.9, 0]}>
        <cylinderGeometry args={[0.55, 0.55, 1.8, 28, 1, true]} />
        <meshPhysicalMaterial color={GLASS_COLOR} roughness={0.06} transparent opacity={0.35} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <mesh position={[0, 0.56, 0]}>
        <cylinderGeometry args={[0.5, 0.5, 1.1, 28]} />
        <meshStandardMaterial color={ANTIBODY_LIQUID} emissive={ANTIBODY_LIQUID} emissiveIntensity={0.55} roughness={0.3} transparent opacity={0.85} />
      </mesh>
      <mesh position={[0.95, 0.12, 0.35]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.58, 0.58, 0.32, 28]} />
        <meshStandardMaterial color="#1c1c1e" roughness={0.6} />
      </mesh>
    </group>
  );
}

const DROP_CLEAR = new THREE.Color("#dfe9f5");
// the materials changed every frame (made once, outside React)
let bench: { drop: THREE.MeshPhysicalMaterial } | null = null;
const benchMats = () =>
  (bench ??= { drop: new THREE.MeshPhysicalMaterial({ color: DROP_CLEAR.clone(), roughness: 0.1, transparent: true, opacity: 0.6, emissive: new THREE.Color(FLUO_COLOR), emissiveIntensity: 0, depthWrite: false }) });
const DROP_GREEN = new THREE.Color("#b6ffc8");

export function LabelBenchScene() {
  const lang = useLang();
  const tip = useRef<THREE.Group>(null);
  const falling = useRef<THREE.Mesh>(null);
  const drop = useRef<THREE.Group>(null);
  const cover = useRef<THREE.Mesh>(null);
  const full = useSyncExternalStore(clock.subscribe, () => fullSnap(clock.get().t), () => 0);
  useFrame(() => {
    const u = prepAt(clock.get().t);
    if (tip.current) tip.current.position.copy(tipAt(u, V1));
    if (falling.current) {
      const k = ramp(u, 3.4, 3.95);
      falling.current.visible = k > 0 && k < 1;
      falling.current.position.copy(mix(V2, [ABOVE_DROP[0], ABOVE_DROP[1] - 0.05, ABOVE_DROP[2]], [DROP[0], DROP[1] + 0.2, DROP[2]], k * k));
    }
    const tint = ramp(u, 3.9, 5.0);
    const dropMat = benchMats().drop;
    dropMat.color.copy(DROP_CLEAR).lerp(DROP_GREEN, tint);
    dropMat.emissiveIntensity = 0.35 * tint * (1 - 0.5 * ramp(u, 6.6, 7.4));
    const c = ramp(u, 7.6, 9.0);
    if (drop.current) drop.current.scale.set(1 + 0.55 * c, 1 - 0.6 * c, 1 + 0.55 * c);
    if (cover.current) {
      cover.current.visible = u >= 7.6;
      cover.current.position.set(DROP[0], lerp(2.4, SLIDE.h + 0.14, c), DROP[2]);
    }
  });
  const coverOn = useSyncExternalStore(clock.subscribe, () => prepAt(clock.get().t) > 8.4, () => true);
  return (
    <group>
      <mesh position={[0, -0.2, 0]}>
        <boxGeometry args={[18, 0.4, 11]} />
        <meshStandardMaterial color="#1d1d24" roughness={0.85} />
      </mesh>
      <Pick id="slide">
        <SlideGlass />
      </Pick>
      <Pick id="lymphocytes">
        <group ref={drop} position={DROP}>
          <mesh material={benchMats().drop} scale={[0.6, 0.22, 0.6]} geometry={BALL} />
          {SPECKS.map((p, i) => (
            <mesh key={i} position={p} scale={0.035} geometry={BALL}>
              <meshStandardMaterial color="#f5f7fa" emissive="#cfe3ff" emissiveIntensity={0.3} />
            </mesh>
          ))}
        </group>
      </Pick>
      <Pick id="fluoab">
        <group position={VIAL}>
          <Vial />
        </group>
      </Pick>
      <Pick id="dropper">
        <group ref={tip} position={HOME}>
          <Dropper full={full} />
        </group>
      </Pick>
      <mesh ref={falling} visible={false} scale={0.11} geometry={BALL}>
        <meshStandardMaterial color={ANTIBODY_LIQUID} emissive={ANTIBODY_LIQUID} emissiveIntensity={0.8} />
      </mesh>
      <Pick id="coverslip">
        <mesh ref={cover} visible={false}>
          <boxGeometry args={[2.2, 0.025, 2.2]} />
          <meshPhysicalMaterial color={GLASS_COLOR} roughness={0.05} transparent opacity={0.4} depthWrite={false} />
        </mesh>
      </Pick>
      <Word at={[VIAL[0], 2.35, VIAL[2]]} text={tx(W.vial1, lang)} color="#9dffb4" h={0.28} />
      <Word at={[VIAL[0], 2.07, VIAL[2]]} text={tx(W.vial2, lang)} color="#d1d1d6" h={0.2} />
      <TimedWord k={(t) => inPrep(t, 5.0, 6.6)} at={[-0.4, 0.75, 2.3]} text={tx(W.cold, lang)} color="#64d2ff" h={0.36} />
      <TimedWord k={(t) => inPrep(t, 6.6, 7.7)} at={[-0.4, 0.75, 2.3]} text={tx(W.rinse, lang)} color="#e5e5ea" h={0.24} />
      <Label id="slide" at={[-2.6, SLIDE.h, 1.1]} />
      <Label id="lymphocytes" at={[DROP[0], DROP[1] + 0.2, DROP[2]]} />
      <Label id="fluoab" at={[VIAL[0] + 0.5, 1.4, VIAL[2] + 0.5]} />
      <Label id="coverslip" at={[DROP[0] + 1.1, SLIDE.h + 0.15, DROP[2] + 1.1]} visible={coverOn} />
    </group>
  );
}
const inPrep = (t: number, a: number, b: number) => {
  const u = prepAt(t);
  return u >= a && u < b;
};
/** how full the dropper is (in steps of 0.1, so the window is not re-rendered every frame) */
const fullSnap = (t: number) => {
  const u = prepAt(t);
  return Math.round(ramp(u, 1.6, 1.95) * (1 - ramp(u, 3.35, 3.6)) * 10) / 10;
};

// ── the fluorescence microscope ──
const FIELD_R = 24;
interface FieldCell {
  c: Vec3;
  r: number;
  nuc: Vec3;
}
export const CELLS: FieldCell[] = [
  [-9, 7, 3.6],
  [3, 10, 3.3],
  [13, 3, 3.7],
  [-1, -1, 3.8],
  [-13, -6, 3.4],
  [6, -9, 3.6],
  [16, -9, 3.2],
  [-6, 15, 3.1],
].map(([x, y, r], i) => ({ c: [x, y, 0] as Vec3, r, nuc: [r * 0.18 * Math.cos(i * 2.1), r * 0.12 * Math.sin(i * 1.7), 0] as Vec3 }));
const DOTS = 260;
/** each labelled protein's place on its cell: spread evenly, in a patch, in the cap */
const SPOTS = CELLS.map((cell, ci) => {
  const r = rng(90 + ci);
  const centres = Array.from({ length: 6 }, () => new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize());
  const a = r() * Math.PI * 2;
  const pole = new THREE.Vector3(Math.cos(a), Math.sin(a), 0.25).normalize();
  const g = Math.PI * (3 - Math.sqrt(5));
  return Array.from({ length: DOTS }, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / DOTS;
    const s = Math.sqrt(1 - y * y);
    const u = new THREE.Vector3(Math.cos(i * g) * s, y, Math.sin(i * g) * s);
    let best = centres[0];
    for (const c of centres) if (c.dot(u) > best.dot(u)) best = c;
    const patch = best.clone().add(u.clone().sub(best).multiplyScalar(0.36)).normalize();
    const cap = pole.clone().add(patch.clone().sub(pole).multiplyScalar(0.3)).normalize();
    return { u, patch, cap, cell: cell };
  });
});
export const CAP_AT: Vec3 = (() => {
  const s = SPOTS[3][0];
  const c = CELLS[3];
  const p = s.cap.clone().multiplyScalar(c.r * 1.05);
  return [c.c[0] + p.x, c.c[1] + p.y, c.c[2] + p.z];
})();

const D = new THREE.Vector3();
const BRIGHT = new THREE.Color("#cfd6de");
const DARK = new THREE.Color("#000000");
// the field's parts changed every frame (made once, outside React)
let field: ReturnType<typeof makeField> | null = null;
function makeField() {
  const points = new THREE.BufferGeometry();
  points.setAttribute("position", new THREE.BufferAttribute(new Float32Array(CELLS.length * DOTS * 3), 3));
  return {
    points,
    dots: new THREE.PointsMaterial({ color: "#1fb84a", size: 0.9, map: dotTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 1 }),
    rim: glowMaterial({ color: "#3dff6a", power: 4.5, strength: 1.6, base: 0 }),
    field: new THREE.MeshBasicMaterial({ color: BRIGHT.clone() }),
    cyto: new THREE.MeshStandardMaterial({ color: "#c3cad4", roughness: 0.8, transparent: true, opacity: 0.6, depthWrite: false }),
    nuc: new THREE.MeshStandardMaterial({ color: "#8a8cc0", roughness: 0.8, transparent: true, opacity: 0.8, depthWrite: false }),
  };
}
const fieldParts = () => (field ??= makeField());

export function FluoFieldScene() {
  const lang = useLang();
  const parts = fieldParts();
  useFrame(() => {
    const { fluo, patch, cap } = fieldAt(clock.get().t);
    const { points, ...mats } = fieldParts();
    const pos = points.attributes.position as THREE.BufferAttribute;
    let k = 0;
    SPOTS.forEach((list) =>
      list.forEach((s) => {
        D.copy(s.u).lerp(s.patch, patch).normalize().lerp(s.cap, cap).normalize().multiplyScalar(s.cell.r * 1.02);
        pos.setXYZ(k++, s.cell.c[0] + D.x, s.cell.c[1] + D.y, s.cell.c[2] + D.z);
      }),
    );
    pos.needsUpdate = true;
    // spread evenly: a ring of light at each surface (the dots faint); gathered: the patches and the cap bright
    const g = Math.max(patch, cap);
    mats.dots.opacity = fluo * (0.3 + 0.6 * patch - 0.45 * cap);
    mats.dots.size = 0.9 + 0.4 * patch;
    mats.rim.uniforms.uStrength.value = 1.6 * fluo * (1 - 0.88 * g);
    mats.field.color.copy(BRIGHT).lerp(DARK, fluo);
    mats.cyto.opacity = 0.5 * (1 - fluo);
    mats.nuc.opacity = 0.6 * (1 - fluo);
  });
  const mode = useSyncExternalStore(clock.subscribe, () => modeSnap(clock.get().t), () => 2);
  return (
    <group>
      <mesh position={[0, 0, -6]} material={parts.field}>
        <circleGeometry args={[FIELD_R * 1.4, 96]} />
      </mesh>
      <mesh position={[0, 0, 8]}>
        <ringGeometry args={[FIELD_R, 160, 96]} />
        <meshBasicMaterial color="#000000" />
      </mesh>
      <mesh position={[0, 0, 8.05]}>
        <ringGeometry args={[FIELD_R - 0.25, FIELD_R + 0.15, 96]} />
        <meshBasicMaterial color="#3a3a40" />
      </mesh>
      <Pick id="lymphocytes">
        {CELLS.map((c, i) => (
          <group key={i} position={c.c}>
            <mesh material={parts.cyto} scale={c.r} geometry={BALL} />
            <mesh material={parts.nuc} position={c.nuc} scale={c.r * 0.74} geometry={BALL} />
          </group>
        ))}
      </Pick>
      <Pick id="fluoring">
        {CELLS.map((c, i) => (
          <mesh key={i} position={c.c} material={parts.rim} scale={c.r * 1.03} geometry={BALL} />
        ))}
        <points geometry={parts.points} material={parts.dots} frustumCulled={false} />
      </Pick>
      <Word at={[FIELD_R + 9, 5, 9]} text={tx(mode === 0 ? W.white : W.fluo, lang)} color={mode === 0 ? "#f2f2f7" : FLUO_COLOR} h={2} />
      {mode > 0 && <Word at={[FIELD_R + 9, 1.2, 9]} text={tx(mode === 2 ? W.warm : W.coldTag, lang)} color={mode === 2 ? "#ff9f0a" : "#64d2ff"} h={2} />}
      <Label id="lymphocytes" at={[CELLS[1].c[0], CELLS[1].c[1] + CELLS[1].r, 0]} visible={mode === 0} />
      <Label id="fluoring" at={[CELLS[3].c[0] - CELLS[3].r, CELLS[3].c[1] + 0.8, 0]} visible={mode === 1} />
      <Label id="cap" at={CAP_AT} visible={mode === 2} />
    </group>
  );
}
/** 0 white light, 1 fluorescence (4 °C), 2 at 37 °C (once the proteins gather) */
const modeSnap = (t: number) => {
  const f = fieldAt(t);
  return f.patch > 0.05 ? 2 : f.fluo > 0.5 ? 1 : 0;
};

// ── the molecules: antibodies bound to the outer face's proteins ──
const [GLX, GLZ] = A.SPOT.glycoprotein;
const [IAX, IAZ] = A.SPOT.integralA;
const [IBX, IBZ] = A.SPOT.integralB;

/** where each antibody's binding site meets its protein, and how it is turned about the vertical */
const BINDS: { at: Vec3; turn: number }[] = [
  { at: [IAX - 0.9, 3.55, IAZ + 0.2], turn: 0.15 },
  { at: [GLX - 0.2, A.HEAD_Y + 2.05, GLZ + 0.3], turn: Math.PI - 0.2 },
  { at: [IBX + 0.9, 3.55, IBZ], turn: 0.1 },
];


/** the binding site, in the antibody's frame (nm, arms up): the tip of its right arm */
const SITE = new THREE.Vector3(5.96, 6.11, 0);
const FAR = 24;

function AntibodyBeads() {
  const mat = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.55, emissive: new THREE.Color(0.08, 0.08, 0.08) });
    m.userData.instanced = true;
    return m;
  }, []);
  const geo = useMemo(() => new THREE.IcosahedronGeometry(1, 1), []);
  return (
    <instancedMesh
      ref={(m) => {
        if (!m || m.userData.done) return;
        const M = new THREE.Matrix4();
        const c = new THREE.Color();
        BEADS.forEach((b, i) => {
          m.setMatrixAt(i, M.makeScale(b.r, b.r, b.r).setPosition(b.p));
          m.setColorAt(i, c.set(b.color));
        });
        m.instanceMatrix.needsUpdate = true;
        m.userData.done = true;
      }}
      args={[geo, mat, BEADS.length]}
    />
  );
}

/** one fluorescent antibody: the IgG (Å, drawn ×0.1 in nm) turned arms down, its fluorescein on the stem */
export function FluoAntibody({ glow = true }: { glow?: boolean }) {
  const halo = useMemo(() => new THREE.SpriteMaterial({ map: dotTexture(), color: FLUO_COLOR, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), []);
  return (
    <group>
      <group rotation={[0, 0, Math.PI]} scale={0.1}>
        <AntibodyBeads />
      </group>
      <mesh position={[0, 8.4, 0]} scale={0.55} geometry={BALL}>
        <meshStandardMaterial color={FLUO_COLOR} emissive={FLUO_COLOR} emissiveIntensity={1.2} />
      </mesh>
      {glow && <sprite position={[0, 8.4, 0]} material={halo} scale={[3.2, 3.2, 1]} />}
    </group>
  );
}

const Yax = new THREE.Vector3(0, 1, 0);
function Bound({ i }: { i: number }) {
  const g = useRef<THREE.Group>(null);
  const b = BINDS[i];
  const home = useMemo(() => {
    const off = SITE.clone().applyAxisAngle(Yax, b.turn);
    return new THREE.Vector3(b.at[0] + off.x, b.at[1] + off.y, b.at[2] + off.z);
  }, [b]);
  useFrame(() => {
    const o = g.current;
    if (!o) return;
    const t = clock.get().t;
    const k = boundAt(i, t);
    const e = 1 - (1 - k) * (1 - k);
    o.position.set(home.x + (1 - e) * 3 * Math.sin(i * 2.3), home.y + (1 - e) * FAR, home.z + (1 - e) * 2 * Math.cos(i));
    o.rotation.set((1 - e) * 0.5 * Math.sin(i + t * 0.6), b.turn + (1 - e) * 1.4, 0);
  });
  return (
    <group ref={g} position={home}>
      <FluoAntibody />
      {i === 0 && <Label id="fluoab" at={[0, 3.5, 0]} />}
      {i === 2 && <Label id="fluorescein" at={[0.7, 8.6, 0]} />}
    </group>
  );
}

export function LabelMolScene() {
  return (
    <group>
      <MembraneModel labels={false} />
      <Pick id="fluoab">
        {BINDS.map((_, i) => (
          <Bound key={i} i={i} />
        ))}
      </Pick>
      <Label id="glycoprotein" at={[GLX - 1.2, A.HEAD_Y + 1.4, GLZ + 0.8]} />
      <Label id="integral" at={[IBX - 1, 1.8, IBZ + 1.4]} />
      <Label id="peripheral" at={[A.SPOT.peripheralA[0], -3.8, A.SPOT.peripheralA[1] + 1.2]} />
    </group>
  );
}
