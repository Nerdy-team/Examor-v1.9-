// Electricity Lab: what the File menu and its shortcuts do. Whatever replaces the bench keeps it in My benches first;
// Save writes the bench's file (asks where the first time), Save as always asks.

import { type ReadyBench, readyDoc } from "../catalog/ready";
import { type BenchDoc, emptyDoc } from "../core/doc";
import { fileNameOf, fileState, openLabFile, saveLabAs, writeLabAt } from "../core/labFiles";
import { addVersion, fileNameFor, keepBench, parseBench, saveNow, toFile } from "../core/library";
import { benchStore } from "../core/store";

const doc = () => benchStore.get().doc;

async function replace(next: BenchDoc, file: { path: string | null; name: string } = { path: null, name: "" }) {
  await keepBench(doc()).catch(() => {});
  await addVersion(doc(), "replaced").catch(() => {});
  benchStore.load(next);
  fileState.set({ ...file, saved: next, failed: false });
}

export const newBench = () => replace(emptyDoc());

/** Save (Ctrl+S): over its file when it has one (desktop), else as Save as. `as`: always ask */
export async function saveBench(as = false) {
  const d = doc();
  const text = JSON.stringify(toFile(d), null, 1);
  const st = fileState.get();
  try {
    let path = st.path;
    if (!as && path) await writeLabAt(path, text);
    else {
      const got = await saveLabAs(text, st.name || fileNameFor(d.title));
      if (got === null) return; // cancelled
      path = got || null;
    }
    fileState.set({ path, name: path ? fileNameOf(path) : st.name || fileNameFor(d.title), saved: d, failed: false });
    await addVersion(d, "save").catch(() => {});
  } catch {
    fileState.set({ failed: true });
  }
}

/** Open (Ctrl+O): a bench file. Returns false when the file is not a bench. */
export async function openBench(): Promise<boolean> {
  const got = await openLabFile().catch(() => null);
  return got ? openPicked(got) : true;
}

/** a file double-clicked in Windows (app/_lib/openedFile.ts); the one already open stays as it is, with its changes */
export const openDoubleClicked = async (got: { text: string; path: string; name: string }) => fileState.get().path === got.path || openPicked(got);

async function openPicked(got: { text: string; path: string | null; name: string }): Promise<boolean> {
  const b = parseBench(got.text);
  if (!b) return false;
  await replace(b, { path: got.path, name: got.name });
  return true;
}

export const openSaved = (b: BenchDoc) => replace(b);

/** a ready bench, opened as a new bench */
export const openReady = (r: ReadyBench) => replace(readyDoc(r));

/** to the Labs hub (the bench is written first, as for going back to the exams) */
export async function backToLabs() {
  await saveNow(benchStore.get().doc);
  window.location.assign(new URL("/labs", window.location.href).toString());
}

/** back to the exam app (the bench is written first; it opens again as it was next time) */
export async function backToExams() {
  await saveNow(benchStore.get().doc);
  window.location.assign(new URL("/exams", window.location.href).toString());
}

/** an earlier version of the bench in place of this one (this one is kept as a version first: it can come back) */
export async function restoreVersion(v: BenchDoc) {
  await addVersion(doc(), "replaced").catch(() => {});
  // the same bench (same id): its file and My benches entry go on
  benchStore.change(() => ({ ...v, benchId: doc().benchId }));
}
