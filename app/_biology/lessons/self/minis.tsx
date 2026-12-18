"use client";
// The small models of the self / non-self lesson, about 2 units across.

import * as THREE from "three";
import { Rodent } from "../dna/mouse";
import { B_COLOR, MACRO_COLOR, NUCLEUS_COLOR, RBC_COLOR, T_COLOR } from "../immunity/cells";
import { skinGeometry } from "./anatomy";
import { ORGAN_COLOR, BODY_COLOR } from "./body";
import { STEEL, STRAIN_COLOR, SUTURE_COLOR } from "./grafts";
import { A1_COLOR, A3_COLOR, B2M_COLOR, II_A_COLOR, II_B_COLOR, MEMBRANE_COLOR, PEPTIDE_COLOR } from "./cmh";
import { FATHER_COLOR, HAPLO_COLOR, MOTHER_COLOR } from "./family";
import { AB_BODY, AG_A, AG_B, AG_D, PLASMA_COLOR } from "./bloodArt";
import { SERUM_COLOR } from "./card";
import * as MA from "./membraneArt";
import { ChannelProtein, Globule, GlycolipidBody, IntegralProtein } from "./membrane";
import { NUCLEUS_COLOR as CELL_NUCLEUS } from "./membraneCell";
import { Phospholipid } from "./lipid";
import { CELLS_COLOR, EnzymeVial, Syringe, TestTube } from "./glyco";
import { HUMAN_RED, HYBRID_COLOR, MOUSE_GREEN, SENDAI_COLOR } from "./fusion";
import { GHOST_COLOR, HB_COLOR, LIPID_COLOR, PROTEIN_COLOR, redCellShape } from "./chemistry";
import { Dropper, FLUO_COLOR, FluoAntibody, GLASS_COLOR, SlideGlass, Vial } from "./labelling";

const std = (color: string, emissive = "#000000") => <meshStandardMaterial color={color} roughness={0.45} emissive={emissive} emissiveIntensity={0.4} />;
const BALL = new THREE.SphereGeometry(1, 24, 16);

export const BodyMini = () => (
  <mesh geometry={skinGeometry()} scale={0.055}>
    <meshStandardMaterial color={BODY_COLOR} emissive={BODY_COLOR} emissiveIntensity={0.25} transparent opacity={0.5} roughness={0.35} />
  </mesh>
);
const organ = (color: string, s: [number, number, number]) =>
  function OrganMini() {
    return (
      <mesh geometry={BALL} scale={s}>
        {std(color, color)}
      </mesh>
    );
  };
export const MarrowMini = () => (
  <mesh rotation={[0, 0, 0.6]}>
    <capsuleGeometry args={[0.2, 1.4, 6, 16]} />
    {std(ORGAN_COLOR.bonemarrow, ORGAN_COLOR.bonemarrow)}
  </mesh>
);
export const ThymusMini = () => (
  <group>
    {[-0.3, 0.3].map((x) => (
      <mesh key={x} position={[x, 0, 0]} geometry={BALL} scale={[0.32, 0.6, 0.25]}>
        {std(ORGAN_COLOR.thymus, ORGAN_COLOR.thymus)}
      </mesh>
    ))}
  </group>
);
export const SpleenMini = organ(ORGAN_COLOR.spleen, [0.45, 0.85, 0.35]);
export const TonsilsMini = () => (
  <group>
    {[-0.3, 0.3].map((x) => (
      <mesh key={x} position={[x, 0, 0]} geometry={BALL} scale={0.28}>
        {std(ORGAN_COLOR.tonsils, ORGAN_COLOR.tonsils)}
      </mesh>
    ))}
  </group>
);
export const NodesMini = () => (
  <group>
    <mesh rotation={[0, 0, Math.PI / 2]}>
      <cylinderGeometry args={[0.05, 0.05, 1.8, 8]} />
      {std(ORGAN_COLOR.lymphnodes, ORGAN_COLOR.lymphnodes)}
    </mesh>
    {[-0.6, 0, 0.6].map((x) => (
      <mesh key={x} position={[x, 0, 0]} geometry={BALL} scale={0.2}>
        {std(ORGAN_COLOR.lymphnodes, ORGAN_COLOR.lymphnodes)}
      </mesh>
    ))}
  </group>
);
const cell = (color: string, nucleus: string, k = 1) =>
  function CellMini() {
    return (
      <group scale={k}>
        <mesh geometry={BALL} scale={0.9}>
          <meshStandardMaterial color={color} transparent opacity={0.28} depthWrite={false} />
        </mesh>
        <mesh geometry={BALL} scale={0.58}>
          {std(nucleus, nucleus)}
        </mesh>
      </group>
    );
  };
export const BCellMini = cell(B_COLOR, NUCLEUS_COLOR);
export const TCellMini = cell(T_COLOR, "#3a8f9e");
export const MacrophageMini = cell(MACRO_COLOR, "#7a5bd6", 1.1);
export const LymphocyteMini = cell("#e5f2ff", NUCLEUS_COLOR, 0.8);
export const RbcMini = () => (
  <mesh scale={[0.85, 0.3, 0.85]} rotation={[0.9, 0, 0]} geometry={BALL}>
    <meshPhysicalMaterial color={RBC_COLOR} roughness={0.3} clearcoat={1} />
  </mesh>
);
export const ReceptorMini = ({ t = false }: { t?: boolean }) => (
  <group>
    <mesh position={[0, -0.3, 0]}>
      <cylinderGeometry args={[0.07, 0.07, 0.9, 8]} />
      {std(t ? "#30d158" : "#3a6ff0")}
    </mesh>
    {[-1, 1].map((s) => (
      <mesh key={s} position={[s * 0.25, 0.35, 0]} rotation={[0, 0, -s * 0.6]}>
        <cylinderGeometry args={[0.07, 0.07, 0.6, 8]} />
        {std(t ? "#64d2ff" : "#a97bff")}
      </mesh>
    ))}
  </group>
);
export const BcrMini = () => <ReceptorMini />;
export const TcrMini = () => <ReceptorMini t />;
const mouse = (c: string) =>
  function MouseMini() {
    return (
      <group scale={0.32}>
        <Rodent color={c} />
      </group>
    );
  };
export const MouseAMini = mouse(STRAIN_COLOR.A);
export const MouseBMini = mouse(STRAIN_COLOR.B);
export const MouseCMini = mouse(STRAIN_COLOR.C);
export const ScalpelMini = () => (
  <group rotation={[0, 0, 0.5]} position={[-0.3, 0, 0]}>
    <mesh position={[0.6, 0, 0]}>
      <boxGeometry args={[1.6, 0.14, 0.06]} />
      <meshStandardMaterial color={STEEL} metalness={0.35} roughness={0.3} emissive="#3a4048" />
    </mesh>
    <mesh position={[-0.45, -0.02, 0]} rotation={[0, 0, 0.12]} scale={[0.55, 0.14, 0.02]}>
      <sphereGeometry args={[1, 20, 10]} />
      <meshStandardMaterial color="#f4f7fa" metalness={0.3} roughness={0.18} emissive="#4a525c" />
    </mesh>
  </group>
);
export const SutureMini = () => (
  <group>
    <mesh rotation={[0.6, 0, 0]}>
      <boxGeometry args={[2, 0.05, 0.9]} />
      {std("#ecebe8")}
    </mesh>
    {[-0.6, 0, 0.6].map((x) => (
      <mesh key={x} position={[x, 0.12, 0]} rotation={[0.6, 0, 0]}>
        <torusGeometry args={[0.28, 0.035, 8, 20, Math.PI]} />
        {std(SUTURE_COLOR, SUTURE_COLOR)}
      </mesh>
    ))}
  </group>
);
export const GraftMini = () => (
  <mesh rotation={[0.6, 0.4, 0]}>
    <boxGeometry args={[1.3, 0.16, 1.1]} />
    {std(STRAIN_COLOR.B)}
  </mesh>
);

// ── the markers of the self, the family ──

const cluster = (parts: [string, [number, number, number], number][]) =>
  function ClusterMini() {
    return (
      <group>
        {parts.map(([c, p, r], i) => (
          <mesh key={i} geometry={BALL} position={p} scale={r}>
            {std(c, c)}
          </mesh>
        ))}
      </group>
    );
  };
export const Cmh1Mini = cluster([
  [A1_COLOR, [-0.3, 0.55, 0], 0.32],
  ["#ffc46b", [0.3, 0.55, 0], 0.32],
  [A3_COLOR, [0, -0.2, 0], 0.36],
  [B2M_COLOR, [0.55, -0.15, 0.1], 0.3],
  [A3_COLOR, [0, -0.75, 0], 0.12],
]);
export const Cmh2Mini = cluster([
  [II_A_COLOR, [-0.3, 0.55, 0], 0.32],
  [II_B_COLOR, [0.3, 0.55, 0], 0.32],
  [II_A_COLOR, [-0.3, -0.2, 0], 0.3],
  [II_B_COLOR, [0.3, -0.2, 0], 0.3],
]);
export const PeptideMini = cluster([-0.8, -0.4, 0, 0.4, 0.8].map((x): [string, [number, number, number], number] => [PEPTIDE_COLOR, [x, Math.sin(x * 3) * 0.12, 0], 0.22]));
export const GrooveMini = cluster([
  [A1_COLOR, [-0.35, 0, 0], 0.35],
  ["#ffc46b", [0.35, 0, 0], 0.35],
  [PEPTIDE_COLOR, [0, 0.15, 0.2], 0.16],
]);
/** a domain as the scene draws it: small beads over a rounded body, each its own shade */
const beads = (color: string, rx: number, ry: number) => {
  const g = Math.PI * (3 - Math.sqrt(5));
  const c = new THREE.Color();
  return cluster(
    Array.from({ length: 70 }, (_, i): [string, [number, number, number], number] => {
      const y = 1 - (2 * (i + 0.5)) / 70;
      const r = Math.sqrt(1 - y * y);
      c.set(color).offsetHSL(0, 0, (((i * 37) % 11) / 11 - 0.5) * 0.14);
      return [`#${c.getHexString()}`, [Math.cos(i * g) * r * rx, y * ry, Math.sin(i * g) * r * rx], 0.17];
    }),
  );
};
export const B2mMini = beads(B2M_COLOR, 0.62, 0.72);
export const Alpha3Mini = beads(A3_COLOR, 0.66, 0.8);
export const MembraneMini = cluster(
  [-0.8, -0.4, 0, 0.4, 0.8].flatMap((x): [string, [number, number, number], number][] => [
    [MEMBRANE_COLOR, [x, 0.25, 0], 0.18],
    [MEMBRANE_COLOR, [x + 0.2, -0.25, 0], 0.18],
  ]),
);
export const BodyCellMini = cell("#c8f5dc", "#3a8f6e");
const person = (c: string) =>
  function PersonMini() {
    return (
      <group scale={0.55}>
        <mesh position={[0, 1.2, 0]} geometry={BALL} scale={0.55}>
          <meshStandardMaterial color={c} transparent opacity={0.6} />
        </mesh>
        <mesh>
          <capsuleGeometry args={[0.5, 0.9, 6, 16]} />
          <meshStandardMaterial color={c} transparent opacity={0.6} />
        </mesh>
      </group>
    );
  };
export const FatherMini = person(FATHER_COLOR);
export const MotherMini = person(MOTHER_COLOR);
export const ChildMini = person("#e5e5ea");
export function Chr6Mini() {
  return (
    <group>
      {(["a", "c"] as const).map((h, i) => (
        <group key={h} position={[i ? 0.3 : -0.3, 0, 0]}>
          <mesh>
            <capsuleGeometry args={[0.14, 1.3, 6, 12]} />
            {std("#8e8e93")}
          </mesh>
          <mesh position={[0, 0.4, 0]}>
            <cylinderGeometry args={[0.17, 0.17, 0.35, 12]} />
            {std(HAPLO_COLOR[h], HAPLO_COLOR[h])}
          </mesh>
        </group>
      ))}
    </group>
  );
}
export function HaplotypeMini() {
  return (
    <group rotation={[0, 0, Math.PI / 2]}>
      <mesh>
        <capsuleGeometry args={[0.16, 1.6, 6, 12]} />
        {std("#8e8e93")}
      </mesh>
      {[-0.5, -0.2, 0.1, 0.4].map((y) => (
        <mesh key={y} position={[0, y, 0]}>
          <cylinderGeometry args={[0.19, 0.19, 0.16, 12]} />
          {std(HAPLO_COLOR.a, HAPLO_COLOR.a)}
        </mesh>
      ))}
    </group>
  );
}

// ── blood groups ──

const knob = (color: string, cube: boolean) =>
  function KnobMini() {
    return (
      <group>
        <mesh position={[0, -0.3, 0]}>
          <cylinderGeometry args={[0.12, 0.12, 1, 10]} />
          {std(color)}
        </mesh>
        <mesh position={[0, 0.45, 0]}>
          {cube ? <boxGeometry args={[0.8, 0.8, 0.8]} /> : <sphereGeometry args={[0.48, 20, 14]} />}
          {std(color, color)}
        </mesh>
        <mesh position={[0, -0.95, 0]} scale={[1, 0.25, 1]} geometry={BALL}>
          <meshPhysicalMaterial color={RBC_COLOR} roughness={0.3} clearcoat={1} />
        </mesh>
      </group>
    );
  };
export const AntigenAMini = knob(AG_A, false);
export const AntigenBMini = knob(AG_B, true);
export const AntigenDMini = cluster([
  [AG_D, [-0.35, 0.1, 0], 0.32],
  [AG_D, [0.35, 0.1, 0], 0.32],
  [RBC_COLOR, [0, -0.5, 0], 0.5],
]);
const antibody = (tip: string) =>
  function AntibodyMini() {
    return (
      <group>
        <mesh position={[0, -0.5, 0]}>
          <cylinderGeometry args={[0.12, 0.12, 1, 10]} />
          {std(AB_BODY)}
        </mesh>
        {[-1, 1].map((s) => (
          <group key={s}>
            <mesh position={[s * 0.35, 0.35, 0]} rotation={[0, 0, -s * 0.62]}>
              <cylinderGeometry args={[0.11, 0.11, 0.9, 10]} />
              {std(AB_BODY)}
            </mesh>
            <mesh position={[s * 0.62, 0.72, 0]} geometry={BALL} scale={0.2}>
              {std(tip, tip)}
            </mesh>
          </group>
        ))}
      </group>
    );
  };
export const AntiAMini = antibody(AG_A);
export const AntiBMini = antibody(AG_B);
export const PlasmaMini = () => (
  <group>
    <mesh position={[0, 0, -0.25]}>
      <boxGeometry args={[1.9, 1.3, 0.2]} />
      <meshStandardMaterial color={PLASMA_COLOR} transparent opacity={0.3} emissive={PLASMA_COLOR} emissiveIntensity={0.35} depthWrite={false} />
    </mesh>
    <group position={[-0.45, -0.05, 0]} scale={0.42} rotation={[0, 0, 0.3]}>
      <AntiAMini />
    </group>
    <group position={[0.45, 0.05, 0]} scale={0.42} rotation={[0, 0, -0.35]}>
      <AntiBMini />
    </group>
  </group>
);
export const AgglutMini = cluster([
  [RBC_COLOR, [0, 0, 0], 0.42],
  [RBC_COLOR, [0.75, 0.2, 0], 0.42],
  [RBC_COLOR, [-0.7, 0.3, 0], 0.42],
  [RBC_COLOR, [0.2, -0.7, 0], 0.42],
  [AG_A, [0.38, 0.1, 0.3], 0.12],
  [AG_A, [-0.35, 0.15, 0.3], 0.12],
  [AG_A, [0.1, -0.36, 0.3], 0.12],
]);
export const CardMini = () => (
  <group rotation={[0.9, 0, 0]}>
    <mesh>
      <boxGeometry args={[2, 0.08, 0.8]} />
      {std("#f2f2f7")}
    </mesh>
    {(["antiA", "antiB", "antiAB", "antiD"] as const).map((s, i) => (
      <mesh key={s} position={[-0.72 + i * 0.48, 0.05, 0]}>
        <cylinderGeometry args={[0.18, 0.18, 0.03, 20]} />
        {std(SERUM_COLOR[s])}
      </mesh>
    ))}
  </group>
);
export const SerumMini = () => (
  <mesh rotation={[0.9, 0, 0]}>
    <cylinderGeometry args={[0.8, 0.8, 0.1, 32]} />
    {std(SERUM_COLOR.antiA, SERUM_COLOR.antiA)}
  </mesh>
);
export const DropMini = () => (
  <mesh scale={[0.6, 0.75, 0.6]} geometry={BALL}>
    <meshPhysicalMaterial color="#b3121f" roughness={0.2} clearcoat={1} />
  </mesh>
);
export const BagMini = () => (
  <group>
    <mesh>
      <boxGeometry args={[1.2, 1.6, 0.3]} />
      <meshStandardMaterial color="#f2f2f7" transparent opacity={0.4} />
    </mesh>
    <mesh position={[0, -0.15, 0]}>
      <boxGeometry args={[1, 1.2, 0.25]} />
      {std("#8a0c18")}
    </mesh>
  </group>
);
export const VesselMini = () => (
  <mesh rotation={[0, 0, Math.PI / 2]}>
    <cylinderGeometry args={[0.6, 0.6, 2, 24, 1, true]} />
    <meshStandardMaterial color="#ff6482" transparent opacity={0.45} side={THREE.DoubleSide} />
  </mesh>
);

// ── the plasma membrane ──
const PATCH: [number, number][] = [0, 1, 2, 3].flatMap((i) => [0, 1, 2].map((j): [number, number] => [(i + (j % 2) * 0.5 - 1.75) * 0.86, (j - 1) * 0.745]));
const headMat = (c: string) => <meshPhysicalMaterial color={c} roughness={0.26} clearcoat={0.9} clearcoatRoughness={0.16} emissive="#300409" />;
const tailMat = () => <meshStandardMaterial color={MA.TAIL_COLOR} roughness={0.4} emissive={MA.TAIL_COLOR} emissiveIntensity={0.3} />;
export function BilayerMini() {
  return (
    <group scale={0.34} rotation={[0.3, -0.6, 0]}>
      {PATCH.flatMap(([x, z], i) =>
        [1, -1].map((s) => (
          <group key={`${i}${s}`} position={[x, s * MA.HEAD_Y, z]} rotation={[s < 0 ? Math.PI : 0, i * 1.3, 0]}>
            <mesh geometry={MA.headGeometry()} scale={MA.HEAD_R}>
              {headMat(MA.HEAD_COLORS[i % MA.HEAD_COLORS.length])}
            </mesh>
            <mesh geometry={MA.tailGeometry(i % 3 === 0 ? -1 : 0)}>{tailMat()}</mesh>
          </group>
        )),
      )}
    </group>
  );
}
export const CholesterolMini = () => (
  <mesh geometry={MA.cholesterolGeometry()} scale={1.6} position={[0, 0.25, 0]}>
    <meshPhysicalMaterial color={MA.CHOL_COLOR} roughness={0.35} clearcoat={0.5} emissive={MA.CHOL_COLOR} emissiveIntensity={0.3} />
  </mesh>
);
export const IntegralMini = () => (
  <group scale={0.26} rotation={[0.2, 0.5, 0]}>
    <IntegralProtein />
  </group>
);
export const ChannelMini = () => (
  <group scale={0.26} rotation={[0.25, 0.3, 0]}>
    <ChannelProtein />
  </group>
);
export const PeripheralMini = () => (
  <group scale={0.72}>
    <Globule geometry={MA.peripheralGeometry()} color={MA.PERIPHERAL_COLOR} />
  </group>
);
/** a chain's beads as meshes */
function Beads({ spec, color, base }: { spec: MA.Branch; color: string; base: [number, number, number] }) {
  return (
    <>
      {MA.beads(base, spec).map((b, i) => (
        <mesh key={i} geometry={MA.headGeometry()} position={b.p} scale={MA.BEAD_R}>
          <meshPhysicalMaterial color={color} roughness={0.22} clearcoat={0.9} emissive={color} emissiveIntensity={0.24} />
        </mesh>
      ))}
    </>
  );
}
export const GlycoproteinMini = () => (
  <group scale={0.4} position={[0, -0.7, 0]}>
    <Globule geometry={MA.glycoGeometry()} color={MA.GLYCO_COLOR} />
    <Beads spec={MA.GLYCO_CHAIN} color={MA.GLYCO_SUGAR_COLOR} base={[0.05, 1.15, 0]} />
  </group>
);
export const SugarChainMini = () => (
  <group scale={0.36} position={[0.2, -1.6, 0]}>
    <Beads spec={MA.LONG_CHAIN} color={MA.SUGAR_COLOR} base={[0, 0, 0]} />
  </group>
);
export const GlycolipidMini = () => (
  <group scale={0.36} position={[0, -0.1, 0]}>
    <GlycolipidBody />
    <Beads spec={MA.LIPID_CHAIN} color={MA.SUGAR_COLOR} base={[0, 0.5, 0]} />
  </group>
);
const MINI_FIL: [number, number, number][][] = [
  [[-2, -0.3, 0], [-1, 0.2, 0.3], [0, -0.2, 0], [1, 0.3, -0.2], [2, -0.1, 0]],
  [[-1.8, 0.8, -0.3], [-0.6, 0.4, 0], [0.4, 0.9, 0.2], [1.8, 0.5, 0]],
  [[-0.9, -1.2, 0], [-0.5, -0.2, 0.2], [0, 0.6, 0], [0.3, 1.3, 0]],
];
export const CytoskeletonMini = () => (
  <group scale={0.85}>
    {MINI_FIL.map((f, i) => (
      <mesh key={i} geometry={MA.filamentGeometry(`mini${i}`, f, 0.07, 0.04)}>
        <meshStandardMaterial color={MA.CYTO_COLOR} roughness={0.45} emissive="#5a1606" />
      </mesh>
    ))}
  </group>
);

export const NucleusMini = () => (
  <group>
    <mesh scale={0.9}>
      <sphereGeometry args={[1, 32, 20]} />
      <meshStandardMaterial color={CELL_NUCLEUS} transparent opacity={0.35} emissive={CELL_NUCLEUS} emissiveIntensity={0.3} />
    </mesh>
    <mesh scale={0.32} position={[-0.15, 0.1, 0.3]}>
      <sphereGeometry args={[1, 20, 14]} />
      <meshStandardMaterial color="#5b5bd6" emissive="#5b5bd6" emissiveIntensity={0.4} />
    </mesh>
  </group>
);
export const PhospholipidMini = () => (
  <group scale={0.95} position={[0, 0.75, 0]}>
    <Phospholipid />
  </group>
);
export const LipidHeadMini = () => (
  <group scale={2}>
    <Phospholipid only="lipidhead" />
  </group>
);
export const GlycerolMini = () => (
  <group scale={2.6} position={[0, 1.75, 0]}>
    <Phospholipid only="glycerol" />
  </group>
);
export const FattyAcidMini = () => (
  <group scale={0.95} position={[0, 1.65, 0]}>
    <Phospholipid only="fattyacid" />
  </group>
);
export const DoubleBondMini = () => (
  <group scale={2.2} position={[-0.6, 3.1, 0]}>
    <Phospholipid only="doublebond" />
  </group>
);

// ── immune labelling ──
export const SlideMini = () => (
  <group scale={0.27} rotation={[0.6, 0.4, 0]}>
    <SlideGlass />
    <mesh position={[0.5, 0.12, 0]} scale={[0.6, 0.2, 0.6]}>
      <sphereGeometry args={[1, 20, 12]} />
      <meshPhysicalMaterial color="#b6ffc8" transparent opacity={0.7} emissive={FLUO_COLOR} emissiveIntensity={0.3} />
    </mesh>
  </group>
);
export const FluoAbMini = () => (
  <group scale={0.13} position={[0, -0.2, 0]} rotation={[0, 0.4, Math.PI]}>
    <FluoAntibody glow={false} />
  </group>
);
export const VialAbMini = () => (
  <group scale={0.85} position={[-0.2, -0.8, 0]}>
    <Vial />
  </group>
);
export const DropperMini = () => (
  <group scale={0.62} position={[0, -0.95, 0]} rotation={[0, 0, 0.5]}>
    <Dropper full={0.8} />
  </group>
);
export const CoverslipMini = () => (
  <mesh rotation={[0.9, 0.3, 0]}>
    <boxGeometry args={[1.8, 0.03, 1.8]} />
    <meshPhysicalMaterial color={GLASS_COLOR} roughness={0.05} transparent opacity={0.5} />
  </mesh>
);
export const FluoRingMini = () => (
  <group>
    <mesh>
      <torusGeometry args={[0.85, 0.09, 12, 48]} />
      <meshStandardMaterial color={FLUO_COLOR} emissive={FLUO_COLOR} emissiveIntensity={1} />
    </mesh>
    <mesh scale={0.62}>
      <sphereGeometry args={[1, 24, 16]} />
      <meshStandardMaterial color="#1c2a20" />
    </mesh>
  </group>
);
export const CapMini = () => (
  <group>
    <mesh scale={0.8}>
      <sphereGeometry args={[1, 28, 18]} />
      <meshStandardMaterial color="#1c2a20" />
    </mesh>
    <mesh scale={0.83}>
      <sphereGeometry args={[1, 28, 18, 0, Math.PI * 2, 0, 0.75]} />
      <meshStandardMaterial color={FLUO_COLOR} emissive={FLUO_COLOR} emissiveIntensity={1} side={THREE.DoubleSide} />
    </mesh>
  </group>
);
export const FluoresceinMini = () => (
  <mesh scale={0.6}>
    <sphereGeometry args={[1, 24, 16]} />
    <meshStandardMaterial color={FLUO_COLOR} emissive={FLUO_COLOR} emissiveIntensity={1.2} />
  </mesh>
);

// ── what the membrane is made of ──
export const GhostMini = () => (
  <mesh geometry={redCellShape()} scale={0.24} rotation={[1.1, 0, 0.3]}>
    <meshPhysicalMaterial color={GHOST_COLOR} roughness={0.3} transparent opacity={0.5} emissive={GHOST_COLOR} emissiveIntensity={0.25} />
  </mesh>
);
const HB_DOTS: [number, number, number][] = Array.from({ length: 22 }, (_, i) => [Math.cos(i * 2.4) * (0.3 + (i % 5) * 0.17), Math.sin(i * 1.7) * 0.7, Math.sin(i * 2.4) * (0.3 + (i % 4) * 0.15)]);
export const HaemoglobinMini = () => (
  <group>
    {HB_DOTS.map((p, i) => (
      <mesh key={i} position={p} scale={0.12}>
        <sphereGeometry args={[1, 12, 8]} />
        <meshStandardMaterial color={HB_COLOR} emissive={HB_COLOR} emissiveIntensity={0.4} />
      </mesh>
    ))}
  </group>
);
export const MemProteinsMini = () => (
  <group scale={0.7}>
    <Globule geometry={MA.glycoGeometry()} color={PROTEIN_COLOR} />
  </group>
);
export const MemLipidsMini = () => (
  <group scale={0.95} position={[0, 0.75, 0]}>
    <Phospholipid />
  </group>
);
export const MemSugarsMini = () => (
  <group scale={0.55} position={[0, -0.9, 0]}>
    <Beads spec={MA.GLYCO_CHAIN} color={MA.SUGAR_COLOR} base={[0, 0, 0]} />
  </group>
);
export const LipidFilmMini = () => (
  <group scale={0.36} rotation={[0.5, 0.5, 0]}>
    {PATCH.map(([x, z], i) => (
      <group key={i} position={[x, 0, z]} rotation={[Math.PI, i * 1.3, 0]}>
        <mesh geometry={MA.headGeometry()} scale={MA.HEAD_R}>
          {headMat(MA.HEAD_COLORS[i % MA.HEAD_COLORS.length])}
        </mesh>
        <mesh geometry={MA.tailGeometry(0)}>{tailMat()}</mesh>
      </group>
    ))}
    <mesh position={[0, -0.6, 0]}>
      <boxGeometry args={[4.4, 1, 3]} />
      <meshStandardMaterial color="#2a74c4" transparent opacity={0.45} />
    </mesh>
  </group>
);
export const CellSurfaceMini = () => (
  <group rotation={[0.7, 0, 0]}>
    <mesh>
      <boxGeometry args={[1.8, 0.05, 1.8]} />
      <meshStandardMaterial color="#3a3a44" />
    </mesh>
    {[[-0.45, -0.45], [0.45, -0.4], [0, 0.1], [-0.4, 0.5], [0.5, 0.5]].map(([x, z], i) => (
      <mesh key={i} position={[x, 0.08, z]} geometry={redCellShape()} scale={0.08}>
        <meshPhysicalMaterial color={HB_COLOR} roughness={0.3} />
      </mesh>
    ))}
  </group>
);
void LIPID_COLOR;

// ── cell fusion ──
const ringDots = (n: number, r: number): [number, number, number][] => Array.from({ length: n }, (_, i) => [Math.cos((i / n) * Math.PI * 2) * r, Math.sin((i / n) * Math.PI * 2) * r, 0]);
const labelledCell = (color: string) =>
  function LabelledCellMini() {
    return (
      <group>
        <mesh scale={0.4}>
          <sphereGeometry args={[1, 20, 14]} />
          <meshStandardMaterial color="#5b5bd6" emissive="#5b5bd6" emissiveIntensity={0.35} />
        </mesh>
        {ringDots(26, 0.95).map((p, i) => (
          <mesh key={i} position={p} scale={0.07}>
            <sphereGeometry args={[1, 10, 8]} />
            <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1} />
          </mesh>
        ))}
      </group>
    );
  };
export const MouseCellMini = labelledCell(MOUSE_GREEN);
export const HumanCellMini = labelledCell(HUMAN_RED);
export const SendaiMini = () => (
  <mesh scale={0.75}>
    <icosahedronGeometry args={[1, 2]} />
    <meshStandardMaterial color={SENDAI_COLOR} emissive={SENDAI_COLOR} emissiveIntensity={0.45} flatShading />
  </mesh>
);
const HYBRID_DOTS: [number, number, number, string][] = Array.from({ length: 34 }, (_, i) => {
  const a = (i / 34) * Math.PI * 2;
  return [Math.cos(a) * 1.25, Math.sin(a) * 0.85, 0, i % 2 ? MOUSE_GREEN : HUMAN_RED];
});
export const HybridMini = () => (
  <group>
    {[-0.45, 0.45].map((x, i) => (
      <mesh key={i} position={[x, 0, 0]} scale={0.32}>
        <sphereGeometry args={[1, 18, 12]} />
        <meshStandardMaterial color="#5b5bd6" emissive="#5b5bd6" emissiveIntensity={0.35} />
      </mesh>
    ))}
    {HYBRID_DOTS.map(([x, y, z, c], i) => (
      <mesh key={i} position={[x, y, z]} scale={0.065}>
        <sphereGeometry args={[1, 10, 8]} />
        <meshStandardMaterial color={c} emissive={c} emissiveIntensity={1} />
      </mesh>
    ))}
  </group>
);
export const LabelledMini = () => (
  <group>
    {[MOUSE_GREEN, HUMAN_RED].map((c, i) => (
      <mesh key={i} position={[i ? 0.5 : -0.5, 0, 0]} scale={0.4}>
        <sphereGeometry args={[1, 20, 14]} />
        <meshStandardMaterial color={c} emissive={c} emissiveIntensity={1.1} />
      </mesh>
    ))}
  </group>
);
const markedProtein = (color: string) =>
  function MarkedProteinMini() {
    return (
      <group scale={0.24} position={[0, -0.35, 0]}>
        <IntegralProtein />
        <mesh position={[0, 4.6, 0]} scale={0.7}>
          <sphereGeometry args={[1, 16, 12]} />
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.2} />
        </mesh>
      </group>
    );
  };
export const MouseProteinMini = markedProtein(MOUSE_GREEN);
export const HumanProteinMini = markedProtein(HUMAN_RED);
void HYBRID_COLOR;

// ── destroying the glycoproteins ──
export const GlycoMouseMini = () => (
  <group scale={0.3} position={[-0.1, 0.1, 0]} rotation={[0, -0.5, 0]}>
    <Rodent color={STRAIN_COLOR.A} />
  </group>
);
export const UntreatedMini = () => (
  <group scale={0.26} position={[0, -1.1, 0]}>
    <TestTube level={0.35} color={CELLS_COLOR} />
  </group>
);
export const TreatedMini = () => (
  <group scale={0.26} position={[0, -1.1, 0]}>
    <TestTube level={0.38} color="#e7cdf2" glow={0.15} />
  </group>
);
export const GlycosidaseMini = () => (
  <group scale={0.45} position={[-0.3, -0.85, 0]}>
    <EnzymeVial />
  </group>
);
export const GlycoSyringeMini = () => (
  <group scale={0.3} rotation={[0, 0, 0.9]} position={[0.7, -0.6, 0]}>
    <Syringe fill={0.6} color={CELLS_COLOR} />
  </group>
);
const glycoCell = (coat: boolean) =>
  function GlycoCellMini() {
    return (
      <group>
        <mesh scale={0.95}>
          <sphereGeometry args={[1, 28, 20]} />
          <meshStandardMaterial color={coat ? "#e5f2ff" : "#ffd3e6"} transparent opacity={0.3} />
        </mesh>
        <mesh scale={0.62}>
          <sphereGeometry args={[1, 24, 16]} />
          <meshStandardMaterial color="#5b5bd6" emissive="#5b5bd6" emissiveIntensity={0.3} />
        </mesh>
        {coat &&
          Array.from({ length: 30 }, (_, i) => {
            const y = 1 - (2 * (i + 0.5)) / 30;
            const r = Math.sqrt(1 - y * y);
            const a = i * 2.39996;
            return (
              <mesh key={i} position={[Math.cos(a) * r * 1.05, y * 1.05, Math.sin(a) * r * 1.05]} scale={0.07}>
                <sphereGeometry args={[1, 8, 6]} />
                <meshStandardMaterial color={MA.SUGAR_COLOR} emissive={MA.SUGAR_COLOR} emissiveIntensity={0.4} />
              </mesh>
            );
          })}
      </group>
    );
  };
export const SelfCellMini = glycoCell(true);
export const NonSelfCellMini = glycoCell(false);

// ── the HLA genes expressed ──
export const HlaGeneMini = () => (
  <group rotation={[0, 0, Math.PI / 2]} scale={0.8}>
    <mesh>
      <capsuleGeometry args={[0.3, 2.4, 6, 14]} />
      <meshStandardMaterial color="#8e8e93" roughness={0.5} />
    </mesh>
    {[-0.8, 0, 0.8].map((y, i) => (
      <mesh key={i} position={[0, y, 0]}>
        <cylinderGeometry args={[0.36, 0.36, 0.5, 16]} />
        <meshStandardMaterial color={HAPLO_COLOR.a} emissive={HAPLO_COLOR.a} emissiveIntensity={0.5} />
      </mesh>
    ))}
  </group>
);
export const AllelesMini = () => (
  <group position={[0, -0.9, 0]} rotation={[0.25, 0.5, 0]}>
    {[1601, 2125, 1102, 928, 153, 149].map((n, i) => (
      <mesh key={i} position={[-1.15 + i * 0.46, (n / 2125) * 0.9, 0]}>
        <boxGeometry args={[0.32, (n / 2125) * 1.8, 0.32]} />
        <meshStandardMaterial color={i < 3 ? "#ff9f0a" : "#bf5af2"} emissive={i < 3 ? "#ff9f0a" : "#bf5af2"} emissiveIntensity={0.3} />
      </mesh>
    ))}
  </group>
);

// ── why a graft is rejected ──
export const OtherCmhMini = () => (
  <group>
    <mesh position={[0, -0.3, 0]}>
      <cylinderGeometry args={[0.12, 0.12, 1.4, 12]} />
      <meshStandardMaterial color="#ff64c8" emissive="#ff64c8" emissiveIntensity={0.4} />
    </mesh>
    <mesh position={[0, 0.6, 0]} scale={0.5}>
      <sphereGeometry args={[1, 20, 14]} />
      <meshStandardMaterial color="#ff64c8" emissive="#ff64c8" emissiveIntensity={0.5} />
    </mesh>
  </group>
);
