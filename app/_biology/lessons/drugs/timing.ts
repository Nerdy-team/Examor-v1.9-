import type { Phase, Step, Tx } from "../../core/lesson";
import { ramp } from "../../core/math";
import { span as synSpan } from "../synapse/timing";

// Drugs and the synapse (3AS, unit «دور البروتينات في الاتصال العصبي», lesson 3): the lesson's time line (seconds at ×1).
// It opens on the leg and the spinal cord again: a pin pricks the shin, the pain fibre carries the message to the
// cord's dorsal horn, a relay neuron takes it up to the brain; an enkephalin interneuron there can dampen it.

interface Spec {
  id: string;
  dur: number;
  name: Tx;
  short: Tx;
  steps?: { id: string; dur: number; name: Tx }[];
}

const SPEC: Spec[] = [
  {
    id: "pain",
    dur: 42,
    name: { en: "The pain pathway", fr: "La voie de la douleur", ar: "مسار الألم" },
    short: { en: "Pain", fr: "Douleur", ar: "الألم" },
    steps: [
      { id: "prick", dur: 9, name: { en: "A pin pricks the skin: the pain receptors are stimulated", fr: "Une épingle pique la peau : les récepteurs de la douleur sont stimulés", ar: "دبوس يخز الجلد: تتنبه مستقبلات الألم" } },
      { id: "ascend", dur: 10, name: { en: "The pain fibre carries the message to the spinal cord", fr: "La fibre de la douleur conduit le message à la moelle épinière", ar: "ينقل ليف الألم الرسالة إلى النخاع الشوكي" } },
      { id: "relay", dur: 11, name: { en: "In the dorsal horn a relay neuron takes it up to the brain: pain is felt", fr: "Dans la corne dorsale un neurone relais le conduit au cerveau : la douleur est ressentie", ar: "في القرن الخلفي ينقلها عصبون ناقل إلى الدماغ: يحس بالألم" } },
      { id: "control", dur: 12, name: { en: "An enkephalin neuron, driven from the brain, dampens the message", fr: "Un neurone à enképhaline, commandé par le cerveau, atténue le message", ar: "عصبون إنكيفاليني يتحكم فيه الدماغ يخفف الرسالة" } },
    ],
  },
  {
    id: "substancep",
    dur: 52,
    name: { en: "The substance P synapse", fr: "La synapse à substance P", ar: "المشبك ذو المادة ⁦P⁩" },
    short: { en: "Substance P", fr: "Substance P", ar: "المادة ⁦P⁩" },
    steps: [
      { id: "spstructure", dur: 11, name: { en: "In the dorsal horn: the pain fibre's button on the relay neuron", fr: "Dans la corne dorsale : le bouton de la fibre de la douleur sur le neurone relais", ar: "في القرن الخلفي: زر ليف الألم على العصبون الناقل" } },
      { id: "sprelease", dur: 18, name: { en: "A pain impulse arrives: Ca²⁺ enters, substance P is released", fr: "Un influx de la douleur arrive : Ca²⁺ entre, la substance P est libérée", ar: "تصل سيالة ألم: يدخل ⁦Ca²⁺⁩ وتتحرر المادة ⁦P⁩" } },
      { id: "spbinding", dur: 12, name: { en: "Substance P on its receptors: the relay neuron is depolarised", fr: "La substance P sur ses récepteurs : le neurone relais est dépolarisé", ar: "المادة ⁦P⁩ على مستقبلاتها: يزول استقطاب العصبون الناقل" } },
      { id: "spremoval", dur: 11, name: { en: "An enzyme breaks substance P down: rest returns", fr: "Une enzyme dégrade la substance P : le repos revient", ar: "يفكك إنزيم المادة ⁦P⁩: تعود الراحة" } },
    ],
  },
  {
    id: "enkephalin",
    dur: 49,
    name: { en: "The enkephalin synapse", fr: "La synapse à enképhaline", ar: "المشبك الإنكيفاليني" },
    short: { en: "Enkephalin", fr: "Enképhaline", ar: "الإنكيفالين" },
    steps: [
      { id: "enkstructure", dur: 10, name: { en: "The enkephalin neuron's button rests on the pain fibre's button", fr: "Le bouton du neurone à enképhaline repose sur le bouton de la fibre de la douleur", ar: "يستند زر العصبون الإنكيفاليني على زر ليف الألم" } },
      { id: "enkrelease", dur: 11, name: { en: "Enkephalin is released and binds the opioid receptors of the pain button", fr: "L'enképhaline est libérée et se fixe sur les récepteurs opioïdes du bouton de la douleur", ar: "يتحرر الإنكيفالين ويتثبت على المستقبلات الأفيونية لزر الألم" } },
      { id: "enkca", dur: 14, name: { en: "A pain impulse arrives: fewer Ca²⁺ channels open, less substance P", fr: "Un influx de la douleur arrive : moins de canaux Ca²⁺ s'ouvrent, moins de substance P", ar: "تصل سيالة ألم: تنفتح قنوات ⁦Ca²⁺⁩ أقل وتتحرر مادة ⁦P⁩ أقل" } },
      { id: "enkless", dur: 14, name: { en: "A smaller EPSP: fewer pain impulses go up to the brain", fr: "Un PPSE plus petit : moins d'influx de douleur montent au cerveau", ar: "كمون بعد مشبكي تنبيهي أصغر: تصعد سيالات ألم أقل إلى الدماغ" } },
    ],
  },
  {
    id: "morphine",
    dur: 52,
    name: { en: "Morphine and heroin", fr: "Morphine et héroïne", ar: "المورفين والهيروين" },
    short: { en: "Morphine", fr: "Morphine", ar: "المورفين" },
    steps: [
      { id: "drugarrive", dur: 10, name: { en: "Morphine, injected, reaches the dorsal horn", fr: "La morphine, injectée, arrive dans la corne dorsale", ar: "يصل المورفين المحقون إلى القرن الخلفي" } },
      { id: "drugbind", dur: 10, name: { en: "Morphine binds the opioid receptors in the place of enkephalin", fr: "La morphine se fixe sur les récepteurs opioïdes à la place de l'enképhaline", ar: "يتثبت المورفين على المستقبلات الأفيونية مكان الإنكيفالين" } },
      { id: "drugpain", dur: 16, name: { en: "A pain impulse: less substance P, a smaller EPSP — the pain is relieved", fr: "Un influx de la douleur : moins de substance P, un PPSE plus petit — la douleur est soulagée", ar: "سيالة ألم: مادة ⁦P⁩ أقل وكمون بعد مشبكي تنبيهي أصغر — يخف الألم" } },
      { id: "heroin", dur: 16, name: { en: "Heroin, made from morphine: faster and stronger", fr: "L'héroïne, fabriquée à partir de la morphine : plus rapide et plus forte", ar: "الهيروين المصنع من المورفين: أسرع وأقوى" } },
    ],
  },
  {
    id: "dependence",
    dur: 54,
    name: { en: "Dependence", fr: "La dépendance", ar: "الإدمان" },
    short: { en: "Dependence", fr: "Dépendance", ar: "الإدمان" },
    steps: [
      { id: "depfirst", dur: 10, name: { en: "Day 1: a dose of morphine relieves the pain", fr: "Jour 1 : une dose de morphine soulage la douleur", ar: "اليوم 1: جرعة مورفين تسكن الألم" } },
      { id: "depdays", dur: 14, name: { en: "Day after day: less and less enkephalin is made", fr: "Jour après jour : de moins en moins d'enképhaline est fabriquée", ar: "يوما بعد يوم: يركب إنكيفالين أقل فأقل" } },
      { id: "depneed", dur: 12, name: { en: "Ever bigger doses: tolerance and dependence", fr: "Des doses toujours plus fortes : tolérance et dépendance", ar: "جرعات متزايدة: التعود والإدمان" } },
      { id: "depwithdraw", dur: 18, name: { en: "Morphine stopped: withdrawal", fr: "Arrêt de la morphine : le manque", ar: "التوقف عن المورفين: أعراض الحرمان" } },
    ],
  },
  {
    id: "dosebench",
    dur: 46,
    name: { en: "The dose bench", fr: "Le banc des doses", ar: "منصة الجرعات" },
    short: { en: "Bench", fr: "Banc", ar: "المنصة" },
    steps: [
      { id: "benchsetup", dur: 8, name: { en: "Choose doses of morphine and naloxone", fr: "Choisir des doses de morphine et de naloxone", ar: "اختيار جرعات من المورفين والنالوكسون" } },
      { id: "benchnone", dur: 12, name: { en: "No drug: the full pain message", fr: "Sans drogue : tout le message de la douleur", ar: "دون مخدر: رسالة الألم كاملة" } },
      { id: "benchmorph", dur: 13, name: { en: "Morphine: little substance P, few impulses", fr: "Morphine : peu de substance P, peu d'influx", ar: "المورفين: مادة ⁦P⁩ قليلة وسيالات قليلة" } },
      { id: "benchnalox", dur: 13, name: { en: "Morphine and naloxone: the pain comes back", fr: "Morphine et naloxone : la douleur revient", ar: "المورفين والنالوكسون: يعود الألم" } },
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
  pain: "leg",
  prick: "leg",
  ascend: "leg",
  relay: "leg",
  control: "leg",
  substancep: "spsynapse",
  spstructure: "spsynapse",
  sprelease: "spsynapse",
  spbinding: "spsynapse",
  spremoval: "spsynapse",
  enkephalin: "spsynapse",
  enkstructure: "spsynapse",
  enkrelease: "spsynapse",
  enkca: "spsynapse",
  enkless: "spsynapse",
  morphine: "spsynapse",
  drugarrive: "spsynapse",
  drugbind: "spsynapse",
  drugpain: "spsynapse",
  heroin: "spsynapse",
  dependence: "spsynapse",
  depfirst: "spsynapse",
  depdays: "spsynapse",
  depneed: "spsynapse",
  depwithdraw: "spsynapse",
  dosebench: "spsynapse",
  benchsetup: "spsynapse",
  benchnone: "spsynapse",
  benchmorph: "spsynapse",
  benchnalox: "spsynapse",
};

// ── the pain pathway ──

/** the pin: going in (0 … 1, 1 in the skin) */
export const PRICK_AT = span("prick").start + 2.6;
export const pinAt = (t: number) => ramp(t, PRICK_AT - 0.6, PRICK_AT) * (1 - ramp(t, PRICK_AT + 2.6, PRICK_AT + 3.4));
/** the pain fibre's impulses: one every PAIN_EVERY s from the prick on (the pricked skin keeps hurting), each taking
 *  PAIN_TRIP s from the skin to the dorsal horn */
export const PAIN_EVERY = 0.6;
export const PAIN_TRIP = 14;
const PAIN_N = Math.ceil((span("pain").end - PRICK_AT) / PAIN_EVERY);
export const painEmit = (i: number) => PRICK_AT + 0.25 + i * PAIN_EVERY;
/** the enkephalin neuron at work (0 … 1): a message comes down from the brain, then it acts on the synapse */
export const DESCEND_AT = span("control").start + 1.5;
export const DESCEND_TRIP = 3;
export const enkAt = (t: number) => ramp(t, DESCEND_AT + DESCEND_TRIP, DESCEND_AT + DESCEND_TRIP + 0.8);
/** whether the pain impulse i, arriving at the dorsal horn, passes to the relay neuron (with the enkephalin neuron at
 *  work, only one in four does) */
export const relayed = (i: number) => enkAt(painEmit(i) + PAIN_TRIP) < 0.5 || i % 4 === 0;
export const RELAY_TRIP = 4;
/** the impulses now: on the pain fibre (0 skin … 1 dorsal horn), on the relay neuron (0 … 1 brain), coming down */
export function impulsesAt(t: number): { pain: number[]; relay: number[]; down: number[] } {
  const pain: number[] = [];
  const relay: number[] = [];
  for (let i = 0; i < PAIN_N; i++) {
    const a = painEmit(i);
    if (t >= a && t < a + PAIN_TRIP) pain.push((t - a) / PAIN_TRIP);
    const b = a + PAIN_TRIP + 0.3;
    if (relayed(i) && t >= b && t < b + RELAY_TRIP) relay.push((t - b) / RELAY_TRIP);
  }
  const down: number[] = [];
  for (let k = 0; k < 4; k++) {
    const a = DESCEND_AT + k * 0.7;
    if (t >= a && t < a + DESCEND_TRIP) down.push((t - a) / DESCEND_TRIP);
  }
  return { pain, relay, down };
}
/** the synapse in the dorsal horn passing an impulse (0 … 1 flash) */
export function synapseAt(t: number): number {
  let k = 0;
  for (let i = 0; i < PAIN_N; i++) {
    const a = painEmit(i) + PAIN_TRIP;
    if (relayed(i) && t >= a && t < a + 0.5) k = Math.max(k, 1 - (t - a) / 0.5);
  }
  return k;
}
/** the brain's pain area lit (0 … 1): by the impulses arriving from the relay neuron */
export function brainAt(t: number): number {
  let k = 0;
  for (let i = 0; i < PAIN_N; i++) {
    const a = painEmit(i) + PAIN_TRIP + 0.3 + RELAY_TRIP;
    if (relayed(i) && t >= a) k += Math.exp(-(t - a) / 0.9) * 0.45;
  }
  return Math.min(1, k);
}

// ── the substance P synapse: lesson 2's synapse scene, played on its excitatory synapse's time line ──

/** this lesson's time → the moment of lesson 2's excitatory synapse it plays */
export function spTime(t: number): number {
  const k: [number, number][] = [
    [span("spstructure").start, synSpan("structure").start],
    [span("sprelease").start, synSpan("structure").end],
    [span("sprelease").end, synSpan("binding").start],
    [span("spbinding").end, synSpan("binding").end],
    [span("spremoval").end, synSpan("removal").end - 0.05],
  ];
  if (t <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) if (t < k[i][0]) return k[i - 1][1] + ((t - k[i - 1][0]) / (k[i][0] - k[i - 1][0])) * (k[i][1] - k[i - 1][1]);
  return k[k.length - 1][1];
}

// ── the enkephalin synapse: the same synapse, with the enkephalin button on the pain button ──

/** the enkephalin phase's time → lesson 2's excitatory synapse time line (the synapse waits at rest while enkephalin acts) */
export function enkTime(t: number): number {
  const k: [number, number][] = [
    [span("enkstructure").start, synSpan("structure").start],
    [span("enkca").start, synSpan("structure").end],
    [span("enkca").end, synSpan("binding").start],
    [span("enkless").end, synSpan("removal").end - 0.05],
  ];
  if (t <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) if (t < k[i][0]) return k[i - 1][1] + ((t - k[i - 1][0]) / (k[i][0] - k[i - 1][0])) * (k[i][1] - k[i - 1][1]);
  return k[k.length - 1][1];
}
const ER = () => span("enkrelease").start;
/** an impulse down the enkephalin neuron's axon into its button (0 … 1, −1 none) */
export function enkImpulseAt(t: number): number {
  const a = ER() + 0.8;
  return t >= a && t < a + 1.8 ? (t - a) / 1.8 : -1;
}
/** the enkephalin button's vesicles fusing (0 … 1) */
export const enkFuseAt = (t: number) => ramp(t, ER() + 2.6, ER() + 3.6);
/** the enkephalin molecules: out of the button from this moment, the first OPIOID_N binding the opioid receptors */
export const ENK_N = 12;
export const OPIOID_N = 3;
export const enkOut = (j: number) => ER() + 3.2 + 0.08 * j;
export const enkBindAt = (j: number) => ER() + 4.6 + 0.5 * j;
/** the receptors' signal inside the pain button, to its Ca²⁺ channels (0 … 1, −1 none) */
export function enkSignalAt(t: number): number {
  const a = ER() + 6.4;
  return t >= a && t < a + 2.4 ? (t - a) / 2.4 : -1;
}
/** the Ca²⁺ channels held back (0 … 1): from the signal on, while enkephalin is bound */
export const enkDampAt = (t: number) => ramp(t, ER() + 8.2, ER() + 9);

// ── morphine and heroin: the same synapse, the drug on the opioid receptors instead of enkephalin ──

const lin = (k: [number, number][], t: number) => {
  if (t <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) if (t < k[i][0]) return k[i - 1][1] + ((t - k[i - 1][0]) / (k[i][0] - k[i - 1][0])) * (k[i][1] - k[i - 1][1]);
  return k[k.length - 1][1];
};
/** the morphine phase's time → lesson 2's excitatory synapse time line (one pain impulse, in `drugpain`) */
export const morphTime = (t: number) =>
  lin(
    [
      [span("drugarrive").start, synSpan("structure").start],
      [span("drugpain").start, synSpan("structure").end],
      [span("drugpain").start + 8, synSpan("binding").start],
      [span("drugpain").end, synSpan("removal").end - 0.05],
    ],
    t,
  );
/** the synapse's time line for the enkephalin and morphine phases */
export const opioidTime = (t: number) => (t >= span("dosebench").start ? benchTime(t) : t >= span("dependence").start ? depTime(t) : t >= span("morphine").start ? morphTime(t) : enkTime(t));
/** the morphine molecules: coming in (carried by the blood) from this moment, each MORPH_TRIP s to its place; the first
 *  OPIOID_N binding the receptors; all leaving as heroin's step begins (the dose wears off) */
export const DRUG_N = 10;
export const MORPH_TRIP = 4;
export const morphIn = (j: number) => span("drugarrive").start + 0.8 + 0.55 * j;
export const morphBindAt = (j: number) => span("drugbind").start + 0.8 + 0.9 * j;
export const morphGone = (t: number) => ramp(t, span("heroin").start + 0.2, span("heroin").start + 2.6);
/** heroin: more molecules, faster; each sheds its two acetyl groups (becoming morphine), the first OPIOID_N bind */
export const HER_N = 14;
export const HER_TRIP = 1.6;
export const herIn = (j: number) => span("heroin").start + 2.8 + 0.1 * j;
export const herShedAt = (j: number) => herIn(j) + HER_TRIP + 0.3;
export const herBindAt = (j: number) => span("heroin").start + 5.4 + 0.35 * j;
/** an opioid receptor bound (0 … 1): by enkephalin, then by morphine, then by heroin (become morphine) */
export function opioidBound(j: number, t: number): number {
  if (t >= span("dependence").start) return 1 - depGone(t);
  if (t < span("morphine").start) return ramp(t, enkBindAt(j), enkBindAt(j) + 0.4);
  return Math.max(ramp(t, morphBindAt(j), morphBindAt(j) + 0.4) * (1 - morphGone(t)), ramp(t, herBindAt(j), herBindAt(j) + 0.4));
}
const win = (t: number, a: number, d: number) => (t >= a && t < a + d ? (t - a) / d : -1);
/** the receptors' signal to the Ca²⁺ channels (0 … 1, −1 none) */
export function opioidSignalAt(t: number): number {
  if (t >= span("dependence").start) return -1;
  if (t < span("morphine").start) return enkSignalAt(t);
  const a = win(t, morphBindAt(OPIOID_N - 1) + 0.8, 2.4);
  return a >= 0 ? a : win(t, herBindAt(OPIOID_N - 1) + 0.6, 2.4);
}
/** the Ca²⁺ channels held back (0 … 1) */
export function opioidDampAt(t: number): number {
  if (t >= span("dependence").start) return 1 - depGone(t);
  if (t < span("morphine").start) return enkDampAt(t);
  const m = morphBindAt(OPIOID_N - 1) + 3.0;
  const h = herBindAt(OPIOID_N - 1) + 2.8;
  return Math.max(ramp(t, m, m + 0.8) * (1 - morphGone(t)), ramp(t, h, h + 0.8));
}
/** the drug in the brain after an injection (relative, minutes): heroin enters faster and more of it */
export const morphineBrain = (min: number) => (min <= 0 ? 0 : (min / 20) * Math.exp(1 - min / 20));
export const heroinBrain = (min: number) => (min <= 0 ? 0 : 1.6 * (min / 5) * Math.exp(1 - min / 5) * 0.75 + 0.4 * morphineBrain(min));

// ── dependence: a calendar of days ──

/** the last day morphine is taken; the calendar ends a few days after */
export const LAST_DOSE_DAY = 30;
export const CAL_DAYS = 33;
/** the day shown at t (a real number: 1 on the first day) */
export function dayAt(t: number): number {
  return lin(
    [
      [span("depfirst").start, 1],
      [span("depdays").start, 1],
      [span("depneed").start, 20],
      [span("depwithdraw").start, LAST_DOSE_DAY],
      [span("depwithdraw").start + 2.5, LAST_DOSE_DAY + 1],
      [span("depwithdraw").end, CAL_DAYS],
    ],
    t,
  );
}
/** the enkephalin the neurons still make (0 … 1): less and less with each day of morphine, none left at the end */
export const enkMade = (day: number) => Math.max(0, Math.min(1, 1 - (day - 1) / 22));
/** the dose of morphine needed for the same relief (relative to day 1), 0 once stopped */
export const doseOn = (day: number) => (day > LAST_DOSE_DAY + 0.5 ? 0 : 1 + 2.4 * Math.max(0, day - 1) ** 1.3 / (LAST_DOSE_DAY - 1) ** 1.3);
/** the pain felt (0 … 1): relieved while morphine is taken, strong once stopped (no enkephalin, no morphine) */
export const painFelt = (day: number) => (day > LAST_DOSE_DAY + 0.5 ? 0.9 : 0.15);
/** the morphine molecules shown on day d: more and more (the bigger doses) */
export const depMolecules = (day: number) => Math.min(HER_N, Math.round(3 + 3.6 * (doseOn(day) - 1)));
/** morphine leaving at the start of withdrawal (0 … 1) */
export const depGone = (t: number) => ramp(t, span("depwithdraw").start + 0.3, span("depwithdraw").start + 2.5);
/** the dependence phase's time → lesson 2's excitatory synapse time line: at rest, then one pain impulse in withdrawal */
export const depTime = (t: number) =>
  lin(
    [
      [span("depfirst").start, synSpan("structure").start],
      [span("depwithdraw").start + 2.5, synSpan("structure").end],
      [span("depwithdraw").start + 10, synSpan("binding").start],
      [span("depwithdraw").end, synSpan("removal").end - 0.05],
    ],
    t,
  );
/** withdrawal: the synapse plays without any opioid (all its vesicles fuse, all its receptors open) */
export const withdrawing = (t: number) => t >= span("depwithdraw").start && t < span("dependence").end;

// ── the dose bench ──

/** the steps where a run is played (the student's runs play in the last one) */
export const BENCH_STEPS = ["benchnone", "benchmorph", "benchnalox"] as const;
export type BenchStep = (typeof BENCH_STEPS)[number];
export const benchStepAt = (t: number): BenchStep | null => {
  for (let i = BENCH_STEPS.length - 1; i >= 0; i--) if (t >= span(BENCH_STEPS[i]).start) return t < span("dosebench").end + 1e-6 ? BENCH_STEPS[i] : null;
  return null;
};
/** a run's moments, from the start of its step: the drugs come in and bind, then one pain impulse */
export const RUN_BIND = 2.0;
export const RUN_IMPULSE = 3.6;
export const RUN_RESULT = 9;
/** the bench's time → lesson 2's excitatory synapse time line (each run: at rest, then one pain impulse) */
export function benchTime(t: number): number {
  const st = benchStepAt(t);
  if (!st) return synSpan("structure").start;
  const a = span(st).start;
  return lin(
    [
      [a + RUN_IMPULSE, synSpan("structure").end],
      [a + 8, synSpan("binding").start],
      [span(st).end, synSpan("removal").end - 0.05],
    ],
    t,
  );
}
