"use client";
// Self and non-self — cell fusion (Frye and Edidin, 1970; document 1 of the program). A mouse cell, its membrane
// proteins labelled green (fluorescent antibodies), and a human cell, labelled red, fused by Sendai viruses into one
// hybrid cell with two nuclei (units: µm). Just after: each colour on its own half. 40 min later at 37 °C: green and
// red mixed all round; kept at 4 °C: still apart. Why (units: nm): the proteins drift sideways among the lipids of the
// bilayer, which flow aside as they pass — the membrane is fluid.

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, useSyncExternalStore } from "react";
import * as THREE from "three";
import { clock } from "../../core/clock";
import type { Tx, Vec3 } from "../../core/lesson";
import { lerp, rng } from "../../core/math";
import { tx, useLang } from "../../i18n";
import { BALL, textMaterial } from "../../view3d/inst";
import { Label } from "../../view3d/Label";
import { blobGeometry } from "../../view3d/geometry";
import { dotTexture, glowMaterial } from "../../view3d/materials";
import { Pick } from "../../view3d/Pick";
import { IntegralProtein } from "./membrane";
import * as A from "./membraneArt";
import { driftAt, fuseAt, mixAt } from "./timing";

export const MOUSE_GREEN = "#5dff7a";
export const HUMAN_RED = "#ff4d5e";
export const SENDAI_COLOR = "#bf8cff";
export const HYBRID_COLOR = "#ffd60a";

const W: Record<string, Tx> = {
  warm: { en: "37 °C", fr: "37 °C", ar: "37 °م" },
  cold: { en: "4 °C", fr: "4 °C", ar: "4 °م" },
  min: { en: "min after fusion", fr: "min après la fusion", ar: "د بعد الدمج" },
};

function Word({ at, text, color, h }: { at: Vec3; text: string; color: string; h: number }) {
  const m = useMemo(() => textMaterial(text, color, 56), [text, color]);
  return <sprite position={at} material={m} scale={[h * (m.userData.aspect as number), h, 1]} renderOrder={6} />;
}

// ── the cells ──
const R = 6;
/** the hybrid: an ellipsoid of these half-axes */
export const HA = 9.2;
const HB = 6.6;
export const PAIRS: { c: Vec3; warm: boolean }[] = [
  { c: [-15, 0, 0], warm: true },
  { c: [15, 0, 0], warm: false },
];
const GAP = 13;
const DOTS = 230;
interface Dot {
  /** its place on its own cell (a unit vector) */
  u: THREE.Vector3;
  /** on the hybrid just after fusion: its cell's half */
  half: THREE.Vector3;
  /** where it ends when mixed */
  mixed: THREE.Vector3;
}
/** the labelled proteins of one cell (side −1 mouse, on the left; +1 human, on the right) */
function dotsOf(side: -1 | 1, seed: number): Dot[] {
  const r = rng(seed);
  const g = Math.PI * (3 - Math.sqrt(5));
  return Array.from({ length: DOTS }, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / DOTS;
    const s = Math.sqrt(1 - y * y);
    const u = new THREE.Vector3(Math.cos(i * g) * s, y, Math.sin(i * g) * s);
    const half = new THREE.Vector3(u.x * 0.5 + side * 0.5, u.y, u.z).normalize();
    const mixed = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize();
    return { u, half, mixed };
  });
}
const CELL_DOTS = PAIRS.map((_, p) => [dotsOf(-1, 10 + p), dotsOf(1, 20 + p)]);
const VIRUSES: Vec3[] = [
  [0, 4.6, 1.5],
  [0.6, -3.8, 2.2],
  [-0.4, 0.6, 5.2],
  [0.3, -0.8, -4.4],
];

// changed every frame: made once, outside React
let parts: { geo: THREE.BufferGeometry; mat: THREE.PointsMaterial } | null = null;
function points() {
  if (parts) return parts;
  const n = PAIRS.length * 2 * DOTS;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const col = new Float32Array(n * 3);
  const c = new THREE.Color();
  for (let k = 0; k < n; k++) {
    c.set(Math.floor(k / DOTS) % 2 === 0 ? MOUSE_GREEN : HUMAN_RED);
    col.set([c.r, c.g, c.b], k * 3);
  }
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  parts = { geo, mat: new THREE.PointsMaterial({ size: 1.5, vertexColors: true, map: dotTexture(), transparent: true, depthWrite: false, alphaTest: 0.04 }) };
  return parts;
}

const V = new THREE.Vector3();
/** a cell's centre: its own place, coming toward its partner, then the hybrid's centre */
function centreOf(pair: Vec3, side: -1 | 1, approach: number, fuse: number, out: THREE.Vector3) {
  const far = GAP / 2 + 3;
  const near = R * 0.8;
  return out.set(pair[0] + side * lerp(lerp(far, near, approach), 0, fuse), pair[1], pair[2]);
}

/** one cell's membrane (a glowing rim), turning into the hybrid's as they fuse */
function Rim({ p, side }: { p: number; side: -1 | 1 }) {
  const g = useRef<THREE.Mesh>(null);
  const mat = useMemo(() => glowMaterial({ color: "#d8e6ff", power: 3.4, strength: 0.3, base: 0.01 }), []);
  useFrame(() => {
    const o = g.current;
    if (!o) return;
    const { approach, fuse } = fuseAt(clock.get().t);
    centreOf(PAIRS[p].c, side, approach, fuse, o.position);
    o.scale.set(lerp(R, HA, fuse), lerp(R, HB, fuse), lerp(R, HB, fuse));
  });
  return <mesh ref={g} geometry={BALL} material={mat} />;
}
function Nucleus({ p, side }: { p: number; side: -1 | 1 }) {
  const g = useRef<THREE.Mesh>(null);
  useFrame(() => {
    const o = g.current;
    if (!o) return;
    const { approach, fuse } = fuseAt(clock.get().t);
    centreOf(PAIRS[p].c, side, approach, fuse, o.position);
    o.position.x += side * fuse * 3.4;
  });
  return (
    <mesh ref={g} geometry={BALL} scale={2.4}>
      <meshStandardMaterial color="#5b5bd6" emissive="#5b5bd6" emissiveIntensity={0.35} transparent opacity={0.55} depthWrite={false} />
    </mesh>
  );
}
function Viruses({ p }: { p: number }) {
  const g = useRef<THREE.Group>(null);
  const geo = useMemo(() => blobGeometry(0.75, 0.12, 5, 3), []);
  useFrame(() => {
    const o = g.current;
    if (!o) return;
    const { virus } = fuseAt(clock.get().t);
    o.visible = virus > 0.02;
    o.scale.setScalar(Math.max(1e-3, virus));
    o.rotation.z = clock.get().t * 0.4;
  });
  return (
    <group ref={g} position={PAIRS[p].c}>
      {VIRUSES.map((q, i) => (
        <mesh key={i} position={q} geometry={geo}>
          <meshStandardMaterial color={SENDAI_COLOR} emissive={SENDAI_COLOR} emissiveIntensity={0.45} roughness={0.5} />
        </mesh>
      ))}
    </group>
  );
}

const minuteSnap = () => mixAt(clock.get().t).minutes;
const fusedSnap = () => fuseAt(clock.get().t).fuse > 0.95;

export function FusionFieldScene() {
  const lang = useLang();
  const minutes = useSyncExternalStore(clock.subscribe, minuteSnap, () => 40);
  const fused = useSyncExternalStore(clock.subscribe, fusedSnap, () => true);
  useFrame(() => {
    const t = clock.get().t;
    const { approach, fuse } = fuseAt(t);
    const { mix } = mixAt(t);
    const { geo } = points();
    const pos = geo.attributes.position as THREE.BufferAttribute;
    let k = 0;
    PAIRS.forEach((pair, p) => {
      // at 4 °C the proteins hardly move
      const m = pair.warm ? mix : mix * 0.05;
      ([-1, 1] as const).forEach((side, c) => {
        const ctr = centreOf(pair.c, side, approach, fuse, new THREE.Vector3());
        CELL_DOTS[p][c].forEach((d) => {
          if (fuse < 1) {
            // on its own sphere, then on its half of the hybrid
            V.copy(d.u).multiplyScalar(R).add(ctr);
            const h = new THREE.Vector3(d.half.x * HA, d.half.y * HB, d.half.z * HB).add(new THREE.Vector3(...pair.c));
            V.lerp(h, fuse);
          } else {
            V.copy(d.half).lerp(d.mixed, m).normalize();
            V.set(V.x * HA + pair.c[0], V.y * HB + pair.c[1], V.z * HB + pair.c[2]);
          }
          pos.setXYZ(k++, V.x, V.y, V.z);
        });
      });
    });
    pos.needsUpdate = true;
  });
  return (
    <group>
      {PAIRS.map((pair, p) => (
        <group key={p}>
          <Pick id="hybrid">
            <Rim p={p} side={-1} />
            <Rim p={p} side={1} />
          </Pick>
          <Pick id="mousecell">
            <Nucleus p={p} side={-1} />
          </Pick>
          <Pick id="humancell">
            <Nucleus p={p} side={1} />
          </Pick>
          <Pick id="sendai">
            <Viruses p={p} />
          </Pick>
          {fused && <Word at={[pair.c[0], -HB - 3.2, 0]} text={tx(pair.warm ? W.warm : W.cold, lang)} color={pair.warm ? "#ff9f0a" : "#64d2ff"} h={2} />}
        </group>
      ))}
      <Pick id="labelled">
        <points geometry={points().geo} material={points().mat} frustumCulled={false} />
      </Pick>
      {fused && <Word at={[0, HB + 5, 0]} text={`${minutes} ${tx(W.min, lang)}`} color="#f2f2f7" h={1.7} />}
      <Label id="mousecell" at={[PAIRS[0].c[0] - GAP / 2 - 3, R, 0]} visible={!fused} />
      <Label id="humancell" at={[PAIRS[0].c[0] + GAP / 2 + 3, R, 0]} visible={!fused} />
      <Label id="sendai" at={[PAIRS[1].c[0], 5.4, 1.5]} visible={!fused} />
      <Label id="hybrid" at={[PAIRS[0].c[0], HB, 0]} visible={fused} />
      <Label id="labelled" at={[PAIRS[1].c[0] + HA, 0, 0]} visible={fused} />
    </group>
  );
}

// ── the molecules: proteins drifting among the lipids ──
const MX = 15;
const MZ = 5.4;
const SPACE = 0.86;
const ROWZ = 0.745;
interface Lip {
  x: number;
  z: number;
  s: 1 | -1;
  v: 0 | 1 | 2;
  turn: number;
}
const MOL_LIPIDS: Lip[] = (() => {
  const out: Lip[] = [];
  let k = 0;
  for (const s of [1, -1] as const)
    for (let j = 0; j * ROWZ <= 2 * MZ; j++)
      for (let i = 0; ; i++) {
        const x = -MX + (i + (j % 2 ? 0.5 : 0)) * SPACE;
        if (x > MX) break;
        out.push({ x, z: -MZ + j * ROWZ, s, v: (k % 3) as 0 | 1 | 2, turn: k * 1.7 });
        k++;
      }
  return out;
})();
const BY_V = [0, 1, 2].map((v) => MOL_LIPIDS.filter((l) => l.v === v).length);
const BENT = [0, -1, 1] as const;
/** the proteins: mouse (green marker) from the left half, human (red) from the right; each ends somewhere on the whole strip */
const PROTEINS = (() => {
  const r = rng(808);
  return Array.from({ length: 12 }, (_, i) => {
    const mouse = i < 6;
    const start = new THREE.Vector2((mouse ? -1 : 1) * (2.5 + r() * (MX - 5)), (r() - 0.5) * (2 * MZ - 3));
    const end = new THREE.Vector2((r() - 0.5) * (2 * MX - 4), (r() - 0.5) * (2 * MZ - 3));
    return { mouse, start, end, ph: r() * 6 };
  });
})();
const P_R = 1.5;
const mol = { heads: null as THREE.InstancedMesh | null, tails: [null, null, null] as (THREE.InstancedMesh | null)[] };
const at2 = (i: number, t: number, d: number, out: THREE.Vector2) => {
  const p = PROTEINS[i];
  out.lerpVectors(p.start, p.end, d);
  return out.set(out.x + 0.35 * Math.sin(t * 0.7 + p.ph), out.y + 0.3 * Math.cos(t * 0.6 + p.ph));
};
const FLIP = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI);
const M4 = new THREE.Matrix4();
const Q = new THREE.Quaternion();
const E = new THREE.Euler();
const S3 = new THREE.Vector3();
const P3 = new THREE.Vector3();
const C2 = Array.from({ length: PROTEINS.length }, () => new THREE.Vector2());

function MolBilayer() {
  const mats = useMemo(() => {
    const head = new THREE.MeshPhysicalMaterial({ color: A.HEAD_COLORS[1], roughness: 0.28, clearcoat: 0.9, emissive: new THREE.Color("#300409") });
    const tail = new THREE.MeshStandardMaterial({ color: A.TAIL_COLOR, roughness: 0.4, emissive: new THREE.Color(A.TAIL_COLOR).multiplyScalar(0.25) });
    return { head, tail };
  }, []);
  useFrame(() => {
    const h = mol.heads;
    if (!h || mol.tails.some((m) => !m)) return;
    const t = clock.get().t;
    const d = driftAt(t);
    PROTEINS.forEach((_, i) => at2(i, t, d, C2[i]));
    const n = [0, 0, 0];
    MOL_LIPIDS.forEach((l, i) => {
      let x = l.x + 0.05 * Math.sin(t + l.turn);
      let z = l.z + 0.05 * Math.cos(t * 0.9 + l.turn);
      // pushed aside by a protein passing through
      for (const c of C2) {
        const dx = x - c.x;
        const dz = z - c.y;
        const dd = Math.hypot(dx, dz);
        if (dd < P_R && dd > 1e-4) {
          x = c.x + (dx / dd) * P_R;
          z = c.y + (dz / dd) * P_R;
        }
      }
      E.set(0.07 * Math.sin(t * 0.8 + l.turn), l.turn, 0.07 * Math.cos(t * 0.7 + l.turn));
      Q.setFromEuler(E);
      if (l.s < 0) Q.premultiply(FLIP);
      P3.set(x, l.s * A.HEAD_Y, z);
      h.setMatrixAt(i, M4.compose(P3, Q, S3.setScalar(A.HEAD_R)));
      mol.tails[l.v]!.setMatrixAt(n[l.v]++, M4.compose(P3, Q, S3.setScalar(1)));
    });
    h.instanceMatrix.needsUpdate = true;
    for (const m of mol.tails) m!.instanceMatrix.needsUpdate = true;
  });
  return (
    <Pick id="bilayer">
      <instancedMesh ref={(m) => void (mol.heads = m)} args={[A.headGeometry(), mats.head, MOL_LIPIDS.length]} frustumCulled={false} />
      {BENT.map((b, v) => (
        <instancedMesh key={v} ref={(m) => void (mol.tails[v] = m)} args={[A.tailGeometry(b), mats.tail, BY_V[v]]} frustumCulled={false} />
      ))}
    </Pick>
  );
}

/** a labelled protein: across the bilayer, its marker glowing on top */
function Drifter({ i }: { i: number }) {
  const g = useRef<THREE.Group>(null);
  const p = PROTEINS[i];
  const color = p.mouse ? MOUSE_GREEN : HUMAN_RED;
  const halo = useMemo(() => new THREE.SpriteMaterial({ map: dotTexture(), color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), [color]);
  const v2 = useMemo(() => new THREE.Vector2(), []);
  useFrame(() => {
    const o = g.current;
    if (!o) return;
    const t = clock.get().t;
    const c = at2(i, t, driftAt(t), v2.clone());
    o.position.set(c.x, 0, c.y);
  });
  return (
    <group ref={g}>
      <group scale={[0.72, 0.85, 0.72]}>
        <IntegralProtein />
      </group>
      <mesh position={[0, 3.9, 0]} scale={0.5} geometry={BALL}>
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.2} />
      </mesh>
      <sprite position={[0, 3.9, 0]} material={halo} scale={[2.6, 2.6, 1]} />
      {i === 0 && <Label id="mouseprotein" at={[0, 4.5, 0]} />}
      {i === 6 && <Label id="humanprotein" at={[0, 4.5, 0]} />}
    </group>
  );
}

export function FusionMolScene() {
  return (
    <group>
      <pointLight position={[-8, 16, 18]} intensity={260} color="#fff0e4" />
      <MolBilayer />
      <Pick id="mouseprotein">
        {PROTEINS.map((p, i) => (p.mouse ? <Drifter key={i} i={i} /> : null))}
      </Pick>
      <Pick id="humanprotein">
        {PROTEINS.map((p, i) => (!p.mouse ? <Drifter key={i} i={i} /> : null))}
      </Pick>
    </group>
  );
}
