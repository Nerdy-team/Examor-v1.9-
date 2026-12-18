"use client";
// Photosynthesis, style preview — a green plant in a pot, in the sun (the look of the user's reference: a soft clay toy):
// a terracotta pot with its rim and the soil, one stem with its leaves in pairs (each pair turned a quarter from the one
// below), each leaf thick and soft with its midrib and side veins, on a short stalk; the sun's light falling on them, and
// the small square of one leaf that is cut out and opened (the next level).

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { clock } from "../../core/clock";
import type { Vec3 } from "../../core/lesson";
import { Instances, Pen } from "../../view3d/inst";
import { Label } from "../../view3d/Label";
import { dotTexture } from "../../view3d/materials";
import { Pick } from "../../view3d/Pick";
import { Glow, LIGHT_COLOR, type LitFn } from "./shared";

export const LEAF_COLOR = "#5cc23c";
export const STEM_COLOR = "#4fae35";
export const POT_COLOR = "#d9783a";
const VEIN_COLOR = "#7fd04e";
const SUN: Vec3 = [-30, 21, -14];

// ── the leaf: a soft pointed oval, cupped, its tip drooping ──
const THICK = 0.14;
/** the leaf's half-width at a height y of a leaf of length len and half-width w */
const halfWidth = (y: number, len: number, w: number) => w * Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, y / len)) ** 0.85), 0.9);
/** how far the leaf's surface is bent at (x, y): cupped across, drooping toward its tip */
const bend = (x: number, y: number, len: number) => -0.16 * x * x - 0.5 * (y / len) ** 2 * len * 0.18;

function bladeGeometry(len: number, w: number): THREE.BufferGeometry {
  const s = new THREE.Shape();
  const n = 28;
  s.moveTo(0, 0);
  for (let i = 1; i <= n; i++) {
    const y = (i / n) * len;
    s.lineTo(halfWidth(y, len, w), y);
  }
  for (let i = n - 1; i >= 0; i--) {
    const y = (i / n) * len;
    s.lineTo(-halfWidth(y, len, w), y);
  }
  const g = new THREE.ExtrudeGeometry(s, { depth: THICK, bevelEnabled: true, bevelThickness: 0.16, bevelSize: 0.14, bevelSegments: 4, curveSegments: 4, steps: 1 });
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + bend(p.getX(i), p.getY(i), len));
  g.computeVertexNormals();
  return g;
}

/** the veins on the leaf's upper face: the midrib, and side veins curving toward the tip */
function veinGeometries(len: number, w: number): THREE.BufferGeometry[] {
  const top = THICK + 0.17;
  const on = (x: number, y: number) => new THREE.Vector3(x, y, top + bend(x, y, len));
  const out: THREE.BufferGeometry[] = [];
  const mid = Array.from({ length: 12 }, (_, i) => on(0, len * (0.02 + (i / 11) * 0.9)));
  out.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(mid), 24, 0.06, 6, false));
  for (let k = 1; k <= 4; k++) {
    const y0 = len * (0.12 + k * 0.15);
    for (const sd of [-1, 1]) {
      const pts = [0, 0.33, 0.66, 1].map((u) => {
        const y = y0 + u * len * 0.17;
        return on(sd * halfWidth(y, len, w) * 0.78 * u, y);
      });
      out.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, 0.035, 5, false));
    }
  }
  return out;
}

interface LeafAt {
  /** where its stalk leaves the stem */
  y: number;
  turn: number;
  /** how much it rises (radians above level) */
  rise: number;
  len: number;
  /** its stalk's length */
  stalk: number;
}
const PAIRS: [number, number, number, number, number][] = [
  // height, turn, rise, length, stalk
  [2.4, 0.85, 0.3, 7.2, 1.6],
  [5.6, 0.85 + Math.PI / 2, 0.45, 6.8, 1.4],
  [8.6, 0.85, 0.65, 5.6, 1.1],
  [10.9, 0.85 + Math.PI / 2, 0.9, 4.0, 0.7],
];
const LEAVES: LeafAt[] = [
  ...PAIRS.flatMap(([y, turn, rise, len, stalk]) => [
    { y, turn, rise, len, stalk },
    { y, turn: turn + Math.PI, rise, len, stalk },
  ]),
  { y: 12.6, turn: 0.2, rise: 1.25, len: 2.6, stalk: 0.3 },
  { y: 12.6, turn: 0.2 + Math.PI, rise: 1.25, len: 2.6, stalk: 0.3 },
];
const STEM_TOP = 12.9;
/** the leaf whose square is opened: one facing the camera */
const CUT_LEAF = 3;
const CUT_AT = new THREE.Vector3(0.9, 3.0, THICK + 0.2);

/** a leaf's out direction (from the stem) */
const outDir = (l: LeafAt) => new THREE.Vector3(-Math.sin(l.turn), 0, -Math.cos(l.turn));
/** where its stalk ends and the blade begins */
const stalkEnd = (l: LeafAt) => outDir(l).multiplyScalar(l.stalk).add(new THREE.Vector3(0, l.y + l.stalk * 0.5, 0));

/** the blade's place: base at the stalk's end, pointing out and up by its rise, its face up */
function leafMatrix(l: LeafAt): THREE.Matrix4 {
  const o = new THREE.Object3D();
  o.position.copy(stalkEnd(l));
  o.rotation.set(0, l.turn, 0);
  o.updateMatrix();
  return o.matrix.clone().multiply(new THREE.Matrix4().makeRotationX(-(Math.PI / 2 - l.rise)));
}
const MATRICES = LEAVES.map(leafMatrix);
/** where the square cut out of the leaf is, in the scene */
export const LEAF_SQUARE: Vec3 = (() => {
  const l = LEAVES[CUT_LEAF];
  const v = new THREE.Vector3(CUT_AT.x, CUT_AT.y, CUT_AT.z + bend(CUT_AT.x, CUT_AT.y, l.len)).applyMatrix4(MATRICES[CUT_LEAF]);
  return [v.x, v.y, v.z];
})();

// ── the pot: turned like a pot on a wheel, its rim rolled out ──
const POT: [number, number][] = [
  [0, -8],
  [3.9, -8],
  [4.15, -7.85],
  [4.25, -7.5],
  [5.0, -2.0],
  [5.05, -1.85],
  [5.75, -1.75],
  [6.0, -1.4],
  [6.05, -0.2],
  [5.9, 0.15],
  [5.5, 0.25],
  [5.25, 0.05],
  [5.15, -0.5],
];
const SOIL_Y = -0.55;

const rays = new Pen(null);
const P = new THREE.Vector3();
const Q = new THREE.Vector3();
const B = new THREE.Vector3();
const TARGETS: Vec3[] = LEAVES.map((l, i) => {
  const v = new THREE.Vector3(0, l.len * 0.5, 0.3).applyMatrix4(MATRICES[i]);
  return [v.x, v.y, v.z];
});

function Light() {
  useFrame(() => {
    const t = clock.get().t;
    for (let i = 0; i < 24; i++) {
      const tg = TARGETS[i % TARGETS.length];
      const k = (t * 0.3 + i * 0.173) % 1;
      B.set(tg[0] + Math.sin(i * 3.1) * 1.4, tg[1] + Math.cos(i * 1.7) * 0.8, tg[2] + Math.sin(i * 0.7) * 1.2);
      P.set(...SUN).lerp(B, k);
      Q.set(...SUN).lerp(B, Math.min(1, k + 0.06));
      rays.stick(P, Q, 0.09, LIGHT_COLOR);
    }
    rays.done();
  });
  return <Instances tinted kind="stick" max={24} pen={rays} emissive={1.5} />;
}

/** the plant; in a lesson: its parts lit in turn, the cut square shown as much as `square` says */
export function PlantScene({ lit, square }: { lit?: LitFn; square?: () => number } = {}) {
  const sq = useRef<THREE.Mesh>(null);
  useFrame(() => {
    const k = square ? square() : 1;
    if (sq.current) {
      sq.current.visible = k > 0.01;
      sq.current.scale.setScalar(0.4 + 0.6 * k);
    }
  });
  const blades = useMemo(() => LEAVES.map((l) => bladeGeometry(l.len, l.len * 0.36)), []);
  const veins = useMemo(() => LEAVES.map((l) => veinGeometries(l.len, l.len * 0.36)), []);
  const stalks = useMemo(
    () =>
      LEAVES.map((l) => {
        const a = new THREE.Vector3(0, l.y - 0.2, 0);
        const e = stalkEnd(l);
        const m = a.clone().lerp(e, 0.5).add(new THREE.Vector3(0, 0.35, 0));
        return new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a, m, e]), 10, 0.17, 8, false);
      }),
    [],
  );
  const stem = useMemo(
    () =>
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([new THREE.Vector3(0, SOIL_Y - 0.5, 0), new THREE.Vector3(0.15, 4, 0.05), new THREE.Vector3(-0.1, 8.5, -0.05), new THREE.Vector3(0, STEM_TOP, 0)]),
        40,
        0.42,
        12,
        false,
      ),
    [],
  );
  const pot = useMemo(() => new THREE.LatheGeometry(POT.map(([r, y]) => new THREE.Vector2(r, y)), 72), []);
  const dot = useMemo(() => dotTexture(), []);
  return (
    <group>
      <sprite position={SUN} scale={[16, 16, 1]}>
        <spriteMaterial map={dot} color="#ffd25a" transparent blending={THREE.AdditiveBlending} depthWrite={false} />
      </sprite>
      <sprite position={SUN} scale={[6, 6, 1]}>
        <spriteMaterial map={dot} color="#fffbe0" transparent blending={THREE.AdditiveBlending} depthWrite={false} />
      </sprite>
      <Pick id="sunlight">
        <Glow id="sunlight" lit={lit}>
        <Light />
      </Glow>
      </Pick>
      <Pick id="pot">
        <Glow id="pot" lit={lit}>
        <mesh geometry={pot}>
          <meshStandardMaterial color={POT_COLOR} roughness={0.62} emissive="#5a2a10" emissiveIntensity={0.35} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, SOIL_Y, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[5.2, 48]} />
          <meshStandardMaterial color="#5b3a22" roughness={0.95} emissive="#24140a" emissiveIntensity={0.5} />
        </mesh>
        <mesh position={[0, SOIL_Y, 0]} scale={[1.6, 0.35, 1.6]}>
          <sphereGeometry args={[1, 24, 12]} />
          <meshStandardMaterial color="#4a2e1a" roughness={0.95} />
        </mesh>
      </Glow>
      </Pick>
      <Pick id="stem">
        <Glow id="stem" lit={lit}>
        <mesh geometry={stem}>
          <meshStandardMaterial color={STEM_COLOR} roughness={0.55} emissive={STEM_COLOR} emissiveIntensity={0.18} />
        </mesh>
        {stalks.map((g, i) => (
          <mesh key={i} geometry={g}>
            <meshStandardMaterial color={STEM_COLOR} roughness={0.55} emissive={STEM_COLOR} emissiveIntensity={0.18} />
          </mesh>
        ))}
      </Glow>
      </Pick>
      <Pick id="leaf">
        <Glow id="leaf" lit={lit}>
        {LEAVES.map((l, i) => (
          <group key={i} matrixAutoUpdate={false} matrix={MATRICES[i]}>
            <mesh geometry={blades[i]}>
              <meshStandardMaterial color={LEAF_COLOR} roughness={0.5} emissive={LEAF_COLOR} emissiveIntensity={0.16} />
            </mesh>
            {veins[i].map((g, k) => (
              <mesh key={k} geometry={g}>
                <meshStandardMaterial color={VEIN_COLOR} roughness={0.5} emissive={VEIN_COLOR} emissiveIntensity={0.2} />
              </mesh>
            ))}
            {i === CUT_LEAF && (
              <mesh ref={sq} position={[CUT_AT.x, CUT_AT.y, CUT_AT.z + bend(CUT_AT.x, CUT_AT.y, l.len) + 0.05]}>
                <ringGeometry args={[0.75, 0.95, 4, 1, Math.PI / 4]} />
                <meshBasicMaterial color="#ffffff" side={THREE.DoubleSide} />
              </mesh>
            )}
          </group>
        ))}
      </Glow>
      </Pick>
      <Label id="leaf" at={LEAF_SQUARE} side="right" />
      <Label id="stem" at={[0.4, 1.2, 0.5]} side="right" />
      <Label id="pot" at={[4.6, -5, 2]} side="right" />
      <Label id="sunlight" at={[SUN[0] + 5, SUN[1] - 5, SUN[2]]} side="right" />
    </group>
  );
}
