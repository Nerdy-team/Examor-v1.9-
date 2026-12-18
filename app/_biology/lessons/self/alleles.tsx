"use client";
// Self and non-self — the alleles of the HLA genes (a chart; counts from the IMGT/HLA database, 2012): each gene has
// hundreds to thousands of alleles (class I: A, B, C; class II: DR, DQ, DP). Bars rise one after the other; then the
// product: the number of different haplotypes possible is huge, so two unrelated people almost never have the same
// HLA — each one's set is their own.

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, useSyncExternalStore } from "react";
import * as THREE from "three";
import { clock } from "../../core/clock";
import type { Tx, Vec3 } from "../../core/lesson";
import { tx, useLang } from "../../i18n";
import { textMaterial } from "../../view3d/inst";
import { Label } from "../../view3d/Label";
import { Pick } from "../../view3d/Pick";
import { CMH1_COLOR, CMH2_COLOR } from "../immunity/cells";
import { ALLELES, allelesWord, barAt } from "./timing";

function Word({ at, text, color, h }: { at: Vec3; text: string; color: string; h: number }) {
  const m = useMemo(() => textMaterial(text, color, 56), [text, color]);
  return <sprite position={at} material={m} scale={[h * (m.userData.aspect as number), h, 1]} renderOrder={6} />;
}

/** a count written with a thin space between thousands (1 601), as in exam tables */
export const fmt = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ");

const MAX = Math.max(...ALLELES.map((a) => a.n));
const H = 12;
const GAP = 4;
const X0 = -((ALLELES.length - 1) * GAP) / 2 - 1;
/** class II bars a little apart from class I */
const barX = (i: number) => X0 + i * GAP + (ALLELES[i].classII ? 2 : 0);

function Bar({ i }: { i: number }) {
  const g = useRef<THREE.Group>(null);
  const a = ALLELES[i];
  const color = a.classII ? CMH2_COLOR : CMH1_COLOR;
  const h = (a.n / MAX) * H;
  useFrame(() => {
    const o = g.current;
    if (!o) return;
    const k = barAt(i, clock.get().t);
    o.visible = k > 0.001;
    o.scale.set(1, Math.max(1e-3, k), 1);
  });
  return (
    <group ref={g} position={[barX(i), 0, 0]}>
      <mesh position={[0, h / 2, 0]}>
        <boxGeometry args={[2.4, h, 2.4]} />
        <meshPhysicalMaterial color={color} roughness={0.3} clearcoat={0.8} emissive={color} emissiveIntensity={0.22} />
      </mesh>
    </group>
  );
}

const W: Record<string, Tx> = {
  title: { en: "Number of alleles of each HLA gene", fr: "Nombre d'allèles de chaque gène HLA", ar: "عدد أليلات كل مورثة HLA" },
  source: { en: "(IMGT/HLA database, 2012)", fr: "(base IMGT/HLA, 2012)", ar: "(قاعدة IMGT/HLA، 2012)" },
  class1: { en: "class I", fr: "classe I", ar: "الصنف I" },
  class2: { en: "class II", fr: "classe II", ar: "الصنف II" },
  product: { en: "Possible haplotypes: 1 601 × 2 125 × 1 102 × 928 × 153 × 149 ≈ 8 × 10¹⁶", fr: "Haplotypes possibles : 1 601 × 2 125 × 1 102 × 928 × 153 × 149 ≈ 8 × 10¹⁶", ar: "الأنماط الفردانية الممكنة: \u20661601 × 2125 × 1102 × 928 × 153 × 149 ≈ 8 × 10¹⁶\u2069" },
  unique: { en: "Two unrelated people almost never have the same HLA: each one is unique", fr: "Deux personnes non apparentées n'ont presque jamais le même HLA : chacune est unique", ar: "يكاد لا يتطابق HLA شخصين غير قريبين: كل فرد فريد" },
};

const shownSnap = () => ALLELES.filter((_, i) => barAt(i, clock.get().t) > 0.95).length;
const wordSnap = () => allelesWord(clock.get().t);

export function AllelesScene() {
  const lang = useLang();
  const shown = useSyncExternalStore(clock.subscribe, shownSnap, () => ALLELES.length);
  const word = useSyncExternalStore(clock.subscribe, wordSnap, () => 2);
  const c1 = (barX(0) + barX(2)) / 2;
  const c2 = (barX(3) + barX(5)) / 2;
  return (
    <group position={[0, -6.5, 0]}>
      <mesh position={[0, -0.2, 0]}>
        <boxGeometry args={[30, 0.4, 5]} />
        <meshStandardMaterial color="#2c2c34" roughness={0.8} />
      </mesh>
      <Pick id="alleles">
        {ALLELES.map((_, i) => (
          <Bar key={i} i={i} />
        ))}
      </Pick>
      {ALLELES.map((a, i) => (
        <group key={a.gene}>
          <Word at={[barX(i), -1.3, 3]} text={`${a.gene}\u200a`} color="#f5f5f7" h={1} />
          {i < shown && <Word at={[barX(i), (a.n / MAX) * H + 0.9, 0]} text={fmt(a.n)} color="#ffffff" h={0.9} />}
        </group>
      ))}
      <Word at={[c1, -2.8, 3]} text={tx(W.class1, lang)} color={CMH1_COLOR} h={0.8} />
      <Word at={[c2, -2.8, 3]} text={tx(W.class2, lang)} color={CMH2_COLOR} h={0.8} />
      <Word at={[0, H + 3.0, 0]} text={tx(W.title, lang)} color="#e5e5ea" h={1.1} />
      <Word at={[0, H + 1.95, 0]} text={tx(W.source, lang)} color="#8e8e93" h={0.65} />
      {word >= 1 && <Word at={[0, -4.4, 3]} text={tx(W.product, lang)} color="#ffd60a" h={0.85} />}
      {word >= 2 && <Word at={[0, -5.7, 3]} text={tx(W.unique, lang)} color="#e5e5ea" h={0.8} />}
      <Label id="alleles" at={[barX(3) + 2.2, (928 / MAX) * H * 0.7, 1.3]} visible={shown > 3} />
    </group>
  );
}
