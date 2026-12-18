"use client";
// The cell-mediated response — HIV (the AIDS virus). Its structure (units: nm): a retrovirus, opened into its layers.
// Then its cycle in a T4 lymphocyte (a diagram, not to scale): its gp120 binds CD4, the envelope fuses with the membrane,
// the capsid enters and opens; the reverse transcriptase copies the RNA into DNA, which joins the cell's DNA; the cell
// then makes new viruses that bud out, and the T4 lymphocyte dies.

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, useSyncExternalStore } from "react";
import * as THREE from "three";
import { clock } from "../../core/clock";
import type { Tx, Vec3 } from "../../core/lesson";
import { tx, useLang } from "../../i18n";
import { Instances, Pen, textMaterial } from "../../view3d/inst";
import { Label } from "../../view3d/Label";
import { dotTexture, glowMaterial } from "../../view3d/materials";
import { Pick } from "../../view3d/Pick";
import { CAPSID_COLOR, ENV_COLOR, GP_COLOR, HivModel, RNA_COLOR, RT_COLOR } from "../immunity/hiv";
import { CD4_COLOR, T4_GLOW } from "./cooperation";
import { buddingAt, entryAt, hivOpenAt, integrateAt, stepU } from "./timing";

function Word({ at, text, color, h }: { at: Vec3; text: string; color: string; h: number }) {
  const m = useMemo(() => textMaterial(text, color, 56), [text, color]);
  return <sprite position={at} material={m} scale={[h * (m.userData.aspect as number), h, 1]} renderOrder={6} />;
}

// ── the structure ──
const ST_W: Record<string, Tx> = {
  whole: { en: "HIV (human immunodeficiency virus): about 0.1 µm", fr: "Le VIH (virus de l'immunodéficience humaine) : environ 0,1 µm", ar: "فيروس فقدان المناعة البشري (VIH): حوالي 0,1 µm" },
  open: { en: "A retrovirus: its genetic material is RNA, with the reverse transcriptase", fr: "Un rétrovirus : son matériel génétique est de l'ARN, avec la transcriptase inverse", ar: "فيروس قهقري: مادته الوراثية ARN مع إنزيم النسخ العكسي" },
};
const stSnap = () => {
  const t = clock.get().t;
  return stepU("structure", t) >= 0 && hivOpenAt(t) > 0.5 ? 1 : 0;
};

export function HivStructureScene() {
  const lang = useLang();
  const open = useSyncExternalStore(clock.subscribe, stSnap, () => 0);
  const zoom = useRef<THREE.Group>(null);
  // whole, it fills the view; apart, smaller, so the open layers and the words fit between the title and the time line
  useFrame(() => {
    if (zoom.current) zoom.current.scale.setScalar(0.74 * (1.65 - 0.65 * hivOpenAt(clock.get().t)));
  });
  return (
    <group>
      <group ref={zoom} scale={0.74}>
        <HivModel open={hivOpenAt} />
      </group>
      <Word at={[0, -100, 20]} text={tx(open ? ST_W.open : ST_W.whole, lang)} color={open ? RT_COLOR : "#c7d0ff"} h={8.5} />
    </group>
  );
}

// ── the cycle in a T4 lymphocyte (a diagram, not to scale) ──
export const VIRAL_DNA = "#ff9f0a";
export const CELL_DNA = "#c7d0ff";
const C: Vec3 = [0, -16, 0];
const CELL_R = 22;
const NUC: Vec3 = [0, -9, 0];
const NUC_R = 6;
const HIV_R = 1.6;
/** a point of the membrane at angle a (degrees), and its outward normal */
const onMembrane = (deg: number, out: THREE.Vector3, lift = 0) => {
  const a = (deg * Math.PI) / 180;
  return out.set(C[0] + (CELL_R + lift) * Math.cos(a), C[1] + (CELL_R + lift) * Math.sin(a), 0);
};
const CD4_AT = [62, 74, 90, 106, 118];
const CD4_LABEL: Vec3 = (() => {
  const p = onMembrane(118, new THREE.Vector3());
  return [p.x - 1.5, p.y + 3.2, 0];
})();
const BUDS = [58, 122, 40];

/** a small HIV: envelope with gp120 knobs (moved as one), and its core (capsid cone, RNA, enzymes) */
function SmallHiv({ env, core, knobs = 12 }: { env: React.Ref<THREE.Group>; core: React.Ref<THREE.Group>; knobs?: number }) {
  const rim = useMemo(() => glowMaterial({ color: "#6f8cff", power: 2, strength: 1, base: 0.05 }), []);
  const spots = useMemo(
    () =>
      Array.from({ length: knobs }, (_, i) => {
        const y = 1 - (2 * (i + 0.5)) / knobs;
        const s = Math.sqrt(1 - y * y);
        const a = i * 2.399;
        return new THREE.Vector3(Math.cos(a) * s, y, Math.sin(a) * s);
      }),
    [knobs],
  );
  return (
    <>
      <group ref={env}>
        <Pick id="envelope">
          <mesh scale={HIV_R}>
            <sphereGeometry args={[1, 28, 18]} />
            <meshStandardMaterial color={ENV_COLOR} transparent opacity={0.45} depthWrite={false} emissive={ENV_COLOR} emissiveIntensity={0.35} />
          </mesh>
          <mesh scale={HIV_R * 1.01} material={rim}>
            <sphereGeometry args={[1, 28, 18]} />
          </mesh>
        </Pick>
        <Pick id="gp120">
          {spots.map((n, i) => (
            <mesh key={i} position={n.clone().multiplyScalar(HIV_R * 1.18)} scale={0.24}>
              <sphereGeometry args={[1, 10, 8]} />
              <meshStandardMaterial color={GP_COLOR} emissive={GP_COLOR} emissiveIntensity={0.6} />
            </mesh>
          ))}
        </Pick>
      </group>
      <group ref={core}>
        <Pick id="capsid">
          <mesh scale={[0.55, 0.85, 0.55]} rotation={[0, 0, 0.35]}>
            <coneGeometry args={[1, 1.6, 18, 1, true]} />
            <meshStandardMaterial color={CAPSID_COLOR} emissive={CAPSID_COLOR} emissiveIntensity={0.5} side={THREE.DoubleSide} transparent opacity={0.85} />
          </mesh>
        </Pick>
        <Pick id="rna">
          {[-0.12, 0.12].map((x, i) => (
            <mesh key={i} position={[x, -0.05, 0]} rotation={[0, 0, 0.35]}>
              <capsuleGeometry args={[0.07, 0.7, 4, 8]} />
              <meshStandardMaterial color={RNA_COLOR} emissive={RNA_COLOR} emissiveIntensity={0.7} />
            </mesh>
          ))}
        </Pick>
      </group>
    </>
  );
}

/** the cell's membrane, inside and nucleus: lights that dim as the cell dies (outside React, changed each frame) */
let cellParts: { membrane: THREE.MeshStandardMaterial; inside: THREE.MeshStandardMaterial; nucleus: THREE.MeshStandardMaterial } | null = null;
function cellMats() {
  if (!cellParts)
    cellParts = {
      membrane: new THREE.MeshStandardMaterial({ color: T4_GLOW, emissive: T4_GLOW, emissiveIntensity: 0.55, roughness: 0.4 }),
      inside: new THREE.MeshStandardMaterial({ color: "#cffff0", transparent: true, opacity: 0.06, depthWrite: false }),
      nucleus: new THREE.MeshStandardMaterial({ color: "#3a8f9e", transparent: true, opacity: 0.22, depthWrite: false, emissive: "#3a8f9e", emissiveIntensity: 0.3 }),
    };
  return cellParts;
}
const DEAD = new THREE.Color("#5a5560");
const ALIVE = new THREE.Color(T4_GLOW);

/** the T4 lymphocyte: a great arc of membrane with its CD4, the nucleus below */
function T4Cell() {
  useFrame(() => {
    const m = cellMats();
    const d = buddingAt(clock.get().t).die;
    m.membrane.color.copy(ALIVE).lerp(DEAD, d);
    m.membrane.emissive.copy(ALIVE).lerp(DEAD, d);
    m.membrane.emissiveIntensity = 0.55 * (1 - 0.7 * d);
    m.nucleus.opacity = 0.22 * (1 - 0.5 * d);
  });
  const cd4 = useMemo(
    () =>
      CD4_AT.map((deg) => {
        const a = (deg * Math.PI) / 180;
        const p = onMembrane(deg, new THREE.Vector3(), 0.4);
        return { p: p.toArray() as Vec3, rot: a - Math.PI / 2 };
      }),
    [],
  );
  return (
    <group>
      <Pick id="lt4" rim={0.4}>
        <mesh position={C} material={cellMats().membrane}>
          <torusGeometry args={[CELL_R, 0.5, 14, 160]} />
        </mesh>
        <mesh position={[C[0], C[1], -0.6]} material={cellMats().inside}>
          <circleGeometry args={[CELL_R, 96]} />
        </mesh>
        <mesh position={NUC} material={cellMats().nucleus}>
          <circleGeometry args={[NUC_R, 64]} />
        </mesh>
        <mesh position={NUC}>
          <torusGeometry args={[NUC_R, 0.22, 10, 96]} />
          <meshStandardMaterial color="#5ec4d4" emissive="#5ec4d4" emissiveIntensity={0.4} />
        </mesh>
      </Pick>
      <Pick id="cd4">
        {cd4.map((c, i) => (
          <group key={i} position={c.p} rotation={[0, 0, c.rot]}>
            <mesh position={[0, 0.6, 0]}>
              <cylinderGeometry args={[0.12, 0.12, 1.2, 8]} />
              <meshStandardMaterial color={CD4_COLOR} emissive={CD4_COLOR} emissiveIntensity={0.45} />
            </mesh>
            {[0, 1].map((k) => (
              <mesh key={k} position={[0, 1.35 + k * 0.6, 0]} scale={[0.26, 0.34, 0.26]}>
                <sphereGeometry args={[1, 12, 10]} />
                <meshStandardMaterial color={CD4_COLOR} emissive={CD4_COLOR} emissiveIntensity={0.5} />
              </mesh>
            ))}
          </group>
        ))}
      </Pick>
    </group>
  );
}

/** the cell's DNA (two strands, beads) and, once joined, the viral DNA in it; and before, the RNA → DNA copy */
const HOST_X = Array.from({ length: 30 }, (_, i) => -5.4 + i * 0.372);
const VIR_X = Array.from({ length: 10 }, (_, i) => -1.7 + i * 0.378);
const DA = new THREE.Vector3();
function Genes() {
  const pens = useMemo(() => ({ host: new Pen(null), viral: new Pen(null), rna: new Pen(null), rt: new Pen(null) }), []);
  useFrame(() => {
    const t = clock.get().t;
    const e = entryAt(t);
    const g = integrateAt(t);
    const b = buddingAt(t);
    const gap = 1.95 * THREE.MathUtils.smoothstep(g.join, 0, 0.6);
    const fade = 1 - 0.6 * b.die;
    // the cell's DNA: parts where the viral DNA goes in
    for (const x of HOST_X)
      for (const s of [0, 1]) {
        const xx = x + (x < 0 ? -gap : gap);
        pens.host.ball(DA.set(xx, NUC[1] + 0.45 * Math.sin(xx * 1.6 + s * Math.PI), 0.4 * Math.cos(xx * 1.6 + s * Math.PI)), 0.2 * fade, CELL_DNA);
      }
    // the RNA, freed from the capsid (inside the cell, under where it entered)
    const free = e.inside >= 1 ? g.open : 0;
    const where = new THREE.Vector3(0, 1.4, 0).lerp(new THREE.Vector3(...NUC), THREE.MathUtils.smoothstep(g.move, 0, 1));
    if (free > 0.02 && g.copy < 1)
      for (const [k, x] of VIR_X.entries()) {
        // the RNA beads still to copy (green), one strand
        if (k / VIR_X.length < g.copy) continue;
        pens.rna.ball(DA.set(where.x + x * free, where.y + 0.5 * Math.sin(x * 2) + 0.3, 0.2), 0.19, RNA_COLOR);
      }
    // the DNA made so far (two strands, orange), then carried to the nucleus and set into the gap
    const made = g.copy;
    for (const [k, x] of VIR_X.entries()) {
      if (k / VIR_X.length >= made) break;
      for (const s of [0, 1]) {
        const into = THREE.MathUtils.smoothstep(g.join, 0.3, 1);
        const y0 = where.y + 0.45 * Math.sin(x * 1.6 + s * Math.PI) - 0.6 * (1 - into);
        pens.viral.ball(DA.set(where.x + x, y0, 0.4 * Math.cos(x * 1.6 + s * Math.PI) + 0.3 * (1 - into)), 0.2 * fade, VIRAL_DNA);
      }
    }
    // the reverse transcriptase, running along as it copies
    if (g.copy > 0 && g.copy < 1) pens.rt.ball(DA.set(where.x + VIR_X[0] + (VIR_X[9] - VIR_X[0]) * g.copy, where.y - 0.1, 0.6), 0.42, RT_COLOR);
    for (const p of [pens.host, pens.viral, pens.rna, pens.rt]) p.done();
  });
  return (
    <>
      <Pick id="celldna">
        <Instances tinted kind="ball" max={HOST_X.length * 2} pen={pens.host} emissive={0.45} />
      </Pick>
      <Pick id="viraldna">
        <Instances tinted kind="ball" max={VIR_X.length * 2} pen={pens.viral} emissive={0.6} />
      </Pick>
      <Pick id="rna">
        <Instances tinted kind="ball" max={VIR_X.length} pen={pens.rna} emissive={0.6} />
      </Pick>
      <Pick id="rt">
        <Instances tinted kind="ball" max={1} pen={pens.rt} emissive={0.6} />
      </Pick>
    </>
  );
}

const TOP = new THREE.Vector3();
const HA = new THREE.Vector3();
/** the HIV that enters: down onto the CD4, its envelope merging with the membrane, its capsid in, then opening */
function Entering() {
  const g = useRef<THREE.Group>(null);
  const env = useRef<THREE.Group>(null);
  const core = useRef<THREE.Group>(null);
  useFrame(() => {
    const t = clock.get().t;
    const e = entryAt(t);
    const i = integrateAt(t);
    const o = g.current;
    if (!o) return;
    o.visible = e.come > 0.001 && i.open < 0.98;
    onMembrane(90, TOP, 0.4 + 2.1 + HIV_R);
    HA.set(0, 24, 0).lerp(TOP, e.come);
    o.position.copy(HA);
    o.rotation.z = (1 - e.come) * 1.2;
    if (env.current) {
      // flattened into the membrane
      env.current.visible = e.fuse < 0.98;
      env.current.position.y = -(HIV_R + 2.2) * e.fuse;
      env.current.scale.set(1 + 0.9 * e.fuse, Math.max(0.05, 1 - 0.95 * e.fuse), 1 + 0.9 * e.fuse);
    }
    if (core.current) {
      core.current.position.y = -(HIV_R + 2.5 + 3.4) * e.inside;
      core.current.scale.setScalar(Math.max(1e-3, 1 + 0.4 * i.open));
      core.current.visible = i.open < 0.9;
    }
  });
  return (
    <group ref={g} visible={false}>
      <SmallHiv env={env} core={core} />
    </group>
  );
}

/** the new viruses: growing out of the membrane at the bud sites, pinching off and leaving */
function Bud({ k }: { k: number }) {
  const g = useRef<THREE.Group>(null);
  const env = useRef<THREE.Group>(null);
  const core = useRef<THREE.Group>(null);
  const neck = useRef<THREE.Mesh>(null);
  const deg = BUDS[k];
  const n = useMemo(() => new THREE.Vector3(Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180), 0), [deg]);
  useFrame(() => {
    const t = clock.get().t;
    const s = buddingAt(t);
    const bud = Math.min(1, Math.max(0, s.bud * 1.25 - k * 0.12));
    const leave = Math.min(1, Math.max(0, s.leave * 1.2 - k * 0.1));
    const o = g.current;
    if (!o) return;
    o.visible = bud > 0.01;
    onMembrane(deg, HA, HIV_R * bud * 0.9 + 9 * THREE.MathUtils.smoothstep(leave, 0, 1));
    o.position.copy(HA);
    o.scale.setScalar(Math.max(1e-3, 0.3 + 0.7 * bud));
    if (neck.current) {
      neck.current.visible = bud > 0.3 && leave < 0.15;
      neck.current.position.copy(n).multiplyScalar(-HIV_R * 0.95);
    }
  });
  return (
    <group ref={g} visible={false}>
      <SmallHiv env={env} core={core} />
      <mesh ref={neck} rotation={[0, 0, (deg * Math.PI) / 180 - Math.PI / 2]} material={cellMats().membrane}>
        <cylinderGeometry args={[0.5, 0.8, 0.8, 14]} />
      </mesh>
    </group>
  );
}
/** the viral RNA copies leaving the nucleus for the bud sites, and the viral proteins gathering there */
const PA = new THREE.Vector3();
const PB = new THREE.Vector3();
function Copies() {
  const pens = useMemo(() => ({ rna: new Pen(null), prot: new Pen(null) }), []);
  useFrame(() => {
    const s = buddingAt(clock.get().t);
    if (s.rna > 0 && s.bud < 0.9)
      BUDS.forEach((deg, k) => {
        const f = Math.min(1, Math.max(0, s.rna * 1.3 - k * 0.15));
        if (f <= 0) return;
        onMembrane(deg, PB, -2.4);
        PA.set(NUC[0] + Math.cos((deg * Math.PI) / 180) * NUC_R * 0.6, NUC[1] + NUC_R * 0.7, 0).lerp(PB, f);
        for (let j = 0; j < 4; j++) pens.rna.ball(DA.copy(PA).add(new THREE.Vector3(j * 0.32 - 0.5, Math.sin(j * 1.7) * 0.2, 0.5)), 0.17, RNA_COLOR);
        // the proteins made from it, near the membrane
        if (f > 0.7)
          for (let j = 0; j < 6; j++) {
            const a = j * 1.05 + k;
            pens.prot.ball(DA.copy(PB).add(new THREE.Vector3(Math.cos(a) * 1.3, Math.sin(a) * 0.8, 0.6)), 0.24, j % 2 ? GP_COLOR : CAPSID_COLOR);
          }
      });
    pens.rna.done();
    pens.prot.done();
  });
  return (
    <>
      <Pick id="rna">
        <Instances tinted kind="ball" max={BUDS.length * 4} pen={pens.rna} emissive={0.6} />
      </Pick>
      <Pick id="capsid">
        <Instances tinted kind="ball" max={BUDS.length * 6} pen={pens.prot} emissive={0.55} />
      </Pick>
    </>
  );
}

const CY_W: Record<string, Tx> = {
  comes: { en: "HIV comes to a T4 lymphocyte", fr: "Le VIH arrive sur un lymphocyte T4", ar: "يقترب الفيروس من لمفاوية T4" },
  binds: { en: "Its gp120 binds the CD4 of the T4 lymphocyte", fr: "Sa gp120 se fixe sur le CD4 du lymphocyte T4", ar: "يرتبط gp120 بـ CD4 للمفاوية T4" },
  fuses: { en: "The envelope fuses with the membrane: the capsid enters", fr: "L'enveloppe fusionne avec la membrane : la capside entre", ar: "يندمج الغلاف مع الغشاء: تدخل القفيصة" },
  opens: { en: "The capsid opens: the viral RNA is freed", fr: "La capside s'ouvre : l'ARN viral est libéré", ar: "تنفتح القفيصة: يتحرر ARN الفيروسي" },
  copies: { en: "The reverse transcriptase copies the RNA into DNA", fr: "La transcriptase inverse copie l'ARN en ADN", ar: "ينسخ إنزيم النسخ العكسي ARN إلى ADN" },
  moves: { en: "The viral DNA enters the nucleus", fr: "L'ADN viral entre dans le noyau", ar: "يدخل ADN الفيروسي النواة" },
  joins: { en: "It joins the cell's DNA: a provirus", fr: "Il s'intègre à l'ADN de la cellule : un provirus", ar: "يندمج في ADN الخلية: فيروس مدمج" },
  makes: { en: "The cell copies the viral genes: viral RNA and proteins", fr: "La cellule exprime les gènes viraux : ARN et protéines virales", ar: "تعبر الخلية عن المورثات الفيروسية: ARN وبروتينات فيروسية" },
  buds: { en: "New viruses bud from the membrane", fr: "De nouveaux virus bourgeonnent à la membrane", ar: "تتبرعم فيروسات جديدة من الغشاء" },
  leave: { en: "They leave to infect other T4 lymphocytes", fr: "Ils partent infecter d'autres lymphocytes T4", ar: "تنطلق لتصيب لمفاويات T4 أخرى" },
  dies: { en: "The T4 lymphocyte dies: the T4 cells fall in number", fr: "Le lymphocyte T4 meurt : le nombre de LT4 diminue", ar: "تموت اللمفاوية T4: يتناقص عدد اللمفاويات T4" },
};
const CY_ORDER = ["comes", "binds", "fuses", "opens", "copies", "moves", "joins", "makes", "buds", "leave", "dies"] as const;
const cySnap = () => {
  const t = clock.get().t;
  const b = buddingAt(t);
  if (b.die > 0.1) return 10;
  if (b.leave > 0.05) return 9;
  if (b.bud > 0.05) return 8;
  if (b.rna > 0.02) return 7;
  const g = integrateAt(t);
  if (g.join > 0.05) return 6;
  if (g.move > 0.05) return 5;
  if (g.copy > 0.02) return 4;
  if (g.open > 0.02) return 3;
  const e = entryAt(t);
  if (e.fuse > 0.05) return 2;
  if (e.flash > 0.2) return 1;
  return 0;
};
const CY_COLOR = (i: number) => (i === 10 ? "#ff6b62" : i === 1 ? GP_COLOR : i === 4 || i === 6 ? VIRAL_DNA : "#e5e5ea");

/** black from transparent (top) to opaque (bottom): the cell's lower part fades out above the time line */
let fadeMat: THREE.MeshBasicMaterial | null = null;
function bottomFade() {
  if (fadeMat) return fadeMat;
  const cv = document.createElement("canvas");
  cv.width = 4;
  cv.height = 128;
  const g = cv.getContext("2d")!;
  const grad = g.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, "rgba(0,0,0,0)");
  grad.addColorStop(0.13, "rgba(0,0,0,0.55)");
  grad.addColorStop(0.27, "rgba(0,0,0,1)");
  grad.addColorStop(1, "rgba(0,0,0,1)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 4, 128);
  const tex = new THREE.CanvasTexture(cv);
  fadeMat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false, toneMapped: false });
  return fadeMat;
}

export function CycleScene() {
  const lang = useLang();
  const stage = useSyncExternalStore(clock.subscribe, cySnap, () => 10);
  const flash = useRef<THREE.Sprite>(null);
  const halo = useMemo(() => new THREE.SpriteMaterial({ map: dotTexture(), color: "#ff9f0a", transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), []);
  useFrame(() => {
    const f = entryAt(clock.get().t).flash;
    if (flash.current) {
      flash.current.visible = f > 0.01;
      flash.current.scale.setScalar(2 + 5 * f);
    }
  });
  return (
    <group>
      <T4Cell />
      <Genes />
      <Pick id="hiv">
        <Entering />
        {BUDS.map((_, k) => (
          <Bud key={k} k={k} />
        ))}
      </Pick>
      <Copies />
      <sprite ref={flash} position={[0, CELL_R + C[1] + 2.4, 1]} material={halo} visible={false} />
      <mesh position={[0, -26, 2.5]} material={bottomFade()} renderOrder={5}>
        <planeGeometry args={[90, 28]} />
      </mesh>
      <Word at={[0, -18.6, 2]} text={tx(CY_W[CY_ORDER[stage]], lang)} color={CY_COLOR(stage)} h={1.3} />
      <Label id="lt4" at={[-13, -4, 0]} />
      <Label id="cd4" at={CD4_LABEL} />
      {stage >= 6 && <Label id="viraldna" at={[0, NUC[1] + 2, 1]} />}
      {stage >= 3 && stage < 6 && <Label id="rt" at={[1.4, 1.9, 1]} />}
      <Label id="celldna" at={[-4.4, NUC[1] - 2.4, 1]} />
    </group>
  );
}
