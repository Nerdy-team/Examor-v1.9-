"use client";
// Self and non-self — skin grafts in mice (a diagram, not to scale). Each graft is an operation: a scalpel cuts a
// rounded square of skin out of the receiving mouse's back (strain A), the piece is lifted away and leaves a raw bed;
// the scalpel cuts the same square out of the donor's back; the donor's piece is peeled up, carried over, laid in the
// bed and stitched round its edge. Then the days: of its own strain, it heals (the fur grows on it, the stitches come
// out); of strain B, it swells and reddens with the skin round it, darkens to a scab and falls off with its stitches
// (rejected in about 10 days, lymphocytes gathering round it); again of strain B, the same in about 5 days (the body
// remembers); of strain C, in about 10 days (each strain recognised on its own).

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, useSyncExternalStore } from "react";
import * as THREE from "three";
import { clock } from "../../core/clock";
import type { Tx, Vec3 } from "../../core/lesson";
import { clamp, ramp, seg, smooth } from "../../core/math";
import { tx, useLang } from "../../i18n";
import { Instances, MovingLabel, Pen, textMaterial } from "../../view3d/inst";
import { Pick } from "../../view3d/Pick";
import { Rodent } from "../dna/mouse";
import { edge, lay, rim, sheet, type Sheet, surf, TOP } from "./surgery";
import { DAYS, GRAFTS, graftAt, graftState, type Strain } from "./timing";

export const STRAIN_COLOR: Record<Strain, string> = { A: "#ecebe8", B: "#8b6b4a", C: "#3a3a3c" };
export const SUTURE_COLOR = "#2f7bff";
export const STEEL = "#d9dee5";
const INFLAMED = new THREE.Color("#d0402f");
const SCAB = new THREE.Color("#6a2a16");
const BED = "#c0434b";
const DERMIS = "#e9a4a0";
const CUT = "#8a1520";
const SCAR = new THREE.Color("#e8a3a0");

const RECIPIENT: Vec3 = [3, 0, 0];
const DONOR: Vec3 = [-9, 0, -1.5];
const STITCHES = 16;
const SEGS = 56;
/** the operation's parts (fractions of it) */
const OP = { cutBed: [0.05, 0.25], liftBed: [0.25, 0.33], toDonor: [0.25, 0.36], cutGraft: [0.36, 0.58], peel: [0.58, 0.66], stitch: [0.82, 1] } as const;

/** the graft's raising: its thickness over the skin, and swelling (up in the middle, the skin round it raised too) */
const lift = (swell: number) => (rho: number) => (rho <= 1 ? 0.008 + swell * (0.2 + 0.12 * (1 - rho * rho)) : 0.006 + swell * 0.2 * Math.pow(clamp((1.7 - rho) / 0.7), 2));

// the sheets (built once, on first use; the graft's top and the swollen skin round it are laid again as they swell)
let built: { top: Sheet; under: THREE.BufferGeometry; side: THREE.BufferGeometry; bed: THREE.BufferGeometry; skirt: Sheet; piece: THREE.BufferGeometry } | null = null;
function sheets() {
  if (built) return built;
  const top = sheet(0, 1, 8, SEGS);
  const under = sheet(0, 1, 6, SEGS);
  lay(under, () => -0.06);
  const bed = sheet(0, 1, 6, SEGS);
  lay(bed, () => 0.004);
  const piece = sheet(0, 1, 6, SEGS);
  lay(piece, () => 0.008);
  const skirt = sheet(1, 1.7, 6, SEGS);
  built = { top, under: under.geo, side: rim(SEGS, 0.008, 0.06), bed: bed.geo, skirt, piece: piece.geo };
  return built;
}

const pens = { cuts: new Pen(null), stitches: new Pen(null), knots: new Pen(null), hairs: new Pen(null), cells: new Pen(null) };
const P = new THREE.Vector3();
const N = new THREE.Vector3();
const Q = new THREE.Vector3();
const M = new THREE.Vector3();
const O = new THREE.Vector3();
const T = new THREE.Vector3();
const X = new THREE.Vector3();
const Y = new THREE.Vector3();
const Z = new THREE.Vector3();
const BASIS = new THREE.Matrix4();
const FUR = new THREE.Color();
const COL = new THREE.Color();
const rnd = (i: number, k: number) => {
  const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

/** a point of the graft's edge (s: 0 … 1 round it) on a mouse at `at`, and the way round there */
function edgeAt(at: Vec3, s: number, out: THREE.Vector3, tan: THREE.Vector3, off = 0.012) {
  const [u, v] = edge(s);
  const [u2, v2] = edge(s + 0.004);
  surf(u2, v2, off, tan, N);
  surf(u, v, off, out, N);
  tan.sub(out).normalize();
  return out.add(Q.set(...at));
}

/** the incision drawn so far (k: 0 … 1 round the edge) on the mouse at `at` */
function incision(at: Vec3, k: number) {
  const n = 64;
  const m = Math.floor(k * n);
  for (let i = 0; i < m; i++) {
    edgeAt(at, i / n, P, T);
    edgeAt(at, (i + 1) / n, O, T);
    pens.cuts.stick(P, O, 0.02, CUT);
  }
}

const stepSnap = () => graftAt(clock.get().t).step;
const useGraftStep = () => useSyncExternalStore(clock.subscribe, stepSnap, () => "same" as const);

export function GraftsScene() {
  const step = useGraftStep();
  const donor = GRAFTS[step].donor;
  const S = sheets();
  const ref = useRef<{
    donor: THREE.Group | null;
    graft: THREE.Group | null;
    piece: THREE.Group | null;
    bedR: THREE.Mesh | null;
    bedD: THREE.Mesh | null;
    skirt: THREE.Mesh | null;
    scalpel: THREE.Group | null;
    graftMat: THREE.MeshPhysicalMaterial | null;
    swell: number;
  }>({ donor: null, graft: null, piece: null, bedR: null, bedD: null, skirt: null, scalpel: null, graftMat: null, swell: -1 });
  useFrame(() => {
    const r = ref.current;
    const t = clock.get().t;
    const { step: s, day, moved, op } = graftAt(t);
    const g = GRAFTS[s];
    const state = graftState(g.rejectDay, day);
    const done = op >= 1;
    // the donor: there for the operation, then away
    if (r.donor) {
      const away = ramp(day, 0.2, 1.5);
      r.donor.position.set(DONOR[0] - away * 6, DONOR[1], DONOR[2]);
      r.donor.scale.setScalar(Math.max(0.001, 1 - away));
      r.donor.visible = away < 0.99;
    }
    // the receiver's own piece of skin: cut round, lifted off, thrown aside
    if (r.piece) {
      const k = seg(op, OP.liftBed[0], OP.liftBed[1]);
      r.piece.position.set(RECIPIENT[0] + TOP.x + k * 3.5, RECIPIENT[1] + TOP.y + smooth(k) * 2.5, RECIPIENT[2] + TOP.z + k);
      r.piece.rotation.set(k * 0.8, 0, -k * 1.4);
      r.piece.scale.setScalar(Math.max(0.001, 1 - smooth(k)));
      r.piece.visible = k < 0.99;
    }
    // the graft: on the donor, peeled up, carried over, laid in the bed; then healing, or rejected and falling off
    const fall = ramp(state, 1, 2);
    // the bed: raw until the graft covers it; bare again once a rejected graft has fallen, healing pink over the days
    if (r.bedR) {
      r.bedR.visible = op >= OP.liftBed[0] && (op < OP.stitch[0] || fall > 0.5);
      const heal = g.rejectDay === null ? 0 : ramp(day, g.rejectDay + 1.5, DAYS);
      (r.bedR.material as THREE.MeshStandardMaterial).color.set(BED).lerp(SCAR, heal * 0.8);
    }
    if (r.bedD) r.bedD.visible = op >= OP.peel[0];
    if (r.graft) {
      const peel = seg(op, OP.peel[0], OP.peel[1]);
      const c = smooth(moved);
      r.graft.position.set(DONOR[0] + (RECIPIENT[0] - DONOR[0]) * c + TOP.x, TOP.y + peel * 0.5 * (1 - c) + Math.sin(c * Math.PI) * 2.6, DONOR[2] + (RECIPIENT[2] - DONOR[2]) * c + TOP.z);
      r.graft.rotation.set(fall * 1.2, 0, 0.35 * peel * (1 - c) + fall * 0.6);
      r.graft.position.y -= fall * 2.5;
      r.graft.position.z += fall * 1.5;
      r.graft.visible = op >= OP.cutGraft[0] && fall < 0.98;
    }
    // swelling: the graft and the skin round it raised and reddened (rejection); a little, after the operation
    const swell = !done ? 0 : g.rejectDay === null ? 0.3 * (1 - ramp(day, 1, 4)) : ramp(state, 0, 0.45) * (1 - ramp(state, 0.75, 1.3));
    if (Math.abs(swell - r.swell) > 0.002) {
      r.swell = swell;
      lay(S.top, lift(swell));
      lay(S.skirt, lift(swell));
    }
    if (r.skirt) {
      r.skirt.visible = swell > 0.01;
      const cols = S.skirt.geo.getAttribute("color") as THREE.BufferAttribute;
      FUR.set(STRAIN_COLOR.A);
      for (let i = 0; i < cols.count; i++) {
        const w = 1 - (S.skirt.uvr[i * 3 + 2] - 1) / 0.7;
        COL.copy(FUR).lerp(INFLAMED, clamp(swell * 1.6) * w * w * 0.9);
        cols.setXYZ(i, COL.r, COL.g, COL.b);
      }
      cols.needsUpdate = true;
    }
    if (r.graftMat) {
      COL.set(STRAIN_COLOR[g.donor])
        .lerp(INFLAMED, g.rejectDay === null ? swell * 0.5 : ramp(state, 0, 0.5) * 0.85)
        .lerp(SCAB, ramp(state, 0.5, 1));
      r.graftMat.color.copy(COL);
    }
    // the scalpel: round the receiver's square, over to the donor, round its square, away
    const sc = r.scalpel;
    if (sc) {
      const on = op > 0 && op < OP.peel[1];
      sc.visible = on;
      if (on) {
        if (op < OP.cutBed[0]) {
          edgeAt(RECIPIENT, 0, P, T, -0.01);
          P.y += 2 * (1 - seg(op, 0, OP.cutBed[0]));
        } else if (op < OP.cutBed[1]) edgeAt(RECIPIENT, seg(op, OP.cutBed[0], OP.cutBed[1]), P, T, -0.01);
        else if (op < OP.cutGraft[0]) {
          const k = seg(op, OP.toDonor[0] + 0.0, OP.cutGraft[0]);
          edgeAt(RECIPIENT, 0.999, M, T, -0.01);
          edgeAt(DONOR, 0, P, T, -0.01);
          P.lerp(M, 1 - smooth(k));
          P.y += Math.sin(k * Math.PI) * 2.5;
        } else if (op < OP.cutGraft[1]) edgeAt(DONOR, seg(op, OP.cutGraft[0], OP.cutGraft[1]), P, T, -0.01);
        else {
          edgeAt(DONOR, 0.999, P, T, -0.01);
          P.y += seg(op, OP.peel[0], OP.peel[1]) * 3;
        }
        sc.position.copy(P);
        // the blade upright, along the cut; the handle up and back
        N.set(0, 1, 0);
        X.copy(T).multiplyScalar(-Math.cos(0.95)).addScaledVector(N, Math.sin(0.95)).normalize();
        Z.crossVectors(N, T).normalize();
        Y.crossVectors(Z, X).normalize();
        BASIS.makeBasis(X, Y, Z);
        sc.quaternion.setFromRotationMatrix(BASIS);
      }
    }
    // the incisions: the receiver's until the graft covers it, the donor's (its wound's edge) as long as it is there
    if (op > OP.cutBed[0] && op < OP.stitch[0]) incision(RECIPIENT, seg(op, OP.cutBed[0], OP.cutBed[1]));
    if (op > OP.cutGraft[0] && day < 0.2) incision(DONOR, seg(op, OP.cutGraft[0], OP.cutGraft[1]));
    // the stitches, one by one round the edge; out when healed, gone with the scab
    const stitchesOn = op > OP.stitch[0] && !(g.rejectDay === null && day > 9) && state < 1.05;
    if (stitchesOn) {
      const n = Math.floor(STITCHES * seg(op, OP.stitch[0], OP.stitch[1]) + 0.999);
      const off = lift(swell);
      for (let i = 0; i < Math.min(n, STITCHES); i++) {
        const [u, v] = edge((i + 0.5) / STITCHES);
        surf(u * 0.84, v * 0.84, off(0.84) + 0.01, P, N).add(Q.set(...RECIPIENT));
        surf(u, v, off(1) + 0.08, M, N).add(Q);
        surf(u * 1.18, v * 1.18, off(1.18) + 0.01, O, N).add(Q);
        pens.stitches.stick(P, M, 0.026, SUTURE_COLOR);
        pens.stitches.stick(M, O, 0.026, SUTURE_COLOR);
        pens.knots.ball(O, 0.05, SUTURE_COLOR);
      }
    }
    // healing: short fur grows across the seam, lying back along the body, till the edge can hardly be seen
    if (g.rejectDay === null && done) {
      const k = ramp(day, 2, 10);
      if (k > 0.02)
        for (let i = 0; i < 46; i++) {
          const [u, v] = edge(rnd(i, 1));
          const rr = 0.85 + rnd(i, 2) * 0.3;
          surf(u * rr, v * rr, 0.008, P, N).add(Q.set(...RECIPIENT));
          M.copy(N).multiplyScalar(0.45).add(O.set(-0.9, 0, (rnd(i, 4) - 0.5) * 0.4)).normalize();
          M.multiplyScalar(0.13 * k).add(P);
          pens.hairs.stick(P, M, 0.014, STRAIN_COLOR[g.donor]);
        }
    }
    // rejection: lymphocytes gathering round it in the days before
    if (g.rejectDay !== null) {
      const n = Math.floor(30 * ramp(day, g.rejectDay - 4.5, g.rejectDay) * (1 - ramp(state, 1.2, 2)));
      for (let i = 0; i < n; i++) {
        const a = rnd(i, 5) * Math.PI * 2;
        const rr = 1.15 + rnd(i, 6) * 0.45;
        surf(Math.cos(a) * rr, Math.sin(a) * rr, 0.07 + lift(swell)(rr), P, N).add(Q.set(...RECIPIENT));
        pens.cells.ball(P, 0.08, "#e5f2ff");
      }
    }
    for (const p of Object.values(pens)) p.done();
  });
  const fur = (c: string) => <meshPhysicalMaterial color={c} roughness={0.85} sheen={0.7} sheenRoughness={0.6} sheenColor="#ffffff" polygonOffset polygonOffsetFactor={-2} />;
  const dermis = <meshStandardMaterial color={DERMIS} roughness={0.5} side={THREE.DoubleSide} />;
  return (
    <group>
      <group position={RECIPIENT}>
        <Pick id="strainA">
          <Rodent color={STRAIN_COLOR.A} />
        </Pick>
        <Pick id="graft">
          <mesh ref={(m) => void (ref.current.bedR = m)} geometry={S.bed} visible={false}>
            <meshStandardMaterial color={BED} roughness={0.3} polygonOffset polygonOffsetFactor={-1} />
          </mesh>
          <mesh ref={(m) => void (ref.current.skirt = m)} geometry={S.skirt.geo} visible={false}>
            <meshPhysicalMaterial vertexColors roughness={0.75} sheen={0.5} sheenColor="#ffffff" polygonOffset polygonOffsetFactor={-2} />
          </mesh>
        </Pick>
      </group>
      <group ref={(g) => void (ref.current.donor = g)} position={DONOR}>
        <Pick id={`strain${donor}`}>
          <Rodent color={STRAIN_COLOR[donor]} />
        </Pick>
        <Pick id="graft">
          <mesh ref={(m) => void (ref.current.bedD = m)} geometry={S.bed} visible={false}>
            <meshStandardMaterial color={BED} roughness={0.3} polygonOffset polygonOffsetFactor={-1} />
          </mesh>
        </Pick>
      </group>
      {/* the receiver's piece, thrown aside */}
      <group ref={(g) => void (ref.current.piece = g)}>
        <group position={[-TOP.x, -TOP.y, -TOP.z]}>
          <mesh geometry={S.piece}>{fur(STRAIN_COLOR.A)}</mesh>
          <mesh geometry={S.under}>{dermis}</mesh>
          <mesh geometry={S.side}>{dermis}</mesh>
        </group>
      </group>
      {/* the graft: turned round the top of the back when peeled and carried */}
      <group ref={(g) => void (ref.current.graft = g)} visible={false}>
        <group position={[-TOP.x, -TOP.y, -TOP.z]}>
          <Pick id="graft">
            <mesh geometry={S.top.geo}>
              <meshPhysicalMaterial
                ref={(m) => void (ref.current.graftMat = m)}
                color={STRAIN_COLOR[donor]}
                roughness={0.85}
                sheen={0.3}
                sheenRoughness={0.6}
                sheenColor="#ffffff"
                polygonOffset
                polygonOffsetFactor={-2}
              />
            </mesh>
            <mesh geometry={S.under}>{dermis}</mesh>
            <mesh geometry={S.side}>{dermis}</mesh>
          </Pick>
        </group>
      </group>
      <group ref={(g) => void (ref.current.scalpel = g)} visible={false}>
        <Pick id="scalpel">
          <Scalpel />
        </Pick>
      </group>
      <Pick id="graft">
        <Instances tinted kind="stick" max={140} pen={pens.cuts} emissive={0.2} />
        <Instances tinted kind="stick" max={46} pen={pens.hairs} emissive={0.1} />
      </Pick>
      <Pick id="suture">
        <Instances tinted kind="stick" max={STITCHES * 2} pen={pens.stitches} emissive={0.35} />
        <Instances tinted kind="ball" max={STITCHES} pen={pens.knots} emissive={0.35} />
      </Pick>
      <Pick id="lymphocytes">
        <Instances tinted kind="ball" max={30} pen={pens.cells} emissive={0.8} />
      </Pick>
      <GraftWords />
      <GraftLabels />
    </group>
  );
}

/** a surgical scalpel: a steel handle, ribbed where it is held, and a curved blade (its tip at the origin, along -x) */
function Scalpel() {
  const blade = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.quadraticCurveTo(0.28, -0.2, 0.78, -0.13);
    s.lineTo(1.15, -0.06);
    s.lineTo(1.15, 0.18);
    s.lineTo(0.48, 0.2);
    s.quadraticCurveTo(0.16, 0.17, 0, 0);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.018, bevelEnabled: false, curveSegments: 16 });
    g.translate(0, 0, -0.009);
    return g;
  }, []);
  // bright steel (strongly metallic it would come out black: the lab has no reflections to show)
  const steel = <meshStandardMaterial color={STEEL} metalness={0.35} roughness={0.3} emissive="#3a4048" />;
  return (
    <group scale={1.05}>
      <mesh geometry={blade}>
        <meshStandardMaterial color="#f4f7fa" metalness={0.3} roughness={0.18} emissive="#4a525c" side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[2.55, 0.06, 0]}>
        <boxGeometry args={[2.9, 0.24, 0.09]} />
        {steel}
      </mesh>
      {Array.from({ length: 9 }, (_, i) => (
        <mesh key={i} position={[2.7 + i * 0.13, 0.06, 0]}>
          <boxGeometry args={[0.05, 0.2, 0.11]} />
          {steel}
        </mesh>
      ))}
    </group>
  );
}

const W: Record<string, Tx> = {
  day: { en: "Day", fr: "Jour", ar: "اليوم" },
  strain: { en: "Strain", fr: "Lignée", ar: "السلالة" },
  receiver: { en: "receiver", fr: "receveur", ar: "المستقبِل" },
  donor: { en: "donor", fr: "donneur", ar: "المانح" },
  accepted: { en: "Accepted", fr: "Acceptée", ar: "قُبل الطعم" },
  rejected: { en: "Rejected", fr: "Rejetée", ar: "رُفض الطعم" },
};

function Word({ at, text, color, h }: { at: Vec3; text: string; color: string; h: number }) {
  const m = useMemo(() => textMaterial(text, color, 56), [text, color]);
  return <sprite position={at} material={m} scale={[h * (m.userData.aspect as number), h, 1]} renderOrder={6} />;
}

const daySnap = () => {
  const { step, day, op } = graftAt(clock.get().t);
  const g = GRAFTS[step];
  const st = graftState(g.rejectDay, day);
  return `${step}|${Math.floor(day)}|${st >= 1.9 ? "r" : g.rejectDay === null && day > 9 ? "a" : ""}|${day < 0.3 ? 1 : 0}|${op > 0.03 && op < 0.6 ? 1 : 0}|${op > 0.9 && st < 1.05 && !(g.rejectDay === null && day > 9) ? 1 : 0}`;
};

function GraftWords() {
  const lang = useLang();
  const key = useSyncExternalStore(clock.subscribe, daySnap, () => "same|0||1|0|0");
  const [step, day, verdict, donorHere] = key.split("|");
  const donor = GRAFTS[step as keyof typeof GRAFTS].donor;
  return (
    <group>
      <Word at={[RECIPIENT[0], 4.6, -1.5]} text={`${tx(W.day, lang)} ${day}`} color="#f5f5f7" h={0.9} />
      <Word at={[RECIPIENT[0], -1.6, 3]} text={`${tx(W.strain, lang)} A · ${tx(W.receiver, lang)}`} color="#f5f5f7" h={0.5} />
      {donorHere === "1" && <Word at={[DONOR[0], -1.6, 2]} text={`${tx(W.strain, lang)} ${donor} · ${tx(W.donor, lang)}`} color={donor === "A" ? "#f5f5f7" : donor === "B" ? "#d9b48a" : "#a1a1a6"} h={0.5} />}
      {verdict && <Word at={[RECIPIENT[0] - 6, 1.6, 1]} text={tx(verdict === "a" ? W.accepted : W.rejected, lang)} color={verdict === "a" ? "#30d158" : "#ff453a"} h={1.1} />}
    </group>
  );
}

function GraftLabels() {
  const key = useSyncExternalStore(clock.subscribe, daySnap, () => "same|0||1|0|0");
  const [, , , , cutting, stitched] = key.split("|");
  return (
    <group>
      <MovingLabel id="graft" where={(t, out) => out.set(RECIPIENT[0] + TOP.x + 0.8, TOP.y + 0.3, 0.5).lerp(P.set(DONOR[0] + TOP.x, TOP.y + 0.3, DONOR[2]), 1 - graftAt(t).moved)} />
      {cutting === "1" && <MovingLabel id="scalpel" where={(t, out) => out.set(graftAt(t).op < 0.3 ? RECIPIENT[0] - 0.2 : DONOR[0] - 0.2, TOP.y + 2.4, 0)} />}
      {stitched === "1" && <MovingLabel id="suture" where={(_t, out) => out.set(RECIPIENT[0] + TOP.x - 1.1, TOP.y + 0.1, 0.9)} />}
    </group>
  );
}
