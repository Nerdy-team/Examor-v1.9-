"use client";
// Self and non-self — one phospholipid (units: nm), taken out of the bilayer (the others dimmed round it): its head,
// hydrophilic (the phosphate group, with choline); glycerol under it; two fatty acids, the hydrophobic tails (chains of
// carbon): one saturated, straight; one unsaturated, bent where it has a double bond. It rises, then its parts are
// named one after the other.

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, useSyncExternalStore } from "react";
import * as THREE from "three";
import { clock } from "../../core/clock";
import type { Vec3 } from "../../core/lesson";
import { Label } from "../../view3d/Label";
import { Pick } from "../../view3d/Pick";
import { gloss } from "./membrane";
import * as A from "./membraneArt";
import { LIPID_PARTS, lipidAt, span } from "./timing";

export const GLYCEROL_COLOR = "#f3e2b8";
export const CARBON_COLOR = "#e2a72e";
export const DOUBLE_COLOR = "#7fe3ff";

// ── the phospholipid, in its own frame (its head's centre at 0, the tails going down) ──
const STEP = 0.13;
const GLY: Vec3[] = [
  [-0.26, -0.62, 0],
  [0, -0.68, 0.04],
  [0.26, -0.62, 0],
];
/** a fatty acid's carbons: a zigzag going down; `kink`: bent outward at its double bond (between carbons 7 and 8) */
function chain(side: -1 | 1, kink: boolean): Vec3[] {
  const out: Vec3[] = [];
  let x = side * 0.26;
  let y = -0.8;
  let dx = 0;
  let dy = -1;
  for (let k = 0; k < 15; k++) {
    if (kink && k === 7) {
      const a = side * 0.55;
      [dx, dy] = [dx * Math.cos(a) - dy * Math.sin(a), dx * Math.sin(a) + dy * Math.cos(a)];
    }
    const z = k % 2 ? 0.055 : -0.055;
    out.push([x - dy * z, y + dx * z, 0]);
    x += dx * STEP;
    y += dy * STEP;
  }
  return out;
}
export const TAIL_L = chain(-1, false);
export const TAIL_R = chain(1, true);
/** the double bond: between these two carbons of the bent tail */
const DB = [6, 7] as const;

interface Rod {
  p: Vec3;
  q: THREE.Quaternion;
  len: number;
}
const Y = new THREE.Vector3(0, 1, 0);
function rod(a: Vec3, b: Vec3, off: Vec3 = [0, 0, 0]): Rod {
  const va = new THREE.Vector3(...a);
  const vb = new THREE.Vector3(...b);
  const d = vb.clone().sub(va);
  const mid = va.add(vb).multiplyScalar(0.5).add(new THREE.Vector3(...off));
  return { p: [mid.x, mid.y, mid.z], q: new THREE.Quaternion().setFromUnitVectors(Y, d.clone().normalize()), len: d.length() };
}
const bonds = (pts: Vec3[], skip?: number) => pts.slice(1).flatMap((p, i) => (i === skip ? [] : [rod(pts[i], p)]));
const TAIL_RODS = [...bonds(TAIL_L), ...bonds(TAIL_R, DB[0]), rod(GLY[0], TAIL_L[0]), rod(GLY[2], TAIL_R[0])];
const GLY_RODS = [rod(GLY[0], GLY[1]), rod(GLY[1], GLY[2]), rod([0, -0.36, 0], GLY[1])];
const DB_RODS = [rod(TAIL_R[DB[0]], TAIL_R[DB[1]], [0, 0, 0.032]), rod(TAIL_R[DB[0]], TAIL_R[DB[1]], [0, 0, -0.032])];

const BALL = new THREE.SphereGeometry(1, 20, 14);
const ROD = new THREE.CylinderGeometry(1, 1, 1, 10);

function Rods({ list, r, color, glow = 0.25 }: { list: Rod[]; r: number; color: string; glow?: number }) {
  const mat = useMemo(() => gloss(color, { rough: 0.35, glow, clear: 0.4 }), [color, glow]);
  return (
    <>
      {list.map((b, i) => (
        <mesh key={i} geometry={ROD} material={mat} position={b.p} quaternion={b.q} scale={[r, b.len, r]} />
      ))}
    </>
  );
}
function Balls({ list, r, color, glow = 0.25 }: { list: Vec3[]; r: number; color: string; glow?: number }) {
  const mat = useMemo(() => gloss(color, { rough: 0.3, glow, clear: 0.6 }), [color, glow]);
  return (
    <>
      {list.map((p, i) => (
        <mesh key={i} geometry={BALL} material={mat} position={p} scale={r} />
      ))}
    </>
  );
}

type Part = (typeof LIPID_PARTS)[number];
/** the phospholipid, or only one of its parts (for the windows) */
export function Phospholipid({ only, pick = false }: { only?: Part; pick?: boolean }) {
  const head = useMemo(() => gloss(A.HEAD_COLORS[1], { rough: 0.24, glow: 0.2, clear: 0.9 }), []);
  const has = (p: Part) => !only || only === p;
  const wrap = (id: Part, node: React.ReactNode) => (pick ? <Pick id={id}>{node}</Pick> : node);
  return (
    <>
      {has("lipidhead") && wrap("lipidhead", <mesh geometry={BALL} material={head} scale={A.HEAD_R} />)}
      {has("glycerol") &&
        wrap(
          "glycerol",
          <>
            <Balls list={GLY} r={0.1} color={GLYCEROL_COLOR} />
            <Rods list={GLY_RODS} r={0.035} color={GLYCEROL_COLOR} />
          </>,
        )}
      {has("fattyacid") &&
        wrap(
          "fattyacid",
          <>
            <Balls list={[...TAIL_L, ...TAIL_R]} r={0.07} color={CARBON_COLOR} />
            <Rods list={TAIL_RODS} r={0.028} color={CARBON_COLOR} />
          </>,
        )}
      {(has("doublebond") || only === "fattyacid") &&
        wrap(
          "doublebond",
          <>
            {only === "doublebond" && <Balls list={TAIL_R.slice(4, 10)} r={0.07} color={CARBON_COLOR} />}
            {only === "doublebond" && <Rods list={bonds(TAIL_R.slice(4, 10), DB[0] - 4)} r={0.028} color={CARBON_COLOR} />}
            <Rods list={DB_RODS} r={0.022} color={DOUBLE_COLOR} glow={0.6} />
          </>,
        )}
    </>
  );
}

// ── the bilayer round it, dimmed ──
const PATCH: { x: number; z: number; s: 1 | -1; v: number; turn: number }[] = (() => {
  const out: { x: number; z: number; s: 1 | -1; v: number; turn: number }[] = [];
  let k = 0;
  for (const s of [1, -1] as const)
    for (let j = -9; j <= 4; j++)
      for (let i = -6; i <= 6; i++) {
        const x = (i + (Math.abs(j) % 2 ? 0.5 : 0)) * 0.86;
        const z = j * 0.745;
        // behind the one taken out (it rises from near the front edge)
        if (Math.hypot(x, z + 2.4) > 4.2 || (s > 0 && i === 0 && j === 0)) continue;
        out.push({ x, z, s, v: k % 3, turn: k * 1.7 });
        k++;
      }
  return out;
})();
const FLIP = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI);
const BENT = [0, -1, 1] as const;

function Patch() {
  const mats = useMemo(() => {
    const head = new THREE.MeshStandardMaterial({ color: A.HEAD_COLORS[0], roughness: 0.4, transparent: true, opacity: 0.14, depthWrite: false });
    const tail = new THREE.MeshStandardMaterial({ color: A.TAIL_COLOR, roughness: 0.5, transparent: true, opacity: 0.12, depthWrite: false });
    return { head, tail };
  }, []);
  const place = (list: typeof PATCH, m: THREE.InstancedMesh | null, scale: number) => {
    if (!m) return;
    const M = new THREE.Matrix4();
    list.forEach((l, i) => {
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, l.turn, 0));
      if (l.s < 0) q.premultiply(FLIP);
      m.setMatrixAt(i, M.compose(new THREE.Vector3(l.x, l.s * A.HEAD_Y, l.z), q, new THREE.Vector3(scale, scale, scale)));
    });
    m.instanceMatrix.needsUpdate = true;
  };
  return (
    <Pick id="bilayer">
      <instancedMesh ref={(m) => place(PATCH, m, A.HEAD_R)} args={[A.headGeometry(), mats.head, PATCH.length]} />
      {BENT.map((b, v) => {
        const list = PATCH.filter((l) => l.v === v);
        return <instancedMesh key={v} ref={(m) => place(list, m, 1)} args={[A.tailGeometry(b), mats.tail, list.length]} />;
      })}
    </Pick>
  );
}

const RISE = 3.0;
const shownSnap = () => lipidAt(clock.get().t).shown;
const mid = (a: Vec3, b: Vec3): Vec3 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];

export function LipidScene() {
  const g = useRef<THREE.Group>(null);
  const n = useSyncExternalStore(clock.subscribe, shownSnap, () => LIPID_PARTS.length);
  useFrame(() => {
    const o = g.current;
    if (!o) return;
    const t = clock.get().t;
    const { rise } = lipidAt(t);
    o.position.set(0, A.HEAD_Y + RISE * rise, 0);
    o.rotation.set(0, 0.45 * Math.sin((t - span("lipid").start) * 0.5) * rise, 0.04 * Math.sin(t * 0.9));
  });
  const on = (p: Part) => LIPID_PARTS.indexOf(p) < n;
  return (
    <group>
      <pointLight position={[-3, 9, 7]} intensity={60} color="#fff0e4" />
      <pointLight position={[4, 2, 5]} intensity={25} color="#6f9dff" />
      <Patch />
      <group ref={g} position={[0, A.HEAD_Y + RISE, 0]}>
        <Phospholipid pick />
        <Label id="lipidhead" at={[0.3, 0.3, 0.2]} visible={on("lipidhead")} />
        <Label id="glycerol" at={GLY[0]} visible={on("glycerol")} />
        <Label id="fattyacid" at={TAIL_L[12]} visible={on("fattyacid")} />
        <Label id="doublebond" at={mid(TAIL_R[DB[0]], TAIL_R[DB[1]])} visible={on("doublebond")} />
      </group>
    </group>
  );
}
