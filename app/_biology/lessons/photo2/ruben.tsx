"use client";
// Photosynthesis, lesson 2 — Ruben's experiment (1941), on a lab bench (1 unit = 1 cm): two round flasks of Chlorella
// (green algae) in water with CO₂. In flask 1 the water is marked with heavy oxygen (¹⁸O, drawn magenta), in flask 2 the
// CO₂ is. A lamp between them is switched on: the algae give off O₂, which rises through glass tubes to two counters
// (mass spectrometers) reading how much of its oxygen is ¹⁸O — as much as in the marked water for flask 1, only the
// natural share for flask 2: the O₂ comes from the water.

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { clock } from "../../core/clock";
import type { Vec3 } from "../../core/lesson";
import { Instances, Pen } from "../../view3d/inst";
import { Label } from "../../view3d/Label";
import { Pick } from "../../view3d/Pick";
import { Glow, type LitFn, O2_COLOR, glassMaterial, seeded } from "../photo/shared";
import { collectedAt, lampAt, readingAt } from "./timing";

export const HEAVY_COLOR = "#ff3bd5";
export const CHLORELLA_COLOR = "#3ccf4e";
export const LAMP2_COLOR = "#fff3c4";
export const COUNTER_COLOR = "#4a5560";
const H_COLOR = "#f2f2f7";
const C_COLOR = "#7d8590";

/** Ruben's numbers: the share of ¹⁸O (%) in the water, the CO₂ and the O₂ given off, for each flask */
export const RUBEN = [
  { water: 0.85, co2: 0.2, o2: 0.85 },
  { water: 0.2, co2: 0.68, o2: 0.2 },
];

const FLASK_X = [-9, 9];
/** the counters, on the outer sides, turned a little toward the middle */
const COUNTER_X = [-22, 22];
const BULB_Y = 5.4;
const BULB_R = 5;
const NECK_TOP = 15;
const COUNTER_Z = -3;
const BOX = new THREE.BoxGeometry(1, 1, 1);
const lathe = (pts: [number, number][], seg = 48) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
/** a round-bottom flask: the bulb, then the neck */
const FLASK_GEO = (() => {
  const pts: [number, number][] = [];
  for (let i = 0; i <= 20; i++) {
    const a = -Math.PI / 2 + (i / 20) * (Math.PI - 0.22);
    pts.push([Math.cos(a) * BULB_R, BULB_Y + Math.sin(a) * BULB_R]);
  }
  pts.push([1.05, BULB_Y + BULB_R + 0.3], [1.05, NECK_TOP], [1.25, NECK_TOP + 0.2]);
  return lathe(pts);
})();
const std = (color: string, emissive = 0.1, roughness = 0.45) => <meshStandardMaterial color={color} roughness={roughness} emissive={color} emissiveIntensity={emissive} />;

/** the tube from a flask's neck to its counter */
const tubePath = (x: number, cx: number) => {
  const s = Math.sign(cx);
  return new THREE.CatmullRomCurve3([new THREE.Vector3(x, NECK_TOP, 0), new THREE.Vector3(x + s * 1.5, NECK_TOP + 2.6, -0.5), new THREE.Vector3(x + s * 7, NECK_TOP + 1.5, -1.5), new THREE.Vector3(cx, 9.6, COUNTER_Z)]);
};
const TUBES = FLASK_X.map((x, i) => tubePath(x, COUNTER_X[i]));

// ── what floats in the flasks: algae, water, CO₂ (drifting, the same each time) ──
interface Drift {
  p: Vec3;
  ph: number;
}
const inBulb = (r: () => number, x: number): Vec3 => {
  for (;;) {
    const p: Vec3 = [(r() - 0.5) * 2, (r() - 0.5) * 2, (r() - 0.5) * 2];
    if (p[0] ** 2 + p[1] ** 2 + p[2] ** 2 < 1) return [x + p[0] * (BULB_R - 0.8), BULB_Y + p[1] * (BULB_R - 0.8), p[2] * (BULB_R - 0.8)];
  }
};
const CONTENT = FLASK_X.map((x, f) => {
  const r = seeded(11 + f);
  const make = (n: number) => Array.from({ length: n }, (): Drift => ({ p: inBulb(r, x), ph: r() * 6.28 }));
  return { algae: make(38), water: make(12), co2: make(7) };
});
/** a molecule in flask 1 carrying ¹⁸O (for its label) */
export const A_HEAVY: Vec3 = CONTENT[0].water[0].p;

const pen = new Pen(null);
const algaePen = new Pen(null);
const P = new THREE.Vector3();
const Q = new THREE.Vector3();
const drift = (d: Drift, t: number, out: THREE.Vector3) => out.set(d.p[0] + Math.sin(t * 0.5 + d.ph) * 0.35, d.p[1] + Math.cos(t * 0.4 + d.ph) * 0.35, d.p[2] + Math.sin(t * 0.3 + d.ph * 2) * 0.35);

function Contents() {
  useFrame(() => {
    const t = clock.get().t;
    const got = collectedAt(t);
    CONTENT.forEach((c, f) => {
      for (const a of c.algae) algaePen.ball(drift(a, t, P), 0.24, CHLORELLA_COLOR);
      // water: H₂O, its O heavy in flask 1
      for (const w of c.water) {
        drift(w, t * 1.3, P);
        pen.ball(P, 0.34, f === 0 ? HEAVY_COLOR : O2_COLOR);
        pen.ball(Q.set(P.x + 0.3, P.y - 0.22, P.z), 0.2, H_COLOR);
        pen.ball(Q.set(P.x - 0.3, P.y - 0.22, P.z), 0.2, H_COLOR);
      }
      // CO₂: its O heavy in flask 2
      for (const m of c.co2) {
        drift(m, t * 1.1, P);
        pen.ball(P, 0.3, C_COLOR);
        pen.ball(Q.set(P.x + 0.52, P.y, P.z), 0.3, f === 1 ? HEAVY_COLOR : O2_COLOR);
        pen.ball(Q.set(P.x - 0.52, P.y, P.z), 0.3, f === 1 ? HEAVY_COLOR : O2_COLOR);
      }
      // the O₂ given off: rising from the algae, up the neck, along the tube to the counter
      if (got > 0 && got < 1) {
        for (let i = 0; i < 7; i++) {
          const k = (t * 0.32 + i / 7) % 1;
          if (k < 0.45) {
            const a = c.algae[(i * 9) % c.algae.length].p;
            const u = k / 0.45;
            P.set(a[0] + (FLASK_X[f] - a[0]) * u, a[1] + (BULB_Y + BULB_R + 1 - a[1]) * u, a[2] * (1 - u));
          } else TUBES[f].getPointAt(Math.min(1, (k - 0.45) / 0.55), P);
          const col = f === 0 ? HEAVY_COLOR : O2_COLOR;
          pen.ball(Q.set(P.x - 0.24, P.y, P.z), 0.3, col);
          pen.ball(Q.set(P.x + 0.24, P.y, P.z), 0.3, col);
        }
      }
    });
    pen.done();
    algaePen.done();
  });
  return (
    <group>
      <Instances tinted kind="ball" max={300} pen={pen} emissive={0.45} />
      <Pick id="chlorella">
        <Instances tinted kind="ball" max={160} pen={algaePen} emissive={0.35} />
      </Pick>
    </group>
  );
}

// ── the counters' screens ──
let _screens: { cv: HTMLCanvasElement; tex: THREE.CanvasTexture }[] | null = null;
function screens() {
  if (_screens) return _screens;
  _screens = [0, 1].map(() => {
    const cv = document.createElement("canvas");
    cv.width = 512;
    cv.height = 256;
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return { cv, tex };
  });
  return _screens;
}
function drawScreen(cv: HTMLCanvasElement, flask: number, shown: number) {
  const g = cv.getContext("2d");
  if (!g) return;
  g.fillStyle = "#06140c";
  g.fillRect(0, 0, cv.width, cv.height);
  g.fillStyle = "#7dffb0";
  g.textAlign = "center";
  g.font = "600 46px 'Segoe UI', system-ui, sans-serif";
  g.fillText("¹⁸O / O  (O₂)", cv.width / 2, 78);
  g.font = "700 96px 'Segoe UI', system-ui, sans-serif";
  g.fillStyle = flask === 0 ? HEAVY_COLOR : "#e5e5ea";
  g.globalAlpha = 0.25 + 0.75 * shown;
  g.fillText(shown > 0.05 ? `${RUBEN[flask].o2.toFixed(2)} %` : "— — —", cv.width / 2, 200);
  g.globalAlpha = 1;
}

function Counters({ lit }: { lit?: LitFn }) {
  const last = useRef("");
  useFrame(() => {
    const k = readingAt(clock.get().t);
    const key = k.toFixed(2);
    if (key === last.current) return;
    last.current = key;
    screens().forEach((s, i) => {
      drawScreen(s.cv, i, k);
      s.tex.needsUpdate = true;
    });
  });
  return (
    <Pick id="massspec">
      <Glow id="massspec" lit={lit}>
        {COUNTER_X.map((x, i) => (
          <group key={i} position={[x, 0, COUNTER_Z]} rotation={[0, -Math.sign(x) * 0.35, 0]}>
            <mesh geometry={BOX} position={[0, 4.5, 0]} scale={[8, 9, 6]}>
              {std(COUNTER_COLOR, 0.05, 0.4)}
            </mesh>
            <mesh position={[0, 5, 3.02]}>
              <planeGeometry args={[6.4, 3.2]} />
              <meshBasicMaterial map={screens()[i].tex} toneMapped={false} />
            </mesh>
          </group>
        ))}
      </Glow>
    </Pick>
  );
}

/** the lamp between the flasks, off then on, its light falling on both */
function Lamp({ lit }: { lit?: LitFn }) {
  const face = useRef<THREE.MeshStandardMaterial | null>(null);
  const rays = useRef<THREE.Group>(null);
  useFrame(() => {
    const k = lampAt(clock.get().t);
    if (face.current) face.current.emissiveIntensity = 0.15 + 2.2 * k;
    if (rays.current) rays.current.visible = k > 0.05;
  });
  return (
    <Pick id="lamp">
      <Glow id="lamp" lit={lit}>
        <mesh geometry={BOX} position={[0, 0.4, 0]} scale={[3, 0.8, 3]}>
          {std("#3a424c", 0.05, 0.4)}
        </mesh>
        <mesh position={[0, 6.6, 0]}>
          <cylinderGeometry args={[0.75, 0.75, 10, 24]} />
          <meshStandardMaterial ref={face} color={LAMP2_COLOR} emissive={LAMP2_COLOR} emissiveIntensity={0.15} toneMapped={false} />
        </mesh>
        {[-1, 1].map((y) => (
          <mesh key={y} geometry={BOX} position={[0, 6.6 + y * 5.2, 0]} scale={[1.9, 0.5, 1.9]}>
            {std("#3a424c", 0.05, 0.4)}
          </mesh>
        ))}
        <group ref={rays}>
          {[-1, 1].map((s) =>
            [-2.5, 0, 2.5].map((y) => (
              <mesh key={`${s}${y}`} position={[s * 2.4, 6.6 + y * 1.2, 0]} rotation={[0, 0, Math.PI / 2]} scale={[0.07, 2.4, 0.07]} geometry={BOX}>
                <meshBasicMaterial color={LAMP2_COLOR} transparent opacity={0.55} toneMapped={false} />
              </mesh>
            )),
          )}
        </group>
      </Glow>
    </Pick>
  );
}

/** Ruben's bench; in a lesson: its parts lit in turn */
export function RubenScene({ lit }: { lit?: LitFn } = {}) {
  const glass = useMemo(() => glassMaterial({ color: "#d8f0ff", opacity: 0.16, rim: 1.1, side: THREE.DoubleSide }), []);
  const water = useMemo(() => glassMaterial({ color: "#bfe9c6", opacity: 0.12, rim: 0.4 }), []);
  const tubeGeos = useMemo(() => TUBES.map((c) => new THREE.TubeGeometry(c, 40, 0.42, 10, false)), []);
  return (
    <group>
      <mesh geometry={BOX} position={[0, -0.5, -2]} scale={[62, 1, 28]}>
        <meshStandardMaterial color="#3b4552" roughness={0.6} />
      </mesh>
      {FLASK_X.map((x, i) => (
        <group key={i}>
          <Pick id={i === 0 ? "flaskwater" : "flaskco2"}>
            <Glow id={i === 0 ? "flaskwater" : "flaskco2"} lit={lit}>
              <mesh geometry={FLASK_GEO} position={[x, 0, 0]} material={glass} />
              <mesh position={[x, BULB_Y, 0]} material={water}>
                <sphereGeometry args={[BULB_R - 0.25, 40, 28]} />
              </mesh>
              {/* the cork ring it sits on */}
              <mesh position={[x, 0.5, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[2.2, 0.5, 10, 32]} />
                {std("#c08a55", 0.05, 0.8)}
              </mesh>
            </Glow>
          </Pick>
          <Pick id="o2">
            <Glow id="o2" lit={lit}>
              <mesh geometry={tubeGeos[i]} material={glass} />
            </Glow>
          </Pick>
        </group>
      ))}
      <Contents />
      <Lamp lit={lit} />
      <Counters lit={lit} />
      <Label id="flaskwater" at={[FLASK_X[0] - 1.2, NECK_TOP - 1, 0]} side="left" />
      <Label id="flaskco2" at={[FLASK_X[1] + 1.2, NECK_TOP - 1, 0]} side="right" />
      <Label id="chlorella" at={[FLASK_X[0] - 3, BULB_Y - 3, 2]} side="left" />
      <Label id="heavyoxygen" at={A_HEAVY} side="below" />
      <Label id="lamp" at={[0, 12.2, 0]} side="above" />
      <Label id="o2" at={[FLASK_X[1] + 5, NECK_TOP + 2, -1.5]} side="above" />
      <Label id="massspec" at={[COUNTER_X[0] - 4, 9, COUNTER_Z]} side="left" />
    </group>
  );
}
