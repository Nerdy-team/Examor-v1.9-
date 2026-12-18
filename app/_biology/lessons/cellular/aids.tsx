"use client";
// The cell-mediated response — from HIV infection to AIDS: a graph over ten years (the course's figure). The T4
// lymphocytes (cells per mm³), the viral load and the anti-HIV antibodies (relative), drawn as time goes: the primary
// infection (weeks), the years without signs, then AIDS below 200 T4 per mm³ with the opportunistic diseases. Then why
// immunity collapses: without T4, no interleukins, so neither cytotoxic T cells nor plasma cells.

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, useSyncExternalStore } from "react";
import * as THREE from "three";
import { clock } from "../../core/clock";
import type { Tx, Vec3 } from "../../core/lesson";
import { tx, useLang } from "../../i18n";
import { textMaterial } from "../../view3d/inst";
import { Label } from "../../view3d/Label";
import { dotTexture } from "../../view3d/materials";
import { Pick } from "../../view3d/Pick";
import { Lymphocyte } from "../immunity/cells";
import { IL_COLOR, T4_GLOW } from "./cooperation";
import { PEPTIDE_COLOR, Virus } from "./recognition";
import { AXIS_PRIMO, collapseAt, diseasesAt, drawnAt, stepU } from "./timing";

function Word({ at, text, color, h }: { at: Vec3; text: string; color: string; h: number }) {
  const m = useMemo(() => textMaterial(text, color, 56), [text, color]);
  return <sprite position={at} material={m} scale={[h * (m.userData.aspect as number), h, 1]} renderOrder={6} />;
}

// ── the three curves (time τ in years) ──
export const T4_CURVE = "#c9a8ff";
export const VIRUS_CURVE = "#ff5a4a";
export const AB_CURVE = "#64d2ff";
const smooth = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
/** a smooth line through key points [τ, value] */
function through(keys: [number, number][], tau: number): number {
  if (tau <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++)
    if (tau <= keys[i][0]) {
      const [a, va] = keys[i - 1];
      const [b, vb] = keys[i];
      return va + (vb - va) * smooth((tau - a) / (b - a));
    }
  return keys[keys.length - 1][1];
}
const T4_KEYS: [number, number][] = [
  [0, 1000],
  [0.11, 600],
  [0.3, 820],
  [1, 790],
  [3, 660],
  [5, 520],
  [7, 330],
  [8, 200],
  [9, 110],
  [10, 50],
];
const VL_KEYS: [number, number][] = [
  [0, 0],
  [0.03, 0.05],
  [0.1, 0.92],
  [0.3, 0.14],
  [2, 0.16],
  [5, 0.22],
  [7, 0.32],
  [8.5, 0.62],
  [10, 1],
];
const AB_KEYS: [number, number][] = [
  [0, 0],
  [0.07, 0],
  [0.22, 0.66],
  [0.3, 0.72],
  [7.5, 0.74],
  [9, 0.58],
  [10, 0.38],
];
/** T4 lymphocytes in the blood (cells per mm³) at τ years */
export const t4At = (tau: number) => through(T4_KEYS, tau);
/** the viral load, relative (0 … 1) */
export const viralAt = (tau: number) => through(VL_KEYS, tau);
/** the anti-HIV antibodies, relative (0 … 1) */
export const antibodiesAt = (tau: number) => through(AB_KEYS, tau);
/** the time axis: the first 0.3 years (weeks) on its first 18 %, then up to 10 years */
export const tauAt = (f: number) => (f <= AXIS_PRIMO ? (f / AXIS_PRIMO) * 0.3 : 0.3 + ((f - AXIS_PRIMO) / (1 - AXIS_PRIMO)) * 9.7);
export const axisAt = (tau: number) => (tau <= 0.3 ? (tau / 0.3) * AXIS_PRIMO : AXIS_PRIMO + ((tau - 0.3) / 9.7) * (1 - AXIS_PRIMO));

const GX0 = -24;
const GX1 = 20;
const GY0 = -8.5;
const GY1 = 8.5;
const T4_MAX = 1200;
const gx = (f: number) => GX0 + (GX1 - GX0) * f;
const gyT4 = (n: number) => GY0 + ((GY1 - GY0) * n) / T4_MAX;
const gyRel = (k: number) => GY0 + (GY1 - GY0) * k * 0.9;

const N_PTS = 400;
type Kind = "t4" | "vl" | "ab";
const curveY = (k: Kind, f: number) => {
  const tau = tauAt(f);
  return k === "t4" ? gyT4(t4At(tau)) : gyRel(k === "vl" ? viralAt(tau) : antibodiesAt(tau));
};
/** a curve sampled evenly along the time axis (not along its length): the share drawn is the share of time, so the
 * tube's draw range and the dot at its tip stay together, even on the steep early peak */
class TimeCurve extends THREE.Curve<THREE.Vector3> {
  kind: Kind;
  constructor(kind: Kind) {
    super();
    this.kind = kind;
  }
  getPoint(f: number, out = new THREE.Vector3()) {
    return out.set(gx(f), curveY(this.kind, f), this.kind === "t4" ? 0.2 : 0);
  }
  getUtoTmapping(u: number) {
    return u;
  }
}
const curves: Partial<Record<Kind, THREE.TubeGeometry>> = {};
function curveGeometry(k: Kind) {
  if (!curves[k]) curves[k] = new THREE.TubeGeometry(new TimeCurve(k), N_PTS * 3, k === "t4" ? 0.2 : 0.16, 8, false);
  return curves[k]!;
}
let mats: Record<Kind, THREE.MeshStandardMaterial> | null = null;
function curveMats() {
  if (!mats) {
    const m = (c: string) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.65, roughness: 0.4 });
    mats = { t4: m(T4_CURVE), vl: m(VIRUS_CURVE), ab: m(AB_CURVE) };
  }
  return mats;
}

function Axes() {
  const lines = useMemo(() => {
    const seg: THREE.Vector3[] = [new THREE.Vector3(GX0, GY0, 0), new THREE.Vector3(GX1 + 1, GY0, 0), new THREE.Vector3(GX0, GY0, 0), new THREE.Vector3(GX0, GY1 + 1, 0), new THREE.Vector3(GX1, GY0, 0), new THREE.Vector3(GX1, GY1 + 1, 0)];
    const grid: THREE.Vector3[] = [];
    for (const n of [200, 400, 600, 800, 1000]) {
      seg.push(new THREE.Vector3(GX0, gyT4(n), 0), new THREE.Vector3(GX0 - 0.5, gyT4(n), 0));
      grid.push(new THREE.Vector3(GX0, gyT4(n), -0.2), new THREE.Vector3(GX1, gyT4(n), -0.2));
    }
    for (const tau of [6 / 52, 12 / 52, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) seg.push(new THREE.Vector3(gx(axisAt(tau)), GY0, 0), new THREE.Vector3(gx(axisAt(tau)), GY0 - 0.5, 0));
    // the break where weeks give way to years
    const bx = gx(AXIS_PRIMO);
    for (const d of [-0.35, 0.35]) seg.push(new THREE.Vector3(bx + d - 0.3, GY0 - 0.5, 0.1), new THREE.Vector3(bx + d + 0.3, GY0 + 0.5, 0.1));
    return { axes: new THREE.BufferGeometry().setFromPoints(seg), grid: new THREE.BufferGeometry().setFromPoints(grid) };
  }, []);
  return (
    <>
      <lineSegments geometry={lines.grid}>
        <lineBasicMaterial color="#2c2c34" />
      </lineSegments>
      <lineSegments geometry={lines.axes}>
        <lineBasicMaterial color="#aeaeb2" />
      </lineSegments>
    </>
  );
}

/** the AIDS threshold: a dashed red line at 200 T4 per mm³ */
function Threshold() {
  const geo = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    for (let x = GX0; x < GX1; x += 1.2) pts.push(new THREE.Vector3(x, gyT4(200), 0.1), new THREE.Vector3(Math.min(GX1, x + 0.7), gyT4(200), 0.1));
    return new THREE.BufferGeometry().setFromPoints(pts);
  }, []);
  return (
    <lineSegments geometry={geo}>
      <lineBasicMaterial color="#ff453a" />
    </lineSegments>
  );
}

/** the three stages, as bands behind the curves (shown as the drawing reaches them) */
const BANDS: { from: number; to: number; color: string; id: "primo" | "silent" | "aids" }[] = [
  { from: 0, to: AXIS_PRIMO, color: "#ff9f0a", id: "primo" },
  { from: AXIS_PRIMO, to: axisAt(8), color: "#30d158", id: "silent" },
  { from: axisAt(8), to: 1, color: "#ff453a", id: "aids" },
];
const BAND_W: Record<string, Tx> = {
  primo: { en: "Primary infection", fr: "Primo-infection", ar: "الإصابة الأولية" },
  silent: { en: "No signs (seropositive)", fr: "Phase sans symptômes (séropositif)", ar: "مرحلة بدون أعراض (إيجابي المصل)" },
  aids: { en: "AIDS", fr: "Sida", ar: "السيدا" },
};

const W: Record<string, Tx> = {
  t4: { en: "T4 lymphocytes (per mm³)", fr: "Lymphocytes T4 (par mm³)", ar: "اللمفاويات T4 (في mm³)" },
  vl: { en: "Viral load", fr: "Charge virale", ar: "الحمولة الفيروسية" },
  ab: { en: "Anti-HIV antibodies", fr: "Anticorps anti-VIH", ar: "الأجسام المضادة لـ VIH" },
  rel: { en: "relative", fr: "relatif", ar: "نسبي" },
  weeks: { en: "weeks", fr: "semaines", ar: "أسابيع" },
  years: { en: "years", fr: "années", ar: "سنوات" },
  threshold: { en: "200: AIDS threshold", fr: "200 : seuil du sida", ar: "200: عتبة السيدا" },
  primo: { en: "The virus multiplies, the T4 dip; antibodies appear after a few weeks: seropositive", fr: "Le virus se multiplie, les LT4 baissent ; les anticorps apparaissent après quelques semaines : séropositif", ar: "يتكاثر الفيروس وتنخفض LT4؛ تظهر الأجسام المضادة بعد أسابيع: إيجابي المصل" },
  silent: { en: "For years, no signs: the virus keeps destroying T4, their number slowly falls", fr: "Pendant des années, pas de signes : le virus continue de détruire les LT4, leur nombre baisse lentement", ar: "لسنوات بدون أعراض: يواصل الفيروس تخريب LT4 فيتناقص عددها ببطء" },
  disease: { en: "Below 200 T4 per mm³: AIDS. The viral load soars; opportunistic diseases set in", fr: "Sous 200 LT4 par mm³ : le sida. La charge virale explose ; les maladies opportunistes s'installent", ar: "تحت 200 LT4 في mm³: السيدا. ترتفع الحمولة الفيروسية بشدة وتظهر الأمراض الانتهازية" },
};
/** the opportunistic diseases, shown one by one over the AIDS band */
const DISEASES: Tx[] = [
  { en: "Tuberculosis", fr: "Tuberculose", ar: "السل" },
  { en: "Pneumonia (pneumocystis)", fr: "Pneumonie (pneumocystose)", ar: "الالتهاب الرئوي (المتكيسة)" },
  { en: "Candidiasis", fr: "Candidose", ar: "داء المبيضات" },
  { en: "Kaposi's sarcoma", fr: "Sarcome de Kaposi", ar: "ساركوما كابوزي" },
];

const drawnSnap = () => Math.round(drawnAt(clock.get().t) * 200);
const diseaseSnap = () => diseasesAt(clock.get().t);
const stepSnap = () => {
  const t = clock.get().t;
  return stepU("disease", t) >= 0 ? 3 : stepU("silent", t) >= 0 ? 2 : stepU("primo", t) >= 0 ? 1 : 0;
};
const D = new THREE.Vector3();

export function AidsScene() {
  const lang = useLang();
  const drawn = useSyncExternalStore(clock.subscribe, drawnSnap, () => 200) / 200;
  const diseases = useSyncExternalStore(clock.subscribe, diseaseSnap, () => 4);
  const step = useSyncExternalStore(clock.subscribe, stepSnap, () => 3);
  const dots = useRef<THREE.Group>(null);
  useFrame(() => {
    const f = drawnAt(clock.get().t);
    for (const k of ["t4", "vl", "ab"] as Kind[]) {
      const g = curveGeometry(k);
      g.setDrawRange(0, f >= 1 ? Infinity : Math.floor((g.index!.count * f) / 6) * 6);
    }
    // a bright dot at the tip of each curve while it is drawn
    dots.current?.children.forEach((c, i) => {
      const k = (["t4", "vl", "ab"] as Kind[])[i];
      c.visible = f > 0.002 && f < 0.999;
      c.position.copy(D.set(gx(f), curveY(k, f), 0.3));
    });
  });
  const m = curveMats();
  return (
    <group>
      {BANDS.map((b) =>
        drawn > b.from + 0.004 ? (
          <group key={b.id}>
            <mesh position={[gx((b.from + Math.min(b.to, drawn)) / 2), (GY0 + GY1) / 2 + 0.5, -0.4]}>
              <planeGeometry args={[(GX1 - GX0) * (Math.min(b.to, drawn) - b.from), GY1 - GY0 + 1]} />
              <meshBasicMaterial color={b.color} transparent opacity={0.07} depthWrite={false} />
            </mesh>
            <Word at={[gx((b.from + b.to) / 2), GY1 + 2.0, 0]} text={tx(BAND_W[b.id], lang)} color={b.color} h={b.id === "primo" ? 0.72 : 0.9} />
          </group>
        ) : null,
      )}
      <Axes />
      <Threshold />
      <Pick id="t4curve">
        <mesh geometry={curveGeometry("t4")} material={m.t4} />
      </Pick>
      <Pick id="viralload">
        <mesh geometry={curveGeometry("vl")} material={m.vl} />
      </Pick>
      <Pick id="hivantibodies">
        <mesh geometry={curveGeometry("ab")} material={m.ab} />
      </Pick>
      <group ref={dots}>
        {[T4_CURVE, VIRUS_CURVE, AB_CURVE].map((c) => (
          <mesh key={c} scale={0.42}>
            <sphereGeometry args={[1, 14, 10]} />
            <meshStandardMaterial color="#ffffff" emissive={c} emissiveIntensity={1} />
          </mesh>
        ))}
      </group>
      {/* the axes' numbers and names */}
      {[200, 500, 1000].map((n) => (
        <Word key={n} at={[GX0 - 1.8, gyT4(n), 0]} text={String(n)} color={n === 200 ? "#ff6b62" : "#8e8e93"} h={0.7} />
      ))}
      {[6, 12].map((w) => (
        <Word key={w} at={[gx(axisAt(w / 52)), GY0 - 1.3, 0]} text={String(w)} color="#8e8e93" h={0.65} />
      ))}
      {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((y) => (
        <Word key={y} at={[gx(axisAt(y)), GY0 - 1.3, 0]} text={String(y)} color="#8e8e93" h={0.7} />
      ))}
      <Word at={[gx(AXIS_PRIMO / 2), GY0 - 2.6, 0]} text={tx(W.weeks, lang)} color="#aeaeb2" h={0.7} />
      <Word at={[gx(0.62), GY0 - 2.6, 0]} text={tx(W.years, lang)} color="#aeaeb2" h={0.75} />
      <Word at={[GX0 + 3.6, GY1 + 3.6, 0]} text={tx(W.t4, lang)} color={T4_CURVE} h={0.8} />
      <Word at={[GX1 - 2.6, GY1 + 3.6, 0]} text={`${tx(W.vl, lang)} · ${tx(W.ab, lang)} (${tx(W.rel, lang)})`} color="#d1d1d6" h={0.72} />
      <Word at={[GX1 - 3.4, gyT4(200) + 0.7, 0.2]} text={tx(W.threshold, lang)} color="#ff6b62" h={0.62} />
      {/* each curve named once drawn */}
      {drawn > 0.1 && <Word at={[gx(0.09), gyRel(0.92) + 1.0, 0.3]} text={tx(W.vl, lang)} color={VIRUS_CURVE} h={0.68} />}
      {drawn > 0.3 && <Word at={[gx(0.4), gyRel(0.74) + 0.9, 0.3]} text={tx(W.ab, lang)} color={AB_CURVE} h={0.72} />}
      {drawn > 0.3 && <Word at={[gx(0.36), gyT4(t4At(tauAt(0.36))) - 1.1, 0.3]} text={tx(W.t4, lang)} color={T4_CURVE} h={0.72} />}
      {DISEASES.slice(0, diseases).map((d, i) => (
        <Word key={i} at={[gx(0.7), GY1 - 1.9 - i * 0.95, 0.4]} text={`• ${tx(d, lang)}`} color="#ff9f8a" h={0.66} />
      ))}
      {step > 0 && <Word at={[gx(0.5) - 2, GY0 - 4.4, 0]} text={tx(step === 3 ? W.disease : step === 2 ? W.silent : W.primo, lang)} color={step === 3 ? "#ff6b62" : "#ffd60a"} h={0.85} />}
      {diseases > 0 && <Label id="opportunistic" at={[gx(0.7), GY1 - 0.7, 0.4]} />}
    </group>
  );
}

// ── why immunity collapses (µm): HIV destroys the T4, no interleukins reach the T8 and B ──
const C4: Vec3 = [-13, 0, 0];
const C8: Vec3 = [11, 6.5, 0];
const CB: Vec3 = [11, -6.5, 0];
const VIR = Array.from({ length: 7 }, (_, i) => ({ a: (i / 7) * Math.PI * 2, r: 6.6 + (i % 3) * 0.8, z: ((i % 2) - 0.5) * 3 }));
/** interleukins on their way to the T8 and the B, fewer and fewer, stopping short */
const ILS = Array.from({ length: 16 }, (_, i) => ({ to: i % 2 ? C8 : CB, ph: i / 16, k: i }));
const CA = new THREE.Vector3();
const CBV = new THREE.Vector3();

function Collapse() {
  const veil = useRef<THREE.Mesh>(null);
  const cross = useRef<THREE.Group>(null);
  const vir = useRef<THREE.Group>(null);
  const ils = useRef<THREE.Group>(null);
  const dim = useRef<THREE.Group>(null);
  useFrame(() => {
    const t = clock.get().t;
    const s = collapseAt(t);
    if (veil.current) {
      veil.current.visible = s.fade > 0.01;
      (veil.current.material as THREE.MeshBasicMaterial).opacity = 0.62 * s.fade;
    }
    if (cross.current) cross.current.visible = s.fade > 0.85;
    // the viruses round the T4, leaving it as it dies
    vir.current?.children.forEach((c, i) => {
      const v = VIR[i];
      const a = v.a + t * 0.25;
      c.position.set(C4[0] + Math.cos(a) * (v.r + 4 * s.fade), C4[1] + Math.sin(a) * (v.r + 4 * s.fade), v.z);
      c.rotation.set(t * 0.5 + i, t * 0.4, 0);
    });
    // fewer interleukins, then none; those left stop halfway
    const left = 1 - s.fail;
    ils.current?.children.forEach((c, i) => {
      const p = ILS[i];
      const f = (t * 0.3 + p.ph) % 1;
      const reach = 0.45 + 0.55 * left;
      CA.set(C4[0] + 4.8, C4[1], 0);
      CBV.set(...p.to);
      c.position.lerpVectors(CA, CBV, f * reach);
      c.visible = i / ILS.length < left * 0.98 + 0.02 && left > 0.02;
      c.scale.setScalar(0.32 * (f > 0.85 ? (1 - f) / 0.15 : 1) * (0.4 + 0.6 * left));
    });
    if (dim.current) dim.current.visible = s.idle > 0.05;
  });
  const veilMat = useMemo(() => new THREE.MeshBasicMaterial({ color: "#000000", transparent: true, opacity: 0, depthWrite: false }), []);
  return (
    <group>
      <Lymphocyte kind="T" at={C4} r={4.6} seed={4} pick="lt4" receptorPick="tcr" receptorK={1.6} glow={T4_GLOW} />
      <mesh ref={veil} position={C4} material={veilMat} visible={false} renderOrder={4}>
        <sphereGeometry args={[5.3, 28, 18]} />
      </mesh>
      <group ref={cross} position={[C4[0], C4[1], 6]} visible={false}>
        {[1, -1].map((s) => (
          <mesh key={s} rotation={[0, 0, s * 0.785]}>
            <capsuleGeometry args={[0.4, 8, 6, 10]} />
            <meshStandardMaterial color="#ff453a" emissive="#ff453a" emissiveIntensity={0.7} />
          </mesh>
        ))}
      </group>
      <Pick id="hiv">
        <group ref={vir}>
          {VIR.map((_, i) => (
            <group key={i} scale={0.75}>
              <Virus r={1} />
            </group>
          ))}
        </group>
      </Pick>
      <Pick id="interleukin">
        <group ref={ils}>
          {ILS.map((_, i) => (
            <mesh key={i}>
              <icosahedronGeometry args={[1, 2]} />
              <meshStandardMaterial color={IL_COLOR} emissive={IL_COLOR} emissiveIntensity={0.9} />
            </mesh>
          ))}
        </group>
      </Pick>
      <Lymphocyte kind="T" at={C8} r={3.4} seed={8} pick="lt8" receptorPick="tcr" receptorK={1.6} />
      <Lymphocyte kind="B" at={CB} r={3.4} seed={2} pick="lb" receptorPick="bcr" receptorK={1.8} tip={PEPTIDE_COLOR} />
      <group ref={dim} visible={false}>
        <sprite position={[C8[0], C8[1], -1]} scale={14} material={greyHalo()} />
        <sprite position={[CB[0], CB[1], -1]} scale={14} material={greyHalo()} />
      </group>
    </group>
  );
}
let grey: THREE.SpriteMaterial | null = null;
function greyHalo() {
  if (!grey) grey = new THREE.SpriteMaterial({ map: dotTexture(), color: "#3a3a40", transparent: true, depthWrite: false, opacity: 0.8 });
  return grey;
}

const CO_W: Record<string, Tx> = {
  kills: { en: "HIV destroys the T4 lymphocytes", fr: "Le VIH détruit les lymphocytes T4", ar: "يخرب الفيروس اللمفاويات T4" },
  noil: { en: "Without T4, no interleukins", fr: "Sans LT4, pas d'interleukines", ar: "بدون LT4 لا أنترلوكينات" },
  idle: { en: "The T8 and B lymphocytes are no longer activated", fr: "Les lymphocytes T8 et B ne sont plus activés", ar: "لم تعد اللمفاويات T8 و B تنشط" },
  end: { en: "Neither the cell-mediated nor the humoral response works: the body can no longer defend itself", fr: "Ni la réponse à médiation cellulaire ni la réponse humorale ne fonctionnent : l'organisme ne peut plus se défendre", ar: "لا تعمل الاستجابة الخلوية ولا الخلطية: لم تعد العضوية قادرة على الدفاع عن نفسها" },
  noltc: { en: "no cytotoxic T cells", fr: "pas de LTc", ar: "لا لمفاويات LTc" },
  noplasma: { en: "no plasma cells, no antibodies", fr: "pas de plasmocytes, pas d'anticorps", ar: "لا خلايا بلازمية ولا أجسام مضادة" },
};
const coSnap = () => {
  const s = collapseAt(clock.get().t);
  return s.idle > 0.95 ? 3 : s.idle > 0.1 ? 2 : s.fail > 0.2 ? 1 : 0;
};

export function CollapseScene() {
  const lang = useLang();
  const stage = useSyncExternalStore(clock.subscribe, coSnap, () => 3);
  const word = [CO_W.kills, CO_W.noil, CO_W.idle, CO_W.end][stage];
  return (
    <group>
      <Collapse />
      <Word at={[-1, -12.6, 2]} text={tx(word, lang)} color={stage === 3 ? "#ff6b62" : stage === 1 ? IL_COLOR : "#e5e5ea"} h={1.05} />
      {stage >= 2 && <Word at={[C8[0] + 9, C8[1], 1]} text={`✕ ${tx(CO_W.noltc, lang)}`} color="#ff6b62" h={0.85} />}
      {stage >= 2 && <Word at={[CB[0] + 10.5, CB[1], 1]} text={`✕ ${tx(CO_W.noplasma, lang)}`} color="#ff6b62" h={0.85} />}
      <Label id="lt4" at={[C4[0], C4[1] + 6.4, 0]} />
      <Label id="lt8" at={[C8[0], C8[1] + 4.6, 0]} />
      <Label id="lb" at={[CB[0], CB[1] - 4.8, 0]} />
    </group>
  );
}
