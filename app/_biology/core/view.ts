"use client";
// What is being looked at: the level shown, the element clicked (and where), the one under the pointer, the camera move
// asked for (dive into a level, pull out to one, frame the level again), whether names show, and the scale bar.

import { useSyncExternalStore } from "react";
import type { Scope, Vec3 } from "./lesson";

export interface Move {
  kind: "in" | "out" | "home" | "look";
  level: string;
  /** where to dive (in the level shown now) */
  point?: Vec3;
  /** where to look from (look; none: the level's own place) */
  pose?: { position: Vec3; target: Vec3 };
  /** a new number for every move asked */
  n: number;
}

/** a part of the human body: its layer, its number there, its exact name, the system it belongs to */
export interface BodyPart {
  layer: string;
  part: number;
  name: string;
  system: string;
}

export interface ViewState {
  level: string;
  /** `part`: a named part of the human body rather than the element itself */
  selected: { id: string; point: Vec3; part?: BodyPart } | null;
  hovered: string | null;
  labels: boolean;
  phaseNames: boolean;
  /** the genetic code table window is open (where the lesson has one) */
  codeTable: boolean;
  /** the comparison table is shown (where the lesson has a comparison) */
  compareTable: boolean;
  /** the lessons' side windows that were closed (by their id) */
  panelsShut: string[];
  /** the experiment replayed on its own, if any */
  bench: string | null;
  /** how much farther than its usual place the camera of this level frames it (a scene grown longer: 1 = as set) */
  homeZoom: number;
  /** the amino acid picked in the table: all its codons light */
  codeAa: string | null;
  /** parts lit together (a row of the comparison table) */
  marked: string[] | null;
  /** the microscope (lessons with cells), and when it last changed (performance.now(), for the cross-fade) */
  scope: Scope;
  scopeFrom: Scope;
  scopeAt: number;
  move: Move | null;
  /** the camera is diving or pulling out: the scene does not answer clicks */
  moving: boolean;
  scale: { px: number; text: string };
}

const KEY = "examor.biology.view";

function saved(): Pick<ViewState, "labels" | "phaseNames" | "codeTable" | "compareTable" | "panelsShut"> {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<ViewState>;
    return {
      labels: v.labels !== false,
      phaseNames: v.phaseNames !== false,
      codeTable: v.codeTable !== false,
      compareTable: v.compareTable !== false,
      panelsShut: Array.isArray(v.panelsShut) ? v.panelsShut.filter((x) => typeof x === "string") : [],
    };
  } catch {
    return { labels: true, phaseNames: true, codeTable: true, compareTable: true, panelsShut: [] };
  }
}

let state: ViewState = {
  level: "",
  selected: null,
  hovered: null,
  labels: true,
  phaseNames: true,
  codeTable: true,
  compareTable: true,
  panelsShut: [],
  bench: null,
  homeZoom: 1,
  codeAa: null,
  marked: null,
  scope: "light",
  scopeFrom: "light",
  scopeAt: -1e9,
  move: null,
  moving: false,
  scale: { px: 0, text: "" },
};
let loaded = false;
const listeners = new Set<() => void>();

function set(patch: Partial<ViewState>) {
  state = { ...state, ...patch };
  if ("labels" in patch || "phaseNames" in patch || "codeTable" in patch || "compareTable" in patch || "panelsShut" in patch) {
    try {
      const { labels, phaseNames, codeTable, compareTable, panelsShut } = state;
      localStorage.setItem(KEY, JSON.stringify({ labels, phaseNames, codeTable, compareTable, panelsShut }));
    } catch {}
  }
  listeners.forEach((f) => f());
}

let moves = 0;

export const view = {
  get: () => state,
  set,
  subscribe(f: () => void) {
    listeners.add(f);
    return () => void listeners.delete(f);
  },
  /** a lesson opened: its top level, nothing selected */
  open(level: string) {
    if (!loaded) {
      loaded = true;
      state = { ...state, ...saved() };
    }
    set({ level, selected: null, hovered: null, move: null, moving: false, codeAa: null, marked: null, bench: null, homeZoom: 1 });
  },
  select(id: string, point: Vec3, part?: BodyPart) {
    set({ selected: { id, point, part } });
  },
  deselect() {
    if (state.selected) set({ selected: null });
  },
  /** the microscope changed (`now`: at once, no cross-fade) */
  setScope(scope: Scope, now = false) {
    if (scope === state.scope) return;
    set({ scope, scopeFrom: now ? scope : state.scope, scopeAt: now ? -1e9 : performance.now() });
  },
  /** open or close a lesson's side window */
  showPanel(id: string, on: boolean) {
    const shut = state.panelsShut.filter((x) => x !== id);
    set({ panelsShut: on ? shut : [...shut, id] });
  },
  hover(id: string | null) {
    if (state.hovered !== id) set({ hovered: id });
  },
  dive(level: string, point: Vec3) {
    if (state.moving) return;
    set({ move: { kind: "in", level, point, n: ++moves }, selected: null, hovered: null, homeZoom: 1 });
  },
  pullOut(level: string) {
    if (state.moving || level === state.level) return;
    set({ move: { kind: "out", level, n: ++moves }, selected: null, hovered: null, homeZoom: 1 });
  },
  home() {
    if (state.moving) return;
    set({ move: { kind: "home", level: state.level, n: ++moves } });
  },
  /** glide to a place in the level (null: the level's own), with the window of what is looked at */
  look(pose: { position: Vec3; target: Vec3 } | null, at: { id: string; point: Vec3 }) {
    if (state.moving) return;
    set({ move: { kind: "look", level: state.level, pose: pose ?? undefined, n: ++moves }, selected: at, hovered: null });
  },
  /** frame the level from farther (or back to its usual place, 1), the camera gliding there */
  frame(zoom: number) {
    // asked by the level being left (the view on its way to another one): not for the next level
    if (state.move && state.move.kind !== "home" && state.move.level !== state.level) return;
    if (Math.abs(zoom - state.homeZoom) < 1e-3) return;
    set({ homeZoom: zoom });
    // a glide to the level's place may be taken over; a dive or a pull-out finishes first (and frames on arriving)
    if (state.moving && state.move?.kind !== "home") return;
    set({ move: { kind: "home", level: state.level, n: ++moves } });
  },
};

export function useView<T>(pick: (s: ViewState) => T): T {
  return useSyncExternalStore(
    view.subscribe,
    () => pick(state),
    () => pick(state),
  );
}
