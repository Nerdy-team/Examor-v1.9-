"use client";
// Self and non-self — the HLA genes expressed (a diagram). In the nucleus, the two chromosomes 6 (haplotypes a and b,
// one from each parent) carry the HLA genes close together (DP, DQ, DR: class II; B, C, A: class I). Each gene of both
// chromosomes is expressed (codominance): its messenger leaves the nucleus and the protein made from it stands on the
// membrane as a CMH molecule, in the colour of its haplotype. Here a presenting cell: class I and class II.

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, useSyncExternalStore } from "react";
import * as THREE from "three";
import { clock } from "../../core/clock";
import type { Tx, Vec3 } from "../../core/lesson";
import { tx, useLang } from "../../i18n";
import { textMaterial } from "../../view3d/inst";
import { Label } from "../../view3d/Label";
import { dotTexture, glowMaterial } from "../../view3d/materials";
import { Pick } from "../../view3d/Pick";
import { CMH1_COLOR, CMH2_COLOR } from "../immunity/cells";
import { HAPLO_COLOR } from "./family";
import { geneAt, genesDone, type Haplo } from "./timing";

function Word({ at, text, color, h }: { at: Vec3; text: string; color: string; h: number }) {
  const m = useMemo(() => textMaterial(text, color, 56), [text, color]);
  return <sprite position={at} material={m} scale={[h * (m.userData.aspect as number), h, 1]} renderOrder={6} />;
}

// ── the nucleus and its two chromosomes 6 ──
export const NUC: Vec3 = [-12, 3.5, 0];
const NUC_R = 8.4;
const HAPLOS: Haplo[] = ["a", "b"];
const CHR_Y = [2.1, -2.1];
/** the genes along the chromosome, left to right */
export const GENES = ["DP", "DQ", "DR", "B", "C", "A"] as const;
export type Gene = (typeof GENES)[number];
const CLASS_I: Gene[] = ["B", "C", "A"];
const geneX = (g: Gene) => NUC[0] - 5.25 + GENES.indexOf(g) * 2.1;
/** a gene's band on chromosome h */
export const geneAtPos = (g: Gene, row: number): Vec3 => [geneX(g), NUC[1] + CHR_Y[row], 0.7];

function Chromosomes() {
  return (
    <Pick id="chr6">
      {HAPLOS.map((h, row) => (
        <group key={h} position={[NUC[0], NUC[1] + CHR_Y[row], 0]}>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <capsuleGeometry args={[0.55, 12.4, 8, 18]} />
            <meshStandardMaterial color="#8e8e93" roughness={0.5} />
          </mesh>
          <Word at={[-8, 0, 0]} text={h} color={HAPLO_COLOR[h]} h={1.2} />
        </group>
      ))}
    </Pick>
  );
}
/** the HLA genes: a coloured band per gene on each chromosome, lit while it is expressed */
function Genes() {
  return (
    <Pick id="hlagene">
      {HAPLOS.map((h, row) =>
        GENES.map((g) => (
          <mesh key={`${h}${g}`} position={[geneX(g), NUC[1] + CHR_Y[row], 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.62, 0.62, 1.25, 18]} />
            <meshStandardMaterial color={HAPLO_COLOR[h]} emissive={HAPLO_COLOR[h]} emissiveIntensity={0.45} roughness={0.4} />
          </mesh>
        )),
      )}
    </Pick>
  );
}

// ── the membrane (a strip of lipid heads, two rows) ──
const MEM_Y = -9.5;
const MEM_X0 = -6;
const MEM_X1 = 27;
function Membrane() {
  const heads = useMemo(() => {
    const out: Vec3[] = [];
    for (let x = MEM_X0; x <= MEM_X1; x += 0.62)
      for (const z of [-0.7, 0, 0.7]) {
        out.push([x + (z === 0 ? 0.31 : 0), MEM_Y + 0.55, z]);
        out.push([x + (z === 0 ? 0.31 : 0), MEM_Y - 0.55, z]);
      }
    return out;
  }, []);
  return (
    <Pick id="membrane">
      <instancedMesh
        ref={(m) => {
          if (!m || m.userData.done) return;
          const M = new THREE.Matrix4();
          heads.forEach((p, i) => m.setMatrixAt(i, M.makeScale(0.3, 0.3, 0.3).setPosition(...p)));
          m.instanceMatrix.needsUpdate = true;
          m.userData.done = true;
        }}
        args={[new THREE.IcosahedronGeometry(1, 2), undefined, heads.length]}
      >
        <meshPhysicalMaterial color="#c4243d" roughness={0.3} clearcoat={0.8} emissive="#300409" />
      </instancedMesh>
      <mesh position={[(MEM_X0 + MEM_X1) / 2, MEM_Y, 0]}>
        <boxGeometry args={[MEM_X1 - MEM_X0 + 0.6, 0.8, 1.8]} />
        <meshStandardMaterial color="#dc9f24" emissive="#5a3a00" roughness={0.6} />
      </mesh>
    </Pick>
  );
}

// ── the expression: messengers out of the nucleus, molecules standing on the membrane ──
/** the order the genes are expressed in (class I first) */
const ORDER: Gene[] = ["A", "C", "B", "DR", "DQ", "DP"];
/** where gene i's molecule of haplotype row stands on the membrane */
const slotX = (i: number, row: number) => MEM_X0 + 3 + (i * 2 + row) * 2.2;
/** the messenger's way: from the gene, out of the nucleus, down to its place on the membrane */
const PATHS = ORDER.map((g, i) =>
  [0, 1].map((row) => {
    const a = new THREE.Vector3(...geneAtPos(g, row));
    const b = new THREE.Vector3(slotX(i, row), MEM_Y + 1.4, 0.4);
    const out = new THREE.Vector3(NUC[0] + 3 + i * 0.8, NUC[1] - NUC_R - 0.5, 1.2 + row * 0.6);
    const mid = new THREE.Vector3((out.x + b.x) / 2, (out.y + b.y) / 2 + 1.5, 1.4);
    return new THREE.CatmullRomCurve3([a, new THREE.Vector3(a.x, a.y - 2.5, 1.4), out, mid, b]);
  }),
);
const TRAIL = 6;

/** a CMH molecule: a stalk across the membrane and its head (class I: round; class II: two lobes) */
function Molecule({ classII, color }: { classII: boolean; color: string }) {
  return (
    <group>
      <mesh position={[0, 0.6, 0]}>
        <cylinderGeometry args={[0.16, 0.16, 2.2, 10]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.35} roughness={0.4} />
      </mesh>
      {classII ? (
        [-1, 1].map((s) => (
          <mesh key={s} position={[s * 0.36, 2.0, 0]} scale={0.5}>
            <sphereGeometry args={[1, 20, 14]} />
            <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.45} roughness={0.35} />
          </mesh>
        ))
      ) : (
        <mesh position={[0, 2.05, 0]} scale={0.62}>
          <sphereGeometry args={[1, 22, 16]} />
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.45} roughness={0.35} />
        </mesh>
      )}
    </group>
  );
}

function Expressed({ i, row }: { i: number; row: number }) {
  const g = ORDER[i];
  const h = HAPLOS[row];
  const mol = useRef<THREE.Group>(null);
  const dots = useRef<(THREE.Sprite | null)[]>([]);
  const glow = useRef<THREE.Sprite>(null);
  const halo = useMemo(() => new THREE.SpriteMaterial({ map: dotTexture(), color: HAPLO_COLOR[h], transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), [h]);
  useFrame(() => {
    const e = geneAt(i, clock.get().t);
    const travelling = e.msg > 0.001 && e.msg < 0.999;
    dots.current.forEach((d, k) => {
      if (!d) return;
      const u = e.msg - k * 0.035;
      d.visible = travelling && u > 0 && u < 1;
      if (d.visible) PATHS[i][row].getPoint(Math.min(1, Math.max(0, u)), d.position);
      d.scale.setScalar(1.1 - k * 0.14);
    });
    if (glow.current) {
      // the gene lit while it is read
      const lit = e.msg > 0 && e.msg < 0.6 ? Math.sin((e.msg / 0.6) * Math.PI) : 0;
      glow.current.visible = lit > 0.02;
      glow.current.scale.setScalar(1.2 + 2.6 * lit);
    }
    const o = mol.current;
    if (o) {
      o.visible = e.mol > 0.001;
      o.position.set(slotX(i, row), MEM_Y - 1.4 + 1.4 * e.mol, 0);
      o.scale.setScalar(Math.max(1e-3, 0.4 + 0.6 * e.mol));
    }
  });
  return (
    <>
      {Array.from({ length: TRAIL }, (_, k) => (
        <sprite key={k} ref={(s) => void (dots.current[k] = s)} material={halo} visible={false} />
      ))}
      <sprite ref={glow} position={geneAtPos(g, row)} material={halo} visible={false} />
      <group ref={mol} visible={false}>
        <Pick id={CLASS_I.includes(g) ? "cmh1" : "cmh2"}>
          <Molecule classII={!CLASS_I.includes(g)} color={HAPLO_COLOR[h]} />
        </Pick>
      </group>
    </>
  );
}

/** how many genes have their molecules up (all of them before and after the step) */
const upSnap = () => ORDER.filter((_, i) => geneAt(i, clock.get().t).mol > 0.5).length;
const doneSnap = () => genesDone(clock.get().t);

const W: Record<string, Tx> = {
  codom: { en: "The genes of both chromosomes are expressed: codominance", fr: "Les gènes des deux chromosomes s'expriment : codominance", ar: "تعبر مورثات الصبغيين معا: تساوي السيادة" },
  own: { en: "Each person's own set of HLA molecules: a marker of the self", fr: "Un ensemble de molécules HLA propre à chaque personne : un marqueur du soi", ar: "مجموعة جزيئات HLA خاصة بكل شخص: مؤشر للذات" },
  nucleus: { en: "Nucleus", fr: "Noyau", ar: "النواة" },
  membrane: { en: "Plasma membrane", fr: "Membrane plasmique", ar: "الغشاء الهيولي" },
  class1: { en: "class I", fr: "classe I", ar: "الصنف I" },
  class2: { en: "class II", fr: "classe II", ar: "الصنف II" },
};

export function ExpressionScene() {
  const lang = useLang();
  const up = useSyncExternalStore(clock.subscribe, upSnap, () => ORDER.length);
  const done = useSyncExternalStore(clock.subscribe, doneSnap, () => true);
  const nucGlow = useMemo(() => glowMaterial({ color: "#8d8dff", power: 1.8, strength: 0.8, base: 0.05 }), []);
  return (
    <group>
      <Pick id="nucleus">
        <mesh position={NUC} scale={NUC_R} material={nucGlow}>
          <sphereGeometry args={[1, 40, 28]} />
        </mesh>
      </Pick>
      <Chromosomes />
      <Genes />
      {GENES.map((g) => (
        <Word key={g} at={[geneX(g), NUC[1] + CHR_Y[0] + 1.4, 0.7]} text={g} color="#f5f5f7" h={0.8} />
      ))}
      <Word at={[NUC[0] - 2.1 * 1.5 + 0.0, NUC[1] + 5.4, 0]} text={tx(W.class2, lang)} color={CMH2_COLOR} h={0.75} />
      <Word at={[NUC[0] + 2.1 * 1.5, NUC[1] + 5.4, 0]} text={tx(W.class1, lang)} color={CMH1_COLOR} h={0.75} />
      <Membrane />
      {ORDER.map((_, i) => [0, 1].map((row) => <Expressed key={`${i}${row}`} i={i} row={row} />))}
      {ORDER.map((g, i) => (i < up ? <Word key={g} at={[(slotX(i, 0) + slotX(i, 1)) / 2, MEM_Y + 3.7, 0.4]} text={g} color={CLASS_I.includes(g) ? CMH1_COLOR : CMH2_COLOR} h={0.75} /> : null))}
      {done && <Word at={[(slotX(0, 0) + slotX(5, 1)) / 2, MEM_Y - 2.4, 0.5]} text={tx(W.codom, lang)} color="#ffd60a" h={0.85} />}
      {done && <Word at={[(slotX(0, 0) + slotX(5, 1)) / 2, MEM_Y - 3.8, 0.5]} text={tx(W.own, lang)} color="#e5e5ea" h={0.75} />}
      {done && <Label id="cmh1" at={[slotX(0, 0) - 3.2, MEM_Y + 2.2, 0.4]} />}
      {done && <Label id="cmh2" at={[slotX(5, 1) + 3.4, MEM_Y + 2.2, 0.4]} />}
      <Label id="nucleus" at={[NUC[0] - 5, NUC[1] + 6.4, 0]} />
      <Label id="hlagene" at={[geneX("A"), NUC[1] + CHR_Y[1] - 2.4, 0.7]} />
      <Label id="membrane" at={[MEM_X0 + 1.2, MEM_Y - 0.4, 1]} />
    </group>
  );
}
