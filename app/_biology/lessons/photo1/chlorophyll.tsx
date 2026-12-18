"use client";
// Photosynthesis, lesson 1 — the chlorophyll molecule, balls and sticks (1 unit = 1 Å; hydrogens left out): a flat
// porphyrin ring (four small rings, each with a nitrogen turned inward, joined by carbon bridges, and a fifth ring with
// its oxygen), one magnesium atom held by the four nitrogens at its centre, and the long phytol tail joined by an ester.
// Chlorophyll a and b differ by one group on the ring: CH₃ (a) or CHO (b) — in the lesson the oxygen comes in.

import { useFrame } from "@react-three/fiber";
import { useRef, useSyncExternalStore } from "react";
import * as THREE from "three";
import { clock } from "../../core/clock";
import type { Vec3 } from "../../core/lesson";
import { Label } from "../../view3d/Label";
import { Pick } from "../../view3d/Pick";
import { BALL_GEO, Glow, type Item, type LitFn, Still } from "../photo/shared";

export const C_COLOR = "#aeb6bf";
export const N_COLOR = "#5a8dff";
export const O_COLOR = "#ff5a4a";
export const MG_COLOR = "#5cff8a";
const CYL = new THREE.CylinderGeometry(1, 1, 1, 14);
const Y = new THREE.Vector3(0, 1, 0);

const v = (p: Vec3) => new THREE.Vector3(...p);
const t3 = (p: THREE.Vector3): Vec3 => [p.x, p.y, p.z];
const atom = (p: Vec3, c: string, r = 0.36): Item => ({ p, s: [r, r, r], c });
/** a bond between two atoms, as a stick (an item of a cylinder of radius 1 and height 1) */
function bond(a: Vec3, b: Vec3, c: string, r = 0.12, offset?: THREE.Vector3): Item {
  const A = v(a);
  const B = v(b);
  if (offset) {
    A.add(offset);
    B.add(offset);
  }
  const d = B.clone().sub(A);
  return { p: t3(A.clone().add(B).multiplyScalar(0.5)), s: [r, d.length(), r], q: new THREE.Quaternion().setFromUnitVectors(Y, d.normalize()), c };
}

interface Molecule {
  ring: Item[];
  mg: Item[];
  tail: Item[];
  side: Item[];
  /** where the side group's carbon is, and the way out from the ring there */
  sideC: Vec3;
  sideOut: Vec3;
  mgAt: Vec3;
  tailMid: Vec3;
}

/** the molecule, built once: the head in the x–y plane (facing the eye), the tail hanging down and back */
const MOL: Molecule = (() => {
  const ring: Item[] = [];
  const mg: Item[] = [];
  const tail: Item[] = [];
  const side: Item[] = [];
  const BOND = "#8f979f";
  const rings: { n: THREE.Vector3; ca: THREE.Vector3[]; cb: THREE.Vector3[]; c: THREE.Vector3 }[] = [];
  for (let k = 0; k < 4; k++) {
    const th = (k * Math.PI) / 2;
    const c = new THREE.Vector3(Math.cos(th) * 3.15, Math.sin(th) * 3.15, 0);
    const pts = Array.from({ length: 5 }, (_, j) => {
      const a = th + Math.PI + (j * 2 * Math.PI) / 5;
      return new THREE.Vector3(c.x + Math.cos(a) * 1.15, c.y + Math.sin(a) * 1.15, 0);
    });
    rings.push({ n: pts[0], ca: [pts[1], pts[4]], cb: [pts[2], pts[3]], c });
    pts.forEach((p, j) => ring.push(atom(t3(p), j === 0 ? N_COLOR : C_COLOR, j === 0 ? 0.38 : 0.34)));
    for (let j = 0; j < 5; j++) ring.push(bond(t3(pts[j]), t3(pts[(j + 1) % 5]), BOND));
  }
  // the carbon bridges between neighbouring small rings
  const meso: THREE.Vector3[] = [];
  for (let k = 0; k < 4; k++) {
    const a = rings[k];
    const b = rings[(k + 1) % 4];
    let best: [THREE.Vector3, THREE.Vector3] = [a.ca[0], b.ca[0]];
    for (const x of a.ca) for (const y of b.ca) if (x.distanceTo(y) < best[0].distanceTo(best[1])) best = [x, y];
    const m = best[0].clone().add(best[1]).multiplyScalar(0.5);
    m.multiplyScalar(1 + 0.75 / m.length());
    meso.push(m);
    ring.push(atom(t3(m), C_COLOR, 0.34), bond(t3(best[0]), t3(m), BOND), bond(t3(m), t3(best[1]), BOND));
  }
  // the magnesium, held by the four nitrogens
  const MG = new THREE.Vector3(0, 0, 0);
  mg.push(atom([0, 0, 0], MG_COLOR, 0.62));
  for (const r of rings) mg.push(bond([0, 0, 0], t3(r.n), "#3fd56e", 0.08));
  // the fifth ring (on ring III, toward the bridge after it), with its oxygen
  {
    const r3 = rings[2];
    const m = meso[2];
    const b = r3.cb.slice().sort((x, y) => x.distanceTo(m) - y.distanceTo(m))[0];
    const out = b.clone().add(m).multiplyScalar(0.5).normalize();
    const x1 = b.clone().addScaledVector(out, 1.45);
    const x2 = m.clone().addScaledVector(out, 1.45);
    const x3 = x1.clone().add(x2).multiplyScalar(0.5).addScaledVector(out, 0.75);
    const o = x3.clone().addScaledVector(out, 1.25);
    for (const p of [x1, x2, x3]) ring.push(atom(t3(p), C_COLOR, 0.34));
    ring.push(atom(t3(o), O_COLOR, 0.38), bond(t3(b), t3(x1), BOND), bond(t3(x1), t3(x3), BOND), bond(t3(x3), t3(x2), BOND), bond(t3(x2), t3(m), BOND));
    ring.push(bond(t3(x3), t3(o), BOND, 0.1, new THREE.Vector3(0, 0, 0.14)), bond(t3(x3), t3(o), BOND, 0.1, new THREE.Vector3(0, 0, -0.14)));
  }
  // small groups on the outer carbons of rings I and III; the side group (CH₃ in a, CHO in b) on ring II
  const outOf = (p: THREE.Vector3, c: THREE.Vector3) => p.clone().sub(c).normalize();
  let sideC: Vec3 = [0, 0, 0];
  let sideOut: Vec3 = [0, 1, 0];
  for (const k of [0, 1, 2]) {
    rings[k].cb.forEach((p, j) => {
      if (k === 2 && j === 1) return;
      const g = p.clone().addScaledVector(outOf(p, rings[k].c), 1.5);
      if (k === 1 && j === 0) {
        side.push(atom(t3(g), C_COLOR, 0.36), bond(t3(p), t3(g), BOND));
        sideC = t3(g);
        sideOut = t3(outOf(p, rings[k].c));
      } else ring.push(atom(t3(g), C_COLOR, 0.32), bond(t3(p), t3(g), BOND));
    });
  }
  // the tail: on ring IV, two carbons, the ester (C=O, O), then phytol's twenty carbons zigzagging away
  const r4 = rings[3];
  const start = r4.cb[0];
  const o4 = outOf(start, r4.c);
  const pts: THREE.Vector3[] = [start.clone().addScaledVector(o4, 1.5)];
  pts.push(pts[0].clone().add(new THREE.Vector3(0.6, -1.2, -0.4)));
  pts.push(pts[1].clone().add(new THREE.Vector3(-0.4, -1.3, -0.3)));
  const esterC = pts[2];
  const esterO2 = esterC.clone().add(new THREE.Vector3(1.2, 0.1, 0.2));
  const esterO = esterC.clone().add(new THREE.Vector3(-0.5, -1.3, -0.3));
  tail.push(bond(t3(start), t3(pts[0]), BOND), bond(t3(pts[0]), t3(pts[1]), BOND), bond(t3(pts[1]), t3(esterC), BOND));
  tail.push(atom(t3(pts[0]), C_COLOR, 0.33), atom(t3(pts[1]), C_COLOR, 0.33), atom(t3(esterC), C_COLOR, 0.33), atom(t3(esterO2), O_COLOR, 0.37), atom(t3(esterO), O_COLOR, 0.37));
  tail.push(bond(t3(esterC), t3(esterO2), BOND, 0.09, new THREE.Vector3(0, 0, 0.13)), bond(t3(esterC), t3(esterO2), BOND, 0.09, new THREE.Vector3(0, 0, -0.13)), bond(t3(esterC), t3(esterO), BOND));
  const dir = new THREE.Vector3(0.15, -1, -0.45).normalize();
  const side1 = new THREE.Vector3(1, 0, 0).sub(dir.clone().multiplyScalar(dir.x)).normalize();
  let prev = esterO;
  let mid: Vec3 = [0, 0, 0];
  for (let i = 0; i < 20; i++) {
    const p = esterO.clone().addScaledVector(dir, (i + 1) * 1.05).addScaledVector(side1, i % 2 ? 0.55 : -0.55);
    tail.push(atom(t3(p), C_COLOR, 0.32), bond(t3(prev), t3(p), BOND));
    // methyl branches along phytol
    if (i === 3 || i === 7 || i === 11 || i === 15 || i === 19) {
      const m = p.clone().addScaledVector(side1, i % 2 ? 1.3 : -1.3).add(new THREE.Vector3(0, 0, 0.3));
      tail.push(atom(t3(m), C_COLOR, 0.3), bond(t3(p), t3(m), BOND));
    }
    if (i === 10) mid = t3(p);
    prev = p;
  }
  return { ring, mg, tail, side, sideC, sideOut, mgAt: t3(MG), tailMid: mid };
})();

/** the side group's oxygen (chlorophyll b), coming in as much as `side` says */
function SideOxygen({ side }: { side: () => number }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(() => {
    const g = ref.current;
    if (!g) return;
    const k = side();
    g.visible = k > 0.01;
    g.scale.setScalar(Math.max(k, 0.01));
  });
  // the oxygen, double-bonded, out from the carbon (drawn from the carbon, so it grows out of it)
  const o = t3(v(MOL.sideOut).multiplyScalar(1.25).add(new THREE.Vector3(0.4, 0.3, 0)));
  return (
    <group ref={ref} position={MOL.sideC}>
      <Still items={[atom(o, O_COLOR, 0.38)]} geo={BALL_GEO} emissive={0.3} physical />
      <Still items={[bond([0, 0, 0], o, "#8f979f", 0.09, new THREE.Vector3(0, 0, 0.13)), bond([0, 0, 0], o, "#8f979f", 0.09, new THREE.Vector3(0, 0, -0.13))]} geo={CYL} emissive={0.2} />
    </group>
  );
}

/** the molecule; in a lesson: its parts lit in turn, chlorophyll a turned to b */
export function ChlorophyllScene({ lit, side }: { lit?: LitFn; side?: () => number } = {}) {
  const isB = useSyncExternalStore(clock.subscribe, () => (side ? side() : 0) > 0.5, () => false);
  const split = (items: Item[]) => ({ balls: items.filter((i) => !i.q), sticks: items.filter((i) => i.q) });
  const R = split(MOL.ring);
  const M = split(MOL.mg);
  const T = split(MOL.tail);
  const S = split(MOL.side);
  return (
    <group position={[0, 9, 0]}>
      <Pick id="porphyrin">
        <Glow id="porphyrin" lit={lit}>
          <Still items={R.balls} geo={BALL_GEO} emissive={0.25} roughness={0.35} physical />
          <Still items={R.sticks} geo={CYL} emissive={0.15} roughness={0.4} />
        </Glow>
      </Pick>
      <Pick id="magnesium">
        <Glow id="magnesium" lit={lit}>
          <Still items={M.balls} geo={BALL_GEO} emissive={0.5} roughness={0.3} physical />
          <Still items={M.sticks} geo={CYL} emissive={0.4} />
        </Glow>
      </Pick>
      <Pick id="phytol">
        <Glow id="phytol" lit={lit}>
          <Still items={T.balls} geo={BALL_GEO} emissive={0.2} roughness={0.35} physical />
          <Still items={T.sticks} geo={CYL} emissive={0.15} roughness={0.4} />
        </Glow>
      </Pick>
      <Pick id="sidegroup">
        <Glow id="sidegroup" lit={lit}>
          <Still items={S.balls} geo={BALL_GEO} emissive={0.35} roughness={0.35} physical />
          <Still items={S.sticks} geo={CYL} emissive={0.2} />
          {side && <SideOxygen side={side} />}
        </Glow>
      </Pick>
      <Label id="porphyrin" at={[-4.6, 3.6, 0]} side="left" />
      <Label id="magnesium" at={MOL.mgAt} side="above" />
      <Label id="phytol" at={MOL.tailMid} side="right" />
      <Label id="sidegroup" at={MOL.sideC} side="left" />
      <Label id={isB ? "chlb" : "chla"} at={[4.4, -1.2, 0]} side="right" />
    </group>
  );
}

