"use client";
// Photosynthesis, lesson 2 — ATP synthase up close, in the thylakoid membrane (1 unit ≈ 1 nm; the preview's model):
// many H⁺ in the lumen below, few in the stroma above. The H⁺ go out through the channel of the membrane part (CF0),
// one by one into the ring of c subunits, which turns, and the central stalk turns in the head (CF1), where ADP and Pi
// are joined into ATP, let go into the stroma.

import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { clock } from "../../core/clock";
import { Instances, Pen } from "../../view3d/inst";
import { Label } from "../../view3d/Label";
import { Pick } from "../../view3d/Pick";
import { ATP_COLOR, BALL_GEO, CF0_COLOR, Glow, type Item, type LitFn, PROTON_COLOR, Still } from "../photo/shared";
import { BEADS, HEAD_Y, HEADS, X } from "../photo/thylakoid";
import { ADP_COLOR } from "./jagendorf";
import { synthAt } from "./timing";

const AX = X.atp;
/** the lipids' heads round the synthase only */
const NEAR: Item[] = HEADS.filter((h) => Math.abs(h.p[0] - AX) < 22);
/** many H⁺ in the lumen, few in the stroma (fixed places, drifting) */
const LUMEN_H = Array.from({ length: 30 }, (_, i) => [AX - 18 + ((i * 7.3) % 36), -6 - ((i * 3.7) % 9), -12 + ((i * 5.9) % 24)] as const);
const STROMA_H = Array.from({ length: 4 }, (_, i) => [AX - 14 + i * 9, 9 + (i % 2) * 4, -6 + i * 4] as const);

const rotor = new Pen(null);
const flow = new Pen(null);
const mols = new Pen(null);
const V = new THREE.Vector3();
const W = new THREE.Vector3();
const sm = (k: number) => k * k * (3 - 2 * k);

function Moving() {
  useFrame(() => {
    const t = clock.get().t;
    const sp = synthAt(t);
    // the rotor: the c ring in the membrane and the central stalk up into the head
    const a0 = t * 1.8 * sp;
    for (let i = 0; i < 14; i++) {
      const a = a0 + (i / 14) * Math.PI * 2;
      for (const y of [-2.4, -0.8, 0.8, 2.4]) rotor.ball(V.set(AX + Math.cos(a) * 3.2, y, Math.sin(a) * 3.2), 0.95, i % 2 ? CF0_COLOR : "#c48f10");
    }
    for (let y = 3; y <= 12.5; y += 1.1) rotor.ball(V.set(AX + Math.cos(a0) * 0.6 * (y / 12), y, Math.sin(a0) * 0.6 * (y / 12)), 0.85, "#7d6bff");
    rotor.done();
    // H⁺ in the lumen and the stroma
    LUMEN_H.forEach((p, i) => flow.ball(V.set(p[0] + Math.sin(t * 0.7 + i) * 0.8, p[1] + Math.cos(t * 0.6 + i) * 0.5, p[2] + Math.sin(t * 0.5 + i * 2) * 0.8), 0.48, PROTON_COLOR));
    STROMA_H.forEach((p, i) => flow.ball(V.set(p[0] + Math.sin(t * 0.7 + i) * 0.8, p[1], p[2]), 0.48, PROTON_COLOR));
    // H⁺ going through: up from the lumen to the ring, round with it, out into the stroma
    if (sp > 0.05)
      for (let i = 0; i < 6; i++) {
        const k = (t * 0.32 * sp + i / 6) % 1;
        if (k < 0.35) {
          const u = sm(k / 0.35);
          V.set(AX + 5.6 - u * 2, -9 + u * 7, 1.5 - u * 1.5);
        } else if (k < 0.75) {
          const a = a0 + (k - 0.35) * 6 + i;
          V.set(AX + Math.cos(a) * 3.2, -1 + (k - 0.35) * 5, Math.sin(a) * 3.2);
        } else {
          const u = sm((k - 0.75) / 0.25);
          V.set(AX - 3 - u * 4, 1 + u * 7, 1 + u * 2);
        }
        flow.ball(V, 0.5, "#ff9e7a");
      }
    flow.done();
    // ADP + Pi come to the head, ATP leaves it
    if (sp > 0.05)
      for (let i = 0; i < 3; i++) {
        const k = (t * 0.2 * sp + i / 3) % 1;
        const a = (i / 3) * Math.PI * 2 + 0.6;
        if (k < 0.5) {
          const u = sm(k / 0.5);
          V.set(AX + Math.cos(a) * (12 - u * 7), 15 + (1 - u) * 4, Math.sin(a) * (12 - u * 7));
          mols.ball(V, 0.55, ADP_COLOR);
          mols.ball(W.set(V.x + 0.9, V.y, V.z), 0.5, ADP_COLOR);
          mols.ball(W.set(V.x + 0.9 + (1 - u) * 2, V.y + 0.3, V.z + (1 - u)), 0.45, "#ff9f0a");
        } else {
          const u = sm((k - 0.5) / 0.5);
          V.set(AX + Math.cos(a + 0.8) * (5 + u * 9), 16 + u * 6, Math.sin(a + 0.8) * (5 + u * 9));
          for (let b = 0; b < 3; b++) mols.ball(W.set(V.x + b * 0.85, V.y, V.z), 0.5, ATP_COLOR);
        }
      }
    mols.done();
  });
  return (
    <group>
      <Pick id="cf0">
        <Instances tinted kind="ball" max={80} pen={rotor} emissive={0.35} />
      </Pick>
      <Pick id="proton">
        <Instances tinted kind="ball" max={44} pen={flow} emissive={0.9} />
      </Pick>
      <Pick id="atp">
        <Instances tinted kind="ball" max={14} pen={mols} emissive={0.5} />
      </Pick>
    </group>
  );
}

/** ATP synthase up close; in a lesson: its parts lit in turn, turning */
export function SynthaseScene({ lit }: { lit?: LitFn } = {}) {
  return (
    <group position={[-AX, 0, 0]}>
      <Pick id="thylakoidmembrane">
        <Glow id="thylakoidmembrane" lit={lit}>
          <Still items={NEAR} geo={BALL_GEO} emissive={0.2} roughness={0.3} glass={0.3} />
          <mesh position={[AX, 0, 0]}>
            <boxGeometry args={[44, HEAD_Y * 1.5, 34]} />
            <meshStandardMaterial color="#c9a85a" transparent opacity={0.35} depthWrite={false} emissive="#6b5320" emissiveIntensity={0.4} />
          </mesh>
        </Glow>
      </Pick>
      <Pick id="cf1">
        <Glow id="cf1" lit={lit}>
          <Still items={BEADS.atp} geo={BALL_GEO} emissive={0.28} roughness={0.3} glass={0.35} />
        </Glow>
      </Pick>
      <Glow id="cf0" lit={lit}>
        <Glow id="proton" lit={lit}>
          <Glow id="adp" lit={lit}>
            <Glow id="atp" lit={lit}>
              <Moving />
            </Glow>
          </Glow>
        </Glow>
      </Glow>
      <Label id="cf1" at={[AX, 20.5, 0]} side="above" />
      <Label id="cf0" at={[AX - 3.6, 0, 3]} side="left" />
      <Label id="atpsynthase" at={[AX, 8, 1]} side="right" />
      <Label id="proton" at={[AX - 12, -10, 6]} side="left" />
      <Label id="adp" at={[AX + 11, 16.5, 0]} side="right" />
      <Label id="atp" at={[AX - 10, 22, 2]} side="left" />
      <Label id="lumen" at={[AX + 16, -12, 0]} side="right" />
      <Label id="stroma" at={[AX + 16, 12, 0]} side="right" />
    </group>
  );
}
