"use client";
// The cell, structural unit — the top level: living beings seen under the light microscope, each specimen in its own
// round field with its own scale (a diagram: no scale bar for the whole). Tissues of an animal (cells of the cheek) and of
// a plant (an elodea leaf), yoghurt bacteria, and beings made of one cell: yeast, a paramecium, chlorella.

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, type ReactNode } from "react";
import * as THREE from "three";
import { clock, useAfter } from "../../core/clock";
import type { Vec3 } from "../../core/lesson";
import { rng } from "../../core/math";
import { Fade } from "../../view3d/cut";
import { blobGeometry } from "../../view3d/geometry";
import { textMaterial } from "../../view3d/inst";
import { Label } from "../../view3d/Label";
import { Pick } from "../../view3d/Pick";
import { STAIN } from "./cellParts";
import { MicroscopeDive } from "./microscope";
import { specimenIn, specimenNamed } from "./timing";

const FIELD = 6.8;

export const SPECIMENS: { id: string; at: Vec3; bar: { len: number; text: string } }[] = [
  { id: "cheek", at: [-17, 7.9, 0], bar: { len: 1.74, text: "20 µm" } },
  { id: "elodea", at: [0, 7.9, 0], bar: { len: 1.36, text: "20 µm" } },
  { id: "bacteria", at: [17, 7.9, 0], bar: { len: 1, text: "2 µm" } },
  { id: "yeast", at: [-17, -8.6, 0], bar: { len: 1.56, text: "5 µm" } },
  { id: "paramecium", at: [0, -8.6, 0], bar: { len: 2.3, text: "50 µm" } },
  { id: "chlorella", at: [17, -8.6, 0], bar: { len: 1.7, text: "5 µm" } },
];

const BODIES: Record<string, () => ReactNode> = {
  cheek: () => <Cheek />,
  elodea: () => <Elodea />,
  bacteria: () => <Bacteria />,
  yeast: () => <Yeast />,
  paramecium: () => <Paramecium />,
  chlorella: () => <Chlorella />,
};

export function BeingsScene() {
  return (
    <group>
      <MicroscopeDive />
      {SPECIMENS.map((s, i) => (
        <Specimen key={s.id} i={i} />
      ))}
    </group>
  );
}

function Specimen({ i }: { i: number }) {
  const s = SPECIMENS[i];
  const named = useAfter(specimenNamed(i));
  return (
    <group>
      <Fade k={() => specimenIn(i, clock.get().t)}>
        <group position={s.at}>
          <Pick id={s.id}>
            <Field />
            {BODIES[s.id]()}
          </Pick>
          <ScaleBar len={s.bar.len} text={s.bar.text} />
        </group>
      </Fade>
      <Label id={s.id} at={[s.at[0], s.at[1] + FIELD + 0.1, 0]} visible={named} />
    </group>
  );
}

/** the round field of the microscope: a pale disc with a rim */
function Field() {
  const disc = useMemo(() => new THREE.CircleGeometry(FIELD, 72), []);
  const rim = useMemo(() => new THREE.TorusGeometry(FIELD, 0.06, 8, 96), []);
  return (
    <group>
      <mesh geometry={disc} position={[0, 0, -0.9]}>
        <meshBasicMaterial color="#ffffff" transparent opacity={0.045} depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh geometry={rim} position={[0, 0, -0.9]}>
        <meshBasicMaterial color="#d1d1d6" transparent opacity={0.75} toneMapped={false} />
      </mesh>
    </group>
  );
}

/** the specimen's own scale: a bar and its length */
function ScaleBar({ len, text }: { len: number; text: string }) {
  const m = useMemo(() => textMaterial(text, "#f5f5f7", 48), [text]);
  const h = 0.62;
  const x = FIELD * 0.42;
  const y = -FIELD * 0.72;
  return (
    <group position={[x, y, 0.6]}>
      <mesh>
        <boxGeometry args={[len, 0.09, 0.02]} />
        <meshBasicMaterial color="#f5f5f7" toneMapped={false} />
      </mesh>
      <sprite position={[0, 0.48, 0]} material={m} scale={[h * (m.userData.aspect as number), h, 1]} />
    </group>
  );
}

const glass = (color: string, opacity: number, emissive = "#000000") => (
  <meshStandardMaterial color={color} roughness={0.45} transparent opacity={opacity} depthWrite={false} emissive={emissive} />
);

// ── the specimens ─────────────────────────────────────────────────────────────────────────────────────────────────

/** cells of the cheek lining, flat and many-sided, stained blue: the nucleus darker */
const CHEEK: { p: Vec3; r: number; rot: number; seed: number; n: Vec3 }[] = [
  { p: [-2.3, 1.8, 0], r: 2.4, rot: 0.3, seed: 31, n: [0.4, -0.3, 0.3] },
  { p: [2.2, 2.1, -0.2], r: 2.2, rot: 1.2, seed: 32, n: [-0.3, -0.2, 0.3] },
  { p: [-1.2, -2.4, 0.2], r: 2.5, rot: 2.0, seed: 33, n: [0.2, 0.4, 0.3] },
  { p: [2.7, -1.9, 0.1], r: 2.0, rot: 0.7, seed: 34, n: [-0.4, 0.1, 0.3] },
];

export function Cheek() {
  const cells = CHEEK;
  const geos = useMemo(() => CHEEK.map((c) => blobGeometry(c.r, c.r * 0.16, c.seed, 4)), []);
  const nuc = useMemo(() => new THREE.SphereGeometry(0.5, 24, 16), []);
  return (
    <group>
      {cells.map((c, i) => (
        <group key={i} position={c.p} rotation={[0, 0, c.rot]}>
          <mesh geometry={geos[i]} scale={[1, 1, 0.1]}>
            {glass(STAIN.cytoplasm, 0.32, "#102850")}
          </mesh>
          <mesh geometry={nuc} position={c.n} scale={[1, 0.85, 0.6]}>
            <meshStandardMaterial color={STAIN.nucleus} roughness={0.5} emissive="#101850" />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** an elodea leaf: long cells in rows, their walls, chloroplasts along the walls */
export function Elodea() {
  const CW = 3.3;
  const CH = 1.55;
  const cells = useMemo(() => {
    const out: Vec3[] = [];
    // in rows, each row a half cell along from the one before (as the cells of a leaf)
    [-3.2, -1.6, 0, 1.6, 3.2].forEach((y, row) => {
      for (const x of [-5, -1.7, 1.6, 4.9]) out.push([x + (row % 2 ? CW / 2 : 0) - 0.4, y, 0]);
    });
    return out.filter((p) => Math.hypot(Math.abs(p[0]) + CW / 2, Math.abs(p[1]) + CH / 2) < FIELD - 0.15);
  }, []);
  const box = useMemo(() => new THREE.BoxGeometry(CW - 0.1, CH - 0.1, 0.6), []);
  const edges = useMemo(() => new THREE.EdgesGeometry(new THREE.BoxGeometry(CW, CH, 0.7)), []);
  const chloro = useMemo(() => new THREE.SphereGeometry(0.15, 12, 8), []);
  const set = (mesh: THREE.InstancedMesh | null) => {
    if (!mesh) return;
    const r = rng(41);
    const M = new THREE.Matrix4();
    let n = 0;
    for (const c of cells) {
      for (let k = 0; k < 16; k++) {
        // along the walls, inside the cell
        const side = r();
        const u = r() * 2 - 1;
        let x = 0;
        let y = 0;
        if (side < 0.6) {
          x = u * (CW / 2 - 0.3);
          y = (r() < 0.5 ? -1 : 1) * (CH / 2 - 0.22);
        } else {
          x = (r() < 0.5 ? -1 : 1) * (CW / 2 - 0.25);
          y = u * (CH / 2 - 0.3);
        }
        M.compose(new THREE.Vector3(c[0] + x, c[1] + y, (r() - 0.5) * 0.3), new THREE.Quaternion(), new THREE.Vector3(1.2, 0.8, 0.7));
        mesh.setMatrixAt(n++, M);
      }
    }
    mesh.count = n;
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  };
  return (
    <group>
      {cells.map((c, i) => (
        <group key={i} position={c}>
          <mesh geometry={box}>{glass("#c8f5b0", 0.12)}</mesh>
          <lineSegments geometry={edges}>
            <lineBasicMaterial color="#d8ffd0" transparent opacity={0.85} toneMapped={false} />
          </lineSegments>
        </group>
      ))}
      <instancedMesh ref={set} args={[chloro, undefined, cells.length * 16]}>
        <meshStandardMaterial color="#30d158" roughness={0.5} emissive="#0b4a1a" />
      </instancedMesh>
    </group>
  );
}

/** yoghurt bacteria: rods in short chains and round cells in chains */
export function Bacteria() {
  const rod = useMemo(() => new THREE.CapsuleGeometry(0.17, 1.0, 6, 12), []);
  const coccus = useMemo(() => new THREE.SphereGeometry(0.24, 14, 10), []);
  const { rods, cocci } = useMemo(() => {
    const r = rng(53);
    const rods: { p: Vec3; a: number }[] = [];
    const cocci: Vec3[] = [];
    for (let c = 0; c < 7; c++) {
      const a = r() * Math.PI;
      const n = 1 + Math.floor(r() * 3);
      const x0 = (r() - 0.5) * 8;
      const y0 = (r() - 0.5) * 8;
      for (let k = 0; k < n; k++) {
        const p: Vec3 = [x0 + Math.cos(a) * k * 1.42, y0 + Math.sin(a) * k * 1.42, (r() - 0.5) * 0.4];
        if (Math.hypot(p[0], p[1]) < FIELD - 1) rods.push({ p, a });
      }
    }
    for (let c = 0; c < 6; c++) {
      let a = r() * Math.PI * 2;
      let x = (r() - 0.5) * 8;
      let y = (r() - 0.5) * 8;
      const n = 4 + Math.floor(r() * 4);
      for (let k = 0; k < n; k++) {
        if (Math.hypot(x, y) < FIELD - 0.6) cocci.push([x, y, (r() - 0.5) * 0.3]);
        a += (r() - 0.5) * 0.8;
        x += Math.cos(a) * 0.5;
        y += Math.sin(a) * 0.5;
      }
    }
    return { rods, cocci };
  }, []);
  return (
    <group>
      {rods.map((b, i) => (
        <mesh key={i} geometry={rod} position={b.p} rotation={[0, 0, b.a - Math.PI / 2]}>
          <meshStandardMaterial color="#8e8cff" roughness={0.5} emissive="#1c1a66" />
        </mesh>
      ))}
      {cocci.map((p, i) => (
        <mesh key={i} geometry={coccus} position={p}>
          <meshStandardMaterial color="#b09cff" roughness={0.5} emissive="#241a66" />
        </mesh>
      ))}
    </group>
  );
}

/** yeast: oval cells, some budding, a vacuole in each */
export function Yeast() {
  const cells: { p: Vec3; a: number; bud: number }[] = [
    { p: [-2.6, 2.4, 0], a: 0.3, bud: 0.55 },
    { p: [0.4, 3.2, 0.2], a: 1.4, bud: 0 },
    { p: [2.9, 1.3, 0], a: 2.2, bud: 0.4 },
    { p: [-3.2, -0.9, 0.2], a: 2.8, bud: 0 },
    { p: [-0.3, 0.2, -0.1], a: 0.9, bud: 0.6 },
    { p: [2.4, -2.2, 0.1], a: 0.1, bud: 0 },
    { p: [-1.1, -3.3, 0], a: 1.9, bud: 0.35 },
  ];
  const ball = useMemo(() => new THREE.SphereGeometry(1, 28, 20), []);
  return (
    <group>
      {cells.map((c, i) => (
        <group key={i} position={c.p} rotation={[0, 0, c.a]}>
          <mesh geometry={ball} scale={[1.2, 0.95, 0.9]}>
            {glass("#ffe0a3", 0.4, "#3a2a08")}
          </mesh>
          <mesh geometry={ball} position={[-0.25, 0.1, 0.3]} scale={0.42}>
            {glass("#f5f5f7", 0.35)}
          </mesh>
          <mesh geometry={ball} position={[0.45, -0.2, 0.35]} scale={0.18}>
            <meshStandardMaterial color="#c08a2a" roughness={0.6} />
          </mesh>
          {c.bud > 0 && (
            <mesh geometry={ball} position={[1.2 + c.bud * 0.6, 0, 0]} scale={[c.bud, c.bud * 0.85, c.bud * 0.8]}>
              {glass("#ffe0a3", 0.4, "#3a2a08")}
            </mesh>
          )}
        </group>
      ))}
    </group>
  );
}

const CILIA = 170;

/** a paramecium: a slipper-shaped cell covered with beating cilia, its large nucleus, two contractile vacuoles, food
 *  vacuoles */
export function Paramecium() {
  const body = useMemo(() => {
    const g = new THREE.SphereGeometry(1, 48, 32);
    const p = g.attributes.position as THREE.BufferAttribute;
    // a slipper: long, one end rounder, a little bent
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const y = p.getY(i);
      const z = p.getZ(i);
      const wide = 1 + 0.18 * x;
      p.setXYZ(i, x * 4.6, y * 1.65 * wide + 0.35 * x * x, z * 1.25 * wide);
    }
    g.computeVertexNormals();
    return g;
  }, []);
  // the cilia: a base on the outline and its way out
  const base = useMemo(() => {
    const out: { p: THREE.Vector3; n: THREE.Vector3; u: number }[] = [];
    for (let i = 0; i < CILIA; i++) {
      const a = (i / CILIA) * Math.PI * 2;
      const x = Math.cos(a);
      const y = Math.sin(a);
      const wide = 1 + 0.18 * x;
      const p = new THREE.Vector3(x * 4.6, y * 1.65 * wide + 0.35 * x * x, 0);
      const n = new THREE.Vector3(Math.cos(a) / 4.6, Math.sin(a) / (1.65 * wide), 0).normalize();
      out.push({ p, n, u: a });
    }
    return out;
  }, []);
  const lines = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(CILIA * 6), 3));
    return g;
  }, []);
  const turn = useRef<THREE.Group>(null);
  const cilia = useRef<THREE.LineSegments>(null);
  useFrame(() => {
    const t = clock.get().t;
    if (turn.current) turn.current.rotation.z = 0.12 * Math.sin(t * 0.35);
    if (!cilia.current) return;
    const pos = cilia.current.geometry.attributes.position as THREE.BufferAttribute;
    base.forEach((b, i) => {
      // the beat travels along the body
      const a = 0.6 * Math.sin(t * 7 - b.u * 6);
      TIP.copy(b.n).applyAxisAngle(Z, a).multiplyScalar(0.42).add(b.p);
      pos.setXYZ(i * 2, b.p.x, b.p.y, b.p.z);
      pos.setXYZ(i * 2 + 1, TIP.x, TIP.y, TIP.z);
    });
    pos.needsUpdate = true;
  });
  const ball = useMemo(() => new THREE.SphereGeometry(1, 20, 14), []);
  return (
    <group ref={turn} rotation={[0, 0, 0]}>
      <mesh geometry={body}>{glass("#bfe3ff", 0.28, "#0a2238")}</mesh>
      <lineSegments ref={cilia} geometry={lines} frustumCulled={false}>
        <lineBasicMaterial color="#dff3ff" transparent opacity={0.8} toneMapped={false} />
      </lineSegments>
      {/* the large nucleus */}
      <mesh geometry={ball} position={[0.2, 0.3, 0.2]} scale={[1.0, 0.55, 0.45]}>
        <meshStandardMaterial color={STAIN.nucleus} roughness={0.5} emissive="#101850" />
      </mesh>
      {/* the two contractile vacuoles */}
      {[-2.9, 2.6].map((x) => (
        <mesh key={x} geometry={ball} position={[x, 0.75, 0.4]} scale={0.32}>
          {glass("#f5f5f7", 0.55)}
        </mesh>
      ))}
      {/* food vacuoles */}
      {(
        [
          [-1.2, -0.4, 0.3],
          [1.4, -0.6, 0.2],
          [-0.3, -0.9, 0.4],
          [2.0, 0.1, 0.3],
        ] as Vec3[]
      ).map((p, i) => (
        <mesh key={i} geometry={ball} position={p} scale={0.24}>
          <meshStandardMaterial color="#ffd60a" roughness={0.6} emissive="#3a2c00" />
        </mesh>
      ))}
    </group>
  );
}

const Z = new THREE.Vector3(0, 0, 1);
const TIP = new THREE.Vector3();

/** chlorella: small round cells, each with one cup-shaped chloroplast */
export function Chlorella() {
  const cells = useMemo(() => {
    const r = rng(67);
    const out: { p: Vec3; s: number; rot: number }[] = [];
    while (out.length < 9) {
      const p: Vec3 = [(r() - 0.5) * 10, (r() - 0.5) * 10, (r() - 0.5) * 0.6];
      if (Math.hypot(p[0], p[1]) > FIELD - 1.2) continue;
      if (out.some((o) => Math.hypot(o.p[0] - p[0], o.p[1] - p[1]) < 2)) continue;
      // not over the scale bar
      if (p[0] > 1 && p[1] < -3.2) continue;
      out.push({ p, s: 0.75 + r() * 0.25, rot: r() * 6 });
    }
    return out;
  }, []);
  const ball = useMemo(() => new THREE.SphereGeometry(1, 28, 20), []);
  const cup = useMemo(() => new THREE.SphereGeometry(0.82, 28, 16, 0, Math.PI * 2, Math.PI * 0.35, Math.PI * 0.65), []);
  return (
    <group>
      {cells.map((c, i) => (
        <group key={i} position={c.p} rotation={[0.5, 0, c.rot]} scale={c.s}>
          <mesh geometry={ball}>{glass("#d8ffd0", 0.18)}</mesh>
          <mesh geometry={cup}>
            <meshStandardMaterial color="#30d158" roughness={0.5} side={THREE.DoubleSide} emissive="#0b4a1a" />
          </mesh>
          <mesh geometry={ball} position={[0, 0.35, 0]} scale={0.22}>
            <meshStandardMaterial color="#c08a2a" roughness={0.6} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
