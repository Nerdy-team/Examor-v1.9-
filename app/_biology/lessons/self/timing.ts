import type { Phase, Step, Tx } from "../../core/lesson";
import { ramp, seg } from "../../core/math";

// Self and non-self (3AS, the defence of the self, lesson 1): the lesson's time line (seconds at ×1), built from each
// phase's length. The body's defence: its organs (where lymphocytes are made and mature; where they meet what comes
// in) and its cells. Skin grafts in mice: from the same strain, accepted; from another strain, rejected in about ten
// days; a second graft from that strain, rejected faster (memory); a graft from a third strain, rejected in the usual
// time (each strain recognised on its own: specificity). The markers of the self come next (CMH), and blood groups.

interface Spec {
  id: string;
  dur: number;
  name: Tx;
  short: Tx;
  steps?: { id: string; dur: number; name: Tx }[];
}

const SPEC: Spec[] = [
  {
    id: "system",
    dur: 24,
    name: { en: "The body's defence: its organs and its cells", fr: "La défense de l'organisme : ses organes et ses cellules", ar: "دفاع العضوية: أعضاؤها وخلاياها" },
    short: { en: "Defence", fr: "Défense", ar: "الدفاع" },
    steps: [
      { id: "organs", dur: 14, name: { en: "The organs of the immune system", fr: "Les organes du système immunitaire", ar: "أعضاء الجهاز المناعي" } },
      { id: "cells", dur: 10, name: { en: "The cells: lymphocytes and macrophages", fr: "Les cellules : lymphocytes et macrophages", ar: "الخلايا: اللمفاويات والبلعميات الكبيرة" } },
    ],
  },
  {
    id: "grafts",
    dur: 68,
    name: { en: "Skin grafts: the self accepted, the non-self rejected", fr: "Greffes de peau : le soi accepté, le non-soi rejeté", ar: "طعوم الجلد: قبول الذات ورفض اللاذات" },
    short: { en: "Grafts", fr: "Greffes", ar: "الطعوم" },
    steps: [
      { id: "same", dur: 16, name: { en: "From the same strain: accepted", fr: "De la même lignée : acceptée", ar: "من نفس السلالة: يُقبل الطعم" } },
      { id: "other", dur: 18, name: { en: "From another strain: rejected in about 10 days", fr: "D'une autre lignée : rejetée en 10 jours environ", ar: "من سلالة أخرى: يُرفض بعد حوالي 10 أيام" } },
      { id: "second", dur: 16, name: { en: "A second graft from that strain: rejected faster", fr: "Une seconde greffe de cette lignée : rejetée plus vite", ar: "طعم ثان من نفس السلالة: يُرفض أسرع" } },
      { id: "third", dur: 18, name: { en: "From a third strain: rejected in the usual time", fr: "D'une troisième lignée : rejetée dans le délai habituel", ar: "من سلالة ثالثة: يُرفض في المدة المعتادة" } },
    ],
  },
  {
    id: "labelling",
    dur: 40,
    name: { en: "Immune labelling: proteins on the membrane's outer face", fr: "Le marquage immunologique : des protéines sur la face externe de la membrane", ar: "الوسم المناعي: بروتينات على الوجه الخارجي للغشاء" },
    short: { en: "Labelling", fr: "Marquage", ar: "الوسم" },
    steps: [
      { id: "labelprep", dur: 10, name: { en: "Lymphocytes + fluorescent antibodies against membrane proteins", fr: "Lymphocytes + anticorps fluorescents dirigés contre des protéines membranaires", ar: "لمفاويات + أجسام مضادة مفلورة ضد بروتينات غشائية" } },
      { id: "fluo", dur: 12, name: { en: "Under the fluorescence microscope: the glow is at the surface", fr: "Au microscope à fluorescence : la fluorescence est en surface", ar: "تحت مجهر التفلور: التفلور على سطح الخلايا" } },
      { id: "labelmol", dur: 10, name: { en: "The antibodies bind to proteins of the outer face", fr: "Les anticorps se fixent sur des protéines de la face externe", ar: "تتثبت الأجسام المضادة على بروتينات الوجه الخارجي" } },
      { id: "capping", dur: 8, name: { en: "At 37 °C the labelled proteins move: patches, then a cap", fr: "À 37 °C les protéines marquées se déplacent : des taches, puis une coiffe", ar: "في 37 °م تتنقل البروتينات الموسومة: بقع ثم قلنسوة" } },
    ],
  },
  {
    id: "chemistry",
    dur: 33,
    name: { en: "What the plasma membrane is made of", fr: "De quoi est faite la membrane plasmique", ar: "التركيب الكيميائي للغشاء الهيولي" },
    short: { en: "Chemistry", fr: "Chimie", ar: "التركيب" },
    steps: [
      { id: "ghosts", dur: 11, name: { en: "Red cells in water burst: only their membranes are kept", fr: "Des hématies dans l'eau éclatent : on ne garde que leurs membranes", ar: "تنفجر الكريات الحمراء في الماء: نحتفظ بأغشيتها فقط" } },
      { id: "analysis", dur: 10, name: { en: "Analysed: proteins, lipids, and a little sugar", fr: "Analysées : des protéines, des lipides et un peu de glucides", ar: "بعد التحليل: بروتينات وليبيدات وقليل من السكريات" } },
      { id: "gorter", dur: 12, name: { en: "Spread on water, their lipids cover twice the cells' surface: two layers", fr: "Étalés sur l'eau, leurs lipides couvrent deux fois la surface des cellules : deux couches", ar: "ليبيداتها المبسوطة على الماء تغطي ضعف سطح الخلايا: طبقتان" } },
    ],
  },
  {
    id: "membrane",
    dur: 36,
    name: { en: "The plasma membrane: the fluid mosaic model", fr: "La membrane plasmique : le modèle de la mosaïque fluide", ar: "الغشاء الهيولي: نموذج الفسيفساء المائعة" },
    short: { en: "Membrane", fr: "Membrane", ar: "الغشاء" },
    steps: [
      { id: "cellview", dur: 6, name: { en: "Every cell is bounded by its plasma membrane", fr: "Toute cellule est limitée par sa membrane plasmique", ar: "كل خلية يحدها غشاؤها الهيولي" } },
      { id: "mosaic", dur: 20, name: { en: "Phospholipids, proteins, sugars: a fluid mosaic", fr: "Phospholipides, protéines, glucides : une mosaïque fluide", ar: "فوسفوليبيدات وبروتينات وسكريات: فسيفساء مائعة" } },
      { id: "lipid", dur: 10, name: { en: "A phospholipid: a hydrophilic head, two hydrophobic tails", fr: "Un phospholipide : une tête hydrophile, deux queues hydrophobes", ar: "فوسفوليبيد: رأس محب للماء وذيلان كارهان للماء" } },
    ],
  },
  {
    id: "fusion",
    dur: 30,
    name: { en: "Cell fusion: the membrane's proteins move", fr: "La fusion cellulaire : les protéines de la membrane se déplacent", ar: "التهجين الخلوي: بروتينات الغشاء تتنقل" },
    short: { en: "Fusion", fr: "Fusion", ar: "التهجين" },
    steps: [
      { id: "fusecells", dur: 9, name: { en: "A mouse cell (green) and a human cell (red) fused into one", fr: "Une cellule de souris (vert) et une cellule humaine (rouge) fusionnées en une seule", ar: "دمج خلية فأر (أخضر) وخلية إنسان (أحمر) في خلية واحدة" } },
      { id: "mixing", dur: 11, name: { en: "40 min later: mixed at 37 °C, still apart at 4 °C", fr: "40 min plus tard : mélangées à 37 °C, encore séparées à 4 °C", ar: "بعد 40 د: اختلاط في 37 °م، وبقاء الانفصال في 4 °م" } },
      { id: "lateral", dur: 10, name: { en: "The proteins drift sideways among the lipids: the membrane is fluid", fr: "Les protéines se déplacent latéralement parmi les lipides : la membrane est fluide", ar: "تتنقل البروتينات جانبيا بين الليبيدات: الغشاء مائع" } },
    ],
  },
  {
    id: "glyco",
    dur: 39,
    name: { en: "Without its glycoproteins, a cell is no longer self", fr: "Sans ses glycoprotéines, une cellule n'est plus du soi", ar: "بدون بروتيناتها السكرية لا تبقى الخلية من الذات" },
    short: { en: "Glycoproteins", fr: "Glycoprotéines", ar: "بروتينات سكرية" },
    steps: [
      { id: "takecells", dur: 11, name: { en: "Lymphocytes taken from a mouse; glycosidase added to one tube", fr: "Des lymphocytes prélevés chez une souris ; de la glycosidase dans un tube", ar: "أخذ لمفاويات من فأر وإضافة الغليكوزيداز إلى أحد الأنبوبين" } },
      { id: "enzyme", dur: 10, name: { en: "The glycosidase cuts the sugar chains off the membrane", fr: "La glycosidase coupe les chaînes de sucres de la membrane", ar: "يقطع الغليكوزيداز السلاسل السكرية من الغشاء" } },
      { id: "reinject", dur: 8, name: { en: "Both put back into the same mouse", fr: "Les deux réinjectés à la même souris", ar: "إعادة حقن الاثنين في نفس الفأر" } },
      { id: "phago", dur: 10, name: { en: "Its macrophages engulf the treated lymphocytes: no longer self", fr: "Ses macrophages phagocytent les lymphocytes traités : ils ne sont plus du soi", ar: "تبلعم البلعميات الكبيرة اللمفاويات المعالجة: لم تعد من الذات" } },
    ],
  },
  {
    id: "markers",
    dur: 26,
    name: { en: "The markers of the self: the CMH (HLA)", fr: "Les marqueurs du soi : le CMH (HLA)", ar: "مؤشرات الذات: معقد التوافق النسيجي الرئيسي CMH (HLA)" },
    short: { en: "CMH", fr: "CMH", ar: "CMH" },
    steps: [
      { id: "cmhcells", dur: 11, name: { en: "CMH I on every cell with a nucleus; CMH II on presenting cells (macrophages, B lymphocytes)", fr: "CMH I sur toute cellule nucléée ; CMH II sur les cellules présentatrices (macrophages, lymphocytes B)", ar: "CMH I على كل خلية ذات نواة، و CMH II على الخلايا العارضة (البلعميات الكبيرة، اللمفاويات LB)" } },
      { id: "cmhmol", dur: 15, name: { en: "The molecules: a groove holding a peptide", fr: "Les molécules : un sillon qui tient un peptide", ar: "الجزيئات: أخدود يحمل ببتيدا" } },
    ],
  },
  {
    id: "family",
    dur: 54,
    name: { en: "HLA in a family: inherited from both parents", fr: "Le HLA dans une famille : hérité des deux parents", ar: "الـ HLA في العائلة: موروث من الأبوين" },
    short: { en: "Family", fr: "Famille", ar: "العائلة" },
    steps: [
      { id: "genes", dur: 14, name: { en: "The HLA genes on chromosome 6 are expressed: CMH molecules on the membrane", fr: "Les gènes HLA du chromosome 6 s'expriment : des molécules du CMH sur la membrane", ar: "تعبير مورثات HLA على الصبغي 6: جزيئات CMH على الغشاء" } },
      { id: "alleles", dur: 12, name: { en: "Each HLA gene has many alleles: no two people alike", fr: "Chaque gène HLA a de nombreux allèles : deux personnes ne se ressemblent pas", ar: "لكل مورثة HLA أليلات عديدة: لا يتشابه شخصان" } },
      { id: "haplo", dur: 11, name: { en: "Each parent: two haplotypes on chromosome 6", fr: "Chaque parent : deux haplotypes sur le chromosome 6", ar: "لكل أب نمطان فردانيان على الصبغي 6" } },
      { id: "children", dur: 17, name: { en: "The children: one haplotype from each parent, 1 chance in 4 to be alike", fr: "Les enfants : un haplotype de chaque parent, 1 chance sur 4 d'être identiques", ar: "الأبناء: نمط فرداني من كل أب، احتمال 1 من 4 للتطابق" } },
    ],
  },
  {
    id: "graftwhy",
    dur: 15,
    name: { en: "Why a graft is accepted or rejected: its CMH", fr: "Pourquoi un greffon est accepté ou rejeté : son CMH", ar: "لماذا يُقبل الطعم أو يُرفض: الـ CMH" },
    short: { en: "Why", fr: "Pourquoi", ar: "لماذا" },
    steps: [{ id: "whycmh", dur: 15, name: { en: "Same CMH: accepted. Different CMH: recognised as non-self and destroyed", fr: "Même CMH : accepté. CMH différent : reconnu comme non-soi et détruit", ar: "نفس الـ CMH: يُقبل. CMH مختلف: يُعرف كلاذات ويُخرب" } }],
  },
  {
    id: "bloodgroups",
    dur: 32,
    name: { en: "Blood groups: markers of the red cells", fr: "Les groupes sanguins : marqueurs des hématies", ar: "الزمر الدموية: مؤشرات الكريات الحمراء" },
    short: { en: "Groups", fr: "Groupes", ar: "الزمر" },
    steps: [
      { id: "abo", dur: 14, name: { en: "ABO: antigens on the red cells, antibodies in the plasma", fr: "ABO : antigènes sur les hématies, anticorps dans le plasma", ar: "ABO: مولدات ضد على الكريات الحمراء وأجسام مضادة في البلازما" } },
      { id: "rh", dur: 8, name: { en: "Rhesus: antigen D or not", fr: "Rhésus : antigène D ou non", ar: "الريزوس: وجود مولد الضد D أو غيابه" } },
      { id: "agglut", dur: 10, name: { en: "An antibody meets its antigen: agglutination", fr: "Un anticorps rencontre son antigène : agglutination", ar: "جسم مضاد يلتقي بمولد ضده: الارتصاص" } },
    ],
  },
  {
    id: "card",
    dur: 32,
    name: { en: "Finding a blood group, giving blood", fr: "Déterminer un groupe sanguin, transfuser", ar: "تحديد الزمرة الدموية ونقل الدم" },
    short: { en: "Test", fr: "Test", ar: "الاختبار" },
    steps: [
      { id: "test", dur: 16, name: { en: "The test card: a drop of blood on each serum", fr: "La carte de groupage : une goutte de sang sur chaque sérum", ar: "بطاقة تحديد الزمرة: قطرة دم على كل مصل" } },
      { id: "transfusion", dur: 16, name: { en: "A transfusion: the donor's red cells, the recipient's antibodies", fr: "Une transfusion : les hématies du donneur, les anticorps du receveur", ar: "نقل الدم: كريات المعطي الحمراء وأجسام المستقبل المضادة" } },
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

export const PHASE_LEVEL: Record<string, string> = {
  system: "body",
  organs: "body",
  cells: "blood",
  grafts: "mice",
  labelling: "labelbench",
  labelprep: "labelbench",
  fluo: "fluofield",
  labelmol: "labelmol",
  capping: "fluofield",
  chemistry: "ghosts",
  ghosts: "ghosts",
  analysis: "analysis",
  gorter: "trough",
  membrane: "cell",
  cellview: "cell",
  mosaic: "membrane",
  lipid: "lipid",
  fusion: "fusionfield",
  fusecells: "fusionfield",
  mixing: "fusionfield",
  lateral: "fusionmol",
  glyco: "glycolab",
  takecells: "glycolab",
  enzyme: "glycomol",
  reinject: "glycolab",
  phago: "glycoblood",
  markers: "markers",
  cmhcells: "markers",
  cmhmol: "cmh",
  family: "expression",
  genes: "expression",
  alleles: "alleles",
  haplo: "family",
  children: "family",
  graftwhy: "graftcells",
  whycmh: "graftcells",
  bloodgroups: "groups",
  abo: "groups",
  rh: "groups",
  agglut: "agglut",
  card: "card",
  test: "card",
  transfusion: "transfusion",
};

// ── the organs, lit one after the other ──
export const ORGANS = ["bonemarrow", "thymus", "lymphnodes", "spleen", "tonsils"] as const;
export type Organ = (typeof ORGANS)[number];
/** how lit an organ is at time t (its turn in the organs step; all of them softly after) */
export function organLit(o: Organ, t: number): number {
  const s = span("organs");
  const i = ORGANS.indexOf(o);
  const a = s.start + 0.8 + i * 2.5;
  if (t < s.start) return 0.35;
  if (t >= s.end) return 0.55;
  return 0.35 + 0.65 * ramp(t, a, a + 0.6) * (1 - 0.6 * ramp(t, a + 2.6, a + 3.2));
}

// ── the grafts ──
export type Strain = "A" | "B" | "C";
export type GraftStep = "same" | "other" | "second" | "third";
export const GRAFT_STEPS: GraftStep[] = ["same", "other", "second", "third"];
/** each graft: the donor's strain, the day it is rejected (null: accepted) */
export const GRAFTS: Record<GraftStep, { donor: Strain; rejectDay: number | null }> = {
  same: { donor: "A", rejectDay: null },
  other: { donor: "B", rejectDay: 10 },
  second: { donor: "B", rejectDay: 5 },
  third: { donor: "C", rejectDay: 10 },
};
export const DAYS = 14;
/** the operation, at the start of each graft step (seconds): cut the bed, cut the graft, carry it, stitch it */
export const OP_LEN = 5.5;
/** the graft shown at time t: the operation's progress (0 … 1), the graft carried (0 … 1, a part of it), the day reached
 *  after it (0 … DAYS); before the experiment, the first graft */
export function graftAt(t: number): { step: GraftStep; day: number; moved: number; op: number } {
  const now = GRAFT_STEPS.find((id) => during(id, t)) ?? (t < span("grafts").start ? "same" : "third");
  const sp = span(now);
  const op = seg(t, sp.start + 0.3, sp.start + 0.3 + OP_LEN);
  return { step: now, day: DAYS * ramp(t, sp.start + OP_LEN + 0.6, sp.end - 0.6), moved: seg(op, 0.64, 0.8), op };
}
/** what has become of the graft by that day: 0 healthy, then inflamed, then a dark scab (1), then fallen off (2) */
export function graftState(rejectDay: number | null, day: number): number {
  if (rejectDay === null) return 0;
  return ramp(day, rejectDay - 3, rejectDay) + ramp(day, rejectDay, rejectDay + 1.5);
}

// ── the CMH molecules: their peptide comes into the groove ──
export const T_PEPTIDE = ((): [number, number] => {
  const s = span("cmhmol");
  return [s.start + 2, s.start + 7];
})();

// ── the family ──
export type Haplo = "a" | "b" | "c" | "d";
/** the four children: one haplotype from the father (a or b), one from the mother (c or d) */
export const CHILDREN: [Haplo, Haplo][] = [
  ["a", "c"],
  ["a", "d"],
  ["b", "c"],
  ["b", "d"],
];
/** how many haplotypes two people share */
export const shared = (x: [Haplo, Haplo], y: [Haplo, Haplo]) => x.filter((h) => y.includes(h)).length;
/** when child i has received its two chromosomes (one after the other) */
export function childAt(i: number, t: number): number {
  const s = span("children");
  return ramp(t, s.start + 0.6 + i * 2.2, s.start + 2.4 + i * 2.2);
}
/** the comparison with child 1, once the four are there */
export const compareAt = (t: number) => ramp(t, span("children").start + 10, span("children").start + 11.5);

// ── blood groups ──
/** the ABO groups and rhesus step: the four groups shown, then the rhesus (the groups fade out, Rh+ and Rh- come) */
export function groupsAt(t: number): { abo: number; rh: number; names: number } {
  const a = span("abo");
  const r = span("rh");
  return { abo: 1 - ramp(t, r.start, r.start + 1.2), rh: ramp(t, r.start + 0.8, r.start + 2), names: ramp(t, a.start + 3, a.start + 4) };
}
/** two tubes of group A red cells: anti-B serum (nothing happens), anti-A serum (they clump) */
export function agglutAt(t: number): { serum: number; clump: number; verdict: boolean } {
  const s = span("agglut");
  return { serum: ramp(t, s.start + 1, s.start + 3.2), clump: ramp(t, s.start + 3.5, s.start + 7.5), verdict: t >= s.start + 7.8 };
}
/** the test card: each well's drop (falls, spreads), the stirring, the clumping, the result */
export function cardAt(t: number): { drop: number[]; stir: number; clump: number; result: boolean } {
  const s = span("test");
  return {
    drop: [0, 1, 2, 3].map((i) => ramp(t, s.start + 1 + i * 0.9, s.start + 1.9 + i * 0.9)),
    stir: ramp(t, s.start + 5.4, s.start + 8.6),
    clump: ramp(t, s.start + 7.6, s.start + 11.5),
    result: t >= s.start + 12,
  };
}
/** the transfusion: the case shown (the lesson shows two, one after the other; the bench one, the whole step), the
 *  donor's cells flowing into the vessel, their clumping (when incompatible), the verdict */
export function transAt(t: number, cases: number): { i: number; flow: number; clump: number; verdict: boolean } {
  const s = span("transfusion");
  const len = (s.end - s.start) / cases;
  const i = Math.min(cases - 1, Math.max(0, Math.floor((t - s.start) / len)));
  const a = s.start + i * len;
  return { i, flow: ramp(t, a + 0.8, a + len - 1.5), clump: ramp(t, a + 2.5, a + len - 2.5), verdict: t >= a + len - 2.6 };
}

// ── the plasma membrane: its parts come in one after the other (seconds after the phase starts) ──
export const MEMBRANE_PARTS = ["bilayer", "cholesterol", "integral", "channel", "peripheral", "glycoprotein", "sugarchain", "glycolipid", "cytoskeleton"] as const;
export type MembranePart = (typeof MEMBRANE_PARTS)[number];
const PART_AT: Record<MembranePart, number> = { bilayer: 0.4, cholesterol: 3.4, integral: 4.9, channel: 6.4, peripheral: 7.9, glycoprotein: 9.4, sugarchain: 10.9, glycolipid: 12.4, cytoskeleton: 13.9 };
/** how far a part of the membrane has come in (0 … 1); the bilayer spreads from left to right over 2.5 s. Before the phase: all there */
export function partAt(p: MembranePart, t: number): number {
  const s = span("mosaic");
  if (t < s.start) return 1;
  const a = s.start + PART_AT[p];
  return ramp(t, a, a + (p === "bilayer" ? 2.5 : p === "cytoskeleton" ? 1.6 : 1.1));
}

/** the cell: its membrane pointed at (a ring pulsing where the view will go in) */
export function cellAt(t: number): { ring: number } {
  const s = span("cellview");
  if (t < s.start || t >= s.end) return { ring: 0 };
  return { ring: ramp(t, s.start + 1.2, s.start + 2) * (1 - ramp(t, s.end - 0.6, s.end)) };
}

// ── one phospholipid, taken out of the bilayer: it rises, then its parts are named one after the other ──
export const LIPID_PARTS = ["lipidhead", "glycerol", "fattyacid", "doublebond"] as const;
const LIPID_PART_AT = [2.6, 4.1, 5.6, 7.1];
export function lipidAt(t: number): { rise: number; shown: number } {
  const s = span("lipid");
  if (t < s.start) return { rise: 1, shown: LIPID_PARTS.length };
  return { rise: ramp(t, s.start + 0.3, s.start + 2.3), shown: LIPID_PART_AT.filter((a) => t >= s.start + a).length };
}

// ── immune labelling ──
/** the bench: seconds into the preparation (its end before and after it: the slide ready) */
export function prepAt(t: number): number {
  const s = span("labelprep");
  return t < s.start || t >= s.end ? s.end - s.start : t - s.start;
}
/** the microscope's field: fluorescence (0 white light … 1 fluorescence); the labelled proteins gathering (patches, cap) */
export function fieldAt(t: number): { fluo: number; patch: number; cap: number } {
  const f = span("fluo");
  const c = span("capping");
  const fluo = t < f.start ? 1 : ramp(t, f.start + 3.5, f.start + 5);
  if (t < c.start || t < f.end) return { fluo, patch: 0, cap: 0 };
  return { fluo, patch: ramp(t, c.start + 0.8, c.start + 3.8), cap: ramp(t, c.start + 4.2, c.start + 7.4) };
}
/** the molecules: how far each antibody has come to its protein (0 far above … 1 bound) */
export function boundAt(i: number, t: number): number {
  const s = span("labelmol");
  if (t < s.start) return 1;
  return ramp(t, s.start + 0.4 + i * 0.85, s.start + 2.6 + i * 0.85);
}

// ── what the membrane is made of ──
/** seconds into a step (its end before and after it: the result shown) */
function into(id: string, t: number): number {
  const s = span(id);
  return t < s.start || t >= s.end ? s.end - s.start : t - s.start;
}
/** a red cell in water: swelling (0 … 1, into a sphere), burst (0 … 1: its haemoglobin out, a pale ghost left) */
export function redCellAt(i: number, t: number): { swell: number; burst: number } {
  const u = into("ghosts", t);
  const a = 1 + i * 0.18;
  const b = 4.6 + i * 0.3;
  return { swell: ramp(u, a, a + 3), burst: ramp(u, b, b + 1.4) };
}
/** the words of the red cells' step: 0 water, 1 haemolysis, 2 ghosts */
export const ghostWord = (t: number) => {
  const u = into("ghosts", t);
  return u < 4.4 ? 0 : u < 8.4 ? 1 : 2;
};
/** the analysis: how far each part of the chart has risen (proteins, lipids, sugars) */
export const sliceAt = (i: number, t: number) => ramp(into("analysis", t), 0.8 + i * 1.7, 2.0 + i * 1.7);
/** Gorter and Grendel: the lipids spreading on the water, the film's area named, the film folded into two layers */
export function troughAt(t: number): { spread: number; named: boolean; fold: number } {
  const u = into("gorter", t);
  return { spread: ramp(u, 0.4, 4.2), named: u >= 4.6, fold: ramp(u, 7.0, 10.2) };
}

// ── cell fusion ──
/** the two cells of each pair: coming together, fused (one hybrid cell); the Sendai viruses there before */
export function fuseAt(t: number): { approach: number; fuse: number; virus: number } {
  const s = span("fusecells");
  if (t >= s.end) return { approach: 1, fuse: 1, virus: 0 };
  const u = Math.max(0, t - s.start);
  return { approach: ramp(u, 0.6, 4.2), fuse: ramp(u, 4.2, 7.6), virus: 1 - ramp(u, 4.4, 5.8) };
}
/** the minutes since fusion (0 … 40) and how far the 37 °C hybrid's proteins have mixed (none before the step) */
export function mixAt(t: number): { mix: number; minutes: number } {
  const s = span("mixing");
  const mix = t < s.start ? 0 : ramp(t, s.start + 1, s.end - 1);
  return { mix, minutes: Math.round(mix * 8) * 5 };
}
/** the proteins drifting among the lipids (0 apart … 1 mixed) */
export function driftAt(t: number): number {
  const s = span("lateral");
  return t < s.start ? 0 : ramp(t, s.start + 0.8, s.end - 0.5);
}

// ── destroying the glycoproteins ──
/** seconds into a step: −1 before it, its length after it */
export function stepU(id: string, t: number): number {
  const s = span(id);
  return t < s.start ? -1 : t >= s.end ? s.end - s.start : t - s.start;
}
/** the glycosidase at sugar chain i (0 … 3): coming (0 … 1), on its base, the chain cut off (0 … 1); none before the step, all cut after */
export function enzymeAt(i: number, t: number): { come: number; cut: number; leave: number; flash: number } {
  const u = stepU("enzyme", t);
  if (u < 0) return { come: 0, cut: 0, leave: 0, flash: 0 };
  const a = 0.4 + i * 1.9;
  return { come: ramp(u, a, a + 1.1), cut: ramp(u, a + 1.8, a + 3.6), leave: ramp(u, a + 2.2, a + 3.6), flash: ramp(u, a + 1.5, a + 1.7) * (1 - ramp(u, a + 1.8, a + 2.3)) };
}

// ── the markers on the cells: each cell pointed at in turn (body cell, macrophage, B lymphocyte, red cell) ──
const CELL_TURN = (i: number) => span("cmhcells").start + 0.6 + i * 2.5;
/** how lit cell i is (0 … 1): only during its turn */
export function cellLit(i: number, t: number): number {
  const s = span("cmhcells");
  if (t < s.start || t >= s.end) return 0;
  const a = CELL_TURN(i);
  return ramp(t, a, a + 0.5) * (1 - ramp(t, a + 2.1, a + 2.6));
}
/** how many cells have had their turn (all of them before and after the step) */
export function cellsShown(t: number): number {
  const s = span("cmhcells");
  if (t < s.start || t >= s.end) return 4;
  return [0, 1, 2, 3].filter((i) => t >= CELL_TURN(i)).length;
}

// ── the HLA genes expressed: one gene after another (A, C, B, then DR, DQ, DP), on both chromosomes at once ──
/** gene i (in that order): its messenger on the way (0 … 1), its molecule rising into the membrane (0 … 1) */
export function geneAt(i: number, t: number): { msg: number; mol: number } {
  const u = stepU("genes", t);
  if (u < 0) return { msg: 1, mol: 1 };
  const a = 1.4 + i * 1.6;
  return { msg: ramp(u, a, a + 1.3), mol: ramp(u, a + 1.1, a + 1.8) };
}
/** the conclusion's words, once every gene is expressed */
export const genesDone = (t: number) => {
  const u = stepU("genes", t);
  return u < 0 || u >= 11.6;
};

// ── the alleles of the HLA genes (IMGT/HLA, 2012): bars rising one after the other, then the product ──
export const ALLELES: { gene: string; n: number; classII: boolean }[] = [
  { gene: "A", n: 1601, classII: false },
  { gene: "B", n: 2125, classII: false },
  { gene: "C", n: 1102, classII: false },
  { gene: "DR", n: 928, classII: true },
  { gene: "DQ", n: 153, classII: true },
  { gene: "DP", n: 149, classII: true },
];
/** how far bar i has risen (all up before and after the step) */
export function barAt(i: number, t: number): number {
  const u = stepU("alleles", t);
  if (u < 0) return 1;
  return ramp(u, 0.5 + i * 0.75, 1.6 + i * 0.75);
}
/** the conclusion: 0 none, 1 the product written, 2 its meaning too */
export function allelesWord(t: number): number {
  const u = stepU("alleles", t);
  return u < 0 ? 2 : u >= 9.2 ? 2 : u >= 6.2 ? 1 : 0;
}

// ── why a graft is accepted or rejected: a lymphocyte meets a graft cell (same CMH, then a different one) ──
/** the lymphocytes coming (0 … 1), touching (the flash), the first leaving, the second graft cell destroyed */
export function graftCellsAt(t: number): { come: number; flash: number; leave: number; kill: number; done: boolean } {
  const u = stepU("whycmh", t);
  if (u < 0) return { come: 1, flash: 0, leave: 1, kill: 1, done: true };
  return {
    come: ramp(u, 0.6, 3.6),
    flash: ramp(u, 3.4, 3.9) * (1 - ramp(u, 4.4, 5.2)),
    leave: ramp(u, 5.0, 8.0),
    kill: ramp(u, 5.0, 8.6),
    done: u >= 9.6,
  };
}
