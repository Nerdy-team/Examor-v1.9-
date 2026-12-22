"use client";

import { isTauri } from "@/app/_lib/isTauri";
import { updateRestart } from "@/app/_lib/openedFile";
import { addEditGuard, licenceServerUrl, onLiveUpdate, subscribeLicence, updatesAllowed } from "@/app/_licence/licence";
import type { AppLang } from "@/app/_lang/appLang";

// Nerdy's updates, the page's side (the desktop side: src-tauri/src/update.rs; the server: licence-server/src/worker.js
// "Updates"). The team releases a version from the key maker; the server rings every open app on its live link (licence.ts
// onLiveUpdate) and the app asks at once; it also asks when it starts. The bar (UpdateBar.tsx) offers "Update now" and
// "Later"; a required update has no "Later" and editing waits until it is installed (an edit guard on canEdit). "Update
// now" first writes the open exam (registerBeforeUpdate: the editor's flushSave), then the desktop side downloads, checks
// the signature, runs the installer and Nerdy opens again on the new version.

export type UpdateTexts = { ar: string; fr: string; en: string };
export type UpdateOffer = {
  version: string;
  current: string;
  /** the teacher cannot put it off */
  required: boolean;
  /** "back": the version here was taken back by the team, an older one replaces it */
  kind: "up" | "back";
  texts: UpdateTexts;
};
export type UpdatePhase = "idle" | "saving" | "downloading" | "installing" | "failed";

type Snapshot = {
  offer: UpdateOffer | null;
  /** the version the teacher put off with "Later" (until Nerdy starts again, or a newer one comes) */
  later: string | null;
  phase: UpdatePhase;
  progress: { done: number; total: number | null } | null;
  /** grows on each edit refused while a required update waits: the bar shows itself */
  nudge: number;
};

let snap: Snapshot = { offer: null, later: null, phase: "idle", progress: null, nudge: 0 };
const listeners = new Set<() => void>();
function set(patch: Partial<Snapshot>) {
  snap = { ...snap, ...patch };
  listeners.forEach((f) => f());
}
export const subscribeUpdate = (f: () => void) => {
  listeners.add(f);
  return () => void listeners.delete(f);
};
export const updateSnapshot = () => snap;
const SERVER: Snapshot = { offer: null, later: null, phase: "idle", progress: null, nudge: 0 };
export const updateServerSnapshot = () => SERVER;

/** the notes in the interface language; an empty one falls back to the others */
export function notesFor(texts: UpdateTexts | null | undefined, lang: AppLang): string {
  if (!texts) return "";
  for (const l of [lang, "ar", "fr", "en"] as const) if (texts[l]?.trim()) return texts[l].trim();
  return "";
}

/** is the bar shown: an offer not put off (a required one cannot be) */
export const barShown = (s: Snapshot) => !!s.offer && (s.offer.required || s.later !== s.offer.version);

/** what the server answered, checked: null when it is not an offer */
export function offerOf(v: unknown): UpdateOffer | null {
  const o = v as Partial<UpdateOffer> | null;
  if (!o || typeof o.version !== "string" || !o.version) return null;
  const t = (o.texts ?? {}) as Partial<UpdateTexts>;
  const str = (x: unknown) => (typeof x === "string" ? x : "");
  return { version: o.version, current: str(o.current), required: o.required === true || o.kind === "back", kind: o.kind === "back" ? "back" : "up", texts: { ar: str(t.ar), fr: str(t.fr), en: str(t.en) } };
}

// Development only: localStorage["nerdy.update.fake"] = JSON of an offer ({"version":"1.0.2","required":true,...}) shows
// the bar in a browser, and "Update now" pretends to download. Never in a production build.
const FAKE = "nerdy.update.fake";
function fake(): UpdateOffer | null {
  if (process.env.NODE_ENV === "production") return null;
  try {
    const raw = localStorage.getItem(FAKE);
    return raw ? offerOf({ current: "1.0.0", ...JSON.parse(raw) }) : null;
  } catch {
    return null;
  }
}

async function invoke<T>(cmd: string, args?: Record<string, unknown>): Promise<T> {
  const { invoke } = await import("@tauri-apps/api/core");
  return invoke<T>(cmd, args);
}

let asking: Promise<void> | null = null;
let lastAsked = 0;
/** Asks the server whether there is something to install (one question at a time). Offline: the offer stays as it was. */
export function checkUpdate(): Promise<void> {
  asking ??= (async () => {
    const f = fake();
    if (f) return set({ offer: f });
    if (!isTauri() || !updatesAllowed() || snap.phase !== "idle") return;
    lastAsked = Date.now();
    try {
      const offer = offerOf(await invoke<UpdateOffer | null>("update_check", { server: licenceServerUrl() }));
      // (a newer version than the one put off is shown again)
      set({ offer, later: offer && snap.later === offer.version ? snap.later : null });
    } catch {
      // no answer (offline, the server busy): ask again at the next ring or start
    }
  })().finally(() => (asking = null));
  return asking;
}

/** without the live link (a network that blocks it), the app still asks this often */
export const ASK_EVERY_MS = 6 * 60 * 60 * 1000;

let started = false;
/** asks once the licence is known, again on each ring of the live link, and every few hours */
export function startUpdates() {
  if (started || typeof window === "undefined") return;
  started = true;
  let first = false;
  const firstAsk = () => {
    if (first || !(updatesAllowed() || fake())) return;
    first = true;
    void checkUpdate();
  };
  subscribeLicence(firstAsk);
  firstAsk();
  onLiveUpdate((why) => {
    if (why === "rung" || Date.now() - lastAsked > 60 * 1000) void checkUpdate();
  });
  setInterval(() => Date.now() - lastAsked >= ASK_EVERY_MS && void checkUpdate(), 10 * 60 * 1000);
  // a required update: editing waits (each refused edit brings the bar forward)
  addEditGuard(() => {
    if (!snap.offer?.required) return true;
    set({ nudge: snap.nudge + 1 });
    return false;
  });
}

/** "Later": hides the bar until Nerdy starts again or a newer version comes (not for a required one) */
export function putOff() {
  if (snap.offer && !snap.offer.required) set({ later: snap.offer.version });
}

const beforeUpdate = new Set<() => Promise<boolean>>();
/** something to write before Nerdy is replaced (the open exam): resolves false when it could not be */
export function registerBeforeUpdate(f: () => Promise<boolean>) {
  beforeUpdate.add(f);
  return () => void beforeUpdate.delete(f);
}

/**
 * "Update now": writes the open exam, then downloads and installs; Nerdy closes and opens again on the new version.
 * `askLoseChanges` is asked when the exam could not be written (true: update anyway).
 */
export async function installUpdate(askLoseChanges: () => Promise<boolean>): Promise<void> {
  if (!snap.offer || (snap.phase !== "idle" && snap.phase !== "failed")) return;
  set({ phase: "saving", progress: null });
  const saved = await Promise.all([...beforeUpdate].map((f) => f().catch(() => false)));
  if (saved.includes(false) && !(await askLoseChanges())) return set({ phase: "idle" });
  set({ phase: "downloading", progress: { done: 0, total: null } });
  if (fake()) {
    for (let i = 1; i <= 20; i++) {
      await new Promise((r) => setTimeout(r, 80));
      set({ progress: { done: i * 1_100_000, total: 22_000_000 } });
    }
    return set({ phase: "installing" });
  }
  let unlisten: (() => void) | undefined;
  try {
    const { listen } = await import("@tauri-apps/api/event");
    unlisten = await listen<{ done: number; total: number | null }>("update-progress", (e) => {
      const { done, total } = e.payload;
      set({ progress: { done, total }, phase: total !== null && done >= total ? "installing" : "downloading" });
    });
    // (on Windows this does not come back when it works: the installer replaces Nerdy and opens it again)
    updateRestart(true);
    await invoke("update_install");
    set({ phase: "installing" });
  } catch {
    updateRestart(false);
    set({ phase: "failed" });
  } finally {
    unlisten?.();
  }
}
