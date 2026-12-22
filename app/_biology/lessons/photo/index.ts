// Photosynthesis — a style preview (to see the look before the three photosynthesis lessons are built): a plant in the
// sun, a piece of leaf cut out, a chloroplast cut open, the thylakoid membrane's chain, the Calvin cycle as carbon beads.
// Taken out of the Lab's lesson list (2026-12-22); its scenes, parts and colours stay: the real lessons use them.

import type { ElementDef, Lesson, Tx } from "../../core/lesson";
import { CalvinScene } from "./calvin";
import { A_THYLAKOID, ChloroplastScene } from "./chloroplast";
import { A_CHLORO, LeafScene } from "./leaf";
import * as M from "./minis";
import { LEAF_COLOR, LEAF_SQUARE, PlantScene, POT_COLOR, STEM_COLOR } from "./plant";
import * as C from "./shared";
import { ThylakoidScene } from "./thylakoid";

const el = (id: string, name: Tx, def: Tx, color: string, Mini: ElementDef["Mini"], deeper?: string): ElementDef => ({ id, name, def, color, Mini, ...(deeper ? { deeper } : {}) });

const els: ElementDef[] = [
  // the plant
  el("leaf", { en: "Leaf", fr: "Feuille", ar: "الورقة" }, { en: "The plant's organ of photosynthesis: flat and thin, it catches light and takes in CO₂.", fr: "L'organe de la photosynthèse : plat et mince, il capte la lumière et absorbe le CO₂.", ar: "عضو التركيب الضوئي: مسطحة ورقيقة، تلتقط الضوء وتمتص ⁦CO₂⁩." }, LEAF_COLOR, M.LeafMini, "leaf"),
  el("stem", { en: "Stem", fr: "Tige", ar: "الساق" }, { en: "Carries water and mineral salts up to the leaves, and their sugars to the rest of the plant.", fr: "Conduit l'eau et les sels minéraux vers les feuilles, et leurs sucres vers le reste de la plante.", ar: "تنقل الماء والأملاح المعدنية إلى الأوراق، والسكريات منها إلى باقي النبتة." }, STEM_COLOR, M.StemMini),
  el("pot", { en: "Pot and soil", fr: "Pot et terre", ar: "الأصيص والتربة" }, { en: "The roots take water and mineral salts from the soil.", fr: "Les racines puisent l'eau et les sels minéraux dans la terre.", ar: "تمتص الجذور الماء والأملاح المعدنية من التربة." }, POT_COLOR, M.PotMini),
  el("sunlight", { en: "Light", fr: "Lumière", ar: "الضوء" }, { en: "The energy photosynthesis turns into the chemical energy of sugars.", fr: "L'énergie que la photosynthèse convertit en énergie chimique des sucres.", ar: "الطاقة التي يحولها التركيب الضوئي إلى طاقة كيميائية كامنة في السكريات." }, C.LIGHT_COLOR, M.RaysMini),
  // the leaf
  el("cuticle", { en: "Cuticle", fr: "Cuticule", ar: "الأدمة (الكيوتيكل)" }, { en: "A waxy, see-through layer over the epidermis: keeps water in, lets light through.", fr: "Une couche cireuse transparente sur l'épiderme : retient l'eau, laisse passer la lumière.", ar: "طبقة شمعية شفافة فوق البشرة: تمنع فقدان الماء وتسمح بمرور الضوء." }, C.CUTICLE_COLOR, M.CuticleMini),
  el("epidermis", { en: "Epidermis", fr: "Épiderme", ar: "البشرة" }, { en: "One layer of clear cells, without chloroplasts, on both faces of the leaf.", fr: "Une couche de cellules transparentes, sans chloroplastes, sur les deux faces de la feuille.", ar: "طبقة واحدة من خلايا شفافة بدون صانعات خضراء على وجهي الورقة." }, C.EPIDERMIS_COLOR, M.EpidermisMini),
  el("palisade", { en: "Palisade parenchyma", fr: "Parenchyme palissadique", ar: "النسيج العمادي" }, { en: "Tall cells side by side under the upper face, full of chloroplasts: most of the photosynthesis happens here.", fr: "Des cellules allongées serrées sous la face supérieure, pleines de chloroplastes : l'essentiel de la photosynthèse.", ar: "خلايا طويلة متراصة تحت الوجه العلوي غنية بالصانعات الخضراء: فيها يتم معظم التركيب الضوئي." }, C.PALISADE_COLOR, M.PalisadeMini),
  el("spongy", { en: "Spongy parenchyma", fr: "Parenchyme lacuneux", ar: "النسيج الإسفنجي" }, { en: "Rounded cells loosely packed, with air spaces where gases move.", fr: "Des cellules arrondies peu serrées, avec des lacunes où circulent les gaz.", ar: "خلايا مستديرة متباعدة تتخللها فراغات هوائية تنتقل فيها الغازات." }, C.SPONGY_COLOR, M.SpongyMini),
  el("chloroplast", { en: "Chloroplast", fr: "Chloroplaste", ar: "الصانعة الخضراء" }, { en: "The organelle of photosynthesis, green from its chlorophyll.", fr: "L'organite de la photosynthèse, vert par sa chlorophylle.", ar: "عضية التركيب الضوئي، خضراء بسبب اليخضور." }, C.CHLORO_COLOR, M.ChloroplastMini, "chloroplast"),
  el("nucleus", { en: "Nucleus", fr: "Noyau", ar: "النواة" }, { en: "Holds the cell's genetic information.", fr: "Contient l'information génétique de la cellule.", ar: "تحتوي على المعلومة الوراثية للخلية." }, C.NUCLEUS_COLOR, M.NucleusMini),
  el("vacuole", { en: "Vacuole", fr: "Vacuole", ar: "الفجوة" }, { en: "A big sac of water in the middle of the cell: it pushes the chloroplasts to the walls, toward the light.", fr: "Un grand sac d'eau au milieu de la cellule : il repousse les chloroplastes contre les parois, vers la lumière.", ar: "كيس كبير من الماء وسط الخلية: يدفع الصانعات الخضراء نحو الجدران، نحو الضوء." }, C.VACUOLE_COLOR, M.VacuoleMini),
  el("mito", { en: "Mitochondrion", fr: "Mitochondrie", ar: "الميتوكوندري" }, { en: "Where respiration takes place, also in leaf cells, by day and by night.", fr: "Le lieu de la respiration, aussi dans les cellules de la feuille, de jour comme de nuit.", ar: "مقر التنفس، في خلايا الورقة أيضا، ليلا ونهارا." }, C.MITO_COLOR, M.MitoMini),
  el("vein", { en: "Vein", fr: "Nervure", ar: "العرق (الحزمة الناقلة)" }, { en: "A bundle of vessels in its sheath: brings water, takes the sugars away.", fr: "Un faisceau de vaisseaux dans sa gaine : apporte l'eau, emporte les sucres.", ar: "حزمة أوعية داخل غمدها: تجلب الماء وتنقل السكريات." }, C.SHEATH_COLOR, M.VeinMini),
  el("xylem", { en: "Xylem", fr: "Xylème", ar: "الخشب" }, { en: "Wide vessels bringing water and mineral salts (raw sap).", fr: "De larges vaisseaux qui apportent l'eau et les sels minéraux (sève brute).", ar: "أوعية واسعة تنقل الماء والأملاح المعدنية (النسغ الخام)." }, C.XYLEM_COLOR, M.XylemMini),
  el("phloem", { en: "Phloem", fr: "Phloème", ar: "اللحاء" }, { en: "Thin tubes taking away the sugars made (elaborated sap).", fr: "De fins tubes qui emportent les sucres fabriqués (sève élaborée).", ar: "أنابيب رفيعة تنقل السكريات المصنعة (النسغ الكامل)." }, C.PHLOEM_COLOR, M.PhloemMini),
  el("airspace", { en: "Air spaces", fr: "Lacunes", ar: "الفراغات الهوائية" }, { en: "Air between the cells: CO₂ reaches every cell, O₂ leaves.", fr: "De l'air entre les cellules : le CO₂ atteint chaque cellule, l'O₂ en sort.", ar: "هواء بين الخلايا: يصل ⁦CO₂⁩ إلى كل خلية ويخرج ⁦O₂⁩." }, C.AIR_COLOR, M.AirMini),
  el("stoma", { en: "Stoma", fr: "Stomate", ar: "الثغر" }, { en: "A pore of the lower epidermis: gases go in and out through it.", fr: "Un pore de l'épiderme inférieur : les gaz entrent et sortent par lui.", ar: "فتحة في البشرة السفلى تدخل وتخرج منها الغازات." }, C.GUARD_COLOR, M.StomaMini),
  el("guardcell", { en: "Guard cells", fr: "Cellules stomatiques", ar: "الخليتان الحارستان" }, { en: "Two bean-shaped cells, with chloroplasts, that open and close the pore.", fr: "Deux cellules en haricot, avec chloroplastes, qui ouvrent et ferment le pore.", ar: "خليتان على شكل حبة فاصولياء، بهما صانعات خضراء، تفتحان الثغر وتغلقانه." }, C.GUARD_COLOR, M.StomaMini),
  el("gases", { en: "CO₂ in, O₂ out", fr: "CO₂ entre, O₂ sort", ar: "دخول ⁦CO₂⁩ وخروج ⁦O₂⁩" }, { en: "In light the leaf takes in CO₂ and gives off O₂ through its stomata.", fr: "À la lumière, la feuille absorbe du CO₂ et rejette de l'O₂ par ses stomates.", ar: "في الضوء تمتص الورقة ⁦CO₂⁩ وتطرح ⁦O₂⁩ عبر ثغورها." }, C.CO2_COLOR, M.Co2Mini),
  // the chloroplast
  el("outermembrane", { en: "Outer membrane", fr: "Membrane externe", ar: "الغشاء الخارجي" }, { en: "The outer of the envelope's two membranes.", fr: "La plus externe des deux membranes de l'enveloppe.", ar: "الغشاء الخارجي من غشاءي الغلاف." }, C.OUTER_COLOR, M.OuterMini),
  el("innermembrane", { en: "Inner membrane", fr: "Membrane interne", ar: "الغشاء الداخلي" }, { en: "The inner membrane of the envelope, round the stroma.", fr: "La membrane interne de l'enveloppe, autour du stroma.", ar: "الغشاء الداخلي للغلاف، يحيط بالحشوة." }, C.INNER_COLOR, M.InnerMini),
  el("intermembrane", { en: "Intermembrane space", fr: "Espace intermembranaire", ar: "الفراغ بين الغشائين" }, { en: "The thin space between the two membranes.", fr: "L'espace étroit entre les deux membranes.", ar: "الفراغ الضيق بين الغشائين." }, "#5a8a5a", M.OuterMini),
  el("stroma", { en: "Stroma", fr: "Stroma", ar: "الحشوة (الستروما)" }, { en: "The chloroplast's inner fluid: the Calvin cycle's enzymes work in it.", fr: "Le liquide interne du chloroplaste : les enzymes du cycle de Calvin y travaillent.", ar: "السائل الداخلي للصانعة: تعمل فيه إنزيمات حلقة كالفن." }, C.STROMA_COLOR, M.StromaMini, "calvin"),
  el("granum", { en: "Granum", fr: "Granum", ar: "البذيرة (الغرانا)" }, { en: "A stack of thylakoid discs, like a pile of coins.", fr: "Un empilement de disques de thylakoïdes, comme une pile de pièces.", ar: "كومة من أقراص التيلاكويد كرصّة نقود." }, C.THYLAKOID_COLOR, M.GranumMini, "membrane"),
  el("thylakoid", { en: "Thylakoid", fr: "Thylakoïde", ar: "التيلاكويد" }, { en: "A flat sac of membrane: its membrane holds the pigments and the chain of the light phase.", fr: "Un sac aplati de membrane : sa membrane porte les pigments et la chaîne de la phase claire.", ar: "كيس غشائي مسطح: يحمل غشاؤه الأصبغة وسلسلة المرحلة الكيموضوئية." }, C.THYLAKOID_COLOR, M.ThylakoidMini, "membrane"),
  el("lamella", { en: "Stroma lamella", fr: "Lamelle stromatique", ar: "الصفيحة الحشوية" }, { en: "A long thylakoid joining one granum to another.", fr: "Un thylakoïde allongé reliant un granum à un autre.", ar: "تيلاكويد طويل يربط بذيرة بأخرى." }, C.LAMELLA_COLOR, M.LamellaMini),
  el("starch", { en: "Starch grain", fr: "Grain d'amidon", ar: "حبة النشاء" }, { en: "Where the sugars made are stored for a while.", fr: "Où les sucres fabriqués sont mis en réserve un temps.", ar: "تُخزَّن فيها السكريات المصنعة مؤقتا." }, C.STARCH_COLOR, M.StarchMini),
  el("plastoglobule", { en: "Plastoglobule", fr: "Plastoglobule", ar: "الكرية الدهنية" }, { en: "A small drop of lipids.", fr: "Une petite gouttelette de lipides.", ar: "قطيرة صغيرة من الدهون." }, C.GLOBULE_COLOR, M.GlobuleMini),
  el("cpdna", { en: "Chloroplast DNA", fr: "ADN chloroplastique", ar: "الـ⁦ADN⁩ الصانعي" }, { en: "The chloroplast's own small circular DNA.", fr: "Le petit ADN circulaire propre au chloroplaste.", ar: "⁦ADN⁩ حلقي صغير خاص بالصانعة." }, C.CPDNA_COLOR, M.DnaMini),
  el("ribosome", { en: "Ribosomes (70S)", fr: "Ribosomes (70S)", ar: "الريبوزومات (⁦70S⁩)" }, { en: "Small ribosomes: the chloroplast makes some of its own proteins.", fr: "De petits ribosomes : le chloroplaste fabrique une partie de ses protéines.", ar: "ريبوزومات صغيرة: تصنع الصانعة جزءا من بروتيناتها." }, C.RIBO_COLOR, M.RibosomeMini),
  // the thylakoid membrane
  el("thylakoidmembrane", { en: "Thylakoid membrane", fr: "Membrane du thylakoïde", ar: "غشاء التيلاكويد" }, { en: "A lipid bilayer carrying the photosystems, the carriers and ATP synthase.", fr: "Une bicouche lipidique qui porte les photosystèmes, les transporteurs et l'ATP synthase.", ar: "طبقة فوسفوليبيدية مضاعفة تحمل النظامين الضوئيين والنواقل وإنزيم ⁦ATP⁩ سنتاز." }, C.LIPID_COLOR, M.BilayerMini),
  el("lumen", { en: "Lumen", fr: "Lumière du thylakoïde", ar: "تجويف التيلاكويد" }, { en: "The inside of the thylakoid: H⁺ pile up there.", fr: "L'intérieur du thylakoïde : les H⁺ s'y accumulent.", ar: "داخل التيلاكويد: تتراكم فيه البروتونات ⁦H⁺⁩." }, "#8a6a3a", M.StromaMini),
  el("psii", { en: "Photosystem II (P680)", fr: "Photosystème II (P680)", ar: "النظام الضوئي ⁦II (P680)⁩" }, { en: "Excited by light, its centre chlorophyll gives an electron to the chain; it takes back electrons from water.", fr: "Excitée par la lumière, sa chlorophylle centrale cède un électron à la chaîne ; elle en reprend à l'eau.", ar: "يخضور مركزه المثار بالضوء يعطي إلكترونا للسلسلة، ويستعيد الإلكترونات من الماء." }, C.PSII_COLOR, M.PsiiMini),
  el("antenna", { en: "Antenna (light-harvesting)", fr: "Antenne collectrice", ar: "الهوائي (الأصبغة الملتقطة)" }, { en: "Pigments that catch light and pass its energy on to the reaction centre.", fr: "Des pigments qui captent la lumière et transmettent son énergie au centre réactionnel.", ar: "أصبغة تلتقط الضوء وتنقل طاقته إلى مركز التفاعل." }, C.LHC_COLOR, M.LhcMini),
  el("oec", { en: "Water-splitting complex", fr: "Complexe de photolyse de l'eau", ar: "معقد التحلل الضوئي للماء" }, { en: "On PSII's lumen side: 2 H₂O → O₂ + 4 H⁺ + 4 e⁻.", fr: "Côté lumière du PSII : 2 H₂O → O₂ + 4 H⁺ + 4 e⁻.", ar: "في جهة تجويف ⁦PSII⁩: ⁦2 H₂O → O₂ + 4 H⁺ + 4 e⁻⁩" }, C.OEC_COLOR, M.OecMini),
  el("water", { en: "Water (H₂O)", fr: "Eau (H₂O)", ar: "الماء (⁦H₂O⁩)" }, { en: "Split in light: it gives the electrons, and its oxygen is released.", fr: "Décomposée à la lumière : elle fournit les électrons, son oxygène est rejeté.", ar: "يتحلل في الضوء: يعطي الإلكترونات ويُطرح أكسجينه." }, C.WATER_COLOR, M.WaterMini),
  el("o2", { en: "Oxygen (O₂)", fr: "Dioxygène (O₂)", ar: "ثنائي الأكسجين (⁦O₂⁩)" }, { en: "Comes from the water split, and leaves the leaf.", fr: "Provient de l'eau décomposée et quitte la feuille.", ar: "مصدره الماء المتحلل، ويخرج من الورقة." }, C.OXYGEN_COLOR, M.O2Mini),
  el("pq", { en: "Plastoquinone (PQ)", fr: "Plastoquinone (PQ)", ar: "البلاستوكينون (⁦PQ⁩)" }, { en: "A small carrier moving inside the membrane: electrons from PSII to b6f, H⁺ into the lumen.", fr: "Un petit transporteur mobile dans la membrane : électrons du PSII au b6f, H⁺ vers la lumière.", ar: "ناقل صغير يتحرك داخل الغشاء: ينقل الإلكترونات من ⁦PSII⁩ إلى ⁦b6f⁩ والبروتونات إلى التجويف." }, C.PQ_COLOR, M.PqMini),
  el("b6f", { en: "Cytochrome b6f", fr: "Cytochrome b6f", ar: "السيتوكروم ⁦b6f⁩" }, { en: "Passes electrons on and pumps H⁺ into the lumen.", fr: "Transmet les électrons et pompe des H⁺ vers la lumière.", ar: "ينقل الإلكترونات ويضخ البروتونات نحو التجويف." }, C.B6F_COLOR, M.B6fMini),
  el("pc", { en: "Plastocyanin (PC)", fr: "Plastocyanine (PC)", ar: "البلاستوسيانين (⁦PC⁩)" }, { en: "A small copper protein in the lumen: electrons from b6f to PSI.", fr: "Une petite protéine à cuivre dans la lumière : électrons du b6f au PSI.", ar: "بروتين صغير بالنحاس في التجويف: ينقل الإلكترونات من ⁦b6f⁩ إلى ⁦PSI⁩." }, C.PC_COLOR, M.PcMini),
  el("psi", { en: "Photosystem I (P700)", fr: "Photosystème I (P700)", ar: "النظام الضوئي ⁦I (P700)⁩" }, { en: "Excited by light again, it lifts the electrons high enough to reduce NADP⁺.", fr: "Excité à nouveau par la lumière, il élève les électrons assez haut pour réduire le NADP⁺.", ar: "يُثار من جديد بالضوء فيرفع طاقة الإلكترونات بما يكفي لإرجاع ⁦NADP⁺⁩." }, C.PSI_COLOR, M.PsiMini),
  el("fd", { en: "Ferredoxin (Fd)", fr: "Ferrédoxine (Fd)", ar: "الفيريدوكسين (⁦Fd⁩)" }, { en: "A small iron protein in the stroma: electrons from PSI to the reductase.", fr: "Une petite protéine à fer dans le stroma : électrons du PSI à la réductase.", ar: "بروتين صغير بالحديد في الحشوة: ينقل الإلكترونات من ⁦PSI⁩ إلى الإنزيم المرجع." }, C.FD_COLOR, M.FdMini),
  el("fnr", { en: "NADP⁺ reductase", fr: "NADP⁺ réductase", ar: "إنزيم إرجاع ⁦NADP⁺⁩" }, { en: "Gives the electrons to NADP⁺: NADP⁺ + 2 e⁻ + H⁺ → NADPH.", fr: "Donne les électrons au NADP⁺ : NADP⁺ + 2 e⁻ + H⁺ → NADPH.", ar: "يعطي الإلكترونات لـ⁦NADP⁺⁩: ⁦NADP⁺ + 2 e⁻ + H⁺ → NADPH⁩" }, C.FNR_COLOR, M.FnrMini),
  el("nadph", { en: "NADPH", fr: "NADPH", ar: "المرافق ⁦NADPH⁩" }, { en: "Reduced: carries electrons and H to the Calvin cycle.", fr: "Réduit : apporte électrons et H au cycle de Calvin.", ar: "مُرجَع: ينقل الإلكترونات والهيدروجين إلى حلقة كالفن." }, C.NADPH_COLOR, M.NadphMini),
  el("atpsynthase", { en: "ATP synthase", fr: "ATP synthase", ar: "إنزيم ⁦ATP⁩ سنتاز" }, { en: "H⁺ flow back out through it and turn its rotor: ADP + Pi → ATP.", fr: "Les H⁺ ressortent par elle et font tourner son rotor : ADP + Pi → ATP.", ar: "تعود البروتونات عبره فتدير جزءه الدوار: ⁦ADP + Pi → ATP⁩" }, C.CF1B_COLOR, M.AtpaseMini),
  el("atp", { en: "ATP", fr: "ATP", ar: "جزيئة ⁦ATP⁩" }, { en: "Energy made in the light phase, used by the Calvin cycle.", fr: "L'énergie produite en phase claire, utilisée par le cycle de Calvin.", ar: "طاقة تُنتج في المرحلة الكيموضوئية وتستعملها حلقة كالفن." }, C.ATP_COLOR, M.AtpMini),
  el("proton", { en: "Protons (H⁺)", fr: "Protons (H⁺)", ar: "البروتونات (⁦H⁺⁩)" }, { en: "Pile up in the lumen (low pH); their flow back out drives ATP synthase.", fr: "S'accumulent dans la lumière (pH bas) ; leur retour fait tourner l'ATP synthase.", ar: "تتراكم في التجويف (⁦pH⁩ منخفض)؛ عودتها تشغل إنزيم ⁦ATP⁩ سنتاز." }, C.PROTON_COLOR, M.ProtonMini),
  el("electron", { en: "Electrons", fr: "Électrons", ar: "الإلكترونات" }, { en: "From water to NADP⁺, along the chain.", fr: "De l'eau au NADP⁺, le long de la chaîne.", ar: "من الماء إلى ⁦NADP⁺⁩ عبر السلسلة." }, C.ELECTRON_COLOR, M.ElectronMini),
  el("photon", { en: "Light", fr: "Lumière", ar: "الضوء" }, { en: "Caught by the antennas of both photosystems.", fr: "Captée par les antennes des deux photosystèmes.", ar: "تلتقطه هوائيات النظامين الضوئيين." }, C.LIGHT_COLOR, M.RaysMini),
  // the Calvin cycle
  el("calvincycle", { en: "Calvin cycle", fr: "Cycle de Calvin", ar: "حلقة كالفن" }, { en: "In the stroma: CO₂ is fixed and reduced into sugar, using ATP and NADPH.", fr: "Dans le stroma : le CO₂ est fixé et réduit en sucre, grâce à l'ATP et au NADPH.", ar: "في الحشوة: يُثبَّت ⁦CO₂⁩ ويُرجَع إلى سكر باستعمال ⁦ATP⁩ و⁦NADPH⁩." }, "#7fbf6a", M.CycleMini),
  el("rubisco", { en: "Rubisco", fr: "Rubisco", ar: "إنزيم الروبيسكو" }, { en: "The enzyme fixing CO₂ on RuBP.", fr: "L'enzyme qui fixe le CO₂ sur le RuBP.", ar: "الإنزيم الذي يثبت ⁦CO₂⁩ على ⁦RuBP⁩." }, C.RUBISCO_COLOR, M.RubiscoMini),
  el("co2", { en: "CO₂", fr: "CO₂", ar: "ثنائي أكسيد الكربون" }, { en: "One carbon: taken from the air and fixed.", fr: "Un carbone : pris dans l'air et fixé.", ar: "ذرة كربون واحدة: تؤخذ من الهواء وتُثبَّت." }, C.CO2_COLOR, M.Co2Mini),
  el("rubp", { en: "RuBP (C5)", fr: "RuBP (C5)", ar: "الريبولوز ثنائي الفوسفات (⁦C5⁩)" }, { en: "Five carbons, a phosphate at each end: takes the CO₂.", fr: "Cinq carbones, un phosphate à chaque bout : il prend le CO₂.", ar: "خمس ذرات كربون وفوسفات في كل طرف: يستقبل ⁦CO₂⁩." }, C.CARBON_COLOR, M.RubpMini),
  el("apg", { en: "APG (C3)", fr: "APG (C3)", ar: "حمض الفوسفوغليسريك (⁦C3⁩)" }, { en: "The first stable product: C5 + CO₂ → 2 × C3.", fr: "Le premier produit stable : C5 + CO₂ → 2 × C3.", ar: "أول ناتج ثابت: ⁦C5 + CO₂ → 2 × C3⁩" }, C.CARBON_COLOR, M.ApgMini),
  el("triosep", { en: "Triose phosphate (C3)", fr: "Triose phosphate (C3)", ar: "ثلاثي الكربون المفسفر (⁦C3⁩)" }, { en: "APG reduced with ATP and NADPH: some make sugars, the rest rebuild RuBP.", fr: "L'APG réduit grâce à l'ATP et au NADPH : une partie fait des sucres, le reste refait le RuBP.", ar: "⁦APG⁩ مُرجَع بـ⁦ATP⁩ و⁦NADPH⁩: جزء منه يعطي السكريات والباقي يجدد ⁦RuBP⁩." }, C.PHOSPHATE_COLOR, M.TrioseMini),
  el("glucose", { en: "Glucose (C6)", fr: "Glucose (C6)", ar: "الغلوكوز (⁦C6⁩)" }, { en: "Made from the trioses that leave the cycle; stored as starch.", fr: "Fait à partir des trioses qui quittent le cycle ; mis en réserve sous forme d'amidon.", ar: "يتشكل من ثلاثيات الكربون التي تغادر الحلقة، ويُخزن على شكل نشاء." }, C.CARBON_COLOR, M.GlucoseMini),
];

/** every part of the photosynthesis models, for the lessons to take from */
export const PHOTO_ELEMENTS: Record<string, ElementDef> = Object.fromEntries(els.map((e) => [e.id, e]));

export const photoStyle: Lesson = {
  id: "photo-style",
  title: { en: "Photosynthesis: style preview", fr: "Photosynthèse : aperçu du style", ar: "التركيب الضوئي: معاينة الأسلوب" },
  program: { en: "3AS · preview", fr: "3AS · aperçu", ar: "3 ثانوي · معاينة" },
  duration: 60,
  phases: [{ id: "look", start: 0, end: 60, name: { en: "The look of the photosynthesis lessons", fr: "L'aspect des leçons de photosynthèse", ar: "مظهر دروس التركيب الضوئي" }, short: { en: "Preview", fr: "Aperçu", ar: "معاينة" } }],
  root: "plant",
  levels: {
    plant: {
      id: "plant",
      name: { en: "A plant in the sun", fr: "Une plante au soleil", ar: "نبتة في الشمس" },
      unit: 0.01,
      camera: { position: [2, 12, 60], target: [-6, 4, 0], min: 10, max: 150 },
      anchors: { leaf: LEAF_SQUARE },
      Scene: PlantScene,
    },
    leaf: {
      id: "leaf",
      name: { en: "Leaf, cross-section", fr: "Feuille, coupe transversale", ar: "مقطع عرضي في الورقة" },
      parent: "plant",
      unit: 2e-5,
      camera: { position: [20, 13, 44], target: [0, 0, 0], min: 8, max: 120 },
      anchors: { chloroplast: A_CHLORO },
      Scene: LeafScene,
    },
    chloroplast: {
      id: "chloroplast",
      name: { en: "Chloroplast, cut open", fr: "Chloroplaste, en coupe", ar: "الصانعة الخضراء، مقطع" },
      parent: "leaf",
      unit: 2e-7,
      camera: { position: [0, 10, 31], target: [0, -0.5, -2], min: 6, max: 90 },
      anchors: { membrane: A_THYLAKOID, calvin: [-3.4, 3.4, -2.4] },
      Scene: ChloroplastScene,
    },
    membrane: {
      id: "membrane",
      name: { en: "Thylakoid membrane", fr: "Membrane du thylakoïde", ar: "غشاء التيلاكويد" },
      parent: "chloroplast",
      unit: 1e-9,
      camera: { position: [0, 34, 150], target: [0, 0, 0], min: 20, max: 280 },
      anchors: {},
      Scene: ThylakoidScene,
    },
    calvin: {
      id: "calvin",
      name: { en: "Calvin cycle (stroma)", fr: "Cycle de Calvin (stroma)", ar: "حلقة كالفن (الحشوة)" },
      parent: "chloroplast",
      unit: 0,
      camera: { position: [0, 1, 96], target: [-2, 1, 0], min: 20, max: 180 },
      anchors: {},
      Scene: CalvinScene,
    },
  },
  elements: PHOTO_ELEMENTS,
};
