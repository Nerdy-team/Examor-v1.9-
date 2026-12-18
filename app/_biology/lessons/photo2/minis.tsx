"use client";
// Photosynthesis, lesson 2 — the small models of the lesson's own parts, about 2 units across.

import * as THREE from "three";
import { glassMaterial } from "../photo/shared";
import { CA_COLOR, MN_COLOR, P680_COLOR } from "./psii";
import { CHLORELLA_COLOR, COUNTER_COLOR, HEAVY_COLOR, LAMP2_COLOR } from "./ruben";

const BALL = new THREE.SphereGeometry(1, 20, 14);
const BOX = new THREE.BoxGeometry(1, 1, 1);
const std = (color: string, emissive = 0.2, roughness = 0.45) => <meshStandardMaterial color={color} roughness={roughness} emissive={color} emissiveIntensity={emissive} />;
const GLASS = glassMaterial({ color: "#d8f0ff", opacity: 0.2, rim: 1, side: THREE.DoubleSide });

function Flask({ heavyWater }: { heavyWater: boolean }) {
  return (
    <group position={[0, -0.3, 0]}>
      <mesh geometry={BALL} scale={0.85} material={GLASS} />
      <mesh geometry={BOX} position={[0, 1.15, 0]} scale={[0.32, 0.8, 0.32]} material={GLASS} />
      {[
        [-0.3, 0.1, 0.2],
        [0.25, -0.25, 0.1],
        [0.1, 0.35, -0.2],
      ].map(([x, y, z], i) => (
        <group key={i} position={[x, y, z]}>
          <mesh geometry={BALL} scale={0.13}>
            {std(heavyWater ? HEAVY_COLOR : "#ff5a4a", 0.4)}
          </mesh>
          <mesh geometry={BALL} position={[0.13, -0.1, 0]} scale={0.08}>
            {std("#f2f2f7", 0.2)}
          </mesh>
        </group>
      ))}
      <mesh geometry={BALL} position={[-0.1, -0.4, 0.3]} scale={0.1}>
        {std(CHLORELLA_COLOR, 0.3)}
      </mesh>
      <mesh geometry={BALL} position={[0.35, 0.3, 0.3]} scale={0.1}>
        {std(heavyWater ? "#ff5a4a" : HEAVY_COLOR, 0.4)}
      </mesh>
    </group>
  );
}
export const FlaskWaterMini = () => <Flask heavyWater />;
export const FlaskCo2Mini = () => <Flask heavyWater={false} />;
export function ChlorellaMini() {
  return (
    <group>
      {[
        [0, 0, 0, 0.6],
        [0.8, 0.4, 0, 0.45],
        [-0.7, 0.3, 0.2, 0.4],
        [0.1, -0.7, 0.2, 0.42],
      ].map(([x, y, z, r], i) => (
        <mesh key={i} geometry={BALL} position={[x, y, z]} scale={r}>
          {std(CHLORELLA_COLOR, 0.3)}
        </mesh>
      ))}
    </group>
  );
}
export function HeavyOxygenMini() {
  return (
    <mesh geometry={BALL} scale={0.7}>
      {std(HEAVY_COLOR, 0.5)}
    </mesh>
  );
}
export function LampMini() {
  return (
    <group>
      <mesh geometry={BOX} scale={[0.5, 1.8, 1.2]}>
        <meshStandardMaterial color={LAMP2_COLOR} emissive={LAMP2_COLOR} emissiveIntensity={1.8} toneMapped={false} />
      </mesh>
    </group>
  );
}
export function CounterMini() {
  return (
    <group rotation={[0.2, -0.5, 0]}>
      <mesh geometry={BOX} scale={[1.8, 1.6, 1.2]}>
        {std(COUNTER_COLOR, 0.05, 0.4)}
      </mesh>
      <mesh position={[0, 0.15, 0.61]}>
        <planeGeometry args={[1.3, 0.7]} />
        <meshBasicMaterial color="#06140c" />
      </mesh>
      <mesh position={[0, 0.15, 0.62]} geometry={BOX} scale={[0.8, 0.18, 0.01]}>
        <meshBasicMaterial color={HEAVY_COLOR} toneMapped={false} />
      </mesh>
    </group>
  );
}
export function P680Mini() {
  return (
    <group rotation={[0.3, 0.6, 0]}>
      {[-0.2, 0.2].map((x) => (
        <mesh key={x} geometry={BOX} position={[x, 0, 0]} scale={[0.07, 1.1, 1.1]}>
          {std(P680_COLOR, 0.6)}
        </mesh>
      ))}
    </group>
  );
}
export function MnClusterMini() {
  const c = (x: number, y: number, z: number) => [x * 0.8 - 0.4, y * 0.8 - 0.4, z * 0.8 - 0.4] as [number, number, number];
  return (
    <group rotation={[0.5, 0.6, 0]}>
      {[c(0, 0, 0), c(1, 1, 0), c(1, 0, 1), c(-0.9, -0.4, -0.3)].map((p, i) => (
        <mesh key={i} geometry={BALL} position={p} scale={0.24}>
          {std(MN_COLOR, 0.5)}
        </mesh>
      ))}
      <mesh geometry={BALL} position={c(0, 1, 1)} scale={0.28}>
        {std(CA_COLOR, 0.4)}
      </mesh>
      {[c(1, 0, 0), c(0, 1, 0), c(0, 0, 1), c(1, 1, 1)].map((p, i) => (
        <mesh key={i} geometry={BALL} position={p} scale={0.17}>
          {std("#ff5a4a", 0.3)}
        </mesh>
      ))}
    </group>
  );
}

// ── Hill's bench ──
function Syringe({ color }: { color: string }) {
  return (
    <group rotation={[0, 0, 0.35]}>
      <mesh geometry={BOX} scale={[0.5, 1.6, 0.5]} material={GLASS} />
      <mesh geometry={BOX} position={[0, -0.2, 0]} scale={[0.42, 1.1, 0.42]}>
        {std(color, 0.35)}
      </mesh>
      <mesh geometry={BOX} position={[0, 1.05, 0]} scale={[0.12, 0.6, 0.12]}>
        {std("#c7c7cc", 0.1)}
      </mesh>
    </group>
  );
}
export const FerricMini = () => <Syringe color="#f5c400" />;
export const BicarbMini = () => <Syringe color="#e5eef5" />;
export function IsolatedMini() {
  return (
    <group position={[0, -0.3, 0]}>
      <mesh scale={[0.85, 1.2, 0.85]} material={GLASS}>
        <cylinderGeometry args={[1, 1, 1.4, 28, 1, true]} />
      </mesh>
      <mesh scale={[0.8, 1, 0.8]}>
        <cylinderGeometry args={[1, 1, 1.1, 28]} />
        {std("#2f9a4a", 0.3)}
      </mesh>
    </group>
  );
}
export function ProbeMini() {
  return (
    <mesh geometry={BOX} rotation={[0, 0, 0.3]} scale={[0.25, 2, 0.25]}>
      {std("#1c1c1e", 0.05, 0.4)}
    </mesh>
  );
}
export function CurveMini() {
  const pts = [
    [-0.9, -0.4],
    [-0.3, -0.4],
    [0.4, 0.45],
    [0.9, 0.45],
  ].map(([x, y]) => new THREE.Vector3(x, y, 0.05));
  return (
    <group>
      <mesh geometry={BOX} scale={[2.1, 1.4, 0.05]}>
        <meshStandardMaterial color="#0b1220" />
      </mesh>
      {pts.slice(1).map((p, i) => {
        const a = pts[i];
        const d = p.clone().sub(a);
        return (
          <mesh key={i} position={a.clone().add(p).multiplyScalar(0.5)} rotation={[0, 0, Math.atan2(d.y, d.x)]} scale={[d.length(), 0.06, 0.02]} geometry={BOX}>
            <meshBasicMaterial color="#3ddc6e" toneMapped={false} />
          </mesh>
        );
      })}
    </group>
  );
}

// ── Jagendorf's bench, ATP synthase ──
function Beaker({ color, adp }: { color: string; adp: boolean }) {
  return (
    <group position={[0, -0.4, 0]}>
      <mesh scale={[0.85, 1.25, 0.85]} material={GLASS}>
        <cylinderGeometry args={[1, 1, 1.4, 28, 1, true]} />
      </mesh>
      <mesh scale={[0.8, 0.95, 0.8]}>
        <cylinderGeometry args={[1, 1, 1.1, 28]} />
        <meshStandardMaterial color={color} transparent opacity={0.5} emissive={color} emissiveIntensity={0.25} />
      </mesh>
      {adp && (
        <mesh geometry={BALL} position={[0.3, 0.1, 0.5]} scale={0.16}>
          {std("#b07ab0", 0.4)}
        </mesh>
      )}
      <mesh geometry={BALL} position={[-0.25, -0.1, 0.5]} scale={0.12}>
        {std("#ff6b3d", 0.6)}
      </mesh>
    </group>
  );
}
export const Bath4Mini = () => <Beaker color="#ff8f5a" adp={false} />;
export const Beaker8Mini = () => <Beaker color="#36c9a6" adp />;
export const Beaker4Mini = () => <Beaker color="#ff8f5a" adp />;
export function ThylakoidsMini() {
  return (
    <group rotation={[0.4, 0, 0.2]}>
      <mesh geometry={BALL} scale={[1, 0.38, 1]} material={GLASS} />
      <mesh geometry={BALL} scale={[0.9, 0.3, 0.9]}>
        <meshStandardMaterial color="#2e9a35" transparent opacity={0.45} emissive="#2e9a35" emissiveIntensity={0.25} />
      </mesh>
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} geometry={BALL} position={[Math.cos(i * 1.6) * 0.5, 0, Math.sin(i * 1.6) * 0.5]} scale={0.1}>
          {std("#ff6b3d", 0.6)}
        </mesh>
      ))}
    </group>
  );
}
export function MeterMini() {
  return (
    <group rotation={[0.2, -0.4, 0]}>
      <mesh geometry={BOX} scale={[1.8, 1, 0.5]}>
        {std("#4a5560", 0.05, 0.4)}
      </mesh>
      <mesh geometry={BOX} position={[-0.15, 0, 0.26]} scale={[1.1, 0.26, 0.01]}>
        <meshBasicMaterial color="#ffe14d" toneMapped={false} />
      </mesh>
    </group>
  );
}
export function AdpMini() {
  return (
    <group>
      <mesh geometry={BALL} position={[-0.45, 0, 0]} scale={0.42}>
        {std("#b07ab0", 0.35)}
      </mesh>
      <mesh geometry={BALL} position={[0.25, 0, 0]} scale={0.36}>
        {std("#b07ab0", 0.35)}
      </mesh>
      <mesh geometry={BALL} position={[0.85, 0.3, 0]} scale={0.3}>
        {std("#ff9f0a", 0.4)}
      </mesh>
    </group>
  );
}
export function Cf0Mini() {
  return (
    <group rotation={[0.5, 0, 0]}>
      {Array.from({ length: 10 }, (_, i) => {
        const a = (i / 10) * Math.PI * 2;
        return (
          <mesh key={i} geometry={BALL} position={[Math.cos(a) * 0.8, 0, Math.sin(a) * 0.8]} scale={[0.24, 0.5, 0.24]}>
            {std(i % 2 ? "#d4a017" : "#c48f10", 0.3)}
          </mesh>
        );
      })}
    </group>
  );
}
export function Cf1Mini() {
  return (
    <group>
      {Array.from({ length: 6 }, (_, i) => {
        const a = (i / 6) * Math.PI * 2;
        return (
          <mesh key={i} geometry={BALL} position={[Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5]} scale={[0.38, 0.55, 0.38]}>
            {std(i % 2 ? "#ff8c42" : "#ffcc66", 0.3)}
          </mesh>
        );
      })}
    </group>
  );
}

// ── the balance ──
export function BalanceMini() {
  const parts = ["#4aa8ff", "#b07ab0", "#ffd60a", "#ff6a5a", "#ff9ff3", "#ffe14d"];
  return (
    <group>
      <mesh geometry={BOX} scale={[2.2, 0.8, 0.05]}>
        <meshStandardMaterial color="#0b1220" />
      </mesh>
      {parts.map((c, i) => (
        <mesh key={i} geometry={BOX} position={[-0.85 + i * 0.34, 0, 0.04]} scale={[0.26, 0.3, 0.02]}>
          <meshBasicMaterial color={c} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}
