import { readJson, removeJson, writeJson } from "./files";
import { clockToSave, readBench, readClock, type BenchDoc, type ClockState, type LabStore } from "./store";

// Saving (step 10). A lab is the bench (its items with their contents, cables, recordings, answers, event log, settings)
// and its clock (it resumes where it was). Kept three ways, all in the lab's own places (never the exams' or the physics
// Lab's):
//   My labs: every lab worked on is kept in the app by itself (labs/<labId>.json, listed in labs/index.json); one click
//     opens it again;
//   a file: Save / Save as write a ".chem.nerdy" file the user picks (a download in a browser); Open reads one;
//   versions: each Save, and the bench before another one replaces it, are kept (versions/<labId>/), 30 a lab.

export const FORMAT = "examor-chemistry";

export interface LabFile {
  format: typeof FORMAT;
  version: 1;
  savedAt: string;
  bench: BenchDoc;
  clock: { ticks: number; t: number };
}

export const toFile = (bench: BenchDoc, clock: ClockState): LabFile => ({
  format: FORMAT,
  version: 1,
  savedAt: new Date().toISOString(),
  bench,
  clock: clockToSave(clock),
});

/** a lab file's text, read back (null: not a lab of this app) */
export function parseLab(text: string): { bench: BenchDoc; clock: ReturnType<typeof readClock> } | null {
  try {
    const v = JSON.parse(text) as Partial<LabFile>;
    if (!v || typeof v !== "object" || v.format !== FORMAT || !v.bench) return null;
    return { bench: readBench(v.bench), clock: readClock(v.clock) };
  } catch {
    return null;
  }
}

/** a file name from a lab's title */
export const fileNameFor = (title: string) => `${(title.trim() || "lab").replace(/[\\/:*?"<>|]+/g, "-").slice(0, 80)}.chem.nerdy`;

// ---- My labs ----

export interface LabEntry {
  labId: string;
  title: string;
  level: string;
  savedAt: string;
  /** how many components are on its bench */
  items: number;
}

const INDEX = "labs/index.json";
const labFile = (id: string) => `labs/${id}.json`;

export async function listLabs(): Promise<LabEntry[]> {
  const v = await readJson<LabEntry[]>(INDEX);
  return Array.isArray(v) ? v.filter((e) => e && typeof e.labId === "string").sort((a, z) => z.savedAt.localeCompare(a.savedAt)) : [];
}

/** keeps a lab in My labs (an empty bench is not kept) */
export async function keepLab(bench: BenchDoc, clock: ClockState): Promise<void> {
  if (!bench.items.length) return;
  const f = toFile(bench, clock);
  await writeJson(labFile(bench.labId), f, { backup: false });
  const entry: LabEntry = { labId: bench.labId, title: bench.title, level: bench.level, savedAt: f.savedAt, items: bench.items.length };
  const all = (await listLabs()).filter((e) => e.labId !== bench.labId);
  await writeJson(INDEX, [entry, ...all], { backup: true });
}

export async function readLab(id: string): Promise<ReturnType<typeof parseLab>> {
  const v = await readJson<LabFile>(labFile(id));
  return v ? parseLab(JSON.stringify(v)) : null;
}

export async function removeLab(id: string): Promise<void> {
  await removeJson(labFile(id));
  await writeJson(
    INDEX,
    (await listLabs()).filter((e) => e.labId !== id),
    { backup: true },
  );
  for (const v of await listVersions(id)) await removeJson(versionFile(id, v.stamp));
  await removeJson(`versions/${id}/index.json`);
}

/** keeps the open lab in My labs a moment after each change. Returns the stop (which writes what is pending). */
export function startKeeping(store: LabStore, delay = 1500): () => void {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let pending = false;
  let since = 0;
  const flush = () => {
    if (timer) clearTimeout(timer);
    timer = null;
    if (!pending) return;
    pending = false;
    const { bench, clock } = store.getSnapshot();
    void keepLab(bench, clock).catch(() => {
      // (tried again with the next change)
    });
  };
  const off = store.subscribe((now, before) => {
    if (now.bench === before.bench) return;
    // another lab opened: the one before is kept as it was
    if (now.bench.labId !== before.bench.labId) void keepLab(before.bench, before.clock).catch(() => {});
    // (a bench that keeps changing is still kept every few seconds)
    if (!pending) since = Date.now();
    pending = true;
    if (timer) clearTimeout(timer);
    timer = setTimeout(flush, Date.now() - since >= delay * 4 ? 0 : delay);
  });
  return () => {
    off();
    flush();
  };
}

// ---- Versions ----

export interface VersionEntry {
  stamp: string;
  savedAt: string;
  title: string;
  items: number;
  /** why it was kept: a Save, or the bench before another one replaced it */
  why: "save" | "replaced";
}

export const MAX_VERSIONS = 30;
const versionFile = (id: string, stamp: string) => `versions/${id}/${stamp}.json`;

export async function listVersions(id: string): Promise<VersionEntry[]> {
  const v = await readJson<VersionEntry[]>(`versions/${id}/index.json`);
  return Array.isArray(v) ? v.filter((e) => e && typeof e.stamp === "string") : [];
}

export async function addVersion(bench: BenchDoc, clock: ClockState, why: VersionEntry["why"]): Promise<void> {
  if (!bench.items.length) return;
  const f = toFile(bench, clock);
  const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  await writeJson(versionFile(bench.labId, stamp), f, { backup: false });
  const all = [{ stamp, savedAt: f.savedAt, title: bench.title, items: bench.items.length, why }, ...(await listVersions(bench.labId))];
  for (const old of all.slice(MAX_VERSIONS)) await removeJson(versionFile(bench.labId, old.stamp));
  await writeJson(`versions/${bench.labId}/index.json`, all.slice(0, MAX_VERSIONS), { backup: true });
}

export async function readVersion(id: string, stamp: string): Promise<ReturnType<typeof parseLab>> {
  const v = await readJson<LabFile>(versionFile(id, stamp));
  return v ? parseLab(JSON.stringify(v)) : null;
}
