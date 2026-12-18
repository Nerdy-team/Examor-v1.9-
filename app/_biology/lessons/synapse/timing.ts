import type { Phase, Step, Tx } from "../../core/lesson";
import { ramp, rng, seg } from "../../core/math";
import { apMv, span as nerveSpan } from "../nerve/timing";

// The synapse and integration (3AS, unit «دور البروتينات في الاتصال العصبي», lesson 2): the lesson's time line (seconds
// at ×1). It starts again from the stretch reflex: the arc once more, then into the spinal cord, onto the quadriceps'
// motor neuron, covered with synaptic buttons — excitatory ones (the sensory neurons') and inhibitory ones (interneurons').

interface Spec {
  id: string;
  dur: number;
  name: Tx;
  short: Tx;
  steps?: { id: string; dur: number; name: Tx }[];
}

const SPEC: Spec[] = [
  {
    id: "synapses",
    dur: 33,
    name: { en: "Synapses on the motor neuron", fr: "Les synapses sur le motoneurone", ar: "المشابك على العصبون الحركي" },
    short: { en: "Synapses", fr: "Synapses", ar: "المشابك" },
    steps: [
      { id: "recall", dur: 9, name: { en: "The stretch reflex again: the message passes from neuron to neuron in the spinal cord", fr: "Le réflexe myotatique encore : le message passe d'un neurone à l'autre dans la moelle épinière", ar: "المنعكس العضلي من جديد: تنتقل الرسالة من عصبون إلى آخر في النخاع الشوكي" } },
      { id: "motoneuron", dur: 12, name: { en: "The quadriceps' motor neuron: cell body, dendrites, axon", fr: "Le motoneurone du quadriceps : corps cellulaire, dendrites, axone", ar: "العصبون الحركي لرباعية الرؤوس: الجسم الخلوي، الزوائد الشجيرية، المحور" } },
      { id: "buttons", dur: 12, name: { en: "Thousands of synaptic buttons cover it: excitatory and inhibitory", fr: "Des milliers de boutons synaptiques le couvrent : excitateurs et inhibiteurs", ar: "تغطيه آلاف الأزرار المشبكية: منبهة ومثبطة" } },
    ],
  },
  {
    id: "excitatory",
    dur: 57,
    name: { en: "The excitatory synapse", fr: "La synapse excitatrice", ar: "المشبك المنبه" },
    short: { en: "Excitatory", fr: "Excitatrice", ar: "المنبه" },
    steps: [
      { id: "structure", dur: 11, name: { en: "A synapse cut open: the button, the cleft, the motor neuron's membrane", fr: "Une synapse en coupe : le bouton, la fente, la membrane du motoneurone", ar: "مقطع في مشبك: الزر والشق المشبكي وغشاء العصبون الحركي" } },
      { id: "calcium", dur: 11, name: { en: "The action potential reaches the button: Ca²⁺ channels open, Ca²⁺ comes in", fr: "Le potentiel d'action arrive au bouton : les canaux Ca²⁺ s'ouvrent, Ca²⁺ entre", ar: "يصل كمون العمل إلى الزر: تنفتح قنوات ⁦Ca²⁺⁩ ويدخل ⁦Ca²⁺⁩" } },
      { id: "exocytosis", dur: 12, name: { en: "Exocytosis: the vesicles release the neurotransmitter into the cleft", fr: "Exocytose : les vésicules libèrent le neurotransmetteur dans la fente", ar: "الإطراح الخلوي: تحرر الحويصلات المبلغ العصبي في الشق المشبكي" } },
      { id: "binding", dur: 12, name: { en: "The neurotransmitter opens the receptor-channels: Na⁺ comes in — an EPSP", fr: "Le neurotransmetteur ouvre les récepteurs-canaux : Na⁺ entre — un PPSE", ar: "يفتح المبلغ العصبي القنوات المستقبلة: يدخل ⁦Na⁺⁩ — كمون بعد مشبكي تنبيهي" } },
      { id: "removal", dur: 11, name: { en: "The neurotransmitter is removed: the channels close, rest returns", fr: "Le neurotransmetteur est éliminé : les canaux se ferment, le repos revient", ar: "يزال المبلغ العصبي: تنغلق القنوات وتعود الراحة" } },
    ],
  },
  {
    id: "inhibitory",
    dur: 44,
    name: { en: "The inhibitory synapse", fr: "La synapse inhibitrice", ar: "المشبك المثبط" },
    short: { en: "Inhibitory", fr: "Inhibitrice", ar: "المثبط" },
    steps: [
      { id: "inhstructure", dur: 9, name: { en: "The interneuron's synapse: GABA and Cl⁻ channels", fr: "La synapse de l'interneurone : GABA et canaux Cl⁻", ar: "مشبك العصبون الجامع: GABA وقنوات ⁦Cl⁻⁩" } },
      { id: "inhrelease", dur: 12, name: { en: "An impulse: Ca²⁺ comes in, GABA is released", fr: "Un influx : Ca²⁺ entre, le GABA est libéré", ar: "سيالة عصبية: يدخل ⁦Ca²⁺⁩ ويتحرر GABA" } },
      { id: "chloride", dur: 12, name: { en: "GABA opens the Cl⁻ channels: Cl⁻ comes in — an IPSP", fr: "Le GABA ouvre les canaux Cl⁻ : Cl⁻ entre — un PPSI", ar: "يفتح GABA قنوات ⁦Cl⁻⁩: يدخل ⁦Cl⁻⁩ — كمون بعد مشبكي تثبيطي" } },
      { id: "ipsp", dur: 11, name: { en: "EPSP and IPSP compared", fr: "PPSE et PPSI comparés", ar: "مقارنة الكمونين بعد المشبكيين التنبيهي والتثبيطي" } },
    ],
  },
  {
    id: "junction",
    dur: 46,
    name: { en: "The neuromuscular junction", fr: "La jonction neuromusculaire", ar: "الموصل العصبي العضلي" },
    short: { en: "Junction", fr: "Jonction", ar: "الموصل" },
    steps: [
      { id: "plate", dur: 9, name: { en: "The motor end plate: the motor neuron's terminal on a muscle fibre", fr: "La plaque motrice : la terminaison du motoneurone sur une fibre musculaire", ar: "اللوحة المحركة: نهاية العصبون الحركي على ليف عضلي" } },
      { id: "achrelease", dur: 12, name: { en: "An impulse: Ca²⁺ comes in, acetylcholine is released", fr: "Un influx : Ca²⁺ entre, l'acétylcholine est libérée", ar: "سيالة عصبية: يدخل ⁦Ca²⁺⁩ ويتحرر الأستيل كولين" } },
      { id: "achbinding", dur: 13, name: { en: "Acetylcholine opens the receptor-channels: an end-plate potential, then a muscle action potential", fr: "L'acétylcholine ouvre les récepteurs-canaux : un potentiel de plaque, puis un potentiel d'action musculaire", ar: "يفتح الأستيل كولين القنوات المستقبلة: كمون اللوحة المحركة ثم كمون عمل عضلي" } },
      { id: "ache", dur: 12, name: { en: "Acetylcholinesterase splits acetylcholine: choline is taken back, the fibre relaxes", fr: "L'acétylcholinestérase hydrolyse l'acétylcholine : la choline est recaptée, la fibre se relâche", ar: "يحلل إنزيم الأستيل كولين أستراز الأستيل كولين: يعاد امتصاص الكولين ويرتخي الليف" } },
    ],
  },
  {
    id: "experiments",
    dur: 96,
    name: { en: "Experiments on the junction", fr: "Expériences sur la jonction", ar: "تجارب على الموصل العصبي العضلي" },
    short: { en: "Experiments", fr: "Expériences", ar: "التجارب" },
    steps: [
      { id: "noca", dur: 20, name: { en: "No Ca²⁺ in the medium, the nerve stimulated", fr: "Pas de Ca²⁺ dans le milieu, le nerf stimulé", ar: "وسط خال من ⁦Ca²⁺⁩ مع تنبيه العصب" } },
      { id: "inject", dur: 18, name: { en: "Acetylcholine injected into the cleft, the nerve not stimulated", fr: "Acétylcholine injectée dans la fente, sans stimuler le nerf", ar: "حقن الأستيل كولين في الشق دون تنبيه العصب" } },
      { id: "immuno", dur: 14, name: { en: "Fluorescent antibodies against the ACh receptors", fr: "Anticorps fluorescents dirigés contre les récepteurs à ACh", ar: "أجسام مضادة مفلورة ضد مستقبلات الأستيل كولين" } },
      { id: "curare", dur: 20, name: { en: "Curare in the medium, the nerve stimulated", fr: "Curare dans le milieu, le nerf stimulé", ar: "إضافة الكورار إلى الوسط مع تنبيه العصب" } },
      { id: "eserine", dur: 24, name: { en: "Eserine in the medium, the nerve stimulated", fr: "Ésérine dans le milieu, le nerf stimulé", ar: "إضافة الإيزيرين إلى الوسط مع تنبيه العصب" } },
    ],
  },
  {
    id: "integration",
    dur: 61,
    name: { en: "Integration in the motor neuron", fr: "L'intégration dans le motoneurone", ar: "الإدماج في العصبون الحركي" },
    short: { en: "Integration", fr: "Intégration", ar: "الإدماج" },
    steps: [
      { id: "sumsetup", dur: 9, name: { en: "The summation bench: three fibres on one motor neuron", fr: "Le banc de sommation : trois fibres sur un motoneurone", ar: "منصة التجميع: ثلاثة ألياف على عصبون حركي واحد" } },
      { id: "single", dur: 13, name: { en: "One fibre, one shock: a postsynaptic potential below the threshold", fr: "Une fibre, un choc : un potentiel postsynaptique sous le seuil", ar: "ليف واحد وصدمة واحدة: كمون بعد مشبكي تحت العتبة" } },
      { id: "temporal", dur: 13, name: { en: "Temporal summation", fr: "Sommation temporelle", ar: "التجميع الزمني" } },
      { id: "spatial", dur: 13, name: { en: "Spatial summation", fr: "Sommation spatiale", ar: "التجميع الفضائي" } },
      { id: "inhibit", dur: 13, name: { en: "Excitation and inhibition added together", fr: "Excitation et inhibition additionnées", ar: "جمع التنبيه والتثبيط" } },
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

export const PHASE_LEVEL: Record<string, string> = {
  synapses: "leg",
  recall: "leg",
  motoneuron: "motoneuron",
  buttons: "motoneuron",
  excitatory: "synapse",
  structure: "synapse",
  calcium: "synapse",
  exocytosis: "synapse",
  binding: "synapse",
  removal: "synapse",
  inhibitory: "inhsynapse",
  inhstructure: "inhsynapse",
  inhrelease: "inhsynapse",
  chloride: "inhsynapse",
  ipsp: "inhsynapse",
  junction: "junction",
  plate: "junction",
  achrelease: "junction",
  achbinding: "junction",
  ache: "junction",
  experiments: "junction",
  noca: "junction",
  inject: "junction",
  immuno: "junction",
  curare: "junction",
  eserine: "junction",
  integration: "summation",
  sumsetup: "summation",
  single: "summation",
  temporal: "summation",
  spatial: "summation",
  inhibit: "summation",
};

/** the recall: this lesson's first seconds replay the first lesson's last run of the reflex (the arc named) */
export function recallTime(t: number): number {
  const a = nerveSpan("arc");
  const r = span("recall");
  return a.start + Math.min(a.end - a.start - 0.05, Math.max(0, t - r.start));
}

// ── the buttons: when each one gets an impulse ──

export type ButtonKind = "exc" | "inh";
/** volleys of impulses: when, which kind, and how many of that kind's buttons take part (0 … 1) */
const VOLLEYS: { at: number; kind: ButtonKind; share: number }[] = (() => {
  const m = span("motoneuron").start;
  const b = span("buttons").start;
  return [
    { at: m + 6, kind: "exc", share: 0.15 },
    { at: m + 9, kind: "inh", share: 0.2 },
    { at: b + 1.5, kind: "exc", share: 0.55 },
    { at: b + 4.5, kind: "inh", share: 0.8 },
    { at: b + 8, kind: "exc", share: 1 },
  ];
})();
/** the impulse's trip down a button's fibre, and the button's flash (s) */
export const TRIP = 0.7;
const FLASH = 0.6;
/** a button's state at t: the impulse along its fibre (0 far … 1 at the button, −1 none) and its flash (0 … 1) */
export function buttonAt(kind: ButtonKind, i: number, t: number): { imp: number; flash: number } {
  const r = rng(1000 + i * 7 + (kind === "inh" ? 3 : 0));
  const pick = r();
  const delay = r() * 0.9;
  let imp = -1;
  let flash = 0;
  for (const v of VOLLEYS) {
    if (v.kind !== kind || pick > v.share) continue;
    const t0 = v.at + delay;
    if (t >= t0 && t < t0 + TRIP) imp = (t - t0) / TRIP;
    const f = t - (t0 + TRIP);
    if (f >= 0 && f < FLASH) flash = Math.max(flash, 1 - f / FLASH);
  }
  return { imp, flash };
}
/** the motor neuron's answer: after the big excitatory volley it fires — the hillock lit, an impulse down its axon */
export const FIRE_AT = span("buttons").start + 8 + 0.9 + TRIP + 0.4;
export function fireAt(t: number): { hillock: number; down: number } {
  const hillock = ramp(t, FIRE_AT - 0.3, FIRE_AT) * (1 - ramp(t, FIRE_AT + 0.6, FIRE_AT + 1.2));
  const down = t >= FIRE_AT && t < FIRE_AT + 1.6 ? (t - FIRE_AT) / 1.6 : -1;
  return { hillock, down };
}

// ── the excitatory synapse (one impulse, slowed right down) ──

/** the action potential coming down the axon branch into the button (0 … 1, −1 none), the button's membrane lit */
export function apArriveAt(t: number): number {
  const c = span("calcium").start;
  return t >= c + 1.2 && t < c + 3.4 ? seg(t, c + 1.2, c + 3.0) : -1;
}
export const preGlowAt = (t: number) => {
  const c = span("calcium").start;
  return ramp(t, c + 2.6, c + 3.0) * (1 - ramp(t, c + 5, c + 7));
};
/** the voltage-gated Ca²⁺ channels open (0 … 1) */
export const caOpenAt = (t: number) => {
  const c = span("calcium").start;
  const e = span("exocytosis").start;
  return ramp(t, c + 3.0, c + 3.5) * (1 - ramp(t, e + 7, e + 8.5));
};
const CA_EVERY = 0.3;
const CA_TRIP = 1.5;
/** the Ca²⁺ ions passing the channels now: which channel, and how far (0 outside … 1 inside the button) */
export function caFlowsAt(t: number): { ch: number; f: number }[] {
  const t0 = span("calcium").start + 3.4;
  const t1 = span("exocytosis").start + 7;
  const out: { ch: number; f: number }[] = [];
  for (let i = 0, at = t0; at < t1; i++, at += CA_EVERY) if (t >= at && t < at + CA_TRIP) out.push({ ch: i % 2, f: (t - at) / CA_TRIP });
  return out;
}

/** the vesicles waiting at the membrane (the active zone): when each fuses with it */
export const DOCKED_N = 5;
const RELEASE = [0.6, 1.8, 0, 2.6, 1.2];
export const releaseAt = (i: number) => span("exocytosis").start + 1.4 + RELEASE[i];
/** a docked vesicle: moved onto the membrane (0 … 1) and fused (0 … 1) */
export function vesicleAt(i: number, t: number): { sink: number; open: number } {
  const r = releaseAt(i);
  return { sink: ramp(t, r - 1, r), open: ramp(t, r, r + 1.2) };
}
/** two vesicles formed again from the membrane (endocytosis) after the release: 0 … 1 (−1 not yet) */
export function endoAt(k: number, t: number): number {
  const a = span("removal").start + 2.5 + 2.6 * k;
  return t < a ? -1 : seg(t, a, a + 3);
}

/** the neurotransmitter's molecules: 6 in each docked vesicle */
export const NT_PER = 6;
export const NT_N = DOCKED_N * NT_PER;
/** the molecules that bind: two on each of the 4 receptor-channels */
export const BINDERS: [number, number][] = [
  [1, 8],
  [13, 20],
  [3, 26],
  [15, 22],
];
export const ntRelease = (m: number) => releaseAt(Math.floor(m / NT_PER)) + 0.45 + 0.09 * (m % NT_PER);
/** when a binding molecule reaches its site, and when it lets go */
export function bindOf(m: number): { k: number; at: number; off: number } | null {
  const k = BINDERS.findIndex((b) => b.includes(m));
  if (k < 0) return null;
  const second = BINDERS[k][1] === m ? 0.45 : 0;
  return { k, at: span("binding").start + 0.5 + 0.7 * k + second, off: span("removal").start + 0.4 + 0.45 * k + second * 0.5 };
}
/** what becomes of a molecule in the end: broken down by the enzyme in the cleft, or taken back into the button; and when */
export function fateOf(m: number): { by: "enzyme" | "reuptake"; at: number } {
  const b = bindOf(m);
  return { by: m % 2 ? "reuptake" : "enzyme", at: b ? b.off + 0.2 : span("removal").start + 0.9 + (m % 10) * 0.32 };
}
export const FATE_TRIP = 1.5;
/** a receptor-channel open (0 … 1): once both its molecules are bound, until they let go */
export function receptorOpenAt(k: number, t: number): number {
  const [a, b] = BINDERS[k].map((m) => bindOf(m)!);
  const on = Math.max(a.at, b.at) + 0.15;
  const off = Math.min(a.off, b.off);
  return ramp(t, on, on + 0.4) * (1 - ramp(t, off, off + 0.5));
}
/** the Na⁺ ions passing the open receptor-channels: which, and how far (0 in the cleft … 1 in the motor neuron); in an
 *  experiment at the junction (`x`) the channels open as that experiment says */
export function naFlowsAt(t: number, x: Cond | null = null): { k: number; f: number }[] {
  const out: { k: number; f: number }[] = [];
  const s = span("binding").start;
  const n = x === "eserine" ? 75 : 40;
  for (let k = 0; k < 4; k++)
    for (let i = 0; i < n; i++) {
      const at = s + 0.4 * k + 0.33 * i;
      if (t >= at && t < at + 1.4 && openX(k, at, x) > 0.6) out.push({ k, f: (t - at) / 1.4 });
    }
  return out;
}

/** the lesson's time → ms of the real event (the presynaptic action potential at 0 … 2 ms, the EPSP from 2 ms) */
const MS_KNOTS: [() => number, number][] = [
  [() => span("calcium").start + 1.5, 0],
  [() => span("calcium").start + 3.5, 1.2],
  [() => span("exocytosis").start + 1.5, 1.6],
  [() => span("binding").start + 1.0, 2.0],
  [() => span("binding").end, 5],
  [() => span("removal").end - 0.5, 15],
];
export function synMsAt(t: number): number {
  const k = MS_KNOTS.map(([f, ms]) => [f(), ms] as const);
  if (t <= k[0][0]) return 0;
  for (let i = 1; i < k.length; i++) if (t < k[i][0]) return k[i - 1][1] + ((t - k[i - 1][0]) / (k[i][0] - k[i - 1][0])) * (k[i][1] - k[i - 1][1]);
  return k[k.length - 1][1];
}
export const SYN_MS = 15;
/** the potential in the button (an action potential, as on the axon) */
export const preMv = (ms: number) => apMv(ms);
/** the motor neuron's potential under the synapse: the EPSP, from the synaptic delay on (mV) */
export const EPSP_AT = 2.0;
export const EPSP_MV = 8;
export function epspMv(ms: number): number {
  const x = ms - EPSP_AT;
  if (x <= 0) return -70;
  return -70 + EPSP_MV * (x / 2) * Math.exp(1 - x / 2);
}
/** the event of the sequence the lesson is at (−1 none yet) */
export function eventAt(t: number): number {
  if (t < span("calcium").start + 1.2) return -1;
  if (t < span("calcium").start + 3.2) return 0;
  if (t < span("exocytosis").start) return 1;
  if (t < span("binding").start) return 2;
  if (t < span("removal").start) return 3;
  return t < span("excitatory").end ? 4 : -1;
}

// ── the inhibitory synapse: the same events, played on the excitatory synapse's time line ──

/** the inhibitory phase's time → the moment of the excitatory synapse's time line it plays (its scene is the same one) */
export function inhTime(t: number): number {
  const k: [number, number][] = [
    [span("inhstructure").start, span("structure").start],
    [span("inhrelease").start, span("structure").end],
    [span("inhrelease").end, span("binding").start],
    [span("chloride").end, span("binding").end],
    [span("ipsp").end, span("removal").end - 0.05],
  ];
  if (t <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) if (t < k[i][0]) return k[i - 1][1] + ((t - k[i - 1][0]) / (k[i][0] - k[i - 1][0])) * (k[i][1] - k[i - 1][1]);
  return k[k.length - 1][1];
}
/** the IPSP under an inhibitory synapse: Cl⁻ in, the inside more negative (mV) */
export const IPSP_MV = 5;
export function ipspMv(ms: number): number {
  const x = ms - EPSP_AT;
  if (x <= 0) return -70;
  return -70 - IPSP_MV * (x / 2) * Math.exp(1 - x / 2);
}

// ── the neuromuscular junction: the same events again; the muscle fibre answers with an action potential ──

export function nmjTime(t: number): number {
  const k: [number, number][] = [
    [span("plate").start, span("structure").start],
    [span("achrelease").start, span("structure").end],
    [span("achrelease").end, span("binding").start],
    [span("achbinding").end, span("binding").end],
    [span("ache").end, span("removal").end - 0.05],
  ];
  if (t <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) if (t < k[i][0]) return k[i - 1][1] + ((t - k[i - 1][0]) / (k[i][0] - k[i - 1][0])) * (k[i][1] - k[i - 1][1]);
  return k[k.length - 1][1];
}
/** the end-plate potential: much bigger than an EPSP, it reaches the fibre's threshold (mV) */
export const EPP_MV = 20;
export function eppMv(ms: number): number {
  const x = ms - EPSP_AT;
  if (x <= 0) return -70;
  return -70 + EPP_MV * (x / 1.5) * Math.exp(1 - x / 1.5);
}
/** when the muscle fibre's action potential starts (ms), and the fibre's potential under the end plate */
export const MUSCLE_AP = 2.5;
export const muscleMv = (ms: number) => (ms < MUSCLE_AP ? eppMv(ms) : apMv(ms - MUSCLE_AP + 0.6));
/** how far the muscle action potential has run along the fibre from the end plate (scene units), and the contraction (0 … 1) */
export const apFrontAt = (ms: number) => (ms < MUSCLE_AP ? -1 : (ms - MUSCLE_AP) * 18);
export const contractionAt = (ms: number) => ramp(ms, MUSCLE_AP + 1.5, MUSCLE_AP + 3.5) * (1 - ramp(ms, 11, 14.5));

// ── the classic experiments, at the junction: each one changes one thing ──

export type Expt = "noca" | "inject" | "immuno" | "curare" | "eserine";
/** a condition the synapse plays under: an experiment at the junction, or "enk" — the pain synapse with enkephalin on
 *  the button's opioid receptors (drugs lesson): fewer Ca²⁺ channels open, only two vesicles fuse, two receptors open */
export type Cond = Expt | "enk" | Dose;
/** the pain synapse under a dose (the drugs lesson's bench): the docked vesicles that fuse, how much the Ca²⁺ channels open */
export interface Dose {
  ves: number[];
  ca: number;
}
/** under enkephalin: the docked vesicles that still fuse, the receptor-channels that still open (both their molecules
 *  come from those vesicles), how much the Ca²⁺ channels open */
export const LESS_VES = [2, 3];
export const LESS_REC = [1, 3];
export const LESS_CA = 0.35;
const ENK_DOSE: Dose = { ves: LESS_VES, ca: LESS_CA };
const doseOf = (x: Cond | null): Dose | null => (x === "enk" ? ENK_DOSE : typeof x === "object" ? x : null);
/** whether the docked vesicle i fuses under the condition (not without Ca²⁺ nor with the injection either) */
export const vesOn = (i: number, x: Cond | null) => x !== "noca" && x !== "inject" && (doseOf(x)?.ves.includes(i) ?? true);
/** whether the molecule m is released under the condition */
export const releasedM = (m: number, x: Cond | null) => x !== "noca" && (doseOf(x)?.ves.includes(Math.floor(m / NT_PER)) ?? true);
/** the receptor-channels that open under a dose: those both of whose molecules are released */
export const recOn = (k: number, x: Cond | null) => BINDERS[k].every((m) => releasedM(m, x));
/** how much the Ca²⁺ channels open (1: fully) */
export const caScale = (x: Cond | null) => doseOf(x)?.ca ?? 1;
/** the EPSP under a dose: as many receptor-channels open, as big a depolarisation */
export const condEpspMv = (ms: number, x: Cond | null) => (doseOf(x) ? -70 + (epspMv(ms) + 70) * (BINDERS.filter((_, k) => recOn(k, x)).length / BINDERS.length) : epspMv(ms));
/** the EPSP under enkephalin: half the receptor-channels open, half the depolarisation */
export const lessEpspMv = (ms: number) => condEpspMv(ms, "enk");
export const EXPTS: Expt[] = ["noca", "inject", "immuno", "curare", "eserine"];
/** the experiment being played at t, and the seconds since it began */
export function exptAt(t: number): { id: Expt; local: number } | null {
  for (const id of EXPTS) {
    const s = span(id);
    if (t >= s.start && (t < s.end || (id === "eserine" && t <= s.end + 1e-6))) return { id, local: t - s.start };
  }
  return null;
}
/** the experiment's moment → the excitatory synapse's time line: the impulse and what follows, played faster (the
 *  injection from just before the binding; the immunofluorescence still) */
export function exptTime(t: number): number {
  const e = exptAt(t);
  if (!e) return span("structure").start;
  const dur = span(e.id).end - span(e.id).start;
  const end = span("removal").end - 0.05;
  if (e.id === "immuno") return span("structure").start + 1;
  if (e.id === "inject") {
    const a = span("binding").start - 3;
    return a + Math.min(1, Math.max(0, e.local - 2) / (dur - 2)) * (end - a);
  }
  const a = span("calcium").start + 0.5;
  return a + Math.min(1, Math.max(0, e.local - 2) / (dur - 2)) * (end - a);
}
/** at the junction level: the junction phase's map, or the experiments' */
export const junctionTime = (t: number) => (t >= span("experiments").start ? exptTime(t) : nmjTime(t));
/** the injected molecules leave the micropipette (on the excitatory time line) */
export const puffAt = (m: number) => span("binding").start - 2.6 + 0.04 * m;
/** under eserine the acetylcholine stays: the fibre's potential stays up and it fires again and again */
export const eserineMv = (ms: number) => (ms < MUSCLE_AP ? eppMv(ms) : Math.max(apMv(((ms - MUSCLE_AP) % 4) + 0.6), -60));
/** the recordings of each experiment: the terminal's potential and the muscle fibre's (null: not recorded) */
export function exptMv(id: Expt, ms: number): { pre: number; post: number } | null {
  if (id === "immuno") return null;
  if (id === "noca" || id === "curare") return { pre: preMv(ms), post: -70 };
  if (id === "inject") return { pre: -70, post: muscleMv(ms) };
  return { pre: preMv(ms), post: eserineMv(ms) };
}

/** when each experiment's result is seen (seconds into it) */
export const EXPT_RESULT: Record<Expt, number> = { noca: 8, inject: 6, immuno: 8, curare: 11, eserine: 14 };
export const exptDone = (id: Expt, t: number) => t >= span(id).start + EXPT_RESULT[id];
/** the molecules released by the terminal (none without Ca²⁺; with the injection, those from the micropipette) */
export const releasedX = (x: Expt | null) => x !== "noca";
/** a molecule's binding in an experiment: none under curare (it holds the sites) or without release; for good under eserine */
export function bindX(m: number, x: Cond | null): { k: number; at: number; off: number } | null {
  if (x === "noca" || x === "curare" || !releasedM(m, x)) return null;
  const b = bindOf(m);
  return b && x === "eserine" ? { ...b, off: Infinity } : b;
}
/** a molecule's end in an experiment: never under eserine (AChE blocked) or without release */
export function fateX(m: number, x: Cond | null): { by: "enzyme" | "reuptake"; at: number } {
  if (x === "noca" || x === "eserine" || !releasedM(m, x)) return { by: "enzyme", at: Infinity };
  const b = bindX(m, x);
  return { by: m % 2 ? "reuptake" : "enzyme", at: b ? b.off + 0.2 : span("removal").start + 0.9 + (m % 10) * 0.32 };
}
/** a receptor-channel open in an experiment */
export function openX(k: number, t: number, x: Cond | null): number {
  if (doseOf(x)) return recOn(k, x) ? receptorOpenAt(k, t) : 0;
  if (!x || x === "inject" || x === "immuno") return receptorOpenAt(k, t);
  if (x !== "eserine") return 0;
  const [a, b] = BINDERS[k].map((m) => bindOf(m)!);
  const on = Math.max(a.at, b.at) + 0.15;
  return ramp(t, on, on + 0.4);
}
/** the fluorescent antibodies (two on each receptor-channel): reaching their place, 0 … 1 (seconds into the experiment) */
export const ANTIBODY_N = 8;
export const antibodyAt = (j: number, local: number) => ramp(local, 1.6 + 0.6 * j, 3 + 0.6 * j);
/** the muscle fibre in an experiment: the action potential's fronts (−1 none) and the contraction */
export function exptFront(x: Expt | null, ms: number): number {
  if (x === "noca" || x === "curare" || x === "immuno") return -1;
  if (x === "eserine") return ms < MUSCLE_AP ? -1 : ((ms - MUSCLE_AP) % 4) * 18;
  return apFrontAt(ms);
}
export function exptContraction(x: Expt | null, ms: number): number {
  if (x === "noca" || x === "curare" || x === "immuno") return 0;
  if (x === "eserine") return ramp(ms, MUSCLE_AP + 1.5, MUSCLE_AP + 3.5);
  return contractionAt(ms);
}
