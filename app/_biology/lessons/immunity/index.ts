// Immunity — a style preview (to see the look before the three immunity lessons are built): blood and a virus, an
// antibody, HIV layer by layer.
// Taken out of the Lab's lesson list (2026-12-22); its scenes, parts and colours stay: the real lessons use them.

import type { ElementDef, Lesson, Tx } from "../../core/lesson";
import { CH_COLOR, CL_COLOR, AntibodyScene, SS_COLOR, VH_COLOR, VL_COLOR } from "./antibody";
import { BCELL_COLOR, GalleryScene, NUCLEUS_COLOR, RBC_COLOR, SPIKE_COLOR, VIRUS_COLOR } from "./gallery";
import { CAPSID_COLOR, ENV_COLOR, HivScene, LIPID_COLOR, MATRIX_COLOR, RNA_COLOR, RT_COLOR } from "./hiv";
import * as M from "./minis";
import { RbcMini } from "../structure/minis";

const el = (id: string, name: Tx, def: Tx, color: string, Mini: ElementDef["Mini"], deeper?: string): ElementDef => ({ id, name, def, color, Mini, ...(deeper ? { deeper } : {}) });

const els: ElementDef[] = [
  el("bcell", { en: "B lymphocyte", fr: "Lymphocyte B", ar: "اللمفاوية B" }, { en: "A white blood cell that makes antibodies; its own antibodies stand on its membrane as receptors.", fr: "Un globule blanc qui produit des anticorps ; ses propres anticorps sont sur sa membrane comme récepteurs.", ar: "كرية بيضاء تنتج الأجسام المضادة؛ أجسامها المضادة موجودة على غشائها كمستقبلات." }, BCELL_COLOR, M.CellMini, "antibody"),
  el("nucleus", { en: "Nucleus", fr: "Noyau", ar: "النواة" }, { en: "Large in a lymphocyte, with little cytoplasm round it.", fr: "Gros dans un lymphocyte, entouré de peu de cytoplasme.", ar: "كبيرة في اللمفاوية ويحيط بها قليل من الهيولى." }, NUCLEUS_COLOR, M.NucleusMini),
  el("granules", { en: "Cytoplasm", fr: "Cytoplasme", ar: "الهيولى" }, { en: "With its organelles and granules.", fr: "Avec ses organites et ses granules.", ar: "بعضياتها وحبيباتها." }, "#ff9fcf", M.GranulesMini),
  el("bcr", { en: "Membrane antibodies (receptors)", fr: "Anticorps membranaires (récepteurs)", ar: "أجسام مضادة غشائية (مستقبلات)" }, { en: "The B cell's receptors: antibodies fixed on its membrane, all the same for one cell.", fr: "Les récepteurs du lymphocyte B : des anticorps fixés sur sa membrane, tous identiques pour une même cellule.", ar: "مستقبلات اللمفاوية B: أجسام مضادة مثبتة على غشائها، متماثلة في الخلية الواحدة." }, VH_COLOR, M.AntibodyMini, "antibody"),
  el("rbc", { en: "Red blood cell", fr: "Globule rouge", ar: "الكرية الحمراء" }, { en: "Carries its blood group's markers on its membrane.", fr: "Porte sur sa membrane les marqueurs de son groupe sanguin.", ar: "تحمل على غشائها مؤشرات زمرتها الدموية." }, RBC_COLOR, RbcMini),
  el("virus", { en: "Virus", fr: "Virus", ar: "الفيروس" }, { en: "Non-self: an envelope with spikes round its genetic material.", fr: "Le non-soi : une enveloppe à spicules autour de son matériel génétique.", ar: "اللاذات: غلاف ذو نتوءات يحيط بمادته الوراثية." }, VIRUS_COLOR, M.VirusMini, "hiv"),
  el("spikes", { en: "Spikes (antigens)", fr: "Spicules (antigènes)", ar: "النتوءات (مولدات الضد)" }, { en: "Proteins of the envelope: what antibodies recognise.", fr: "Des protéines de l'enveloppe : ce que reconnaissent les anticorps.", ar: "بروتينات الغلاف: ما تتعرف عليه الأجسام المضادة." }, SPIKE_COLOR, M.SpikeMini),
  // the antibody
  el("vh", { en: "VH: heavy chain, variable", fr: "VH : chaîne lourde, variable", ar: "VH: السلسلة الثقيلة، المنطقة المتغيرة" }, { en: "Differs from one antibody to another: with VL it makes the antigen-binding site.", fr: "Diffère d'un anticorps à l'autre : avec VL, elle forme le site de fixation de l'antigène.", ar: "تختلف من جسم مضاد لآخر: تشكل مع VL موقع تثبيت مولد الضد." }, VH_COLOR, M.VhMini),
  el("vl", { en: "VL: light chain, variable", fr: "VL : chaîne légère, variable", ar: "VL: السلسلة الخفيفة، المنطقة المتغيرة" }, { en: "The light chain's variable part, beside VH.", fr: "La partie variable de la chaîne légère, à côté de VH.", ar: "الجزء المتغير من السلسلة الخفيفة بجانب VH." }, VL_COLOR, M.VlMini),
  el("cl", { en: "CL: light chain, constant", fr: "CL : chaîne légère, constante", ar: "CL: السلسلة الخفيفة، المنطقة الثابتة" }, { en: "The same in all antibodies of a kind.", fr: "La même dans tous les anticorps d'un type.", ar: "نفسها في كل الأجسام المضادة من نفس النوع." }, CL_COLOR, M.ClMini),
  el("ch1", { en: "CH1: heavy chain, constant", fr: "CH1 : chaîne lourde, constante", ar: "CH1: السلسلة الثقيلة، منطقة ثابتة" }, { en: "First constant domain of the heavy chain.", fr: "Premier domaine constant de la chaîne lourde.", ar: "أول ميدان ثابت في السلسلة الثقيلة." }, CH_COLOR, M.ChMini),
  el("ch2", { en: "CH2: heavy chain, constant", fr: "CH2 : chaîne lourde, constante", ar: "CH2: السلسلة الثقيلة، منطقة ثابتة" }, { en: "In the stem (Fc).", fr: "Dans le pied (Fc).", ar: "في الجذع (Fc)." }, CH_COLOR, M.ChMini),
  el("ch3", { en: "CH3: heavy chain, constant", fr: "CH3 : chaîne lourde, constante", ar: "CH3: السلسلة الثقيلة، منطقة ثابتة" }, { en: "The stem's end: recognised by phagocytes.", fr: "L'extrémité du pied : reconnue par les phagocytes.", ar: "نهاية الجذع: تتعرف عليها البلعميات." }, CH_COLOR, M.ChMini),
  el("bindingsite", { en: "Antigen-binding site", fr: "Site de fixation de l'antigène", ar: "موقع تثبيت مولد الضد" }, { en: "At each arm's tip: its shape fits one antigen only (two sites per antibody).", fr: "Au bout de chaque bras : sa forme est complémentaire d'un seul antigène (deux sites par anticorps).", ar: "في نهاية كل ذراع: بنيته متكاملة مع مولد ضد واحد فقط (موقعان في كل جسم مضاد)." }, VH_COLOR, M.VhMini),
  el("hinge", { en: "Hinge", fr: "Charnière", ar: "المفصل" }, { en: "Lets the arms open and close.", fr: "Permet aux bras de s'ouvrir et se fermer.", ar: "يسمح للذراعين بالانفتاح والانغلاق." }, CH_COLOR, M.ChMini),
  el("disulfide", { en: "Disulfide bridges", fr: "Ponts disulfure", ar: "جسور ثنائية الكبريت" }, { en: "Hold the four chains together.", fr: "Relient les quatre chaînes.", ar: "تربط السلاسل الأربع ببعضها." }, SS_COLOR, M.SsMini),
  el("fab", { en: "Fab (binds the antigen)", fr: "Fab (fixe l'antigène)", ar: "Fab (يثبت مولد الضد)" }, { en: "An arm: the antigen-binding fragment.", fr: "Un bras : le fragment de liaison à l'antigène.", ar: "ذراع: الجزء الذي يرتبط بمولد الضد." }, VL_COLOR, M.AntibodyMini),
  el("fc", { en: "Fc (the stem)", fr: "Fc (le pied)", ar: "Fc (الجذع)" }, { en: "The constant stem, the same in all antibodies of a kind.", fr: "Le pied constant, le même dans tous les anticorps d'un type.", ar: "الجذع الثابت، نفسه في كل الأجسام المضادة من نفس النوع." }, CH_COLOR, M.ChMini),
  // HIV
  el("envelope", { en: "Envelope", fr: "Enveloppe", ar: "الغلاف" }, { en: "A piece of membrane taken from the cell the virus came out of.", fr: "Un morceau de membrane pris à la cellule dont le virus est sorti.", ar: "قطعة من غشاء الخلية التي خرج منها الفيروس." }, ENV_COLOR, M.VirusMini),
  el("gp120", { en: "gp120 (on gp41)", fr: "gp120 (sur gp41)", ar: "gp120 (على gp41)" }, { en: "The spikes that fix on the T4 lymphocyte's CD4: how HIV enters it.", fr: "Les spicules qui se fixent sur le CD4 du lymphocyte T4 : ainsi le VIH y entre.", ar: "النتوءات التي تتثبت على CD4 للمفاوية T4: هكذا يدخلها الفيروس." }, SPIKE_COLOR, M.SpikeMini),
  el("bilayer", { en: "Lipid bilayer", fr: "Bicouche lipidique", ar: "الطبقة الفوسفوليبيدية المضاعفة" }, { en: "The envelope's two layers of lipids.", fr: "Les deux couches de lipides de l'enveloppe.", ar: "طبقتا الدهون في الغلاف." }, LIPID_COLOR, M.LipidMini),
  el("matrix", { en: "Matrix (p17)", fr: "Matrice (p17)", ar: "المطرس (p17)" }, { en: "Proteins under the envelope.", fr: "Des protéines sous l'enveloppe.", ar: "بروتينات تحت الغلاف." }, MATRIX_COLOR, M.MatrixMini),
  el("capsid", { en: "Capsid (p24)", fr: "Capside (p24)", ar: "القفيصة (p24)" }, { en: "A cone of proteins round the genetic material.", fr: "Un cône de protéines autour du matériel génétique.", ar: "مخروط من البروتينات حول المادة الوراثية." }, CAPSID_COLOR, M.CapsidMini),
  el("rna", { en: "Two RNA molecules", fr: "Deux molécules d'ARN", ar: "جزيئتا ARN" }, { en: "HIV's genetic material.", fr: "Le matériel génétique du VIH.", ar: "المادة الوراثية لفيروس فقدان المناعة." }, RNA_COLOR, M.RnaMini),
  el("rt", { en: "Reverse transcriptase", fr: "Transcriptase inverse", ar: "إنزيم النسخ العكسي" }, { en: "The enzyme that copies the RNA into DNA once inside the cell.", fr: "L'enzyme qui copie l'ARN en ADN une fois dans la cellule.", ar: "الإنزيم الذي ينسخ ARN إلى ADN داخل الخلية." }, RT_COLOR, M.RtMini),
];

export const immunityStyle: Lesson = {
  id: "immunity-style",
  title: { en: "Immunity: style preview", fr: "Immunité : aperçu du style", ar: "المناعة: معاينة الأسلوب" },
  program: { en: "3AS · preview", fr: "3AS · aperçu", ar: "3 ثانوي · معاينة" },
  duration: 40,
  phases: [{ id: "look", start: 0, end: 40, name: { en: "The look of the immunity lessons", fr: "L'aspect des leçons d'immunité", ar: "مظهر دروس المناعة" }, short: { en: "Preview", fr: "Aperçu", ar: "معاينة" } }],
  root: "gallery",
  levels: {
    gallery: {
      id: "gallery",
      name: { en: "Blood and a virus", fr: "Le sang et un virus", ar: "الدم وفيروس" },
      unit: 0,
      camera: { position: [0, 3, 48], target: [0, 0, 0], min: 8, max: 140 },
      anchors: { antibody: [-13, 0, 6], hiv: [13, 1, 4] },
      Scene: GalleryScene,
    },
    antibody: {
      id: "antibody",
      name: { en: "Antibody", fr: "Anticorps", ar: "الجسم المضاد" },
      parent: "gallery",
      unit: 1e-10,
      camera: { position: [0, 6, 340], target: [0, 4, 0], min: 40, max: 700 },
      anchors: {},
      Scene: AntibodyScene,
    },
    hiv: {
      id: "hiv",
      name: { en: "HIV, layer by layer", fr: "Le VIH, couche par couche", ar: "فيروس فقدان المناعة، طبقة بطبقة" },
      parent: "gallery",
      unit: 1e-9,
      camera: { position: [0, 22, 470], target: [0, 8, 0], min: 60, max: 560 },
      anchors: {},
      Scene: HivScene,
    },
  },
  elements: Object.fromEntries(els.map((e) => [e.id, e])),
};
