// Photosynthesis, lesson 1 — the spectrum bench's state: the experiment chosen (absorption or Engelmann), what is in the
// cuvette and the wavelength read, the light on the alga; the absorbances measured, the curves scanned, the bacteria
// counted. While the bench is on, the scenes show the student's settings instead of the lesson's.

import { useSyncExternalStore } from "react";
import { clock } from "../../core/clock";
import { view } from "../../core/view";
import { absorbance, countFor, type Light, type Pigment } from "./spectra";
import { barsAt, cuvetteAt, curveAt, gatherAt, pigmentCurvesAt, span } from "./timing";

export const SPEC_BENCH = "spectrum";

export type Experiment = "absorb" | "engelmann";
export interface Measure {
  id: number;
  pigment: Pigment;
  lambda: number;
  a: number;
}
export interface Count {
  id: number;
  light: Light;
  counts: number[];
}
interface SpecState {
  exp: Experiment;
  pigment: Pigment;
  lambda: number;
  light: Light;
  measures: Measure[];
  scans: Pigment[];
  counts: Count[];
}
let state: SpecState = { exp: "absorb", pigment: "extract", lambda: 550, light: "spectrum", measures: [], scans: [], counts: [] };
let nextId = 1;
const subs = new Set<() => void>();

const benchOn = () => view.get().bench === SPEC_BENCH;
/** the view to the level of an experiment (the lesson's own following stops while the bench is on): Engelmann's slide
 *  lies under the optical bench */
function goTo(level: "spectrum" | "engelmann") {
  const v = view.get();
  if (v.level === level) return;
  if (level === "spectrum" && v.level === "engelmann") view.pullOut("spectrum");
  else view.dive(level, [0, 0, 0]);
}
/** the moment the bench shows its absorption settings at (the cuvette in, the curve drawn) */
const ABSORB_AT = () => span("curve").end - 0.05;

export const specStore = {
  get: () => state,
  subscribe(f: () => void) {
    subs.add(f);
    return () => void subs.delete(f);
  },
  set(patch: Partial<SpecState>) {
    state = { ...state, ...patch };
    subs.forEach((f) => f());
  },
  /** the bench takes over the absorption scene: the cuvette in, the student's settings shown */
  showAbsorb() {
    view.set({ bench: SPEC_BENCH });
    goTo("spectrum");
    clock.pause();
    clock.setRange(null);
    clock.seek(ABSORB_AT());
  },
  choose(patch: Partial<Pick<SpecState, "exp" | "pigment" | "lambda" | "light">>) {
    this.set(patch);
    if (patch.exp === "engelmann") this.lightOn();
    else if (patch.exp === "absorb" || patch.pigment || patch.lambda !== undefined) this.showAbsorb();
  },
  /** read the absorbance at the wavelength chosen */
  measure() {
    const m: Measure = { id: nextId++, pigment: state.pigment, lambda: state.lambda, a: Math.round(absorbance(state.pigment, state.lambda) * 100) / 100 };
    this.set({ measures: [...state.measures, m] });
    this.showAbsorb();
  },
  /** the whole curve of what is in the cuvette */
  scan() {
    if (!state.scans.includes(state.pigment)) this.set({ scans: [...state.scans, state.pigment] });
    this.showAbsorb();
  },
  clearAbsorb() {
    this.set({ measures: [], scans: [] });
  },
  /** light the alga with the light chosen: the bacteria gather again */
  lightOn() {
    const s = span("engelmann");
    view.set({ bench: SPEC_BENCH });
    goTo("engelmann");
    clock.pause();
    clock.setRange([s.start, s.end - 0.05]);
    clock.seek(s.start);
    clock.play();
  },
  /** count the bacteria along the filament under the light chosen */
  count() {
    this.set({ counts: [...state.counts, { id: nextId++, light: state.light, counts: countFor(state.light) }] });
  },
  removeCount(id: number) {
    this.set({ counts: state.counts.filter((c) => c.id !== id) });
  },
};
export const useSpec = () => useSyncExternalStore(specStore.subscribe, specStore.get, specStore.get);

/** what the absorption scene shows at t: what is in the cuvette, how far in, the curves on the board (each drawn so far),
 *  the points measured, the wavelength marked */
export function absorbView(t: number): { pigment: Pigment; inBeam: number; curves: { pigment: Pigment; drawn: number; strong: boolean }[]; points: Measure[]; marker: number | null } {
  if (benchOn()) {
    const curves = state.scans.map((p) => ({ pigment: p, drawn: 1, strong: true }));
    return { pigment: state.pigment, inBeam: 1, curves, points: state.measures, marker: state.lambda };
  }
  const k = pigmentCurvesAt(t);
  const curves: { pigment: Pigment; drawn: number; strong: boolean }[] = [{ pigment: "extract", drawn: curveAt(t), strong: true }];
  if (k > 0) for (const p of ["chla", "chlb", "caro"] as Pigment[]) curves.push({ pigment: p, drawn: k, strong: false });
  return { pigment: "extract", inBeam: cuvetteAt(t), curves, points: [], marker: null };
}

/** what Engelmann's slide shows at t: the light, how far the bacteria have gathered, the counts drawn on the board */
export function engelmannView(t: number): { light: Light; gather: number; bars: number; counts: number[] } {
  if (benchOn()) {
    // the student's light: the counts grow on the board as the bacteria gather
    return { light: state.light, gather: gatherAt(t), bars: gatherAt(t), counts: countFor(state.light) };
  }
  return { light: "spectrum", gather: gatherAt(t), bars: barsAt(t), counts: countFor("spectrum") };
}
