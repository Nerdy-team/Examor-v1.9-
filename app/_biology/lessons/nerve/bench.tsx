"use client";
// The nerve message — the resting potential, measured (a diagram, units about a centimetre; the axon drawn far
// thicker than its half millimetre). A squid on the bench, its giant axons glowing through the mantle; one of them,
// taken out, lies in a dish of seawater. Two glass microelectrodes, each on a micromanipulator, are lowered onto it and
// wired to an oscilloscope: both on the surface, the spot stays at 0 mV; the recording one pushed through the
// membrane, it drops to −70 mV and stays there — the inside is negative: the resting potential.

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, useSyncExternalStore } from "react";
import * as THREE from "three";
import { clock } from "../../core/clock";
import type { Tx, Vec3 } from "../../core/lesson";
import { ramp } from "../../core/math";
import { tx, useLang } from "../../i18n";
import { textMaterial } from "../../view3d/inst";
import { Label } from "../../view3d/Label";
import { dotTexture, glowMaterial } from "../../view3d/materials";
import { Pick } from "../../view3d/Pick";
import { apMsAt, apMv, artefact, electrodesAt, PHASES, potentialAt, SHOCK_AT, span, stimulatorAt, SWEEP } from "./timing";

export const SQUID_COLOR = "#ff9ec4";
export const AXON_COLOR = "#ffd9a0";
export const SEAWATER_COLOR = "#5ac8fa";
export const REF_COLOR = "#8e8e93";
export const REC_COLOR = "#64d2ff";
export const SCOPE_GREEN = "#30d158";

function Word({ at, text, color, h }: { at: Vec3; text: string; color: string; h: number }) {
  const m = useMemo(() => textMaterial(text, color, 56), [text, color]);
  return <sprite position={at} material={m} scale={[h * (m.userData.aspect as number), h, 1]} renderOrder={6} />;
}

// ── the squid ──

const tube = (pts: Vec3[], r: number, n = 40) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), n, r, 8, false);
/** the mantle's radius at x (its tail at −10, its opening at 0) */
const mantleR = (x: number) => {
  const u = Math.min(1, Math.max(0, (x + 10) / 10));
  return 2.3 * Math.pow(u, 0.55) * (1 - 0.12 * Math.pow(u, 6));
};
/** the giant axons: from the stellate ganglion back along the mantle (the hindmost the thickest) */
const GANGLION: Vec3 = [-0.8, 0.9, 1.3];
const GIANT_AXONS: { to: number; r: number }[] = [
  { to: -3.2, r: 0.08 },
  { to: -5.4, r: 0.11 },
  { to: -8.2, r: 0.16 },
];
const giantPath = (to: number): Vec3[] => {
  const mid = (to - 0.8) / 2;
  return [GANGLION, [mid, mantleR(mid) * 0.62, mantleR(mid) * 0.62], [to, mantleR(to) * 0.6, mantleR(to) * 0.55]];
};

/** a squid lying on its side, head and arms toward +x (about 20 units long), its giant axons lit by `glow` */
export function Squid({ axonMat }: { axonMat?: THREE.Material }) {
  const rim = useMemo(() => glowMaterial({ color: SQUID_COLOR, power: 2.4, strength: 0.85, base: 0.03 }), []);
  const fill = useMemo(() => new THREE.MeshStandardMaterial({ color: SQUID_COLOR, emissive: SQUID_COLOR, emissiveIntensity: 0.12, transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide }), []);
  const ownAxonMat = useMemo(() => new THREE.MeshStandardMaterial({ color: AXON_COLOR, emissive: AXON_COLOR, emissiveIntensity: 0.6 }), []);
  const g = useMemo(() => {
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i <= 30; i++) {
      const x = -10 + (10 * i) / 30;
      pts.push(new THREE.Vector2(Math.max(0.02, mantleR(x)), x + 5));
    }
    const mantle = new THREE.LatheGeometry(pts, 40);
    mantle.rotateZ(-Math.PI / 2);
    mantle.translate(-5, 0, 0);
    const head = new THREE.SphereGeometry(1, 28, 18);
    head.scale(1.5, 1.3, 1.4);
    head.translate(1.3, 0, 0);
    const arms = Array.from({ length: 8 }, (_, k) => {
      const a = (k / 8) * Math.PI * 2;
      const c = Math.cos(a);
      const s = Math.sin(a);
      return tube(
        [
          [2.5, 0.5 * c, 0.5 * s],
          [4.6, 0.85 * c, 0.85 * s],
          [6.6 + 0.4 * Math.sin(k * 1.7), 0.55 * c + 0.2, 0.6 * s],
        ],
        0.3,
      );
    });
    const tentacles = [-1, 1].map((z) =>
      tube(
        [
          [2.5, 0, 0.3 * z],
          [5.5, -0.2, 0.9 * z],
          [8.8, 0.1, 1.2 * z],
        ],
        0.17,
      ),
    );
    const fin = new THREE.Shape();
    fin.moveTo(-10.2, 0);
    fin.quadraticCurveTo(-8.4, 3.4, -5.6, 0);
    fin.lineTo(-10.2, 0);
    const fins = [1, -1].map((z) => {
      const f = new THREE.ShapeGeometry(fin, 12);
      f.rotateX(z * Math.PI / 2);
      return f;
    });
    const axons = GIANT_AXONS.map((a) => tube(giantPath(a.to), a.r, 30));
    return { mantle, head, arms, tentacles, fins, axons };
  }, []);
  const am = axonMat ?? ownAxonMat;
  return (
    <group>
      <mesh geometry={g.mantle} material={rim} />
      <mesh geometry={g.mantle} material={fill} />
      <mesh geometry={g.head} material={rim} />
      <mesh geometry={g.head} material={fill} />
      {g.fins.map((f, i) => (
        <mesh key={i} geometry={f} material={fill} />
      ))}
      {[...g.arms, ...g.tentacles].map((a, i) => (
        <mesh key={i} geometry={a} material={rim} />
      ))}
      {[-1, 1].map((z) => (
        <mesh key={z} position={[1.5, 0.35, 1.2 * z]} scale={0.45}>
          <sphereGeometry args={[1, 16, 12]} />
          <meshStandardMaterial color="#101014" emissive="#3a3a48" emissiveIntensity={0.4} />
        </mesh>
      ))}
      <mesh position={GANGLION} scale={0.32} material={am}>
        <sphereGeometry args={[1, 14, 10]} />
      </mesh>
      {g.axons.map((a, i) => (
        <mesh key={i} geometry={a} material={am} />
      ))}
    </group>
  );
}

// ── the bench ──

const SQUID_AT: Vec3 = [-19, 2.0, 1];
const SQUID_K = 0.85;
const DISH_R = 7.5;
const WATER_Y = 1.4;
export const AXON_Y = 0.9;
export const AXON_R = 0.42;
const AXON_X = 6.4;
/** each microelectrode: where its tip meets the axon's top, the way it comes from (up its shaft), its colour */
const PROBES = {
  ref: { tip: [-2.4, AXON_Y + AXON_R, 0] as Vec3, dir: new THREE.Vector3(-0.55, 1, -0.4).normalize(), color: REF_COLOR },
  rec: { tip: [2.4, AXON_Y + AXON_R, 0] as Vec3, dir: new THREE.Vector3(0.55, 1, -0.4).normalize(), color: REC_COLOR },
};
const RAISE = 5;
const BLOCK_AT = 12.5;
const blockOf = (k: keyof typeof PROBES): Vec3 => {
  const p = PROBES[k];
  return [p.tip[0] + p.dir.x * BLOCK_AT, p.tip[1] + p.dir.y * BLOCK_AT, p.tip[2] + p.dir.z * BLOCK_AT];
};
export const SCOPE_AT: Vec3 = [17.5, 0, -2.5];
const SCOPE = { w: 11, h: 8.4, d: 7 };
const SCOPE_TURN = -0.62;
/** the oscilloscope's inputs: on its left side, toward the back (the wires come round behind the dish) */
const INPUT_LOCAL: Vec3[] = [
  [-SCOPE.w / 2 - 0.1, 1.3, -1.6],
  [-SCOPE.w / 2 - 0.1, 1.3, 0.2],
];
function scopePoint(l: Vec3): Vec3 {
  const c = Math.cos(SCOPE_TURN);
  const s = Math.sin(SCOPE_TURN);
  return [SCOPE_AT[0] + l[0] * c + l[2] * s, l[1], SCOPE_AT[2] - l[0] * s + l[2] * c];
}

// ── the oscilloscope's screen: a canvas drawn on ──

let screen: { cv: HTMLCanvasElement; tex: THREE.CanvasTexture } | null = null;
function getScreen() {
  if (!screen) {
    const cv = document.createElement("canvas");
    cv.width = 800;
    cv.height = 560;
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    screen = { cv, tex };
  }
  return screen;
}
const MV_TOP = 30;
const MV_BOTTOM = -100;
/** the oscilloscope's picture at time t: the grid, the 0 mV line, the trace so far and the reading */
export function drawScope(ctx: CanvasRenderingContext2D, w: number, h: number, t: number) {
  if (t >= span("action").start) return drawSpike(ctx, w, h, t);
  ctx.fillStyle = "#03110a";
  ctx.fillRect(0, 0, w, h);
  const left = 70;
  const right = w - 20;
  const top = 70;
  const bottom = h - 30;
  const yOf = (mv: number) => top + ((MV_TOP - mv) / (MV_TOP - MV_BOTTOM)) * (bottom - top);
  ctx.strokeStyle = "rgba(48,209,88,0.16)";
  ctx.lineWidth = 1;
  for (let i = 0; i <= 10; i++) {
    const x = left + ((right - left) * i) / 10;
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.lineTo(x, bottom);
    ctx.stroke();
  }
  for (let mv = MV_BOTTOM; mv <= MV_TOP; mv += 10) {
    ctx.beginPath();
    ctx.moveTo(left, yOf(mv));
    ctx.lineTo(right, yOf(mv));
    ctx.stroke();
  }
  ctx.font = "600 26px system-ui, sans-serif";
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  for (const mv of [0, -70]) {
    ctx.fillStyle = "rgba(48,209,88,0.75)";
    ctx.fillText(mv === 0 ? "0" : "−70", left - 10, yOf(mv));
    ctx.strokeStyle = mv === 0 ? "rgba(48,209,88,0.45)" : "rgba(48,209,88,0.3)";
    ctx.setLineDash(mv === 0 ? [] : [10, 8]);
    ctx.beginPath();
    ctx.moveTo(left, yOf(mv));
    ctx.lineTo(right, yOf(mv));
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.fillStyle = "rgba(48,209,88,0.6)";
  ctx.font = "600 22px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("mV", 14, top - 30);
  // the trace so far
  const now = Math.min(t, SWEEP.t1);
  const xOf = (s: number) => left + ((s - SWEEP.t0) / (SWEEP.t1 - SWEEP.t0)) * (right - left);
  ctx.strokeStyle = SCOPE_GREEN;
  ctx.shadowColor = SCOPE_GREEN;
  ctx.shadowBlur = 12;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(left, yOf(potentialAt(SWEEP.t0)));
  if (now > SWEEP.t0) for (let s = SWEEP.t0; s <= now; s += 0.05) ctx.lineTo(xOf(s), yOf(potentialAt(s)));
  ctx.stroke();
  // the spot
  const sx = now > SWEEP.t0 ? xOf(now) : left;
  ctx.fillStyle = "#c8ffd6";
  ctx.beginPath();
  ctx.arc(sx, yOf(potentialAt(Math.max(now, SWEEP.t0))), 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  // the reading
  const v = Math.round(potentialAt(t));
  ctx.fillStyle = SCOPE_GREEN;
  ctx.font = "700 46px system-ui, sans-serif";
  ctx.textAlign = "right";
  ctx.fillText(`${v === 0 ? "0" : `−${-v}`} mV`, right, top - 32);
}

/** the oscilloscope set to a fast sweep (5 ms across): the shock's artefact, then the action potential */
function drawSpike(ctx: CanvasRenderingContext2D, w: number, h: number, t: number) {
  ctx.fillStyle = "#03110a";
  ctx.fillRect(0, 0, w, h);
  const left = 80;
  const right = w - 20;
  const top = 80;
  const bottom = h - 60;
  const TOPV = 40;
  const BOTV = -100;
  const yOf = (mv: number) => top + ((TOPV - mv) / (TOPV - BOTV)) * (bottom - top);
  const xOf = (ms: number) => left + (ms / 5) * (right - left);
  ctx.strokeStyle = "rgba(48,209,88,0.16)";
  ctx.lineWidth = 1;
  for (let i = 0; i <= 10; i++) {
    ctx.beginPath();
    ctx.moveTo(xOf(i / 2), top);
    ctx.lineTo(xOf(i / 2), bottom);
    ctx.stroke();
  }
  for (let mv = BOTV; mv <= TOPV; mv += 10) {
    ctx.beginPath();
    ctx.moveTo(left, yOf(mv));
    ctx.lineTo(right, yOf(mv));
    ctx.stroke();
  }
  ctx.font = "600 26px system-ui, sans-serif";
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  for (const mv of [30, 0, -70]) {
    ctx.fillStyle = "rgba(48,209,88,0.75)";
    ctx.fillText(mv === 30 ? "+30" : mv === 0 ? "0" : "−70", left - 10, yOf(mv));
    ctx.strokeStyle = mv === 0 ? "rgba(48,209,88,0.45)" : "rgba(48,209,88,0.28)";
    ctx.setLineDash(mv === 0 ? [] : [10, 8]);
    ctx.beginPath();
    ctx.moveTo(left, yOf(mv));
    ctx.lineTo(right, yOf(mv));
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.textAlign = "center";
  ctx.font = "600 22px system-ui, sans-serif";
  for (let i = 0; i <= 5; i++) ctx.fillText(String(i), xOf(i), bottom + 24);
  ctx.textAlign = "right";
  ctx.fillText("ms", right, bottom + 48);
  ctx.textAlign = "left";
  ctx.fillText("mV", 14, top - 34);
  const now = apMsAt(t);
  const v = (ms: number) => apMv(ms) + artefact(ms);
  ctx.strokeStyle = SCOPE_GREEN;
  ctx.shadowColor = SCOPE_GREEN;
  ctx.shadowBlur = 12;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(left, yOf(v(0)));
  for (let ms = 0; ms <= now; ms += 0.01) ctx.lineTo(xOf(ms), yOf(v(ms)));
  ctx.stroke();
  ctx.fillStyle = "#c8ffd6";
  ctx.beginPath();
  ctx.arc(xOf(now), yOf(v(now)), 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  const r = Math.round(apMv(now));
  ctx.fillStyle = SCOPE_GREEN;
  ctx.font = "700 46px system-ui, sans-serif";
  ctx.textAlign = "right";
  ctx.fillText(`${r > 0 ? `+${r}` : r === 0 ? "0" : `−${-r}`} mV`, right, top - 34);
}

// ── the materials changed every frame ──
let mats: { axon: THREE.MeshStandardMaterial; squidAxon: THREE.MeshStandardMaterial } | null = null;
function benchMats() {
  if (!mats)
    mats = {
      axon: new THREE.MeshStandardMaterial({ color: AXON_COLOR, emissive: AXON_COLOR, emissiveIntensity: 0.3, transparent: true, opacity: 0.75, roughness: 0.4 }),
      squidAxon: new THREE.MeshStandardMaterial({ color: AXON_COLOR, emissive: AXON_COLOR, emissiveIntensity: 0.6 }),
    };
  return mats;
}

/** a glass microelectrode on its holder (its tip at the origin, its shaft up +y) */
export function Microelectrode({ color }: { color: string }) {
  return (
    <group>
      <mesh position={[0, 1.6, 0]}>
        <cylinderGeometry args={[0.2, 0.012, 3.2, 14]} />
        <meshPhysicalMaterial color="#e8f6ff" transparent opacity={0.5} roughness={0.05} depthWrite={false} />
      </mesh>
      {/* the KCl solution and the silver wire inside */}
      <mesh position={[0, 2.4, 0]}>
        <cylinderGeometry args={[0.1, 0.02, 1.6, 10]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.5} transparent opacity={0.7} />
      </mesh>
      <mesh position={[0, 5.2, 0]}>
        <cylinderGeometry args={[0.2, 0.2, 4, 14, 1, true]} />
        <meshPhysicalMaterial color="#e8f6ff" transparent opacity={0.4} roughness={0.05} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 5.2, 0]}>
        <cylinderGeometry args={[0.05, 0.05, 4.2, 6]} />
        <meshStandardMaterial color="#d8d8de" emissive={color} emissiveIntensity={0.35} metalness={0.6} roughness={0.3} />
      </mesh>
      <mesh position={[0, 10.6, 0]}>
        <cylinderGeometry args={[0.34, 0.34, 7, 16]} />
        <meshStandardMaterial color="#3a3a3c" metalness={0.5} roughness={0.35} />
      </mesh>
      <mesh position={[0, 7.25, 0]}>
        <cylinderGeometry args={[0.4, 0.4, 0.3, 16]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.4} />
      </mesh>
    </group>
  );
}

/** the oscilloscope: a dark box, its screen (the canvas), knobs and two inputs */
export function OscilloscopeModel({ map }: { map?: THREE.Texture }) {
  return (
    <group>
      <mesh position={[0, SCOPE.h / 2, 0]}>
        <boxGeometry args={[SCOPE.w, SCOPE.h, SCOPE.d]} />
        <meshStandardMaterial color="#2c2c2e" roughness={0.45} metalness={0.2} />
      </mesh>
      <mesh position={[-1.3, SCOPE.h / 2 + 0.5, SCOPE.d / 2 + 0.01]}>
        <planeGeometry args={[7.4, 5.2]} />
        {map ? <meshBasicMaterial map={map} toneMapped={false} /> : <meshBasicMaterial color="#03110a" />}
      </mesh>
      <mesh position={[-1.3, SCOPE.h / 2 + 0.5, SCOPE.d / 2 + 0.005]}>
        <planeGeometry args={[7.8, 5.6]} />
        <meshStandardMaterial color="#121214" />
      </mesh>
      {[
        [3.9, 6.4],
        [3.9, 4.6],
        [3.9, 2.8],
      ].map(([x, y], i) => (
        <mesh key={i} position={[x, y, SCOPE.d / 2 + 0.2]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.5, 0.5, 0.4, 20]} />
          <meshStandardMaterial color="#8e8e93" metalness={0.5} roughness={0.3} />
        </mesh>
      ))}
      {[REF_COLOR, REC_COLOR].map((c, i) => (
        <mesh key={i} position={INPUT_LOCAL[i]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.32, 0.32, 0.3, 16]} />
          <meshStandardMaterial color={c} emissive={c} emissiveIntensity={0.4} />
        </mesh>
      ))}
    </group>
  );
}

function Probe({ k }: { k: keyof typeof PROBES }) {
  const p = PROBES[k];
  const g = useRef<THREE.Group>(null);
  const q = useMemo(() => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), p.dir), [p.dir]);
  useFrame(() => {
    const e = electrodesAt(clock.get().t);
    const along = RAISE * (1 - e.down) - (k === "rec" ? 0.75 * e.pierce : 0);
    g.current?.position.set(p.tip[0] + p.dir.x * along, p.tip[1] + p.dir.y * along, p.tip[2] + p.dir.z * along);
  });
  const block = blockOf(k);
  const wire = useMemo(() => {
    const a = new THREE.Vector3(...block).add(new THREE.Vector3(0, 0.6, 0));
    const end = new THREE.Vector3(...scopePoint(INPUT_LOCAL[k === "rec" ? 1 : 0]));
    // down its stand to the bench, then along the back of the bench to the oscilloscope's side
    const back = -9.2 - (k === "rec" ? 0.6 : 0);
    const pts = [a, new THREE.Vector3(block[0] + 0.5, block[1] * 0.55, block[2] - 0.7), new THREE.Vector3(block[0] + 0.7, 0.35, block[2] - 1.6), new THREE.Vector3(block[0] + 3, 0.3, back), new THREE.Vector3(end.x - 4, 0.3, back), new THREE.Vector3(end.x - 1.5, 0.8, end.z - 0.5), end];
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, "centripetal"), 120, 0.09, 8, false);
  }, [block, k]);
  return (
    <group>
      <Pick id={k === "ref" ? "refelectrode" : "recelectrode"}>
        <group ref={g} position={p.tip} quaternion={q}>
          <Microelectrode color={p.color} />
        </group>
      </Pick>
      {/* the micromanipulator: a block the holder slides through, on its stand */}
      <Pick id="manipulator">
        <mesh position={block} quaternion={q}>
          <boxGeometry args={[1.5, 2.2, 1.5]} />
          <meshStandardMaterial color="#48484a" metalness={0.4} roughness={0.4} />
        </mesh>
        <mesh position={[block[0], block[1] / 2, block[2] - 0.2]}>
          <cylinderGeometry args={[0.28, 0.28, block[1], 12]} />
          <meshStandardMaterial color="#636366" metalness={0.6} roughness={0.3} />
        </mesh>
        <mesh position={[block[0], 0.15, block[2] - 0.2]}>
          <boxGeometry args={[3, 0.3, 3]} />
          <meshStandardMaterial color="#3a3a3c" />
        </mesh>
      </Pick>
      <mesh geometry={wire}>
        <meshStandardMaterial color={p.color} emissive={p.color} emissiveIntensity={0.25} roughness={0.5} />
      </mesh>
    </group>
  );
}

// ── the stimulator and its two electrodes at the axon's left end; the impulse running along the axon ──

const STIM_AT: Vec3 = [-9.5, 0, 8.5];
const STIM_TURN = 0.35;
const HOLDER: Vec3 = [-5, 4.4, 0];
export const STIM_X = [-5.5, -4.5];
export const STIM_RED = "#ff453a";
let stimMats: { button: THREE.MeshStandardMaterial; ring: THREE.MeshBasicMaterial; spark: THREE.SpriteMaterial } | null = null;
function stimMat() {
  if (!stimMats)
    stimMats = {
      button: new THREE.MeshStandardMaterial({ color: STIM_RED, emissive: STIM_RED, emissiveIntensity: 0.3 }),
      ring: new THREE.MeshBasicMaterial({ color: "#9fe6ff", transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }),
      spark: new THREE.SpriteMaterial({ map: dotTexture(), color: "#fff2a8", transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }),
    };
  return stimMats;
}

/** the stimulator: a box with a dial, a shock button and two outputs */
export function StimulatorModel({ button }: { button?: THREE.Material }) {
  return (
    <group>
      <mesh position={[0, 1.3, 0]}>
        <boxGeometry args={[5.4, 2.6, 3.8]} />
        <meshStandardMaterial color="#3a3a3c" roughness={0.45} metalness={0.2} />
      </mesh>
      <mesh position={[-1.3, 1.5, 1.92]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.7, 0.7, 0.35, 24]} />
        <meshStandardMaterial color="#8e8e93" metalness={0.5} roughness={0.3} />
      </mesh>
      <mesh position={[-1.3, 1.85, 2.12]}>
        <boxGeometry args={[0.12, 0.5, 0.06]} />
        <meshStandardMaterial color="#f2f2f7" />
      </mesh>
      <mesh position={[1.2, 1.5, 1.95]} rotation={[Math.PI / 2, 0, 0]} material={button}>
        <cylinderGeometry args={[0.5, 0.5, 0.4, 20]} />
        {!button && <meshStandardMaterial color={STIM_RED} emissive={STIM_RED} emissiveIntensity={0.3} />}
      </mesh>
      {[1.0, 2.0].map((x) => (
        <mesh key={x} position={[x + 0.2, 0.55, 1.95]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.22, 0.22, 0.3, 14]} />
          <meshStandardMaterial color={x < 1.5 ? STIM_RED : "#1c1c1e"} />
        </mesh>
      ))}
    </group>
  );
}

function Stimulation() {
  const g = useRef<THREE.Group>(null);
  const holder = useRef<THREE.Group>(null);
  const wires = useRef<THREE.Group>(null);
  const ring = useRef<THREE.Mesh>(null);
  const spark = useRef<THREE.Sprite>(null);
  useFrame(() => {
    const t = clock.get().t;
    const k = stimulatorAt(t);
    const M = stimMat();
    if (g.current) g.current.visible = k > 0.001;
    if (holder.current) holder.current.position.y = 5 * (1 - k);
    if (wires.current) wires.current.visible = k > 0.98;
    // the shock: the button lit, a spark at the electrodes; the impulse runs along the axon (seen while the spot draws)
    const ms = t >= SHOCK_AT && t < span("depol").start ? apMsAt(t) : -1;
    M.button.emissiveIntensity = 0.3 + (ms >= 0 && ms < 0.4 ? 1.6 : 0);
    M.spark.opacity = ms >= 0 && ms < 0.25 ? 1 - ms / 0.25 : 0;
    if (spark.current) spark.current.scale.setScalar(1.5 + 4 * M.spark.opacity);
    if (ring.current) {
      const on = ms > 0.02 && ms < 1.05;
      ring.current.visible = on;
      ring.current.position.x = -5 + 11.4 * Math.min(1, ms);
      M.ring.opacity = on ? 0.9 * (1 - Math.max(0, ms - 0.9) / 0.15) : 0;
    }
  });
  const wireGeo = useMemo(() => {
    const out = new THREE.Vector3(...STIM_AT).add(new THREE.Vector3(1.5 * Math.cos(STIM_TURN), 0.6, 1.95 - 1.5 * Math.sin(STIM_TURN)));
    return STIM_X.map((x, i) => {
      const a = new THREE.Vector3(x, HOLDER[1] + 0.6, 0);
      const pts = [a, new THREE.Vector3(x - 1.5, HOLDER[1] + 1.8, 1.5 + i * 0.4), new THREE.Vector3(-8, 2.2, 6 + i * 0.3), new THREE.Vector3(out.x + i * 0.9, 0.9, out.z + 0.6)];
      return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, "centripetal"), 60, 0.08, 8, false);
    });
  }, []);
  const ringGeo = useMemo(() => new THREE.TorusGeometry(AXON_R + 0.12, 0.14, 10, 40), []);
  const M = stimMat();
  return (
    <group ref={g} visible={false}>
      <Pick id="stimulator">
        <group position={STIM_AT} rotation={[0, STIM_TURN, 0]}>
          <StimulatorModel button={M.button} />
        </group>
      </Pick>
      <Pick id="stimelectrodes">
        <group ref={holder}>
          <mesh position={HOLDER}>
            <boxGeometry args={[2.4, 0.8, 0.9]} />
            <meshStandardMaterial color="#d1d1d6" roughness={0.5} />
          </mesh>
          {STIM_X.map((x) => (
            <mesh key={x} position={[x, (HOLDER[1] + AXON_Y + AXON_R) / 2, 0]}>
              <cylinderGeometry args={[0.05, 0.05, HOLDER[1] - AXON_Y - AXON_R, 6]} />
              <meshStandardMaterial color="#e5e5ea" metalness={0.8} roughness={0.25} emissive="#ffffff" emissiveIntensity={0.15} />
            </mesh>
          ))}
        </group>
        <group ref={wires}>
          {wireGeo.map((w, i) => (
            <mesh key={i} geometry={w}>
              <meshStandardMaterial color={i ? "#1c1c1e" : STIM_RED} roughness={0.5} />
            </mesh>
          ))}
        </group>
      </Pick>
      <Pick id="actionpotential">
        <mesh ref={ring} geometry={ringGeo} position={[-5, AXON_Y, 0]} rotation={[0, Math.PI / 2, 0]} material={M.ring} visible={false} renderOrder={7} />
      </Pick>
      <sprite ref={spark} position={[-5, AXON_Y + AXON_R + 0.2, 0.4]} material={M.spark} renderOrder={8} />
    </group>
  );
}

const W: Record<string, Tx> = {
  axon: { en: "Its giant axons are up to 1 mm across: wide enough to push an electrode into", fr: "Ses axones géants atteignent 1 mm de diamètre : assez pour y enfoncer une électrode", ar: "يصل قطر محاوره العملاقة إلى 1 mm: يكفي لإدخال مسرى فيها" },
  outside: { en: "Both tips outside the axon: the screen stays at 0 mV", fr: "Les deux pointes hors de l'axone : l'écran reste à 0 mV", ar: "الطرفان خارج المحور: تبقى الشاشة عند 0 mV" },
  inside: { en: "The tip crosses the membrane: the spot drops to −70 mV and stays — the inside is negative", fr: "La pointe traverse la membrane : le spot descend à −70 mV et y reste — l'intérieur est négatif", ar: "يخترق الطرف الغشاء: ينزل الخط إلى ‎−70 mV ويبقى — الداخل سالب" },
  stimulator: { en: "The oscilloscope is set to a fast sweep: 5 milliseconds across the screen", fr: "L'oscilloscope passe en balayage rapide : 5 millisecondes sur la largeur de l'écran", ar: "يضبط راسم الاهتزاز على مسح سريع: 5 ميلي ثانية على عرض الشاشة" },
  spike: { en: "After the shock's artefact, the spot rises to +30 mV, falls below −70 mV, then returns to rest", fr: "Après l'artefact du choc, le spot monte à +30 mV, redescend sous −70 mV, puis revient au repos", ar: "بعد أثر الصدمة يرتفع الخط إلى ‎+30 mV ثم ينزل تحت ‎−70 mV ثم يعود إلى الراحة" },
};
const BENCH_STEPS = ["axon", "outside", "inside", "stimulator", "spike"];
const snap = () => {
  const t = clock.get().t;
  const st = PHASES.flatMap((p) => p.steps ?? []).find((s) => t >= s.start && t < s.end);
  return st && BENCH_STEPS.includes(st.id) ? st.id : t < span("axon").start ? "axon" : t >= span("action").start ? "spike" : "inside";
};

export function BenchScene() {
  const lang = useLang();
  const step = useSyncExternalStore(clock.subscribe, snap, () => "inside");
  const last = useRef("");
  useFrame(() => {
    const t = clock.get().t;
    const key = String(Math.round(t * 8));
    if (key !== last.current) {
      last.current = key;
      const s = getScreen();
      drawScope(s.cv.getContext("2d")!, s.cv.width, s.cv.height, t);
      s.tex.needsUpdate = true;
    }
    const M = benchMats();
    const lit = step === "axon" ? 0.6 + 0.6 * (0.5 + 0.5 * Math.sin(t * 4)) * ramp(t, span("axon").start + 0.5, span("axon").start + 1.5) : 0.5;
    M.squidAxon.emissiveIntensity = lit;
    M.axon.emissiveIntensity = step === "axon" ? 0.3 + 0.4 * ramp(t, span("axon").start + 4, span("axon").start + 5) : 0.3;
  });
  const axonGeo = useMemo(() => {
    const g = new THREE.CylinderGeometry(AXON_R, AXON_R, AXON_X * 2, 32, 1);
    g.rotateZ(Math.PI / 2);
    return g;
  }, []);
  const axonRim = useMemo(() => glowMaterial({ color: AXON_COLOR, power: 2, strength: 0.7, base: 0.02 }), []);
  const M = benchMats();
  return (
    <group>
      {/* the bench top */}
      <mesh position={[-2, -0.3, -1]}>
        <boxGeometry args={[64, 0.6, 22]} />
        <meshStandardMaterial color="#18181b" roughness={0.8} />
      </mesh>
      <Pick id="squid" rim={0.4}>
        <group position={SQUID_AT} scale={SQUID_K}>
          <Squid axonMat={M.squidAxon} />
        </group>
      </Pick>
      {/* the dish of seawater with the axon */}
      <Pick id="seawater" rim={0.5}>
        <mesh position={[0, 0.9, 0]}>
          <cylinderGeometry args={[DISH_R, DISH_R, 1.8, 64, 1, true]} />
          <meshPhysicalMaterial color="#dfeefa" transparent opacity={0.22} roughness={0.05} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
        <mesh position={[0, 0.05, 0]}>
          <cylinderGeometry args={[DISH_R, DISH_R, 0.1, 64]} />
          <meshPhysicalMaterial color="#dfeefa" transparent opacity={0.25} roughness={0.05} depthWrite={false} />
        </mesh>
        <mesh position={[0, WATER_Y / 2 + 0.05, 0]}>
          <cylinderGeometry args={[DISH_R - 0.1, DISH_R - 0.1, WATER_Y - 0.1, 64]} />
          <meshStandardMaterial color={SEAWATER_COLOR} emissive={SEAWATER_COLOR} emissiveIntensity={0.12} transparent opacity={0.18} depthWrite={false} />
        </mesh>
      </Pick>
      <Pick id="giantaxon">
        <mesh geometry={axonGeo} position={[0, AXON_Y, 0]} material={M.axon} />
        <mesh geometry={axonGeo} position={[0, AXON_Y, 0]} material={axonRim} scale={1.03} />
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * (AXON_X - 0.4), AXON_Y, 0]} rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[AXON_R + 0.06, 0.07, 8, 20]} />
            <meshStandardMaterial color="#f2f2f7" />
          </mesh>
        ))}
      </Pick>
      <Stimulation />
      <Probe k="ref" />
      <Probe k="rec" />
      <Pick id="oscilloscope">
        <group position={SCOPE_AT} rotation={[0, SCOPE_TURN, 0]}>
          <OscilloscopeModel map={getScreen().tex} />
        </group>
      </Pick>
      <Word at={[-1, -4.6, 9]} text={tx(W[step], lang)} color={step === "inside" || step === "spike" ? SCOPE_GREEN : "#f5f5f7"} h={1.3} />
      {step === "axon" && (
        <>
          <Label id="squid" at={[SQUID_AT[0] - 3, SQUID_AT[1] + 2.4, SQUID_AT[2]]} />
          <Label id="giantaxon" side="below" at={[SQUID_AT[0] - 5.6 * SQUID_K, SQUID_AT[1] + 0.2, SQUID_AT[2] + 1.6]} />
          <Label id="giantaxon" at={[-4.5, AXON_Y + AXON_R, 0]} />
          <Label id="seawater" side="below" at={[3.5, 0.6, DISH_R - 0.6]} />
        </>
      )}
      {step === "outside" && (
        <>
          <Label id="refelectrode" side="left" at={[-4.4, 4.8, -1]} />
          <Label id="recelectrode" side="right" at={[4.4, 4.8, -1]} />
          <Label id="manipulator" at={[blockOf("ref")[0], blockOf("ref")[1] + 1.4, blockOf("ref")[2]]} />
          <Label id="oscilloscope" at={[SCOPE_AT[0], SCOPE.h + 0.4, SCOPE_AT[2]]} />
        </>
      )}
      {step === "inside" && <Label id="recelectrode" side="right" at={[4.4, 4.8, -1]} />}
      {step === "stimulator" && (
        <>
          <Label id="stimulator" side="left" at={[STIM_AT[0] - 2.6, 2.0, STIM_AT[2]]} />
          <Label id="stimelectrodes" side="left" at={[HOLDER[0] - 1.3, HOLDER[1], 0]} />
        </>
      )}
      {step === "spike" && <Label id="oscilloscope" at={[SCOPE_AT[0], SCOPE.h + 0.4, SCOPE_AT[2]]} />}
    </group>
  );
}
