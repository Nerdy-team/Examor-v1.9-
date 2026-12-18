"use client";
// The synapse and integration — the quadriceps' motor neuron in the grey matter (a diagram, not to scale). Its cell body
// with the nucleus, dendrites branching out, the axon hillock and the axon going down (myelinated) toward the ventral
// root. Over the cell body and the dendrites, synaptic buttons, each at the end of a fine axon branch: excitatory ones
// (the sensory neurons', blue) and inhibitory ones (interneurons', red). Impulses come down the branches in volleys and
// the buttons flash; after the strongest excitatory volley the motor neuron fires.

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, useSyncExternalStore } from "react";
import * as THREE from "three";
import { clock } from "../../core/clock";
import type { Tx, Vec3 } from "../../core/lesson";
import { rng } from "../../core/math";
import { tx, useLang } from "../../i18n";
import { blobGeometry, spreadOnSphere } from "../../view3d/geometry";
import { Instances, Pen, textMaterial } from "../../view3d/inst";
import { Label } from "../../view3d/Label";
import { glowMaterial } from "../../view3d/materials";
import { Pick } from "../../view3d/Pick";
import { MYELIN_COLOR, sheathGeometry } from "../nerve/race";
import { INTER_COLOR, MOTORQ_COLOR, SENSORY_COLOR } from "../nerve/reflex";
import { buttonAt, type ButtonKind, fireAt, span } from "./timing";

export const SOMA_COLOR = MOTORQ_COLOR;
export const EXC_COLOR = SENSORY_COLOR;
export const INH_COLOR = INTER_COLOR;
export const NUCLEUS_COLOR = "#c9b8ff";
export const SOMA_R = 6;
const AXON_R = 0.75;
const HILLOCK = { top: -SOMA_R + 0.6, bottom: -11, r0: 2.4 };
const AXON_END = -28;

function Word({ at, text, color, h }: { at: Vec3; text: string; color: string; h: number }) {
  const m = useMemo(() => textMaterial(text, color, 56), [text, color]);
  return <sprite position={at} material={m} scale={[h * (m.userData.aspect as number), h, 1]} renderOrder={6} />;
}

/** a tube whose radius goes from r0 to r1 along its curve */
export function taperGeometry(pts: Vec3[], r0: number, r1: number, n = 40, radial = 10) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
  const frames = curve.computeFrenetFrames(n, false);
  const pos: number[] = [];
  const idx: number[] = [];
  const P = new THREE.Vector3();
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    curve.getPointAt(u, P);
    const r = r0 + (r1 - r0) * u;
    for (let j = 0; j <= radial; j++) {
      const a = (j / radial) * Math.PI * 2;
      const nx = frames.normals[i].x * Math.cos(a) + frames.binormals[i].x * Math.sin(a);
      const ny = frames.normals[i].y * Math.cos(a) + frames.binormals[i].y * Math.sin(a);
      const nz = frames.normals[i].z * Math.cos(a) + frames.binormals[i].z * Math.sin(a);
      pos.push(P.x + r * nx, P.y + r * ny, P.z + r * nz);
    }
  }
  for (let i = 0; i < n; i++)
    for (let j = 0; j < radial; j++) {
      const a = i * (radial + 1) + j;
      const b = a + radial + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return { g, curve };
}

// ── the dendrites: main branches from the cell body, a side branch on each ──
const DENDRITE_DIRS: Vec3[] = [
  [-0.95, 0.35, 0.1],
  [-0.55, 0.85, -0.2],
  [0.2, 1, 0.15],
  [0.6, 0.8, -0.1],
  [0.98, 0.25, 0.2],
  [0.75, -0.45, -0.3],
  [-0.8, -0.4, 0.25],
];
interface Branch {
  pts: Vec3[];
  r0: number;
  r1: number;
}
const BRANCHES: Branch[] = (() => {
  const r = rng(31);
  const out: Branch[] = [];
  DENDRITE_DIRS.forEach((d0, k) => {
    const d = new THREE.Vector3(...d0).normalize();
    const side = new THREE.Vector3(-d.y, d.x, 0.3 * (r() - 0.5)).normalize();
    const len = (d.y > 0.9 ? 10 : 12) + 4 * r();
    const at = (u: number, bend: number): Vec3 => {
      const p = d.clone().multiplyScalar(SOMA_R * 0.8 + len * u).addScaledVector(side, bend * Math.sin(u * Math.PI) * 2.2);
      return [p.x, p.y, p.z + 1.5 * Math.sin(k + u * 2)];
    };
    const bend = r() < 0.5 ? 1 : -1;
    const main = [at(0, bend), at(0.35, bend), at(0.7, bend), at(1, bend)];
    out.push({ pts: main, r0: 1.25, r1: 0.22 });
    // a side branch from about the middle
    const o = new THREE.Vector3(...at(0.45, bend));
    const s = d.clone().addScaledVector(side, bend * 1.1).normalize();
    out.push({ pts: [[o.x, o.y, o.z], [o.x + s.x * 4, o.y + s.y * 4, o.z + 1], [o.x + s.x * 8, o.y + s.y * 8 + 0.6, o.z + 0.5]], r0: 0.6, r1: 0.16 });
  });
  return out;
})();

// ── the buttons: on the cell body and along the dendrites, each with the fine branch it ends ──
interface Button {
  kind: ButtonKind;
  /** where it sits, the way out from the membrane, the branch it comes along (from far to the button) */
  at: Vec3;
  out: Vec3;
  path: Vec3[];
}
const BUTTONS: Button[] = (() => {
  const r = rng(77);
  const out: Button[] = [];
  const add = (surface: THREE.Vector3, normal: THREE.Vector3, kind: ButtonKind) => {
    const tan = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).cross(normal).normalize();
    // the button pressed on the membrane; its branch comes in low, almost along the surface
    const b = surface.clone().addScaledVector(normal, 0.3);
    const p1 = b.clone().addScaledVector(normal, 1.1).addScaledVector(tan, 2.2);
    const p2 = b.clone().addScaledVector(normal, 3.6).addScaledVector(tan, 6.5);
    out.push({ kind, at: [b.x, b.y, b.z], out: [normal.x, normal.y, normal.z], path: [[p2.x, p2.y, p2.z], [p1.x, p1.y, p1.z], [b.x, b.y, b.z]] });
  };
  // on the cell body (not where the axon leaves)
  for (const p of spreadOnSphere(44, SOMA_R, 5)) {
    const v = new THREE.Vector3(...p);
    if (v.y < -SOMA_R * 0.62) continue;
    const n = v.clone().normalize();
    add(v.clone().multiplyScalar(0.97), n, r() < 0.68 ? "exc" : "inh");
  }
  // along the main dendrites
  BRANCHES.forEach((br, k) => {
    if (k % 2) return;
    const c = new THREE.CatmullRomCurve3(br.pts.map((p) => new THREE.Vector3(...p)));
    for (const u of [0.18, 0.38, 0.58, 0.78]) {
      const p = c.getPointAt(u);
      const t = c.getTangentAt(u);
      const n = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).cross(t).normalize();
      const rad = br.r0 + (br.r1 - br.r0) * u;
      add(p.clone().addScaledVector(n, rad * 0.9), n, r() < 0.75 ? "exc" : "inh");
    }
  });
  return out;
})();
export const BUTTON_COUNT = { exc: BUTTONS.filter((b) => b.kind === "exc").length, inh: BUTTONS.filter((b) => b.kind === "inh").length };

const bulbs: Record<ButtonKind, Pen> = { exc: new Pen(null), inh: new Pen(null) };
const fibres: Record<ButtonKind, Pen> = { exc: new Pen(null), inh: new Pen(null) };
const impulses = new Pen(null);
const C = new THREE.Color();
const WHITE = new THREE.Color("#ffffff");
const P = new THREE.Vector3();
const Q = new THREE.Vector3();

/** the fine branches: drawn once */
function Fibres() {
  const drawn = useRef(false);
  useFrame(() => {
    if (drawn.current || !fibres.exc.mesh || !fibres.inh.mesh) return;
    drawn.current = true;
    for (const b of BUTTONS) {
      const pen = fibres[b.kind];
      pen.stick(b.path[0], b.path[1], 0.06, b.kind === "exc" ? EXC_COLOR : INH_COLOR);
      pen.stick(b.path[1], b.path[2], 0.075, b.kind === "exc" ? EXC_COLOR : INH_COLOR);
    }
    fibres.exc.done();
    fibres.inh.done();
  });
  return null;
}

let mats: { hillock: THREE.MeshStandardMaterial } | null = null;
function motoMats() {
  if (!mats) mats = { hillock: new THREE.MeshStandardMaterial({ color: SOMA_COLOR, emissive: SOMA_COLOR, emissiveIntensity: 0.25, transparent: true, opacity: 0.55, depthWrite: false }) };
  return mats;
}

const snap = () => {
  const t = clock.get().t;
  return t >= span("buttons").start ? "buttons" : "motoneuron";
};

export function MotoneuronScene() {
  const lang = useLang();
  const step = useSyncExternalStore(clock.subscribe, snap, () => "buttons");
  const rim = useMemo(() => glowMaterial({ color: SOMA_COLOR, power: 2.2, strength: 0.85, base: 0.04 }), []);
  const fill = useMemo(() => new THREE.MeshStandardMaterial({ color: SOMA_COLOR, emissive: SOMA_COLOR, emissiveIntensity: 0.12, transparent: true, opacity: 0.16, depthWrite: false }), []);
  const soma = useMemo(() => blobGeometry(SOMA_R, 0.45, 3), []);
  const dendrites = useMemo(() => BRANCHES.map((b) => taperGeometry(b.pts, b.r0, b.r1).g), []);
  const hillock = useMemo(() => taperGeometry([[0, HILLOCK.top, 0], [0, (HILLOCK.top + HILLOCK.bottom) / 2, 0.1], [0, HILLOCK.bottom, 0]], HILLOCK.r0, AXON_R).g, []);
  const axon = useMemo(() => taperGeometry([[0, HILLOCK.bottom, 0], [0.3, -19, 0.3], [-0.2, AXON_END, 0]], AXON_R, AXON_R).g, []);
  const sheath = useMemo(() => {
    const g = sheathGeometry(5.6, 1.2, AXON_R + 0.05);
    g.rotateZ(Math.PI / 2);
    return g;
  }, []);
  const sheathMat = useMemo(() => new THREE.MeshStandardMaterial({ color: MYELIN_COLOR, emissive: MYELIN_COLOR, emissiveIntensity: 0.1, transparent: true, opacity: 0.3, depthWrite: false }), []);
  const MR = motoMats();
  useFrame(() => {
    const t = clock.get().t;
    const M = motoMats();
    for (const kind of ["exc", "inh"] as ButtonKind[]) {
      let i = 0;
      for (const b of BUTTONS) {
        if (b.kind !== kind) continue;
        const s = buttonAt(kind, i++, t);
        const base = kind === "exc" ? EXC_COLOR : INH_COLOR;
        C.set(base).lerp(WHITE, 0.65 * s.flash);
        bulbs[kind].ball(b.at, 0.42 * (1 + 0.4 * s.flash), `#${C.getHexString()}`);
        if (s.imp >= 0) {
          // along the branch: the far half, then the near half
          const u = s.imp;
          if (u < 0.5) P.set(...b.path[0]).lerp(Q.set(...b.path[1]), u * 2);
          else P.set(...b.path[1]).lerp(Q.set(...b.path[2]), (u - 0.5) * 2);
          impulses.ball([P.x, P.y, P.z], 0.24, "#ffffff");
        }
      }
      bulbs[kind].done();
    }
    // the motor neuron fires: the hillock lit, an impulse down the axon
    const f = fireAt(t);
    M.hillock.emissiveIntensity = 0.25 + 1.6 * f.hillock;
    if (f.down >= 0) impulses.ball([0, HILLOCK.bottom + (AXON_END - HILLOCK.bottom) * f.down, 0.2], 0.55, "#c8ffd6");
    impulses.done();
  });
  return (
    <group>
      <Pick id="cellbody">
        <mesh geometry={soma} material={fill} />
        <mesh geometry={soma} material={rim} scale={1.01} />
      </Pick>
      <Pick id="nucleusn">
        <mesh position={[0.6, 0.9, 0]}>
          <sphereGeometry args={[2.1, 32, 20]} />
          <meshStandardMaterial color={NUCLEUS_COLOR} emissive={NUCLEUS_COLOR} emissiveIntensity={0.3} transparent opacity={0.55} depthWrite={false} />
        </mesh>
        <mesh position={[1.1, 1.3, 0.8]}>
          <sphereGeometry args={[0.7, 20, 14]} />
          <meshStandardMaterial color="#8f7bff" emissive="#8f7bff" emissiveIntensity={0.5} />
        </mesh>
      </Pick>
      <Pick id="dendrite">
        {dendrites.map((g, i) => (
          <group key={i}>
            <mesh geometry={g} material={fill} />
            <mesh geometry={g} material={rim} />
          </group>
        ))}
      </Pick>
      <Pick id="hillock">
        <mesh geometry={hillock} material={MR.hillock} />
        <mesh geometry={hillock} material={rim} />
      </Pick>
      <Pick id="motoraxon">
        <mesh geometry={axon} material={fill} />
        <mesh geometry={axon} material={rim} />
        {[-14.6, -20.6].map((y) => (
          <mesh key={y} geometry={sheath} material={sheathMat} position={[0.1, y, 0.1]} />
        ))}
      </Pick>
      <Fibres />
      <Pick id="excitatory">
        <Instances tinted kind="ball" max={BUTTON_COUNT.exc} pen={bulbs.exc} emissive={0.6} />
        <Instances tinted kind="stick" max={BUTTON_COUNT.exc * 2} pen={fibres.exc} emissive={0.45} />
      </Pick>
      <Pick id="inhibitory">
        <Instances tinted kind="ball" max={BUTTON_COUNT.inh} pen={bulbs.inh} emissive={0.6} />
        <Instances tinted kind="stick" max={BUTTON_COUNT.inh * 2} pen={fibres.inh} emissive={0.45} />
      </Pick>
      <Instances tinted kind="ball" max={BUTTONS.length + 2} pen={impulses} emissive={1} />
      <Word at={[0, -27.6, 6]} text={tx(CAPTION[step], lang)} color={step === "buttons" ? "#f5f5f7" : SOMA_COLOR} h={1.6} />
      {step === "motoneuron" && (
        <>
          <Label id="cellbody" side="left" at={[-SOMA_R - 0.4, -1.5, 1]} />
          <Label id="nucleusn" side="right" at={[2.7, 0.9, 1]} />
          <Label id="dendrite" side="right" at={BRANCHES[8].pts[3]} />
          <Label id="hillock" side="right" at={[1.6, (HILLOCK.top + HILLOCK.bottom) / 2, 0.5]} />
          <Label id="motoraxon" side="right" at={[1.0, -23.6, 0.5]} />
        </>
      )}
      {step === "buttons" && (
        <>
          <Label id="excitatory" side="left" at={exAt("exc")} />
          <Label id="inhibitory" side="right" at={exAt("inh")} />
          <Label id="hillock" side="right" at={[1.6, (HILLOCK.top + HILLOCK.bottom) / 2, 0.5]} />
        </>
      )}
    </group>
  );
}

/** a button of that kind on the side toward the viewer, for its label */
function exAt(kind: ButtonKind): Vec3 {
  const want = kind === "exc" ? -1 : 1;
  let best = BUTTONS[0];
  let score = -Infinity;
  for (const b of BUTTONS) {
    if (b.kind !== kind) continue;
    const s = b.out[2] * 2 + want * b.at[0] * 0.15 + (kind === "inh" ? b.at[1] * 0.12 : -Math.abs(b.at[1]) * 0.1);
    if (s > score) [best, score] = [b, s];
  }
  return best.at;
}

/** where the excitatory synapse seen up close sits (the level under this one) */
export const EXC_ANCHOR: Vec3 = exAt("exc");
export const INH_ANCHOR: Vec3 = exAt("inh");

const CAPTION: Record<string, Tx> = {
  motoneuron: { en: "In the grey matter: the quadriceps' motor neuron — its cell body, dendrites and axon", fr: "Dans la substance grise : le motoneurone du quadriceps — son corps cellulaire, ses dendrites et son axone", ar: "في المادة الرمادية: العصبون الحركي لرباعية الرؤوس — جسمه الخلوي وزوائده الشجيرية ومحوره" },
  buttons: { en: "Excitatory buttons (sensory neurons) and inhibitory ones (interneurons): enough excitation and it fires", fr: "Boutons excitateurs (neurones sensitifs) et inhibiteurs (interneurones) : assez d'excitation et il émet un influx", ar: "أزرار منبهة (عصبونات حسية) وأخرى مثبطة (عصبونات جامعة): يكفي تنبيه كاف لينشأ كمون عمل" },
};
