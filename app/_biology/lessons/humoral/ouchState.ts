// The Ouchterlony bench's state: the plate being prepared (a serum, an antigen in each well) and the plate run with it
// (it replaces the lesson's while the bench is on).

import { useSyncExternalStore } from "react";
import { clock } from "../../core/clock";
import { view } from "../../core/view";
import { type Antigen, LESSON_PLATE, type Plate, type Serum } from "./ouch";
import { span } from "./timing";

interface OuchState {
  draft: Plate;
  manual: Plate | null;
}
let state: OuchState = { draft: { serum: LESSON_PLATE.serum, wells: [...LESSON_PLATE.wells] }, manual: null };
const subs = new Set<() => void>();

export const ouchStore = {
  get: () => state,
  subscribe(f: () => void) {
    subs.add(f);
    return () => void subs.delete(f);
  },
  set(patch: Partial<OuchState>) {
    state = { ...state, ...patch };
    subs.forEach((f) => f());
  },
  setSerum(serum: Serum) {
    this.set({ draft: { ...state.draft, serum } });
  },
  setWell(i: number, a: Antigen) {
    const wells = [...state.draft.wells];
    wells[i] = a;
    this.set({ draft: { ...state.draft, wells } });
  },
  /** back to the lesson's plate */
  reset() {
    this.set({ draft: { serum: LESSON_PLATE.serum, wells: [...LESSON_PLATE.wells] } });
  },
  /** run the plate prepared: the whole test, in place of the lesson's */
  run() {
    this.set({ manual: { serum: state.draft.serum, wells: [...state.draft.wells] } });
    const r = span("ouchterlony");
    view.set({ bench: "ouchterlony" });
    clock.pause();
    clock.setRange([r.start, r.end - 0.05]);
    clock.seek(r.start);
    clock.play();
  },
};
export const useOuch = () => useSyncExternalStore(ouchStore.subscribe, ouchStore.get, ouchStore.get);

/** the plate shown: the user's while the bench is on, else the lesson's */
export function plateShown(): Plate {
  return (view.get().bench === "ouchterlony" ? state.manual : null) ?? LESSON_PLATE;
}
