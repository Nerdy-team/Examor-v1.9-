"use client";
// The humoral response — the Ouchterlony test: a glass Petri dish of agar (amber, translucent), a well cut in its
// centre for the serum and six round it for antigens. A micropipette fills them; each spreads through the agar (a
// coloured halo growing over the hours); where antibodies meet the antigen they fit, a white arc of precipitate forms
// between the wells. Neighbouring arcs fuse (identity), cross (non-identity), or fuse with a spur (partial identity).

import { useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef, useSyncExternalStore } from "react";
import * as THREE from "three";
import { clock } from "../../core/clock";
import type { Tx } from "../../core/lesson";
import { lerp } from "../../core/math";
import { tx, useLang } from "../../i18n";
import { dotTexture } from "../../view3d/materials";
import { TextPool, Texts } from "../../view3d/inst";
import { Label } from "../../view3d/Label";
import { Pick } from "../../view3d/Pick";
import { ANTIGEN_COLOR, ANTIGEN_NAME, arcRadius, arcs, CENTRE_R, HALF, type Plate, relation, RELATION_NAME, SERUM_COLOR, SERUM_NAME, WELL_R, WELL_RING, wellAngle } from "./ouch";
import { plateShown } from "./ouchState";
import { pipetteAt, plateAt } from "./timing";

export const AGAR = "#e6c78c";
const DISH_R = 7.2;
const TOP = 0.5;
/** a point of the plate's plane (x right, y away) at height h */
const at = (x: number, y: number, h = TOP, out = new THREE.Vector3()) => out.set(x, h, -y);
const polar = (r: number, a: number, h = TOP, out = new THREE.Vector3()) => at(r * Math.cos(a), r * Math.sin(a), h, out);
const wellPos = (i: number, h = TOP, out = new THREE.Vector3()) => (i < 0 ? at(0, 0, h, out) : polar(WELL_RING, wellAngle(i), h, out));

const REL_COLOR = { identity: "#30d158", partial: "#ff9f0a", none: "#ff453a" } as const;
const W: Record<string, Tx> = { hour: { en: "Hour", fr: "Heure", ar: "الساعة" } };

/** the plate's key, to rebuild the arcs when it changes */
const keyOf = (p: Plate) => `${p.serum}|${p.wells.join(",")}`;
const plateSnap = () => keyOf(plateShown());
/** how far the arcs have formed, in steps */
const arcSnap = () => Math.round(plateAt(clock.get().t).arcs * 24);

/** the arcs' tubes for a plate, each formed over a part k (0 … 1) of its length, growing from its middle */
function arcTubes(p: Plate, k: number): THREE.TubeGeometry[] {
  if (k <= 0) return [];
  return arcs(p).flatMap((arc, i) => {
    if (!arc) return [];
    const mid = 0;
    const a = lerp(mid, arc.a, k);
    const b = lerp(mid, arc.b, k);
    const pts = Array.from({ length: 33 }, (_, j) => {
      const d = a + ((b - a) * j) / 32;
      return polar(arcRadius(d), wellAngle(i) + d, TOP + 0.03);
    });
    return [new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 0.075, 6, false)];
  });
}

function Arcs() {
  const key = useSyncExternalStore(clock.subscribe, plateSnap, () => keyOf(plateShown()));
  const k = useSyncExternalStore(clock.subscribe, arcSnap, () => 0);
  const tubes = useMemo(() => {
    const [serum, wells] = key.split("|");
    return arcTubes({ serum: serum as Plate["serum"], wells: wells.split(",") as Plate["wells"] }, k / 24);
  }, [key, k]);
  return (
    <Pick id="arc">
      {tubes.map((g, i) => (
        <mesh key={i} geometry={g}>
          <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.55} roughness={0.6} />
        </mesh>
      ))}
    </Pick>
  );
}

/** the dish, the agar, the wells (cut, then filled), the halos spreading from them */
function Dish() {
  const halos = useRef<(THREE.Mesh | null)[]>([]);
  const drops = useRef<(THREE.Mesh | null)[]>([]);
  const dot = useMemo(() => dotTexture(), []);
  useFrame(() => {
    const t = clock.get().t;
    const s = plateAt(t);
    const p = plateShown();
    for (let k = 0; k < 7; k++) {
      const i = k - 1;
      const color = i < 0 ? SERUM_COLOR : ANTIGEN_COLOR[p.wells[i]];
      const empty = i >= 0 && p.wells[i] === "empty";
      const d = drops.current[k];
      if (d) {
        d.visible = s.filled[k] > 0.01 && !empty;
        d.scale.setScalar(Math.max(0.001, s.filled[k]));
        (d.material as THREE.MeshStandardMaterial).color.set(color);
        (d.material as THREE.MeshStandardMaterial).emissive.set(color);
      }
      const h = halos.current[k];
      if (h) {
        const r = (i < 0 ? CENTRE_R : WELL_R) + (i < 0 ? 2.0 : 1.55) * Math.sqrt(s.hours / 48);
        h.visible = s.hours > 0.2 && !empty && (i < 0 || p.wells[i] !== "saline");
        h.scale.set(r * 2.2, r * 2.2, 1);
        const m = h.material as THREE.MeshBasicMaterial;
        m.color.set(color);
        m.opacity = 0.3 * Math.min(1, s.hours / 6) * (1 - 0.5 * (s.hours / 48));
      }
    }
  });
  const wells = [-1, 0, 1, 2, 3, 4, 5];
  return (
    <group>
      {/* the bench under it */}
      <mesh position={[0, -0.32, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[60, 40]} />
        <meshStandardMaterial color="#2a2a2e" roughness={0.6} />
      </mesh>
      {/* the glass dish */}
      <mesh position={[0, -0.25, 0]}>
        <cylinderGeometry args={[DISH_R + 0.1, DISH_R + 0.1, 0.12, 72]} />
        <meshPhysicalMaterial color="#dbeeff" roughness={0.05} transparent opacity={0.25} depthWrite={false} />
      </mesh>
      <mesh position={[0, 0.25, 0]}>
        <cylinderGeometry args={[DISH_R + 0.12, DISH_R + 0.12, 1.1, 72, 1, true]} />
        <meshPhysicalMaterial color="#dbeeff" roughness={0.05} transparent opacity={0.22} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <mesh position={[0, 0.8, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[DISH_R + 0.12, 0.05, 8, 96]} />
        <meshPhysicalMaterial color="#eef7ff" roughness={0.05} transparent opacity={0.5} />
      </mesh>
      {/* the agar */}
      <Pick id="agar">
        <mesh position={[0, 0.0, 0]}>
          <cylinderGeometry args={[DISH_R, DISH_R, 1.0, 72]} />
          <meshStandardMaterial color={AGAR} roughness={0.35} transparent opacity={0.62} emissive={AGAR} emissiveIntensity={0.12} depthWrite={false} />
        </mesh>
      </Pick>
      {/* the wells: holes (dark), then their liquid */}
      {wells.map((i, k) => {
        const p = wellPos(i, TOP + 0.004);
        const r = i < 0 ? CENTRE_R : WELL_R;
        return (
          <Pick key={i} id={i < 0 ? "centrewell" : "antigenwell"}>
            <mesh position={p} rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[r, 40]} />
              <meshStandardMaterial color="#4a3416" roughness={0.5} />
            </mesh>
            <mesh position={p} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[r, r + 0.07, 40]} />
              <meshStandardMaterial color="#fff1d0" roughness={0.4} />
            </mesh>
            <mesh ref={(m) => void (drops.current[k] = m)} position={[p.x, p.y + 0.006, p.z]} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
              <circleGeometry args={[r * 0.92, 40]} />
              <meshStandardMaterial color={SERUM_COLOR} emissive={SERUM_COLOR} emissiveIntensity={0.35} roughness={0.2} />
            </mesh>
            <mesh ref={(m) => void (halos.current[k] = m)} position={[p.x, p.y + 0.002, p.z]} rotation={[-Math.PI / 2, 0, 0]} visible={false} renderOrder={2}>
              <planeGeometry args={[1, 1]} />
              <meshBasicMaterial map={dot} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} />
            </mesh>
          </Pick>
        );
      })}
    </group>
  );
}

const PA = new THREE.Vector3();
const PB = new THREE.Vector3();
const OFF = new THREE.Vector3(3, 0, 3);

/** the micropipette, from well to well (the centre first) */
function Pipette() {
  const g = useRef<THREE.Group>(null);
  useFrame(() => {
    const s = pipetteAt(clock.get().t);
    const grp = g.current;
    if (!grp) return;
    grp.visible = s.on > 0;
    if (!s.on) return;
    wellPos(Math.max(-1, s.from), TOP, PA);
    wellPos(s.well, TOP, PB);
    if (s.from < -1) PA.copy(PB).add(OFF);
    grp.position.lerpVectors(PA, PB, s.travel);
    grp.position.y += 2.2 - 1.6 * s.dip + Math.sin(s.travel * Math.PI) * 0.6;
  });
  return (
    <group ref={g} visible={false}>
      <Pick id="pipette">
        {/* the clear tip, its end at the group's origin */}
        <mesh position={[0, 0.7, 0]}>
          <cylinderGeometry args={[0.16, 0.035, 1.4, 16, 1, true]} />
          <meshPhysicalMaterial color="#dbeeff" roughness={0.05} transparent opacity={0.45} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
        <mesh position={[0, 2.6, 0]}>
          <cylinderGeometry args={[0.3, 0.2, 2.4, 20]} />
          <meshStandardMaterial color="#e5e5ea" roughness={0.35} />
        </mesh>
        <mesh position={[0, 4.0, 0]}>
          <cylinderGeometry args={[0.36, 0.36, 0.5, 20]} />
          <meshStandardMaterial color="#5e5ce6" roughness={0.4} />
        </mesh>
        <mesh position={[0, 4.45, 0]}>
          <cylinderGeometry args={[0.16, 0.16, 0.4, 16]} />
          <meshStandardMaterial color="#f2f2f7" roughness={0.4} />
        </mesh>
      </Pick>
    </group>
  );
}

const words = new Texts();
const P = new THREE.Vector3();

export function PlateScene() {
  const lang = useLang();
  const formed = useSyncExternalStore(clock.subscribe, arcSnap, () => 0) > 12;
  const camera = useThree((s) => s.camera);
  useFrame(() => {
    const t = clock.get().t;
    const s = plateAt(t);
    const p = plateShown();
    words.toward.copy(camera.position).normalize();
    words.put(`${tx(W.hour, lang)} ${Math.floor(s.hours)}`, at(DISH_R + 2.6, DISH_R - 0.6, 0.2, P), 0.9, "#f5f5f7", 0.2);
    words.put(tx(SERUM_NAME[p.serum], lang), at(0, -DISH_R - 2.1, 0.2, P), 0.62, SERUM_COLOR, 0.2);
    p.wells.forEach((w, i) => {
      if (w === "empty") return;
      // the top and bottom wells named inside the dish, between the well and the rim; the side ones outside it
      const a = wellAngle(i);
      const side = Math.abs(Math.cos(a)) > 0.5;
      words.put(tx(ANTIGEN_NAME[w], lang), polar(side ? DISH_R + 2.6 : WELL_RING + 1.55, a, side ? 0.2 : TOP + 0.05, P), side ? 0.5 : 0.44, ANTIGEN_COLOR[w], 0.2);
    });
    // reading: each pair of neighbouring arcs named
    if (s.read > 0.5)
      p.wells.forEach((w, i) => {
        const j = (i + 1) % 6;
        const r = relation(p.serum, w, p.wells[j]).rel;
        if (!r) return;
        words.put(tx(RELATION_NAME[r], lang), polar(arcRadius(HALF) + 1.0, wellAngle(i) - HALF, TOP + 0.2, P), 0.46, REL_COLOR[r], 0.2);
      });
    words.done();
  });
  return (
    <group>
      <Dish />
      <Arcs />
      <Pipette />
      <TextPool max={16} pool={words} />
      <Label id="agar" at={[DISH_R - 1.6, TOP, 3.4]} />
      <Label id="centrewell" at={[0.4, TOP, 0.4]} />
      <Label id="antigenwell" at={polar(WELL_RING, wellAngle(1), TOP).toArray()} />
      <Label id="arc" at={polar(arcRadius(0), wellAngle(0), TOP).toArray()} visible={formed} />
    </group>
  );
}
