// Photosynthesis, lesson 2 — the Hill bench's state: the student's run (the events clicked while it goes, at the
// minute they were clicked), and the parts of runs kept for the table. While the bench is on, the scene shows the
// student's run instead of the lesson's.

import { useSyncExternalStore } from "react";
import { clock } from "../../core/clock";
import { view } from "../../core/view";
import { FILM_EVENTS, type HillEvent, type HillKind, RUN_MIN, type Segment, segments } from "./hill";
import { hillMinAt, span } from "./timing";

export const HILL_BENCH = "hill";

export interface KeptRow extends Segment {
  id: number;
}
interface HillBench {
  events: HillEvent[];
  kept: KeptRow[];
}
let state: HillBench = { events: [], kept: [] };
let nextId = 1;
const subs = new Set<() => void>();

const benchOn = () => view.get().bench === HILL_BENCH;

export const hillStore = {
  get: () => state,
  subscribe(f: () => void) {
    subs.add(f);
    return () => void subs.delete(f);
  },
  set(patch: Partial<HillBench>) {
    state = { ...state, ...patch };
    subs.forEach((f) => f());
  },
  /** a new run: nothing added, dark; its 12 minutes play */
  start() {
    const s = span("hillrun");
    this.set({ events: [] });
    view.set({ bench: HILL_BENCH });
    if (view.get().level !== "hill") view.dive("hill", [0, 0, 0]);
    clock.pause();
    clock.setRange([s.start, s.end - 0.05]);
    clock.seek(s.start);
    clock.play();
  },
  /** something done now, at the run's current minute */
  act(kind: HillKind) {
    if (!benchOn()) this.start();
    const at = Math.min(RUN_MIN, Math.round(hillMinAt(clock.get().t) * 10) / 10);
    this.set({ events: [...state.events, { at, kind }] });
  },
  /** the run's parts, to the table */
  keep() {
    const parts = segments(state.events).map((p) => ({ ...p, id: nextId++ }));
    this.set({ kept: [...state.kept, ...parts] });
  },
  remove(id: number) {
    this.set({ kept: state.kept.filter((r) => r.id !== id) });
  },
};
export const useHill = () => useSyncExternalStore(hillStore.subscribe, hillStore.get, hillStore.get);

/** the run shown at t: the student's on the bench, else the lesson's; and its minute */
export function hillView(t: number): { events: HillEvent[]; min: number; bench: boolean } {
  return { events: benchOn() ? state.events : FILM_EVENTS, min: hillMinAt(t), bench: benchOn() };
}
