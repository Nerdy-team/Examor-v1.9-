// Every lesson of the lab, in the order of the lesson menu (the program's order: 2AS, then 3AS).

import type { Lesson } from "../core/lesson";
import { activation } from "./activation";
import { cellUnit } from "./cells";
import { dnaUnity } from "./dna";
import { geneticCode } from "./code";
import { proteinSynthesis } from "./proteins";
import { proteinStructure } from "./structure";
import { enzymeActivity } from "./enzymes";
import { immunityStyle } from "./immunity";
import { humoral } from "./humoral";
import { cellular } from "./cellular";
import { nerveMessage } from "./nerve";
import { selfNonSelf } from "./self";
import { synapseLesson } from "./synapse";
import { drugsLesson } from "./drugs";
import { photoStyle } from "./photo";
import { photo1Lesson } from "./photo1";
import { photo2Lesson } from "./photo2";

export const LESSONS: Lesson[] = [cellUnit, dnaUnity, proteinSynthesis, geneticCode, activation, proteinStructure, enzymeActivity, selfNonSelf, humoral, cellular, nerveMessage, synapseLesson, drugsLesson, photo1Lesson, photo2Lesson, photoStyle, immunityStyle];
