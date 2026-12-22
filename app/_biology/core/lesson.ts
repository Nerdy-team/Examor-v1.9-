// What a lesson is made of: its phases on the timeline, its levels (a tree of 3D scenes, each with its real scale), and its
// elements (everything that can be clicked: names, size, definition, what it does in each phase, its mini model, and the
// level under it, if any).

import type { ComponentType } from "react";

/** a text in the app's three languages */
export interface Tx {
  en: string;
  fr: string;
  ar: string;
}

export type Vec3 = [number, number, number];

/** the microscope the cells are seen with: light (a stained slide) or electron (every organelle) */
export type Scope = "light" | "electron";

/** a part of a phase (transcription's start, elongation and end), shown under the phase's name */
export interface Step {
  id: string;
  start: number;
  end: number;
  name: Tx;
}

export interface Phase {
  id: string;
  start: number;
  end: number;
  name: Tx;
  /** a shorter name for the timeline, where the phase is narrow */
  short?: Tx;
  steps?: Step[];
}

export interface ElementDef {
  id: string;
  name: Tx;
  /** its real size, written for people ("≈ 25 nm") */
  size?: Tx;
  /** one or two short sentences */
  def: Tx;
  /** what it is doing in this phase (or step of a phase), when it does something worth saying */
  now?: Partial<Record<string, Tx>>;
  /** the level under it (double-click or "Zoom in"); by the level it is seen in when that changes */
  deeper?: string | Partial<Record<string, string>>;
  /** its colour in the scene (the window's accent) */
  color: string;
  /** a lesson about it (a button in its window), opened at a level and a moment */
  lesson?: { lesson: string; level?: string; t?: number };
  /** a small model of it, turning in the corner window (drawn about 2 units across) */
  Mini: ComponentType;
}

export interface LevelDef {
  id: string;
  name: Tx;
  /** the level above it */
  parent?: string;
  /** metres per scene unit (for the scale bar; 0: a diagram, no scale bar) */
  unit: number;
  /** where the camera starts, what it looks at, and how near or far it may go */
  camera: { position: Vec3; target: Vec3; min: number; max: number };
  /** where each level under this one sits in this scene (the camera comes back out from there) */
  anchors: Record<string, Vec3>;
  Scene: ComponentType;
}

export interface Lesson {
  id: string;
  title: Tx;
  /** where it is in the program ("3AS · Unit 1") */
  program: Tx;
  duration: number;
  phases: Phase[];
  root: string;
  levels: Record<string, LevelDef>;
  elements: Record<string, ElementDef>;
  /** the lesson that follows on, offered at the end (opened at a level and a moment, if given) */
  next?: { lesson: string; level?: string; t?: number };
  /** the genetic code table window: the levels it can be opened at, the codon being read at time t (and its number in
   *  the gene), and the lesson about the code (a button in the window) */
  code?: { levels: string[]; reading: (t: number) => { codon: string; n: number } | null; lesson?: string; folded?: boolean };
  /** the microscope switch: the levels it is shown at, and the microscope each moment of the lesson is seen with (the
   *  view turns to it at each phase; the switch changes it until the next phase) */
  scope?: { levels: string[]; at: (t: number) => Scope };
  /** windows of the lesson's own at the side (Chargaff's results, calculations…): at the given levels, from a moment of
   *  the lesson on, each with its switch in the top bar */
  panels?: {
    id: string;
    name: Tx;
    icon: "chart" | "calc" | "ph" | "bench" | "body";
    /** narrower than usual (px; 360) */
    width?: number;
    levels: string[];
    Panel: ComponentType;
    from?: number;
    /** shown only before this moment (another window takes its place) */
    until?: number;
    /** its table for an exam (filled, or blank for the students), if it has one */
    table?: (lang: "en" | "fr" | "ar", blank: boolean) => { id: string; name: string; cells: string[][] };
  }[];
  /** the lesson's experiments, each replayable on its own: its name, its phase (or step) and the level it happens at */
  experiments?: { id: string; name: Tx; phase: string; level: string }[];
  /** where each phase happens: while the lesson plays, the view goes to that level when the phase begins (a step may
   *  name its own level too) */
  phaseLevel?: Record<string, string>;
  /** a comparison level opened by a button in the top bar (from the levels in `from`), with its table: one column per
   *  thing compared, one row per part (the elements it lights, and whether each column has it: yes, no, or a word) */
  compare?: {
    level: string;
    name: Tx;
    from: string[];
    columns: Tx[];
    groups: { name: Tx; rows: { name: Tx; ids: string[]; has: (boolean | Tx)[] }[] }[];
  };
}

/** the levels from the root down to this one */
export function levelPath(lesson: Lesson, id: string): LevelDef[] {
  const out: LevelDef[] = [];
  let at: LevelDef | undefined = lesson.levels[id];
  while (at) {
    out.unshift(at);
    at = at.parent ? lesson.levels[at.parent] : undefined;
  }
  return out;
}

/** the level under an element seen in a level, if it exists */
export function deeperOf(lesson: Lesson, id: string, level: string): string | null {
  const d = lesson.elements[id]?.deeper;
  const to = typeof d === "string" ? d : d?.[level];
  return to && lesson.levels[to] ? to : null;
}
