import type { Phase, Scope } from "../../core/lesson";
import { ramp } from "../../core/math";

// The cell, structural unit (2AS): the lesson's time line (seconds at ×1). As in the program: living beings of every kind
// are made of cells of many shapes; under the light microscope, once stained, every cell shows one plan (a cell membrane
// around a cytoplasm holding the genetic material, inside a nucleus in eukaryotes); under the electron microscope, the
// organelles (an inner system of membranes: compartments); then the organelles at work.

export const DURATION = 120;

/** the opening: a light microscope on the bench, then the view dives down its eyepiece (over by T_DIVE) */
export const T_DIVE = 4;
/** the microscope's lamp lights, then the dive into the eyepiece's lens (it fills the view in black at its end) */
export const T_LAMP: [number, number] = [0.3, 0.8];
export const T_INTO: [number, number] = [1.6, 3.8];

export const PHASES: Phase[] = [
  {
    id: "beings",
    start: 0,
    end: 14,
    name: { en: "Living beings: cells of many shapes", fr: "Les êtres vivants : des cellules de formes variées", ar: "الكائنات الحية: خلايا بأشكال متنوعة" },
    short: { en: "Living beings", fr: "Êtres vivants", ar: "الكائنات الحية" },
    steps: [
      { id: "scope", start: 0, end: T_DIVE, name: { en: "Looking through a light microscope", fr: "Observer au microscope optique", ar: "الملاحظة بالمجهر الضوئي" } },
      { id: "shapes", start: T_DIVE, end: 14, name: { en: "Cells of many shapes", fr: "Des cellules de formes variées", ar: "خلايا بأشكال متنوعة" } },
    ],
  },
  {
    id: "light",
    start: 14,
    end: 44,
    name: { en: "Light microscope: one common plan", fr: "Microscope optique : un plan commun", ar: "المجهر الضوئي: مخطط بنائي مشترك" },
    short: { en: "Light microscope", fr: "Microscope optique", ar: "المجهر الضوئي" },
  },
  {
    id: "electron",
    start: 44,
    end: 80,
    name: { en: "Electron microscope: the organelles", fr: "Microscope électronique : les organites", ar: "المجهر الإلكتروني: العضيات" },
    short: { en: "Electron microscope", fr: "Microscope électronique", ar: "المجهر الإلكتروني" },
    steps: [
      { id: "organelles", start: 44, end: 66, name: { en: "The organelles", fr: "Les organites", ar: "العضيات" } },
      {
        id: "compart",
        start: 66,
        end: 80,
        name: { en: "Compartments bounded by membranes", fr: "Des compartiments limités par des membranes", ar: "البنية الحجيرية: عضيات محاطة بأغشية" },
      },
    ],
  },
  {
    id: "work",
    start: 80,
    end: 120,
    name: { en: "The organelles at work", fr: "Les organites au travail", ar: "عمل العضيات" },
    short: { en: "At work", fr: "Au travail", ar: "عمل العضيات" },
    steps: [
      { id: "w-nucleus", start: 80, end: 87, name: { en: "The nucleus directs the cell", fr: "Le noyau dirige la cellule", ar: "النواة تتحكم في نشاط الخلية" } },
      {
        id: "w-protein",
        start: 87,
        end: 95,
        name: { en: "Ribosomes and reticulum: proteins are made", fr: "Ribosomes et réticulum : fabrication des protéines", ar: "الريبوزومات والشبكة الهيولية: تركيب البروتين" },
      },
      { id: "w-golgi", start: 95, end: 103, name: { en: "Golgi apparatus: secretion", fr: "Appareil de Golgi : sécrétion", ar: "جهاز غولجي: الإفراز" } },
      { id: "w-mito", start: 103, end: 111, name: { en: "Mitochondria: energy", fr: "Mitochondries : l'énergie", ar: "الميتوكوندري: إنتاج الطاقة" } },
      {
        id: "w-chloro",
        start: 111,
        end: 120,
        name: { en: "Chloroplasts: photosynthesis (plant cells)", fr: "Chloroplastes : photosynthèse (cellules végétales)", ar: "الصانعات الخضراء: التركيب الضوئي (الخلية النباتية)" },
      },
    ],
  },
];

const at = (id: string) => PHASES.find((p) => p.id === id)!;
export const T_LIGHT = at("light").start;
export const T_ELECTRON = at("electron").start;
export const T_WORK = at("work").start;

/** the microscope of each moment: light until the electron microscope's phase */
export const scopeAt = (t: number): Scope => (t < T_ELECTRON ? "light" : "electron");

/** the specimens come in one after the other, once the view is through the eyepiece */
export const specimenIn = (i: number, t: number) => ramp(t, T_DIVE + 0.2 + i * 1.5, T_DIVE + 1.8 + i * 1.5);
/** when each specimen is named */
export const specimenNamed = (i: number) => T_DIVE + 1 + i * 1.5;

/** the stain spreads (light microscope) */
export const T_STAIN: [number, number] = [15, 19];
export const stainAt = (t: number) => ramp(t, T_STAIN[0], T_STAIN[1]);

/** when each part is named under the light microscope */
export const NAMED: Record<string, number> = {
  membrane: 20,
  cytoplasm: 22.5,
  nucleus: 25,
  macronucleus: 25,
  micronucleus: 26,
  wall: 27.5,
  cellwall: 27.5,
  cilia: 27.5,
  vacuole: 30,
  cvacuole: 30,
  fvacuole: 31,
  chloroplast: 32.5,
  groove: 34,
  bud: 34,
  pyrenoid: 35,
};

/** when each organelle comes into view under the electron microscope (before that phase, switching to the electron
 *  microscope shows them all) */
export const SHOWN: Record<string, number> = {
  envelope: 46,
  pore: 46,
  chromatin: 48,
  nucleolus: 48,
  rer: 51,
  ribosome: 51,
  ser: 54,
  golgi: 57,
  mito: 60,
  centrosome: 63,
  capsule: 46,
  ringdna: 48,
};
/** then the compartments: every organelle bounded by a membrane lit in turn */
export const T_COMPART: [number, number] = [66, 79];
export const LIT_ORDER = ["nucleus", "rer", "golgi", "mito", "vacuole", "chloroplast"];
const LIT_STEP = 2;

/** how much an organelle is lit at time t: in turn during the compartments, then each one while it is at work */
export function litAt(id: string, t: number): number {
  let k = 0;
  const i = LIT_ORDER.indexOf(id);
  if (i >= 0) {
    const a = T_COMPART[0] + 0.5 + i * LIT_STEP;
    k = Math.max(k, ramp(t, a, a + 0.5) * (1 - ramp(t, a + LIT_STEP, a + LIT_STEP + 0.5)));
  }
  const w = WORK[id];
  if (w) k = Math.max(k, 0.7 * ramp(t, w[0], w[0] + 0.6) * (1 - ramp(t, w[1] - 0.6, w[1])));
  return k;
}

/** each organelle at work (its step) */
export const WORK: Record<string, [number, number]> = {
  nucleus: [80, 87],
  pore: [80, 87],
  ribosome: [87, 95],
  rer: [87, 95],
  golgi: [95, 103],
  mito: [103, 111],
  chloroplast: [111, 120],
};

/** how far an organelle has come into view at time t */
export function shownAt(id: string, t: number): number {
  const a = SHOWN[id];
  if (a === undefined || t < T_ELECTRON) return 1;
  return ramp(t, a, a + 1.5);
}
