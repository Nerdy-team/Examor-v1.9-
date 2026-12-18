"use client";
// Self and non-self — what the plasma membrane is made of. Red cells (no nucleus, no organelles: their membrane is
// all they have besides haemoglobin) put in water swell into spheres and burst: the haemoglobin leaves, the pale empty
// membranes ("ghosts") are kept (units: µm). Analysed (dry mass): proteins 52 %, lipids 40 %, sugars 8 % (a chart, with
// a molecule of each kind). Gorter and Grendel: the red cells' lipids, spread on water, make a film one molecule thick
// (heads in the water, tails up) twice the cells' surface: in the membrane they are in two layers; the film folds over
// onto itself, tails against tails, into a bilayer of the cells' surface.

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, useSyncExternalStore } from "react";
import * as THREE from "three";
import { clock } from "../../core/clock";
import type { Tx, Vec3 } from "../../core/lesson";
import { lerp, ramp, rng } from "../../core/math";
import { tx, useLang } from "../../i18n";
import { BALL, textMaterial } from "../../view3d/inst";
import { Label } from "../../view3d/Label";
import { dotTexture } from "../../view3d/materials";
import { Pick } from "../../view3d/Pick";
import { RBC_COLOR } from "../immunity/cells";
import { Phospholipid } from "./lipid";
import { Globule } from "./membrane";
import * as A from "./membraneArt";
import { ghostWord, redCellAt, sliceAt, troughAt } from "./timing";

export const GHOST_COLOR = "#ff9aa8";
export const HB_COLOR = "#d0202f";
export const PROTEIN_COLOR = A.INTEGRAL_COLOR;
export const LIPID_COLOR = "#e0563c";

const W: Record<string, Tx> = {
  water: { en: "Red cells in pure water", fr: "Hématies dans l'eau pure", ar: "كريات حمراء في ماء مقطر" },
  burst: { en: "Haemolysis: the haemoglobin leaves", fr: "Hémolyse : l'hémoglobine sort", ar: "انحلال الدم: يخرج الهيموغلوبين" },
  ghost: { en: "Ghosts: the membranes alone, collected", fr: "Fantômes : les membranes seules, récupérées", ar: "الأشباح: الأغشية وحدها تُجمع" },
  dry: { en: "Red-cell membranes (dry mass)", fr: "Membranes d'hématies (masse sèche)", ar: "أغشية الكريات الحمراء (الكتلة الجافة)" },
  proteins: { en: "Proteins", fr: "Protéines", ar: "بروتينات" },
  lipids: { en: "Lipids", fr: "Lipides", ar: "ليبيدات" },
  sugars: { en: "Sugars", fr: "Glucides", ar: "سكريات" },
  surface: { en: "Surface of the red cells: S", fr: "Surface des hématies : S", ar: "مساحة سطح الكريات: S" },
  film: { en: "Lipid film on water: 2 S", fr: "Film de lipides sur l'eau : 2 S", ar: "غشاء الليبيدات على الماء: 2S" },
  bilayer: { en: "Folded: two layers, of area S", fr: "Replié : deux couches, de surface S", ar: "بعد الطي: طبقتان مساحتهما S" },
};

function Word({ at, text, color, h }: { at: Vec3; text: string; color: string; h: number }) {
  const m = useMemo(() => textMaterial(text, color, 56), [text, color]);
  return <sprite position={at} material={m} scale={[h * (m.userData.aspect as number), h, 1]} renderOrder={6} />;
}

// ── red cells bursting ──
const RBC_R = 3.9;
const SPHERE_R = 3.3;
const PROFILE = 40;
/** a red cell's outline (biconcave, Evans–Fung) and the sphere it swells into: the same points, so one morphs into the other */
function lathe(sphere: boolean): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [];
  for (let k = 0; k <= PROFILE; k++) {
    const s = k / PROFILE;
    const rho = Math.sin(Math.PI * s);
    if (sphere) pts.push(new THREE.Vector2(SPHERE_R * rho, SPHERE_R * Math.cos(Math.PI * s)));
    else {
      const z = 0.5 * RBC_R * Math.sqrt(Math.max(0, 1 - rho * rho)) * (0.207 + 2.003 * rho * rho - 1.123 * rho ** 4);
      pts.push(new THREE.Vector2(Math.max(1e-3, RBC_R * rho), s < 0.5 ? z + 0.02 : -z - 0.02));
    }
  }
  return new THREE.LatheGeometry(pts, 56);
}
let rbcGeo: THREE.LatheGeometry | null = null;
let rbcFlat: THREE.LatheGeometry | null = null;
/** a red cell's shape that does not change (no morph) */
export const redCellShape = () => (rbcFlat ??= lathe(false));
export function redCellGeometry() {
  if (rbcGeo) return rbcGeo;
  const g = lathe(false);
  const s = lathe(true);
  g.morphAttributes.position = [s.attributes.position];
  g.morphAttributes.normal = [s.attributes.normal];
  rbcGeo = g;
  return g;
}

const RED_CELLS: { c: Vec3; rot: Vec3 }[] = (() => {
  const r = rng(33);
  const at: [number, number][] = [
    [-15, 6],
    [-5, 9],
    [6, 7],
    [16, 5],
    [-11, -3],
    [0, -1],
    [11, -4],
    [-4, -10],
    [8, -12],
  ];
  return at.map(([x, y]) => ({ c: [x, y, (r() - 0.5) * 4] as Vec3, rot: [0.9 + r() * 1.2, r() * 3, r() * 0.6] as Vec3 }));
})();
const HB = 70;
const HB_DIR = RED_CELLS.map((_, i) => {
  const r = rng(200 + i);
  return Array.from({ length: HB }, () => new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize().multiplyScalar(0.4 + r()));
});
const RED = new THREE.Color(RBC_COLOR);
const GHOST = new THREE.Color(GHOST_COLOR);

// changed every frame: made once, outside React
let ghostParts: { mats: THREE.MeshPhysicalMaterial[]; hb: THREE.BufferGeometry; hbMat: THREE.PointsMaterial } | null = null;
function ghosts() {
  if (ghostParts) return ghostParts;
  const hb = new THREE.BufferGeometry();
  hb.setAttribute("position", new THREE.BufferAttribute(new Float32Array(RED_CELLS.length * HB * 3), 3));
  ghostParts = {
    mats: RED_CELLS.map(() => new THREE.MeshPhysicalMaterial({ color: RED.clone(), roughness: 0.3, clearcoat: 0.6, transparent: true, opacity: 1, emissive: RED.clone().multiplyScalar(0.15) })),
    hb,
    hbMat: new THREE.PointsMaterial({ color: HB_COLOR, size: 0.9, map: dotTexture(), transparent: true, depthWrite: false, opacity: 0.9 }),
  };
  return ghostParts;
}

const P = new THREE.Vector3();
function RedCell({ i }: { i: number }) {
  const m = useRef<THREE.Mesh>(null);
  useFrame(() => {
    const mesh = m.current;
    if (!mesh?.morphTargetInfluences) return;
    const { swell, burst } = redCellAt(i, clock.get().t);
    // swollen, then (burst) a little slack again: an empty, wrinkled bag
    mesh.morphTargetInfluences[0] = swell * (1 - 0.35 * burst);
    const mat = ghosts().mats[i];
    mat.color.copy(RED).lerp(GHOST, burst);
    mat.emissive.copy(mat.color).multiplyScalar(0.15 + 0.5 * burst);
    mat.opacity = 1 - 0.55 * burst;
    mat.depthWrite = burst < 0.5;
    const s = 1 + 0.04 * Math.sin(clock.get().t * 3 + i) * swell * (1 - burst);
    mesh.scale.setScalar(s);
  });
  const c = RED_CELLS[i];
  // (its morph weights made once the geometry is on it)
  return <mesh ref={m} position={c.c} rotation={c.rot} geometry={redCellGeometry()} material={ghosts().mats[i]} onUpdate={(self) => self.updateMorphTargets()} />;
}

export function GhostsScene() {
  const lang = useLang();
  const word = useSyncExternalStore(clock.subscribe, () => ghostWord(clock.get().t), () => 2);
  useFrame(() => {
    const t = clock.get().t;
    const { hb, hbMat } = ghosts();
    const pos = hb.attributes.position as THREE.BufferAttribute;
    let k = 0;
    let out = 0;
    RED_CELLS.forEach((c, i) => {
      const { burst } = redCellAt(i, t);
      out = Math.max(out, burst);
      HB_DIR[i].forEach((d) => {
        // inside the cell, then out through the burst membrane and away
        P.copy(d).multiplyScalar(lerp(2.2, 7.5, burst) * (burst > 0 ? 1 : 0.9));
        pos.setXYZ(k++, c.c[0] + P.x, c.c[1] + P.y, c.c[2] + P.z);
      });
    });
    pos.needsUpdate = true;
    const last = redCellAt(RED_CELLS.length - 1, t).burst;
    hbMat.opacity = out > 0 ? 0.9 * (1 - 0.75 * last) : 0;
  });
  const words = [W.water, W.burst, W.ghost];
  return (
    <group>
      <Pick id="rbc">
        {RED_CELLS.map((_, i) => (
          <RedCell key={i} i={i} />
        ))}
      </Pick>
      <Pick id="haemoglobin">
        <points geometry={ghosts().hb} material={ghosts().hbMat} frustumCulled={false} />
      </Pick>
      <Word at={[0, -17, 2]} text={tx(words[word], lang)} color={word === 2 ? "#ffd9dc" : word === 1 ? "#ff6b6b" : "#9fd0ff"} h={1.7} />
      <Label id="rbc" at={[RED_CELLS[1].c[0], RED_CELLS[1].c[1] + 3, RED_CELLS[1].c[2]]} visible={word === 0} />
      <Label id="haemoglobin" at={[RED_CELLS[5].c[0] + 4, RED_CELLS[5].c[1] + 3, 0]} visible={word === 1} />
      <Label id="ghost" at={[RED_CELLS[5].c[0], RED_CELLS[5].c[1] + 3, RED_CELLS[5].c[2]]} visible={word === 2} />
    </group>
  );
}

// ── the analysis ──
export const SLICES = [
  { id: "memproteins", word: W.proteins, pc: 52, color: PROTEIN_COLOR },
  { id: "memlipids", word: W.lipids, pc: 40, color: LIPID_COLOR },
  { id: "memsugars", word: W.sugars, pc: 8, color: A.SUGAR_COLOR },
] as const;
const R_OUT = 6;
const R_IN = 3;
const H = 1.4;
const sliceGeo = new Map<number, THREE.ExtrudeGeometry>();
/** where the chart starts: the proteins on the left, the lipids on the right, the sugars at the back */
const START = (86.4 * Math.PI) / 180;
function sliceGeometry(i: number): THREE.ExtrudeGeometry {
  const hit = sliceGeo.get(i);
  if (hit) return hit;
  const a0 = START + (SLICES.slice(0, i).reduce((s, x) => s + x.pc, 0) / 100) * Math.PI * 2 + 0.02;
  const a1 = START + (SLICES.slice(0, i + 1).reduce((s, x) => s + x.pc, 0) / 100) * Math.PI * 2 - 0.02;
  const sh = new THREE.Shape();
  sh.absarc(0, 0, R_OUT, a0, a1, false);
  sh.absarc(0, 0, R_IN, a1, a0, true);
  const g = new THREE.ExtrudeGeometry(sh, { depth: 1, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.08, bevelSegments: 3, curveSegments: 64 });
  g.rotateX(-Math.PI / 2);
  sliceGeo.set(i, g);
  return g;
}
const midAngle = (i: number) => START + ((SLICES.slice(0, i).reduce((s, x) => s + x.pc, 0) + SLICES[i].pc / 2) / 100) * Math.PI * 2;
/** a slice's middle, out from the centre by r (the chart lies flat: its angles turn from +x toward −z) */
const around = (i: number, r: number, y: number): Vec3 => [Math.cos(midAngle(i)) * r, y, -Math.sin(midAngle(i)) * r];

function Slice({ i }: { i: number }) {
  const g = useRef<THREE.Group>(null);
  const mat = useMemo(() => new THREE.MeshPhysicalMaterial({ color: SLICES[i].color, roughness: 0.3, clearcoat: 0.8, emissive: new THREE.Color(SLICES[i].color).multiplyScalar(0.2) }), [i]);
  useFrame(() => {
    const o = g.current;
    if (!o) return;
    const k = sliceAt(i, clock.get().t);
    o.visible = k > 0.001;
    o.scale.set(1, Math.max(1e-3, k * H), 1);
    const [x, , z] = around(i, 0.35 * k, 0);
    o.position.set(x, 0, z);
  });
  return (
    <group ref={g}>
      <mesh geometry={sliceGeometry(i)} material={mat} />
    </group>
  );
}
const shownSnap = () => SLICES.filter((_, i) => sliceAt(i, clock.get().t) > 0.7).length;

/** a short chain of sugars (the chart's molecule of sugars) */
function SugarBeads() {
  const list = useMemo(() => A.beads([0, 0, 0], A.GLYCO_CHAIN), []);
  return (
    <>
      {list.map((b, k) => (
        <mesh key={k} position={b.p} scale={A.BEAD_R} geometry={BALL}>
          <meshPhysicalMaterial color={A.SUGAR_COLOR} roughness={0.25} clearcoat={0.9} emissive={A.SUGAR_COLOR} emissiveIntensity={0.25} />
        </mesh>
      ))}
    </>
  );
}

export function AnalysisScene() {
  const lang = useLang();
  const n = useSyncExternalStore(clock.subscribe, shownSnap, () => SLICES.length);
  return (
    <group>
      <Word at={[0, -1.4, R_OUT + 2.6]} text={tx(W.dry, lang)} color="#e5e5ea" h={0.8} />
      {SLICES.map((s, i) => (
        <Pick key={s.id} id={s.id}>
          <Slice i={i} />
          {i < n && (
            <>
              <Word at={around(i, (R_OUT + R_IN) / 2, H + 1.9)} text={`${s.pc} %`} color="#ffffff" h={0.85} />
              <Word at={around(i, R_OUT + 3.6, 4.4)} text={tx(s.word, lang)} color={s.color} h={0.8} />
              <group position={around(i, R_OUT + 3.6, 1.2)}>
                {i === 0 && <Globule geometry={A.glycoGeometry()} color={PROTEIN_COLOR} />}
                {i === 1 && (
                  <group scale={1.1} position={[0, 1.4, 0]}>
                    <Phospholipid />
                  </group>
                )}
                {i === 2 && (
                  <group scale={1.1} position={[0, -0.8, 0]}>
                    <SugarBeads />
                  </group>
                )}
              </group>
              <Label id={s.id} at={around(i, R_OUT + 0.2, H * 0.4)} />
            </>
          )}
        </Pick>
      ))}
    </group>
  );
}

// ── Gorter and Grendel: the lipid film on water ──
const SIDE = 6;
const STEP = 0.5;
const LIP_S = 0.45;
/** how high a lipid stands on the water (head in it, tails up) */
const TALL = (A.HEAD_Y - 0.4) * LIP_S;
const FILM: { x: number; z: number; d: number; turn: number }[] = (() => {
  const out: { x: number; z: number; d: number; turn: number }[] = [];
  const n = Math.round(SIDE / STEP);
  for (let i = 0; i < 2 * n; i++)
    for (let j = 0; j < n; j++) {
      const x = -SIDE + (i + 0.5) * STEP;
      const z = -SIDE / 2 + (j + 0.5) * STEP;
      out.push({ x, z, d: Math.hypot(x - 3, z), turn: (i * 7 + j * 3) % 6 });
    }
  return out;
})();
const DROP_AT = new THREE.Vector3(3, 0, 0);
const UP = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI);
const film = { heads: null as THREE.InstancedMesh | null, tails: null as THREE.InstancedMesh | null };
const M4 = new THREE.Matrix4();
const Q = new THREE.Quaternion();
const QF = new THREE.Quaternion();
const S3 = new THREE.Vector3();
const Zax = new THREE.Vector3(0, 0, 1);
const PIVOT = new THREE.Vector3(0, TALL + 0.05, 0);

function Film() {
  const mats = useMemo(() => {
    const head = new THREE.MeshPhysicalMaterial({ color: A.HEAD_COLORS[1], roughness: 0.3, clearcoat: 0.8, emissive: new THREE.Color("#300409") });
    const tail = new THREE.MeshStandardMaterial({ color: A.TAIL_COLOR, roughness: 0.4, emissive: new THREE.Color(A.TAIL_COLOR).multiplyScalar(0.25) });
    return { head, tail };
  }, []);
  useFrame(() => {
    const h = film.heads;
    const tl = film.tails;
    if (!h || !tl) return;
    const { spread, fold } = troughAt(clock.get().t);
    FILM.forEach((l, i) => {
      // out from the drop, the nearest first
      const k = ramp(spread, Math.min(0.6, l.d / 14), Math.min(1, l.d / 14 + 0.4));
      P.set(lerp(DROP_AT.x, l.x, k), 0, lerp(DROP_AT.z, l.z, k));
      Q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), l.turn).premultiply(UP);
      if (l.x > 0 && fold > 0) {
        // the right half turns over the middle line, onto the left half: tails against tails
        QF.setFromAxisAngle(Zax, Math.PI * fold);
        P.sub(PIVOT).applyQuaternion(QF).add(PIVOT);
        Q.premultiply(QF);
      }
      const s = k > 0.001 ? 1 : 0;
      h.setMatrixAt(i, M4.compose(P, Q, S3.setScalar(A.HEAD_R * LIP_S * s)));
      tl.setMatrixAt(i, M4.compose(P, Q, S3.setScalar(LIP_S * s)));
    });
    h.instanceMatrix.needsUpdate = true;
    tl.instanceMatrix.needsUpdate = true;
  });
  return (
    <Pick id="lipidfilm">
      <instancedMesh ref={(m) => void (film.heads = m)} args={[A.headGeometry(), mats.head, FILM.length]} frustumCulled={false} />
      <instancedMesh ref={(m) => void (film.tails = m)} args={[A.tailGeometry(0), mats.tail, FILM.length]} frustumCulled={false} />
    </Pick>
  );
}

/** a square outline on the water */
function Outline({ x0, x1, color }: { x0: number; x1: number; color: string }) {
  const line = useMemo(() => {
    const z = SIDE / 2 + 0.15;
    const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x0, 0.02, -z), new THREE.Vector3(x1, 0.02, -z), new THREE.Vector3(x1, 0.02, z), new THREE.Vector3(x0, 0.02, z), new THREE.Vector3(x0, 0.02, -z)]);
    return new THREE.Line(g, new THREE.LineBasicMaterial({ color }));
  }, [x0, x1, color]);
  return <primitive object={line} />;
}

const MINI_RBC: Vec3[] = [
  [-1.6, 0, -1.6],
  [0.6, 0, -1.8],
  [-0.4, 0, 0.2],
  [1.7, 0, 0.6],
  [-1.8, 0, 1.6],
  [0.4, 0, 1.9],
];

export function TroughScene() {
  const lang = useLang();
  const named = useSyncExternalStore(clock.subscribe, () => troughAt(clock.get().t).named, () => true);
  const folded = useSyncExternalStore(clock.subscribe, () => troughAt(clock.get().t).fold > 0.95, () => true);
  return (
    <group>
      {/* the cells' surface, S */}
      <Pick id="cellsurface">
        <group position={[-16, 0, 0]}>
          <mesh position={[0, -0.06, 0]}>
            <boxGeometry args={[SIDE, 0.1, SIDE]} />
            <meshStandardMaterial color="#2c2c34" roughness={0.8} />
          </mesh>
          {MINI_RBC.map((p, i) => (
            <mesh key={i} position={[p[0], 0.22, p[2]]} rotation={[0, i, 0]} scale={0.25} geometry={redCellShape()}>
              <meshPhysicalMaterial color={RBC_COLOR} roughness={0.3} clearcoat={0.6} />
            </mesh>
          ))}
        </group>
      </Pick>
      <Word at={[-16, 2.4, -SIDE / 2]} text={tx(W.surface, lang)} color="#ffb4b4" h={0.7} />
      {/* the trough of water */}
      <mesh position={[0, -0.75, 0]}>
        <boxGeometry args={[2 * SIDE + 4, 1.5, SIDE + 3]} />
        <meshPhysicalMaterial color="#2a74c4" roughness={0.1} transparent opacity={0.45} depthWrite={false} />
      </mesh>
      <mesh position={[0, -1.6, 0]}>
        <boxGeometry args={[2 * SIDE + 4.4, 0.2, SIDE + 3.4]} />
        <meshStandardMaterial color="#8e8e93" roughness={0.6} />
      </mesh>
      <Film />
      {named && <Outline x0={-SIDE} x1={folded ? 0 : SIDE} color="#ffffff" />}
      {named && !folded && <Outline x0={-SIDE} x1={0} color="#8e8e93" />}
      {named && <Word at={[folded ? -SIDE / 2 : 0, 3.6, -SIDE / 2]} text={tx(folded ? W.bilayer : W.film, lang)} color={folded ? "#ffd60a" : "#9fd0ff"} h={0.7} />}
      <Label id="lipidfilm" at={[-SIDE + 1, TALL, SIDE / 2]} />
      <Label id="cellsurface" at={[-16, 0.4, SIDE / 2]} />
    </group>
  );
}
