// The dose bench's state: the doses chosen, the student's runs (the newest played on the bench), the results kept. While
// the bench is on, the student's run replaces the lesson's.

import { useSyncExternalStore } from "react";
import { clock } from "../../core/clock";
import { view } from "../../core/view";
import { BENCH_STEPS, type BenchStep, benchStepAt, span } from "./timing";

export const DOSE_BENCH = "dosebenchrun";
export interface DoseRun {
  id: number;
  m: number;
  n: number;
  lesson?: boolean;
}
interface DoseState {
  m: number;
  n: number;
  runs: DoseRun[];
  results: DoseRun[];
}
let state: DoseState = { m: 1, n: 0, runs: [], results: [] };
let nextId = 1;
const subs = new Set<() => void>();
/** the lesson's own runs: no drug, morphine, morphine and naloxone */
export const LESSON_DOSE: Record<BenchStep, { m: number; n: number }> = { benchnone: { m: 0, n: 0 }, benchmorph: { m: 2, n: 0 }, benchnalox: { m: 2, n: 2 } };
const BENCH_STEP: BenchStep = BENCH_STEPS[BENCH_STEPS.length - 1];

export const doseStore = {
  get: () => state,
  subscribe(f: () => void) {
    subs.add(f);
    return () => void subs.delete(f);
  },
  set(patch: Partial<DoseState>) {
    state = { ...state, ...patch };
    subs.forEach((f) => f());
  },
  /** play the doses chosen on the bench */
  run() {
    const r: DoseRun = { id: nextId++, m: state.m, n: state.n };
    this.set({ runs: [...state.runs.slice(-4), r] });
    const s = span(BENCH_STEP);
    view.set({ bench: DOSE_BENCH });
    clock.pause();
    clock.setRange([s.start, s.end - 0.05]);
    clock.seek(s.start);
    clock.play();
  },
  keep() {
    const r = state.runs[state.runs.length - 1];
    if (!r || state.results.some((x) => x.id === r.id)) return;
    this.set({ results: [...state.results, r] });
  },
  remove(id: number) {
    this.set({ results: state.results.filter((r) => r.id !== id) });
  },
};
export const useDose = () => useSyncExternalStore(doseStore.subscribe, doseStore.get, doseStore.get);

/** the run at t: its doses, the moment its step starts, and whether it is the student's */
export function doseRunAt(t: number): { m: number; n: number; at: number; bench: boolean } | null {
  if (view.get().bench === DOSE_BENCH && state.runs.length) {
    const last = state.runs[state.runs.length - 1];
    return { m: last.m, n: last.n, at: span(BENCH_STEP).start, bench: true };
  }
  const st = benchStepAt(t);
  return st ? { ...LESSON_DOSE[st], at: span(st).start, bench: false } : null;
}
/** clock, bench store and view together: what the run depends on */
export function subscribeRun(f: () => void) {
  const a = clock.subscribe(f);
  const b = doseStore.subscribe(f);
  const c = view.subscribe(f);
  return () => {
    a();
    b();
    c();
  };
}
/** the lesson's runs, for the results when none is kept */
export const LESSON_DOSE_RUNS: DoseRun[] = BENCH_STEPS.map((s, i) => ({ id: -1 - i, ...LESSON_DOSE[s], lesson: true }));
