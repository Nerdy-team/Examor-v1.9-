"use client";
// Photosynthesis, lesson 1 — one photosystem in the thylakoid membrane (1 unit = 1 nm), its proteins drawn as glass so
// the pigments they hold show: the antenna (light-harvesting proteins with chlorophyll a and b and xanthophylls, inner
// antenna proteins with chlorophyll a and carotene) around the reaction centre, where a pair of chlorophyll a faces the
// primary electron acceptor. In the lesson: a photon hits an antenna pigment, the energy hops pigment to pigment to the
// centre's pair, which gives an electron to the acceptor.

import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import * as THREE from "three";
import { clock } from "../../core/clock";
import type { Vec3 } from "../../core/lesson";
import { blobGeometry } from "../../view3d/geometry";
import { Instances, Pen } from "../../view3d/inst";
import { Label } from "../../view3d/Label";
import { Pick } from "../../view3d/Pick";
import { BALL_GEO, ELECTRON_COLOR, Glow, type Item, LHC_COLOR, LIGHT_COLOR, LIPID_COLOR, type LitFn, PSII_COLOR, Still, glassMaterial, seeded } from "../photo/shared";
import { CAROTENE_COLOR, CHLA_COLOR, CHLB_COLOR, XANTHO_COLOR } from "./chroma";
import { electronAt, hopAt, photonAt, span } from "./timing";

export const RC_COLOR = "#7dffb0";
export const ACCEPTOR_COLOR = "#7fa8ff";
const HEAD_Y = 2.6;
const BOX = new THREE.BoxGeometry(1, 1, 1);

interface Lobe {
  c: Vec3;
  r: Vec3;
  color: string;
  kind: "lhc" | "inner" | "core";
}
const LOBES: Lobe[] = [
  { c: [-2.3, 0.3, 0], r: [2.6, 3.4, 3.1], color: PSII_COLOR, kind: "core" },
  { c: [2.3, 0.3, 0], r: [2.6, 3.4, 3.1], color: PSII_COLOR, kind: "core" },
  { c: [-8, 0, 0.4], r: [2.9, 3, 3.4], color: "#9ee05a", kind: "inner" },
  { c: [8, 0, -0.4], r: [2.9, 3, 3.4], color: "#9ee05a", kind: "inner" },
  { c: [-5.5, 0, 9], r: [4.4, 2.6, 3.1], color: LHC_COLOR, kind: "lhc" },
  { c: [5.5, 0, -9], r: [4.4, 2.6, 3.1], color: LHC_COLOR, kind: "lhc" },
  { c: [5.5, 0, 9], r: [4.4, 2.6, 3.1], color: LHC_COLOR, kind: "lhc" },
  { c: [-5.5, 0, -9], r: [4.4, 2.6, 3.1], color: LHC_COLOR, kind: "lhc" },
];

/** the reaction centre's pair of chlorophyll a, and the primary acceptor just above toward the stroma */
export const PAIR: Vec3 = [0, 0.4, 0];
const ACCEPTOR: Vec3 = [1.5, 2, 0.4];
const PLATE_S: Vec3 = [1, 0.09, 1];

interface Pigments {
  chla: Item[];
  chlb: Item[];
  xantho: Item[];
  caro: Item[];
}
const P_ALL: Pigments = (() => {
  const r = seeded(57);
  const out: Pigments = { chla: [], chlb: [], xantho: [], caro: [] };
  const q = () => new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * Math.PI, r() * Math.PI, r() * Math.PI));
  const inside = (L: Lobe): Vec3 => {
    for (;;) {
      const p: Vec3 = [(r() - 0.5) * 2, (r() - 0.5) * 2, (r() - 0.5) * 2];
      if (p[0] ** 2 + p[1] ** 2 + p[2] ** 2 < 1) return [L.c[0] + p[0] * L.r[0] * 0.75, L.c[1] + p[1] * L.r[1] * 0.7, L.c[2] + p[2] * L.r[2] * 0.75];
    }
  };
  for (const L of LOBES) {
    if (L.kind === "lhc") {
      for (let i = 0; i < 12; i++) (i % 3 === 2 ? out.chlb : out.chla).push({ p: inside(L), s: PLATE_S, q: q(), c: i % 3 === 2 ? CHLB_COLOR : CHLA_COLOR });
      for (let i = 0; i < 3; i++) out.xantho.push({ p: inside(L), s: [0.16, 0.16, 2.6], q: q(), c: XANTHO_COLOR });
    } else if (L.kind === "inner") {
      for (let i = 0; i < 13; i++) out.chla.push({ p: inside(L), s: PLATE_S, q: q(), c: CHLA_COLOR });
      for (let i = 0; i < 2; i++) out.caro.push({ p: inside(L), s: [0.16, 0.16, 2.8], q: q(), c: CAROTENE_COLOR });
    } else {
      // accessory chlorophylls of the centre (the pair is drawn on its own)
      for (let i = 0; i < 2; i++) {
        const p = inside(L);
        if (Math.hypot(p[0] - PAIR[0], p[2] - PAIR[2]) > 1.6) out.chla.push({ p, s: PLATE_S, q: q(), c: CHLA_COLOR });
      }
      out.caro.push({ p: inside(L), s: [0.16, 0.16, 2.4], q: q(), c: CAROTENE_COLOR });
    }
  }
  return out;
})();

/** the way the energy goes: from a pigment far out in an antenna protein, each time to a near pigment closer to the
 *  centre, to the pair */
export const HOPS: Vec3[] = (() => {
  const all = [...P_ALL.chla, ...P_ALL.chlb].map((i) => i.p);
  const d0 = (p: Vec3) => Math.hypot(p[0], p[2]);
  let cur = all.filter((p) => p[0] > 3 && p[2] > 6).sort((a, b) => d0(b) - d0(a))[0] ?? all[0];
  const path: Vec3[] = [cur];
  for (let n = 0; n < 20 && d0(cur) > 3.6; n++) {
    const c = cur;
    const next = all.filter((p) => d0(p) < d0(c) - 0.8 && Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]) < 5.5).sort((a, b) => Math.hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2]) - Math.hypot(b[0] - c[0], b[1] - c[1], b[2] - c[2]))[0];
    if (!next) break;
    path.push(next);
    cur = next;
  }
  path.push(PAIR);
  return path;
})();

/** the lipids' heads on both faces, round the photosystem */
const HEADS: Item[] = (() => {
  const out: Item[] = [];
  const st = 1.9;
  for (let x = -17; x <= 17; x += st)
    for (let z = -15; z <= 15; z += st)
      for (const side of [1, -1]) {
        const xx = x + (side < 0 ? st / 2 : 0);
        if (LOBES.some((L) => ((xx - L.c[0]) / (L.r[0] + 0.5)) ** 2 + ((z - L.c[2]) / (L.r[2] + 0.5)) ** 2 < 1)) continue;
        out.push({ p: [xx, side * HEAD_Y, z], s: [0.42, 0.42, 0.42], c: LIPID_COLOR });
      }
  return out;
})();

const glow = new Pen(null);
const V = new THREE.Vector3();
const W = new THREE.Vector3();
const DIR = new THREE.Vector3(-0.2, -1, -0.25).normalize();
const at = (p: Vec3, out = V) => out.set(p[0], p[1], p[2]);

/** the photon, the energy hopping along, the excited pair and its electron */
function Moving() {
  useFrame(() => {
    const t = clock.get().t;
    const tr = span("transfer");
    const ce = span("centre");
    const on = t >= tr.start && t < ce.end;
    if (on) {
      const ph = photonAt(t);
      if (ph < 1) {
        at(HOPS[0]).addScaledVector(DIR, -(1 - ph) * 18);
        W.copy(V).addScaledVector(DIR, 2.4);
        glow.stick(V, W, 0.16, LIGHT_COLOR);
      }
      const h = hopAt(t);
      if (ph >= 1 && h < 1) {
        // the excited pigment, and a fading trail behind it
        const k = h * (HOPS.length - 1);
        const i = Math.min(HOPS.length - 2, Math.floor(k));
        const u = k - i;
        at(HOPS[i]).lerp(W.set(...HOPS[i + 1]), u);
        glow.ball(V, 0.7, "#fff36a");
        for (let j = Math.max(0, i - 3); j <= i; j++) glow.ball(at(HOPS[j], W), 0.6 * (1 - (i - j) * 0.25), "#d7ff7a");
      }
      if (h >= 1) {
        // the pair, excited, then having given its electron away
        const e = electronAt(t);
        glow.ball(at(PAIR), 1.2 + 0.2 * Math.sin(t * 12) * (1 - e), e < 1 ? "#fff36a" : "#ff9f6a");
        if (e > 0) {
          at(PAIR).lerp(W.set(...ACCEPTOR), e);
          glow.ball(V, 0.42, ELECTRON_COLOR);
        }
      }
    }
    glow.done();
  });
  return <Instances tinted kind="ball" max={12} pen={glow} emissive={1.6} opacity={0.9} />;
}

/** the photosystem; in a lesson: its parts lit in turn, the energy passed on to the centre */
export function PhotosystemScene({ lit }: { lit?: LitFn } = {}) {
  const geo = useMemo(() => blobGeometry(1, 0.07, 13, 4), []);
  const mats = useMemo(() => ({ lhc: glassMaterial({ color: LHC_COLOR, opacity: 0.12, rim: 1 }), inner: glassMaterial({ color: "#9ee05a", opacity: 0.12, rim: 1 }), core: glassMaterial({ color: PSII_COLOR, opacity: 0.16, rim: 1.1 }) }), []);
  const glassOf = (kind: Lobe["kind"]) => LOBES.filter((L) => L.kind === kind).map((L, i) => <mesh key={i} geometry={geo} position={L.c} scale={L.r} material={mats[kind]} />);
  const pairQ = useMemo(() => new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI / 2)), []);
  return (
    <group>
      <Pick id="thylakoidmembrane">
        <Glow id="thylakoidmembrane" lit={lit}>
          <Still items={HEADS} geo={BALL_GEO} emissive={0.18} roughness={0.5} opacity={0.45} />
        </Glow>
      </Pick>
      <Glow id="photosystem" lit={lit}>
        <Pick id="antenna" rim={0.5}>
          <Glow id="antenna" lit={lit}>
            {glassOf("lhc")}
            {glassOf("inner")}
          </Glow>
        </Pick>
        <Pick id="reactioncentre">
          <Glow id="reactioncentre" lit={lit}>
            {glassOf("core")}
            <Still
              items={[
                { p: [PAIR[0] - 0.45, PAIR[1], PAIR[2]], s: [1.15, 0.1, 1.15], q: pairQ, c: RC_COLOR },
                { p: [PAIR[0] + 0.45, PAIR[1], PAIR[2]], s: [1.15, 0.1, 1.15], q: pairQ, c: RC_COLOR },
              ]}
              geo={BOX}
              emissive={0.7}
            />
          </Glow>
        </Pick>
        <Pick id="primaryacceptor">
          <Glow id="primaryacceptor" lit={lit}>
            <Still items={[{ p: ACCEPTOR, s: [0.9, 0.09, 0.9], q: pairQ, c: ACCEPTOR_COLOR }]} geo={BOX} emissive={0.6} />
          </Glow>
        </Pick>
        <Pick id="chla">
          <Glow id="chla" lit={lit}>
            <Still items={P_ALL.chla} geo={BOX} emissive={0.5} />
          </Glow>
        </Pick>
        <Pick id="chlb">
          <Glow id="chlb" lit={lit}>
            <Still items={P_ALL.chlb} geo={BOX} emissive={0.5} />
          </Glow>
        </Pick>
        <Pick id="xanthophyll">
          <Glow id="xanthophyll" lit={lit}>
            <Still items={P_ALL.xantho} geo={BOX} emissive={0.5} />
          </Glow>
        </Pick>
        <Pick id="carotene">
          <Glow id="carotene" lit={lit}>
            <Still items={P_ALL.caro} geo={BOX} emissive={0.5} />
          </Glow>
        </Pick>
      </Glow>
      <Pick id="electron">
        <Glow id="electron" lit={lit}>
          <Moving />
        </Glow>
      </Pick>
      <Label id="photosystem" at={[-8, 3.2, -9]} side="left" />
      <Label id="antenna" at={[5.5, 2.6, 9]} side="right" />
      <Label id="reactioncentre" at={[PAIR[0], PAIR[1] + 3.6, PAIR[2]]} side="above" />
      <Label id="primaryacceptor" at={ACCEPTOR} side="right" />
      <Label id="chla" at={P_ALL.chla[0].p} side="left" />
      <Label id="chlb" at={P_ALL.chlb[0].p} side="right" />
      <Label id="xanthophyll" at={P_ALL.xantho[P_ALL.xantho.length - 1].p} side="below" />
      <Label id="carotene" at={P_ALL.caro[0].p} side="below" />
      <Label id="thylakoidmembrane" at={[-18, HEAD_Y, 12]} side="left" />
    </group>
  );
}
