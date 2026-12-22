// The files a teacher keeps where they like (an exam, a lab's bench, an experiment) end in ".nerdy": the app's own type, with its own
// icon in Windows (src-tauri/installer.nsh), opened by a double-click (app/_lib/openedFile.ts). Inside they are the same JSON as before, and
// the ".json" files saved before 2026-12-22 still open. This file imports nothing: every section uses it.

export const NERDY_EXT = "nerdy";
/** what the Open windows show: the app's files, and the ones saved before they had their own type */
export const OPEN_EXTS = [NERDY_EXT, "json"];
/** the same, for a browser's file picker */
export const OPEN_ACCEPT = ".nerdy,.json,application/json";

/** the name to save under: "x.exam.json" or "x.json" (from before) → "x.nerdy", "x.chem.json" → "x.chem.nerdy"; others as they are */
export const nerdyName = (name: string) => name.replace(/(?:\.exam)?\.json$/i, `.${NERDY_EXT}`);

export type NerdyKind = "exam" | "chemistry" | "electricity" | "experiment";

/** What a file holds, told by its content, never by its name (null: not a Nerdy file). */
export function kindOf(text: string): NerdyKind | null {
  try {
    const v = JSON.parse(text) as Record<string, unknown> | null;
    if (!v || typeof v !== "object") return null;
    if (v.format === "examor-chemistry") return "chemistry";
    if (v.format === "examor-electricity") return "electricity";
    if (v.version === 1 && Array.isArray(v.pages) && Array.isArray(v.blocks)) return "exam";
    if (v.v === 1 && Array.isArray(v.elements) && typeof v.scene === "string") return "experiment";
    return null;
  } catch {
    return null;
  }
}
