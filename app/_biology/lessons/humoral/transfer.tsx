"use client";
// The humoral response — the serum-transfer experiment (a diagram, not to scale): four mice on a lab bench, each on its
// blue pad; in front, a rack of vials (tetanus toxin, anatoxin, diphtheria toxin), a tube and a small centrifuge. A
// syringe fills at a vial and injects a mouse in its flank. Mouse 1 (toxin): trembles, stiffens, and dies on its side;
// mouse 2 (anatoxin, toxin 15 days later): lives; blood taken from mouse 2 is spun in the centrifuge, its serum (above
// the blood cells) taken; mouse 3 (that serum, then toxin): lives; mouse 4 (that serum, then diphtheria toxin): dies.

import { useFrame, useThree } from "@react-three/fiber";
import { useRef, useSyncExternalStore } from "react";
import * as THREE from "three";
import { clock } from "../../core/clock";
import type { Tx } from "../../core/lesson";
import { tx, useLang } from "../../i18n";
import { MovingLabel, TextPool, Texts } from "../../view3d/inst";
import { Label } from "../../view3d/Label";
import { Pick } from "../../view3d/Pick";
import { Rodent } from "../dna/mouse";
import {
  BENCH_Y,
  CENTRIFUGE,
  dayIn,
  knownAt,
  LIQUID,
  MICE,
  MOUSE_K,
  mouseAt,
  span,
  stepAt,
  STEPS,
  syringeAt,
  TUBE_HOME,
  tubeAt,
  VIAL_H,
  type Vial,
  VIALS,
} from "./timing";

export const MOUSE_COLOR = "#ecebe8";
export const PAD_COLOR = "#bcd7f2";
export const GLASS = "#dbeeff";
export const CAP: Record<Vial, string> = { toxin: "#b0123f", anatoxin: "#e07b00", diphtheria: "#1e8c47" };

export const W: Record<string, Tx> = {
  day: { en: "Day", fr: "Jour", ar: "اليوم" },
  mouse: { en: "Mouse", fr: "Souris", ar: "الفأر" },
  dies: { en: "dies", fr: "meurt", ar: "يموت" },
  lives: { en: "lives", fr: "survit", ar: "يعيش" },
  m1: { en: "tetanus toxin", fr: "toxine tétanique", ar: "ذيفان كزازي" },
  m2: { en: "anatoxin, toxin on day 15", fr: "anatoxine, toxine au jour 15", ar: "ذيفان معدّل، ثم الذيفان في اليوم 15" },
  m3: { en: "serum of mouse 2, then toxin", fr: "sérum de la souris 2, puis toxine", ar: "مصل الفأر 2، ثم الذيفان" },
  m4: { en: "serum of mouse 2, then diphtheria toxin", fr: "sérum de la souris 2, puis toxine diphtérique", ar: "مصل الفأر 2، ثم ذيفان خناقي" },
  end: {
    en: "The protection is carried by the serum, and it is specific",
    fr: "La protection est transmise par le sérum, et elle est spécifique",
    ar: "الحماية تنتقل عن طريق المصل، وهي نوعية",
  },
};
export const GIVEN = [W.m1, W.m2, W.m3, W.m4];
/** the same, in two short lines over each mouse */
const LINES: Tx[][] = [
  [W.m1],
  [
    { en: "anatoxin", fr: "anatoxine", ar: "ذيفان معدّل" },
    { en: "toxin on day 15", fr: "toxine au jour 15", ar: "الذيفان في اليوم 15" },
  ],
  [
    { en: "serum of mouse 2", fr: "sérum de la souris 2", ar: "مصل الفأر 2" },
    { en: "then toxin", fr: "puis toxine", ar: "ثم الذيفان" },
  ],
  [
    { en: "serum of mouse 2", fr: "sérum de la souris 2", ar: "مصل الفأر 2" },
    { en: "then diphtheria toxin", fr: "puis toxine diphtérique", ar: "ثم الذيفان الخناقي" },
  ],
];

const words = new Texts();
const C = new THREE.Vector3();
const Y = new THREE.Vector3(0, 1, 0);
const D = new THREE.Vector3();
const HOME = new THREE.Vector3();
const SLOT = new THREE.Vector3();

/** how ill a mouse looks (in steps, to re-colour its coat only when it changes) */
const illSnap = (i: number) => () => Math.round(mouseAt(i, clock.get().t).ill * 4);
const SNAPS = [0, 1, 2, 3].map(illSnap);
const DULL = new THREE.Color("#b9b2a8");

/** a mouse of the experiment: breathing; ill: trembling, stiff (nose up, the back arched by tetanus), its coat dull;
 *  dead: on its side */
function Mouse({ i }: { i: number }) {
  const g = useRef<THREE.Group>(null);
  const ill = useSyncExternalStore(clock.subscribe, SNAPS[i], () => 0);
  const coat = `#${new THREE.Color(MOUSE_COLOR).lerp(DULL, ill / 4).getHexString()}`;
  useFrame(() => {
    const t = clock.get().t;
    const m = mouseAt(i, t);
    const grp = g.current;
    if (!grp) return;
    grp.visible = m.here > 0.01;
    const live = 1 - m.dead;
    const tremble = m.ill * live * Math.sin(t * 46 + i) * 0.05;
    grp.position.set(MICE[i][0], MICE[i][1] + 0.12 * m.dead + Math.max(0, 0.04 * Math.sin(t * 7 + i)) * (1 - m.ill), MICE[i][2]);
    grp.rotation.set(-Math.PI / 2 * m.dead + tremble, 0, tremble * 0.6 + 0.2 * m.ill * live);
    const breathe = 1 + 0.025 * Math.sin(t * (5 + i)) * live;
    grp.scale.set(MOUSE_K * m.here, MOUSE_K * m.here * breathe * (1 + 0.04 * m.ill * live), MOUSE_K * m.here);
  });
  return (
    <group ref={g} visible={false}>
      <Pick id={`mouse${i + 1}`}>
        <Rodent color={coat} />
      </Pick>
    </group>
  );
}

/** a glass vial: its liquid, a coloured rubber cap */
function VialMesh({ v }: { v: Vial }) {
  const p = VIALS[v];
  return (
    <Pick id={v}>
      <group position={[p[0], p[1], p[2]]}>
        <mesh position={[0, VIAL_H / 2, 0]}>
          <cylinderGeometry args={[0.36, 0.36, VIAL_H, 24, 1, true]} />
          <meshPhysicalMaterial color={GLASS} roughness={0.08} transparent opacity={0.35} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
        <mesh position={[0, 0.5, 0]}>
          <cylinderGeometry args={[0.32, 0.32, 0.95, 24]} />
          <meshStandardMaterial color={LIQUID[v]} roughness={0.25} emissive={LIQUID[v]} emissiveIntensity={0.25} transparent opacity={0.85} />
        </mesh>
        <mesh position={[0, VIAL_H + 0.12, 0]}>
          <cylinderGeometry args={[0.38, 0.38, 0.26, 24]} />
          <meshStandardMaterial color={CAP[v]} roughness={0.55} />
        </mesh>
      </group>
    </Pick>
  );
}

/** the syringe: needle, transparent barrel with its liquid, the plunger; the tip at the group's origin, along +y */
function Syringe() {
  const g = useRef<THREE.Group>(null);
  const liquid = useRef<THREE.Mesh>(null);
  const plunger = useRef<THREE.Group>(null);
  useFrame(() => {
    const s = syringeAt(clock.get().t);
    const grp = g.current;
    if (!grp) return;
    grp.visible = s.on > 0.02;
    grp.position.set(...s.tip);
    grp.quaternion.setFromUnitVectors(Y, D.set(...s.dir));
    grp.scale.setScalar(Math.max(0.001, s.on));
    const L = 1.4 * s.fill;
    if (liquid.current) {
      liquid.current.visible = s.fill > 0.01;
      liquid.current.scale.set(1, Math.max(0.001, L), 1);
      liquid.current.position.y = 1.12 + L / 2;
      (liquid.current.material as THREE.MeshStandardMaterial).color.set(LIQUID[s.liquid]);
      (liquid.current.material as THREE.MeshStandardMaterial).emissive.set(LIQUID[s.liquid]);
    }
    if (plunger.current) plunger.current.position.y = 1.12 + L;
  });
  return (
    <group ref={g} visible={false}>
      <Pick id="syringe">
        <mesh position={[0, 0.45, 0]}>
          <cylinderGeometry args={[0.018, 0.012, 0.9, 8]} />
          <meshStandardMaterial color="#d9dee5" metalness={0.35} roughness={0.25} emissive="#3a4048" />
        </mesh>
        <mesh position={[0, 0.98, 0]}>
          <cylinderGeometry args={[0.09, 0.05, 0.16, 16]} />
          <meshStandardMaterial color="#5ac8fa" roughness={0.4} />
        </mesh>
        <mesh position={[0, 1.85, 0]}>
          <cylinderGeometry args={[0.18, 0.18, 1.6, 24, 1, true]} />
          <meshPhysicalMaterial color={GLASS} roughness={0.06} transparent opacity={0.3} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
        <mesh ref={liquid} visible={false}>
          <cylinderGeometry args={[0.155, 0.155, 1, 20]} />
          <meshStandardMaterial color={LIQUID.toxin} roughness={0.3} emissive={LIQUID.toxin} emissiveIntensity={0.3} />
        </mesh>
        <group ref={plunger}>
          <mesh position={[0, 0.06, 0]}>
            <cylinderGeometry args={[0.16, 0.16, 0.12, 20]} />
            <meshStandardMaterial color="#2c2c2e" roughness={0.6} />
          </mesh>
          <mesh position={[0, 0.9, 0]}>
            <boxGeometry args={[0.07, 1.6, 0.2]} />
            <meshStandardMaterial color="#f2f2f7" roughness={0.4} transparent opacity={0.85} />
          </mesh>
          <mesh position={[0, 1.72, 0]}>
            <cylinderGeometry args={[0.3, 0.3, 0.05, 24]} />
            <meshStandardMaterial color="#f2f2f7" roughness={0.4} />
          </mesh>
        </group>
        <mesh position={[0, 2.62, 0]}>
          <boxGeometry args={[0.75, 0.05, 0.3]} />
          <meshStandardMaterial color="#f2f2f7" roughness={0.4} transparent opacity={0.7} />
        </mesh>
      </Pick>
    </group>
  );
}

/** the tube: blood in it, spun, then serum (straw yellow) over the blood cells; and the centrifuge it is spun in */
function TubeAndCentrifuge() {
  const tube = useRef<THREE.Group>(null);
  const rotor = useRef<THREE.Group>(null);
  const red = useRef<THREE.Mesh>(null);
  const yellow = useRef<THREE.Mesh>(null);
  useFrame(() => {
    const t = clock.get().t;
    const s = tubeAt(t);
    const angle = s.spin * Math.PI * 26;
    if (rotor.current) rotor.current.rotation.y = angle;
    const tb = tube.current;
    if (tb) {
      // home in its rack → into the rotor (tilted, going round with it) → home
      HOME.set(TUBE_HOME[0], TUBE_HOME[1] + 0.05, TUBE_HOME[2]);
      SLOT.set(CENTRIFUGE[0] + Math.cos(angle) * 0.45, CENTRIFUGE[1] + 0.55, CENTRIFUGE[2] - Math.sin(angle) * 0.45);
      tb.position.lerpVectors(HOME, SLOT, s.away);
      tb.position.y += Math.sin(s.away * Math.PI) * 1.5 * (s.spin > 0 && s.spin < 1 ? 0 : 1);
      tb.rotation.set(0, angle * s.away, -0.6 * s.away);
      tb.scale.setScalar(1 - 0.35 * s.away);
    }
    // blood (dark red) → blood cells below, serum above; the serum taken out bit by bit
    const total = 1.05 * s.blood;
    const cells = total * (1 - 0.45 * s.sep);
    const serum = total * 0.45 * s.sep * s.serumLeft;
    if (red.current) {
      red.current.visible = total > 0.01;
      red.current.scale.set(1, Math.max(0.001, cells), 1);
      red.current.position.y = 0.12 + cells / 2;
    }
    if (yellow.current) {
      yellow.current.visible = serum > 0.01;
      yellow.current.scale.set(1, Math.max(0.001, serum), 1);
      yellow.current.position.y = 0.12 + cells + serum / 2;
    }
  });
  return (
    <group>
      {/* the tube's rack */}
      <mesh position={[TUBE_HOME[0], BENCH_Y + 0.25, TUBE_HOME[2]]}>
        <boxGeometry args={[0.8, 0.5, 0.8]} />
        <meshStandardMaterial color="#8e8e93" roughness={0.5} />
      </mesh>
      <group ref={tube}>
        <Pick id="serum">
          <mesh position={[0, 0.85, 0]}>
            <cylinderGeometry args={[0.2, 0.2, 1.5, 20, 1, true]} />
            <meshPhysicalMaterial color={GLASS} roughness={0.06} transparent opacity={0.35} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
          <mesh position={[0, 0.05, 0]} rotation={[Math.PI, 0, 0]}>
            <coneGeometry args={[0.2, 0.2, 20, 1, true]} />
            <meshPhysicalMaterial color={GLASS} roughness={0.06} transparent opacity={0.35} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
          <mesh ref={red} visible={false}>
            <cylinderGeometry args={[0.17, 0.17, 1, 18]} />
            <meshStandardMaterial color={LIQUID.blood} roughness={0.35} />
          </mesh>
          <mesh ref={yellow} visible={false}>
            <cylinderGeometry args={[0.17, 0.17, 1, 18]} />
            <meshStandardMaterial color={LIQUID.serum} roughness={0.25} emissive={LIQUID.serum} emissiveIntensity={0.3} transparent opacity={0.9} />
          </mesh>
        </Pick>
      </group>
      <Pick id="centrifuge">
        <group position={CENTRIFUGE}>
          <mesh position={[0, 0.3, 0]}>
            <cylinderGeometry args={[1.0, 1.1, 0.6, 32]} />
            <meshStandardMaterial color="#e5e5ea" roughness={0.45} />
          </mesh>
          <mesh position={[0, 0.61, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.72, 1.0, 40]} />
            <meshStandardMaterial color="#c7c7cc" roughness={0.4} side={THREE.DoubleSide} />
          </mesh>
          <group ref={rotor} position={[0, 0.58, 0]}>
            <mesh>
              <cylinderGeometry args={[0.7, 0.7, 0.06, 32]} />
              <meshStandardMaterial color="#636366" metalness={0.3} roughness={0.35} emissive="#1c1c1e" />
            </mesh>
            {[0, 1, 2, 3, 4, 5].map((k) => (
              <mesh key={k} position={[Math.cos((k * Math.PI) / 3) * 0.45, 0.04, Math.sin((k * Math.PI) / 3) * 0.45]}>
                <cylinderGeometry args={[0.1, 0.1, 0.04, 12]} />
                <meshStandardMaterial color="#2c2c2e" />
              </mesh>
            ))}
          </group>
          {/* the lid, open, standing behind */}
          <mesh position={[0, 1.25, -1.0]} rotation={[-1.25, 0, 0]}>
            <cylinderGeometry args={[1.0, 1.0, 0.08, 32]} />
            <meshPhysicalMaterial color="#cfe8ff" roughness={0.1} transparent opacity={0.4} depthWrite={false} />
          </mesh>
          <mesh position={[0.75, 0.3, 0.7]}>
            <boxGeometry args={[0.3, 0.16, 0.08]} />
            <meshStandardMaterial color="#30d158" emissive="#30d158" emissiveIntensity={0.6} />
          </mesh>
        </group>
      </Pick>
    </group>
  );
}

/** the bench: a dark top, a blue pad under each mouse */
function Bench() {
  return (
    <group>
      <mesh position={[0, BENCH_Y - 0.25, 1.4]} receiveShadow>
        <boxGeometry args={[30, 0.5, 11.5]} />
        <meshStandardMaterial color="#3a3a3e" roughness={0.55} />
      </mesh>
      <mesh position={[0, BENCH_Y - 0.25, 7.18]}>
        <boxGeometry args={[30, 0.52, 0.06]} />
        <meshStandardMaterial color="#5a5a60" roughness={0.4} />
      </mesh>
      {MICE.map((m, i) => (
        <mesh key={i} position={[m[0], BENCH_Y + 0.012, m[2] + 0.3]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[6.2, 3.8]} />
          <meshStandardMaterial color={PAD_COLOR} roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
}

const wordSnap = () => {
  const t = clock.get().t;
  return STEPS.map((_, i) => (mouseAt(i, t).here > 0.5 ? 1 : 0)).join("") + (syringeAt(t).on > 0.5 ? "1" : "0");
};
const LP = new THREE.Vector3();

export function TransferScene() {
  const lang = useLang();
  const camera = useThree((s) => s.camera);
  const here = useSyncExternalStore(clock.subscribe, wordSnap, () => "10000");
  useFrame(() => {
    const t = clock.get().t;
    const s = stepAt(t);
    words.toward.copy(camera.position).normalize();
    words.put(`${tx(W.day, lang)} ${Math.floor(dayIn(s, t))}`, C.set(0, 4.6, -4.2), 1.2, "#f5f5f7", 0.3);
    STEPS.forEach((_, i) => {
      if (mouseAt(i, t).here < 0.5) return;
      const m = MICE[i];
      LINES[i].forEach((line, k) => words.put(tx(line, lang), C.set(m[0], 3.05 - k * 0.6, m[2]), 0.5, "#aeaeb2", 0.3));
      if (knownAt(i, t)) {
        const dies = mouseAt(i, t).dead > 0.5;
        words.put(tx(dies ? W.dies : W.lives, lang), C.set(m[0], 3.95, m[2]), 1.0, dies ? "#ff453a" : "#30d158", 0.3);
      }
    });
    if (t >= span("specific").end - 1.6 || t >= span("transfer").end) words.put(tx(W.end, lang), C.set(0, -0.6, 9.3), 0.9, "#64d2ff", 0.3);
    words.done();
  });
  return (
    <group>
      <Bench />
      {[0, 1, 2, 3].map((i) => (
        <Mouse key={i} i={i} />
      ))}
      {(["toxin", "anatoxin", "diphtheria"] as Vial[]).map((v) => (
        <VialMesh key={v} v={v} />
      ))}
      <TubeAndCentrifuge />
      <Syringe />
      <TextPool max={20} pool={words} />
      {[0, 1, 2, 3].map((i) => (
        <Label key={i} id={`mouse${i + 1}`} at={[MICE[i][0] - 1.9, 1.5, 0]} visible={here[i] === "1"} />
      ))}
      <Label id="toxin" at={[VIALS.toxin[0], VIALS.toxin[1] + VIAL_H + 0.3, VIALS.toxin[2]]} />
      <Label id="anatoxin" at={[VIALS.anatoxin[0], VIALS.anatoxin[1] + VIAL_H + 1.3, VIALS.anatoxin[2]]} />
      <Label id="diphtheria" at={[VIALS.diphtheria[0], VIALS.diphtheria[1] + VIAL_H + 0.3, VIALS.diphtheria[2]]} />
      <Label id="centrifuge" at={[CENTRIFUGE[0] + 0.6, CENTRIFUGE[1] + 1.9, CENTRIFUGE[2] - 0.8]} />
      <MovingLabel id="syringe" visible={here[4] === "1"} where={(t, out) => out.set(...syringeAt(t).tip).add(LP.set(...syringeAt(t).dir).multiplyScalar(2.9))} />
      <Label id="serum" at={[TUBE_HOME[0], TUBE_HOME[1] + 2.3, TUBE_HOME[2]]} />
    </group>
  );
}
