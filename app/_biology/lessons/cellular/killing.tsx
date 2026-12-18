"use client";
// The cell-mediated response — the cytotoxic T cell at work (units: µm). An LTc binds an infected cell (its TCR on the
// viral peptide held by CMH I); its perforin granules gather at the contact. (In its own level: perforin makes pores in
// the infected cell's membrane.) Water rushes in, the cell swells and bursts: lysis, the viruses inside with it. The LTc,
// unharmed, moves on to another infected cell. Then the specificity test: LTc from a mouse infected with virus X kill only
// cells infected with X and carrying the same CMH.

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, useSyncExternalStore } from "react";
import * as THREE from "three";
import { clock } from "../../core/clock";
import type { Tx, Vec3 } from "../../core/lesson";
import { tx, useLang } from "../../i18n";
import { spreadOnSphere } from "../../view3d/geometry";
import { textMaterial } from "../../view3d/inst";
import { Label } from "../../view3d/Label";
import { dotTexture, glowMaterial } from "../../view3d/materials";
import { Pick } from "../../view3d/Pick";
import { BodyCell, CMH1_COLOR, Lymphocyte, Markers } from "../immunity/cells";
import { LTC_COLOR } from "./cooperation";
import { PEPTIDE_COLOR, Strip, Virus } from "./recognition";
import { killBindAt, lysisAt, poreAt, specificityAt, type WellId, WELLS } from "./timing";

function Word({ at, text, color, h }: { at: Vec3; text: string; color: string; h: number }) {
  const m = useMemo(() => textMaterial(text, color, 56), [text, color]);
  return <sprite position={at} material={m} scale={[h * (m.userData.aspect as number), h, 1]} renderOrder={6} />;
}

// ── a target cell: its CMH I (some holding a peptide), viruses inside; it can swell and burst ──
type Fate = (t: number) => { swell: number; burst: number };
/** the CMH I heads that hold a peptide: every other one */
function loadedHeads(r: number, n: number, seed: number): Vec3[] {
  const k = r / 6;
  return spreadOnSphere(n, r + 0.05, seed, 0.25)
    .filter((_, i) => i % 2 === 0)
    .map((p) => {
      const v = new THREE.Vector3(...p);
      v.addScaledVector(v.clone().normalize(), (0.7 + 0.25 + 0.3) * k);
      return [v.x, v.y, v.z] as Vec3;
    });
}
/** the pieces of the burst membrane: caps of the sphere (4 around × 3 high) */
const PIECES = Array.from({ length: 12 }, (_, i) => {
  const a = i % 4;
  const b = Math.floor(i / 4);
  const phi0 = (a / 4) * Math.PI * 2 + b * 0.4;
  const th0 = (b / 3) * Math.PI;
  const mid = new THREE.Vector3().setFromSphericalCoords(1, th0 + Math.PI / 6, phi0 + Math.PI / 4);
  return { phi0, th0, dir: mid, spin: new THREE.Vector3(Math.sin(i * 1.7), Math.cos(i * 2.3), Math.sin(i * 0.9)).normalize() };
});
/** what spills out: organelles and the viruses' remains */
const SPILL = Array.from({ length: 16 }, (_, i) => {
  const d = new THREE.Vector3(Math.sin(i * 2.1), Math.cos(i * 1.3), Math.sin(i * 3.7)).normalize();
  return { d, r0: 1.5 + (i % 4) * 0.8, virus: i % 4 === 0, color: i % 2 ? "#ffd60a" : "#64d2ff" };
});
const COPIES: Vec3[] = spreadOnSphere(6, 2.6, 17, 0.4);

export function TargetCell({ at, r = 6, cmh = CMH1_COLOR, peptide = PEPTIDE_COLOR, fate, pick = "infectedcell", seed = 3 }: { at: Vec3; r?: number; cmh?: string; peptide?: string; fate: Fate; pick?: string; seed?: number }) {
  const outer = useRef<THREE.Group>(null);
  const whole = useRef<THREE.Group>(null);
  const pieces = useRef<THREE.Group>(null);
  const spill = useRef<THREE.Group>(null);
  const rim = useMemo(() => glowMaterial({ color: "#9fe8c0", power: 1.8, strength: 0.9, base: 0.05 }), []);
  const heads = useMemo(() => loadedHeads(r, 26, seed), [r, seed]);
  useFrame(() => {
    const t = clock.get().t;
    const f = fate(t);
    if (outer.current) outer.current.scale.setScalar(1 + 0.22 * f.swell * (1 - f.burst));
    if (whole.current) whole.current.visible = f.burst < 0.04;
    const fly = THREE.MathUtils.smoothstep(f.burst, 0, 1);
    if (pieces.current) {
      pieces.current.visible = f.burst >= 0.04 && f.burst < 0.995;
      pieces.current.children.forEach((c, i) => {
        const p = PIECES[i];
        c.position.copy(p.dir).multiplyScalar(r * 0.15 + r * 1.3 * fly);
        c.setRotationFromAxisAngle(p.spin, fly * 1.6);
        c.scale.setScalar(Math.max(1e-3, 1 - 0.55 * fly));
      });
    }
    if (spill.current) {
      spill.current.visible = f.burst >= 0.04 && f.burst < 0.995;
      spill.current.children.forEach((c, i) => {
        const s = SPILL[i];
        c.position.copy(s.d).multiplyScalar(s.r0 * (r / 6) + r * 0.9 * fly);
        c.scale.setScalar(Math.max(1e-3, (s.virus ? 0.38 : 0.32) * (r / 6) * (1 - fly)));
      });
    }
  });
  return (
    <group position={at}>
      <group ref={outer}>
        <group ref={whole}>
          <BodyCell at={[0, 0, 0]} r={r} pick={pick}>
            <Markers r={r + 0.05} n={26} kind="cmh1" seed={seed} pick="cmh1" tint={cmh} />
            <Pick id="peptidecmh">
              {heads.map((p, i) => (
                <mesh key={i} position={p} scale={0.38 * (r / 6)}>
                  <sphereGeometry args={[1, 12, 8]} />
                  <meshStandardMaterial color={peptide} emissive={peptide} emissiveIntensity={0.8} />
                </mesh>
              ))}
            </Pick>
            <Pick id="virus">
              {COPIES.map((p, i) => (
                <group key={i} position={[p[0] * (r / 6), p[1] * (r / 6), p[2] * (r / 6)]} scale={0.42 * (r / 6)}>
                  <Virus r={1} />
                </group>
              ))}
            </Pick>
          </BodyCell>
        </group>
        <group ref={pieces} visible={false}>
          {PIECES.map((p, i) => (
            <mesh key={i} material={rim}>
              <sphereGeometry args={[r, 12, 8, p.phi0, Math.PI / 2, p.th0, Math.PI / 3]} />
            </mesh>
          ))}
        </group>
        <group ref={spill} visible={false}>
          {SPILL.map((s, i) => (
            <mesh key={i}>
              <icosahedronGeometry args={[1, 1]} />
              <meshStandardMaterial color={s.virus ? "#2f4bd6" : s.color} emissive={s.virus ? "#2f4bd6" : s.color} emissiveIntensity={0.5} />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  );
}

// ── the LTc: a T cell with perforin granules and a pink glow ──
export const LTC_R = 4;
/** its granules' places, loose, between the nucleus and the membrane */
const GRAN: Vec3[] = spreadOnSphere(10, 1, 23, 0.5).map((p, i) => {
  const k = LTC_R * (0.8 + (i % 3) * 0.05);
  return [p[0] * k, p[1] * k, p[2] * k];
});
const GA = new THREE.Vector3();
const GB = new THREE.Vector3();
const GD = new THREE.Vector3();
/**
 * an LTc; `where` gives its place at t, `toward` the place it faces (where its granules gather), `gather` how far they
 * have gathered (0 … 1)
 */
export function Ltc({ where, toward, gather, label = true, seed = 8 }: { where: (t: number, out: THREE.Vector3) => void; toward: Vec3; gather: (t: number) => number; label?: boolean; seed?: number }) {
  const g = useRef<THREE.Group>(null);
  const gran = useRef<THREE.Group>(null);
  const glow = useRef<THREE.Sprite>(null);
  const glowMat = useMemo(() => new THREE.SpriteMaterial({ map: dotTexture(), color: LTC_COLOR, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }), []);
  const aura = useMemo(() => new THREE.SpriteMaterial({ map: dotTexture(), color: LTC_COLOR, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.3 }), []);
  useFrame(() => {
    const o = g.current;
    if (!o) return;
    const t = clock.get().t;
    where(t, o.position);
    const k = THREE.MathUtils.smoothstep(gather(t), 0, 1);
    GD.set(...toward).sub(o.position).normalize();
    gran.current?.children.forEach((c, i) => {
      GA.set(...GRAN[i]);
      // gathered: a tight cluster just inside the membrane, on the side facing the target
      GB.copy(GD).multiplyScalar(LTC_R * 0.78).addScaledVector(GA, 0.22);
      GB.z += 1.2;
      c.position.lerpVectors(GA, GB, k);
    });
    if (glow.current) {
      glow.current.visible = k > 0.02;
      glow.current.position.copy(GD).multiplyScalar(LTC_R * 0.78);
      glow.current.position.z += 1.6;
      glow.current.material.opacity = 0.75 * k;
      glow.current.scale.setScalar(4.2);
    }
  });
  return (
    <group ref={g}>
      <sprite material={aura} scale={LTC_R * 4.4} />
      <Lymphocyte kind="T" at={[0, 0, 0]} r={LTC_R} seed={seed} pick="ltc" receptorPick="tcr" receptorK={1.6} />
      <sprite ref={glow} material={glowMat} visible={false} />
      <group ref={gran}>
        <Pick id="perforin">
          {GRAN.map((_, i) => (
            <mesh key={i} scale={0.7}>
              <sphereGeometry args={[1, 14, 10]} />
              <meshStandardMaterial color={LTC_COLOR} emissive={LTC_COLOR} emissiveIntensity={0.95} />
            </mesh>
          ))}
        </Pick>
      </group>
      {label && <Label id="ltc" at={[1.5, LTC_R + 1.4, 0]} />}
    </group>
  );
}

// ── the scene: bind, (perforin), lysis, on to the next cell ──
export const TARGET: Vec3 = [-7, 0, 0];
const NEXT: Vec3 = [19, -7, -3];
const NEXT_R = 4.6;
const DOCK_A = 0.18;
const LTC_FROM: Vec3 = [32, 3, 1];
const DOCK: Vec3 = [TARGET[0] + (6 + LTC_R - 0.4) * Math.cos(DOCK_A), TARGET[1] + (6 + LTC_R - 0.4) * Math.sin(DOCK_A), 1.5];
const NEXT_DOCK: Vec3 = [NEXT[0] - 2.5, NEXT[1] + NEXT_R + LTC_R - 0.6, NEXT[2] + 1.5];
const CONTACT: Vec3 = [TARGET[0] + 6.1 * Math.cos(DOCK_A), TARGET[1] + 6.1 * Math.sin(DOCK_A), 3.5];
const LA = new THREE.Vector3();
const LB = new THREE.Vector3();
function ltcWhere(t: number, out: THREE.Vector3) {
  const b = killBindAt(t);
  const l = lysisAt(t);
  out.set(...LTC_FROM).lerp(LA.set(...DOCK), b.come);
  out.y += Math.sin(b.come * Math.PI) * 2.5;
  // away from the burst cell, on to the next one
  const k = THREE.MathUtils.smoothstep(l.leave, 0, 1);
  if (k > 0) {
    LB.set(...NEXT_DOCK);
    out.lerp(LB, k);
    out.y += Math.sin(k * Math.PI) * 3;
  }
}
const ltcGather = (t: number) => killBindAt(t).granules * (1 - 0.7 * lysisAt(t).leave);
const targetFate: Fate = (t) => {
  const l = lysisAt(t);
  return { swell: l.swell, burst: l.burst };
};
const nextFate: Fate = () => ({ swell: 0, burst: 0 });

const W: Record<string, Tx> = {
  comes: { en: "A cytotoxic T cell (LTc) comes to the infected cell", fr: "Un lymphocyte T cytotoxique (LTc) arrive sur la cellule infectée", ar: "تقترب لمفاوية T سامة (LTc) من الخلية المصابة" },
  binds: { en: "Its TCR binds the viral peptide on CMH I: its perforin granules gather at the contact", fr: "Son TCR se fixe sur le peptide viral porté par le CMH I : ses granules de perforine se rassemblent au contact", ar: "يرتبط TCR بالببتيد الفيروسي على CMH I: تتجمع حبيبات البرفورين في منطقة التماس" },
  swells: { en: "Water enters through the pores: the infected cell swells", fr: "L'eau entre par les pores : la cellule infectée gonfle", ar: "يدخل الماء عبر الثقوب: تنتفخ الخلية المصابة" },
  bursts: { en: "It bursts: lysis. The viruses inside are destroyed with it", fr: "Elle éclate : c'est la lyse. Les virus qu'elle contient sont détruits avec elle", ar: "تنفجر: التحلل. تُخرب معها الفيروسات التي بداخلها" },
  next: { en: "The LTc, unharmed, moves on to another infected cell", fr: "Le LTc, intact, passe à une autre cellule infectée", ar: "تنتقل اللمفاوية LTc سليمة إلى خلية مصابة أخرى" },
};
const STAGES = [null, "comes", "binds", "swells", "bursts", "next"] as const;
const stageSnap = () => {
  const t = clock.get().t;
  const l = lysisAt(t);
  if (l.leave > 0.05) return 5;
  if (l.burst > 0.05) return 4;
  if (l.swell > 0.02) return 3;
  const b = killBindAt(t);
  return b.flash > 0.3 || b.granules > 0 ? 2 : b.come > 0.02 ? 1 : 0;
};

export function KillScene() {
  const lang = useLang();
  const stage = useSyncExternalStore(clock.subscribe, stageSnap, () => 5);
  const flash = useRef<THREE.Sprite>(null);
  const halo = useMemo(() => new THREE.SpriteMaterial({ map: dotTexture(), color: "#ff9f0a", transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), []);
  useFrame(() => {
    const s = killBindAt(clock.get().t).flash;
    if (flash.current) {
      flash.current.visible = s > 0.01;
      flash.current.scale.setScalar(4 + 7 * s);
    }
  });
  return (
    <group>
      <TargetCell at={TARGET} fate={targetFate} />
      <TargetCell at={NEXT} r={NEXT_R} fate={nextFate} seed={9} />
      <Ltc where={ltcWhere} toward={TARGET} gather={ltcGather} />
      <sprite ref={flash} position={CONTACT} material={halo} visible={false} />
      {STAGES[stage] && <Word at={[1, -13.6, 2]} text={tx(W[STAGES[stage]!], lang)} color={stage === 4 ? "#ff6b62" : stage === 2 ? LTC_COLOR : "#e5e5ea"} h={1.1} />}
      {stage < 4 && <Label id="infectedcell" at={[TARGET[0] - 4, 7.8, 0]} />}
      {stage >= 2 && stage < 5 && <Label id="perforin" at={[CONTACT[0] + 2.4, CONTACT[1] - 3.4, 3]} />}
    </group>
  );
}

// ── perforin (nm): a granule fuses with the LTc's membrane; its perforin inserts into the infected cell's membrane and
// joins into a pore; water and ions rush in ──
const TOP = 4.4;
const BOT = -5;
const GAP_R = 1.75;
const N_PERF = 10;
const RING_R = 1.45;
export const WATER_COLOR = "#64d2ff";
export const ION_COLOR = "#ffd60a";
/** the infected cell's membrane, with a hole where the pore forms */
function GapStrip({ y }: { y: number }) {
  const patch = useRef<THREE.Group>(null);
  useFrame(() => {
    if (patch.current) patch.current.visible = poreAt(clock.get().t).ring < 0.35;
  });
  const heads = useMemo(() => {
    const out: Vec3[] = [];
    for (let x = -17; x <= 17; x += 0.7)
      for (const z of [-0.8, 0, 0.8]) {
        const xx = x + (z === 0 ? 0.35 : 0);
        if (Math.abs(xx) < GAP_R + 0.2) continue;
        out.push([xx, y + 0.6, z]);
        out.push([xx, y - 0.6, z]);
      }
    return out;
  }, [y]);
  return (
    <group>
      <instancedMesh
        ref={(m) => {
          if (!m || m.userData.done) return;
          const M = new THREE.Matrix4();
          heads.forEach((p, i) => m.setMatrixAt(i, M.makeScale(0.34, 0.34, 0.34).setPosition(...p)));
          m.instanceMatrix.needsUpdate = true;
          m.userData.done = true;
        }}
        args={[new THREE.IcosahedronGeometry(1, 2), undefined, heads.length]}
      >
        <meshPhysicalMaterial color="#c4243d" roughness={0.3} clearcoat={0.8} emissive="#300409" />
      </instancedMesh>
      <group ref={patch}>
        <mesh position={[0, y, 0]}>
          <boxGeometry args={[2 * GAP_R + 0.4, 0.85, 2]} />
          <meshStandardMaterial color="#dc9f24" emissive="#5a3a00" roughness={0.6} />
        </mesh>
        {[-1.4, -0.7, 0, 0.7, 1.4].flatMap((x) =>
          [-0.6, 0.6].map((dy) => (
            <mesh key={`${x}${dy}`} position={[x + 0.2, y + dy, 0.8]} scale={0.34}>
              <icosahedronGeometry args={[1, 2]} />
              <meshPhysicalMaterial color="#c4243d" roughness={0.3} clearcoat={0.8} emissive="#300409" />
            </mesh>
          )),
        )}
      </group>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (GAP_R + (17.5 - GAP_R) / 2), y, 0]}>
          <boxGeometry args={[17.5 - GAP_R, 0.85, 2]} />
          <meshStandardMaterial color="#dc9f24" emissive="#5a3a00" roughness={0.6} />
        </mesh>
      ))}
    </group>
  );
}
/** each perforin molecule: where it floats once released, where it first inserts, its place in the ring */
const PERF = Array.from({ length: N_PERF }, (_, i) => {
  const a = (i / N_PERF) * Math.PI * 2;
  const side = i % 2 ? 1 : -1;
  return {
    float: new THREE.Vector3(side * (1.2 + (i % 5) * 1.1), 1.4 - (i % 3) * 1.0, ((i % 4) - 1.5) * 0.6),
    insert: new THREE.Vector3(side * (2.6 + (i % 5) * 0.9), BOT, ((i % 3) - 1) * 0.5),
    ring: new THREE.Vector3(Math.cos(a) * RING_R, BOT, Math.sin(a) * RING_R),
    spin: i * 1.3,
  };
});
const VESICLE_AT = new THREE.Vector3(0, TOP + 2.7, 0);
/** water and ions: from the gap, through the pore, into the cell */
const FBOT = Array.from({ length: 30 }, (_, i) => {
  const a = i * 2.399;
  return { from: new THREE.Vector3(Math.cos(a) * (2 + (i % 5)), 1.5 + (i % 3), Math.sin(a) * 1.2), to: new THREE.Vector3(Math.cos(a * 1.3) * (2 + (i % 4) * 1.4), BOT - 4.5 - (i % 3) * 0.8, Math.sin(a * 1.3) * 1.2), ion: i % 3 === 0, ph: i / 30 };
});
const PA = new THREE.Vector3();

function Perforin() {
  const rods = useRef<THREE.Group>(null);
  const vesicle = useRef<THREE.Group>(null);
  const flow = useRef<THREE.Group>(null);
  const rim = useMemo(() => glowMaterial({ color: LTC_COLOR, power: 1.8, strength: 1, base: 0.08 }), []);
  useFrame(() => {
    const t = clock.get().t;
    const s = poreAt(t);
    if (vesicle.current) {
      // down to the membrane, then merging into it
      vesicle.current.visible = s.fuse < 0.98;
      vesicle.current.position.copy(VESICLE_AT).setY(VESICLE_AT.y - 1.6 * Math.min(1, s.fuse * 1.6));
      vesicle.current.scale.set(1 + 0.3 * s.fuse, Math.max(0.05, 1 - 0.8 * Math.max(0, s.fuse - 0.5) * 2), 1 + 0.3 * s.fuse);
    }
    rods.current?.children.forEach((c, i) => {
      const p = PERF[i];
      const r = THREE.MathUtils.smoothstep(s.release, 0, 1);
      const n = THREE.MathUtils.smoothstep(s.insert, 0, 1);
      const g = THREE.MathUtils.smoothstep(s.ring, 0, 1);
      // inside the vesicle, out into the gap, down into the membrane, along it into the ring
      PA.copy(VESICLE_AT).add(new THREE.Vector3(((i % 5) - 2) * 0.35, ((i % 3) - 1) * 0.4, ((i % 2) - 0.5) * 0.4));
      PA.setY(PA.y - 1.6 * Math.min(1, s.fuse * 1.6));
      PA.lerp(p.float, r).lerp(p.insert, n).lerp(p.ring, g);
      c.position.copy(PA);
      const tumble = (1 - n) * r;
      c.rotation.set(tumble * (t * 0.8 + p.spin), 0, tumble * Math.sin(t * 0.6 + p.spin) * 1.2);
      c.visible = s.fuse > 0.001 || s.release > 0;
    });
    flow.current?.children.forEach((c, i) => {
      const p = FBOT[i];
      const f = (t * 0.32 + p.ph) % 1;
      // converge on the pore, pass through it, spread inside the cell
      if (f < 0.5) PA.lerpVectors(p.from, new THREE.Vector3(0, BOT + 0.3, 0), f / 0.5);
      else PA.lerpVectors(new THREE.Vector3(0, BOT - 0.3, 0), p.to, (f - 0.5) / 0.5);
      c.position.copy(PA);
      c.visible = s.flow > 0.01;
      c.scale.setScalar(Math.max(1e-3, s.flow * (p.ion ? 0.2 : 0.26)));
    });
  });
  return (
    <group>
      <group ref={vesicle} position={VESICLE_AT.toArray()}>
        <mesh material={rim} scale={1.9}>
          <sphereGeometry args={[1, 28, 18]} />
        </mesh>
      </group>
      <group ref={rods}>
        {PERF.map((_, i) => (
          <mesh key={i} visible={false}>
            <capsuleGeometry args={[0.24, 1.6, 6, 10]} />
            <meshStandardMaterial color={LTC_COLOR} emissive={LTC_COLOR} emissiveIntensity={0.7} roughness={0.4} />
          </mesh>
        ))}
      </group>
      <group ref={flow}>
        {FBOT.map((p, i) => (
          <mesh key={i} visible={false}>
            <sphereGeometry args={[1, 12, 8]} />
            <meshStandardMaterial color={p.ion ? ION_COLOR : WATER_COLOR} emissive={p.ion ? ION_COLOR : WATER_COLOR} emissiveIntensity={0.7} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

const P_W: Record<string, Tx> = {
  ltc: { en: "Membrane of the LTc", fr: "Membrane du LTc", ar: "غشاء اللمفاوية LTc" },
  cell: { en: "Membrane of the infected cell", fr: "Membrane de la cellule infectée", ar: "غشاء الخلية المصابة" },
  inside: { en: "Inside the infected cell", fr: "Intérieur de la cellule infectée", ar: "داخل الخلية المصابة" },
  fuse: { en: "A granule fuses with the LTc's membrane (exocytosis)", fr: "Un granule fusionne avec la membrane du LTc (exocytose)", ar: "تندمج حبيبة مع غشاء اللمفاوية LTc (إطراح خلوي)" },
  release: { en: "Its perforin molecules are released", fr: "Ses molécules de perforine sont libérées", ar: "تتحرر جزيئات البرفورين" },
  ring: { en: "They insert into the infected cell's membrane and join into a pore", fr: "Elles s'insèrent dans la membrane de la cellule infectée et s'assemblent en un pore", ar: "تندمج في غشاء الخلية المصابة وتتجمع مشكلة ثقبا" },
  flow: { en: "Water and ions rush in through the pores", fr: "L'eau et les ions entrent en masse par les pores", ar: "يندفع الماء والشوارد عبر الثقوب" },
};
const poreSnap = () => poreAt(clock.get().t).named;
const PORE_WORD = [null, "fuse", "release", "ring", "flow"] as const;

export function PoreScene() {
  const lang = useLang();
  const named = useSyncExternalStore(clock.subscribe, poreSnap, () => 4);
  return (
    <group>
      <Pick id="ltc">
        <Strip y={TOP} />
      </Pick>
      <Pick id="infectedcell">
        <GapStrip y={BOT} />
      </Pick>
      <Pick id="perforin">
        <Perforin />
      </Pick>
      <Word at={[-12, TOP + 1.8, 0]} text={tx(P_W.ltc, lang)} color={LTC_COLOR} h={0.9} />
      <Word at={[-12, BOT + 1.9, 0]} text={tx(P_W.cell, lang)} color="#ff8a80" h={0.9} />
      <Word at={[-12, BOT - 3.6, 0]} text={tx(P_W.inside, lang)} color="#9fe8c0" h={0.8} />
      {PORE_WORD[named] && <Word at={[0, BOT - 6.6, 0]} text={tx(P_W[PORE_WORD[named]!], lang)} color={named === 4 ? WATER_COLOR : LTC_COLOR} h={0.95} />}
      {named >= 3 && <Label id="pore" at={[2.6, BOT + 1.6, 1.6]} />}
      {named >= 4 && <Label id="water" at={[5.2, BOT - 3.6, 1.2]} />}
    </group>
  );
}

// ── the specificity test (µm): LTc from a mouse infected with virus X, put with three kinds of infected cells ──
export const VIRUS_Y_PEPTIDE = "#30d158";
export const OTHER_CMH = "#64d2ff";
export const WELL_X: Record<WellId, number> = { 1: -18.5, 2: 0, 3: 18.5 };
/** what each well holds: the virus in its cells (its peptide's colour), their CMH (the LTc's own or another) */
export const WELL_CELLS: Record<WellId, { peptide: string; cmh: string; kills: boolean }> = {
  1: { peptide: PEPTIDE_COLOR, cmh: CMH1_COLOR, kills: true },
  2: { peptide: PEPTIDE_COLOR, cmh: OTHER_CMH, kills: false },
  3: { peptide: VIRUS_Y_PEPTIDE, cmh: CMH1_COLOR, kills: false },
};
const W_K = 0.72;
const W_R = 5;
const W_FROM: Vec3 = [12, 8.5, 1];
const W_DOCK_A = 0.75;
const W_DOCK: Vec3 = [(W_R + LTC_R - 0.5) * Math.cos(W_DOCK_A), (W_R + LTC_R - 0.5) * Math.sin(W_DOCK_A), 1.5];
const WA = new THREE.Vector3();
/** the LTc in a well: comes down onto the cell; where it does not recognise it, it moves off again */
const wellWhere = (w: WellId) => (t: number, out: THREE.Vector3) => {
  const s = specificityAt(t);
  out.set(...W_FROM).lerp(WA.set(...W_DOCK), s.come);
  if (!WELL_CELLS[w].kills) out.lerp(WA.set(W_FROM[0] - 2, W_FROM[1] - 3, W_FROM[2]), 0.75 * s.leave);
};
const wellGather = (w: WellId) => (t: number) => (WELL_CELLS[w].kills ? Math.min(1, specificityAt(t).come * 1.4 - 0.4) : 0);
const wellFate = (w: WellId): Fate => (t) => (WELL_CELLS[w].kills ? { swell: Math.min(1, specificityAt(t).burst * 2), burst: Math.max(0, specificityAt(t).burst * 2 - 1) } : { swell: 0, burst: 0 });

/** a culture well: a glass dish seen from the front, a little from above */
function Dish() {
  const glass = useMemo(() => glowMaterial({ color: "#bfe6ff", power: 1.4, strength: 0.6, base: 0.05 }), []);
  return (
    <group position={[0, -3.4, 0]} rotation={[0.26, 0, 0]}>
      <mesh material={glass} renderOrder={3}>
        <cylinderGeometry args={[11.5, 11.5, 6, 64, 1, true]} />
      </mesh>
      <mesh position={[0, -3, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[11.5, 64]} />
        <meshStandardMaterial color="#bfe6ff" emissive="#4a7fa8" emissiveIntensity={0.25} transparent opacity={0.16} depthWrite={false} />
      </mesh>
      {/* the culture medium, a little yellow */}
      <mesh position={[0, -1.2, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[11.3, 64]} />
        <meshStandardMaterial color="#ffe6a8" emissive="#ffd27a" emissiveIntensity={0.15} transparent opacity={0.1} depthWrite={false} />
      </mesh>
    </group>
  );
}

const S_W: Record<string, Tx> = {
  ltc: { en: "LTc taken from a mouse infected with virus X", fr: "LTc prélevés chez une souris infectée par le virus X", ar: "لمفاويات LTc مأخوذة من فأر مصاب بالفيروس X" },
  w1: { en: "Cells infected with X, same CMH", fr: "Cellules infectées par X, même CMH", ar: "خلايا مصابة بـ X، نفس CMH" },
  w2: { en: "Cells infected with X, other CMH", fr: "Cellules infectées par X, CMH différent", ar: "خلايا مصابة بـ X، CMH مختلف" },
  w3: { en: "Cells infected with Y, same CMH", fr: "Cellules infectées par Y, même CMH", ar: "خلايا مصابة بـ Y، نفس CMH" },
  lysis: { en: "Lysis", fr: "Lyse", ar: "تحلل" },
  none: { en: "No lysis", fr: "Pas de lyse", ar: "لا تحلل" },
  end: { en: "The LTc kills only cells showing the peptide of virus X on its own CMH: double recognition", fr: "Le LTc ne tue que les cellules présentant le peptide du virus X sur son propre CMH : double reconnaissance", ar: "لا تقتل LTc إلا الخلايا التي تعرض ببتيد الفيروس X على CMH الخاص بها: التعرف المزدوج" },
};
const resultsSnap = () => specificityAt(clock.get().t).results;

export function WellsScene() {
  const lang = useLang();
  const results = useSyncExternalStore(clock.subscribe, resultsSnap, () => true);
  return (
    <group>
      {WELLS.map((w) => (
        <group key={w} position={[WELL_X[w], 0, 0]}>
          <group scale={W_K}>
            <Dish />
            <TargetCell at={[0, 0, 0]} r={W_R} cmh={WELL_CELLS[w].cmh} peptide={WELL_CELLS[w].peptide} fate={wellFate(w)} seed={3 + w} />
            <Ltc where={wellWhere(w)} toward={[0, 0, 0]} gather={wellGather(w)} label={false} seed={7 + w} />
          </group>
          <Word at={[0, 9.0, 0]} text={`${w}. ${tx(S_W[`w${w}`], lang)}`} color={WELL_CELLS[w].kills ? "#ff8a80" : "#e5e5ea"} h={0.85} />
          {results && <Word at={[0, -9.8, 2]} text={tx(WELL_CELLS[w].kills ? S_W.lysis : S_W.none, lang)} color={WELL_CELLS[w].kills ? "#ff6b62" : "#9fe8c0"} h={1.1} />}
        </group>
      ))}
      <Word at={[0, 11.8, 0]} text={tx(S_W.ltc, lang)} color={LTC_COLOR} h={0.95} />
      {results && <Word at={[0, -12.6, 2]} text={tx(S_W.end, lang)} color="#ffd60a" h={0.95} />}
    </group>
  );
}
