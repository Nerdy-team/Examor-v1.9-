import type { Phase, Step, Tx } from "../../core/lesson";
import { ramp } from "../../core/math";

// Photosynthesis, lesson 2 — the light phase (3AS, domain II, unit 1): the lesson's time line (seconds at ×1). Phase 1,
// where the O₂ comes from: Ruben's two flasks of Chlorella (water or CO₂ marked with ¹⁸O), the O₂ measured, then
// photosystem II splitting water. Phase 2, an acceptor for the electrons: Hill's isolated chloroplasts give off O₂
// without CO₂ when they have Fe³⁺ to take the electrons; then the electrons' path along the chain to NADP⁺. Phase 3, the
// H⁺ gradient makes ATP: Jagendorf's thylakoids soaked at pH 4 make ATP in the dark once moved to pH 8; ATP synthase up
// close; then, in the light, the chain pumping H⁺ into the lumen and the synthase making ATP. Phase 4, the whole light
// phase running, each part lit in turn, then one electron followed along the Z. Phase 5, the end: the whole chloroplast,
// ATP and NADPH going off into the stroma toward the Calvin cycle, and the balance of the light phase.

interface Spec {
  id: string;
  dur: number;
  name: Tx;
  short: Tx;
  steps?: { id: string; dur: number; name: Tx }[];
}

const SPEC: Spec[] = [
  {
    id: "oxygen",
    dur: 41,
    name: { en: "Where the O₂ comes from", fr: "L'origine de l'O₂", ar: "مصدر ⁦O₂⁩ المطروح" },
    short: { en: "O₂", fr: "O₂", ar: "مصدر الأكسجين" },
    steps: [
      { id: "rubensetup", dur: 9, name: { en: "Ruben (1941): Chlorella with water or CO₂ marked with ¹⁸O", fr: "Ruben (1941) : des chlorelles avec de l'eau ou du CO₂ marqué à l'¹⁸O", ar: "روبن (⁦1941⁩): كلوريلا مع ماء أو ⁦CO₂⁩ موسوم بـ ⁦¹⁸O⁩" } },
      { id: "rubenrun", dur: 12, name: { en: "In the light, the algae give off O₂: its oxygen is measured", fr: "À la lumière, les algues dégagent de l'O₂ : on mesure son oxygène", ar: "في الضوء، تطرح الطحالب ⁦O₂⁩: يُقاس الأكسجين فيه" } },
      { id: "rubenresult", dur: 6, name: { en: "Only the O₂ of the marked water carries ¹⁸O: the O₂ comes from water", fr: "Seul l'O₂ de l'eau marquée porte l'¹⁸O : l'O₂ vient de l'eau", ar: "وحده ⁦O₂⁩ في وسط الماء الموسوم يحمل ⁦¹⁸O⁩: مصدر ⁦O₂⁩ هو الماء" } },
      { id: "splitting", dur: 14, name: { en: "Photosystem II splits water: 2 H₂O → O₂ + 4 H⁺ + 4 e⁻", fr: "Le photosystème II décompose l'eau : 2 H₂O → O₂ + 4 H⁺ + 4 e⁻", ar: "التحلل الضوئي للماء في النظام الضوئي الثاني: ⁦2 H₂O → O₂ + 4 H⁺ + 4 e⁻⁩" } },
    ],
  },
  {
    id: "acceptor",
    dur: 45,
    name: { en: "An acceptor for the electrons", fr: "Un accepteur pour les électrons", ar: "مستقبل للإلكترونات" },
    short: { en: "Hill", fr: "Hill", ar: "تجربة هيل" },
    steps: [
      { id: "hillsetup", dur: 7, name: { en: "Hill (1937): isolated chloroplasts, in a medium without CO₂", fr: "Hill (1937) : des chloroplastes isolés, dans un milieu sans CO₂", ar: "هيل (⁦1937⁩): صانعات خضراء معزولة في وسط خالٍ من ⁦CO₂⁩" } },
      { id: "hillrun", dur: 16, name: { en: "Dark, then light, then Fe³⁺ is added, then dark again: the O₂ is measured", fr: "Obscurité, puis lumière, puis ajout de Fe³⁺, puis obscurité : on mesure l'O₂", ar: "ظلام ثم ضوء ثم إضافة ⁦Fe³⁺⁩ ثم ظلام: يُقاس ⁦O₂⁩" } },
      { id: "hillresult", dur: 6, name: { en: "In light, O₂ is given off only with an acceptor (Fe³⁺ → Fe²⁺), even without CO₂", fr: "À la lumière, l'O₂ n'est dégagé qu'avec un accepteur (Fe³⁺ → Fe²⁺), même sans CO₂", ar: "في الضوء، لا يُطرح ⁦O₂⁩ إلا بوجود مستقبل (⁦Fe³⁺ → Fe²⁺⁩)، حتى بدون ⁦CO₂⁩" } },
      { id: "electronpath", dur: 16, name: { en: "In the chloroplast, the electrons go along a chain to NADP⁺, the natural acceptor", fr: "Dans le chloroplaste, les électrons suivent une chaîne jusqu'au NADP⁺, l'accepteur naturel", ar: "في الصانعة، تنتقل الإلكترونات عبر سلسلة حتى ⁦NADP⁺⁩، المستقبل الطبيعي" } },
    ],
  },
  {
    id: "gradient",
    dur: 45,
    name: { en: "The H⁺ gradient makes ATP", fr: "Le gradient de H⁺ produit l'ATP", ar: "تدرج ⁦H⁺⁩ يُنتج ⁦ATP⁩" },
    short: { en: "ATP", fr: "ATP", ar: "تجربة جاجندورف" },
    steps: [
      { id: "jagsoak", dur: 9, name: { en: "Jagendorf (1966): thylakoids soak in the dark in an acid bath (pH 4): H⁺ go in", fr: "Jagendorf (1966) : des thylakoïdes trempent à l'obscurité dans un bain acide (pH 4) : les H⁺ y entrent", ar: "جاجندورف (⁦1966⁩): تُغمر تيلاكويدات في الظلام في وسط حمضي (⁦pH 4⁩): تدخلها ⁦H⁺⁩" } },
      { id: "jagtransfer", dur: 12, name: { en: "Moved, still in the dark, with ADP + Pi: at pH 8 ATP is made; at pH 4, none", fr: "Transférés, toujours à l'obscurité, avec ADP + Pi : à pH 8 de l'ATP est produit ; à pH 4, aucun", ar: "تُنقل في الظلام مع ⁦ADP + Pi⁩: في ⁦pH 8⁩ يُنتج ⁦ATP⁩، وفي ⁦pH 4⁩ لا شيء" } },
      { id: "jagzoom", dur: 10, name: { en: "ATP synthase: the H⁺ going out turn it, and it makes ATP from ADP + Pi", fr: "L'ATP synthase : les H⁺ qui sortent la font tourner, elle fait de l'ATP à partir d'ADP + Pi", ar: "إنزيم ⁦ATP⁩ سنتاز: يديره خروج ⁦H⁺⁩ فيركّب ⁦ATP⁩ من ⁦ADP + Pi⁩" } },
      { id: "pumping", dur: 14, name: { en: "In the light, the chain piles H⁺ up in the lumen; they go back out through ATP synthase", fr: "À la lumière, la chaîne accumule les H⁺ dans la lumière du thylakoïde ; ils ressortent par l'ATP synthase", ar: "في الضوء، تُراكم السلسلة ⁦H⁺⁩ في تجويف التيلاكويد، فتخرج عبر إنزيم ⁦ATP⁩ سنتاز" } },
    ],
  },
  {
    id: "whole",
    dur: 30,
    name: { en: "The whole light phase", fr: "La phase photochimique en entier", ar: "المرحلة الكيموضوئية كاملة" },
    short: { en: "Whole", fr: "Ensemble", ar: "الحصيلة" },
    steps: [
      { id: "together", dur: 16, name: { en: "All together: water split, electrons to NADP⁺, H⁺ out through ATP synthase", fr: "Tout ensemble : l'eau décomposée, les électrons jusqu'au NADP⁺, les H⁺ ressortant par l'ATP synthase", ar: "كل شيء معاً: تحلل الماء، الإلكترونات حتى ⁦NADP⁺⁩، خروج ⁦H⁺⁩ عبر إنزيم ⁦ATP⁩ سنتاز" } },
      { id: "zfollow", dur: 14, name: { en: "One electron, from water to NADP⁺, lifted twice by light: the Z scheme", fr: "Un électron, de l'eau au NADP⁺, élevé deux fois par la lumière : le schéma en Z", ar: "إلكترون واحد من الماء إلى ⁦NADP⁺⁩، يرفعه الضوء مرتين: المخطط ⁦Z⁩" } },
    ],
  },
  {
    id: "end",
    dur: 22,
    name: { en: "What the light phase makes", fr: "Le bilan de la phase photochimique", ar: "حصيلة المرحلة الكيموضوئية" },
    short: { en: "Balance", fr: "Bilan", ar: "الحصيلة" },
    steps: [
      { id: "pullback", dur: 10, name: { en: "In the chloroplast: ATP and NADPH go off into the stroma, toward the Calvin cycle", fr: "Dans le chloroplaste : l'ATP et le NADPH partent dans le stroma, vers le cycle de Calvin", ar: "في الصانعة: ينطلق ⁦ATP⁩ و⁦NADPH⁩ في الحشوة نحو حلقة كالفن" } },
      { id: "balance", dur: 12, name: { en: "The balance of the light phase", fr: "Le bilan de la phase photochimique", ar: "معادلة حصيلة المرحلة الكيموضوئية" } },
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
  oxygen: "ruben",
  rubensetup: "ruben",
  rubenrun: "ruben",
  rubenresult: "ruben",
  splitting: "psii",
  acceptor: "hill",
  hillsetup: "hill",
  hillrun: "hill",
  hillresult: "hill",
  electronpath: "membrane",
  gradient: "jagendorf",
  jagsoak: "jagendorf",
  jagtransfer: "jagendorf",
  jagzoom: "synthase",
  pumping: "membrane",
  whole: "membrane",
  together: "membrane",
  zfollow: "membrane",
  end: "chloroplast",
  pullback: "chloroplast",
  balance: "chloroplast",
};

/** lit from a to b (seconds into a step), coming and going in half a second */
const bump = (t: number, a: number, b: number) => ramp(t, a, a + 0.5) * (1 - ramp(t, b - 0.5, b));

/** each part lit in turn, while its step is on: [step, from, to] (seconds into the step) */
const LIT: Record<string, [string, number, number][]> = {
  granum: [["pullback", 0.5, 3]],
  stroma: [["pullback", 2.6, 5]],
  calvincycle: [["pullback", 7.4, 9.8]],
  lightbalance: [["balance", 0.5, 11.8]],
  chlorella: [["rubensetup", 0.5, 3]],
  flaskwater: [
    ["rubensetup", 2.5, 5.5],
    ["rubenresult", 0.5, 5.5],
  ],
  flaskco2: [["rubensetup", 5, 8.5]],
  heavyoxygen: [["rubensetup", 3, 8.5]],
  lamp: [
    ["rubenrun", 0.3, 2.5],
    ["hillsetup", 3.5, 5],
  ],
  o2: [
    ["rubenrun", 2.5, 6],
    ["rubenresult", 0.5, 5.5],
    ["splitting", 10, 13.5],
    ["together", 2.2, 4.2],
    ["balance", 5.4, 7.2],
  ],
  massspec: [["rubenrun", 7, 11.5]],
  psii: [
    ["splitting", 0.3, 2],
    ["electronpath", 0.3, 2.2],
    ["together", 0.5, 2.5],
  ],
  photon: [
    ["splitting", 1.5, 3],
    ["electronpath", 0.6, 1.8],
    ["electronpath", 8.6, 9.8],
    ["pullback", 0.5, 2.5],
  ],
  p680: [["splitting", 2, 4]],
  electron: [
    ["splitting", 3.5, 6],
    ["electronpath", 1.8, 3.2],
    ["zfollow", 0.3, 13.6],
  ],
  isolated: [["hillsetup", 0.5, 3]],
  o2probe: [["hillsetup", 2.5, 4.5]],
  ferric: [
    ["hillsetup", 4.5, 6.8],
    ["hillresult", 0.5, 5.5],
  ],
  bicarbonate: [["hillsetup", 5.5, 6.9]],
  o2curve: [
    ["hillrun", 1, 15],
    ["hillresult", 0.5, 5.5],
  ],
  pq: [
    ["electronpath", 3.2, 5],
    ["pumping", 3, 5.5],
    ["together", 3.6, 5.6],
  ],
  b6f: [
    ["electronpath", 4.8, 6.6],
    ["pumping", 3, 5.5],
    ["together", 4.2, 6.2],
  ],
  pc: [
    ["electronpath", 6.4, 8.2],
    ["together", 5.6, 7.6],
  ],
  psi: [
    ["electronpath", 8, 10],
    ["together", 7, 9],
  ],
  fd: [
    ["electronpath", 9.8, 11.6],
    ["together", 8.4, 10.4],
  ],
  fnr: [
    ["electronpath", 11.4, 13],
    ["together", 9.4, 11.4],
  ],
  nadph: [
    ["electronpath", 12.8, 15.6],
    ["together", 10.4, 12.4],
    ["pullback", 6, 8.2],
  ],
  thylakoids: [["jagsoak", 0.5, 3]],
  bath4: [["jagsoak", 2.5, 8.5]],
  beaker8: [["jagtransfer", 3, 7]],
  beaker4: [["jagtransfer", 6.5, 10]],
  atpmeter: [["jagtransfer", 8.5, 11.8]],
  cf0: [["jagzoom", 0.5, 3.5]],
  cf1: [["jagzoom", 3.5, 6.5]],
  adp: [["jagzoom", 6, 9.8]],
  proton: [
    ["splitting", 10.5, 13.8],
    ["jagsoak", 3, 8],
    ["pumping", 1, 6],
    ["together", 11.8, 13.8],
  ],
  atpsynthase: [
    ["pumping", 6, 9.5],
    ["together", 12.8, 14.8],
  ],
  atp: [
    ["jagtransfer", 7, 11.8],
    ["jagzoom", 7, 9.8],
    ["pumping", 9.5, 13.8],
    ["together", 13.8, 15.8],
    ["pullback", 5.4, 7.6],
  ],
  oec: [["splitting", 5.5, 7.5]],
  mncluster: [["splitting", 6, 8]],
  water: [
    ["splitting", 7.5, 10],
    ["together", 1, 3.2],
    ["balance", 0.8, 2.6],
  ],
};

/** how much the lesson lights a part at time t */
export function litAt(id: string, t: number): number {
  let k = 0;
  for (const [step, a, b] of LIT[id] ?? []) {
    const s = span(step);
    if (t >= s.start && t < s.end) k = Math.max(k, bump(t - s.start, a, b));
  }
  return k;
}

/** the lamp on the flasks */
export const lampAt = (t: number) => ramp(t, span("rubenrun").start + 0.3, span("rubenrun").start + 1);
/** the O₂ given off and collected (0 to 1), and the counters' reading shown */
export const collectedAt = (t: number) => ramp(t, span("rubenrun").start + 1.5, span("rubenrun").start + 9);
export const readingAt = (t: number) => ramp(t, span("rubenrun").start + 7, span("rubenrun").start + 8);

/** the water splitting at PSII, seconds into its step (outside it: 0 before, all done after) */
export function splitT(t: number): number {
  const s = span("splitting");
  return Math.min(Math.max(t - s.start, 0), s.end - s.start);
}
/** the four photons: when each hits (seconds into the splitting step) */
export const PHOTON_AT = [1.6, 3.4, 5.2, 7];
/** the O₂ formed and let go, the H⁺ set free */
export const O2_AT = 9.2;

/** Hill's run: its 12 minutes, time-lapsed over the run step (0 before, 12 after) */
export const HILL_MIN = 12;
export function hillMinAt(t: number): number {
  const s = span("hillrun");
  const k = (t - (s.start + 1)) / (s.end - s.start - 2);
  return Math.min(Math.max(k, 0), 1) * HILL_MIN;
}

/** the electron's trip along the chain, node by node (seconds into the electron-path step): P680, P680* (light),
 *  pheophytin, plastoquinone, b6f, plastocyanin, P700, P700* (light), ferredoxin, the reductase, NADP⁺ */
export const TRIP_AT = [0.6, 1.4, 2.4, 4.2, 5.6, 7.2, 8.6, 9.6, 11, 12.2, 13.2];
/** where the electron is along the Z (a node index, fractional between two; −1 before it starts) */
export function tripAt(t: number): number {
  const first = span("electronpath").start;
  const again = span("zfollow").start;
  if (t < first) return -1;
  const s = t - (t >= again ? again : first);
  if (s >= TRIP_AT[TRIP_AT.length - 1]) return TRIP_AT.length - 1;
  if (s < TRIP_AT[0]) return 0;
  for (let i = 1; i < TRIP_AT.length; i++) if (s < TRIP_AT[i]) return i - 1 + (s - TRIP_AT[i - 1]) / (TRIP_AT[i] - TRIP_AT[i - 1]);
  return TRIP_AT.length - 1;
}
/** NADP⁺ turned to NADPH at the end of the trip */
export const nadphAt = (t: number) => ramp(t, span("electronpath").start + 13.2, span("electronpath").start + 14.6);

/** Jagendorf: the H⁺ going into the thylakoids in the acid bath (0 to 1) */
export const soakAt = (t: number) => ramp(t, span("jagsoak").start + 1.5, span("jagsoak").start + 8);
/** the thylakoids moved to the two beakers, and the H⁺ going out of those at pH 8 (ATP made) */
export const moveAt = (t: number) => ramp(t, span("jagtransfer").start + 0.4, span("jagtransfer").start + 3);
export const outflowAt = (t: number) => ramp(t, span("jagtransfer").start + 3.5, span("jagtransfer").start + 10.5);
/** ATP synthase up close turning (0 still, 1 at full speed) */
export const synthAt = (t: number) => ramp(t, span("jagzoom").start + 0.5, span("jagzoom").start + 2);
/** the H⁺ piled up in the lumen by the chain in the light (0 none, 1 full), and the synthase turning */
export const lumenAt = (t: number) => ramp(t, span("pumping").start + 1, span("pumping").start + 8);
export const turningAt = (t: number) => ramp(t, span("pumping").start + 6, span("pumping").start + 7.5);

/** the light phase in the whole chloroplast, from the pull-back on */
export const endFlowAt = (t: number) => ramp(t, span("pullback").start + 0.5, span("pullback").start + 2.5);
/** the balance written term by term (0 nothing, 1 all) */
export const balanceAt = (t: number) => ramp(t, span("balance").start + 0.6, span("balance").start + 9);
