import { useSyncExternalStore } from "react";
import { NERDY_EXT, OPEN_ACCEPT, OPEN_EXTS, nerdyName } from "./nerdyFile";
import { isDesktop } from "./files";

// A lab's own file, like a Word document: in the desktop app Save writes the file the bench was opened from or saved to (known for
// this session), Save as asks where; in a browser a save is a download and Open reads a picked file. Shared by the labs; the exam
// editor has its own (app/_lib/storage.ts).

export const fileNameOf = (path: string) => path.split(/[\\/]/).pop() ?? path;

/** a picture saved where the user picks (desktop) or downloaded; false when cancelled */
export async function savePicture(data: string | Blob, name: string, ext: "png" | "svg"): Promise<boolean> {
  if (isDesktop()) {
    const { save } = await import("@tauri-apps/plugin-dialog");
    const path = await save({ defaultPath: name, filters: [{ name: ext.toUpperCase(), extensions: [ext] }] });
    if (!path) return false;
    const fs = await import("@tauri-apps/plugin-fs");
    if (typeof data === "string") await fs.writeTextFile(path, data);
    else await fs.writeFile(path, new Uint8Array(await data.arrayBuffer()));
    return true;
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(typeof data === "string" ? new Blob([data], { type: "image/svg+xml" }) : data);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  return true;
}

/** writes over its file (desktop) */
export async function writeLabAt(path: string, text: string): Promise<void> {
  const fs = await import("@tauri-apps/plugin-fs");
  await fs.writeTextFile(path, text);
}

export interface FileState<Doc> {
  /** the file it was opened from or saved to (desktop; null: none yet, or a browser) */
  path: string | null;
  /** its name as shown ("" before the first save) */
  name: string;
  /** the bench as it was when last saved or opened (changed since: not saved) */
  saved: Doc | null;
  /** the last save failed */
  failed: boolean;
}

/** One lab's files: `filterName` is what the desktop file dialogs call them ("Nerdy chemistry lab"); `Doc` is what the lab saves. */
export function labFiles<Doc>(filterName: string) {
  const FILTER = { name: filterName, extensions: [NERDY_EXT] };
  const OPEN_FILTER = { name: filterName, extensions: OPEN_EXTS }; // (and the .json ones from before)

  /** asks where (desktop) and writes there. The path written to ("" in a browser: downloaded), or null when cancelled */
  async function saveLabAs(text: string, suggested: string): Promise<string | null> {
    if (isDesktop()) {
      const { save } = await import("@tauri-apps/plugin-dialog");
      const path = await save({ defaultPath: nerdyName(suggested), filters: [FILTER] });
      if (!path) return null;
      await writeLabAt(path, text);
      return path;
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type: "application/json" }));
    a.download = nerdyName(suggested);
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    return "";
  }

  /** a picked lab file: its text and its path (null in a browser); null when cancelled */
  async function openLabFile(): Promise<{ text: string; path: string | null; name: string } | null> {
    if (isDesktop()) {
      const { open } = await import("@tauri-apps/plugin-dialog");
      const path = await open({ multiple: false, directory: false, filters: [OPEN_FILTER] });
      if (typeof path !== "string") return null;
      const fs = await import("@tauri-apps/plugin-fs");
      return { text: await fs.readTextFile(path), path, name: fileNameOf(path) };
    }
    const file = await new Promise<File | null>((resolve) => {
      const input = document.createElement("input");
      input.type = "file";
      input.accept = OPEN_ACCEPT;
      input.onchange = () => resolve(input.files?.[0] ?? null);
      input.oncancel = () => resolve(null);
      input.click();
    });
    return file ? { text: await file.text(), path: null, name: file.name } : null;
  }

  // ---- The open bench's file, for this session ----

  let state: FileState<Doc> = { path: null, name: "", saved: null, failed: false };
  const listeners = new Set<() => void>();
  const fileState = {
    get: () => state,
    set(patch: Partial<FileState<Doc>>) {
      state = { ...state, ...patch };
      for (const l of listeners) l();
    },
    subscribe(l: () => void) {
      listeners.add(l);
      return () => void listeners.delete(l);
    },
  };
  const useFileState = () => useSyncExternalStore(fileState.subscribe, fileState.get, fileState.get);

  return { saveLabAs, openLabFile, fileState, useFileState };
}
