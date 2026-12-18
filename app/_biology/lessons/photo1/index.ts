// Lesson: photosynthesis 1 — the chloroplast and its pigments (3AS sciences expérimentales, domain II, unit 1
// «آليات تحويل الطاقة الضوئية إلى طاقة كيميائية كامنة»). Words follow the program: مقر التركيب الضوئي، النسيج العمادي،
// النسيج الإسفنجي، الثغر، الصانعة الخضراء.

import type { ElementDef, Lesson, Tx } from "../../core/lesson";
import { A_CELL } from "../photo/leaf";
import { LEAF_SQUARE } from "../photo/plant";
import { A_CELL_CHLORO, MEMBRANE_COLOR, VESICLE_COLOR, WALL_COLOR } from "../photo/cell";
import { PHOTO_ELEMENTS } from "../photo";
import * as M from "../photo/minis";
import { ACETONE_COLOR, CAROTENE_COLOR, CHLA_COLOR, CHLB_COLOR, EXTRACT_COLOR, PAPER_COLOR, PORCELAIN_COLOR, SOLVENT_COLOR, XANTHO_COLOR } from "./chroma";
import * as B from "./minis";
import { BACTERIA_COLOR, SPIROGYRA_COLOR } from "./engelmann";
import { SPEC_TITLE, SpecPanel, specOut } from "./specPanel";
import { LAMP_COLOR, PRISM_COLOR } from "./spectrum";
import { Cell1, Chloro1, Chlorophyll1, Chroma1, Engelmann1, Leaf1, Photosystem1, Plant1, PsMembrane1, Spectrum1 } from "./scenes";
import { A_THYLAKOID } from "../photo/chloroplast";
import { A_PHOTOSYSTEM } from "./psmembrane";
import { ACCEPTOR_COLOR, PAIR, RC_COLOR } from "./photosystem";
import { C_COLOR, MG_COLOR, O_COLOR } from "./chlorophyll";
import { DURATION, PHASE_LEVEL, PHASES, span } from "./timing";

const CHROMA_NAME: Tx = { en: "Pigment chromatography", fr: "Chromatographie des pigments", ar: "كروماتوغرافيا الأصبغة" };

const el = (id: string, name: Tx, def: Tx, color: string, Mini: ElementDef["Mini"], extra: Partial<ElementDef> = {}): ElementDef => ({ id, name, def, color, Mini, ...extra });

/** the parts taken from the photosynthesis models */
const SHARED = [
  ...["leaf", "stem", "pot", "sunlight", "cuticle", "epidermis", "spongy", "nucleus", "vacuole", "mito", "vein", "xylem", "phloem", "airspace", "stoma", "guardcell", "gases"],
  // inside the chloroplast
  "outermembrane", "innermembrane", "intermembrane", "stroma", "granum", "thylakoid", "lamella", "starch", "plastoglobule", "cpdna", "ribosome",
  // the thylakoid membrane
  "thylakoidmembrane", "antenna", "photon", "electron",
];

const els: ElementDef[] = [
  ...SHARED.map((id) => PHOTO_ELEMENTS[id]),
  // a chloroplast in a leaf opens the palisade cell, in the cell it opens itself
  { ...PHOTO_ELEMENTS.chloroplast, deeper: { leaf: "cell", cell: "chloroplast" } },
  // the palisade cells: their level is one of them, alone
  { ...PHOTO_ELEMENTS.palisade, deeper: "cell" },
  el("cellwall", { en: "Cell wall (cellulose)", fr: "Paroi (cellulosique)", ar: "الجدار السليلوزي" }, { en: "A rigid, see-through wall round the plant cell: light goes through it.", fr: "Une paroi rigide et transparente autour de la cellule végétale : la lumière la traverse.", ar: "جدار صلب وشفاف يحيط بالخلية النباتية: يعبره الضوء." }, WALL_COLOR, M.CuticleMini),
  el("plasmamembrane", { en: "Plasma membrane", fr: "Membrane plasmique", ar: "الغشاء الهيولي" }, { en: "Under the wall, it bounds the cytoplasm.", fr: "Sous la paroi, elle limite le cytoplasme.", ar: "تحت الجدار، يحد الهيولى." }, MEMBRANE_COLOR, M.OuterMini),
  el("cytoplasm", { en: "Cytoplasm", fr: "Cytoplasme", ar: "الهيولى" }, { en: "A thin layer between the vacuole and the wall, with the organelles, small vesicles and the cytoskeleton's threads.", fr: "Une mince couche entre la vacuole et la paroi, avec les organites, de petites vésicules et les filaments du cytosquelette.", ar: "طبقة رقيقة بين الفجوة والجدار، فيها العضيات وحويصلات صغيرة وخيوط الهيكل الخلوي." }, VESICLE_COLOR, M.AirMini),
  // the chromatography bench
  el("mortar", { en: "Mortar and pestle", fr: "Mortier et pilon", ar: "الهاون والمدقة" }, { en: "The leaves are ground in it, with a little sand: the cells burst and free their chloroplasts.", fr: "On y broie les feuilles, avec un peu de sable : les cellules éclatent et libèrent leurs chloroplastes.", ar: "تُسحق فيه الأوراق مع قليل من الرمل: تتفجر الخلايا وتحرر صانعاتها الخضراء." }, PORCELAIN_COLOR, B.MortarMini),
  el("acetone", { en: "Acetone (90%)", fr: "Acétone (90 %)", ar: "الأسيتون (⁦90%⁩)" }, { en: "An organic solvent: the pigments dissolve in it, not in water.", fr: "Un solvant organique : les pigments s'y dissolvent, pas dans l'eau.", ar: "مذيب عضوي: تذوب فيه الأصبغة، ولا تذوب في الماء." }, ACETONE_COLOR, B.BottleMini),
  el("filter", { en: "Funnel and filter paper", fr: "Entonnoir et papier filtre", ar: "القمع وورق الترشيح" }, { en: "It holds back the sand and the bits of leaf; the green liquid goes through.", fr: "Il retient le sable et les débris de feuilles ; le liquide vert passe.", ar: "يحجز الرمل وبقايا الأوراق؛ ويمر السائل الأخضر." }, PAPER_COLOR, B.FilterMini),
  el("extract", { en: "Crude pigment extract", fr: "Solution brute de pigments", ar: "المحلول الخام للأصبغة" }, { en: "A dark green solution: all the leaf's pigments mixed together.", fr: "Une solution vert foncé : tous les pigments de la feuille mélangés.", ar: "محلول أخضر داكن: كل أصبغة الورقة ممزوجة معاً." }, EXTRACT_COLOR, B.ExtractMini),
  el("capillary", { en: "Capillary tube", fr: "Tube capillaire", ar: "الأنبوب الشعري" }, { en: "A very thin glass tube: it puts a small drop of extract on the paper; dried, then again, so the spot is concentrated.", fr: "Un tube de verre très fin : il dépose une petite goutte d'extrait sur le papier ; on sèche, puis on recommence, pour concentrer le dépôt.", ar: "أنبوب زجاجي رفيع جداً: يضع قطرة صغيرة من المستخلص على الورق، تُجفف ثم يُعاد الوضع لتركيز البقعة." }, "#cfe8ff", B.CapillaryMini),
  el("paper", { en: "Chromatography paper", fr: "Papier chromatographique", ar: "ورق الكروماتوغرافيا" }, { en: "A strip of absorbent paper: the solvent climbs it by capillarity.", fr: "Une bande de papier absorbant : le solvant y monte par capillarité.", ar: "شريط من ورق ماص: يصعد فيه المذيب بالخاصية الشعرية." }, PAPER_COLOR, B.PaperMini),
  el("spotline", { en: "Starting line (spot)", fr: "Ligne de départ (dépôt)", ar: "خط الانطلاق (البقعة)" }, { en: "Drawn in pencil, above the solvent: the extract is put on it, and the distances are measured from it.", fr: "Tracée au crayon, au-dessus du solvant : l'extrait y est déposé, et les distances se mesurent à partir d'elle.", ar: "يُرسم بقلم الرصاص فوق مستوى المذيب: يوضع عليه المستخلص، ومنه تُقاس المسافات." }, EXTRACT_COLOR, B.SpotMini),
  el("chamber", { en: "Chromatography tank", fr: "Cuve à chromatographie", ar: "حوض الكروماتوغرافيا" }, { en: "A closed glass tube: its air is full of solvent vapour, so the paper does not dry.", fr: "Un tube de verre fermé : son air est saturé de vapeur de solvant, le papier ne sèche pas.", ar: "أنبوب زجاجي مغلق: هواؤه مشبع ببخار المذيب فلا يجف الورق." }, "#d8f0ff", B.ChamberMini),
  el("eluent", { en: "Solvent (petroleum ether + acetone)", fr: "Solvant (éther de pétrole + acétone)", ar: "المذيب (إيثر البترول + أسيتون)" }, { en: "It climbs the paper and carries each pigment: the further, the more soluble the pigment is in it and the less the paper holds it.", fr: "Il monte le long du papier et entraîne chaque pigment, d'autant plus loin que le pigment y est soluble et peu retenu par le papier.", ar: "يصعد على الورق ويجرّ كل صبغة، فتبتعد أكثر كلما كانت أكثر ذوباناً فيه وأقل تثبيتاً على الورق." }, SOLVENT_COLOR, B.EluentMini),
  el("front", { en: "Solvent front", fr: "Front du solvant", ar: "جبهة المذيب" }, { en: "How far the solvent went, marked in pencil when the strip is taken out. Rf = a pigment's distance ÷ the front's.", fr: "Jusqu'où le solvant est monté, marqué au crayon quand on sort la bande. Rf = distance du pigment ÷ distance du front.", ar: "أبعد نقطة بلغها المذيب، تُعلَّم بقلم الرصاص عند إخراج الشريط. ⁦Rf⁩ = مسافة الصبغة ÷ مسافة الجبهة." }, "#bfe3ff", B.FrontMini),
  el("carotene", { en: "Carotene", fr: "Carotène", ar: "الكاروتين" }, { en: "Orange-yellow; the most soluble in the solvent: it goes highest, just under the front.", fr: "Jaune orangé ; le plus soluble dans le solvant : il monte le plus haut, juste sous le front.", ar: "أصفر برتقالي؛ الأكثر ذوباناً في المذيب: يصعد إلى الأعلى، تحت الجبهة مباشرة." }, CAROTENE_COLOR, B.CaroteneMini),
  el("xanthophyll", { en: "Xanthophylls", fr: "Xanthophylles", ar: "الكزانتوفيل" }, { en: "Yellow, under the carotene; with it, they are the carotenoids.", fr: "Jaunes, sous le carotène ; avec lui, ce sont les caroténoïdes.", ar: "صفراء، تحت الكاروتين؛ وهي معه تشكل الكاروتينات." }, XANTHO_COLOR, B.XanthophyllMini),
  el("chla", { en: "Chlorophyll a", fr: "Chlorophylle a", ar: "اليخضور أ" }, { en: "Blue-green, the most abundant pigment; at the heart of the photosystems.", fr: "Vert bleuté, le pigment le plus abondant ; au cœur des photosystèmes.", ar: "أخضر مزرق، الصبغة الأكثر وفرة؛ في قلب النظامين الضوئيين." }, CHLA_COLOR, B.ChlaMini),
  el("chlb", { en: "Chlorophyll b", fr: "Chlorophylle b", ar: "اليخضور ب" }, { en: "Yellow-green; the least soluble: it stays lowest.", fr: "Vert jaune ; la moins soluble : elle reste la plus basse.", ar: "أخضر مصفر؛ الأقل ذوباناً: يبقى في الأسفل." }, CHLB_COLOR, B.ChlbMini),
  // light and the pigments
  el("whitelight", { en: "White light (lamp and slit)", fr: "Lumière blanche (lampe et fente)", ar: "الضوء الأبيض (مصباح وشق)" }, { en: "A mix of all the colours of the visible, from violet (400 nm) to red (700 nm).", fr: "Un mélange de toutes les couleurs du visible, du violet (400 nm) au rouge (700 nm).", ar: "مزيج من كل ألوان الضوء المرئي، من البنفسجي (⁦400 nm⁩) إلى الأحمر (⁦700 nm⁩)." }, LAMP_COLOR, B.LampMini),
  el("prismglass", { en: "Prism", fr: "Prisme", ar: "الموشور" }, { en: "Glass that bends each colour by its own amount, violet the most and red the least: it spreads white light out.", fr: "Un verre qui dévie chaque couleur différemment, le violet le plus et le rouge le moins : il étale la lumière blanche.", ar: "زجاج يحرف كل لون بمقدار خاص، البنفسجي أكثر والأحمر أقل: فيفرّق الضوء الأبيض." }, PRISM_COLOR, B.PrismMini),
  el("spectrumscreen", { en: "Visible spectrum (on the screen)", fr: "Spectre visible (sur l'écran)", ar: "الطيف المرئي (على الشاشة)" }, { en: "The colours side by side. Through the extract, dark bands appear in the violet-blue and the red: those lights are absorbed.", fr: "Les couleurs côte à côte. À travers l'extrait, des bandes sombres apparaissent dans le bleu-violet et le rouge : ces radiations sont absorbées.", ar: "الألوان جنباً إلى جنب. عبر المستخلص تظهر أشرطة قاتمة في الأزرق البنفسجي والأحمر: هذه الإشعاعات ممتصة." }, "#64d2ff", B.SpectrumMini),
  el("cuvette", { en: "Cuvette", fr: "Cuve", ar: "الحوض" }, { en: "A small glass tank with flat sides: the light crosses the solution in it.", fr: "Une petite cuve de verre à faces planes : la lumière traverse la solution qu'elle contient.", ar: "حوض زجاجي صغير ذو وجوه مستوية: يعبر الضوء المحلول الذي فيه." }, "#d8f0ff", B.CuvetteMini),
  el("absorption", { en: "Absorption spectrum", fr: "Spectre d'absorption", ar: "طيف الامتصاص" }, { en: "How much the pigments absorb at each wavelength: two peaks, violet-blue and red; little in the green.", fr: "Ce que les pigments absorbent à chaque longueur d'onde : deux pics, bleu-violet et rouge ; peu dans le vert.", ar: "مقدار ما تمتصه الأصبغة عند كل طول موجة: قمتان في الأزرق البنفسجي والأحمر، وقليل في الأخضر." }, "#3ddc6e", B.AbsorptionMini),
  el("spirogyra", { en: "Spirogyra (green alga)", fr: "Spirogyre (algue verte)", ar: "السبيروجيرا (طحلب أخضر)" }, { en: "A filament of cells, each with a ribbon-shaped chloroplast in a spiral.", fr: "Un filament de cellules, chacune avec un chloroplaste en ruban spiralé.", ar: "خيط من الخلايا، في كل منها صانعة خضراء شريطية حلزونية." }, SPIROGYRA_COLOR, B.SpirogyraMini),
  el("microspectrum", { en: "Light spread into a spectrum", fr: "Lumière décomposée en spectre", ar: "ضوء محلَّل إلى طيف" }, { en: "Engelmann lit the filament with a small spectrum: each part of the alga gets one colour.", fr: "Engelmann éclaire le filament par un petit spectre : chaque partie de l'algue reçoit une couleur.", ar: "أضاء إنجلمان الخيط بطيف صغير: يتلقى كل جزء من الطحلب لوناً واحداً." }, "#bf5af2", B.MicroSpectrumMini),
  el("bacteria", { en: "Aerobic bacteria", fr: "Bactéries aérobies", ar: "بكتيريا هوائية" }, { en: "They need O₂ and swim toward it: they gather where the alga gives off the most.", fr: "Elles ont besoin d'O₂ et nagent vers lui : elles se rassemblent là où l'algue en dégage le plus.", ar: "تحتاج إلى ⁦O₂⁩ وتسبح نحوه: تتجمع حيث يطرح الطحلب أكبر كمية منه." }, BACTERIA_COLOR, B.BacteriaMini),
  // the photosystem and the chlorophyll molecule
  el("photosystem", { en: "Photosystem", fr: "Photosystème", ar: "النظام الضوئي" }, { en: "A unit of the thylakoid membrane: an antenna of pigments held by proteins, around a reaction centre.", fr: "Une unité de la membrane du thylakoïde : une antenne de pigments portés par des protéines, autour d'un centre réactionnel.", ar: "وحدة في غشاء التيلاكويد: هوائي من الأصبغة تحملها بروتينات، حول مركز تفاعل." }, "#30d158", B.PhotosystemMini),
  el("reactioncentre", { en: "Reaction centre (a pair of chlorophyll a)", fr: "Centre réactionnel (une paire de chlorophylles a)", ar: "مركز التفاعل (زوج من اليخضور أ)" }, { en: "Two special chlorophyll a: excited, one gives an electron away — the only pigments that do.", fr: "Deux chlorophylles a particulières : excitées, l'une cède un électron — les seuls pigments à le faire.", ar: "جزيئتا يخضور أ خاصتان: عند إثارتهما تفقد إحداهما إلكتروناً — وهي الأصبغة الوحيدة التي تفعل ذلك." }, RC_COLOR, B.ReactionCentreMini),
  el("primaryacceptor", { en: "Primary electron acceptor", fr: "Accepteur primaire d'électrons", ar: "المستقبل الأولي للإلكترونات" }, { en: "It takes the electron the centre gives: the first link of the chain.", fr: "Il reçoit l'électron cédé par le centre : le premier maillon de la chaîne.", ar: "يستقبل الإلكترون الذي يفقده المركز: أول حلقة في السلسلة." }, ACCEPTOR_COLOR, B.AcceptorMini),
  el("porphyrin", { en: "Porphyrin ring (the head)", fr: "Noyau porphyrine (la tête)", ar: "الحلقة البورفيرينية (الرأس)" }, { en: "Four small rings joined in a flat square: it catches the light.", fr: "Quatre petits cycles réunis en un carré plat : il capte la lumière.", ar: "أربع حلقات صغيرة مجتمعة في مربع مسطح: تلتقط الضوء." }, C_COLOR, B.PorphyrinMini),
  el("magnesium", { en: "Magnesium (Mg²⁺)", fr: "Magnésium (Mg²⁺)", ar: "المغنزيوم (⁦Mg²⁺⁩)" }, { en: "One atom at the centre of the ring, held by its four nitrogens.", fr: "Un atome au centre du noyau, tenu par ses quatre azotes.", ar: "ذرة واحدة في مركز الحلقة، تمسكها ذرات الآزوت الأربع." }, MG_COLOR, B.MagnesiumMini),
  el("phytol", { en: "Phytol tail", fr: "Queue phytol", ar: "ذيل الفيتول" }, { en: "A long chain of carbons: it holds the molecule in the membrane.", fr: "Une longue chaîne carbonée : elle ancre la molécule dans la membrane.", ar: "سلسلة كربونية طويلة: تثبت الجزيئة في الغشاء." }, "#8f979f", B.PhytolMini),
  el("sidegroup", { en: "CH₃ (chlorophyll a) or CHO (chlorophyll b)", fr: "CH₃ (chlorophylle a) ou CHO (chlorophylle b)", ar: "المجموعة ⁦CH₃⁩ (يخضور أ) أو ⁦CHO⁩ (يخضور ب)" }, { en: "The only difference between chlorophyll a and b: one small group on the ring.", fr: "La seule différence entre chlorophylles a et b : un petit groupement sur le noyau.", ar: "الفرق الوحيد بين اليخضور أ و ب: مجموعة صغيرة على الحلقة." }, O_COLOR, B.SideGroupMini),
  el("actionspectrum", { en: "Action spectrum", fr: "Spectre d'action", ar: "طيف العمل" }, { en: "How much photosynthesis each wavelength drives (here, the bacteria counted). It follows the absorption spectrum: the light used is the light absorbed.", fr: "L'intensité de la photosynthèse à chaque longueur d'onde (ici, les bactéries comptées). Il suit le spectre d'absorption : la lumière utilisée est celle qui est absorbée.", ar: "شدة التركيب الضوئي عند كل طول موجة (هنا البكتيريا المحصاة). يوافق طيف الامتصاص: الضوء المستعمل هو الضوء الممتص." }, "#ffd60a", B.ActionMini),
];

/** going deeper from a level: the thylakoid opens its membrane, a photosystem itself, its chlorophylls the molecule */
const DEEPER: Record<string, ElementDef["deeper"]> = {
  thylakoid: { chloroplast: "psmembrane" },
  granum: { chloroplast: "psmembrane" },
  photosystem: { psmembrane: "photosystem" },
  antenna: { psmembrane: "photosystem" },
  reactioncentre: "chlorophyll",
  chla: { photosystem: "chlorophyll" },
  chlb: { photosystem: "chlorophyll" },
};
export const PHOTO1_ELEMENTS: Record<string, ElementDef> = Object.fromEntries(els.map((e) => [e.id, DEEPER[e.id] ? { ...e, deeper: DEEPER[e.id] } : e]));

export const photo1Lesson: Lesson = {
  id: "photo1",
  title: { en: "Photosynthesis: the chloroplast and its pigments", fr: "Photosynthèse : le chloroplaste et ses pigments", ar: "التركيب الضوئي: الصانعة الخضراء وأصبغتها" },
  program: { en: "3AS · Domain II · Unit 1 · 1", fr: "3AS · Domaine II · Unité 1 · 1", ar: "3 ثانوي · المجال 2 · الوحدة 1 · 1" },
  duration: DURATION,
  phases: PHASES,
  root: "plant",
  levels: {
    plant: {
      id: "plant",
      name: { en: "A plant in the light", fr: "Une plante à la lumière", ar: "نبتة في الضوء" },
      unit: 0.01,
      camera: { position: [2, 12, 60], target: [-6, 4, 0], min: 10, max: 150 },
      anchors: { leaf: LEAF_SQUARE, chroma: LEAF_SQUARE, spectrum: LEAF_SQUARE },
      Scene: Plant1,
    },
    leaf: {
      id: "leaf",
      name: { en: "Leaf, cross-section", fr: "Feuille, coupe transversale", ar: "مقطع عرضي في الورقة" },
      parent: "plant",
      unit: 2e-5,
      camera: { position: [20, 13, 44], target: [0, 0, 0], min: 8, max: 120 },
      anchors: { cell: A_CELL },
      Scene: Leaf1,
    },
    cell: {
      id: "cell",
      name: { en: "A palisade cell", fr: "Une cellule palissadique", ar: "خلية عمادية" },
      parent: "leaf",
      unit: 3e-6,
      camera: { position: [13, 3, 54], target: [0, 0.5, 0], min: 10, max: 120 },
      anchors: { chloroplast: A_CELL_CHLORO },
      Scene: Cell1,
    },
    chloroplast: {
      id: "chloroplast",
      name: { en: "A chloroplast, cut open", fr: "Un chloroplaste en coupe", ar: "صانعة خضراء في مقطع" },
      parent: "cell",
      unit: 2e-7,
      camera: { position: [0, 10, 31], target: [0, -0.5, -2], min: 8, max: 90 },
      anchors: { psmembrane: A_THYLAKOID },
      Scene: Chloro1,
    },
    psmembrane: {
      id: "psmembrane",
      name: { en: "Thylakoid membrane", fr: "Membrane du thylakoïde", ar: "غشاء التيلاكويد" },
      parent: "chloroplast",
      unit: 1e-9,
      camera: { position: [0, 60, 92], target: [0, -2, 4], min: 12, max: 200 },
      anchors: { photosystem: A_PHOTOSYSTEM },
      Scene: PsMembrane1,
    },
    photosystem: {
      id: "photosystem",
      name: { en: "A photosystem", fr: "Un photosystème", ar: "نظام ضوئي" },
      parent: "psmembrane",
      unit: 1e-9,
      camera: { position: [0, 46, 31], target: [0, -1, 3.5], min: 6, max: 110 },
      anchors: { chlorophyll: PAIR },
      Scene: Photosystem1,
    },
    chlorophyll: {
      id: "chlorophyll",
      name: { en: "A chlorophyll molecule", fr: "Une molécule de chlorophylle", ar: "جزيئة يخضور" },
      parent: "photosystem",
      unit: 1e-10,
      camera: { position: [8, 8, 74], target: [0, 3, 0], min: 8, max: 140 },
      anchors: {},
      Scene: Chlorophyll1,
    },
    chroma: {
      id: "chroma",
      name: CHROMA_NAME,
      parent: "plant",
      unit: 0.01,
      camera: { position: [0, 27, 50], target: [-3, 5, 1], min: 8, max: 120 },
      anchors: {},
      Scene: Chroma1,
    },
    spectrum: {
      id: "spectrum",
      name: { en: "Optical bench", fr: "Banc d'optique", ar: "المنصة البصرية" },
      parent: "plant",
      unit: 0.01,
      camera: { position: [2, 16, 50], target: [-3, 10, 0], min: 8, max: 120 },
      anchors: { engelmann: [12, 8, 0] },
      Scene: Spectrum1,
    },
    engelmann: {
      id: "engelmann",
      name: { en: "Engelmann's experiment", fr: "L'expérience d'Engelmann", ar: "تجربة إنجلمان" },
      parent: "spectrum",
      unit: 5e-6,
      camera: { position: [0, 7, 48], target: [0, 4, 0], min: 8, max: 120 },
      anchors: {},
      Scene: Engelmann1,
    },
  },
  elements: PHOTO1_ELEMENTS,
  phaseLevel: PHASE_LEVEL,
  next: { lesson: "photo2" },
  experiments: [
    { id: "chromatography", name: CHROMA_NAME, phase: "pigments", level: "chroma" },
    { id: "spectra", name: { en: "Absorption and action spectra", fr: "Spectres d'absorption et d'action", ar: "طيفا الامتصاص والعمل" }, phase: "spectrum", level: "spectrum" },
  ],
  panels: [{ id: "spectrum", name: SPEC_TITLE, icon: "bench", levels: ["spectrum", "engelmann"], Panel: SpecPanel, from: span("spectrum").start, table: specOut }],
};
