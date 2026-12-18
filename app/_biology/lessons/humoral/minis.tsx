"use client";
// The small models of the humoral-response lesson, about 2 units across.

import { Rodent } from "../dna/mouse";
import { CH_COLOR, CL_COLOR, SS_COLOR, VH_COLOR, VL_COLOR } from "../immunity/antibody";
import { ANTIGEN_COLOR, SERUM_COLOR } from "./ouch";
import { AGAR } from "./plate";
import { LIQUID } from "./timing";
import { CAP, GLASS, MOUSE_COLOR } from "./transfer";

const std = (color: string, emissive = "#000000") => <meshStandardMaterial color={color} roughness={0.45} emissive={emissive} emissiveIntensity={0.35} />;

export function MouseMini() {
  return (
    <group scale={0.32}>
      <Rodent color={MOUSE_COLOR} />
    </group>
  );
}
export function DeadMouseMini() {
  return (
    <group scale={0.32} rotation={[-Math.PI / 2, 0, 0]}>
      <Rodent color={MOUSE_COLOR} />
    </group>
  );
}
const vial = (liquid: string, cap: string) =>
  function VialMini() {
    return (
      <group position={[0, -0.8, 0]}>
        <mesh position={[0, 0.75, 0]}>
          <cylinderGeometry args={[0.36, 0.36, 1.5, 24, 1, true]} />
          <meshStandardMaterial color={GLASS} transparent opacity={0.35} />
        </mesh>
        <mesh position={[0, 0.5, 0]}>
          <cylinderGeometry args={[0.32, 0.32, 0.95, 24]} />
          {std(liquid, liquid)}
        </mesh>
        <mesh position={[0, 1.62, 0]}>
          <cylinderGeometry args={[0.38, 0.38, 0.26, 24]} />
          {std(cap)}
        </mesh>
      </group>
    );
  };
export const ToxinMini = vial(LIQUID.toxin, CAP.toxin);
export const AnatoxinMini = vial(LIQUID.anatoxin, CAP.anatoxin);
export const DiphtheriaMini = vial(LIQUID.diphtheria, CAP.diphtheria);
export function SyringeMini() {
  return (
    <group rotation={[0, 0, 1.0]} position={[0.3, -0.2, 0]} scale={0.8}>
      <mesh position={[0, -0.95, 0]}>
        <cylinderGeometry args={[0.02, 0.015, 0.9, 8]} />
        {std("#d9dee5", "#3a4048")}
      </mesh>
      <mesh>
        <cylinderGeometry args={[0.18, 0.18, 1.6, 24, 1, true]} />
        <meshStandardMaterial color={GLASS} transparent opacity={0.35} />
      </mesh>
      <mesh position={[0, -0.25, 0]}>
        <cylinderGeometry args={[0.155, 0.155, 1, 20]} />
        {std(LIQUID.serum, LIQUID.serum)}
      </mesh>
      <mesh position={[0, 1.0, 0]}>
        <cylinderGeometry args={[0.3, 0.3, 0.05, 24]} />
        {std("#f2f2f7")}
      </mesh>
    </group>
  );
}
export function SerumMini() {
  return (
    <group position={[0, -0.8, 0]}>
      <mesh position={[0, 0.85, 0]}>
        <cylinderGeometry args={[0.24, 0.24, 1.6, 20, 1, true]} />
        <meshStandardMaterial color={GLASS} transparent opacity={0.35} />
      </mesh>
      <mesh position={[0, 0.4, 0]}>
        <cylinderGeometry args={[0.21, 0.21, 0.6, 18]} />
        {std(LIQUID.blood)}
      </mesh>
      <mesh position={[0, 0.95, 0]}>
        <cylinderGeometry args={[0.21, 0.21, 0.5, 18]} />
        {std(LIQUID.serum, LIQUID.serum)}
      </mesh>
    </group>
  );
}
export function CentrifugeMini() {
  return (
    <group>
      <mesh>
        <cylinderGeometry args={[0.9, 1.0, 0.55, 32]} />
        {std("#e5e5ea")}
      </mesh>
      <mesh position={[0, 0.29, 0]}>
        <cylinderGeometry args={[0.65, 0.65, 0.05, 32]} />
        {std("#636366")}
      </mesh>
    </group>
  );
}

// ── the Ouchterlony plate ──
export function AgarMini() {
  return (
    <group rotation={[0.9, 0, 0]}>
      <mesh>
        <cylinderGeometry args={[1, 1, 0.18, 48]} />
        <meshStandardMaterial color={AGAR} transparent opacity={0.7} emissive={AGAR} emissiveIntensity={0.15} />
      </mesh>
      {[0, 1, 2, 3, 4, 5].map((k) => (
        <mesh key={k} position={[Math.cos((k * Math.PI) / 3) * 0.6, 0.095, Math.sin((k * Math.PI) / 3) * 0.6]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.1, 20]} />
          <meshStandardMaterial color="#4a3416" />
        </mesh>
      ))}
    </group>
  );
}
const well = (color: string) =>
  function WellMini() {
    return (
      <group rotation={[0.9, 0, 0]}>
        <mesh>
          <cylinderGeometry args={[0.9, 0.9, 0.16, 40]} />
          <meshStandardMaterial color={AGAR} transparent opacity={0.6} />
        </mesh>
        <mesh position={[0, 0.085, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.45, 32]} />
          {std(color, color)}
        </mesh>
      </group>
    );
  };
export const CentreWellMini = well(SERUM_COLOR);
export const AntigenWellMini = well(ANTIGEN_COLOR.toxin);
export function ArcMini() {
  return (
    <mesh rotation={[0, 0, Math.PI / 2]}>
      <torusGeometry args={[0.9, 0.08, 10, 40, Math.PI * 0.6]} />
      <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.5} />
    </mesh>
  );
}
export function PipetteMini() {
  return (
    <group position={[0, -0.9, 0]} scale={0.42}>
      <mesh position={[0, 0.7, 0]}>
        <cylinderGeometry args={[0.16, 0.035, 1.4, 16]} />
        <meshStandardMaterial color="#dbeeff" transparent opacity={0.5} />
      </mesh>
      <mesh position={[0, 2.6, 0]}>
        <cylinderGeometry args={[0.3, 0.2, 2.4, 20]} />
        {std("#e5e5ea")}
      </mesh>
      <mesh position={[0, 4.0, 0]}>
        <cylinderGeometry args={[0.36, 0.36, 0.5, 20]} />
        {std("#5e5ce6")}
      </mesh>
    </group>
  );
}

// ── the antibody ──
const Y = ({ arm, stem, tips }: { arm: string; stem: string; tips?: string }) => (
  <group position={[0, -0.2, 0]} scale={0.9}>
    <mesh position={[0, -0.55, 0]}>
      <capsuleGeometry args={[0.16, 0.9, 6, 12]} />
      <meshStandardMaterial color={stem} emissive={stem} emissiveIntensity={0.3} />
    </mesh>
    {[-1, 1].map((s) => (
      <group key={s} rotation={[0, 0, -s * 0.7]} position={[s * 0.05, 0.1, 0]}>
        <mesh position={[0, 0.5, 0]}>
          <capsuleGeometry args={[0.16, 0.8, 6, 12]} />
          <meshStandardMaterial color={arm} emissive={arm} emissiveIntensity={0.3} />
        </mesh>
        {tips && (
          <mesh position={[0, 1.05, 0]} scale={0.22}>
            <sphereGeometry args={[1, 14, 10]} />
            <meshStandardMaterial color={tips} emissive={tips} emissiveIntensity={0.5} />
          </mesh>
        )}
      </group>
    ))}
  </group>
);
export const AntibodyMini = () => <Y arm={CH_COLOR} stem={CH_COLOR} tips={VH_COLOR} />;
export const HeavyChainMini = () => <Y arm={CH_COLOR} stem={CH_COLOR} />;
export const LightChainMini = () => <Y arm={CL_COLOR} stem="#2c2c34" />;
export const VariableMini = () => <Y arm="#2c2c34" stem="#2c2c34" tips={VL_COLOR} />;
export const ConstantMini = () => <Y arm={CL_COLOR} stem={CH_COLOR} />;
export const DisulfideMini = () => (
  <group rotation={[0, 0, 0.3]}>
    <mesh>
      <cylinderGeometry args={[0.08, 0.08, 1.4, 10]} />
      <meshStandardMaterial color={SS_COLOR} emissive={SS_COLOR} emissiveIntensity={0.5} />
    </mesh>
    {[-0.7, 0.7].map((y) => (
      <mesh key={y} position={[0, y, 0]} scale={0.22}>
        <sphereGeometry args={[1, 14, 10]} />
        <meshStandardMaterial color={SS_COLOR} emissive={SS_COLOR} emissiveIntensity={0.5} />
      </mesh>
    ))}
  </group>
);
export const ToxinMolMini = () => (
  <group scale={0.55}>
    {([[0, 0, 0, 1.25], [1.5, 0.9, 0.3, 1.05], [-1.4, 0.8, -0.2, 0.95]] as const).map(([x, y, z, r], i) => (
      <mesh key={i} position={[x, y - 0.4, z]} scale={r}>
        <icosahedronGeometry args={[1, 2]} />
        <meshStandardMaterial color={ANTIGEN_COLOR.toxin} emissive={ANTIGEN_COLOR.toxin} emissiveIntensity={0.5} />
      </mesh>
    ))}
  </group>
);
export const ImmuneComplexMini = () => (
  <group>
    {[[0, 0], [0.9, 0.5], [-0.9, 0.5], [0, -1]].map(([x, y], i) => (
      <mesh key={i} position={[x, y, 0]} scale={0.3}>
        <icosahedronGeometry args={[1, 2]} />
        <meshStandardMaterial color={ANTIGEN_COLOR.toxin} emissive={ANTIGEN_COLOR.toxin} emissiveIntensity={0.4} />
      </mesh>
    ))}
    {[[0.45, 0.25, 0.5], [-0.45, 0.25, -0.5], [0, -0.5, 1.57]].map(([x, y, r], i) => (
      <mesh key={i} position={[x, y, 0.1]} rotation={[0, 0, r]}>
        <capsuleGeometry args={[0.1, 0.7, 4, 10]} />
        <meshStandardMaterial color={CH_COLOR} emissive={CH_COLOR} emissiveIntensity={0.3} />
      </mesh>
    ))}
  </group>
);
export const MacrophageMini = () => (
  <group>
    <mesh scale={[1, 0.85, 0.9]}>
      <icosahedronGeometry args={[1, 3]} />
      <meshStandardMaterial color="#ffd9b0" transparent opacity={0.35} emissive="#ffc48a" emissiveIntensity={0.2} />
    </mesh>
    <mesh scale={[0.45, 0.32, 0.3]} position={[-0.15, 0.05, 0]} rotation={[0, 0, 0.6]}>
      <sphereGeometry args={[1, 20, 14]} />
      <meshStandardMaterial color="#7a5bd6" emissive="#7a5bd6" emissiveIntensity={0.3} />
    </mesh>
  </group>
);

// ── B cells ──
const bCell = (tip: string) =>
  function BCellMini() {
    return (
      <group>
        <mesh scale={0.85}>
          <icosahedronGeometry args={[1, 3]} />
          <meshStandardMaterial color="#cfe8ff" transparent opacity={0.3} emissive="#9fd4ff" emissiveIntensity={0.2} />
        </mesh>
        <mesh scale={0.6}>
          <sphereGeometry args={[1, 22, 16]} />
          <meshStandardMaterial color="#5b5bd6" emissive="#5b5bd6" emissiveIntensity={0.3} />
        </mesh>
        {Array.from({ length: 10 }, (_, i) => {
          const a = (i / 10) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.cos(a) * 1.0, Math.sin(a) * 1.0, 0]} scale={0.1}>
              <sphereGeometry args={[1, 10, 8]} />
              <meshStandardMaterial color={tip} emissive={tip} emissiveIntensity={0.6} />
            </mesh>
          );
        })}
      </group>
    );
  };
export const BCellMini = bCell("#a97bff");
export const BcrMini = () => <Y arm="#a97bff" stem="#3a6ff0" />;
export const LymphNodeMini = () => (
  <mesh scale={[1.2, 0.8, 0.6]}>
    <sphereGeometry args={[1, 32, 20]} />
    <meshStandardMaterial color="#9fe8c0" transparent opacity={0.35} emissive="#5fd3a0" emissiveIntensity={0.3} />
  </mesh>
);
export const CloneMini = () => (
  <group scale={0.55}>
    {[[-1.1, 0.6], [0, 0.6], [1.1, 0.6], [-0.55, -0.5], [0.55, -0.5]].map(([x, y], i) => (
      <group key={i} position={[x, y, 0]} scale={0.5}>
        <BCellPink />
      </group>
    ))}
  </group>
);
const BCellPink = bCell(ANTIGEN_COLOR.toxin);
export const PlasmaCellMini = () => (
  <group>
    <mesh scale={0.95}>
      <icosahedronGeometry args={[1, 3]} />
      <meshStandardMaterial color="#d8f2ff" transparent opacity={0.3} emissive="#9fd4ff" emissiveIntensity={0.2} />
    </mesh>
    <mesh position={[-0.5, 0.05, 0]} scale={0.36}>
      <sphereGeometry args={[1, 20, 14]} />
      <meshStandardMaterial color="#5b5bd6" emissive="#5b5bd6" emissiveIntensity={0.3} />
    </mesh>
    {[0.3, 0.45, 0.6].map((r, i) => (
      <mesh key={i} position={[0.15, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <torusGeometry args={[r, 0.035, 6, 28, Math.PI]} />
        <meshStandardMaterial color="#5ad1c0" emissive="#5ad1c0" emissiveIntensity={0.4} />
      </mesh>
    ))}
  </group>
);
export const MemoryCellMini = bCell(ANTIGEN_COLOR.toxin);
export const RerMini = () => (
  <group rotation={[0, 0, Math.PI / 2]}>
    {[0.5, 0.75, 1.0].map((r, i) => (
      <mesh key={i}>
        <torusGeometry args={[r, 0.05, 6, 28, Math.PI]} />
        <meshStandardMaterial color="#5ad1c0" emissive="#5ad1c0" emissiveIntensity={0.4} />
      </mesh>
    ))}
  </group>
);
export const AntibodyCurveMini = () => (
  <group position={[0, -0.3, 0]}>
    {Array.from({ length: 40 }, (_, i) => {
      const x = -1.2 + i * 0.06;
      const d = (i / 39) * 60;
      const p = d < 5 ? 0 : d < 12 ? (d - 5) / 7 : Math.exp(-(d - 12) / 8);
      const s = d < 31.5 ? 0 : d < 36.5 ? (6 * (d - 31.5)) / 5 : 6 * Math.exp(-(d - 36.5) / 45);
      return (
        <mesh key={i} position={[x, -0.8 + (p + s) * 0.27, 0]} scale={0.05}>
          <sphereGeometry args={[1, 8, 6]} />
          <meshStandardMaterial color="#64d2ff" emissive="#64d2ff" emissiveIntensity={0.6} />
        </mesh>
      );
    })}
  </group>
);
