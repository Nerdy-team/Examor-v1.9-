"use client";
// Self and non-self — the plasma membrane, the fluid mosaic model (units: nm; after the textbooks' model). Two layers of
// phospholipids: the round heads (hydrophilic) on the two faces, the two tails of each (hydrophobic) toward the middle;
// cholesterol between the tails. Proteins in it: integral ones across the whole bilayer (one a channel, with a pore),
// peripheral ones on the inner face; sugar chains only on the outer face (on a glycoprotein, on an integral protein,
// on a glycolipid): the two faces are not the same. Under it, the cytoskeleton's filaments. Everything moves a little:
// the membrane is fluid. In the lesson the parts come in one after the other.

import { useFrame } from "@react-three/fiber";
import { type ReactNode, useMemo, useRef, useSyncExternalStore } from "react";
import * as THREE from "three";
import { clock } from "../../core/clock";
import type { Tx, Vec3 } from "../../core/lesson";
import { clamp } from "../../core/math";
import { tx, useLang } from "../../i18n";
import { textMaterial } from "../../view3d/inst";
import { Label } from "../../view3d/Label";
import { glowMaterial } from "../../view3d/materials";
import { Pick } from "../../view3d/Pick";
import * as A from "./membraneArt";
import { MEMBRANE_PARTS, type MembranePart, partAt } from "./timing";

const M4 = new THREE.Matrix4();
const P = new THREE.Vector3();
const Q = new THREE.Quaternion();
const S = new THREE.Vector3();
const E = new THREE.Euler();
const FLIP = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI);
const COL = new THREE.Color();

/** glossy, glowing a little in its own colour */
export function gloss(color: string, o: { rough?: number; glow?: number; clear?: number; opacity?: number } = {}) {
  const c = new THREE.Color(color);
  const op = o.opacity ?? 1;
  return new THREE.MeshPhysicalMaterial({
    color: c,
    roughness: o.rough ?? 0.3,
    clearcoat: o.clear ?? 0.7,
    clearcoatRoughness: 0.2,
    emissive: c.clone().multiplyScalar(o.glow ?? 0.18),
    transparent: op < 1,
    opacity: op,
  });
}

// ── the bilayer: every phospholipid moving a little on its own ──
const BY_V = [0, 1, 2].map((v) => A.LIPIDS.filter((l) => l.v === v).length);
const BENT = [0, -1, 1] as const;
/** how far in from the cut edges the dark core starts (the tails of the rows before it are seen) */
const CORE_IN = 2.2;
/** the instanced meshes (one scene at a time) */
const live = { core: null as THREE.Mesh | null, heads: null as THREE.InstancedMesh | null, tails: [null, null, null] as (THREE.InstancedMesh | null)[], chol: null as THREE.InstancedMesh | null };

function Bilayer() {
  const mats = useMemo(() => {
    const head = new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.26, clearcoat: 0.9, clearcoatRoughness: 0.16, emissive: new THREE.Color("#300409") });
    // its instances carry their colours: lit by scaling them (see Pick's highlight)
    head.userData.instanced = true;
    const tail = new THREE.MeshStandardMaterial({ color: A.TAIL_COLOR, roughness: 0.4, emissive: new THREE.Color(A.TAIL_COLOR).multiplyScalar(0.22) });
    const core = new THREE.MeshStandardMaterial({ color: "#1c0f04", roughness: 0.9 });
    return { head, tail, core };
  }, []);
  useFrame(() => {
    const t = clock.get().t;
    const hm = live.heads;
    const tails = live.tails;
    if (!hm || !tails[0] || !tails[1] || !tails[2]) return;
    const k = partAt("bilayer", t);
    const front = A.X0 - 3 + (A.X1 - A.X0 + 6) * k;
    // the dark core (between the tails, behind the cut edges) follows the lipids coming in
    const core = live.core;
    if (core) {
      const a = A.X0 + CORE_IN;
      const w = clamp((front - 1.5 - a) / (A.X1 - A.X0 - 2 * CORE_IN));
      core.visible = w > 0.001;
      core.scale.x = Math.max(1e-3, w);
      core.position.x = a + ((A.X1 - A.X0 - 2 * CORE_IN) * w) / 2;
    }
    const n = [0, 0, 0];
    for (let i = 0; i < A.LIPIDS.length; i++) {
      const l = A.LIPIDS[i];
      const g = k >= 1 ? 1 : clamp((front - l.x) / 2.5);
      const w = t * 0.9 + l.ph;
      P.set(l.x + 0.05 * Math.sin(w), l.s * (A.HEAD_Y + 0.045 * Math.sin(w * 1.37 + 1) + (1 - g) * 2.2), l.z + 0.05 * Math.cos(w * 0.81));
      E.set(0.08 * Math.sin(w * 0.7), l.turn, 0.08 * Math.cos(w * 0.93));
      Q.setFromEuler(E);
      if (l.s < 0) Q.premultiply(FLIP);
      hm.setMatrixAt(i, M4.compose(P, Q, S.setScalar(A.HEAD_R * g)));
      tails[l.v]!.setMatrixAt(n[l.v]++, M4.compose(P, Q, S.setScalar(g)));
    }
    hm.instanceMatrix.needsUpdate = true;
    for (const m of tails) m!.instanceMatrix.needsUpdate = true;
  });
  return (
    <Pick id="bilayer">
      <mesh ref={(m) => void (live.core = m)} position={[(A.X0 + A.X1) / 2, 0, (A.Z0 + A.Z1) / 2]} material={mats.core}>
        <boxGeometry args={[A.X1 - A.X0 - 2 * CORE_IN, 3.5, A.Z1 - A.Z0 - 2 * CORE_IN]} />
      </mesh>
      <instancedMesh
        ref={(m) => {
          live.heads = m;
          if (m && !m.instanceColor) A.LIPIDS.forEach((l, i) => m.setColorAt(i, COL.set(l.color)));
        }}
        args={[A.headGeometry(), mats.head, A.LIPIDS.length]}
        frustumCulled={false}
      />
      {BENT.map((b, v) => (
        <instancedMesh key={v} ref={(m) => void (live.tails[v] = m)} args={[A.tailGeometry(b), mats.tail, BY_V[v]]} frustumCulled={false} />
      ))}
    </Pick>
  );
}

function Cholesterol() {
  const mat = useMemo(() => gloss(A.CHOL_COLOR, { rough: 0.35, glow: 0.3, clear: 0.5 }), []);
  useFrame(() => {
    const m = live.chol;
    if (!m) return;
    const t = clock.get().t;
    const k = partAt("cholesterol", t);
    A.CHOLESTEROL.forEach((c, i) => {
      const w = t * 0.8 + c.turn * 3;
      const g = clamp(k * 1.6 - (i / A.CHOLESTEROL.length) * 0.6);
      E.set(c.tilt + 0.06 * Math.sin(w), c.turn, 0.06 * Math.cos(w * 1.2));
      Q.setFromEuler(E);
      if (c.p[1] < 0) Q.premultiply(FLIP);
      P.set(c.p[0] + 0.05 * Math.sin(w * 0.9), c.p[1], c.p[2] + 0.05 * Math.cos(w));
      m.setMatrixAt(i, M4.compose(P, Q, S.setScalar(g)));
    });
    m.instanceMatrix.needsUpdate = true;
  });
  return (
    <Pick id="cholesterol">
      <instancedMesh ref={(m) => void (live.chol = m)} args={[A.cholesterolGeometry(), mat, A.CHOLESTEROL.length]} frustumCulled={false} />
    </Pick>
  );
}

/** a part coming in: it grows (a little past its size, then back), and drifts slowly in the fluid membrane */
function Grow({ part, at, drift = 0.08, children }: { part: MembranePart; at: Vec3; drift?: number; children: ReactNode }) {
  const g = useRef<THREE.Group>(null);
  useFrame(() => {
    const o = g.current;
    if (!o) return;
    const t = clock.get().t;
    const k = partAt(part, t);
    o.visible = k > 0.001;
    o.scale.setScalar(Math.max(1e-4, k * (1 + 0.14 * Math.sin(Math.PI * k))));
    o.position.set(at[0] + drift * Math.sin(t * 0.4 + at[0]), at[1], at[2] + drift * Math.cos(t * 0.33 + at[2]));
  });
  return (
    <group ref={g} position={at}>
      {children}
    </group>
  );
}

/** a sugar chain: beads growing out one after the other from its base, swaying a little */
function Chain({ base, spec, color, part, delay = 0, cut }: { base: Vec3; spec: A.Branch; color: string; part: MembranePart; delay?: number; cut?: () => number }) {
  const m = useRef<THREE.InstancedMesh>(null);
  const g = useRef<THREE.Group>(null);
  const list = useMemo(() => A.beads([0, 0, 0], spec), [spec]);
  const mat = useMemo(() => gloss(color, { rough: 0.22, glow: 0.24, clear: 0.9 }), [color]);
  useFrame(() => {
    const mesh = m.current;
    const grp = g.current;
    if (!mesh || !grp) return;
    const t = clock.get().t;
    const top = list[list.length - 1].g;
    const shown = partAt(part, t - delay) * (top + 0.999);
    // cut off (an enzyme): the chain lets go of its base and floats away, turning
    const c = cut ? cut() : 0;
    grp.visible = c < 0.999;
    grp.position.set(base[0] + 2.2 * c * Math.sin(base[0]), base[1] + 14 * c * c, base[2] + 2.5 * c);
    grp.rotation.set(0.05 * Math.sin(t * 0.6 + base[0]) + 1.4 * c, 0.8 * c, 0.06 * Math.cos(t * 0.5 + base[2]) + 1.1 * c);
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      const s = clamp(shown - b.g + 1) * (1 - 0.45 * c);
      mesh.setMatrixAt(i, M4.compose(P.set(b.p[0], b.p[1], b.p[2]), Q.identity(), S.setScalar(A.BEAD_R * s)));
    }
    mesh.instanceMatrix.needsUpdate = true;
  });
  return (
    <group ref={g} position={base}>
      <instancedMesh ref={m} args={[A.headGeometry(), mat, list.length]} frustumCulled={false} />
    </group>
  );
}

/** an integral protein: a glossy blue capsule across the bilayer, with a glowing edge */
export function IntegralProtein() {
  const mat = useMemo(() => gloss(A.INTEGRAL_COLOR, { rough: 0.2, glow: 0.26, clear: 1, opacity: 0.8 }), []);
  const rim = useMemo(() => glowMaterial({ color: "#8fd0ff", power: 2.4, strength: 0.7, base: 0.02 }), []);
  const inner = useMemo(() => glowMaterial({ color: "#5fb4ff", power: 1.2, strength: 0.55, base: 0.12 }), []);
  return (
    <>
      <mesh geometry={A.integralGeometry()} material={inner} scale={[0.62, 0.9, 0.62]} />
      <mesh geometry={A.integralGeometry()} material={mat} />
      <mesh geometry={A.integralGeometry()} material={rim} scale={1.03} />
    </>
  );
}

/** a channel protein: two ribbed green halves round a pore */
export function ChannelProtein() {
  const mat = useMemo(() => gloss(A.CHANNEL_COLOR, { rough: 0.26, glow: 0.22, clear: 0.9 }), []);
  const pore = useMemo(() => new THREE.MeshStandardMaterial({ color: "#04210c", roughness: 0.8, emissive: new THREE.Color("#0b3d18") }), []);
  return (
    <>
      <mesh geometry={A.channelHalfGeometry()} material={mat} position={[-0.62, 0, 0]} rotation={[0, 0, 0.03]} />
      <mesh geometry={A.channelHalfGeometry()} material={mat} position={[0.62, 0, 0]} rotation={[0, Math.PI, 0.03]} />
      <mesh material={pore}>
        <cylinderGeometry args={[0.22, 0.22, 7.3, 20, 1, true]} />
      </mesh>
    </>
  );
}

/** a crumpled globule */
export function Globule({ geometry, color, rough = 0.5 }: { geometry: THREE.BufferGeometry; color: string; rough?: number }) {
  const mat = useMemo(() => gloss(color, { rough, glow: 0.22, clear: 0.45 }), [color, rough]);
  return <mesh geometry={geometry} material={mat} />;
}

/** a glycolipid: an orange head, the two tails, its sugar chain above */
export function GlycolipidBody() {
  const head = useMemo(() => gloss(A.GLYCOLIPID_HEAD, { rough: 0.25, glow: 0.25, clear: 0.9 }), []);
  const tail = useMemo(() => new THREE.MeshStandardMaterial({ color: A.TAIL_COLOR, roughness: 0.4, emissive: new THREE.Color(A.TAIL_COLOR).multiplyScalar(0.3) }), []);
  return (
    <>
      <mesh geometry={A.headGeometry()} material={head} scale={[0.46, 0.56, 0.46]} position={[0, 0.06, 0]} />
      <mesh geometry={A.tailGeometry(0)} material={tail} />
    </>
  );
}

/** the cytoskeleton: filaments growing along their length */
function Cytoskeleton() {
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: A.CYTO_COLOR, roughness: 0.4, emissive: new THREE.Color("#6a1d08") }), []);
  const geos = useMemo(() => A.FILAMENTS.map((f, i) => A.filamentGeometry(`m${i}`, f.pts, f.r)), []);
  useFrame(() => {
    const k = partAt("cytoskeleton", clock.get().t);
    for (const g of geos) g.setDrawRange(0, k >= 1 ? Infinity : Math.floor((g.index!.count * k) / 3) * 3);
  });
  return (
    <Pick id="cytoskeleton">
      {geos.map((g, i) => (
        <mesh key={i} geometry={g} material={mat} />
      ))}
    </Pick>
  );
}

const W: Record<string, Tx> = {
  out: { en: "Outside the cell", fr: "Extérieur de la cellule", ar: "خارج الخلية" },
  in: { en: "Inside the cell (cytoplasm)", fr: "Intérieur de la cellule (cytoplasme)", ar: "داخل الخلية (الهيولى)" },
};

function Word({ at, text, color, h }: { at: Vec3; text: string; color: string; h: number }) {
  // over the filaments that cross it
  const m = useMemo(() => {
    const c = textMaterial(text, color, 56).clone();
    c.depthTest = false;
    return c;
  }, [text, color]);
  return <sprite position={at} material={m} scale={[h * (m.userData.aspect as number), h, 1]} renderOrder={6} />;
}

/** the top bead of a chain (where its name goes) */
const topOf = (base: Vec3, spec: A.Branch): Vec3 => A.beads(base, spec).reduce((a, b) => (b.p[1] > a[1] ? b.p : a), base);
const LONG_BASE: Vec3 = [A.SPOT.integralA[0] + 0.3, 3.7, A.SPOT.integralA[1] - 0.3];
const LONG_TOP = topOf(LONG_BASE, A.LONG_CHAIN);
const LIPID_TOP = topOf([A.SPOT.glycolipid[0], A.HEAD_Y + 0.5, A.SPOT.glycolipid[1]], A.LIPID_CHAIN);

const shownSnap = () => MEMBRANE_PARTS.filter((p) => partAt(p, clock.get().t) > 0.6).length;

const [GLX, GLZ] = A.SPOT.glycoprotein;
const [IAX, IAZ] = A.SPOT.integralA;
const [IBX, IBZ] = A.SPOT.integralB;
const [CHX, CHZ] = A.SPOT.channel;
const [LPX, LPZ] = A.SPOT.glycolipid;
const [PAX, PAZ] = A.SPOT.peripheralA;
const [PBX, PBZ] = A.SPOT.peripheralB;
const PERI_Y = -(A.HEAD_Y + A.HEAD_R + 0.9);

export function MembraneScene() {
  return <MembraneModel />;
}

/** the model; `labels`: its names and words (off when another scene uses it) */
/** the bases of the sugar chains (the long one, the short one, the glycoprotein's, the glycolipid's), in the scene */
export const CHAIN_BASES: Vec3[] = [
  [A.SPOT.integralA[0] + 0.3, 3.7, A.SPOT.integralA[1] - 0.3],
  [A.SPOT.integralB[0] - 0.2, 3.7, A.SPOT.integralB[1]],
  [A.SPOT.glycoprotein[0] + 0.05, A.HEAD_Y + 0.8 + 1.05, A.SPOT.glycoprotein[1]],
  [A.SPOT.glycolipid[0], A.HEAD_Y + 0.5, A.SPOT.glycolipid[1]],
];

/** the model; `labels`: its names and words (off when another scene uses it); `cut`: how far each sugar chain is cut off */
export function MembraneModel({ labels = true, cut }: { labels?: boolean; cut?: (chain: number) => number }) {
  const lang = useLang();
  const n = useSyncExternalStore(clock.subscribe, shownSnap, () => MEMBRANE_PARTS.length);
  const on = (p: MembranePart) => MEMBRANE_PARTS.indexOf(p) < n;
  return (
    <group>
      {/* glossy highlights on the heads, a cool light from under */}
      <pointLight position={[-8, 16, 18]} intensity={320} color="#fff0e4" />
      <pointLight position={[12, -14, 14]} intensity={160} color="#6f9dff" />
      <Bilayer />
      <Cholesterol />
      <Pick id="integral">
        <Grow part="integral" at={[IAX, 0, IAZ]}>
          <IntegralProtein />
        </Grow>
        <Grow part="integral" at={[IBX, 0, IBZ]}>
          <IntegralProtein />
        </Grow>
      </Pick>
      <Pick id="channel">
        <Grow part="channel" at={[CHX, -0.7, CHZ]} drift={0.05}>
          <ChannelProtein />
        </Grow>
      </Pick>
      <Pick id="peripheral">
        <Grow part="peripheral" at={[PAX, PERI_Y - 0.15, PAZ]}>
          <Globule geometry={A.peripheralGeometry()} color={A.PERIPHERAL_COLOR} />
        </Grow>
        <Grow part="peripheral" at={[PBX, PERI_Y + 0.25, PBZ]}>
          <Globule geometry={A.peripheralBGeometry()} color={A.PERIPHERAL_B_COLOR} rough={0.3} />
        </Grow>
      </Pick>
      <Pick id="glycoprotein">
        <Grow part="glycoprotein" at={[GLX, A.HEAD_Y + 0.8, GLZ]}>
          <Globule geometry={A.glycoGeometry()} color={A.GLYCO_COLOR} />
          <Chain base={[0.05, 1.05, 0]} spec={A.GLYCO_CHAIN} color={A.GLYCO_SUGAR_COLOR} part="glycoprotein" delay={0.5} cut={cut && (() => cut(2))} />
        </Grow>
      </Pick>
      <Pick id="sugarchain">
        <Chain base={LONG_BASE} spec={A.LONG_CHAIN} color={A.SUGAR_COLOR} part="sugarchain" cut={cut && (() => cut(0))} />
        <Chain base={[IBX - 0.2, 3.7, IBZ]} spec={A.SHORT_CHAIN} color="#7f8cff" part="sugarchain" delay={0.3} cut={cut && (() => cut(1))} />
      </Pick>
      <Pick id="glycolipid">
        <Grow part="glycolipid" at={[LPX, A.HEAD_Y, LPZ]} drift={0.05}>
          <GlycolipidBody />
          <Chain base={[0, 0.5, 0]} spec={A.LIPID_CHAIN} color={A.SUGAR_COLOR} part="glycolipid" delay={0.4} cut={cut && (() => cut(3))} />
        </Grow>
      </Pick>
      <Cytoskeleton />
      {labels && (
        <>
      <Word at={[16.5, 5.4, 3]} text={tx(W.out, lang)} color="#9fd0ff" h={0.8} />
      <Word at={[19, -11.2, 4]} text={tx(W.in, lang)} color="#ffb59a" h={0.8} />
      <Label id="bilayer" at={[-13.4, 2.8, A.Z1 - 0.1]} visible={on("bilayer")} />
      <Label id="cholesterol" at={A.CHOL_NAMED} visible={on("cholesterol")} />
      <Label id="integral" at={[IBX, 3.9, IBZ + 0.6]} visible={on("integral")} />
      <Label id="channel" at={[CHX, 2.9, CHZ + 0.8]} visible={on("channel")} />
      <Label id="peripheral" at={[PAX, PERI_Y, PAZ + 1.2]} visible={on("peripheral")} />
      <Label id="glycoprotein" at={[GLX + 1.2, A.HEAD_Y + 1.2, GLZ + 1]} visible={on("glycoprotein")} />
      <Label id="sugarchain" at={[LONG_TOP[0], LONG_TOP[1] + 0.3, LONG_TOP[2]]} visible={on("sugarchain")} />
      <Label id="glycolipid" at={[LIPID_TOP[0], LIPID_TOP[1] + 0.3, LIPID_TOP[2]]} visible={on("glycolipid")} />
      <Label id="cytoskeleton" at={[-3, -6.1, 6.4]} visible={on("cytoskeleton")} />
        </>
      )}
    </group>
  );
}
