"use client";
// The small models of the nerve-message lesson, about 2 units across.

import { useMemo } from "react";
import * as THREE from "three";
import { glowMaterial } from "../../view3d/materials";
import { bellyGeometry, CORD_RX, CORD_RY, greyShape, KNEE, shankSkin, thighSkin } from "./leg";
import { AXON_COLOR, Microelectrode, OscilloscopeModel, REC_COLOR, REF_COLOR, SCOPE_GREEN, SEAWATER_COLOR, Squid, StimulatorModel } from "./bench";
import { ANION_COLOR, ATP_COLOR, CHANNEL_BALLS, CL_COLOR, Cluster, gatedBalls, GK_COLOR, GNA_COLOR, inactivationBall, K_COLOR, KCH_COLOR, LIPID_COLOR, NA_COLOR, NACH_COLOR, PUMP_COLOR, pumpBalls } from "./membrane";
import { AP_GLOW, BARE_COLOR, CURRENT_COLOR, MYELIN_COLOR, NODE_COLOR, REFRACTORY_COLOR, sheathGeometry } from "./race";
import { CHAMBER_COLOR, NERVE_COLOR, WEIGHT_COLOR } from "./stimScene";
import { NERVE_FIBRES } from "./stim";
import { BONE_COLOR, CORD_GREY, CORD_WHITE, HAM_COLOR, HammerModel, INTER_COLOR, MOTORH_COLOR, MOTORQ_COLOR, QUAD_COLOR, SENSORY_COLOR, SHEATH_COLOR, SKIN_COLOR } from "./reflex";

const glow = (c: string, e = 0.4) => <meshStandardMaterial color={c} emissive={c} emissiveIntensity={e} roughness={0.45} />;
const tube = (pts: [number, number, number][], r: number) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 40, r, 8, false);

export const LegMini = () => {
  const rim = useMemo(() => glowMaterial({ color: SKIN_COLOR, power: 2.4, strength: 0.9, base: 0.06 }), []);
  return (
    <group scale={0.034} position={[-0.15, 0.25, 0]} rotation={[0.25, -0.35, 0]}>
      <mesh geometry={thighSkin()} material={rim} />
      <group position={KNEE}>
        <mesh geometry={shankSkin()} material={rim} />
      </group>
    </group>
  );
};
export const BoneMini = () => (
  <group rotation={[0, 0, 0.5]}>
    <mesh>
      <cylinderGeometry args={[0.16, 0.16, 1.7, 14]} />
      {glow(BONE_COLOR, 0.2)}
    </mesh>
    {[-0.9, 0.9].map((y) => (
      <mesh key={y} position={[0, y, 0]} scale={[0.36, 0.28, 0.3]}>
        <sphereGeometry args={[1, 16, 12]} />
        {glow(BONE_COLOR, 0.2)}
      </mesh>
    ))}
  </group>
);
const muscleMini = (color: string) =>
  function MuscleMini() {
    const g = useMemo(() => bellyGeometry(2.2, 0.48), []);
    return (
      <group rotation={[0, 0, 0.3]}>
        <mesh geometry={g}>{glow(color, 0.45)}</mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 1.25, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.06, 0.06, 0.4, 8]} />
            {glow("#f3ead6", 0.25)}
          </mesh>
        ))}
      </group>
    );
  };
export const QuadMini = muscleMini(QUAD_COLOR);
export const HamMini = muscleMini(HAM_COLOR);
export const TendonMini = () => (
  <group rotation={[0, 0, 0.2]}>
    <mesh position={[0, 0.75, 0]} scale={[0.32, 0.5, 0.3]}>
      <sphereGeometry args={[1, 16, 12]} />
      {glow(BONE_COLOR, 0.2)}
    </mesh>
    <mesh position={[0, -0.25, 0]}>
      <cylinderGeometry args={[0.12, 0.14, 1.3, 10]} />
      {glow("#f3ead6", 0.3)}
    </mesh>
  </group>
);
export const SpindleMini = () => {
  const coil = useMemo(() => {
    const pts = Array.from({ length: 80 }, (_, i): [number, number, number] => {
      const a = (i / 79) * Math.PI * 2 * 4;
      return [-0.45 + (0.9 * i) / 79, 0.32 * Math.cos(a), 0.32 * Math.sin(a)];
    });
    return tube(pts, 0.05);
  }, []);
  return (
    <group rotation={[0.3, 0.4, 0]}>
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <capsuleGeometry args={[0.26, 1.5, 6, 14]} />
        <meshStandardMaterial color="#ffe1a8" emissive="#ffd60a" emissiveIntensity={0.3} transparent opacity={0.75} />
      </mesh>
      <mesh geometry={coil}>{glow(SENSORY_COLOR, 0.6)}</mesh>
    </group>
  );
};
export const HammerMini = () => (
  <group scale={0.1} rotation={[0, 0, -0.5]} position={[0.4, 1.1, 0]}>
    <HammerModel />
  </group>
);
/** a neuron: cell body, dendrites, a long axon ending in branches */
export const neuronMini = (color: string, body: "middle" | "side") =>
  function NeuronMini() {
    const parts = useMemo(() => {
      const out: THREE.TubeGeometry[] = [];
      out.push(
        tube(
          [
            [-0.7, 0, 0],
            [0.2, 0.15, 0],
            [1.1, 0, 0],
          ],
          0.06,
        ),
      );
      for (let k = 0; k < 3; k++)
        out.push(
          tube(
            [
              [1.1, 0, 0],
              [1.3, (k - 1) * 0.18, 0],
              [1.45, (k - 1) * 0.36, 0],
            ],
            0.035,
          ),
        );
      if (body === "middle")
        for (let k = 0; k < 5; k++) {
          const a = Math.PI * 0.5 + (k / 4) * Math.PI;
          out.push(
            tube(
              [
                [-0.7, 0, 0],
                [-0.7 + 0.35 * Math.cos(a), 0.35 * Math.sin(a), 0],
                [-0.7 + 0.6 * Math.cos(a + 0.3), 0.6 * Math.sin(a + 0.3), 0],
              ],
              0.035,
            ),
          );
        }
      else
        out.push(
          tube(
            [
              [-1.4, 0, 0],
              [-0.7, 0, 0],
            ],
            0.06,
          ),
          tube(
            [
              [-0.5, 0.05, 0],
              [-0.5, 0.45, 0],
            ],
            0.04,
          ),
        );
      return out;
    }, []);
    return (
      <group>
        {parts.map((g, i) => (
          <mesh key={i} geometry={g}>
            {glow(color, 0.5)}
          </mesh>
        ))}
        <mesh position={body === "middle" ? [-0.7, 0, 0] : [-0.5, 0.55, 0]} scale={0.2}>
          <sphereGeometry args={[1, 16, 12]} />
          {glow(color, 0.55)}
        </mesh>
      </group>
    );
  };
export const SensoryMini = neuronMini(SENSORY_COLOR, "side");
export const MotorQMini = neuronMini(MOTORQ_COLOR, "middle");
export const MotorHMini = neuronMini(MOTORH_COLOR, "middle");
const InterNeuron = neuronMini(INTER_COLOR, "middle");
export const InterMini = () => (
  <group scale={0.7}>
    <InterNeuron />
  </group>
);
export const EndPlateMini = () => {
  const parts = useMemo(
    () => [
      tube(
        [
          [-1.3, 0.6, 0],
          [-0.3, 0.3, 0],
        ],
        0.07,
      ),
      ...[-1, 0, 1].map((k) =>
        tube(
          [
            [-0.3, 0.3, 0],
            [0.1, 0.25 + k * 0.12, 0],
            [0.5, 0.2 + k * 0.25, 0],
          ],
          0.05,
        ),
      ),
    ],
    [],
  );
  const g = useMemo(() => bellyGeometry(2.4, 0.42), []);
  return (
    <group>
      <mesh geometry={g} position={[0.1, -0.3, 0]}>
        <meshStandardMaterial color={QUAD_COLOR} emissive={QUAD_COLOR} emissiveIntensity={0.3} transparent opacity={0.6} />
      </mesh>
      {parts.map((p, i) => (
        <mesh key={i} geometry={p}>
          {glow(MOTORQ_COLOR, 0.6)}
        </mesh>
      ))}
    </group>
  );
};
/** the cord's cross-section, small */
const CordSection = ({ greyGlow = 0.2, whiteGlow = 0.12 }: { greyGlow?: number; whiteGlow?: number }) => {
  const grey = useMemo(() => new THREE.ExtrudeGeometry(greyShape(), { depth: 0.6, bevelEnabled: false, curveSegments: 8 }), []);
  return (
    <group scale={0.115}>
      <mesh rotation={[Math.PI / 2, 0, 0]} scale={[CORD_RX, 1, CORD_RY]}>
        <cylinderGeometry args={[1, 1, 3, 48]} />
        <meshStandardMaterial color={CORD_WHITE} emissive={CORD_WHITE} emissiveIntensity={whiteGlow} />
      </mesh>
      <mesh geometry={grey} position={[0, 0, 1.3]}>
        {glow(CORD_GREY, greyGlow)}
      </mesh>
    </group>
  );
};
export const CordMini = () => <CordSection />;
export const GreyMini = () => <CordSection greyGlow={0.75} whiteGlow={0.03} />;
const rootMini = (dorsal: boolean) =>
  function RootMini() {
    const g = useMemo(
      () =>
        tube(
          dorsal
            ? [
                [-1.2, 0.4, 0],
                [-0.2, 0.6, 0],
                [0.5, 0.2, 0],
                [1.2, -0.4, 0],
              ]
            : [
                [-1.2, -0.4, 0],
                [0, -0.45, 0],
                [1.2, 0.2, 0],
              ],
          0.16,
        ),
      [],
    );
    return (
      <group>
        <mesh geometry={g}>
          <meshStandardMaterial color={SHEATH_COLOR} emissive={SHEATH_COLOR} emissiveIntensity={0.3} transparent opacity={0.7} />
        </mesh>
        {dorsal && (
          <mesh position={[-0.15, 0.6, 0]} scale={[0.42, 0.3, 0.3]}>
            <sphereGeometry args={[1, 16, 12]} />
            <meshStandardMaterial color={SHEATH_COLOR} emissive={SHEATH_COLOR} emissiveIntensity={0.3} transparent opacity={0.6} />
          </mesh>
        )}
      </group>
    );
  };
export const DorsalRootMini = rootMini(true);
export const VentralRootMini = rootMini(false);
export const GanglionMini = () => (
  <group>
    <mesh scale={[1.0, 0.7, 0.7]}>
      <sphereGeometry args={[1, 24, 16]} />
      <meshStandardMaterial color={SHEATH_COLOR} emissive={SHEATH_COLOR} emissiveIntensity={0.2} transparent opacity={0.35} depthWrite={false} />
    </mesh>
    {[
      [-0.3, 0.15, 0],
      [0.25, -0.1, 0.1],
      [0.05, 0.25, -0.2],
    ].map((p, i) => (
      <mesh key={i} position={p as [number, number, number]} scale={0.15}>
        <sphereGeometry args={[1, 12, 10]} />
        {glow(SENSORY_COLOR, 0.6)}
      </mesh>
    ))}
  </group>
);
export const NerveMini = () => (
  <group rotation={[0.5, 0, 0.3]}>
    <mesh rotation={[0, 0, Math.PI / 2]}>
      <cylinderGeometry args={[0.45, 0.45, 2.2, 24, 1, true]} />
      <meshStandardMaterial color={SHEATH_COLOR} emissive={SHEATH_COLOR} emissiveIntensity={0.15} transparent opacity={0.3} side={THREE.DoubleSide} depthWrite={false} />
    </mesh>
    {[SENSORY_COLOR, MOTORQ_COLOR, MOTORH_COLOR, SENSORY_COLOR, MOTORQ_COLOR].map((c, i) => {
      const a = (i / 5) * Math.PI * 2;
      return (
        <mesh key={i} position={[0, 0.22 * Math.cos(a), 0.22 * Math.sin(a)]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.07, 0.07, 2.3, 8]} />
          {glow(c, 0.5)}
        </mesh>
      );
    })}
  </group>
);

// ── the resting potential ──
export const SquidMini = () => (
  <group scale={0.135} position={[0.1, 0, 0]} rotation={[0.9, 0.2, 0.15]}>
    <Squid />
  </group>
);
export const GiantAxonMini = () => (
  <group rotation={[0.3, 0.4, 0.2]}>
    <mesh rotation={[0, 0, Math.PI / 2]}>
      <cylinderGeometry args={[0.32, 0.32, 2.4, 24]} />
      <meshStandardMaterial color={AXON_COLOR} emissive={AXON_COLOR} emissiveIntensity={0.35} transparent opacity={0.8} />
    </mesh>
  </group>
);
export const SeawaterMini = () => (
  <group rotation={[0.45, 0, 0]}>
    <mesh>
      <cylinderGeometry args={[1.2, 1.2, 0.4, 40, 1, true]} />
      <meshStandardMaterial color="#dfeefa" transparent opacity={0.3} side={THREE.DoubleSide} depthWrite={false} />
    </mesh>
    <mesh position={[0, -0.05, 0]}>
      <cylinderGeometry args={[1.18, 1.18, 0.28, 40]} />
      <meshStandardMaterial color={SEAWATER_COLOR} emissive={SEAWATER_COLOR} emissiveIntensity={0.25} transparent opacity={0.45} />
    </mesh>
  </group>
);
const electrodeMini = (color: string) =>
  function ElectrodeMini() {
    return (
      <group scale={0.15} rotation={[0, 0, -0.6]} position={[-0.6, -0.9, 0]}>
        <Microelectrode color={color} />
      </group>
    );
  };
export const RefElectrodeMini = electrodeMini(REF_COLOR);
export const RecElectrodeMini = electrodeMini(REC_COLOR);
export const ManipulatorMini = () => (
  <group position={[0, -0.2, 0]}>
    <mesh position={[0, 0.7, 0]} rotation={[0, 0, 0.4]}>
      <boxGeometry args={[0.6, 0.85, 0.6]} />
      <meshStandardMaterial color="#636366" metalness={0.4} roughness={0.4} />
    </mesh>
    <mesh position={[0, -0.2, 0]}>
      <cylinderGeometry args={[0.1, 0.1, 1.4, 10]} />
      <meshStandardMaterial color="#8e8e93" metalness={0.6} roughness={0.3} />
    </mesh>
    <mesh position={[0, -0.9, 0]}>
      <boxGeometry args={[1.1, 0.12, 1.1]} />
      <meshStandardMaterial color="#48484a" />
    </mesh>
  </group>
);
export const OscilloscopeMini = () => (
  <group scale={0.17} position={[0, -0.7, 0]} rotation={[0.15, -0.4, 0]}>
    <OscilloscopeModel />
    <mesh position={[-1.3, 4.7, 3.52]}>
      <planeGeometry args={[6.6, 0.12]} />
      <meshBasicMaterial color={SCOPE_GREEN} toneMapped={false} />
    </mesh>
  </group>
);
export const MembraneMini = () => (
  <group rotation={[0.5, 0.3, 0]}>
    {Array.from({ length: 5 }, (_, i) =>
      Array.from({ length: 3 }, (_, j) =>
        [1, -1].map((s) => (
          <group key={`${i}${j}${s}`} position={[-0.9 + i * 0.45, 0, -0.45 + j * 0.45]}>
            <mesh position={[0, s * 0.45, 0]} scale={0.18}>
              <sphereGeometry args={[1, 12, 10]} />
              {glow(LIPID_COLOR, 0.3)}
            </mesh>
            <mesh position={[0, s * 0.22, 0]}>
              <cylinderGeometry args={[0.03, 0.03, 0.36, 5]} />
              {glow("#e8c79a", 0.15)}
            </mesh>
          </group>
        )),
      ),
    )}
  </group>
);
const ionMini = (color: string, r: number) =>
  function IonMini() {
    return (
      <mesh scale={r}>
        <sphereGeometry args={[1, 24, 16]} />
        {glow(color, 0.6)}
      </mesh>
    );
  };
export const NaMini = ionMini(NA_COLOR, 0.55);
export const KMini = ionMini(K_COLOR, 0.7);
export const ClMini = ionMini(CL_COLOR, 0.75);
export const AnionMini = ionMini(ANION_COLOR, 0.95);
const channelMini = (color: string) =>
  function ChannelMini() {
    const m = useMemo(() => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.4, roughness: 0.45 }), []);
    return (
      <group scale={0.29} rotation={[0.45, 0, 0]} position={[0, -0.1, 0]}>
        <Cluster balls={CHANNEL_BALLS} material={m} />
      </group>
    );
  };
export const KLeakMini = channelMini(KCH_COLOR);
export const NaLeakMini = channelMini(NACH_COLOR);
export const PumpMini = () => {
  const balls = useMemo(() => {
    const out: { p: [number, number, number]; r: number }[] = [];
    pumpBalls(0, (p, r) => out.push({ p, r }));
    return out;
  }, []);
  const m = useMemo(() => new THREE.MeshStandardMaterial({ color: PUMP_COLOR, emissive: PUMP_COLOR, emissiveIntensity: 0.35, roughness: 0.45 }), []);
  return (
    <group scale={0.25} rotation={[0.35, 0.3, 0]} position={[0, -0.1, 0]}>
      <Cluster balls={balls} material={m} />
    </group>
  );
};
export const AtpMini = () => (
  <group>
    <mesh position={[0.7, -0.2, 0]} scale={0.5}>
      <sphereGeometry args={[1, 18, 12]} />
      {glow("#ffe8a3", 0.4)}
    </mesh>
    {[0, 1, 2].map((i) => (
      <mesh key={i} position={[0.05 - i * 0.48, 0.1 + i * 0.12, 0]} scale={0.24}>
        <sphereGeometry args={[1, 14, 10]} />
        {glow(ATP_COLOR, 0.6)}
      </mesh>
    ))}
  </group>
);

// ── the action potential ──
export const StimulatorMini = () => (
  <group scale={0.32} rotation={[0.3, -0.4, 0]} position={[0, -0.4, 0]}>
    <StimulatorModel />
  </group>
);
export const StimElectrodesMini = () => (
  <group rotation={[0.2, 0.3, 0]}>
    <mesh position={[0, 0.8, 0]}>
      <boxGeometry args={[1.4, 0.45, 0.5]} />
      <meshStandardMaterial color="#d1d1d6" roughness={0.5} />
    </mesh>
    {[-0.3, 0.3].map((x) => (
      <mesh key={x} position={[x, -0.1, 0]}>
        <cylinderGeometry args={[0.035, 0.035, 1.4, 6]} />
        <meshStandardMaterial color="#e5e5ea" metalness={0.8} roughness={0.25} emissive="#ffffff" emissiveIntensity={0.2} />
      </mesh>
    ))}
    <mesh position={[0, -1.0, 0]} rotation={[0, 0, Math.PI / 2]}>
      <cylinderGeometry args={[0.2, 0.2, 2.2, 20]} />
      <meshStandardMaterial color={AXON_COLOR} emissive={AXON_COLOR} emissiveIntensity={0.3} transparent opacity={0.8} />
    </mesh>
  </group>
);
export const ActionPotentialMini = () => (
  <group rotation={[0.3, 0.4, 0]}>
    <mesh rotation={[0, 0, Math.PI / 2]}>
      <cylinderGeometry args={[0.3, 0.3, 2.6, 24]} />
      <meshStandardMaterial color={AXON_COLOR} emissive={AXON_COLOR} emissiveIntensity={0.25} transparent opacity={0.6} />
    </mesh>
    <mesh position={[0.3, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
      <torusGeometry args={[0.42, 0.1, 10, 32]} />
      <meshBasicMaterial color="#9fe6ff" toneMapped={false} />
    </mesh>
  </group>
);
const gatedMini = (color: string, inner: string, o: number, ball: boolean) =>
  function GatedMini() {
    const parts = useMemo(() => {
      const a: { p: [number, number, number]; r: number }[] = [];
      const b: { p: [number, number, number]; r: number }[] = [];
      gatedBalls(o, (p, r, i) => (i ? b : a).push({ p, r }));
      const c: { p: [number, number, number]; r: number }[] = [];
      if (ball) inactivationBall(0, (p, r) => c.push({ p, r }));
      return { a, b, c };
    }, []);
    const mats = useMemo(() => [color, inner, "#ffd0c0"].map((c) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.35, roughness: 0.45 })), []);
    return (
      <group scale={0.27} rotation={[0.45, 0.2, 0]} position={[0, 0.15, 0]}>
        <Cluster balls={parts.a} material={mats[0]} />
        <Cluster balls={parts.b} material={mats[1]} />
        {ball && <Cluster balls={parts.c} material={mats[2]} />}
      </group>
    );
  };
export const GatedNaMini = gatedMini(GNA_COLOR, "#ffb39e", 0, true);
export const GatedKMini = gatedMini(GK_COLOR, "#f3b8ff", 0, false);
export const InactivationMini = () => {
  const parts = useMemo(() => {
    const ch: { p: [number, number, number]; r: number }[] = [];
    gatedBalls(1, (p, r) => ch.push({ p, r }));
    const gate: { p: [number, number, number]; r: number }[] = [];
    inactivationBall(1, (p, r) => gate.push({ p, r }));
    return { ch, gate };
  }, []);
  const mats = useMemo(
    () => [
      new THREE.MeshStandardMaterial({ color: GNA_COLOR, emissive: GNA_COLOR, emissiveIntensity: 0.2, roughness: 0.5, transparent: true, opacity: 0.28, depthWrite: false }),
      new THREE.MeshStandardMaterial({ color: "#ffd0c0", emissive: "#ffd0c0", emissiveIntensity: 0.6 }),
    ],
    [],
  );
  return (
    <group scale={0.19} rotation={[-0.55, 0.3, 0]} position={[0, 0.55, 0]}>
      <Cluster balls={parts.ch} material={mats[0]} />
      <Cluster balls={parts.gate} material={mats[1]} />
    </group>
  );
};

// ── the propagation ──
const fibreMat = () => new THREE.MeshStandardMaterial({ color: BARE_COLOR, emissive: BARE_COLOR, emissiveIntensity: 0.3, transparent: true, opacity: 0.55, depthWrite: false });
const bandMat = (c: string, o: number) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
export const BareAxonMini = () => {
  const m = useMemo(() => fibreMat(), []);
  return (
    <group rotation={[0.3, 0.4, 0.15]}>
      <mesh rotation={[0, 0, Math.PI / 2]} material={m}>
        <cylinderGeometry args={[0.3, 0.3, 2.6, 24]} />
      </mesh>
    </group>
  );
};
function Myelinated({ glowNode, sheaths = [-10, 0, 10], len = 30, mid = 0 }: { glowNode?: boolean; sheaths?: number[]; len?: number; mid?: number }) {
  const ax = useMemo(() => fibreMat(), []);
  const sh = useMemo(() => new THREE.MeshStandardMaterial({ color: MYELIN_COLOR, emissive: MYELIN_COLOR, emissiveIntensity: 0.2, roughness: 0.5 }), []);
  const g = useMemo(() => sheathGeometry(), []);
  const node = useMemo(() => bandMat(NODE_COLOR, 0.95), []);
  return (
    <group>
      <mesh position={[mid, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={ax}>
        <cylinderGeometry args={[1.1, 1.1, len, 24]} />
      </mesh>
      {sheaths.map((x) => (
        <mesh key={x} position={[x, 0, 0]} geometry={g} material={sh} />
      ))}
      {glowNode && (
        <mesh position={[5, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={node}>
          <cylinderGeometry args={[1.45, 1.45, 1.6, 24, 1, true]} />
        </mesh>
      )}
    </group>
  );
}
export const MyelinatedAxonMini = () => (
  <group scale={0.085} rotation={[0.3, 0.4, 0.15]}>
    <Myelinated />
  </group>
);
export const MyelinMini = () => {
  const sh = useMemo(() => new THREE.MeshStandardMaterial({ color: MYELIN_COLOR, emissive: MYELIN_COLOR, emissiveIntensity: 0.2, roughness: 0.5 }), []);
  const g = useMemo(() => sheathGeometry(), []);
  const ax = useMemo(() => fibreMat(), []);
  return (
    <group scale={0.2} rotation={[0.35, 0.5, 0.1]}>
      <mesh geometry={g} material={sh} />
      <mesh rotation={[0, 0, Math.PI / 2]} material={ax}>
        <cylinderGeometry args={[1.1, 1.1, 11, 24]} />
      </mesh>
    </group>
  );
};
export const NodeMini = () => (
  <group scale={0.13} rotation={[0.3, 0.45, 0.1]}>
    <group position={[-5, 0, 0]}>
      <Myelinated glowNode sheaths={[0, 10]} len={19} mid={5} />
    </group>
  </group>
);
export const LocalCurrentMini = () => {
  const m = useMemo(() => fibreMat(), []);
  const pts = useMemo(() => {
    const out: [number, number, number][] = [];
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      out.push([0.75 * Math.cos(a), 0.62 + 0.38 * Math.sin(a), 0.05]);
    }
    return out;
  }, []);
  return (
    <group rotation={[0.25, 0.3, 0]}>
      <mesh rotation={[0, 0, Math.PI / 2]} material={m}>
        <cylinderGeometry args={[0.55, 0.55, 2.6, 24]} />
      </mesh>
      {[1, -1].map((side) =>
        pts.map((p, i) => (
          <mesh key={`${side}${i}`} position={[p[0], side * p[1], p[2]]}>
            <sphereGeometry args={[0.065, 10, 8]} />
            <meshBasicMaterial color={CURRENT_COLOR} toneMapped={false} />
          </mesh>
        )),
      )}
    </group>
  );
};
export const RefractoryMini = () => {
  const m = useMemo(() => fibreMat(), []);
  const ap = useMemo(() => bandMat(AP_GLOW, 0.6), []);
  const rf = useMemo(() => bandMat(REFRACTORY_COLOR, 0.6), []);
  return (
    <group rotation={[0.3, 0.4, 0.15]}>
      <mesh rotation={[0, 0, Math.PI / 2]} material={m}>
        <cylinderGeometry args={[0.38, 0.38, 2.6, 24]} />
      </mesh>
      <mesh position={[0.55, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={ap}>
        <cylinderGeometry args={[0.41, 0.41, 0.5, 24, 1, true]} />
      </mesh>
      <mesh position={[-0.2, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={rf}>
        <cylinderGeometry args={[0.41, 0.41, 1.0, 24, 1, true]} />
      </mesh>
    </group>
  );
};

// ── the stimulation bench ──
export const SciaticMini = () => (
  <group rotation={[0.3, 0.4, 0.15]}>
    <mesh rotation={[0, 0, Math.PI / 2]}>
      <cylinderGeometry args={[0.42, 0.42, 2.6, 28]} />
      <meshStandardMaterial color={NERVE_COLOR} emissive={NERVE_COLOR} emissiveIntensity={0.15} transparent opacity={0.35} depthWrite={false} />
    </mesh>
    {Array.from({ length: 7 }, (_, i) => {
      const a = (i / 7) * Math.PI * 2;
      return (
        <mesh key={i} position={[0, 0.22 * Math.cos(a), 0.22 * Math.sin(a)]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.07 + 0.03 * (i % 3), 0.07 + 0.03 * (i % 3), 2.62, 10]} />
          {glow(AXON_COLOR, 0.35)}
        </mesh>
      );
    })}
  </group>
);
export const NerveSectionMini = () => (
  <group>
    <mesh>
      <circleGeometry args={[1.05, 40]} />
      <meshStandardMaterial color="#1c1a17" />
    </mesh>
    <mesh>
      <torusGeometry args={[1.08, 0.05, 8, 48]} />
      {glow(NERVE_COLOR, 0.4)}
    </mesh>
    {NERVE_FIBRES.map((f, i) => (
      <mesh key={i} position={[f.x * 0.95, f.y * 0.95, 0.05]}>
        <sphereGeometry args={[0.009 * f.d, 12, 8]} />
        {glow(i < 12 ? "#9fe6ff" : "#6b6256", i < 12 ? 0.8 : 0.2)}
      </mesh>
    ))}
  </group>
);
export const ChamberMini = () => (
  <group rotation={[0.45, 0.45, 0]}>
    <mesh>
      <boxGeometry args={[2.4, 0.6, 0.7]} />
      <meshPhysicalMaterial color={CHAMBER_COLOR} transparent opacity={0.3} roughness={0.05} depthWrite={false} />
    </mesh>
    <mesh rotation={[0, 0, Math.PI / 2]}>
      <cylinderGeometry args={[0.1, 0.1, 2.2, 14]} />
      {glow(AXON_COLOR, 0.35)}
    </mesh>
  </group>
);
export const RecPairMini = () => (
  <group rotation={[0.2, 0.4, 0]}>
    <mesh position={[0, 0.85, 0]}>
      <boxGeometry args={[1.2, 0.35, 0.45]} />
      <meshStandardMaterial color="#3a3a3c" metalness={0.3} roughness={0.4} />
    </mesh>
    {[-0.3, 0.3].map((x) => (
      <mesh key={x} position={[x, 0.05, 0]}>
        <cylinderGeometry args={[0.035, 0.035, 1.5, 8]} />
        <meshStandardMaterial color="#e5e5ea" metalness={0.6} roughness={0.3} emissive="#e5e5ea" emissiveIntensity={0.15} />
      </mesh>
    ))}
    <mesh position={[0, -0.8, 0]} rotation={[0, 0, Math.PI / 2]}>
      <cylinderGeometry args={[0.12, 0.12, 1.8, 14]} />
      {glow(AXON_COLOR, 0.35)}
    </mesh>
  </group>
);
export const WeightsMini = () => (
  <group rotation={[0.35, 0, 0]}>
    {[0, 1, 2].map((i) => (
      <mesh key={i} position={[0, -0.45 + i * 0.36, 0]}>
        <cylinderGeometry args={[0.6, 0.6, 0.3, 28]} />
        <meshStandardMaterial color={WEIGHT_COLOR} metalness={0.45} roughness={0.3} emissive={WEIGHT_COLOR} emissiveIntensity={0.18} />
      </mesh>
    ))}
    <mesh position={[0, 0.65, 0]}>
      <cylinderGeometry args={[0.03, 0.03, 0.9, 6]} />
      <meshStandardMaterial color="#f2f2f7" />
    </mesh>
  </group>
);
export const MuscleStripMini = () => (
  <group rotation={[0.3, 0.4, 0.1]}>
    <mesh scale={[1.25, 0.24, 0.3]}>
      <sphereGeometry args={[1, 28, 14]} />
      <meshStandardMaterial color={QUAD_COLOR} emissive={QUAD_COLOR} emissiveIntensity={0.2} transparent opacity={0.7} depthWrite={false} />
    </mesh>
    <mesh rotation={[0, 0, Math.PI / 2]}>
      <capsuleGeometry args={[0.1, 0.55, 4, 10]} />
      <meshStandardMaterial color="#ffe1a8" emissive="#ffd60a" emissiveIntensity={0.4} />
    </mesh>
  </group>
);
