// Lesson: the humoral response (3AS sciences expérimentales, domain I, unit «دور البروتينات في الدفاع عن الذات», lesson
// 2). Words follow the program: الاستجابة المناعية ذات الوساطة الخلطية، الذيفان الكزازي، الذيفان المعدل (اللاتوكسين)، المصل،
// الأجسام المضادة، النوعية.

import type { ElementDef, Lesson, Tx } from "../../core/lesson";
import * as M from "./minis";
import { AntibodyStudyScene } from "./antibody";
import { LymphNodeScene, PlasmaScene, ResponseScene } from "./bcells";
import { ComplexCellScene, ComplexScene } from "./complex";
import { CH_COLOR, CL_COLOR, SS_COLOR, VH_COLOR } from "../immunity/antibody";
import { ANTIGEN_COLOR, SERUM_COLOR } from "./ouch";
import { OUCH_TITLE, OuchPanel, ouchOut } from "./ouchPanel";
import { AGAR, PlateScene } from "./plate";
import { MOUSE_COLOR, TransferScene } from "./transfer";
import { TRANSFER_TITLE, TransferPanel, transferOut } from "./transferPanel";
import { DURATION, LIQUID, PHASE_LEVEL, PHASES, span } from "./timing";

const el = (id: string, name: Tx, def: Tx, color: string, Mini: ElementDef["Mini"], extra: Partial<ElementDef> = {}): ElementDef => ({ id, name, def, color, Mini, ...extra });

const mouse = (n: number, def: Tx, Mini: ElementDef["Mini"]) => el(`mouse${n}`, { en: `Mouse ${n}`, fr: `Souris ${n}`, ar: `الفأر ${n}` }, def, MOUSE_COLOR, Mini);

const els: ElementDef[] = [
  mouse(
    1,
    {
      en: "Injected with tetanus toxin: it trembles, its muscles stiffen (tetanus) and it dies in a few days.",
      fr: "Reçoit la toxine tétanique : elle tremble, ses muscles se contractent (tétanos) et elle meurt en quelques jours.",
      ar: "حُقن بالذيفان الكزازي: يرتجف وتتقلص عضلاته (الكزاز) ويموت خلال أيام.",
    },
    M.DeadMouseMini,
  ),
  mouse(
    2,
    {
      en: "Injected with anatoxin (the toxin made harmless, keeping its shape), then with the toxin 15 days later: it lives. It has been immunised.",
      fr: "Reçoit l'anatoxine (la toxine rendue inoffensive, qui garde sa forme), puis la toxine 15 jours après : elle survit. Elle a été immunisée.",
      ar: "حُقن بالذيفان المعدل (ذيفان فقد سميته واحتفظ بشكله)، ثم بالذيفان بعد 15 يوما: يعيش. لقد اكتسب مناعة.",
    },
    M.MouseMini,
  ),
  mouse(
    3,
    {
      en: "Never injected with anatoxin: it gets the serum of mouse 2, then the toxin, and lives. What protects is in the serum.",
      fr: "N'a jamais reçu d'anatoxine : elle reçoit le sérum de la souris 2, puis la toxine, et survit. Ce qui protège est dans le sérum.",
      ar: "لم يُحقن بالذيفان المعدل: يتلقى مصل الفأر 2 ثم الذيفان ويعيش. ما يحمي موجود في المصل.",
    },
    M.MouseMini,
  ),
  mouse(
    4,
    {
      en: "Gets the serum of mouse 2, then diphtheria toxin: it dies. The serum protects only against the tetanus toxin: the protection is specific.",
      fr: "Reçoit le sérum de la souris 2, puis la toxine diphtérique : elle meurt. Le sérum ne protège que contre la toxine tétanique : la protection est spécifique.",
      ar: "يتلقى مصل الفأر 2 ثم الذيفان الخناقي: يموت. المصل يحمي فقط من الذيفان الكزازي: الحماية نوعية.",
    },
    M.DeadMouseMini,
  ),
  el(
    "toxin",
    { en: "Tetanus toxin", fr: "Toxine tétanique", ar: "الذيفان الكزازي" },
    {
      en: "A protein made by the tetanus bacterium (Clostridium tetani): it blocks the nerves that relax the muscles; deadly. An antigen: non-self.",
      fr: "Une protéine produite par le bacille tétanique (Clostridium tetani) : elle bloque les nerfs qui relâchent les muscles ; mortelle. Un antigène : du non-soi.",
      ar: "بروتين تنتجه بكتيريا الكزاز: يعطل الأعصاب التي ترخي العضلات؛ قاتل. مولد ضد: لاذات.",
    },
    LIQUID.toxin,
    M.ToxinMini,
  ),
  el(
    "anatoxin",
    { en: "Tetanus anatoxin (toxoid)", fr: "Anatoxine tétanique", ar: "الذيفان الكزازي المعدّل" },
    {
      en: "The toxin treated with heat and formaldehyde: harmless, but the same shape, so the body learns to make antibodies against it (the vaccine).",
      fr: "La toxine traitée par la chaleur et le formol : inoffensive, mais de même forme, l'organisme apprend à produire des anticorps contre elle (le vaccin).",
      ar: "الذيفان المعالج بالحرارة والفورمول: غير ضار لكن بنفس الشكل، فتتعلم العضوية إنتاج أجسام مضادة ضده (اللقاح).",
    },
    LIQUID.anatoxin,
    M.AnatoxinMini,
  ),
  el(
    "diphtheria",
    { en: "Diphtheria toxin", fr: "Toxine diphtérique", ar: "الذيفان الخناقي" },
    { en: "Another bacterium's toxin, another antigen: the serum of mouse 2 does not protect against it.", fr: "La toxine d'une autre bactérie, un autre antigène : le sérum de la souris 2 ne protège pas contre elle.", ar: "ذيفان بكتيريا أخرى، مولد ضد آخر: مصل الفأر 2 لا يحمي منه." },
    LIQUID.diphtheria,
    M.DiphtheriaMini,
  ),
  el("syringe", { en: "Syringe", fr: "Seringue", ar: "المحقنة" }, { en: "Injects into the mouse, or takes blood from it.", fr: "Injecte dans la souris, ou y prélève du sang.", ar: "تحقن في الفأر أو تأخذ منه الدم." }, "#5ac8fa", M.SyringeMini),
  el(
    "serum",
    { en: "Serum", fr: "Sérum", ar: "المصل" },
    {
      en: "The liquid of the blood once it has clotted (above the blood cells after spinning). The serum of mouse 2 carries its antibodies against the tetanus toxin.",
      fr: "Le liquide du sang une fois coagulé (au-dessus des cellules après centrifugation). Le sérum de la souris 2 contient ses anticorps contre la toxine tétanique.",
      ar: "سائل الدم بعد تخثره (فوق الخلايا بعد النبذ). مصل الفأر 2 يحمل أجسامه المضادة للذيفان الكزازي.",
    },
    LIQUID.serum,
    M.SerumMini,
  ),
  // the Ouchterlony test
  el(
    "agar",
    { en: "Agar gel", fr: "Gélose", ar: "الهلام (الآغار)" },
    { en: "A thin layer of gel in a Petri dish: antibodies and antigens diffuse through it from their wells, towards each other.", fr: "Une fine couche de gel dans une boîte de Petri : anticorps et antigènes y diffusent depuis leurs puits, les uns vers les autres.", ar: "طبقة رقيقة من الهلام في علبة بتري: تنتشر فيها الأجسام المضادة ومولدات الضد من حفرها نحو بعضها." },
    AGAR,
    M.AgarMini,
  ),
  el("centrewell", { en: "Serum well", fr: "Puits du sérum", ar: "حفرة المصل" }, { en: "In the centre: the serum, with its antibodies.", fr: "Au centre : le sérum, avec ses anticorps.", ar: "في المركز: المصل بأجسامه المضادة." }, SERUM_COLOR, M.CentreWellMini),
  el("antigenwell", { en: "Antigen well", fr: "Puits d'antigène", ar: "حفرة مولد الضد" }, { en: "Round the centre: one antigen in each.", fr: "Autour du centre : un antigène dans chacun.", ar: "حول المركز: مولد ضد في كل منها." }, ANTIGEN_COLOR.toxin, M.AntigenWellMini),
  el(
    "arc",
    { en: "Precipitation arc", fr: "Arc de précipitation", ar: "قوس الترسب" },
    {
      en: "Where antibodies meet the antigen they fit, they bind into large complexes that precipitate: a white line. No arc: the serum has no antibody against that antigen.",
      fr: "Là où les anticorps rencontrent l'antigène qui leur correspond, ils forment de gros complexes qui précipitent : une ligne blanche. Pas d'arc : le sérum n'a pas d'anticorps contre cet antigène.",
      ar: "حيث تلتقي الأجسام المضادة بمولد الضد الموافق لها ترتبط في معقدات كبيرة تترسب: خط أبيض. غياب القوس: المصل لا يحتوي على أجسام مضادة لمولد الضد ذاك.",
    },
    "#ffffff",
    M.ArcMini,
  ),
  el("pipette", { en: "Micropipette", fr: "Micropipette", ar: "الماصة الدقيقة" }, { en: "Puts a small, exact volume in each well.", fr: "Dépose un petit volume précis dans chaque puits.", ar: "تضع حجما صغيرا ودقيقا في كل حفرة." }, "#5e5ce6", M.PipetteMini),
  // the antibody
  el(
    "antibody",
    { en: "Antibody (immunoglobulin)", fr: "Anticorps (immunoglobuline)", ar: "الجسم المضاد (غلوبولين مناعي)" },
    {
      en: "A protein made by plasma cells and carried by the serum: a Y of four chains (two heavy, two light) held by disulfide bridges. Its two arms end in binding sites that fit one antigen only (specific).",
      fr: "Une protéine produite par les plasmocytes et transportée par le sérum : un Y de quatre chaînes (deux lourdes, deux légères) reliées par des ponts disulfure. Ses deux bras se terminent par des sites de fixation qui ne correspondent qu'à un antigène (spécifique).",
      ar: "بروتين تنتجه الخلايا البلازمية وينقله المصل: شكل Y من أربع سلاسل (اثنتان ثقيلتان واثنتان خفيفتان) تربطها جسور ثنائية الكبريت. ينتهي ذراعاه بموقعي تثبيت يوافقان مولد ضد واحدا فقط (نوعي).",
    },
    CH_COLOR,
    M.AntibodyMini,
  ),
  el("heavychain", { en: "Heavy chain", fr: "Chaîne lourde", ar: "السلسلة الثقيلة" }, { en: "The long chain (about 440 amino acids): one arm and half the stem; there are two, the same.", fr: "La chaîne longue (environ 440 acides aminés) : un bras et la moitié de la tige ; il y en a deux, identiques.", ar: "السلسلة الطويلة (حوالي 440 حمضا أمينيا): ذراع ونصف الساق؛ توجد اثنتان متماثلتان." }, CH_COLOR, M.HeavyChainMini),
  el("lightchain", { en: "Light chain", fr: "Chaîne légère", ar: "السلسلة الخفيفة" }, { en: "The short chain (about 220 amino acids), along the outside of each arm; there are two, the same.", fr: "La chaîne courte (environ 220 acides aminés), le long de chaque bras ; il y en a deux, identiques.", ar: "السلسلة القصيرة (حوالي 220 حمضا أمينيا) على طول كل ذراع؛ توجد اثنتان متماثلتان." }, CL_COLOR, M.LightChainMini),
  el("disulfide", { en: "Disulfide bridge", fr: "Pont disulfure", ar: "جسر ثنائي الكبريت" }, { en: "A bond between two sulfur atoms: it holds the heavy chains together, and each light chain to its heavy chain.", fr: "Une liaison entre deux atomes de soufre : elle relie les chaînes lourdes entre elles, et chaque chaîne légère à sa chaîne lourde.", ar: "رابطة بين ذرتي كبريت: تربط السلسلتين الثقيلتين ببعضهما، وكل سلسلة خفيفة بسلسلتها الثقيلة." }, SS_COLOR, M.DisulfideMini),
  el(
    "variable",
    { en: "Variable region (binding site)", fr: "Région variable (site de fixation)", ar: "المنطقة المتغيرة (موقع التثبيت)" },
    {
      en: "The tips of the arms: their amino acids differ from one antibody to another, giving each a site shaped to fit one antigen. Two sites per antibody.",
      fr: "Les extrémités des bras : leurs acides aminés diffèrent d'un anticorps à l'autre, ce qui donne à chacun un site de la forme d'un antigène. Deux sites par anticorps.",
      ar: "أطراف الذراعين: تختلف أحماضها الأمينية من جسم مضاد لآخر فتمنح كلا منها موقعا يوافق شكل مولد ضد واحد. موقعان لكل جسم مضاد.",
    },
    VH_COLOR,
    M.VariableMini,
  ),
  el("constant", { en: "Constant region", fr: "Région constante", ar: "المنطقة الثابتة" }, { en: "The rest of the chains: the same in all antibodies of a class. The stem is recognised by the macrophages.", fr: "Le reste des chaînes : le même dans tous les anticorps d'une classe. La tige est reconnue par les macrophages.", ar: "بقية السلاسل: نفسها في كل الأجسام المضادة من نفس الصنف. يتعرف على الساق البلعميات الكبيرة." }, CL_COLOR, M.ConstantMini),
  el("toxinmol", { en: "Tetanus toxin molecule", fr: "Molécule de toxine tétanique", ar: "جزيئة الذيفان الكزازي" }, { en: "The antigen: a protein of three domains made by the tetanus bacterium. Free, it acts on the nerves; bound by antibodies, it cannot.", fr: "L'antigène : une protéine à trois domaines produite par le bacille tétanique. Libre, elle agit sur les nerfs ; liée aux anticorps, elle ne le peut plus.", ar: "مولد الضد: بروتين من ثلاثة ميادين تنتجه بكتيريا الكزاز. حرا يؤثر على الأعصاب، ومرتبطا بالأجسام المضادة لا يستطيع ذلك." }, ANTIGEN_COLOR.toxin, M.ToxinMolMini),
  el(
    "immunecomplex",
    { en: "Immune complex", fr: "Complexe immun", ar: "المعقد المناعي" },
    {
      en: "Antigens and antibodies bound into a network (each antibody holding two antigens): the antigen is neutralised, and the complex is removed by macrophages.",
      fr: "Antigènes et anticorps liés en réseau (chaque anticorps tenant deux antigènes) : l'antigène est neutralisé, et le complexe est éliminé par les macrophages.",
      ar: "مولدات ضد وأجسام مضادة مرتبطة في شبكة (كل جسم مضاد يمسك مولدي ضد): يُبطل مفعول مولد الضد ويُزال المعقد بواسطة البلعميات الكبيرة.",
    },
    "#ffd60a",
    M.ImmuneComplexMini,
  ),
  el("macrophage", { en: "Macrophage", fr: "Macrophage", ar: "البلعمية الكبيرة" }, { en: "A large white cell that engulfs particles (phagocytosis), here the immune complexes, and digests them with its lysosomes.", fr: "Un grand globule blanc qui englobe des particules (phagocytose), ici les complexes immuns, et les digère grâce à ses lysosomes.", ar: "خلية بيضاء كبيرة تبتلع الجسيمات (البلعمة)، هنا المعقدات المناعية، وتهضمها بجسيماتها الحالة." }, "#ffc48a", M.MacrophageMini),
  // B cells
  el("lymphnode", { en: "Lymph node", fr: "Ganglion lymphatique", ar: "العقدة اللمفاوية" }, { en: "Where lymphocytes meet the antigens brought by the lymph: the immune response starts here.", fr: "Là où les lymphocytes rencontrent les antigènes apportés par la lymphe : la réponse immunitaire y commence.", ar: "حيث تلتقي اللمفاويات بمولدات الضد التي يحملها اللمف: هنا تبدأ الاستجابة المناعية." }, "#9fe8c0", M.LymphNodeMini),
  el("bcell", { en: "B lymphocyte", fr: "Lymphocyte B", ar: "اللمفاوية B" }, { en: "Each B cell carries thousands of receptors, all alike, fitting one antigen; the cells differ from one another (millions of specificities).", fr: "Chaque lymphocyte B porte des milliers de récepteurs, tous identiques, correspondant à un antigène ; les cellules diffèrent les unes des autres (des millions de spécificités).", ar: "تحمل كل لمفاوية B آلاف المستقبلات المتماثلة الموافقة لمولد ضد واحد؛ وتختلف الخلايا عن بعضها (ملايين النوعيات)." }, "#cfe8ff", M.BCellMini),
  el("bcr", { en: "B receptors (membrane antibodies)", fr: "Récepteurs B (anticorps membranaires)", ar: "مستقبلات B (أجسام مضادة غشائية)" }, { en: "Antibodies fixed in the B cell's membrane: the antigen that fits them selects the cell.", fr: "Des anticorps fixés dans la membrane du lymphocyte B : l'antigène qui leur correspond sélectionne la cellule.", ar: "أجسام مضادة مثبتة في غشاء اللمفاوية B: مولد الضد الموافق لها ينتقي الخلية." }, "#a97bff", M.BcrMini),
  el("clone", { en: "Clone", fr: "Clone", ar: "اللمة" }, { en: "The cells born from the selected B cell by division: all alike, with the same receptors (amplification).", fr: "Les cellules nées du lymphocyte B sélectionné par divisions : toutes identiques, avec les mêmes récepteurs (amplification).", ar: "الخلايا الناتجة عن انقسامات اللمفاوية B المنتقاة: كلها متماثلة بنفس المستقبلات (تضخيم)." }, ANTIGEN_COLOR.toxin, M.CloneMini),
  el("plasmacell", { en: "Plasma cell (plasmocyte)", fr: "Plasmocyte", ar: "الخلية البلازمية" }, { en: "A B cell of the clone, changed: much larger, its cytoplasm full of rough reticulum. It makes and releases the antibodies, all of the same specificity as its receptors.", fr: "Un lymphocyte B du clone transformé : bien plus grand, son cytoplasme rempli de réticulum granuleux. Il fabrique et libère les anticorps, tous de la même spécificité que ses récepteurs.", ar: "لمفاوية B من اللمة متحولة: أكبر بكثير وهيولاها مملوءة بالشبكة الهيولية المحببة. تصنع الأجسام المضادة وتطرحها، كلها بنفس نوعية مستقبلاتها." }, "#c7f0ff", M.PlasmaCellMini),
  el("memorycell", { en: "Memory cell", fr: "Cellule mémoire", ar: "خلية الذاكرة" }, { en: "A B cell of the clone that stays for years: at a second contact with the antigen, it answers fast and strong.", fr: "Un lymphocyte B du clone qui reste des années : lors d'un second contact avec l'antigène, il répond vite et fort.", ar: "لمفاوية B من اللمة تبقى سنوات: عند تماس ثان مع مولد الضد تستجيب بسرعة وبقوة." }, "#ffd60a", M.MemoryCellMini),
  el("rer", { en: "Rough endoplasmic reticulum", fr: "Réticulum endoplasmique granuleux", ar: "الشبكة الهيولية الفعالة (المحببة)" }, { en: "Sheets of membrane covered with ribosomes: where the antibodies (proteins) are made.", fr: "Des saccules de membrane couverts de ribosomes : là où les anticorps (des protéines) sont fabriqués.", ar: "أكياس غشائية مغطاة بالريبوزومات: حيث تُصنع الأجسام المضادة (بروتينات)." }, "#5ad1c0", M.RerMini),
  el("antibodycurve", { en: "Antibodies in the blood", fr: "Anticorps dans le sang", ar: "الأجسام المضادة في الدم" }, { en: "First contact: antibodies appear after several days, few, and fall back. Second contact with the same antigen: at once, many, for long (the memory cells).", fr: "Premier contact : les anticorps apparaissent après plusieurs jours, peu nombreux, puis diminuent. Second contact avec le même antigène : aussitôt, nombreux, longtemps (les cellules mémoire).", ar: "التماس الأول: تظهر الأجسام المضادة بعد عدة أيام، قليلة ثم تتناقص. التماس الثاني مع نفس مولد الضد: فورا، كثيرة ولمدة طويلة (خلايا الذاكرة)." }, "#64d2ff", M.AntibodyCurveMini),
  el("centrifuge", { en: "Centrifuge", fr: "Centrifugeuse", ar: "جهاز النبذ" }, { en: "Spins the tube fast: the blood cells go to the bottom, the serum stays above.", fr: "Fait tourner le tube très vite : les cellules du sang descendent au fond, le sérum reste au-dessus.", ar: "يدير الأنبوب بسرعة: تترسب خلايا الدم في القاع ويبقى المصل فوقها." }, "#e5e5ea", M.CentrifugeMini),
];

export const humoral: Lesson = {
  id: "humoral",
  title: { en: "The humoral response", fr: "La réponse humorale", ar: "الاستجابة المناعية الخلطية" },
  program: { en: "3AS · Unit 4 · 2", fr: "3AS · Unité 4 · 2", ar: "3 ثانوي · الوحدة 4 · 2" },
  duration: DURATION,
  phases: PHASES,
  root: "lab",
  levels: {
    lab: {
      id: "lab",
      name: { en: "Serum transfer", fr: "Transfert de sérum", ar: "نقل المصل" },
      unit: 0,
      camera: { position: [0, 14.6, 31], target: [0, 2.9, 2.8], min: 6, max: 90 },
      anchors: {},
      Scene: TransferScene,
    },
    antibody: {
      id: "antibody",
      name: { en: "An antibody", fr: "Un anticorps", ar: "جسم مضاد" },
      parent: "lab",
      unit: 1e-10,
      camera: { position: [0, 2, 440], target: [0, -12, 0], min: 40, max: 800 },
      anchors: {},
      Scene: AntibodyStudyScene,
    },
    complex: {
      id: "complex",
      name: { en: "The immune complex", fr: "Le complexe immun", ar: "المعقد المناعي" },
      parent: "antibody",
      unit: 1e-9,
      camera: { position: [0, 3, 128], target: [0, -3, 0], min: 15, max: 300 },
      anchors: {},
      Scene: ComplexScene,
    },
    complexcell: {
      id: "complexcell",
      name: { en: "A macrophage", fr: "Un macrophage", ar: "بلعمية كبيرة" },
      parent: "lab",
      unit: 1e-6,
      camera: { position: [0, 2, 76], target: [-1, -1.5, 0], min: 15, max: 160 },
      anchors: {},
      Scene: ComplexCellScene,
    },
    lymphnode: {
      id: "lymphnode",
      name: { en: "In a lymph node", fr: "Dans un ganglion", ar: "في عقدة لمفاوية" },
      parent: "lab",
      unit: 1e-6,
      camera: { position: [0, 1, 78], target: [0, -2.5, 0], min: 15, max: 160 },
      anchors: {},
      Scene: LymphNodeScene,
    },
    plasmacell: {
      id: "plasmacell",
      name: { en: "A plasma cell", fr: "Un plasmocyte", ar: "خلية بلازمية" },
      parent: "lymphnode",
      unit: 1e-6,
      camera: { position: [0, 2, 60], target: [0, 0, 0], min: 15, max: 160 },
      anchors: {},
      Scene: PlasmaScene,
    },
    response: {
      id: "response",
      name: { en: "The two responses", fr: "Les deux réponses", ar: "الاستجابتان" },
      parent: "lab",
      unit: 0,
      camera: { position: [0, 1, 60], target: [0.5, -1.8, 0], min: 15, max: 140 },
      anchors: {},
      Scene: ResponseScene,
    },
    plate: {
      id: "plate",
      name: { en: "Ouchterlony test", fr: "Test d'Ouchterlony", ar: "اختبار أوشترلوني" },
      parent: "lab",
      unit: 0.00625,
      camera: { position: [-3.6, 30.5, 18.8], target: [-3.6, 0, 1.1], min: 5, max: 60 },
      anchors: {},
      Scene: PlateScene,
    },
  },
  elements: Object.fromEntries(els.map((e) => [e.id, e])),
  phaseLevel: PHASE_LEVEL,
  panels: [
    { id: "transfer", name: TRANSFER_TITLE, icon: "chart", levels: ["lab"], Panel: TransferPanel, from: span("transfer").start, table: transferOut },
    { id: "ouchterlony", name: OUCH_TITLE, icon: "bench", levels: ["plate"], Panel: OuchPanel, from: span("ouchterlony").start, table: ouchOut },
  ],
  experiments: [
    { id: "transfer", name: { en: "Serum transfer in mice", fr: "Transfert de sérum chez la souris", ar: "نقل المصل عند الفأر" }, phase: "transfer", level: "lab" },
    { id: "ouchterlony", name: { en: "The Ouchterlony test", fr: "Le test d'Ouchterlony", ar: "اختبار أوشترلوني" }, phase: "ouchterlony", level: "plate" },
  ],
};

