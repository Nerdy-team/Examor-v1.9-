"use client";
// Blood groups, drawn (not to scale, as the course's diagrams): red cells seen face on, carrying their antigens (A: a
// round knob on a stalk, B: a square one, D of the rhesus: a small green bead); antibodies in the plasma, Y-shaped,
// their two tips the colour of the antigen they fit (anti-A, anti-B); an antibody holding two red cells together by
// its two tips (agglutination). Everything is written into a kit of instanced meshes every frame.

import { useMemo } from "react";
import * as THREE from "three";
import { Instances, Pen } from "../../view3d/inst";
import { Pick } from "../../view3d/Pick";
import { discGeometry } from "../structure/blood";
import { antigens, type Blood } from "./abo";
import { RBC_COLOR } from "../immunity/cells";

export const AG_A = "#ffb340";
export const AG_B = "#5e9cff";
export const AG_D = "#30d158";
export const AB_BODY = "#e5e5ea";
export const PLASMA_COLOR = "#f5d76e";
/** the disc's radius (its lathe's) */
export const DISC_R = 3.75;

const R = DISC_R;
/** the disc's half thickness at a radius (as discGeometry) */
function discHalf(r: number) {
  const q = Math.min(1, r / R);
  return 0.5 * Math.sqrt(Math.max(0, 1 - q * q)) * (0.81 + 7.83 * q * q - 4.39 * q ** 4) * 0.55 + 0.02;
}

interface Spot {
  p: THREE.Vector3;
  n: THREE.Vector3;
}
/** where antigens stand on a disc (in its own frame: the lathe's axis is y): round the rim, and on the front face */
const SPOTS: Spot[] = (() => {
  const out: Spot[] = [];
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    out.push({ p: new THREE.Vector3(Math.cos(a) * R, 0, Math.sin(a) * R), n: new THREE.Vector3(Math.cos(a), 0, Math.sin(a)) });
  }
  for (const [r, k, off] of [
    [2.85, 10, 0.3],
    [1.5, 6, 0.9],
  ] as const) {
    for (let i = 0; i < k; i++) {
      const a = (i / k) * Math.PI * 2 + off;
      const n = new THREE.Vector3(Math.cos(a) * 0.35, 1, Math.sin(a) * 0.35).normalize();
      out.push({ p: new THREE.Vector3(Math.cos(a) * r, discHalf(r), Math.sin(a) * r), n });
    }
  }
  return out;
})();
const D_SPOTS: Spot[] = Array.from({ length: 8 }, (_, i) => {
  const a = (i / 8) * Math.PI * 2 + 0.2;
  const r = i % 2 ? 2.2 : 3.4;
  return { p: new THREE.Vector3(Math.cos(a) * r, discHalf(r) + 0.05, Math.sin(a) * r), n: new THREE.Vector3(0, 1, 0) };
});

/** a red cell seen face on (its axis toward the camera), turned a little by `spin` */
export function faceOn(out: THREE.Quaternion, spin = 0, tilt = 0) {
  return out.setFromEuler(E.set(Math.PI / 2 + tilt, spin, 0));
}

const E = new THREE.Euler();
const P = new THREE.Vector3();
const Nn = new THREE.Vector3();
const T = new THREE.Vector3();
const F = new THREE.Vector3();
const U = new THREE.Vector3();
const M = new THREE.Matrix4();
const S = new THREE.Vector3();

/** the meshes of a blood scene: red cells, their antigens, the antibodies */
export class Kit {
  discs: THREE.InstancedMesh | null = null;
  nd = 0;
  agA = { stick: new Pen(null), head: new Pen(null) };
  agB = { stick: new Pen(null), head: new Pen(null) };
  agD = new Pen(null);
  abA = { stick: new Pen(null), tip: new Pen(null) };
  abB = { stick: new Pen(null), tip: new Pen(null) };

  attachDiscs(m: THREE.InstancedMesh | null) {
    this.discs = m;
  }

  /** a red cell at c, turned by q, of size s, its antigens shown by k (0 … 1) */
  cell(c: THREE.Vector3, q: THREE.Quaternion, blood: Blood, s = 1, k = 1) {
    const m = this.discs;
    if (m && this.nd < m.instanceMatrix.count && s > 1e-3) {
      m.setMatrixAt(this.nd++, M.compose(c, q, S.setScalar(s)));
    }
    if (k < 0.01 || s < 1e-3) return;
    const ag = antigens(blood.abo);
    const both = ag.A && ag.B;
    SPOTS.forEach((sp, i) => {
      const isA = ag.A && (!both || i % 2 === 0);
      const isB = ag.B && (!both || i % 2 === 1);
      if (!isA && !isB) return;
      P.copy(sp.p).multiplyScalar(s).applyQuaternion(q).add(c);
      Nn.copy(sp.n).applyQuaternion(q);
      T.copy(P).addScaledVector(Nn, 0.42 * s * k);
      if (isA) {
        this.agA.stick.stick(P, T, 0.07 * s, AG_A);
        this.agA.head.ball(T.addScaledVector(Nn, 0.16 * s * k), 0.24 * s * k, AG_A);
      } else {
        this.agB.stick.stick(P, T, 0.07 * s, AG_B);
        this.agB.head.box(T.addScaledVector(Nn, 0.16 * s * k), 0.4 * s * k, 0.4 * s * k, 0.4 * s * k, AG_B, q);
      }
    });
    if (blood.rh) for (const sp of D_SPOTS) this.agD.ball(P.copy(sp.p).multiplyScalar(s).applyQuaternion(q).add(c), 0.2 * s * k, AG_D);
  }

  /** a free antibody at c, its stem pointing at angle a (in the picture's plane), of size s */
  freeY(kind: "A" | "B", c: THREE.Vector3, a: number, s = 1) {
    const pen = kind === "A" ? this.abA : this.abB;
    const col = kind === "A" ? AG_A : AG_B;
    U.set(Math.cos(a), Math.sin(a), 0);
    pen.stick.stick(c, P.copy(c).addScaledVector(U, -1.0 * s), 0.11 * s, AB_BODY);
    for (const side of [-1, 1]) {
      const b = a + side * 0.62;
      T.set(c.x + Math.cos(b) * 0.95 * s, c.y + Math.sin(b) * 0.95 * s, c.z);
      pen.stick.stick(c, T, 0.1 * s, AB_BODY);
      pen.tip.ball(T, 0.2 * s, col);
    }
  }

  /** an antibody holding two cells: its tips on t1 and t2, its stem out along n */
  bridge(kind: "A" | "B", t1: THREE.Vector3, t2: THREE.Vector3, n: THREE.Vector3, s = 1) {
    const pen = kind === "A" ? this.abA : this.abB;
    const col = kind === "A" ? AG_A : AG_B;
    F.addVectors(t1, t2).multiplyScalar(0.5).addScaledVector(n, 0.55 * s);
    pen.stick.stick(F, P.copy(F).addScaledVector(n, 0.9 * s), 0.11 * s, AB_BODY);
    pen.stick.stick(F, t1, 0.1 * s, AB_BODY);
    pen.stick.stick(F, t2, 0.1 * s, AB_BODY);
    pen.tip.ball(t1, 0.2 * s, col);
    pen.tip.ball(t2, 0.2 * s, col);
  }

  done() {
    const m = this.discs;
    if (m) {
      m.count = this.nd;
      m.instanceMatrix.needsUpdate = true;
      m.boundingSphere = null;
    }
    this.nd = 0;
    for (const p of [this.agA.stick, this.agA.head, this.agB.stick, this.agB.head, this.agD, this.abA.stick, this.abA.tip, this.abB.stick, this.abB.tip]) p.done();
  }
}

/** the kit's meshes, each named for a click */
export function KitMeshes({ kit, cells, abs = 40 }: { kit: Kit; cells: number; abs?: number }) {
  const disc = useMemo(() => discGeometry(), []);
  const mat = useMemo(() => new THREE.MeshPhysicalMaterial({ color: RBC_COLOR, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.25, emissive: "#3a0006" }), []);
  const ag = cells * SPOTS.length;
  return (
    <group>
      <Pick id="rbc">
        <instancedMesh ref={(m) => kit.attachDiscs(m)} args={[disc, mat, cells]} frustumCulled={false} />
      </Pick>
      <Pick id="antigenA">
        <Instances tinted kind="stick" max={ag} pen={kit.agA.stick} emissive={0.3} />
        <Instances tinted kind="ball" max={ag} pen={kit.agA.head} emissive={0.45} />
      </Pick>
      <Pick id="antigenB">
        <Instances tinted kind="stick" max={ag} pen={kit.agB.stick} emissive={0.3} />
        <Instances tinted kind="box" max={ag} pen={kit.agB.head} emissive={0.45} />
      </Pick>
      <Pick id="antigenD">
        <Instances tinted kind="ball" max={cells * D_SPOTS.length} pen={kit.agD} emissive={0.5} />
      </Pick>
      <Pick id="antiA">
        <Instances tinted kind="stick" max={abs * 3} pen={kit.abA.stick} emissive={0.25} />
        <Instances tinted kind="ball" max={abs * 2} pen={kit.abA.tip} emissive={0.5} />
      </Pick>
      <Pick id="antiB">
        <Instances tinted kind="stick" max={abs * 3} pen={kit.abB.stick} emissive={0.25} />
        <Instances tinted kind="ball" max={abs * 2} pen={kit.abB.tip} emissive={0.5} />
      </Pick>
    </group>
  );
}

/** a quiet random number, the same for the same i and k */
export const rnd = (i: number, k: number) => {
  const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return x - Math.floor(x);
};
