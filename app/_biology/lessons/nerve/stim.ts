// The stimulation bench's physiology (simplified, the classic values of the course): one fibre, a whole nerve, a
// receptor. One fibre answers all or nothing: below its threshold nothing (only the shock's artefact), at or above it
// the same action potential (+30 mV). The threshold is lower for longer shocks (rheobase, chronaxie). A second shock
// soon after the first finds the fibre refractory: none at all (absolute), or a smaller one needing a stronger shock
// (relative). A nerve is many fibres with different thresholds (the thick ones lowest): its global potential grows with
// the intensity as more fibres are recruited, until all answer. A receptor codes the strength of its stimulus in the
// frequency of its action potentials, all the same size.

import { apMv } from "./timing";

export type Prep = "fibre" | "nerve" | "receptor";
export interface Shock {
  prep: Prep;
  /** intensity (V), length (ms), one or two shocks, the gap between them (ms) */
  volts: number;
  dur: number;
  shocks: 1 | 2;
  gap: number;
  /** the receptor's stretch (g) */
  weight: number;
}

export const RHEOBASE = 1.0;
export const CHRONAXIE = 0.25;
export const DURATIONS = [0.1, 0.3, 1];
export const WEIGHTS = [0, 10, 20, 40];
export const V_MAX = 6;
/** the fibre's threshold for a shock of this length (V) */
export const threshold = (dur: number) => RHEOBASE * (1 + CHRONAXIE / dur);

/** the refractory periods after an action potential (ms from its shock) */
export const ABSOLUTE = 1.5;
export const RELATIVE = 4.5;
/** how excitable the fibre is again after `gap` ms: 0 not at all, rising to 1 */
export const recovery = (gap: number) => (gap < ABSOLUTE ? 0 : gap >= RELATIVE ? 1 : (gap - ABSOLUTE) / (RELATIVE - ABSOLUTE));

/** where the shock happens on the sweep, and how long the impulse takes from S to R (ms) */
export const SHOCK_MS = 1;
const LATENCY = 0.6;
export const SWEEP_MS = 8;

/** one fibre's answer: an action potential for each shock (its size 0 … 1), and the trace on the sweep (mV) */
export function fibreAnswer(s: Shock): { spikes: number[]; mv: (ms: number) => number } {
  const th = threshold(s.dur);
  const first = s.volts >= th ? 1 : 0;
  let second = 0;
  if (s.shocks === 2) {
    if (!first) second = s.volts >= th ? 1 : 0;
    else {
      const k = recovery(s.gap);
      second = k > 0 && s.volts >= th * (1 + 2 * (1 - k)) ? 0.55 + 0.45 * k : 0;
    }
  }
  const spikes = s.shocks === 2 ? [first, second] : [first];
  const at = [SHOCK_MS, SHOCK_MS + s.gap];
  const mv = (ms: number) => {
    let v = -70;
    spikes.forEach((a, i) => {
      v += artefactAt(ms - at[i], s.volts);
      if (a > 0) v += (apMv(ms - at[i] - LATENCY + 0.5) + 70) * a;
    });
    return v;
  };
  return { spikes, mv };
}
/** the shock's own blip on the trace (bigger for a stronger shock) */
export function artefactAt(dms: number, volts: number) {
  if (dms < 0 || dms > 0.25) return 0;
  return (volts * 6) * Math.sin((dms / 0.25) * Math.PI * 2) * (1 - dms / 0.25);
}

/** the nerve's fibres: diameter (µm) and threshold at 1 ms (V), the thick ones first; drawn in a magnified section */
export const NERVE_FIBRES: { d: number; th: number; x: number; y: number }[] = (() => {
  const out: { d: number; th: number; x: number; y: number }[] = [];
  const n = 26;
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1);
    const d = 16 - 13 * Math.pow(u, 0.8);
    const th = 1.1 + 3.4 * Math.pow(u, 1.3);
    // spread in a disc (golden angle), not in order of size
    const r = Math.sqrt(((i * 7919) % n) / n) * 0.86;
    const a = i * 2.39996;
    out.push({ d, th, x: r * Math.cos(a), y: r * Math.sin(a) });
  }
  return out;
})();
export const NERVE_MAX_MV = 3;
/** the fibres of the nerve answering a shock (their indices), and the global potential's height (mV) */
export function nerveAnswer(s: Shock): { fibres: number[]; amp: number; mv: (ms: number) => number } {
  const k = threshold(s.dur) / threshold(1);
  const fibres = NERVE_FIBRES.map((f, i) => (s.volts >= f.th * k ? i : -1)).filter((i) => i >= 0);
  const total = NERVE_FIBRES.reduce((a, f) => a + f.d, 0);
  const amp = (NERVE_MAX_MV * fibres.reduce((a, i) => a + NERVE_FIBRES[i].d, 0)) / total;
  const mv = (ms: number) => {
    const d = ms - SHOCK_MS;
    const blip = artefactAt(d, s.volts) * 0.04;
    // the impulses of thick (fast) and thin (slow) fibres reach R at slightly different times: a broad wave
    let v = 0;
    for (const i of fibres) {
      const f = NERVE_FIBRES[i];
      const lat = 0.9 + 18 / (f.d + 6) * 0.25;
      const x = (d - lat) / 0.45;
      v += x > -3 && x < 3 ? Math.exp(-x * x) * (f.d / total) * NERVE_MAX_MV : 0;
    }
    return v + blip;
  };
  return { fibres, amp, mv };
}

/** the receptor (a muscle spindle stretched by a weight): the frequency of its action potentials (Hz) */
export const frequency = (weight: number) => 1.75 * weight;
/** the receptor's sweep: 1 s, the stretch held from 0.2 to 0.9 s; the spikes' times (s) */
export const STRETCH = [0.2, 0.9];
export function receptorSpikes(weight: number): number[] {
  const f = frequency(weight);
  if (f <= 0) return [];
  const out: number[] = [];
  // a little faster at the start of the stretch (the dynamic part), then steady
  for (let t = STRETCH[0] + 0.01; t < STRETCH[1]; ) {
    out.push(t);
    const k = 1 + 0.6 * Math.exp(-(t - STRETCH[0]) / 0.08);
    t += 1 / (f * k);
  }
  return out;
}

/** what one run gave, in words for the results (an action potential's height, the nerve's height, the frequency) */
export function responseOf(s: Shock): { kind: "none" | "ap" | "small" | "mv" | "hz"; value: number; second?: "none" | "small" | "ap" } {
  if (s.prep === "receptor") return { kind: "hz", value: Math.round(frequency(s.weight)) };
  if (s.prep === "nerve") return { kind: "mv", value: Math.round(nerveAnswer(s).amp * 10) / 10 };
  const a = fibreAnswer(s);
  const second = s.shocks === 2 ? (a.spikes[1] === 0 ? "none" : a.spikes[1] < 1 ? "small" : "ap") : undefined;
  return { kind: a.spikes[0] ? "ap" : "none", value: a.spikes[0] ? 30 : -70, second };
}
