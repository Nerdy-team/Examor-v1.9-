// The summation bench's model: a motor neuron with two excitatory fibres (E1, E2) and one inhibitory (I). A shock on a
// fibre sends an impulse to its button (TRAVEL), and after the synaptic delay a postsynaptic potential starts in the
// cell body (an EPSP +9 mV, an IPSP −7 mV, each rising and fading over a few ms). The cell body adds them all; when the
// sum reaches the threshold (−55 mV) the hillock fires an action potential (then a short refractory time).
// The lesson plays one run per step (30 ms, slowed down: 3 ms a second); the student's runs play the same way.

import { ramp } from "../../core/math";
import { apMv } from "../nerve/timing";
import { span } from "./timing";

export type Fibre = "e1" | "e2" | "i";
export const FIBRES: Fibre[] = ["e1", "e2", "i"];
export interface SumShock {
  fibre: Fibre;
  ms: number;
}
export const SUM_MS = 30;
/** ms for the impulse to run along the fibre to its button, and until the postsynaptic potential starts */
export const TRAVEL = 1.6;
export const DELAY = 2.1;
export const TAU = 3;
export const PSP_MV: Record<Fibre, number> = { e1: 9, e2: 9, i: -7 };
export const REST = -70;
export const THRESH = -55;
export const REFRACT = 4.4;
/** a postsynaptic potential's shape, x ms after it starts (peak 1 at TAU) */
export const pspOf = (x: number) => (x <= 0 ? 0 : (x / TAU) * Math.exp(1 - x / TAU));
/** the sum of the postsynaptic potentials in the cell body (mV) — those begun since `from` (an action potential resets
 *  the membrane: the potentials that made it fire are spent) */
export function sumMv(shocks: SumShock[], ms: number, from = -Infinity): number {
  let v = REST;
  for (const s of shocks) if (s.ms + DELAY >= from) v += PSP_MV[s.fibre] * pspOf(ms - s.ms - DELAY);
  return v;
}
const FIRES = new WeakMap<SumShock[], number[]>();
/** when the motor neuron fires (ms) */
export function firesOf(shocks: SumShock[]): number[] {
  const hit = FIRES.get(shocks);
  if (hit) return hit;
  const out: number[] = [];
  let last = -Infinity;
  for (let i = 0; i <= SUM_MS * 100; i++) {
    const ms = i / 100;
    if (ms - last >= REFRACT && sumMv(shocks, ms, last) >= THRESH) {
      out.push(ms);
      last = ms;
    }
  }
  FIRES.set(shocks, out);
  return out;
}
/** the action potential under way at ms: how far into it (from the threshold; −1 none) */
export function spikeAt(shocks: SumShock[], ms: number): number {
  let x = -1;
  for (const f of firesOf(shocks)) if (ms >= f && ms - f < REFRACT + 0.6) x = ms - f;
  return x;
}
/** the cell body's potential, what the electrode records (mV) */
export function somaMv(shocks: SumShock[], ms: number): number {
  let last = -Infinity;
  for (const f of firesOf(shocks)) if (f <= ms) last = f;
  const x = spikeAt(shocks, ms);
  if (x < 0) return sumMv(shocks, ms, last);
  const a = x + 0.6;
  return apMv(a) + ramp(a, 3.2, 0.6 + REFRACT) * (sumMv(shocks, ms, last) - REST);
}
/** the highest the sum went, when it did not fire */
export function peakMv(shocks: SumShock[]): number {
  let m = REST;
  for (let i = 0; i <= SUM_MS * 20; i++) m = Math.max(m, sumMv(shocks, i / 20));
  return m;
}

// ── the lesson's runs ──
export type SumStep = "single" | "temporal" | "spatial" | "inhibit";
export const SUM_STEPS: SumStep[] = ["single", "temporal", "spatial", "inhibit"];
const sh = (fibre: Fibre, ...ms: number[]) => ms.map((m) => ({ fibre, ms: m }));
export const LESSON_SUM: Record<SumStep, SumShock[]> = {
  single: [...sh("e1", 3), ...sh("i", 15)],
  temporal: sh("e1", 1, 11, 18, 20),
  spatial: [...sh("e2", 2), ...sh("e1", 14), ...sh("e2", 14)],
  inhibit: [...sh("e1", 3, 15), ...sh("e2", 3, 15), ...sh("i", 15)],
};
/** each run starts a little after its step does, and plays 3 ms a second */
export const RUN_LEAD = 1.5;
export const MS_PER_S = 3;
/** when each step's result is told (ms into its run) */
export const RESULT_MS: Record<SumStep, number> = { single: 22, temporal: 25, spatial: 21, inhibit: 25 };
export function sumStepAt(t: number): SumStep | null {
  for (const id of SUM_STEPS) {
    const s = span(id);
    if (t >= s.start && t < s.end) return id;
  }
  return null;
}
/** the step whose time the student's runs play in */
export const BENCH_STEP: SumStep = "inhibit";
