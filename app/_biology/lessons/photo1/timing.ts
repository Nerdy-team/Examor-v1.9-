import type { Phase, Step, Tx } from "../../core/lesson";
import { ramp } from "../../core/math";

// Photosynthesis, lesson 1 — the chloroplast and its pigments (3AS, domain II, unit 1): the lesson's time line (seconds
// at ×1). Phase 1, where photosynthesis happens: a green plant in the light, its leaf cut across (its tissues, the gases
// through the stomata, water in the xylem), one palisade cell and its chloroplasts. Phase 2, one chloroplast cut open: its
// envelope, the stroma and what it holds, the grana of thylakoids and the lamellae between them. Phase 3, the pigments
// separated on a lab bench: leaves ground, the extract filtered, put on a paper strip, the solvent climbing, four bands.
// Phase 4, light and the pigments: white light through a prism and through the extract (the absorption spectrum), then
// Engelmann's alga and bacteria (the action spectrum). Phase 5, the pigments in the photosystems: the thylakoid membrane,
// one photosystem (antenna and reaction centre), the energy passed on to the centre and its electron given away, then
// the chlorophyll molecule.

interface Spec {
  id: string;
  dur: number;
  name: Tx;
  short: Tx;
  steps?: { id: string; dur: number; name: Tx }[];
}

const SPEC: Spec[] = [
  {
    id: "site",
    dur: 49,
    name: { en: "Where photosynthesis happens", fr: "Le siège de la photosynthèse", ar: "مقر التركيب الضوئي" },
    short: { en: "Site", fr: "Siège", ar: "المقر" },
    steps: [
      { id: "plantlight", dur: 10, name: { en: "A green plant in the light: its leaves catch the light", fr: "Une plante verte à la lumière : ses feuilles captent la lumière", ar: "نبتة خضراء في الضوء: تلتقط أوراقها الضوء" } },
      { id: "leafcut", dur: 15, name: { en: "The leaf cut across: its tissues", fr: "La feuille en coupe transversale : ses tissus", ar: "مقطع عرضي في الورقة: أنسجتها" } },
      { id: "gasflow", dur: 10, name: { en: "CO₂ comes in through the stomata, O₂ goes out; water comes up the xylem", fr: "Le CO₂ entre par les stomates, l'O₂ sort ; l'eau monte par le xylème", ar: "يدخل ⁦CO₂⁩ عبر الثغور ويخرج ⁦O₂⁩؛ ويصعد الماء عبر الخشب" } },
      { id: "palisadecell", dur: 14, name: { en: "A palisade cell: its chloroplasts line the walls, toward the light", fr: "Une cellule palissadique : ses chloroplastes bordent les parois, vers la lumière", ar: "خلية عمادية: تصطف صانعاتها الخضراء على الجدران نحو الضوء" } },
    ],
  },
  {
    id: "chloroplast",
    dur: 46,
    name: { en: "The chloroplast, cut open", fr: "Le chloroplaste en coupe", ar: "الصانعة الخضراء في مقطع" },
    short: { en: "Chloroplast", fr: "Chloroplaste", ar: "الصانعة" },
    steps: [
      { id: "chloroopen", dur: 9, name: { en: "One chloroplast, opened: its front half comes off", fr: "Un chloroplaste ouvert : sa moitié avant se retire", ar: "صانعة خضراء تُفتح: يُنزع نصفها الأمامي" } },
      { id: "envelope", dur: 10, name: { en: "The envelope: two membranes, a thin space between them", fr: "L'enveloppe : deux membranes, un espace étroit entre elles", ar: "الغلاف: غشاءان بينهما فراغ ضيق" } },
      { id: "stromaparts", dur: 13, name: { en: "The stroma and what it holds: ribosomes, DNA, starch, plastoglobules", fr: "Le stroma et son contenu : ribosomes, ADN, amidon, plastoglobules", ar: "الحشوة ومحتواها: ريبوزومات و⁦ADN⁩ ونشاء وكريات دهنية" } },
      { id: "thylakoids", dur: 14, name: { en: "Grana: stacks of thylakoids, joined by lamellae", fr: "Les granums : des piles de thylakoïdes, reliées par des lamelles", ar: "البذيرات: أكوام من التيلاكويدات تربطها صفائح" } },
    ],
  },
  {
    id: "pigments",
    dur: 54,
    name: { en: "Separating the pigments", fr: "La séparation des pigments", ar: "فصل الأصبغة" },
    short: { en: "Pigments", fr: "Pigments", ar: "الأصبغة" },
    steps: [
      { id: "grind", dur: 12, name: { en: "Green leaves ground with sand and acetone", fr: "Des feuilles vertes broyées avec du sable et de l'acétone", ar: "تُسحق أوراق خضراء مع الرمل والأسيتون" } },
      { id: "filter", dur: 8, name: { en: "Filtered: the crude pigment extract", fr: "La filtration : la solution brute de pigments", ar: "الترشيح: المحلول الخام للأصبغة" } },
      { id: "spot", dur: 9, name: { en: "A drop of extract, again and again, on the starting line", fr: "Une goutte d'extrait, plusieurs fois, sur la ligne de départ", ar: "قطرة من المستخلص، مرات عدة، على خط الانطلاق" } },
      { id: "migrate", dur: 14, name: { en: "In the solvent, the pigments climb at different speeds", fr: "Dans le solvant, les pigments migrent à des vitesses différentes", ar: "في المذيب، تهاجر الأصبغة بسرعات مختلفة" } },
      { id: "bands", dur: 11, name: { en: "The chromatogram: four pigments", fr: "Le chromatogramme : quatre pigments", ar: "الصورة الكروماتوغرافية: أربعة أصبغة" } },
    ],
  },
  {
    id: "spectrum",
    dur: 52,
    name: { en: "Light and the pigments", fr: "La lumière et les pigments", ar: "الضوء والأصبغة" },
    short: { en: "Spectra", fr: "Spectres", ar: "الأطياف" },
    steps: [
      { id: "prism", dur: 10, name: { en: "White light through a prism: the visible spectrum", fr: "La lumière blanche à travers un prisme : le spectre visible", ar: "الضوء الأبيض عبر موشور: الطيف المرئي" } },
      { id: "absorb", dur: 12, name: { en: "Through the extract, violet-blue and red are held back; green goes through", fr: "À travers l'extrait, le bleu-violet et le rouge sont retenus ; le vert passe", ar: "عبر المستخلص، يُمتص الأزرق البنفسجي والأحمر؛ ويمر الأخضر" } },
      { id: "curve", dur: 9, name: { en: "The absorption spectrum of the pigments", fr: "Le spectre d'absorption des pigments", ar: "طيف امتصاص الأصبغة" } },
      { id: "engelmann", dur: 12, name: { en: "Engelmann (1882): bacteria gather where the alga gives off O₂", fr: "Engelmann (1882) : les bactéries se rassemblent là où l'algue dégage de l'O₂", ar: "تجربة إنجلمان (⁦1882⁩): تتجمع البكتيريا حيث يطرح الطحلب ⁦O₂⁩" } },
      { id: "action", dur: 9, name: { en: "The action spectrum matches the absorption spectrum", fr: "Le spectre d'action correspond au spectre d'absorption", ar: "طيف العمل يوافق طيف الامتصاص" } },
    ],
  },
  {
    id: "photosys",
    dur: 47,
    name: { en: "Pigments in the photosystems", fr: "Les pigments dans les photosystèmes", ar: "الأصبغة في الأنظمة الضوئية" },
    short: { en: "Photosystem", fr: "Photosystème", ar: "النظام الضوئي" },
    steps: [
      { id: "inmembrane", dur: 9, name: { en: "In the thylakoid membrane, the pigments are grouped in photosystems", fr: "Dans la membrane du thylakoïde, les pigments sont groupés en photosystèmes", ar: "في غشاء التيلاكويد، تتجمع الأصبغة في أنظمة ضوئية" } },
      { id: "antenna", dur: 12, name: { en: "A photosystem: an antenna of pigments around a reaction centre", fr: "Un photosystème : une antenne de pigments autour d'un centre réactionnel", ar: "نظام ضوئي: هوائي من الأصبغة حول مركز تفاعل" } },
      { id: "transfer", dur: 8, name: { en: "The light caught is passed from pigment to pigment to the centre", fr: "L'énergie captée passe de pigment en pigment jusqu'au centre", ar: "تنتقل الطاقة الملتقطة من صبغة إلى أخرى حتى المركز" } },
      { id: "centre", dur: 6, name: { en: "The centre's chlorophyll a gives away an electron: light energy becomes chemical energy", fr: "La chlorophylle a du centre cède un électron : l'énergie lumineuse devient énergie chimique", ar: "يفقد اليخضور أ في المركز إلكتروناً: تتحول الطاقة الضوئية إلى طاقة كيميائية" } },
      { id: "molecule", dur: 12, name: { en: "The chlorophyll molecule: a ring round a magnesium atom, and a long tail", fr: "La molécule de chlorophylle : un noyau autour d'un atome de magnésium, et une longue queue", ar: "جزيئة اليخضور: حلقة حول ذرة مغنزيوم، وذيل طويل" } },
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
  site: "plant",
  plantlight: "plant",
  leafcut: "leaf",
  gasflow: "leaf",
  palisadecell: "cell",
  chloroplast: "chloroplast",
  chloroopen: "chloroplast",
  envelope: "chloroplast",
  stromaparts: "chloroplast",
  thylakoids: "chloroplast",
  pigments: "chroma",
  grind: "chroma",
  filter: "chroma",
  spot: "chroma",
  migrate: "chroma",
  bands: "chroma",
  spectrum: "spectrum",
  prism: "spectrum",
  absorb: "spectrum",
  curve: "spectrum",
  engelmann: "engelmann",
  action: "engelmann",
  photosys: "psmembrane",
  inmembrane: "psmembrane",
  antenna: "photosystem",
  transfer: "photosystem",
  centre: "photosystem",
  molecule: "chlorophyll",
};

/** lit from a to b (seconds into a step), coming and going in half a second */
const bump = (t: number, a: number, b: number) => ramp(t, a, a + 0.5) * (1 - ramp(t, b - 0.5, b));

/** each part lit in turn, while its step is on: [step, from, to] (seconds into the step) */
const LIT: Record<string, [string, number, number][]> = {
  sunlight: [["plantlight", 0.5, 3.5]],
  cuticle: [["leafcut", 0.5, 3]],
  epidermis: [["leafcut", 0.5, 3]],
  palisade: [["leafcut", 3, 6]],
  chloroplast: [
    ["leafcut", 4.5, 6.5],
    ["palisadecell", 8.5, 12],
  ],
  spongy: [["leafcut", 6, 8.5]],
  vein: [["leafcut", 8.5, 11.5]],
  xylem: [
    ["leafcut", 9, 11.5],
    ["gasflow", 5.5, 9],
  ],
  phloem: [["leafcut", 9.5, 11.5]],
  guardcell: [
    ["leafcut", 11.5, 14.5],
    ["gasflow", 0.5, 4],
  ],
  cellwall: [["palisadecell", 0.8, 3]],
  plasmamembrane: [["palisadecell", 2, 4]],
  cytoplasm: [["palisadecell", 3.5, 5]],
  vacuole: [["palisadecell", 4.5, 6.8]],
  nucleus: [["palisadecell", 6.5, 8.6]],
  mito: [["palisadecell", 11.6, 13.8]],
  outermembrane: [["envelope", 0.5, 4]],
  intermembrane: [["envelope", 3.5, 6.5]],
  innermembrane: [["envelope", 6, 9.5]],
  stroma: [["stromaparts", 0.5, 3.5]],
  ribosome: [["stromaparts", 3, 5.5]],
  cpdna: [["stromaparts", 5, 7.5]],
  starch: [["stromaparts", 7.5, 10]],
  plastoglobule: [["stromaparts", 10, 12.5]],
  granum: [["thylakoids", 0.5, 4.5]],
  thylakoid: [["thylakoids", 4.5, 10]],
  lamella: [["thylakoids", 10, 13.5]],
  mortar: [["grind", 3.5, 7]],
  acetone: [["grind", 0.5, 3.5]],
  leaf: [
    ["plantlight", 2.5, 8],
    ["grind", 6.5, 9.5],
  ],
  filter: [["filter", 1.5, 4.5]],
  extract: [["filter", 4.5, 8]],
  capillary: [["spot", 1, 4]],
  spotline: [["spot", 4, 8]],
  paper: [["spot", 0.3, 2]],
  chamber: [["migrate", 0.5, 3.5]],
  eluent: [["migrate", 3.5, 7]],
  front: [
    ["migrate", 7.5, 13.5],
    ["bands", 9.5, 11],
  ],
  whitelight: [["prism", 0.5, 3]],
  prismglass: [["prism", 3, 6]],
  spectrumscreen: [
    ["prism", 6, 9.5],
    ["absorb", 6, 11],
  ],
  cuvette: [["absorb", 0.5, 3.5]],
  absorption: [["curve", 0.5, 8.5]],
  spirogyra: [["engelmann", 0.5, 3.5]],
  microspectrum: [["engelmann", 2, 4]],
  bacteria: [["engelmann", 5, 11.5]],
  actionspectrum: [["action", 0.5, 8.5]],
  thylakoidmembrane: [["inmembrane", 0.5, 3.5]],
  photosystem: [
    ["inmembrane", 3, 7],
    ["antenna", 0.3, 2.5],
  ],
  photon: [
    ["inmembrane", 5.5, 8.5],
    ["transfer", 0.3, 2],
  ],
  antenna: [
    ["antenna", 2.5, 5],
    ["transfer", 1.5, 7.5],
  ],
  chla: [
    ["bands", 6.5, 8.5],
    ["antenna", 5, 7],
  ],
  chlb: [
    ["bands", 8.5, 10.5],
    ["antenna", 6.5, 8.5],
  ],
  xanthophyll: [
    ["bands", 4.5, 6.5],
    ["antenna", 8, 9.8],
  ],
  carotene: [
    ["bands", 2.5, 4.5],
    ["antenna", 8, 9.8],
  ],
  reactioncentre: [
    ["antenna", 9.5, 11.8],
    ["centre", 0.3, 3.5],
  ],
  primaryacceptor: [["centre", 2.5, 5.8]],
  electron: [["centre", 2, 5.8]],
  porphyrin: [["molecule", 0.5, 3.5]],
  magnesium: [["molecule", 3.5, 6]],
  phytol: [["molecule", 6, 8.5]],
  sidegroup: [["molecule", 8.5, 11.8]],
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

/** the square cut out of the leaf, shown from the end of the first step */
export const squareAt = (t: number) => ramp(t, span("plantlight").start + 5.5, span("plantlight").start + 6.5);
/** the gases and the water in the leaf, from the step about them on */
export const gasesAt = (t: number) => ramp(t, span("gasflow").start, span("gasflow").start + 1.2);
/** the light on the palisade cell, from the moment its chloroplasts are shown */
export const cellLightAt = (t: number) => ramp(t, span("palisadecell").start + 8, span("palisadecell").start + 9);
/** the chloroplast's front half taken off, in its first step (and off from then on) */
export const openAt = (t: number) => ramp(t, span("chloroopen").start + 3, span("chloroopen").start + 7);
/** the front granum's discs spread apart while the thylakoids are shown, then back */
export function explodeAt(t: number): number {
  const s = span("thylakoids").start;
  return ramp(t, s + 4, s + 5.5) * (1 - ramp(t, s + 9, s + 10.5));
}

/** the cuvette of extract in the light's way (from the second step of the spectra on) */
export const cuvetteAt = (t: number) => ramp(t, span("absorb").start + 0.5, span("absorb").start + 2.8);
/** how far the absorption curve of the extract is drawn, and the pigments' own curves shown under it */
export const curveAt = (t: number) => ramp(t, span("curve").start + 0.5, span("curve").start + 6.5);
export const pigmentCurvesAt = (t: number) => ramp(t, span("curve").start + 6.5, span("curve").start + 8.5);
/** Engelmann's bacteria gathering, and the counts drawn over the absorption curve */
export const gatherAt = (t: number) => ramp(t, span("engelmann").start + 3, span("engelmann").start + 10);
export const barsAt = (t: number) => ramp(t, span("action").start + 0.5, span("action").start + 6);

/** the energy along the antenna to the centre (0 at the pigment hit, 1 at the centre) */
export const hopAt = (t: number) => ramp(t, span("transfer").start + 1.6, span("transfer").start + 7.4);
/** the photon falling on the antenna (0 high above, 1 arrived) */
export const photonAt = (t: number) => ramp(t, span("transfer").start + 0.2, span("transfer").start + 1.6);
/** the electron from the centre to the primary acceptor */
export const electronAt = (t: number) => ramp(t, span("centre").start + 2, span("centre").start + 4.2);
/** chlorophyll a's CH₃ turned to chlorophyll b's CHO */
export const sideAt = (t: number) => ramp(t, span("molecule").start + 9, span("molecule").start + 10.5);
