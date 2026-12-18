// The summation bench's state: the shocks being placed (on the three fibres' time lines), the student's last runs (the
// newest played on the bench, the ones before kept faint on the screen for comparing), the results kept. While the bench
// is on, the student's runs replace the lesson's.

import { useSyncExternalStore } from "react";
import { clock } from "../../core/clock";
import { view } from "../../core/view";
import { BENCH_STEP, type Fibre, LESSON_SUM, RUN_LEAD, type SumShock, SUM_MS, SUM_STEPS, sumStepAt } from "./sum";
import { span } from "./timing";

export const SUM_BENCH = "sumbench";
/** at most this many shocks on one fibre */
export const MAX_SHOCKS = 8;

export interface SumRun {
  id: number;
  shocks: SumShock[];
  lesson?: boolean;
}
interface SumState {
  draft: SumShock[];
  runs: SumRun[];
  results: SumRun[];
}
let state: SumState = { draft: [], runs: [], results: [] };
let nextId = 1;
const subs = new Set<() => void>();
const sorted = (s: SumShock[]) => [...s].sort((a, b) => a.ms - b.ms || a.fibre.localeCompare(b.fibre));

export const sumStore = {
  get: () => state,
  subscribe(f: () => void) {
    subs.add(f);
    return () => void subs.delete(f);
  },
  set(patch: Partial<SumState>) {
    state = { ...state, ...patch };
    subs.forEach((f) => f());
  },
  setDraft(shocks: SumShock[]) {
    this.set({ draft: sorted(shocks) });
  },
  /** a shock placed at ms on a fibre — or the one already there taken away */
  toggle(fibre: Fibre, ms: number) {
    const m = Math.min(SUM_MS - 4, Math.max(0, Math.round(ms * 2) / 2));
    const near = state.draft.find((s) => s.fibre === fibre && Math.abs(s.ms - m) < 0.8);
    if (near) return this.setDraft(state.draft.filter((s) => s !== near));
    if (state.draft.filter((s) => s.fibre === fibre).length >= MAX_SHOCKS) return;
    this.setDraft([...state.draft, { fibre, ms: m }]);
  },
  clear() {
    this.setDraft([]);
  },
  /** play the shocks placed on the bench */
  run() {
    const r: SumRun = { id: nextId++, shocks: state.draft };
    this.set({ runs: [...state.runs.slice(-2), r] });
    const s = span(BENCH_STEP);
    view.set({ bench: SUM_BENCH });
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
export const useSum = () => useSyncExternalStore(sumStore.subscribe, sumStore.get, sumStore.get);

/** the run at t: its shocks, the moment its 0 ms is played, the runs before it (faint) and whether it is the student's */
export function runAt(t: number): { shocks: SumShock[]; at: number; past: SumShock[][]; bench: boolean } | null {
  if (view.get().bench === SUM_BENCH && state.runs.length) {
    const last = state.runs[state.runs.length - 1];
    return { shocks: last.shocks, at: span(BENCH_STEP).start + RUN_LEAD, past: state.runs.slice(0, -1).map((r) => r.shocks), bench: true };
  }
  const step = sumStepAt(t);
  if (!step) return null;
  return { shocks: LESSON_SUM[step], at: span(step).start + RUN_LEAD, past: [], bench: false };
}
/** the lesson's runs, for the results when none is kept */
export const LESSON_RUNS: SumRun[] = SUM_STEPS.map((s, i) => ({ id: -1 - i, shocks: LESSON_SUM[s], lesson: true }));
