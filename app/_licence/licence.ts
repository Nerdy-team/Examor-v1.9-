"use client";

import { isTauri } from "@/app/_lib/isTauri";
import serverAddress from "@/licence-server/address.json";

// The licence, as the desktop app reports it (src-tauri/src/licence.rs checks the key and the server's proof; keys are made
// by scripts/licence/; the activation server is licence-server/). One small store for the whole app: the gate
// (LicenceGate.tsx) draws from it, and the exam editor asks it whether it may save a change (canEdit, used in useExam's
// commit). The dev server in a browser (the team's work, the ads' recordings) has no licence: all is open. A built app
// opened outside its desktop window (its pages taken out of the program) stays closed: OPEN_IN_BROWSER.
//
// Online: activating a key sends it with this computer's code to the server, which ties the key to this computer and
// answers with a proof (kept by the desktop side). The app checks again quietly whenever it is online (at start, when the
// connection comes back, every few hours); a proof older than offlineDays makes the app read-only until it can check, and
// so does a clock set back behind a day the app has already seen ("clock"). The server takes the licence away (freed,
// moved, blocked, deleted) only with a refusal it signed for the nonce sent with that check: the desktop side checks it.
// While the app is open it also keeps a live link to the server (keepLive): the server rings it when its key is blocked,
// deleted or freed, and the app checks at once. Without the link (blocked by a network), it checks every 10 minutes.
// The same link says "update" when the team releases or stops a version: the updates (app/_update/update.ts) listen to it
// with onLiveUpdate, and may stop editing with addEditGuard (a required update).

export type LicenceState = "none" | "invalid" | "other-machine" | "active" | "grace" | "expired" | "check-needed" | "clock";

export type LicenceStatus = {
  state: LicenceState;
  /** this computer's code, "XXXX-XXXX-XXXX-XXXX" */
  machine: string;
  name: string | null;
  /** days since 1970-01-01 (UTC) */
  issued: number | null;
  expires: number | null;
  /** days to the last day, negative after it */
  daysLeft: number | null;
  graceDays: number;
  /** the key kept on this computer (sent again for the checks) */
  key: string | null;
  /** the day the server last confirmed it (days since 1970) */
  checked: number | null;
  /** days the app may still go without a check, negative once past */
  offlineLeft: number | null;
  offlineDays: number;
  /** why the server took the licence away */
  lost: "freed" | "moved" | "blocked" | null;
};

/** why a key was not activated: checked here (format, signature, expired), by the server (other-machine, blocked,
 *  expired), or no answer (offline, server) */
export type ActivationError = "format" | "signature" | "expired" | "other-machine" | "blocked" | "offline" | "server";
type Prepared = { error: "format" | "signature" | "expired" | null; machine: string };
type Activation = { ok: boolean; error: string | null; status: LicenceStatus };

/** The activation server: its address is kept in ONE place, licence-server/address.json (the key maker reads it too).
 *  NEXT_PUBLIC_LICENCE_SERVER at build time chooses another one (the tests, the practice setup). The window's content
 *  security policy must allow the address: connect-src in src-tauri/tauri.conf.json (it allows https://*.workers.dev; a
 *  server on your own domain must be added there). */
export const LICENCE_SERVER = (process.env.NEXT_PUBLIC_LICENCE_SERVER || serverAddress.address).replace(/\/+$/, "");

/** Do the pages work in a plain browser, without a licence: the dev server only. NEXT_PUBLIC_OPEN_IN_BROWSER=1 at build time
 *  makes a build that does (never for the installer: scripts/update/publish.mjs clears it). */
const OPEN_IN_BROWSER = process.env.NODE_ENV !== "production" || process.env.NEXT_PUBLIC_OPEN_IN_BROWSER === "1";

/** what the app may do: "open" (no licence needed: the dev server), "checking", "locked" (activation screen; nothing in a browser),
 *  "full" (active or in its grace), "read-only" (ended, or not checked online for too long: exams open, print and export;
 *  no edits, no Labs) */
export type LicenceMode = "open" | "checking" | "locked" | "full" | "read-only";

export function modeOf(status: LicenceStatus | null, desktop: boolean, openInBrowser = OPEN_IN_BROWSER): LicenceMode {
  if (!desktop) return openInBrowser ? "open" : "locked";
  if (!status) return "checking";
  switch (status.state) {
    case "active":
    case "grace":
      return "full";
    case "expired":
    case "check-needed":
    case "clock":
      return "read-only";
    default:
      return "locked";
  }
}

/** a reminder shows in the last REMIND_DAYS days before the end */
export const REMIND_DAYS = 14;
/** "connect soon" shows when this few days are left without a check */
export const CHECK_REMIND_DAYS = 7;

export type NoticeKind = "remind" | "grace" | "read-only" | "check" | "check-soon" | "clock";

/** the floating notice, the most pressing first */
export function noticeOf(status: LicenceStatus | null): NoticeKind | null {
  if (!status || status.daysLeft === null) return null;
  if (status.state === "expired") return "read-only";
  if (status.state === "clock") return "clock";
  if (status.state === "check-needed") return "check";
  if (status.state === "grace") return "grace";
  if (status.state === "active" && status.daysLeft < REMIND_DAYS) return "remind";
  if (status.offlineLeft !== null && status.offlineLeft < CHECK_REMIND_DAYS) return "check-soon";
  return null;
}

/** days of grace left (0 on the last one) */
export const graceLeft = (s: LicenceStatus) => Math.max(0, s.graceDays + (s.daysLeft ?? 0));

/** a day number (days since 1970) as a date in the interface language */
export function formatDay(day: number, lang: string): string {
  const locale = lang === "ar" ? "ar-DZ-u-nu-latn" : lang === "fr" ? "fr-FR" : "en-GB";
  return new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(day * 86400000));
}

/** the Lab routes, closed while the licence is read-only (the start screen, the Labs hub and the exam editor stay open) */
const LAB_ROUTES = ["/lab", "/chemistry", "/electricity", "/biology", "/lessons", "/circuits"];
export const isLabRoute = (path: string) => LAB_ROUTES.some((r) => path === r || path.startsWith(r + "/"));

/** the server's answer for an activation or a check */
type ServerAnswer = { ok: true; proof: string } | { ok: false; error: string; refusal?: string };

/** 16 random bytes as 32 hex digits: sent with a check, the server signs its refusal with it */
export function newNonce(): string {
  const b = new Uint8Array(16);
  crypto.getRandomValues(b);
  return Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
}

type Question = { key: string; machine: string; check?: boolean; nonce?: string };

/** how long the page's own request has before the desktop side asks too */
const SECOND_WAY_MS = 4000;

/** Asks the server; "offline" when it cannot be reached (no internet, timeout). Two ways: the page's own request, and when
 *  it fails or takes long, the desktop side's (src-tauri/src/net.rs), which finds the server where the provider's DNS
 *  gives a dead address. The first answer counts; asking twice is safe (a key already on this computer stays on it). */
export async function askServer(
  body: Question,
  fetcher: typeof fetch = fetch,
  second: ((body: Question) => Promise<unknown>) | null = isTauri() ? (b) => invoke("server_ask", { server: serverUrl(), body: b }) : null,
  secondAfter = SECOND_WAY_MS,
): Promise<ServerAnswer | "offline"> {
  const page = askFromPage(body, fetcher);
  if (!second) return page;
  let t: ReturnType<typeof setTimeout> | undefined;
  const early = await Promise.race([page, new Promise<"offline">((r) => (t = setTimeout(() => r("offline"), secondAfter)))]);
  clearTimeout(t);
  if (early !== "offline") return early;
  const desk = second(body).then(answerOf, () => "offline" as const);
  return Promise.race([page.then((a) => (a === "offline" ? desk : a)), desk.then((a) => (a === "offline" ? page : a))]);
}

const answerOf = (out: unknown): ServerAnswer => (typeof (out as ServerAnswer | null)?.ok === "boolean" ? (out as ServerAnswer) : { ok: false, error: "server" });

async function askFromPage(body: Question, fetcher: typeof fetch): Promise<ServerAnswer | "offline"> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 20000);
  try {
    const r = await fetcher(`${serverUrl()}/v1/activate`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      signal: ctrl.signal,
    });
    return answerOf(await r.json());
  } catch {
    return "offline";
  } finally {
    clearTimeout(t);
  }
}

/** the server's refusal, as the activation screen says it */
export function activationErrorOf(error: string): ActivationError {
  return (["format", "signature", "expired", "other-machine", "blocked"] as const).find((e) => e === error) ?? "server";
}

// ---- the store ----

type Snapshot = { status: LicenceStatus | null; mode: LicenceMode; dialog: boolean; nudge: number };
let snap: Snapshot = { status: null, mode: "checking", dialog: false, nudge: 0 };
const listeners = new Set<() => void>();
function set(patch: Partial<Snapshot>) {
  snap = { ...snap, ...patch };
  snap.mode = modeOf(snap.status, desktop());
  listeners.forEach((f) => f());
}
export const subscribeLicence = (f: () => void) => {
  listeners.add(f);
  return () => void listeners.delete(f);
};
export const licenceSnapshot = () => snap;
const SERVER: Snapshot = { status: null, mode: "checking", dialog: false, nudge: 0 };
export const licenceServerSnapshot = () => SERVER;

// Development only: `localStorage["nerdy.licence.fake"] = "grace"` (or any state) shows that state in a browser, to work on
// the screens without the desktop app; a fake activation takes any text starting with NERDY- (and "NERDY-taken",
// "NERDY-blocked", "NERDY-offline" show those refusals). `localStorage["nerdy.licence.server"]` points a development build
// at another activation server (a local `wrangler dev`). Never in a production build.
const FAKE_KEY = "nerdy.licence.fake";
const dev = () => process.env.NODE_ENV !== "production";
function stored(name: string): string | null {
  if (!dev()) return null;
  try {
    return localStorage.getItem(name);
  } catch {
    return null;
  }
}
const fake = () => stored(FAKE_KEY) as LicenceState | null;
const serverUrl = () => stored("nerdy.licence.server")?.replace(/\/+$/, "") || LICENCE_SERVER;
/** the activation server this app talks to (the updates ask the same one) */
export const licenceServerUrl = () => serverUrl();
// The team's `tauri dev` runs without a licence (a developer's computer should not take a teacher's key). To test the
// licence in development: NEXT_PUBLIC_LICENCE_IN_DEV=1 when starting `next dev`, or localStorage["nerdy.licence.enforce"] = "1".
const devFree = () => dev() && process.env.NEXT_PUBLIC_LICENCE_IN_DEV !== "1" && stored("nerdy.licence.enforce") !== "1";
const desktop = () => (isTauri() && !devFree()) || fake() !== null;

function fakeStatus(state: LicenceState): LicenceStatus {
  const today = Math.floor(Date.now() / 86400000);
  const daysLeft = { active: 200, grace: -5, expired: -40, "check-needed": 150, clock: 150 }[state as "active"] ?? null;
  const named = daysLeft !== null || state === "other-machine";
  const offlineLeft = state === "check-needed" ? -2 : daysLeft !== null ? Number(stored("nerdy.licence.fakeOffline") ?? 25) : null;
  return {
    state,
    machine: "3AMR-0EYW-4T8N-2VZC",
    name: named ? "Test teacher" : null,
    issued: named ? today - 100 : null,
    expires: daysLeft !== null ? today + daysLeft : null,
    daysLeft,
    graceDays: 14,
    key: named ? "NERDY-fake" : null,
    checked: offlineLeft !== null ? today - (30 - offlineLeft) : null,
    offlineLeft,
    offlineDays: 30,
    lost: (stored("nerdy.licence.fakeLost") as LicenceStatus["lost"]) ?? null,
  };
}

async function invoke<T>(cmd: string, args?: Record<string, unknown>): Promise<T> {
  const { invoke } = await import("@tauri-apps/api/core");
  return invoke<T>(cmd, args);
}

let started = false;
/** reads the licence once (the gate calls it when it first shows), then checks it online whenever it can */
export function startLicence() {
  if (started) return;
  started = true;
  void refreshLicence().then(() => recheckLicence());
  if (typeof window !== "undefined") {
    window.addEventListener("online", () => void recheckLicence());
    setInterval(() => void recheckLicence(), 5 * 60 * 1000);
    subscribeLicence(keepLive);
  }
}

// ---- the live link ----
// A WebSocket to the server's /v1/live for this key's id: the server sends "check" when the key is blocked, deleted or
// freed. It is only a doorbell: what takes the licence away is still the signed refusal of the check that follows.

/** the key's id (16 hex digits), read from the key text the way the server reads it; null when it is not one */
export function keyIdOf(key: string): string | null {
  const s = key.replace(/\s+/g, "");
  if (!/^nerdy-/i.test(s)) return null;
  try {
    const bin = atob(s.slice(6).replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length - 6 + 3) % 4));
    if (bin.length < 15 + 64 || bin.charCodeAt(0) !== 2) return null;
    return Array.from(bin.slice(1, 9), (c) => c.charCodeAt(0).toString(16).padStart(2, "0")).join("");
  } catch {
    return null;
  }
}

/** the live link's address for a key id (http -> ws, https -> wss) */
export const liveUrl = (id: string) => serverUrl().replace(/^http/i, "ws") + "/v1/live?id=" + id;

const PING_MS = 45 * 1000;
let live: { id: string; ws: WebSocket | null; open: boolean; retry: number; timer: ReturnType<typeof setTimeout> | null; ping: ReturnType<typeof setInterval> | null } | null = null;

/** opens, keeps or closes the live link to follow the licence (called on every change of the store) */
function keepLive() {
  const st = snap.status;
  const id = desktop() && !fake() && typeof WebSocket !== "undefined" && st?.key && ["active", "grace", "check-needed", "clock"].includes(st.state) ? keyIdOf(st.key) : null;
  if (live?.id === id) return;
  closeLive();
  if (!id) return;
  live = { id, ws: null, open: false, retry: 0, timer: null, ping: null };
  connectLive(live);
}

function closeLive() {
  if (!live) return;
  const l = live;
  live = null;
  if (l.timer) clearTimeout(l.timer);
  if (l.ping) clearInterval(l.ping);
  try {
    l.ws?.close();
  } catch {}
}

function connectLive(l: NonNullable<typeof live>) {
  let ws: WebSocket;
  try {
    ws = new WebSocket(liveUrl(l.id));
  } catch {
    return retryLive(l);
  }
  l.ws = ws;
  ws.onopen = () => {
    if (live !== l) return ws.close();
    l.open = true;
    l.retry = 0;
    l.ping = setInterval(() => ws.readyState === WebSocket.OPEN && ws.send("ping"), PING_MS);
    // back online after a while: the key may have changed meanwhile (and a version may have been released)
    if (Date.now() - lastCheck() > 60 * 1000) void recheckLicence(true);
    liveUpdate.forEach((f) => f("open"));
  };
  ws.onmessage = (e) => {
    if (live !== l) return;
    if (e.data === "check") void recheckLicence(true);
    if (e.data === "update") liveUpdate.forEach((f) => f("rung"));
  };
  ws.onclose = () => {
    if (l.ping) clearInterval(l.ping);
    l.ping = null;
    l.open = false;
    if (live === l) retryLive(l);
  };
}

/** tries again later: 2 s, 4 s, 8 s ... at most 5 minutes */
function retryLive(l: NonNullable<typeof live>) {
  if (live !== l) return;
  const wait = Math.min(5 * 60 * 1000, 2000 * 2 ** l.retry++);
  l.timer = setTimeout(() => live === l && connectLive(l), wait);
}

const liveUpdate = new Set<(why: "rung" | "open") => void>();
/** the live link's "update" (a version released or stopped: "rung") and each time it opens ("open": it may have been
 *  closed while one was released) */
export function onLiveUpdate(f: (why: "rung" | "open") => void) {
  liveUpdate.add(f);
  return () => void liveUpdate.delete(f);
}

/** May this copy ask for updates: the desktop app with a licence key the server may still take (it decides) */
export function updatesAllowed(): boolean {
  const st = snap.status;
  return desktop() && !fake() && !!st?.key && ["active", "grace", "check-needed", "clock"].includes(st.state);
}

/** is the live link open (the quiet checks can then be hours apart) */
export const liveOpen = () => !!live?.open;

export async function refreshLicence() {
  const f = fake();
  if (f) return set({ status: fakeStatus(f) });
  if (!isTauri() || devFree()) return set({ status: null });
  try {
    set({ status: await invoke<LicenceStatus>("licence_status") });
  } catch {
    // the desktop side did not answer: treat as no key, so the teacher sees the activation screen
    set({ status: { state: "none", machine: "", name: null, issued: null, expires: null, daysLeft: null, graceDays: 14, key: null, checked: null, offlineLeft: null, offlineDays: 30, lost: null } });
  }
}

/** checks a key typed in, asks the server to activate it on this computer and keeps it; returns why it failed, or null */
export async function activateLicence(key: string): Promise<ActivationError | null> {
  const f = fake();
  if (f) {
    if (!/^\s*nerdy-/i.test(key)) return "format";
    const refusal = { "nerdy-taken": "other-machine", "nerdy-blocked": "blocked", "nerdy-offline": "offline" }[key.trim().toLowerCase()];
    if (refusal) return refusal as ActivationError;
    localStorage.setItem(FAKE_KEY, "active");
    localStorage.removeItem("nerdy.licence.fakeLost");
    set({ status: fakeStatus("active") });
    return null;
  }
  const prepared = await invoke<Prepared>("licence_prepare", { key });
  if (prepared.error) return prepared.error;
  const answer = await askServer({ key: key.replace(/\s+/g, ""), machine: prepared.machine });
  if (answer === "offline") return "offline";
  if (!answer.ok) return activationErrorOf(answer.error);
  const r = await invoke<Activation>("licence_activate", { key, proof: answer.proof });
  if (r.ok) markChecked();
  set({ status: r.status });
  return r.ok ? null : "server";
}

let checking: Promise<"ok" | "offline" | "lost" | "skipped"> | null = null;
/** when the server last answered a check (this computer's local storage; only spaces the quiet checks out) */
const LAST_CHECK = "nerdy.licence.lastCheck";
export const CHECK_EVERY_MS = 6 * 60 * 60 * 1000;
/** without the live link: a check every 10 minutes, so a block still lands soon */
export const CHECK_WITHOUT_LIVE_MS = 10 * 60 * 1000;
function lastCheck(): number {
  try {
    return Number(localStorage.getItem(LAST_CHECK)) || 0;
  } catch {
    return 0;
  }
}
function markChecked() {
  try {
    localStorage.setItem(LAST_CHECK, String(Date.now()));
  } catch {}
}

/**
 * Asks the server again whether this computer's key is still its own. Quiet: at most every 6 hours once the server has
 * answered (every 10 minutes while the live link is down), unless `now` (the notice's "Check now", or the live link's
 * ring, which first read the licence again: the clock may have been set right). The server may say the key was freed, moved or blocked: then the licence is removed here, if the desktop side
 * finds that refusal signed by the server for this check.
 */
export function recheckLicence(now = false): Promise<"ok" | "offline" | "lost" | "skipped"> {
  checking ??= (async () => {
    if (now && !fake()) await refreshLicence();
    const st = snap.status;
    if (!st?.key || !["active", "grace", "check-needed", "clock"].includes(st.state)) return "skipped";
    if (!now && Date.now() - lastCheck() < (liveOpen() ? CHECK_EVERY_MS : CHECK_WITHOUT_LIVE_MS)) return "skipped";
    if (fake()) {
      await new Promise((r) => setTimeout(r, 400));
      if (stored("nerdy.licence.fakeNet") === "off") return "offline";
      localStorage.setItem(FAKE_KEY, "active");
      set({ status: fakeStatus("active") });
      return "ok";
    }
    const nonce = newNonce();
    const answer = await askServer({ key: st.key, machine: st.machine, check: true, nonce });
    if (answer === "offline") return "offline";
    markChecked();
    if (answer.ok) {
      try {
        set({ status: await invoke<LicenceStatus>("licence_confirm", { proof: answer.proof }) });
        return "ok";
      } catch {
        return "offline";
      }
    }
    if ((answer.error === "freed" || answer.error === "moved" || answer.error === "blocked") && answer.refusal) {
      try {
        set({ status: await invoke<LicenceStatus>("licence_drop", { reason: answer.error, refusal: answer.refusal, nonce }) });
        return "lost";
      } catch {
        return "offline"; // not the server's refusal (a fake server, a network in the middle): the licence stays
      }
    }
    return "offline"; // the server could not answer properly: try again later
  })().finally(() => (checking = null));
  return checking;
}

export const openLicenceDialog = () => set({ dialog: true });
export const closeLicenceDialog = () => set({ dialog: false });

const editGuards = new Set<() => boolean>();
/** another reason editing waits (a required update): the guard answers false to refuse, and shows why itself */
export function addEditGuard(guard: () => boolean) {
  editGuards.add(guard);
  return () => void editGuards.delete(guard);
}

/** May the exam be changed? False while the licence is read-only (each refusal makes the notice show itself), or while
 *  a guard refuses (a required update waiting to be installed). */
export function canEdit(): boolean {
  for (const guard of editGuards) if (!guard()) return false;
  if (snap.mode !== "read-only") return true;
  set({ nudge: snap.nudge + 1 });
  return false;
}
