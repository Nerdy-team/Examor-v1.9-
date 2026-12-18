"use client";
// The nerve message — the stretch reflex «المنعكس العضلي». A see-through leg (a glassy skin with a faint wire mesh, the
// bones and the two muscles seen through) and, beside the hip, a cross-section of the spinal cord, magnified. A hammer
// taps the knee tendon: the quadriceps and its spindles are stretched; impulses go up the sensory neuron (its cell body
// in the spinal ganglion of the dorsal root) into the grey matter, where it ends on the quadriceps' motor neuron and on
// an inhibitory interneuron. Impulses go down the motor neuron to the quadriceps, which contracts: the leg kicks. The
// interneuron stops the hamstring's motor neuron (whose impulses kept the muscle's tone): the hamstring relaxes.

import { useFrame } from "@react-three/fiber";
import { createContext, useCallback, useContext, useMemo, useRef, useSyncExternalStore } from "react";
import * as THREE from "three";
import { clock } from "../../core/clock";
import type { Tx, Vec3 } from "../../core/lesson";
import { usePhotoTaking } from "../../core/photo";
import { tx, useLang } from "../../i18n";
import { Instances, Pen, textMaterial } from "../../view3d/inst";
import { Label } from "../../view3d/Label";
import { dotTexture, glowMaterial } from "../../view3d/materials";
import { Pick } from "../../view3d/Pick";
import {
  BODY_H,
  BODY_I,
  BODY_Q,
  BODY_S,
  bellyGeometry,
  CORD,
  CORD_RX,
  CORD_K,
  CORD_RY,
  CORD_Z0,
  CORD_Z1,
  curveOf,
  cw,
  GANGLION,
  greyShape,
  HAM,
  INSET_R,
  KICK,
  KNEE,
  PATELLA,
  PATHS,
  PLATE_H,
  PLATE_Q,
  QUAD,
  SHEATHS,
  shankSkin,
  shankWire,
  SPINDLE,
  STRIKE,
  TENDON_LOW_LOCAL,
  TENDON_TOP,
  thighSkin,
  thighWire,
} from "./leg";
import { ARC, arcAt, dentAt, hammerAt, impulsesAt, muscleAt, type Path, PHASES, stepU, stretchAt, synapsesAt } from "./timing";

export const SKIN_COLOR = "#7fd0ff";
export const BONE_COLOR = "#efe3c8";
export const QUAD_COLOR = "#ff7a6b";
export const HAM_COLOR = "#e8608a";
export const SENSORY_COLOR = "#64d2ff";
export const MOTORQ_COLOR = "#30d158";
export const INTER_COLOR = "#ff375f";
export const MOTORH_COLOR = "#ff9f0a";
export const CORD_WHITE = "#e9e5f6";
export const CORD_GREY = "#b07a98";
export const SHEATH_COLOR = "#f2dfa6";
export const HAMMER_RED = "#e5484d";
export const TENDON_COLOR = "#cfc4a8";
export const PATH_COLOR: Record<Path, string> = {
  sensory: SENSORY_COLOR,
  motorq: MOTORQ_COLOR,
  inter: INTER_COLOR,
  motorh: MOTORH_COLOR,
};

function Word({ at, text, color, h }: { at: Vec3; text: string; color: string; h: number }) {
  const m = useMemo(() => textMaterial(text, color, 56), [text, color]);
  return <sprite position={at} material={m} scale={[h * (m.userData.aspect as number), h, 1]} renderOrder={6} />;
}

// ── the materials changed every frame (made once, lit in the frame loop) ──
interface Mats {
  path: Record<Path, THREE.MeshStandardMaterial>;
  quad: THREE.MeshStandardMaterial;
  ham: THREE.MeshStandardMaterial;
  spindle: THREE.MeshStandardMaterial;
  grey: THREE.MeshStandardMaterial;
  flash: THREE.SpriteMaterial[];
}
let mats: Mats | null = null;
function reflexMats(): Mats {
  if (mats) return mats;
  const neuron = (c: string) =>
    new THREE.MeshStandardMaterial({
      color: c,
      emissive: c,
      emissiveIntensity: 0.35,
      roughness: 0.4,
    });
  const muscle = (c: string) =>
    new THREE.MeshStandardMaterial({
      color: c,
      emissive: c,
      emissiveIntensity: 0.25,
      roughness: 0.5,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    });
  mats = {
    path: {
      sensory: neuron(SENSORY_COLOR),
      motorq: neuron(MOTORQ_COLOR),
      inter: neuron(INTER_COLOR),
      motorh: neuron(MOTORH_COLOR),
    },
    quad: muscle(QUAD_COLOR),
    ham: muscle(HAM_COLOR),
    spindle: new THREE.MeshStandardMaterial({
      color: "#ffe1a8",
      emissive: "#ffd60a",
      emissiveIntensity: 0.2,
      transparent: true,
      opacity: 0.7,
      roughness: 0.4,
    }),
    grey: new THREE.MeshStandardMaterial({
      color: CORD_GREY,
      emissive: CORD_GREY,
      emissiveIntensity: 0.3,
      roughness: 0.6,
    }),
    // the synapses onto the two motor neurons, the two motor end plates
    flash: [MOTORQ_COLOR, INTER_COLOR, MOTORQ_COLOR, MOTORH_COLOR].map(
      (c) =>
        new THREE.SpriteMaterial({
          map: dotTexture(),
          color: c,
          transparent: true,
          depthWrite: false,
          depthTest: false,
          blending: THREE.AdditiveBlending,
          opacity: 0,
        }),
    ),
  };
  return mats;
}

function capsule(a: Vec3, b: Vec3, r: number) {
  const A = new THREE.Vector3(...a);
  const B = new THREE.Vector3(...b);
  const g = new THREE.CapsuleGeometry(r, A.distanceTo(B), 6, 16);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()));
  g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  return g;
}
const boneMat = () => <meshStandardMaterial color={BONE_COLOR} emissive={BONE_COLOR} emissiveIntensity={0.3} roughness={0.6} transparent opacity={0.6} depthWrite={false} />;

// ── the leg ──

/** a glassy skin with glowing edges and a faint wire mesh over it */
function Glass({ geo, wire }: { geo: THREE.BufferGeometry; wire: THREE.BufferGeometry }) {
  const rim = useMemo(
    () =>
      glowMaterial({
        color: SKIN_COLOR,
        power: 2.6,
        strength: 0.75,
        base: 0.02,
      }),
    [],
  );
  const net = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: SKIN_COLOR,
        wireframe: true,
        transparent: true,
        opacity: 0.035,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [],
  );
  const taking = usePhotoTaking();
  return (
    <Pick id="leg" rim={0.4}>
      <mesh geometry={geo} material={rim} />
      <mesh geometry={wire} material={net} visible={!taking} />
    </Pick>
  );
}

const tendons = new Pen(null);
const LOW = new THREE.Vector3();
const MID = new THREE.Vector3();
const HAM_LOW = new THREE.Vector3();
const HAM_LOW_LOCAL = new THREE.Vector3(-2.4, -3.6, -0.2);
/** a point of the shank (its own frame) where it is now */
function onShank(local: THREE.Vector3 | Vec3, angle: number, out: THREE.Vector3) {
  const [x, y, z] = local instanceof THREE.Vector3 ? [local.x, local.y, local.z] : local;
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return out.set(KNEE[0] + x * c - y * s, KNEE[1] + x * s + y * c, KNEE[2] + z);
}

function Leg() {
  const femur = useMemo(() => capsule([-22, 8.1, 0], [20, 8.2, 0], 1.35), []);
  const tibia = useMemo(() => capsule([0.5, -2.8, 0], [0.4, -37.4, 0], 1.3), []);
  const fibula = useMemo(() => capsule([-1.9, -4.6, -0.3], [-1.6, -36.6, -0.3], 0.55), []);
  const quadGeo = useMemo(() => bellyGeometry(QUAD.len, QUAD.r), []);
  const hamGeo = useMemo(() => bellyGeometry(HAM.len, HAM.r), []);
  const quadRim = useMemo(
    () =>
      glowMaterial({
        color: QUAD_COLOR,
        power: 2.2,
        strength: 0.7,
        base: 0.03,
      }),
    [],
  );
  const hamRim = useMemo(() => glowMaterial({ color: HAM_COLOR, power: 2.2, strength: 0.7, base: 0.03 }), []);
  const shank = useRef<THREE.Group>(null);
  const quad = useRef<THREE.Group>(null);
  const ham = useRef<THREE.Group>(null);
  const map = useContext(ReflexTime);
  useFrame(() => {
    const t = map(clock.get().t);
    const m = muscleAt(t);
    const st = stretchAt(t);
    const angle = KICK * m.kick;
    if (shank.current) shank.current.rotation.z = angle;
    if (quad.current) quad.current.scale.set(1 + 0.03 * st - 0.07 * m.contract, 1 + 0.13 * m.contract, 1 + 0.1 * m.contract);
    if (ham.current) ham.current.scale.set(1 + 0.03 * m.kick, 1 - 0.06 * m.relax, 1 - 0.05 * m.relax);
    const M = reflexMats();
    M.quad.emissiveIntensity = 0.25 + 0.25 * st + 1.0 * m.contract + (arcAt(t) >= 5 ? 0.6 : 0);
    M.ham.emissiveIntensity = 0.25 * (1 - 0.85 * m.relax);
    M.ham.opacity = 0.55 - 0.25 * m.relax;
    // the tendons: the quadriceps' to the patella, the patellar tendon to the shank (pushed in by the hammer), the
    // hamstring's to the back of the shank
    tendons.stick([QUAD.c[0] + QUAD.len / 2 - 2.5, QUAD.c[1] - 0.3, 0.2], [PATELLA[0] - 0.6, PATELLA[1] + 1.3, 0], 0.55, TENDON_COLOR);
    onShank(TENDON_LOW_LOCAL, angle, LOW);
    MID.set((TENDON_TOP[0] + LOW.x) / 2 - 0.7 * dentAt(t), (TENDON_TOP[1] + LOW.y) / 2, 0);
    tendons.stick(TENDON_TOP, MID, 0.5, TENDON_COLOR);
    tendons.stick(MID, LOW, 0.5, TENDON_COLOR);
    onShank(HAM_LOW_LOCAL, angle, HAM_LOW);
    tendons.stick([HAM.c[0] + HAM.len / 2 - 2, HAM.c[1] - 0.1, -0.2], HAM_LOW, 0.4, TENDON_COLOR);
    tendons.done();
  });
  const M = reflexMats();
  return (
    <group>
      <Glass geo={thighSkin()} wire={thighWire()} />
      <Pick id="bone">
        <mesh geometry={femur}>{boneMat()}</mesh>
        <mesh position={[-22.6, 8.7, 0]} scale={2.0}>
          <sphereGeometry args={[1, 20, 14]} />
          {boneMat()}
        </mesh>
        <mesh position={[20.4, 8.0, 0]} scale={[2.3, 2.2, 2.5]}>
          <sphereGeometry args={[1, 20, 14]} />
          {boneMat()}
        </mesh>
        <mesh position={PATELLA} scale={[1.0, 1.9, 1.8]}>
          <sphereGeometry args={[1, 18, 12]} />
          {boneMat()}
        </mesh>
      </Pick>
      <Pick id="quadriceps">
        <group position={QUAD.c}>
          <group ref={quad}>
            <mesh geometry={quadGeo} material={M.quad} />
            <mesh geometry={quadGeo} material={quadRim} scale={1.02} />
          </group>
        </group>
      </Pick>
      <Pick id="hamstring">
        <group position={HAM.c}>
          <group ref={ham}>
            <mesh geometry={hamGeo} material={M.ham} />
            <mesh geometry={hamGeo} material={hamRim} scale={1.02} />
          </group>
        </group>
      </Pick>
      <Pick id="tendon">
        <Instances kind="stick" max={6} pen={tendons} emissive={0.08} />
      </Pick>
      <Spindle />
      <group ref={shank} position={KNEE}>
        <Glass geo={shankSkin()} wire={shankWire()} />
        <Pick id="bone">
          <mesh geometry={tibia}>{boneMat()}</mesh>
          <mesh geometry={fibula}>{boneMat()}</mesh>
          <mesh position={[0.6, -2.3, 0]} scale={[2.4, 1.3, 2.4]}>
            <sphereGeometry args={[1, 20, 14]} />
            {boneMat()}
          </mesh>
        </Pick>
      </group>
    </group>
  );
}

/** the muscle spindle: a small capsule of fibres in the quadriceps, the sensory neuron's ending wound round its middle */
function Spindle() {
  const coil = useMemo(() => {
    const pts = Array.from({ length: 90 }, (_, i) => {
      const a = (i / 89) * Math.PI * 2 * 5;
      return new THREE.Vector3(-0.75 + (1.5 * i) / 89, 0.5 * Math.cos(a), 0.5 * Math.sin(a));
    });
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, 0.09, 6, false);
  }, []);
  const ref = useRef<THREE.Group>(null);
  const map = useContext(ReflexTime);
  useFrame(() => {
    const t = map(clock.get().t);
    const k = stretchAt(t);
    if (ref.current) ref.current.scale.set(1 + 0.25 * k, 1 - 0.1 * k, 1 - 0.1 * k);
    reflexMats().spindle.emissiveIntensity = 0.2 + 1.3 * k + (arcAt(t) >= 1 && stepU("arc", t) >= 0 ? 0.8 : 0);
  });
  const M = reflexMats();
  return (
    <Pick id="spindle">
      <group position={SPINDLE} ref={ref}>
        <mesh rotation={[0, 0, Math.PI / 2]} material={M.spindle}>
          <capsuleGeometry args={[0.42, 2.6, 6, 14]} />
        </mesh>
        <mesh geometry={coil} material={M.path.sensory} />
      </group>
    </Pick>
  );
}

// ── the spinal cord, magnified ──

function Cord() {
  const white = useMemo(() => {
    const g = new THREE.CylinderGeometry(1, 1, CORD_Z1 - CORD_Z0, 72, 1);
    g.rotateX(Math.PI / 2);
    g.scale(CORD_RX, CORD_RY, 1);
    return g;
  }, []);
  const grey = useMemo(
    () =>
      new THREE.ExtrudeGeometry(greyShape(), {
        depth: CORD_Z1 - CORD_Z0 + 0.12,
        bevelEnabled: false,
        curveSegments: 10,
      }),
    [],
  );
  const rim = useMemo(() => glowMaterial({ color: "#c9d6ff", power: 2.0, strength: 0.6, base: 0.02 }), []);
  const disk = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: "#07080c",
        transparent: true,
        opacity: 0.94,
        depthWrite: false,
      }),
    [],
  );
  const ring = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: "#5ac8fa",
        transparent: true,
        opacity: 0.55,
      }),
    [],
  );
  const sheath = useMemo(() => SHEATHS.map((pts, i) => new THREE.TubeGeometry(curveOf(pts, `sheath${i}`), 80, i < 2 ? 0.85 : 1.05, 10, false)), []);
  const sheathMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: SHEATH_COLOR,
        emissive: SHEATH_COLOR,
        emissiveIntensity: 0.12,
        transparent: true,
        opacity: 0.2,
        depthWrite: false,
        roughness: 0.6,
      }),
    [],
  );
  const M = reflexMats();
  return (
    <group>
      {/* the magnifier's disk behind the section */}
      <mesh position={[CORD[0], CORD[1], CORD_Z0 - 0.6]} material={disk} renderOrder={-1}>
        <circleGeometry args={[INSET_R, 96]} />
      </mesh>
      <mesh position={[CORD[0], CORD[1], CORD_Z0 - 0.55]} material={ring}>
        <ringGeometry args={[INSET_R - 0.12, INSET_R + 0.12, 128]} />
      </mesh>
      <Pick id="cord">
        <mesh geometry={white} position={[CORD[0], CORD[1], (CORD_Z0 + CORD_Z1) / 2]}>
          <meshStandardMaterial color={CORD_WHITE} emissive={CORD_WHITE} emissiveIntensity={0.04} roughness={0.8} transparent opacity={0.85} />
        </mesh>
        <mesh geometry={white} position={[CORD[0], CORD[1], (CORD_Z0 + CORD_Z1) / 2]} material={rim} scale={[1.02, 1.02, 1.01]} />
      </Pick>
      <Pick id="greymatter">
        <mesh geometry={grey} position={[CORD[0], CORD[1], CORD_Z0 - 0.06]} material={M.grey} />
      </Pick>
      {/* the central canal */}
      <mesh position={cw(0, -0.6, CORD_Z1 + 0.08)}>
        <circleGeometry args={[0.32, 24]} />
        <meshBasicMaterial color="#050507" />
      </mesh>
      <Pick id="nerve">
        {sheath.map((g, i) => (
          <mesh key={i} geometry={g} material={sheathMat} />
        ))}
      </Pick>
      <Pick id="ganglion">
        <mesh position={GANGLION} scale={[1.9 * CORD_K, 1.35 * CORD_K, 1.4]}>
          <sphereGeometry args={[1, 24, 16]} />
          <meshStandardMaterial color={SHEATH_COLOR} emissive={SHEATH_COLOR} emissiveIntensity={0.18} transparent opacity={0.28} depthWrite={false} />
        </mesh>
      </Pick>
    </group>
  );
}

// ── the neurons ──

/** a cell body with its short branches (dendrites), in the neuron's material */
function Soma({ at, r, n, mat, seed }: { at: Vec3; r: number; n: number; mat: THREE.Material; seed: number }) {
  const dendrites = useMemo(
    () =>
      Array.from({ length: n }, (_, k) => {
        const a = seed + (k / n) * Math.PI * 2;
        const len = r * (2.0 + 0.8 * Math.sin(k * 2.3 + seed));
        const pts = [new THREE.Vector3(0, 0, 0), new THREE.Vector3(Math.cos(a) * len * 0.55, Math.sin(a) * len * 0.55, 0.05), new THREE.Vector3(Math.cos(a + 0.3) * len, Math.sin(a + 0.3) * len, 0.1)];
        return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, r * 0.16, 5, false);
      }),
    [n, r, seed],
  );
  return (
    <group position={at}>
      <mesh material={mat} scale={r}>
        <sphereGeometry args={[1, 18, 12]} />
      </mesh>
      {dendrites.map((g, i) => (
        <mesh key={i} geometry={g} material={mat} />
      ))}
    </group>
  );
}

const impulses = new Pen(null);
const P = new THREE.Vector3();
const PATH_IDS: Path[] = ["sensory", "motorq", "inter", "motorh"];

function Neurons() {
  const tubes = useMemo(
    () => Object.fromEntries(PATH_IDS.map((k) => [k, new THREE.TubeGeometry(curveOf(PATHS[k], k), 260, k === "inter" ? 0.13 : 0.17, 6, false)])) as Record<Path, THREE.TubeGeometry>,
    [],
  );
  // the motor end plates: a few short branches on the muscle
  const plates = useMemo(
    () =>
      [PLATE_Q, PLATE_H].map((p, j) =>
        [-0.5, 0.2, 0.9].map((dx, k) => {
          const pts = [
            new THREE.Vector3(...p),
            new THREE.Vector3(p[0] + 0.6 + dx, p[1] + (j ? -0.5 : 0.5) * (k - 1) - 0.2, p[2]),
            new THREE.Vector3(p[0] + 1.3 + dx * 1.4, p[1] + (j ? -0.9 : 0.9) * (k - 1) - 0.4, p[2] - 0.2),
          ];
          return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 8, 0.12, 5, false);
        }),
      ),
    [],
  );
  const flashes = useRef<(THREE.Sprite | null)[]>([]);
  const map = useContext(ReflexTime);
  useFrame(() => {
    const t = map(clock.get().t);
    const M = reflexMats();
    const now = impulsesAt(t);
    const arc = stepU("arc", t) >= 0 ? arcAt(t) : 0;
    for (const k of PATH_IDS) {
      const c = curveOf(PATHS[k], k);
      for (const f of now[k]) impulses.ball(c.getPointAt(Math.min(1, f), P), k === "motorh" ? 0.42 : 0.55, k === "motorh" ? "#ffd29a" : "#ffffff");
      const on = now[k].length > 0 && k !== "motorh" ? 1 : 0;
      const lit = (k === "sensory" && arc >= 2) || (k === "motorq" && arc >= 4) ? 1 : 0;
      M.path[k].emissiveIntensity = 0.35 + 0.9 * on + 0.7 * lit;
    }
    impulses.done();
    M.grey.emissiveIntensity = 0.3 + (arc >= 3 ? 0.45 : 0);
    // the synapses passing the message, and the motor end plates where it reaches the muscles
    const syn = synapsesAt(t);
    const m = muscleAt(t);
    const k4 = [syn.q, syn.h, Math.min(1, m.contract * 1.6) * (1 - m.contract * 0.4), now.motorh.some((f) => f > 0.93) ? 0.7 : 0];
    flashes.current.forEach((s, i) => {
      if (!s) return;
      s.visible = k4[i] > 0.01;
      M.flash[i].opacity = k4[i];
      s.scale.setScalar(1.2 + 2.2 * k4[i]);
    });
  });
  const M = reflexMats();
  const flashAt: Vec3[] = [cw(3.45, -2.05, CORD_Z1 + 0.6), cw(1.65, -2.75, CORD_Z1 + 0.6), [PLATE_Q[0] + 0.6, PLATE_Q[1], PLATE_Q[2] + 0.4], [PLATE_H[0] + 0.6, PLATE_H[1], PLATE_H[2] + 0.4]];
  return (
    <group>
      {PATH_IDS.map((k) => (
        <Pick key={k} id={k === "sensory" ? "sensory" : k === "inter" ? "interneuron" : k}>
          <mesh geometry={tubes[k]} material={M.path[k]} />
        </Pick>
      ))}
      <Pick id="motorq">
        <Soma at={BODY_Q} r={0.62} n={5} mat={M.path.motorq} seed={0.4} />
      </Pick>
      <Pick id="motorh">
        <Soma at={BODY_H} r={0.58} n={5} mat={M.path.motorh} seed={1.7} />
      </Pick>
      <Pick id="interneuron">
        <Soma at={BODY_I} r={0.38} n={3} mat={M.path.inter} seed={2.6} />
      </Pick>
      <Pick id="sensory">
        {/* the sensory neuron's cell body in the ganglion, on its short stalk */}
        <mesh position={BODY_S} scale={0.6} material={M.path.sensory}>
          <sphereGeometry args={[1, 16, 12]} />
        </mesh>
        <mesh position={[(BODY_S[0] + GANGLION[0]) / 2, (BODY_S[1] + GANGLION[1] + 0.25) / 2, (BODY_S[2] + GANGLION[2]) / 2]} material={M.path.sensory}>
          <cylinderGeometry args={[0.12, 0.12, 1.1, 6]} />
        </mesh>
      </Pick>
      <Pick id="endplate">
        {plates.flat().map((g, i) => (
          <mesh key={i} geometry={g} material={i < 3 ? M.path.motorq : M.path.motorh} />
        ))}
      </Pick>
      <Pick id="sensory">
        <Instances tinted kind="ball" max={40} pen={impulses} emissive={1.1} />
      </Pick>
      {flashAt.map((p, i) => (
        <sprite key={i} ref={(s) => void (flashes.current[i] = s)} position={p} material={M.flash[i]} visible={false} renderOrder={8} />
      ))}
    </group>
  );
}

// ── the reflex hammer (a triangular rubber head on a metal handle), swung about the doctor's wrist ──

export function HammerModel() {
  const head = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-2.7, 0);
    s.lineTo(1.4, 2.3);
    s.lineTo(1.4, -2.3);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, {
      depth: 1.2,
      bevelEnabled: true,
      bevelThickness: 0.35,
      bevelSize: 0.35,
      bevelSegments: 4,
      curveSegments: 6,
    });
    g.translate(0, 0, -0.6);
    return g;
  }, []);
  return (
    <group>
      <mesh position={[0, -10.6, 0]}>
        <cylinderGeometry args={[0.33, 0.28, 21.2, 12]} />
        <meshStandardMaterial color="#c9ced8" metalness={0.85} roughness={0.28} emissive="#5f6672" emissiveIntensity={0.25} />
      </mesh>
      <mesh position={[0, 0.2, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.7, 0.18, 8, 20]} />
        <meshStandardMaterial color="#c9ced8" metalness={0.85} roughness={0.28} emissive="#5f6672" emissiveIntensity={0.25} />
      </mesh>
      <mesh geometry={head} position={[0, -22.3, 0]}>
        <meshStandardMaterial color={HAMMER_RED} emissive={HAMMER_RED} emissiveIntensity={0.3} roughness={0.55} />
      </mesh>
    </group>
  );
}
/** the hammer drawn a little bigger than its centimetres, to be seen beside the leg */
const HAMMER_S = 1.35;
/** the head's striking edge in the hammer's own frame (the handle's top at the origin), scaled */
const EDGE = new THREE.Vector2(-3.05, -22.3).multiplyScalar(HAMMER_S);
/** the wrist: up and to the right of the tendon, as far as the edge from the handle's top */
const PIVOT: Vec3 = (() => {
  const u = new THREE.Vector2(10.1, 21.6).normalize().multiplyScalar(EDGE.length());
  return [STRIKE[0] + u.x, STRIKE[1] + u.y, 0];
})();
/** the turn that puts the edge on the tendon */
const BASE = Math.atan2(STRIKE[1] - PIVOT[1], STRIKE[0] - PIVOT[0]) - Math.atan2(EDGE.y, EDGE.x);
function Hammer() {
  const g = useRef<THREE.Group>(null);
  const map = useContext(ReflexTime);
  useFrame(() => {
    const h = hammerAt(map(clock.get().t));
    if (!g.current) return;
    g.current.visible = h.on > 0.01;
    g.current.scale.setScalar(Math.max(0.001, h.on) * HAMMER_S);
    g.current.rotation.z = BASE + 0.55 * h.swing;
  });
  return (
    <Pick id="hammer">
      <group ref={g} position={PIVOT} visible={false}>
        <HammerModel />
      </group>
    </Pick>
  );
}

// ── words and names ──

const W: Record<string, Tx> = {
  inset: {
    en: "Spinal cord (cross-section, magnified)",
    fr: "Moelle épinière (coupe transversale, grossie)",
    ar: "النخاع الشوكي (مقطع عرضي مكبر)",
  },
  tap: {
    en: "The hammer stretches the tendon and the quadriceps: its spindles are stretched",
    fr: "Le marteau étire le tendon et le quadriceps : ses fuseaux sont étirés",
    ar: "تمطط المطرقة الوتر والعضلة رباعية الرؤوس: تتمطط مغازلها",
  },
  sensory: {
    en: "Nerve impulses go up the sensory neuron, through the spinal ganglion, into the grey matter",
    fr: "Des influx nerveux montent par le neurone sensitif, passent par le ganglion spinal, jusqu'à la substance grise",
    ar: "تصعد سيالات عصبية عبر العصبون الحسي مرورا بالعقدة الشوكية إلى المادة الرمادية",
  },
  motor: {
    en: "A synapse with the motor neuron: impulses go down to the quadriceps, which contracts — the leg kicks",
    fr: "Une synapse avec le motoneurone : des influx descendent au quadriceps, qui se contracte — la jambe se lève",
    ar: "مشبك مع العصبون الحركي: تنزل السيالات إلى رباعية الرؤوس فتتقلص — ترتفع الساق",
  },
  inhibit: {
    en: "The interneuron stops the hamstring's motor neuron: the hamstring relaxes, letting the leg kick",
    fr: "L'interneurone arrête le motoneurone des ischio-jambiers : ils se relâchent et laissent la jambe se lever",
    ar: "يوقف العصبون الجامع العصبون الحركي للعضلة المثنية: ترتخي فتسمح بارتفاع الساق",
  },
  arc: {
    en: "One synapse between sensory and motor neuron: a monosynaptic reflex",
    fr: "Une seule synapse entre neurone sensitif et motoneurone : un réflexe monosynaptique",
    ar: "مشبك واحد بين العصبون الحسي والعصبون الحركي: منعكس أحادي المشبك",
  },
};
const ARC_W: Record<(typeof ARC)[number], Tx> = {
  receptor: {
    en: "1 · Receptor: the muscle spindle",
    fr: "1 · Récepteur : le fuseau neuromusculaire",
    ar: "1 · المستقبل: المغزل العصبي العضلي",
  },
  sensory: {
    en: "2 · Sensory neuron",
    fr: "2 · Neurone sensitif",
    ar: "2 · العصبون الحسي",
  },
  centre: {
    en: "3 · Nerve centre: the spinal cord",
    fr: "3 · Centre nerveux : la moelle épinière",
    ar: "3 · المركز العصبي: النخاع الشوكي",
  },
  motor: {
    en: "4 · Motor neuron",
    fr: "4 · Motoneurone",
    ar: "4 · العصبون الحركي",
  },
  effector: {
    en: "5 · Effector: the quadriceps",
    fr: "5 · Effecteur : le quadriceps",
    ar: "5 · المنفذ: العضلة رباعية الرؤوس",
  },
};
const ARC_AT: Record<(typeof ARC)[number], Vec3> = {
  receptor: [14, 20.6, 4],
  sensory: [-27, 31, 4],
  centre: [CORD[0], CORD[1] - INSET_R - 2, 4],
  motor: [-12.5, 20.6, 4],
  effector: [2, 24.8, 4],
};
const ARC_COLOR: Record<(typeof ARC)[number], string> = {
  receptor: "#ffd60a",
  sensory: SENSORY_COLOR,
  centre: "#e5d3ff",
  motor: MOTORQ_COLOR,
  effector: QUAD_COLOR,
};
const STEPS = PHASES[0].steps!.map((s) => s.id);
const STEP_COLOR: Record<string, string> = {
  tap: "#ffffff",
  sensory: SENSORY_COLOR,
  motor: MOTORQ_COLOR,
  inhibit: "#ff8aa5",
  arc: "#ffd60a",
};
const snapAt = (t: number) => {
  const i = PHASES[0].steps!.findIndex((s) => t >= s.start && t < s.end);
  return `${i < 0 ? STEPS.length - 1 : i}|${arcAt(t)}`;
};

/** the reflex scene's own time: the lesson's, or (another lesson replaying part of it) its time mapped onto this one's */
const ReflexTime = createContext<(t: number) => number>((t) => t);
const same = (t: number) => t;

/** the leg and the cord's section alone — no reflex neurons, no hammer — held still at the reflex's first moment (for
 *  other lessons that draw their own neurons on them) */
const still = () => 0;
export function LegAndCord() {
  return (
    <ReflexTime.Provider value={still}>
      <Leg />
      <Cord />
    </ReflexTime.Provider>
  );
}

export function ReflexScene({ map = same }: { map?: (t: number) => number }) {
  const lang = useLang();
  const snap = useCallback(() => snapAt(map(clock.get().t)), [map]);
  const [si, arcN] = useSyncExternalStore(clock.subscribe, snap, () => `${STEPS.length - 1}|5`)
    .split("|")
    .map(Number);
  const step = STEPS[si];
  return (
    <ReflexTime.Provider value={map}>
      <group>
        <Leg />
        <Cord />
        <Neurons />
        <Hammer />
        {step !== "arc" && <Word at={[CORD[0], CORD[1] - INSET_R - 1.8, 3]} text={tx(W.inset, lang)} color="#c9d6ff" h={1.6} />}
        <Word at={[-20, -44, 6]} text={tx(W[step], lang)} color={STEP_COLOR[step]} h={2.2} />
        {step === "arc" && ARC.slice(0, arcN).map((k) => <Word key={k} at={ARC_AT[k]} text={tx(ARC_W[k], lang)} color={ARC_COLOR[k]} h={2.2} />)}
        {step === "tap" && (
          <>
            <Label id="hammer" side="left" at={[PIVOT[0] - 0.6, PIVOT[1] + 0.4, 0]} />
            <Label id="tendon" side="below" at={[26.2, 2.4, 0.5]} />
            <Label id="quadriceps" side="left" at={[QUAD.c[0] - QUAD.len / 2 + 1.5, QUAD.c[1] + 0.4, 1.5]} />
            <Label id="spindle" at={[SPINDLE[0] + 1.5, SPINDLE[1] + 0.6, SPINDLE[2]]} />
            <Label id="hamstring" side="below" at={[-6, 1.5, 1]} />
          </>
        )}
        {step === "sensory" && (
          <>
            <Label id="sensory" side="right" at={[-29.5, 16.2, 2.8]} />
            <Label id="ganglion" at={[GANGLION[0], GANGLION[1] + 1.4, GANGLION[2]]} />
            <Label id="dorsalroot" side="below" at={cw(8.6, 6.0, 3.6)} />
            <Label id="greymatter" side="left" at={cw(-3.6, 3.6)} />
            <Label id="cord" side="left" at={cw(-7.4, -3.2)} />
          </>
        )}
        {step === "motor" && (
          <>
            <Label id="motorq" side="left" at={[BODY_Q[0] - 0.7, BODY_Q[1], BODY_Q[2]]} />
            <Label id="ventralroot" side="below" at={cw(10.5, -2.5, 3.5)} />
            <Label id="endplate" at={[PLATE_Q[0] + 1.2, PLATE_Q[1] + 1.4, PLATE_Q[2]]} />
          </>
        )}
        {step === "inhibit" && (
          <>
            <Label id="interneuron" side="left" at={[BODY_I[0] - 0.5, BODY_I[1], BODY_I[2]]} />
            <Label id="motorh" side="below" at={[BODY_H[0], BODY_H[1] - 0.7, BODY_H[2]]} />
            <Label id="hamstring" side="below" at={[-6, 1.5, 1]} />
          </>
        )}
      </group>
    </ReflexTime.Provider>
  );
}
