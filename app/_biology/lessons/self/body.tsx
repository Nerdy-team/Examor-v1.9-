"use client";
// Self and non-self — the body's defence (a see-through body, as the anatomy pictures: a glassy skin with a faint wire
// mesh, the skeleton and the organs seen through). Its immune organs glow inside, each lit in turn: the red bone marrow
// (in the flat and long bones: where all blood cells are made, and where B lymphocytes mature), the thymus (where T
// lymphocytes mature), the lymph nodes along the lymph vessels, the spleen, the tonsils (where lymphocytes meet what has
// come in). Lymphocytes travel along the vessels. The other organs (brain, lungs, heart, liver, stomach, gut) are there
// to find one's way, quieter.

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { clock } from "../../core/clock";
import { usePhotoTaking } from "../../core/photo";
import type { Vec3 } from "../../core/lesson";
import { Instances, Pen } from "../../view3d/inst";
import { Label } from "../../view3d/Label";
import { glowMaterial } from "../../view3d/materials";
import { Pick } from "../../view3d/Pick";
import { brainGeometry, colon, heartGeometry, liverGeometry, lungGeometry, skinGeometry, smallGut, stomachGeometry, wireGeometry } from "./anatomy";
import { type Organ, organLit } from "./timing";

export const ORGAN_COLOR: Record<Organ, string> = {
  bonemarrow: "#ff9f0a",
  thymus: "#ff6482",
  lymphnodes: "#30d158",
  spleen: "#bf5af2",
  tonsils: "#ff453a",
};
export const BODY_COLOR = "#7fd0ff";
const BONE = "#efe3c8";

type Seg = [Vec3, Vec3, number];
/** the bones holding red marrow: femurs, humeri (with their ends), and the sternum and pelvis drawn apart */
const MARROW: Seg[] = [1, -1].flatMap((s): Seg[] => [
  [[1.72 * s, -1.15, 0.05], [1.95 * s, -8.3, 0.25], 0.3],
  [[4.3 * s, 9.7, -0.15], [5.1 * s, 4.9, -0.25], 0.23],
]);
const MARROW_ENDS: [Vec3, number][] = [1, -1].flatMap((s): [Vec3, number][] => [
  [[1.3 * s, -0.8, 0.1], 0.42],
  [[1.95 * s, -8.45, 0.25], 0.48],
  [[4.3 * s, 9.85, -0.15], 0.38],
  [[5.12 * s, 4.75, -0.25], 0.32],
]);
/** the other bones: shins, forearms, collarbones */
const BONES: Seg[] = [1, -1].flatMap((s): Seg[] => [
  [[1.98 * s, -9.0, 0.3], [2.07 * s, -15.7, 0], 0.24],
  [[2.32 * s, -9.2, -0.15], [2.3 * s, -15.6, -0.25], 0.11],
  [[5.12 * s, 4.4, -0.05], [5.75 * s, -0.85, 0.6], 0.13],
  [[5.27 * s, 4.4, -0.42], [5.86 * s, -0.9, 0.22], 0.13],
  [[0.45 * s, 10.75, 1.0], [3.7 * s, 10.95, 0.1], 0.11],
]);
const spineZ = (y: number) => -1.2 + 0.7 * THREE.MathUtils.smoothstep(y, 10, 12.6);

/** lymph nodes: neck, armpits, elbows, belly, groins, behind the knees */
const NODES: Vec3[] = [1, -1].flatMap((s): Vec3[] => [
  [0.95 * s, 12.6, 0.35],
  [1.05 * s, 11.9, 0.2],
  [0.75 * s, 12.25, 0.7],
  [3.35 * s, 9.1, -0.1],
  [3.1 * s, 8.6, 0.3],
  [5.05 * s, 4.6, 0.25],
  [0.7 * s, 1.8, 0.4],
  [1.75 * s, -1.45, 1.0],
  [1.45 * s, -2.0, 1.0],
  [1.98 * s, -8.6, -0.45],
]);
NODES.push([0, 2.6, 0.3]);
/** the lymph vessels: up the legs to the duct along the spine, up the arms to the armpits, to the neck */
const VESSELS: Vec3[][] = [
  ...[1, -1].map((s): Vec3[] => [
    [2.05 * s, -15.4, 0.35],
    [1.98 * s, -12, 0.1],
    [1.98 * s, -8.6, -0.45],
    [1.85 * s, -4.5, 0.4],
    [1.75 * s, -1.45, 1.0],
    [0.9 * s, 0.6, 0.5],
    [0.35 * s, 2.6, -0.6],
    [0.08, 5.5, -0.75],
    [0.15, 9.5, -0.55],
    [1.05, 11.6, 0.1],
  ]),
  ...[1, -1].map((s): Vec3[] => [
    [5.75 * s, -0.6, 0.5],
    [5.05 * s, 4.6, 0.25],
    [4.6 * s, 7.5, 0.1],
    [3.35 * s, 9.1, -0.1],
    [1.2 * s, 11.3, 0.15],
  ]),
];
const CURVES = VESSELS.map((pts) => new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))));

const nodes = new Pen(null);
const travellers = new Pen(null);
const A = new THREE.Vector3();

function segGeometry([a, b, r]: Seg) {
  const A_ = new THREE.Vector3(...a);
  const B_ = new THREE.Vector3(...b);
  const g = new THREE.CapsuleGeometry(r, A_.distanceTo(B_), 6, 14);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B_.clone().sub(A_).normalize()));
  g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  return g;
}

/** the skin: glassy, its edges glowing, a faint wire mesh over it */
function Skin() {
  const rim = useMemo(() => glowMaterial({ color: BODY_COLOR, power: 2.6, strength: 0.8, base: 0.02 }), []);
  const wire = useMemo(
    () => new THREE.MeshBasicMaterial({ color: BODY_COLOR, wireframe: true, transparent: true, opacity: 0.035, depthWrite: false, blending: THREE.AdditiveBlending }),
    [],
  );
  // the wire mesh would come out as grey hatching in a picture for an exam
  const taking = usePhotoTaking();
  return (
    <Pick id="body" rim={0.4}>
      <mesh geometry={skinGeometry()} material={rim} />
      <mesh geometry={wireGeometry()} material={wire} visible={!taking} />
    </Pick>
  );
}

const quiet = (color: string, opacity = 0.62) => (
  <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.18} roughness={0.5} transparent opacity={opacity} />
);

/** the organs around (not the lesson's): brain, lungs, heart, liver, stomach, small and large intestine */
function Viscera() {
  const gut = useMemo(() => new THREE.TubeGeometry(smallGut(), 260, 0.22, 8, false), []);
  const big = useMemo(() => new THREE.TubeGeometry(colon(), 120, 0.4, 12, false), []);
  return (
    <Pick id="body">
      <mesh geometry={brainGeometry()}>{quiet("#f2a7bc", 0.55)}</mesh>
      <mesh geometry={lungGeometry(1)}>{quiet("#7d8cff", 0.42)}</mesh>
      <mesh geometry={lungGeometry(-1)}>{quiet("#7d8cff", 0.42)}</mesh>
      <mesh geometry={heartGeometry()}>{quiet("#e5404f", 0.7)}</mesh>
      <mesh geometry={liverGeometry()}>{quiet("#c4563d", 0.5)}</mesh>
      <mesh geometry={stomachGeometry()}>{quiet("#e07b6a", 0.55)}</mesh>
      <mesh geometry={gut}>{quiet("#f2a690", 0.45)}</mesh>
      <mesh geometry={big}>{quiet("#d97a62", 0.4)}</mesh>
    </Pick>
  );
}

/** the skeleton (not holding red marrow): spine, ribs, shins, forearms, collarbones */
function Skeleton() {
  const geos = useMemo(() => BONES.map(segGeometry), []);
  const ribs = useMemo(
    () =>
      [1, -1].flatMap((s) =>
        Array.from({ length: 7 }, (_, i) => {
          const a = 2.0 + 0.85 * Math.sin(Math.min(1, (i + 1) / 4) * (Math.PI / 2));
          const end = i < 5 ? 0.86 : 0.7;
          const pts = Array.from({ length: 14 }, (_, k) => {
            const th = (k / 13) * Math.PI * end;
            return new THREE.Vector3(s * (0.35 + a * Math.sin(th)), 10.0 - i * 0.62 - 0.9 * Math.pow(th / Math.PI, 1.3), 0.05 - 1.6 * Math.cos(th));
          });
          return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.085, 6, false);
        }),
      ),
    [],
  );
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: BONE, emissive: BONE, emissiveIntensity: 0.12, roughness: 0.6, transparent: true, opacity: 0.5 }), []);
  return (
    <Pick id="body">
      {geos.map((g, i) => (
        <mesh key={i} geometry={g} material={mat} />
      ))}
      {ribs.map((g, i) => (
        <mesh key={`r${i}`} geometry={g} material={mat} />
      ))}
      {Array.from({ length: 25 }, (_, i) => {
        const y = 0.9 + i * 0.48;
        return (
          <mesh key={`v${i}`} position={[0, y, spineZ(y)]} material={mat}>
            <cylinderGeometry args={[0.3, 0.3, 0.32, 12]} />
          </mesh>
        );
      })}
    </Pick>
  );
}

const TINT = new THREE.Color();
const TINT2 = new THREE.Color();
/** an organ's materials (all its parts), lit at its turn: a ref callback for each part's material. `tint`: its colour
 *  goes from the first to the second as it is lit, and it grows more solid (bones turning to glowing marrow) */
function useLit(o: Organ, tint?: [string, string]) {
  const mats = useRef<(THREE.MeshStandardMaterial | null)[]>([]);
  useFrame(() => {
    const lit = organLit(o, clock.get().t);
    const k = 0.2 + 1.1 * lit;
    const w = Math.max(0, (lit - 0.35) / 0.65);
    if (tint) TINT.set(tint[0]).lerp(TINT2.set(tint[1]), w);
    for (const m of mats.current) {
      if (!m) continue;
      m.emissiveIntensity = k;
      if (tint) {
        m.color.copy(TINT);
        m.opacity = 0.6 + 0.35 * w;
      }
    }
  });
  return (i: number) => (m: THREE.MeshStandardMaterial | null) => void (mats.current[i] = m);
}

/** the bones holding red marrow, lit with it: femurs, humeri, sternum, pelvis */
function Marrow() {
  const mat = useLit("bonemarrow", [BONE, ORGAN_COLOR.bonemarrow]);
  const geos = useMemo(() => MARROW.map(segGeometry), []);
  const lit = (i: number) => (
    <meshStandardMaterial ref={mat(i)} color={BONE} emissive={ORGAN_COLOR.bonemarrow} emissiveIntensity={0.4} roughness={0.5} transparent opacity={0.62} depthWrite={false} />
  );
  return (
    <Pick id="bonemarrow">
      {geos.map((g, i) => (
        <mesh key={i} geometry={g}>
          {lit(i)}
        </mesh>
      ))}
      {MARROW_ENDS.map(([p, r], i) => (
        <mesh key={`e${i}`} position={p} scale={r}>
          <sphereGeometry args={[1, 16, 12]} />
          {lit(10 + i)}
        </mesh>
      ))}
      {/* sternum */}
      <mesh position={[0, 8.45, 1.5]} rotation={[-0.15, 0, 0]}>
        <boxGeometry args={[0.42, 2.9, 0.16]} />
        {lit(20)}
      </mesh>
      {/* pelvis: the two wings, the sacrum, the ring in front */}
      {[1, -1].map((s, i) => (
        <mesh key={s} position={[1.6 * s, 0.75, -0.45]} rotation={[0, 0.55 * s, 0.3 * s]} scale={[1.1, 0.95, 0.2]}>
          <sphereGeometry args={[1, 24, 16]} />
          {lit(21 + i)}
        </mesh>
      ))}
      <mesh position={[0, 0.3, -1.15]} scale={[0.6, 0.95, 0.3]}>
        <sphereGeometry args={[1, 16, 12]} />
        {lit(23)}
      </mesh>
      <mesh position={[0, -0.55, 0.2]} rotation={[1.2, 0, 0]}>
        <torusGeometry args={[1.05, 0.13, 10, 32]} />
        {lit(24)}
      </mesh>
    </Pick>
  );
}

function Organs() {
  const thymus = useLit("thymus");
  const spleen = useLit("spleen");
  const tonsils = useLit("tonsils");
  return (
    <group>
      <Marrow />
      <Pick id="thymus">
        {[-0.38, 0.38].map((x) => (
          <mesh key={x} position={[x, 9.75, 1.05]} rotation={[0, 0, x < 0 ? 0.12 : -0.12]} scale={[0.42, 0.8, 0.3]}>
            <sphereGeometry args={[1, 24, 16]} />
            <meshStandardMaterial ref={thymus(x < 0 ? 0 : 1)} color={ORGAN_COLOR.thymus} emissive={ORGAN_COLOR.thymus} emissiveIntensity={0.5} roughness={0.5} />
          </mesh>
        ))}
      </Pick>
      <Pick id="spleen">
        <mesh position={[2.55, 4.3, -0.55]} rotation={[0, 0, -0.45]} scale={[0.55, 1.05, 0.42]}>
          <sphereGeometry args={[1, 28, 20]} />
          <meshStandardMaterial ref={spleen(0)} color={ORGAN_COLOR.spleen} emissive={ORGAN_COLOR.spleen} emissiveIntensity={0.5} roughness={0.45} />
        </mesh>
      </Pick>
      <Pick id="tonsils">
        {[-0.45, 0.45].map((x) => (
          <mesh key={x} position={[x, 13.35, 0.95]} scale={[0.2, 0.28, 0.2]}>
            <sphereGeometry args={[1, 16, 12]} />
            <meshStandardMaterial ref={tonsils(x < 0 ? 0 : 1)} color={ORGAN_COLOR.tonsils} emissive={ORGAN_COLOR.tonsils} emissiveIntensity={0.5} />
          </mesh>
        ))}
      </Pick>
    </group>
  );
}

function Lymph() {
  const tubes = useMemo(() => CURVES.map((c) => new THREE.TubeGeometry(c, 100, 0.07, 6, false)), []);
  const mat = useLit("lymphnodes");
  useFrame(() => {
    const t = clock.get().t;
    const k = organLit("lymphnodes", t);
    for (const p of NODES) nodes.ball(A.set(...p), 0.24 + 0.1 * k, ORGAN_COLOR.lymphnodes);
    // lymphocytes travelling up the vessels
    CURVES.forEach((c, i) => {
      for (let j = 0; j < 5; j++) {
        const u = (t * 0.05 + j / 5 + i * 0.13) % 1;
        travellers.ball(c.getPointAt(u, A), 0.15, "#e5f2ff");
      }
    });
    nodes.done();
    travellers.done();
  });
  return (
    <group>
      <Pick id="lymphvessels">
        {tubes.map((g, i) => (
          <mesh key={i} geometry={g}>
            <meshStandardMaterial ref={mat(i)} color={ORGAN_COLOR.lymphnodes} transparent opacity={0.6} emissive={ORGAN_COLOR.lymphnodes} emissiveIntensity={0.4} />
          </mesh>
        ))}
      </Pick>
      <Pick id="lymphnodes">
        <Instances tinted kind="ball" max={NODES.length} pen={nodes} emissive={0.6} />
      </Pick>
      <Pick id="lymphocytes">
        <Instances tinted kind="ball" max={CURVES.length * 5} pen={travellers} emissive={0.9} />
      </Pick>
    </group>
  );
}

export function BodyScene() {
  const g = useRef<THREE.Group>(null);
  useFrame(() => {
    if (g.current) g.current.rotation.y = Math.sin(clock.get().t * 0.2) * 0.25;
  });
  return (
    <group ref={g}>
      <Skeleton />
      <Viscera />
      <Organs />
      <Lymph />
      <Skin />
      <Label id="bonemarrow" at={[1.95, -5, 0.6]} />
      <Label id="thymus" at={[0.4, 10.4, 1.2]} />
      <Label id="lymphnodes" at={[-3.35, 9.6, 0]} />
      <Label id="spleen" at={[2.7, 5.2, -0.4]} />
      <Label id="tonsils" at={[-0.5, 13.7, 1.0]} />
      <Label id="lymphvessels" at={[-5.4, 2.5, 0.4]} />
    </group>
  );
}
