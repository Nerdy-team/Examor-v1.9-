import type { Phase, Step, Tx } from "../../core/lesson";
import { lerp, ramp, seg } from "../../core/math";

// The nerve message (3AS, unit «دور البروتينات في الاتصال العصبي», lesson 1): the lesson's time line (seconds at ×1).
// First the stretch reflex «المنعكس العضلي»: a tap on the knee tendon stretches the quadriceps; its spindles send a
// message up a sensory neuron to the spinal cord, where it passes straight to the quadriceps' motor neuron (the muscle
// contracts, the leg kicks) and, through an inhibitory interneuron, stops the hamstring's motor neuron (it relaxes).

interface Spec {
  id: string;
  dur: number;
  name: Tx;
  short: Tx;
  steps?: { id: string; dur: number; name: Tx }[];
}

const SPEC: Spec[] = [
  {
    id: "reflex",
    dur: 50,
    name: { en: "The stretch reflex", fr: "Le réflexe myotatique", ar: "المنعكس العضلي" },
    short: { en: "Reflex", fr: "Réflexe", ar: "المنعكس" },
    steps: [
      { id: "tap", dur: 10, name: { en: "A tap on the knee tendon stretches the quadriceps", fr: "Un choc sur le tendon du genou étire le quadriceps", ar: "طرقة على وتر الركبة تمطط العضلة رباعية الرؤوس" } },
      { id: "sensory", dur: 10, name: { en: "Its spindles send a nerve message up the sensory neuron", fr: "Ses fuseaux envoient un message nerveux par le neurone sensitif", ar: "ترسل مغازلها رسالة عصبية عبر العصبون الحسي" } },
      { id: "motor", dur: 11, name: { en: "In the spinal cord, the message passes to the motor neuron: the quadriceps contracts", fr: "Dans la moelle épinière, le message passe au motoneurone : le quadriceps se contracte", ar: "في النخاع الشوكي تنتقل الرسالة إلى العصبون الحركي: تتقلص رباعية الرؤوس" } },
      { id: "inhibit", dur: 10, name: { en: "At the same time, an interneuron stops the hamstring's motor neuron: it relaxes", fr: "En même temps, un interneurone arrête le motoneurone des ischio-jambiers : ils se relâchent", ar: "في نفس الوقت، يوقف عصبون جامع العصبون الحركي للعضلة المثنية: ترتخي" } },
      { id: "arc", dur: 9, name: { en: "The reflex arc: receptor, sensory neuron, centre, motor neuron, effector", fr: "L'arc réflexe : récepteur, neurone sensitif, centre nerveux, motoneurone, effecteur", ar: "القوس الانعكاسية: مستقبل، عصبون حسي، مركز عصبي، عصبون حركي، منفذ" } },
    ],
  },
  {
    id: "resting",
    dur: 54,
    name: { en: "The resting potential", fr: "Le potentiel de repos", ar: "كمون الراحة" },
    short: { en: "Rest", fr: "Repos", ar: "الراحة" },
    steps: [
      { id: "axon", dur: 9, name: { en: "The squid's giant axon, kept alive in seawater", fr: "L'axone géant de calmar, maintenu vivant dans l'eau de mer", ar: "المحور العملاق للحبار، يحفظ حيا في ماء البحر" } },
      { id: "outside", dur: 8, name: { en: "Both microelectrodes on the surface: no potential difference", fr: "Les deux microélectrodes en surface : aucune différence de potentiel", ar: "المسريان الدقيقان على السطح: لا يوجد فرق في الكمون" } },
      { id: "inside", dur: 10, name: { en: "One microelectrode inside: the inside is negative — the resting potential", fr: "Une microélectrode à l'intérieur : l'intérieur est négatif — le potentiel de repos", ar: "مسرى دقيق في الداخل: الداخل سالب — كمون الراحة" } },
      { id: "ions", dur: 14, name: { en: "Ions are unequally spread, and K⁺ leaks out more easily than Na⁺ leaks in", fr: "Les ions sont inégalement répartis, et K⁺ fuit vers l'extérieur plus facilement que Na⁺ n'entre", ar: "الشوارد موزعة بشكل غير متساو، ويتسرب ⁦K⁺⁩ إلى الخارج أسهل من دخول ⁦Na⁺⁩" } },
      { id: "pump", dur: 13, name: { en: "The Na⁺/K⁺ pump uses ATP: 3 Na⁺ out, 2 K⁺ in", fr: "La pompe Na⁺/K⁺ utilise l'ATP : 3 Na⁺ sortent, 2 K⁺ entrent", ar: "تستعمل مضخة ⁦Na⁺/K⁺⁩ الطاقة (ATP): تخرج 3 ⁦Na⁺⁩ وتدخل 2 ⁦K⁺⁩" } },
    ],
  },
  {
    id: "action",
    dur: 53,
    name: { en: "The action potential", fr: "Le potentiel d'action", ar: "كمون العمل" },
    short: { en: "Action", fr: "Action", ar: "العمل" },
    steps: [
      { id: "stimulator", dur: 9, name: { en: "Two stimulating electrodes and a stimulator: a short electric shock", fr: "Deux électrodes excitatrices et un stimulateur : un bref choc électrique", ar: "مسريان منبهان ومنبه كهربائي: صدمة كهربائية قصيرة" } },
      { id: "spike", dur: 11, name: { en: "The action potential: the inside becomes positive for about 1 ms", fr: "Le potentiel d'action : l'intérieur devient positif pendant environ 1 ms", ar: "كمون العمل: يصبح الداخل موجبا لمدة 1 ms تقريبا" } },
      { id: "depol", dur: 12, name: { en: "Depolarisation: voltage-gated Na⁺ channels open, Na⁺ rushes in", fr: "Dépolarisation : les canaux Na⁺ voltage-dépendants s'ouvrent, Na⁺ entre en masse", ar: "زوال الاستقطاب: تنفتح قنوات ⁦Na⁺⁩ المرتبطة بالفولطية فيدخل ⁦Na⁺⁩ بكثرة" } },
      { id: "repol", dur: 11, name: { en: "Repolarisation: Na⁺ channels close, voltage-gated K⁺ channels open, K⁺ goes out", fr: "Repolarisation : les canaux Na⁺ se ferment, les canaux K⁺ voltage-dépendants s'ouvrent, K⁺ sort", ar: "عودة الاستقطاب: تنغلق قنوات ⁦Na⁺⁩ وتنفتح قنوات ⁦K⁺⁩ المرتبطة بالفولطية فيخرج ⁦K⁺⁩" } },
      { id: "hyper", dur: 10, name: { en: "Hyperpolarisation: the K⁺ channels close slowly, then the membrane is back at rest", fr: "Hyperpolarisation : les canaux K⁺ se ferment lentement, puis la membrane revient au repos", ar: "فرط الاستقطاب: تنغلق قنوات ⁦K⁺⁩ ببطء ثم يعود الغشاء إلى الراحة" } },
    ],
  },
  {
    id: "propagation",
    dur: 52,
    name: { en: "The propagation of the nerve message", fr: "La propagation du message nerveux", ar: "انتقال الرسالة العصبية" },
    short: { en: "Propagation", fr: "Propagation", ar: "الانتقال" },
    steps: [
      { id: "local", dur: 14, name: { en: "On a bare fibre, local currents carry the action potential on, zone by zone", fr: "Sur une fibre amyélinisée, des courants locaux propagent le potentiel d'action de proche en proche", ar: "على ليف عديم النخاعين تنقل التيارات المحلية كمون العمل من منطقة إلى أخرى" } },
      { id: "saltatory", dur: 13, name: { en: "On a myelinated fibre, it jumps from one node of Ranvier to the next (saltatory conduction)", fr: "Sur une fibre myélinisée, il saute d'un nœud de Ranvier au suivant (conduction saltatoire)", ar: "على ليف نخاعيني يقفز من عقدة رانفي إلى التي تليها (التوصيل القفزي)" } },
      { id: "race", dur: 15, name: { en: "The race: a bare fibre and a myelinated one, stimulated together", fr: "La course : une fibre amyélinisée et une fibre myélinisée, stimulées ensemble", ar: "السباق: ليف عديم النخاعين وليف نخاعيني ينبهان معا" } },
      { id: "speed", dur: 10, name: { en: "The speed: the distance between two recording electrodes over the delay", fr: "La vitesse : la distance entre deux électrodes réceptrices sur le délai", ar: "السرعة: المسافة بين مسريين مستقبلين على مدة التأخر" } },
    ],
  },
  {
    id: "excitability",
    dur: 60,
    name: { en: "Excitability and the coding of the message", fr: "L'excitabilité et le codage du message", ar: "قابلية التنبيه وترميز الرسالة العصبية" },
    short: { en: "Coding", fr: "Codage", ar: "الترميز" },
    steps: [
      { id: "threshold", dur: 12, name: { en: "One fibre: below the threshold, no action potential", fr: "Une fibre : en dessous du seuil, pas de potentiel d'action", ar: "ليف واحد: تحت العتبة لا يظهر كمون عمل" } },
      { id: "allornone", dur: 11, name: { en: "Above the threshold, always the same action potential: all or none", fr: "Au-dessus du seuil, toujours le même potentiel d'action : tout ou rien", ar: "فوق العتبة نفس كمون العمل دائما: قانون الكل أو اللاشيء" } },
      { id: "refractory", dur: 11, name: { en: "Two shocks close together: the fibre is refractory for a moment", fr: "Deux chocs rapprochés : la fibre est réfractaire un moment", ar: "صدمتان متقاربتان: يكون الليف في فترة استعصاء لحظة" } },
      { id: "recruitment", dur: 13, name: { en: "A whole nerve: the stronger the shock, the more fibres answer", fr: "Un nerf entier : plus le choc est fort, plus de fibres répondent", ar: "عصب كامل: كلما زادت شدة الصدمة استجابت ألياف أكثر" } },
      { id: "coding", dur: 13, name: { en: "A receptor: a stronger stimulus gives more action potentials per second", fr: "Un récepteur : un stimulus plus fort donne plus de potentiels d'action par seconde", ar: "مستقبل: منبه أقوى يعطي كمونات عمل أكثر في الثانية" } },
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
/** seconds into a step: −1 before it, its length after it */
export function stepU(id: string, t: number): number {
  const s = span(id);
  return t < s.start ? -1 : t >= s.end ? s.end - s.start : t - s.start;
}

export const PHASE_LEVEL: Record<string, string> = {
  reflex: "leg",
  resting: "bench",
  ions: "membrane",
  pump: "membrane",
  action: "bench",
  depol: "membrane",
  repol: "membrane",
  hyper: "membrane",
  propagation: "race",
  excitability: "stimbench",
};

// ── the reflex, three times: slowly, step by step; again with both muscles together; once more for the arc's names ──

/** one reflex: the tap, the message up the sensory neuron, the synapse in the cord, the message down the motor neuron
 *  and through the interneuron, the contraction and the kick (times in seconds of the lesson) */
export interface Run {
  strike: number;
  sIn: number;
  sOut: number;
  syn: number;
  mIn: number;
  mOut: number;
  iIn: number;
  iOut: number;
  kick0: number;
  kickPeak: number;
  kickEnd: number;
  /** how long the hammer stays after the strike */
  stay: number;
}
export const RUNS: Run[] = (() => {
  const a = span("tap").start;
  const b = span("sensory").start;
  const c = span("motor").start;
  const d = span("inhibit").start;
  const e = span("arc").start;
  return [
    { strike: a + 4, sIn: b + 0.6, sOut: b + 8.4, syn: c + 0.3, mIn: c + 0.8, mOut: c + 6.0, iIn: c + 0.8, iOut: c + 2.4, kick0: c + 6.1, kickPeak: c + 7.1, kickEnd: c + 9.6, stay: 4 },
    { strike: d + 1.6, sIn: d + 1.8, sOut: d + 4.3, syn: d + 4.4, mIn: d + 4.6, mOut: d + 6.6, iIn: d + 4.6, iOut: d + 5.4, kick0: d + 6.7, kickPeak: d + 7.5, kickEnd: d + 9.4, stay: 1.6 },
    { strike: e + 0.5, sIn: e + 0.7, sOut: e + 3.2, syn: e + 3.3, mIn: e + 3.5, mOut: e + 6.0, iIn: e + 3.5, iOut: e + 4.3, kick0: e + 6.1, kickPeak: e + 6.9, kickEnd: e + 8.7, stay: 1.6 },
  ];
})();

/** the hammer: shown (0 … 1) and its swing (1 raised … 0 on the tendon) */
export function hammerAt(t: number): { on: number; swing: number } {
  for (const r of RUNS) {
    if (t < r.strike - 3.2 || t > r.strike + r.stay + 0.6) continue;
    const on = ramp(t, r.strike - 3.2, r.strike - 2.6) * (1 - ramp(t, r.strike + r.stay, r.strike + r.stay + 0.6));
    let swing = 1;
    if (t < r.strike) {
      // drawn back a little, then fast onto the tendon
      const k = (t - (r.strike - 1.3)) / 1.3;
      swing = k < 0 ? 1 : k < 0.45 ? 1 + 0.25 * Math.sin((k / 0.45) * Math.PI * 0.5) : 1.25 * (1 - Math.pow((k - 0.45) / 0.55, 2.2));
    } else {
      const k = t - r.strike;
      swing = k < 0.3 ? 0.6 * Math.sin((k / 0.3) * Math.PI * 0.5) : 0.6 + 0.4 * ramp(k, 0.3, 1.4);
    }
    return { on, swing };
  }
  return { on: 0, swing: 1 };
}
/** the tendon pushed in by the strike (0 … 1) */
export function dentAt(t: number): number {
  for (const r of RUNS) if (t >= r.strike - 0.05 && t < r.strike + 0.4) return 1 - ramp(t, r.strike, r.strike + 0.35);
  return 0;
}
/** the quadriceps and its spindles stretched (0 … 1): from the strike until the message has left */
export function stretchAt(t: number): number {
  let k = 0;
  RUNS.forEach((r, i) => {
    const hold = i === 0 ? 1.4 : 0.4;
    k = Math.max(k, ramp(t, r.strike - 0.02, r.strike + 0.12) * (1 - ramp(t, r.sIn + hold, r.sIn + hold + 1.0)));
  });
  return k;
}

/** a burst of three impulses going from 0 to 1 along a path between t0 and t1 (the places on the path now) */
function burst(t: number, t0: number, t1: number, out: number[]) {
  if (t < t0 || t > t1 + 0.2 * (t1 - t0)) return;
  const f = (t - t0) / (t1 - t0);
  for (const g of [0, 0.045, 0.09]) if (f - g >= 0 && f - g <= 1) out.push(f - g);
}
export type Path = "sensory" | "motorq" | "inter" | "motorh";
/** the impulses on each neuron now (places 0 … 1 along it) */
export function impulsesAt(t: number): Record<Path, number[]> {
  const out: Record<Path, number[]> = { sensory: [], motorq: [], inter: [], motorh: [] };
  for (const r of RUNS) {
    burst(t, r.sIn, r.sOut, out.sensory);
    burst(t, r.mIn, r.mOut, out.motorq);
    burst(t, r.iIn, r.iOut, out.inter);
  }
  // the hamstring's motor neuron keeps the muscle's tone: an impulse now and then, none while it is stopped
  for (let k = Math.floor((t - HAM_TRIP) / HAM_EVERY); k * HAM_EVERY <= t; k++) {
    const e = k * HAM_EVERY;
    if (e < 0 || hamQuietAt(e)) continue;
    const f = (t - e) / HAM_TRIP;
    if (f >= 0 && f <= 1) out.motorh.push(f);
  }
  return out;
}
export const HAM_EVERY = 1.1;
export const HAM_TRIP = 1.3;
/** the hamstring's motor neuron stopped by the interneuron */
export function hamQuietAt(t: number): boolean {
  return RUNS.some((r) => t >= r.iOut && t < r.kickEnd + 0.4);
}

/** a synapse in the cord passing the message (0 … 1): onto the quadriceps' motor neuron, onto the hamstring's */
export function synapsesAt(t: number): { q: number; h: number } {
  let q = 0;
  let h = 0;
  for (const r of RUNS) {
    q = Math.max(q, ramp(t, r.syn - 0.15, r.syn) * (1 - ramp(t, r.syn + 0.4, r.syn + 1.2)));
    h = Math.max(h, ramp(t, r.iOut - 0.15, r.iOut) * (1 - ramp(t, r.iOut + 0.4, r.iOut + 1.2)));
  }
  return { q, h };
}
/** the quadriceps contracting (0 … 1), the leg kicking (0 … 1), the hamstring relaxed (0 … 1) */
export function muscleAt(t: number): { contract: number; kick: number; relax: number } {
  let contract = 0;
  let kick = 0;
  let relax = 0;
  for (const r of RUNS) {
    contract = Math.max(contract, ramp(t, r.mOut - 0.05, r.mOut + 0.45) * (1 - ramp(t, r.kickPeak + 0.3, r.kickEnd)));
    kick = Math.max(kick, ramp(t, r.kick0, r.kickPeak) * (1 - ramp(t, r.kickPeak + 0.15, r.kickEnd)));
    relax = Math.max(relax, ramp(t, r.iOut, r.iOut + 0.6) * (1 - ramp(t, r.kickEnd - 0.4, r.kickEnd + 0.6)));
  }
  return { contract, kick, relax };
}

/** the reflex arc's five parts named in turn (0 … 5) */
export const ARC = ["receptor", "sensory", "centre", "motor", "effector"] as const;
export function arcAt(t: number): number {
  const u = stepU("arc", t);
  if (u < 0) return 0;
  return [0.5, 1.9, 3.3, 4.7, 6.2].filter((a) => u >= a).length;
}

// ── the resting potential: the giant axon on the bench, then its membrane ──

/** the microelectrodes: both lowered onto the axon's surface (0 … 1), then the recording one pushed in (0 … 1) */
export function electrodesAt(t: number): { down: number; pierce: number } {
  const o = span("outside").start;
  const i = span("inside").start;
  return { down: ramp(t, o + 0.6, o + 2.6), pierce: ramp(t, i + 2.0, i + 2.5) };
}
/** the moment the recording electrode is inside */
export const PIERCE_AT = span("inside").start + 2.4;
/** the membrane potential the oscilloscope shows (mV): 0 until the electrode is in, then −70 */
export function potentialAt(t: number): number {
  return -70 * ramp(t, PIERCE_AT - 0.08, PIERCE_AT + 0.12);
}
/** the oscilloscope's sweep: from the electrodes down to the end of the phase */
export const SWEEP = { t0: span("outside").start, t1: span("resting").end };

/** the membrane step by step: the charges shown on either side (0 … 1), the leaks running, the pump running */
export function membraneAt(t: number): { charges: number; leaks: boolean; pump: boolean } {
  const i = span("ions").start;
  return { charges: ramp(t, i + 3.5, i + 5), leaks: t >= i + 5.5, pump: t >= span("pump").start + 0.8 };
}
/** the leaks: each a K⁺ leaving through a K⁺ channel, or a Na⁺ entering through the Na⁺ channel, now (0 … 1 across) */
export const K_EVERY = 1.05;
export const NA_EVERY = 3.4;
export const LEAK_TRIP = 1.1;
export function leaksAt(t: number): { k: { ch: number; f: number }[]; na: number[] } {
  const k: { ch: number; f: number }[] = [];
  const na: number[] = [];
  const t0 = span("ions").start + 5.5;
  if (t < t0 || t > span("resting").end) return { k, na };
  const u = t - t0;
  for (let n = Math.max(0, Math.floor((u - LEAK_TRIP) / K_EVERY)); n * K_EVERY <= u; n++) {
    const f = (u - n * K_EVERY) / LEAK_TRIP;
    if (f >= 0 && f <= 1) k.push({ ch: n % 2, f });
  }
  for (let n = Math.max(0, Math.floor((u - 0.8 - LEAK_TRIP * 1.4) / NA_EVERY)); n * NA_EVERY + 0.8 <= u; n++) {
    const f = (u - 0.8 - n * NA_EVERY) / (LEAK_TRIP * 1.4);
    if (f >= 0 && f <= 1) na.push(f);
  }
  return { k, na };
}
/** the pump's cycle (seconds) and where in its cycle it is now (0 … 1), −1 when it is not shown working */
export const PUMP_CYCLE = 4.0;
export function pumpAt(t: number): number {
  const p = span("pump").start + 0.8;
  if (t < p || t > span("resting").end) return -1;
  return ((t - p) % PUMP_CYCLE) / PUMP_CYCLE;
}

// ── the action potential: a shock on the bench, the spike on the oscilloscope, then the membrane slowed right down ──

/** the stimulating electrodes put on (0 … 1) */
export function stimulatorAt(t: number): number {
  const a = span("stimulator").start;
  return ramp(t, a + 0.8, a + 3.0);
}
/** the shock */
export const SHOCK_AT = span("spike").start + 1.5;
/** milliseconds into the action potential the lesson is at (0 before the shock); the membrane steps replay it slowly */
export function apMsAt(t: number): number {
  const d = span("depol");
  const r = span("repol");
  const h = span("hyper");
  if (t < SHOCK_AT) return 0;
  if (t < d.start) return 5 * seg(t, SHOCK_AT, SHOCK_AT + 6);
  if (t < r.start) return 0.3 + 0.7 * seg(t, d.start + 1, d.start + 10);
  if (t < h.start) return 1.0 + 0.9 * seg(t, r.start + 1, r.start + 9);
  if (t < h.end) return 1.9 + 2.5 * seg(t, h.start + 0.5, h.start + 8.5);
  return 4.4;
}
/** the membrane potential (mV) at ms milliseconds after the shock */
export function apMv(ms: number): number {
  if (ms < 0.5) return -70;
  if (ms < 1.0) {
    const k = (ms - 0.5) / 0.5;
    return -70 + 100 * (k < 0.25 ? 0.15 * (k / 0.25) : 0.15 + 0.85 * smoothK((k - 0.25) / 0.75));
  }
  if (ms < 1.9) return 30 - 100 * smoothK((ms - 1.0) / 0.9);
  if (ms < 2.5) return -70 - 10 * smoothK((ms - 1.9) / 0.6);
  if (ms < 4.2) return -80 + 10 * smoothK((ms - 2.5) / 1.7);
  return -70;
}
const smoothK = (x: number) => {
  const k = Math.min(1, Math.max(0, x));
  return k * k * (3 - 2 * k);
};
/** the shock's artefact on the oscilloscope (a small blip at the shock) */
export const artefact = (ms: number) => 14 * Math.exp(-Math.pow((ms - 0.05) / 0.03, 2));
/** the voltage-gated channels at ms: the Na⁺ channel's gate open (0 … 1) and its inactivation (0 … 1), the K⁺ channel open */
export function gatesAt(ms: number): { m: number; h: number; k: number } {
  return {
    m: ramp(ms, 0.55, 0.75) * (1 - ramp(ms, 2.6, 3.0)),
    h: ramp(ms, 0.95, 1.15) * (1 - ramp(ms, 2.8, 3.4)),
    k: ramp(ms, 0.85, 1.15) * (1 - ramp(ms, 2.4, 3.8)),
  };
}
/** the ions passing through the voltage-gated channels now (0 … 1 across: Na⁺ outside → inside, K⁺ inside → outside) */
export const FLOW_EVERY = 0.11;
export const FLOW_TRIP = 1.7;
export function flowsAt(t: number): { na: number[]; k: number[] } {
  const na: number[] = [];
  const k: number[] = [];
  const t0 = span("depol").start;
  const t1 = span("hyper").end;
  if (t < t0 || t > t1 + FLOW_TRIP) return { na, k };
  for (let n = Math.max(0, Math.floor((t - t0 - FLOW_TRIP) / FLOW_EVERY)); t0 + n * FLOW_EVERY <= Math.min(t, t1); n++) {
    const e = t0 + n * FLOW_EVERY;
    const f = (t - e) / FLOW_TRIP;
    if (f < 0 || f > 1) continue;
    const g = gatesAt(apMsAt(e));
    if (g.m * (1 - g.h) > 0.5) na.push(f);
    if (g.k > 0.75 || (g.k > 0.25 && n % 3 === 0)) k.push(f);
  }
  return { na, k };
}

// ── the propagation: a bare fibre and a myelinated one (a diagram; along the fibres 1 unit = 1 mm) ──

/** the nodes of Ranvier along the myelinated fibre, the sheaths' centres between them; the fibres run from −31 to 29 */
export const NODES = [-21, -11, -1, 9, 19];
export const SHEATHS = [-26, -16, -6, 4, 14, 24];
export const FIBRE = { from: -31, to: 29 };
/** where both are stimulated, where the two recording electrodes touch (d = 30 mm) */
export const PROP_STIM = -21;
export const PROP_R = [-11, 19];
export const PROP_END = 28;
/** speeds in mm per ms (= m/s) */
export const V_BARE = 1;
export const V_MYEL = 100;
/** the race's shock, and how long each impulse takes to cross (slowed: the myelinated one shown 100 × slower than the bare
 *  one would be, the counters give the real times) */
export const RACE_SHOT = span("race").start + 2.5;
const BARE_RUN = 11;
const MYEL_RUN = 1.4;

/** how the two fibres are laid out: alone and big in their own step, one above the other in the race */
export function propLayout(t: number): { bare: { show: number; y: number; s: number }; myel: { show: number; y: number; s: number } } {
  const r = span("race").start;
  const k = ramp(t, r, r + 1.5);
  const inSalt = t >= span("saltatory").start;
  return {
    bare: { show: inSalt ? k : 1, y: inSalt ? lerp(18, 7.5, k) : 0, s: inSalt ? 0.85 : 1 },
    myel: { show: inSalt ? 1 : 0, y: lerp(0, -5.5, k), s: lerp(1, 0.85, k) },
  };
}

/** the bare fibre's impulse: the front of the active zone (mm along the fibre), or null when there is none */
export function bareFrontAt(t: number): number | null {
  const l = span("local");
  if (t >= l.start && t < l.end) {
    const u = seg(t, l.start + 1.5, l.end - 0.3);
    return u > 0 ? lerp(PROP_STIM, PROP_END + 6, u) : null;
  }
  if (t >= RACE_SHOT && t < span("propagation").end) {
    const x = PROP_STIM + (PROP_END + 6 - PROP_STIM) * ((t - RACE_SHOT) / BARE_RUN);
    return x <= PROP_END + 6 ? x : null;
  }
  return null;
}

/** the myelinated fibre's impulse: the node firing (−1 none), how far into the jump to the next (0 … 1), and the front
 *  (mm, for the counters) */
export const JUMP = 2.2;
export function myelAt(t: number): { node: number; u: number; x: number | null } {
  const s = span("saltatory");
  if (t >= s.start && t < s.end) {
    const f = (t - s.start - 1.5) / JUMP;
    if (f < 0) return { node: -1, u: 0, x: null };
    const node = Math.floor(f);
    return node < NODES.length ? { node, u: f - node, x: NODES[node] } : { node: -1, u: 0, x: null };
  }
  if (t >= RACE_SHOT && t < span("propagation").end) {
    const x = PROP_STIM + (PROP_END - PROP_STIM) * ((t - RACE_SHOT) / MYEL_RUN);
    if (x > PROP_END + 2) return { node: -1, u: 0, x: null };
    let node = -1;
    NODES.forEach((n, i) => {
      if (x >= n) node = i;
    });
    const next = NODES[node + 1] ?? PROP_END;
    return { node, u: node < 0 ? 0 : (x - NODES[node]) / (next - NODES[node]), x };
  }
  return { node: -1, u: 0, x: null };
}

/** the real time since the shock (ms) the race's counters show, each stopping at the second electrode */
export function raceMsAt(t: number): { bare: number; myel: number } | null {
  if (t < RACE_SHOT || t >= span("propagation").end) return null;
  const run = (dur: number, end: number) => Math.min(PROP_R[1], PROP_STIM + (end - PROP_STIM) * ((t - RACE_SHOT) / dur)) - PROP_STIM;
  return { bare: run(BARE_RUN, PROP_END + 6) / V_BARE, myel: run(MYEL_RUN, PROP_END) / V_MYEL };
}
/** when each impulse reaches each recording electrode (seconds of the lesson) */
export const ARRIVE = {
  bare: PROP_R.map((x) => RACE_SHOT + (BARE_RUN * (x - PROP_STIM)) / (PROP_END + 6 - PROP_STIM)),
  myel: PROP_R.map((x) => RACE_SHOT + (MYEL_RUN * (x - PROP_STIM)) / (PROP_END - PROP_STIM)),
};

// ── the stimulation bench: the lesson's own runs (the student's replace them on the bench) ──

export interface StimRun {
  at: number;
  prep: "fibre" | "nerve" | "receptor";
  volts: number;
  dur: number;
  shocks: 1 | 2;
  gap: number;
  weight: number;
}
/** how long a run's sweep takes to draw (s): 8 ms for a shock, 1 s of a stretch slowed ×3 */
export const RUN_DRAW = { shock: 1.6, stretch: 3.2 };
const run = (step: string, dt: number, r: Partial<StimRun>): StimRun => ({ at: span(step).start + dt, prep: "fibre", volts: 0, dur: 1, shocks: 1, gap: 3, weight: 0, ...r });
export const LESSON_RUNS: Record<string, StimRun[]> = {
  threshold: [run("threshold", 2, { volts: 0.5 }), run("threshold", 5.5, { volts: 0.9 }), run("threshold", 9, { volts: 1.3 })],
  allornone: [run("allornone", 1.5, { volts: 2 }), run("allornone", 4.5, { volts: 3.5 }), run("allornone", 7.5, { volts: 5 })],
  refractory: [run("refractory", 1.5, { volts: 3, shocks: 2, gap: 5.5 }), run("refractory", 5, { volts: 3, shocks: 2, gap: 2.8 }), run("refractory", 8.5, { volts: 3, shocks: 2, gap: 1 })],
  recruitment: [0.8, 1.3, 1.8, 2.4, 3.1, 4, 5].map((v, i) => run("recruitment", 1.2 + 1.6 * i, { prep: "nerve", volts: v })),
  coding: [10, 20, 40].map((w, i) => run("coding", 1 + 4 * i, { prep: "receptor", weight: w })),
};
/** the step of the bench at t (null outside the phase) */
export function stimStepAt(t: number): string | null {
  for (const id of ["coding", "recruitment", "refractory", "allornone", "threshold"]) {
    const s = span(id);
    if (t >= s.start && t < s.end) return id;
  }
  return null;
}
