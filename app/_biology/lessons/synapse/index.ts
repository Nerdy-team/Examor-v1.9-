// Lesson: the synapse and integration (3AS sciences expérimentales, domain I, unit «دور البروتينات في الاتصال العصبي», lesson 2).
// Words follow the program: المشبك، الزر المشبكي، العصبون الحركي، الجسم الخلوي، الزوائد الشجيرية، المخروط المحوري، الإدماج العصبي.

import type { ElementDef, Lesson, Tx } from "../../core/lesson";
import { NERVE_ELEMENTS } from "../nerve";
import { BODY_Q, PLATE_Q } from "../nerve/leg";
import * as M from "./minis";
import { EXC_ANCHOR, EXC_COLOR, INH_ANCHOR, INH_COLOR, MotoneuronScene, NUCLEUS_COLOR, SOMA_COLOR } from "./motoneuron";
import { ACH_COLOR, ACHR_COLOR, ANTIBODY_COLOR, CURARE_COLOR, ESERINE_COLOR, PIPETTE_COLOR, CA_COLOR, CACH_COLOR, ENZYME_COLOR, GABA_COLOR, MYOFIBRIL_COLOR, GABAR_COLOR, MITO_COLOR, NT_COLOR, RECEPTOR_COLOR, REUPTAKE_COLOR, SynapseScene, VESICLE_COLOR } from "./synapseScene";
import { SYN_TITLE, SynPanel, synOut } from "./synPanel";
import { InhSynapseScene } from "./inhScene";
import { NmjScene } from "./nmjScene";
import { NMJ_TITLE, NmjPanel, nmjOut } from "./nmjPanel";
import { EXPT_TITLE, ExptPanel, exptOut } from "./exptPanel";
import { SumScene } from "./sumScene";
import { SUM_TITLE, SumPanel, sumOut } from "./sumPanel";
import { INH_TITLE, InhPanel, inhOut } from "./inhPanel";
import { CL_COLOR } from "../nerve/membrane";
import { RecallScene } from "./recall";
import { DURATION, EXPTS, PHASE_LEVEL, PHASES, span } from "./timing";

const el = (id: string, name: Tx, def: Tx, color: string, Mini: ElementDef["Mini"], extra: Partial<ElementDef> = {}): ElementDef => ({ id, name, def, color, Mini, ...extra });

/** the parts of the reflex shown again in the recall (from the first lesson) */
const REFLEX = ["leg", "bone", "hammer", "tendon", "quadriceps", "hamstring", "spindle", "sensory", "ganglion", "dorsalroot", "ventralroot", "nerve", "cord", "greymatter", "motorq", "interneuron", "motorh", "endplate"];

const els: ElementDef[] = [
  ...REFLEX.map((id) => (id === "motorq" ? { ...NERVE_ELEMENTS[id], deeper: "motoneuron" } : id === "endplate" ? { ...NERVE_ELEMENTS[id], deeper: "junction" } : NERVE_ELEMENTS[id])),
  // the motor neuron
  el("cellbody", { en: "Cell body", fr: "Corps cellulaire", ar: "الجسم الخلوي" }, { en: "The widest part of the neuron, with its nucleus. Here, in the grey matter's ventral horn, it receives the synapses of other neurons.", fr: "La partie la plus large du neurone, avec son noyau. Ici, dans la corne ventrale de la substance grise, il reçoit les synapses d'autres neurones.", ar: "أعرض جزء في العصبون ويحوي النواة. هنا، في القرن البطني للمادة الرمادية، يستقبل مشابك عصبونات أخرى." }, SOMA_COLOR, M.CellBodyMini),
  el("nucleusn", { en: "Nucleus", fr: "Noyau", ar: "النواة" }, { en: "In the cell body, with a big nucleolus: the neuron makes many proteins (channels, enzymes…).", fr: "Dans le corps cellulaire, avec un gros nucléole : le neurone fabrique beaucoup de protéines (canaux, enzymes…).", ar: "في الجسم الخلوي، بنوية كبيرة: يركب العصبون الكثير من البروتينات (قنوات، إنزيمات…)." }, NUCLEUS_COLOR, M.NucleusNMini),
  el("dendrite", { en: "Dendrites", fr: "Dendrites", ar: "الزوائد الشجيرية" }, { en: "Short branched extensions of the cell body: most of the synapses the neuron receives are on them and on the cell body.", fr: "Prolongements courts et ramifiés du corps cellulaire : la plupart des synapses que reçoit le neurone sont sur eux et sur le corps cellulaire.", ar: "امتدادات قصيرة متفرعة للجسم الخلوي: عليها وعلى الجسم الخلوي تقع معظم المشابك التي يستقبلها العصبون." }, SOMA_COLOR, M.DendriteMini),
  el("hillock", { en: "Axon hillock (initial segment)", fr: "Cône d'émergence (segment initial)", ar: "المخروط المحوري (القطعة الابتدائية)" }, { en: "Where the axon leaves the cell body. Rich in voltage-gated Na⁺ channels: it is here that action potentials are born, when the potential reaches the threshold.", fr: "Là où l'axone quitte le corps cellulaire. Riche en canaux Na⁺ voltage-dépendants : c'est là que naissent les potentiels d'action, quand le potentiel atteint le seuil.", ar: "حيث يغادر المحور الجسم الخلوي. غني بقنوات ⁦Na⁺⁩ المرتبطة بالفولطية: هنا ينشأ كمون العمل عندما يبلغ الكمون العتبة." }, SOMA_COLOR, M.HillockMini),
  el("motoraxon", { en: "Axon of the motor neuron", fr: "Axone du motoneurone", ar: "محور العصبون الحركي" }, { en: "A long myelinated fibre: it leaves the cord by the ventral root and carries the action potentials to the quadriceps.", fr: "Une longue fibre myélinisée : elle sort de la moelle par la racine ventrale et conduit les potentiels d'action au quadriceps.", ar: "ليف طويل مغمد بالنخاعين: يخرج من النخاع عبر الجذر البطني وينقل كمونات العمل إلى رباعية الرؤوس." }, SOMA_COLOR, M.MotorAxonMini),
  NERVE_ELEMENTS.myelin,
  // the buttons
  el("button", { en: "Synaptic button", fr: "Bouton synaptique", ar: "الزر المشبكي" }, { en: "The swollen end of an axon branch of another neuron, very close to the motor neuron's membrane: together they make a synapse. A motor neuron receives thousands.", fr: "L'extrémité renflée d'une ramification de l'axone d'un autre neurone, tout près de la membrane du motoneurone : ensemble ils forment une synapse. Un motoneurone en reçoit des milliers.", ar: "النهاية المنتفخة لتفرع محوري لعصبون آخر، قريبة جدا من غشاء العصبون الحركي: يشكلان معا مشبكا. يستقبل العصبون الحركي الآلاف منها." }, EXC_COLOR, M.ButtonMini),
  el("excitatory", { en: "Excitatory synapse", fr: "Synapse excitatrice", ar: "مشبك منبه" }, { en: "Its button belongs to an exciting neuron (here the spindles' sensory neurons): it brings the motor neuron closer to firing.", fr: "Son bouton appartient à un neurone excitateur (ici les neurones sensitifs des fuseaux) : il rapproche le motoneurone de l'émission d'un influx.", ar: "زره تابع لعصبون منبه (هنا العصبونات الحسية للمغازل): يقرب العصبون الحركي من إصدار سيالة." }, EXC_COLOR, M.ExcitatoryMini, { deeper: "synapse" }),
  el("inhibitory", { en: "Inhibitory synapse", fr: "Synapse inhibitrice", ar: "مشبك مثبط" }, { en: "Its button belongs to an inhibitory interneuron: it holds the motor neuron back from firing.", fr: "Son bouton appartient à un interneurone inhibiteur : il empêche le motoneurone d'émettre un influx.", ar: "زره تابع لعصبون جامع مثبط: يمنع العصبون الحركي من إصدار سيالة." }, INH_COLOR, M.InhibitoryMini, { deeper: "inhsynapse" }),
  // the excitatory synapse up close
  el("presyn", { en: "Presynaptic membrane", fr: "Membrane présynaptique", ar: "الغشاء قبل المشبكي" }, { en: "The button's membrane facing the cleft. It holds voltage-gated Ca²⁺ channels; the vesicles fuse with it.", fr: "La membrane du bouton face à la fente. Elle porte des canaux Ca²⁺ voltage-dépendants ; les vésicules fusionnent avec elle.", ar: "غشاء الزر المقابل للشق. يحمل قنوات ⁦Ca²⁺⁩ المرتبطة بالفولطية؛ تندمج معه الحويصلات." }, "#d8f0ff", M.PresynMini),
  el("cleft", { en: "Synaptic cleft", fr: "Fente synaptique", ar: "الشق المشبكي" }, { en: "The narrow gap between the two neurons (about 20 nm). The message crosses it as a chemical: the neurotransmitter.", fr: "L'étroit espace entre les deux neurones (environ 20 nm). Le message le traverse sous forme chimique : le neurotransmetteur.", ar: "فراغ ضيق بين العصبونين (حوالي 20 nm). تعبره الرسالة في شكل كيميائي: المبلغ العصبي." }, "#8e8e93", M.CleftMini, { size: { en: "≈ 20 nm across", fr: "≈ 20 nm de large", ar: "عرضه ≈ 20 nm" } }),
  el("postsyn", { en: "Postsynaptic membrane", fr: "Membrane postsynaptique", ar: "الغشاء بعد المشبكي" }, { en: "The motor neuron's membrane under the button, rich in receptor-channels for the neurotransmitter.", fr: "La membrane du motoneurone sous le bouton, riche en récepteurs-canaux du neurotransmetteur.", ar: "غشاء العصبون الحركي تحت الزر، غني بالقنوات المستقبلة للمبلغ العصبي." }, "#c8f5d0", M.PostsynMini),
  el("vesicle", { en: "Synaptic vesicle", fr: "Vésicule synaptique", ar: "الحويصل المشبكي" }, { en: "A small sac of membrane in the button, filled with neurotransmitter molecules.", fr: "Un petit sac membranaire du bouton, rempli de molécules de neurotransmetteur.", ar: "كيس غشائي صغير في الزر مملوء بجزيئات المبلغ العصبي." }, VESICLE_COLOR, M.VesicleMini),
  el("neurotransmitter", { en: "Neurotransmitter", fr: "Neurotransmetteur", ar: "المبلغ العصبي" }, { en: "The chemical messenger made in the button and stored in vesicles. At this synapse it excites (glutamate); at the neuromuscular junction it is acetylcholine.", fr: "Le messager chimique fabriqué dans le bouton et stocké dans les vésicules. À cette synapse il est excitateur (glutamate) ; à la jonction neuromusculaire c'est l'acétylcholine.", ar: "الرسول الكيميائي الذي يصنع في الزر ويخزن في الحويصلات. في هذا المشبك هو منبه (الغلوتامات)؛ وفي الموصل العصبي العضلي هو الأستيل كولين." }, NT_COLOR, M.NeurotransmitterMini),
  el("mitochondrion", { en: "Mitochondrion", fr: "Mitochondrie", ar: "الميتوكوندري" }, { en: "Many in the button: they give the ATP needed to make the neurotransmitter and to refill the vesicles.", fr: "Nombreuses dans le bouton : elles fournissent l'ATP nécessaire à la synthèse du neurotransmetteur et au remplissage des vésicules.", ar: "كثيرة في الزر: تمنح ATP اللازم لتركيب المبلغ العصبي وملء الحويصلات." }, MITO_COLOR, M.MitochondrionMini),
  el("cachannel", { en: "Voltage-gated Ca²⁺ channel", fr: "Canal Ca²⁺ voltage-dépendant", ar: "قناة ⁦Ca²⁺⁩ المرتبطة بالفولطية" }, { en: "In the presynaptic membrane: closed at rest, opened by the action potential's depolarisation. Ca²⁺ then enters the button.", fr: "Dans la membrane présynaptique : fermé au repos, ouvert par la dépolarisation du potentiel d'action. Ca²⁺ entre alors dans le bouton.", ar: "في الغشاء قبل المشبكي: مغلقة في الراحة، يفتحها زوال الاستقطاب الناتج عن كمون العمل. عندئذ يدخل ⁦Ca²⁺⁩ إلى الزر." }, CACH_COLOR, M.CaChannelMini),
  el("ca", { en: "Calcium ion (Ca²⁺)", fr: "Ion calcium (Ca²⁺)", ar: "شاردة الكالسيوم (⁦Ca²⁺⁩)" }, { en: "Far more concentrated outside the cells. Entering the button, it triggers the vesicles' fusion: no Ca²⁺ outside, no transmission.", fr: "Bien plus concentré hors des cellules. En entrant dans le bouton, il déclenche la fusion des vésicules : sans Ca²⁺ dehors, pas de transmission.", ar: "أكثر تركيزا بكثير خارج الخلايا. دخوله إلى الزر يؤدي إلى اندماج الحويصلات: بدون ⁦Ca²⁺⁩ في الخارج لا يحدث نقل." }, CA_COLOR, M.CaMini),
  el("exocytosis", { en: "Exocytosis", fr: "Exocytose", ar: "الإطراح الخلوي" }, { en: "A vesicle's membrane fuses with the presynaptic membrane and opens: its neurotransmitter is poured into the cleft.", fr: "La membrane d'une vésicule fusionne avec la membrane présynaptique et s'ouvre : son neurotransmetteur est déversé dans la fente.", ar: "يندمج غشاء الحويصل مع الغشاء قبل المشبكي وينفتح: يطرح محتواه من المبلغ العصبي في الشق." }, VESICLE_COLOR, M.ExocytosisMini),
  el("receptor", { en: "Receptor-channel", fr: "Récepteur-canal", ar: "القناة المستقبلة" }, { en: "A protein of the postsynaptic membrane: a channel that opens only when the neurotransmitter binds to its sites (a chemically gated channel). Here it lets Na⁺ in.", fr: "Une protéine de la membrane postsynaptique : un canal qui ne s'ouvre que lorsque le neurotransmetteur se fixe sur ses sites (canal chimiodépendant). Ici il laisse entrer Na⁺.", ar: "بروتين في الغشاء بعد المشبكي: قناة لا تنفتح إلا عند تثبت المبلغ العصبي على مواقعها (قناة مرتبطة بالكيمياء). هنا تسمح بدخول ⁦Na⁺⁩." }, RECEPTOR_COLOR, M.ReceptorMini),
  NERVE_ELEMENTS.na,
  el("epsp", { en: "EPSP (excitatory postsynaptic potential)", fr: "PPSE (potentiel postsynaptique excitateur)", ar: "الكمون بعد المشبكي التنبيهي (PPSE)" }, { en: "A small, local depolarisation of the postsynaptic membrane, after a short synaptic delay. Its size depends on the amount of neurotransmitter; alone it is too small to reach the threshold.", fr: "Une petite dépolarisation locale de la membrane postsynaptique, après un court délai synaptique. Son amplitude dépend de la quantité de neurotransmetteur ; seul, il n'atteint pas le seuil.", ar: "زوال استقطاب صغير وموضعي للغشاء بعد المشبكي بعد تأخر مشبكي قصير. سعته تتعلق بكمية المبلغ العصبي؛ وحده لا يبلغ العتبة." }, SOMA_COLOR, M.EpspMini),
  el("enzyme", { en: "Degrading enzyme", fr: "Enzyme de dégradation", ar: "إنزيم التفكيك" }, { en: "In the cleft: it breaks the neurotransmitter down, so its action stops (for acetylcholine: acetylcholinesterase).", fr: "Dans la fente : elle dégrade le neurotransmetteur, ce qui arrête son action (pour l'acétylcholine : l'acétylcholinestérase).", ar: "في الشق: يفكك المبلغ العصبي فيتوقف تأثيره (بالنسبة للأستيل كولين: إنزيم الأستيل كولين أستراز)." }, ENZYME_COLOR, M.EnzymeMini),
  // the inhibitory synapse
  el("gaba", { en: "GABA (an inhibitory neurotransmitter)", fr: "GABA (neurotransmetteur inhibiteur)", ar: "الغابا (مبلغ عصبي مثبط)" }, { en: "Gamma-aminobutyric acid: the interneuron's neurotransmitter, released by exocytosis like any other.", fr: "L'acide gamma-aminobutyrique : le neurotransmetteur de l'interneurone, libéré par exocytose comme les autres.", ar: "حمض غاما أمينو بوتيريك: المبلغ العصبي للعصبون الجامع، يتحرر بالإطراح الخلوي كغيره." }, GABA_COLOR, M.GabaMini),
  el("gabareceptor", { en: "GABA receptor-channel (Cl⁻)", fr: "Récepteur-canal du GABA (Cl⁻)", ar: "القناة المستقبلة لـ GABA ⁦(Cl⁻)⁩" }, { en: "Opened by GABA, it lets Cl⁻ in (more concentrated outside): the inside gets more negative.", fr: "Ouvert par le GABA, il laisse entrer Cl⁻ (plus concentré à l'extérieur) : l'intérieur devient plus négatif.", ar: "يفتحها GABA فتسمح بدخول ⁦Cl⁻⁩ (الأكثر تركيزا في الخارج): يصبح الداخل أكثر سلبية." }, GABAR_COLOR, M.GabaReceptorMini),
  NERVE_ELEMENTS.cl,
  el("ipsp", { en: "IPSP (inhibitory postsynaptic potential)", fr: "PPSI (potentiel postsynaptique inhibiteur)", ar: "الكمون بعد المشبكي التثبيطي (PPSI)" }, { en: "A small, local hyperpolarisation of the postsynaptic membrane (−70 → about −75 mV): the motor neuron gets further from its threshold.", fr: "Une petite hyperpolarisation locale de la membrane postsynaptique (−70 → environ −75 mV) : le motoneurone s'éloigne de son seuil.", ar: "فرط استقطاب صغير وموضعي للغشاء بعد المشبكي (من ⁦−70⁩ إلى حوالي ⁦−75 mV⁩): يبتعد العصبون الحركي عن عتبته." }, CL_COLOR, M.IpspMini),
  // the neuromuscular junction
  el("ach", { en: "Acetylcholine (ACh)", fr: "Acétylcholine (ACh)", ar: "الأستيل كولين ⁦(ACh)⁩" }, { en: "The motor neurons' neurotransmitter, made in the terminal from choline and acetyl-CoA and stored in vesicles.", fr: "Le neurotransmetteur des motoneurones, fabriqué dans la terminaison à partir de choline et d'acétyl-CoA, stocké dans les vésicules.", ar: "المبلغ العصبي للعصبونات الحركية، يركب في النهاية انطلاقا من الكولين والأستيل مرافق الإنزيم A ويخزن في الحويصلات." }, ACH_COLOR, M.AchMini),
  el("achreceptor", { en: "ACh receptor-channel", fr: "Récepteur-canal à ACh", ar: "القناة المستقبلة للأستيل كولين" }, { en: "In the muscle fibre's membrane under the terminal: two ACh molecules open it and Na⁺ enters. Curare blocks it.", fr: "Dans la membrane de la fibre musculaire sous la terminaison : deux molécules d'ACh l'ouvrent et Na⁺ entre. Le curare le bloque.", ar: "في غشاء الليف العضلي تحت النهاية: تفتحها جزيئتان من ⁦ACh⁩ فيدخل ⁦Na⁺⁩. يثبطها الكورار." }, ACHR_COLOR, M.AchReceptorMini),
  el("ache", { en: "Acetylcholinesterase (AChE)", fr: "Acétylcholinestérase (AChE)", ar: "إنزيم الأستيل كولين أستراز" }, { en: "An enzyme in the cleft: it splits acetylcholine into choline and acetate within a millisecond, so each impulse gives one short answer. Eserine blocks it.", fr: "Une enzyme de la fente : elle hydrolyse l'acétylcholine en choline et acétate en une milliseconde, si bien que chaque influx donne une réponse brève. L'ésérine la bloque.", ar: "إنزيم في الشق: يحلل الأستيل كولين إلى كولين وأسيتات في جزء من الألف من الثانية، فتعطي كل سيالة استجابة قصيرة. يثبطه الإيزيرين." }, ENZYME_COLOR, M.AcheMini),
  el("cholineup", { en: "Choline transporter", fr: "Transporteur de la choline", ar: "ناقل الكولين" }, { en: "In the terminal's membrane: it takes the choline back in, to make new acetylcholine.", fr: "Dans la membrane de la terminaison : il fait rentrer la choline, pour refaire de l'acétylcholine.", ar: "في غشاء النهاية: يعيد إدخال الكولين لتركيب أستيل كولين جديد." }, REUPTAKE_COLOR, M.CholineUpMini),
  el("choline", { en: "Choline", fr: "Choline", ar: "الكولين" }, { en: "One of the two pieces of acetylcholine split by the enzyme (with acetate); it is used again.", fr: "L'un des deux morceaux de l'acétylcholine hydrolysée (avec l'acétate) ; il est réutilisé.", ar: "أحد جزأي الأستيل كولين المحلل (مع الأسيتات)؛ يعاد استعماله." }, ACH_COLOR, M.CholineMini),
  el("sarcolemma", { en: "Sarcolemma (muscle fibre membrane)", fr: "Sarcolemme (membrane de la fibre musculaire)", ar: "الغشاء الهيولي للليف العضلي" }, { en: "Excitable like a neuron's: under the end plate it holds the ACh receptor-channels; elsewhere voltage-gated channels carry the muscle action potential.", fr: "Excitable comme celle d'un neurone : sous la plaque elle porte les récepteurs-canaux à ACh ; ailleurs des canaux voltage-dépendants propagent le potentiel d'action musculaire.", ar: "قابل للتنبيه مثل غشاء العصبون: تحت اللوحة يحمل القنوات المستقبلة لـ ⁦ACh⁩، وفي باقي الليف تنقل قنوات مرتبطة بالفولطية كمون العمل العضلي." }, "#ffd1dc", M.SarcolemmaMini),
  el("myofibril", { en: "Myofibrils", fr: "Myofibrilles", ar: "اللييفات العضلية" }, { en: "The fibre's contractile threads, striped by their sarcomeres (dark A bands, light I bands): the sarcomeres shorten when the fibre contracts.", fr: "Les filaments contractiles de la fibre, striés par leurs sarcomères (bandes sombres A, claires I) : les sarcomères raccourcissent quand la fibre se contracte.", ar: "خيوط الليف القابلة للتقلص، مخططة بقسيماتها العضلية (أشرطة قاتمة A وفاتحة I): تقصر القسيمات عند تقلص الليف." }, MYOFIBRIL_COLOR, M.MyofibrilMini),
  el("epp", { en: "End-plate potential", fr: "Potentiel de plaque motrice", ar: "كمون اللوحة المحركة" }, { en: "The depolarisation under the end plate: much bigger than an EPSP, it always reaches the fibre's threshold.", fr: "La dépolarisation sous la plaque : bien plus grande qu'un PPSE, elle atteint toujours le seuil de la fibre.", ar: "زوال الاستقطاب تحت اللوحة: أكبر بكثير من الكمون بعد المشبكي التنبيهي، يبلغ دائما عتبة الليف." }, MYOFIBRIL_COLOR, M.EppMini),
  el("muscleap", { en: "Muscle action potential", fr: "Potentiel d'action musculaire", ar: "كمون العمل العضلي" }, { en: "Born at the end plate, it runs both ways along the fibre and makes it contract.", fr: "Né à la plaque motrice, il parcourt la fibre dans les deux sens et provoque sa contraction.", ar: "ينشأ عند اللوحة المحركة وينتشر في الاتجاهين على طول الليف فيؤدي إلى تقلصه." }, "#ffd0a0", M.MuscleApMini),
  // integration
  { ...NERVE_ELEMENTS.stimulator },
  { ...NERVE_ELEMENTS.recelectrode },
  { ...NERVE_ELEMENTS.actionpotential },
  el("efibre", { en: "Excitatory fibre (E1, E2)", fr: "Fibre excitatrice (E1, E2)", ar: "ليف منبه ⁦(E1، E2)⁩" }, { en: "A sensory neuron's axon ending on the motor neuron with an excitatory synapse: each impulse gives an EPSP.", fr: "L'axone d'un neurone sensitif qui se termine sur le motoneurone par une synapse excitatrice : chaque influx donne un PPSE.", ar: "محور عصبون حسي ينتهي على العصبون الحركي بمشبك منبه: تعطي كل سيالة كمونا بعد مشبكي تنبيهي." }, EXC_COLOR, M.ExcitatoryMini),
  el("ifibre", { en: "Inhibitory fibre (I)", fr: "Fibre inhibitrice (I)", ar: "ليف مثبط ⁦(I)⁩" }, { en: "An interneuron's axon ending on the cell body with an inhibitory synapse: each impulse gives an IPSP.", fr: "L'axone d'un interneurone qui se termine sur le corps cellulaire par une synapse inhibitrice : chaque influx donne un PPSI.", ar: "محور عصبون جامع ينتهي على الجسم الخلوي بمشبك مثبط: تعطي كل سيالة كمونا بعد مشبكي تثبيطي." }, INH_COLOR, M.InhibitoryMini),
  el("temporal", { en: "Temporal summation", fr: "Sommation temporelle", ar: "التجميع الزمني" }, { en: "Impulses following one another quickly on the same fibre: each postsynaptic potential starts before the one before has faded, so they add up.", fr: "Des influx qui se suivent de près sur une même fibre : chaque potentiel postsynaptique commence avant que le précédent ne s'efface, ils s'additionnent.", ar: "سيالات متتالية بسرعة على الليف نفسه: يبدأ كل كمون بعد مشبكي قبل زوال سابقه فتتجمع." }, EXC_COLOR, M.TemporalMini),
  el("spatial", { en: "Spatial summation", fr: "Sommation spatiale", ar: "التجميع الفضائي" }, { en: "Impulses arriving at the same time through different synapses: their postsynaptic potentials add up on the cell body.", fr: "Des influx qui arrivent en même temps par des synapses différentes : leurs potentiels postsynaptiques s'additionnent sur le corps cellulaire.", ar: "سيالات تصل في الوقت نفسه عبر مشابك مختلفة: تتجمع كموناتها بعد المشبكية على الجسم الخلوي." }, EXC_COLOR, M.SpatialMini),
  el("integration", { en: "Neural integration", fr: "Intégration nerveuse", ar: "الإدماج العصبي" }, { en: "The motor neuron adds up all its EPSPs and IPSPs at every moment; at the axon hillock, if the sum reaches the threshold, it sends action potentials — otherwise nothing.", fr: "Le motoneurone additionne à chaque instant tous ses PPSE et PPSI ; au cône d'émergence, si la somme atteint le seuil, il émet des potentiels d'action — sinon rien.", ar: "يجمع العصبون الحركي في كل لحظة كل كموناته بعد المشبكية التنبيهية والتثبيطية؛ عند المخروط المحوري إذا بلغ المجموع العتبة يرسل كمونات عمل وإلا فلا شيء." }, SOMA_COLOR, M.HillockMini),
  // the experiments
  el("micropipette", { en: "Micropipette", fr: "Micropipette", ar: "ماصة دقيقة" }, { en: "A glass tube drawn out to a very fine tip: it injects a substance right into the synaptic cleft.", fr: "Un tube de verre étiré en une pointe très fine : il injecte une substance directement dans la fente synaptique.", ar: "أنبوب زجاجي ممدود إلى طرف دقيق جدا: يحقن مادة مباشرة في الشق المشبكي." }, PIPETTE_COLOR, M.MicropipetteMini),
  el("antibody", { en: "Fluorescent antibody", fr: "Anticorps fluorescent", ar: "جسم مضاد مفلور" }, { en: "A Y-shaped protein that binds only its own antigen — here the ACh receptor; the fluorescent dye it carries shows where the receptors are.", fr: "Une protéine en Y qui se fixe seulement sur son antigène — ici le récepteur à ACh ; le colorant fluorescent qu'elle porte montre où sont les récepteurs.", ar: "بروتين على شكل حرف Y يتثبت فقط على مستضده — هنا مستقبل ⁦ACh⁩؛ تظهر المادة المفلورة التي يحملها مكان المستقبلات." }, ANTIBODY_COLOR, M.AntibodyMini),
  el("curare", { en: "Curare", fr: "Curare", ar: "الكورار" }, { en: "An arrow poison from South America: it binds the ACh receptors without opening them, so ACh can no longer act — the muscles are paralysed.", fr: "Un poison de flèches d'Amérique du Sud : il se fixe sur les récepteurs à ACh sans les ouvrir, l'ACh ne peut plus agir — les muscles sont paralysés.", ar: "سم سهام من أمريكا الجنوبية: يتثبت على مستقبلات ⁦ACh⁩ دون أن يفتحها فلا يستطيع ⁦ACh⁩ التأثير — تشل العضلات." }, CURARE_COLOR, M.CurareMini),
  el("eserine", { en: "Eserine", fr: "Ésérine", ar: "الإيزيرين" }, { en: "A substance that blocks acetylcholinesterase: ACh is no longer broken down and keeps acting — the muscle stays contracted.", fr: "Une substance qui bloque l'acétylcholinestérase : l'ACh n'est plus dégradée et continue d'agir — le muscle reste contracté.", ar: "مادة تثبط إنزيم الأستيل كولين أستراز: لا يفكك ⁦ACh⁩ ويستمر تأثيره — تبقى العضلة متقلصة." }, ESERINE_COLOR, M.EserineMini),
  el("reuptake", { en: "Reuptake transporter", fr: "Transporteur de recapture", ar: "ناقل إعادة الامتصاص" }, { en: "A protein of the presynaptic membrane that takes the neurotransmitter back into the button, to be used again.", fr: "Une protéine de la membrane présynaptique qui fait rentrer le neurotransmetteur dans le bouton, pour être réutilisé.", ar: "بروتين في الغشاء قبل المشبكي يعيد المبلغ العصبي إلى الزر ليستعمل من جديد." }, REUPTAKE_COLOR, M.ReuptakeMini),
];

export const SYNAPSE_ELEMENTS: Record<string, ElementDef> = Object.fromEntries(els.map((e) => [e.id, e]));

export const synapseLesson: Lesson = {
  id: "synapse",
  title: { en: "The synapse and integration", fr: "La synapse et l'intégration", ar: "المشبك والإدماج العصبي" },
  program: { en: "3AS · Unit 5 · 2", fr: "3AS · Unité 5 · 2", ar: "3 ثانوي · الوحدة 5 · 2" },
  duration: DURATION,
  phases: PHASES,
  root: "leg",
  levels: {
    leg: {
      id: "leg",
      name: { en: "The stretch reflex", fr: "Le réflexe myotatique", ar: "المنعكس العضلي" },
      unit: 0,
      camera: { position: [-47.2, -2.6, 198], target: [-47.2, -4.6, 0], min: 20, max: 320 },
      anchors: { motoneuron: BODY_Q, junction: PLATE_Q },
      Scene: RecallScene,
    },
    motoneuron: {
      id: "motoneuron",
      name: { en: "The motor neuron", fr: "Le motoneurone", ar: "العصبون الحركي" },
      parent: "leg",
      unit: 0,
      camera: { position: [0, 1, 106], target: [0, -5, 0], min: 12, max: 220 },
      anchors: { synapse: EXC_ANCHOR, inhsynapse: INH_ANCHOR, summation: [0, 0, 0] },
      Scene: MotoneuronScene,
    },
    synapse: {
      id: "synapse",
      name: { en: "An excitatory synapse", fr: "Une synapse excitatrice", ar: "مشبك منبه" },
      parent: "motoneuron",
      unit: 0,
      // to the right of the scene: the recordings window opens on the left
      camera: { position: [-12.2, 6.5, 90], target: [-12.2, 2.5, 0], min: 12, max: 180 },
      anchors: {},
      Scene: SynapseScene,
    },
    inhsynapse: {
      id: "inhsynapse",
      name: { en: "An inhibitory synapse", fr: "Une synapse inhibitrice", ar: "مشبك مثبط" },
      parent: "motoneuron",
      unit: 0,
      camera: { position: [-12.2, 6.5, 90], target: [-12.2, 2.5, 0], min: 12, max: 180 },
      anchors: {},
      Scene: InhSynapseScene,
    },
    summation: {
      id: "summation",
      name: { en: "The summation bench", fr: "Le banc de sommation", ar: "منصة التجميع" },
      parent: "motoneuron",
      unit: 0,
      camera: { position: [-13, -3, 135], target: [-13, -3, 0], min: 12, max: 260 },
      anchors: {},
      Scene: SumScene,
    },
    junction: {
      id: "junction",
      name: { en: "The neuromuscular junction", fr: "La jonction neuromusculaire", ar: "الموصل العصبي العضلي" },
      parent: "leg",
      unit: 0,
      camera: { position: [-12.2, 6.5, 90], target: [-12.2, 2.5, 0], min: 12, max: 180 },
      anchors: {},
      Scene: NmjScene,
    },
  },
  elements: SYNAPSE_ELEMENTS,
  phaseLevel: PHASE_LEVEL,
  panels: [
    { id: "transmission", name: SYN_TITLE, icon: "chart", levels: ["synapse"], Panel: SynPanel, from: span("excitatory").start, table: synOut },
    { id: "nmj", name: NMJ_TITLE, icon: "chart", levels: ["junction"], Panel: NmjPanel, from: span("junction").start, until: span("experiments").start, table: nmjOut },
    { id: "experiments", name: EXPT_TITLE, icon: "chart", levels: ["junction"], Panel: ExptPanel, from: span("experiments").start, table: exptOut },
    { id: "summation", name: SUM_TITLE, icon: "bench", levels: ["summation"], Panel: SumPanel, from: span("integration").start, table: sumOut },
    { id: "compare", name: INH_TITLE, icon: "chart", levels: ["inhsynapse"], Panel: InhPanel, from: span("inhibitory").start, table: inhOut },
  ],
  experiments: [
    ...EXPTS.map((id) => ({ id, name: PHASES.find((p) => p.id === "experiments")!.steps!.find((s) => s.id === id)!.name, phase: id, level: "junction" })),
    { id: "integration", name: { en: "The summation bench", fr: "Le banc de sommation", ar: "منصة التجميع" }, phase: "integration", level: "summation" },
  ],
};
