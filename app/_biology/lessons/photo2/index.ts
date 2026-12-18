// Lesson: photosynthesis 2 — the light phase (3AS sciences expérimentales, domain II, unit 1 «آليات تحويل الطاقة الضوئية
// إلى طاقة كيميائية كامنة»): «المرحلة الكيموضوئية». Each historic experiment, then the part of the chain it shows: Ruben (the
// O₂ comes from water) → water split at photosystem II.

import type { ElementDef, Lesson, Tx } from "../../core/lesson";
import { PHOTO_ELEMENTS } from "../photo";
import { A_THYLAKOID } from "../photo/chloroplast";
import * as B from "./minis";
import { MN_COLOR, P680_COLOR } from "./psii";
import { CHLORELLA_COLOR, COUNTER_COLOR, HEAVY_COLOR, LAMP2_COLOR } from "./ruben";
import { RUBEN_TITLE, RubenPanel, rubenOut } from "./rubenPanel";
import { Chloro2, Hill2, Jagendorf2, Membrane2, Psii2, Ruben2, Synthase2 } from "./scenes";
import { ADP_COLOR, METER_COLOR, PH4_COLOR, PH8_COLOR } from "./jagendorf";
import { JAG_TITLE, JagPanel, jagOut } from "./jagPanel";
import { X } from "../photo/thylakoid";
import { FERRIC_COLOR, BICARB_COLOR, PROBE_COLOR, SCREEN_LINE, SUSPENSION_COLOR } from "./hillScene";
import { HILL_TITLE, HillPanel, hillOut } from "./hillPanel";
import { Z_TITLE, ZPanel } from "./zscheme";
import { DURATION, PHASE_LEVEL, PHASES, span } from "./timing";

const el = (id: string, name: Tx, def: Tx, color: string, Mini: ElementDef["Mini"]): ElementDef => ({ id, name, def, color, Mini });

/** the parts taken from the photosynthesis models (the chloroplast, the thylakoid membrane) */
const SHARED = [
  ...["chloroplast", "outermembrane", "innermembrane", "intermembrane", "stroma", "granum", "thylakoid", "lamella", "starch", "plastoglobule", "cpdna", "ribosome"],
  ...["thylakoidmembrane", "lumen", "psii", "antenna", "oec", "water", "o2", "pq", "b6f", "pc", "psi", "fd", "fnr", "nadph", "atpsynthase", "atp", "proton", "electron", "photon", "calvincycle"],
];

const els: ElementDef[] = [
  ...SHARED.map((id) => PHOTO_ELEMENTS[id]),
  // Ruben's bench
  el("chlorella", { en: "Chlorella (green algae)", fr: "Chlorelles (algues vertes)", ar: "الكلوريلا (طحالب خضراء)" }, { en: "Single green cells, easy to grow in a flask: they do photosynthesis like leaves.", fr: "Des cellules vertes isolées, faciles à cultiver en ballon : elles font la photosynthèse comme les feuilles.", ar: "خلايا خضراء منفردة سهلة الزرع في دورق: تقوم بالتركيب الضوئي مثل الأوراق." }, CHLORELLA_COLOR, B.ChlorellaMini),
  el("flaskwater", { en: "Flask 1: water marked with ¹⁸O", fr: "Ballon 1 : eau marquée à l'¹⁸O", ar: "الدورق 1: ماء موسوم بـ ⁦¹⁸O⁩" }, { en: "The algae get water whose oxygen is the heavy ¹⁸O, and ordinary CO₂.", fr: "Les algues reçoivent de l'eau dont l'oxygène est de l'¹⁸O lourd, et du CO₂ ordinaire.", ar: "تتلقى الطحالب ماء أكسجينه هو ⁦¹⁸O⁩ الثقيل، و⁦CO₂⁩ عادياً." }, HEAVY_COLOR, B.FlaskWaterMini),
  el("flaskco2", { en: "Flask 2: CO₂ marked with ¹⁸O", fr: "Ballon 2 : CO₂ marqué à l'¹⁸O", ar: "الدورق 2: ⁦CO₂⁩ موسوم بـ ⁦¹⁸O⁩" }, { en: "The algae get ordinary water, and CO₂ whose oxygen is ¹⁸O.", fr: "Les algues reçoivent de l'eau ordinaire, et du CO₂ dont l'oxygène est de l'¹⁸O.", ar: "تتلقى الطحالب ماء عادياً، و⁦CO₂⁩ أكسجينه ⁦¹⁸O⁩." }, "#9ad7ff", B.FlaskCo2Mini),
  el("heavyoxygen", { en: "Heavy oxygen (¹⁸O)", fr: "Oxygène lourd (¹⁸O)", ar: "الأكسجين الثقيل (⁦¹⁸O⁩)" }, { en: "An oxygen atom with two more neutrons: it behaves the same, but a mass spectrometer tells it apart.", fr: "Un atome d'oxygène avec deux neutrons de plus : il se comporte pareil, mais un spectromètre de masse le reconnaît.", ar: "ذرة أكسجين بنترونين إضافيين: تسلك السلوك نفسه، لكن مطياف الكتلة يميزها." }, HEAVY_COLOR, B.HeavyOxygenMini),
  el("lamp", { en: "Light", fr: "Éclairage", ar: "الإضاءة" }, { en: "Without light, no O₂ is given off.", fr: "Sans lumière, pas de dégagement d'O₂.", ar: "بدون ضوء لا يُطرح ⁦O₂⁩." }, LAMP2_COLOR, B.LampMini),
  el("massspec", { en: "Mass spectrometer", fr: "Spectromètre de masse", ar: "مطياف الكتلة" }, { en: "It sorts atoms by their mass: it reads how much of the O₂'s oxygen is ¹⁸O.", fr: "Il trie les atomes selon leur masse : il lit quelle part de l'oxygène de l'O₂ est de l'¹⁸O.", ar: "يفرز الذرات حسب كتلتها: يقيس نسبة ⁦¹⁸O⁩ في أكسجين ⁦O₂⁩." }, COUNTER_COLOR, B.CounterMini),
  // photosystem II close up
  // Hill's bench
  el("isolated", { en: "Isolated chloroplasts (no CO₂)", fr: "Chloroplastes isolés (sans CO₂)", ar: "صانعات خضراء معزولة (بدون ⁦CO₂⁩)" }, { en: "Chloroplasts taken out of ground leaves, in a medium without CO₂; stirred in a closed cell.", fr: "Des chloroplastes extraits de feuilles broyées, dans un milieu sans CO₂ ; agités dans une enceinte fermée.", ar: "صانعات خضراء مستخلصة من أوراق مسحوقة، في وسط خالٍ من ⁦CO₂⁩، تُحرَّك في وعاء مغلق." }, SUSPENSION_COLOR, B.IsolatedMini),
  el("o2probe", { en: "Oxygen probe", fr: "Sonde à oxygène", ar: "مسبار الأكسجين" }, { en: "It measures the O₂ dissolved in the cell, minute by minute (ExAO).", fr: "Elle mesure l'O₂ dissous dans l'enceinte, minute après minute (ExAO).", ar: "يقيس ⁦O₂⁩ المنحل في الوعاء دقيقة بدقيقة (⁦ExAO⁩)." }, PROBE_COLOR, B.ProbeMini),
  el("ferric", { en: "Fe³⁺ (ferricyanide): electron acceptor", fr: "Fe³⁺ (ferricyanure) : accepteur d'électrons", ar: "⁦Fe³⁺⁩ (فيريسيانور): مستقبل للإلكترونات" }, { en: "It takes the electrons taken from water and becomes Fe²⁺: its yellow fades.", fr: "Il prend les électrons enlevés à l'eau et devient Fe²⁺ : son jaune s'efface.", ar: "يأخذ الإلكترونات المنتزعة من الماء فيصبح ⁦Fe²⁺⁩: يزول لونه الأصفر." }, FERRIC_COLOR, B.FerricMini),
  el("bicarbonate", { en: "Hydrogen carbonate (a CO₂ source)", fr: "Hydrogénocarbonate (source de CO₂)", ar: "هيدروجينوكربونات (مصدر لـ ⁦CO₂⁩)" }, { en: "It adds CO₂ to the medium: here it changes nothing.", fr: "Il apporte du CO₂ au milieu : ici, il ne change rien.", ar: "يضيف ⁦CO₂⁩ إلى الوسط: لا يغير شيئاً هنا." }, BICARB_COLOR, B.BicarbMini),
  el("o2curve", { en: "O₂ curve", fr: "Courbe de l'O₂", ar: "منحنى ⁦O₂⁩" }, { en: "The O₂ in the cell against time, with what was done marked on it.", fr: "L'O₂ dans l'enceinte en fonction du temps, avec ce qui a été fait marqué dessus.", ar: "تغير ⁦O₂⁩ في الوعاء بدلالة الزمن، مع تعليم ما تم فعله." }, SCREEN_LINE, B.CurveMini),
  // Jagendorf's bench, ATP synthase up close
  el("thylakoids", { en: "Isolated thylakoids", fr: "Thylakoïdes isolés", ar: "تيلاكويدات معزولة" }, { en: "Thylakoids taken out of chloroplasts (drawn huge here): closed sacs of membrane, with ATP synthase in it.", fr: "Des thylakoïdes extraits des chloroplastes (dessinés très grands ici) : des sacs de membrane fermés, avec l'ATP synthase dedans.", ar: "تيلاكويدات مستخلصة من الصانعات (مرسومة كبيرة جداً هنا): أكياس غشائية مغلقة فيها إنزيم ⁦ATP⁩ سنتاز." }, "#2e9a35", B.ThylakoidsMini),
  el("bath4", { en: "Acid bath (pH 4), in the dark", fr: "Bain acide (pH 4), à l'obscurité", ar: "وسط حمضي (⁦pH 4⁩) في الظلام" }, { en: "Many H⁺: they get into the thylakoids, until the inside is as acid as the outside.", fr: "Beaucoup de H⁺ : ils entrent dans les thylakoïdes, jusqu'à ce que l'intérieur soit aussi acide que l'extérieur.", ar: "كثير من ⁦H⁺⁩: تدخل التيلاكويدات حتى يصبح داخلها حمضياً مثل خارجها." }, PH4_COLOR, B.Bath4Mini),
  el("beaker8", { en: "pH 8 + ADP + Pi, in the dark", fr: "pH 8 + ADP + Pi, à l'obscurité", ar: "وسط ⁦pH 8 + ADP + Pi⁩ في الظلام" }, { en: "Few H⁺ outside, many inside: they rush out through ATP synthase, and ATP is made.", fr: "Peu de H⁺ dehors, beaucoup dedans : ils sortent par l'ATP synthase, et de l'ATP est produit.", ar: "قليل من ⁦H⁺⁩ في الخارج وكثير في الداخل: تخرج عبر إنزيم ⁦ATP⁩ سنتاز فيُنتج ⁦ATP⁩." }, PH8_COLOR, B.Beaker8Mini),
  el("beaker4", { en: "pH 4 + ADP + Pi (the control)", fr: "pH 4 + ADP + Pi (témoin)", ar: "وسط ⁦pH 4 + ADP + Pi⁩ (الشاهد)" }, { en: "As many H⁺ outside as inside: no gradient, no ATP.", fr: "Autant de H⁺ dehors que dedans : pas de gradient, pas d'ATP.", ar: "تركيز ⁦H⁺⁩ في الخارج يساوي الداخل: لا تدرج، لا ⁦ATP⁩." }, PH4_COLOR, B.Beaker4Mini),
  el("atpmeter", { en: "ATP measured", fr: "Dosage de l'ATP", ar: "معايرة ⁦ATP⁩" }, { en: "How much ATP was made in each beaker.", fr: "La quantité d'ATP produite dans chaque bécher.", ar: "كمية ⁦ATP⁩ المنتجة في كل بيشر." }, METER_COLOR, B.MeterMini),
  el("adp", { en: "ADP + Pi", fr: "ADP + Pi", ar: "الـ⁦ADP⁩ والفوسفات (⁦Pi⁩)" }, { en: "What ATP is made from: ADP and a phosphate.", fr: "Ce dont l'ATP est fait : l'ADP et un phosphate.", ar: "منهما يُركَّب ⁦ATP⁩: ⁦ADP⁩ وفوسفات." }, ADP_COLOR, B.AdpMini),
  el("cf0", { en: "CF0: the H⁺ channel and the rotor", fr: "CF0 : canal à H⁺ et rotor", ar: "الجزء ⁦CF0⁩: قناة ⁦H⁺⁩ والدوّار" }, { en: "In the membrane: the H⁺ going out turn its ring of c subunits, and the stalk with it.", fr: "Dans la membrane : les H⁺ qui sortent font tourner son anneau de sous-unités c, et la tige avec lui.", ar: "في الغشاء: خروج ⁦H⁺⁩ يدير حلقة وحداتها ⁦c⁩ ومعها المحور." }, "#d4a017", B.Cf0Mini),
  el("cf1", { en: "CF1: the head that makes ATP", fr: "CF1 : la tête qui fait l'ATP", ar: "الجزء ⁦CF1⁩: الرأس المركِّب لـ ⁦ATP⁩" }, { en: "In the stroma: turned by the stalk, it joins ADP and Pi into ATP.", fr: "Dans le stroma : tournée par la tige, elle unit ADP et Pi en ATP.", ar: "في الحشوة: يديره المحور فيربط ⁦ADP⁩ و⁦Pi⁩ في ⁦ATP⁩." }, "#ffcc66", B.Cf1Mini),
  // the end
  el("lightbalance", { en: "Balance of the light phase", fr: "Bilan de la phase photochimique", ar: "حصيلة المرحلة الكيموضوئية" }, { en: "Water is oxidised (O₂ given off), NADP⁺ reduced to NADPH, ADP + Pi joined into ATP: the light's energy is now chemical energy, for the Calvin cycle.", fr: "L'eau est oxydée (O₂ dégagé), le NADP⁺ réduit en NADPH, l'ADP + Pi unis en ATP : l'énergie lumineuse est devenue énergie chimique, pour le cycle de Calvin.", ar: "يتأكسد الماء (يُطرح ⁦O₂⁩)، ويُرجَع ⁦NADP⁺⁩ إلى ⁦NADPH⁩، ويتحد ⁦ADP + Pi⁩ في ⁦ATP⁩: صارت الطاقة الضوئية طاقة كيميائية لحلقة كالفن." }, "#ffd60a", B.BalanceMini),
  el("p680", { en: "P680 (PSII's centre chlorophyll a)", fr: "P680 (chlorophylle a du centre du PSII)", ar: "⁦P680⁩ (يخضور أ مركز ⁦PSII⁩)" }, { en: "Excited by light, it gives an electron away; it then takes one back from water, through the Mn cluster.", fr: "Excitée par la lumière, elle cède un électron ; elle en reprend un à l'eau, par l'amas de Mn.", ar: "عند إثارته بالضوء يفقد إلكتروناً، ثم يستعيد واحداً من الماء عبر عنقود المنغنيز." }, P680_COLOR, B.P680Mini),
  el("mncluster", { en: "Mn₄CaO₅ cluster", fr: "Amas Mn₄CaO₅", ar: "عنقود ⁦Mn₄CaO₅⁩" }, { en: "Four manganese and one calcium: it holds two waters and takes four electrons from them, one per photon, then lets O₂ go.", fr: "Quatre manganèses et un calcium : il tient deux molécules d'eau et leur prend quatre électrons, un par photon, puis libère l'O₂.", ar: "أربع ذرات منغنيز وذرة كالسيوم: يمسك جزيئتي ماء ويأخذ منهما أربعة إلكترونات، واحداً لكل فوتون، ثم يحرر ⁦O₂⁩." }, MN_COLOR, B.MnClusterMini),
];

/** going deeper: the thylakoid opens its membrane, PSII its close-up */
const DEEPER: Record<string, ElementDef["deeper"]> = {
  thylakoid: { chloroplast: "membrane" },
  granum: { chloroplast: "membrane" },
  psii: { membrane: "psii" },
  atpsynthase: { membrane: "synthase" },
};
export const PHOTO2_ELEMENTS: Record<string, ElementDef> = Object.fromEntries(els.map((e) => [e.id, DEEPER[e.id] ? { ...e, deeper: DEEPER[e.id] } : e]));

export const photo2Lesson: Lesson = {
  id: "photo2",
  title: { en: "Photosynthesis: the light phase", fr: "Photosynthèse : la phase photochimique", ar: "التركيب الضوئي: المرحلة الكيموضوئية" },
  program: { en: "3AS · Domain II · Unit 1 · 2", fr: "3AS · Domaine II · Unité 1 · 2", ar: "3 ثانوي · المجال 2 · الوحدة 1 · 2" },
  duration: DURATION,
  phases: PHASES,
  root: "chloroplast",
  levels: {
    chloroplast: {
      id: "chloroplast",
      name: { en: "A chloroplast", fr: "Un chloroplaste", ar: "صانعة خضراء" },
      unit: 2e-7,
      camera: { position: [0, 10, 31], target: [0, -0.5, -2], min: 8, max: 90 },
      anchors: { membrane: A_THYLAKOID, ruben: [0, 6, 0], hill: [0, 6, 0], jagendorf: [0, 6, 0] },
      Scene: Chloro2,
    },
    ruben: {
      id: "ruben",
      name: { en: "Ruben's experiment", fr: "L'expérience de Ruben", ar: "تجربة روبن" },
      parent: "chloroplast",
      unit: 0.01,
      camera: { position: [0, 19, 58], target: [0, 7, -2], min: 8, max: 140 },
      anchors: {},
      Scene: Ruben2,
    },
    hill: {
      id: "hill",
      name: { en: "Hill's experiment", fr: "L'expérience de Hill", ar: "تجربة هيل" },
      parent: "chloroplast",
      unit: 0.01,
      camera: { position: [-5, 16, 44], target: [-5, 7, -2], min: 8, max: 120 },
      anchors: {},
      Scene: Hill2,
    },
    jagendorf: {
      id: "jagendorf",
      name: { en: "Jagendorf's experiment", fr: "L'expérience de Jagendorf", ar: "تجربة جاجندورف" },
      parent: "chloroplast",
      unit: 0,
      camera: { position: [-1, 15, 46], target: [-1, 5, 0], min: 8, max: 120 },
      anchors: {},
      Scene: Jagendorf2,
    },
    synthase: {
      id: "synthase",
      name: { en: "ATP synthase", fr: "L'ATP synthase", ar: "إنزيم ATP سنتاز" },
      parent: "membrane",
      unit: 1e-9,
      camera: { position: [12, 5, 96], target: [0, 5.5, 0], min: 10, max: 160 },
      anchors: {},
      Scene: Synthase2,
    },
    membrane: {
      id: "membrane",
      name: { en: "Thylakoid membrane", fr: "Membrane du thylakoïde", ar: "غشاء التيلاكويد" },
      parent: "chloroplast",
      unit: 1e-9,
      camera: { position: [-14, 32, 156], target: [-14, -1, 0], min: 20, max: 280 },
      anchors: { psii: [-44, 0, 0], synthase: [X.atp, 4, 0] },
      Scene: Membrane2,
    },
    psii: {
      id: "psii",
      name: { en: "Photosystem II", fr: "Photosystème II", ar: "النظام الضوئي الثاني" },
      parent: "membrane",
      unit: 1e-9,
      camera: { position: [10, 9, 58], target: [0, -4, 0], min: 8, max: 140 },
      anchors: {},
      Scene: Psii2,
    },
  },
  elements: PHOTO2_ELEMENTS,
  phaseLevel: PHASE_LEVEL,
  next: { lesson: "photo3" },
  experiments: [
    { id: "ruben", name: { en: "Ruben's experiment (¹⁸O)", fr: "L'expérience de Ruben (¹⁸O)", ar: "تجربة روبن (⁦¹⁸O⁩)" }, phase: "oxygen", level: "ruben" },
    { id: "jagendorf", name: { en: "Jagendorf's experiment (pH)", fr: "L'expérience de Jagendorf (pH)", ar: "تجربة جاجندورف (⁦pH⁩)" }, phase: "gradient", level: "jagendorf" },
    { id: "hill", name: { en: "Hill's experiment (Fe³⁺)", fr: "L'expérience de Hill (Fe³⁺)", ar: "تجربة هيل (⁦Fe³⁺⁩)" }, phase: "acceptor", level: "hill" },
  ],
  panels: [
    { id: "ruben", name: RUBEN_TITLE, icon: "chart", levels: ["ruben"], Panel: RubenPanel, from: span("rubenresult").start, table: rubenOut },
    { id: "hill", name: HILL_TITLE, icon: "bench", levels: ["hill"], Panel: HillPanel, from: span("hillsetup").start, table: hillOut },
    { id: "jagendorf", name: JAG_TITLE, icon: "chart", levels: ["jagendorf"], Panel: JagPanel, from: span("jagtransfer").start + 9, table: jagOut },
    { id: "zscheme", name: Z_TITLE, icon: "chart", levels: ["membrane", "psii"], Panel: ZPanel, from: span("electronpath").start },
  ],
};
