// Photosynthesis, lesson 2 — Hill's experiment as numbers. Isolated chloroplasts (their stroma lost) in a stirred cell
// without CO₂, an O₂ probe in it. O₂ is given off only while there is light AND an electron acceptor (Fe³⁺,
// ferricyanide) left to take the electrons from water; each dose of Fe³⁺ is used up as it is reduced to Fe²⁺. CO₂
// changes nothing here (the enzymes that use it were in the stroma). No mitochondria: no O₂ used in the dark.

export type HillKind = "light" | "dark" | "fe" | "co2";
export interface HillEvent {
  /** minute of the run */
  at: number;
  kind: HillKind;
}
export const RUN_MIN = 12;
export const O2_START = 6;
/** mg/L of O₂ a minute while lit with Fe³⁺ left */
const RATE = 0.25;
/** Fe³⁺ in one dose, in mg/L of O₂ it can let be given off (4 Fe³⁺ take the 4 e⁻ of one O₂) */
const DOSE = 1;

export interface HillState {
  o2: number;
  /** Fe³⁺ left (0 to 1 dose-worth and more) */
  fe: number;
  /** Fe²⁺ made so far (in doses) */
  fe2: number;
  light: boolean;
  co2: boolean;
  /** O₂ being given off now */
  rising: boolean;
}

const STEP = 0.02;

/** the state of the cell at a minute of a run, the events applied in order */
export function hillAt(events: HillEvent[], min: number): HillState {
  const ev = [...events].sort((a, b) => a.at - b.at);
  const s: HillState = { o2: O2_START, fe: 0, fe2: 0, light: false, co2: false, rising: false };
  let i = 0;
  const apply = (upTo: number) => {
    while (i < ev.length && ev[i].at <= upTo) {
      const e = ev[i++];
      if (e.kind === "light") s.light = true;
      else if (e.kind === "dark") s.light = false;
      else if (e.kind === "fe") s.fe += DOSE;
      else s.co2 = true;
    }
  };
  apply(0);
  for (let t = 0; t < min - 1e-9; t += STEP) {
    const dt = Math.min(STEP, min - t);
    apply(t);
    if (s.light && s.fe > 1e-6) {
      const d = Math.min(RATE * dt, s.fe);
      s.o2 += d;
      s.fe -= d;
      s.fe2 += d;
    }
  }
  apply(min);
  s.rising = s.light && s.fe > 1e-6;
  return s;
}

/** the curve of a run up to a minute: [minute, O₂] points */
export function hillCurve(events: HillEvent[], min: number, n = 120): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const m = (min * i) / n;
    out.push([m, hillAt(events, m).o2]);
  }
  return out;
}

/** the lesson's own run: light on at 2 min, Fe³⁺ at 5, dark at 9 */
export const FILM_EVENTS: HillEvent[] = [
  { at: 2, kind: "light" },
  { at: 5, kind: "fe" },
  { at: 9, kind: "dark" },
];

export interface Segment {
  from: number;
  to: number;
  light: boolean;
  fe: boolean;
  co2: boolean;
  /** O₂ given off over the segment (mg/L) */
  dO2: number;
}
/** a run cut where something changed: the conditions in each part and the O₂ given off in it */
export function segments(events: HillEvent[], upTo = RUN_MIN): Segment[] {
  const cuts = [0, ...events.map((e) => e.at).filter((a) => a > 0 && a < upTo), upTo].sort((a, b) => a - b);
  const out: Segment[] = [];
  for (let i = 1; i < cuts.length; i++) {
    const a = cuts[i - 1];
    const b = cuts[i];
    if (b - a < 0.05) continue;
    const sa = hillAt(events, a + 1e-6);
    const sb = hillAt(events, b);
    out.push({ from: a, to: b, light: sa.light, fe: sa.fe > 1e-6, co2: sa.co2, dO2: Math.round((sb.o2 - sa.o2) * 100) / 100 });
  }
  return out;
}
