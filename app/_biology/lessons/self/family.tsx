"use client";
// Self and non-self — HLA in a family (a diagram). The HLA genes (A, C, B, DR, DQ, DP) lie close together on
// chromosome 6 and are passed on together: the set on one chromosome is a haplotype. Each parent has two (father a/b,
// mother c/d) and both are expressed (codominant). Each child receives one chromosome 6 from each parent: four kinds of
// children (ac, ad, bc, bd): two siblings have 1 chance in 4 of being identical, 2 in 4 of sharing one haplotype, 1 in
// 4 of sharing none: why a sibling is often, but not always, the best graft donor.

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, useSyncExternalStore } from "react";
import * as THREE from "three";
import { clock } from "../../core/clock";
import type { Tx, Vec3 } from "../../core/lesson";
import { ramp } from "../../core/math";
import { tx, useLang } from "../../i18n";
import { textMaterial } from "../../view3d/inst";
import { Label } from "../../view3d/Label";
import { glowMaterial } from "../../view3d/materials";
import { Pick } from "../../view3d/Pick";
import { CHILDREN, childAt, compareAt, type Haplo, shared, span } from "./timing";

export const HAPLO_COLOR: Record<Haplo, string> = { a: "#5e9cff", b: "#30d158", c: "#ff9f0a", d: "#ff6482" };
export const FATHER_COLOR = "#64d2ff";
export const MOTHER_COLOR = "#ff9fcf";

const FATHER: Vec3 = [-10, 8, 0];
const MOTHER: Vec3 = [10, 8, 0];
const KIDS: Vec3[] = [-15, -5, 5, 15].map((x): Vec3 => [x, -5, 0]);
const PAIR = (at: Vec3, k: number, side: 0 | 1): Vec3 => [at[0] + 2.4 * k + side * 1.1 * k, at[1] + 0.2, at[2]];

function Word({ at, text, color, h }: { at: Vec3; text: string; color: string; h: number }) {
  const m = useMemo(() => textMaterial(text, color, 56), [text, color]);
  return <sprite position={at} material={m} scale={[h * (m.userData.aspect as number), h, 1]} renderOrder={6} />;
}

/** a person: head and body, glowing */
function Person({ at, color, k = 1, pick }: { at: Vec3; color: string; k?: number; pick: string }) {
  const rim = useMemo(() => glowMaterial({ color, power: 2, strength: 1, base: 0.08 }), [color]);
  return (
    <Pick id={pick}>
      <group position={at} scale={k}>
        <mesh position={[0, 2.3, 0]} material={rim}>
          <sphereGeometry args={[1.05, 28, 20]} />
        </mesh>
        <mesh position={[0, 0, 0]} material={rim}>
          <capsuleGeometry args={[0.95, 1.6, 8, 20]} />
        </mesh>
      </group>
    </Pick>
  );
}

/** a chromosome 6, coloured by its haplotype, with the letter of it */
function Chromosome({ h, at, k = 1, gRef }: { h: Haplo; at: Vec3; k?: number; gRef?: (g: THREE.Group | null) => void }) {
  return (
    <group ref={gRef} position={at} scale={k}>
      <mesh>
        <capsuleGeometry args={[0.36, 3.2, 6, 14]} />
        <meshStandardMaterial color="#8e8e93" roughness={0.5} />
      </mesh>
      <mesh position={[0, 1.0, 0]}>
        <cylinderGeometry args={[0.42, 0.42, 1, 16]} />
        <meshStandardMaterial color={HAPLO_COLOR[h]} emissive={HAPLO_COLOR[h]} emissiveIntensity={0.5} />
      </mesh>
      <Word at={[0, 2.6, 0]} text={h} color={HAPLO_COLOR[h]} h={1} />
    </group>
  );
}

const FROM: Record<Haplo, Vec3> = {
  a: PAIR(FATHER, 1, 0),
  b: PAIR(FATHER, 1, 1),
  c: PAIR(MOTHER, 1, 0),
  d: PAIR(MOTHER, 1, 1),
};

/** the children's chromosomes, coming down from the parents */
function KidChromosomes() {
  const refs = useRef<(THREE.Group | null)[]>([]);
  useFrame(() => {
    const t = clock.get().t;
    CHILDREN.forEach((pair, i) => {
      const k = childAt(i, t);
      pair.forEach((h, j) => {
        const g = refs.current[i * 2 + j];
        if (!g) return;
        const to = PAIR(KIDS[i], 0.8, j as 0 | 1);
        const from = FROM[h];
        g.visible = k > 0.01;
        g.position.set(from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k + Math.sin(k * Math.PI) * 2, from[2]);
        g.scale.setScalar(1 - 0.2 * k);
      });
    });
  });
  return (
    <Pick id="chr6">
      {CHILDREN.flatMap((pair, i) => pair.map((h, j) => <Chromosome key={`${i}${j}`} h={h} at={FROM[h]} gRef={(g) => void (refs.current[i * 2 + j] = g)} />))}
    </Pick>
  );
}

/** the haplotype shown large: chromosome 6 and its HLA genes, close together */
const GENES = ["DP", "DQ", "DR", "B", "C", "A"];
function Inset() {
  const g = useRef<THREE.Group>(null);
  useFrame(() => {
    const t = clock.get().t;
    const s = span("haplo");
    const k = ramp(t, s.start + 1, s.start + 2.5) * (1 - ramp(t, s.end - 1, s.end));
    if (g.current) {
      g.current.visible = k > 0.01;
      g.current.scale.setScalar(Math.max(0.001, k));
    }
  });
  return (
    <group ref={g} position={[0, -4.5, 0]} visible={false}>
      <Pick id="haplotype">
        {(["a", "b"] as Haplo[]).map((h, row) => (
          <group key={h} position={[0, row ? -2.6 : 0, 0]}>
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <capsuleGeometry args={[0.55, 20, 8, 16]} />
              <meshStandardMaterial color="#8e8e93" roughness={0.5} />
            </mesh>
            {GENES.map((gname, i) => (
              <group key={gname} position={[-5 + i * 2, 0, 0]}>
                <mesh rotation={[0, 0, Math.PI / 2]}>
                  <cylinderGeometry args={[0.62, 0.62, 1.2, 16]} />
                  <meshStandardMaterial color={HAPLO_COLOR[h]} emissive={HAPLO_COLOR[h]} emissiveIntensity={0.45} />
                </mesh>
                {row === 0 && <Word at={[0, 1.3, 0]} text={gname} color="#f5f5f7" h={0.8} />}
              </group>
            ))}
            <Word at={[-13.5, 0, 0]} text={h} color={HAPLO_COLOR[h]} h={1.2} />
            {row === 0 && <Label id="chr6" at={[8.5, 0.6, 0]} />}
          </group>
        ))}
      </Pick>
    </group>
  );
}

const W: Record<string, Tx> = {
  father: { en: "Father", fr: "Père", ar: "الأب" },
  mother: { en: "Mother", fr: "Mère", ar: "الأم" },
  child: { en: "Child", fr: "Enfant", ar: "الابن" },
  same: { en: "identical", fr: "identique", ar: "متطابق" },
  half: { en: "1 in common", fr: "1 en commun", ar: "1 مشترك" },
  none: { en: "none in common", fr: "aucun en commun", ar: "لا شيء مشترك" },
  chance: { en: "Two siblings: 1 chance in 4 of being identical", fr: "Deux frères et sœurs : 1 chance sur 4 d'être identiques", ar: "أخوان: احتمال 1 من 4 أن يكونا متطابقين" },
  chr: { en: "chromosome 6", fr: "chromosome 6", ar: "الصبغي 6" },
};

const cmpSnap = () => compareAt(clock.get().t) > 0.5;
const kidsSnap = () => CHILDREN.filter((_, i) => childAt(i, clock.get().t) > 0.95).length;
const kidsOnSnap = () => clock.get().t >= span("children").start;

export function FamilyScene() {
  const lang = useLang();
  const compare = useSyncExternalStore(clock.subscribe, cmpSnap, () => false);
  const kids = useSyncExternalStore(clock.subscribe, kidsSnap, () => 0);
  const kidsOn = useSyncExternalStore(clock.subscribe, kidsOnSnap, () => false);
  const lines = useMemo(() => {
    const seg = (pts: [Vec3, Vec3][]) => new THREE.BufferGeometry().setFromPoints(pts.flat().map((p) => new THREE.Vector3(...p)));
    return {
      couple: seg([[[FATHER[0] + 1.6, FATHER[1], 0], [MOTHER[0] - 1.6, MOTHER[1], 0]]]),
      tree: seg([
        [[0, FATHER[1], 0], [0, 1.5, 0]],
        [[KIDS[0][0], 1.5, 0], [KIDS[3][0], 1.5, 0]],
        ...KIDS.map((k): [Vec3, Vec3] => [[k[0], 1.5, 0], [k[0], -1.7, 0]]),
      ]),
    };
  }, []);
  return (
    <group>
      <lineSegments geometry={lines.couple}>
        <lineBasicMaterial color="#636366" />
      </lineSegments>
      <lineSegments geometry={lines.tree} visible={kidsOn}>
        <lineBasicMaterial color="#636366" />
      </lineSegments>
      <Person at={FATHER} color={FATHER_COLOR} pick="father" />
      <Person at={MOTHER} color={MOTHER_COLOR} pick="mother" />
      <Pick id="chr6">
        <Chromosome h="a" at={FROM.a} />
        <Chromosome h="b" at={FROM.b} />
        <Chromosome h="c" at={FROM.c} />
        <Chromosome h="d" at={FROM.d} />
      </Pick>
      {kidsOn && KIDS.map((k, i) => <Person key={i} at={k} color={i === 0 && compare ? "#ffd60a" : "#e5e5ea"} k={0.8} pick="child" />)}
      <KidChromosomes />
      <Inset />
      <Word at={[FATHER[0], FATHER[1] - 2.6, 0]} text={tx(W.father, lang)} color={FATHER_COLOR} h={0.9} />
      <Word at={[MOTHER[0], MOTHER[1] - 2.6, 0]} text={tx(W.mother, lang)} color={MOTHER_COLOR} h={0.9} />
      {KIDS.map((k, i) =>
        i < kids ? (
          <group key={i}>
            <Word at={[k[0], k[1] - 2.4, 0]} text={`${tx(W.child, lang)} ${i + 1}`} color="#e5e5ea" h={0.8} />
            {compare && i > 0 && (
              <Word
                at={[k[0], k[1] - 3.6, 0]}
                text={tx(shared(CHILDREN[0], CHILDREN[i]) === 2 ? W.same : shared(CHILDREN[0], CHILDREN[i]) === 1 ? W.half : W.none, lang)}
                color={shared(CHILDREN[0], CHILDREN[i]) === 1 ? "#ffd60a" : shared(CHILDREN[0], CHILDREN[i]) === 2 ? "#30d158" : "#ff453a"}
                h={0.75}
              />
            )}
          </group>
        ) : null,
      )}
      {compare && <Word at={[0, -11.5, 0]} text={tx(W.chance, lang)} color="#30d158" h={1.1} />}
      <Label id="father" at={[FATHER[0], FATHER[1] + 3.6, 0]} />
      <Label id="mother" at={[MOTHER[0], MOTHER[1] + 3.6, 0]} />
    </group>
  );
}
