"use client";
// The cell-mediated response — cooperation (units: µm). A macrophage engulfs the virus, digests it, and shows its
// peptides on its CMH II: an antigen-presenting cell. A T4 lymphocyte whose receptor fits binds it (double recognition,
// with CD4) and is activated. It releases interleukins, which activate it, the selected T8 lymphocyte and the selected B
// lymphocyte. Then (in their own level) those multiply and differentiate: helper T4 cells, cytotoxic T cells, plasma cells.

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, useSyncExternalStore } from "react";
import * as THREE from "three";
import { clock } from "../../core/clock";
import type { Tx, Vec3 } from "../../core/lesson";
import { tx, useLang } from "../../i18n";
import { Instances, Pen, textMaterial } from "../../view3d/inst";
import { Label } from "../../view3d/Label";
import { dotTexture, glowMaterial } from "../../view3d/materials";
import { Pick } from "../../view3d/Pick";
import { CMH2_COLOR, Lymphocyte, Macrophage, macrophageSpots } from "../immunity/cells";
import { blob, HIGH, LOW, PEPTIDE_COLOR, Strip, Tcr, Virus } from "./recognition";
import { blobGeometry } from "../../view3d/geometry";
import { RoughER } from "../proteins/parts";
import { CH_COLOR, VH_COLOR } from "../immunity/antibody";
import { clonesAt, interleukinAt, lt4At, presentAt, stepU, synapse4At } from "./timing";

function Word({ at, text, color, h }: { at: Vec3; text: string; color: string; h: number }) {
  const m = useMemo(() => textMaterial(text, color, 56), [text, color]);
  return <sprite position={at} material={m} scale={[h * (m.userData.aspect as number), h, 1]} renderOrder={6} />;
}

// ── the macrophage presents the virus ──
export const MACRO_AT: Vec3 = [-9, 0, 0];
const N_CMH2 = 22;
/** each virus: where it comes from, where it touches the macrophage, where its vacuole ends inside (world, from MACRO_AT) */
const VIRUSES: { from: Vec3; touch: Vec3; inside: Vec3 }[] = [
  { from: [-30, 15, 2], touch: [-6.4, 6.6, 2.4], inside: [-2.6, 2.4, 1.8] },
  { from: [-33, -9, 3], touch: [-7.8, -4.4, 2.6], inside: [-2.8, -1.8, 1.8] },
  { from: [-8, 22, 0], touch: [0.6, 8.6, 1.2], inside: [0.8, 3.4, 1.4] },
];
const VA = new THREE.Vector3();
const VB = new THREE.Vector3();

/** one virus: to the macrophage, wrapped by its membrane, pulled in, digested by the lysosomes into small pieces */
function Engulfed({ i }: { i: number }) {
  const g = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const cup = useRef<THREE.Mesh>(null);
  const lyso = useRef<THREE.Group>(null);
  const bits = useRef<THREE.Group>(null);
  const cupMat = useMemo(() => glowMaterial({ color: "#ffc48a", power: 1.6, strength: 1.0, base: 0.08 }), []);
  const v = VIRUSES[i];
  useFrame(() => {
    const o = g.current;
    if (!o) return;
    const t = clock.get().t;
    const e = presentAt(i, t);
    o.visible = e.come > 0.001 && e.digest < 0.999;
    VA.set(...v.from).lerp(VB.set(...v.touch), e.come);
    VA.lerp(VB.set(...v.inside), e.take);
    o.position.set(MACRO_AT[0] + VA.x, MACRO_AT[1] + VA.y, MACRO_AT[2] + VA.z);
    if (body.current) {
      body.current.visible = e.digest < 0.55;
      body.current.rotation.set(t * 0.5 + i, t * 0.4, 0);
      body.current.scale.setScalar(Math.max(1e-3, (1 - 0.3 * e.take) * (1 - 0.8 * Math.min(1, e.digest / 0.55))));
    }
    if (cup.current) {
      cup.current.visible = e.wrap > 0.01;
      cup.current.scale.setScalar(2.3 * (0.6 + 0.4 * e.wrap) * (1 - 0.25 * e.take) * (1 - 0.5 * e.digest));
    }
    // the lysosomes come to the vacuole and fuse with it
    const l = lyso.current;
    if (l) {
      l.visible = e.take > 0.7 && e.digest < 0.7;
      l.children.forEach((m, k) => {
        const a = (k / l.children.length) * Math.PI * 2 + i;
        const r = 3.2 * (1 - Math.min(1, e.digest * 1.6)) + 1.2;
        m.position.set(Math.cos(a) * r, Math.sin(a) * r, 0.4 * Math.sin(a * 2));
        m.scale.setScalar(0.42 * (1 - Math.min(1, e.digest * 1.4)) + 1e-3);
      });
    }
    // the virus broken into peptides (small red pieces)
    if (bits.current) {
      bits.current.visible = e.digest > 0.4;
      bits.current.rotation.set(t * 0.3, t * 0.45 + i, 0);
      const k = Math.min(1, (e.digest - 0.4) / 0.6);
      bits.current.scale.setScalar(Math.max(1e-3, 0.6 + 0.6 * k));
    }
  });
  return (
    <group ref={g} visible={false}>
      <group ref={body}>
        <Virus r={0.95} />
      </group>
      <mesh ref={cup} material={cupMat} visible={false}>
        <sphereGeometry args={[1, 28, 18]} />
      </mesh>
      <group ref={lyso} visible={false}>
        {Array.from({ length: 6 }, (_, k) => (
          <mesh key={k}>
            <sphereGeometry args={[1, 14, 10]} />
            <meshStandardMaterial color="#ffb340" emissive="#ffb340" emissiveIntensity={0.6} />
          </mesh>
        ))}
      </group>
      <group ref={bits} visible={false}>
        {Array.from({ length: 7 }, (_, k) => {
          const a = k * 2.4;
          return (
            <mesh key={k} position={[Math.cos(a) * 0.7, Math.sin(a * 1.3) * 0.6, Math.sin(a) * 0.6]} rotation={[a, a * 0.7, 0]}>
              <capsuleGeometry args={[0.14, 0.42, 4, 8]} />
              <meshStandardMaterial color={PEPTIDE_COLOR} emissive={PEPTIDE_COLOR} emissiveIntensity={0.8} />
            </mesh>
          );
        })}
      </group>
    </group>
  );
}

const MA = new THREE.Vector3();
const MB = new THREE.Vector3();
const MN = new THREE.Vector3();
const MT = new THREE.Vector3();
const K2 = 1.35;
/**
 * the macrophage's CMH II (inside its turning group): a stalk and a two-lobed head (the α and β chains), standing on its
 * real surface; once the virus is digested, peptides travel out from the middle and settle in the heads' grooves
 */
function PresentedCmh2() {
  const spots = useMemo(() => macrophageSpots(N_CMH2, 5), []);
  const pens = useMemo(() => ({ stalks: new Pen(null), heads: new Pen(null), peptides: new Pen(null) }), []);
  useFrame(() => {
    const k = presentAt(0, clock.get().t).peptides;
    spots.forEach((s, i) => {
      MN.set(...s.n).normalize();
      MA.set(...s.p);
      MB.copy(MA).addScaledVector(MN, 0.75 * K2);
      pens.stalks.stick(MA, MB, 0.09 * K2, CMH2_COLOR);
      MT.set(-MN.y, MN.x, 0.3).normalize().cross(MN).normalize();
      for (const side of [-1, 1]) pens.heads.ball(MA.copy(MB).addScaledVector(MN, 0.25 * K2).addScaledVector(MT, side * 0.21 * K2), 0.24 * K2, CMH2_COLOR);
      // a peptide on two of every three: from the middle of the cell out to its groove
      if (i % 3 === 2) return;
      const f = Math.min(1, Math.max(0, k * 1.6 - (i / N_CMH2) * 0.6));
      if (f <= 0.001) return;
      MA.copy(MB).addScaledVector(MN, 0.52 * K2);
      const out = THREE.MathUtils.smoothstep(f, 0, 1);
      pens.peptides.ball(MA.multiplyScalar(0.25 + 0.75 * out), 0.25 * K2, PEPTIDE_COLOR);
    });
    pens.stalks.done();
    pens.heads.done();
    pens.peptides.done();
  });
  return (
    <>
      <Pick id="cmh2">
        <Instances tinted kind="stick" max={N_CMH2} pen={pens.stalks} emissive={0.35} />
        <Instances tinted kind="ball" max={N_CMH2 * 2} pen={pens.heads} emissive={0.45} />
      </Pick>
      <Pick id="peptidecmh2">
        <Instances tinted kind="ball" max={N_CMH2} pen={pens.peptides} emissive={0.85} />
      </Pick>
    </>
  );
}

// ── the T4 lymphocyte: to the macrophage's right side, bound, activated ──
export const T4_GLOW = "#c9a8ff";
export const T4_R = 3.6;
const DOCK_A = 0.2;
const T4_FROM: Vec3 = [32, 3, 2];
export const T4_AT: Vec3 = [MACRO_AT[0] + 11.4 * Math.cos(DOCK_A), MACRO_AT[1] + 11.4 * Math.sin(DOCK_A), 2];
const CONTACT: Vec3 = [MACRO_AT[0] + 8.2 * Math.cos(DOCK_A), MACRO_AT[1] + 8.2 * Math.sin(DOCK_A), 3.5];
const TA = new THREE.Vector3();
const TB = new THREE.Vector3();
function Lt4() {
  const g = useRef<THREE.Group>(null);
  const flash = useRef<THREE.Sprite>(null);
  const aura = useRef<THREE.Sprite>(null);
  const mats = useMemo(
    () => ({
      flash: new THREE.SpriteMaterial({ map: dotTexture(), color: "#ff9f0a", transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
      aura: new THREE.SpriteMaterial({ map: dotTexture(), color: T4_GLOW, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }),
    }),
    [],
  );
  useFrame(() => {
    const o = g.current;
    if (!o) return;
    const t = clock.get().t;
    const s = lt4At(t);
    o.visible = s.come > 0.001;
    // in on a gentle curve, from up right
    const c = s.come;
    TA.set(...T4_FROM).lerp(TB.set(...T4_AT), c);
    TA.y += Math.sin(c * Math.PI) * 3;
    o.position.copy(TA);
    if (flash.current) {
      flash.current.visible = s.flash > 0.01;
      flash.current.scale.setScalar(4 + 7 * s.flash);
    }
    if (aura.current) {
      aura.current.visible = s.active > 0.01;
      aura.current.material.opacity = 0.35 * s.active * (0.85 + 0.15 * Math.sin(t * 3));
      aura.current.scale.setScalar(T4_R * 4.2);
    }
  });
  return (
    <>
      <group ref={g} visible={false}>
        <sprite ref={aura} material={mats.aura} visible={false} />
        <Lymphocyte kind="T" at={[0, 0, 0]} r={T4_R} seed={4} pick="lt4" receptorPick="tcr" receptorK={1.6} glow={T4_GLOW} />
        <Label id="lt4" at={[1.5, T4_R + 1.4, 0]} />
      </group>
      <sprite ref={flash} position={CONTACT} material={mats.flash} visible={false} />
    </>
  );
}

// ── the interleukins: from the activated T4 to itself, to the selected T8 and to the selected B lymphocyte ──
export const IL_COLOR = "#ffd60a";
export const LT8_AT: Vec3 = [17, 6, -1];
export const LB_AT: Vec3 = [17.5, -8, -1];
const LT8_FROM: Vec3 = [34, 12, -1];
const LB_FROM: Vec3 = [35, -15, -1];
const R_SMALL = 3.2;
/** each interleukin: whom it goes to (0 the T4 itself, 1 the T8, 2 the B), when it leaves (s into the step), how long it flies */
const ILS = Array.from({ length: 30 }, (_, k) => {
  const to = k % 3;
  const j = Math.floor(k / 3);
  const start = to === 0 ? 2.7 + j * 0.17 : to === 1 ? 3.8 + j * 0.2 : 5.0 + j * 0.2;
  const a = k * 2.399;
  // where it leaves the T4's surface (towards its target), where it lands on the target
  const out = new THREE.Vector3(Math.cos(a) * 0.5 + (to === 0 ? 0 : 0.85), Math.sin(a) * 0.8 + (to === 1 ? 0.6 : to === 2 ? -0.6 : 0), Math.sin(a * 1.7) * 0.5).normalize();
  const land = new THREE.Vector3(-0.8 + Math.cos(a * 1.3) * 0.4, Math.sin(a * 1.3) * 0.7, Math.sin(a * 0.7) * 0.5).normalize();
  return { to, start, fly: to === 0 ? 1.5 : 2.3, out, land, lift: 2 + (k % 4) };
});
const IA = new THREE.Vector3();
const IB = new THREE.Vector3();
const IC = new THREE.Vector3();
const ID = new THREE.Vector3();

function Interleukins() {
  const pens = useMemo(() => ({ il: new Pen(null) }), []);
  useFrame(() => {
    const u = stepU("interleukins", clock.get().t);
    for (const p of ILS) {
      const f = (u - p.start) / p.fly;
      if (u < 0 || f <= 0 || f >= 1) continue;
      IA.set(...T4_AT).addScaledVector(p.out, T4_R + 0.3);
      if (p.to === 0) {
        // out into the space by the cell and back onto its own receptors
        IB.set(...T4_AT).addScaledVector(p.out, T4_R + 2.6 + p.lift * 0.4);
        IC.set(...T4_AT).addScaledVector(IB.copy(p.out).applyAxisAngle(ID.set(0, 0, 1), 0.9), T4_R + 0.3);
        IB.set(...T4_AT).addScaledVector(p.out, T4_R + 2.6 + p.lift * 0.4);
      } else {
        const at = p.to === 1 ? LT8_AT : LB_AT;
        IC.set(...at).addScaledVector(p.land, R_SMALL + 0.3);
        IB.lerpVectors(IA, IC, 0.5);
        IB.y += (p.to === 1 ? 1 : -1) * p.lift * 0.5;
        IB.z += 2;
      }
      // a quadratic curve A → B → C
      const s = THREE.MathUtils.smoothstep(f, 0, 1);
      ID.copy(IA).multiplyScalar((1 - s) * (1 - s)).addScaledVector(IB, 2 * s * (1 - s)).addScaledVector(IC, s * s);
      pens.il.ball(ID, 0.36 * (f > 0.85 ? (1 - f) / 0.15 : 1), IL_COLOR);
    }
    pens.il.done();
  });
  return (
    <Pick id="interleukin">
      <Instances tinted kind="ball" max={ILS.length} pen={pens.il} emissive={0.9} />
    </Pick>
  );
}

/** a lymphocyte coming in for the interleukins; a yellow glow once they reach it (activated) */
function Target({ which }: { which: "t8" | "b" }) {
  const g = useRef<THREE.Group>(null);
  const aura = useRef<THREE.Sprite>(null);
  const mat = useMemo(() => new THREE.SpriteMaterial({ map: dotTexture(), color: IL_COLOR, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }), []);
  const from = which === "t8" ? LT8_FROM : LB_FROM;
  const to = which === "t8" ? LT8_AT : LB_AT;
  useFrame(() => {
    const o = g.current;
    if (!o) return;
    const t = clock.get().t;
    const s = interleukinAt(t);
    o.visible = s.come > 0.001;
    o.position.set(...from).lerp(TB.set(...to), s.come);
    const k = which === "t8" ? s.t8 : s.b;
    if (aura.current) {
      aura.current.visible = k > 0.01;
      aura.current.material.opacity = 0.3 * k * (0.85 + 0.15 * Math.sin(t * 3 + (which === "b" ? 1 : 0)));
      aura.current.scale.setScalar(R_SMALL * 4.4);
    }
  });
  return (
    <group ref={g} visible={false}>
      <sprite ref={aura} material={mat} visible={false} />
      {which === "t8" ? (
        <Lymphocyte kind="T" at={[0, 0, 0]} r={R_SMALL} seed={8} pick="lt8" receptorPick="tcr" receptorK={1.6} />
      ) : (
        <Lymphocyte kind="B" at={[0, 0, 0]} r={R_SMALL} seed={2} pick="lb" receptorPick="bcr" receptorK={1.8} tip={PEPTIDE_COLOR} />
      )}
      <Label id={which === "t8" ? "lt8" : "lb"} at={[2.4, which === "t8" ? R_SMALL + 1.2 : -R_SMALL - 1.4, 0]} />
    </group>
  );
}

const W: Record<string, Tx> = {
  release: { en: "The activated T4 lymphocyte releases interleukins", fr: "Le lymphocyte T4 activé libère des interleukines", ar: "تحرر اللمفاوية T4 المنشطة أنترلوكينات" },
  reach: { en: "The interleukins activate the T4 itself, the selected T8 and B lymphocytes", fr: "Les interleukines activent le T4 lui-même et les lymphocytes T8 et B sélectionnés", ar: "تنشط الأنترلوكينات اللمفاوية T4 نفسها واللمفاويات T8 و B المنتقاة" },
  t4comes: { en: "A T4 lymphocyte whose receptors fit this peptide comes", fr: "Un lymphocyte T4 dont les récepteurs correspondent à ce peptide arrive", ar: "تقترب لمفاوية T4 توافق مستقبلاتها هذا الببتيد" },
  t4binds: { en: "It binds the macrophage: the T4 lymphocyte is activated", fr: "Il se fixe sur le macrophage : le lymphocyte T4 est activé", ar: "ترتبط بالبلعمية الكبيرة: تنشط اللمفاوية T4" },
  engulf: { en: "The macrophage engulfs the virus (phagocytosis)", fr: "Le macrophage phagocyte le virus", ar: "تبتلع البلعمية الكبيرة الفيروس (البلعمة)" },
  digest: { en: "Its lysosomes digest it into peptides", fr: "Ses lysosomes le digèrent en peptides", ar: "تهضمه جسيماتها الحالة إلى ببتيدات" },
  shows: { en: "It shows the viral peptides on its CMH II: an antigen-presenting cell", fr: "Il présente les peptides viraux sur son CMH II : une cellule présentatrice de l'antigène", ar: "تعرض الببتيدات الفيروسية على CMH II: خلية عارضة لمولد الضد" },
};
const presentSnap = () => {
  const t = clock.get().t;
  const e = presentAt(0, t);
  const l = lt4At(t);
  const il = interleukinAt(t);
  if (il.come > 0) return il.b > 0.6 ? 7 : 6;
  if (l.come > 0) return l.flash > 0.3 || l.active > 0.5 ? 5 : 4;
  return e.peptides > 0.25 ? 3 : e.digest > 0.2 ? 2 : e.come > 0.05 ? 1 : 0;
};
const STAGE_WORD = [null, "engulf", "digest", "shows", "t4comes", "t4binds", "release", "reach"] as const;
const STAGE_COLOR = ["", "#e5e5ea", "#e5e5ea", PEPTIDE_COLOR, "#e5e5ea", T4_GLOW, IL_COLOR, IL_COLOR];

export function PresentationScene() {
  const lang = useLang();
  const stage = useSyncExternalStore(clock.subscribe, presentSnap, () => 3);
  return (
    <group>
      <Macrophage at={MACRO_AT} pick="macrophage" lysoColors={["#ffb340", "#ffd98a"]}>
        <PresentedCmh2 />
      </Macrophage>
      <Pick id="virus">
        {VIRUSES.map((_, i) => (
          <Engulfed key={i} i={i} />
        ))}
      </Pick>
      <Lt4 />
      <Interleukins />
      <Target which="t8" />
      <Target which="b" />
      {STAGE_WORD[stage] && <Word at={[-1, -14.2, 2]} text={tx(W[STAGE_WORD[stage]!], lang)} color={STAGE_COLOR[stage]} h={1.15} />}
      <Label id="macrophage" at={[MACRO_AT[0] - 10.5, 7.5, 0]} />
      {stage >= 3 && <Label id="peptidecmh2" at={[MACRO_AT[0] - 8.5, -6.5, 3]} />}
    </group>
  );
}

// ── double recognition at the macrophage (nm): the T4's TCR on the peptide–CMH II, CD4 on the CMH II's β2 ──
export const CMH2_A = "#d68cff";
export const CMH2_B = "#8e5cff";
export const CD4_COLOR = "#ffb340";
const SELF_PEPTIDE = "#ffd60a";

/** a CMH II on the macrophage's membrane: two chains (α, β) each through the membrane, α2/β2 low, α1/β1 forming an open groove with a peptide */
function CmhII({ x, peptide }: { x: number; peptide: string }) {
  return (
    <group position={[x, LOW, 0]}>
      {[
        [-0.95, CMH2_A],
        [0.95, CMH2_B],
      ].map(([dx, c], i) => (
        <group key={i} position={[dx as number, 0, 0]}>
          <mesh position={[0, 1.2, 0]}>
            <cylinderGeometry args={[0.17, 0.17, 2.2, 10]} />
            {blob(c as string)}
          </mesh>
          <mesh position={[0, 3.3, 0]} scale={[0.95, 1.2, 0.95]}>
            <sphereGeometry args={[1, 22, 16]} />
            {blob(c as string)}
          </mesh>
          <mesh position={[0, 5.55, 0]} scale={[1.3, 0.82, 1.35]}>
            <sphereGeometry args={[1, 24, 16]} />
            {blob(c as string, 0.3)}
          </mesh>
        </group>
      ))}
      {/* the groove is open at both ends: a longer peptide */}
      <mesh position={[0, 6.35, 0]} rotation={[0, 0, Math.PI / 2]}>
        <capsuleGeometry args={[0.32, 3.2, 6, 12]} />
        {blob(peptide, 0.8)}
      </mesh>
    </group>
  );
}
/** CD4: four domains in a chain, from the T4's membrane down to the CMH II's β2 */
const CD4_TOP: Vec3 = [4.55, 5.6, 0];
const CD4_END: Vec3 = [2.35, -3.3, 0];
const CD4_TILT = -Math.atan2(CD4_TOP[0] - CD4_END[0], CD4_TOP[1] - CD4_END[1]);
function Cd4() {
  return (
    <group>
      <mesh position={[4.6, HIGH - 0.45, 0]}>
        <cylinderGeometry args={[0.17, 0.17, 1.1, 10]} />
        {blob(CD4_COLOR)}
      </mesh>
      {[0, 1, 2, 3].map((k) => {
        const f = k / 3;
        return (
          <mesh key={k} position={[CD4_TOP[0] + (CD4_END[0] - CD4_TOP[0]) * f, CD4_TOP[1] + (CD4_END[1] - CD4_TOP[1]) * f, -0.2]} rotation={[0, 0, CD4_TILT]} scale={[0.72, 1.18, 0.72]}>
            <sphereGeometry args={[1, 20, 14]} />
            {blob(CD4_COLOR, k === 3 ? 0.55 : 0.35)}
          </mesh>
        );
      })}
    </group>
  );
}

const S_W: Record<string, Tx> = {
  t4: { en: "Membrane of the T4 lymphocyte", fr: "Membrane du lymphocyte T4", ar: "غشاء اللمفاوية T4" },
  macro: { en: "Membrane of the macrophage", fr: "Membrane du macrophage", ar: "غشاء البلعمية الكبيرة" },
  self: { en: "Self peptide: not recognised", fr: "Peptide du soi : non reconnu", ar: "ببتيد الذات: لا يُتعرف عليه" },
  end: { en: "The TCR recognises the viral peptide and the self CMH II together; CD4 holds the CMH II", fr: "Le TCR reconnaît ensemble le peptide viral et le CMH II du soi ; le CD4 se lie au CMH II", ar: "يتعرف TCR على الببتيد الفيروسي و CMH II الذات معا؛ ويرتبط CD4 بـ CMH II" },
};
const namedSnap = () => synapse4At(clock.get().t).named;

export function Synapse4Scene() {
  const lang = useLang();
  const named = useSyncExternalStore(clock.subscribe, namedSnap, () => 6);
  const top = useRef<THREE.Group>(null);
  const glow = useRef<THREE.Sprite>(null);
  const halo = useMemo(() => new THREE.SpriteMaterial({ map: dotTexture(), color: "#ff9f0a", transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), []);
  useFrame(() => {
    const s = synapse4At(clock.get().t);
    if (top.current) top.current.position.y = 7 * (1 - s.down);
    if (glow.current) {
      glow.current.visible = s.contact > 0.01;
      glow.current.scale.setScalar(2.5 + 5 * s.contact);
    }
  });
  return (
    <group>
      <Pick id="macrophage">
        <Strip y={LOW} />
      </Pick>
      <Pick id="peptidecmh2">
        <CmhII x={0} peptide={PEPTIDE_COLOR} />
      </Pick>
      <Pick id="selfpeptide">
        <CmhII x={-11.5} peptide={SELF_PEPTIDE} />
      </Pick>
      <group ref={top}>
        <Pick id="lt4">
          <Strip y={HIGH} />
        </Pick>
        <Pick id="tcr">
          <Tcr x={0} />
        </Pick>
        <Pick id="cd4">
          <Cd4 />
        </Pick>
        <Word at={[-12, HIGH + 1.8, 0]} text={tx(S_W.t4, lang)} color={T4_GLOW} h={0.9} />
      </group>
      <sprite ref={glow} position={[0, LOW + 6.5, 1.6]} material={halo} visible={false} />
      <Word at={[-12, LOW - 1.9, 0]} text={tx(S_W.macro, lang)} color="#ffc48a" h={0.9} />
      {named > 0 && <Label side="left" id="cmh2" at={[-2.2, LOW + 2.2, 1.4]} />}
      {named > 1 && <Label side="left" id="peptidecmh2" at={[-2.3, LOW + 6.9, 0.6]} />}
      {named > 2 && <Label side="left" id="tcr" at={[-1.3, HIGH - 4.9, 0.8]} />}
      {named > 3 && <Label side="right" id="cd4" at={[5.4, HIGH - 2.4, 0.4]} />}
      {named > 4 && <Word at={[-11.5, LOW + 8.9, 0]} text={tx(S_W.self, lang)} color={SELF_PEPTIDE} h={0.75} />}
      {named > 5 && <Word at={[0, LOW - 3.4, 0]} text={tx(S_W.end, lang)} color="#ffd60a" h={0.95} />}
    </group>
  );
}

// ── the clones (µm): each activated lymphocyte divides (1 → 2 → 4), then its cells differentiate ──
export const LTC_COLOR = "#ff4fd8";
export const PLASMA_GLOW = "#c7f0ff";
type Line = "t4" | "t8" | "b";
const LINES: Line[] = ["t4", "t8", "b"];
const COL_X: Record<Line, number> = { t4: -23, t8: 0, b: 23 };
const C_R = 2.7;
const GAP = 4.1;
/** the four places of a clone (from its column's middle): top left, top right, bottom left, bottom right */
const SLOTS4: [number, number][] = [
  [-GAP, GAP],
  [GAP, GAP],
  [-GAP, -GAP],
  [GAP, -GAP],
];
/** cell j's place after g divisions: the middle of the places of the cells it will give */
function slotAt(j: number, g: number): [number, number] {
  const span = 2 ** (2 - g);
  const first = Math.floor(j / span) * span;
  let x = 0;
  let y = 0;
  for (let k = first; k < first + span; k++) {
    x += SLOTS4[k][0];
    y += SLOTS4[k][1];
  }
  return g === 0 ? [0, 0] : [x / span, y / span];
}
/** LTc granules (perforin vesicles), on one side of the cell */
const GRANULES: Vec3[] = Array.from({ length: 9 }, (_, i) => {
  const a = i * 2.399;
  const r = 0.5 + (i % 3) * 0.35;
  return [0.9 + Math.cos(a) * r * 0.6, Math.sin(a) * r, 1.0 + Math.sin(a * 1.7) * 0.5];
});

/** a small plasma cell: bigger, its nucleus to one side, its cytoplasm full of rough reticulum */
function SmallPlasma({ seed }: { seed: number }) {
  const body = useMemo(() => blobGeometry(3.5, 0.18, 21 + seed, 4), [seed]);
  const rim = useMemo(() => glowMaterial({ color: PLASMA_GLOW, power: 2.2, strength: 0.85, base: 0.03 }), []);
  return (
    <group>
      <Pick id="plasmacell" rim={0.5}>
        <mesh geometry={body}>
          <meshStandardMaterial color="#d8f2ff" transparent opacity={0.12} depthWrite={false} roughness={0.3} />
        </mesh>
        <mesh geometry={body} material={rim} scale={1.005} />
        <mesh position={[-1.9, 0.2, 0]} scale={1.25}>
          <sphereGeometry args={[1, 24, 16]} />
          <meshStandardMaterial color="#5b5bd6" emissive="#5b5bd6" emissiveIntensity={0.3} roughness={0.5} />
        </mesh>
        <RoughER center={[-0.9, 0, 0]} radii={[1.9, 2.5, 3.0]} theta={[0.7, 2.45]} phi={[-1.1, 1.1]} ribos={22} riboScale={0.09} seed={5 + seed} />
      </Pick>
    </group>
  );
}
/** a small antibody (a Y) */
function TinyY() {
  return (
    <group scale={0.62}>
      <mesh position={[0, -0.55, 0]}>
        <capsuleGeometry args={[0.16, 0.8, 4, 8]} />
        <meshStandardMaterial color={CH_COLOR} emissive={CH_COLOR} emissiveIntensity={0.5} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.32, 0.38, 0]} rotation={[0, 0, -s * 0.7]}>
          <capsuleGeometry args={[0.16, 0.7, 4, 8]} />
          <meshStandardMaterial color={VH_COLOR} emissive={VH_COLOR} emissiveIntensity={0.5} />
        </mesh>
      ))}
    </group>
  );
}
/** what each changed cell gives off: interleukins (helper T4), antibodies (plasma cell); drifting out and fading */
function GivenOff({ line, j }: { line: Line; j: number }) {
  const g = useRef<THREE.Group>(null);
  const n = 6;
  useFrame(() => {
    const o = g.current;
    if (!o) return;
    const t = clock.get().t;
    const k = clonesAt(t).change;
    o.visible = k > 0.6;
    o.children.forEach((c, i) => {
      const a = (i / n) * Math.PI * 2 + j;
      const f = (t * 0.35 + i / n + j * 0.13) % 1;
      const r = (line === "b" ? 3.8 : C_R + 0.4) + 2.6 * f;
      c.position.set(Math.cos(a) * r, Math.sin(a) * r, 0.8);
      c.rotation.set(t + i, t * 0.7, 0);
      c.scale.setScalar(Math.max(1e-3, Math.min(1, f * 5) * (1 - f)));
    });
  });
  return (
    <group ref={g} visible={false}>
      {Array.from({ length: n }, (_, i) =>
        line === "t4" ? (
          <group key={i}>
            <mesh scale={0.19}>
              <icosahedronGeometry args={[1, 2]} />
              <meshStandardMaterial color={IL_COLOR} emissive={IL_COLOR} emissiveIntensity={0.9} />
            </mesh>
          </group>
        ) : (
          <group key={i}>
            <TinyY />
          </group>
        ),
      )}
    </group>
  );
}

function CloneCell({ line, j }: { line: Line; j: number }) {
  const g = useRef<THREE.Group>(null);
  const lymph = useRef<THREE.Group>(null);
  const plasma = useRef<THREE.Group>(null);
  const gran = useRef<THREE.Group>(null);
  const aura = useRef<THREE.Sprite>(null);
  const auraMat = useMemo(() => new THREE.SpriteMaterial({ map: dotTexture(), color: LTC_COLOR, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }), []);
  useFrame(() => {
    const o = g.current;
    if (!o) return;
    const s = clonesAt(clock.get().t);
    const lo = Math.floor(s.divisions);
    const f = s.divisions - lo;
    const next = Math.min(2, f > 0.001 ? lo + 1 : lo);
    // shown once the division that makes it has begun (it starts on its parent, then moves apart)
    o.visible = j % 2 ** (2 - next) === 0;
    const a = slotAt(j, lo);
    const b = slotAt(j, Math.min(2, lo + 1));
    const m = lo >= 2 ? 0 : f;
    o.position.set(COL_X[line] + a[0] + (b[0] - a[0]) * m, a[1] + (b[1] - a[1]) * m, 0);
    const k = s.change;
    if (lymph.current) {
      // T4 grows a little, T8 grows into an LTc; B fades into a plasma cell
      lymph.current.visible = line !== "b" || k < 0.55;
      lymph.current.scale.setScalar(line === "t8" ? 1 + 0.25 * k : line === "t4" ? 1 + 0.08 * k : 1 - 0.3 * k);
    }
    if (plasma.current) {
      plasma.current.visible = line === "b" && k > 0.45;
      plasma.current.scale.setScalar(Math.max(1e-3, 0.6 + 0.4 * k));
    }
    if (gran.current) {
      gran.current.visible = line === "t8" && k > 0.05;
      gran.current.scale.setScalar(Math.max(1e-3, k));
    }
    if (aura.current) {
      aura.current.visible = line === "t8" && k > 0.05;
      aura.current.material.opacity = 0.28 * k;
      aura.current.scale.setScalar(C_R * 4.6);
    }
  });
  const pick = line === "t4" ? "lt4" : line === "t8" ? "lt8" : "lb";
  return (
    <group ref={g} visible={false}>
      {line === "t8" && <sprite ref={aura} material={auraMat} visible={false} />}
      <group ref={lymph}>
        {line === "b" ? (
          <Lymphocyte kind="B" at={[0, 0, 0]} r={C_R} seed={2 + j} pick={pick} receptorPick="bcr" receptorK={1.8} tip={PEPTIDE_COLOR} />
        ) : (
          <Lymphocyte kind="T" at={[0, 0, 0]} r={C_R} seed={line === "t4" ? 4 + j : 8 + j} pick={pick} receptorPick="tcr" receptorK={1.6} glow={line === "t4" ? T4_GLOW : undefined}>
            {line === "t8" && (
              <group ref={gran} visible={false}>
                <Pick id="ltc">
                  {GRANULES.map((p, i) => (
                    <mesh key={i} position={p} scale={0.46}>
                      <sphereGeometry args={[1, 12, 8]} />
                      <meshStandardMaterial color={LTC_COLOR} emissive={LTC_COLOR} emissiveIntensity={0.95} />
                    </mesh>
                  ))}
                </Pick>
              </group>
            )}
          </Lymphocyte>
        )}
      </group>
      {line === "b" && (
        <group ref={plasma} visible={false}>
          <SmallPlasma seed={j} />
        </group>
      )}
      {line !== "t8" && (
        <Pick id={line === "t4" ? "interleukin" : "antibody"}>
          <GivenOff line={line} j={j} />
        </Pick>
      )}
    </group>
  );
}

const C_W: Record<string, Tx> = {
  t4: { en: "T4 lymphocyte", fr: "Lymphocyte T4", ar: "اللمفاوية T4" },
  t8: { en: "T8 lymphocyte", fr: "Lymphocyte T8", ar: "اللمفاوية T8" },
  b: { en: "B lymphocyte", fr: "Lymphocyte B", ar: "اللمفاوية B" },
  lth: { en: "Helper T4 cells: more interleukins", fr: "LT4 auxiliaires : plus d'interleukines", ar: "لمفاويات T4 مساعدة: أنترلوكينات أكثر" },
  ltc: { en: "Cytotoxic T cells (LTc)", fr: "Lymphocytes T cytotoxiques (LTc)", ar: "لمفاويات T سامة (LTc)" },
  plasma: { en: "Plasma cells: antibodies", fr: "Plasmocytes : anticorps", ar: "خلايا بلازمية: أجسام مضادة" },
  divide: { en: "Under the interleukins, each selected lymphocyte multiplies: 1 → 2 → 4 (a clone)", fr: "Sous l'action des interleukines, chaque lymphocyte sélectionné se multiplie : 1 → 2 → 4 (un clone)", ar: "بتأثير الأنترلوكينات تتكاثر كل لمفاوية منتقاة: 1 → 2 → 4 (لمة)" },
  change: { en: "Then they differentiate into effector cells", fr: "Puis ils se différencient en cellules effectrices", ar: "ثم تتمايز إلى خلايا منفذة" },
};
const RESULT: Record<Line, [string, string]> = { t4: ["lth", T4_GLOW], t8: ["ltc", LTC_COLOR], b: ["plasma", PLASMA_GLOW] };
const HEAD_COLOR: Record<Line, string> = { t4: T4_GLOW, t8: "#8ff0d0", b: "#9fd4ff" };
const cloneSnap = () => {
  const s = clonesAt(clock.get().t);
  return s.change > 0.6 ? 2 : 1;
};

export function ClonesScene() {
  const lang = useLang();
  const stage = useSyncExternalStore(clock.subscribe, cloneSnap, () => 2);
  return (
    <group>
      {LINES.map((line) => (
        <group key={line}>
          {[0, 1, 2, 3].map((j) => (
            <CloneCell key={j} line={line} j={j} />
          ))}
          <Word at={[COL_X[line], 10.4, 0]} text={tx(C_W[line], lang)} color={HEAD_COLOR[line]} h={1.05} />
          {stage === 2 && <Word at={[COL_X[line], -9.8, 0]} text={tx(C_W[RESULT[line][0]], lang)} color={RESULT[line][1]} h={0.95} />}
        </group>
      ))}
      <Word at={[0, -13.4, 0]} text={tx(stage === 2 ? C_W.change : C_W.divide, lang)} color={IL_COLOR} h={1.05} />
      {stage === 2 && <Label id="ltc" at={[COL_X.t8 + GAP + 2, GAP + 3.6, 1]} />}
      {stage === 2 && <Label id="plasmacell" at={[COL_X.b + GAP + 2, GAP + 4.2, 1]} />}
      {stage === 2 && <Label id="lth" at={[COL_X.t4 + GAP + 2, GAP + 3.4, 1]} />}
    </group>
  );
}
