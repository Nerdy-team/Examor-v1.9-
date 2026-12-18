"use client";
// The cell-mediated response — recognition (units: µm). A virus infects a body cell: it enters, is copied inside, and
// pieces of its proteins (viral peptides) are shown on the cell's CMH I. A healthy cell beside it shows only its own
// CMH I. A T8 lymphocyte passes the healthy cell and binds the infected one. Then (units: nm) the double recognition: its
// receptor (TCR) binds the viral peptide and the self CMH I together, CD8 holding the CMH I.

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, useSyncExternalStore } from "react";
import * as THREE from "three";
import { clock } from "../../core/clock";
import type { Tx, Vec3 } from "../../core/lesson";
import { rng } from "../../core/math";
import { tx, useLang } from "../../i18n";
import { textMaterial } from "../../view3d/inst";
import { Label } from "../../view3d/Label";
import { blobGeometry, spreadOnSphere } from "../../view3d/geometry";
import { Pick } from "../../view3d/Pick";
import { BodyCell, CMH1_COLOR, Lymphocyte, Markers } from "../immunity/cells";
import { dotTexture } from "../../view3d/materials";
import { infectionAt, lt8At, synapseAt } from "./timing";

export const VIRUS_COLOR = "#2f4bd6";
export const SPIKE_COLOR = "#ff5a4a";
export const PEPTIDE_COLOR = "#ff375f";

function Word({ at, text, color, h }: { at: Vec3; text: string; color: string; h: number }) {
  const m = useMemo(() => textMaterial(text, color, 56), [text, color]);
  return <sprite position={at} material={m} scale={[h * (m.userData.aspect as number), h, 1]} renderOrder={6} />;
}

/** a virus: a glowing round body, spikes with red tips */
export function Virus({ r = 1 }: { r?: number }) {
  const body = useMemo(() => blobGeometry(r, r * 0.08, 7, 3), [r]);
  const spikes = useMemo(() => spreadOnSphere(14, r, 3, 0.2), [r]);
  return (
    <group>
      <mesh geometry={body}>
        <meshStandardMaterial color={VIRUS_COLOR} emissive={VIRUS_COLOR} emissiveIntensity={0.55} roughness={0.4} />
      </mesh>
      {spikes.map((p, i) => {
        const n = new THREE.Vector3(...p).normalize();
        const tip = n.clone().multiplyScalar(r * 1.42);
        const mid = n.clone().multiplyScalar(r * 1.18);
        return (
          <group key={i}>
            <mesh position={mid} quaternion={new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n)} scale={[r * 0.06, r * 0.42, r * 0.06]}>
              <cylinderGeometry args={[1, 1, 1, 6]} />
              <meshStandardMaterial color="#9fb3ff" emissive="#9fb3ff" emissiveIntensity={0.3} />
            </mesh>
            <mesh position={tip} scale={r * 0.16}>
              <sphereGeometry args={[1, 10, 8]} />
              <meshStandardMaterial color={SPIKE_COLOR} emissive={SPIKE_COLOR} emissiveIntensity={0.6} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

// ── the infected cell and the healthy one ──
export const INFECTED: Vec3 = [-7, 0, 0];
export const HEALTHY: Vec3 = [16, 1.5, -2];
const CELL_R = 6;
const N_CMH = 26;
const CMH_SEED = 3;
/** the viruses: from up left onto the cell, then in */
const VIRUSES = (() => {
  const r = rng(29);
  return Array.from({ length: 4 }, (_, i) => {
    const d = new THREE.Vector3(-0.7 + r() * 0.5, 0.5 + r() * 0.4, 0.4 + r() * 0.3).normalize();
    return { from: d.clone().multiplyScalar(14).add(new THREE.Vector3(-2.5 * i, 0, 0)), touch: d.clone().multiplyScalar(CELL_R + 1.1), inside: d.clone().multiplyScalar(2.6), delay: i * 0.25 };
  });
})();
/** the virus's copies inside the cell */
const COPIES: Vec3[] = (() => {
  const r = rng(41);
  return Array.from({ length: 10 }, () => {
    const d = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize().multiplyScalar(2.2 + r() * 2);
    return [d.x, d.y, d.z] as Vec3;
  });
})();
/** the CMH I that hold a viral peptide: every other one, shown one after the other */
const LOADED = (() => {
  const spots = spreadOnSphere(N_CMH, CELL_R + 0.05, CMH_SEED, 0.25);
  const k = CELL_R / 6;
  return spots
    .map((p, i) => ({ p, i }))
    .filter(({ i }) => i % 2 === 0)
    .map(({ p }) => {
      const n = new THREE.Vector3(...p).normalize();
      const head = new THREE.Vector3(...p).addScaledVector(n, (0.7 + 0.25 + 0.3) * k);
      return [head.x, head.y, head.z] as Vec3;
    });
})();

const V = new THREE.Vector3();
function Viruses() {
  const g = useRef<THREE.Group>(null);
  useFrame(() => {
    const o = g.current;
    if (!o) return;
    const s = infectionAt(clock.get().t);
    o.children.forEach((c, i) => {
      const v = VIRUSES[i];
      const come = Math.min(1, Math.max(0, s.come * 1.2 - v.delay));
      V.copy(v.from).lerp(v.touch, come).lerp(v.inside, s.enter);
      c.position.copy(V);
      c.visible = s.come > 0.001 && s.enter < 0.98;
      c.scale.setScalar(1 - 0.5 * s.enter);
    });
  });
  return (
    <group ref={g} position={INFECTED}>
      {VIRUSES.map((_, i) => (
        <group key={i} visible={false}>
          <Virus r={0.9} />
          {i === 0 && <Label id="virus" at={[0, 1.6, 0]} />}
        </group>
      ))}
    </group>
  );
}
function Copies() {
  const g = useRef<THREE.Group>(null);
  useFrame(() => {
    const o = g.current;
    if (!o) return;
    const k = infectionAt(clock.get().t).copies;
    o.children.forEach((c, i) => {
      const s = Math.min(1, Math.max(0, k * COPIES.length - i));
      c.visible = s > 0.01;
      c.scale.setScalar(Math.max(1e-3, s * 0.42));
    });
  });
  return (
    <group ref={g}>
      {COPIES.map((p, i) => (
        <group key={i} position={p} visible={false}>
          <Virus r={1} />
        </group>
      ))}
    </group>
  );
}
/** the viral peptides on the infected cell's CMH I (red, on top of each head) */
function Peptides() {
  const g = useRef<THREE.Group>(null);
  useFrame(() => {
    const o = g.current;
    if (!o) return;
    const k = infectionAt(clock.get().t).peptides;
    o.children.forEach((c, i) => {
      const s = Math.min(1, Math.max(0, k * LOADED.length - i));
      c.visible = s > 0.01;
      c.scale.setScalar(Math.max(1e-3, s * 0.38));
    });
  });
  return (
    <group ref={g}>
      {LOADED.map((p, i) => (
        <mesh key={i} position={p} visible={false}>
          <sphereGeometry args={[1, 12, 8]} />
          <meshStandardMaterial color={PEPTIDE_COLOR} emissive={PEPTIDE_COLOR} emissiveIntensity={0.8} />
        </mesh>
      ))}
    </group>
  );
}

// ── the T8 lymphocyte: past the healthy cell, onto the infected one ──
const T_R = 3.6;
const T_FROM: Vec3 = [25, 13, 1];
const T_HEALTHY: Vec3 = [HEALTHY[0] + 5.4, HEALTHY[1] + 5.6, 1];
/** on the infected cell's upper right, clear of the healthy cell */
const T_INFECTED: Vec3 = [INFECTED[0] + (CELL_R + T_R - 0.4) * Math.cos(0.62), INFECTED[1] + (CELL_R + T_R - 0.4) * Math.sin(0.62), 1.5];
const TA = new THREE.Vector3();
const TB = new THREE.Vector3();
function Lt8() {
  const g = useRef<THREE.Group>(null);
  const flash = useRef<THREE.Sprite>(null);
  const halo = useMemo(() => new THREE.SpriteMaterial({ map: dotTexture(), color: "#ff9f0a", transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), []);
  useFrame(() => {
    const o = g.current;
    if (!o) return;
    const s = lt8At(clock.get().t);
    o.visible = s.come > 0.001;
    TA.set(...T_FROM).lerp(TB.set(...T_HEALTHY), s.come);
    TA.lerp(TB.set(...T_INFECTED), s.go);
    o.position.copy(TA);
    if (flash.current) {
      flash.current.visible = s.flash > 0.01;
      flash.current.scale.setScalar(4 + 10 * s.flash);
    }
  });
  return (
    <>
      <group ref={g} visible={false}>
        <Lymphocyte kind="T" at={[0, 0, 0]} r={T_R} seed={8} pick="lt8" receptorPick="tcr" receptorK={1.6} />
        <Label id="lt8" at={[0, T_R + 1.2, 0]} />
      </group>
      <sprite ref={flash} position={[INFECTED[0] + (CELL_R + 0.3) * Math.cos(0.62), INFECTED[1] + (CELL_R + 0.3) * Math.sin(0.62), 3]} material={halo} visible={false} />
    </>
  );
}

const W: Record<string, Tx> = {
  passes: { en: "The T8 lymphocyte touches the healthy cell: nothing happens", fr: "Le lymphocyte T8 touche la cellule saine : rien ne se passe", ar: "تلمس اللمفاوية T8 الخلية السليمة: لا يحدث شيء" },
  binds: { en: "It binds the infected cell: recognised", fr: "Il se fixe sur la cellule infectée : reconnue", ar: "ترتبط بالخلية المصابة: تعرفت عليها" },
  shows: { en: "It shows viral peptides on its CMH I", fr: "Elle présente des peptides viraux sur son CMH I", ar: "تعرض ببتيدات فيروسية على CMH I" },
  copies: { en: "The virus is copied inside the cell", fr: "Le virus est copié dans la cellule", ar: "يتضاعف الفيروس داخل الخلية" },
};
const stageSnap = () => {
  const t = clock.get().t;
  const s = infectionAt(t);
  const l = lt8At(t);
  return l.flash > 0.3 || l.go >= 1 ? 4 : l.come > 0.6 ? 3 : s.peptides > 0.5 ? 2 : s.copies > 0.3 ? 1 : 0;
};

export function InfectionScene() {
  const lang = useLang();
  const stage = useSyncExternalStore(clock.subscribe, stageSnap, () => 2);
  return (
    <group>
      <BodyCell at={INFECTED} r={CELL_R} pick="infectedcell">
        <Markers r={CELL_R + 0.05} n={N_CMH} kind="cmh1" seed={CMH_SEED} pick="cmh1" tint={CMH1_COLOR} />
        {/* inside the cell, turning with it */}
        <Pick id="virus">
          <Copies />
        </Pick>
        <Pick id="peptidecmh">
          <Peptides />
        </Pick>
      </BodyCell>
      <Pick id="virus">
        <Viruses />
      </Pick>
      <Lt8 />
      <BodyCell at={HEALTHY} r={5.5} pick="healthycell">
        <Markers r={5.55} n={22} kind="cmh1" seed={9} pick="cmh1" tint={CMH1_COLOR} />
      </BodyCell>
      {stage >= 1 && stage <= 2 && <Word at={[INFECTED[0], -9.6, 0]} text={tx(stage === 2 ? W.shows : W.copies, lang)} color={stage === 2 ? PEPTIDE_COLOR : "#c7d0ff"} h={0.95} />}
      {stage >= 3 && <Word at={[3, -12.4, 0]} text={tx(stage === 4 ? W.binds : W.passes, lang)} color={stage === 4 ? "#ff9f0a" : "#e5e5ea"} h={1.05} />}
      <Label id="infectedcell" at={[INFECTED[0] - 3, CELL_R + 1.6, 0]} />
      <Label id="healthycell" at={[HEALTHY[0], 7.4, 0]} />
      {stage >= 2 && <Label id="peptidecmh" at={[INFECTED[0] + LOADED[2][0], LOADED[2][1], LOADED[2][2]]} />}
    </group>
  );
}

// ── double recognition (a diagram of the molecules between the two cells) ──
export const LOW = -7.5;
export const HIGH = 7.5;
const A3 = "#ff6a3d";
const A12 = "#ffc46b";
const B2M = "#64d2ff";
export const TCR_A = "#30d158";
export const TCR_B = "#4fb3ff";
const CD8_COLOR = "#bf5af2";
const SELF_PEPTIDE = "#ffd60a";

/** a strip of membrane (a bilayer seen side on) at height y */
export function Strip({ y }: { y: number }) {
  const heads = useMemo(() => {
    const out: Vec3[] = [];
    for (let x = -17; x <= 17; x += 0.7)
      for (const z of [-0.8, 0, 0.8]) {
        out.push([x + (z === 0 ? 0.35 : 0), y + 0.6, z]);
        out.push([x + (z === 0 ? 0.35 : 0), y - 0.6, z]);
      }
    return out;
  }, [y]);
  return (
    <group>
      <instancedMesh
        ref={(m) => {
          if (!m || m.userData.done) return;
          const M = new THREE.Matrix4();
          heads.forEach((p, i) => m.setMatrixAt(i, M.makeScale(0.34, 0.34, 0.34).setPosition(...p)));
          m.instanceMatrix.needsUpdate = true;
          m.userData.done = true;
        }}
        args={[new THREE.IcosahedronGeometry(1, 2), undefined, heads.length]}
      >
        <meshPhysicalMaterial color="#c4243d" roughness={0.3} clearcoat={0.8} emissive="#300409" />
      </instancedMesh>
      <mesh position={[0, y, 0]}>
        <boxGeometry args={[35, 0.85, 2]} />
        <meshStandardMaterial color="#dc9f24" emissive="#5a3a00" roughness={0.6} />
      </mesh>
    </group>
  );
}
export const blob = (color: string, glow = 0.35) => <meshStandardMaterial color={color} emissive={color} emissiveIntensity={glow} roughness={0.4} />;

/** a CMH I on the infected cell's membrane: α3 near the membrane with β2-microglobulin, the α1–α2 platform, a peptide in its groove */
function CmhI({ x, peptide }: { x: number; peptide: string }) {
  return (
    <group position={[x, LOW, 0]}>
      <mesh position={[-0.2, 1.4, 0]}>
        <cylinderGeometry args={[0.18, 0.18, 2.4, 10]} />
        {blob(A3)}
      </mesh>
      <mesh position={[-0.3, 3.4, 0]} scale={[1.15, 1.45, 1.05]}>
        <sphereGeometry args={[1, 24, 16]} />
        {blob(A3)}
      </mesh>
      <mesh position={[-2.0, 3.3, 0.3]} scale={0.95}>
        <sphereGeometry args={[1, 22, 14]} />
        {blob(B2M)}
      </mesh>
      <mesh position={[0.4, 5.6, 0]} scale={[2.5, 0.85, 1.7]}>
        <sphereGeometry args={[1, 28, 16]} />
        {blob(A12, 0.3)}
      </mesh>
      <mesh position={[0.4, 6.35, 0]} rotation={[0, 0, Math.PI / 2]}>
        <capsuleGeometry args={[0.32, 2.4, 6, 12]} />
        {blob(peptide, 0.8)}
      </mesh>
    </group>
  );
}
/** a T receptor (two chains, α and β, each a constant and a variable domain) hanging from the membrane at HIGH */
export function Tcr({ x = 0.4 }: { x?: number }) {
  return (
    <group>
      {[
        [-0.75, TCR_A],
        [0.75, TCR_B],
      ].map(([dx, c], i) => (
        <group key={i} position={[x + (dx as number), HIGH, 0]}>
          <mesh position={[0, -2.0, 0]}>
            <cylinderGeometry args={[0.16, 0.16, 3.8, 10]} />
            {blob(c as string)}
          </mesh>
          <mesh position={[0, -4.9, 0]} scale={[0.75, 1.05, 0.75]}>
            <sphereGeometry args={[1, 20, 14]} />
            {blob(c as string)}
          </mesh>
          <mesh position={[0, -7.35, 0]} scale={[0.72, 0.95, 0.72]}>
            <sphereGeometry args={[1, 20, 14]} />
            {blob(c as string, 0.5)}
          </mesh>
        </group>
      ))}
    </group>
  );
}
/** the T8's receptor and CD8, hanging from its membrane */
function TcrAndCd8() {
  return (
    <group>
      <Tcr />
      {/* CD8: from the T8's membrane down to the CMH's α3 */}
      <group position={[4.4, HIGH, 0]}>
        <mesh position={[0, -2.6, 0]}>
          <cylinderGeometry args={[0.18, 0.18, 5, 10]} />
          {blob(CD8_COLOR)}
        </mesh>
        <mesh position={[-1.725, -8.2, -0.3]} rotation={[0, 0, -0.494]}>
          <cylinderGeometry args={[0.18, 0.18, 7.27, 10]} />
          {blob(CD8_COLOR)}
        </mesh>
        <mesh position={[-3.45, -11.4, -0.5]} scale={0.7}>
          <sphereGeometry args={[1, 18, 12]} />
          {blob(CD8_COLOR, 0.5)}
        </mesh>
      </group>
    </group>
  );
}

const S_W: Record<string, Tx> = {
  t8: { en: "Membrane of the T8 lymphocyte", fr: "Membrane du lymphocyte T8", ar: "غشاء اللمفاوية T8" },
  cell: { en: "Membrane of the infected cell", fr: "Membrane de la cellule infectée", ar: "غشاء الخلية المصابة" },
  self: { en: "Self peptide: not recognised", fr: "Peptide du soi : non reconnu", ar: "ببتيد الذات: لا يُتعرف عليه" },
  end: { en: "The TCR recognises the viral peptide and the self CMH I together: double recognition", fr: "Le TCR reconnaît ensemble le peptide viral et le CMH I du soi : double reconnaissance", ar: "يتعرف TCR على الببتيد الفيروسي و CMH I الذات معا: التعرف المزدوج" },
};
const namedSnap = () => synapseAt(clock.get().t).named;

export function SynapseScene() {
  const lang = useLang();
  const named = useSyncExternalStore(clock.subscribe, namedSnap, () => 6);
  const top = useRef<THREE.Group>(null);
  const glow = useRef<THREE.Sprite>(null);
  const halo = useMemo(() => new THREE.SpriteMaterial({ map: dotTexture(), color: "#ff9f0a", transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), []);
  useFrame(() => {
    const s = synapseAt(clock.get().t);
    if (top.current) top.current.position.y = 7 * (1 - s.down);
    if (glow.current) {
      glow.current.visible = s.contact > 0.01;
      glow.current.scale.setScalar(2.5 + 5 * s.contact);
    }
  });
  return (
    <group>
      <Pick id="infectedcell">
        <Strip y={LOW} />
      </Pick>
      <Pick id="peptidecmh">
        <CmhI x={0} peptide={PEPTIDE_COLOR} />
      </Pick>
      <Pick id="selfpeptide">
        <CmhI x={-11} peptide={SELF_PEPTIDE} />
      </Pick>
      <group ref={top}>
        <Pick id="lt8">
          <Strip y={HIGH} />
        </Pick>
        <Pick id="tcr">
          <TcrAndCd8 />
        </Pick>
        <Word at={[-12, HIGH + 1.8, 0]} text={tx(S_W.t8, lang)} color="#8ff0d0" h={0.9} />
      </group>
      <sprite ref={glow} position={[0.4, LOW + 6.5, 1.6]} material={halo} visible={false} />
      <Word at={[-12, LOW - 1.9, 0]} text={tx(S_W.cell, lang)} color="#ff8a80" h={0.9} />
      {named > 0 && <Label side="left" id="cmh1" at={[-0.7, LOW + 2.4, 1.4]} />}
      {named > 1 && <Label side="left" id="peptidecmh" at={[-0.9, LOW + 6.9, 0.6]} />}
      {named > 2 && <Label side="left" id="tcr" at={[-0.9, HIGH - 4.9, 0.8]} />}
      {named > 3 && <Label side="right" id="cd8" at={[4.7, HIGH - 3.0, 0.4]} />}
      {named > 4 && <Word at={[-11, LOW + 8.6, 0]} text={tx(S_W.self, lang)} color={SELF_PEPTIDE} h={0.75} />}
      {named > 5 && <Word at={[0, LOW - 3.4, 0]} text={tx(S_W.end, lang)} color="#ffd60a" h={0.95} />}
    </group>
  );
}
