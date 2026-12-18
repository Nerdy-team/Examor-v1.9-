"use client";
// Self and non-self — the blood-group test card: four wells of test serum (anti-A, anti-B, anti-AB, anti-D). A drop
// of blood in each, stirred; where the serum's antibodies meet their antigen on the red cells, the blood clumps into
// red grains on a pale ground (agglutination); elsewhere it stays an even red. The group is read from the four wells.
// On the bench, the sample is the user's (or an unknown one).

import { useFrame, useThree } from "@react-three/fiber";
import { useSyncExternalStore } from "react";
import * as THREE from "three";
import { clock } from "../../core/clock";
import type { Vec3 } from "../../core/lesson";
import { clamp, smooth } from "../../core/math";
import { tx, useLang } from "../../i18n";
import { Instances, Pen, TextPool, Texts } from "../../view3d/inst";
import { Label } from "../../view3d/Label";
import { Pick } from "../../view3d/Pick";
import { bloodWord, GROUP_WORD, reacts, SERA, SERUM_NAME, type Serum } from "./abo";
import { rnd } from "./bloodArt";
import { cardSample } from "./cardState";
import { cardAt, span } from "./timing";

export const WELLS = [-14.25, -4.75, 4.75, 14.25];
const WZ = -0.8;
export const SERUM_COLOR: Record<Serum, string> = { antiA: "#4da3ff", antiB: "#ffd60a", antiAB: "#e5e5ea", antiD: "#c7c7cc" };
const BLOOD = new THREE.Color("#b3121f");
const PALE = new THREE.Color("#f4c7c3");
const GRAINS: Vec3[] = Array.from({ length: 34 }, (_, i) => {
  const a = rnd(i, 1) * Math.PI * 2;
  const r = Math.sqrt(rnd(i, 2)) * 2.3;
  return [Math.cos(a) * r, 0.16, Math.sin(a) * r];
});

const words = new Texts();
const grains = new Pen(null);
const parts = { drops: [] as (THREE.Mesh | null)[], blood: [] as (THREE.Mesh | null)[], stirs: [] as (THREE.Mesh | null)[], dropper: null as THREE.Group | null };
const C = new THREE.Vector3();

const markSnap = () => {
  const t = clock.get().t;
  const c = cardAt(t);
  const b = cardSample().blood;
  const first = SERA.findIndex((s) => reacts(b, s));
  return `${c.drop[3] > 0.8 ? 1 : 0}|${c.clump > 0.6 ? first : -1}`;
};

export function CardScene() {
  const lang = useLang();
  const camera = useThree((s) => s.camera);
  const [dropped, clumpAt] = useSyncExternalStore(clock.subscribe, markSnap, () => "0|-1").split("|").map(Number);
  useFrame(() => {
    const t = clock.get().t;
    const c = cardAt(t);
    const s = span("test");
    const { blood, hidden } = cardSample();
    words.toward.copy(camera.position).normalize();
    // the dropper, over each well in turn
    const d = parts.dropper;
    if (d) {
      const u = clamp((t - s.start - 0.55) / 0.9, 0, 3);
      const i = Math.floor(u);
      const f = u - i;
      const x = WELLS[i] + (WELLS[Math.min(i + 1, 3)] - WELLS[i]) * smooth(clamp((f - 0.55) / 0.45));
      const up = smooth(clamp((t - s.start - 4.6) / 0.8)) + (1 - smooth(clamp((t - s.start) / 0.6)));
      d.position.set(x, 6.6 + up * 9, WZ);
      d.visible = up < 0.98;
    }
    SERA.forEach((serum, i) => {
      const k = c.drop[i];
      const drop = parts.drops[i];
      if (drop) {
        drop.visible = k > 0.001 && k < 0.6;
        drop.position.set(WELLS[i], 4.6 - 4.4 * (k / 0.6), WZ);
      }
      const on = reacts(blood, serum);
      const b = parts.blood[i];
      if (b) {
        b.visible = k >= 0.6;
        const r = 0.35 + 0.65 * c.stir;
        b.scale.set(r, 1, r);
        (b.material as THREE.MeshStandardMaterial).color.copy(BLOOD).lerp(PALE, on ? c.clump * 0.85 : 0);
      }
      const st = parts.stirs[i];
      if (st) {
        st.visible = c.stir > 0.01 && c.stir < 0.99;
        const a = c.stir * Math.PI * 7 + i;
        st.position.set(WELLS[i] + Math.cos(a) * 1.3, 1.6, WZ + Math.sin(a) * 1.3);
        st.rotation.set(0.3 * Math.sin(a), 0, 0.3 * Math.cos(a));
      }
      if (on && c.clump > 0.01)
        GRAINS.forEach((g, j) => grains.ball(C.set(WELLS[i] + g[0] * (0.4 + 0.6 * c.stir), g[1], WZ + g[2] * (0.4 + 0.6 * c.stir)), (0.12 + 0.3 * rnd(j + i * 50, 3)) * c.clump, "#8a0c18"));
      words.put(SERUM_NAME[serum], C.set(WELLS[i], 0.3, 4.2), 1.1, "#3a3a3c", 0.4, false);
      if (c.result) words.put(on ? "+" : "−", C.set(WELLS[i], 0.3, 6.3), 1.6, on ? "#ff453a" : "#8e8e93", 0.4);
    });
    if (c.result) words.put(`${tx(GROUP_WORD, lang)} ${hidden ? "?" : bloodWord(blood)}`, C.set(0, 0.5, 10.4), 1.9, "#f5f5f7", 0.4);
    grains.done();
    words.done();
  });
  return (
    <group>
      <Pick id="card">
        <mesh position={[0, -0.25, 0]}>
          <boxGeometry args={[38, 0.5, 15]} />
          <meshStandardMaterial color="#f2f2f7" roughness={0.6} />
        </mesh>
        {WELLS.map((x) => (
          <mesh key={x} position={[x, 0.03, WZ]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[3.35, 0.12, 8, 48]} />
            <meshStandardMaterial color="#aeaeb2" />
          </mesh>
        ))}
      </Pick>
      <Pick id="serum">
        {SERA.map((s, i) => (
          <mesh key={s} position={[WELLS[i], 0.02, WZ]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[3.2, 48]} />
            <meshStandardMaterial color={SERUM_COLOR[s]} transparent opacity={0.75} />
          </mesh>
        ))}
      </Pick>
      <Pick id="drop">
        {SERA.map((s, i) => (
          <group key={s}>
            <mesh ref={(m) => void (parts.drops[i] = m)} visible={false}>
              <sphereGeometry args={[0.45, 16, 12]} />
              <meshPhysicalMaterial color="#b3121f" clearcoat={1} roughness={0.2} />
            </mesh>
            <mesh ref={(m) => void (parts.blood[i] = m)} position={[WELLS[i], 0.08, WZ]} visible={false}>
              <cylinderGeometry args={[2.6, 2.6, 0.1, 40]} />
              <meshStandardMaterial color="#b3121f" roughness={0.35} />
            </mesh>
          </group>
        ))}
        <group ref={(g) => void (parts.dropper = g)} visible={false}>
          <mesh position={[0, 0, 0]}>
            <cylinderGeometry args={[0.32, 0.32, 3.4, 16, 1, true]} />
            <meshStandardMaterial color="#e5e5ea" transparent opacity={0.4} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
          <mesh position={[0, -0.3, 0]}>
            <cylinderGeometry args={[0.24, 0.24, 2.2, 12]} />
            <meshStandardMaterial color="#b3121f" />
          </mesh>
          <mesh position={[0, -2.05, 0]} rotation={[Math.PI, 0, 0]}>
            <coneGeometry args={[0.3, 0.7, 12]} />
            <meshStandardMaterial color="#e5e5ea" transparent opacity={0.5} />
          </mesh>
          <mesh position={[0, 2.1, 0]} scale={[1, 1.3, 1]}>
            <sphereGeometry args={[0.6, 16, 12]} />
            <meshStandardMaterial color="#8e1b1b" roughness={0.6} />
          </mesh>
        </group>
      </Pick>
      {SERA.map((s, i) => (
        <mesh key={s} ref={(m) => void (parts.stirs[i] = m)} visible={false}>
          <boxGeometry args={[0.28, 3.6, 0.1]} />
          <meshStandardMaterial color="#f5f5f7" />
        </mesh>
      ))}
      <Pick id="agglutination">
        <Instances kind="ball" max={GRAINS.length * 4} pen={grains} emissive={0.1} roughness={0.5} />
      </Pick>
      <TextPool max={10} pool={words} />
      <Label id="card" at={[-17.5, 0.2, 6.2]} />
      <Label id="serum" at={[WELLS[0] - 2.2, 0.1, WZ - 2.4]} />
      <Label id="drop" at={[WELLS[3] + 1.6, 0.2, WZ + 1.2]} visible={dropped === 1} />
      <Label id="agglutination" at={[WELLS[Math.max(0, clumpAt)] + 0.8, 0.3, WZ + 0.6]} visible={clumpAt >= 0} />
    </group>
  );
}
