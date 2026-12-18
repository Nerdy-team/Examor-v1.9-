"use client";
// The nerve message — the stimulation bench (a diagram, units about a centimetre). A nerve chamber on a stand: in it
// one fibre, a whole nerve (a frog's sciatic nerve, its section magnified above it, each fibre lighting when it answers)
// or a muscle strip with a spindle stretched by weights over a pulley. Two stimulating electrodes from the stimulator,
// two recording electrodes to the oscilloscope, whose screen superimposes the sweeps: the shock's artefact, then the
// action potential (or nothing); the nerve's global potential; the receptor's train of action potentials.

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, useSyncExternalStore } from "react";
import * as THREE from "three";
import { clock } from "../../core/clock";
import type { Tx, Vec3 } from "../../core/lesson";
import { tx, useLang } from "../../i18n";
import { useView, view } from "../../core/view";
import { Instances, Pen, TextPool, Texts, textMaterial } from "../../view3d/inst";
import { Label } from "../../view3d/Label";
import { dotTexture, glowMaterial } from "../../view3d/materials";
import { Pick } from "../../view3d/Pick";
import { AXON_COLOR, OscilloscopeModel, SCOPE_GREEN, STIM_RED, StimulatorModel } from "./bench";
import { AP_GLOW } from "./race";
import { QUAD_COLOR, SENSORY_COLOR } from "./reflex";
import { fibreAnswer, frequency, NERVE_FIBRES, nerveAnswer, receptorSpikes, SHOCK_MS, type Prep, type Shock, STRETCH, SWEEP_MS } from "./stim";
import { BENCH, prepAt, runsAt } from "./stimState";
import { RUN_DRAW, stimStepAt } from "./timing";

export const CHAMBER_COLOR = "#cfe8ff";
export const NERVE_COLOR = "#f2ead8";
export const WEIGHT_COLOR = "#c7c7cc";
const FLOOR = 3;
const SPEC_Y = 4;
const CH = { x: 7.5, y: 2.3, z: 1.6 };
const S_X = [-5.2, -4.2];
const R_X = [4.2, 5.2];
const BAR_Y = 8.6;
const STIM_AT: Vec3 = [-11, 0, 7];
const STIM_TURN = 0.35;
const SCOPE_AT: Vec3 = [17.5, 0, -2.5];
const SCOPE_TURN = -0.62;
const PULLEY: Vec3 = [8.5, SPEC_Y, 0];
const SECTION_AT: Vec3 = [0.5, 12.6, 0];
const SECTION_R = 2.7;

function Word({ at, text, color, h }: { at: Vec3; text: string; color: string; h: number }) {
  const m = useMemo(() => textMaterial(text, color, 56), [text, color]);
  return <sprite position={at} material={m} scale={[h * (m.userData.aspect as number), h, 1]} renderOrder={6} />;
}
const tubeOf = (pts: Vec3[], r: number, n = 60) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, "centripetal"), n, r, 8, false);

// ── the oscilloscope's screen ──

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
const drawOf = (s: Shock) => (s.prep === "receptor" ? RUN_DRAW.stretch : RUN_DRAW.shock);
/** how far a run's sweep is drawn at t (0 … 1) */
const progress = (at: number, s: Shock, t: number) => (at === -Infinity ? 1 : Math.max(0, Math.min(1, (t - at) / drawOf(s))));

/** the screen at t: the grid, the scale for what is on the bench, the sweeps (the newest bright, the ones before faint) */
export function drawStimScope(ctx: CanvasRenderingContext2D, w: number, h: number, t: number) {
  const prep = prepAt(t);
  const runs = runsAt(t);
  ctx.fillStyle = "#03110a";
  ctx.fillRect(0, 0, w, h);
  const left = 90;
  const right = w - 24;
  const top = 84;
  const bottom = h - 62;
  const range = prep === "nerve" ? { hi: 3.5, lo: -0.5 } : prep === "fibre" ? { hi: 40, lo: -100 } : { hi: 40, lo: -100 };
  const yOf = (v: number) => top + ((range.hi - v) / (range.hi - range.lo)) * (bottom - top);
  const span_ = prep === "receptor" ? 1 : SWEEP_MS;
  const xOf = (x: number) => left + (x / span_) * (right - left);
  ctx.strokeStyle = "rgba(48,209,88,0.15)";
  ctx.lineWidth = 1;
  for (let i = 0; i <= 10; i++) {
    const x = left + ((right - left) * i) / 10;
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.lineTo(x, bottom);
    ctx.stroke();
  }
  for (let i = 0; i <= 7; i++) {
    const y = top + ((bottom - top) * i) / 7;
    ctx.beginPath();
    ctx.moveTo(left, y);
    ctx.lineTo(right, y);
    ctx.stroke();
  }
  ctx.font = "600 26px system-ui, sans-serif";
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  const marks = prep === "nerve" ? [3, 0] : [30, 0, -70];
  for (const v of marks) {
    ctx.fillStyle = "rgba(48,209,88,0.75)";
    ctx.fillText(v > 0 ? `+${v}` : v === 0 ? "0" : `−${-v}`, left - 10, yOf(v));
    ctx.strokeStyle = v === 0 ? "rgba(48,209,88,0.45)" : "rgba(48,209,88,0.28)";
    ctx.setLineDash(v === 0 ? [] : [10, 8]);
    ctx.beginPath();
    ctx.moveTo(left, yOf(v));
    ctx.lineTo(right, yOf(v));
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.textAlign = "center";
  ctx.font = "600 22px system-ui, sans-serif";
  const ticks = prep === "receptor" ? [0, 0.2, 0.4, 0.6, 0.8, 1] : [0, 2, 4, 6, 8];
  for (const x of ticks) ctx.fillText(String(x), xOf(x), bottom + 24);
  ctx.textAlign = "right";
  ctx.fillText(prep === "receptor" ? "s" : "ms", right, bottom + 48);
  ctx.textAlign = "left";
  ctx.fillText("mV", 14, top - 36);
  // the sweeps
  runs.forEach((r, i) => {
    const newest = i === runs.length - 1;
    const k = progress(r.at, r.shock, t);
    if (k <= 0) return;
    ctx.strokeStyle = newest ? SCOPE_GREEN : "rgba(48,209,88,0.35)";
    ctx.shadowColor = SCOPE_GREEN;
    ctx.shadowBlur = newest ? 12 : 0;
    ctx.lineWidth = newest ? 4 : 2.5;
    ctx.beginPath();
    if (r.shock.prep === "receptor") {
      const spikes = receptorSpikes(r.shock.weight);
      ctx.moveTo(left, yOf(-70));
      const end = k;
      for (const s of spikes) {
        if (s > end) break;
        ctx.lineTo(xOf(s), yOf(-70));
        ctx.lineTo(xOf(s + 0.002), yOf(30));
        ctx.lineTo(xOf(s + 0.005), yOf(-78));
        ctx.lineTo(xOf(s + 0.009), yOf(-70));
      }
      ctx.lineTo(xOf(end), yOf(-70));
    } else {
      const mv = r.shock.prep === "nerve" ? nerveAnswer(r.shock).mv : fibreAnswer(r.shock).mv;
      const end = k * SWEEP_MS;
      ctx.moveTo(left, yOf(mv(0)));
      for (let ms = 0; ms <= end; ms += 0.02) ctx.lineTo(xOf(ms), yOf(Math.max(range.lo, Math.min(range.hi, mv(ms)))));
    }
    ctx.stroke();
    ctx.shadowBlur = 0;
    // the newest one's settings by its start
    if (newest) {
      ctx.fillStyle = SCOPE_GREEN;
      ctx.font = "700 40px system-ui, sans-serif";
      ctx.textAlign = "right";
      const s = r.shock;
      const label = s.prep === "receptor" ? `${s.weight} g · ${Math.round(frequency(s.weight))} Hz` : s.prep === "nerve" ? `${s.volts.toFixed(1)} V · ${nerveAnswer(s).amp.toFixed(1)} mV` : `${s.volts.toFixed(1)} V${s.shocks === 2 ? ` · ${s.gap} ms` : ""}`;
      ctx.fillText(label, right, top - 36);
    }
  });
  if (prep === "receptor") {
    // the stretch, under the trace
    ctx.strokeStyle = "rgba(255,214,10,0.7)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(left, bottom - 10);
    ctx.lineTo(xOf(STRETCH[0]), bottom - 10);
    ctx.lineTo(xOf(STRETCH[0]), bottom - 30);
    ctx.lineTo(xOf(STRETCH[1]), bottom - 30);
    ctx.lineTo(xOf(STRETCH[1]), bottom - 10);
    ctx.lineTo(right, bottom - 10);
    ctx.stroke();
  }
}

// ── the parts changed every frame ──
let mats: { button: THREE.MeshStandardMaterial; spark: THREE.SpriteMaterial; ring: THREE.MeshBasicMaterial; spindle: THREE.MeshStandardMaterial } | null = null;
function stimMats() {
  if (!mats)
    mats = {
      button: new THREE.MeshStandardMaterial({ color: STIM_RED, emissive: STIM_RED, emissiveIntensity: 0.3 }),
      spark: new THREE.SpriteMaterial({ map: dotTexture(), color: "#fff2a8", transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }),
      ring: new THREE.MeshBasicMaterial({ color: AP_GLOW, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }),
      spindle: new THREE.MeshStandardMaterial({ color: "#ffe1a8", emissive: "#ffd60a", emissiveIntensity: 0.3, transparent: true, opacity: 0.85 }),
    };
  return mats;
}
const section = new Pen(null);
const words = new Texts();

/** the newest run and where it is at t: the shock's moment passed or not, how far the impulse is from S to R (0 … 1) */
function nowRun(t: number) {
  const runs = runsAt(t);
  const r = runs[runs.length - 1];
  if (!r || r.at === -Infinity) return null;
  const k = progress(r.at, r.shock, t);
  return { r, k, since: t - r.at };
}

/** an electrode pair: two silver wires from a bar above down onto the specimen */
function Pair({ xs, top }: { xs: number[]; top: number }) {
  return (
    <group>
      <mesh position={[(xs[0] + xs[1]) / 2, BAR_Y, 0]}>
        <boxGeometry args={[2.4, 0.7, 0.9]} />
        <meshStandardMaterial color="#3a3a3c" metalness={0.3} roughness={0.4} />
      </mesh>
      {xs.map((x) => (
        <mesh key={x} position={[x, (BAR_Y + top) / 2, 0]}>
          <cylinderGeometry args={[0.07, 0.07, BAR_Y - top, 8]} />
          <meshStandardMaterial color="#e5e5ea" metalness={0.6} roughness={0.3} emissive="#e5e5ea" emissiveIntensity={0.12} />
        </mesh>
      ))}
    </group>
  );
}

const snapPrep = () => prepAt(clock.get().t);
const snapStep = () => stimStepAt(clock.get().t) ?? "threshold";
const snapWeight = () => {
  const r = runsAt(clock.get().t).at(-1);
  return r && r.shock.prep === "receptor" && (r.at === -Infinity || clock.get().t >= r.at) ? r.shock.weight : 0;
};

export function StimScene() {
  const lang = useLang();
  const prep = useSyncExternalStore(clock.subscribe, snapPrep, () => "fibre" as Prep);
  const step = useSyncExternalStore(clock.subscribe, snapStep, () => "threshold");
  const weight = useSyncExternalStore(clock.subscribe, snapWeight, () => 0);
  const onBench = useView((v) => v.bench === BENCH);
  const last = useRef("");
  const ring = useRef<THREE.Mesh>(null);
  const spark = useRef<THREE.Sprite>(null);
  const strip = useRef<THREE.Group>(null);
  const MR = stimMats();
  useFrame(({ camera }) => {
    const t = clock.get().t;
    const M = stimMats();
    const key = `${Math.round(t * 30)}|${view.get().bench}`;
    if (key !== last.current) {
      last.current = key;
      const s = getScreen();
      drawStimScope(s.cv.getContext("2d")!, s.cv.width, s.cv.height, t);
      s.tex.needsUpdate = true;
    }
    words.toward.copy(camera.position).normalize();
    const n = nowRun(t);
    // the shock: the button and a spark at S; the impulse from S to R
    const shockK = n && n.r.shock.prep !== "receptor" ? n.k * SWEEP_MS : -1;
    const lit = shockK >= SHOCK_MS && shockK < SHOCK_MS + 0.5;
    M.button.emissiveIntensity = lit ? 1.6 : 0.3;
    M.spark.opacity = lit ? 1 - (shockK - SHOCK_MS) / 0.5 : 0;
    let ringX: number | null = null;
    let ringO = 0;
    if (n && n.r.shock.prep !== "receptor" && shockK >= SHOCK_MS) {
      const answered = n.r.shock.prep === "nerve" ? nerveAnswer(n.r.shock).fibres.length > 0 : fibreAnswer(n.r.shock).spikes[0] > 0;
      const u = (shockK - SHOCK_MS) / 0.8;
      if (answered && u < 1.15) {
        ringX = (S_X[0] + S_X[1]) / 2 + ((R_X[0] + R_X[1]) / 2 - (S_X[0] + S_X[1]) / 2) * Math.min(1, u);
        ringO = n.r.shock.prep === "nerve" ? 0.3 + 0.7 * (nerveAnswer(n.r.shock).fibres.length / NERVE_FIBRES.length) : 1;
        if (u > 1) ringO *= (1.15 - u) / 0.15;
      }
    }
    // the receptor: an impulse leaving the spindle for each action potential
    if (n && n.r.shock.prep === "receptor") {
      const sec = n.k;
      const spikes = receptorSpikes(n.r.shock.weight);
      const lastSpike = [...spikes].reverse().find((s) => s <= sec);
      if (lastSpike !== undefined) {
        const u = (sec - lastSpike) / 0.03;
        if (u < 1) {
          ringX = -3 + (R_X[0] + 0.5 + 3) * u;
          ringO = 1;
        }
      }
      M.spindle.emissiveIntensity = lastSpike !== undefined && sec - lastSpike < 0.012 ? 1.4 : 0.3;
    } else M.spindle.emissiveIntensity = 0.3;
    if (ring.current) {
      ring.current.visible = ringX !== null;
      if (ringX !== null) ring.current.position.x = ringX;
      M.ring.opacity = 0.9 * ringO;
    }
    if (spark.current) spark.current.visible = prep !== "receptor";
    // the muscle stretched a little by the weight
    if (strip.current) {
      const w = snapWeight();
      const holding = n && n.r.shock.prep === "receptor" ? (n.k >= STRETCH[0] && n.k < STRETCH[1] ? 1 : 0) : w > 0 ? 1 : 0;
      strip.current.scale.x = 1 + holding * w * 0.0025;
    }
    // the nerve's section: each fibre lit once its impulse has come, if it answers
    if (prep === "nerve") {
      const answering = n && n.r.shock.prep === "nerve" && shockK >= SHOCK_MS + 0.2 ? new Set(nerveAnswer(n.r.shock).fibres) : null;
      const fade = n ? Math.max(0, 1 - Math.max(0, n.since - drawOf(n.r.shock)) / 1.2) : 0;
      NERVE_FIBRES.forEach((f, i) => {
        const on = answering?.has(i) && fade > 0;
        section.ball([SECTION_AT[0] + f.x * SECTION_R, SECTION_AT[1] + f.y * SECTION_R, SECTION_AT[2] + 0.2], 0.022 * f.d, on ? AP_GLOW : "#6b6256");
      });
    }
    section.done();
    // the stimulator's setting, the weight hung
    if (n && n.r.shock.prep !== "receptor") words.put(`${n.r.shock.volts.toFixed(1)} V`, [STIM_AT[0], 4.4, STIM_AT[2]], 1.3, STIM_RED, 0.5);
    words.done();
  });

  const chamberMat = useMemo(() => new THREE.MeshPhysicalMaterial({ color: CHAMBER_COLOR, transparent: true, opacity: 0.16, roughness: 0.05, depthWrite: false, side: THREE.DoubleSide }), []);
  const axonRim = useMemo(() => glowMaterial({ color: AXON_COLOR, power: 2, strength: 0.7, base: 0.03 }), []);
  const nerveRim = useMemo(() => glowMaterial({ color: NERVE_COLOR, power: 2.2, strength: 0.6, base: 0.03 }), []);
  const strands = useMemo(
    () =>
      Array.from({ length: 9 }, (_, i) => {
        const a = (i / 9) * Math.PI * 2;
        const r = 0.38;
        const pts: Vec3[] = [];
        for (let k = 0; k <= 12; k++) {
          const x = -CH.x + 0.4 + ((2 * CH.x - 0.8) * k) / 12;
          const b = a + k * 0.25;
          pts.push([x, SPEC_Y + r * Math.cos(b), r * Math.sin(b)]);
        }
        return tubeOf(pts, 0.09 + 0.05 * (i % 3), 60);
      }),
    [],
  );
  const coil = useMemo(() => {
    const pts: Vec3[] = Array.from({ length: 90 }, (_, i) => {
      const a = (i / 89) * Math.PI * 2 * 5;
      return [-3.8 + (1.6 * i) / 89, SPEC_Y + 0.36 * Math.cos(a), 0.36 * Math.sin(a)];
    });
    return tubeOf(pts, 0.05, 200);
  }, []);
  const sensory = useMemo(() => tubeOf([[-3, SPEC_Y + 0.3, 0.2], [-1.5, SPEC_Y + 0.75, 0.35], [2, SPEC_Y + 0.55, 0.3], [6.8, SPEC_Y + 0.5, 0.2]], 0.1), []);
  const thread = useMemo(() => tubeOf([[-0.3, SPEC_Y, 0], [PULLEY[0] - 0.1, PULLEY[1] + 0.55, 0], [PULLEY[0] + 0.62, PULLEY[1], 0], [PULLEY[0] + 0.62, 1.6, 0]], 0.04), []);
  const stimWire = useMemo(() => tubeOf([[STIM_AT[0] + 1.6, 1.5, STIM_AT[2] - 1.6], [STIM_AT[0] + 3, 0.4, 3], [-7, 0.4, -3.2], [-5.6, BAR_Y - 2, -2], [S_X[0] + 0.3, BAR_Y, -0.3]], 0.09), []);
  const scopeWire = useMemo(() => tubeOf([[R_X[1] - 0.3, BAR_Y, -0.3], [7, BAR_Y - 2, -2.4], [8, 0.4, -6], [12.5, 0.4, -7], [SCOPE_AT[0] - 4.2, 1.3, SCOPE_AT[2] - 2.6]], 0.09), []);
  const showS = prep !== "receptor";
  return (
    <group>
      <mesh position={[-2, -0.3, -1]}>
        <boxGeometry args={[64, 0.6, 22]} />
        <meshStandardMaterial color="#18181b" roughness={0.8} />
      </mesh>
      {/* the stand and the chamber */}
      <mesh position={[0, FLOOR / 2, 0]}>
        <boxGeometry args={[14, FLOOR, 3]} />
        <meshStandardMaterial color="#2c2c2e" roughness={0.6} />
      </mesh>
      <Pick id="chamber" rim={0.4}>
        <mesh position={[0, FLOOR + CH.y / 2, 0]} material={chamberMat}>
          <boxGeometry args={[CH.x * 2, CH.y, CH.z * 2]} />
        </mesh>
      </Pick>
      {/* what is in it */}
      {prep === "fibre" && (
        <Pick id="giantaxon">
          <mesh position={[0, SPEC_Y, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.3, 0.3, CH.x * 2 - 0.6, 24]} />
            <meshStandardMaterial color={AXON_COLOR} emissive={AXON_COLOR} emissiveIntensity={0.35} transparent opacity={0.8} />
          </mesh>
          <mesh position={[0, SPEC_Y, 0]} rotation={[0, 0, Math.PI / 2]} material={axonRim} scale={1.04}>
            <cylinderGeometry args={[0.3, 0.3, CH.x * 2 - 0.6, 24]} />
          </mesh>
        </Pick>
      )}
      {prep === "nerve" && (
        <>
          <Pick id="sciatic">
            <mesh position={[0, SPEC_Y, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.66, 0.66, CH.x * 2 - 0.6, 32]} />
              <meshStandardMaterial color={NERVE_COLOR} emissive={NERVE_COLOR} emissiveIntensity={0.12} transparent opacity={0.28} depthWrite={false} />
            </mesh>
            <mesh position={[0, SPEC_Y, 0]} rotation={[0, 0, Math.PI / 2]} material={nerveRim} scale={1.03}>
              <cylinderGeometry args={[0.66, 0.66, CH.x * 2 - 0.6, 32]} />
            </mesh>
            {strands.map((g, i) => (
              <mesh key={i} geometry={g}>
                <meshStandardMaterial color={AXON_COLOR} emissive={AXON_COLOR} emissiveIntensity={0.3} />
              </mesh>
            ))}
          </Pick>
          <Pick id="nervesection">
            <mesh position={SECTION_AT}>
              <circleGeometry args={[SECTION_R + 0.25, 48]} />
              <meshStandardMaterial color="#1c1a17" transparent opacity={0.9} />
            </mesh>
            <mesh position={SECTION_AT}>
              <torusGeometry args={[SECTION_R + 0.3, 0.1, 8, 64]} />
              <meshStandardMaterial color={NERVE_COLOR} emissive={NERVE_COLOR} emissiveIntensity={0.4} />
            </mesh>
            <Instances tinted kind="ball" max={NERVE_FIBRES.length} pen={section} emissive={0.7} />
          </Pick>
          <mesh position={[0.5, (SPEC_Y + 0.8 + SECTION_AT[1] - SECTION_R) / 2, 0]}>
            <cylinderGeometry args={[0.03, 0.03, SECTION_AT[1] - SECTION_R - SPEC_Y - 1.2, 6]} />
            <meshBasicMaterial color={NERVE_COLOR} transparent opacity={0.5} />
          </mesh>
        </>
      )}
      {prep === "receptor" && (
        <>
          <Pick id="musclestrip">
            <group ref={strip} position={[-6.6, 0, 0]}>
              <mesh position={[3.15, SPEC_Y, 0]} scale={[3.15, 0.55, 0.7]}>
                <sphereGeometry args={[1, 32, 16]} />
                <meshStandardMaterial color={QUAD_COLOR} emissive={QUAD_COLOR} emissiveIntensity={0.18} transparent opacity={0.55} depthWrite={false} />
              </mesh>
            </group>
            <mesh position={[-6.9, SPEC_Y, 0]}>
              <boxGeometry args={[0.7, 1.6, 1.6]} />
              <meshStandardMaterial color="#636366" metalness={0.5} roughness={0.3} />
            </mesh>
          </Pick>
          <Pick id="spindle">
            <mesh position={[-3, SPEC_Y, 0]} rotation={[0, 0, Math.PI / 2]} material={MR.spindle}>
              <capsuleGeometry args={[0.26, 1.5, 6, 14]} />
            </mesh>
            <mesh geometry={coil}>
              <meshStandardMaterial color={SENSORY_COLOR} emissive={SENSORY_COLOR} emissiveIntensity={0.6} />
            </mesh>
          </Pick>
          <Pick id="sensory">
            <mesh geometry={sensory}>
              <meshStandardMaterial color={SENSORY_COLOR} emissive={SENSORY_COLOR} emissiveIntensity={0.5} />
            </mesh>
          </Pick>
          <mesh geometry={thread}>
            <meshStandardMaterial color="#f2f2f7" />
          </mesh>
          <mesh position={PULLEY} rotation={[0, 0, 0]}>
            <cylinderGeometry args={[0.6, 0.6, 0.4, 24]} />
            <meshStandardMaterial color="#8e8e93" metalness={0.6} roughness={0.3} />
          </mesh>
          <mesh position={[PULLEY[0], (PULLEY[1] + FLOOR) / 2 - 0.4, -0.4]}>
            <boxGeometry args={[0.25, PULLEY[1] - FLOOR + 1.2, 0.25]} />
            <meshStandardMaterial color="#636366" />
          </mesh>
          <Pick id="weights">
            {Array.from({ length: Math.round(weight / 10) }, (_, i) => (
              <mesh key={i} position={[PULLEY[0] + 0.62, 1.35 - i * 0.42, 0]}>
                <cylinderGeometry args={[0.55, 0.55, 0.36, 24]} />
                <meshStandardMaterial color={WEIGHT_COLOR} metalness={0.45} roughness={0.3} emissive={WEIGHT_COLOR} emissiveIntensity={0.18} />
              </mesh>
            ))}
          </Pick>
          {weight > 0 && <Word at={[PULLEY[0] + 2.4, 1.4 - 0.2 * Math.round(weight / 10), 0.6]} text={`${weight} g`} color={WEIGHT_COLOR} h={1.0} />}
        </>
      )}
      <mesh ref={ring} rotation={[0, Math.PI / 2, 0]} position={[0, SPEC_Y, 0]} material={MR.ring} visible={false}>
        <torusGeometry args={[prep === "nerve" ? 0.78 : prep === "receptor" ? 0.28 : 0.42, 0.09, 10, 32]} />
      </mesh>
      {/* the electrodes, the stimulator, the oscilloscope */}
      {showS && (
        <Pick id="stimelectrodes">
          <Pair xs={S_X} top={SPEC_Y + (prep === "nerve" ? 0.66 : 0.3)} />
        </Pick>
      )}
      <Pick id="recpair">
        <Pair xs={R_X} top={SPEC_Y + (prep === "nerve" ? 0.66 : prep === "receptor" ? 0.6 : 0.3)} />
      </Pick>
      <sprite ref={spark} position={[(S_X[0] + S_X[1]) / 2, SPEC_Y + 0.6, 0.6]} scale={[2.6, 2.6, 1]} material={MR.spark} renderOrder={8} />
      <Pick id="stimulator">
        <group position={STIM_AT} rotation={[0, STIM_TURN, 0]}>
          <StimulatorModel button={MR.button} />
        </group>
        {showS && (
          <mesh geometry={stimWire}>
            <meshStandardMaterial color={STIM_RED} emissive={STIM_RED} emissiveIntensity={0.25} />
          </mesh>
        )}
      </Pick>
      <Pick id="oscilloscope">
        <group position={SCOPE_AT} rotation={[0, SCOPE_TURN, 0]}>
          <OscilloscopeModel map={getScreen().tex} />
        </group>
        <mesh geometry={scopeWire}>
          <meshStandardMaterial color="#64d2ff" emissive="#64d2ff" emissiveIntensity={0.25} />
        </mesh>
      </Pick>
      <TextPool max={3} pool={words} />
      {!onBench && <Word at={[3.5, -2.2, 8]} text={tx(CAPTION[step], lang)} color={STEP_COLOR[step]} h={1.05} />}
      {!onBench && step === "threshold" && (
        <>
          <Label id="chamber" side="below" at={[-5.5, FLOOR + 0.1, CH.z]} />
          <Label id="stimelectrodes" side="left" at={[S_X[0] - 0.3, BAR_Y - 1.4, 0]} />
          <Label id="recpair" side="right" at={[R_X[1] + 0.3, BAR_Y - 1.4, 0]} />
        </>
      )}
      {!onBench && step === "recruitment" && (
        <>
          <Label id="sciatic" side="below" at={[-5.5, SPEC_Y - 0.7, 0.6]} />
          <Label id="nervesection" side="left" at={[SECTION_AT[0] - SECTION_R - 0.3, SECTION_AT[1], 0]} />
        </>
      )}
      {!onBench && step === "coding" && (
        <>
          <Label id="spindle" side="above" at={[-3, SPEC_Y + 0.5, 0.3]} />
          <Label id="musclestrip" side="below" at={[-5.4, SPEC_Y - 0.55, 0.5]} />
          <Label id="weights" side="below" at={[PULLEY[0] + 0.62, 0.3, 0.6]} />
        </>
      )}
    </group>
  );
}

const CAPTION: Record<string, Tx> = {
  threshold: { en: "0.5 V, 0.9 V: only the shock's artefact; 1.3 V: an action potential — the threshold is reached", fr: "0,5 V, 0,9 V : seulement l'artefact du choc ; 1,3 V : un potentiel d'action — le seuil est atteint", ar: "عند ⁦0,5 V⁩ و ⁦0,9 V⁩: أثر الصدمة فقط؛ عند ⁦1,3 V⁩: كمون عمل — بلغت العتبة" },
  allornone: { en: "2 V, 3.5 V, 5 V: the same action potential each time — the fibre obeys the all-or-none law", fr: "2 V, 3,5 V, 5 V : le même potentiel d'action à chaque fois — la fibre obéit à la loi du tout ou rien", ar: "عند ⁦2 V⁩ و ⁦3,5 V⁩ و ⁦5 V⁩: نفس كمون العمل كل مرة — يخضع الليف لقانون الكل أو اللاشيء" },
  refractory: { en: "Second shock 5.5 ms later: a full response; 2.8 ms: a smaller one; 1 ms: none", fr: "Second choc 5,5 ms après : réponse entière ; 2,8 ms : plus petite ; 1 ms : aucune", ar: "صدمة ثانية بعد ⁦5,5 ms⁩: استجابة كاملة؛ بعد ⁦2,8 ms⁩: أصغر؛ بعد ⁦1 ms⁩: لا شيء" },
  recruitment: { en: "The nerve's global potential grows as more fibres are recruited, then stays the same", fr: "Le potentiel global du nerf augmente à mesure que des fibres sont recrutées, puis reste le même", ar: "يزداد الكمون الإجمالي للعصب كلما جندت ألياف أكثر ثم يبقى ثابتا" },
  coding: { en: "10 g, 20 g, 40 g: the same action potentials, more of them each second", fr: "10 g, 20 g, 40 g : les mêmes potentiels d'action, plus nombreux chaque seconde", ar: "عند ⁦10 g⁩ و ⁦20 g⁩ و ⁦40 g⁩: نفس كمونات العمل لكن عددها في الثانية أكبر" },
};
const STEP_COLOR: Record<string, string> = { threshold: SCOPE_GREEN, allornone: SCOPE_GREEN, refractory: "#9fd8ff", recruitment: NERVE_COLOR, coding: "#ffd60a" };
