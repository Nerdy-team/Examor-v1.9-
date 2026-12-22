// Electricity Lab: saving. A bench is kept three ways, all in the lab's own places:
//   autosave: the open bench, a moment after each change and when the window closes; opening the lab brings it back;
//   My benches: every bench worked on is kept in the app (benches/<id>.json, listed in benches/index.json);
//   a file: Save / Save as write a ".elec.nerdy" file the user picks (a download in a browser); Open reads one.

import { defOf } from "../catalog/parts";
import { type BenchDoc, type Drawing, type FitModel, type Part, type Rot, type SymbolPlace, type Wire, emptyDoc } from "./doc";
import { readJson, removeJson, writeJson } from "./files";
import type { BenchStore } from "./store";

export const FORMAT = "examor-electricity";

export interface BenchFile {
  format: typeof FORMAT;
  version: 1;
  savedAt: string;
  bench: BenchDoc;
}

export const toFile = (bench: BenchDoc): BenchFile => ({ format: FORMAT, version: 1, savedAt: new Date().toISOString(), bench });

const num = (v: unknown, d = 0) => (typeof v === "number" && Number.isFinite(v) ? v : d);
const str = (v: unknown, d = "") => (typeof v === "string" ? v : d);
const rot = (v: unknown): Rot => ([0, 1, 2, 3].includes(v as number) ? (v as Rot) : 0);
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

/** A bench read back from anything (unknown parts, broken fields and cables to nowhere are dropped). */
export function readDoc(v: unknown): BenchDoc {
  const o = obj(v);
  const parts: Part[] = arr(o.parts).flatMap((x) => {
    const p = obj(x);
    if (typeof p.id !== "string" || typeof p.kind !== "string" || !defOf(p.kind)) return [];
    const props = Object.fromEntries(Object.entries(obj(p.props)).filter(([, val]) => ["number", "string", "boolean"].includes(typeof val)));
    const st = obj(p.state);
    const part: Part = {
      id: p.id,
      kind: p.kind,
      label: str(p.label, p.kind),
      x: num(p.x),
      z: num(p.z),
      rot: rot(p.rot),
      props: props as Part["props"],
      state: { closed: !!st.closed, blown: !!st.blown },
    };
    if (typeof p.host === "string") Object.assign(part, { host: p.host, col: num(p.col), row: str(p.row, "a") });
    return [part];
  });
  const ids = new Set(parts.map((p) => p.id));
  // board parts whose board is gone are dropped too
  const kept = parts.filter((p) => !p.host || ids.has(p.host));
  const keptIds = new Set(kept.map((p) => p.id));
  const owner = (t: string) => t.slice(0, t.indexOf(":"));
  const wires: Wire[] = arr(o.wires).flatMap((x) => {
    const w = obj(x);
    const a = str(w.a);
    const b = str(w.b);
    if (typeof w.id !== "string" || !keptIds.has(owner(a)) || !keptIds.has(owner(b))) return [];
    return [{ id: w.id, a, b, color: str(w.color, "#e5484d") }];
  });
  const schematic: Record<string, SymbolPlace> = {};
  for (const [id, s] of Object.entries(obj(o.schematic))) if (keptIds.has(id)) schematic[id] = { x: num(obj(s).x), y: num(obj(s).y), rot: rot(obj(s).rot) };
  const dr = obj(o.drawing);
  const symbols = arr(dr.symbols).flatMap((x) => {
    const s = obj(x);
    return typeof s.id === "string" && typeof s.kind === "string" ? [{ id: s.id, kind: s.kind, x: num(s.x), y: num(s.y), rot: rot(s.rot) }] : [];
  });
  const symIds = new Set(symbols.map((s) => s.id));
  const end = (e: unknown) => {
    const x = obj(e);
    return { sym: str(x.sym), term: Number.isInteger(x.term) && (x.term as number) >= 0 && (x.term as number) < 4 ? (x.term as number) : 0 };
  };
  const lines = arr(dr.lines).flatMap((x) => {
    const l = obj(x);
    const a = end(l.a);
    const b = end(l.b);
    return typeof l.id === "string" && symIds.has(a.sym) && symIds.has(b.sym) ? [{ id: l.id, a, b }] : [];
  });
  const drawing: Drawing = { symbols, lines };
  const da = obj(o.data);
  const rows = arr(da.rows).flatMap((x) => {
    const r = obj(x);
    if (typeof r.id !== "string") return [];
    const v: Record<string, { value: number | null; unit: string }> = {};
    for (const [id, cell] of Object.entries(obj(r.v))) {
      const c = obj(cell);
      v[id] = { value: typeof c.value === "number" && Number.isFinite(c.value) ? c.value : null, unit: str(c.unit) };
    }
    return [{ id: r.id, v, ...(typeof r.t === "number" && Number.isFinite(r.t) ? { t: r.t } : {}) }];
  });
  const model: FitModel | undefined = da.model === "rise" || da.model === "fall" ? da.model : undefined;
  const data = { rows, x: typeof da.x === "string" ? da.x : null, y: typeof da.y === "string" ? da.y : null, ...(model ? { model } : {}) };
  return { ...emptyDoc(str(o.benchId) || undefined), title: str(o.title), level: str(o.level), parts: kept, wires, schematic, drawing, data };
}

/** A bench file's text read back (null: not a bench of this lab). */
export function parseBench(text: string): BenchDoc | null {
  try {
    const v = JSON.parse(text) as Partial<BenchFile>;
    if (!v || typeof v !== "object" || v.format !== FORMAT || !v.bench) return null;
    return readDoc(v.bench);
  } catch {
    return null;
  }
}

export const fileNameFor = (title: string) => `${(title.trim() || "bench").replace(/[\\/:*?"<>|]+/g, "-").slice(0, 80)}.elec.nerdy`;

// ---- Autosave ----

export const AUTOSAVE_FILE = "autosave/bench.json";

export async function loadAutosave(): Promise<BenchDoc | null> {
  const v = await readJson<BenchFile>(AUTOSAVE_FILE);
  return v && typeof v === "object" && v.bench ? readDoc(v.bench) : null;
}

/** Writes `what` a moment after the store's bench changes (and when the window closes). Returns the stop. */
function onChanges(store: BenchStore, write: (doc: BenchDoc, before: BenchDoc) => void, delay: number): () => void {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let pending: { doc: BenchDoc; before: BenchDoc } | null = null;
  let since = 0;
  const flush = () => {
    if (timer) clearTimeout(timer);
    timer = null;
    if (!pending) return;
    const { doc, before } = pending;
    pending = null;
    write(doc, before);
  };
  const off = store.subscribe((now, before) => {
    if (now.doc === before.doc) return;
    if (!pending) since = Date.now();
    pending = { doc: now.doc, before: pending?.before ?? before.doc };
    if (timer) clearTimeout(timer);
    timer = setTimeout(flush, Date.now() - since >= delay * 6 ? 0 : delay);
  });
  const onHide = () => flush();
  window.addEventListener("pagehide", onHide);
  window.addEventListener("beforeunload", onHide);
  return () => {
    off();
    flush();
    window.removeEventListener("pagehide", onHide);
    window.removeEventListener("beforeunload", onHide);
  };
}

/** writes the bench now (autosave and My benches), before leaving the lab */
export async function saveNow(doc: BenchDoc): Promise<void> {
  await Promise.all([writeJson(AUTOSAVE_FILE, toFile(doc)).catch(() => {}), keepBench(doc).catch(() => {})]);
}

export const startAutosave = (store: BenchStore) =>
  onChanges(store, (doc) => void writeJson(AUTOSAVE_FILE, toFile(doc)).catch(() => {}), 500);

// ---- My benches ----

export interface BenchEntry {
  benchId: string;
  title: string;
  savedAt: string;
  parts: number;
}

const INDEX = "benches/index.json";
const benchFile = (id: string) => `benches/${id}.json`;

export async function listBenches(): Promise<BenchEntry[]> {
  const v = await readJson<BenchEntry[]>(INDEX);
  return Array.isArray(v) ? v.filter((e) => e && typeof e.benchId === "string").sort((a, z) => z.savedAt.localeCompare(a.savedAt)) : [];
}

/** keeps a bench in My benches (an empty bench is not kept) */
export async function keepBench(doc: BenchDoc): Promise<void> {
  if (!doc.parts.length) return;
  const f = toFile(doc);
  await writeJson(benchFile(doc.benchId), f, { backup: false });
  const entry: BenchEntry = { benchId: doc.benchId, title: doc.title, savedAt: f.savedAt, parts: doc.parts.length };
  const all = (await listBenches()).filter((e) => e.benchId !== doc.benchId);
  await writeJson(INDEX, [entry, ...all], { backup: true });
}

export async function readBench(id: string): Promise<BenchDoc | null> {
  const v = await readJson<BenchFile>(benchFile(id));
  return v?.bench ? readDoc(v.bench) : null;
}

export async function removeBench(id: string): Promise<void> {
  await removeJson(benchFile(id));
  await writeJson(
    INDEX,
    (await listBenches()).filter((e) => e.benchId !== id),
    { backup: true },
  );
}

/** keeps the open bench in My benches a moment after each change (and the one before when another bench is opened) */
export const startKeeping = (store: BenchStore) =>
  onChanges(
    store,
    (doc, before) => {
      if (before.benchId !== doc.benchId) void keepBench(before).catch(() => {});
      void keepBench(doc).catch(() => {});
    },
    1500,
  );

// ---- Versions: a bench as it was at each Save, and before another bench replaced it (the last 30) ----

export interface VersionEntry {
  stamp: string;
  savedAt: string;
  title: string;
  parts: number;
  why: "save" | "replaced";
}

export const MAX_VERSIONS = 30;
const versionFile = (id: string, stamp: string) => `versions/${id}/${stamp}.json`;
const versionIndex = (id: string) => `versions/${id}/index.json`;

export async function listVersions(id: string): Promise<VersionEntry[]> {
  const v = await readJson<VersionEntry[]>(versionIndex(id));
  return Array.isArray(v) ? v.filter((e) => e && typeof e.stamp === "string") : [];
}

export async function addVersion(doc: BenchDoc, why: VersionEntry["why"]): Promise<void> {
  if (!doc.parts.length) return;
  const f = toFile(doc);
  const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  await writeJson(versionFile(doc.benchId, stamp), f, { backup: false });
  const all = [{ stamp, savedAt: f.savedAt, title: doc.title, parts: doc.parts.length, why }, ...(await listVersions(doc.benchId))];
  for (const old of all.slice(MAX_VERSIONS)) await removeJson(versionFile(doc.benchId, old.stamp)).catch(() => {});
  await writeJson(versionIndex(doc.benchId), all.slice(0, MAX_VERSIONS), { backup: true });
}

export async function readVersion(id: string, stamp: string): Promise<BenchDoc | null> {
  const v = await readJson<unknown>(versionFile(id, stamp));
  return v ? parseBench(JSON.stringify(v)) : null;
}
