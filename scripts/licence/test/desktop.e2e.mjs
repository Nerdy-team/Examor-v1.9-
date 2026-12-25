// The real desktop app (a development build with a hidden window) against a local activation server, with throwaway keys
// and two pretend computers (NERDY_TEST_MACHINE, development builds only): activation screen, forged/ended keys, offline,
// activation, offline restart, another computer refused, freed and moved, grace days, blocked and deleted while open (the live link), blocked while closed.
//   node scripts/licence/test/desktop.e2e.mjs [--shots <folder>]
// Windows. Builds src-tauri with its own app identity (com.examor.licencetests: its own data folder, never the real app's),
// the first time takes several minutes. Needs no other dev server running in this folder.
import { execFileSync, spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { REPO, load, localServer, nextDev, post, sleep, stop, tester, throwawayKeys } from "./common.mjs";

const t = tester("desktop app");
const shots = process.argv.includes("--shots") ? process.argv[process.argv.indexOf("--shots") + 1] : null;
const shot = (s, name) => (shots ? s.page.screenshot({ path: join(shots, name) }) : null);
const IDENTITY = "com.examor.licencetests";
const NEXT_PORT = 3017; // fixed: the address is built into the app
const CDP = 9345;
const DATA = join(process.env.APPDATA, IDENTITY);
const EXE = join(REPO, "src-tauri/target/debug/app.exe");
const F = await load("scripts/licence/format.mjs");
const S = await load("scripts/licence/signer.mjs");
const keys = throwawayKeys();
const codeOf = (name) => F.encodeMachine(createHash("sha256").update("nerdy-machine-v2:" + `test-computer:${name}`.toLowerCase()).digest().subarray(0, F.MACHINE_BYTES));
const cleanData = () => {
  for (const d of [DATA, join(process.env.LOCALAPPDATA, IDENTITY)]) {
    try {
      rmSync(d, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
    } catch {}
  }
};

// 1. the app, built with its own identity, a hidden window and a debugging port
const conf = JSON.parse(readFileSync(join(REPO, "src-tauri/tauri.conf.json"), "utf8"));
const window = { ...conf.app.windows[0], visible: false, additionalBrowserArgs: `--disable-features=msWebOOUI,msPdfOOUI,msSmartScreenProtection --remote-debugging-port=${CDP}` };
const TAURI_CONFIG = JSON.stringify({ identifier: IDENTITY, build: { devUrl: `http://localhost:${NEXT_PORT}`, beforeDevCommand: "" }, app: { windows: [window] } });
console.log("Building the app for the test (cargo build; the first time takes several minutes)…");
execFileSync("cargo", ["build", "--manifest-path", join(REPO, "src-tauri/Cargo.toml")], { env: { ...process.env, TAURI_CONFIG }, stdio: ["ignore", "ignore", "inherit"] });

const server = await localServer(keys);
const next = await nextDev(NEXT_PORT, { NEXT_PUBLIC_LICENCE_IN_DEV: "1", NEXT_PUBLIC_LICENCE_SERVER: server.url });
const { chromium } = await import("playwright-core");
let current = null;

/** starts the app as a pretend computer -> { app, browser, page } */
async function launch(machine) {
  const app = spawn(EXE, [], { cwd: join(REPO, "src-tauri"), stdio: "ignore", env: { ...process.env, NERDY_TEST_MASTER: keys.masterHex, NERDY_TEST_SERVER: keys.serverHex, NERDY_TEST_MACHINE: machine } });
  for (let i = 0; i < 90; i++) {
    try {
      const browser = await chromium.connectOverCDP(`http://127.0.0.1:${CDP}`);
      const ctx = browser.contexts()[0];
      let page = ctx.pages()[0];
      for (let j = 0; !page && j < 40; j++) {
        await sleep(250);
        page = ctx.pages()[0];
      }
      await page.waitForURL(new RegExp(`localhost:${NEXT_PORT}`), { timeout: 120000 });
      await page.waitForLoadState("domcontentloaded");
      current = { app, browser, page };
      return current;
    } catch {
      await sleep(1000);
    }
  }
  throw new Error("the app did not open its debugging port");
}
async function quit(s) {
  const ended = new Promise((done) => s.app.once("exit", () => done(true)));
  await s.page.evaluate(() => window.__TAURI_INTERNALS__.invoke("plugin:window|close", { label: "main" })).catch(() => {});
  await s.browser.close().catch(() => {});
  t.ok(s.app.exitCode !== null || (await Promise.race([ended, sleep(10000).then(() => false)])), "the app ends by itself once its window is closed");
  stop(s.app);
  current = null;
}
const status = (s) => s.page.evaluate(() => window.__TAURI_INTERNALS__.invoke("licence_status"));
const activation = (s) => s.page.getByTestId("licence-activation");
async function paste(s, key) {
  await s.page.getByTestId("licence-key").fill(key, { force: true });
  await s.page.getByTestId("licence-activate").dispatchEvent("click");
}
const errorSays = (s, text, timeout = 30000) => s.page.waitForFunction((x) => document.querySelector("[data-testid=licence-error]")?.textContent.includes(x), text, { timeout });
/** as if the last check were long ago: the app checks with the server again */
async function checkAgain(s) {
  await s.page.evaluate(() => localStorage.removeItem("nerdy.licence.lastCheck"));
  await s.page.reload();
}

cleanData();
try {
  const key = S.issueKey(keys.master, { name: "Test teacher", record: false }).key;
  const id = F.parsePayload(F.readKey(key).payload).id;

  // computer A: the activation screen
  let s = await launch("A");
  await activation(s).waitFor({ timeout: 120000 });
  t.ok((await s.page.getByTestId("licence-machine").count()) === 0, "first start: the activation screen, no computer code to send");
  await shot(s, "desktop-1-activation.png");
  await paste(s, S.issueKey((await import("node:crypto")).generateKeyPairSync("ed25519").privateKey, { name: "Forged", record: false }).key);
  await errorSays(s, "not valid");
  t.ok(true, "a forged key is refused");
  await paste(s, S.issueKey(keys.master, { name: "Ended", record: false, from: "2026-01-01", until: "2026-03-01" }).key);
  await errorSays(s, "ended");
  t.ok(true, "an ended key is refused");
  server.stop();
  await paste(s, key);
  await errorSays(s, "internet", 60000);
  t.ok(true, "server unreachable: asks to connect");
  await server.start();
  await paste(s, key);
  await activation(s).waitFor({ state: "detached", timeout: 30000 });
  let st = await status(s);
  t.ok(st.state === "active" && st.offlineLeft === 30 && st.machine === codeOf("A"), `activated online on computer A (${st.machine}), 30 offline days`);
  t.ok(existsSync(join(DATA, "test-computer-A", "licence.proof")), "the server's proof is kept");
  t.ok((await post(server.url + "/v1/admin", S.adminRequest(keys.master, { action: "status", ids: [id] }))).rows[0].machine === codeOf("A"), "the server ties the key to computer A");
  await sleep(2000);
  await shot(s, "desktop-2-activated.png");
  await quit(s);

  // offline restart
  server.stop();
  s = await launch("A");
  await sleep(6000);
  st = await status(s);
  t.ok(st.state === "active" && (await activation(s).count()) === 0, "restart with no internet: still active");
  await quit(s);
  await server.start();

  // computer B: the same key is refused
  s = await launch("B");
  await activation(s).waitFor({ timeout: 60000 });
  await paste(s, key);
  await errorSays(s, "another computer");
  t.ok(true, "computer B: the key is refused (already on another computer)");
  await shot(s, "desktop-3-other-computer.png");

  // the seller frees it: B can take it; A then loses it
  t.ok((await post(server.url + "/v1/admin", S.adminRequest(keys.master, { action: "free", id }))).ok, "(the seller frees the key)");
  await paste(s, key);
  await activation(s).waitFor({ state: "detached", timeout: 30000 });
  t.ok((await status(s)).machine === codeOf("B"), "computer B activates the freed key");
  await quit(s);
  s = await launch("A");
  await checkAgain(s);
  await activation(s).waitFor({ timeout: 60000 });
  t.ok((await s.page.getByTestId("licence-before").textContent()).includes("another computer"), "computer A: back to the activation screen, saying the key moved");
  t.ok(!existsSync(join(DATA, "test-computer-A", "licence.key")), "computer A: key and proof removed");
  await shot(s, "desktop-4-moved.png");

  // a key in its grace days
  const late = S.issueKey(keys.master, { name: "Late teacher", record: false, from: "2026-01-01", until: F.dateOf(F.dayOf(new Date()) - 3) }).key;
  await paste(s, late);
  await activation(s).waitFor({ state: "detached", timeout: 30000 });
  st = await status(s);
  t.ok(st.state === "grace" && st.daysLeft === -3, `a key ended 3 days ago works in its grace days (${st.state})`);
  await sleep(1500);
  await shot(s, "desktop-5-grace.png");
  await quit(s);

  // blocked while B is open and online: the live link rings it, B loses the licence within seconds, without a restart
  const admin = (body) => post(server.url + "/v1/admin", S.adminRequest(keys.master, body));
  s = await launch("B");
  await sleep(8000); // the page settles and opens its live link
  t.ok((await activation(s).count()) === 0, "(computer B is open with its licence)");
  let t0 = Date.now();
  t.ok((await admin({ action: "block", id, blocked: true })).ok, "(the seller blocks the key)");
  await activation(s).waitFor({ timeout: 20000 });
  let took = Date.now() - t0;
  t.ok(took < 10000 && (await s.page.getByTestId("licence-before").textContent()).includes("disabled"), `blocked while open: B shows the activation screen after ${took} ms, saying the key was disabled`);
  t.ok(!existsSync(join(DATA, "test-computer-B", "licence.key")), "blocked: B's key and proof removed");
  await shot(s, "desktop-6-blocked-live.png");

  // unblocked: the key is pasted again; then deleted to the bin from the key maker, while open: the same at once
  await admin({ action: "block", id, blocked: false });
  await paste(s, key);
  await activation(s).waitFor({ state: "detached", timeout: 30000 });
  t.ok((await status(s)).state === "active", "unblocked: the same key works again once pasted");
  await sleep(4000);
  const made = new Date().toISOString();
  const line = { made, id, name: "Test teacher", key, by: "PC-A", edited: made, info: {} };
  await admin({ action: "sales-sync", put: [line] });
  t0 = Date.now();
  await admin({ action: "sales-sync", put: [{ ...line, edited: new Date(Date.now() + 1000).toISOString(), deleted: new Date().toISOString() }] });
  await activation(s).waitFor({ timeout: 20000 });
  took = Date.now() - t0;
  t.ok(took < 10000, `deleted to the bin while open: B loses it after ${took} ms`);
  await quit(s);

  // blocked while B was closed: it loses the licence at its next start online
  await admin({ action: "sales-sync", put: [{ ...line, edited: new Date(Date.now() + 2000).toISOString(), deleted: "" }] });
  s = await launch("B");
  await activation(s).waitFor({ timeout: 60000 });
  await paste(s, key);
  await activation(s).waitFor({ state: "detached", timeout: 30000 });
  await quit(s);
  t.ok((await admin({ action: "block", id, blocked: true })).ok, "(the seller blocks the key while B is closed)");
  await sleep(62000); // (an app started again within a minute of its last check does not check again)
  s = await launch("B");
  await activation(s).waitFor({ timeout: 60000 });
  t.ok((await s.page.getByTestId("licence-before").textContent()).includes("disabled"), "computer B: blocked while closed, loses it at its next start online");
  await quit(s);
} catch (e) {
  t.ok(false, "stopped: " + e.message);
  if (current) await quit(current);
} finally {
  stop(next);
  server.close();
  cleanData();
}
t.done();
