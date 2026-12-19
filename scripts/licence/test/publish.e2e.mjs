// The build script of the updates (scripts/update/publish.mjs), run as the GitHub build runs it: a real release build of
// Nerdy at a test version, signed with a throwaway update key, uploaded to a local activation server, seen by the key
// maker's list as READY with its signature, size, commit and who built it. Nothing is installed.
//   node scripts/licence/test/publish.e2e.mjs [--upload-only <installer.exe>]   (the second form skips the long build)
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { REPO, TAURI, load, localServer, post, tempFolder, tester, throwawayKeys } from "./common.mjs";

const t = tester("publish");
const S = await load("scripts/licence/signer.mjs");
const P = await load("scripts/update/publish.mjs");
const keys = throwawayKeys();
const work = tempFolder("nerdy-publish-test-");
const VERSION = "1.0.97";
const script = join(REPO, "scripts/update/publish.mjs");
const reuse = process.argv.includes("--upload-only") ? process.argv[process.argv.indexOf("--upload-only") + 1] : null;
const server = await localServer({ ...keys, buildToken: "build-secret" });
const admin = (body) => post(server.url + "/v1/admin", S.adminRequest(keys.master, body));
const run = (args, env = {}) => {
  try {
    return { ok: true, out: execFileSync("node", [script, ...args], { cwd: REPO, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], env: { ...process.env, ...env } }) };
  } catch (e) {
    return { ok: false, out: String(e.stdout ?? "") + String(e.stderr ?? "") };
  }
};

try {
  // the arguments
  t.ok(P.VERSION_RE.test("1.0.1") && P.VERSION_RE.test("12.3.456") && !P.VERSION_RE.test("1.0") && !P.VERSION_RE.test("01.0.1") && !P.VERSION_RE.test("1.0.1; rm"), "version numbers: 1.0.1 yes, 1.0 / 01.0.1 / anything else no");
  t.ok(/not a version number/.test(run(["--version", "1.0.1 && echo"]).out), "a bad version is refused before anything runs");
  t.ok(P.parseArgs(["--version", "1.2.3", "--no-upload"])["no-upload"] === true, "flags read");
  t.ok(P.buildToken({ NERDY_BUILD_TOKEN: " abc " }) === "abc" && P.signingKey({ TAURI_SIGNING_PRIVATE_KEY: "KEYTEXT" }) === "KEYTEXT", "secrets taken from the environment first");

  // a real build, as on GitHub
  execFileSync("node", [TAURI, "signer", "generate", "--ci", "-w", join(work, "update.key")], { cwd: REPO, stdio: "ignore" });
  const env = { TAURI_SIGNING_PRIVATE_KEY: readFileSync(join(work, "update.key"), "utf8"), NERDY_BUILD_TOKEN: "build-secret" };
  let exe = reuse;
  if (!reuse) {
    console.log(`Building Nerdy ${VERSION} with the build script (release build: several minutes)…`);
    const r = run(["--version", VERSION, "--server", server.url, "--by", "Tester", "--commit", "abc1234", "--out", join(work, "out")], env);
    t.ok(r.ok && /uploaded/.test(r.out), "the build script builds, signs and uploads" + (r.ok ? "" : ": " + r.out.slice(-1500)));
    exe = join(work, "out", `Nerdy_${VERSION}_x64-setup.exe`);
  } else {
    const r = run(["--version", VERSION, "--server", server.url, "--by", "Tester", "--commit", "abc1234", "--upload-only", reuse], env);
    t.ok(r.ok && /uploaded/.test(r.out), "the build script uploads an installer already built" + (r.ok ? "" : ": " + r.out));
  }
  t.ok(existsSync(exe) && existsSync(exe + ".sig"), "installer and its signature (copied with --out)");

  const list = await admin({ action: "updates" });
  const rel = list.releases?.find((x) => x.version === VERSION);
  const bytes = readFileSync(exe);
  t.ok(rel?.stage === "ready" && rel.tested === 0, "the server keeps it as READY: nobody gets it yet");
  t.ok(rel?.size === bytes.length && rel.sha256 === createHash("sha256").update(bytes).digest("hex"), "the very installer built");
  t.ok(rel?.signature === readFileSync(exe + ".sig", "utf8").trim(), "with its update signature");
  t.ok(Buffer.from(rel.signature, "base64").toString().includes(`version:${VERSION}`) || Buffer.from(rel.signature, "base64").toString().includes(VERSION), "the signature names the version (requireSignedVersion)");
  t.ok(rel?.commit_sha === "abc1234" && list.events.some((e) => e.version === VERSION && e.what === "built" && e.by === "Tester"), "commit and who built it are kept");

  // what a wrong secret or a reused number says
  t.ok(/BUILD_TOKEN\) is wrong/.test(run(["--version", VERSION, "--server", server.url, "--upload-only", exe], { NERDY_BUILD_TOKEN: "wrong" }).out), "a wrong upload password says so");
  await admin({ action: "update-release", version: VERSION, to: "test" });
  t.ok(/already out: give the next number/.test(run(["--version", VERSION, "--server", server.url, "--upload-only", exe], env).out), "a version already released cannot be uploaded again");
  t.ok(/not built for the updates/.test(run(["--version", "1.0.98", "--server", server.url, "--upload-only", join(work, "update.key")], env).out), "an installer without its .sig is refused");
} catch (e) {
  t.ok(false, "stopped: " + (e.stack ?? e.message));
} finally {
  server.close();
  rmSync(work, { recursive: true, force: true });
}
t.done();
