// The co-workers' key maker from the activation server (scripts/licence/teamfiles.mjs), with a local server and
// throwaway keys: GitHub's upload (publish-keymaker.mjs), the key file introduced by an unlocked key maker, the real
// "Setup key maker (co-workers).cmd" in a throwaway home (no Git, no GitHub), the desktop icon's update, a setup made
// when the key maker came from GitHub, and the installed key maker opening and working.
//   node scripts/licence/test/keymaker-setup.e2e.mjs
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { REPO, browser, keyMaker, localServer, sleep, stop, tempFolder, tester } from "./common.mjs";

const t = tester("key maker setup");
const folder = tempFolder("nerdy-team-lic-");
const out = execFileSync("node", [join(REPO, "scripts/licence/keygen.mjs")], { env: { ...process.env, NERDY_LICENCES: folder } }).toString();
const masterHex = out.match(/\[(.+)\]/)[1].split(", ").map((b) => b.slice(2)).join("");
const { generateKeyPairSync } = await import("node:crypto");
const proofKey = generateKeyPairSync("ed25519").privateKey.export({ format: "der", type: "pkcs8" }).toString("base64");
const server = await localServer({ masterHex, proofKey, buildToken: "build-secret" });
const { sendTeamFiles } = await import("../../update/publish-keymaker.mjs");
const { packTeamFiles, teamFingerprint, TEAM_FILES } = await import("../teamfiles.mjs");
const PASSWORD = "throwaway password 99";
const work = tempFolder("nerdy-team-setup-");
const home = join(work, "home");
const desk = join(work, "desktop");
const stick = join(work, "stick");
mkdirSync(desk);
mkdirSync(stick);
const SETUP = join(REPO, "scripts/licence/Setup key maker (co-workers).cmd");
copyFileSync(SETUP, join(stick, "Setup key maker (co-workers).cmd"));
// (no NERDY_LICENCES: the installed key maker finds its licences folder next to its code, as on a co-worker's computer)
const cleanEnv = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("NERDY_")));
const setup = (homeDir = home) =>
  spawnSync("cmd", ["/c", join(stick, "Setup key maker (co-workers).cmd")], {
    env: { ...cleanEnv, NERDY_SETUP_HOME: homeDir, NERDY_SETUP_DESKTOP: desk, NERDY_SETUP_SERVER: server.url },
    stdio: ["ignore", "pipe", "pipe"],
    encoding: "utf8",
    timeout: 180000,
  }).stdout;
const icon = (homeDir = home) =>
  execFileSync("node", [join(homeDir, "code/scripts/licence/teamfiles.mjs")], { env: { ...cleanEnv, NERDY_LICENCE_SERVER: server.url }, encoding: "utf8" }).trim();
const get = (fp, have = "") => fetch(`${server.url}/v1/keymaker${have ? `?have=${have}` : ""}`, { headers: fp ? { "x-nerdy-team": fp } : {} });
const put = (body, token = "build-secret") => fetch(`${server.url}/v1/keymaker`, { method: "PUT", headers: { authorization: `Bearer ${token}`, "content-type": "application/json", "x-commit": "abcdef1234567890" }, body: JSON.stringify(body) });
let km = null;
let installed = null;
const b = await browser();

try {
  // the setup's own address is the team's
  const team = JSON.parse(readFileSync(join(REPO, "licence-server/address.json"), "utf8")).address;
  t.ok(readFileSync(SETUP, "utf8").includes(`else { "${team}" }`), `the setup downloads from the team's server (${team}, as in licence-server/address.json)`);
  t.ok(!/\bgit\b/i.test(readFileSync(SETUP, "utf8").replace(/GitHub/g, "").replace(/\.git\b/g, "")), "the setup needs no Git");

  // GitHub's upload
  const sent = await sendTeamFiles({ server: server.url, token: "build-secret", commit: "abcdef1234567890", by: "github (test)" });
  t.ok(sent.ok && sent.files === TEAM_FILES.length && /^[0-9a-f]{16}$/.test(sent.id), `GitHub's upload is taken: ${sent.files} files, ${(sent.size / 1024).toFixed(0)} KB`);
  t.ok((await put(packTeamFiles(), "wrong")).status === 403, "an upload with a wrong password is refused");
  const bad = packTeamFiles();
  bad.files["../../evil.cmd"] = Buffer.from("x").toString("base64");
  t.ok((await put(bad)).status === 400, "an upload with a path outside the key maker is refused");
  const noKm = packTeamFiles();
  delete noKm.files["scripts/licence/keymaker.mjs"];
  t.ok((await put(noKm)).status === 400, "an upload without keymaker.mjs is refused");

  // the key file: unknown until a key maker is unlocked with it
  const km1 = await keyMaker({ NERDY_LICENCES: folder, NERDY_LICENCE_SERVER: server.url, NERDY_KEYMAKER_LABEL: "TEST KEYS" });
  km = km1;
  const page = await (await b.newContext()).newPage();
  await page.goto(km1.url);
  await page.fill("#pw1", PASSWORD);
  await page.fill("#pw2", PASSWORD);
  await page.click("#setBtn");
  await page.waitForSelector("#app:not([hidden])", { timeout: 60000 });
  const locked = join(folder, "nerdy-private-key.locked.json");
  const fp = teamFingerprint(readFileSync(locked, "utf8"));
  copyFileSync(locked, join(stick, "nerdy-private-key.locked.json"));
  let known = 0;
  for (let i = 0; i < 40 && known !== 200; i++) {
    known = (await get(fp)).status;
    if (known !== 200) await sleep(250);
  }
  t.ok(known === 200, "set the password (unlocked): the key maker told the server its key file, which now gets the files");
  t.ok((await get("0".repeat(64))).status === 403 && (await get("")).status === 403, "another key file, or none, gets nothing (403)");
  t.ok((await get(fp, sent.id)).status === 204, "a computer that already has them is told so (204)");
  const other = JSON.parse(readFileSync(locked, "utf8"));
  other.data = Buffer.from("another key").toString("base64");
  t.ok(teamFingerprint(JSON.stringify(other)) !== fp, "another key file has another fingerprint");

  // the setup, on a co-worker's computer: first with a key file the server does not know
  writeFileSync(join(stick, "nerdy-private-key.locked.json"), JSON.stringify(other));
  const refused = setup(join(work, "home-refused"));
  t.ok(/does not know this key file/.test(refused) && !existsSync(join(work, "home-refused/code/scripts/licence/keymaker.mjs")), "setup with an unknown key file: it says so and installs nothing");
  copyFileSync(locked, join(stick, "nerdy-private-key.locked.json"));

  const said = setup();
  t.ok(/Done\./.test(said), "setup: Done " + (/Done\./.test(said) ? "" : said.slice(-600)));
  const all = TEAM_FILES.every((p) => existsSync(join(home, "code", p)));
  t.ok(all && !existsSync(join(home, "code/scripts/licence/test")) && !existsSync(join(home, "code/package.json")), "the key maker's files are in place, nothing else of the repo");
  t.ok(readFileSync(join(home, "licences/nerdy-private-key.locked.json"), "utf8") === readFileSync(locked, "utf8"), "the key file is in licences, next to the code");
  t.ok(JSON.parse(readFileSync(join(home, "code/.keymaker.json"), "utf8")).id === sent.id, "the setup knows which key maker it has");
  const launcher = readFileSync(join(home, "Open key maker.cmd"), "utf8");
  t.ok(launcher.includes("teamfiles.mjs") && launcher.includes("keymaker.mjs") && !launcher.includes("git"), "the launcher brings the latest from the server, then opens the key maker");
  t.ok(existsSync(join(desk, "Nerdy key maker.lnk")), "the desktop icon is made");
  t.ok(!existsSync(join(home, "keymaker-download.json")), "the download is not left behind");

  // the desktop icon
  t.ok(/up to date/.test(icon()), "the icon, nothing new: up to date");
  const changed = packTeamFiles();
  changed.files["scripts/licence/README.md"] = Buffer.from("# the next key maker\n").toString("base64");
  changed.files["scripts/licence/extra.mjs"] = Buffer.from("export const extra = 1;\n").toString("base64");
  const next = await (await put(changed)).json();
  t.ok(next.ok && next.id !== sent.id, "GitHub sends a changed key maker (a new id)");
  t.ok(/updated/.test(icon()) && readFileSync(join(home, "code/scripts/licence/README.md"), "utf8") === "# the next key maker\n" && existsSync(join(home, "code/scripts/licence/extra.mjs")), "the icon brings it: the changed file and the new one");
  await put(packTeamFiles());
  t.ok(/updated/.test(icon()) && !existsSync(join(home, "code/scripts/licence/extra.mjs")), "a file no longer sent is removed");
  const offline = execFileSync("node", [join(home, "code/scripts/licence/teamfiles.mjs")], { env: { ...cleanEnv, NERDY_LICENCE_SERVER: "http://127.0.0.1:9" }, encoding: "utf8" });
  t.ok(/could not check/.test(offline), "offline, the icon says so and the key maker still opens");

  // the installed key maker opens and works; an old launcher (git pull) is replaced when it starts
  writeFileSync(join(home, "Open key maker.cmd"), "@echo off\r\ncd /d \"%~dp0code\"\r\ngit pull --ff-only -q >nul 2>&1\r\nnode \"scripts\\licence\\keymaker.mjs\"\r\n");
  installed = spawn("node", [join(home, "code/scripts/licence/keymaker.mjs"), "--no-open"], { env: { ...cleanEnv, NERDY_LICENCE_SERVER: server.url } });
  let log = "";
  const url = await new Promise((ok, fail) => {
    installed.stdout.on("data", (d) => {
      log += d;
      const m = String(d).match(/http:\S+/);
      if (m) ok(m[0]);
    });
    installed.on("exit", () => fail(new Error("the installed key maker stopped: " + log)));
  });
  t.ok(/now brings the key maker from the activation server/.test(log) && !readFileSync(join(home, "Open key maker.cmd"), "utf8").includes("git"), "a launcher from the GitHub days is replaced when the key maker starts");
  const p2 = await (await b.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  const errors = [];
  p2.on("pageerror", (e) => errors.push(e.message));
  await p2.goto(url);
  await p2.fill("#pw", PASSWORD);
  await p2.press("#pw", "Enter");
  await p2.waitForSelector("#app:not([hidden])", { timeout: 60000 });
  await p2.click(".tabs button[data-tab=updates]");
  await p2.waitForFunction(() => /Co-workers' key maker: from main abcdef1/.test(document.querySelector("#updKeymaker")?.textContent ?? ""), null, { timeout: 15000 });
  t.ok(true, "the installed key maker opens with the password, and its Updates tab shows the key maker GitHub sent");
  t.ok(!errors.length, "no page errors " + errors.join(" | "));

  // a setup made when the key maker came from GitHub
  const oldHome = join(work, "home-old");
  mkdirSync(join(oldHome, "code/.git"), { recursive: true });
  mkdirSync(join(oldHome, "code/scripts/licence"), { recursive: true });
  writeFileSync(join(oldHome, "code/scripts/licence/old.mjs"), "");
  writeFileSync(join(oldHome, "Open key maker.cmd"), "git pull");
  const said2 = setup(oldHome);
  t.ok(/Done\./.test(said2) && !existsSync(join(oldHome, "code/.git")) && !existsSync(join(oldHome, "code/scripts/licence/old.mjs")) && existsSync(join(oldHome, "code/scripts/licence/keymaker.mjs")), "running the setup again on a GitHub-era copy replaces it with the server's");
  t.ok(!readFileSync(join(oldHome, "Open key maker.cmd"), "utf8").includes("git"), "and its launcher");
} catch (e) {
  t.ok(false, "stopped: " + (e.stack ?? e.message));
} finally {
  await b.close();
  if (km) stop(km.child);
  if (installed) stop(installed);
  server.close();
}
t.done();
