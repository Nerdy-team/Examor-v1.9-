// Lesson: the cell, structural unit (2AS sciences expérimentales, domain «وحدة الكائنات الحية», unit 1). Words follow the
// program and the course sheets: غشاء هيولي، هيولى، نواة، غلاف نووي، ثقب نووي، صبغين، نوية، شبكة هيولية داخلية محببة
// (فعالة) / ملساء، ريبوزوم، جهاز غولجي، ميتوكوندري، مخطط بنائي مشترك، البنية الحجيرية.

import type { ElementDef, Lesson } from "../../core/lesson";
import { C } from "../../view3d/materials";
import * as P from "../proteins/minis";
import { AnimalScene } from "./animal";
import { BacteriumScene, CAPSULE_COLOR, CELLWALL_COLOR, RINGDNA_COLOR } from "./bacterium";
import { ChlorellaScene, PYRENOID_COLOR } from "./chlorella";
import { CompareScene } from "./compare";
import { CILIA_COLOR, CVAC_COLOR, FVAC_COLOR, GROOVE_COLOR, ParameciumScene } from "./paramecium";
import { YEAST_WALL, YeastScene } from "./yeast";
import { CENTRO_COLOR, SER_COLOR, STAIN, VESICLE_COLOR } from "./cellParts";
import { CHLORO_COLOR, PlantScene, VACUOLE_COLOR, WALL_COLOR } from "./plant";
import * as M from "./minis";
import { BEINGS_CAMERA, MicroscopeMini } from "./microscope";
import { BeingsScene, SPECIMENS } from "./specimens";
import { DURATION, PHASES, scopeAt } from "./timing";

const els: ElementDef[] = [
  // ── the opening ──
  {
    id: "microscope",
    name: { en: "Light microscope", fr: "Microscope optique", ar: "المجهر الضوئي" },
    size: { en: "Magnifies up to ≈ ×1000", fr: "Grossit jusqu'à ≈ ×1000", ar: "يكبّر حتى ⁦≈ ×1000⁩" },
    def: {
      en: "It magnifies a thin specimen on a glass slide, lit from below, through two lenses: the objective and the eyepiece. Magnification = objective × eyepiece (×40 × ×10 = ×400).",
      fr: "Il grossit une préparation mince posée sur une lame de verre, éclairée par-dessous, grâce à deux lentilles : l'objectif et l'oculaire. Grossissement = objectif × oculaire (×40 × ×10 = ×400).",
      ar: "يكبّر عينة رقيقة موضوعة على شريحة زجاجية ومضاءة من الأسفل بواسطة عدستين: الشيئية والعينية. التكبير = تكبير الشيئية × تكبير العينية (⁦×40 × ×10 = ×400⁩).",
    },
    color: "#ffb04f",
    Mini: MicroscopeMini,
  },

  // ── the living beings ──
  {
    id: "cheek",
    name: { en: "Cheek cells (animal tissue)", fr: "Cellules de la joue (tissu animal)", ar: "خلايا مخاطية الفم (نسيج حيواني)" },
    size: { en: "≈ 60 µm", fr: "≈ 60 µm", ar: "≈ 60 µm" },
    def: {
      en: "Cells scraped from the inside of the cheek and stained with methylene blue: flat cells with many sides, each with a cell membrane, cytoplasm and a nucleus.",
      fr: "Cellules prélevées à l'intérieur de la joue et colorées au bleu de méthylène : des cellules plates à plusieurs côtés, chacune avec une membrane plasmique, un cytoplasme et un noyau.",
      ar: "خلايا مأخوذة من بطانة الفم ملونة بأزرق الميثيلين: خلايا مسطحة متعددة الأضلاع، لكل منها غشاء هيولي وهيولى ونواة.",
    },
    deeper: "animal",
    color: STAIN.cytoplasm,
    Mini: M.CheekMini,
  },
  {
    id: "elodea",
    name: { en: "Elodea leaf (plant tissue)", fr: "Feuille d'élodée (tissu végétal)", ar: "ورقة الإيلوديا (نسيج نباتي)" },
    size: { en: "Cells ≈ 50 µm long", fr: "Cellules ≈ 50 µm de long", ar: "طول الخلية ≈ 50 µm" },
    def: {
      en: "A water plant with very thin leaves: long cells side by side, each in its wall, full of green chloroplasts.",
      fr: "Une plante aquatique aux feuilles très fines : des cellules allongées côte à côte, chacune dans sa paroi, pleines de chloroplastes verts.",
      ar: "نبات مائي ورقته رقيقة جدا: خلايا متطاولة متجاورة، لكل منها جدار، تحتوي على صانعات خضراء.",
    },
    deeper: "plant",
    color: "#30d158",
    Mini: M.ElodeaMini,
  },
  {
    id: "bacteria",
    name: { en: "Yoghurt bacteria", fr: "Bactéries du yaourt", ar: "بكتيريا اللبن" },
    size: { en: "≈ 1 to 5 µm", fr: "≈ 1 à 5 µm", ar: "≈ 1 إلى 5 µm" },
    def: {
      en: "Living beings of one cell with no nucleus (prokaryotes): rods (lactobacilli) and round cells in chains (streptococci).",
      fr: "Des êtres vivants d'une seule cellule sans noyau (procaryotes) : des bâtonnets (lactobacilles) et des cellules rondes en chaînes (streptocoques).",
      ar: "كائنات حية وحيدة الخلية بدون نواة (بدائيات النوى): بكتيريا عصوية وبكتيريا كروية في سلاسل.",
    },
    deeper: "bacterium",
    color: "#8e8cff",
    Mini: M.BacteriaMini,
  },
  {
    id: "yeast",
    name: { en: "Yeast", fr: "Levure", ar: "الخميرة" },
    size: { en: "≈ 5 to 10 µm", fr: "≈ 5 à 10 µm", ar: "≈ 5 إلى 10 µm" },
    def: {
      en: "A fungus made of one cell with a nucleus: oval cells that multiply by budding.",
      fr: "Un champignon formé d'une seule cellule avec un noyau : des cellules ovales qui se multiplient par bourgeonnement.",
      ar: "فطر وحيد الخلية حقيقي النواة: خلايا بيضوية تتكاثر بالتبرعم.",
    },
    deeper: "yeast",
    color: "#ffe0a3",
    Mini: M.YeastMini,
  },
  {
    id: "paramecium",
    name: { en: "Paramecium", fr: "Paramécie", ar: "البراميسيوم" },
    size: { en: "≈ 200 µm", fr: "≈ 200 µm", ar: "≈ 200 µm" },
    def: {
      en: "A being of one cell living in fresh water, covered with cilia that make it swim. It has a large nucleus, contractile vacuoles and food vacuoles.",
      fr: "Un être d'une seule cellule vivant en eau douce, couvert de cils qui le font nager. Il a un gros noyau, des vacuoles pulsatiles et des vacuoles digestives.",
      ar: "كائن وحيد الخلية يعيش في المياه العذبة، مغطى بأهداب تمكنه من السباحة، له نواة كبيرة وفجوات نابضة وفجوات غذائية.",
    },
    deeper: "paramecium",
    color: "#bfe3ff",
    Mini: M.ParameciumMini,
  },
  {
    id: "chlorella",
    name: { en: "Chlorella", fr: "Chlorelle", ar: "الكلوريلا" },
    size: { en: "≈ 2 to 10 µm", fr: "≈ 2 à 10 µm", ar: "≈ 2 إلى 10 µm" },
    def: {
      en: "A green alga made of one round cell, with one chloroplast shaped like a cup.",
      fr: "Une algue verte formée d'une seule cellule ronde, avec un seul chloroplaste en forme de coupe.",
      ar: "طحلب أخضر وحيد الخلية كروي الشكل، يحتوي على صانعة خضراء واحدة على شكل كأس.",
    },
    deeper: "chlorella",
    color: "#30d158",
    Mini: M.ChlorellaMini,
  },

  // ── the parts of the cell ──
  {
    id: "membrane",
    name: { en: "Cell membrane", fr: "Membrane plasmique", ar: "الغشاء الهيولي" },
    size: { en: "≈ 7.5 nm thick", fr: "≈ 7,5 nm d'épaisseur", ar: "سمكه ≈ 7.5 nm" },
    def: {
      en: "The thin boundary around every cell: it separates the cytoplasm from the outside. All cells have one.",
      fr: "La fine limite autour de chaque cellule : elle sépare le cytoplasme du milieu extérieur. Toutes les cellules en ont une.",
      ar: "حد رقيق يحيط بكل خلية ويفصل الهيولى عن الوسط الخارجي، يوجد عند جميع الخلايا.",
    },
    now: {
      light: { en: "A thin line around the cell", fr: "Un trait fin autour de la cellule", ar: "خط رقيق يحيط بالخلية" },
      compart: { en: "Bounds the whole cell", fr: "Limite toute la cellule", ar: "يحدد الخلية كلها" },
      "w-golgi": {
        en: "Secretion vesicles join it and empty outside",
        fr: "Les vésicules de sécrétion s'y fondent et se vident à l'extérieur",
        ar: "تلتحم به حويصلات الإفراز وتفرغ محتواها خارج الخلية",
      },
    },
    color: C.membrane,
    Mini: P.MembraneMini,
  },
  {
    id: "cytoplasm",
    name: { en: "Cytoplasm", fr: "Cytoplasme", ar: "الهيولى" },
    def: {
      en: "All that the membrane holds around the nucleus: a liquid (the hyaloplasm) in which the organelles lie.",
      fr: "Tout ce que la membrane entoure autour du noyau : un liquide (le hyaloplasme) où baignent les organites.",
      ar: "كل ما يحيط به الغشاء الهيولي حول النواة: سائل (الهيولى الأساسية) تسبح فيه العضيات.",
    },
    now: {
      light: { en: "Stained pale blue: it looks the same all through", fr: "Coloré en bleu pâle : il paraît homogène", ar: "ملونة بالأزرق الفاتح: تبدو متجانسة" },
      electron: { en: "Full of organelles (none in a bacterium)", fr: "Rempli d'organites (aucun chez une bactérie)", ar: "مليئة بالعضيات (لا توجد عند البكتيريا)" },
      compart: {
        en: "Divided into compartments in eukaryotic cells; one single space in a bacterium",
        fr: "Divisé en compartiments chez les eucaryotes ; un seul espace chez une bactérie",
        ar: "مقسمة إلى حجيرات عند حقيقيات النوى، وفضاء واحد عند البكتيريا",
      },
    },
    color: C.membrane,
    Mini: P.CytoplasmMini,
  },
  {
    id: "nucleus",
    name: { en: "Nucleus", fr: "Noyau", ar: "النواة" },
    size: { en: "≈ 5 µm", fr: "≈ 5 µm", ar: "≈ 5 µm" },
    def: {
      en: "The largest organelle of the cell, about 5 µm across. It holds the cell's genetic information, carried by the chromatin, inside a nuclear envelope.",
      fr: "Le plus gros organite de la cellule, environ 5 µm de diamètre. Il contient l'information génétique de la cellule, portée par la chromatine, dans une enveloppe nucléaire.",
      ar: "أكبر عضية في الخلية، يبلغ قطرها حوالي 5 µm. تحتوي على المعلومة الوراثية للخلية محمولة على الصبغين، داخل غلاف نووي.",
    },
    now: {
      light: { en: "Stained dark blue", fr: "Coloré en bleu foncé", ar: "ملونة بالأزرق الداكن" },
      compart: {
        en: "A compartment bounded by two membranes (the envelope)",
        fr: "Un compartiment limité par deux membranes (l'enveloppe)",
        ar: "حجيرة يحدها غشاءان (الغلاف النووي)",
      },
      "w-nucleus": {
        en: "Holds the genetic information: its messages (mRNA) leave through the pores",
        fr: "Contient l'information génétique : ses messages (ARNm) sortent par les pores",
        ar: "تحتوي على المعلومة الوراثية: تخرج رسائلها (ARNm) عبر الثقوب النووية",
      },
    },
    color: C.nucleus,
    Mini: P.NucleusMini,
  },
  {
    id: "envelope",
    name: { en: "Nuclear envelope", fr: "Enveloppe nucléaire", ar: "الغلاف النووي" },
    def: {
      en: "Two membranes around the nucleus, crossed by pores.",
      fr: "Deux membranes autour du noyau, percées de pores.",
      ar: "غشاءان يحيطان بالنواة تتخللهما ثقوب.",
    },
    color: C.nucleus,
    Mini: P.EnvelopeMini,
  },
  {
    id: "pore",
    name: { en: "Nuclear pore", fr: "Pore nucléaire", ar: "الثقب النووي" },
    def: {
      en: "An opening through the nuclear envelope: the way between the nucleus and the cytoplasm.",
      fr: "Une ouverture dans l'enveloppe nucléaire : le passage entre le noyau et le cytoplasme.",
      ar: "فتحة في الغلاف النووي تسمح بالتبادل بين النواة والهيولى.",
    },
    now: {
      "w-nucleus": { en: "The messages (mRNA) go out through it", fr: "Les messages (ARNm) sortent par là", ar: "تخرج عبرها الرسائل (ARNm)" },
    },
    color: C.pore,
    Mini: P.PoreMini,
  },
  {
    id: "chromatin",
    name: { en: "Chromatin", fr: "Chromatine", ar: "الصبغين" },
    def: {
      en: "Threads in the nucleus, made of DNA and proteins: they carry the genetic information.",
      fr: "Des filaments dans le noyau, faits d'ADN et de protéines : ils portent l'information génétique.",
      ar: "خيوط داخل النواة تتكون من الـADN والبروتينات، تحمل المعلومة الوراثية.",
    },
    color: C.chromatin,
    Mini: P.ChromatinMini,
  },
  {
    id: "nucleolus",
    name: { en: "Nucleolus", fr: "Nucléole", ar: "النوية" },
    def: {
      en: "A dense round body in the nucleus, where the ribosomes are made.",
      fr: "Un corps arrondi et dense dans le noyau, où se forment les ribosomes.",
      ar: "جسم كثيف داخل النواة، فيه تتشكل الريبوزومات.",
    },
    color: C.nucleolus,
    Mini: P.NucleolusMini,
  },
  {
    id: "rer",
    name: { en: "Rough endoplasmic reticulum", fr: "Réticulum endoplasmique granuleux", ar: "الشبكة الهيولية الداخلية المحببة (الفعالة)" },
    def: {
      en: "Flattened sacs and tubes folded in the cytoplasm, joined to the nuclear envelope, with ribosomes on their outer face.",
      fr: "Des saccules aplatis et des tubes repliés dans le cytoplasme, reliés à l'enveloppe nucléaire, avec des ribosomes sur leur face externe.",
      ar: "أكياس مسطحة وأنابيب مطوية بشكل معقد في الهيولى، متصلة بالغلاف النووي، تحمل على سطحها الخارجي ريبوزومات.",
    },
    now: {
      compart: { en: "Bounded by one membrane", fr: "Limité par une membrane", ar: "يحدها غشاء واحد" },
      "w-protein": {
        en: "Its ribosomes make proteins; vesicles carry them to the Golgi apparatus",
        fr: "Ses ribosomes fabriquent des protéines ; des vésicules les portent à l'appareil de Golgi",
        ar: "تركب ريبوزوماتها البروتينات، وتنقلها حويصلات إلى جهاز غولجي",
      },
    },
    lesson: { lesson: "protein-synthesis", level: "cell", t: 56 },
    color: C.rer,
    Mini: P.RerMini,
  },
  {
    id: "ser",
    name: { en: "Smooth endoplasmic reticulum", fr: "Réticulum endoplasmique lisse", ar: "الشبكة الهيولية الداخلية الملساء" },
    def: {
      en: "Tubes of the same network with no ribosomes on them.",
      fr: "Des tubes du même réseau, sans ribosomes.",
      ar: "أنابيب من نفس الشبكة لا تحمل ريبوزومات.",
    },
    color: SER_COLOR,
    Mini: M.SerMini,
  },
  {
    id: "ribosome",
    name: { en: "Ribosome", fr: "Ribosome", ar: "الريبوزوم" },
    size: { en: "≈ 25 nm", fr: "≈ 25 nm", ar: "≈ 25 nm" },
    def: {
      en: "Very small organelles that take part in making proteins: free in the cytoplasm or fixed on the outer face of the reticulum.",
      fr: "De tout petits organites qui participent à la fabrication des protéines : libres dans le cytoplasme ou fixés sur la face externe du réticulum.",
      ar: "عضيات صغيرة الحجم تلعب دورا في تركيب البروتينات، تكون حرة في الهيولى أو مثبتة على السطح الخارجي للشبكة الهيولية الداخلية.",
    },
    now: {
      compart: { en: "No membrane: not a compartment", fr: "Sans membrane : pas un compartiment", ar: "بدون غشاء: ليس حجيرة" },
      "w-protein": { en: "Making proteins", fr: "Fabriquent des protéines", ar: "تركب البروتينات" },
    },
    lesson: { lesson: "protein-synthesis", level: "ribosome", t: 72 },
    color: C.ribosome,
    Mini: P.RibosomeMini,
  },
  {
    id: "golgi",
    name: { en: "Golgi apparatus", fr: "Appareil de Golgi", ar: "جهاز غولجي" },
    size: { en: "Sacs 0.5 to 2 µm long", fr: "Saccules de 0,5 à 2 µm", ar: "طول الأكياس من 0.5 إلى 2 µm" },
    def: {
      en: "A stack of curved flat sacs, formed from the reticulum, that keep budding off secretion vesicles.",
      fr: "Une pile de saccules aplatis et courbés, formés à partir du réticulum, qui bourgeonnent sans cesse des vésicules de sécrétion.",
      ar: "مجموعة أكياس مسطحة هلالية الشكل، تتشكل انطلاقا من الشبكة الهيولية الداخلية وتتبرعم باستمرار لتشكل حويصلات إفرازية.",
    },
    now: {
      compart: { en: "Sacs bounded by one membrane", fr: "Des saccules limités par une membrane", ar: "أكياس يحدها غشاء واحد" },
      "w-golgi": {
        en: "Receives the proteins and buds off secretion vesicles toward the membrane",
        fr: "Reçoit les protéines et bourgeonne des vésicules de sécrétion vers la membrane",
        ar: "يستقبل البروتينات ويتبرعم مشكلا حويصلات إفرازية تتجه نحو الغشاء الهيولي",
      },
    },
    color: C.golgi,
    Mini: P.GolgiMini,
  },
  {
    id: "mito",
    name: { en: "Mitochondrion", fr: "Mitochondrie", ar: "الميتوكوندري" },
    size: { en: "≈ 1 to 2 µm", fr: "≈ 1 à 2 µm", ar: "≈ 1 إلى 2 µm" },
    def: {
      en: "The site of cell oxidation (respiration) and of energy production. Two membranes: the inner one is folded into cristae.",
      fr: "Le siège des oxydations cellulaires (respiration) et de la production d'énergie. Deux membranes : l'interne est repliée en crêtes.",
      ar: "مقر الأكسدة الخلوية (التنفس) وإنتاج الطاقة، يحيط بها غشاءان: الداخلي منهما ينثني مشكلا أعرافا.",
    },
    now: {
      compart: { en: "Bounded by two membranes", fr: "Limitée par deux membranes", ar: "يحدها غشاءان" },
      "w-mito": {
        en: "Respiration: making the energy the cell uses",
        fr: "Respiration : produit l'énergie que la cellule utilise",
        ar: "التنفس: إنتاج الطاقة التي تستعملها الخلية",
      },
    },
    color: C.mito,
    Mini: P.MitoMini,
  },
  {
    id: "centrosome",
    name: { en: "Centrosome", fr: "Centrosome", ar: "الجسيم المركزي" },
    def: {
      en: "Two small cylinders at right angles (the centrioles) near the nucleus. It takes part in cell division. Found in animal cells.",
      fr: "Deux petits cylindres perpendiculaires (les centrioles) près du noyau. Il intervient dans la division cellulaire. Présent dans la cellule animale.",
      ar: "أسطوانتان صغيرتان متعامدتان (المريكزان) قرب النواة، يتدخل في الانقسام الخلوي. يوجد في الخلية الحيوانية.",
    },
    color: CENTRO_COLOR,
    Mini: M.CentrosomeMini,
  },
  {
    id: "wall",
    name: { en: "Pecto-cellulosic wall", fr: "Paroi pectocellulosique", ar: "الجدار البكتوسيليلوزي" },
    def: {
      en: "A firm wall of cellulose and pectin around the plant cell, outside its cell membrane. Animal cells have none.",
      fr: "Une paroi rigide de cellulose et de pectine autour de la cellule végétale, à l'extérieur de sa membrane plasmique. Les cellules animales n'en ont pas.",
      ar: "جدار صلب من السيليلوز والبكتين يضاعف الغشاء الهيولي من الخارج في الخلية النباتية، ولا يوجد في الخلية الحيوانية.",
    },
    now: {
      light: { en: "A bright frame around each cell", fr: "Un cadre net autour de chaque cellule", ar: "إطار واضح حول كل خلية" },
    },
    color: WALL_COLOR,
    Mini: M.WallMini,
  },
  {
    id: "vacuole",
    name: { en: "Vacuole", fr: "Vacuole", ar: "الفجوة" },
    def: {
      en: "A large pocket of water and dissolved substances bounded by a membrane; it fills most of a plant cell. Neutral red, a vital stain, colours it.",
      fr: "Une grande poche d'eau et de substances dissoutes limitée par une membrane ; elle occupe la plus grande partie de la cellule végétale. Le rouge neutre, un colorant vital, la colore.",
      ar: "جيب كبير من الماء والمواد المنحلة يحده غشاء، يشغل معظم حجم الخلية النباتية، يلونه الأحمر المعتدل (ملون حيوي).",
    },
    now: {
      light: { en: "Stained red by neutral red", fr: "Colorée en rouge par le rouge neutre", ar: "ملونة بالأحمر المعتدل" },
      compart: { en: "Bounded by one membrane", fr: "Limitée par une membrane", ar: "يحدها غشاء واحد" },
    },
    color: VACUOLE_COLOR,
    Mini: M.VacuoleMini,
  },
  {
    id: "chloroplast",
    name: { en: "Chloroplast", fr: "Chloroplaste", ar: "الصانعة الخضراء" },
    size: { en: "≈ 5 µm", fr: "≈ 5 µm", ar: "≈ 5 µm" },
    def: {
      en: "The organelle of green plant cells where photosynthesis takes place. Two membranes; the chlorophyll is in the membranes of the small sacs inside.",
      fr: "L'organite des cellules végétales chlorophylliennes, siège de la photosynthèse. Deux membranes ; la chlorophylle est dans les membranes des petits sacs internes.",
      ar: "عضية مميزة للخلية النباتية اليخضورية، وهي مقر التركيب الضوئي، يحيط بها غشاء مضاعف، ويتواجد اليخضور ضمن أغشية الكييسات.",
    },
    now: {
      light: { en: "Green grains along the walls", fr: "Des grains verts le long des parois", ar: "حبيبات خضراء على طول الجدران" },
      compart: { en: "Bounded by two membranes", fr: "Limité par deux membranes", ar: "يحدها غشاءان" },
      "w-chloro": {
        en: "Uses the energy of light to make organic matter",
        fr: "Utilise l'énergie de la lumière pour fabriquer de la matière organique",
        ar: "تستعمل الطاقة الضوئية لتركيب المادة العضوية",
      },
    },
    color: CHLORO_COLOR,
    Mini: M.ChloroplastMini,
  },
  {
    id: "capsule",
    name: { en: "Capsule", fr: "Capsule", ar: "المحفظة" },
    def: {
      en: "A soft layer around the wall of many bacteria. It protects the bacterium.",
      fr: "Une couche molle autour de la paroi de nombreuses bactéries. Elle protège la bactérie.",
      ar: "طبقة رخوة تحيط بجدار كثير من البكتيريا وتحميها.",
    },
    color: CAPSULE_COLOR,
    Mini: M.CapsuleMini,
  },
  {
    id: "cellwall",
    name: { en: "Cell wall", fr: "Paroi", ar: "الجدار الخلوي" },
    def: {
      en: "A firm wall outside the cell membrane that gives the cell its shape (in bacteria and in fungi such as yeast; it is not made of cellulose).",
      fr: "Une paroi rigide à l'extérieur de la membrane plasmique, qui donne sa forme à la cellule (chez les bactéries et les champignons comme la levure ; elle n'est pas en cellulose).",
      ar: "جدار صلب خارج الغشاء الهيولي يعطي الخلية شكلها (عند البكتيريا والفطريات كالخميرة، وليس من السيليلوز).",
    },
    color: CELLWALL_COLOR,
    Mini: M.CellWallMini,
  },
  {
    id: "ringdna",
    name: { en: "Circular chromosome", fr: "Chromosome circulaire", ar: "الصبغي الحلقي" },
    size: { en: "≈ 1 mm of DNA, folded", fr: "≈ 1 mm d'ADN, replié", ar: "≈ 1 mm من الـADN، مطوي" },
    def: {
      en: "The bacterium's genetic material: one DNA molecule closed in a ring, lying free in the cytoplasm. No nuclear envelope around it: a bacterium has no nucleus.",
      fr: "Le matériel génétique de la bactérie : une seule molécule d'ADN fermée en anneau, libre dans le cytoplasme. Aucune enveloppe nucléaire autour : une bactérie n'a pas de noyau.",
      ar: "المادة الوراثية للبكتيريا: جزيئة ADN واحدة مغلقة على شكل حلقة، حرة في الهيولى دون غلاف نووي: البكتيريا لا تملك نواة.",
    },
    now: {
      compart: {
        en: "Free in the cytoplasm: nothing in a bacterium is bounded by an inner membrane",
        fr: "Libre dans le cytoplasme : rien chez la bactérie n'est limité par une membrane interne",
        ar: "حر في الهيولى: لا شيء في البكتيريا محاط بغشاء داخلي",
      },
    },
    color: RINGDNA_COLOR,
    Mini: M.RingDnaMini,
  },
  {
    id: "bud",
    name: { en: "Bud", fr: "Bourgeon", ar: "البرعم" },
    def: {
      en: "A small new cell growing out of the yeast cell. It receives a nucleus, then comes away: yeast multiplies by budding.",
      fr: "Une petite cellule nouvelle qui pousse sur la levure. Elle reçoit un noyau, puis se détache : la levure se multiplie par bourgeonnement.",
      ar: "خلية جديدة صغيرة تنمو على خلية الخميرة، تتلقى نواة ثم تنفصل: تتكاثر الخميرة بالتبرعم.",
    },
    color: YEAST_WALL,
    Mini: M.BudMini,
  },
  {
    id: "macronucleus",
    name: { en: "Macronucleus", fr: "Macronucléus", ar: "النواة الكبيرة" },
    def: {
      en: "The paramecium's large nucleus: it directs the life of the cell.",
      fr: "Le gros noyau de la paramécie : il dirige la vie de la cellule.",
      ar: "النواة الكبيرة للبراميسيوم: تتحكم في نشاط الخلية.",
    },
    now: {
      light: { en: "Stained dark", fr: "Coloré en foncé", ar: "ملونة بلون داكن" },
    },
    color: C.nucleus,
    Mini: M.MacronucleusMini,
  },
  {
    id: "micronucleus",
    name: { en: "Micronucleus", fr: "Micronucléus", ar: "النواة الصغيرة" },
    def: {
      en: "The paramecium's small nucleus, next to the large one: it takes part in reproduction.",
      fr: "Le petit noyau de la paramécie, près du gros : il intervient dans la reproduction.",
      ar: "النواة الصغيرة للبراميسيوم بجانب الكبيرة، تتدخل في التكاثر.",
    },
    color: STAIN.nucleus,
    Mini: M.MicronucleusMini,
  },
  {
    id: "cilia",
    name: { en: "Cilia", fr: "Cils", ar: "الأهداب" },
    def: {
      en: "Thousands of short hairs over the whole cell. Beating in waves, they make the paramecium swim and bring food to its mouth.",
      fr: "Des milliers de poils courts sur toute la cellule. Battant en vagues, ils font nager la paramécie et amènent la nourriture vers sa bouche.",
      ar: "آلاف الشعيرات القصيرة على كامل سطح الخلية، تتحرك على شكل موجات فتمكن البراميسيوم من السباحة وتجلب الغذاء نحو فمه.",
    },
    color: CILIA_COLOR,
    Mini: M.CiliaMini,
  },
  {
    id: "cvacuole",
    name: { en: "Contractile vacuole", fr: "Vacuole pulsatile", ar: "الفجوة النابضة" },
    def: {
      en: "A star-shaped vacuole that fills with the extra water of the cell, then empties it outside, again and again.",
      fr: "Une vacuole en étoile qui se remplit de l'eau en trop de la cellule puis la rejette dehors, sans arrêt.",
      ar: "فجوة نجمية الشكل تمتلئ بالماء الزائد في الخلية ثم تطرحه إلى الخارج باستمرار.",
    },
    color: CVAC_COLOR,
    Mini: M.ContractileMini,
  },
  {
    id: "fvacuole",
    name: { en: "Food vacuole", fr: "Vacuole digestive", ar: "الفجوة الغذائية" },
    def: {
      en: "A small pocket of food taken in at the gullet; the food is digested inside as the cytoplasm carries it round the cell.",
      fr: "Une petite poche de nourriture prise au fond du sillon buccal ; la nourriture y est digérée pendant que le cytoplasme la promène dans la cellule.",
      ar: "جيب صغير من الغذاء يتشكل عند البلعوم، يهضم فيه الغذاء بينما تنقله حركة الهيولى داخل الخلية.",
    },
    color: FVAC_COLOR,
    Mini: M.FoodVacuoleMini,
  },
  {
    id: "groove",
    name: { en: "Oral groove", fr: "Sillon buccal", ar: "الميزاب الفموي" },
    def: {
      en: "A furrow along the side of the paramecium. Its cilia sweep food in, down to the gullet.",
      fr: "Un sillon sur le côté de la paramécie. Ses cils y poussent la nourriture jusqu'au cytopharynx.",
      ar: "ميزاب على جانب البراميسيوم، تدفع أهدابه الغذاء نحو البلعوم الخلوي.",
    },
    color: GROOVE_COLOR,
    Mini: M.GrooveMini,
  },
  {
    id: "pyrenoid",
    name: { en: "Pyrenoid", fr: "Pyrénoïde", ar: "البيرينويد" },
    def: {
      en: "A dense body inside the chloroplast of an alga, where starch is made and stored. Iodine water turns it dark.",
      fr: "Un corps dense dans le chloroplaste d'une algue, où l'amidon est fabriqué et mis en réserve. L'eau iodée le colore en foncé.",
      ar: "جسم كثيف داخل الصانعة الخضراء عند الطحالب، فيه يتشكل النشاء ويخزن، يلونه ماء اليود بلون داكن.",
    },
    now: {
      light: { en: "Dark with iodine water (starch)", fr: "Foncé avec l'eau iodée (amidon)", ar: "داكن بماء اليود (النشاء)" },
    },
    color: PYRENOID_COLOR,
    Mini: M.PyrenoidMini,
  },
  {
    id: "mrna",
    name: { en: "Messenger RNA (mRNA)", fr: "ARN messager (ARNm)", ar: "الـARN الرسول (ARNm)" },
    def: {
      en: "A copy of a piece of the genetic information, made in the nucleus. It leaves through the pores to the ribosomes, which make the protein it stands for.",
      fr: "Une copie d'une partie de l'information génétique, faite dans le noyau. Il sort par les pores vers les ribosomes, qui fabriquent la protéine correspondante.",
      ar: "نسخة عن جزء من المعلومة الوراثية تتشكل في النواة، تخرج عبر الثقوب النووية نحو الريبوزومات التي تركب البروتين الموافق لها.",
    },
    lesson: { lesson: "protein-synthesis", level: "cell", t: 40 },
    color: C.mrna,
    Mini: P.MrnaMini,
  },
  {
    id: "vesicle",
    name: { en: "Vesicles", fr: "Vésicules", ar: "الحويصلات" },
    def: {
      en: "Small sacs that bud off the reticulum and the Golgi apparatus and carry proteins: to the Golgi, then to the cell membrane, where they empty outside (secretion).",
      fr: "De petits sacs qui bourgeonnent du réticulum et de l'appareil de Golgi et transportent des protéines : vers le Golgi, puis vers la membrane, où ils se vident à l'extérieur (sécrétion).",
      ar: "أكياس صغيرة تتبرعم من الشبكة الهيولية الداخلية ومن جهاز غولجي وتنقل البروتينات: نحو جهاز غولجي ثم نحو الغشاء الهيولي حيث تفرغ محتواها خارج الخلية (الإفراز).",
    },
    color: VESICLE_COLOR,
    Mini: M.VesicleMini,
  },
];

/** the cell levels (each a cell cut away, with the microscope switch) */
const CELL_LEVELS = ["animal", "plant", "bacterium", "yeast", "paramecium", "chlorella", "compare"];

const Y = true;
const N = false;

/** the comparison table: animal cell, plant cell, bacterium */
const COMPARE: NonNullable<Lesson["compare"]> = {
  level: "compare",
  name: { en: "Compare", fr: "Comparer", ar: "مقارنة" },
  from: ["beings", "animal", "plant", "bacterium"],
  columns: [
    { en: "Animal", fr: "Animale", ar: "حيوانية" },
    { en: "Plant", fr: "Végétale", ar: "نباتية" },
    { en: "Bacterium", fr: "Bactérie", ar: "بكتيريا" },
  ],
  groups: [
    {
      name: { en: "Common plan", fr: "Plan commun", ar: "المخطط المشترك" },
      rows: [
        { name: { en: "Cell membrane", fr: "Membrane plasmique", ar: "الغشاء الهيولي" }, ids: ["membrane"], has: [Y, Y, Y] },
        { name: { en: "Cytoplasm", fr: "Cytoplasme", ar: "الهيولى" }, ids: ["cytoplasm"], has: [Y, Y, Y] },
        { name: { en: "Genetic material (DNA)", fr: "Matériel génétique (ADN)", ar: "المادة الوراثية (ADN)" }, ids: ["chromatin", "ringdna"], has: [Y, Y, Y] },
        { name: { en: "Ribosomes", fr: "Ribosomes", ar: "الريبوزومات" }, ids: ["ribosome"], has: [Y, Y, Y] },
      ],
    },
    {
      name: { en: "Differences", fr: "Différences", ar: "الاختلافات" },
      rows: [
        { name: { en: "Nucleus", fr: "Noyau", ar: "النواة" }, ids: ["nucleus", "envelope"], has: [Y, Y, N] },
        {
          name: { en: "Compartments (inner membranes)", fr: "Compartiments (membranes internes)", ar: "البنية الحجيرية (أغشية داخلية)" },
          ids: ["nucleus", "envelope", "rer", "ser", "golgi", "mito", "vacuole", "chloroplast"],
          has: [Y, Y, N],
        },
        { name: { en: "Mitochondria", fr: "Mitochondries", ar: "الميتوكوندري" }, ids: ["mito"], has: [Y, Y, N] },
        { name: { en: "Reticulum, Golgi", fr: "Réticulum, Golgi", ar: "الشبكة الهيولية، جهاز غولجي" }, ids: ["rer", "ser", "golgi"], has: [Y, Y, N] },
        {
          name: { en: "Wall", fr: "Paroi", ar: "الجدار" },
          ids: ["wall", "cellwall"],
          has: [N, { en: "cellulose", fr: "cellulose", ar: "سيليلوزي" }, { en: "not cellulose", fr: "non cellulosique", ar: "غير سيليلوزي" }],
        },
        { name: { en: "Chloroplasts", fr: "Chloroplastes", ar: "الصانعات الخضراء" }, ids: ["chloroplast"], has: [N, Y, N] },
        { name: { en: "Large vacuole", fr: "Grande vacuole", ar: "فجوة كبيرة" }, ids: ["vacuole"], has: [N, Y, N] },
        { name: { en: "Centrosome", fr: "Centrosome", ar: "الجسيم المركزي" }, ids: ["centrosome"], has: [Y, N, N] },
        { name: { en: "Capsule", fr: "Capsule", ar: "المحفظة" }, ids: ["capsule"], has: [N, N, Y] },
      ],
    },
  ],
};

export const cellUnit: Lesson = {
  id: "cell-unit",
  title: { en: "The cell, structural unit", fr: "La cellule, unité structurale", ar: "الخلية وحدة بنيوية" },
  program: { en: "2AS · Unit 1", fr: "2AS · Unité 1", ar: "2 ثانوي · الوحدة 1" },
  duration: DURATION,
  phases: PHASES,
  root: "beings",
  levels: {
    beings: {
      id: "beings",
      name: { en: "Living beings", fr: "Êtres vivants", ar: "الكائنات الحية" },
      // each specimen has its own scale
      unit: 0,
      camera: { ...BEINGS_CAMERA, min: 12, max: 150 },
      anchors: { ...Object.fromEntries(SPECIMENS.map((s) => [{ cheek: "animal", elodea: "plant", bacteria: "bacterium" }[s.id] ?? s.id, s.at])), compare: [0, 0, 0] },
      Scene: BeingsScene,
    },
    animal: {
      id: "animal",
      name: { en: "Animal cell", fr: "Cellule animale", ar: "الخلية الحيوانية" },
      parent: "beings",
      unit: 1e-6,
      camera: { position: [34, 23, 24], target: [0, 0.6, 0], min: 4, max: 90 },
      anchors: {},
      Scene: AnimalScene,
    },
    plant: {
      id: "plant",
      name: { en: "Plant cell", fr: "Cellule végétale", ar: "الخلية النباتية" },
      parent: "beings",
      unit: 1e-6,
      camera: { position: [41, 28, 31], target: [0, 0.6, 0], min: 4, max: 110 },
      anchors: {},
      Scene: PlantScene,
    },
    bacterium: {
      id: "bacterium",
      name: { en: "Bacterium", fr: "Bactérie", ar: "البكتيريا" },
      parent: "beings",
      unit: 0.156e-6,
      camera: { position: [16, 11.5, 18], target: [0, 0.2, 0], min: 2, max: 70 },
      anchors: {},
      Scene: BacteriumScene,
    },
    yeast: {
      id: "yeast",
      name: { en: "Yeast cell", fr: "Cellule de levure", ar: "خلية الخميرة" },
      parent: "beings",
      unit: 0.67e-6,
      camera: { position: [19, 13.5, 20.5], target: [-0.6, 1.6, 0], min: 2, max: 70 },
      anchors: {},
      Scene: YeastScene,
    },
    paramecium: {
      id: "paramecium",
      name: { en: "Paramecium", fr: "Paramécie", ar: "البراميسيوم" },
      parent: "beings",
      unit: 7.75e-6,
      camera: { position: [22, 17, 25], target: [0, 0.4, 0], min: 4, max: 130 },
      anchors: {},
      Scene: ParameciumScene,
    },
    compare: {
      id: "compare",
      name: { en: "Comparison", fr: "Comparaison", ar: "المقارنة" },
      parent: "beings",
      // three cells at about the same size: a diagram
      unit: 0,
      // looking in from the cut side; aimed a little left of the cells so they clear the table on the left
      camera: { position: [33.4, 23.6, 44], target: [-5.3, -0.8, 5.3], min: 6, max: 140 },
      anchors: {},
      Scene: CompareScene,
    },
    chlorella: {
      id: "chlorella",
      name: { en: "Chlorella cell", fr: "Cellule de chlorelle", ar: "خلية الكلوريلا" },
      parent: "beings",
      unit: 0.5e-6,
      camera: { position: [16, 11.5, 17.5], target: [0, 1.1, 0], min: 2, max: 60 },
      anchors: {},
      Scene: ChlorellaScene,
    },
  },
  elements: Object.fromEntries(els.map((e) => [e.id, e])),
  scope: { levels: CELL_LEVELS, at: scopeAt },
  compare: COMPARE,
  // then unit 2: the genetic material of all these cells
  next: { lesson: "dna-unity" },
};
