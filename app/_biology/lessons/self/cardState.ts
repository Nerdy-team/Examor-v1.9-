// The blood-group bench's state: the sample being chosen for the card (a group, or an unknown one), the sample on the
// card (it replaces the lesson's while the bench is on), the results kept; the transfusion being chosen and the one
// checked. Plus what the card and the vessel show at each moment.

import { useSyncExternalStore } from "react";
import { clock } from "../../core/clock";
import { view } from "../../core/view";
import { ABO, type Blood, LESSON_SAMPLE, LESSON_TRANSFUSIONS } from "./abo";
import { span } from "./timing";

export interface CardRow {
  id: number;
  blood: Blood;
  /** an unknown sample: its group shown only once revealed */
  hidden: boolean;
  /** collected by the lesson, not by the user */
  lesson?: boolean;
}
export interface Pair {
  donor: Blood;
  recipient: Blood;
}

interface CardState {
  draft: Blood;
  unknown: boolean;
  /** the user's sample on the card (null: the lesson's) */
  manual: { blood: Blood; hidden: boolean; id: number } | null;
  results: CardRow[];
  /** revealed unknown samples (by their id) */
  revealed: number[];
  pairDraft: Pair;
  /** the user's transfusion (null: the lesson's two) */
  pair: Pair | null;
}
let state: CardState = {
  draft: { abo: "A", rh: true },
  unknown: false,
  manual: null,
  results: [],
  revealed: [],
  pairDraft: { donor: { abo: "O", rh: false }, recipient: { abo: "AB", rh: true } },
  pair: null,
};
let nextId = 1;
const subs = new Set<() => void>();

function play(bench: string, step: string) {
  const r = span(step);
  view.set({ bench });
  clock.pause();
  clock.setRange([r.start, r.end - 0.05]);
  clock.seek(r.start);
  clock.play();
}

export const cardStore = {
  get: () => state,
  subscribe(f: () => void) {
    subs.add(f);
    return () => void subs.delete(f);
  },
  set(patch: Partial<CardState>) {
    state = { ...state, ...patch };
    subs.forEach((f) => f());
  },
  /** test the chosen sample (or an unknown one, drawn at random) on the card */
  test() {
    const blood = state.unknown ? { abo: ABO[Math.floor(Math.random() * 4)], rh: Math.random() < 0.8 } : { ...state.draft };
    this.set({ manual: { blood, hidden: state.unknown, id: nextId++ } });
    play("card", "test");
  },
  /** the sample on the card, added to the results */
  keep() {
    const m = state.manual;
    if (!m || state.results.some((r) => r.id === m.id)) return;
    this.set({ results: [...state.results, { id: m.id, blood: m.blood, hidden: m.hidden }] });
  },
  reveal(id: number) {
    if (!state.revealed.includes(id)) this.set({ revealed: [...state.revealed, id] });
  },
  remove(id: number) {
    this.set({ results: state.results.filter((r) => r.id !== id) });
  },
  clear() {
    this.set({ results: [] });
  },
  /** give the chosen donor's blood to the chosen recipient */
  check() {
    this.set({ pair: { donor: { ...state.pairDraft.donor }, recipient: { ...state.pairDraft.recipient } } });
    play("transfusion", "transfusion");
  },
};
export const useCard = () => useSyncExternalStore(cardStore.subscribe, cardStore.get, cardStore.get);

/** the sample on the card: the user's while the bench is on, else the lesson's */
export function cardSample(): { blood: Blood; hidden: boolean; id: number } {
  const m = view.get().bench === "card" ? state.manual : null;
  return m && !state.revealed.includes(m.id) ? m : m ? { ...m, hidden: false } : { blood: LESSON_SAMPLE, hidden: false, id: 0 };
}
/** the transfusions shown: the user's while the bench is on, else the lesson's two */
export function transfusions(): Pair[] {
  const p = view.get().bench === "transfusion" ? state.pair : null;
  return p ? [p] : LESSON_TRANSFUSIONS;
}
/** the lesson's own result, once its test has been seen */
export const lessonRows = (t: number): CardRow[] => (t >= span("test").end ? [{ id: 0, blood: LESSON_SAMPLE, hidden: false, lesson: true }] : []);
