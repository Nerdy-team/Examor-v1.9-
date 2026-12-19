// The key maker: a small window to make licence keys without the terminal. It runs only on this computer.
//
//   double-click scripts/licence/"Nerdy key maker.cmd", or: npm run keymaker (node scripts/licence/keymaker.mjs [--no-open])
//
// Every team member runs it on their own computer with the same locked key file (and password) in a licences folder next
// to the repository. Keys are made offline; the list of teachers is shared through the activation server (syncShared).
//
// A web server on 127.0.0.1 only (other computers cannot reach it), on a free port, with a random token made at each
// start: a request without the token, or for another host name (a web page trying DNS rebinding), is refused. The page
// opens in an Edge app window (or the default browser). The private key stays locked with the password; once it is typed,
// the unlocked key lives only in this process's memory, and is forgotten after 15 minutes without use, on "Lock", and when
// the window is closed (the server then stops by itself).
import { spawn } from "node:child_process";
import { randomBytes, timingSafeEqual } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { hostname } from "node:os";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { LICENCES, SALES, SETTINGS, serverSettings } from "./folder.mjs";
import { MAX_NAME } from "./format.mjs";
import { INFO, MIN_PASSWORD, adminRequest, changePassword, deleteLine, emptyBin, forgetLine, inspectKey, issueKey, keyFileState, mergeShared, readSales, restoreLine, salesToSend, setPassword, setTest, unlockKey, updateInfo } from "./signer.mjs";
import { fingerprintHere, fixLauncher } from "./teamfiles.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const PAGE = resolve(here, "keymaker.html");
const TOKEN = randomBytes(24).toString("hex");
const IDLE_LOCK = 15 * 60_000; // forget the unlocked key after this long without use
// The window pings every 10 s (a minimized window may be slowed to once a minute) and says "bye" when it closes; no ping
// for this long = it was closed.
const GONE = 150_000;
/** a mark shown on the page (the practice setup says "TEST KEYS") */
const LABEL = String(process.env.NERDY_KEYMAKER_LABEL ?? "").slice(0, 40);
/** this computer, as the updates' history names who did what */
const WHO = hostname().replace(/[^\p{L}\p{N} ._-]+/gu, "").slice(0, 60);

let privateKey = null;
let lastUse = 0;
let lastPing = Date.now();
let failures = 0;

const lock = () => {
  privateKey = null;
};

/** the activation server's address (folder.mjs: the team's, or this computer's own) */
const settings = serverSettings;

function state() {
  if (privateKey && Date.now() - lastUse > IDLE_LOCK) lock();
  const s = settings();
  return { keyFile: keyFileState(), unlocked: !!privateKey, folder: LICENCES, sales: SALES, minPassword: MIN_PASSWORD, maxName: MAX_NAME, info: INFO, server: s.server, serverOwn: s.own, serverTeam: s.team, label: LABEL };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** the unlocked key, or a refusal the page understands (it then shows the password screen) */
function unlocked() {
  if (!state().unlocked) {
    const e = new Error("locked");
    e.locked = true;
    throw e;
  }
  lastUse = Date.now();
  return privateKey;
}

/** a signed request to the activation server: its answer, or {offline} when it cannot be reached */
async function askServer(body) {
  const server = settings().server.replace(/\/+$/, "");
  if (!server) return { ok: false, error: "no-server" };
  try {
    const r = await fetch(`${server}/v1/admin`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(adminRequest(unlocked(), body)),
      signal: AbortSignal.timeout(15000),
    });
    return await r.json();
  } catch (e) {
    if (e.locked) throw e;
    return { ok: false, error: "offline" };
  }
}

/**
 * Tells the server this computer's locked key file (its fingerprint, teamfiles.mjs), once per key file and run: the server
 * then gives the key maker's files to the computers that hold the same file (the co-workers' setup and desktop icon).
 * Offline it is tried again at the next unlock.
 */
let introduced = "";
async function introduceKeyFile() {
  try {
    const file = fingerprintHere();
    if (!file || file === introduced) return;
    const out = await askServer({ action: "team-file", file, by: WHO });
    if (out.ok) introduced = file;
  } catch {}
}

/**
 * Shares this computer's new lines with the team (the list on the activation server) and takes the others' lines into
 * keys-issued.csv. One at a time. -> {ok, pending} (pending = lines still to send) | {ok: false, error, pending}
 */
let syncing = null;
function syncShared() {
  syncing ??= (async () => {
    const put = salesToSend();
    const out = await askServer({ action: "sales-sync", put });
    if (!out.ok) return { ok: false, error: out.error, pending: put.length };
    return { ok: true, pending: mergeShared(out.rows ?? []) };
  })().finally(() => (syncing = null));
  return syncing;
}

const api = {
  state: () => state(),
  ping: () => ((lastPing = Date.now()), state()),
  lock: () => (lock(), state()),
  async unlock({ password }) {
    // a wrong password waits longer each time (scrypt alone already takes a moment)
    if (failures) await sleep(Math.min(8000, 500 * 2 ** failures));
    try {
      privateKey = unlockKey(password);
    } catch (e) {
      if (e.message !== "wrong password") throw e;
      failures++;
      return { ...state(), error: "wrong-password" };
    }
    failures = 0;
    lastUse = Date.now();
    introduceKeyFile();
    return state();
  },
  setPassword({ password }) {
    privateKey = setPassword(password);
    lastUse = Date.now();
    introduceKeyFile();
    return state();
  },
  // the old password is asked again even though the window is unlocked (someone at an unlocked window cannot change it)
  async changePassword({ old, password }) {
    unlocked();
    if (failures) await sleep(Math.min(8000, 500 * 2 ** failures));
    try {
      privateKey = changePassword(old, password);
    } catch (e) {
      if (e.message !== "wrong password") throw e;
      failures++;
      return { ...state(), error: "wrong-password" };
    }
    failures = 0;
    lastUse = Date.now();
    introduceKeyFile(); // (a new password is a new key file)
    return state();
  },
  setServer({ server }) {
    unlocked();
    const url = String(server ?? "").trim().replace(/\/+$/, "");
    if (url && !/^https:\/\/[^\s/]+$/i.test(url) && !/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/i.test(url)) throw new Error("the address looks like https://nerdy-licence.<your-name>.workers.dev");
    let saved = {};
    try {
      saved = JSON.parse(readFileSync(SETTINGS, "utf8"));
    } catch {}
    // empty = follow the team's address (licence-server/address.json) again
    writeFileSync(SETTINGS, JSON.stringify({ ...saved, server: url }, null, 2));
    return state();
  },
  // (every key made here is kept: a test key in the Test keys list)
  issue: (body) => ({ key: issueKey(unlocked(), { ...body, record: true, test: body?.test === true }) }),
  sales: () => (unlocked(), { rows: readSales(), pending: salesToSend().length }),
  update: (body) => (unlocked(), { row: updateInfo(body) }),
  inspect: ({ key }) => (unlocked(), inspectKey(key)),
  // the team's list first (so the others' keys are asked about too), then which keys are activated
  statuses: async () => {
    unlocked();
    const shared = await syncShared();
    if (!shared.ok && (shared.error === "offline" || shared.error === "no-server")) return { ok: false, error: shared.error, shared };
    const ids = [...new Set(readSales().map((r) => r.id).filter(Boolean))];
    return { ...(await askServer({ action: "status", ids })), shared };
  },
  status: async ({ id }) => askServer({ action: "status", ids: [String(id)] }),
  free: async ({ id }) => askServer({ action: "free", id: String(id) }),
  block: async ({ id, blocked }) => askServer({ action: "block", id: String(id), blocked: !!blocked }),
  history: async ({ id }) => askServer({ action: "history", id: String(id) }),
  // the bin: the change is shared with the team at once (the server then refuses, or takes back, the key);
  // offline it waits in keys-issued.csv like any change -> {lines, shared: {ok, pending, error?}}
  delete: async (line) => (unlocked(), binned(deleteLine(line))),
  restore: async (line) => (unlocked(), binned(restoreLine(line))),
  forget: async (line) => (unlocked(), binned(forgetLine(line))),
  emptyBin: async () => (unlocked(), binned(emptyBin())),
  markTest: async (line) => (unlocked(), binned(setTest(line, line?.test === true))),
  // the updates (the Updates tab): GitHub builds main, the team releases each version to the test keys, then everyone
  updates: async () => askServer({ action: "updates" }),
  updateBuild: async ({ bigger }) => askServer({ action: "update-build", bigger: bigger === true, by: WHO }),
  updateRelease: async ({ version, to, notes, required }) =>
    askServer({ action: "update-release", version: String(version), to: to === "all" ? "all" : "test", notes: notesIn(notes), required: required === true, by: WHO }),
  updateTested: async ({ version, ok }) => askServer({ action: "update-tested", version: String(version), ok: ok === true, by: WHO }),
  updateStop: async ({ version }) => askServer({ action: "update-stop", version: String(version), by: WHO }),
};
/** the notes typed in the Updates tab: the three languages, as text */
const notesIn = (n) => ({ ar: String(n?.ar ?? "").slice(0, 2000), fr: String(n?.fr ?? "").slice(0, 2000), en: String(n?.en ?? "").slice(0, 2000) });
async function binned(lines) {
  return { lines, shared: await syncShared() };
}
function allowedHost(req, port) {
  const host = String(req.headers.host ?? "").toLowerCase();
  return host === `127.0.0.1:${port}` || host === `localhost:${port}`;
}

function sameToken(given) {
  const a = Buffer.from(String(given ?? ""));
  const b = Buffer.from(TOKEN);
  return a.length === b.length && timingSafeEqual(a, b);
}

const server = createServer(async (req, res) => {
  const port = server.address().port;
  const send = (code, type, body) => {
    res.writeHead(code, {
      "content-type": type,
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
      "x-frame-options": "DENY",
      "referrer-policy": "no-referrer",
      "content-security-policy": "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
    });
    res.end(body);
  };
  if (!allowedHost(req, port)) return send(403, "text/plain", "refused");
  const url = new URL(req.url, `http://127.0.0.1:${port}`);

  if (req.method === "GET" && url.pathname === "/") {
    if (!sameToken(url.searchParams.get("t"))) return send(403, "text/plain", "Open the key maker from its launcher.");
    lastPing = Date.now();
    return send(200, "text/html; charset=utf-8", readFileSync(PAGE, "utf8").replace("__TOKEN__", TOKEN));
  }

  // the window is closing (sendBeacon cannot send headers, so the token comes in the address): stop in a few seconds,
  // unless a reload pings again
  if (req.method === "POST" && url.pathname === "/bye") {
    if (!sameToken(url.searchParams.get("t"))) return send(403, "text/plain", "refused");
    lock();
    lastPing = Math.min(lastPing, Date.now() - GONE + 6000);
    return send(204, "text/plain", "");
  }

  const name = url.pathname.startsWith("/api/") ? url.pathname.slice(5) : "";
  if (req.method !== "POST" || !Object.hasOwn(api, name)) return send(404, "text/plain", "not found");
  if (!sameToken(req.headers["x-token"])) return send(403, "text/plain", "refused");
  const origin = req.headers.origin;
  if (origin && origin !== `http://127.0.0.1:${port}` && origin !== `http://localhost:${port}`) return send(403, "text/plain", "refused");

  let raw = "";
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 64 * 1024) return send(413, "text/plain", "too big");
  }
  try {
    const out = await api[name](raw ? JSON.parse(raw) : {});
    send(200, "application/json", JSON.stringify(out));
  } catch (e) {
    send(200, "application/json", JSON.stringify(e.locked ? { ...state(), error: "locked" } : { error: e.message }));
  }
});

// a co-worker's key maker set up when it came from GitHub (git pull): its desktop icon now takes it from the server
try {
  if (fixLauncher()) console.log("The desktop icon now brings the key maker from the activation server.");
} catch {}

server.listen(0, "127.0.0.1", () => {
  const url = `http://127.0.0.1:${server.address().port}/?t=${TOKEN}`;
  console.log("Nerdy key maker is running on this computer only.");
  console.log("It stops by itself when its window is closed (or press Ctrl+C here).\n");
  if (process.argv.includes("--no-open")) {
    console.log(url);
    return;
  }
  const edge = ["C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Microsoft/Edge/Application/msedge.exe"].find(existsSync);
  if (edge) spawn(edge, [`--app=${url}`, "--window-size=1180,820"], { detached: true, stdio: "ignore" }).unref();
  else if (process.platform === "win32") spawn("cmd", ["/c", "start", "", url], { detached: true, stdio: "ignore" }).unref();
  else spawn(process.platform === "darwin" ? "open" : "xdg-open", [url], { detached: true, stdio: "ignore" }).unref();
});

// the window was closed: forget the key and stop
setInterval(() => {
  if (privateKey && Date.now() - lastUse > IDLE_LOCK) lock();
  if (Date.now() - lastPing > GONE) {
    lock();
    console.log("The key maker window was closed. Stopped.");
    process.exit(0);
  }
}, 5000).unref();
// keep running while the server is open
process.on("SIGINT", () => process.exit(0));
