// The stimulation bench's state: the settings being chosen, the student's last runs (shown on the oscilloscope, the
// newest drawn as the bench plays, the ones before kept faint for comparing), the results kept. While the bench is on,
// the student's runs replace the lesson's.

import { useSyncExternalStore } from "react";
import { clock } from "../../core/clock";
import { view } from "../../core/view";
import type { Prep, Shock } from "./stim";
import { LESSON_RUNS, span, type StimRun, stimStepAt } from "./timing";

export const BENCH = "stim";
/** the stretch of the lesson each kind of run is played in */
const STEP_OF: Record<Prep, string> = { fibre: "allornone", nerve: "recruitment", receptor: "coding" };
const START = 0.8;

export interface StimRow extends Shock {
  id: number;
  lesson?: boolean;
}
interface StimState {
  draft: Shock;
  /** the student's runs, the newest last (only those of the newest one's kind are shown) */
  runs: (Shock & { id: number })[];
  results: StimRow[];
}
let state: StimState = {
  draft: { prep: "fibre", volts: 1.5, dur: 1, shocks: 1, gap: 3, weight: 20 },
  runs: [],
  results: [],
};
let nextId = 1;
const subs = new Set<() => void>();

export const stimStore = {
  get: () => state,
  subscribe(f: () => void) {
    subs.add(f);
    return () => void subs.delete(f);
  },
  set(patch: Partial<StimState>) {
    state = { ...state, ...patch };
    subs.forEach((f) => f());
  },
  setDraft(patch: Partial<Shock>) {
    this.set({ draft: { ...state.draft, ...patch } });
  },
  /** give the shock (or hang the weight) with the settings chosen */
  run() {
    const r = { ...state.draft, id: nextId++ };
    if (r.prep !== "fibre") r.shocks = 1;
    const same = state.runs.filter((x) => x.prep === r.prep).slice(-4);
    this.set({ runs: [...same, r] });
    const s = span(STEP_OF[r.prep]);
    view.set({ bench: BENCH });
    clock.pause();
    clock.setRange([s.start, s.end - 0.05]);
    clock.seek(s.start);
    clock.play();
  },
  /** the newest run, added to the results */
  keep() {
    const r = state.runs[state.runs.length - 1];
    if (!r || state.results.some((x) => x.id === r.id)) return;
    this.set({ results: [...state.results, { ...r }] });
  },
  remove(id: number) {
    this.set({ results: state.results.filter((r) => r.id !== id) });
  },
};
export const useStim = () => useSyncExternalStore(stimStore.subscribe, stimStore.get, stimStore.get);

const shockOf = (r: StimRun): Shock => ({ prep: r.prep, volts: r.volts, dur: r.dur, shocks: r.shocks, gap: r.gap, weight: r.weight });

/** the runs on the oscilloscope at t: each with the moment it starts (−∞: already drawn) — the student's on the bench,
 *  else the lesson's own in the step being played */
export function runsAt(t: number): { shock: Shock; at: number }[] {
  if (view.get().bench === BENCH && state.runs.length) {
    const last = state.runs[state.runs.length - 1];
    const s = span(STEP_OF[last.prep]);
    return state.runs.map((r, i) => ({ shock: r, at: i === state.runs.length - 1 ? s.start + START : -Infinity }));
  }
  const step = stimStepAt(t);
  if (!step) return [];
  return LESSON_RUNS[step].filter((r) => r.at <= t).map((r) => ({ shock: shockOf(r), at: r.at }));
}
/** what is on the bench at t: a fibre, the nerve or the receptor */
export function prepAt(t: number): Prep {
  const runs = runsAt(t);
  if (runs.length) return runs[runs.length - 1].shock.prep;
  const step = stimStepAt(t);
  return step === "recruitment" ? "nerve" : step === "coding" ? "receptor" : "fibre";
}
/** the lesson's own runs once the lesson has played them (in the results) */
export const lessonRows = (t: number): StimRow[] =>
  Object.values(LESSON_RUNS)
    .flat()
    .filter((r) => r.at <= t)
    .map((r, i) => ({ ...shockOf(r), id: -1 - i, lesson: true }));
