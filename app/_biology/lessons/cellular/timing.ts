import type { Phase, Step, Tx } from "../../core/lesson";
import { ramp } from "../../core/math";

// The cell-mediated response (3AS, the defence of the self, lesson 3): the lesson's time line (seconds at ×1), built from
// each phase's length. First, the transfer experiment with tuberculosis: mouse A is immunised with BCG (the weakened
// bacillus); its serum is given to mouse B, its T lymphocytes to mouse C; both then receive the virulent bacillus. B
// falls ill, C stays healthy: this immunity is carried by T lymphocytes, not by the serum.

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
    dur: 42,
    name: { en: "Immunity carried by T lymphocytes, not by the serum", fr: "Une immunité transmise par les lymphocytes T, pas par le sérum", ar: "مناعة تنقلها اللمفاويات T وليس المصل" },
    short: { en: "Transfer", fr: "Transfert", ar: "النقل" },
    steps: [
      { id: "bcg", dur: 11, name: { en: "Mouse A receives the BCG (a weakened tuberculosis bacillus)", fr: "La souris A reçoit le BCG (un bacille tuberculeux atténué)", ar: "الفأر A يتلقى لقاح BCG (عصية سل مضعفة)" } },
      { id: "split", dur: 13, name: { en: "A's serum into mouse B, A's T lymphocytes into mouse C", fr: "Le sérum de A à la souris B, les lymphocytes T de A à la souris C", ar: "مصل A للفأر B ولمفاويات T من A للفأر C" } },
      { id: "infect", dur: 9, name: { en: "B and C receive the virulent tuberculosis bacillus", fr: "B et C reçoivent le bacille tuberculeux virulent", ar: "الفأران B و C يتلقيان عصية السل الممرضة" } },
      { id: "result", dur: 9, name: { en: "B falls ill, C is protected: a cell-mediated immunity", fr: "B tombe malade, C est protégée : une immunité à médiation cellulaire", ar: "الفأر B يمرض و C محمي: مناعة ذات وساطة خلوية" } },
    ],
  },
  {
    id: "recognition",
    dur: 34,
    name: { en: "A T8 lymphocyte recognises an infected cell", fr: "Un lymphocyte T8 reconnaît une cellule infectée", ar: "اللمفاوية T8 تتعرف على خلية مصابة" },
    short: { en: "Recognition", fr: "Reconnaissance", ar: "التعرف" },
    steps: [
      { id: "infected", dur: 11, name: { en: "A virus infects a cell: viral peptides appear on its CMH I", fr: "Un virus infecte une cellule : des peptides viraux apparaissent sur son CMH I", ar: "فيروس يصيب خلية: تظهر ببتيدات فيروسية على CMH I" } },
      { id: "lt8", dur: 10, name: { en: "A T8 lymphocyte passes the healthy cell and binds the infected one", fr: "Un lymphocyte T8 passe la cellule saine et se fixe sur la cellule infectée", ar: "لمفاوية T8 تتجاوز الخلية السليمة وترتبط بالخلية المصابة" } },
      { id: "double", dur: 13, name: { en: "Double recognition: the viral peptide and the self CMH I together", fr: "Double reconnaissance : le peptide viral et le CMH I du soi ensemble", ar: "التعرف المزدوج: الببتيد الفيروسي و CMH الذات معا" } },
    ],
  },
  {
    id: "cooperation",
    dur: 61,
    name: { en: "Cooperation between immune cells", fr: "La coopération entre cellules immunitaires", ar: "التعاون بين الخلايا المناعية" },
    short: { en: "Cooperation", fr: "Coopération", ar: "التعاون" },
    steps: [
      { id: "present", dur: 12, name: { en: "A macrophage engulfs the virus and shows its peptides on CMH II", fr: "Un macrophage phagocyte le virus et présente ses peptides sur le CMH II", ar: "بلعمية كبيرة تبتلع الفيروس وتعرض ببتيداته على CMH II" } },
      { id: "lt4", dur: 11, name: { en: "A T4 lymphocyte recognises the presented peptide", fr: "Un lymphocyte T4 reconnaît le peptide présenté", ar: "لمفاوية T4 تتعرف على الببتيد المعروض" } },
      { id: "double4", dur: 12, name: { en: "Double recognition: the TCR on the peptide and CMH II, CD4 on the CMH II", fr: "Double reconnaissance : le TCR sur le peptide et le CMH II, le CD4 sur le CMH II", ar: "التعرف المزدوج: TCR على الببتيد و CMH II و CD4 على CMH II" } },
      { id: "interleukins", dur: 12, name: { en: "The activated T4 lymphocyte releases interleukins", fr: "Le lymphocyte T4 activé libère des interleukines", ar: "اللمفاوية T4 المنشطة تحرر الأنترلوكينات" } },
      { id: "clones", dur: 14, name: { en: "The selected lymphocytes multiply and differentiate", fr: "Les lymphocytes sélectionnés se multiplient et se différencient", ar: "اللمفاويات المنتقاة تتكاثر وتتمايز" } },
    ],
  },
  {
    id: "killing",
    dur: 48,
    name: { en: "The cytotoxic T cell destroys the infected cell", fr: "Le lymphocyte T cytotoxique détruit la cellule infectée", ar: "اللمفاوية T السامة تخرب الخلية المصابة" },
    short: { en: "LTc", fr: "LTc", ar: "LTc" },
    steps: [
      { id: "bind", dur: 10, name: { en: "The LTc binds the infected cell", fr: "Le LTc se fixe sur la cellule infectée", ar: "اللمفاوية LTc ترتبط بالخلية المصابة" } },
      { id: "perforin", dur: 13, name: { en: "Perforin makes pores in the infected cell's membrane", fr: "La perforine forme des pores dans la membrane de la cellule infectée", ar: "البرفورين يشكل ثقوبا في غشاء الخلية المصابة" } },
      { id: "lysis", dur: 11, name: { en: "Water rushes in: the infected cell bursts (lysis)", fr: "L'eau entre : la cellule infectée éclate (lyse)", ar: "يدخل الماء: تنفجر الخلية المصابة (التحلل)" } },
      { id: "specificity", dur: 14, name: { en: "The LTc kills only cells with the same virus and the same CMH", fr: "Le LTc ne tue que les cellules avec le même virus et le même CMH", ar: "اللمفاوية LTc لا تقتل إلا الخلايا ذات نفس الفيروس ونفس CMH" } },
    ],
  },
  {
    id: "hiv",
    dur: 52,
    name: { en: "HIV attacks the T4 lymphocytes", fr: "Le VIH attaque les lymphocytes T4", ar: "فيروس فقدان المناعة يهاجم اللمفاويات T4" },
    short: { en: "HIV", fr: "VIH", ar: "VIH" },
    steps: [
      { id: "structure", dur: 14, name: { en: "HIV, a retrovirus: its envelope, capsid and RNA", fr: "Le VIH, un rétrovirus : son enveloppe, sa capside et son ARN", ar: "فيروس فقدان المناعة، فيروس قهقري: غلافه وقفيصته و ARN" } },
      { id: "entry", dur: 12, name: { en: "Its gp120 binds the CD4 of a T4 lymphocyte: it enters", fr: "Sa gp120 se fixe sur le CD4 d'un lymphocyte T4 : il y entre", ar: "يرتبط gp120 بـ CD4 للمفاوية T4: يدخلها" } },
      { id: "integrate", dur: 13, name: { en: "Its RNA is copied into DNA, which joins the cell's DNA", fr: "Son ARN est copié en ADN, qui s'intègre à l'ADN de la cellule", ar: "يُنسخ ARN إلى ADN يندمج في ADN الخلية" } },
      { id: "budding", dur: 13, name: { en: "New viruses are made and bud out; the T4 lymphocyte dies", fr: "De nouveaux virus sont fabriqués et bourgeonnent ; le lymphocyte T4 meurt", ar: "تُصنع فيروسات جديدة وتتبرعم؛ تموت اللمفاوية T4" } },
    ],
  },
  {
    id: "aids",
    dur: 46,
    name: { en: "From infection to AIDS", fr: "De l'infection au sida", ar: "من الإصابة إلى السيدا" },
    short: { en: "AIDS", fr: "Sida", ar: "السيدا" },
    steps: [
      { id: "primo", dur: 11, name: { en: "Primary infection: the virus multiplies, antibodies appear", fr: "Primo-infection : le virus se multiplie, des anticorps apparaissent", ar: "الإصابة الأولية: يتكاثر الفيروس وتظهر الأجسام المضادة" } },
      { id: "silent", dur: 12, name: { en: "Years without signs: the T4 slowly fall", fr: "Des années sans signes : les LT4 diminuent lentement", ar: "سنوات بدون أعراض: تتناقص اللمفاويات T4 ببطء" } },
      { id: "disease", dur: 12, name: { en: "Below 200 T4 per mm³: AIDS and opportunistic diseases", fr: "Sous 200 LT4 par mm³ : le sida et les maladies opportunistes", ar: "تحت 200 لمفاوية T4 في mm³: السيدا والأمراض الانتهازية" } },
      { id: "collapse", dur: 11, name: { en: "Without T4, no interleukins: immunity collapses", fr: "Sans LT4, pas d'interleukines : l'immunité s'effondre", ar: "بدون LT4 لا أنترلوكينات: تنهار المناعة" } },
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
  transfer: "bench",
  recognition: "infection",
  infected: "infection",
  lt8: "infection",
  double: "synapse",
  cooperation: "presentation",
  present: "presentation",
  lt4: "presentation",
  double4: "synapse4",
  interleukins: "presentation",
  clones: "clones",
  killing: "killing",
  bind: "killing",
  perforin: "pore",
  lysis: "killing",
  specificity: "wells",
  hiv: "hiv",
  structure: "hiv",
  entry: "cycle",
  integrate: "cycle",
  budding: "cycle",
  aids: "aids",
  primo: "aids",
  silent: "aids",
  disease: "aids",
  collapse: "collapse",
};

export const MICE = ["A", "B", "C"] as const;
export type MouseId = (typeof MICE)[number];
/** how ill a mouse is (0 … 1): only B, once the bacillus has had time to act */
export function illAt(m: MouseId, t: number): number {
  if (m !== "B") return 0;
  const u = stepU("result", t);
  return u < 0 ? 0 : ramp(u, 0.6, 3.6);
}

// ── recognition ──
/** the viruses: coming (0 … 1), entering the cell (0 … 1); their copies inside (0 … 1); the viral peptides shown (0 … 1) */
export function infectionAt(t: number): { come: number; enter: number; copies: number; peptides: number } {
  const u = stepU("infected", t);
  if (u < 0) return { come: 0, enter: 0, copies: 0, peptides: 0 };
  return { come: ramp(u, 0.4, 3.4), enter: ramp(u, 3.3, 4.4), copies: ramp(u, 4.4, 7.0), peptides: ramp(u, 7.0, 9.6) };
}

/** the T8 lymphocyte: to the healthy cell (0 … 1), on to the infected one (0 … 1), the flash of recognition */
export function lt8At(t: number): { come: number; go: number; flash: number } {
  const u = stepU("lt8", t);
  if (u < 0) return { come: 0, go: 0, flash: 0 };
  return { come: ramp(u, 0.3, 3.0), go: ramp(u, 4.2, 7.0), flash: ramp(u, 6.8, 7.4) * (1 - ramp(u, 8.0, 9.0)) };
}

/** double recognition: the T8's membrane coming down (0 … 1), the contact's glow, how many parts named (0 … 6) */
export function synapseAt(t: number): { down: number; contact: number; named: number } {
  const u = stepU("double", t);
  if (u < 0) return { down: 1, contact: 0, named: 6 };
  const at = [4.4, 5.7, 7.0, 8.3, 9.4, 10.6];
  return { down: ramp(u, 0.5, 3.5), contact: ramp(u, 3.3, 3.9) * (1 - ramp(u, 4.6, 5.6)), named: at.filter((a) => u >= a).length };
}

// ── cooperation ──
/** virus i (0 … 2) and the macrophage: coming, wrapped, pulled in, digested; then the peptides shown on CMH II (0 … 1) */
export function presentAt(i: number, t: number): { come: number; wrap: number; take: number; digest: number; peptides: number } {
  const u = stepU("present", t);
  if (u < 0) return { come: 0, wrap: 0, take: 0, digest: 0, peptides: 0 };
  const d = i * 0.45;
  return { come: ramp(u, 0.3 + d, 3.0 + d), wrap: ramp(u, 2.9 + d, 3.8 + d), take: ramp(u, 3.7 + d, 5.0 + d), digest: ramp(u, 5.4, 7.6), peptides: ramp(u, 7.6, 10.6) };
}
/** the T4 lymphocyte: coming to the macrophage (0 … 1), the flash of recognition; activated (0 … 1) */
export function lt4At(t: number): { come: number; flash: number; active: number } {
  const u = stepU("lt4", t);
  if (u < 0) return { come: 0, flash: 0, active: 0 };
  return { come: ramp(u, 0.4, 5.0), flash: ramp(u, 4.9, 5.5) * (1 - ramp(u, 6.3, 7.3)), active: ramp(u, 5.2, 7.5) };
}
/** double recognition at the macrophage: the T4's membrane coming down, the contact's glow, how many parts named (0 … 6) */
export function synapse4At(t: number): { down: number; contact: number; named: number } {
  const u = stepU("double4", t);
  if (u < 0) return { down: 1, contact: 0, named: 6 };
  const at = [4.3, 5.5, 6.7, 7.9, 9.0, 10.2];
  return { down: ramp(u, 0.5, 3.4), contact: ramp(u, 3.2, 3.8) * (1 - ramp(u, 4.5, 5.5)), named: at.filter((a) => u >= a).length };
}
/** the interleukins: the T8 and B lymphocytes coming in (0 … 1), the release (0 … 1), each target reached (T4, T8, B: 0 … 1) */
export function interleukinAt(t: number): { come: number; release: number; t4: number; t8: number; b: number } {
  const u = stepU("interleukins", t);
  if (u < 0) return { come: 0, release: 0, t4: 0, t8: 0, b: 0 };
  return { come: ramp(u, 0.2, 2.6), release: ramp(u, 2.6, 8.6), t4: ramp(u, 4.4, 5.6), t8: ramp(u, 6.2, 7.4), b: ramp(u, 7.4, 8.6) };
}
/** the clones: divisions so far (0 … 2: 1 → 2 → 4), how far each cell has changed (0 … 1) */
export function clonesAt(t: number): { divisions: number; change: number } {
  const u = stepU("clones", t);
  if (u < 0) return { divisions: 0, change: 0 };
  return { divisions: 2 * ramp(u, 1.0, 6.5), change: ramp(u, 7.0, 10.5) };
}

// ── killing ──
/** the LTc: coming to the infected cell (0 … 1), the flash of recognition, its granules gathering at the contact (0 … 1) */
export function killBindAt(t: number): { come: number; flash: number; granules: number } {
  const u = stepU("bind", t);
  if (u < 0) return { come: 0, flash: 0, granules: 0 };
  return { come: ramp(u, 0.3, 4.4), flash: ramp(u, 4.3, 4.9) * (1 - ramp(u, 5.6, 6.6)), granules: ramp(u, 5.6, 9.4) };
}
/** perforin: the granule fusing with the LTc's membrane, the perforin released, inserted, gathered into a pore; water and ions flowing in */
export function poreAt(t: number): { fuse: number; release: number; insert: number; ring: number; flow: number; named: number } {
  const u = stepU("perforin", t);
  if (u < 0) return { fuse: 0, release: 0, insert: 0, ring: 0, flow: 0, named: 0 };
  const at = [1.0, 4.0, 7.8, 9.8];
  return { fuse: ramp(u, 0.6, 3.4), release: ramp(u, 3.2, 5.4), insert: ramp(u, 5.4, 7.6), ring: ramp(u, 7.6, 9.6), flow: ramp(u, 9.6, 12.2), named: at.filter((a) => u >= a).length };
}
/** the lysis: the infected cell swelling (0 … 1), bursting (0 … 1); the LTc leaving for another infected cell (0 … 1) */
export function lysisAt(t: number): { swell: number; burst: number; leave: number } {
  const u = stepU("lysis", t);
  if (u < 0) return { swell: 0, burst: 0, leave: 0 };
  return { swell: ramp(u, 0.3, 3.8), burst: ramp(u, 3.8, 6.6), leave: ramp(u, 6.8, 10.6) };
}
export const WELLS = [1, 2, 3] as const;
export type WellId = (typeof WELLS)[number];
/** the specificity test: the LTc in each well coming (0 … 1), touching; only well 1 bursts (0 … 1); the results shown */
export function specificityAt(t: number): { come: number; burst: number; leave: number; results: boolean } {
  const u = stepU("specificity", t);
  if (u < 0) return { come: 0, burst: 0, leave: 0, results: false };
  return { come: ramp(u, 1.2, 4.6), burst: ramp(u, 5.6, 8.4), leave: ramp(u, 6.2, 9.0), results: u >= 9.4 };
}

// ── HIV ──
/** HIV opening into its layers (0 … 1): open, held while they are named, closed again; shut outside the step */
export function hivOpenAt(t: number): number {
  const u = stepU("structure", t);
  if (u < 0 || u >= 14) return 0;
  return ramp(u, 1.5, 4.5) * (1 - ramp(u, 10.5, 13.2));
}
/** the entry: HIV coming (0 … 1), gp120 on CD4 (the flash), the envelope fusing with the membrane, the capsid in */
export function entryAt(t: number): { come: number; flash: number; fuse: number; inside: number } {
  const u = stepU("entry", t);
  if (u < 0) return { come: 0, flash: 0, fuse: 0, inside: 0 };
  return { come: ramp(u, 0.4, 4.2), flash: ramp(u, 4.1, 4.7) * (1 - ramp(u, 5.4, 6.4)), fuse: ramp(u, 5.6, 8.0), inside: ramp(u, 7.6, 11.0) };
}
/** inside: the capsid opening, the RNA copied into DNA (reverse transcription), the DNA into the nucleus, joined to the cell's DNA */
export function integrateAt(t: number): { open: number; copy: number; move: number; join: number } {
  const u = stepU("integrate", t);
  if (u < 0) return { open: 0, copy: 0, move: 0, join: 0 };
  return { open: ramp(u, 0.4, 2.2), copy: ramp(u, 2.2, 5.6), move: ramp(u, 5.8, 9.0), join: ramp(u, 8.8, 11.6) };
}
/** the new viruses: viral RNA leaving the nucleus (0 … 1), buds growing (0 … 1), leaving (0 … 1), the T4 dying (0 … 1) */
export function buddingAt(t: number): { rna: number; bud: number; leave: number; die: number } {
  const u = stepU("budding", t);
  if (u < 0) return { rna: 0, bud: 0, leave: 0, die: 0 };
  return { rna: ramp(u, 0.3, 3.4), bud: ramp(u, 3.2, 7.0), leave: ramp(u, 6.8, 10.0), die: ramp(u, 9.4, 12.4) };
}

// ── AIDS ──
/** how far along the time axis the curves are drawn (0 … 1): to the end of the first weeks, of the silent years, to 10 years */
export const AXIS_PRIMO = 0.18;
export const AXIS_SILENT = 0.18 + (0.82 * (8 - 0.3)) / 9.7;
export function drawnAt(t: number): number {
  const a = stepU("primo", t);
  if (a < 0) return 0;
  const b = stepU("silent", t);
  const c = stepU("disease", t);
  if (b < 0) return AXIS_PRIMO * ramp(a, 0.6, 9.4);
  if (c < 0) return AXIS_PRIMO + (AXIS_SILENT - AXIS_PRIMO) * ramp(b, 0.4, 10.4);
  return AXIS_SILENT + (1 - AXIS_SILENT) * ramp(c, 0.4, 6.4);
}
/** the opportunistic diseases named so far (0 … 4) */
export function diseasesAt(t: number): number {
  const u = stepU("disease", t);
  if (u < 0) return 0;
  return [6.8, 7.8, 8.8, 9.8].filter((a) => u >= a).length;
}
/** the collapse: the T4 fading (0 … 1), the interleukins failing (0 … 1), the T8 and B left idle (0 … 1) */
export function collapseAt(t: number): { fade: number; fail: number; idle: number } {
  const u = stepU("collapse", t);
  if (u < 0) return { fade: 0, fail: 0, idle: 0 };
  return { fade: ramp(u, 0.5, 3.0), fail: ramp(u, 3.0, 5.6), idle: ramp(u, 5.4, 8.0) };
}
