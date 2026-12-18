"use client";
// Photosynthesis, lesson 2 — photosystem II in the thylakoid membrane, close up (1 unit ≈ 1 nm): its core proteins
// (beads, half see-through), the antenna beside it, the water-splitting complex on the lumen side with its Mn₄CaO₅
// cluster, and inside: the P680 pair, the primary acceptor, the relay between the cluster and P680. In the lesson: four
// photons, one after the other; each time P680 gives an electron away (out toward plastoquinone) and takes one back from
// the cluster, which charges up; after four, two waters at the cluster give one O₂ and four H⁺ to the lumen.

import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { clock } from "../../core/clock";
import type { Vec3 } from "../../core/lesson";
import { ramp } from "../../core/math";
import { Instances, Pen } from "../../view3d/inst";
import { Label } from "../../view3d/Label";
import { Pick } from "../../view3d/Pick";
import { BALL_GEO, ELECTRON_COLOR, Glow, type Item, LHC_COLOR, LIGHT_COLOR, LIPID_COLOR, type LitFn, type Lobe, O2_COLOR, OEC_COLOR, PROTON_COLOR, PSII_COLOR, Still, cluster } from "../photo/shared";
import { O2_AT, PHOTON_AT, splitT } from "./timing";

export const P680_COLOR = "#7dffb0";
export const MN_COLOR = "#b26bff";
export const CA_COLOR = "#e8ff5a";
const H_COLOR = "#f2f2f7";
const HEAD_Y = 2.4;
const BOX = new THREE.BoxGeometry(1, 1, 1);

const L = (c: Vec3, r: Vec3, color: string): Lobe => ({ c, r, color });
const CORE: Lobe[] = [L([0, 0, 0], [8, 4.4, 5.6], PSII_COLOR), L([0, 4.9, 0], [5, 1.6, 3.6], "#62e08a")];
const ANT: Lobe[] = [L([-11.5, 0, 0], [3, 3.8, 5.2], LHC_COLOR), L([-1, 0, -9.5], [5.4, 3.8, 3], LHC_COLOR)];
const OEC: Lobe[] = [L([0, -5.8, 0], [4.8, 2.2, 3.4], OEC_COLOR)];
const BEADS = { core: cluster(CORE, 61, 1.05), ant: cluster(ANT, 62, 1.05), oec: cluster(OEC, 63, 1.05) };

/** where things are inside */
export const P680: Vec3 = [0, -0.6, 3.2];
const ACCEPTOR: Vec3 = [3.2, 1.8, 3.4];
const TYRZ: Vec3 = [-1.4, -2.8, 3.4];
export const MN: Vec3 = [-0.6, -4.6, 3.6];
const EXIT: Vec3 = [17, 0.6, 2];
const HIT: Vec3 = [-11.5, 3.6, 0];

/** the Mn₄CaO₅ cluster: a distorted cube of three Mn, one Ca and four O, a fourth Mn hanging off by a fifth O */
const CLUSTER = (() => {
  const s = 1.15;
  const c = (x: number, y: number, z: number): Vec3 => [MN[0] + x * s, MN[1] + y * s, MN[2] + z * s];
  const mn = [c(0, 0, 0), c(1, 1, 0), c(1, 0, 1)];
  const ca = c(0, 1, 1);
  const o = [c(1, 0, 0), c(0, 1, 0), c(0, 0, 1), c(1, 1, 1)];
  const mn4 = c(-1.1, -0.6, -0.4);
  const o5 = c(-0.5, -0.2, -0.3);
  return { mn: [...mn, mn4], ca, o: [...o, o5] };
})();

/** the lipids' heads on both faces, none where a protein is */
const HEADS: Item[] = (() => {
  const out: Item[] = [];
  const st = 1.6;
  const holes = [...CORE, ...ANT];
  for (let x = -24; x <= 24; x += st)
    for (let z = -13; z <= 13; z += st)
      for (const side of [1, -1]) {
        const xx = x + (side < 0 ? st / 2 : 0);
        if (holes.some((h) => ((xx - h.c[0]) / (h.r[0] + 0.6)) ** 2 + ((z - h.c[2]) / (h.r[2] + 0.6)) ** 2 < 1)) continue;
        // a window in front of PSII, so its inside shows
        if (z > 2 && Math.abs(xx) < 13) continue;
        out.push({ p: [xx, side * HEAD_Y, z], s: [0.7, 0.7, 0.7], c: LIPID_COLOR });
      }
  return out;
})();

/** the two waters' way from the lumen to the cluster, and where the O₂ and the H⁺ go */
const WATER_FROM: Vec3[] = [
  [-6, -14, 6],
  [4, -15, 5],
];
const WATER_AT: Vec3[] = [
  [MN[0] - 1.4, MN[1] - 1.3, MN[2] + 0.6],
  [MN[0] + 1.2, MN[1] - 1.5, MN[2] + 0.7],
];
const O2_TO: Vec3 = [6, -15, 6];
const H_TO: Vec3[] = [
  [-9, -11, 7],
  [-3, -13, 9],
  [5, -12, 9],
  [10, -10, 6],
];

const moving = new Pen(null);
const glow = new Pen(null);
const light = new Pen(null);
const V = new THREE.Vector3();
const W = new THREE.Vector3();
const at = (p: Vec3, out = V) => out.set(p[0], p[1], p[2]);
const lerpP = (a: Vec3, b: Vec3, k: number, out = V) => out.set(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k);
const sm = (k: number) => k * k * (3 - 2 * k);

/** a water molecule (O with two H) at a point */
function water(p: THREE.Vector3) {
  moving.ball(p, 0.5, O2_COLOR);
  moving.ball(W.set(p.x + 0.45, p.y - 0.35, p.z), 0.3, H_COLOR);
  moving.ball(W.set(p.x - 0.45, p.y - 0.35, p.z), 0.3, H_COLOR);
}

function Moving() {
  useFrame(() => {
    const s = splitT(clock.get().t);
    let refilled = 0;
    PHOTON_AT.forEach((h) => {
      // the photon falling on the antenna
      const f = ramp(s, h - 0.7, h);
      if (f > 0 && f < 1) {
        at(HIT).add(W.set(-10, 14, 3).multiplyScalar(1 - f));
        const end = W.copy(V).add(new THREE.Vector3(1.4, -2, -0.4));
        light.stick(V, end, 0.22, LIGHT_COLOR);
      }
      // the energy to P680, P680 flashing
      const e = ramp(s, h, h + 0.35);
      if (e > 0 && e < 1) glow.ball(lerpP(HIT, P680, e), 0.7, "#fff36a");
      const flash = ramp(s, h + 0.3, h + 0.45) * (1 - ramp(s, h + 0.8, h + 1.1));
      if (flash > 0) glow.ball(at(P680), 1.1 * flash + 0.3, "#fff36a");
      // its electron: to the acceptor, then out toward plastoquinone
      const out = ramp(s, h + 0.4, h + 1.6);
      if (out > 0 && out < 1) glow.ball(out < 0.3 ? lerpP(P680, ACCEPTOR, out / 0.3) : lerpP(ACCEPTOR, EXIT, (out - 0.3) / 0.7), 0.65, ELECTRON_COLOR);
      // one back from the cluster, through the relay, to P680
      const back = ramp(s, h + 0.7, h + 1.5);
      if (back > 0 && back < 1) glow.ball(back < 0.5 ? lerpP(MN, TYRZ, back / 0.5) : lerpP(TYRZ, P680, (back - 0.5) / 0.5), 0.65, ELECTRON_COLOR);
      if (back >= 1) refilled++;
    });
    // the cluster charging up (one step per electron given), let go when the O₂ is formed
    const charge = s >= O2_AT ? 0 : refilled / 4;
    for (const p of CLUSTER.mn) glow.ball(at(p), 0.55 + 0.3 * charge, charge > 0 ? "#e3b3ff" : MN_COLOR);
    // the two waters: come to the cluster, then split
    const come = sm(ramp(s, 2, 5));
    const split = ramp(s, O2_AT, O2_AT + 2.6);
    if (s < O2_AT) WATER_FROM.forEach((f, i) => water(lerpP(f, WATER_AT[i], come)));
    else {
      // O₂ leaves into the lumen, four H⁺ spread out
      const mid = lerpP(WATER_AT[0], WATER_AT[1], 0.5, new THREE.Vector3());
      lerpP([mid.x, mid.y, mid.z], O2_TO, sm(split));
      moving.ball(W.set(V.x - 0.42, V.y, V.z), 0.5, O2_COLOR);
      moving.ball(W.set(V.x + 0.42, V.y, V.z), 0.5, O2_COLOR);
      H_TO.forEach((h, i) => glow.ball(lerpP(WATER_AT[i % 2], h, sm(split)), 0.36, PROTON_COLOR));
    }
    moving.done();
    glow.done();
    light.done();
  });
  return (
    <group>
      <Pick id="water">
        <Instances tinted kind="ball" max={20} pen={moving} emissive={0.45} />
      </Pick>
      <Pick id="electron">
        <Instances tinted kind="ball" max={30} pen={glow} emissive={1.4} />
      </Pick>
      <Pick id="photon">
        <Instances tinted kind="stick" max={4} pen={light} emissive={1.6} />
      </Pick>
    </group>
  );
}

/** photosystem II close up; in a lesson: its parts lit in turn, water split */
export function PsiiScene({ lit }: { lit?: LitFn } = {}) {
  const plate = (p: Vec3, color: string, w = 1.9): Item => ({ p, s: [w, 0.12, w], q: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI / 2)), c: color });
  return (
    <group>
      <Pick id="thylakoidmembrane">
        <Glow id="thylakoidmembrane" lit={lit}>
          <Still items={HEADS} geo={BALL_GEO} emissive={0.2} roughness={0.35} glass={0.3} />
          <mesh>
            <boxGeometry args={[48, HEAD_Y * 1.5, 26]} />
            <meshStandardMaterial color="#c9a85a" transparent opacity={0.3} depthWrite={false} emissive="#6b5320" emissiveIntensity={0.4} />
          </mesh>
        </Glow>
      </Pick>
      <Pick id="psii">
        <Glow id="psii" lit={lit}>
          <Still items={BEADS.core} geo={BALL_GEO} emissive={0.28} roughness={0.3} glass={0.5} opacity={0.22} />
        </Glow>
      </Pick>
      <Pick id="antenna">
        <Glow id="antenna" lit={lit}>
          <Still items={BEADS.ant} geo={BALL_GEO} emissive={0.28} roughness={0.3} glass={0.35} />
        </Glow>
      </Pick>
      <Pick id="oec">
        <Glow id="oec" lit={lit}>
          <Still items={BEADS.oec} geo={BALL_GEO} emissive={0.28} roughness={0.3} glass={0.5} opacity={0.28} />
        </Glow>
      </Pick>
      <Pick id="p680">
        <Glow id="p680" lit={lit}>
          <Still items={[plate([P680[0] - 0.45, P680[1], P680[2]], P680_COLOR), plate([P680[0] + 0.45, P680[1], P680[2]], P680_COLOR), plate(ACCEPTOR, "#7fa8ff", 1.4), plate(TYRZ, "#ffd27a", 1.1)]} geo={BOX} emissive={0.9} />
        </Glow>
      </Pick>
      <Pick id="mncluster">
        <Glow id="mncluster" lit={lit}>
          <Still items={[{ p: CLUSTER.ca, s: [0.58, 0.58, 0.58], c: CA_COLOR }, ...CLUSTER.o.map((p): Item => ({ p, s: [0.38, 0.38, 0.38], c: O2_COLOR }))]} geo={BALL_GEO} emissive={0.5} />
        </Glow>
      </Pick>
      <Glow id="water" lit={lit}>
        <Glow id="proton" lit={lit}>
          <Moving />
        </Glow>
      </Glow>
      <Label id="psii" at={[4, 6.6, 0]} side="above" />
      <Label id="antenna" at={[-11.5, 4, 3]} side="left" />
      <Label id="p680" at={P680} side="right" />
      <Label id="oec" at={[3.6, -7.6, 2]} side="right" />
      <Label id="mncluster" at={MN} side="left" />
      <Label id="water" at={WATER_AT[0]} side="left" />
      <Label id="o2" at={O2_TO} side="right" />
      <Label id="proton" at={H_TO[0]} side="left" />
      <Label id="electron" at={[10, 1.2, 2]} side="above" />
      <Label id="stroma" at={[-20, 9, 0]} side="right" />
      <Label id="lumen" at={[-20, -10, 0]} side="right" />
      <Label id="thylakoidmembrane" at={[18, -HEAD_Y, 12]} side="below" />
    </group>
  );
}
