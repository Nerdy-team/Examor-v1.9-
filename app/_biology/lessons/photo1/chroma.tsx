"use client";
// Photosynthesis, lesson 1 — the pigments separated by paper chromatography, on a lab bench (1 unit = 1 cm): green leaves
// ground in a mortar with sand and acetone, the green liquid filtered into a beaker (the crude extract), a drop put again
// and again on the starting line of a paper strip with a capillary tube, the strip hung in a closed tube over a little
// solvent (petroleum ether + acetone), the solvent climbing and carrying each pigment its own way, then the strip taken out:
// four bands — carotene, xanthophylls, chlorophyll a, chlorophyll b — under the solvent front.

import { useFrame } from "@react-three/fiber";
import { type ReactNode, useMemo, useRef, useSyncExternalStore } from "react";
import * as THREE from "three";
import { clock } from "../../core/clock";
import type { Vec3 } from "../../core/lesson";
import { ramp } from "../../core/math";
import { Label } from "../../view3d/Label";
import { Pick } from "../../view3d/Pick";
import { LEAF_COLOR } from "../photo/plant";
import { BALL_GEO, Glow, type Item, type LitFn, Still, glassMaterial, seeded } from "../photo/shared";
import { span } from "./timing";

export const PORCELAIN_COLOR = "#f2f0ea";
export const ACETONE_COLOR = "#dff1ff";
export const EXTRACT_COLOR = "#1d6e2c";
export const SOLVENT_COLOR = "#e4f4ff";
export const PAPER_COLOR = "#fbfaf4";
export const METAL_COLOR = "#9aa3ad";
export const CORK_COLOR = "#c08a55";
export const CAROTENE_COLOR = "#ff8a1a";
export const XANTHO_COLOR = "#ffd43b";
export const CHLA_COLOR = "#1f8f6a";
export const CHLB_COLOR = "#86c23a";

/** the pigments, from the highest on the strip: id, colour, Rf (distance from the start ÷ the front's) */
export const PIGMENTS: { id: string; color: string; rf: number }[] = [
  { id: "carotene", color: CAROTENE_COLOR, rf: 0.95 },
  { id: "xanthophyll", color: XANTHO_COLOR, rf: 0.71 },
  { id: "chla", color: CHLA_COLOR, rf: 0.53 },
  { id: "chlb", color: CHLB_COLOR, rf: 0.36 },
];

// ── where things are on the bench ──
const MORTAR: Vec3 = [-17, 0, 2];
/** the mortar held over the funnel, tipped toward it */
const MORTAR_POUR: Vec3 = [-9.7, 12.9, 0];
const MORTAR_TILT = -0.9;
/** the mortar's size (its model is drawn 10.6 cm across) */
const MORTAR_K = 0.85;
const BOTTLE: Vec3 = [-27, 0, -2];
const BOTTLE_POUR: Vec3 = [-23.6, 9.5, 1];
const BOTTLE_TILT = -2.0;
const FUNNEL_X = -4;
const BEAKER_H = 6;
/** the funnel: its stem from 4 to 7 cm (2 cm into the beaker), its mouth at 11 */
const MOUTH_Y = 11;
const TUBE: Vec3 = [12, 0, 0];
const TUBE_H = 19;
const TUBE_R = 2.2;
const SOLVENT_H = 1.35;
const STOPPER: Vec3 = [17.5, 0.9, 4.5];
const CAPILLARY: Vec3 = [-9, 0.15, 10];
/** the strip: 2.4 × 15 cm, its starting line 2 cm from the bottom; the front ends 13 cm up */
const STRIP_W = 2.4;
const STRIP_H = 15;
const START = 2;
const FRONT_END = 13;
const STRIP_FLAT: Vec3 = [-1, 0.07, 9.5];
const STRIP_ABOVE: Vec3 = [TUBE[0], TUBE_H + 1.5, 0];
const STRIP_IN: Vec3 = [TUBE[0], 0.5, 0];
const STRIP_SHOW: Vec3 = [3, 1.2, 15.5];
/** lying on the bench: the strip's length along +x, its face up */
const Q_FLAT = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0)));
const Q_UP = new THREE.Quaternion();
/** the starting spot, on the bench (the strip lying flat) */
const SPOT_FLAT: Vec3 = [STRIP_FLAT[0] + START, 0.1, STRIP_FLAT[2]];

const into = (id: string, t: number) => t - span(id).start;

// ── the moments (all from the lesson time, so the film can be sought anywhere) ──
/** the acetone bottle held over the mortar (0 at home, 1 pouring) */
export const bottleAt = (t: number) => ramp(into("grind", t), 0.5, 1.5) * (1 - ramp(into("grind", t), 3, 4));
/** the pestle in the mortar (0 resting beside it) */
export const pestleAt = (t: number) => ramp(into("grind", t), 3.5, 4.5) * (1 - ramp(into("grind", t), 10.5, 11.5));
/** how much the leaves are ground (0 whole, 1 a paste) */
export const groundAt = (t: number) => ramp(into("grind", t), 4.5, 10.5);
/** the mortar held over the funnel */
export const mortarAwayAt = (t: number) => ramp(into("filter", t), 0.3, 1.8) * (1 - ramp(into("filter", t), 5, 6.5));
/** the liquid in the mortar: its depth (cm) and how green it is */
export function mortarLiquidAt(t: number): { h: number; green: number } {
  const h = 1.2 * ramp(into("grind", t), 1.5, 3) * (1 - ramp(into("filter", t), 1.8, 4.5));
  return { h, green: ramp(into("grind", t), 4.5, 10) };
}
/** the extract in the filter cone (0 to 1 full) and in the beaker (cm) */
export const filterFillAt = (t: number) => ramp(into("filter", t), 2, 3) * (1 - ramp(into("filter", t), 5, 7.2));
export const beakerAt = (t: number) => 3 * ramp(into("filter", t), 2.5, 7.5);
/** the extract put on the starting line: 0 nothing, 1 four drops */
export function spotAt(t: number): number {
  const s = into("spot", t);
  let k = 0;
  for (let i = 0; i < 4; i++) k += ramp(s, 4.05 + i, 4.25 + i);
  return k / 4;
}
/** the stopper on the tube */
export const stopperAt = (t: number) => ramp(into("migrate", t), 2.8, 3.6) * (1 - ramp(into("bands", t), 0, 0.6));
/** how far the separation went (0 the solvent at the bottom, 1 the front at its end) */
export const migrationAt = (t: number) => ramp(into("migrate", t), 3.6, 13.5);
/** the strip's way: into the tube in the migration's first seconds, out to the front of the bench at the chromatogram's */
export const stripInAt = (t: number) => ramp(into("migrate", t), 0, 2.8);
export const stripOutAt = (t: number) => ramp(into("bands", t), 0.6, 2.6);
/** the solvent front on the strip (cm from its bottom; 0 before it is in the solvent) */
export function frontAt(t: number): number {
  if (stripInAt(t) < 1) return 0;
  return SOLVENT_H - STRIP_IN[1] + migrationAt(t) * (FRONT_END - (SOLVENT_H - STRIP_IN[1]));
}
/** where a pigment's band is on the strip (cm from its bottom) */
export const bandAt = (rf: number, front: number) => START + rf * Math.max(0, front - START);

const V = (p: Vec3) => new THREE.Vector3(...p);
const lerp3 = (a: Vec3, b: Vec3, k: number, out: THREE.Vector3) => out.set(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k);
/** along a → b → c, k from 0 to 1 */
const twoLegs = (a: Vec3, b: Vec3, c: Vec3, k: number, out: THREE.Vector3) => (k < 0.5 ? lerp3(a, b, k * 2, out) : lerp3(b, c, (k - 0.5) * 2, out));

/** the strip's place and turn at time t */
function stripPose(t: number, p: THREE.Vector3, q: THREE.Quaternion) {
  const out = stripOutAt(t);
  const inn = stripInAt(t);
  if (out > 0) {
    twoLegs(STRIP_IN, STRIP_ABOVE, STRIP_SHOW, out, p);
    q.copy(Q_UP);
  } else if (inn > 0) {
    twoLegs(STRIP_FLAT, STRIP_ABOVE, STRIP_IN, inn, p);
    q.slerpQuaternions(Q_FLAT, Q_UP, Math.min(1, inn * 2));
  } else {
    p.set(...STRIP_FLAT);
    q.copy(Q_FLAT);
  }
}

/** the capillary tube's tip and its tilt (about z) at time t, and whether it holds extract */
function capillaryPose(t: number, p: THREE.Vector3): { tilt: number; full: boolean } {
  const s = into("spot", t);
  const above: Vec3 = [FUNNEL_X, 9, 0];
  const dip: Vec3 = [FUNNEL_X, 2.2, 0];
  const overSpot: Vec3 = [SPOT_FLAT[0], 2, SPOT_FLAT[2]];
  if (s <= 0 || s >= 9) {
    p.set(...CAPILLARY);
    return { tilt: -Math.PI / 2, full: false };
  }
  if (s < 1.2) {
    lerp3(CAPILLARY, above, ramp(s, 0, 1.2), p);
    return { tilt: -Math.PI / 2 * (1 - ramp(s, 0, 1.2)), full: false };
  }
  if (s < 2.6) {
    const d = s < 2 ? ramp(s, 1.2, 2) : 1 - ramp(s, 2, 2.6);
    lerp3(above, dip, d, p);
    return { tilt: 0, full: s > 1.8 };
  }
  if (s < 3.6) {
    lerp3(above, overSpot, ramp(s, 2.6, 3.6), p);
    return { tilt: 0, full: true };
  }
  if (s < 7.6) {
    // four touches, one a second
    const down = 0.5 - 0.5 * Math.cos(2 * Math.PI * (s - 3.6));
    p.set(overSpot[0], overSpot[1] - down * (overSpot[1] - SPOT_FLAT[1] - 0.05), overSpot[2]);
    return { tilt: 0, full: true };
  }
  const k = ramp(s, 7.6, 9);
  lerp3(overSpot, CAPILLARY, k, p);
  return { tilt: -Math.PI / 2 * k, full: false };
}

// ── glassware and parts ──
const lathe = (pts: [number, number][], seg = 48) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
const MORTAR_GEO = lathe([
  [0, 0],
  [3, 0],
  [3.2, 0.3],
  [4.6, 1.6],
  [5.2, 3.4],
  [5.3, 4.2],
  [4.9, 4.35],
  [4.5, 3.4],
  [3.8, 1.9],
  [2.4, 1.1],
  [0, 1.0],
]);
const BOTTLE_GEO = lathe([
  [0, 0],
  [1.8, 0],
  [1.9, 0.3],
  [1.9, 4.5],
  [0.7, 6],
  [0.7, 7.2],
  [0.85, 7.4],
]);
const BEAKER_GEO = lathe([
  [0, 0],
  [3, 0],
  [3, BEAKER_H],
  [3.3, BEAKER_H + 0.3],
]);
const FUNNEL_GEO = lathe([
  [0.25, 4],
  [0.25, 7],
  [3.4, MOUTH_Y],
  [3.55, MOUTH_Y + 0.15],
]);
const FILTER_GEO = lathe([
  [0.3, 7.3],
  [3.1, MOUTH_Y - 0.1],
]);
const TUBE_GEO = lathe([
  [0, 0],
  [TUBE_R, 0.2],
  [TUBE_R, TUBE_H],
  [TUBE_R + 0.15, TUBE_H + 0.25],
]);
const CYL = new THREE.CylinderGeometry(1, 1, 1, 32);
const BOX = new THREE.BoxGeometry(1, 1, 1);
const CONE = new THREE.ConeGeometry(1, 1, 32).rotateX(Math.PI).translate(0, 0.5, 0);
const std = (color: string, emissive = 0.12, roughness = 0.45) => <meshStandardMaterial color={color} roughness={roughness} emissive={color} emissiveIntensity={emissive} />;

/** leaf pieces and sand in the mortar (in the mortar's own frame) */
const BITS: { leaves: Item[]; sand: Item[] } = (() => {
  const r = seeded(31);
  const leaves: Item[] = [];
  for (let i = 0; i < 16; i++) {
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r()) * 2.6;
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler((r() - 0.5) * 0.9, r() * Math.PI, (r() - 0.5) * 0.9));
    leaves.push({ p: [Math.cos(a) * d, 1.6 + d * 0.35 + r() * 0.5, Math.sin(a) * d], s: [0.95, 0.1, 0.6], q, c: i % 3 ? LEAF_COLOR : "#4fae3c" });
  }
  const sand: Item[] = [];
  for (let i = 0; i < 40; i++) {
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r()) * 2.4;
    sand.push({ p: [Math.cos(a) * d, 1.2 + d * 0.3, Math.sin(a) * d], s: [0.12, 0.12, 0.12], c: "#e8d9b0" });
  }
  return { leaves, sand };
})();

// materials changed every frame (made once, here)
let _mortarLiquid: THREE.MeshStandardMaterial | null = null;
const mortarLiquidMaterial = () => (_mortarLiquid ??= new THREE.MeshStandardMaterial({ color: ACETONE_COLOR, roughness: 0.15, transparent: true, opacity: 0.85, emissive: EXTRACT_COLOR, emissiveIntensity: 0.15 }));
let _bands: THREE.MeshStandardMaterial[] | null = null;
const bandMaterials = () => (_bands ??= PIGMENTS.map((g) => new THREE.MeshStandardMaterial({ color: g.color, roughness: 0.6, transparent: true, opacity: 0, emissive: g.color, emissiveIntensity: 0.3, depthWrite: false })));

const C_ACETONE = new THREE.Color(ACETONE_COLOR);
const C_EXTRACT = new THREE.Color(EXTRACT_COLOR);
const P = new THREE.Vector3();
const Q = new THREE.Quaternion();

function Bench() {
  return (
    <mesh geometry={BOX} position={[-5, -0.5, 2]} scale={[66, 1, 30]}>
      <meshStandardMaterial color="#3b4552" roughness={0.6} />
    </mesh>
  );
}

function Mortar({ lit }: { lit?: LitFn }) {
  const group = useRef<THREE.Group>(null);
  const liquid = useRef<THREE.Mesh>(null);
  const bits = useRef<THREE.Group>(null);
  const pestle = useRef<THREE.Group>(null);
  useFrame(() => {
    const t = clock.get().t;
    const g = group.current;
    const away = mortarAwayAt(t);
    if (g) {
      lerp3(MORTAR, MORTAR_POUR, away, g.position);
      g.rotation.z = MORTAR_TILT * away;
    }
    const { h, green } = mortarLiquidAt(t);
    const l = liquid.current;
    if (l) {
      l.visible = h > 0.02;
      l.scale.set(3.3 + h * 0.6, Math.max(h, 0.01), 3.3 + h * 0.6);
      l.position.y = 1.0 + h / 2;
      mortarLiquidMaterial().color.copy(C_ACETONE).lerp(C_EXTRACT, green);
      mortarLiquidMaterial().opacity = 0.55 + 0.4 * green;
    }
    const b = bits.current;
    if (b) {
      const k = 1 - 0.8 * groundAt(t);
      b.scale.set(k, k, k);
      b.visible = mortarLiquidAt(t).h > 0.05 || into("filter", t) < 1.8;
    }
    const pe = pestle.current;
    if (pe) {
      const k = pestleAt(t);
      const a = into("grind", t) * 5;
      const inX = MORTAR[0] + Math.cos(a) * 1.2;
      const inZ = MORTAR[2] + Math.sin(a) * 1.2;
      pe.position.set(MORTAR[0] + 0.5 + (inX - MORTAR[0] - 0.5) * k, 0.7 + (1.4 - 0.7) * k, MORTAR[2] + 8 + (inZ - MORTAR[2] - 8) * k);
      pe.rotation.set(Math.sin(a) * 0.35 * k, 0, -Math.PI / 2 * (1 - k) - Math.cos(a) * 0.35 * k);
    }
  });
  return (
    <group>
      <group ref={group} scale={MORTAR_K}>
        <Pick id="mortar">
          <Glow id="mortar" lit={lit}>
            <mesh geometry={MORTAR_GEO}>{std(PORCELAIN_COLOR, 0.08, 0.35)}</mesh>
          </Glow>
        </Pick>
        <Pick id="extract">
          <Glow id="extract" lit={lit}>
            <mesh ref={liquid} geometry={CYL} material={mortarLiquidMaterial()} />
          </Glow>
        </Pick>
        <group ref={bits}>
          <Pick id="leaf">
            <Glow id="leaf" lit={lit}>
              <Still items={BITS.leaves} geo={BALL_GEO} emissive={0.25} roughness={0.5} />
            </Glow>
          </Pick>
          <Still items={BITS.sand} geo={BALL_GEO} emissive={0.1} />
        </group>
      </group>
      <group ref={pestle}>
        <Pick id="mortar">
          <Glow id="mortar" lit={lit}>
            <mesh geometry={BALL_GEO} scale={[0.75, 0.9, 0.75]}>
              {std(PORCELAIN_COLOR, 0.08, 0.35)}
            </mesh>
            <mesh geometry={CYL} position={[0, 3.2, 0]} scale={[0.42, 5.4, 0.42]}>
              {std(PORCELAIN_COLOR, 0.08, 0.35)}
            </mesh>
          </Glow>
        </Pick>
      </group>
    </group>
  );
}

/** a stream of liquid from a to b, shown as much as `on` says */
function Stream({ from, to, color, on }: { from: Vec3; to: Vec3; color: string; on: (t: number) => boolean }) {
  const ref = useRef<THREE.Mesh>(null);
  const { mid, len, q } = useMemo(() => {
    const a = V(from);
    const b = V(to);
    const d = b.clone().sub(a);
    return { mid: a.clone().add(b).multiplyScalar(0.5), len: d.length(), q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()) };
  }, [from, to]);
  useFrame(() => {
    if (ref.current) ref.current.visible = on(clock.get().t);
  });
  return (
    <mesh ref={ref} geometry={CYL} position={mid} quaternion={q} scale={[0.14, len, 0.14]}>
      <meshStandardMaterial color={color} roughness={0.2} transparent opacity={0.85} emissive={color} emissiveIntensity={0.2} />
    </mesh>
  );
}

function Bottle({ lit }: { lit?: LitFn }) {
  const ref = useRef<THREE.Group>(null);
  const glass = useMemo(() => glassMaterial({ color: "#d8f0ff", opacity: 0.18, rim: 1, side: THREE.DoubleSide }), []);
  useFrame(() => {
    const g = ref.current;
    if (!g) return;
    const k = bottleAt(clock.get().t);
    lerp3(BOTTLE, BOTTLE_POUR, k, g.position);
    g.rotation.z = BOTTLE_TILT * k;
  });
  return (
    <group ref={ref}>
      <Pick id="acetone">
        <Glow id="acetone" lit={lit}>
          <mesh geometry={BOTTLE_GEO} material={glass} />
          <mesh geometry={CYL} position={[0, 1.95, 0]} scale={[1.7, 3.5, 1.7]}>
            <meshStandardMaterial color={ACETONE_COLOR} roughness={0.15} transparent opacity={0.45} emissive={ACETONE_COLOR} emissiveIntensity={0.15} />
          </mesh>
        </Glow>
      </Pick>
    </group>
  );
}

function FilterSet({ lit }: { lit?: LitFn }) {
  const cone = useRef<THREE.Mesh>(null);
  const liquid = useRef<THREE.Mesh>(null);
  const drop = useRef<THREE.Mesh>(null);
  const glass = useMemo(() => glassMaterial({ color: "#d8f0ff", opacity: 0.16, rim: 1, side: THREE.DoubleSide }), []);
  useFrame(() => {
    const t = clock.get().t;
    const f = filterFillAt(t);
    const c = cone.current;
    if (c) {
      c.visible = f > 0.02;
      c.position.y = 7.4;
      c.scale.set(2.5 * f, 2.8 * f, 2.5 * f);
    }
    const h = beakerAt(t);
    const l = liquid.current;
    if (l) {
      l.visible = h > 0.02;
      l.scale.set(2.9, Math.max(h, 0.01), 2.9);
      l.position.y = h / 2 + 0.05;
    }
    const d = drop.current;
    if (d) {
      const s = into("filter", t);
      d.visible = s > 2.5 && s < 7.5;
      d.position.y = 4 - ((s * 2.5) % 1) * (4 - h - 0.2);
    }
  });
  return (
    <group>
      <Pick id="filter">
        <Glow id="filter" lit={lit}>
          {/* the stand: base, rod, arm and ring */}
          <mesh geometry={BOX} position={[FUNNEL_X - 5.5, 0.25, -1.5]} scale={[5, 0.5, 6]}>
            {std(METAL_COLOR, 0.05, 0.35)}
          </mesh>
          <mesh geometry={CYL} position={[FUNNEL_X - 6.5, 6.5, -1.5]} scale={[0.25, 13, 0.25]}>
            {std(METAL_COLOR, 0.05, 0.3)}
          </mesh>
          <mesh geometry={CYL} position={[FUNNEL_X - 4.6, MOUTH_Y - 0.7, -0.75]} rotation={[0, -0.38, Math.PI / 2]} scale={[0.18, 4.3, 0.18]}>
            {std(METAL_COLOR, 0.05, 0.3)}
          </mesh>
          <mesh position={[FUNNEL_X, MOUTH_Y - 0.7, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[3.0, 0.14, 8, 40]} />
            {std(METAL_COLOR, 0.05, 0.3)}
          </mesh>
          <mesh geometry={FUNNEL_GEO} position={[FUNNEL_X, 0, 0]} material={glass} />
          <mesh geometry={FILTER_GEO} position={[FUNNEL_X, 0, 0]}>
            <meshStandardMaterial color={PAPER_COLOR} roughness={0.9} side={THREE.DoubleSide} transparent opacity={0.6} depthWrite={false} />
          </mesh>
        </Glow>
      </Pick>
      <group position={[FUNNEL_X, 0, 0]}>
        <mesh geometry={BEAKER_GEO} material={glass} />
        <Pick id="extract">
          <Glow id="extract" lit={lit}>
            <mesh ref={liquid} geometry={CYL}>
              <meshStandardMaterial color={EXTRACT_COLOR} roughness={0.15} transparent opacity={0.9} emissive={EXTRACT_COLOR} emissiveIntensity={0.25} />
            </mesh>
            <mesh ref={cone} geometry={CONE}>
              <meshStandardMaterial color={EXTRACT_COLOR} roughness={0.15} transparent opacity={0.85} emissive={EXTRACT_COLOR} emissiveIntensity={0.25} />
            </mesh>
            <mesh ref={drop} geometry={BALL_GEO} scale={0.16}>
              <meshStandardMaterial color={EXTRACT_COLOR} emissive={EXTRACT_COLOR} emissiveIntensity={0.3} />
            </mesh>
          </Glow>
        </Pick>
      </group>
    </group>
  );
}

function Capillary({ lit }: { lit?: LitFn }) {
  const ref = useRef<THREE.Group>(null);
  const fill = useRef<THREE.Mesh>(null);
  const glass = useMemo(() => glassMaterial({ color: "#e6f6ff", opacity: 0.35, rim: 1.2 }), []);
  useFrame(() => {
    const g = ref.current;
    if (!g) return;
    const { tilt, full } = capillaryPose(clock.get().t, g.position);
    g.rotation.z = tilt;
    if (fill.current) fill.current.visible = full;
  });
  return (
    <group ref={ref}>
      <Pick id="capillary">
        <Glow id="capillary" lit={lit}>
          <mesh geometry={CYL} position={[0, 3, 0]} scale={[0.1, 6, 0.1]} material={glass} />
          <mesh ref={fill} geometry={CYL} position={[0, 0.6, 0]} scale={[0.07, 1.2, 0.07]}>
            <meshStandardMaterial color={EXTRACT_COLOR} emissive={EXTRACT_COLOR} emissiveIntensity={0.3} />
          </mesh>
        </Glow>
      </Pick>
    </group>
  );
}

function Strip({ lit }: { lit?: LitFn }) {
  const ref = useRef<THREE.Group>(null);
  const spot = useRef<THREE.Mesh>(null);
  const wet = useRef<THREE.Mesh>(null);
  const frontLine = useRef<THREE.Mesh>(null);
  const bands = useRef<(THREE.Mesh | null)[]>([]);
  useFrame(() => {
    const t = clock.get().t;
    const g = ref.current;
    if (!g) return;
    stripPose(t, P, Q);
    g.position.copy(P);
    g.quaternion.copy(Q);
    const f = frontAt(t);
    const p = migrationAt(t);
    const k = spotAt(t) * (1 - 0.8 * p);
    if (spot.current) {
      spot.current.visible = k > 0.01;
      spot.current.scale.set(0.3 + 0.35 * k, 0.16 + 0.16 * k, 0.035);
    }
    if (wet.current) {
      wet.current.visible = f > 0.05;
      wet.current.scale.set(STRIP_W + 0.02, Math.max(f, 0.01), 0.05);
      wet.current.position.y = f / 2;
    }
    if (frontLine.current) {
      frontLine.current.visible = stripOutAt(t) > 0.5;
      frontLine.current.position.y = f;
    }
    PIGMENTS.forEach((pg, i) => {
      const m = bands.current[i];
      if (!m) return;
      m.visible = p > 0.02;
      m.position.y = bandAt(pg.rf, f);
      m.scale.set(STRIP_W - 0.2, 0.2 + 0.5 * p, 0.07);
      bandMaterials()[i].opacity = Math.min(1, p * 1.6) * 0.95;
    });
  });
  return (
    <group ref={ref}>
      <Pick id="paper">
        <Glow id="paper" lit={lit}>
          <mesh geometry={BOX} position={[0, STRIP_H / 2, 0]} scale={[STRIP_W, STRIP_H, 0.04]}>
            {std(PAPER_COLOR, 0.12, 0.9)}
          </mesh>
        </Glow>
      </Pick>
      <Pick id="spotline">
        <Glow id="spotline" lit={lit}>
          <mesh geometry={BOX} position={[0, START, 0]} scale={[STRIP_W, 0.05, 0.06]}>
            {std("#6b6f75", 0.05)}
          </mesh>
          <mesh ref={spot} geometry={BALL_GEO} position={[0, START, 0]}>
            {std(EXTRACT_COLOR, 0.3)}
          </mesh>
        </Glow>
      </Pick>
      <Pick id="front">
        <Glow id="front" lit={lit}>
          <mesh ref={wet} geometry={BOX}>
            <meshStandardMaterial color="#9fd2ff" roughness={0.3} transparent opacity={0.5} depthWrite={false} emissive="#9fd2ff" emissiveIntensity={0.25} />
          </mesh>
          <mesh ref={frontLine} geometry={BOX} scale={[STRIP_W, 0.05, 0.07]}>
            {std("#6b6f75", 0.05)}
          </mesh>
        </Glow>
      </Pick>
      {PIGMENTS.map((pg, i) => (
        <Pick key={pg.id} id={pg.id}>
          <Glow id={pg.id} lit={lit}>
            <mesh
              ref={(m) => {
                bands.current[i] = m;
              }}
              geometry={BOX}
              material={bandMaterials()[i]}
            />
          </Glow>
        </Pick>
      ))}
    </group>
  );
}

function Tank({ lit }: { lit?: LitFn }) {
  const stopper = useRef<THREE.Mesh>(null);
  const glass = useMemo(() => glassMaterial({ color: "#d8f0ff", opacity: 0.14, rim: 1.1, side: THREE.DoubleSide }), []);
  useFrame(() => {
    const s = stopper.current;
    if (!s) return;
    const k = stopperAt(clock.get().t);
    const high = TUBE_H + 4;
    if (k < 0.4) lerp3(STOPPER, [STOPPER[0], high, STOPPER[2]], k / 0.4, s.position);
    else if (k < 0.8) lerp3([STOPPER[0], high, STOPPER[2]], [TUBE[0], high, TUBE[2]], (k - 0.4) / 0.4, s.position);
    else lerp3([TUBE[0], high, TUBE[2]], [TUBE[0], TUBE_H + 0.6, TUBE[2]], (k - 0.8) / 0.2, s.position);
  });
  return (
    <group>
      <Pick id="chamber">
        <Glow id="chamber" lit={lit}>
          <mesh geometry={TUBE_GEO} position={TUBE} material={glass} />
          <mesh ref={stopper} geometry={CYL} scale={[TUBE_R + 0.1, 1.6, TUBE_R + 0.1]}>
            {std(CORK_COLOR, 0.08, 0.8)}
          </mesh>
          {/* the tube's rack */}
          <mesh geometry={BOX} position={[TUBE[0], 0.6, 0]} scale={[7, 1.2, 7]}>
            {std("#5d6b7a", 0.05, 0.5)}
          </mesh>
        </Glow>
      </Pick>
      <Pick id="eluent">
        <Glow id="eluent" lit={lit}>
          <mesh geometry={CYL} position={[TUBE[0], SOLVENT_H / 2 + 0.2, 0]} scale={[TUBE_R - 0.08, SOLVENT_H - 0.2, TUBE_R - 0.08]}>
            <meshStandardMaterial color={SOLVENT_COLOR} roughness={0.1} transparent opacity={0.55} emissive={SOLVENT_COLOR} emissiveIntensity={0.2} depthWrite={false} />
          </mesh>
        </Glow>
      </Pick>
    </group>
  );
}

/** which names are shown at time t (a short key: a label group is shown when its letter is in it) */
function shownAt(t: number): string {
  let k = "";
  if (mortarAwayAt(t) < 0.01) k += "m";
  if (mortarAwayAt(t) < 0.01 && into("filter", t) < 1.8) k += "l";
  if (bottleAt(t) < 0.01) k += "a";
  if (into("spot", t) >= 0 && stripInAt(t) <= 0) k += "s";
  if (stripOutAt(t) >= 0.99) k += "c";
  return k;
}

function When({ on, children }: { on: boolean; children: ReactNode }) {
  return on ? <>{children}</> : null;
}

/** the chromatography bench; in a lesson: its parts lit in turn */
export function ChromaScene({ lit }: { lit?: LitFn } = {}) {
  const shown = useSyncExternalStore(clock.subscribe, () => shownAt(clock.get().t), () => "mla");
  const right = (y: number): Vec3 => [STRIP_SHOW[0] + STRIP_W / 2, STRIP_SHOW[1] + y, STRIP_SHOW[2]];
  return (
    <group>
      <Bench />
      <Mortar lit={lit} />
      <Bottle lit={lit} />
      <Stream from={[MORTAR[0], 6.5, MORTAR[2] - 1]} to={[MORTAR[0], 1.6, MORTAR[2] - 1]} color={ACETONE_COLOR} on={(t) => into("grind", t) > 1.5 && into("grind", t) < 3} />
      <Stream from={[FUNNEL_X - 0.1, 11.8, 0]} to={[FUNNEL_X, 9, 0]} color={EXTRACT_COLOR} on={(t) => into("filter", t) > 1.8 && into("filter", t) < 4.6} />
      <FilterSet lit={lit} />
      <Capillary lit={lit} />
      <Tank lit={lit} />
      <Strip lit={lit} />
      <Label id="mortar" at={[MORTAR[0] - 4.6 * MORTAR_K, 4.2 * MORTAR_K, MORTAR[2]]} side="left" visible={shown.includes("m") && !shown.includes("c")} />
      <Label id="leaf" at={[MORTAR[0] + 1, 2.2, MORTAR[2]]} side="above" visible={shown.includes("l")} />
      <Label id="acetone" at={[BOTTLE[0], 7.4, BOTTLE[2]]} side="above" visible={shown.includes("a") && !shown.includes("c")} />
      <Label id="filter" at={[FUNNEL_X + 3.4, MOUTH_Y, 0]} side="right" visible={!shown.includes("c")} />
      <Label id="extract" at={[FUNNEL_X + 3, 2, 0]} side="right" visible={!shown.includes("c")} />
      <Label id="chamber" at={[TUBE[0] + TUBE_R, 15, 0]} side="right" visible={!shown.includes("c")} />
      <Label id="eluent" at={[TUBE[0] + TUBE_R, 0.8, 0]} side="right" visible={!shown.includes("c")} />
      <Label id="paper" at={[STRIP_FLAT[0] + 10, 0.1, STRIP_FLAT[2] + STRIP_W / 2]} side="below" visible={shown.includes("s")} />
      <Label id="spotline" at={SPOT_FLAT} side="above" visible={shown.includes("s")} />
      <When on={shown.includes("c")}>
        {PIGMENTS.map((pg) => (
          <Label key={pg.id} id={pg.id} at={right(bandAt(pg.rf, FRONT_END))} side="right" />
        ))}
        <Label id="front" at={[STRIP_SHOW[0] - STRIP_W / 2, STRIP_SHOW[1] + FRONT_END, STRIP_SHOW[2]]} side="left" />
        <Label id="spotline" at={[STRIP_SHOW[0] - STRIP_W / 2, STRIP_SHOW[1] + START, STRIP_SHOW[2]]} side="left" />
      </When>
    </group>
  );
}
