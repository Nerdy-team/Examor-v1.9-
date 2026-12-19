// The key maker's Updates tab (scripts/licence/keymaker.html) with a local activation server, a pretend GitHub and a
// throwaway licences folder: Build new version (GitHub asked through the server), the build's progress, the version
// arriving as Ready, notes in three languages, test keys first, Tested OK, everyone, required, Stop, the history.
//   node scripts/licence/test/keymaker-updates.e2e.mjs [--shots <folder>]
import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { hostname } from "node:os";
import { join } from "node:path";
import { REPO, browser, fakeGitHub, keyMaker, localServer, stop, tempFolder, tester } from "./common.mjs";

const t = tester("key maker updates");
const shots = process.argv.includes("--shots") ? process.argv[process.argv.indexOf("--shots") + 1] : null;
const shot = (page, name) => (shots ? page.screenshot({ path: join(shots, name) }) : null);
const folder = tempFolder("nerdy-keymaker-upd-");
const out = execFileSync("node", [join(REPO, "scripts/licence/keygen.mjs")], { env: { ...process.env, NERDY_LICENCES: folder } }).toString();
const masterHex = out.match(/\[(.+)\]/)[1].split(", ").map((b) => b.slice(2)).join("");
const { generateKeyPairSync } = await import("node:crypto");
const proofKey = generateKeyPairSync("ed25519").privateKey.export({ format: "der", type: "pkcs8" }).toString("base64");
const gh = await fakeGitHub();
const server = await localServer({ masterHex, proofKey, buildToken: "build-secret", vars: { GITHUB_TOKEN: "gh-test", GITHUB_API: gh.url } });
const km = await keyMaker({ NERDY_LICENCES: folder, NERDY_LICENCE_SERVER: server.url, NERDY_KEYMAKER_LABEL: "TEST KEYS" });
const b = await browser();
const errors = [];
const SIG = Buffer.from("untrusted comment: signature from tauri secret key\n" + "x".repeat(120)).toString("base64");
const upload = (v) => fetch(`${server.url}/v1/build/${v}`, { method: "PUT", headers: { authorization: "Bearer build-secret", "x-update-signature": SIG, "x-commit": "0123456789abcdef", "x-built-by": "github" }, body: randomBytes(4000) });
const WHO = hostname().replace(/[^\p{L}\p{N} ._-]+/gu, "").slice(0, 60);

try {
  const page = await (await b.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => {
    if (!r.url().startsWith("http://127.0.0.1:")) errors.push("request outside this computer: " + r.url());
  });
  await page.goto(km.url);
  await page.fill("#pw1", "throwaway password 99");
  await page.fill("#pw2", "throwaway password 99");
  await page.click("#setBtn");
  await page.waitForSelector("#app:not([hidden])", { timeout: 60000 });

  const toast = async (re) => {
    await page.waitForFunction((src) => new RegExp(src).test(document.querySelector("#toast").textContent), re.source, { timeout: 10000 });
    return true;
  };
  const yes = async () => {
    await page.waitForSelector("#confirmModal:not([hidden])");
    const text = await page.textContent("#confirmText");
    await page.click("#confirmYes");
    return text;
  };
  // opens the Updates tab again and waits for the server's answer to be drawn
  const tab = async () => {
    await page.click(".tabs button[data-tab=sold]");
    const answer = page.waitForResponse((r) => r.url().endsWith("/api/updates"));
    await page.click(".tabs button[data-tab=updates]");
    await (await answer).finished();
    await page.waitForTimeout(100);
  };
  const row = (v) => page.locator("#updRows tr.row", { hasText: v });
  const open = async (v) => {
    if (!(await page.$("#updRows tr.row.open"))) await row(v).click();
    await page.waitForSelector("#updRows tr.more");
  };

  // nothing yet
  await tab();
  t.ok(/No version yet/.test(await page.textContent("#updEmpty")), "no version yet");
  t.ok((await page.textContent("#updBuildBtn")) === "Build 1.0.1", "the button offers the next number: Build 1.0.1");
  await page.check("#updBig");
  t.ok((await page.textContent("#updBuildBtn")) === "Build 1.1.0", "Bigger update: Build 1.1.0");
  await page.uncheck("#updBig");

  // Build new version: GitHub is asked through the server
  await page.click("#updBuildBtn");
  t.ok(/branch main/.test(await yes()), "Build asks first, saying GitHub builds main");
  await toast(/GitHub is building 1\.0\.1/);
  const d = gh.dispatches[0];
  t.ok(d?.ref === "main" && d.inputs.version === "1.0.1" && d.inputs.by === WHO, `GitHub was asked to build main as 1.0.1, by ${WHO}`);
  await page.waitForSelector("#updBuilds div");
  t.ok(/1\.0\.1.*queued/s.test(await page.textContent("#updBuilds")) && (await page.getAttribute("#updBuilds a", "href")).startsWith("https://"), "the build shows as queued, with its GitHub link");
  t.ok((await page.textContent("#updBuildBtn")) === "Build 1.0.2", "the next build would be 1.0.2");
  gh.state.runs[0].status = "in_progress";
  await tab();
  t.ok(/Building on GitHub/.test(await page.textContent("#updBuilds")), "GitHub's progress shows: Building on GitHub…");
  await shot(page, "updates-1-building.png");

  // GitHub uploads it: Ready
  t.ok((await upload("1.0.1")).ok, "(GitHub's build uploads 1.0.1)");
  gh.state.runs[0].status = "completed";
  gh.state.runs[0].conclusion = "success";
  await tab();
  t.ok(/Ready/.test(await row("1.0.1").textContent()) && !(await page.textContent("#updBuilds")).includes("1.0.1"), "1.0.1 is listed as Ready, no longer as a build");

  // notes, test keys first
  await open("1.0.1");
  t.ok((await page.$$("#updRows tr.more button")).some(Boolean) && !(await page.locator("#updRows tr.more button", { hasText: "Release to everyone" }).count()), "Ready: only Release to the test keys");
  const areas = page.locator("#updRows tr.more textarea");
  await areas.nth(0).fill("إصلاح طباعة امتحانات A3");
  await areas.nth(1).fill("Impression A3 corrigée");
  await areas.nth(2).fill("A3 printing fixed");
  t.ok((await areas.nth(0).getAttribute("dir")) === "rtl", "the Arabic box writes right to left");
  await page.locator("#updRows tr.more button", { hasText: "Release to the test keys" }).click();
  await toast(/Released to the test keys/);
  t.ok(/Test keys/.test(await row("1.0.1").textContent()), "1.0.1 is out to the test keys");
  await open("1.0.1");
  t.ok((await areas.nth(1).inputValue()) === "Impression A3 corrigée", "the notes were saved with it");
  const everyone = page.locator("#updRows tr.more button", { hasText: "Release to everyone" });
  t.ok(await everyone.isDisabled(), "Release to everyone waits for Tested OK");
  await page.locator("#updRows tr.more label", { hasText: "Tested OK" }).locator("input").check();
  await toast(/Tested OK/);
  await open("1.0.1");
  t.ok(!(await everyone.isDisabled()), "ticked Tested OK: Release to everyone can be pressed");
  await shot(page, "updates-2-test.png");
  await everyone.click();
  t.ok(/Every teacher's Nerdy shows the update bar/.test(await yes()), "Release to everyone asks first");
  await toast(/Released to everyone/);
  t.ok(/Everyone/.test(await row("1.0.1").textContent()), "1.0.1 is out to everyone");

  // required afterwards
  await open("1.0.1");
  await page.locator("#updRows tr.more label", { hasText: "Required" }).locator("input").check();
  await open("1.0.1");
  await page.locator("#updRows tr.more button", { hasText: "Save notes" }).click();
  t.ok(/can no longer put it off/.test(await yes()), "making a version out required asks first");
  await toast(/Saved/);
  t.ok(/Required/.test(await row("1.0.1").textContent()), "1.0.1 shows Required");

  // Stop
  await open("1.0.1");
  await page.locator("#updRows tr.more button", { hasText: "Stop" }).click();
  t.ok(/No other version is out to everyone/.test(await yes()), "Stop says where the teachers on it go (here: nowhere, none other is out)");
  await toast(/Stopped/);
  t.ok(/Stopped/.test(await row("1.0.1").textContent()), "1.0.1 is stopped");
  await open("1.0.1");
  t.ok((await page.locator("#updRows tr.more button", { hasText: "Release to the test keys again" }).count()) === 1, "a stopped version can go back to the test keys");
  const hist = await page.textContent("#updRows tr.more .history");
  t.ok(["Build asked", "Built by GitHub", "Released to the test keys", "Ticked Tested OK", "Released to everyone", "Stopped"].every((w) => hist.includes(w)) && hist.includes(WHO), "the history tells every step and who did it");
  await shot(page, "updates-3-stopped.png");

  // GitHub refusing
  gh.state.fail = true;
  await page.click("#updBuildBtn");
  await yes();
  await toast(/GitHub refused: Workflow does not have/);
  t.ok(true, "GitHub refusing a build says why");

  t.ok(!errors.length, "no page errors, no request outside this computer " + errors.join(" | "));
} catch (e) {
  t.ok(false, "stopped: " + (e.stack ?? e.message));
} finally {
  await b.close();
  stop(km.child);
  server.close();
  gh.close();
}
t.done();
