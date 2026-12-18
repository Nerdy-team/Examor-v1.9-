// Lesson: the cell-mediated response (3AS sciences expérimentales, domain I, unit «دور البروتينات في الدفاع عن الذات»,
// lesson 3). Words follow the program: الاستجابة المناعية ذات الوساطة الخلوية، اللمفاويات T، المصل، لقاح BCG، عصية السل.

import type { ElementDef, Lesson, Tx } from "../../core/lesson";
import { BCG_COLOR, BenchScene, KOCH_COLOR, SERUM_COLOR, TCELLS_COLOR } from "./bench";
import { CD4_COLOR, ClonesScene, IL_COLOR, LTC_COLOR, MACRO_AT, PLASMA_GLOW, PresentationScene, Synapse4Scene, T4_GLOW } from "./cooperation";
import { CAPSID_COLOR, ENV_COLOR, GP_COLOR, LIPID_COLOR, MATRIX_COLOR, RNA_COLOR, RT_COLOR } from "../immunity/hiv";
import { CapsidMini, LipidMini, MatrixMini, RnaMini, RtMini, SpikeMini } from "../immunity/minis";
import { AB_CURVE, AidsScene, CollapseScene, T4_CURVE, VIRUS_CURVE } from "./aids";
import { AIDS_TITLE, AidsPanel, aidsOut } from "./aidsPanel";
import { CELL_DNA, CycleScene, HivStructureScene, VIRAL_DNA } from "./hiv";
import { KillScene, PoreScene, TARGET, WATER_COLOR, WellsScene } from "./killing";
import { SPECIFICITY_TITLE, SpecificityPanel, specificityOut } from "./specificityPanel";
import { InfectionScene, PEPTIDE_COLOR, SynapseScene, VIRUS_COLOR } from "./recognition";
import * as M from "./minis";
import { TRANSFER_TITLE, TransferPanel, transferOut } from "./transferPanel";
import { DURATION, PHASE_LEVEL, PHASES, span } from "./timing";

const el = (id: string, name: Tx, def: Tx, color: string, Mini: ElementDef["Mini"], extra: Partial<ElementDef> = {}): ElementDef => ({ id, name, def, color, Mini, ...extra });

const els: ElementDef[] = [
  el("mouseA", { en: "Mouse A (immunised)", fr: "Souris A (immunisée)", ar: "الفأر A (ممنع)" }, { en: "Receives the BCG: in two weeks it is protected against tuberculosis. Its serum and its T lymphocytes are then taken.", fr: "Reçoit le BCG : en deux semaines elle est protégée contre la tuberculose. On prélève ensuite son sérum et ses lymphocytes T.", ar: "يتلقى لقاح BCG: يصبح محميا من السل خلال أسبوعين. يؤخذ بعدها مصله ولمفاوياته T." }, "#ecebe8", M.MouseMini),
  el("mouseB", { en: "Mouse B (serum of A)", fr: "Souris B (sérum de A)", ar: "الفأر B (مصل A)" }, { en: "Receives the serum of A, then the virulent bacillus: it falls ill. The serum does not carry this protection.", fr: "Reçoit le sérum de A, puis le bacille virulent : elle tombe malade. Le sérum ne transmet pas cette protection.", ar: "يتلقى مصل A ثم العصية الممرضة: يمرض. المصل لا ينقل هذه الحماية." }, "#ecebe8", M.MouseMini),
  el("mouseC", { en: "Mouse C (T lymphocytes of A)", fr: "Souris C (lymphocytes T de A)", ar: "الفأر C (لمفاويات T من A)" }, { en: "Receives the T lymphocytes of A, then the virulent bacillus: it stays healthy. The T lymphocytes carry the protection.", fr: "Reçoit les lymphocytes T de A, puis le bacille virulent : elle reste en bonne santé. Les lymphocytes T transmettent la protection.", ar: "يتلقى لمفاويات T من A ثم العصية الممرضة: يبقى سليما. اللمفاويات T تنقل الحماية." }, "#ecebe8", M.MouseMini),
  el("bcg", { en: "BCG vaccine", fr: "Vaccin BCG", ar: "لقاح BCG" }, { en: "Bacillus Calmette–Guérin: a weakened tuberculosis bacillus. It no longer makes the disease but immunises against it.", fr: "Bacille de Calmette et Guérin : un bacille tuberculeux atténué. Il ne donne plus la maladie mais immunise contre elle.", ar: "عصية كالميت وغيران: عصية سل مضعفة لا تسبب المرض لكنها تمنع منه." }, BCG_COLOR, M.BcgMini),
  el("koch", { en: "Tuberculosis bacillus (Koch's bacillus)", fr: "Bacille tuberculeux (bacille de Koch)", ar: "عصية السل (عصية كوخ)" }, { en: "The virulent bacterium of tuberculosis: it lives inside the cells it infects, where antibodies cannot reach it.", fr: "La bactérie virulente de la tuberculose : elle vit dans les cellules qu'elle infecte, là où les anticorps ne l'atteignent pas.", ar: "البكتيريا الممرضة للسل: تعيش داخل الخلايا التي تصيبها حيث لا تصلها الأجسام المضادة." }, KOCH_COLOR, M.KochMini),
  el("syringe", { en: "Syringe", fr: "Seringue", ar: "المحقنة" }, { en: "Gives each mouse what it receives.", fr: "Injecte à chaque souris ce qu'elle reçoit.", ar: "تحقن كل فأر بما يتلقاه." }, "#5ac8fa", M.SyringeMini),
  el("serum", { en: "Serum of A", fr: "Sérum de A", ar: "مصل A" }, { en: "The liquid part of A's blood, with its antibodies.", fr: "La partie liquide du sang de A, avec ses anticorps.", ar: "الجزء السائل من دم A بأجسامه المضادة." }, SERUM_COLOR, M.SerumMini),
  el("tcells", { en: "T lymphocytes of A", fr: "Lymphocytes T de A", ar: "لمفاويات T من A" }, { en: "The T lymphocytes taken from A (from its spleen and lymph nodes).", fr: "Les lymphocytes T prélevés chez A (dans sa rate et ses ganglions).", ar: "اللمفاويات T المأخوذة من A (من طحاله وعقده اللمفاوية)." }, TCELLS_COLOR, M.TCellsMini),
  // recognition
  el("virus", { en: "Virus", fr: "Virus", ar: "الفيروس" }, { en: "It can only multiply inside a cell: it enters, and the cell makes its copies and its proteins.", fr: "Il ne peut se multiplier que dans une cellule : il y entre, et la cellule fabrique ses copies et ses protéines.", ar: "لا يتكاثر إلا داخل خلية: يدخلها فتصنع الخلية نسخه وبروتيناته." }, VIRUS_COLOR, M.VirusMini),
  el("infectedcell", { en: "Infected cell", fr: "Cellule infectée", ar: "خلية مصابة" }, { en: "A body cell with the virus inside: it shows pieces of the viral proteins (peptides) on its CMH I. It has become non-self.", fr: "Une cellule de l'organisme avec le virus à l'intérieur : elle présente des morceaux des protéines virales (peptides) sur son CMH I. Elle est devenue du non-soi.", ar: "خلية من العضوية بداخلها الفيروس: تعرض أجزاء من البروتينات الفيروسية (ببتيدات) على CMH I. صارت لاذاتا." }, "#ff8a80", M.InfectedCellMini),
  el("healthycell", { en: "Healthy cell", fr: "Cellule saine", ar: "خلية سليمة" }, { en: "Its CMH I hold only its own peptides: the self, left alone.", fr: "Son CMH I ne porte que ses propres peptides : le soi, épargné.", ar: "لا يحمل CMH I فيها إلا ببتيداتها: ذات تُترك." }, "#9fe8c0", M.HealthyCellMini),
  el("peptidecmh", { en: "Viral peptide on a CMH I", fr: "Peptide viral sur un CMH I", ar: "ببتيد فيروسي على CMH I" }, { en: "A short piece of a viral protein held in the groove of a CMH I molecule, on the cell's surface: what T8 lymphocytes recognise.", fr: "Un court morceau de protéine virale tenu dans le sillon d'une molécule de CMH I, à la surface de la cellule : ce que reconnaissent les lymphocytes T8.", ar: "قطعة قصيرة من بروتين فيروسي محمولة في أخدود جزيئة CMH I على سطح الخلية: ما تتعرف عليه اللمفاويات T8." }, PEPTIDE_COLOR, M.PeptideCmhMini),
  el("lt8", { en: "T8 lymphocyte (LT8)", fr: "Lymphocyte T8 (LT8)", ar: "اللمفاوية T8" }, { en: "A T lymphocyte with CD8 molecules: its receptors (TCR) recognise a foreign peptide held by a self CMH I. Activated, it becomes a cytotoxic T cell (LTc).", fr: "Un lymphocyte T portant des molécules CD8 : ses récepteurs (TCR) reconnaissent un peptide étranger tenu par un CMH I du soi. Activé, il devient un lymphocyte T cytotoxique (LTc).", ar: "لمفاوية T تحمل جزيئات CD8: تتعرف مستقبلاتها (TCR) على ببتيد غريب يحمله CMH I للذات. بعد تنشيطها تصبح لمفاوية T سامة (LTc)." }, "#8ff0d0", M.Lt8Mini),
  el("tcr", { en: "T receptor (TCR)", fr: "Récepteur T (TCR)", ar: "المستقبل T (TCR)" }, { en: "Two chains (α, β) fixed in the T lymphocyte's membrane; all alike on one cell. It fits one peptide–CMH pair.", fr: "Deux chaînes (α, β) fixées dans la membrane du lymphocyte T ; toutes identiques sur une même cellule. Il correspond à un couple peptide–CMH.", ar: "سلسلتان (α، β) مثبتتان في غشاء اللمفاوية T؛ متماثلة على الخلية الواحدة. يوافق ثنائية ببتيد–CMH واحدة." }, "#30d158", M.TcrMini),
  el("cd8", { en: "CD8", fr: "CD8", ar: "CD8" }, { en: "A molecule of the T8 lymphocyte's membrane: it binds the CMH I (its α3 part), strengthening the contact.", fr: "Une molécule de la membrane du lymphocyte T8 : elle se lie au CMH I (sa partie α3) et renforce le contact.", ar: "جزيئة من غشاء اللمفاوية T8: ترتبط بـ CMH I (جزئه α3) فتقوي التماس." }, "#bf5af2", M.Cd8Mini),
  el("selfpeptide", { en: "CMH I with a self peptide", fr: "CMH I avec un peptide du soi", ar: "جزيئة CMH I مع ببتيد الذات" }, { en: "The cell's own peptide: the TCR does not fit it, nothing happens (tolerance of the self).", fr: "Le peptide de la cellule elle-même : le TCR ne lui correspond pas, rien ne se passe (tolérance du soi).", ar: "ببتيد الخلية نفسها: لا يوافقه TCR فلا يحدث شيء (التسامح مع الذات)." }, "#ffd60a", M.SelfPeptideMini),
  // cooperation
  el("macrophage", { en: "Macrophage (antigen-presenting cell)", fr: "Macrophage (cellule présentatrice de l'antigène)", ar: "البلعمية الكبيرة (خلية عارضة لمولد الضد)" }, { en: "It engulfs the virus, digests it with its lysosomes and shows the viral peptides on its CMH II, to the T4 lymphocytes.", fr: "Il phagocyte le virus, le digère grâce à ses lysosomes et présente les peptides viraux sur son CMH II, aux lymphocytes T4.", ar: "تبتلع الفيروس وتهضمه بجسيماتها الحالة وتعرض الببتيدات الفيروسية على CMH II للمفاويات T4." }, "#ffc48a", M.MacrophageMini),
  el("cmh2", { en: "CMH class II", fr: "CMH de classe II", ar: "جزيئة CMH من الصنف II" }, { en: "Only on the antigen-presenting cells (macrophages, B lymphocytes): two chains, α and β; it shows peptides from what the cell has engulfed.", fr: "Seulement sur les cellules présentatrices de l'antigène (macrophages, lymphocytes B) : deux chaînes, α et β ; il présente des peptides de ce que la cellule a englobé.", ar: "فقط على الخلايا العارضة لمولد الضد (البلعميات الكبيرة، اللمفاويات B): سلسلتان α و β؛ يعرض ببتيدات مما ابتلعته الخلية." }, "#bf5af2", M.Cmh2Mini),
  el("peptidecmh2", { en: "Viral peptide on a CMH II", fr: "Peptide viral sur un CMH II", ar: "ببتيد فيروسي على CMH II" }, { en: "A piece of the digested virus held in the groove of a CMH II: what the T4 lymphocytes recognise.", fr: "Un morceau du virus digéré tenu dans le sillon d'un CMH II : ce que reconnaissent les lymphocytes T4.", ar: "قطعة من الفيروس المهضوم محمولة في أخدود CMH II: ما تتعرف عليه اللمفاويات T4." }, PEPTIDE_COLOR, M.PeptideCmh2Mini),
  el("lt4", { en: "T4 lymphocyte (LT4)", fr: "Lymphocyte T4 (LT4)", ar: "اللمفاوية T4" }, { en: "A T lymphocyte with CD4 molecules: its receptors recognise a foreign peptide held by a CMH II. Activated, it releases interleukins that activate the selected T8 and B lymphocytes: the helper T cell.", fr: "Un lymphocyte T portant des molécules CD4 : ses récepteurs reconnaissent un peptide étranger tenu par un CMH II. Activé, il libère des interleukines qui activent les lymphocytes T8 et B sélectionnés : le lymphocyte T auxiliaire.", ar: "لمفاوية T تحمل جزيئات CD4: تتعرف مستقبلاتها على ببتيد غريب يحمله CMH II. بعد تنشيطها تحرر أنترلوكينات تنشط اللمفاويات T8 و B المنتقاة: اللمفاوية T المساعدة." }, T4_GLOW, M.Lt4Mini),
  el("interleukin", { en: "Interleukins", fr: "Interleukines", ar: "الأنترلوكينات" }, { en: "Small proteins released by the activated T4 lymphocyte (interleukin 2 among them): they make the T4 itself and the selected T8 and B lymphocytes multiply and differentiate.", fr: "Petites protéines libérées par le lymphocyte T4 activé (dont l'interleukine 2) : elles font se multiplier et se différencier le T4 lui-même et les lymphocytes T8 et B sélectionnés.", ar: "بروتينات صغيرة تحررها اللمفاوية T4 المنشطة (منها الأنترلوكين 2): تجعل T4 نفسها واللمفاويات T8 و B المنتقاة تتكاثر وتتمايز." }, IL_COLOR, M.InterleukinMini),
  el("lb", { en: "B lymphocyte (selected)", fr: "Lymphocyte B (sélectionné)", ar: "اللمفاوية B (المنتقاة)" }, { en: "Its receptors (membrane antibodies) have bound the virus. Activated by the interleukins, it multiplies and becomes plasma cells.", fr: "Ses récepteurs (anticorps membranaires) ont fixé le virus. Activé par les interleukines, il se multiplie et devient des plasmocytes.", ar: "ارتبطت مستقبلاتها (أجسام مضادة غشائية) بالفيروس. بعد تنشيطها بالأنترلوكينات تتكاثر وتصبح خلايا بلازمية." }, "#9fd4ff", M.LbMini),
  el("bcr", { en: "B receptors (membrane antibodies)", fr: "Récepteurs B (anticorps membranaires)", ar: "مستقبلات B (أجسام مضادة غشائية)" }, { en: "Antibodies fixed in the B cell's membrane: the antigen that fits them selects the cell.", fr: "Des anticorps fixés dans la membrane du lymphocyte B : l'antigène qui leur correspond sélectionne la cellule.", ar: "أجسام مضادة مثبتة في غشاء اللمفاوية B: مولد الضد الموافق لها ينتقي الخلية." }, "#a97bff", M.BcrMini),
  el("cd4", { en: "CD4", fr: "CD4", ar: "CD4" }, { en: "A molecule of the T4 lymphocyte's membrane (four domains): it binds the CMH II (its β2 part), strengthening the contact.", fr: "Une molécule de la membrane du lymphocyte T4 (quatre domaines) : elle se lie au CMH II (sa partie β2) et renforce le contact.", ar: "جزيئة من غشاء اللمفاوية T4 (أربعة مجالات): ترتبط بـ CMH II (جزئه β2) فتقوي التماس." }, CD4_COLOR, M.Cd4Mini),
  el("lth", { en: "Helper T4 lymphocytes (LTh)", fr: "Lymphocytes T4 auxiliaires (LTh)", ar: "اللمفاويات T4 المساعدة (LTh)" }, { en: "The clone of the activated T4 lymphocyte: they release more interleukins, keeping the response going.", fr: "Le clone du lymphocyte T4 activé : ils libèrent encore des interleukines et entretiennent la réponse.", ar: "لمة اللمفاوية T4 المنشطة: تحرر المزيد من الأنترلوكينات فتديم الاستجابة." }, T4_GLOW, M.Lt4Mini),
  el("ltc", { en: "Cytotoxic T lymphocyte (LTc)", fr: "Lymphocyte T cytotoxique (LTc)", ar: "اللمفاوية T السامة (LTc)" }, { en: "A T8 lymphocyte of the clone, changed: bigger, full of granules of perforin. It destroys the infected cells that show the same viral peptide.", fr: "Un lymphocyte T8 du clone transformé : plus grand, rempli de granules de perforine. Il détruit les cellules infectées qui présentent le même peptide viral.", ar: "لمفاوية T8 من اللمة متحولة: أكبر ومملوءة بحبيبات البرفورين. تخرب الخلايا المصابة التي تعرض نفس الببتيد الفيروسي." }, LTC_COLOR, M.LtcMini),
  el("plasmacell", { en: "Plasma cell (plasmocyte)", fr: "Plasmocyte", ar: "الخلية البلازمية" }, { en: "A B lymphocyte of the clone, changed: larger, full of rough reticulum. It makes and releases antibodies against the virus.", fr: "Un lymphocyte B du clone transformé : plus grand, rempli de réticulum granuleux. Il fabrique et libère des anticorps contre le virus.", ar: "لمفاوية B من اللمة متحولة: أكبر ومملوءة بالشبكة الهيولية المحببة. تصنع وتطرح أجساما مضادة ضد الفيروس." }, PLASMA_GLOW, M.PlasmaCellMini),
  el("antibody", { en: "Antibody", fr: "Anticorps", ar: "الجسم المضاد" }, { en: "Released by the plasma cells: it binds the virus outside the cells.", fr: "Libéré par les plasmocytes : il se fixe sur le virus en dehors des cellules.", ar: "تطرحه الخلايا البلازمية: يرتبط بالفيروس خارج الخلايا." }, "#64d2ff", M.AntibodyMini),
  // killing
  el("perforin", { en: "Perforin (granules)", fr: "Perforine (granules)", ar: "البرفورين (حبيبات)" }, { en: "A protein stored in the LTc's granules. Released at the contact, its molecules insert into the infected cell's membrane and join into pores.", fr: "Une protéine stockée dans les granules du LTc. Libérées au contact, ses molécules s'insèrent dans la membrane de la cellule infectée et s'assemblent en pores.", ar: "بروتين مخزن في حبيبات اللمفاوية LTc. تتحرر جزيئاته عند التماس فتندمج في غشاء الخلية المصابة وتتجمع مشكلة ثقوبا." }, LTC_COLOR, M.PerforinMini),
  el("pore", { en: "Perforin pore", fr: "Pore de perforine", ar: "ثقب البرفورين" }, { en: "A ring of perforin molecules across the infected cell's membrane: a channel that lets water and ions in.", fr: "Un anneau de molécules de perforine à travers la membrane de la cellule infectée : un canal qui laisse entrer l'eau et les ions.", ar: "حلقة من جزيئات البرفورين عبر غشاء الخلية المصابة: قناة تسمح بدخول الماء والشوارد." }, LTC_COLOR, M.PoreMini),
  el("water", { en: "Water and ions", fr: "Eau et ions", ar: "الماء والشوارد" }, { en: "They enter through the pores: the cell swells and bursts (osmotic lysis).", fr: "Ils entrent par les pores : la cellule gonfle et éclate (lyse osmotique).", ar: "تدخل عبر الثقوب: تنتفخ الخلية وتنفجر (تحلل حلولي)." }, WATER_COLOR, M.WaterMini),
  // HIV
  el("hiv", { en: "HIV (AIDS virus)", fr: "VIH (virus du sida)", ar: "فيروس فقدان المناعة (VIH)" }, { en: "Human immunodeficiency virus, a retrovirus (its genes are RNA). It infects the cells with CD4, above all the T4 lymphocytes, and destroys them.", fr: "Virus de l'immunodéficience humaine, un rétrovirus (ses gènes sont de l'ARN). Il infecte les cellules portant le CD4, surtout les lymphocytes T4, et les détruit.", ar: "فيروس فقدان المناعة البشري، فيروس قهقري (مورثاته ARN). يصيب الخلايا الحاملة لـ CD4 وخاصة اللمفاويات T4 ويخربها." }, ENV_COLOR, M.HivMini),
  el("envelope", { en: "Envelope", fr: "Enveloppe", ar: "الغلاف" }, { en: "A piece of membrane taken from the cell the virus came out of.", fr: "Un morceau de membrane pris à la cellule dont le virus est sorti.", ar: "قطعة من غشاء الخلية التي خرج منها الفيروس." }, ENV_COLOR, M.HivMini),
  el("gp120", { en: "gp120 (on gp41)", fr: "gp120 (sur gp41)", ar: "البروتين gp120 (على gp41)" }, { en: "The spikes that fix on the T4 lymphocyte's CD4: how HIV enters it.", fr: "Les spicules qui se fixent sur le CD4 du lymphocyte T4 : ainsi le VIH y entre.", ar: "النتوءات التي تتثبت على CD4 للمفاوية T4: هكذا يدخلها الفيروس." }, GP_COLOR, SpikeMini),
  el("bilayer", { en: "Lipid bilayer", fr: "Bicouche lipidique", ar: "الطبقة الفوسفوليبيدية المضاعفة" }, { en: "The envelope's two layers of lipids.", fr: "Les deux couches de lipides de l'enveloppe.", ar: "طبقتا الدهون في الغلاف." }, LIPID_COLOR, LipidMini),
  el("matrix", { en: "Matrix (p17)", fr: "Matrice (p17)", ar: "المطرس (p17)" }, { en: "Proteins under the envelope.", fr: "Des protéines sous l'enveloppe.", ar: "بروتينات تحت الغلاف." }, MATRIX_COLOR, MatrixMini),
  el("capsid", { en: "Capsid (p24)", fr: "Capside (p24)", ar: "القفيصة (p24)" }, { en: "A cone of proteins round the genetic material.", fr: "Un cône de protéines autour du matériel génétique.", ar: "مخروط من البروتينات حول المادة الوراثية." }, CAPSID_COLOR, CapsidMini),
  el("rna", { en: "Viral RNA (two molecules)", fr: "ARN viral (deux molécules)", ar: "جزيئتا ARN الفيروسي" }, { en: "HIV's genetic material.", fr: "Le matériel génétique du VIH.", ar: "المادة الوراثية لفيروس فقدان المناعة." }, RNA_COLOR, RnaMini),
  el("rt", { en: "Reverse transcriptase", fr: "Transcriptase inverse", ar: "إنزيم النسخ العكسي" }, { en: "The enzyme that copies the RNA into DNA once inside the cell.", fr: "L'enzyme qui copie l'ARN en ADN une fois dans la cellule.", ar: "الإنزيم الذي ينسخ ARN إلى ADN داخل الخلية." }, RT_COLOR, RtMini),
  el("viraldna", { en: "Viral DNA (provirus)", fr: "ADN viral (provirus)", ar: "جزيء ADN الفيروسي (فيروس مدمج)" }, { en: "The copy of the viral RNA made by the reverse transcriptase. Joined to the cell's DNA, it stays there; the cell then makes new viruses from it.", fr: "La copie de l'ARN viral faite par la transcriptase inverse. Intégrée à l'ADN de la cellule, elle y reste ; la cellule en fabrique ensuite de nouveaux virus.", ar: "نسخة ARN الفيروسي التي يصنعها إنزيم النسخ العكسي. يندمج في ADN الخلية ويبقى فيه؛ ثم تصنع منه الخلية فيروسات جديدة." }, VIRAL_DNA, M.ViralDnaMini),
  el("celldna", { en: "DNA of the T4 lymphocyte", fr: "ADN du lymphocyte T4", ar: "جزيء ADN اللمفاوية T4" }, { en: "The cell's own genetic material, in its nucleus: the viral DNA is inserted into it.", fr: "Le matériel génétique propre de la cellule, dans son noyau : l'ADN viral s'y insère.", ar: "المادة الوراثية الخاصة بالخلية في نواتها: يندمج فيها ADN الفيروسي." }, CELL_DNA, M.CellDnaMini),
  // AIDS
  el("t4curve", { en: "T4 lymphocyte count", fr: "Nombre de lymphocytes T4", ar: "عدد اللمفاويات T4" }, { en: "About 1000 per mm³ in a healthy person. With HIV it dips, recovers a little, then falls over the years; below 200 per mm³ it is AIDS.", fr: "Environ 1000 par mm³ chez une personne saine. Avec le VIH il baisse, remonte un peu, puis chute au fil des années ; sous 200 par mm³, c'est le sida.", ar: "حوالي 1000 في mm³ عند الشخص السليم. مع الفيروس ينخفض ثم يرتفع قليلا ثم يتناقص عبر السنين؛ تحت 200 في mm³ إنها السيدا." }, T4_CURVE, M.T4CurveMini),
  el("viralload", { en: "Viral load", fr: "Charge virale", ar: "الحمولة الفيروسية" }, { en: "How much virus is in the blood: high in the first weeks, kept low for years by the immune response, then soaring at AIDS.", fr: "La quantité de virus dans le sang : élevée les premières semaines, maintenue basse des années par la réponse immunitaire, puis explosant au stade sida.", ar: "كمية الفيروس في الدم: مرتفعة في الأسابيع الأولى، تبقى منخفضة لسنوات بفضل الاستجابة المناعية، ثم ترتفع بشدة في مرحلة السيدا." }, VIRUS_CURVE, M.ViralLoadMini),
  el("hivantibodies", { en: "Anti-HIV antibodies", fr: "Anticorps anti-VIH", ar: "الأجسام المضادة لـ VIH" }, { en: "They appear a few weeks after infection: the person is seropositive (the AIDS test looks for them). They do not stop the virus inside the cells.", fr: "Ils apparaissent quelques semaines après l'infection : la personne est séropositive (le test du sida les recherche). Ils n'arrêtent pas le virus dans les cellules.", ar: "تظهر بعد أسابيع من الإصابة: يصبح الشخص إيجابي المصل (يبحث عنها اختبار السيدا). لا توقف الفيروس داخل الخلايا." }, AB_CURVE, M.AbCurveMini),
  el("opportunistic", { en: "Opportunistic diseases", fr: "Maladies opportunistes", ar: "الأمراض الانتهازية" }, { en: "Infections and cancers that a working immune system keeps away; with too few T4 they take hold and become deadly.", fr: "Des infections et des cancers qu'un système immunitaire efficace tient à distance ; avec trop peu de LT4 elles s'installent et deviennent mortelles.", ar: "أمراض معدية وسرطانات يبعدها جهاز مناعي فعال؛ مع قلة LT4 تستقر وتصبح قاتلة." }, "#ff9f8a", M.OpportunisticMini),
  el("cmh1", { en: "CMH class I", fr: "CMH de classe I", ar: "جزيئة CMH من الصنف I" }, { en: "On every cell with a nucleus: it shows peptides from inside the cell (the cell's own, or a virus's).", fr: "Sur toute cellule nucléée : il présente des peptides de l'intérieur de la cellule (les siens, ou ceux d'un virus).", ar: "على كل خلية ذات نواة: يعرض ببتيدات من داخل الخلية (ببتيداتها أو ببتيدات فيروس)." }, "#ff9f0a", M.PeptideCmhMini),
];

export const cellular: Lesson = {
  id: "cellular",
  title: { en: "The cell-mediated response", fr: "La réponse à médiation cellulaire", ar: "الاستجابة المناعية ذات الوساطة الخلوية" },
  program: { en: "3AS · Unit 4 · 3", fr: "3AS · Unité 4 · 3", ar: "3 ثانوي · الوحدة 4 · 3" },
  duration: DURATION,
  phases: PHASES,
  root: "bench",
  levels: {
    bench: {
      id: "bench",
      name: { en: "Lymphocyte transfer", fr: "Transfert de lymphocytes", ar: "نقل اللمفاويات" },
      unit: 0.01,
      camera: { position: [-3.4, 16.2, 37.5], target: [-3.4, 3.4, -1.2], min: 6, max: 90 },
      anchors: {},
      Scene: BenchScene,
    },
    infection: {
      id: "infection",
      name: { en: "An infected cell", fr: "Une cellule infectée", ar: "خلية مصابة" },
      parent: "bench",
      unit: 1e-6,
      camera: { position: [0, 1.5, 66], target: [1, -1.5, 0], min: 15, max: 160 },
      anchors: {},
      Scene: InfectionScene,
    },
    synapse: {
      id: "synapse",
      name: { en: "Double recognition", fr: "Double reconnaissance", ar: "التعرف المزدوج" },
      parent: "infection",
      unit: 0,
      camera: { position: [0, 1, 54], target: [-1, -1.2, 0], min: 10, max: 120 },
      anchors: {},
      Scene: SynapseScene,
    },
    presentation: {
      id: "presentation",
      name: { en: "Antigen presentation", fr: "Présentation de l'antigène", ar: "عرض مولد الضد" },
      parent: "bench",
      unit: 1e-6,
      camera: { position: [0, 1.5, 66], target: [MACRO_AT[0] + 10, -1.5, 0], min: 15, max: 160 },
      anchors: {},
      Scene: PresentationScene,
    },
    synapse4: {
      id: "synapse4",
      name: { en: "Double recognition (T4)", fr: "Double reconnaissance (T4)", ar: "التعرف المزدوج (T4)" },
      parent: "presentation",
      unit: 0,
      camera: { position: [0, 1, 54], target: [-1, -1.2, 0], min: 10, max: 120 },
      anchors: {},
      Scene: Synapse4Scene,
    },
    clones: {
      id: "clones",
      name: { en: "Clones", fr: "Clones", ar: "اللمات" },
      parent: "presentation",
      unit: 1e-6,
      camera: { position: [0, 0, 64], target: [0, -1, 0], min: 15, max: 160 },
      anchors: {},
      Scene: ClonesScene,
    },
    killing: {
      id: "killing",
      name: { en: "The LTc at work", fr: "Le LTc en action", ar: "اللمفاوية LTc في العمل" },
      parent: "bench",
      unit: 1e-6,
      camera: { position: [0, 1, 64], target: [TARGET[0] + 9, -1.5, 0], min: 15, max: 160 },
      anchors: {},
      Scene: KillScene,
    },
    pore: {
      id: "pore",
      name: { en: "Perforin", fr: "Perforine", ar: "البرفورين" },
      parent: "killing",
      unit: 0,
      camera: { position: [0, -0.2, 50], target: [-1, -1.0, 0], min: 10, max: 120 },
      anchors: {},
      Scene: PoreScene,
    },
    wells: {
      id: "wells",
      name: { en: "Specificity test", fr: "Test de spécificité", ar: "اختبار النوعية" },
      parent: "killing",
      unit: 1e-6,
      // a little to the right of the scene: the results window opens on the left
      camera: { position: [-7, 2, 70], target: [-7, -0.5, 0], min: 15, max: 160 },
      anchors: {},
      Scene: WellsScene,
    },
    hiv: {
      id: "hiv",
      name: { en: "HIV, layer by layer", fr: "Le VIH, couche par couche", ar: "فيروس فقدان المناعة، طبقة بطبقة" },
      parent: "bench",
      unit: 1e-9,
      camera: { position: [0, 8, 470], target: [0, -4, 0], min: 60, max: 560 },
      anchors: {},
      Scene: HivStructureScene,
    },
    cycle: {
      id: "cycle",
      name: { en: "HIV in a T4 lymphocyte", fr: "Le VIH dans un lymphocyte T4", ar: "الفيروس داخل لمفاوية T4" },
      parent: "hiv",
      unit: 0,
      camera: { position: [0, -1, 76], target: [0, -2.4, 0], min: 12, max: 160 },
      anchors: {},
      Scene: CycleScene,
    },
    aids: {
      id: "aids",
      name: { en: "From infection to AIDS", fr: "De l'infection au sida", ar: "من الإصابة إلى السيدا" },
      parent: "bench",
      unit: 0,
      // to the right of the graph: the table opens on the left
      camera: { position: [-8.5, -1.2, 70], target: [-8.5, -1.2, 0], min: 15, max: 140 },
      anchors: {},
      Scene: AidsScene,
    },
    collapse: {
      id: "collapse",
      name: { en: "Immunity collapses", fr: "L'immunité s'effondre", ar: "انهيار المناعة" },
      parent: "aids",
      unit: 1e-6,
      camera: { position: [0, 0, 56], target: [1, -1, 0], min: 15, max: 140 },
      anchors: {},
      Scene: CollapseScene,
    },
  },
  elements: Object.fromEntries(els.map((e) => [e.id, e])),
  phaseLevel: PHASE_LEVEL,
  panels: [{ id: "transfer", name: TRANSFER_TITLE, icon: "chart", levels: ["bench"], Panel: TransferPanel, from: span("transfer").start, table: transferOut },
    { id: "specificity", name: SPECIFICITY_TITLE, icon: "chart", levels: ["wells"], Panel: SpecificityPanel, from: span("specificity").start, table: specificityOut },
    { id: "aids", name: AIDS_TITLE, icon: "chart", levels: ["aids"], Panel: AidsPanel, from: span("aids").start, table: aidsOut },
  ],
  experiments: [
    { id: "transfer", name: { en: "Lymphocyte transfer", fr: "Transfert de lymphocytes", ar: "نقل اللمفاويات" }, phase: "transfer", level: "bench" },
    { id: "specificity", name: SPECIFICITY_TITLE, phase: "specificity", level: "wells" },
  ],
};
