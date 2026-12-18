"use client";
// Photosynthesis, style preview — a piece of leaf cut out (a block, not to scale), in glass (the look of the user's
// reference cell): the cuticle, the upper epidermis, the palisade cells standing side by side, the spongy cells with air
// spaces between them, a vein (xylem above, phloem below, in its sheath), the lower epidermis with a stoma between two
// guard cells. Inside the cells, seen through their glass walls: chloroplasts along the walls (olive edge, dark green
// inside), the vacuole in the middle, the nucleus, mitochondria. Light comes down from above; CO₂ comes in through the
// stoma, O₂ goes out.

import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three-stdlib";
import { clock } from "../../core/clock";
import type { Vec3 } from "../../core/lesson";
import { Instances, Pen } from "../../view3d/inst";
import { Label } from "../../view3d/Label";
import { Pick } from "../../view3d/Pick";
import {
  BALL_GEO,
  CHLORO_CORE,
  CHLORO_SHELL,
  CO2_COLOR,
  CUTICLE_COLOR,
  DISC_GEO,
  EPIDERMIS_COLOR,
  GUARD_COLOR,
  type Item,
  LIGHT_COLOR,
  MITO_COLOR,
  NUCLEUS_COLOR,
  O2_COLOR,
  PALISADE_COLOR,
  PHLOEM_COLOR,
  SHEATH_COLOR,
  SPONGY_COLOR,
  Still,
  VACUOLE_COLOR,
  XYLEM_COLOR,
  Glow,
  type LitFn,
  WATER_COLOR,
  glassMaterial,
  seeded,
} from "./shared";

const HX = 20;
const HZ = 7;
const Y_CUT = 7.75;
const EPI_UP = 6.8;
const PAL_Y = 3.0;
const PAL_W = 1.74;
const PAL_H = 5.6;
const SPONGY_Y = [-1.3, -3.4];
const EPI_LOW = -5.3;
/** the stoma (its pore) */
export const STOMA: Vec3 = [7, EPI_LOW, 0];
/** the vein, running along z */
const VEIN: [number, number] = [-8, -2.4];
const VEIN_R = 2.2;

const UP = new THREE.Vector3(0, 1, 0);
const Z_ALONG = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);

/** a chloroplast lying flat on a cell's wall (n: the wall's outward direction): its olive edge and its dark inside */
function chloroplast(p: Vec3, n: THREE.Vector3, k: number, shells: Item[], cores: Item[]) {
  const z = n.clone().normalize();
  const x = new THREE.Vector3().crossVectors(UP, z);
  if (x.lengthSq() < 1e-4) x.set(1, 0, 0);
  x.normalize();
  const y = new THREE.Vector3().crossVectors(z, x);
  const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
  shells.push({ p, s: [0.27 * k, 0.44 * k, 0.15 * k], q, c: CHLORO_SHELL });
  cores.push({ p, s: [0.21 * k, 0.36 * k, 0.12 * k], q, c: CHLORO_CORE });
}

function build() {
  const r = seeded(31);
  const epi: Item[] = [];
  const pal: Item[] = [];
  const spongy: Item[] = [];
  const shells: Item[] = [];
  const cores: Item[] = [];
  const vacuoles: Item[] = [];
  const nuclei: Item[] = [];
  const mitos: Item[] = [];
  const guards: Item[] = [];
  const sheath: Item[] = [];
  const xylem: Item[] = [];
  const phloem: Item[] = [];
  const mito = (p: Vec3) => {
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * 3, r() * 3, r() * 3));
    mitos.push({ p, s: [0.11, 0.24, 0.11], q, c: MITO_COLOR });
  };
  // the epidermis: clear flat cells side by side (the lower one opened at the stoma)
  for (let x = -HX + 1.05; x < HX; x += 2.1)
    for (let z = -HZ + 1.05; z < HZ; z += 2.1) {
      epi.push({ p: [x, EPI_UP, z], s: [1, 1, 1], c: EPIDERMIS_COLOR });
      if (Math.abs(x - STOMA[0]) < 2 && Math.abs(z - STOMA[2]) < 2) continue;
      epi.push({ p: [x, EPI_LOW, z], s: [1, 0.92, 1], c: EPIDERMIS_COLOR });
    }
  // the palisade: tall cells; the vacuole fills the middle, the chloroplasts line the walls
  const FACES = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 0, -1)];
  for (let x = -HX + 0.95; x < HX; x += 1.9)
    for (let z = -HZ + 0.95; z < HZ; z += 1.9) {
      const px = x + (r() - 0.5) * 0.1;
      const pz = z + (r() - 0.5) * 0.1;
      pal.push({ p: [px, PAL_Y, pz], s: [1, 1, 1], c: PALISADE_COLOR });
      vacuoles.push({ p: [px, PAL_Y - 0.2, pz], s: [0.5, 2.0, 0.5], c: VACUOLE_COLOR });
      const ny = PAL_Y + (r() < 0.5 ? 1.8 : -1.9);
      nuclei.push({ p: [px + (r() - 0.5) * 0.3, ny, pz + (r() - 0.5) * 0.3], s: [0.27, 0.27, 0.27], c: NUCLEUS_COLOR });
      for (let k = 0; k < 11; k++) {
        const n = FACES[Math.floor(r() * 4)];
        const side = new THREE.Vector3(n.z, 0, -n.x).multiplyScalar((r() - 0.5) * 1.0);
        const y = PAL_Y + (r() - 0.5) * (PAL_H - 1.4);
        chloroplast([px + n.x * 0.66 + side.x, y, pz + n.z * 0.66 + side.z], n, 1, shells, cores);
      }
      mito([px + (r() - 0.5) * 0.9, PAL_Y + (r() - 0.5) * 3.6, pz + (r() - 0.5) * 0.9]);
    }
  // the spongy cells: rounded, loosely packed, with air between (none where the vein or the air chamber is)
  for (const y0 of SPONGY_Y)
    for (let x = -HX + 1.4; x < HX; x += 2.8)
      for (let z = -HZ + 1.4; z < HZ; z += 2.8) {
        if (r() < 0.22) continue;
        const p: Vec3 = [x + (r() - 0.5) * 1.1, y0 + (r() - 0.5) * 0.6, z + (r() - 0.5) * 1.1];
        if (Math.hypot(p[0] - VEIN[0], p[1] - VEIN[1]) < VEIN_R + 1.1) continue;
        if (Math.hypot(p[0] - STOMA[0], p[2] - STOMA[2]) < 2.4 && p[1] < -2.4) continue;
        const s: Vec3 = [0.95 + r() * 0.35, 0.75 + r() * 0.3, 0.95 + r() * 0.35];
        spongy.push({ p, s, c: SPONGY_COLOR });
        nuclei.push({ p: [p[0] + 0.2, p[1] + 0.1, p[2] - 0.2], s: [0.22, 0.22, 0.22], c: NUCLEUS_COLOR });
        for (let k = 0; k < 7; k++) {
          const n = new THREE.Vector3(r() - 0.5, (r() - 0.5) * 0.8, r() - 0.5).normalize();
          chloroplast([p[0] + n.x * s[0] * 0.78, p[1] + n.y * s[1] * 0.78, p[2] + n.z * s[2] * 0.78], n, 0.9, shells, cores);
        }
        mito([p[0] - 0.3, p[1] - 0.15, p[2] + 0.3]);
      }
  // the guard cells: two beans round the pore, with their own chloroplasts
  for (const side of [-1, 1]) {
    const gx = STOMA[0] + side * 0.78;
    guards.push({ p: [gx, EPI_LOW, STOMA[2]], s: [0.62, 0.7, 1.6], c: GUARD_COLOR });
    for (let k = 0; k < 5; k++) chloroplast([gx + side * 0.25, EPI_LOW + (r() - 0.5) * 0.5, STOMA[2] + (k - 2) * 0.55], new THREE.Vector3(side, 0, 0), 0.6, shells, cores);
  }
  // the vein: its sheath of cells, the xylem's wide vessels above, the phloem's thin tubes below
  for (let z = -HZ + 0.6; z < HZ; z += 1.25)
    for (let k = 0; k < 11; k++) {
      const a = (k / 11) * Math.PI * 2 + (z % 2) * 0.3;
      sheath.push({ p: [VEIN[0] + Math.cos(a) * VEIN_R, VEIN[1] + Math.sin(a) * VEIN_R, z], s: [0.62, 0.62, 0.62], c: SHEATH_COLOR });
    }
  const tube = (x: number, y: number, rad: number, c: string, out: Item[]) => out.push({ p: [x, y, 0], s: [rad, HZ * 2 - 0.4, rad], q: Z_ALONG, c });
  for (const [dx, dy, rad] of [
    [-0.9, 0.7, 0.42],
    [0.1, 0.95, 0.5],
    [1.0, 0.6, 0.38],
    [-0.4, 0.05, 0.3],
    [0.6, 0.0, 0.32],
  ])
    tube(VEIN[0] + dx, VEIN[1] + dy, rad, XYLEM_COLOR, xylem);
  for (const [dx, dy] of [
    [-0.9, -0.8],
    [-0.2, -1.1],
    [0.5, -0.95],
    [1.1, -0.55],
    [0.15, -0.55],
    [-0.6, -0.4],
  ])
    tube(VEIN[0] + dx, VEIN[1] + dy, 0.22, PHLOEM_COLOR, phloem);
  return { epi, pal, spongy, shells, cores, vacuoles, nuclei, mitos, guards, sheath, xylem, phloem };
}

const B = build();
/** a palisade cell's chloroplast at the front (where the chloroplast is opened from) */
export const A_CHLORO: Vec3 = (() => {
  const c = B.shells.filter((c) => c.p[2] > HZ - 1.4 && c.p[1] > PAL_Y && Math.abs(c.p[0] - 3) < 2).sort((a, b) => b.p[2] - a.p[2])[0];
  return c ? c.p : [3, PAL_Y + 1, HZ - 0.3];
})();
/** the cell at the front the inside parts are named in */
const FRONT_Z = Math.max(...B.pal.map((c) => c.p[2]));
const FRONT_CELL = B.pal.filter((c) => c.p[2] > FRONT_Z - 0.5).sort((a, b) => Math.abs(a.p[0] + 1) - Math.abs(b.p[0] + 1))[0].p;
/** the palisade cell at the front, opened in the next level */
export const A_CELL: Vec3 = FRONT_CELL;
const near = (list: Item[]) => list.filter((it) => Math.hypot(it.p[0] - FRONT_CELL[0], it.p[2] - FRONT_CELL[2]) < 0.8)[0]?.p ?? FRONT_CELL;

// ── moving: light, CO₂ in, O₂ out ──
const rays = new Pen(null);
const gas = new Pen(null);
const A = new THREE.Vector3();
const Bv = new THREE.Vector3();
const D = new THREE.Vector3(0.22, -1, -0.12).normalize();
const RAYS: Vec3[] = Array.from({ length: 22 }, (_, i) => [-HX + 1 + ((i * 7.3) % (HX * 2 - 2)), 0, -HZ + 1 + ((i * 3.7) % (HZ * 2 - 2))]);

/** the path of a gas molecule from below the leaf, through the pore, into the air spaces (k 0…1) */
function gasPath(k: number, i: number, out: THREE.Vector3) {
  const sx = Math.sin(i * 2.1) * 3.2;
  const sz = Math.cos(i * 1.7) * 2.6;
  if (k < 0.4) {
    const u = k / 0.4;
    return out.set(STOMA[0] + Math.sin(i) * 1.5 * (1 - u), EPI_LOW - 4.5 + 4.5 * u, STOMA[2] + Math.cos(i * 3) * 1.2 * (1 - u));
  }
  const u = (k - 0.4) / 0.6;
  return out.set(STOMA[0] + sx * u, EPI_LOW + 3.2 * Math.sqrt(u), STOMA[2] + sz * u);
}

function Moving({ on }: { on?: () => number }) {
  useFrame(() => {
    const t = clock.get().t;
    const g = on ? on() : 1;
    RAYS.forEach((p, i) => {
      const k = (t * 0.35 + i * 0.137) % 1;
      // from high above down to the leaf's top, in dashes
      A.set(p[0], Y_CUT + 0.3, p[2]).addScaledVector(D, -(1 - k) * 4.5);
      Bv.copy(A).addScaledVector(D, 2.4);
      if (Bv.y > Y_CUT + 0.2) rays.stick(A, Bv, 0.07, LIGHT_COLOR);
    });
    rays.done();
    for (let i = 0; i < 7 && g > 0.01; i++) {
      // CO₂ comes in
      const k = (t * 0.09 + i / 7) % 1;
      gasPath(k, i, A);
      gas.ball(A, 0.26 * g, CO2_COLOR);
      gas.ball(Bv.set(A.x + 0.42, A.y + 0.08, A.z), 0.22 * g, O2_COLOR);
      gas.ball(Bv.set(A.x - 0.42, A.y - 0.08, A.z), 0.22 * g, O2_COLOR);
      // O₂ goes out
      const j = 1 - ((t * 0.1 + i / 7 + 0.5) % 1);
      gasPath(j, i + 11, A);
      gas.ball(Bv.set(A.x + 0.2, A.y + 0.12, A.z), 0.23 * g, O2_COLOR);
      gas.ball(Bv.set(A.x - 0.2, A.y - 0.12, A.z), 0.23 * g, O2_COLOR);
    }
    // water rising in the xylem's vessels, along the vein
    for (let i = 0; i < 18 && g > 0.01; i++) {
      const k = (t * 0.12 + i / 18) % 1;
      const v = B.xylem[i % B.xylem.length];
      gas.ball(A.set(v.p[0] + Math.sin(i * 2.3) * 0.12, v.p[1] + Math.cos(i * 1.9) * 0.12, -HZ + 0.3 + k * (HZ * 2 - 0.6)), 0.16 * g, WATER_COLOR);
    }
    gas.done();
  });
  return (
    <group>
      <Pick id="sunlight">
        <Instances tinted kind="stick" max={RAYS.length} pen={rays} emissive={1.4} />
      </Pick>
      <Pick id="gases">
        <Instances tinted kind="ball" max={90} pen={gas} emissive={0.5} />
      </Pick>
    </group>
  );
}

/** the leaf section; in a lesson: its parts lit in turn, the gases shown as much as `gases` says, water in the xylem */
export function LeafScene({ lit, gases }: { lit?: LitFn; gases?: () => number } = {}) {
  const epiGeo = useMemo(() => new RoundedBoxGeometry(2, 1.4, 2, 3, 0.4), []);
  const palGeo = useMemo(() => new RoundedBoxGeometry(PAL_W, PAL_H, PAL_W, 3, 0.45), []);
  const cuticle = useMemo(() => glassMaterial({ color: CUTICLE_COLOR, opacity: 0.3, rim: 0.6 }), []);
  return (
    <group>
      <Pick id="cuticle">
        <Glow id="cuticle" lit={lit}>
        <mesh position={[0, Y_CUT, 0]} material={cuticle}>
          <boxGeometry args={[HX * 2, 0.3, HZ * 2]} />
        </mesh>
        <mesh position={[0, EPI_LOW - 0.75, 0]} material={cuticle}>
          <boxGeometry args={[HX * 2, 0.16, HZ * 2]} />
        </mesh>
      </Glow>
      </Pick>
      <Pick id="epidermis">
        <Glow id="epidermis" lit={lit}>
        <Still items={B.epi} geo={epiGeo} opacity={0.16} emissive={0.08} glass={1.3} roughness={0.3} />
      </Glow>
      </Pick>
      <Pick id="palisade">
        <Glow id="palisade" lit={lit}>
        <Still items={B.pal} geo={palGeo} opacity={0.14} emissive={0.08} glass={1.2} roughness={0.3} />
      </Glow>
      </Pick>
      <Pick id="spongy">
        <Glow id="spongy" lit={lit}>
        <Still items={B.spongy} geo={BALL_GEO} opacity={0.16} emissive={0.08} glass={1.2} roughness={0.3} />
      </Glow>
      </Pick>
      <Pick id="vacuole">
        <Glow id="vacuole" lit={lit}>
        <Still items={B.vacuoles} geo={BALL_GEO} opacity={0.1} emissive={0.06} glass={0.55} roughness={0.15} />
      </Glow>
      </Pick>
      <Pick id="chloroplast">
        <Glow id="chloroplast" lit={lit}>
        <Still items={B.shells} geo={BALL_GEO} opacity={0.28} emissive={0.25} glass={0.9} roughness={0.3} />
        <Still items={B.cores} geo={BALL_GEO} emissive={0.45} roughness={0.5} />
      </Glow>
      </Pick>
      <Pick id="nucleus">
        <Glow id="nucleus" lit={lit}>
        <Still items={B.nuclei} geo={BALL_GEO} emissive={0.6} glass={0.6} roughness={0.3} />
      </Glow>
      </Pick>
      <Pick id="mito">
        <Glow id="mito" lit={lit}>
        <Still items={B.mitos} geo={BALL_GEO} emissive={0.5} roughness={0.4} />
      </Glow>
      </Pick>
      <Pick id="guardcell">
        <Glow id="guardcell" lit={lit}>
        <Still items={B.guards} geo={BALL_GEO} opacity={0.22} emissive={0.15} glass={0.8} />
      </Glow>
      </Pick>
      <Pick id="vein">
        <Glow id="vein" lit={lit}>
        <Still items={B.sheath} geo={BALL_GEO} opacity={0.22} emissive={0.1} glass={0.8} />
      </Glow>
      </Pick>
      <Pick id="xylem">
        <Glow id="xylem" lit={lit}>
        <Still items={B.xylem} geo={DISC_GEO} opacity={0.5} emissive={0.3} glass={0.6} />
      </Glow>
      </Pick>
      <Pick id="phloem">
        <Glow id="phloem" lit={lit}>
        <Still items={B.phloem} geo={DISC_GEO} emissive={0.35} glass={0.4} />
      </Glow>
      </Pick>
      <Moving on={gases} />
      <Label id="cuticle" at={[-HX + 3, Y_CUT + 0.3, HZ]} side="left" />
      <Label id="epidermis" at={[-HX + 1, EPI_UP, HZ + 0.4]} side="left" />
      <Label id="palisade" at={[-HX + 1, PAL_Y, HZ + 0.4]} side="left" />
      <Label id="spongy" at={[-HX + 1.5, SPONGY_Y[0], HZ + 0.4]} side="left" />
      <Label id="chloroplast" at={A_CHLORO} side="above" />
      <Label id="nucleus" at={near(B.nuclei)} side="above" />
      <Label id="vacuole" at={near(B.vacuoles)} side="left" />
      <Label id="mito" at={near(B.mitos)} side="right" />
      <Label id="vein" at={[VEIN[0], VEIN[1] + VEIN_R + 0.8, HZ + 0.3]} side="above" />
      <Label id="xylem" at={[VEIN[0] + 0.1, VEIN[1] + 0.9, HZ]} side="right" />
      <Label id="phloem" at={[VEIN[0] - 0.2, VEIN[1] - 1.1, HZ]} side="left" />
      <Label id="airspace" at={[13.5, -2.4, HZ - 0.8]} side="right" />
      <Label id="stoma" at={[STOMA[0], EPI_LOW - 0.6, STOMA[2] + 1.8]} side="below" />
      <Label id="guardcell" at={[STOMA[0] + 0.9, EPI_LOW, STOMA[2] + 1.5]} side="right" />
      <Label id="sunlight" at={[HX - 4, Y_CUT + 6, -2]} side="right" />
      <Label id="gases" at={[STOMA[0] + 1.4, EPI_LOW - 3.4, 1]} side="right" />
    </group>
  );
}
