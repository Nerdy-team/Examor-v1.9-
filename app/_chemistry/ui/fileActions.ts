import { fileNameOf, fileState, openLabFile, saveLabAs, writeLabAt } from "../core/labFiles";
import { addVersion, fileNameFor, parseLab, toFile } from "../core/library";
import { labStore, newLabId, readBench, type BenchDoc } from "../core/store";
import { ui } from "./uiState";

// What the File menu and its shortcuts do (step 10). Whatever replaces the bench keeps a version of it first (and My labs
// keeps it anyway); Save writes the lab's file (asks where the first time), Save as always asks.

const snap = () => labStore.getSnapshot();

/** the bench replaced by another one: a version of it is kept first */
async function replace(bench: BenchDoc, clock?: unknown, file: { path: string | null; name: string } = { path: null, name: "" }) {
  const before = snap();
  await addVersion(before.bench, before.clock, "replaced").catch(() => {});
  labStore.actions.load(bench, clock);
  fileState.set({ ...file, saved: snap().bench, failed: false });
  ui.set({ dialog: null, notice: null });
}

export async function newLab() {
  const before = snap();
  await addVersion(before.bench, before.clock, "replaced").catch(() => {});
  labStore.actions.newBench();
  fileState.set({ path: null, name: "", saved: snap().bench, failed: false });
}

/** Save (Ctrl+S): over its file when it has one (desktop), else as Save as. `as`: always ask (Save as) */
export async function saveLab(as = false) {
  const { bench, clock } = snap();
  const text = JSON.stringify(toFile(bench, clock), null, 1);
  const st = fileState.get();
  try {
    let path = st.path;
    if (!as && path) await writeLabAt(path, text);
    else {
      const got = await saveLabAs(text, st.name || fileNameFor(bench.title));
      if (got === null) return; // cancelled
      path = got || null;
    }
    fileState.set({ path, name: path ? fileNameOf(path) : st.name || fileNameFor(bench.title), saved: bench, failed: false });
    await addVersion(bench, clock, "save").catch(() => {});
  } catch {
    fileState.set({ failed: true });
  }
}

/** Open (Ctrl+O): a lab's file */
export async function openLab() {
  const got = await openLabFile().catch(() => null);
  if (got) await openPicked(got);
}

/** a file double-clicked in Windows (app/_lib/openedFile.ts); the one already open stays as it is, with its changes */
export async function openDoubleClicked(got: { text: string; path: string; name: string }) {
  if (fileState.get().path !== got.path) await openPicked(got);
}

async function openPicked(got: { text: string; path: string | null; name: string }) {
  const lab = parseLab(got.text);
  if (!lab) return ui.set({ notice: "file.invalid" });
  await replace(lab.bench, lab.clock, { path: got.path, name: got.name });
}

/** a lab from My labs or a version, opened */
export const openSaved = (lab: { bench: BenchDoc; clock: unknown }) => replace(lab.bench, lab.clock);

/** a ready bench, opened as a new lab (its name in the language used) */
export function openReady(r: { items: unknown[]; cables: unknown[]; wires: unknown[] }, title: string) {
  const { level, look, labels, inside } = snap().bench;
  return replace(readBench({ labId: newLabId(), title, level, look, labels, inside, items: r.items, cables: r.cables, wires: r.wires }));
}
