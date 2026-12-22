// A real installed Nerdy updating itself: two installers (1.0.0 and 1.0.1) built with a throwaway update key, uploaded to
// a local activation server as the GitHub build would, released by the "team" (signed admin requests), and the installed
// 1.0.0 offered the update on its live link, "Later", made required, "Update now" -> installed and opened again as 1.0.1,
// then 1.0.1 stopped -> the app goes back to 1.0.0.
//   node scripts/licence/test/update-desktop.e2e.mjs [--keep-builds] [--builds <folder kept by --keep-builds>]
// Windows. Its own app: "Nerdy Update Test" (identity com.examor.updatetests, installed per user in
// %LOCALAPPDATA%\Nerdy Update Test, uninstalled at the end): never the real Nerdy, its folder or its data. Development
// builds (`tauri build --debug`: the test hooks NERDY_TEST_* work, the window is hidden with a debugging port). Builds
// twice (the first one runs `next build`): several minutes. Needs no other dev server or `next build` in this folder.
import { execFileSync, spawn } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { REPO, TAURI, load, localServer, post, sleep, stop, tempFolder, tester, throwawayKeys } from "./common.mjs";

const t = tester("desktop update");
const S = await load("scripts/licence/signer.mjs");
const IDENTITY = "com.examor.updatetests";
const PRODUCT = "Nerdy Update Test";
const BINARY = "NerdyUpdateTest";
const PORT = 8797; // fixed: the server's address is built into the app
const CDP = 9346;
const INSTALL_DIR = join(process.env.LOCALAPPDATA, PRODUCT);
const EXE = join(INSTALL_DIR, BINARY + ".exe");
const MACHINE = "update-pc";
const reuse = process.argv.includes("--builds") ? process.argv[process.argv.indexOf("--builds") + 1] : null;
const work = reuse ?? tempFolder("nerdy-update-test-");
const keys = throwawayKeys();

/** removes the test app, its data and its shortcuts (never anything of the real Nerdy) */
function cleanUp() {
  const uninstaller = join(INSTALL_DIR, "uninstall.exe");
  if (existsSync(uninstaller)) {
    try {
      execFileSync(uninstaller, ["/S"], { stdio: "ignore" });
    } catch {}
  }
  for (const d of [INSTALL_DIR, join(process.env.APPDATA, IDENTITY), join(process.env.LOCALAPPDATA, IDENTITY)]) {
    for (let i = 0; i < 10 && existsSync(d); i++) {
      try {
        rmSync(d, { recursive: true, force: true });
      } catch {}
      execFileSync("powershell", ["-NoProfile", "-Command", "Start-Sleep -Milliseconds 500"]);
    }
  }
}
const running = () => execFileSync("tasklist", ["/FI", `IMAGENAME eq ${BINARY}.exe`, "/NH"], { encoding: "utf8" }).includes(BINARY);
const killApp = () => {
  try {
    execFileSync("taskkill", ["/IM", `${BINARY}.exe`, "/T", "/F"], { stdio: "ignore" });
  } catch {}
};

// 1. a throwaway update key, and the two installers
if (!reuse) execFileSync("node", [TAURI, "signer", "generate", "--ci", "-w", join(work, "update.key")], { cwd: REPO, stdio: "ignore" });
const pubkey = readFileSync(join(work, "update.key.pub"), "utf8").trim();
const conf = JSON.parse(readFileSync(join(REPO, "src-tauri/tauri.conf.json"), "utf8"));
const window = { ...conf.app.windows[0], visible: false, additionalBrowserArgs: `--disable-features=msWebOOUI,msPdfOOUI,msSmartScreenProtection --remote-debugging-port=${CDP}` };
const server = `http://127.0.0.1:${PORT}`;
const csp = { ...conf.app.security.csp, "connect-src": conf.app.security.csp["connect-src"] + ` ${server} ws://127.0.0.1:${PORT}` };
const BUNDLE = join(REPO, "src-tauri/target/debug/bundle/nsis");

function build(version, withFrontend) {
  if (reuse) {
    const out = join(work, version);
    return { exe: readFileSync(join(out, "setup.exe")), sig: readFileSync(join(out, "setup.exe.sig"), "utf8").trim(), path: join(out, "setup.exe") };
  }
  const config = {
    identifier: IDENTITY,
    productName: PRODUCT,
    mainBinaryName: BINARY,
    version,
    build: { beforeBuildCommand: withFrontend ? "npm run build" : "" },
    app: { windows: [window], security: { csp } },
    // (no .nerdy files: the test copy must not take them from a real Nerdy on this computer, nor remove them when uninstalled)
    bundle: { targets: ["nsis"], createUpdaterArtifacts: true, fileAssociations: null, windows: { nsis: { installerHooks: null } } },
    plugins: { updater: { pubkey, requireSignedVersion: true, windows: { installMode: "passive" } } },
  };
  console.log(`Building ${PRODUCT} ${version} (tauri build --debug${withFrontend ? ", next build first" : ""})…`);
  execFileSync("node", [TAURI, "build", "--debug", "--bundles", "nsis", "--config", JSON.stringify(config)], {
    cwd: REPO,
    stdio: ["ignore", "ignore", "inherit"],
    env: { ...process.env, NEXT_PUBLIC_LICENCE_SERVER: server, TAURI_SIGNING_PRIVATE_KEY: join(work, "update.key"), TAURI_SIGNING_PRIVATE_KEY_PASSWORD: "" },
  });
  const name = readdirSync(BUNDLE).find((f) => f.startsWith(PRODUCT + "_" + version) && f.endsWith("-setup.exe"));
  if (!name || !existsSync(join(BUNDLE, name + ".sig"))) throw new Error(`no signed installer for ${version} in ${BUNDLE}`);
  const out = join(work, version);
  mkdirSync(out);
  copyFileSync(join(BUNDLE, name), join(out, "setup.exe"));
  copyFileSync(join(BUNDLE, name + ".sig"), join(out, "setup.exe.sig"));
  return { exe: readFileSync(join(out, "setup.exe")), sig: readFileSync(join(out, "setup.exe.sig"), "utf8").trim(), path: join(out, "setup.exe") };
}

let srv = null;
let session = null;
const { chromium } = await import("playwright-core");

/** connects to the running test app's window -> { browser, page } */
async function attach(wait = 90) {
  for (let i = 0; i < wait; i++) {
    try {
      const browser = await chromium.connectOverCDP(`http://127.0.0.1:${CDP}`);
      const ctx = browser.contexts()[0];
      let page = ctx.pages()[0];
      for (let j = 0; !page && j < 40; j++) {
        await sleep(250);
        page = ctx.pages()[0];
      }
      await page.waitForLoadState("domcontentloaded");
      await page.waitForFunction(() => !!window.__TAURI_INTERNALS__, null, { timeout: 30000 });
      session = { browser, page };
      return session;
    } catch {
      await sleep(1000);
    }
  }
  throw new Error("the test app did not open its debugging port");
}
/** the installer opens the app again from Windows' own session, without this test's NERDY_TEST_* settings (so it would
 *  not find its pretend computer's licence): once its version is read, the test opens it again itself */
async function reopen(s, env) {
  await s.browser.close().catch(() => {});
  killApp();
  for (let i = 0; i < 20 && running(); i++) await sleep(250);
  spawn(EXE, [], { env, stdio: "ignore", detached: true }).unref();
  return attach();
}
const version = (s) => s.page.evaluate(() => window.__TAURI_INTERNALS__.invoke("plugin:app|version"));
const admin = (body) => post(server + "/v1/admin", S.adminRequest(keys.master, { by: "PC-TEST", ...body }));
const upload = (v, b) => fetch(`${server}/v1/build/${v}`, { method: "PUT", headers: { authorization: "Bearer build-secret", "x-update-signature": b.sig }, body: b.exe }).then((r) => r.json());
const bar = (s) => s.page.getByTestId("update-bar");
const shown = async (s, ms = 20000) => {
  try {
    await bar(s).waitFor({ state: "visible", timeout: ms });
    return true;
  } catch {
    return false;
  }
};

try {
  cleanUp();
  const v100 = build("1.0.0", true);
  const v101 = build("1.0.1", false);
  t.ok(v100.sig.length > 100 && v101.sig.length > 100, "two installers built and signed with the throwaway update key");

  srv = await localServer({ ...keys, port: PORT, buildToken: "build-secret" });
  // 1.0.0 is out to everyone (the version to go back to); 1.0.1 only uploaded
  t.ok((await upload("1.0.0", v100)).ok && (await upload("1.0.1", v101)).ok, "both uploaded as the GitHub build would");
  for (const action of [{ action: "update-release", version: "1.0.0", to: "test" }, { action: "update-tested", version: "1.0.0", ok: true }, { action: "update-release", version: "1.0.0", to: "all" }]) await admin(action);

  // 2. install 1.0.0 and activate it
  execFileSync(v100.path, ["/S"], { stdio: "ignore" });
  t.ok(existsSync(EXE), `1.0.0 installed in ${INSTALL_DIR}`);
  const env = { ...process.env, NERDY_TEST_MASTER: keys.masterHex, NERDY_TEST_SERVER: keys.serverHex, NERDY_TEST_MACHINE: MACHINE };
  spawn(EXE, [], { env, stdio: "ignore", detached: true }).unref();
  let s = await attach();
  t.ok((await version(s)) === "1.0.0", "the installed app runs as 1.0.0");
  const key = S.issueKey(keys.master, { name: "Update teacher", record: false });
  await s.page.getByTestId("licence-key").fill(key.key, { force: true });
  await s.page.getByTestId("licence-activate").dispatchEvent("click");
  await s.page.getByTestId("licence-activation").waitFor({ state: "detached", timeout: 30000 });
  t.ok(true, "activated with a test key");
  await sleep(3000);
  t.ok(!(await bar(s).isVisible()), "nothing to install: no bar");

  // 3. the team releases 1.0.1 while the app is open
  const notes = { ar: "إصلاح الطباعة", fr: "Impression corrigée", en: "Printing fixed" };
  await admin({ action: "update-release", version: "1.0.1", to: "test", notes, required: false });
  await admin({ action: "update-tested", version: "1.0.1", ok: true });
  const t0 = Date.now();
  await admin({ action: "update-release", version: "1.0.1", to: "all" });
  t.ok(await shown(s), `released to everyone: the bar shows (${Date.now() - t0} ms, through the live link)`);
  t.ok((await bar(s).getAttribute("data-required")) === "0" && (await s.page.getByTestId("update-later").count()) === 1, "not required: it has Later");
  await s.page.getByTestId("update-whats-new").dispatchEvent("click");
  const shownNotes = await s.page.getByTestId("update-notes").textContent();
  t.ok(Object.values(notes).includes(shownNotes?.trim() ?? ""), `What's new shows the notes (${shownNotes})`);
  await s.page.getByTestId("update-later").dispatchEvent("click");
  t.ok(await bar(s).isHidden(), "Later hides it");

  // 4. made required: it comes back, without Later
  await admin({ action: "update-release", version: "1.0.1", to: "all", required: true });
  t.ok(await shown(s), "made required: the bar comes back by itself");
  t.ok((await bar(s).getAttribute("data-required")) === "1" && (await s.page.getByTestId("update-later").count()) === 0, "required: no Later");

  // 5. Update now: the installer replaces the app, which opens again as 1.0.1
  await s.page.getByTestId("update-now").dispatchEvent("click");
  await s.browser.close().catch(() => {});
  let gone = false;
  for (let i = 0; i < 60 && !gone; i++) {
    await sleep(500);
    gone = !running();
  }
  t.ok(gone, "Update now: the app closes for the installer");
  await sleep(2000);
  s = await attach(120);
  t.ok((await version(s)) === "1.0.1", "it opens again by itself, as 1.0.1");
  s = await reopen(s, env);
  await sleep(4000);
  t.ok(!(await bar(s).isVisible()), "nothing more to install");
  t.ok(!(await s.page.getByTestId("licence-activation").isVisible()), "the licence is still there");

  // 6. the team stops 1.0.1: the app is sent back to 1.0.0
  t.ok((await admin({ action: "update-stop", version: "1.0.1" })).fallback === "1.0.0", "1.0.1 stopped (back to 1.0.0)");
  t.ok(await shown(s), "the bar shows on the stopped version");
  t.ok((await bar(s).getAttribute("data-kind")) === "back" && (await bar(s).getAttribute("data-required")) === "1", "going back, required");
  await s.page.getByTestId("update-now").dispatchEvent("click");
  await s.browser.close().catch(() => {});
  gone = false;
  for (let i = 0; i < 60 && !gone; i++) {
    await sleep(500);
    gone = !running();
  }
  await sleep(2000);
  s = await attach(120);
  t.ok((await version(s)) === "1.0.0", "it opens again as 1.0.0");
  s = await reopen(s, env);
  await sleep(4000);
  t.ok(!(await bar(s).isVisible()), "and is left alone there");
  await s.browser.close().catch(() => {});
} catch (e) {
  t.ok(false, "stopped: " + (e.stack ?? e.message));
} finally {
  await session?.browser.close().catch(() => {});
  killApp();
  srv?.close();
  cleanUp();
  t.ok(!existsSync(INSTALL_DIR), "the test app is uninstalled");
  if (!process.argv.includes("--keep-builds") && !reuse) rmSync(work, { recursive: true, force: true });
  else console.log("builds kept in " + work);
}
stop(null);
t.done();
