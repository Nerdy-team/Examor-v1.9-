"use client";
// The small models of the photosynthesis style preview, about 2 units across.

import * as THREE from "three";
import { LEAF_COLOR, POT_COLOR, STEM_COLOR } from "./plant";
import * as C from "./shared";

const BALL = new THREE.SphereGeometry(1, 20, 14);
const DISC = new THREE.CylinderGeometry(1, 1, 1, 32);
const CAPS = new THREE.CapsuleGeometry(0.42, 1.2, 6, 14);
const std = (color: string, emissive = 0.2) => <meshStandardMaterial color={color} roughness={0.45} emissive={color} emissiveIntensity={emissive} />;

function Ball({ p = [0, 0, 0], r, color, e }: { p?: [number, number, number]; r: number | [number, number, number]; color: string; e?: number }) {
  return (
    <mesh geometry={BALL} position={p} scale={r}>
      {std(color, e)}
    </mesh>
  );
}

/** a protein: a ball of beads */
function Beads({ color }: { color: string }) {
  return (
    <group>
      {Array.from({ length: 22 }, (_, i) => {
        const y = 1 - (2 * (i + 0.5)) / 22;
        const s = Math.sqrt(1 - y * y);
        const a = i * 2.39996;
        return <Ball key={i} p={[Math.cos(a) * s * 0.7, y * 0.7, Math.sin(a) * s * 0.7]} r={0.32} color={color} />;
      })}
    </group>
  );
}
export const PsiiMini = () => <Beads color={C.PSII_COLOR} />;
export const LhcMini = () => <Beads color={C.LHC_COLOR} />;
export const OecMini = () => <Beads color={C.OEC_COLOR} />;
export const B6fMini = () => <Beads color={C.B6F_COLOR} />;
export const PcMini = () => <Beads color={C.PC_COLOR} />;
export const PsiMini = () => <Beads color={C.PSI_COLOR} />;
export const FdMini = () => <Beads color={C.FD_COLOR} />;
export const FnrMini = () => <Beads color={C.FNR_COLOR} />;
export const RubiscoMini = () => <Beads color={C.RUBISCO_COLOR} />;

export function LeafMini() {
  return (
    <group rotation={[0.5, 0, 0.6]}>
      <Ball r={[0.55, 1.1, 0.08]} color={LEAF_COLOR} />
      <mesh geometry={DISC} scale={[0.04, 2, 0.04]} position={[0, 0, 0.06]}>
        {std("#b8f08a", 0.3)}
      </mesh>
    </group>
  );
}
export function PotMini() {
  return (
    <group position={[0, -0.2, 0]}>
      <mesh position={[0, -0.25, 0]}>
        <cylinderGeometry args={[0.85, 0.65, 1.1, 32]} />
        {std(POT_COLOR, 0.15)}
      </mesh>
      <mesh position={[0, 0.38, 0]}>
        <cylinderGeometry args={[0.98, 0.95, 0.28, 32]} />
        {std(POT_COLOR, 0.15)}
      </mesh>
      <mesh position={[0, 0.5, 0]}>
        <cylinderGeometry args={[0.82, 0.82, 0.05, 32]} />
        {std("#5b3a22", 0.1)}
      </mesh>
    </group>
  );
}
export const NucleusMini = () => <Ball r={0.75} color={C.NUCLEUS_COLOR} e={0.5} />;
export function VacuoleMini() {
  return (
    <mesh geometry={BALL} scale={[0.6, 0.95, 0.6]}>
      <meshPhysicalMaterial color={C.VACUOLE_COLOR} transparent opacity={0.35} roughness={0.1} clearcoat={1} depthWrite={false} />
    </mesh>
  );
}
export const MitoMini = () => <Ball r={[0.45, 0.9, 0.45]} color={C.MITO_COLOR} e={0.4} />;
export function StemMini() {
  return (
    <mesh geometry={DISC} scale={[0.2, 2, 0.2]} rotation={[0, 0, 0.2]}>
      {std(STEM_COLOR)}
    </mesh>
  );
}
export function SlabMini({ color }: { color: string }) {
  return (
    <mesh scale={[1.8, 0.35, 1.2]} rotation={[0.4, 0.5, 0]}>
      <boxGeometry />
      {std(color, 0.25)}
    </mesh>
  );
}
export const CuticleMini = () => <SlabMini color={C.CUTICLE_COLOR} />;
export const EpidermisMini = () => <SlabMini color={C.EPIDERMIS_COLOR} />;

/** a palisade cell with its chloroplasts */
export function PalisadeMini() {
  return (
    <group rotation={[0.2, 0, 0.3]}>
      <mesh geometry={CAPS}>
        <meshPhysicalMaterial color={C.PALISADE_COLOR} transparent opacity={0.35} roughness={0.2} depthWrite={false} />
      </mesh>
      {Array.from({ length: 12 }, (_, i) => {
        const a = i * 2.1;
        return <Ball key={i} p={[Math.cos(a) * 0.34, -0.7 + (i / 11) * 1.4, Math.sin(a) * 0.34]} r={[0.12, 0.16, 0.12]} color={C.CHLORO_COLOR} e={0.5} />;
      })}
    </group>
  );
}
export function SpongyMini() {
  return (
    <group>
      {[
        [-0.5, 0.2, 0],
        [0.45, -0.3, 0.1],
        [0.2, 0.55, -0.3],
      ].map((p, i) => (
        <mesh key={i} geometry={BALL} position={p as [number, number, number]} scale={[0.45, 0.36, 0.45]}>
          <meshPhysicalMaterial color={C.SPONGY_COLOR} transparent opacity={0.45} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}
export function StomaMini() {
  return (
    <group rotation={[0.9, 0, 0]}>
      <Ball p={[-0.35, 0, 0]} r={[0.3, 0.3, 0.85]} color={C.GUARD_COLOR} />
      <Ball p={[0.35, 0, 0]} r={[0.3, 0.3, 0.85]} color={C.GUARD_COLOR} />
    </group>
  );
}
export function TubeMini({ color }: { color: string }) {
  return (
    <group rotation={[0, 0, 0.5]}>
      {[-0.3, 0.3].map((x) => (
        <mesh key={x} geometry={DISC} position={[x, 0, 0]} scale={[0.22, 1.9, 0.22]}>
          {std(color, 0.3)}
        </mesh>
      ))}
    </group>
  );
}
export const VeinMini = () => <TubeMini color={C.SHEATH_COLOR} />;
export const XylemMini = () => <TubeMini color={C.XYLEM_COLOR} />;
export const PhloemMini = () => <TubeMini color={C.PHLOEM_COLOR} />;
export function AirMini() {
  return <Ball r={0.8} color={C.AIR_COLOR} e={0.1} />;
}
export function RaysMini() {
  return (
    <group rotation={[0, 0, 0.3]}>
      {[-0.5, 0, 0.5].map((x) => (
        <mesh key={x} geometry={DISC} position={[x, 0, 0]} scale={[0.05, 1.8, 0.05]}>
          {std(C.LIGHT_COLOR, 1.2)}
        </mesh>
      ))}
    </group>
  );
}
export function Co2Mini() {
  return (
    <group>
      <Ball r={0.42} color={C.CARBON_COLOR} />
      <Ball p={[0.72, 0, 0]} r={0.36} color={C.OXYGEN_COLOR} />
      <Ball p={[-0.72, 0, 0]} r={0.36} color={C.OXYGEN_COLOR} />
    </group>
  );
}
export function O2Mini() {
  return (
    <group>
      <Ball p={[0.32, 0, 0]} r={0.42} color={C.OXYGEN_COLOR} />
      <Ball p={[-0.32, 0, 0]} r={0.42} color={C.OXYGEN_COLOR} />
    </group>
  );
}
export function WaterMini() {
  return (
    <group>
      <Ball r={0.5} color={C.OXYGEN_COLOR} />
      <Ball p={[0.48, -0.36, 0]} r={0.3} color="#f2f2f7" />
      <Ball p={[-0.48, -0.36, 0]} r={0.3} color="#f2f2f7" />
    </group>
  );
}
export function GlowMini({ color }: { color: string }) {
  return <Ball r={0.55} color={color} e={1.2} />;
}
export const ElectronMini = () => <GlowMini color={C.ELECTRON_COLOR} />;
export const ProtonMini = () => <GlowMini color={C.PROTON_COLOR} />;

export function ChloroplastMini() {
  return (
    <group rotation={[0.5, 0.3, 0]}>
      <mesh geometry={BALL} scale={[1.05, 0.45, 0.65]}>
        <meshPhysicalMaterial color={C.OUTER_COLOR} transparent opacity={0.35} depthWrite={false} />
      </mesh>
      {[-0.55, 0, 0.55].map((x) => (
        <group key={x}>
          {[-0.12, 0, 0.12].map((y) => (
            <mesh key={y} geometry={DISC} position={[x, y, 0]} scale={[0.17, 0.07, 0.17]}>
              {std(C.THYLAKOID_COLOR, 0.4)}
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}
export function GranumMini() {
  return (
    <group rotation={[0.45, 0, 0]}>
      {Array.from({ length: 7 }, (_, i) => (
        <mesh key={i} geometry={DISC} position={[0, -0.8 + i * 0.27, 0]} scale={[0.8, 0.18, 0.8]}>
          {std(i % 2 ? C.THYLAKOID_COLOR : "#3cc85c", 0.35)}
        </mesh>
      ))}
    </group>
  );
}
export function ThylakoidMini() {
  return (
    <mesh geometry={DISC} scale={[0.95, 0.24, 0.95]} rotation={[0.5, 0, 0]}>
      {std(C.THYLAKOID_COLOR, 0.35)}
    </mesh>
  );
}
export function LamellaMini() {
  return (
    <mesh scale={[1.9, 0.08, 0.6]} rotation={[0.5, 0.4, 0]}>
      <boxGeometry />
      {std(C.LAMELLA_COLOR, 0.3)}
    </mesh>
  );
}
export function MembraneMini({ color }: { color: string }) {
  return (
    <mesh geometry={BALL} scale={[1, 0.5, 0.7]} rotation={[0.4, 0, 0]}>
      <meshPhysicalMaterial color={color} transparent opacity={0.5} depthWrite={false} side={THREE.DoubleSide} />
    </mesh>
  );
}
export const OuterMini = () => <MembraneMini color={C.OUTER_COLOR} />;
export const InnerMini = () => <MembraneMini color={C.INNER_COLOR} />;
export const StromaMini = () => <MembraneMini color={C.STROMA_COLOR} />;
export const StarchMini = () => <Ball r={[0.9, 0.55, 0.65]} color={C.STARCH_COLOR} />;
export const GlobuleMini = () => <Ball r={0.6} color={C.GLOBULE_COLOR} e={0.4} />;
export function DnaMini() {
  return (
    <mesh rotation={[1.1, 0, 0]}>
      <torusGeometry args={[0.7, 0.08, 8, 40]} />
      {std(C.CPDNA_COLOR, 0.5)}
    </mesh>
  );
}
export function RibosomeMini() {
  return (
    <group>
      <Ball p={[0, 0.25, 0]} r={0.45} color={C.RIBO_COLOR} />
      <Ball p={[0, -0.3, 0]} r={0.6} color="#7f9cf0" />
    </group>
  );
}
/** a piece of membrane: heads on both faces */
export function BilayerMini() {
  return (
    <group rotation={[0.5, 0.3, 0]}>
      {Array.from({ length: 25 }, (_, i) =>
        [0.22, -0.22].map((y) => <Ball key={`${i}${y}`} p={[((i % 5) - 2) * 0.36, y, (Math.floor(i / 5) - 2) * 0.36]} r={0.16} color={C.LIPID_COLOR} />),
      )}
    </group>
  );
}
export function PqMini() {
  return (
    <group>
      {Array.from({ length: 6 }, (_, i) => (
        <Ball key={i} p={[Math.cos((i / 6) * Math.PI * 2) * 0.45, Math.sin((i / 6) * Math.PI * 2) * 0.45, 0]} r={0.22} color={C.PQ_COLOR} />
      ))}
      {[1, 2, 3].map((i) => (
        <Ball key={`t${i}`} p={[0.4 + i * 0.35, -0.2 * i, 0]} r={0.17} color="#e0b800" />
      ))}
    </group>
  );
}
export function AtpaseMini() {
  return (
    <group position={[0, -0.2, 0]}>
      <mesh geometry={DISC} position={[0, -0.6, 0]} scale={[0.55, 0.45, 0.55]}>
        {std(C.CF0_COLOR)}
      </mesh>
      <mesh geometry={DISC} position={[0, -0.05, 0]} scale={[0.1, 0.7, 0.1]}>
        {std("#7d6bff")}
      </mesh>
      {Array.from({ length: 6 }, (_, i) => (
        <Ball key={i} p={[Math.cos((i / 6) * Math.PI * 2) * 0.38, 0.6, Math.sin((i / 6) * Math.PI * 2) * 0.38]} r={0.3} color={i % 2 ? C.CF1B_COLOR : C.CF1A_COLOR} />
      ))}
    </group>
  );
}
function ChainMini({ n, pStart, pEnd, color = C.CARBON_COLOR }: { n: number; pStart?: boolean; pEnd?: boolean; color?: string }) {
  const all = n + (pStart ? 1 : 0) + (pEnd ? 1 : 0);
  const x0 = -((all - 1) / 2) * 0.42;
  return (
    <group>
      {Array.from({ length: all }, (_, i) => {
        const isP = (pStart && i === 0) || (pEnd && i === all - 1);
        return <Ball key={i} p={[x0 + i * 0.42, 0, 0]} r={0.2} color={isP ? C.PHOSPHATE_COLOR : color} />;
      })}
    </group>
  );
}
export const RubpMini = () => <ChainMini n={5} pStart pEnd />;
export const ApgMini = () => <ChainMini n={3} pEnd />;
export const TrioseMini = () => <ChainMini n={3} pEnd />;
export const AtpMini = () => <ChainMini n={3} color={C.ATP_COLOR} />;
export const NadphMini = () => <ChainMini n={4} color={C.NADPH_COLOR} />;
export function GlucoseMini() {
  return (
    <group>
      {Array.from({ length: 6 }, (_, i) => (
        <Ball key={i} p={[Math.cos((i / 6) * Math.PI * 2) * 0.6, Math.sin((i / 6) * Math.PI * 2) * 0.6, 0]} r={0.24} color={C.CARBON_COLOR} />
      ))}
    </group>
  );
}
export function CycleMini() {
  return (
    <mesh>
      <torusGeometry args={[0.8, 0.12, 8, 40]} />
      {std("#7fbf6a", 0.4)}
    </mesh>
  );
}
