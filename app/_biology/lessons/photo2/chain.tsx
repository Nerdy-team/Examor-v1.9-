"use client";
// Photosynthesis, lesson 2 — the thylakoid membrane and its chain, driven by the lesson (the style preview's proteins:
// PSII with its antenna and water-splitting complex, cytochrome b6f, PSI, the NADP⁺ reductase, ATP synthase; lipid heads
// on both faces, the disc's other face below the lumen). Before the electron-path step nothing moves; in it, one
// electron goes the whole way, carried by plastoquinone, plastocyanin and ferredoxin, light lifting it at PSII and at
// PSI, and NADP⁺ becomes NADPH; after it, electrons keep flowing. In the pumping step, H⁺ pile up in the lumen (from
// water split at PSII, and carried in by plastoquinone through b6f), then go back out through ATP synthase, which turns
// and makes ATP. While it all runs, water comes to PSII and O₂ leaves; in the Z step one electron, bigger, makes the
// trip again among the others.

import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { clock } from "../../core/clock";
import type { Vec3 } from "../../core/lesson";
import { Instances, Pen } from "../../view3d/inst";
import { Label } from "../../view3d/Label";
import { Pick } from "../../view3d/Pick";
import { ATP_COLOR, BALL_GEO, CF0_COLOR, ELECTRON_COLOR, FD_COLOR, Glow, LIGHT_COLOR, type LitFn, NADPH_COLOR, O2_COLOR, PC_COLOR, PQ_COLOR, PROTON_COLOR, Still } from "../photo/shared";
import { BEADS, FLOOR, HEAD_Y, HEADS, HX, X } from "../photo/thylakoid";
import { lumenAt, nadphAt, span, TRIP_AT, tripAt, turningAt } from "./timing";
import { Z, zPoint } from "./zscheme";

const moving = new Pen(null);
const glow = new Pen(null);
const protons = new Pen(null);
const light = new Pen(null);
const rotor = new Pen(null);
const V = new THREE.Vector3();
const W = new THREE.Vector3();
const P = { x: 0, y: 0, z: 0 };
const sm = (k: number) => k * k * (3 - 2 * k);
const clamp01 = (k: number) => Math.min(1, Math.max(0, k));
const lerpTo = (a: Vec3, b: Vec3, k: number, out = V) => out.set(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k);
const pong = (k: number) => (k < 0.5 ? k * 2 : 2 - k * 2);

// the carriers' two places: by the complex they take electrons from, by the one they give them to
const PQ_WAY: [Vec3, Vec3] = [
  [X.psii + 9, 0.2, 2],
  [X.b6f - 5.5, 0.2, 2],
];
const PC_WAY: [Vec3, Vec3] = [
  [X.b6f + 1, -9, 0],
  [X.psi - 3, -9, 0],
];
const FD_WAY: [Vec3, Vec3] = [
  [X.psi + 3, 9.4, -1],
  [X.fnr - 3.5, 9.4, -1],
];
const NADP_AT: Vec3 = [X.fnr + 4, 12.5, 0];
/** H⁺ piled up in the lumen (fixed places, drifting) */
const LUMEN_H = Array.from({ length: 34 }, (_, i) => ({ x: -HX + 6 + ((i * 37.7) % (HX * 2 - 12)), y: -8 - ((i * 5.3) % 8), z: -14 + ((i * 11.3) % 28) }));

function pq(at: THREE.Vector3, turn: number) {
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    moving.ball(W.set(at.x + Math.cos(a) * 0.75, at.y + Math.sin(a) * 0.75, at.z), 0.42, PQ_COLOR);
  }
  for (let i = 1; i <= 5; i++) moving.ball(W.set(at.x + Math.cos(turn) * (0.6 + i * 0.75), at.y - 0.25 * i, at.z + Math.sin(turn) * 0.4 * i), 0.34, "#e0b800");
}
function blob(at: THREE.Vector3, r: number, color: string, seed: number) {
  for (let i = 0; i < 14; i++) {
    const a = i * 2.39996 + seed;
    const y = 1 - (2 * (i + 0.5)) / 14;
    const s = Math.sqrt(1 - y * y);
    moving.ball(W.set(at.x + Math.cos(a) * s * r * 0.7, at.y + y * r * 0.7, at.z + Math.sin(a) * s * r * 0.7), r * 0.48, color);
  }
}
/** a photon falling onto an antenna (k 0 high, 1 arrived) */
function photon(tx: number, tz: number, k: number) {
  if (k <= 0 || k >= 1) return;
  V.set(tx - 18 * (1 - k), 4 + 26 * (1 - k), tz + 5 * (1 - k));
  W.set(V.x + 1.6, V.y - 2.4, V.z - 0.4);
  light.stick(V, W, 0.3, LIGHT_COLOR);
}

function Moving() {
  useFrame(() => {
    const t = clock.get().t;
    const trip = tripAt(t);
    const flowing = t >= span("electronpath").end;
    const s = t - span("electronpath").start;
    if (flowing) {
      // water to PSII's lumen side, O₂ away into the lumen
      for (let i = 0; i < 3; i++) {
        const k = (t * 0.2 + i / 3) % 1;
        V.set(X.psii - 6 + i * 3, -16 + 8 * k, 2 - i * 2);
        moving.ball(V, 0.6, O2_COLOR);
        moving.ball(W.set(V.x + 0.6, V.y - 0.45, V.z), 0.36, "#f2f2f7");
        moving.ball(W.set(V.x - 0.6, V.y - 0.45, V.z), 0.36, "#f2f2f7");
        const j = (t * 0.15 + i / 3) % 1;
        V.set(X.psii + 5 + j * 10, -9 - j * 6, -2 + i);
        moving.ball(W.set(V.x - 0.45, V.y, V.z), 0.55, O2_COLOR);
        moving.ball(W.set(V.x + 0.45, V.y, V.z), 0.55, O2_COLOR);
      }
      // the electron followed along the Z
      if (t >= span("zfollow").start && t < span("zfollow").end && trip >= 0 && trip < Z.length - 1) {
        zPoint(trip, P);
        const jump = (trip > 0 && trip < 1) || (trip > 6 && trip < 7);
        glow.ball(V.set(P.x, P.y, P.z), jump ? 2.4 : 1.9, jump ? "#ffffff" : "#ffe14d");
        const z = t - span("zfollow").start;
        photon(X.psii - 3, 9, clamp01((z - (TRIP_AT[0] - 0.4)) / 0.9));
        photon(X.psi, -8.8, clamp01((z - (TRIP_AT[6] - 0.3)) / 0.9));
      }
      // electrons keep coming along the whole chain, light on both antennas
      for (let i = 0; i < 6; i++) {
        zPoint((t * 0.6 + (i * Z.length) / 6) % (Z.length - 1), P);
        glow.ball(V.set(P.x, P.y, P.z), 1.2, ELECTRON_COLOR);
      }
      photon(X.psii - 3, 9, (t * 0.45) % 1);
      photon(X.psi, -8.8, (t * 0.45 + 0.5) % 1);
      pq(lerpTo(PQ_WAY[0], PQ_WAY[1], sm(pong((t * 0.11) % 1))), t * 0.8);
      blob(lerpTo(PC_WAY[0], PC_WAY[1], sm(pong((t * 0.09) % 1))), 1.6, PC_COLOR, 1);
      blob(lerpTo(FD_WAY[0], FD_WAY[1], sm(pong((t * 0.12 + 0.3) % 1))), 1.5, FD_COLOR, 2);
    } else {
      // the trip: light onto PSII, then onto PSI, just before each jump
      photon(X.psii - 3, 9, clamp01((s - (TRIP_AT[0] - 0.4)) / 0.9));
      photon(X.psi, -8.8, clamp01((s - (TRIP_AT[6] - 0.3)) / 0.9));
      if (trip >= 0 && trip < Z.length - 1) {
        zPoint(trip, P);
        const jump = (trip > 0 && trip < 1) || (trip > 6 && trip < 7);
        glow.ball(V.set(P.x, P.y, P.z), jump ? 1.8 : 1.35, jump ? "#fff36a" : ELECTRON_COLOR);
      }
      // a new electron for P680, from water, once it has given its own
      const refill = clamp01((s - 1.6) / 1.2);
      if (refill > 0 && refill < 1) glow.ball(lerpTo([X.psii - 2, -9, 2], Z[0].at, refill), 1, ELECTRON_COLOR);
      // the carriers, each carrying the electron along its stretch
      pq(lerpTo(PQ_WAY[0], PQ_WAY[1], sm(clamp01(trip - 2))), t * 0.3);
      blob(lerpTo(PC_WAY[0], PC_WAY[1], sm(clamp01(trip - 4))), 1.6, PC_COLOR, 1);
      blob(lerpTo(FD_WAY[0], FD_WAY[1], sm(clamp01(trip - 7))), 1.5, FD_COLOR, 2);
    }
    // NADP⁺ waiting by the reductase; NADPH once it has its electrons, going off into the stroma
    const n = flowing ? 1 : nadphAt(t);
    const away = flowing ? ((t * 0.14) % 1) * 0.8 : n;
    V.set(NADP_AT[0] + away * 8, NADP_AT[1] + away * 4, NADP_AT[2]);
    for (let b = 0; b < 5; b++) moving.ball(W.set(V.x + b * 0.7, V.y + Math.sin(b) * 0.3, V.z), 0.38, n > 0.5 ? NADPH_COLOR : "#b07ab0");
    // H⁺: piled up in the lumen as the chain pumps them in, out again through ATP synthase once it turns
    const lumen = lumenAt(t);
    const turn = turningAt(t);
    const pumping = t >= span("pumping").start;
    const piled = Math.round(LUMEN_H.length * lumen);
    for (let i = 0; i < piled; i++) {
      const h = LUMEN_H[i];
      const a = t * 0.6 + h.x;
      protons.ball(V.set(h.x + Math.sin(a) * 1.5, h.y + Math.sin(a * 1.3) * 0.8, h.z + Math.cos(a * 0.9) * 1.5), 0.55, PROTON_COLOR);
    }
    if (pumping)
      for (let i = 0; i < 3; i++) {
        // carried in through b6f, from the stroma side down into the lumen
        const k = (t * 0.3 + i / 3) % 1;
        protons.ball(V.set(X.b6f + 2 + i, 9 - 17 * k, 2.5 - i), 0.55, PROTON_COLOR);
        // set free by water at PSII's lumen side
        const j = (t * 0.25 + i / 3) % 1;
        protons.ball(V.set(X.psii - 2 + i * 2 + j * 4, -8 - j * 3, 2 - i), 0.55, PROTON_COLOR);
      }
    if (turn > 0.05)
      for (let i = 0; i < 3; i++) {
        // out through the synthase, up into the stroma
        const j = (t * 0.28 + i / 3) % 1;
        protons.ball(V.set(X.atp + 3.2 * Math.cos(t * 3 + i * 2), -9 + 18 * j, 3.2 * Math.sin(t * 3 + i * 2)), 0.55, PROTON_COLOR);
        // ADP + Pi leave the head as ATP
        const k = (t * 0.18 + i / 3) % 1;
        V.set(X.atp + 4 + k * 12, 16 + k * 8, -3 + i * 3);
        for (let b = 0; b < 3; b++) moving.ball(W.set(V.x + b * 0.75, V.y, V.z), 0.42, b === 2 && k < 0.1 ? "#ffffff" : ATP_COLOR);
      }
    light.done();
    glow.done();
    protons.done();
    moving.done();
    // ATP synthase's rotor: still, until the H⁺ going out turn it
    const a0 = t * 1.6 * turn;
    for (let i = 0; i < 14; i++) {
      const a = a0 + (i / 14) * Math.PI * 2;
      for (const y of [-2.4, -0.8, 0.8, 2.4]) rotor.ball(V.set(X.atp + Math.cos(a) * 3.2, y, Math.sin(a) * 3.2), 0.95, i % 2 ? CF0_COLOR : "#c48f10");
    }
    for (let y = 3; y <= 12.5; y += 1.1) rotor.ball(V.set(X.atp + Math.cos(a0) * 0.6 * (y / 12), y, Math.sin(a0) * 0.6 * (y / 12)), 0.85, "#7d6bff");
    rotor.done();
  });
  return (
    <group>
      <Instances tinted kind="stick" max={16} pen={light} emissive={1.5} />
      <Pick id="electron">
        <Instances tinted kind="ball" max={22} pen={glow} emissive={1.3} />
      </Pick>
      <Pick id="proton">
        <Instances tinted kind="ball" max={50} pen={protons} emissive={0.9} />
      </Pick>
      <Instances tinted kind="ball" max={130} pen={moving} emissive={0.45} />
      <Pick id="atpsynthase">
        <Instances tinted kind="ball" max={80} pen={rotor} emissive={0.35} />
      </Pick>
    </group>
  );
}

/** the thylakoid membrane and its chain; in a lesson: its parts lit in turn */
export function ChainScene({ lit }: { lit?: LitFn } = {}) {
  const S = (id: string, items: typeof BEADS.psii) => (
    <Pick id={id}>
      <Glow id={id} lit={lit}>
        <Still items={items} geo={BALL_GEO} emissive={0.28} roughness={0.3} glass={0.35} />
      </Glow>
    </Pick>
  );
  return (
    <group>
      <Pick id="thylakoidmembrane">
        <Glow id="thylakoidmembrane" lit={lit}>
          <Still items={HEADS} geo={BALL_GEO} emissive={0.2} roughness={0.3} glass={0.3} />
          <mesh>
            <boxGeometry args={[HX * 2, HEAD_Y * 1.5, 34]} />
            <meshStandardMaterial color="#c9a85a" transparent opacity={0.35} depthWrite={false} emissive="#6b5320" emissiveIntensity={0.4} />
          </mesh>
        </Glow>
      </Pick>
      <Pick id="lumen">
        <Still items={FLOOR} geo={BALL_GEO} emissive={0.12} opacity={0.35} />
      </Pick>
      {S("psii", BEADS.psii)}
      {S("antenna", BEADS.lhc)}
      {S("oec", BEADS.oec)}
      {S("b6f", BEADS.b6f)}
      {S("psi", BEADS.psi)}
      {S("fnr", BEADS.fnr)}
      {S("atpsynthase", BEADS.atp)}
      <Glow id="pq" lit={lit}>
        <Glow id="pc" lit={lit}>
          <Glow id="fd" lit={lit}>
            <Glow id="nadph" lit={lit}>
              <Glow id="electron" lit={lit}>
                <Glow id="photon" lit={lit}>
                  <Glow id="proton" lit={lit}>
                    <Glow id="atp" lit={lit}>
                      <Glow id="water" lit={lit}>
                        <Glow id="o2" lit={lit}>
                          <Moving />
                        </Glow>
                      </Glow>
                    </Glow>
                  </Glow>
                </Glow>
              </Glow>
            </Glow>
          </Glow>
        </Glow>
      </Glow>
      <Label id="psii" at={[X.psii + 3, 6.6, 3]} side="above" />
      <Label id="antenna" at={[X.psii - 11, 3.8, 3]} side="left" />
      <Label id="oec" at={[X.psii - 3, -8, 3]} side="left" />
      <Label id="pq" at={[X.psii + 16, 1.2, 4]} side="above" />
      <Label id="b6f" at={[X.b6f, 6.4, 2]} side="above" />
      <Label id="pc" at={[(X.b6f + X.psi) / 2, -11, 1]} side="below" />
      <Label id="psi" at={[X.psi + 2, 7.2, 2]} side="above" />
      <Label id="fd" at={[X.psi + 8, 11.5, 0]} side="above" />
      <Label id="fnr" at={[X.fnr + 2.5, 8.6, 2]} side="right" />
      <Label id="nadph" at={[NADP_AT[0] + 2, NADP_AT[1] + 1.5, 0]} side="above" />
      <Label id="atpsynthase" at={[X.atp - 3.5, 15, 3]} side="left" />
      <Label id="electron" at={[X.b6f - 7, 1.2, 2]} side="below" />
      <Label id="proton" at={[X.atp - 14, -12, 6]} side="below" />
      <Label id="water" at={[X.psii - 6, -15, 2]} side="left" />
      <Label id="o2" at={[X.psii + 14, -14.5, -1]} side="below" />
      <Label id="atp" at={[X.atp + 13, 22, 3]} side="right" />
      <Label id="stroma" at={[-HX + 8, 12, 0]} side="right" />
      <Label id="lumen" at={[-HX + 8, -11, 0]} side="right" />
      <Label id="thylakoidmembrane" at={[HX - 16, -HEAD_Y, 17]} side="below" />
    </group>
  );
}
