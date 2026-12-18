// Lesson: the nerve message (3AS sciences expérimentales, domain I, unit «دور البروتينات في الاتصال العصبي», lesson 1).
// Words follow the program: المنعكس العضلي، المغزل العصبي العضلي، العصبون الحسي، العصبون الحركي، العصبون الجامع، القوس الانعكاسية.

import type { ElementDef, Lesson, Tx } from "../../core/lesson";
import { AXON_COLOR, AXON_Y, BenchScene, STIM_RED, REC_COLOR, REF_COLOR, SCOPE_GREEN, SEAWATER_COLOR, SQUID_COLOR } from "./bench";
import { EMG_TITLE, EmgPanel, emgOut } from "./emgPanel";
import { ANION_COLOR, ATP_COLOR, CL_COLOR, GK_COLOR, GNA_COLOR, K_COLOR, KCH_COLOR, LIPID_COLOR, MembraneScene, NA_COLOR, NACH_COLOR, PUMP_COLOR } from "./membrane";
import { AP_TITLE, ApPanel, apOut } from "./apPanel";
import { REST_TITLE, RestPanel, restOut } from "./restPanel";
import { BARE_COLOR, CURRENT_COLOR, MYELIN_COLOR, NODE_COLOR, RaceScene, REFRACTORY_COLOR } from "./race";
import { RACE_TITLE, RacePanel, raceOut } from "./racePanel";
import { CHAMBER_COLOR, NERVE_COLOR, StimScene, WEIGHT_COLOR } from "./stimScene";
import { STIM_TITLE, StimPanel, stimOut } from "./stimPanel";
import * as M from "./minis";
import { BONE_COLOR, CORD_GREY, CORD_WHITE, HAM_COLOR, HAMMER_RED, INTER_COLOR, MOTORH_COLOR, MOTORQ_COLOR, QUAD_COLOR, ReflexScene, SENSORY_COLOR, SHEATH_COLOR, SKIN_COLOR } from "./reflex";
import { DURATION, PHASE_LEVEL, PHASES, span, SWEEP } from "./timing";

const el = (id: string, name: Tx, def: Tx, color: string, Mini: ElementDef["Mini"], extra: Partial<ElementDef> = {}): ElementDef => ({ id, name, def, color, Mini, ...extra });

const els: ElementDef[] = [
  el("leg", { en: "Leg (seen through)", fr: "Membre inférieur (vu par transparence)", ar: "الطرف السفلي (مرئي بالشفافية)" }, { en: "A seated person's leg, the shank hanging freely: the knee-jerk is tested this way.", fr: "La jambe d'une personne assise, la jambe pendante librement : on teste ainsi le réflexe rotulien.", ar: "ساق شخص جالس متدلية بحرية: هكذا يختبر المنعكس الرضفي." }, SKIN_COLOR, M.LegMini),
  el("bone", { en: "Bones (femur, tibia, patella)", fr: "Os (fémur, tibia, rotule)", ar: "العظام (الفخذ، الظنبوب، الرضفة)" }, { en: "The levers the muscles pull on, by their tendons.", fr: "Les leviers que les muscles tirent par leurs tendons.", ar: "روافع تسحبها العضلات بواسطة أوتارها." }, BONE_COLOR, M.BoneMini),
  el("hammer", { en: "Reflex hammer", fr: "Marteau à réflexes", ar: "مطرقة المنعكسات" }, { en: "A short tap on the tendon under the patella: it stretches the quadriceps for an instant.", fr: "Un petit choc sur le tendon sous la rotule : il étire un instant le quadriceps.", ar: "طرقة خفيفة على الوتر تحت الرضفة: تمطط العضلة رباعية الرؤوس لحظة." }, HAMMER_RED, M.HammerMini),
  el("tendon", { en: "Patellar tendon", fr: "Tendon rotulien", ar: "الوتر الرضفي" }, { en: "It joins the quadriceps, through the patella, to the tibia. Pushed in, it pulls on the muscle and stretches it.", fr: "Il relie le quadriceps, par la rotule, au tibia. Enfoncé, il tire sur le muscle et l'étire.", ar: "يربط العضلة رباعية الرؤوس عبر الرضفة بالظنبوب. عند الضغط عليه يسحب العضلة فيمططها." }, "#f3ead6", M.TendonMini),
  el("quadriceps", { en: "Quadriceps (extensor muscle)", fr: "Quadriceps (muscle extenseur)", ar: "العضلة رباعية الرؤوس (عضلة باسطة)" }, { en: "The muscle in front of the thigh. Stretched, it answers by contracting: it extends the leg. Here it is both where the message starts and the effector.", fr: "Le muscle de l'avant de la cuisse. Étiré, il répond en se contractant : il étend la jambe. Ici il est à la fois le point de départ du message et l'effecteur.", ar: "عضلة مقدمة الفخذ. عند تمططها تستجيب بالتقلص فتبسط الساق. هنا هي منطلق الرسالة والمنفذ معا." }, QUAD_COLOR, M.QuadMini),
  el("hamstring", { en: "Hamstring (flexor muscle)", fr: "Ischio-jambiers (muscles fléchisseurs)", ar: "العضلة المثنية (عضلة قابضة)" }, { en: "The antagonist muscle behind the thigh: it bends the leg. During the reflex it relaxes, so the leg can extend.", fr: "Les muscles antagonistes de l'arrière de la cuisse : ils fléchissent la jambe. Pendant le réflexe ils se relâchent et laissent la jambe s'étendre.", ar: "العضلة المضادة في خلف الفخذ: تثني الساق. أثناء المنعكس ترتخي فتسمح للساق بالانبساط." }, HAM_COLOR, M.HamMini),
  el("spindle", { en: "Muscle spindle (receptor)", fr: "Fuseau neuromusculaire (récepteur)", ar: "المغزل العصبي العضلي (مستقبل)" }, { en: "A few thin muscle fibres in a capsule, with the ending of a sensory neuron wound round them. Stretching the muscle stretches it: it sends nerve impulses.", fr: "Quelques fines fibres musculaires dans une capsule, autour desquelles s'enroule la terminaison d'un neurone sensitif. L'étirement du muscle l'étire : il émet des influx nerveux.", ar: "بعض الألياف العضلية الرقيقة داخل محفظة تلتف حولها نهاية عصبون حسي. تمطط العضلة يمططه فيرسل سيالات عصبية." }, "#ffd60a", M.SpindleMini),
  el("sensory", { en: "Sensory neuron", fr: "Neurone sensitif", ar: "العصبون الحسي" }, { en: "It carries the message from the spindle to the spinal cord. Its cell body is in the spinal ganglion; it enters the cord by the dorsal root.", fr: "Il conduit le message du fuseau à la moelle épinière. Son corps cellulaire est dans le ganglion spinal ; il entre dans la moelle par la racine dorsale.", ar: "ينقل الرسالة من المغزل إلى النخاع الشوكي. جسمه الخلوي في العقدة الشوكية؛ يدخل النخاع عبر الجذر الظهري." }, SENSORY_COLOR, M.SensoryMini),
  el("ganglion", { en: "Spinal ganglion", fr: "Ganglion spinal", ar: "العقدة الشوكية" }, { en: "A swelling on the dorsal root: it holds the cell bodies of the sensory neurons.", fr: "Un renflement sur la racine dorsale : il contient les corps cellulaires des neurones sensitifs.", ar: "انتفاخ على الجذر الظهري: يحوي الأجسام الخلوية للعصبونات الحسية." }, SHEATH_COLOR, M.GanglionMini),
  el("dorsalroot", { en: "Dorsal root", fr: "Racine dorsale", ar: "الجذر الظهري" }, { en: "Where the sensory fibres enter the spinal cord (sensory root).", fr: "Par où les fibres sensitives entrent dans la moelle épinière (racine sensitive).", ar: "منه تدخل الألياف الحسية إلى النخاع الشوكي (جذر حسي)." }, SHEATH_COLOR, M.DorsalRootMini),
  el("ventralroot", { en: "Ventral root", fr: "Racine ventrale", ar: "الجذر البطني" }, { en: "Where the motor neurons' axons leave the spinal cord (motor root).", fr: "Par où les axones des motoneurones sortent de la moelle épinière (racine motrice).", ar: "منه تخرج محاور العصبونات الحركية من النخاع الشوكي (جذر حركي)." }, SHEATH_COLOR, M.VentralRootMini),
  el("nerve", { en: "Spinal nerve", fr: "Nerf rachidien", ar: "العصب الشوكي" }, { en: "A bundle of nerve fibres, sensory and motor together, from the roots to the muscles (here the femoral and sciatic nerves, simplified).", fr: "Un faisceau de fibres nerveuses, sensitives et motrices ensemble, des racines aux muscles (ici les nerfs fémoral et sciatique, simplifiés).", ar: "حزمة من الألياف العصبية الحسية والحركية معا من الجذور إلى العضلات (هنا العصب الفخذي والوركي مبسطين)." }, SHEATH_COLOR, M.NerveMini),
  el("cord", { en: "Spinal cord (nerve centre)", fr: "Moelle épinière (centre nerveux)", ar: "النخاع الشوكي (مركز عصبي)" }, { en: "In the backbone. Its cross-section shows the white matter (nerve fibres) round the grey matter. It is the centre of this reflex.", fr: "Dans la colonne vertébrale. Sa coupe montre la substance blanche (fibres nerveuses) autour de la substance grise. C'est le centre de ce réflexe.", ar: "داخل العمود الفقري. يظهر مقطعه المادة البيضاء (ألياف عصبية) حول المادة الرمادية. هو مركز هذا المنعكس." }, CORD_WHITE, M.CordMini),
  el("greymatter", { en: "Grey matter", fr: "Substance grise", ar: "المادة الرمادية" }, { en: "The H-shaped centre of the cord: the cell bodies of the motor neurons and interneurons, and the synapses.", fr: "Le centre en H de la moelle : les corps cellulaires des motoneurones et des interneurones, et les synapses.", ar: "مركز النخاع على شكل H: الأجسام الخلوية للعصبونات الحركية والعصبونات الجامعة، والمشابك." }, CORD_GREY, M.GreyMini),
  el("motorq", { en: "Motor neuron of the quadriceps", fr: "Motoneurone du quadriceps", ar: "العصبون الحركي لرباعية الرؤوس" }, { en: "Its cell body is in the ventral horn of the grey matter. The sensory neuron excites it directly (one synapse); its axon carries the order to contract to the quadriceps.", fr: "Son corps cellulaire est dans la corne ventrale de la substance grise. Le neurone sensitif l'excite directement (une synapse) ; son axone conduit l'ordre de contraction au quadriceps.", ar: "جسمه الخلوي في القرن البطني للمادة الرمادية. ينبهه العصبون الحسي مباشرة (مشبك واحد)؛ ينقل محوره أمر التقلص إلى رباعية الرؤوس." }, MOTORQ_COLOR, M.MotorQMini),
  el("interneuron", { en: "Inhibitory interneuron", fr: "Interneurone inhibiteur", ar: "العصبون الجامع المثبط" }, { en: "A short neuron inside the grey matter: excited by the sensory neuron, it stops the hamstring's motor neuron.", fr: "Un neurone court dans la substance grise : excité par le neurone sensitif, il arrête le motoneurone des ischio-jambiers.", ar: "عصبون قصير داخل المادة الرمادية: ينبهه العصبون الحسي فيوقف العصبون الحركي للعضلة المثنية." }, INTER_COLOR, M.InterMini),
  el("motorh", { en: "Motor neuron of the hamstring", fr: "Motoneurone des ischio-jambiers", ar: "العصبون الحركي للعضلة المثنية" }, { en: "It sends impulses now and then, which keep the hamstring a little contracted (its tone). Inhibited by the interneuron, it falls silent.", fr: "Il envoie des influx de temps en temps, qui gardent les ischio-jambiers un peu contractés (leur tonus). Inhibé par l'interneurone, il se tait.", ar: "يرسل سيالات من حين لآخر تبقي العضلة المثنية متقلصة قليلا (توترها). عندما يثبطه العصبون الجامع يصمت." }, MOTORH_COLOR, M.MotorHMini),
  el("endplate", { en: "Motor end plate", fr: "Plaque motrice", ar: "اللوحة المحركة" }, { en: "Where a motor neuron's axon ends on the muscle fibres: the synapse between nerve and muscle.", fr: "Là où l'axone d'un motoneurone se termine sur les fibres musculaires : la synapse entre nerf et muscle.", ar: "حيث ينتهي محور العصبون الحركي على الألياف العضلية: المشبك بين العصب والعضلة." }, MOTORQ_COLOR, M.EndPlateMini),
  // the resting potential
  el("squid", { en: "Squid", fr: "Calmar", ar: "الحبار" }, { en: "A sea mollusc that escapes by squirting water from its mantle. The order to contract reaches the mantle along giant axons.", fr: "Un mollusque marin qui fuit en chassant l'eau de son manteau. L'ordre de contraction parvient au manteau par des axones géants.", ar: "رخوي بحري يهرب بطرد الماء من ردائه. يصل أمر التقلص إلى الرداء عبر محاور عملاقة." }, SQUID_COLOR, M.SquidMini),
  el("giantaxon", { en: "Giant axon", fr: "Axone géant", ar: "المحور العملاق" }, { en: "Up to 1 mm across (a human axon is about 0.01 mm): taken out and kept in seawater, it still works for hours, and electrodes can be put into it.", fr: "Jusqu'à 1 mm de diamètre (un axone humain fait environ 0,01 mm) : isolé et gardé dans l'eau de mer, il fonctionne encore des heures, et l'on peut y introduire des électrodes.", ar: "يصل قطره إلى 1 mm (محور الإنسان حوالي 0,01 mm): بعد عزله وحفظه في ماء البحر يبقى يعمل ساعات ويمكن إدخال مساري فيه." }, AXON_COLOR, M.GiantAxonMini, { deeper: "membrane" }),
  el("seawater", { en: "Seawater", fr: "Eau de mer", ar: "ماء البحر" }, { en: "Its salts are close to the liquid round the squid's cells: the axon stays alive in it.", fr: "Ses sels sont proches du liquide qui baigne les cellules du calmar : l'axone y reste vivant.", ar: "أملاحه قريبة من السائل المحيط بخلايا الحبار: يبقى المحور حيا فيه." }, SEAWATER_COLOR, M.SeawaterMini),
  el("refelectrode", { en: "Reference microelectrode", fr: "Microélectrode de référence", ar: "المسرى المرجعي الدقيق" }, { en: "A glass tube drawn to a fine tip, filled with a salt solution (KCl). It stays outside the axon.", fr: "Un tube de verre étiré en pointe fine, rempli d'une solution saline (KCl). Elle reste à l'extérieur de l'axone.", ar: "أنبوب زجاجي مسحوب إلى طرف دقيق مملوء بمحلول ملحي (KCl). يبقى خارج المحور." }, REF_COLOR, M.RefElectrodeMini),
  el("recelectrode", { en: "Recording microelectrode", fr: "Microélectrode réceptrice", ar: "المسرى المستقبل الدقيق" }, { en: "Its tip, less than 1 µm wide, can cross the membrane without tearing it: it measures the inside against the outside.", fr: "Sa pointe, de moins de 1 µm, traverse la membrane sans la déchirer : elle mesure l'intérieur par rapport à l'extérieur.", ar: "طرفه أقل من 1 µm يخترق الغشاء دون تمزيقه: يقيس الداخل بالنسبة للخارج." }, REC_COLOR, M.RecElectrodeMini),
  el("manipulator", { en: "Micromanipulator", fr: "Micromanipulateur", ar: "المناول الدقيق" }, { en: "Moves the electrode by thousandths of a millimetre.", fr: "Déplace l'électrode au millième de millimètre près.", ar: "يحرك المسرى بدقة جزء من الألف من المليمتر." }, "#8e8e93", M.ManipulatorMini),
  el("oscilloscope", { en: "Oscilloscope", fr: "Oscilloscope", ar: "راسم الاهتزاز المهبطي" }, { en: "Shows the potential difference between the two electrodes as a bright spot moving across the screen (in millivolts).", fr: "Affiche la différence de potentiel entre les deux électrodes : un spot lumineux qui se déplace sur l'écran (en millivolts).", ar: "يعرض فرق الكمون بين المسريين: نقطة مضيئة تتحرك على الشاشة (بالميلي فولط)." }, SCOPE_GREEN, M.OscilloscopeMini),
  el("membrane", { en: "Axon membrane", fr: "Membrane de l'axone", ar: "غشاء المحور" }, { en: "A lipid bilayer with proteins in it. At rest it is polarised: + charges on its outer face, − on its inner face.", fr: "Une bicouche lipidique où sont enchâssées des protéines. Au repos elle est polarisée : charges + sur sa face externe, − sur sa face interne.", ar: "طبقة دهنية مضاعفة تتخللها بروتينات. في الراحة يكون مستقطبا: شحنات + على وجهه الخارجي و − على وجهه الداخلي." }, LIPID_COLOR, M.MembraneMini),
  el("na", { en: "Sodium ion (Na⁺)", fr: "Ion sodium (Na⁺)", ar: "شاردة الصوديوم (⁦Na⁺⁩)" }, { en: "About ten times more concentrated outside than inside.", fr: "Environ dix fois plus concentré à l'extérieur qu'à l'intérieur.", ar: "أكثر تركيزا في الخارج بحوالي عشر مرات." }, NA_COLOR, M.NaMini),
  el("k", { en: "Potassium ion (K⁺)", fr: "Ion potassium (K⁺)", ar: "شاردة البوتاسيوم (⁦K⁺⁩)" }, { en: "About twenty times more concentrated inside than outside.", fr: "Environ vingt fois plus concentré à l'intérieur qu'à l'extérieur.", ar: "أكثر تركيزا في الداخل بحوالي عشرين مرة." }, K_COLOR, M.KMini),
  el("cl", { en: "Chloride ion (Cl⁻)", fr: "Ion chlorure (Cl⁻)", ar: "شاردة الكلور (⁦Cl⁻⁩)" }, { en: "More concentrated outside.", fr: "Plus concentré à l'extérieur.", ar: "أكثر تركيزا في الخارج." }, CL_COLOR, M.ClMini),
  el("anion", { en: "Organic anions (A⁻)", fr: "Anions organiques (A⁻)", ar: "الشوارد العضوية السالبة (⁦A⁻⁩)" }, { en: "Big negative molecules (proteins…) that cannot cross the membrane: they stay inside.", fr: "Grosses molécules négatives (protéines…) qui ne traversent pas la membrane : elles restent à l'intérieur.", ar: "جزيئات كبيرة سالبة (بروتينات…) لا تعبر الغشاء: تبقى في الداخل." }, ANION_COLOR, M.AnionMini),
  el("kleak", { en: "K⁺ leak channel", fr: "Canal de fuite à K⁺", ar: "قناة التسرب لـ ⁦K⁺⁩" }, { en: "A protein always open, letting K⁺ through by diffusion. There are many: the membrane lets K⁺ through far more than Na⁺.", fr: "Une protéine toujours ouverte qui laisse passer K⁺ par diffusion. Elles sont nombreuses : la membrane est bien plus perméable à K⁺ qu'à Na⁺.", ar: "بروتين مفتوح دائما يسمح بمرور ⁦K⁺⁩ بالانتشار. عددها كبير: الغشاء أكثر نفاذية لـ ⁦K⁺⁩ من ⁦Na⁺⁩." }, KCH_COLOR, M.KLeakMini),
  el("naleak", { en: "Na⁺ leak channel", fr: "Canal de fuite à Na⁺", ar: "قناة التسرب لـ ⁦Na⁺⁩" }, { en: "Always open, but few: a little Na⁺ comes in by diffusion.", fr: "Toujours ouvert, mais peu nombreux : un peu de Na⁺ entre par diffusion.", ar: "مفتوحة دائما لكنها قليلة: يدخل قليل من ⁦Na⁺⁩ بالانتشار." }, NACH_COLOR, M.NaLeakMini),
  el("pump", { en: "Na⁺/K⁺ pump", fr: "Pompe Na⁺/K⁺", ar: "مضخة ⁦Na⁺/K⁺⁩" }, { en: "A protein (an ATPase) that moves ions against their gradients: each turn takes 3 Na⁺ out and 2 K⁺ in, using one ATP. Active transport.", fr: "Une protéine (une ATPase) qui déplace les ions contre leur gradient : à chaque tour elle sort 3 Na⁺ et fait entrer 2 K⁺, en utilisant un ATP. Transport actif.", ar: "بروتين (ATPase) ينقل الشوارد عكس تدرج تركيزها: في كل دورة يخرج 3 ⁦Na⁺⁩ ويدخل 2 ⁦K⁺⁩ باستهلاك ATP واحد. نقل فعال." }, PUMP_COLOR, M.PumpMini),
  el("atp", { en: "ATP", fr: "ATP", ar: "جزيئة ATP" }, { en: "The cell's energy currency: split into ADP + phosphate, it gives the pump its energy.", fr: "La monnaie énergétique de la cellule : hydrolysé en ADP + phosphate, il fournit l'énergie à la pompe.", ar: "عملة الطاقة في الخلية: يتحلل إلى ADP + فوسفات فيمنح المضخة الطاقة." }, ATP_COLOR, M.AtpMini),
  // the action potential
  el("stimulator", { en: "Stimulator", fr: "Stimulateur", ar: "المنبه الكهربائي" }, { en: "Gives short electric shocks whose strength and length can be set.", fr: "Délivre de brefs chocs électriques dont on règle l'intensité et la durée.", ar: "يعطي صدمات كهربائية قصيرة يمكن ضبط شدتها ومدتها." }, STIM_RED, M.StimulatorMini),
  el("stimelectrodes", { en: "Stimulating electrodes", fr: "Électrodes excitatrices", ar: "المسريان المنبهان" }, { en: "Two fine metal wires on the axon: the shock passes between them and excites the membrane there.", fr: "Deux fins fils métalliques posés sur l'axone : le choc passe entre eux et excite la membrane à cet endroit.", ar: "سلكان معدنيان دقيقان على المحور: تمر الصدمة بينهما فتنبه الغشاء في ذلك المكان." }, "#e5e5ea", M.StimElectrodesMini),
  el("actionpotential", { en: "Action potential (nerve impulse)", fr: "Potentiel d'action (influx nerveux)", ar: "كمون العمل (السيالة العصبية)" }, { en: "A brief reversal of the membrane potential (from −70 to +30 mV, about 1 ms) that runs along the axon without getting weaker.", fr: "Une brève inversion du potentiel de membrane (de −70 à +30 mV, environ 1 ms) qui parcourt l'axone sans s'affaiblir.", ar: "انعكاس قصير لكمون الغشاء (من ‎−70 إلى ‎+30 mV، حوالي 1 ms) ينتشر على طول المحور دون أن يضعف." }, "#9fe6ff", M.ActionPotentialMini),
  el("gatedna", { en: "Voltage-gated Na⁺ channel", fr: "Canal Na⁺ voltage-dépendant", ar: "قناة ⁦Na⁺⁩ المرتبطة بالفولطية" }, { en: "Closed at rest. When the membrane is depolarised to the threshold it opens very fast, then an inactivation gate blocks it for a moment.", fr: "Fermé au repos. Quand la membrane est dépolarisée jusqu'au seuil, il s'ouvre très vite, puis une porte d'inactivation le bloque un moment.", ar: "مغلقة في الراحة. عندما يزول استقطاب الغشاء حتى العتبة تنفتح بسرعة كبيرة ثم تسدها بوابة التعطيل لحظة." }, GNA_COLOR, M.GatedNaMini),
  el("gatedk", { en: "Voltage-gated K⁺ channel", fr: "Canal K⁺ voltage-dépendant", ar: "قناة ⁦K⁺⁩ المرتبطة بالفولطية" }, { en: "Closed at rest. It opens more slowly than the Na⁺ channel and closes late: K⁺ goes out, repolarising the membrane.", fr: "Fermé au repos. Il s'ouvre plus lentement que le canal Na⁺ et se ferme tard : K⁺ sort et repolarise la membrane.", ar: "مغلقة في الراحة. تنفتح أبطأ من قناة ⁦Na⁺⁩ وتنغلق متأخرة: يخرج ⁦K⁺⁩ فيعود استقطاب الغشاء." }, GK_COLOR, M.GatedKMini),
  el("inactivation", { en: "Inactivation gate", fr: "Porte d'inactivation", ar: "بوابة التعطيل" }, { en: "A part of the Na⁺ channel that plugs its pore soon after it opens: no more Na⁺ can enter until the membrane is back at rest.", fr: "Une partie du canal Na⁺ qui bouche son pore peu après son ouverture : plus aucun Na⁺ n'entre jusqu'au retour au repos.", ar: "جزء من قناة ⁦Na⁺⁩ يسد ثقبها بعد انفتاحها بقليل: لا يدخل ⁦Na⁺⁩ حتى يعود الغشاء إلى الراحة." }, "#ffd0c0", M.InactivationMini),
  // the propagation
  el("bareaxon", { en: "Bare (unmyelinated) fibre", fr: "Fibre amyélinisée", ar: "ليف عديم النخاعين" }, { en: "An axon with no myelin: the action potential has to be made again all along its membrane, zone by zone — slow (about 1 m/s for a thin fibre).", fr: "Un axone sans myéline : le potentiel d'action doit être reproduit tout le long de sa membrane, de proche en proche — lent (environ 1 m/s pour une fibre fine).", ar: "محور دون نخاعين: يجب أن يتجدد كمون العمل على طول غشائه منطقة بعد منطقة — بطيء (حوالي 1 m/s لليف رفيع)." }, BARE_COLOR, M.BareAxonMini),
  el("myelinatedaxon", { en: "Myelinated fibre", fr: "Fibre myélinisée", ar: "ليف نخاعيني" }, { en: "An axon wrapped in myelin, broken by nodes of Ranvier: the action potential is made only at the nodes — fast (up to about 100 m/s).", fr: "Un axone entouré de myéline, interrompue par les nœuds de Ranvier : le potentiel d'action ne naît qu'aux nœuds — rapide (jusqu'à environ 100 m/s).", ar: "محور ملفوف بالنخاعين تقطعه عقد رانفي: لا يتولد كمون العمل إلا عند العقد — سريع (حتى 100 m/s تقريبا)." }, NODE_COLOR, M.MyelinatedAxonMini),
  el("myelin", { en: "Myelin sheath", fr: "Gaine de myéline", ar: "غمد النخاعين" }, { en: "Layers of a Schwann cell's membrane wound many times round the axon: a fatty insulator, no ions cross it.", fr: "Les couches de la membrane d'une cellule de Schwann enroulées de nombreuses fois autour de l'axone : un isolant lipidique que les ions ne traversent pas.", ar: "طبقات من غشاء خلية شوان ملتفة مرات عديدة حول المحور: عازل دهني لا تعبره الشوارد." }, MYELIN_COLOR, M.MyelinMini),
  el("node", { en: "Node of Ranvier", fr: "Nœud de Ranvier", ar: "عقدة رانفي" }, { en: "A short gap between two sheaths, about every millimetre: the bare membrane there is packed with voltage-gated Na⁺ channels.", fr: "Un court espace entre deux gaines, environ tous les millimètres : la membrane nue y est riche en canaux Na⁺ voltage-dépendants.", ar: "فجوة قصيرة بين غمدين، كل مليمتر تقريبا: غشاؤها العاري غني بقنوات ⁦Na⁺⁩ المرتبطة بالفولطية." }, NODE_COLOR, M.NodeMini),
  el("localcurrent", { en: "Local currents", fr: "Courants locaux", ar: "التيارات المحلية" }, { en: "Charges flowing between the active zone and the resting zone next to it (forward inside, back outside): they depolarise it to the threshold.", fr: "Des charges qui circulent entre la zone active et la zone au repos voisine (vers l'avant à l'intérieur, en retour à l'extérieur) : elles la dépolarisent jusqu'au seuil.", ar: "شحنات تنتقل بين المنطقة النشطة والمنطقة المجاورة في حالة راحة (إلى الأمام في الداخل وعودة في الخارج): تزيل استقطابها حتى العتبة." }, CURRENT_COLOR, M.LocalCurrentMini),
  el("refractory", { en: "Refractory zone", fr: "Zone réfractaire", ar: "المنطقة العاصية" }, { en: "The zone the impulse has just left: its Na⁺ channels are inactivated for a moment, it cannot be excited again — so the impulse only goes forward.", fr: "La zone que l'influx vient de quitter : ses canaux Na⁺ sont inactivés un moment, elle ne peut pas être réexcitée — l'influx ne va donc que vers l'avant.", ar: "المنطقة التي غادرتها السيالة للتو: قنوات ⁦Na⁺⁩ فيها معطلة لحظة فلا يمكن تنبيهها من جديد — لذا تسير السيالة إلى الأمام فقط." }, REFRACTORY_COLOR, M.RefractoryMini),
  // the stimulation bench
  el("chamber", { en: "Nerve chamber", fr: "Cuve à nerf", ar: "حوض العصب" }, { en: "A clear box where the nerve (or fibre) lies on electrodes, kept moist with a salt solution (Ringer's).", fr: "Une cuve transparente où le nerf (ou la fibre) repose sur des électrodes, gardé humide par une solution saline (liquide de Ringer).", ar: "حوض شفاف يوضع فيه العصب (أو الليف) على مساري ويبقى رطبا بمحلول ملحي (محلول رينجر)." }, CHAMBER_COLOR, M.ChamberMini),
  el("recpair", { en: "Recording electrodes", fr: "Électrodes réceptrices", ar: "المسريان المستقبلان" }, { en: "Two electrodes further along, wired to the oscilloscope: they pick up the potential when the impulse passes.", fr: "Deux électrodes plus loin, reliées à l'oscilloscope : elles captent le potentiel au passage de l'influx.", ar: "مسريان أبعد موصولان براسم الاهتزاز: يلتقطان الكمون عند مرور السيالة." }, "#e5e5ea", M.RecPairMini),
  el("sciatic", { en: "Sciatic nerve (frog)", fr: "Nerf sciatique (grenouille)", ar: "العصب الوركي (الضفدع)" }, { en: "A bundle of thousands of fibres of different diameters, each with its own threshold: the thick ones answer the weakest shocks.", fr: "Un faisceau de milliers de fibres de diamètres différents, chacune avec son seuil : les grosses répondent aux chocs les plus faibles.", ar: "حزمة من آلاف الألياف مختلفة الأقطار لكل منها عتبتها: الألياف السميكة تستجيب لأضعف الصدمات." }, NERVE_COLOR, M.SciaticMini),
  el("nervesection", { en: "Section of the nerve (magnified)", fr: "Coupe du nerf (agrandie)", ar: "مقطع العصب (مكبر)" }, { en: "Each circle a fibre: it lights when it answers the shock. The stronger the shock, the more fibres are recruited.", fr: "Chaque cercle est une fibre : il s'allume quand elle répond au choc. Plus le choc est fort, plus de fibres sont recrutées.", ar: "كل دائرة ليف: تضيء عندما يستجيب للصدمة. كلما زادت شدة الصدمة جندت ألياف أكثر." }, NERVE_COLOR, M.NerveSectionMini),
  el("musclestrip", { en: "Muscle strip", fr: "Fragment de muscle", ar: "قطعة عضلية" }, { en: "A piece of muscle held at one end and stretched at the other: its spindles are the receptors here.", fr: "Un morceau de muscle tenu à un bout et étiré à l'autre : ses fuseaux sont ici les récepteurs.", ar: "قطعة عضلية مثبتة من طرف وتمطط من الطرف الآخر: مغازلها هي المستقبلات هنا." }, QUAD_COLOR, M.MuscleStripMini),
  el("weights", { en: "Weights", fr: "Masses", ar: "الأثقال" }, { en: "Hung by a thread over a pulley, they stretch the muscle: 10 g, 20 g, 40 g — a stronger and stronger stimulus.", fr: "Suspendues par un fil passant sur une poulie, elles étirent le muscle : 10 g, 20 g, 40 g — un stimulus de plus en plus fort.", ar: "تعلق بخيط يمر على بكرة فتمطط العضلة: 10 g و 20 g و 40 g — منبه يزداد شدة." }, WEIGHT_COLOR, M.WeightsMini),
];

/** the lesson's elements, for the next lessons that show the same things (the reflex's leg, the myelin…) */
export const NERVE_ELEMENTS: Record<string, ElementDef> = Object.fromEntries(els.map((e) => [e.id, e]));

export const nerveMessage: Lesson = {
  id: "nerve",
  title: { en: "The nerve message", fr: "Le message nerveux", ar: "الرسالة العصبية" },
  program: { en: "3AS · Unit 5 · 1", fr: "3AS · Unité 5 · 1", ar: "3 ثانوي · الوحدة 5 · 1" },
  duration: DURATION,
  phases: PHASES,
  root: "leg",
  levels: {
    leg: {
      id: "leg",
      name: { en: "The stretch reflex", fr: "Le réflexe myotatique", ar: "المنعكس العضلي" },
      unit: 0,
      // to the right of the scene: the recordings window opens on the left
      camera: { position: [-47.2, -2.6, 198], target: [-47.2, -4.6, 0], min: 20, max: 320 },
      anchors: {},
      Scene: ReflexScene,
    },
    bench: {
      id: "bench",
      name: { en: "Squid giant axon", fr: "Axone géant de calmar", ar: "المحور العملاق للحبار" },
      parent: "leg",
      unit: 0,
      camera: { position: [-9.5, 25, 70], target: [-9.5, 3.5, 0], min: 12, max: 160 },
      anchors: { membrane: [0, AXON_Y, 0], race: [6, AXON_Y, 0], stimbench: [-9.5, 1.5, 8.5] },
      Scene: BenchScene,
    },
    membrane: {
      id: "membrane",
      name: { en: "The axon's membrane", fr: "La membrane de l'axone", ar: "غشاء المحور" },
      parent: "bench",
      unit: 0,
      camera: { position: [-12.2, 4, 77], target: [-12.2, -1.2, 0], min: 12, max: 160 },
      anchors: {},
      Scene: MembraneScene,
    },
    race: {
      id: "race",
      name: { en: "Along the fibres", fr: "Le long des fibres", ar: "على طول الألياف" },
      parent: "bench",
      unit: 0,
      camera: { position: [-12.2, 6, 77], target: [-12.2, 0.8, 0], min: 12, max: 160 },
      anchors: {},
      Scene: RaceScene,
    },
    stimbench: {
      id: "stimbench",
      name: { en: "The stimulation bench", fr: "Le banc de stimulation", ar: "منصة التنبيه" },
      parent: "bench",
      unit: 0,
      camera: { position: [-1.5, 20, 51], target: [-1.5, 5.2, 0], min: 12, max: 160 },
      anchors: {},
      Scene: StimScene,
    },
  },
  elements: Object.fromEntries(els.map((e) => [e.id, e])),
  phaseLevel: PHASE_LEVEL,
  panels: [
    { id: "emg", name: EMG_TITLE, icon: "chart", levels: ["leg"], Panel: EmgPanel, from: span("reflex").start, table: emgOut },
    { id: "rest", name: REST_TITLE, icon: "chart", levels: ["bench", "membrane"], Panel: RestPanel, from: SWEEP.t0, until: span("action").start, table: restOut },
    { id: "ap", name: AP_TITLE, icon: "chart", levels: ["bench", "membrane"], Panel: ApPanel, from: span("action").start, until: span("propagation").start, table: apOut },
    { id: "race", name: RACE_TITLE, icon: "chart", levels: ["race"], Panel: RacePanel, from: span("propagation").start, table: raceOut },
    { id: "stim", name: STIM_TITLE, icon: "bench", levels: ["stimbench"], Panel: StimPanel, from: span("excitability").start, table: stimOut },
  ],
  experiments: [
    { id: "reflex", name: { en: "The knee-jerk", fr: "Le réflexe rotulien", ar: "المنعكس الرضفي" }, phase: "reflex", level: "leg" },
    { id: "resting", name: { en: "Measuring the resting potential", fr: "Mesure du potentiel de repos", ar: "قياس كمون الراحة" }, phase: "resting", level: "bench" },
    { id: "action", name: { en: "Recording an action potential", fr: "Enregistrement d'un potentiel d'action", ar: "تسجيل كمون العمل" }, phase: "action", level: "bench" },
    { id: "propagation", name: { en: "The propagation race", fr: "La course de la propagation", ar: "سباق انتقال السيالة" }, phase: "propagation", level: "race" },
    { id: "stim", name: { en: "The stimulation bench", fr: "Le banc de stimulation", ar: "منصة التنبيه" }, phase: "excitability", level: "stimbench" },
  ],
};
