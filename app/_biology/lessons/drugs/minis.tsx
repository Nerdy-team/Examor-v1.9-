"use client";
// The small models of the drugs lesson, about 2 units across.

import { useMemo } from "react";
import * as THREE from "three";
import { glowMaterial } from "../../view3d/materials";
import { neuronMini } from "../nerve/minis";
import { Ending, gated, Strip } from "../synapse/minis";
import { PAINBUTTON_COLOR, SP_COLOR, SPR_COLOR } from "../synapse/synapseScene";
import { brainGeometry } from "../self/anatomy";
import { BRAIN_COLOR, ENK_COLOR, PAIN_COLOR, PIN_COLOR, RELAY_COLOR } from "./painScene";
import { ACETYL_COLOR, MORPHINE_COLOR, NALOXONE_COLOR, OPIOIDR_COLOR } from "./enkScene";

const glow = (c: string, e = 0.45) => <meshStandardMaterial color={c} emissive={c} emissiveIntensity={e} roughness={0.4} />;
function Rod({ pts, r, color }: { pts: [number, number, number][]; r: number; color: string }) {
  const g = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 24, r, 8, false), [pts, r]);
  return <mesh geometry={g}>{glow(color)}</mesh>;
}

export const PinMini = () => (
  <group rotation={[0, 0, -0.9]}>
    <mesh position={[0, -0.1, 0]}>
      <cylinderGeometry args={[0.05, 0.01, 2, 10]} />
      <meshStandardMaterial color={PIN_COLOR} emissive={PIN_COLOR} emissiveIntensity={0.4} metalness={0.6} roughness={0.25} />
    </mesh>
    <mesh position={[0, 1, 0]}>
      <sphereGeometry args={[0.28, 18, 12]} />
      {glow("#ff453a", 0.5)}
    </mesh>
  </group>
);
const END_PTS: [number, number, number][][] = [
  [[-1, -0.6, 0], [-0.2, -0.2, 0], [0.5, 0.5, 0.1], [0.9, 0.9, 0]],
  [[-0.2, -0.2, 0], [0.4, -0.1, 0.1], [1, 0.1, 0]],
  [[0.5, 0.5, 0.1], [0.6, 1.0, 0.2], [0.4, 1.2, 0]],
  [[0.4, -0.1, 0.1], [0.8, -0.6, 0], [1.1, -0.7, 0]],
];
/** free nerve endings: a fibre branching into bare tips */
export const NociceptorMini = () => (
  <group>
    {END_PTS.map((p, i) => (
      <Rod key={i} pts={p} r={i ? 0.04 : 0.06} color={PAIN_COLOR} />
    ))}
  </group>
);
export const PainFibreMini = neuronMini(PAIN_COLOR, "side");
export const RelayMini = neuronMini(RELAY_COLOR, "middle");
export const BrainMini = () => {
  const g = useMemo(() => brainGeometry(), []);
  const rim = useMemo(() => glowMaterial({ color: BRAIN_COLOR, power: 2, strength: 0.8, base: 0.05 }), []);
  return (
    <group rotation={[0, Math.PI / 2, 0]} scale={0.62}>
      <mesh geometry={g} position={[0, -15.35, -0.05]}>
        <meshStandardMaterial color={BRAIN_COLOR} emissive={BRAIN_COLOR} emissiveIntensity={0.15} transparent opacity={0.3} depthWrite={false} />
      </mesh>
      <mesh geometry={g} position={[0, -15.35, -0.05]} material={rim} />
      <mesh position={[0.1, 1.15, 0]} scale={0.35}>
        <sphereGeometry args={[1, 16, 12]} />
        <meshBasicMaterial color="#ff6b4a" toneMapped={false} />
      </mesh>
    </group>
  );
};
/** the enkephalin neuron's button resting on the pain fibre's */
export const EnkNeuronMini = () => (
  <group>
    <Rod pts={[[1.2, -0.6, 0], [0.4, -0.35, 0], [-0.1, -0.25, 0]]} r={0.1} color={PAIN_COLOR} />
    <mesh position={[-0.3, -0.25, 0]} scale={0.38}>
      <sphereGeometry args={[1, 20, 14]} />
      {glow(PAIN_COLOR)}
    </mesh>
    <Rod pts={[[-0.8, 1.2, 0], [-0.5, 0.6, 0], [-0.25, 0.25, 0]]} r={0.08} color={ENK_COLOR} />
    <mesh position={[-0.2, 0.18, 0]} scale={0.24}>
      <sphereGeometry args={[1, 16, 12]} />
      {glow(ENK_COLOR, 0.7)}
    </mesh>
  </group>
);
/** a fibre coming down, an impulse on it */
export const DescendingMini = () => (
  <group>
    <Rod pts={[[-0.5, 1.1, 0], [-0.1, 0.3, 0], [0.1, -0.5, 0], [0.4, -1, 0]]} r={0.07} color={ENK_COLOR} />
    <mesh position={[-0.13, 0.35, 0.05]} scale={0.16}>
      <sphereGeometry args={[1, 12, 10]} />
      <meshBasicMaterial color="#c9fff8" toneMapped={false} />
    </mesh>
  </group>
);

// ── the substance P synapse ──
export const PainButtonMini = () => (
  <group>
    <Strip />
    <Ending color={PAINBUTTON_COLOR} />
  </group>
);
/** substance P: a small peptide, a chain of 11 amino acids */
const SP_CHAIN: [number, number, number][] = Array.from({ length: 11 }, (_, i) => [-1 + i * 0.2, 0.32 * Math.sin(i * 1.1), 0.18 * Math.cos(i * 1.3)]);
export const SubstancePMini = () => (
  <group>
    {SP_CHAIN.map((p, i) => (
      <mesh key={i} position={p} scale={0.15}>
        <sphereGeometry args={[1, 14, 10]} />
        {glow(i % 2 ? SP_COLOR : "#ff8fa3", 0.6)}
      </mesh>
    ))}
  </group>
);
export const SpReceptorMini = gated(SPR_COLOR, "#ead6ff", 0, true);

// ── the enkephalin synapse ──
/** enkephalin: a very small peptide, 5 amino acids */
export const EnkephalinMini = () => (
  <group>
    {[0, 1, 2, 3, 4].map((i) => (
      <mesh key={i} position={[-0.7 + i * 0.35, 0.25 * Math.sin(i * 1.4), 0.15 * Math.cos(i)]} scale={0.2}>
        <sphereGeometry args={[1, 14, 10]} />
        {glow(i % 2 ? ENK_COLOR : "#a6fff5", 0.6)}
      </mesh>
    ))}
  </group>
);
/** an opioid receptor: a ring of subunits in a strip of membrane */
export const OpioidReceptorMini = () => (
  <group rotation={[0.5, 0, 0]}>
    <mesh position={[0, -0.05, 0]}>
      <boxGeometry args={[2.2, 0.4, 1.2]} />
      <meshStandardMaterial color="#e8c79a" emissive="#e8c79a" emissiveIntensity={0.15} transparent opacity={0.35} depthWrite={false} />
    </mesh>
    {[0, 1, 2, 3, 4, 5].map((i) => (
      <mesh key={i} position={[0.4 * Math.cos((i / 6) * Math.PI * 2), 0.1, 0.4 * Math.sin((i / 6) * Math.PI * 2)]} scale={0.26}>
        <sphereGeometry args={[1, 14, 10]} />
        {glow(OPIOIDR_COLOR, 0.5)}
      </mesh>
    ))}
    <mesh position={[0, 0.55, 0]} scale={0.17}>
      <sphereGeometry args={[1, 12, 10]} />
      {glow(ENK_COLOR, 0.8)}
    </mesh>
  </group>
);

// ── morphine and heroin ──
const RING5: [number, number, number][] = [0, 1, 2, 3, 4].map((i) => [0.5 * Math.cos((i / 5) * Math.PI * 2), 0.5 * Math.sin((i / 5) * Math.PI * 2), 0]);
const drugMini = (acetyl: boolean) =>
  function DrugMini() {
    return (
      <group rotation={[0.4, 0.3, 0]}>
        {RING5.map((p, i) => (
          <mesh key={i} position={p} scale={0.3}>
            <sphereGeometry args={[1, 16, 12]} />
            {glow(MORPHINE_COLOR, 0.55)}
          </mesh>
        ))}
        {acetyl &&
          ([
            [-1.0, 0.4, 0.1],
            [1.0, 0.4, -0.1],
          ] as [number, number, number][]).map((p, i) => (
            <mesh key={i} position={p} scale={0.26}>
              <sphereGeometry args={[1, 14, 10]} />
              {glow(ACETYL_COLOR, 0.4)}
            </mesh>
          ))}
      </group>
    );
  };
export const MorphineMini = drugMini(false);
export const HeroinMini = drugMini(true);
export const NaloxoneMini = () => (
  <group rotation={[0.4, 0.3, 0]}>
    {([0, 1, 2, 3].map((i) => [0.45 * Math.cos((i / 4) * Math.PI * 2), 0.45 * Math.sin((i / 4) * Math.PI * 2), 0]) as [number, number, number][]).concat([[0.95, 0, 0]]).map((p, i) => (
      <mesh key={i} position={p} scale={0.3}>
        <sphereGeometry args={[1, 16, 12]} />
        {glow(NALOXONE_COLOR, 0.55)}
      </mesh>
    ))}
  </group>
);
