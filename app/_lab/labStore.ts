import { keepStorage, readJson, removeJson, writeJson } from "@/app/_lib/appStore";
import { NERDY_EXT, OPEN_ACCEPT } from "@/app/_labkit/nerdyFile";
import { pickFile, saveFile } from "@/app/_lib/storage";
import type { Element, Experiment, SceneKind } from "./types";

// Experiments are saved the same way as exams, with the app's own files (appStore: real files in the desktop app, IndexedDB in a
// browser): an index (what "My experiments" shows), each experiment in its own file, and its version history beside it.
// The run itself is never stored: the same setup always gives the same result, so it is recomputed when the file opens.

export interface ExpInfo {
  id: string;
  name: string;
  level: string;
  scene: SceneKind;
  time: number;
}

export interface ExpVersion {
  time: number;
  label?: string; // a version the teacher saved on purpose (Save); missing = kept automatically
  exp: Experiment;
}

/** A group of elements kept for reuse (My pieces). Positions are relative to the group's centre. */
export interface Piece {
  id: string;
  name: string;
  scene: SceneKind;
  elements: Element[];
}

const INDEX = "lab/index.json";
const PIECES = "lab/pieces.json";
const LAST = "examorLab.last";
const file = (id: string) => `lab/${id}.lab.json`;
const versionsFile = (id: string) => `lab/${id}.versions.json`;
const MAX_VERSIONS = 30;
const AUTO_GAP = 5 * 60 * 1000; // an automatic version at most every 5 minutes

let index: Promise<ExpInfo[]> | null = null;
let queue: Promise<unknown> = Promise.resolve();
const inTurn = <T>(work: () => Promise<T>): Promise<T> => {
  const next = queue.then(work, work);
  queue = next.catch(() => undefined);
  return next;
};

async function loadIndex(): Promise<ExpInfo[]> {
  if (!index) {
    index = (async () => {
      keepStorage();
      const list = (await readJson<ExpInfo[]>(INDEX)) ?? [];
      return list.length ? list : moveOld();
    })();
  }
  return index;
}

// The first preview kept experiments in localStorage: moved once to the files.
async function moveOld(): Promise<ExpInfo[]> {
  try {
    const raw = localStorage.getItem("examorLab.experiments.v1");
    if (!raw) return [];
    const old = JSON.parse(raw) as Record<string, { exp: Experiment; updated: number }>;
    const list: ExpInfo[] = [];
    for (const { exp, updated } of Object.values(old)) {
      await writeJson(file(exp.id), exp);
      list.push(infoOf(exp, updated));
    }
    await writeJson(INDEX, list);
    localStorage.removeItem("examorLab.experiments.v1");
    return list;
  } catch {
    return [];
  }
}

const infoOf = (e: Experiment, time: number): ExpInfo => ({ id: e.id, name: e.name, level: e.level, scene: e.scene, time });

export async function listExperiments(): Promise<ExpInfo[]> {
  return [...(await loadIndex())].sort((a, b) => b.time - a.time);
}

export const loadExperiment = (id: string) => readJson<Experiment>(file(id));

/** Writes the experiment to its entry in My experiments (when the teacher saves it). Throws when it could not be written. */
export function keepExperiment(exp: Experiment): Promise<void> {
  return inTurn(async () => {
    await writeJson(file(exp.id), exp);
    const info = infoOf(exp, Date.now());
    const list = await loadIndex();
    const next = list.some((e) => e.id === exp.id) ? list.map((e) => (e.id === exp.id ? info : e)) : [info, ...list];
    await writeJson(INDEX, next);
    index = Promise.resolve(next);
    try {
      localStorage.setItem(LAST, exp.id);
    } catch {}
  });
}

export function removeExperiment(id: string): Promise<void> {
  return inTurn(async () => {
    const next = (await loadIndex()).filter((e) => e.id !== id);
    await writeJson(INDEX, next);
    index = Promise.resolve(next);
    await removeJson(file(id)).catch(() => undefined);
    await removeJson(versionsFile(id)).catch(() => undefined);
  });
}

export async function lastOpened(): Promise<Experiment | null> {
  try {
    const id = localStorage.getItem(LAST);
    return id ? await loadExperiment(id) : null;
  } catch {
    return null;
  }
}

/** The experiment the Lab opens again next time (a saved one) */
export function rememberLast(id: string) {
  try {
    localStorage.setItem(LAST, id);
  } catch {}
}

export function forgetLast() {
  try {
    localStorage.removeItem(LAST);
  } catch {}
}

// ---- version history ----

export const listVersions = async (id: string) => (await readJson<ExpVersion[]>(versionsFile(id))) ?? [];

/** Keeps a version. Automatic ones (no label) are spaced out; a named one is always kept. */
export function addVersion(exp: Experiment, label?: string): Promise<boolean> {
  return inTurn(async () => {
    const list = await listVersions(exp.id);
    const last = list[0];
    if (!label && last && Date.now() - last.time < AUTO_GAP) return false;
    if (last && JSON.stringify(last.exp) === JSON.stringify(exp) && !label) return false;
    const next = [{ time: Date.now(), label, exp }, ...list];
    // the oldest automatic versions go first
    while (next.length > MAX_VERSIONS) {
      const i = next.map((v) => !v.label).lastIndexOf(true);
      next.splice(i >= 0 ? i : next.length - 1, 1);
    }
    await writeJson(versionsFile(exp.id), next, { backup: false });
    return true;
  });
}

// ---- files the teacher keeps where they like ----

const FILTER = { name: "Nerdy Lab experiment", extensions: [NERDY_EXT] };

export const exportExperiment = (exp: Experiment) => saveFile(JSON.stringify(exp, null, 1), `${exp.name.replace(/[\\/:*?"<>|]/g, " ").trim() || "experiment"}.lab.nerdy`, FILTER);

export async function importExperiment(): Promise<Experiment | "invalid" | null> {
  const f = await pickFile(OPEN_ACCEPT);
  return f ? readExperiment(await f.text()) : null;
}

/** an experiment file's text, read back */
export function readExperiment(text: string): Experiment | "invalid" {
  try {
    const e = JSON.parse(text) as Experiment;
    return e.v === 1 && Array.isArray(e.elements) && typeof e.scene === "string" && e.display ? e : "invalid";
  } catch {
    return "invalid";
  }
}

// ---- My pieces ----

export const loadPieces = async () => (await readJson<Piece[]>(PIECES)) ?? [];
export const savePieces = (list: Piece[]) => writeJson(PIECES, list);
