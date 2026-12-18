"use client";
// Photosynthesis — one palisade cell, alone and big, in glass (the look of the user's reference cell): the cellulose wall
// and under it the plasma membrane, the big vacuole in the middle, the nucleus pushed to one side, chloroplasts lying
// along the walls (olive glass, their grana seen through as dark green stacks), mitochondria (orange, their cristae
// seen through), small vesicles and the threads of the cytoskeleton. Light falls on it from above.

import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three-stdlib";
import { clock } from "../../core/clock";
import type { Vec3 } from "../../core/lesson";
import { blobGeometry } from "../../view3d/geometry";
import { Instances, Pen } from "../../view3d/inst";
import { Label } from "../../view3d/Label";
import { Pick } from "../../view3d/Pick";
import {
  BALL_GEO,
  CHLORO_CORE,
  CHLORO_SHELL,
  DISC_GEO,
  Glow,
  type Item,
  LIGHT_COLOR,
  type LitFn,
  MITO_COLOR,
  NUCLEUS_COLOR,
  Still,
  VACUOLE_COLOR,
  glassMaterial,
  seeded,
} from "./shared";

export const WALL_COLOR = "#d8f3ff";
export const MEMBRANE_COLOR = "#bff0c8";
export const VESICLE_COLOR = "#e8fbff";
const LAMELLA = "#7fcf4a";

/** the cell's half-sizes (inside the wall) */
const HW = 4;
const HH = 10;
const NUC: Vec3 = [-1.5, 5.6, 1.1];
const NUC_R = 1.5;

const BOX = new THREE.BoxGeometry(1, 1, 1);
const SIDE = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI / 2);

interface Chloro {
  p: Vec3;
  q: THREE.Quaternion;
}

function build() {
  const r = seeded(57);
  const chloros: Chloro[] = [];
  const faces = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 0, -1)];
  const UP = new THREE.Vector3(0, 1, 0);
  for (const n of faces)
    for (let k = 0; k < 7; k++) {
      // more of them high up, toward the light
      const y = HH - 1.8 - (k / 6) ** 1.25 * (HH * 2 - 3.6) + (r() - 0.5) * 0.8;
      const lat = (r() - 0.5) * (HW * 2 - 3);
      const p: Vec3 = [n.x * (HW - 0.55) + (n.z !== 0 ? lat : 0), y, n.z * (HW - 0.55) + (n.x !== 0 ? lat : 0)];
      if (Math.hypot(p[0] - NUC[0], p[1] - NUC[1], p[2] - NUC[2]) < NUC_R + 1.4) continue;
      const z = n.clone();
      const x = new THREE.Vector3().crossVectors(UP, z).normalize();
      const yv = new THREE.Vector3().crossVectors(z, x);
      // a little turned, as they lie
      const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, yv, z)).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), (r() - 0.5) * 0.7));
      chloros.push({ p, q });
    }
  const shells: Item[] = [];
  const grana: Item[] = [];
  const lamellae: Item[] = [];
  const V = new THREE.Vector3();
  for (const c of chloros) {
    shells.push({ p: c.p, s: [0.85, 1.45, 0.42], q: c.q, c: CHLORO_SHELL });
    // four grana along it, each a stack of discs standing across it, joined by a lamella
    const qd = c.q.clone().multiply(SIDE);
    for (const gy of [-0.84, -0.28, 0.28, 0.84])
      for (let d = 0; d < 4; d++) {
        V.set((d - 1.5) * 0.13, gy, 0).applyQuaternion(c.q);
        grana.push({ p: [c.p[0] + V.x, c.p[1] + V.y, c.p[2] + V.z], s: [0.3, 0.075, 0.24], q: qd, c: d % 2 ? CHLORO_CORE : "#3aa83c" });
      }
    lamellae.push({ p: c.p, s: [0.05, 2.1, 0.12], q: c.q, c: LAMELLA });
  }
  // mitochondria: an orange shell, cristae across it
  const mitoShells: Item[] = [];
  const cristae: Item[] = [];
  const MITOS: Vec3[] = [
    [2.2, 2.4, -2.6],
    [-2.6, -1.5, 2.4],
    [2.5, -6.2, 2.0],
    [-2.3, -7.4, -2.2],
    [0.9, 7.6, -2.7],
    [2.9, -2.4, 1.0],
  ];
  for (const p of MITOS) {
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * 2, r() * 3, r() * 2));
    mitoShells.push({ p, s: [0.45, 1.0, 0.45], q, c: MITO_COLOR });
    for (let k = 0; k < 5; k++) {
      V.set((k % 2 ? 0.12 : -0.12), -0.62 + k * 0.31, 0).applyQuaternion(q);
      cristae.push({ p: [p[0] + V.x, p[1] + V.y, p[2] + V.z], s: [0.26, 0.05, 0.3], q, c: "#ffd2a8" });
    }
  }
  const vesicles: Item[] = [];
  while (vesicles.length < 16) {
    const p: Vec3 = [(r() - 0.5) * (HW * 2 - 1.6), (r() - 0.5) * (HH * 2 - 2), (r() - 0.5) * (HW * 2 - 1.6)];
    const inVac = (p[0] / 2.9) ** 2 + ((p[1] + 0.8) / 7.6) ** 2 + (p[2] / 2.9) ** 2 < 1;
    if (!inVac && Math.hypot(p[0] - NUC[0], p[1] - NUC[1], p[2] - NUC[2]) > NUC_R + 0.4) vesicles.push({ p, s: [0.22, 0.22, 0.22], c: VESICLE_COLOR });
  }
  return { chloros, shells, grana, lamellae, mitoShells, cristae, vesicles };
}

const B = build();
/** the chloroplast opened next: one on the front wall, high up */
export const A_CELL_CHLORO: Vec3 = (B.chloros.filter((c) => c.p[2] > HW - 1).sort((a, b) => b.p[1] - a.p[1])[1] ?? B.chloros[0]).p;
const FRONT_CHLORO = A_CELL_CHLORO;
const FRONT_MITO = B.mitoShells[1].p;

/** the threads of the cytoskeleton: thin curves through the cytoplasm, round the vacuole */
function threads(): Vec3[][] {
  const r = seeded(91);
  return Array.from({ length: 9 }, () => {
    const a = r() * Math.PI * 2;
    const y0 = (r() - 0.5) * HH * 1.6;
    return Array.from({ length: 6 }, (_, i) => {
      const u = i / 5;
      const ang = a + u * 1.6;
      const rad = 3.1 + Math.sin(u * 3 + a) * 0.4;
      return [Math.cos(ang) * rad, y0 + (u - 0.5) * 6, Math.sin(ang) * rad] as Vec3;
    });
  });
}

const rays = new Pen(null);
const P = new THREE.Vector3();
const Q = new THREE.Vector3();
const DIR = new THREE.Vector3(0.18, -1, -0.1).normalize();

/** light falling on the cell from above (as much as `on` says) */
function Light({ on }: { on?: () => number }) {
  useFrame(() => {
    const t = clock.get().t;
    const g = on ? on() : 1;
    for (let i = 0; i < 18 && g > 0.01; i++) {
      const k = (t * 0.32 + i * 0.211) % 1;
      const x = -HW + 0.6 + ((i * 2.7) % (HW * 2 - 1.2));
      const z = -HW + 0.6 + ((i * 1.9) % (HW * 2 - 1.2));
      P.set(x, HH + 3.5, z).addScaledVector(DIR, k * 15);
      Q.copy(P).addScaledVector(DIR, 2.4);
      rays.stick(P, Q, 0.08 * g, LIGHT_COLOR);
    }
    rays.done();
  });
  return <Instances tinted kind="stick" max={18} pen={rays} emissive={1.5} />;
}

/** the palisade cell; in a lesson: its parts lit in turn, the light shown as much as `light` says */
export function CellScene({ lit, light }: { lit?: LitFn; light?: () => number } = {}) {
  const wallGeo = useMemo(() => new RoundedBoxGeometry(HW * 2 + 0.9, HH * 2 + 0.9, HW * 2 + 0.9, 4, 1.4), []);
  const memGeo = useMemo(() => new RoundedBoxGeometry(HW * 2 + 0.1, HH * 2 + 0.1, HW * 2 + 0.1, 4, 1.15), []);
  const vacGeo = useMemo(() => blobGeometry(1, 0.06, 3, 5), []);
  const nucGeo = useMemo(() => blobGeometry(1, 0.08, 9, 5), []);
  const wall = useMemo(() => glassMaterial({ color: WALL_COLOR, opacity: 0.05, rim: 1.2 }), []);
  const membrane = useMemo(() => glassMaterial({ color: MEMBRANE_COLOR, opacity: 0.03, rim: 0.55 }), []);
  const vacuole = useMemo(() => glassMaterial({ color: VACUOLE_COLOR, opacity: 0.08, rim: 0.9 }), []);
  const envelope = useMemo(() => glassMaterial({ color: "#c9a6ff", opacity: 0.3, rim: 1.1 }), []);
  const fibres = useMemo(() => threads().map((pts) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 30, 0.035, 5, false)), []);
  return (
    <group>
      <Pick id="cellwall" rim={0.5}>
        <Glow id="cellwall" lit={lit}>
          <mesh geometry={wallGeo} material={wall} />
        </Glow>
      </Pick>
      <Pick id="plasmamembrane" rim={0.5}>
        <Glow id="plasmamembrane" lit={lit}>
          <mesh geometry={memGeo} material={membrane} />
        </Glow>
      </Pick>
      <Pick id="vacuole" rim={0.6}>
        <Glow id="vacuole" lit={lit}>
          <mesh geometry={vacGeo} material={vacuole} position={[0.3, -0.8, 0.1]} scale={[2.7, 7.4, 2.7]} />
        </Glow>
      </Pick>
      <Pick id="nucleus">
        <Glow id="nucleus" lit={lit}>
          <mesh geometry={nucGeo} material={envelope} position={NUC} scale={NUC_R} />
          <mesh geometry={nucGeo} position={NUC} scale={NUC_R * 0.82}>
            <meshStandardMaterial color={NUCLEUS_COLOR} roughness={0.5} emissive={NUCLEUS_COLOR} emissiveIntensity={0.55} />
          </mesh>
          <mesh geometry={BALL_GEO} position={[NUC[0] + 0.35, NUC[1] + 0.2, NUC[2] + 0.85]} scale={0.45}>
            <meshStandardMaterial color="#6a3fc0" roughness={0.4} emissive="#6a3fc0" emissiveIntensity={0.6} />
          </mesh>
        </Glow>
      </Pick>
      <Pick id="chloroplast">
        <Glow id="chloroplast" lit={lit}>
          <Still items={B.lamellae} geo={BOX} emissive={0.4} />
          <Still items={B.grana} geo={DISC_GEO} emissive={0.45} roughness={0.4} />
          <Still items={B.shells} geo={BALL_GEO} opacity={0.4} emissive={0.25} glass={1} roughness={0.25} />
        </Glow>
      </Pick>
      <Pick id="mito">
        <Glow id="mito" lit={lit}>
          <Still items={B.cristae} geo={BALL_GEO} emissive={0.5} />
          <Still items={B.mitoShells} geo={BALL_GEO} opacity={0.55} emissive={0.35} glass={0.9} roughness={0.3} />
        </Glow>
      </Pick>
      <Pick id="cytoplasm">
        <Glow id="cytoplasm" lit={lit}>
          <Still items={B.vesicles} geo={BALL_GEO} opacity={0.5} emissive={0.5} glass={1} />
          {fibres.map((g, i) => (
            <mesh key={i} geometry={g}>
              <meshStandardMaterial color="#dff4ff" transparent opacity={0.45} emissive="#dff4ff" emissiveIntensity={0.4} depthWrite={false} />
            </mesh>
          ))}
        </Glow>
      </Pick>
      <Light on={light} />
      <Label id="cellwall" at={[HW + 0.5, HH - 1.5, HW + 0.5]} side="right" />
      <Label id="plasmamembrane" at={[HW, -HH + 3, HW - 0.2]} side="right" />
      <Label id="vacuole" at={[0.3, -2.6, 2.7]} side="right" />
      <Label id="nucleus" at={[NUC[0] - 0.6, NUC[1] + NUC_R, NUC[2]]} side="left" />
      <Label id="chloroplast" at={FRONT_CHLORO} side="right" />
      <Label id="mito" at={FRONT_MITO} side="left" />
      <Label id="cytoplasm" at={B.vesicles[0].p} side="left" />
    </group>
  );
}
