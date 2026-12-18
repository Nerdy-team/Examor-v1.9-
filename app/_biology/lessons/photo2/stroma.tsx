"use client";
// Photosynthesis, lesson 2 — the end: the light phase in the whole chloroplast (lesson 1's chloroplast, cut open; the
// molecules drawn huge). Light falls on the grana; water comes in and O₂ goes out of the chloroplast; ATP and NADPH
// leave the grana into the stroma and go to the Calvin cycle (a ring, the next lesson), which sends ADP + Pi and NADP⁺
// back. Below, a board writes the balance of the light phase, term by term.

import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";
import { clock } from "../../core/clock";
import type { Vec3 } from "../../core/lesson";
import { Instances, Pen } from "../../view3d/inst";
import { Label } from "../../view3d/Label";
import { Pick } from "../../view3d/Pick";
import { ATP_COLOR, Glow, LIGHT_COLOR, type LitFn, NADPH_COLOR, O2_COLOR, RUBISCO_COLOR, WATER_COLOR } from "../photo/shared";
import { CHLORO_R, GRANA } from "../photo/chloroplast";
import { ADP_COLOR } from "./jagendorf";
import { balanceAt, endFlowAt } from "./timing";

/** where the Calvin cycle turns, in the stroma (clear of the grana) */
export const CALVIN: Vec3 = [2.6, -3.5, -2.2];
const BOARD: Vec3 = [0, -1.4, 10];
const BOARD_W = 16;
const BOARD_H = 2.1;

const mols = new Pen(null);
const light = new Pen(null);
const V = new THREE.Vector3();
const W = new THREE.Vector3();
const sm = (k: number) => k * k * (3 - 2 * k);
const lerp3 = (a: Vec3, b: Vec3, k: number, out = V) => out.set(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k);
/** a point on the way from a to b, bowed up a little */
function arc(a: Vec3, b: Vec3, k: number, out = V) {
  lerp3(a, b, sm(k), out);
  out.y += Math.sin(k * Math.PI) * 1.4;
  return out;
}
const top = (g: Vec3): Vec3 => [g[0], g[1] + 2, g[2]];

function Flow() {
  useFrame(() => {
    const t = clock.get().t;
    const on = endFlowAt(t);
    if (on > 0.01) {
      // light on the grana
      for (let i = 0; i < 10; i++) {
        const g = GRANA[i % GRANA.length];
        const k = (t * 0.5 + i * 0.137) % 1;
        V.set(g[0] - 1 + (1 - k) * 1.5, g[1] + 2 + (1 - k) * 5, g[2] + 1.2 * (1 - k));
        W.set(V.x - 0.3, V.y - 1, V.z - 0.25);
        light.stick(V, W, 0.07 * on, LIGHT_COLOR);
      }
      // water in from outside, to a granum; O₂ out of the chloroplast
      for (let i = 0; i < 4; i++) {
        const g = GRANA[(i * 3) % GRANA.length];
        const k = (t * 0.16 + i / 4) % 1;
        arc([-CHLORO_R[0] - 3, -1 + i, -1], g, k);
        mols.ball(V, 0.3 * on, WATER_COLOR);
        mols.ball(W.set(V.x + 0.26, V.y - 0.2, V.z), 0.17 * on, "#f2f2f7");
        mols.ball(W.set(V.x - 0.26, V.y - 0.2, V.z), 0.17 * on, "#f2f2f7");
        const j = (t * 0.14 + i / 4 + 0.5) % 1;
        arc(GRANA[(i * 5 + 2) % GRANA.length], [CHLORO_R[0] + 3, 3 - i, -1], j);
        mols.ball(W.set(V.x - 0.22, V.y, V.z), 0.28 * on, O2_COLOR);
        mols.ball(W.set(V.x + 0.22, V.y, V.z), 0.28 * on, O2_COLOR);
      }
      // ATP and NADPH from the grana to the Calvin cycle; ADP + Pi and NADP⁺ back
      for (let i = 0; i < GRANA.length; i++) {
        const g = top(GRANA[i]);
        const k = (t * 0.22 + i * 0.19) % 1;
        const back = (t * 0.18 + i * 0.23 + 0.5) % 1;
        if (i % 2) {
          arc(g, CALVIN, k);
          for (let b = 0; b < 3; b++) mols.ball(W.set(V.x + b * 0.26, V.y, V.z), 0.15 * on, ATP_COLOR);
          arc(CALVIN, g, back);
          mols.ball(V, 0.15 * on, ADP_COLOR);
          mols.ball(W.set(V.x + 0.26, V.y, V.z), 0.14 * on, ADP_COLOR);
          mols.ball(W.set(V.x + 0.5, V.y + 0.12, V.z), 0.12 * on, "#ff9f0a");
        } else {
          arc(g, CALVIN, k);
          for (let b = 0; b < 4; b++) mols.ball(W.set(V.x + b * 0.24, V.y + Math.sin(b) * 0.1, V.z), 0.14 * on, NADPH_COLOR);
          arc(CALVIN, g, back);
          for (let b = 0; b < 4; b++) mols.ball(W.set(V.x + b * 0.24, V.y, V.z), 0.13 * on, "#b07ab0");
        }
      }
    }
    mols.done();
    light.done();
  });
  return (
    <group>
      <Pick id="photon">
        <Instances tinted kind="stick" max={10} pen={light} emissive={1.5} />
      </Pick>
      <Instances tinted kind="ball" max={260} pen={mols} emissive={0.55} />
    </group>
  );
}

/** the Calvin cycle: a turning ring in the stroma (what happens there is the next lesson) */
function CalvinRing({ lit }: { lit?: LitFn }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(() => {
    const t = clock.get().t;
    const g = ref.current;
    if (!g) return;
    g.rotation.z = t * 0.8;
    g.visible = endFlowAt(t) > 0.01;
  });
  return (
    <Pick id="calvincycle">
      <Glow id="calvincycle" lit={lit}>
        <group ref={ref} position={CALVIN} rotation={[-0.3, 0, 0]}>
          <mesh>
            <torusGeometry args={[1.5, 0.12, 10, 48]} />
            <meshStandardMaterial color={RUBISCO_COLOR} emissive={RUBISCO_COLOR} emissiveIntensity={0.7} transparent opacity={0.8} />
          </mesh>
          {[0, 1, 2].map((i) => (
            <mesh key={i} position={[Math.cos((i * 2 * Math.PI) / 3) * 1.5, Math.sin((i * 2 * Math.PI) / 3) * 1.5, 0]} rotation={[0, 0, (i * 2 * Math.PI) / 3 + Math.PI]}>
              <coneGeometry args={[0.28, 0.6, 12]} />
              <meshStandardMaterial color={RUBISCO_COLOR} emissive={RUBISCO_COLOR} emissiveIntensity={0.7} />
            </mesh>
          ))}
        </group>
      </Glow>
    </Pick>
  );
}

// the balance, term by term: its text and colour
const TERMS: { s: string; c: string }[] = [
  { s: "2 H₂O", c: WATER_COLOR },
  { s: "+ 2 NADP⁺", c: "#d6a6d6" },
  { s: "+ 3 ADP + 3 Pi", c: ADP_COLOR },
  { s: "→", c: "#ffd60a" },
  { s: "O₂", c: O2_COLOR },
  { s: "+ 2 NADPH,H⁺", c: NADPH_COLOR },
  { s: "+ 3 ATP", c: ATP_COLOR },
];
let _board: { cv: HTMLCanvasElement; tex: THREE.CanvasTexture } | null = null;
function board() {
  if (_board) return _board;
  const cv = document.createElement("canvas");
  cv.width = 2048;
  cv.height = 268;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  _board = { cv, tex };
  return _board;
}
/** the balance on a canvas, the first `shown` (0 to 1) of its terms */
export function drawBalance(cv: HTMLCanvasElement, shown: number, paper = false) {
  const g = cv.getContext("2d");
  if (!g) return;
  const w = cv.width;
  const h = cv.height;
  g.clearRect(0, 0, w, h);
  g.fillStyle = paper ? "#ffffff" : "rgba(10,16,28,0.9)";
  g.beginPath();
  g.roundRect(4, 4, w - 8, h - 8, 40);
  g.fill();
  g.textBaseline = "middle";
  let size = 92;
  g.font = `700 ${size}px 'Segoe UI', system-ui, sans-serif`;
  const gap = 26;
  let widths = TERMS.map((tm) => g.measureText(tm.s).width);
  const fit = (w * 0.92) / (widths.reduce((a, b) => a + b, 0) + gap * (TERMS.length - 1));
  if (fit < 1) {
    size = Math.floor(size * fit);
    g.font = `700 ${size}px 'Segoe UI', system-ui, sans-serif`;
    widths = TERMS.map((tm) => g.measureText(tm.s).width);
  }
  let x = (w - (widths.reduce((a, b) => a + b, 0) + gap * (TERMS.length - 1))) / 2;
  const n = shown * TERMS.length;
  TERMS.forEach((tm, i) => {
    g.globalAlpha = Math.max(0, Math.min(1, n - i));
    g.fillStyle = paper ? "#1c1c1e" : tm.c;
    g.fillText(tm.s, x, h / 2 + 8);
    // light, over the arrow
    if (tm.s === "→" && g.globalAlpha > 0) {
      g.font = `700 ${Math.round(size * 0.6)}px 'Segoe UI', system-ui, sans-serif`;
      g.fillText("☀", x + widths[i] / 2 - size * 0.28, h / 2 - size * 0.62);
      g.font = `700 ${size}px 'Segoe UI', system-ui, sans-serif`;
    }
    x += widths[i] + gap;
  });
  g.globalAlpha = 1;
}

function Balance({ lit }: { lit?: LitFn }) {
  const last = useRef("");
  const mesh = useRef<THREE.Mesh>(null);
  useFrame(() => {
    const k = balanceAt(clock.get().t);
    if (mesh.current) mesh.current.visible = k > 0.001;
    const key = k.toFixed(3);
    if (key === last.current) return;
    last.current = key;
    drawBalance(board().cv, k);
    board().tex.needsUpdate = true;
  });
  return (
    <Pick id="lightbalance">
      <Glow id="lightbalance" lit={lit}>
        <mesh ref={mesh} position={BOARD}>
          <planeGeometry args={[BOARD_W, BOARD_H]} />
          <meshBasicMaterial map={board().tex} transparent toneMapped={false} />
        </mesh>
      </Glow>
    </Pick>
  );
}

/** the end of the light phase in the chloroplast (over lesson 1's chloroplast); in a lesson: its parts lit in turn */
export function StromaFlow({ lit }: { lit?: LitFn } = {}) {
  return (
    <group>
      <Glow id="water" lit={lit}>
        <Glow id="o2" lit={lit}>
          <Glow id="atp" lit={lit}>
            <Glow id="nadph" lit={lit}>
              <Flow />
            </Glow>
          </Glow>
        </Glow>
      </Glow>
      <CalvinRing lit={lit} />
      <Balance lit={lit} />
      <Label id="calvincycle" at={[CALVIN[0] + 1.6, CALVIN[1] + 0.8, CALVIN[2]]} side="right" />
    </group>
  );
}
