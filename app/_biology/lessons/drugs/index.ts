// Lesson: drugs and the synapse (3AS sciences expérimentales, domain I, unit «دور البروتينات في الاتصال العصبي», lesson 3).
// Words follow the program: مسار الألم، مستقبلات الألم، القرن الخلفي، العصبون الناقل، المادة P، الإنكيفالين، المورفين.

import type { ElementDef, Lesson, Tx } from "../../core/lesson";
import { NERVE_ELEMENTS } from "../nerve";
import { GreyMini } from "../nerve/minis";
import * as M from "./minis";
import { SYNAPSE_ELEMENTS } from "../synapse";
import { PAINBUTTON_COLOR, SP_COLOR, SPR_COLOR } from "../synapse/synapseScene";
import { BRAIN_COLOR, ENK_COLOR, HORN, PAIN_COLOR, PainScene, PIN_COLOR, RELAY_COLOR } from "./painScene";
import { SpSynapseScene } from "./spScene";
import { SP_TITLE, SpPanel, spOut } from "./spPanel";
import { ENK_TITLE, EnkPanel, enkOut } from "./enkPanel";
import { MORPHINE_COLOR, NALOXONE_COLOR, OPIOIDR_COLOR } from "./enkScene";
import { BENCH_TITLE, BenchPanel, benchOut } from "./benchPanel";
import { DRUG_TITLE, DrugPanel, drugOut } from "./drugPanel";
import { DEP_TITLE, DepPanel, depOut } from "./depPanel";
import { PAIN_TITLE, PainPanel, painOut } from "./painPanel";
import { DURATION, PHASE_LEVEL, PHASES, span } from "./timing";

const el = (id: string, name: Tx, def: Tx, color: string, Mini: ElementDef["Mini"], extra: Partial<ElementDef> = {}): ElementDef => ({ id, name, def, color, Mini, ...extra });

/** the parts of the leg and cord shown again (from the first lesson) */
const REFLEX = ["leg", "bone", "quadriceps", "hamstring", "tendon", "spindle", "cord", "greymatter", "nerve", "ganglion", "dorsalroot"];

const els: ElementDef[] = [
  ...REFLEX.map((id) => NERVE_ELEMENTS[id]),
  el("pin", { en: "Pin", fr: "Épingle", ar: "الدبوس" }, { en: "Its point pricks the skin of the shin: a stimulus strong enough to damage the tissue.", fr: "Sa pointe pique la peau de la jambe : un stimulus assez fort pour léser le tissu.", ar: "يخز رأسه جلد الساق: منبه قوي بما يكفي لإيذاء النسيج." }, PIN_COLOR, M.PinMini),
  el("nociceptor", { en: "Pain receptors (free nerve endings)", fr: "Récepteurs de la douleur (terminaisons nerveuses libres)", ar: "مستقبلات الألم (نهايات عصبية حرة)" }, { en: "Bare branched endings of sensory fibres in the skin. A strong stimulus (prick, burn…) makes them start impulses.", fr: "Terminaisons nues et ramifiées de fibres sensitives dans la peau. Un stimulus fort (piqûre, brûlure…) leur fait émettre des influx.", ar: "نهايات عارية متفرعة لألياف حسية في الجلد. منبه قوي (وخز، حرق…) يجعلها تولد سيالات عصبية." }, PAIN_COLOR, M.NociceptorMini),
  el("painfibre", { en: "Pain fibre", fr: "Fibre de la douleur", ar: "ليف الألم" }, { en: "The sensory neuron of pain: its cell body is in the spinal ganglion; it enters the cord by the dorsal root and ends in the dorsal horn.", fr: "Le neurone sensitif de la douleur : son corps cellulaire est dans le ganglion spinal ; il entre dans la moelle par la racine dorsale et se termine dans la corne dorsale.", ar: "العصبون الحسي للألم: جسمه الخلوي في العقدة الشوكية؛ يدخل النخاع عبر الجذر الظهري وينتهي في القرن الخلفي." }, PAIN_COLOR, M.PainFibreMini),
  el("dorsalhorn", { en: "Dorsal horn", fr: "Corne dorsale", ar: "القرن الخلفي" }, { en: "The back part of the grey matter: there the pain fibre makes a synapse with the relay neuron.", fr: "La partie arrière de la substance grise : là, la fibre de la douleur fait synapse avec le neurone relais.", ar: "الجزء الخلفي من المادة الرمادية: فيه يتمفصل ليف الألم مع العصبون الناقل." }, "#c7c7cc", GreyMini, { deeper: "spsynapse" }),
  el("relay", { en: "Relay neuron", fr: "Neurone relais", ar: "العصبون الناقل" }, { en: "Its cell body is in the dorsal horn. Its axon crosses to the other side of the cord and goes up to the brain.", fr: "Son corps cellulaire est dans la corne dorsale. Son axone passe de l'autre côté de la moelle et monte au cerveau.", ar: "جسمه الخلوي في القرن الخلفي. يعبر محوره إلى الجهة الأخرى من النخاع ويصعد إلى الدماغ." }, RELAY_COLOR, M.RelayMini),
  el("brain", { en: "Brain (sensory cortex)", fr: "Cerveau (cortex sensoriel)", ar: "الدماغ (القشرة الحسية)" }, { en: "The messages of the relay neurons reach an area of the cortex: only there is pain felt.", fr: "Les messages des neurones relais arrivent à une aire du cortex : c'est seulement là que la douleur est ressentie.", ar: "تصل رسائل العصبونات الناقلة إلى منطقة من القشرة: فيها فقط يحس بالألم." }, BRAIN_COLOR, M.BrainMini),
  el("enkneuron", { en: "Enkephalin neuron", fr: "Neurone à enképhaline", ar: "العصبون الإنكيفاليني" }, { en: "A small interneuron of the dorsal horn. Its button rests on the pain fibre's button: when it works, fewer messages pass to the relay neuron.", fr: "Un petit interneurone de la corne dorsale. Son bouton repose sur le bouton de la fibre de la douleur : quand il agit, moins de messages passent au neurone relais.", ar: "عصبون جامع صغير في القرن الخلفي. يستند زره على زر ليف الألم: عندما ينشط تمر رسائل أقل إلى العصبون الناقل." }, ENK_COLOR, M.EnkNeuronMini),
  el("descending", { en: "Descending pathway", fr: "Voie descendante", ar: "المسار النازل" }, { en: "Fibres coming down from the brainstem into the cord: they set the enkephalin neurons working.", fr: "Des fibres qui descendent du tronc cérébral dans la moelle : elles mettent en action les neurones à enképhaline.", ar: "ألياف تنزل من جذع الدماغ إلى النخاع: تنشط العصبونات الإنكيفالينية." }, ENK_COLOR, M.DescendingMini),
  // the substance P synapse
  el("painbutton", { en: "Pain fibre's button", fr: "Bouton de la fibre de la douleur", ar: "زر ليف الألم" }, { en: "The swollen end of the pain fibre in the dorsal horn, on the relay neuron. Its vesicles hold substance P.", fr: "L'extrémité renflée de la fibre de la douleur dans la corne dorsale, sur le neurone relais. Ses vésicules contiennent la substance P.", ar: "النهاية المنتفخة لليف الألم في القرن الخلفي، على العصبون الناقل. تحوي حويصلاته المادة ⁦P⁩." }, PAINBUTTON_COLOR, M.PainButtonMini),
  el("substancep", { en: "Substance P", fr: "Substance P", ar: "المادة ⁦P⁩" }, { en: "The pain fibre's neurotransmitter: a small peptide (11 amino acids). Bound to its receptors it excites the relay neuron.", fr: "Le neurotransmetteur de la fibre de la douleur : un petit peptide (11 acides aminés). Fixée sur ses récepteurs, elle excite le neurone relais.", ar: "المبلغ العصبي لليف الألم: ببتيد صغير (11 حمضا أمينيا). بتثبتها على مستقبلاتها تنبه العصبون الناقل." }, SP_COLOR, M.SubstancePMini),
  el("spreceptor", { en: "Substance P receptor", fr: "Récepteur de la substance P", ar: "مستقبل المادة ⁦P⁩" }, { en: "A protein of the relay neuron's membrane. With substance P bound, Na⁺ enters: the membrane is depolarised (simplified).", fr: "Une protéine de la membrane du neurone relais. Quand la substance P s'y fixe, Na⁺ entre : la membrane est dépolarisée (simplifié).", ar: "بروتين في غشاء العصبون الناقل. عند تثبت المادة ⁦P⁩ عليه يدخل ⁦Na⁺⁩ فيزول استقطاب الغشاء (مبسط)." }, SPR_COLOR, M.SpReceptorMini),
  { ...SYNAPSE_ELEMENTS.postsyn, def: { en: "The relay neuron's membrane under the button, rich in substance P receptors.", fr: "La membrane du neurone relais sous le bouton, riche en récepteurs de la substance P.", ar: "غشاء العصبون الناقل تحت الزر، غني بمستقبلات المادة ⁦P⁩." } },
  { ...SYNAPSE_ELEMENTS.enzyme, def: { en: "In the cleft: it breaks substance P down, so its action stops (substance P is not taken back into the button).", fr: "Dans la fente : elle dégrade la substance P, ce qui arrête son action (la substance P n'est pas recaptée par le bouton).", ar: "في الشق: يفكك المادة ⁦P⁩ فيتوقف تأثيرها (لا يعاد امتصاص المادة ⁦P⁩ إلى الزر)." } },
  ...["presyn", "cleft", "vesicle", "mitochondrion", "cachannel", "ca", "exocytosis", "epsp"].map((id) => SYNAPSE_ELEMENTS[id]),
  NERVE_ELEMENTS.na,
  // the enkephalin synapse
  el("enkbutton", { en: "Enkephalin neuron's button", fr: "Bouton du neurone à enképhaline", ar: "زر العصبون الإنكيفاليني" }, { en: "It rests on the pain fibre's button: an axo-axonic synapse. Its vesicles hold enkephalin.", fr: "Il repose sur le bouton de la fibre de la douleur : une synapse axo-axonique. Ses vésicules contiennent de l'enképhaline.", ar: "يستند على زر ليف الألم: مشبك محوري-محوري. تحوي حويصلاته الإنكيفالين." }, ENK_COLOR, M.EnkNeuronMini),
  el("enkephalin", { en: "Enkephalin", fr: "Enképhaline", ar: "الإنكيفالين" }, { en: "A natural opioid made by the nervous system: a very small peptide (5 amino acids). It binds the opioid receptors.", fr: "Un opioïde naturel fabriqué par le système nerveux : un très petit peptide (5 acides aminés). Il se fixe sur les récepteurs opioïdes.", ar: "مادة أفيونية طبيعية يركبها الجهاز العصبي: ببتيد صغير جدا (5 أحماض أمينية). يتثبت على المستقبلات الأفيونية." }, ENK_COLOR, M.EnkephalinMini),
  el("opioidreceptor", { en: "Opioid receptor", fr: "Récepteur opioïde", ar: "المستقبل الأفيوني" }, { en: "A protein of the pain fibre's button membrane. With enkephalin (or morphine) bound, it holds back the button's Ca²⁺ channels: less substance P is released.", fr: "Une protéine de la membrane du bouton de la fibre de la douleur. Quand l'enképhaline (ou la morphine) s'y fixe, il freine les canaux Ca²⁺ du bouton : moins de substance P est libérée.", ar: "بروتين في غشاء زر ليف الألم. عند تثبت الإنكيفالين (أو المورفين) عليه يكبح قنوات ⁦Ca²⁺⁩ للزر: تتحرر مادة ⁦P⁩ أقل." }, OPIOIDR_COLOR, M.OpioidReceptorMini),
  // morphine and heroin
  el("morphine", { en: "Morphine", fr: "Morphine", ar: "المورفين" }, { en: "A drug extracted from the opium poppy. Part of its shape is like enkephalin's, so it binds the opioid receptors: a strong painkiller, used in hospitals — but it leads to dependence.", fr: "Une drogue extraite du pavot. Une partie de sa forme ressemble à celle de l'enképhaline : elle se fixe sur les récepteurs opioïdes. Un antidouleur puissant, utilisé à l'hôpital — mais elle entraîne une dépendance.", ar: "مخدر يستخلص من الخشخاش. جزء من شكله يشبه شكل الإنكيفالين فيتثبت على المستقبلات الأفيونية: مسكن قوي للألم يستعمل في المستشفيات — لكنه يؤدي إلى الإدمان." }, MORPHINE_COLOR, M.MorphineMini),
  el("heroin", { en: "Heroin", fr: "Héroïne", ar: "الهيروين" }, { en: "Morphine with two acetyl groups added (diacetylmorphine). It enters the brain faster and in greater amount, then loses the two groups and becomes morphine: a stronger, quicker effect and a strong dependence. It has no medical use.", fr: "De la morphine à laquelle on a ajouté deux groupements acétyle (diacétylmorphine). Elle entre plus vite et en plus grande quantité dans le cerveau, puis perd ces deux groupements et redevient morphine : un effet plus fort et plus rapide, une forte dépendance. Elle n'a aucun usage médical.", ar: "مورفين أضيفت إليه مجموعتا أسيتيل (ثنائي أسيتيل المورفين). يدخل الدماغ أسرع وبكمية أكبر ثم يفقد المجموعتين ويصبح مورفينا: تأثير أقوى وأسرع وإدمان شديد. لا استعمال طبي له." }, "#ff9f0a", M.HeroinMini),
  el("naloxone", { en: "Naloxone", fr: "Naloxone", ar: "النالوكسون" }, { en: "An antidote to morphine and heroin: it binds the opioid receptors more strongly than morphine but does not act. Given in an overdose, it frees the receptors.", fr: "Un antidote de la morphine et de l'héroïne : il se fixe sur les récepteurs opioïdes plus fortement que la morphine mais n'agit pas. Donné en cas d'overdose, il libère les récepteurs.", ar: "ترياق للمورفين والهيروين: يتثبت على المستقبلات الأفيونية بقوة أكبر من المورفين لكنه لا يؤثر. يعطى عند الجرعة الزائدة فيحرر المستقبلات." }, NALOXONE_COLOR, M.NaloxoneMini),
];

export const DRUGS_ELEMENTS: Record<string, ElementDef> = Object.fromEntries(els.map((e) => [e.id, e]));

export const drugsLesson: Lesson = {
  id: "drugs",
  title: { en: "Drugs and the synapse", fr: "Les drogues et la synapse", ar: "المخدرات والمشبك" },
  program: { en: "3AS · Unit 5 · 3", fr: "3AS · Unité 5 · 3", ar: "3 ثانوي · الوحدة 5 · 3" },
  duration: DURATION,
  phases: PHASES,
  root: "leg",
  levels: {
    leg: {
      id: "leg",
      name: { en: "The pain pathway", fr: "La voie de la douleur", ar: "مسار الألم" },
      unit: 0,
      camera: { position: [-45, 12, 222], target: [-45, 12, 0], min: 20, max: 320 },
      anchors: { spsynapse: HORN },
      Scene: PainScene,
    },
    spsynapse: {
      id: "spsynapse",
      name: { en: "The synapse in the dorsal horn", fr: "La synapse de la corne dorsale", ar: "المشبك في القرن الخلفي" },
      parent: "leg",
      unit: 0,
      // to the right of the scene: the recordings window opens on the left
      camera: { position: [-12.2, 6.5, 90], target: [-12.2, 2.5, 0], min: 12, max: 180 },
      anchors: {},
      Scene: SpSynapseScene,
    },
  },
  elements: DRUGS_ELEMENTS,
  phaseLevel: PHASE_LEVEL,
  panels: [
    { id: "pain", name: PAIN_TITLE, icon: "chart", levels: ["leg"], Panel: PainPanel, from: span("ascend").start, table: painOut },
    { id: "substancep", name: SP_TITLE, icon: "chart", levels: ["spsynapse"], Panel: SpPanel, from: span("substancep").start, until: span("enkephalin").start, table: spOut },
    { id: "enkephalin", name: ENK_TITLE, icon: "chart", levels: ["spsynapse"], Panel: EnkPanel, from: span("enkephalin").start, until: span("morphine").start, table: enkOut },
    { id: "morphine", name: DRUG_TITLE, icon: "chart", levels: ["spsynapse"], Panel: DrugPanel, from: span("morphine").start, until: span("dependence").start, table: drugOut },
    { id: "dependence", name: DEP_TITLE, icon: "chart", levels: ["spsynapse"], Panel: DepPanel, from: span("dependence").start, until: span("dosebench").start, table: depOut },
    { id: "dosebench", name: BENCH_TITLE, icon: "bench", levels: ["spsynapse"], Panel: BenchPanel, from: span("dosebench").start, table: benchOut },
  ],
  experiments: [{ id: "dosebench", name: { en: "The dose bench", fr: "Le banc des doses", ar: "منصة الجرعات" }, phase: "dosebench", level: "spsynapse" }],
};
