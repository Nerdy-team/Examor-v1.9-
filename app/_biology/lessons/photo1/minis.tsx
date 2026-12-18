"use client";
// Photosynthesis, lesson 1 — the small models of the chromatography bench, about 2 units across.

import * as THREE from "three";
import { glassMaterial } from "../photo/shared";
import { ACETONE_COLOR, CORK_COLOR, EXTRACT_COLOR, PAPER_COLOR, PIGMENTS, PORCELAIN_COLOR, SOLVENT_COLOR } from "./chroma";
import { wavelengthHex } from "./spectra";

const lathe = (pts: [number, number][]) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 40);
const BOWL = lathe([
  [0, 0],
  [0.55, 0],
  [0.85, 0.3],
  [0.95, 0.75],
  [0.86, 0.78],
  [0.7, 0.35],
  [0, 0.2],
]);
const FLASK = lathe([
  [0, 0],
  [0.6, 0],
  [0.6, 1.2],
  [0.25, 1.65],
  [0.25, 2],
]);
const BEAKER = lathe([
  [0, 0],
  [0.75, 0],
  [0.75, 1.8],
  [0.85, 1.9],
]);
const CONE = lathe([
  [0.08, -1],
  [0.08, 0],
  [1, 1],
]);
const CYL = new THREE.CylinderGeometry(1, 1, 1, 32);
const BOX = new THREE.BoxGeometry(1, 1, 1);
const BALL = new THREE.SphereGeometry(1, 20, 14);
const std = (color: string, emissive = 0.2, roughness = 0.45) => <meshStandardMaterial color={color} roughness={roughness} emissive={color} emissiveIntensity={emissive} />;
const liquid = (color: string, opacity = 0.85) => <meshStandardMaterial color={color} roughness={0.15} transparent opacity={opacity} emissive={color} emissiveIntensity={0.25} />;
const GLASS = glassMaterial({ color: "#d8f0ff", opacity: 0.2, rim: 1, side: THREE.DoubleSide });

export function MortarMini() {
  return (
    <group position={[0, -0.5, 0]} rotation={[0.35, 0, 0]}>
      <mesh geometry={BOWL}>{std(PORCELAIN_COLOR, 0.08, 0.35)}</mesh>
      <group position={[0.2, 0.35, 0]} rotation={[0, 0, -0.5]}>
        <mesh geometry={BALL} scale={[0.17, 0.2, 0.17]}>
          {std(PORCELAIN_COLOR, 0.08, 0.35)}
        </mesh>
        <mesh geometry={CYL} position={[0, 0.65, 0]} scale={[0.09, 1.2, 0.09]}>
          {std(PORCELAIN_COLOR, 0.08, 0.35)}
        </mesh>
      </group>
    </group>
  );
}

export function BottleMini() {
  return (
    <group position={[0, -1, 0]}>
      <mesh geometry={FLASK} material={GLASS} />
      <mesh geometry={CYL} position={[0, 0.5, 0]} scale={[0.56, 0.95, 0.56]}>
        {liquid(ACETONE_COLOR, 0.5)}
      </mesh>
    </group>
  );
}

export function ExtractMini() {
  return (
    <group position={[0, -0.9, 0]}>
      <mesh geometry={BEAKER} material={GLASS} />
      <mesh geometry={CYL} position={[0, 0.5, 0]} scale={[0.72, 0.95, 0.72]}>
        {liquid(EXTRACT_COLOR)}
      </mesh>
    </group>
  );
}

export function FilterMini() {
  return (
    <group position={[0, 0, 0]}>
      <mesh geometry={CONE} material={GLASS} />
      <mesh position={[0, 0.5, 0]} scale={[0.9, 0.95, 0.9]}>
        <coneGeometry args={[1, 1, 32, 1, true]} />
        <meshStandardMaterial color={PAPER_COLOR} roughness={0.9} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

export function CapillaryMini() {
  return (
    <group rotation={[0, 0, 0.5]}>
      <mesh geometry={CYL} scale={[0.07, 2.2, 0.07]} material={GLASS} />
      <mesh geometry={CYL} position={[0, -0.85, 0]} scale={[0.05, 0.5, 0.05]}>
        {std(EXTRACT_COLOR, 0.3)}
      </mesh>
    </group>
  );
}

/** a paper strip, with what is on it */
function StripOf({ spot = false, bands = false, wet = false, mark }: { spot?: boolean; bands?: boolean; wet?: boolean; mark?: string }) {
  return (
    <group rotation={[0, -0.35, 0]}>
      <mesh geometry={BOX} scale={[0.5, 2.2, 0.02]}>
        {std(PAPER_COLOR, 0.12, 0.9)}
      </mesh>
      <mesh geometry={BOX} position={[0, -0.8, 0]} scale={[0.5, 0.015, 0.03]}>
        {std("#6b6f75", 0.05)}
      </mesh>
      {spot && (
        <mesh geometry={BALL} position={[0, -0.8, 0]} scale={[0.14, 0.07, 0.02]}>
          {std(EXTRACT_COLOR, 0.3)}
        </mesh>
      )}
      {wet && (
        <mesh geometry={BOX} position={[0, -0.25, 0]} scale={[0.51, 1.7, 0.03]}>
          <meshStandardMaterial color="#bfe3ff" transparent opacity={0.45} emissive="#bfe3ff" emissiveIntensity={0.2} />
        </mesh>
      )}
      {(wet || bands) && (
        <mesh geometry={BOX} position={[0, 0.6, 0]} scale={[0.5, 0.015, 0.03]}>
          {std("#6b6f75", 0.05)}
        </mesh>
      )}
      {bands &&
        PIGMENTS.map((p) => (
          <mesh key={p.id} geometry={BOX} position={[0, -0.8 + p.rf * 1.4, 0]} scale={[0.46, p.id === mark ? 0.16 : 0.1, p.id === mark ? 0.06 : 0.035]}>
            {std(p.color, p.id === mark ? 0.6 : 0.3)}
          </mesh>
        ))}
    </group>
  );
}

export const PaperMini = () => <StripOf bands />;
export const SpotMini = () => <StripOf spot />;
export const FrontMini = () => <StripOf wet />;
export const CaroteneMini = () => <StripOf bands mark="carotene" />;
export const XanthophyllMini = () => <StripOf bands mark="xanthophyll" />;
export const ChlaMini = () => <StripOf bands mark="chla" />;
export const ChlbMini = () => <StripOf bands mark="chlb" />;

export function ChamberMini() {
  return (
    <group position={[0, -1.1, 0]}>
      <mesh geometry={CYL} position={[0, 1, 0]} scale={[0.45, 2, 0.45]} material={GLASS} />
      <mesh geometry={CYL} position={[0, 2.1, 0]} scale={[0.5, 0.3, 0.5]}>
        {std(CORK_COLOR, 0.08, 0.8)}
      </mesh>
      <mesh geometry={CYL} position={[0, 0.15, 0]} scale={[0.42, 0.28, 0.42]}>
        {liquid(SOLVENT_COLOR, 0.6)}
      </mesh>
      <mesh geometry={BOX} position={[0, 1, 0]} scale={[0.3, 1.8, 0.02]}>
        {std(PAPER_COLOR, 0.12, 0.9)}
      </mesh>
    </group>
  );
}

export function EluentMini() {
  return (
    <group>
      <mesh geometry={BALL} position={[0, -0.2, 0]} scale={[0.75, 0.75, 0.75]}>
        {liquid(SOLVENT_COLOR, 0.6)}
      </mesh>
      <mesh position={[0, 0.6, 0]} scale={[0.53, 0.8, 0.53]}>
        <coneGeometry args={[1, 1, 32]} />
        {liquid(SOLVENT_COLOR, 0.6)}
      </mesh>
    </group>
  );
}

// ── the spectra ──
const RAINBOW = [410, 450, 490, 530, 570, 610, 660].map((l) => wavelengthHex(l));

export function LampMini() {
  return (
    <group rotation={[0, -0.5, 0]}>
      <mesh geometry={BOX} scale={[1.4, 1.1, 1.1]}>
        {std("#4a525c", 0.05, 0.35)}
      </mesh>
      <mesh geometry={CYL} position={[0.72, 0, 0]} rotation={[0, 0, Math.PI / 2]} scale={[0.42, 0.04, 0.42]}>
        <meshStandardMaterial color="#fff6d8" emissive="#fff6d8" emissiveIntensity={2} toneMapped={false} />
      </mesh>
      <mesh geometry={BOX} position={[1.25, 0, 0]} scale={[0.9, 0.12, 0.12]}>
        <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={1.4} toneMapped={false} />
      </mesh>
    </group>
  );
}
export function PrismMini() {
  return (
    <group rotation={[0.25, -0.4, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} scale={[1, 1.4, 1]} material={GLASS}>
        <cylinderGeometry args={[1, 1, 1, 3]} />
      </mesh>
    </group>
  );
}
export function SpectrumMini() {
  return (
    <group>
      {RAINBOW.map((c, i) => (
        <mesh key={i} geometry={BOX} position={[0, -1.05 + i * 0.35, 0]} scale={[0.9, 0.34, 0.05]}>
          <meshBasicMaterial color={c} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}
export function CuvetteMini() {
  return (
    <group rotation={[0.2, -0.5, 0]}>
      <mesh geometry={BOX} scale={[0.8, 1.9, 0.8]} material={GLASS} />
      <mesh geometry={BOX} position={[0, -0.15, 0]} scale={[0.7, 1.5, 0.7]}>
        {liquid(EXTRACT_COLOR)}
      </mesh>
    </group>
  );
}
/** a small board with a curve (two peaks) or bars */
function BoardOf({ bars = false }: { bars?: boolean }) {
  const pts: [number, number, number][] = [];
  for (let i = 0; i <= 30; i++) {
    const u = i / 30;
    const l = 400 + u * 300;
    const a = Math.exp(-((l - 440) ** 2) / 900) + 0.75 * Math.exp(-((l - 662) ** 2) / 300);
    pts.push([-0.9 + u * 1.8, -0.55 + a * 1.1, 0.04]);
  }
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
  return (
    <group>
      <mesh geometry={BOX} scale={[2.1, 1.5, 0.05]}>
        <meshStandardMaterial color="#0a101c" roughness={0.6} />
      </mesh>
      {bars &&
        [0.9, 0.7, 0.15, 0.2, 0.35, 0.8].map((h, i) => (
          <mesh key={i} geometry={BOX} position={[-0.75 + i * 0.3, -0.6 + h * 0.5, 0.04]} scale={[0.24, h, 0.02]}>
            <meshBasicMaterial color={RAINBOW[i]} transparent opacity={0.7} toneMapped={false} />
          </mesh>
        ))}
      <mesh>
        <tubeGeometry args={[curve, 40, 0.035, 6, false]} />
        <meshBasicMaterial color="#3ddc6e" toneMapped={false} />
      </mesh>
    </group>
  );
}
export const AbsorptionMini = () => <BoardOf />;
export const ActionMini = () => <BoardOf bars />;
export function SpirogyraMini() {
  const curve = new THREE.CatmullRomCurve3(Array.from({ length: 30 }, (_, i) => new THREE.Vector3(-1 + (i / 29) * 2, Math.cos(i * 0.6) * 0.3, Math.sin(i * 0.6) * 0.3)));
  return (
    <group rotation={[0.3, 0.4, 0]}>
      <mesh rotation={[0, 0, Math.PI / 2]} material={GLASS}>
        <cylinderGeometry args={[0.42, 0.42, 2.2, 24, 1, true]} />
      </mesh>
      <mesh>
        <tubeGeometry args={[curve, 60, 0.07, 6, false]} />
        {std("#8cc63f", 0.35)}
      </mesh>
    </group>
  );
}
export function BacteriaMini() {
  return (
    <group>
      {[
        [0, 0, 0, 0.4],
        [0.6, 0.4, 0.2, -0.6],
        [-0.6, 0.3, -0.2, 1.2],
        [0.3, -0.5, 0.3, 2],
        [-0.4, -0.45, 0, -1.3],
      ].map(([x, y, z, a], i) => (
        <mesh key={i} position={[x, y, z]} rotation={[0, 0, a]}>
          <capsuleGeometry args={[0.12, 0.4, 4, 10]} />
          {std("#eef0f6", 0.3)}
        </mesh>
      ))}
    </group>
  );
}
export function MicroSpectrumMini() {
  return (
    <group rotation={[0.9, 0, 0]}>
      {RAINBOW.map((c, i) => (
        <mesh key={i} geometry={BOX} position={[-1.05 + i * 0.35, 0, 0]} scale={[0.34, 0.9, 0.04]}>
          <meshBasicMaterial color={c} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

// ── the photosystem and the chlorophyll molecule ──
export function PhotosystemMini() {
  return (
    <group rotation={[0.6, 0.3, 0]}>
      {[
        [-0.35, 0, 0, "#30d158"],
        [0.35, 0, 0, "#43d871"],
        [-1.05, 0, 0, "#9ee05a"],
        [1.05, 0, 0, "#9ee05a"],
        [-0.55, 0, 0.75, "#b4f06a"],
        [0.55, 0, -0.75, "#b4f06a"],
        [0.55, 0, 0.75, "#b4f06a"],
        [-0.55, 0, -0.75, "#b4f06a"],
      ].map(([x, y, z, c], i) => (
        <mesh key={i} geometry={BALL} position={[x as number, y as number, z as number]} scale={[0.42, 0.4, 0.4]}>
          {std(c as string, 0.3)}
        </mesh>
      ))}
    </group>
  );
}
export function ReactionCentreMini() {
  return (
    <group rotation={[0.3, 0.6, 0]}>
      {[-0.2, 0.2].map((x) => (
        <mesh key={x} geometry={BOX} position={[x, 0, 0]} scale={[0.07, 1.1, 1.1]}>
          {std("#7dffb0", 0.6)}
        </mesh>
      ))}
    </group>
  );
}
export function AcceptorMini() {
  return (
    <mesh geometry={BOX} rotation={[0.5, 0.4, 0.2]} scale={[1.1, 0.08, 1.1]}>
      {std("#7fa8ff", 0.5)}
    </mesh>
  );
}
export function PorphyrinMini() {
  return (
    <group rotation={[0.3, 0.3, 0]}>
      {[0, 1, 2, 3].map((k) => {
        const a = (k * Math.PI) / 2;
        return (
          <mesh key={k} position={[Math.cos(a) * 0.62, Math.sin(a) * 0.62, 0]} rotation={[Math.PI / 2, 0, a]}>
            <torusGeometry args={[0.28, 0.06, 8, 5]} />
            {std("#aeb6bf", 0.2)}
          </mesh>
        );
      })}
      <mesh geometry={BALL} scale={0.22}>
        {std("#5cff8a", 0.5)}
      </mesh>
    </group>
  );
}
export function MagnesiumMini() {
  return (
    <mesh geometry={BALL} scale={0.75}>
      {std("#5cff8a", 0.45)}
    </mesh>
  );
}
export function PhytolMini() {
  const pts = Array.from({ length: 9 }, (_, i) => new THREE.Vector3(-1 + i * 0.25, i % 2 ? 0.18 : -0.18, 0));
  const curve = new THREE.CatmullRomCurve3(pts, false, "catmullrom", 0);
  return (
    <group rotation={[0.3, 0.3, -0.4]}>
      <mesh>
        <tubeGeometry args={[curve, 40, 0.05, 6, false]} />
        {std("#8f979f", 0.15)}
      </mesh>
      {pts.map((p, i) => (
        <mesh key={i} geometry={BALL} position={p} scale={0.12}>
          {std("#aeb6bf", 0.2)}
        </mesh>
      ))}
    </group>
  );
}
export function SideGroupMini() {
  return (
    <group rotation={[0.3, 0.4, 0]}>
      <mesh geometry={BALL} position={[-0.4, 0, 0]} scale={0.4}>
        {std("#aeb6bf", 0.2)}
      </mesh>
      <mesh geometry={BALL} position={[0.45, 0.25, 0]} scale={0.42}>
        {std("#ff5a4a", 0.3)}
      </mesh>
    </group>
  );
}
