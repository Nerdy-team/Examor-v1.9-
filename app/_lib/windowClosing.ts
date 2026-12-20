import { isTauri } from "./isTauri";

// Closing the Nerdy window (desktop app): the close button, the taskbar, Alt+F4, an installer.
//
// Tauri keeps the window open and asks the page as soon as a page has listened for "close requested", and it forgets such a
// listener only when the window is destroyed, not when the page is left. The pages are left with a full load (Start screen,
// the Labs, back to the exams), so a listener of the editor stayed behind: on the start screen after the editor, Tauri asked a
// page that no longer answered, and the window never closed. So every page answers (`installWindowClosing`, from the root
// layout, once per page load), and what must happen first is a guard registered by the part of the page that needs it (the
// editor: the exam is written). The page says at once that it is answering (`close_answered`): a page that never does (still
// loading, broken) is closed by the app after a few seconds (src-tauri/src/closing.rs).

/** true: the window may close now; false: it stays open (the teacher chose to keep it) */
export type CloseGuard = () => Promise<boolean>;

const guards = new Set<CloseGuard>();

/** What must happen before the window closes. Returns the cleanup. */
export function registerCloseGuard(guard: CloseGuard): () => void {
  guards.add(guard);
  return () => {
    guards.delete(guard);
  };
}

/** Runs the guards in turn: false as soon as one keeps the window open. A guard that fails does not keep it open. */
export async function mayClose(): Promise<boolean> {
  for (const guard of [...guards]) {
    try {
      if (!(await guard())) return false;
    } catch (e) {
      console.error("A close guard failed:", e);
    }
  }
  return true;
}

/** `promise`, or `fallback` if it has not settled after `ms` */
export function within<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
  return new Promise<T>((done) => {
    const timer = setTimeout(() => done(fallback), ms);
    promise.then(
      (v) => {
        clearTimeout(timer);
        done(v);
      },
      () => {
        clearTimeout(timer);
        done(fallback);
      },
    );
  });
}

let installed = false;

/** This page answers the window's close requests (once per page load; it lives as long as the page). */
export function installWindowClosing(): void {
  if (installed || !isTauri()) return;
  installed = true;
  void (async () => {
    const [{ getCurrentWindow }, { invoke }] = await Promise.all([import("@tauri-apps/api/window"), import("@tauri-apps/api/core")]);
    await getCurrentWindow().onCloseRequested(async (e) => {
      void invoke("close_answered").catch(() => undefined);
      if (!(await mayClose())) e.preventDefault();
    });
  })().catch((e) => {
    installed = false;
    console.error("The window's close could not be followed:", e);
  });
}
