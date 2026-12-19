// What the licence tests (scripts/licence/test/*.e2e.mjs) and the practice setup (scripts/licence/sandbox.mjs) share:
// throwaway keys, a local activation server (`wrangler dev` with its own database folder), the Next dev server, a browser.
// Nothing here touches the real keys (../licences) or the real server.
import { execFileSync, spawn } from "node:child_process";
import { generateKeyPairSync } from "node:crypto";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
export const SERVER_DIR = join(REPO, "licence-server");
const WRANGLER = join(SERVER_DIR, "node_modules/wrangler/bin/wrangler.js");
const NEXT = join(REPO, "node_modules/next/dist/bin/next");
export const TAURI = join(REPO, "node_modules/@tauri-apps/cli/tauri.js");
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** imports a module of the repo by its path from the repo root */
export const load = (path) => import(pathToFileURL(join(REPO, path)).href);

/** counts OK / FAIL lines; done() ends the process with the right exit code */
export function tester(name) {
  let fails = 0;
  let count = 0;
  return {
    ok(cond, message) {
      count++;
      if (!cond) fails++;
      console.log((cond ? "  OK   " : "  FAIL ") + message);
      return !!cond;
    },
    done() {
      console.log(fails ? `${name}: ${fails} of ${count} FAILED` : `${name}: all ${count} OK`);
      process.exit(fails ? 1 : 0);
    },
    get fails() {
      return fails;
    },
  };
}

/** a free port on this computer */
export function freePort() {
  return new Promise((ok, fail) => {
    const s = createServer();
    s.on("error", fail);
    s.listen(0, "127.0.0.1", () => {
      const { port } = s.address();
      s.close(() => ok(port));
    });
  });
}

/** a new empty folder under the system's temp folder */
export const tempFolder = (prefix) => mkdtempSync(join(tmpdir(), prefix));

/** stops a process and everything it started */
export function stop(child) {
  if (!child || child.exitCode !== null) return;
  try {
    if (process.platform === "win32") execFileSync("taskkill", ["/pid", String(child.pid), "/T", "/F"], { stdio: "ignore" });
    else process.kill(-child.pid, "SIGTERM");
  } catch {}
}

/** a throwaway seller key + server key: never the real ones */
export function throwawayKeys() {
  const master = generateKeyPairSync("ed25519");
  const server = generateKeyPairSync("ed25519");
  const raw = (k) => k.export({ format: "der", type: "spki" }).subarray(-32).toString("hex");
  return {
    master: master.privateKey,
    masterHex: raw(master.publicKey),
    proofKey: server.privateKey.export({ format: "der", type: "pkcs8" }).toString("base64"),
    serverPublic: server.publicKey,
    serverHex: raw(server.publicKey),
  };
}

/** licence-server/node_modules, installed the first time */
export function serverDeps() {
  if (existsSync(WRANGLER)) return;
  console.log("Installing the activation server's tools (licence-server: npm install)…");
  execFileSync(process.platform === "win32" ? "npm.cmd" : "npm", ["install"], { cwd: SERVER_DIR, stdio: "inherit", shell: process.platform === "win32" });
}

/**
 * Runs the activation server on this computer (`wrangler dev`), its database in `data` (made empty when not given).
 * The rate limit is off unless `rateLimit` (the tests send many requests at once). `buildToken`: what the GitHub build
 * sends to upload a version (the real one is a secret on the real server). `vars`: more settings (a pretend GitHub).
 * -> { url, stop(), start() } (stop/start: to try what the app and the key maker do offline)
 */
export async function localServer({ masterHex, proofKey, data, port, rateLimit = false, buildToken = "test-build-token", vars = {}, schema = "schema.sql" }) {
  serverDeps();
  const own = !data;
  data ??= tempFolder("nerdy-server-");
  port ??= await freePort();
  // (schema: another database to start from, e.g. one as it was online before a change: test/fixtures)
  execFileSync("node", [WRANGLER, "d1", "execute", "nerdy-licence", "--local", "--persist-to", data, "--file", schema], { cwd: SERVER_DIR, stdio: "ignore" });
  const url = `http://127.0.0.1:${port}`;
  let child = null;
  const up = async () => {
    try {
      return (await fetch(url + "/", { signal: AbortSignal.timeout(2000) })).ok;
    } catch {
      return false;
    }
  };
  const server = {
    url,
    data,
    running: () => !!child,
    async start() {
      if (child) return;
      child = spawn("node", [WRANGLER, "dev", "--port", String(port), "--ip", "127.0.0.1", "--persist-to", data, "--var", `MASTER_PUBLIC:${masterHex}`, "--var", `PROOF_KEY:${proofKey}`, "--var", `RATE_LIMIT_OFF:${rateLimit ? "0" : "1"}`, "--var", `BUILD_TOKEN:${buildToken}`, ...Object.entries(vars).flatMap(([k, v]) => ["--var", `${k}:${v}`])], {
        cwd: SERVER_DIR,
        stdio: "ignore",
        detached: process.platform !== "win32",
      });
      for (let i = 0; i < 120; i++) {
        if (await up()) return;
        if (child.exitCode !== null) break;
        await sleep(500);
      }
      throw new Error("the local activation server did not start (licence-server: npx wrangler dev)");
    },
    stop() {
      stop(child);
      child = null;
    },
    close() {
      server.stop();
      // the server lets go of its database files a moment after it stops
      if (own) {
        try {
          rmSync(data, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
        } catch {}
      }
    },
  };
  await server.start();
  return server;
}

/** a POST to the server -> its JSON answer */
export const post = async (url, body) => (await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })).json();

/**
 * Runs `next dev` on `port` with these environment variables. Next allows one dev server per folder: when another one
 * runs in this repo (npm run dev, the practice setup), this fails and says so.
 */
export async function nextDev(port, env) {
  let log = "";
  const child = spawn("node", [NEXT, "dev", "-p", String(port)], { cwd: REPO, env: { ...process.env, ...env }, stdio: ["ignore", "pipe", "pipe"], detached: process.platform !== "win32" });
  child.stdout.on("data", (d) => (log += d));
  child.stderr.on("data", (d) => (log += d));
  for (let i = 0; i < 240; i++) {
    try {
      if ((await fetch(`http://localhost:${port}/`, { signal: AbortSignal.timeout(60000) })).status < 500) return child;
    } catch {}
    if (child.exitCode !== null) throw new Error("next dev stopped (is another dev server running in this folder? stop it first):\n" + log.slice(-1500));
    await sleep(1000);
  }
  stop(child);
  throw new Error("next dev did not answer:\n" + log.slice(-1500));
}

/** playwright-core with the browser already on the computer (Edge on Windows, else Chrome) */
export async function browser() {
  const { chromium } = await import("playwright-core");
  for (const channel of process.platform === "win32" ? ["msedge", "chrome"] : ["chrome", "msedge"]) {
    try {
      return await chromium.launch({ channel });
    } catch {}
  }
  return chromium.launch(); // a Playwright browser, if one is installed
}

/** starts the key maker (no window of its own) -> { url, child } */
export async function keyMaker(env) {
  const child = spawn("node", [join(REPO, "scripts/licence/keymaker.mjs"), "--no-open"], { env: { ...process.env, ...env } });
  const url = await new Promise((ok, fail) => {
    child.stdout.on("data", (d) => {
      const m = String(d).match(/http:\S+/);
      if (m) ok(m[0]);
    });
    child.on("exit", () => fail(new Error("the key maker stopped")));
  });
  return { url, child };
}

/**
 * A pretend GitHub for the key maker's "Build new version" (the server's GITHUB_API): takes workflow dispatches and
 * lists them as runs named "Build Nerdy <version>". -> { url, dispatches, runs, close() }; set `fail` to answer 422.
 */
export async function fakeGitHub() {
  const { createServer: http } = await import("node:http");
  const state = { dispatches: [], runs: [], fail: false, auth: [] };
  const server = http(async (req, res) => {
    let raw = "";
    for await (const c of req) raw += c;
    state.auth.push(req.headers.authorization);
    const send = (code, body) => (res.writeHead(code, { "content-type": "application/json" }), res.end(body === undefined ? "" : JSON.stringify(body)));
    if (req.method === "POST" && /\/actions\/workflows\/build-update\.yml\/dispatches$/.test(req.url)) {
      if (state.fail) return send(422, { message: "Workflow does not have 'workflow_dispatch' trigger" });
      const body = JSON.parse(raw);
      state.dispatches.push({ path: req.url, ...body });
      state.runs.unshift({ display_title: `Build Nerdy ${body.inputs.version}`, status: "queued", conclusion: null, html_url: `https://github.example/run/${state.runs.length + 1}`, created_at: new Date().toISOString() });
      return send(204);
    }
    if (req.method === "GET" && /\/actions\/workflows\/build-update\.yml\/runs/.test(req.url)) return send(200, { workflow_runs: state.runs });
    send(404, { message: "Not Found" });
  });
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
  return { url: `http://127.0.0.1:${server.address().port}`, ...state, state, close: () => server.close() };
}
