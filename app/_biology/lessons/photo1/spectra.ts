// Photosynthesis, lesson 1 — light and the pigments, as numbers: the colour of each wavelength, how much each pigment
// absorbs (relative absorbance, 0 to 1, from the shape of the curves in the course: chlorophyll a peaks near 430 and
// 662 nm, chlorophyll b near 455 and 644 nm, the carotenoids between 420 and 490 nm), the crude extract as their mix, and
// Engelmann's bacteria: where they gather along a filament lit by a spectrum (or by one light), and how many in each band
// of colour.

import type { Tx } from "../../core/lesson";
import { rng } from "../../core/math";

export const L_MIN = 400;
export const L_MAX = 700;

export type Pigment = "solvent" | "extract" | "chla" | "chlb" | "caro";
export const PIGMENT_IDS: Pigment[] = ["solvent", "extract", "chla", "chlb", "caro"];
export type Light = "spectrum" | "white" | "red" | "green" | "blue";
export const LIGHTS: Light[] = ["spectrum", "white", "red", "green", "blue"];

const g = (l: number, c: number, s: number, h: number) => h * Math.exp(-((l - c) ** 2) / (2 * s * s));
const RAW: Record<Exclude<Pigment, "solvent" | "extract">, (l: number) => number> = {
  chla: (l) => g(l, 430, 13, 1) + g(l, 412, 16, 0.45) + g(l, 662, 10, 0.78) + g(l, 618, 14, 0.14) + g(l, 580, 20, 0.05),
  chlb: (l) => g(l, 455, 12, 1) + g(l, 430, 16, 0.35) + g(l, 644, 10, 0.58) + g(l, 598, 14, 0.1),
  caro: (l) => g(l, 450, 16, 0.85) + g(l, 478, 13, 1) + g(l, 425, 13, 0.55),
};
const mixRaw = (l: number) => 0.6 * RAW.chla(l) + 0.3 * RAW.chlb(l) + 0.35 * RAW.caro(l);
const peak = (f: (l: number) => number) => {
  let m = 0;
  for (let l = L_MIN; l <= L_MAX; l++) m = Math.max(m, f(l));
  return m;
};
const PEAK = { chla: peak(RAW.chla), chlb: peak(RAW.chlb), caro: peak(RAW.caro), extract: peak(mixRaw) };

/** how much a pigment absorbs at a wavelength (0 to 1) */
export function absorbance(p: Pigment, l: number): number {
  if (p === "solvent") return 0.02;
  if (p === "extract") return mixRaw(l) / PEAK.extract;
  return RAW[p](l) / PEAK[p];
}

/** the colour of a wavelength (the usual approximation), as 0–1 r, g, b */
export function wavelengthRGB(l: number): [number, number, number] {
  let r = 0;
  let gr = 0;
  let b = 0;
  if (l < 440) {
    r = -(l - 440) / 60;
    b = 1;
  } else if (l < 490) {
    gr = (l - 440) / 50;
    b = 1;
  } else if (l < 510) {
    gr = 1;
    b = -(l - 510) / 20;
  } else if (l < 580) {
    r = (l - 510) / 70;
    gr = 1;
  } else if (l < 645) {
    r = 1;
    gr = -(l - 645) / 65;
  } else r = 1;
  // dimmer at the two ends of the visible
  const k = l < 420 ? 0.4 + (0.6 * (l - 380)) / 40 : l > 680 ? 0.4 + (0.6 * (700 - l)) / 20 : 1;
  const f = Math.max(0.35, Math.min(1, k));
  return [Math.max(0, r) * f, Math.max(0, gr) * f, Math.max(0, b) * f];
}
export const wavelengthHex = (l: number) => {
  const [r, gr, b] = wavelengthRGB(l);
  const h = (v: number) =>
    Math.round(v * 255)
      .toString(16)
      .padStart(2, "0");
  return `#${h(r)}${h(gr)}${h(b)}`;
};

/** the bands of colour, for counting the bacteria */
export const REGIONS: { id: string; from: number; to: number; name: Tx }[] = [
  { id: "violet", from: 400, to: 450, name: { en: "Violet", fr: "Violet", ar: "بنفسجي" } },
  { id: "blue", from: 450, to: 500, name: { en: "Blue", fr: "Bleu", ar: "أزرق" } },
  { id: "green", from: 500, to: 560, name: { en: "Green", fr: "Vert", ar: "أخضر" } },
  { id: "yellow", from: 560, to: 590, name: { en: "Yellow", fr: "Jaune", ar: "أصفر" } },
  { id: "orange", from: 590, to: 630, name: { en: "Orange", fr: "Orange", ar: "برتقالي" } },
  { id: "red", from: 630, to: 700, name: { en: "Red", fr: "Rouge", ar: "أحمر" } },
];
export const regionOf = (l: number) => Math.min(REGIONS.length - 1, Math.max(0, REGIONS.findIndex((r) => l < r.to)));
/** the crude extract's mean absorbance over a band */
export function meanAbsorbance(p: Pigment, from: number, to: number): number {
  let s = 0;
  for (let l = from; l <= to; l++) s += absorbance(p, l);
  return s / (to - from + 1);
}

/** the wavelengths a single light holds (spectrum: all, spread along the filament) */
export const LIGHT_BAND: Record<Light, [number, number]> = { spectrum: [400, 700], white: [400, 700], red: [620, 700], green: [500, 570], blue: [420, 490] };
/** the colour a single light is drawn in */
export const LIGHT_COLOR: Record<Light, string> = { spectrum: "#ffffff", white: "#fff8e8", red: "#ff3b30", green: "#34c759", blue: "#3a6bff" };

/** how strongly the bacteria gather under a light (the alga's O₂: what its pigments absorb of that light) */
export function strengthOf(light: Light): number {
  if (light === "spectrum") return 0.9;
  const [a, b] = LIGHT_BAND[light];
  return 0.15 + 0.8 * Math.min(1, meanAbsorbance("extract", a, b) / meanAbsorbance("extract", 420, 490));
}

/** along the filament: x from −HALF to +HALF, violet to red */
export const HALF = 20;
export const lambdaAt = (x: number) => L_MIN + ((x + HALF) / (2 * HALF)) * (L_MAX - L_MIN);
export const xAt = (l: number) => -HALF + ((l - L_MIN) / (L_MAX - L_MIN)) * 2 * HALF;

export interface Bacterium {
  /** where it swims before the light (home) */
  h: [number, number, number];
  /** where it goes when it gathers (near the filament) */
  g: [number, number, number];
  /** it gathers (the light is strong enough for it) */
  goes: boolean;
  /** its own wiggle */
  ph: number;
}
export const N_BACTERIA = 320;
/** the filament's radius (the bacteria gather just outside it) */
export const FILAMENT_R = 2.6;

const cache = new Map<Light, Bacterium[]>();
/** the bacteria of the slide under a light (the same each time) */
export function bacteriaFor(light: Light): Bacterium[] {
  const hit = cache.get(light);
  if (hit) return hit;
  const r = rng(91);
  // where along the filament the O₂ is given off: under the spectrum, as the extract absorbs each colour
  const dens = (x: number) => (light === "spectrum" ? 0.04 + absorbance("extract", lambdaAt(x)) : 1);
  const xs: number[] = [];
  const cdf: number[] = [];
  let s = 0;
  for (let x = -HALF; x <= HALF; x += 0.1) {
    s += dens(x);
    xs.push(x);
    cdf.push(s);
  }
  const pick = (u: number) => {
    const v = u * s;
    let i = 0;
    while (i < cdf.length - 1 && cdf[i] < v) i++;
    return xs[i];
  };
  const k = strengthOf(light);
  const out: Bacterium[] = [];
  for (let i = 0; i < N_BACTERIA; i++) {
    const h: [number, number, number] = [(r() - 0.5) * 2 * (HALF + 2), (r() - 0.5) * 16, (r() - 0.5) * 10];
    const a = r() * Math.PI * 2;
    const d = FILAMENT_R + 0.4 + r() * 1.6;
    const gx = pick(r());
    out.push({ h, g: [gx, Math.cos(a) * d, Math.sin(a) * d], goes: r() < k, ph: r() * Math.PI * 2 });
  }
  cache.set(light, out);
  return out;
}

/** the bacteria counted along the filament in each band of colour, once gathered */
export function countFor(light: Light): number[] {
  const n = REGIONS.map(() => 0);
  for (const b of bacteriaFor(light)) if (b.goes) n[regionOf(lambdaAt(b.g[0]))]++;
  return n;
}
