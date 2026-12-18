"use client";
// Photosynthesis, lesson 2 — Jagendorf's experiment (1966), a diagram (the thylakoids drawn huge): in the dark,
// isolated thylakoids soak in an acid bath (pH 4) and H⁺ go into them; then half are moved to a beaker at pH 8 with
// ADP + Pi, half to a beaker at pH 4 with ADP + Pi (the control), still in the dark. At pH 8 the H⁺ rush out of the
// thylakoids and ATP is made; at pH 4 nothing happens. A meter in front of each beaker reads the ATP.

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { clock } from "../../core/clock";
import type { Vec3 } from "../../core/lesson";
import { Instances, Pen, textMaterial } from "../../view3d/inst";
import { Label } from "../../view3d/Label";
import { Pick } from "../../view3d/Pick";
import { ATP_COLOR, Glow, type LitFn, PROTON_COLOR, THYLAKOID_COLOR, glassMaterial, seeded } from "../photo/shared";
import { moveAt, outflowAt, soakAt } from "./timing";

export const PH4_COLOR = "#ff8f5a";
export const PH8_COLOR = "#36c9a6";
export const ADP_COLOR = "#b07ab0";
export const METER_COLOR = "#4a5560";

/** the three beakers: the acid bath, pH 8 + ADP + Pi, pH 4 + ADP + Pi */
const BEAKERS: { x: number; color: string; ph: string; adp: boolean }[] = [
  { x: -16, color: PH4_COLOR, ph: "pH 4", adp: false },
  { x: 1, color: PH8_COLOR, ph: "pH 8", adp: true },
  { x: 15, color: PH4_COLOR, ph: "pH 4", adp: true },
];
const R = 4;
const H = 8;
const LIQ_H = 5.6;
const N = 12;
const DOTS = 5;

const r0 = seeded(23);
const inLiquid = (x: number): Vec3 => {
  const a = r0() * Math.PI * 2;
  const d = Math.sqrt(r0()) * (R - 1.5);
  return [x + Math.cos(a) * d, 1.3 + r0() * (LIQ_H - 2.6), Math.sin(a) * d];
};
/** each thylakoid: where it soaks, where it goes (beaker A for the first half, B for the rest), its turn */
const THYL = Array.from({ length: N }, (_, i) => ({ from: inLiquid(BEAKERS[0].x), to: inLiquid(BEAKERS[i < N / 2 ? 1 : 2].x), turn: r0() * Math.PI, ph: r0() * 6 }));
/** free H⁺ in each beaker's liquid (many at pH 4, few at pH 8), ADP + Pi in the two last */
const FREE_H = BEAKERS.map((b) => Array.from({ length: b.ph === "pH 4" ? 18 : 3 }, () => inLiquid(b.x)));
const ADP_AT = BEAKERS.map((b) => (b.adp ? Array.from({ length: 7 }, () => inLiquid(b.x)) : []));
const ATP_AT = Array.from({ length: 8 }, () => inLiquid(BEAKERS[1].x));

const dots = new Pen(null);
const mols = new Pen(null);
const V = new THREE.Vector3();
const W = new THREE.Vector3();
const drift = (p: Vec3, t: number, ph: number, out = V) => out.set(p[0] + Math.sin(t * 0.6 + ph) * 0.3, p[1] + Math.cos(t * 0.5 + ph) * 0.25, p[2] + Math.sin(t * 0.4 + ph * 2) * 0.3);

/** where thylakoid i is at t: in the bath, on its way (up and over), in its beaker */
function thylAt(i: number, t: number, out: THREE.Vector3) {
  const k = moveAt(t);
  const a = THYL[i].from;
  const b = THYL[i].to;
  if (k <= 0) return drift(a, t, THYL[i].ph, out);
  if (k >= 1) return drift(b, t, THYL[i].ph, out);
  const lift = Math.sin(k * Math.PI) * 9;
  return out.set(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + lift, a[2] + (b[2] - a[2]) * k);
}

let _meters: { cv: HTMLCanvasElement; tex: THREE.CanvasTexture }[] | null = null;
function meters() {
  if (_meters) return _meters;
  _meters = [0, 1].map(() => {
    const cv = document.createElement("canvas");
    cv.width = 512;
    cv.height = 256;
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return { cv, tex };
  });
  return _meters;
}
function drawMeter(cv: HTMLCanvasElement, level: number) {
  const g = cv.getContext("2d");
  if (!g) return;
  g.fillStyle = "#06140c";
  g.fillRect(0, 0, cv.width, cv.height);
  g.fillStyle = ATP_COLOR;
  g.font = "700 64px 'Segoe UI', system-ui, sans-serif";
  g.textAlign = "left";
  g.fillText("ATP", 36, 100);
  g.strokeStyle = "rgba(255,255,255,0.4)";
  g.lineWidth = 4;
  g.strokeRect(36, 140, 440, 60);
  g.fillRect(40, 144, 432 * level, 52);
}

function Moving() {
  const thyl = useRef<(THREE.Mesh | null)[]>([]);
  const last = useRef("");
  useFrame(() => {
    const t = clock.get().t;
    const soak = soakAt(t);
    const out = outflowAt(t);
    const moved = moveAt(t) >= 1;
    for (let i = 0; i < N; i++) {
      const m = thyl.current[i];
      thylAt(i, t, V);
      if (m) {
        m.position.copy(V);
        m.rotation.set(0.3, THYL[i].turn, 0.2);
      }
      // the H⁺ inside: as many as have gone in; out again at pH 8
      const inA = i < N / 2;
      const inside = Math.round(DOTS * soak * (moved && inA ? 1 - out : 1));
      for (let j = 0; j < inside; j++) {
        const a = (j / DOTS) * Math.PI * 2 + t * 0.4;
        dots.ball(W.set(V.x + Math.cos(a) * 0.55, V.y, V.z + Math.sin(a) * 0.55), 0.16, PROTON_COLOR);
      }
      // those going out, into the pH 8 bath
      if (moved && inA && out > 0 && out < 1)
        for (let j = 0; j < DOTS; j++) {
          if (j >= DOTS * out) continue;
          const a = (j / DOTS) * Math.PI * 2 + THYL[i].ph;
          const d = 0.6 + ((out * DOTS - j) % 1) * 2.4;
          dots.ball(W.set(V.x + Math.cos(a) * d, V.y + 0.3 * d, V.z + Math.sin(a) * d), 0.16, PROTON_COLOR);
        }
    }
    // free H⁺ in the liquids
    FREE_H.forEach((list) => list.forEach((p, j) => dots.ball(drift(p, t * 1.4, j), 0.14, PROTON_COLOR)));
    // ADP + Pi in the two beakers (used up at pH 8 as ATP is made), ATP made at pH 8
    ADP_AT.forEach((list, b) =>
      list.forEach((p, j) => {
        if (b === 1 && j < Math.round(list.length * out)) return;
        drift(p, t, j);
        mols.ball(V, 0.26, ADP_COLOR);
        mols.ball(W.set(V.x + 0.42, V.y, V.z), 0.22, ADP_COLOR);
        mols.ball(W.set(V.x + 0.9, V.y + 0.2, V.z), 0.2, "#ff9f0a");
      }),
    );
    const made = Math.round(ATP_AT.length * out);
    for (let j = 0; j < made; j++) {
      drift(ATP_AT[j], t, j + 3);
      for (let b = 0; b < 3; b++) mols.ball(W.set(V.x + b * 0.4, V.y, V.z), 0.24, ATP_COLOR);
    }
    dots.done();
    mols.done();
    const key = out.toFixed(2);
    if (key === last.current) return;
    last.current = key;
    drawMeter(meters()[0].cv, out * 0.92);
    drawMeter(meters()[1].cv, 0.02);
    meters().forEach((m) => (m.tex.needsUpdate = true));
  });
  const geo = useMemo(() => new THREE.SphereGeometry(1, 28, 16), []);
  const shell = useMemo(() => glassMaterial({ color: THYLAKOID_COLOR, opacity: 0.4, rim: 1.2 }), []);
  return (
    <group>
      <Pick id="thylakoids">
        {THYL.map((_, i) => (
          <mesh
            key={i}
            ref={(m) => {
              thyl.current[i] = m;
            }}
            geometry={geo}
            scale={[1.1, 0.42, 1.1]}
            material={shell}
          />
        ))}
      </Pick>
      <Pick id="proton">
        <Instances tinted kind="ball" max={140} pen={dots} emissive={0.8} />
      </Pick>
      <Pick id="atp">
        <Instances tinted kind="ball" max={70} pen={mols} emissive={0.5} />
      </Pick>
    </group>
  );
}

/** Jagendorf's bench; in a lesson: its parts lit in turn */
export function JagendorfScene({ lit }: { lit?: LitFn } = {}) {
  const glass = useMemo(() => glassMaterial({ color: "#d8f0ff", opacity: 0.14, rim: 1.1, side: THREE.DoubleSide }), []);
  const ids = ["bath4", "beaker8", "beaker4"];
  const text = (s: string, color = "#f2f2f7") => {
    const m = textMaterial(s, color, 56, true);
    return { m, w: 1.3 * (m.userData.aspect as number) };
  };
  const moon = text("☾", "#c7c7cc");
  return (
    <group>
      <mesh position={[0, -0.5, -1]}>
        <boxGeometry args={[50, 1, 24]} />
        <meshStandardMaterial color="#2c333d" roughness={0.6} />
      </mesh>
      {BEAKERS.map((b, i) => {
        const ph = text(b.ph);
        const adp = text("+ ADP + Pi", ADP_COLOR);
        return (
          <group key={i}>
            <Pick id={ids[i]}>
              <Glow id={ids[i]} lit={lit}>
                <mesh position={[b.x, H / 2, 0]} material={glass}>
                  <cylinderGeometry args={[R, R, H, 48, 1, true]} />
                </mesh>
                <mesh position={[b.x, LIQ_H / 2 + 0.1, 0]}>
                  <cylinderGeometry args={[R - 0.15, R - 0.15, LIQ_H, 48]} />
                  <meshStandardMaterial color={b.color} transparent opacity={0.32} roughness={0.2} emissive={b.color} emissiveIntensity={0.18} depthWrite={false} />
                </mesh>
              </Glow>
            </Pick>
            <sprite material={ph.m} position={[b.x, H + 1.4, 0]} scale={[ph.w, 1.3, 1]} />
            {b.adp && <sprite material={adp.m} position={[b.x, H + 2.8, 0]} scale={[adp.w * 0.8, 1.04, 1]} />}
            <sprite material={moon.m} position={[b.x + R - 0.6, H + 1.4, 0]} scale={[moon.w * 0.9, 1.2, 1]} />
          </group>
        );
      })}
      <Pick id="atpmeter">
        <Glow id="atpmeter" lit={lit}>
          {[1, 2].map((b, i) => (
            <group key={b} position={[BEAKERS[b].x, 0, R + 3.2]}>
              <mesh position={[0, 1.6, 0]}>
                <boxGeometry args={[6, 3.2, 1.6]} />
                <meshStandardMaterial color={METER_COLOR} roughness={0.4} />
              </mesh>
              <mesh position={[0, 1.8, 0.81]}>
                <planeGeometry args={[5.2, 2.6]} />
                <meshBasicMaterial map={meters()[i].tex} toneMapped={false} />
              </mesh>
            </group>
          ))}
        </Glow>
      </Pick>
      <Glow id="thylakoids" lit={lit}>
        <Glow id="proton" lit={lit}>
          <Glow id="atp" lit={lit}>
            <Moving />
          </Glow>
        </Glow>
      </Glow>
      <Label id="thylakoids" at={[BEAKERS[0].x - R, 3.5, 0]} side="left" />
      <Label id="bath4" at={[BEAKERS[0].x, H + 3, 0]} side="above" />
      <Label id="beaker8" at={[BEAKERS[1].x, H + 4, 0]} side="above" />
      <Label id="beaker4" at={[BEAKERS[2].x, H + 4, 0]} side="above" />
      <Label id="atpmeter" at={[BEAKERS[2].x, 0.2, R + 4]} side="below" />
      <Label id="adp" at={[BEAKERS[2].x + R, 4, 0]} side="right" />
    </group>
  );
}
