"use client";
// The humoral response — the immune complex (units: nm): tetanus toxin molecules (three domains each) float free; the
// antibodies come one by one, each binding two toxin molecules with its two arms, and they lock into a network round a
// central toxin: the immune complex. Bound, the toxin can no longer act (neutralised). Then (units: µm) a macrophage
// engulfs the complex and digests it.

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, useSyncExternalStore } from "react";
import * as THREE from "three";
import { clock } from "../../core/clock";
import type { Tx, Vec3 } from "../../core/lesson";
import { rng } from "../../core/math";
import { tx, useLang } from "../../i18n";
import { textMaterial } from "../../view3d/inst";
import { Label } from "../../view3d/Label";
import { blobGeometry } from "../../view3d/geometry";
import { Pick } from "../../view3d/Pick";
import { BEADS, CH_COLOR } from "../immunity/antibody";
import { Macrophage } from "../immunity/cells";
import { glowMaterial } from "../../view3d/materials";
import { ANTIGEN_COLOR } from "./ouch";
import { bindAt, complexWord, engulfAt, engulfDone, neutralAt } from "./timing";

export const TOXIN_COLOR = ANTIGEN_COLOR.toxin;

function Word({ at, text, color, h }: { at: Vec3; text: string; color: string; h: number }) {
  const m = useMemo(() => textMaterial(text, color, 56), [text, color]);
  return <sprite position={at} material={m} scale={[h * (m.userData.aspect as number), h, 1]} renderOrder={6} />;
}

// ── the network: a toxin in the centre, six round it; antibodies on the spokes and on every other side ──
const TOX_R = 3.3;
/** a toxin molecule is about as big as an antibody (both about 150 kDa) */
const TOX_K = 2.1;
/** the antibody's arm tips are 11.9 nm apart: a side of the network is that and a toxin on each end */
const SIDE = 11.9 + 2 * TOX_R;
const NODES: Vec3[] = [[0, 0, 0], ...Array.from({ length: 6 }, (_, k): Vec3 => [Math.cos((k * Math.PI) / 3) * SIDE, Math.sin((k * Math.PI) / 3) * SIDE, 0])];
const EDGES: [number, number][] = [
  [0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [0, 6],
  [1, 2], [3, 4], [5, 6],
];
/** where each toxin floats before it is caught */
const FREE: Vec3[] = (() => {
  const r = rng(52);
  return NODES.map((p) => [p[0] * 1.35 + (r() - 0.5) * 8, p[1] * 1.35 + (r() - 0.5) * 8, (r() - 0.5) * 10] as Vec3);
})();
/** when each toxin is caught: by the first antibody that binds it */
const CAUGHT = NODES.map((_, n) => EDGES.findIndex(([a, b]) => a === n || b === n));

/** an antibody's pose on an edge: its arm tips on the two toxins, its stem out of the network's plane */
const POSES = EDGES.map(([a, b], i) => {
  const A = new THREE.Vector3(...NODES[a]);
  const B = new THREE.Vector3(...NODES[b]);
  const u = B.clone().sub(A).normalize();
  const side = new THREE.Vector3().crossVectors(u, new THREE.Vector3(0, 0, 1)).normalize();
  const phi = (i % 2 ? 1 : -1) * 1.05;
  // the stem's way (local −y): out of the plane, a little to one side
  const down = side.clone().multiplyScalar(Math.cos(phi)).add(new THREE.Vector3(0, 0, Math.sin(phi))).normalize();
  const up = down.clone().negate();
  const m = new THREE.Matrix4().makeBasis(u, up, new THREE.Vector3().crossVectors(u, up));
  const q = new THREE.Quaternion().setFromRotationMatrix(m);
  const mid = A.clone().add(B).multiplyScalar(0.5);
  const origin = mid.clone().addScaledVector(up, -6.11);
  return { q, origin, from: origin.clone().addScaledVector(down, 26).add(new THREE.Vector3((i % 3) - 1, 0, 0).multiplyScalar(6)) };
});

const ANTIBODY_BALL = new THREE.IcosahedronGeometry(1, 0);
// the toxin's colour and the antibodies' beads, changed every frame or set once: made outside React
let parts: { toxin: THREE.MeshStandardMaterial; bead: THREE.MeshStandardMaterial } | null = null;
function materials() {
  if (parts) return parts;
  const bead = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.5, emissive: new THREE.Color(0.08, 0.08, 0.08) });
  bead.userData.instanced = true;
  parts = { toxin: new THREE.MeshStandardMaterial({ color: TOXIN_COLOR, roughness: 0.4, emissive: TOXIN_COLOR, emissiveIntensity: 0.6 }), bead };
  return parts;
}

/** an antibody (the IgG of Å, drawn at 1/10 in nm, arms up) */
export function AntibodyBeads() {
  return (
    <instancedMesh
      ref={(m) => {
        if (!m || m.userData.done) return;
        const M = new THREE.Matrix4();
        const c = new THREE.Color();
        BEADS.forEach((b, i) => {
          m.setMatrixAt(i, M.makeScale(b.r * 1.15, b.r * 1.15, b.r * 1.15).setPosition(b.p));
          m.setColorAt(i, c.set(b.color));
        });
        m.instanceMatrix.needsUpdate = true;
        m.userData.done = true;
      }}
      args={[ANTIBODY_BALL, materials().bead, BEADS.length]}
    />
  );
}

/** a tetanus toxin molecule: three domains in a bent row */
export function ToxinMolecule() {
  const geos = useMemo(() => [blobGeometry(1.25, 0.18, 61, 3), blobGeometry(1.05, 0.16, 62, 3), blobGeometry(0.95, 0.15, 63, 3)], []);
  const at: Vec3[] = [
    [0, 0, 0],
    [1.5, 0.9, 0.3],
    [-1.4, 0.8, -0.2],
  ];
  return (
    <>
      {geos.map((g, i) => (
        <mesh key={i} geometry={g} position={at[i]} material={materials().toxin} />
      ))}
    </>
  );
}

const P = new THREE.Vector3();
const Q = new THREE.Quaternion();
const SPIN = new THREE.Quaternion();
function Bound({ i }: { i: number }) {
  const g = useRef<THREE.Group>(null);
  const pose = POSES[i];
  useFrame(() => {
    const o = g.current;
    if (!o) return;
    const t = clock.get().t;
    const k = bindAt(i, t);
    const e = 1 - (1 - k) * (1 - k);
    o.visible = k > 0.001;
    P.lerpVectors(pose.from, pose.origin, e);
    o.position.copy(P);
    SPIN.setFromAxisAngle(new THREE.Vector3(0, 1, 0), (1 - e) * 2.2);
    Q.copy(pose.q).multiply(SPIN);
    o.quaternion.copy(Q);
  });
  return (
    <group ref={g} visible={false}>
      <group scale={0.1}>
        <AntibodyBeads />
      </group>
      {i === 0 && <Label id="antibody" at={[0, -3, 0]} />}
    </group>
  );
}

function Toxin({ n }: { n: number }) {
  const g = useRef<THREE.Group>(null);
  useFrame(() => {
    const o = g.current;
    if (!o) return;
    const t = clock.get().t;
    const k = bindAt(CAUGHT[n], t);
    const free = FREE[n];
    const at = NODES[n];
    // free: drifting and turning; caught: pulled to its place in the network
    o.position.set(free[0] + (at[0] - free[0]) * k + Math.sin(t * 0.8 + n) * (1 - k), free[1] + (at[1] - free[1]) * k + Math.cos(t * 0.7 + n) * (1 - k), free[2] + (at[2] - free[2]) * k);
    o.rotation.set(t * 0.5 * (1 - k) + n, t * 0.4 * (1 - k) + n * 2, 0);
  });
  return (
    <group ref={g}>
      <group scale={TOX_K}>
        <ToxinMolecule />
      </group>
      {n === 1 && <Label id="toxinmol" at={[0, 3.6, 0]} />}
    </group>
  );
}

const W: Record<string, Tx> = {
  free: { en: "Tetanus toxin molecules, free and active", fr: "Molécules de toxine tétanique, libres et actives", ar: "جزيئات الذيفان الكزازي حرة ونشطة" },
  bind: { en: "Each antibody binds two toxin molecules: a network forms", fr: "Chaque anticorps fixe deux molécules de toxine : un réseau se forme", ar: "يثبت كل جسم مضاد جزيئتين من الذيفان: تتشكل شبكة" },
  done: { en: "The immune complex (antigen–antibody): the toxin neutralised", fr: "Le complexe immun (antigène–anticorps) : la toxine neutralisée", ar: "المعقد المناعي (مولد ضد – جسم مضاد): الذيفان مبطل المفعول" },
};
const wordSnap = () => complexWord(clock.get().t);
const DULL = new THREE.Color("#7a5a64");
const ACTIVE = new THREE.Color(TOXIN_COLOR);

export function ComplexScene() {
  const lang = useLang();
  const word = useSyncExternalStore(clock.subscribe, wordSnap, () => 2);
  const g = useRef<THREE.Group>(null);
  useFrame(() => {
    const t = clock.get().t;
    // bound, the toxin dims (it can no longer act)
    const nt = neutralAt(t);
    const m = materials().toxin;
    m.color.copy(ACTIVE).lerp(DULL, nt * 0.6);
    m.emissiveIntensity = 0.6 - 0.45 * nt + 0.15 * (1 - nt) * Math.sin(t * 5);
    if (g.current) g.current.rotation.set(-0.35 + 0.08 * Math.sin(t * 0.2), Math.sin(t * 0.15) * 0.4, 0);
  });
  return (
    <group>
      <group ref={g}>
        <Pick id="toxinmol">
          {NODES.map((_, n) => (
            <Toxin key={n} n={n} />
          ))}
        </Pick>
        <Pick id="antibody">
          {EDGES.map((_, i) => (
            <Bound key={i} i={i} />
          ))}
        </Pick>
      </group>
      <Word at={[0, -33, 0]} text={tx(word === 0 ? W.free : word === 1 ? W.bind : W.done, lang)} color={word === 2 ? "#ffd60a" : "#e5e5ea"} h={2.2} />
      {word === 2 && <Label id="immunecomplex" at={[SIDE * 0.9, SIDE * 0.9, 0]} />}
    </group>
  );
}

// ── a macrophage removes the complex (µm) ──
const MACRO: Vec3 = [5, 0, 0];
/** each clump: where it comes from, where it touches the macrophage, where it ends inside (its vacuole) */
const CLUMPS = [
  { from: [-24, 8, 0] as Vec3, touch: [-4.6, 4.2, 2] as Vec3, inside: [2.4, 2.4, 1.5] as Vec3 },
  { from: [-25, -6, 2] as Vec3, touch: [-4.4, -3.4, 2] as Vec3, inside: [2.8, -2.2, 1.5] as Vec3 },
  { from: [-14, 15, -2] as Vec3, touch: [0.2, 8.8, 1] as Vec3, inside: [5.2, 4.2, 1.5] as Vec3 },
];
/** a clump of immune complex: toxins (pink) and antibodies (blue) packed together */
const CLUMP_BALLS = (() => {
  const r = rng(91);
  return Array.from({ length: 22 }, (_, i) => {
    const d = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize().multiplyScalar(0.4 + r() * 1.1);
    return { p: [d.x, d.y, d.z] as Vec3, s: 0.32 + r() * 0.22, toxin: i % 2 === 0 };
  });
})();
const LYSO = (() => {
  const r = rng(93);
  return CLUMPS.map(() => Array.from({ length: 6 }, () => new THREE.Vector3((r() - 0.5) * 9, (r() - 0.5) * 8, (r() - 0.5) * 4)));
})();
const CL = new THREE.Vector3();
const CA = new THREE.Vector3();
const CB = new THREE.Vector3();

function Clump({ i }: { i: number }) {
  const g = useRef<THREE.Group>(null);
  const balls = useRef<THREE.Group>(null);
  const cup = useRef<THREE.Mesh>(null);
  const lyso = useRef<THREE.Group>(null);
  const cupMat = useMemo(() => glowMaterial({ color: "#ffc48a", power: 1.6, strength: 1.0, base: 0.08 }), []);
  const c = CLUMPS[i];
  const whole = useSyncExternalStore(clock.subscribe, () => engulfAt(i, clock.get().t).digest < 0.6, () => false);
  useFrame(() => {
    const o = g.current;
    if (!o) return;
    const t = clock.get().t;
    const e = engulfAt(i, t);
    // to the macrophage, then pulled in
    CA.set(...c.from).lerp(CB.set(...c.touch), e.come);
    CL.copy(CA).lerp(CB.set(...c.inside), e.take);
    o.position.set(CL.x + MACRO[0] - 5, CL.y, CL.z);
    o.rotation.set(t * 0.3 + i, t * 0.4, 0);
    if (balls.current) {
      balls.current.visible = e.digest < 0.98;
      balls.current.scale.setScalar(Math.max(1e-3, (1 - 0.25 * e.take) * (1 - 0.9 * e.digest)));
    }
    if (cup.current) {
      cup.current.visible = e.wrap > 0.01 && e.digest < 0.98;
      cup.current.scale.setScalar(2.2 * (0.6 + 0.4 * e.wrap) * (1 - 0.3 * e.take) * (1 - 0.6 * e.digest));
    }
    // the lysosomes come to the vacuole and fuse with it
    const l = lyso.current;
    if (l) {
      l.visible = e.take > 0.6 && e.digest < 0.98;
      l.children.forEach((m, k) => {
        const from = LYSO[i][k];
        const reach = Math.min(1, e.digest * 1.6);
        m.position.set(from.x * (1 - reach) * 0.4, from.y * (1 - reach) * 0.4, from.z * (1 - reach) * 0.4).multiplyScalar(1).add(new THREE.Vector3(0, 0, 0));
        m.position.addScaledVector(new THREE.Vector3(Math.cos(k * 1.1), Math.sin(k * 1.1), 0.3), 1.8 * (1 - reach) + 1.1 * reach);
        m.scale.setScalar(0.42 * (1 - 0.6 * e.digest));
      });
    }
  });
  return (
    <group ref={g}>
      <group ref={balls}>
        {CLUMP_BALLS.map((b, k) => (
          <mesh key={k} position={b.p} scale={b.s}>
            <icosahedronGeometry args={[1, 1]} />
            <meshStandardMaterial color={b.toxin ? TOXIN_COLOR : CH_COLOR} emissive={b.toxin ? TOXIN_COLOR : CH_COLOR} emissiveIntensity={0.4} roughness={0.4} />
          </mesh>
        ))}
      </group>
      <mesh ref={cup} material={cupMat} visible={false}>
        <sphereGeometry args={[1, 28, 18]} />
      </mesh>
      <group ref={lyso} visible={false}>
        {LYSO[i].map((_, k) => (
          <mesh key={k}>
            <sphereGeometry args={[1, 14, 10]} />
            <meshStandardMaterial color="#ffb340" emissive="#ffb340" emissiveIntensity={0.6} />
          </mesh>
        ))}
      </group>
      {i === 0 && <Label id="immunecomplex" at={[0, 1.8, 0]} visible={whole} />}
    </group>
  );
}

const E_W: Record<string, Tx> = {
  come: { en: "The immune complexes are engulfed by a macrophage (phagocytosis)", fr: "Les complexes immuns sont phagocytés par un macrophage", ar: "تُبلعم المعقدات المناعية بواسطة بلعمية كبيرة" },
  done: { en: "Digested by its lysosomes: the antigen is eliminated", fr: "Digérés par ses lysosomes : l'antigène est éliminé", ar: "تُهضم بواسطة جسيماتها الحالة: يُقضى على مولد الضد" },
};
const doneSnap = () => engulfDone(clock.get().t);

export function ComplexCellScene() {
  const lang = useLang();
  const done = useSyncExternalStore(clock.subscribe, doneSnap, () => true);
  return (
    <group>
      <Macrophage at={MACRO} pick="macrophage" />
      <Pick id="immunecomplex">
        {CLUMPS.map((_, i) => (
          <Clump key={i} i={i} />
        ))}
      </Pick>
      <Word at={[0, -15.5, 2]} text={tx(done ? E_W.done : E_W.come, lang)} color={done ? "#ffd60a" : "#e5e5ea"} h={1.4} />
      <Label id="macrophage" at={[MACRO[0] + 3, 10.5, 0]} />
    </group>
  );
}
