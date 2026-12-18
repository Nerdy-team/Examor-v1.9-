"use client";
// Photosynthesis, lesson 1 — a piece of thylakoid membrane seen from the stroma (1 unit = 1 nm): the heads of its lipids
// on both faces, and set in it, photosystems — each a core (the reaction centre's proteins, a pair) ringed by antenna
// proteins full of pigments. Light falls on them. The one in front is the photosystem the lesson goes into.

import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { clock } from "../../core/clock";
import type { Vec3 } from "../../core/lesson";
import { Instances, Pen } from "../../view3d/inst";
import { Label } from "../../view3d/Label";
import { Pick } from "../../view3d/Pick";
import { BALL_GEO, Glow, type Item, LHC_COLOR, LIGHT_COLOR, LIPID_COLOR, type LitFn, type Lobe, PSII_COLOR, Still, cluster } from "../photo/shared";

const HX = 46;
const HZ = 30;
const HEAD_Y = 2.4;

/** where the photosystems are (x, z, turn); the first is the one in front, gone into */
const PS: [number, number, number][] = [
  [2, 12, 0.15],
  [-26, 13, -0.3],
  [29, 9, 0.5],
  [-12, -12, 0.4],
  [17, -14, -0.2],
  [-36, -11, 0.9],
  [38, -16, 0.2],
];
export const A_PHOTOSYSTEM: Vec3 = [PS[0][0], HEAD_Y + 2, PS[0][1]];

/** a photosystem's lobes: the core pair in the middle, antenna proteins round it */
function lobesOf([x, z, a]: [number, number, number]): { core: Lobe[]; antenna: Lobe[] } {
  const c = Math.cos(a);
  const s = Math.sin(a);
  const at = (dx: number, dz: number): Vec3 => [x + dx * c - dz * s, 0, z + dx * s + dz * c];
  const L = (p: Vec3, r: Vec3, color: string): Lobe => ({ c: [p[0], p[1] + 0.6, p[2]], r, color });
  return {
    core: [L(at(-3.2, 0), [3.2, 4.2, 3.6], PSII_COLOR), L(at(3.2, 0), [3.2, 4.2, 3.6], "#43d871")],
    antenna: [L(at(-9.5, 0), [3, 3.6, 3.4], "#9ee05a"), L(at(9.5, 0), [3, 3.6, 3.4], "#9ee05a"), L(at(-6, 7.5), [4.6, 3.2, 3], LHC_COLOR), L(at(6, -7.5), [4.6, 3.2, 3], LHC_COLOR), L(at(6, 7.5), [4.6, 3.2, 3], LHC_COLOR), L(at(-6, -7.5), [4.6, 3.2, 3], LHC_COLOR)],
  };
}
const ALL = PS.map(lobesOf);
const CORE: Item[] = ALL.flatMap((l, i) => cluster(l.core, 20 + i, 1.15));
const ANTENNA: Item[] = ALL.flatMap((l, i) => cluster(l.antenna, 40 + i, 1.15));

/** the lipids' heads on both faces, none where a photosystem is */
const HEADS: Item[] = (() => {
  const out: Item[] = [];
  const st = 1.6;
  const holes = ALL.flatMap((l) => [...l.core, ...l.antenna]);
  for (let x = -HX; x < HX; x += st)
    for (let z = -HZ; z < HZ; z += st)
      for (const side of [1, -1]) {
        const xx = x + (side < 0 ? st / 2 : 0);
        if (holes.some((h) => ((xx - h.c[0]) / (h.r[0] + 0.6)) ** 2 + ((z - h.c[2]) / (h.r[2] + 0.6)) ** 2 < 1)) continue;
        out.push({ p: [xx, side * HEAD_Y, z], s: [0.7, 0.7, 0.7], c: LIPID_COLOR });
      }
  return out;
})();

const rays = new Pen(null);
const P = new THREE.Vector3();
const Q = new THREE.Vector3();
const DIR = new THREE.Vector3(0.25, -1, -0.15).normalize();

/** light falling on the photosystems */
function Light() {
  useFrame(() => {
    const t = clock.get().t;
    for (let i = 0; i < 26; i++) {
      const target = PS[i % PS.length];
      const k = (t * 0.45 + i * 0.173) % 1;
      P.set(target[0] + ((i * 3.7) % 9) - 4.5, HEAD_Y + 4, target[1] + ((i * 5.3) % 9) - 4.5).addScaledVector(DIR, -(1 - k) * 26);
      Q.copy(P).addScaledVector(DIR, 3.2);
      rays.stick(P, Q, 0.16, LIGHT_COLOR);
    }
    rays.done();
  });
  return <Instances tinted kind="stick" max={26} pen={rays} emissive={1.6} />;
}

/** the membrane and its photosystems; in a lesson: its parts lit in turn */
export function PsMembraneScene({ lit }: { lit?: LitFn } = {}) {
  return (
    <group>
      <Pick id="thylakoidmembrane">
        <Glow id="thylakoidmembrane" lit={lit}>
          <Still items={HEADS} geo={BALL_GEO} emissive={0.18} roughness={0.5} />
          <mesh position={[0, 0, 0]}>
            <boxGeometry args={[2 * HX, 2 * HEAD_Y - 1, 2 * HZ]} />
            <meshStandardMaterial color="#c9b98a" transparent opacity={0.28} depthWrite={false} />
          </mesh>
        </Glow>
      </Pick>
      <Pick id="photosystem">
        <Glow id="photosystem" lit={lit}>
          <Still items={CORE} geo={BALL_GEO} emissive={0.3} roughness={0.4} />
        </Glow>
      </Pick>
      <Pick id="antenna">
        <Glow id="antenna" lit={lit}>
          <Still items={ANTENNA} geo={BALL_GEO} emissive={0.3} roughness={0.4} />
        </Glow>
      </Pick>
      <Pick id="photon">
        <Glow id="photon" lit={lit}>
          <Light />
        </Glow>
      </Pick>
      <Label id="thylakoidmembrane" at={[-HX + 14, HEAD_Y, HZ - 2]} side="below" />
      <Label id="photosystem" at={[PS[0][0], HEAD_Y + 4.6, PS[0][1]]} side="above" />
      <Label id="antenna" at={[PS[1][0] - 8, HEAD_Y + 3, PS[1][1] + 6]} side="left" />
      <Label id="photon" at={[PS[2][0] - 6, HEAD_Y + 14, PS[2][1]]} side="right" />
    </group>
  );
}
