import type { Phase, Step, Tx, Vec3 } from "../../core/lesson";
import { clamp, lerp, ramp, seg, smooth } from "../../core/math";

// The humoral response (3AS, the defence of the self, lesson 2): the lesson's time line (seconds at ×1), built from each
// phase's length. First, the serum-transfer experiment with tetanus toxin: four mice on a bench. 1: the toxin, it dies;
// 2: anatoxin (the toxin made harmless), then the toxin 15 days later, it survives; 3: the serum of mouse 2, then the
// toxin, it survives; 4: the serum of mouse 2, then diphtheria toxin, it dies. The protection is carried by the serum
// and is specific.

interface Spec {
  id: string;
  dur: number;
  name: Tx;
  short: Tx;
  steps?: { id: string; dur: number; name: Tx }[];
}

const SPEC: Spec[] = [
  {
    id: "transfer",
    dur: 64,
    name: { en: "Immunity is carried by the serum", fr: "L'immunité est transmise par le sérum", ar: "المناعة تنتقل بواسطة المصل" },
    short: { en: "Serum", fr: "Sérum", ar: "المصل" },
    steps: [
      { id: "toxin", dur: 12, name: { en: "Mouse 1: tetanus toxin", fr: "Souris 1 : toxine tétanique", ar: "الفأر 1: الذيفان الكزازي" } },
      { id: "anatoxin", dur: 17, name: { en: "Mouse 2: anatoxin, then the toxin 15 days later", fr: "Souris 2 : anatoxine, puis la toxine 15 jours après", ar: "الفأر 2: ذيفان معدّل، ثم الذيفان بعد 15 يوما" } },
      { id: "serum", dur: 20, name: { en: "Mouse 3: the serum of mouse 2, then the toxin", fr: "Souris 3 : le sérum de la souris 2, puis la toxine", ar: "الفأر 3: مصل الفأر 2، ثم الذيفان" } },
      { id: "specific", dur: 15, name: { en: "Mouse 4: the serum of mouse 2, then diphtheria toxin", fr: "Souris 4 : le sérum de la souris 2, puis la toxine diphtérique", ar: "الفأر 4: مصل الفأر 2، ثم الذيفان الخناقي" } },
    ],
  },
  {
    id: "ouchterlony",
    dur: 32,
    name: { en: "The Ouchterlony test: antibodies meet their antigens", fr: "Le test d'Ouchterlony : les anticorps rencontrent leurs antigènes", ar: "اختبار أوشترلوني: الأجسام المضادة تلتقي بمولدات ضدها" },
    short: { en: "Ouchterlony", fr: "Ouchterlony", ar: "أوشترلوني" },
    steps: [
      { id: "fill", dur: 7, name: { en: "The serum in the centre, antigens round it", fr: "Le sérum au centre, les antigènes autour", ar: "المصل في المركز ومولدات الضد حوله" } },
      { id: "diffuse", dur: 8, name: { en: "They spread through the agar", fr: "Ils diffusent dans la gélose", ar: "تنتشر في الهلام" } },
      { id: "arcs", dur: 9, name: { en: "Where an antibody meets its antigen: a white arc", fr: "Où un anticorps rencontre son antigène : un arc blanc", ar: "حيث يلتقي جسم مضاد بمولد ضده: قوس أبيض" } },
      { id: "read", dur: 8, name: { en: "Reading the arcs: identity, partial, none", fr: "Lire les arcs : identité, partielle, aucune", ar: "قراءة الأقواس: تطابق، تطابق جزئي، عدم تطابق" } },
    ],
  },
  {
    id: "complex",
    dur: 35,
    name: { en: "Antibodies neutralise the antigen: the immune complex", fr: "Les anticorps neutralisent l'antigène : le complexe immun", ar: "الأجسام المضادة تبطل مفعول مولد الضد: المعقد المناعي" },
    short: { en: "Complex", fr: "Complexe", ar: "المعقد" },
    steps: [
      { id: "antibody", dur: 13, name: { en: "An antibody: four chains, two binding sites", fr: "Un anticorps : quatre chaînes, deux sites de fixation", ar: "الجسم المضاد: أربع سلاسل وموقعا تثبيت" } },
      { id: "binding", dur: 11, name: { en: "Antibodies bind the tetanus toxin into an immune complex", fr: "Les anticorps lient la toxine tétanique en un complexe immun", ar: "ترتبط الأجسام المضادة بالذيفان الكزازي مشكلة معقدا مناعيا" } },
      { id: "engulf", dur: 11, name: { en: "A macrophage engulfs and digests the complex", fr: "Un macrophage phagocyte et digère le complexe", ar: "بلعمية كبيرة تبتلع المعقد وتهضمه" } },
    ],
  },
  {
    id: "bcells",
    dur: 46,
    name: { en: "From one B cell: plasma cells and memory", fr: "D'un lymphocyte B : des plasmocytes et la mémoire", ar: "من لمفاوية B واحدة: خلايا بلازمية وذاكرة" },
    short: { en: "B cells", fr: "LB", ar: "اللمفاويات B" },
    steps: [
      { id: "selection", dur: 12, name: { en: "The antigen selects the B cell whose receptors fit it", fr: "L'antigène sélectionne le lymphocyte B dont les récepteurs lui correspondent", ar: "مولد الضد ينتقي اللمفاوية B التي توافقه مستقبلاتها" } },
      { id: "clone", dur: 10, name: { en: "It multiplies: a clone of identical B cells", fr: "Il se multiplie : un clone de lymphocytes B identiques", ar: "تتكاثر: لمة من لمفاويات B متماثلة" } },
      { id: "plasma", dur: 11, name: { en: "Plasma cells make the antibodies; memory cells remain", fr: "Les plasmocytes produisent les anticorps ; des cellules mémoire restent", ar: "الخلايا البلازمية تنتج الأجسام المضادة وتبقى خلايا الذاكرة" } },
      { id: "curves", dur: 13, name: { en: "A second contact: a faster, stronger response", fr: "Un second contact : une réponse plus rapide et plus forte", ar: "تماس ثان: استجابة أسرع وأقوى" } },
    ],
  },
];

export const PHASES: Phase[] = (() => {
  let t = 0;
  return SPEC.map((p) => {
    const start = t;
    let s = start;
    const steps: Step[] | undefined = p.steps?.map((st) => {
      const step = { id: st.id, start: s, end: s + st.dur, name: st.name };
      s += st.dur;
      return step;
    });
    t += p.dur;
    return { id: p.id, start, end: t, name: p.name, short: p.short, ...(steps ? { steps } : {}) };
  });
})();
export const DURATION = PHASES[PHASES.length - 1].end;

export function span(id: string): { start: number; end: number } {
  for (const p of PHASES) {
    if (p.id === id) return p;
    const st = p.steps?.find((s) => s.id === id);
    if (st) return st;
  }
  throw new Error(`no phase or step ${id}`);
}
export const during = (id: string, t: number) => t >= span(id).start && t < span(id).end;

export const PHASE_LEVEL: Record<string, string> = { transfer: "lab", ouchterlony: "plate", complex: "antibody", antibody: "antibody", binding: "complex", engulf: "complexcell", bcells: "lymphnode", selection: "lymphnode", clone: "lymphnode", plasma: "plasmacell", curves: "response" };

// ── the bench ──
export const MOUSE_K = 0.8;
export const MICE: Vec3[] = [-10.5, -3.5, 3.5, 10.5].map((x): Vec3 => [x, 0, 0]);
export const BENCH_Y = -0.9;
export type Vial = "toxin" | "anatoxin" | "diphtheria";
export const VIALS: Record<Vial, Vec3> = { toxin: [-3.4, BENCH_Y, 6.3], anatoxin: [-2.0, BENCH_Y, 6.3], diphtheria: [-0.6, BENCH_Y, 6.3] };
export const VIAL_H = 1.5;
export const TUBE_HOME: Vec3 = [1.3, BENCH_Y, 6.3];
export const CENTRIFUGE: Vec3 = [4.0, BENCH_Y, 6.0];
export const LIQUID: Record<Vial | "blood" | "serum", string> = { toxin: "#d63a6e", anatoxin: "#ffb340", diphtheria: "#46c46e", blood: "#a3121e", serum: "#f2d264" };

/** where the needle goes into a mouse (its flank, the side facing us) and the way the syringe stands there */
export const SHOT: Vec3 = [-0.48, 0.78, 0.8];
export const SHOT_DIR: Vec3 = [0.22, 0.72, 0.66];
const norm = (v: Vec3): Vec3 => {
  const l = Math.hypot(...v);
  return [v[0] / l, v[1] / l, v[2] / l];
};
const UP: Vec3 = [0, 1, 0];

type Target = Vial | "tube" | 0 | 1 | 2 | 3;
/** where a target is: the needle's tip in it (depth 1) or just above (depth 0); the syringe's axis (tip → plunger) */
export function targetPose(tg: Target, depth: number): { tip: Vec3; dir: Vec3 } {
  if (typeof tg === "number") {
    const m = MICE[tg];
    const d = norm(SHOT_DIR);
    const lift = 1.4 * (1 - depth);
    return { tip: [m[0] + SHOT[0] + d[0] * lift, m[1] + SHOT[1] + d[1] * lift, m[2] + SHOT[2] + d[2] * lift], dir: d };
  }
  const b = tg === "tube" ? TUBE_HOME : VIALS[tg];
  const top = b[1] + VIAL_H + 0.35;
  return { tip: [b[0], lerp(top + 1.2, b[1] + 0.35, depth), b[2]], dir: UP };
}

/** a key moment of the syringe: at a target (depth 0 above, 1 in), how full, with what, shown */
interface Key {
  t: number;
  at: Target;
  depth: number;
  fill: number;
  liquid: keyof typeof LIQUID;
  on: number;
}
/** take a liquid from `from`, give it to a mouse; from t0 (seconds into the step), 3.6 s */
function shot(t0: number, from: Target, liquid: keyof typeof LIQUID, mouse: 0 | 1 | 2 | 3): Key[] {
  return [
    { t: t0, at: from, depth: 0, fill: 0, liquid, on: 0 },
    { t: t0 + 0.3, at: from, depth: 0, fill: 0, liquid, on: 1 },
    { t: t0 + 0.6, at: from, depth: 1, fill: 0, liquid, on: 1 },
    { t: t0 + 1.2, at: from, depth: 1, fill: 1, liquid, on: 1 },
    { t: t0 + 1.5, at: from, depth: 0, fill: 1, liquid, on: 1 },
    { t: t0 + 2.4, at: mouse, depth: 0, fill: 1, liquid, on: 1 },
    { t: t0 + 2.7, at: mouse, depth: 1, fill: 1, liquid, on: 1 },
    { t: t0 + 3.3, at: mouse, depth: 1, fill: 0, liquid, on: 1 },
    { t: t0 + 3.5, at: mouse, depth: 0, fill: 0, liquid, on: 1 },
    { t: t0 + 3.6, at: mouse, depth: 0, fill: 0, liquid, on: 0 },
  ];
}
/** blood taken from mouse 2, emptied into the tube; from t0, 3.4 s */
function bleed(t0: number): Key[] {
  return [
    { t: t0, at: 1, depth: 0, fill: 0, liquid: "blood", on: 0 },
    { t: t0 + 0.3, at: 1, depth: 0, fill: 0, liquid: "blood", on: 1 },
    { t: t0 + 0.6, at: 1, depth: 1, fill: 0, liquid: "blood", on: 1 },
    { t: t0 + 1.3, at: 1, depth: 1, fill: 1, liquid: "blood", on: 1 },
    { t: t0 + 1.6, at: 1, depth: 0, fill: 1, liquid: "blood", on: 1 },
    { t: t0 + 2.4, at: "tube", depth: 0, fill: 1, liquid: "blood", on: 1 },
    { t: t0 + 2.6, at: "tube", depth: 1, fill: 1, liquid: "blood", on: 1 },
    { t: t0 + 3.1, at: "tube", depth: 1, fill: 0, liquid: "blood", on: 1 },
    { t: t0 + 3.3, at: "tube", depth: 0, fill: 0, liquid: "blood", on: 1 },
    { t: t0 + 3.4, at: "tube", depth: 0, fill: 0, liquid: "blood", on: 0 },
  ];
}

/** each step: its syringe's moments, its days (seconds into the step → day), and the end of its operations */
interface StepPlan {
  keys: Key[];
  days: [number, number][];
  mouse: 0 | 1 | 2 | 3;
}
export const PLAN: Record<string, StepPlan> = {
  toxin: { keys: shot(0.4, "toxin", "toxin", 0), days: [[4.2, 0], [10.6, 4]], mouse: 0 },
  anatoxin: {
    keys: [...shot(0.4, "anatoxin", "anatoxin", 1), ...shot(8.6, "toxin", "toxin", 1)],
    days: [[4.2, 0], [8.4, 15], [12.4, 15], [16, 20]],
    mouse: 1,
  },
  serum: {
    keys: [...bleed(0.4), ...shot(7.2, "tube", "serum", 2), ...shot(11.2, "toxin", "toxin", 2)],
    days: [[15, 0], [19.2, 5]],
    mouse: 2,
  },
  specific: { keys: [...shot(0.4, "tube", "serum", 3), ...shot(4.4, "diphtheria", "diphtheria", 3)], days: [[8.2, 0], [13.6, 5]], mouse: 3 },
};
export const STEPS = ["toxin", "anatoxin", "serum", "specific"] as const;

/** the step shown at t (before the experiment: the first; after it: the last) */
export function stepAt(t: number): (typeof STEPS)[number] {
  return STEPS.find((s) => during(s, t)) ?? (t < span("transfer").start ? "toxin" : "specific");
}

/** the syringe at t: shown (0 … 1), its tip and axis, how full, with what */
export function syringeAt(t: number): { on: number; tip: Vec3; dir: Vec3; fill: number; liquid: keyof typeof LIQUID } {
  const s = stepAt(t);
  const keys = PLAN[s].keys;
  const u = t - span(s).start;
  let i = keys.findIndex((k) => k.t > u);
  if (i === -1) i = keys.length;
  const a = keys[Math.max(0, i - 1)];
  const b = keys[Math.min(keys.length - 1, i)];
  const k = i === 0 || i === keys.length || b.t === a.t ? (i === 0 ? 0 : 1) : smooth(seg(u, a.t, b.t));
  const pa = targetPose(a.at, a.depth);
  const pb = targetPose(b.at, b.depth);
  const arc = a.at !== b.at ? Math.sin(k * Math.PI) * 2.2 : 0;
  const tip: Vec3 = [lerp(pa.tip[0], pb.tip[0], k), lerp(pa.tip[1], pb.tip[1], k) + arc, lerp(pa.tip[2], pb.tip[2], k)];
  const dir = norm([lerp(pa.dir[0], pb.dir[0], k), lerp(pa.dir[1], pb.dir[1], k), lerp(pa.dir[2], pb.dir[2], k)]);
  const on = i === 0 ? 0 : i === keys.length ? keys[keys.length - 1].on : lerp(a.on, b.on, k);
  return { on, tip, dir, fill: lerp(a.fill, b.fill, k), liquid: a.fill > 0.01 || b.fill <= 0.01 ? a.liquid : b.liquid };
}

/** the day reached in a step (its own days; before it: 0, after it: its last) */
export function dayIn(step: string, t: number): number {
  const d = PLAN[step].days;
  const u = t - span(step).start;
  if (u <= d[0][0]) return d[0][1];
  for (let i = 1; i < d.length; i++) if (u <= d[i][0]) return lerp(d[i - 1][1], d[i][1], seg(u, d[i - 1][0], d[i][0]));
  return d[d.length - 1][1];
}

/** what becomes of each mouse: 1 and 4 fall ill a day after their toxin and die on the third; 2 and 3 are fine */
export const FATE: ("dies" | "survives")[] = ["dies", "survives", "survives", "dies"];
export function mouseAt(i: number, t: number): { here: number; ill: number; dead: number } {
  const s = STEPS[i];
  const sp = span(s);
  const here = t < span("transfer").start ? 0 : ramp(t, sp.start, sp.start + 0.6);
  if (FATE[i] === "survives") return { here, ill: 0, dead: 0 };
  const day = t < sp.start ? 0 : dayIn(s, t);
  return { here, ill: ramp(day, 0.8, 2), dead: ramp(day, 2.6, 3.2) };
}
/** the verdict of a mouse is known (its word shown, its row filled) */
export function knownAt(i: number, t: number): boolean {
  const s = STEPS[i];
  if (t < span(s).start) return false;
  if (t >= span(s).end) return true;
  return FATE[i] === "dies" ? mouseAt(i, t).dead > 0.95 : dayIn(s, t) >= PLAN[s].days[PLAN[s].days.length - 1][1] - 1.5;
}

/** the serum's tube: blood in it, taken to the centrifuge, spun, back, its serum taken (serum step), the rest after */
export function tubeAt(t: number): { blood: number; away: number; spin: number; sep: number; serumLeft: number } {
  const s = span("serum");
  const u = t - s.start;
  if (t < s.start) return { blood: 0, away: 0, spin: 0, sep: 0, serumLeft: 1 };
  const blood = seg(u, 3.0, 3.5);
  const away = smooth(seg(u, 4.0, 4.6)) * (1 - smooth(seg(u, 6.4, 7.0)));
  const spin = seg(u, 4.6, 6.4);
  const sep = smooth(seg(u, 4.8, 6.2));
  // the serum taken: half for mouse 3, the rest for mouse 4
  const take3 = seg(u, 7.8, 8.4);
  const take4 = t >= span("specific").start ? seg(t - span("specific").start, 1.0, 1.6) : 0;
  return { blood, away, spin, sep, serumLeft: clamp(1 - 0.45 * take3 - 0.45 * take4) };
}

// ── the Ouchterlony plate ──
/** the plate at t: the wells filled so far (centre first, then 0 … 5, each 0 … 1), the hours of diffusion (0 … 48),
 *  how far each arc has formed (0 … 1), the relations shown */
export function plateAt(t: number): { filled: number[]; hours: number; arcs: number; read: number } {
  const f = span("fill");
  const u = t - f.start;
  const filled = [0, 1, 2, 3, 4, 5, 6].map((k) => (t < f.start ? 0 : seg(u, 0.6 + k * 0.85, 1.1 + k * 0.85)));
  const hours = 48 * seg(t, span("diffuse").start, span("arcs").end);
  return { filled, hours, arcs: ramp(hours, 18, 40), read: ramp(t, span("read").start + 0.5, span("read").start + 2) };
}
/** the micropipette: over which well (-1: the centre) and how low, shown */
export function pipetteAt(t: number): { well: number; from: number; travel: number; dip: number; on: number } {
  const f = span("fill");
  const u = t - f.start;
  const k = Math.min(6, Math.max(0, Math.floor((u - 0.35) / 0.85)));
  const local = u - 0.35 - k * 0.85;
  return { well: k - 1, from: k - 2, travel: smooth(clamp(local / 0.3)), dip: Math.sin(clamp((local - 0.25) / 0.55) * Math.PI), on: t >= f.start && u < 6.6 ? 1 : 0 };
}

// ── the antibody and the immune complex ──
/** seconds into a step: −1 before it, its length after it */
export function stepU(id: string, t: number): number {
  const s = span(id);
  return t < s.start ? -1 : t >= s.end ? s.end - s.start : t - s.start;
}
/** the antibody's parts, named one after the other */
export const AB_PARTS = ["heavy", "light", "disulfide", "variable", "constant"] as const;
export type AbPart = (typeof AB_PARTS)[number];
const AB_AT = [1.6, 3.6, 5.6, 7.6, 9.8];
/** how lit a part is (during its turn), and how many parts have been named (all, before and after the step) */
export function abPartAt(i: number, t: number): number {
  const u = stepU("antibody", t);
  if (u < 0 || u >= 13) return 0;
  return ramp(u, AB_AT[i], AB_AT[i] + 0.4) * (1 - ramp(u, AB_AT[i] + 1.7, AB_AT[i] + 2.1));
}
export function abNamed(t: number): number {
  const u = stepU("antibody", t);
  return u < 0 || u >= 13 ? AB_PARTS.length : AB_AT.filter((a) => u >= a).length;
}

/** antibody i of the complex (0 … 8): on its way (0) … bound to its two toxin molecules (1); all bound before and after */
export function bindAt(i: number, t: number): number {
  const u = stepU("binding", t);
  if (u < 0) return 1;
  return ramp(u, 1.3 + i * 0.62, 2.5 + i * 0.62);
}
/** the toxin neutralised (0 … 1), and the caption: 0 free toxin, 1 binding, 2 the complex */
export function neutralAt(t: number): number {
  const u = stepU("binding", t);
  return u < 0 ? 1 : ramp(u, 7.6, 8.8);
}
export function complexWord(t: number): number {
  const u = stepU("binding", t);
  return u < 0 ? 2 : u < 1.3 ? 0 : u < 8.6 ? 1 : 2;
}

/** clump i of immune complex (0 … 2) and the macrophage: coming, wrapped, pulled in, digested; all done after the step */
export function engulfAt(i: number, t: number): { come: number; wrap: number; take: number; digest: number } {
  const u = stepU("engulf", t);
  if (u < 0) return { come: 0, wrap: 0, take: 0, digest: 0 };
  const a = i * 1.3;
  return { come: ramp(u, 0.3 + a, 2.6 + a), wrap: ramp(u, 2.5 + a, 3.4 + a), take: ramp(u, 3.3 + a, 4.8 + a), digest: ramp(u, 5.0 + a, 7.4 + a) };
}
export const engulfDone = (t: number) => {
  const u = stepU("engulf", t);
  return u >= 9.6;
};

// ── B cells: selection, clone, plasma cells and memory, the two responses ──
/** toxin molecule i (0 … 11) on its way to the selected B cell (0 … 1); all there before the step's end and after it */
export function antigenAt(i: number, t: number): number {
  const u = stepU("selection", t);
  if (u < 0) return 0;
  return ramp(u, 0.4 + i * 0.45, 2.6 + i * 0.45);
}
/** the selected cell lit (0 … 1); after its step, lit softly */
export function selectedAt(t: number): number {
  const u = stepU("selection", t);
  if (u < 0) return 0;
  return ramp(u, 7.2, 8.4);
}
/** the clone: how many divisions done (0 … 3, continuous) */
export function divisionsAt(t: number): number {
  const u = stepU("clone", t);
  if (u < 0) return 0;
  return ramp(u, 0.6, 2.6) + ramp(u, 3.2, 5.2) + ramp(u, 5.8, 7.8);
}

/** the plasma cell: the B cell growing into it (0 … 1), and the antibodies released (seconds of release, for their stream) */
export function plasmaAt(t: number): { grow: number; release: number } {
  const u = stepU("plasma", t);
  if (u < 0) return { grow: 1, release: 0 };
  return { grow: ramp(u, 0.6, 3.2), release: Math.max(0, u - 3.4) };
}

/** the curves drawn: the share of the 60 days drawn (0 … 1); all drawn before and after the step */
export function curvesAt(t: number): number {
  const u = stepU("curves", t);
  if (u < 0) return 1;
  return ramp(u, 0.6, 10.2);
}
