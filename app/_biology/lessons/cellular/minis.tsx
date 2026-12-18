"use client";
// The small models of the cell-mediated lesson, about 2 units across.

import { MOUSE_COLOR, Rodent } from "../dna/mouse";
import { Syringe, TestTube } from "../self/glyco";
import { BCG_COLOR, KOCH_COLOR, SERUM_COLOR, TCELLS_COLOR, Vial } from "./bench";
import { PEPTIDE_COLOR, Virus } from "./recognition";

export const MouseMini = () => (
  <group scale={0.3} rotation={[0, -0.6, 0]}>
    <Rodent color={MOUSE_COLOR} />
  </group>
);
export const BcgMini = () => (
  <group scale={0.48} position={[0, -0.9, 0]}>
    <Vial color={BCG_COLOR} cap="#1c1c1e" />
  </group>
);
export const KochMini = () => (
  <group scale={0.48} position={[0, -0.9, 0]}>
    <Vial color={KOCH_COLOR} cap="#8a0c18" />
  </group>
);
export const SerumMini = () => (
  <group scale={0.26} position={[0, -1.1, 0]}>
    <TestTube level={0.4} color={SERUM_COLOR} />
  </group>
);
export const TCellsMini = () => (
  <group scale={0.26} position={[0, -1.1, 0]}>
    <TestTube level={0.4} color={TCELLS_COLOR} />
  </group>
);
export const SyringeMini = () => (
  <group scale={0.3} rotation={[0, 0, 0.9]} position={[0.7, -0.6, 0]}>
    <Syringe fill={0.6} color={BCG_COLOR} />
  </group>
);

// ── recognition ──
export const VirusMini = () => <Virus r={0.75} />;
const cellBall = (color: string, dots?: string) =>
  function CellMini() {
    return (
      <group>
        <mesh scale={0.9}>
          <icosahedronGeometry args={[1, 3]} />
          <meshStandardMaterial color={color} transparent opacity={0.35} emissive={color} emissiveIntensity={0.2} />
        </mesh>
        <mesh scale={0.4}>
          <sphereGeometry args={[1, 20, 14]} />
          <meshStandardMaterial color="#3a8f6e" emissive="#3a8f6e" emissiveIntensity={0.3} />
        </mesh>
        {Array.from({ length: 12 }, (_, i) => {
          const a = (i / 12) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.cos(a) * 0.98, Math.sin(a) * 0.98, 0]} scale={0.09}>
              <sphereGeometry args={[1, 10, 8]} />
              <meshStandardMaterial color={dots && i % 2 === 0 ? dots : "#ff9f0a"} emissive={dots && i % 2 === 0 ? dots : "#ff9f0a"} emissiveIntensity={0.6} />
            </mesh>
          );
        })}
      </group>
    );
  };
export const InfectedCellMini = cellBall("#c8f5dc", PEPTIDE_COLOR);
export const HealthyCellMini = cellBall("#c8f5dc");
export const PeptideCmhMini = () => (
  <group>
    <mesh position={[0, -0.4, 0]}>
      <cylinderGeometry args={[0.12, 0.12, 1.2, 10]} />
      <meshStandardMaterial color="#ff9f0a" emissive="#ff9f0a" emissiveIntensity={0.4} />
    </mesh>
    <mesh position={[0, 0.4, 0]} scale={[0.6, 0.35, 0.45]}>
      <sphereGeometry args={[1, 20, 14]} />
      <meshStandardMaterial color="#ff9f0a" emissive="#ff9f0a" emissiveIntensity={0.4} />
    </mesh>
    <mesh position={[0, 0.78, 0]} rotation={[0, 0, Math.PI / 2]}>
      <capsuleGeometry args={[0.12, 0.6, 4, 10]} />
      <meshStandardMaterial color={PEPTIDE_COLOR} emissive={PEPTIDE_COLOR} emissiveIntensity={0.7} />
    </mesh>
  </group>
);
export const Lt8Mini = ({ glow = "#8ff0d0" }: { glow?: string }) => (
  <group>
    <mesh scale={0.85}>
      <icosahedronGeometry args={[1, 3]} />
      <meshStandardMaterial color="#cffff0" transparent opacity={0.3} emissive={glow} emissiveIntensity={0.2} />
    </mesh>
    <mesh scale={0.6}>
      <sphereGeometry args={[1, 22, 16]} />
      <meshStandardMaterial color="#3a8f9e" emissive="#3a8f9e" emissiveIntensity={0.3} />
    </mesh>
    {Array.from({ length: 10 }, (_, i) => {
      const a = (i / 10) * Math.PI * 2;
      return (
        <mesh key={i} position={[Math.cos(a) * 1.0, Math.sin(a) * 1.0, 0]} rotation={[0, 0, a - Math.PI / 2]} scale={[0.06, 0.28, 0.06]}>
          <cylinderGeometry args={[1, 1, 1, 6]} />
          <meshStandardMaterial color={i % 2 ? "#30d158" : "#64d2ff"} emissive={i % 2 ? "#30d158" : "#64d2ff"} emissiveIntensity={0.5} />
        </mesh>
      );
    })}
  </group>
);
export const TcrMini = () => (
  <group>
    {[-0.18, 0.18].map((x, i) => (
      <mesh key={i} position={[x, 0, 0]}>
        <capsuleGeometry args={[0.13, 1.4, 4, 10]} />
        <meshStandardMaterial color={i ? "#64d2ff" : "#30d158"} emissive={i ? "#64d2ff" : "#30d158"} emissiveIntensity={0.4} />
      </mesh>
    ))}
  </group>
);
export const Cd8Mini = () => (
  <group rotation={[0, 0, 0.3]}>
    <mesh position={[0, 0.4, 0]}>
      <cylinderGeometry args={[0.1, 0.1, 1.4, 10]} />
      <meshStandardMaterial color="#bf5af2" emissive="#bf5af2" emissiveIntensity={0.4} />
    </mesh>
    <mesh position={[0, -0.5, 0]} scale={0.32}>
      <sphereGeometry args={[1, 16, 12]} />
      <meshStandardMaterial color="#bf5af2" emissive="#bf5af2" emissiveIntensity={0.5} />
    </mesh>
  </group>
);
export const SelfPeptideMini = () => (
  <mesh rotation={[0, 0, Math.PI / 2]}>
    <capsuleGeometry args={[0.2, 1.2, 6, 12]} />
    <meshStandardMaterial color="#ffd60a" emissive="#ffd60a" emissiveIntensity={0.6} />
  </mesh>
);

// ── cooperation ──
export { AntibodyMini, BcrMini, MacrophageMini, PlasmaCellMini } from "../humoral/minis";
export const Cmh2Mini = ({ peptide = false }: { peptide?: boolean }) => (
  <group position={[0, -0.6, 0]}>
    <mesh position={[0, 0.3, 0]}>
      <cylinderGeometry args={[0.12, 0.12, 1.1, 10]} />
      <meshStandardMaterial color="#bf5af2" emissive="#bf5af2" emissiveIntensity={0.4} />
    </mesh>
    {[-0.3, 0.3].map((x, i) => (
      <mesh key={i} position={[x, 1.15, 0]} scale={0.38}>
        <sphereGeometry args={[1, 18, 12]} />
        <meshStandardMaterial color="#bf5af2" emissive="#bf5af2" emissiveIntensity={0.45} />
      </mesh>
    ))}
    {peptide && (
      <mesh position={[0, 1.55, 0.05]} scale={0.24}>
        <sphereGeometry args={[1, 14, 10]} />
        <meshStandardMaterial color={PEPTIDE_COLOR} emissive={PEPTIDE_COLOR} emissiveIntensity={0.8} />
      </mesh>
    )}
  </group>
);
export const PeptideCmh2Mini = () => <Cmh2Mini peptide />;
export const Lt4Mini = () => <Lt8Mini glow="#c9a8ff" />;
export const InterleukinMini = () => (
  <group>
    {Array.from({ length: 7 }, (_, i) => {
      const a = i * 2.399;
      const r = i ? 0.75 : 0;
      return (
        <mesh key={i} position={[Math.cos(a) * r, Math.sin(a) * r, 0]} scale={0.26}>
          <icosahedronGeometry args={[1, 2]} />
          <meshStandardMaterial color="#ffd60a" emissive="#ffd60a" emissiveIntensity={0.9} />
        </mesh>
      );
    })}
  </group>
);
export const LbMini = () => (
  <group>
    <mesh scale={0.85}>
      <icosahedronGeometry args={[1, 3]} />
      <meshStandardMaterial color="#cfe8ff" transparent opacity={0.3} emissive="#9fd4ff" emissiveIntensity={0.2} />
    </mesh>
    <mesh scale={0.6}>
      <sphereGeometry args={[1, 22, 16]} />
      <meshStandardMaterial color="#5b5bd6" emissive="#5b5bd6" emissiveIntensity={0.3} />
    </mesh>
    {Array.from({ length: 8 }, (_, i) => {
      const a = (i / 8) * Math.PI * 2;
      return (
        <group key={i} position={[Math.cos(a) * 0.95, Math.sin(a) * 0.95, 0]} rotation={[0, 0, a - Math.PI / 2]}>
          <mesh position={[0, 0.1, 0]} scale={[0.05, 0.22, 0.05]}>
            <cylinderGeometry args={[1, 1, 1, 6]} />
            <meshStandardMaterial color="#3a6ff0" emissive="#3a6ff0" emissiveIntensity={0.5} />
          </mesh>
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * 0.07, 0.28, 0]} rotation={[0, 0, -s * 0.6]} scale={[0.045, 0.16, 0.045]}>
              <cylinderGeometry args={[1, 1, 1, 6]} />
              <meshStandardMaterial color={PEPTIDE_COLOR} emissive={PEPTIDE_COLOR} emissiveIntensity={0.6} />
            </mesh>
          ))}
        </group>
      );
    })}
  </group>
);
export const Cd4Mini = () => (
  <group rotation={[0, 0, -0.25]} scale={0.72}>
    {[0, 1, 2, 3].map((k) => (
      <mesh key={k} position={[0, 1.05 - k * 0.7, 0]} scale={[0.26, 0.38, 0.26]}>
        <sphereGeometry args={[1, 16, 12]} />
        <meshStandardMaterial color="#ffb340" emissive="#ffb340" emissiveIntensity={0.45} />
      </mesh>
    ))}
  </group>
);
export const LtcMini = () => (
  <group>
    <Lt8Mini />
    {Array.from({ length: 6 }, (_, i) => {
      const a = i * 2.399;
      return (
        <mesh key={i} position={[0.35 + Math.cos(a) * 0.25, Math.sin(a) * 0.35, 0.65]} scale={0.12}>
          <sphereGeometry args={[1, 10, 8]} />
          <meshStandardMaterial color="#ff4fd8" emissive="#ff4fd8" emissiveIntensity={0.7} />
        </mesh>
      );
    })}
  </group>
);

// ── killing ──
export const PerforinMini = () => (
  <group>
    {Array.from({ length: 5 }, (_, i) => {
      const a = i * 2.399;
      const r = i ? 0.6 : 0;
      return (
        <mesh key={i} position={[Math.cos(a) * r, Math.sin(a) * r, 0]} scale={0.34}>
          <sphereGeometry args={[1, 16, 12]} />
          <meshStandardMaterial color="#ff4fd8" emissive="#ff4fd8" emissiveIntensity={0.85} />
        </mesh>
      );
    })}
  </group>
);
export const PoreMini = () => (
  <group rotation={[0.5, 0, 0]}>
    {Array.from({ length: 10 }, (_, i) => {
      const a = (i / 10) * Math.PI * 2;
      return (
        <mesh key={i} position={[Math.cos(a) * 0.7, 0, Math.sin(a) * 0.7]}>
          <capsuleGeometry args={[0.13, 0.8, 4, 8]} />
          <meshStandardMaterial color="#ff4fd8" emissive="#ff4fd8" emissiveIntensity={0.7} />
        </mesh>
      );
    })}
  </group>
);
export const WaterMini = () => (
  <group>
    {Array.from({ length: 9 }, (_, i) => {
      const a = i * 2.399;
      const r = i ? 0.75 : 0;
      return (
        <mesh key={i} position={[Math.cos(a) * r, Math.sin(a) * r, 0]} scale={i % 3 === 0 ? 0.17 : 0.24}>
          <sphereGeometry args={[1, 14, 10]} />
          <meshStandardMaterial color={i % 3 === 0 ? "#ffd60a" : "#64d2ff"} emissive={i % 3 === 0 ? "#ffd60a" : "#64d2ff"} emissiveIntensity={0.7} />
        </mesh>
      );
    })}
  </group>
);

// ── HIV ──
export const HivMini = () => (
  <group>
    <mesh scale={0.75}>
      <sphereGeometry args={[1, 28, 18]} />
      <meshStandardMaterial color="#2b3a8f" transparent opacity={0.6} emissive="#2b3a8f" emissiveIntensity={0.4} />
    </mesh>
    <mesh scale={[0.28, 0.5, 0.28]} rotation={[0, 0, 0.3]}>
      <coneGeometry args={[1, 1.6, 18]} />
      <meshStandardMaterial color="#3a6ff0" emissive="#3a6ff0" emissiveIntensity={0.5} />
    </mesh>
    {Array.from({ length: 12 }, (_, i) => {
      const y = 1 - (2 * (i + 0.5)) / 12;
      const s = Math.sqrt(1 - y * y);
      const a = i * 2.399;
      return (
        <mesh key={i} position={[Math.cos(a) * s * 0.92, y * 0.92, Math.sin(a) * s * 0.92]} scale={0.12}>
          <sphereGeometry args={[1, 10, 8]} />
          <meshStandardMaterial color="#ff5a4a" emissive="#ff5a4a" emissiveIntensity={0.6} />
        </mesh>
      );
    })}
  </group>
);
const dnaMini = (color: string) =>
  function DnaMini() {
    return (
      <group rotation={[0, 0, 0.3]}>
        {Array.from({ length: 12 }, (_, i) =>
          [0, 1].map((k) => {
            const x = -1.1 + i * 0.2;
            return (
              <mesh key={`${i}${k}`} position={[x, 0.35 * Math.sin(x * 3 + k * Math.PI), 0.35 * Math.cos(x * 3 + k * Math.PI)]} scale={0.11}>
                <sphereGeometry args={[1, 10, 8]} />
                <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.6} />
              </mesh>
            );
          }),
        )}
      </group>
    );
  };
export const ViralDnaMini = dnaMini("#ff9f0a");
export const CellDnaMini = dnaMini("#c7d0ff");

// ── AIDS ──
const curveMini = (color: string, ys: number[]) =>
  function CurveMini() {
    return (
      <group>
        {ys.slice(1).map((y, i) => {
          const x0 = -1 + (i * 2) / (ys.length - 1);
          const x1 = -1 + ((i + 1) * 2) / (ys.length - 1);
          const dx = x1 - x0;
          const dy = y - ys[i];
          return (
            <mesh key={i} position={[(x0 + x1) / 2, (y + ys[i]) / 2, 0]} rotation={[0, 0, Math.atan2(dy, dx) - Math.PI / 2]}>
              <cylinderGeometry args={[0.07, 0.07, Math.hypot(dx, dy) + 0.04, 8]} />
              <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.6} />
            </mesh>
          );
        })}
      </group>
    );
  };
export const T4CurveMini = curveMini("#c9a8ff", [0.9, 0.3, 0.6, 0.5, 0.3, 0, -0.5, -0.9]);
export const ViralLoadMini = curveMini("#ff5a4a", [-0.9, 0.8, -0.6, -0.55, -0.4, -0.1, 0.5, 0.95]);
export const AbCurveMini = curveMini("#64d2ff", [-0.9, -0.9, 0.4, 0.45, 0.45, 0.4, 0.1, -0.2]);
export const OpportunisticMini = () => (
  <group>
    {[
      [-0.5, 0.4, "#ff9f8a"],
      [0.45, 0.5, "#ff6b62"],
      [0, -0.4, "#ffb340"],
    ].map(([x, y, c], i) => (
      <mesh key={i} position={[x as number, y as number, 0]} scale={0.42}>
        <icosahedronGeometry args={[1, 1]} />
        <meshStandardMaterial color={c as string} emissive={c as string} emissiveIntensity={0.5} flatShading />
      </mesh>
    ))}
  </group>
);
