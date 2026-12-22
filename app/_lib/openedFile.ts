import { loadAppLang } from "@/app/_lang/appLang";
import { kindOf, type NerdyKind } from "@/app/_labkit/nerdyFile";
import { onOpener, openerOf } from "@/app/_labkit/openers";
import { isTauri } from "./isTauri";
import { mayClose } from "./windowClosing";

// A .nerdy file double-clicked in Windows (desktop app). The desktop side (src-tauri/src/opened.rs) keeps its path until a page takes
// it, and says so with "opened-file" when Nerdy was already open. Each page that can show a kind of file registers an opener once
// it is ready (app/_labkit/openers.ts); a file for another page leads there (what is open is written first, as when the window
// closes), and that page takes it. Runs on every page the licence lets show (OpenedFile.tsx, inside LicenceGate).

/** the page of each kind (the 3D chemistry lab takes a chemistry file too when it is the one open) */
export const PAGE_OF: Record<NerdyKind, string> = { exam: "/exams", chemistry: "/chemistry", electricity: "/electricity", experiment: "/lab" };

const plain = (path: string) => path.replace(/\.html$/, "").replace(/\/+$/, "") || "/";
export const showsKind = (path: string, kind: NerdyKind) => plain(path) === PAGE_OF[kind] || (kind === "chemistry" && plain(path) === "/chemistry/3d");

// the file a page was opened for: once there, it is not led there again (a Lab closed by the licence, a page left before it was ready)
const SENT = "nerdy.opened.sent";
// an update starts Nerdy again with the same file as the last start: the work since then stays instead
const UPDATING = "nerdy.opened.updating";
const UPDATE_LIMIT_MS = 10 * 60_000;

const NOT_NERDY = {
  en: "This file can't be opened: it is damaged, or it is not a Nerdy file.",
  fr: "Impossible d'ouvrir ce fichier : il est endommagé, ou ce n'est pas un fichier Nerdy.",
  ar: "لا يمكن فتح هذا الملف: إنه تالف أو ليس ملف Nerdy.",
};

let checking = false;
let again = false;
/** after an update: the file of the last start being dropped, before any page may take it */
let dropping: Promise<unknown> = Promise.resolve();

const invoke = async <T>(command: string, args?: Record<string, unknown>) => (await import("@tauri-apps/api/core")).invoke<T>(command, args);

/** The file waiting, if any: shown here, or its page opened. */
export async function checkOpened(): Promise<void> {
  if (!isTauri()) return;
  if (checking) {
    again = true;
    return;
  }
  checking = true;
  try {
    do {
      again = false;
      await checkOnce();
    } while (again);
  } catch (e) {
    console.error("The opened file:", e);
  } finally {
    checking = false;
  }
}

async function checkOnce(): Promise<void> {
  await dropping;
  const path = await invoke<string | null>("opened_file");
  if (!path) return;
  const done = () => {
    sessionStorage.removeItem(SENT);
    return invoke<void>("opened_done", { path });
  };
  const text = await import("@tauri-apps/plugin-fs").then((fs) => fs.readTextFile(path)).catch(() => null);
  const kind = text === null ? null : kindOf(text);
  if (text === null || !kind) {
    await done();
    const { message } = await import("@tauri-apps/plugin-dialog");
    await message(NOT_NERDY[loadAppLang()], { title: "Nerdy", kind: "warning" });
    return;
  }
  const opener = openerOf(kind);
  if (opener) {
    await done();
    return void (await opener({ path, name: path.split(/[\\/]/).pop() ?? path, text }));
  }
  if (showsKind(window.location.pathname, kind)) return; // (its page is still starting: it registers its opener when ready)
  if (sessionStorage.getItem(SENT) === path || !(await mayClose())) return done();
  sessionStorage.setItem(SENT, path);
  window.location.assign(new URL(PAGE_OF[kind], window.location.href).toString());
}

let installed = false;

/** This page follows the files opened from Windows (once per page load; it lives as long as the page). */
export function installOpenedFile(): void {
  if (installed || !isTauri()) return;
  installed = true;
  onOpener(() => void checkOpened());
  const updating = Number(localStorage.getItem(UPDATING));
  localStorage.removeItem(UPDATING);
  if (updating && Date.now() - updating < UPDATE_LIMIT_MS) dropping = invoke("opened_done", { path: null }).catch(() => undefined);
  void (async () => {
    const { listen } = await import("@tauri-apps/api/event");
    await listen("opened-file", () => {
      sessionStorage.removeItem(SENT);
      void checkOpened();
    });
    await checkOpened();
  })().catch((e) => console.error("The files opened from Windows could not be followed:", e));
}

/** Nerdy is about to be replaced by an update, which starts it again (false: the update failed). */
export function updateRestart(on: boolean): void {
  if (on) localStorage.setItem(UPDATING, String(Date.now()));
  else localStorage.removeItem(UPDATING);
}
