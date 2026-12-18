"use client";
// The small models of the synapse lesson, about 2 units across.

import { useMemo } from "react";
import * as THREE from "three";
import { blobGeometry } from "../../view3d/geometry";
import { glowMaterial } from "../../view3d/materials";
import { CL_COLOR, Cluster, gatedBalls, LIPID_COLOR } from "../nerve/membrane";
import { MYELIN_COLOR, sheathGeometry } from "../nerve/race";
import { ACETATE_COLOR, ACH_COLOR, ACHR_COLOR, ANTIBODY_COLOR, CURARE_COLOR, ESERINE_COLOR, PIPETTE_COLOR, CA_COLOR, CACH_COLOR, ENZYME_COLOR, GABA_COLOR, MYOFIBRIL_COLOR, GABAR_COLOR, MITO_COLOR, NT_COLOR, RECEPTOR_COLOR, REUPTAKE_COLOR, VESICLE_COLOR } from "./synapseScene";
import { EXC_COLOR, INH_COLOR, NUCLEUS_COLOR, SOMA_COLOR, taperGeometry } from "./motoneuron";

const glow = (c: string, e = 0.4, opacity = 1) => <meshStandardMaterial color={c} emissive={c} emissiveIntensity={e} roughness={0.45} transparent={opacity < 1} opacity={opacity} depthWrite={opacity >= 1} />;

function useRim(color = SOMA_COLOR) {
  return useMemo(() => glowMaterial({ color, power: 2.2, strength: 0.85, base: 0.05 }), [color]);
}

/** a small motor neuron: cell body, a few dendrites, the start of the axon */
function Neuron({ soma = true, dendrites = true, axon = true, hillock = false }: { soma?: boolean; dendrites?: boolean; axon?: boolean; hillock?: boolean }) {
  const rim = useRim();
  const body = useMemo(() => blobGeometry(0.55, 0.06, 3, 4), []);
  const dens = useMemo(
    () =>
      [0.3, 1.25, 2.2, 3.3].map((a) => {
        const d = new THREE.Vector3(Math.cos(a), Math.sin(a) * 0.9 + 0.25, 0).normalize();
        return taperGeometry([[d.x * 0.4, d.y * 0.4, 0], [d.x * 0.9, d.y * 0.9, 0.05], [d.x * 1.3 + d.y * 0.1, d.y * 1.3, 0]], 0.16, 0.04, 16, 8).g;
      }),
    [],
  );
  const cone = useMemo(() => taperGeometry([[0, -0.45, 0], [0, -0.7, 0], [0, -0.95, 0]], 0.24, 0.07, 10, 10).g, []);
  const ax = useMemo(() => taperGeometry([[0, -0.95, 0], [0.03, -1.25, 0], [0, -1.55, 0]], 0.07, 0.07, 10, 8).g, []);
  return (
    <group position={[0, 0.2, 0]} scale={0.78}>
      {soma && <mesh geometry={body} material={rim} />}
      {dendrites && dens.map((g, i) => <mesh key={i} geometry={g} material={rim} />)}
      <mesh geometry={cone}>{hillock ? glow(SOMA_COLOR, 1.2) : glow(SOMA_COLOR, 0.2, 0.5)}</mesh>
      {axon && <mesh geometry={ax} material={rim} />}
    </group>
  );
}

export const CellBodyMini = () => <Neuron />;
export const NucleusNMini = () => {
  const rim = useRim();
  const body = useMemo(() => blobGeometry(0.9, 0.08, 3, 4), []);
  return (
    <group>
      <mesh geometry={body} material={rim} />
      <mesh position={[0.08, 0.08, 0]}>
        <sphereGeometry args={[0.38, 24, 16]} />
        {glow(NUCLEUS_COLOR, 0.35, 0.7)}
      </mesh>
      <mesh position={[0.16, 0.14, 0.2]}>
        <sphereGeometry args={[0.12, 16, 12]} />
        {glow("#8f7bff", 0.6)}
      </mesh>
    </group>
  );
};
export const DendriteMini = () => {
  const rim = useRim();
  const g = useMemo(() => taperGeometry([[-0.9, -0.7, 0], [-0.2, -0.1, 0.1], [0.5, 0.5, 0], [0.9, 0.95, 0]], 0.22, 0.05, 24, 10).g, []);
  const side = useMemo(() => taperGeometry([[-0.2, -0.1, 0.1], [0.3, -0.15, 0.05], [0.85, -0.05, 0]], 0.11, 0.03, 16, 8).g, []);
  return (
    <group>
      <mesh geometry={g}>{glow(SOMA_COLOR, 0.35, 0.4)}</mesh>
      <mesh geometry={g} material={rim} />
      <mesh geometry={side}>{glow(SOMA_COLOR, 0.35, 0.4)}</mesh>
      <mesh geometry={side} material={rim} />
    </group>
  );
};
export const HillockMini = () => <Neuron hillock />;
export const MotorAxonMini = () => {
  const rim = useRim();
  const ax = useMemo(() => taperGeometry([[-1.1, 0, 0], [0, 0.02, 0], [1.1, 0, 0]], 0.1, 0.1, 16, 10).g, []);
  // the lesson's own sheath, scaled down
  const sheath = useMemo(() => sheathGeometry(5, 1.7, 0.85), []);
  return (
    <group>
      <mesh geometry={ax} material={rim} />
      {[-0.7, 0, 0.7].map((x) => (
        <mesh key={x} geometry={sheath} position={[x, 0, 0]} scale={0.12}>
          {glow(MYELIN_COLOR, 0.15, 0.5)}
        </mesh>
      ))}
    </group>
  );
};

/** a fibre ending in a button on a strip of membrane */
export function Ending({ color, x = 0 }: { color: string; x?: number }) {
  const f = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(x - 0.5, 1.2, 0), new THREE.Vector3(x - 0.1, 0.6, 0), new THREE.Vector3(x, 0.05, 0)]), 20, 0.05, 8, false), [x]);
  return (
    <group>
      <mesh geometry={f}>{glow(color, 0.5)}</mesh>
      <mesh position={[x, -0.12, 0]} scale={[1, 0.8, 1]}>
        <sphereGeometry args={[0.28, 20, 14]} />
        {glow(color, 0.6)}
      </mesh>
    </group>
  );
}
export function Strip() {
  const rim = useRim();
  return (
    <mesh position={[0, -0.75, 0]} material={rim}>
      <boxGeometry args={[2, 0.36, 0.6]} />
    </mesh>
  );
}
export const ButtonMini = () => (
  <group>
    <Strip />
    <Ending color={EXC_COLOR} x={-0.45} />
    <Ending color={INH_COLOR} x={0.5} />
  </group>
);
export const ExcitatoryMini = () => (
  <group>
    <Strip />
    <Ending color={EXC_COLOR} />
  </group>
);
export const InhibitoryMini = () => (
  <group>
    <Strip />
    <Ending color={INH_COLOR} />
  </group>
);

// ── the synapse up close ──
type Ball = { p: [number, number, number]; r: number };
const mat = (c: string, e = 0.35, opacity = 1) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: e, roughness: 0.45, transparent: opacity < 1, opacity, depthWrite: opacity >= 1 });

/** a strip of bilayer (heads tinted), lying flat */
function Bilayer({ tint = LIPID_COLOR, y = 0, gap }: { tint?: string; y?: number; gap?: number }) {
  return (
    <group position={[0, y, 0]} rotation={[0.45, 0.3, 0]}>
      {Array.from({ length: 6 }, (_, i) =>
        Array.from({ length: 2 }, (_, j) =>
          [1, -1].map((s) => {
            const x = -1.1 + i * 0.44;
            if (gap !== undefined && Math.abs(x - gap) < 0.3) return null;
            return (
              <group key={`${i}${j}${s}`} position={[x, 0, -0.22 + j * 0.44]}>
                <mesh position={[0, s * 0.32, 0]} scale={0.16}>
                  <sphereGeometry args={[1, 12, 10]} />
                  {glow(tint, 0.3)}
                </mesh>
                <mesh position={[0, s * 0.15, 0]}>
                  <cylinderGeometry args={[0.03, 0.03, 0.26, 5]} />
                  {glow("#e8c79a", 0.15)}
                </mesh>
              </group>
            );
          }),
        ),
      )}
    </group>
  );
}
export const PresynMini = () => {
  const rim = useRim(EXC_COLOR);
  return (
    <group>
      <mesh position={[0, 0.25, 0]} scale={[1.2, 0.9, 0.5]} material={rim}>
        <sphereGeometry args={[1, 32, 20, 0, Math.PI * 2, 0, Math.PI / 2]} />
      </mesh>
      <Bilayer y={0.1} tint="#d8f0ff" />
    </group>
  );
};
export const PostsynMini = () => <Bilayer tint="#c8f5d0" />;
export const CleftMini = () => (
  <group>
    <Bilayer y={0.7} tint="#d8f0ff" />
    <Bilayer y={-0.7} tint="#c8f5d0" />
    {[-0.6, -0.1, 0.45].map((x, i) => (
      <mesh key={i} position={[x, 0.05 * i, 0.3]} scale={0.1}>
        <sphereGeometry args={[1, 12, 10]} />
        {glow(NT_COLOR, 0.6)}
      </mesh>
    ))}
  </group>
);
const DOTS6: [number, number, number][] = [0, 1, 2, 3, 4, 5].map((i) => {
  const a = i * 2.39996;
  const y = 1 - (i + 0.5) / 3;
  const k = Math.sqrt(1 - y * y);
  return [0.42 * k * Math.cos(a), 0.42 * y, 0.42 * k * Math.sin(a)];
});
export const VesicleMini = () => (
  <group>
    <mesh>
      <sphereGeometry args={[0.85, 32, 20]} />
      {glow(VESICLE_COLOR, 0.3, 0.3)}
    </mesh>
    {DOTS6.map((d, i) => (
      <mesh key={i} position={d} scale={0.2}>
        <sphereGeometry args={[1, 14, 10]} />
        {glow(NT_COLOR, 0.6)}
      </mesh>
    ))}
  </group>
);
export const NeurotransmitterMini = () => (
  <group>
    {[
      [-0.5, 0.2, 0],
      [0.35, 0.45, 0.2],
      [0.1, -0.4, -0.2],
      [-0.2, -0.05, 0.5],
    ].map((p, i) => (
      <mesh key={i} position={p as [number, number, number]} scale={0.26}>
        <sphereGeometry args={[1, 16, 12]} />
        {glow(NT_COLOR, 0.6)}
      </mesh>
    ))}
  </group>
);
export const MitochondrionMini = () => {
  const rim = useRim(MITO_COLOR);
  return (
    <mesh rotation={[0.3, 0.2, Math.PI / 2 + 0.3]} material={rim}>
      <capsuleGeometry args={[0.55, 1.3, 8, 20]} />
    </mesh>
  );
};
const ionMini = (color: string, r: number) =>
  function IonMini() {
    return (
      <mesh scale={r}>
        <sphereGeometry args={[1, 24, 16]} />
        {glow(color, 0.55)}
      </mesh>
    );
  };
export const CaMini = ionMini(CA_COLOR, 0.6);
export const gated = (color: string, inner: string, o: number, top: boolean) =>
  function GatedMini() {
    const parts = useMemo(() => {
      const a: Ball[] = [];
      const b: Ball[] = [];
      gatedBalls(o, (p, r, i) => (i ? b : a).push({ p, r }));
      const c: Ball[] = [];
      if (top)
        for (const sx of [-0.95, 0.95])
          for (let j = 0; j < 3; j++) {
            const an = (j / 3) * Math.PI * 2;
            c.push({ p: [sx + 0.42 * Math.cos(an), 3.4, 1.6 + 0.42 * Math.sin(an)], r: 0.26 });
          }
      return { a, b, c };
    }, []);
    const mats = useMemo(() => [mat(color), mat(inner), mat("#b8f5c4")], []);
    return (
      <group scale={0.27} rotation={[0.45, 0, 0]} position={[0, -0.15, 0]}>
        <Cluster balls={parts.a} material={mats[0]} />
        <Cluster balls={parts.b} material={mats[1]} />
        {parts.c.length > 0 && <Cluster balls={parts.c} material={mats[2]} />}
      </group>
    );
  };
export const CaChannelMini = gated(CACH_COLOR, "#cfcdff", 0.3, false);
export const ReceptorMini = gated(RECEPTOR_COLOR, "#c8ffd6", 0, true);
export const ExocytosisMini = () => (
  <group>
    <Bilayer y={-0.55} tint="#d8f0ff" gap={0} />
    <mesh position={[0, -0.1, 0.1]} scale={[0.55, 0.45, 0.55]}>
      <sphereGeometry args={[1, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.72]} />
      {glow(VESICLE_COLOR, 0.3, 0.35)}
    </mesh>
    {[
      [-0.25, -0.9, 0.3],
      [0.2, -1.1, 0.1],
      [0.05, -0.75, -0.2],
      [-0.05, -1.35, 0.25],
    ].map((p, i) => (
      <mesh key={i} position={p as [number, number, number]} scale={0.13}>
        <sphereGeometry args={[1, 12, 10]} />
        {glow(NT_COLOR, 0.6)}
      </mesh>
    ))}
  </group>
);
export const EpspMini = () => {
  const pts = useMemo(() => {
    const out: THREE.Vector3[] = [];
    for (let i = 0; i <= 60; i++) {
      const x = i / 60;
      const u = Math.max(0, x - 0.15) * 8;
      out.push(new THREE.Vector3(-1.1 + 2.2 * x, -0.4 + 1.0 * (u / 2) * Math.exp(1 - u / 2), 0));
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(out), 80, 0.05, 6, false);
  }, []);
  return (
    <mesh geometry={pts}>
      <meshBasicMaterial color={SOMA_COLOR} toneMapped={false} />
    </mesh>
  );
};
export const EnzymeMini = () => {
  const balls = useMemo(() => {
    const out: Ball[] = [];
    for (let i = 0; i < 12; i++) {
      const a = i * 2.39996;
      out.push({ p: [0.5 * Math.cos(a), -0.3 + (i / 11) * 0.6, 0.45 * Math.sin(a)], r: 0.28 });
    }
    return out;
  }, []);
  const m = useMemo(() => mat(ENZYME_COLOR), []);
  return (
    <group>
      <Cluster balls={balls} material={m} />
      {[-0.5, 0.55].map((x, i) => (
        <mesh key={i} position={[x, 0.6, 0.2]} scale={0.13}>
          <sphereGeometry args={[1, 12, 10]} />
          {glow("#b6f7e3", 0.5)}
        </mesh>
      ))}
    </group>
  );
};
export const ReuptakeMini = () => {
  const balls = useMemo(() => {
    const out: Ball[] = [];
    for (const sx of [-1, 1])
      for (const z of [-0.8, 0.8])
        for (let j = 0; j < 6; j++) {
          const y = -2.6 + (5.2 * j) / 5;
          out.push({ p: [sx * (0.85 + 0.7 * (y < 0 ? -y / 2.6 : 0)), y, z], r: 0.55 });
        }
    return out;
  }, []);
  const m = useMemo(() => mat(REUPTAKE_COLOR), []);
  return (
    <group scale={0.3} rotation={[0.4, 0.3, 0]}>
      <Cluster balls={balls} material={m} />
      <mesh position={[0, -3.4, 0.6]} scale={0.32 / 0.3}>
        <sphereGeometry args={[1, 14, 10]} />
        {glow(NT_COLOR, 0.6)}
      </mesh>
    </group>
  );
};
export const GabaMini = () => (
  <group>
    {[
      [-0.5, 0.2, 0],
      [0.35, 0.45, 0.2],
      [0.1, -0.4, -0.2],
    ].map((p, i) => (
      <mesh key={i} position={p as [number, number, number]} scale={0.28}>
        <sphereGeometry args={[1, 16, 12]} />
        {glow(GABA_COLOR, 0.6)}
      </mesh>
    ))}
  </group>
);
export const GabaReceptorMini = gated(GABAR_COLOR, "#c6e2ff", 0.5, true);
export const IpspMini = () => {
  const pts = useMemo(() => {
    const out: THREE.Vector3[] = [];
    for (let i = 0; i <= 60; i++) {
      const x = i / 60;
      const u = Math.max(0, x - 0.15) * 8;
      out.push(new THREE.Vector3(-1.1 + 2.2 * x, 0.4 - 1.0 * (u / 2) * Math.exp(1 - u / 2), 0));
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(out), 80, 0.05, 6, false);
  }, []);
  return (
    <mesh geometry={pts}>
      <meshBasicMaterial color={CL_COLOR} toneMapped={false} />
    </mesh>
  );
};

// ── the neuromuscular junction ──
const dots = (color: string, pts: [number, number, number][], r = 0.26) =>
  function Dots() {
    return (
      <group>
        {pts.map((p, i) => (
          <mesh key={i} position={p} scale={r}>
            <sphereGeometry args={[1, 16, 12]} />
            {glow(color, 0.6)}
          </mesh>
        ))}
      </group>
    );
  };
export const AchMini = dots(ACH_COLOR, [
  [-0.5, 0.2, 0],
  [0.35, 0.45, 0.2],
  [0.1, -0.4, -0.2],
  [-0.15, -0.05, 0.5],
]);
export const AchReceptorMini = gated(ACHR_COLOR, "#bdf1fa", 0, true);
export const AcheMini = () => {
  const balls = useMemo(() => {
    const out: Ball[] = [];
    for (let i = 0; i < 12; i++) {
      const a = i * 2.39996;
      out.push({ p: [0.5 * Math.cos(a), -0.3 + (i / 11) * 0.6, 0.45 * Math.sin(a)], r: 0.28 });
    }
    return out;
  }, []);
  const m = useMemo(() => mat(ENZYME_COLOR), []);
  return (
    <group position={[0, -0.25, 0]}>
      <Cluster balls={balls} material={m} />
      <mesh position={[-0.5, 0.75, 0.2]} scale={0.17}>
        <sphereGeometry args={[1, 12, 10]} />
        {glow(ACH_COLOR, 0.6)}
      </mesh>
      <mesh position={[0.55, 0.8, 0.1]} scale={0.14}>
        <sphereGeometry args={[1, 12, 10]} />
        {glow(ACETATE_COLOR, 0.4)}
      </mesh>
    </group>
  );
};
export const CholineMini = dots(ACH_COLOR, [[0, 0, 0]], 0.5);
export const CholineUpMini = () => {
  const balls = useMemo(() => {
    const out: Ball[] = [];
    for (const sx of [-1, 1])
      for (const z of [-0.8, 0.8])
        for (let j = 0; j < 6; j++) {
          const y = -2.6 + (5.2 * j) / 5;
          out.push({ p: [sx * (0.85 + 0.7 * (y < 0 ? -y / 2.6 : 0)), y, z], r: 0.55 });
        }
    return out;
  }, []);
  const m = useMemo(() => mat(REUPTAKE_COLOR), []);
  return (
    <group scale={0.3} rotation={[0.4, 0.3, 0]}>
      <Cluster balls={balls} material={m} />
      <mesh position={[0, -3.4, 0.6]} scale={0.9}>
        <sphereGeometry args={[1, 14, 10]} />
        {glow(ACH_COLOR, 0.6)}
      </mesh>
    </group>
  );
};
export const SarcolemmaMini = () => <Bilayer tint="#ffd1dc" />;
export const MyofibrilMini = () => (
  <group rotation={[0.3, 0.4, 0]}>
    {[-2, -1, 0, 1].map((n) => (
      <group key={n} position={[n * 0.55 + 0.27, 0, 0]}>
        <mesh>
          <boxGeometry args={[0.32, 0.5, 0.5]} />
          {glow(MYOFIBRIL_COLOR, 0.35)}
        </mesh>
        <mesh position={[0.24, 0, 0]}>
          <boxGeometry args={[0.16, 0.5, 0.5]} />
          {glow("#ffd1dc", 0.3)}
        </mesh>
        <mesh position={[-0.24, 0, 0]}>
          <boxGeometry args={[0.16, 0.5, 0.5]} />
          {glow("#ffd1dc", 0.3)}
        </mesh>
      </group>
    ))}
  </group>
);
const curveMini = (color: string, f: (x: number) => number) =>
  function CurveMini() {
    const g = useMemo(() => {
      const out: THREE.Vector3[] = [];
      for (let i = 0; i <= 80; i++) {
        const x = i / 80;
        out.push(new THREE.Vector3(-1.1 + 2.2 * x, f(x), 0));
      }
      return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(out), 120, 0.05, 6, false);
    }, []);
    return (
      <mesh geometry={g}>
        <meshBasicMaterial color={color} toneMapped={false} />
      </mesh>
    );
  };
export const EppMini = curveMini(MYOFIBRIL_COLOR, (x) => {
  const u = Math.max(0, x - 0.1) * 3.2;
  return -0.5 + 0.9 * u * Math.exp(1 - u);
});
export const MuscleApMini = curveMini(MYOFIBRIL_COLOR, (x) => {
  const u = (x - 0.35) / 0.12;
  return -0.6 + 1.6 * Math.exp(-u * u) - 0.2 * Math.exp(-Math.pow((x - 0.6) / 0.12, 2));
});

// ── the experiments ──

/** a rod between two points */
function Rod({ a, b, r, color, e = 0.9 }: { a: [number, number, number]; b: [number, number, number]; r: number; color: string; e?: number }) {
  const { pos, quat, len } = useMemo(() => {
    const A = new THREE.Vector3(...a);
    const d = new THREE.Vector3(...b).sub(A);
    const len = d.length();
    return { pos: A.addScaledVector(d, 0.5).toArray(), quat: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), len };
  }, [a, b]);
  return (
    <mesh position={pos as [number, number, number]} quaternion={quat}>
      <cylinderGeometry args={[r, r, len, 12]} />
      {glow(color, e)}
    </mesh>
  );
}
const AB_STEM: [number, number, number][] = [
  [0, -0.1, 0],
  [0, 0.75, 0],
];
const AB_ARMS: [number, number, number][][] = [
  [
    [0, -0.1, 0],
    [-0.55, -0.8, 0],
  ],
  [
    [0, -0.1, 0],
    [0.55, -0.8, 0],
  ],
];
export const AntibodyMini = () => (
  <group position={[0, -0.12, 0]}>
    <Rod a={AB_STEM[0]} b={AB_STEM[1]} r={0.12} color={ANTIBODY_COLOR} />
    {AB_ARMS.map((r, i) => (
      <Rod key={i} a={r[0]} b={r[1]} r={0.12} color={ANTIBODY_COLOR} />
    ))}
    <mesh position={[0, 0.85, 0]} scale={0.24}>
      <sphereGeometry args={[1, 16, 12]} />
      {glow(ANTIBODY_COLOR, 1.2)}
    </mesh>
  </group>
);
export const MicropipetteMini = () => {
  const rim = useRim(PIPETTE_COLOR);
  return (
    <group rotation={[0, 0, 0.9]}>
      <mesh material={rim}>
        <cylinderGeometry args={[0.32, 0.04, 2.3, 24, 1, true]} />
      </mesh>
      {[-0.95, -0.7, -0.45].map((y, i) => (
        <mesh key={i} position={[0.03 * i, y, 0]} scale={0.07}>
          <sphereGeometry args={[1, 10, 8]} />
          {glow(ACH_COLOR, 0.8)}
        </mesh>
      ))}
    </group>
  );
};
/** curare on an ACh receptor-channel: its two heads on the two sites */
export const CurareMini = () => (
  <group>
    <AchReceptorMini />
    <group scale={0.27} rotation={[0.45, 0, 0]} position={[0, -0.15, 0]}>
      {[-0.95, 0.95].map((x) =>
        [-0.3, 0.3].map((dx) => (
          <mesh key={`${x}${dx}`} position={[x + dx, 3.95, 1.6]} scale={0.34}>
            <sphereGeometry args={[1, 14, 10]} />
            {glow(CURARE_COLOR, 0.5)}
          </mesh>
        )),
      )}
    </group>
  </group>
);
/** eserine in acetylcholinesterase's groove */
export const EserineMini = () => {
  const balls = useMemo(() => {
    const out: Ball[] = [];
    for (let i = 0; i < 12; i++) {
      const a = i * 2.39996;
      out.push({ p: [0.5 * Math.cos(a), -0.3 + (i / 11) * 0.6, 0.45 * Math.sin(a)], r: 0.28 });
    }
    return out;
  }, []);
  const m = useMemo(() => mat(ENZYME_COLOR), []);
  return (
    <group position={[0, -0.25, 0]}>
      <Cluster balls={balls} material={m} />
      {[-0.22, 0.22].map((x) => (
        <mesh key={x} position={[x, 0.6, 0.2]} scale={0.2}>
          <sphereGeometry args={[1, 14, 10]} />
          {glow(ESERINE_COLOR, 0.6)}
        </mesh>
      ))}
    </group>
  );
};

// ── integration ──
const bump = (x: number) => (x <= 0 ? 0 : x * Math.exp(1 - x));
/** two EPSPs close together on one fibre, adding up */
export const TemporalMini = curveMini(EXC_COLOR, (x) => -0.6 + 0.5 * bump((x - 0.05) * 8) + 0.5 * bump((x - 0.3) * 8));
/** two EPSPs at once, from two fibres: one twice as big */
export const SpatialMini = curveMini(EXC_COLOR, (x) => -0.6 + 1.1 * bump((x - 0.15) * 5));
