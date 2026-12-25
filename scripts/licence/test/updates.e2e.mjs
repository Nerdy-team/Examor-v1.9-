// The update service of the activation server (licence-server/src/worker.js "Updates") under `wrangler dev`, with
// throwaway keys and pretend installers: the GitHub build's upload, the key maker's release steps (test keys first, Tested
// OK, everyone, stop), what each copy is offered (licensed only, required, going back) and the live link's "update".
//   node scripts/licence/test/updates.e2e.mjs
import { randomBytes } from "node:crypto";
import { join } from "node:path";
import { REPO, fakeGitHub, load, localServer, post, tester, throwawayKeys } from "./common.mjs";

const t = tester("updates");
const S = await load("scripts/licence/signer.mjs");
const keys = throwawayKeys();
const gh = await fakeGitHub();
const server = await localServer({ ...keys, buildToken: "build-secret", vars: { GITHUB_TOKEN: "gh-test", GITHUB_API: gh.url } });
const base = server.url;
const activate = (body) => post(base + "/v1/activate", body);
const admin = (body) => post(base + "/v1/admin", S.adminRequest(keys.master, { by: "PC-TEST", ...body }));
const key = (opts) => S.issueKey(keys.master, { name: "Teacher", record: false, ...opts });
const A = "H15D-YA1E-7K2M-9QXR";
const B = "3AMR-0EYW-4T8N-2VZC";
const SIG = Buffer.from("untrusted comment: signature from tauri secret key\n" + "x".repeat(120)).toString("base64");

/** the GitHub build's upload */
const upload = (version, bytes, { token = "build-secret", signature = SIG } = {}) =>
  fetch(`${base}/v1/build/${version}`, { method: "PUT", headers: { authorization: `Bearer ${token}`, "x-update-signature": signature, "x-commit": "abc123" }, body: bytes });
/** the app's updater asking: -> {status, body} */
async function check(k, machine, version) {
  const r = await fetch(`${base}/v1/update?version=${version}`, { headers: k ? { "x-nerdy-key": k.key, "x-nerdy-machine": machine } : {} });
  return { status: r.status, body: r.status === 200 ? await r.json() : null };
}
const file = (k, machine, version) => fetch(`${base}/v1/update/file/${version}`, { headers: { "x-nerdy-key": k.key, "x-nerdy-machine": machine } });

try {
  // two teachers: one ordinary, one marked as a test key in the team's list
  const plain = key({});
  const tester_ = key({ name: "Test key" });
  t.ok((await activate({ key: plain.key, machine: A })).ok && (await activate({ key: tester_.key, machine: B })).ok, "(two keys activated, on A and on B)");
  await admin({ action: "sales-sync", put: [{ made: "2026-12-19T10:00:00.000Z", id: tester_.id, name: "Test key", key: tester_.key, by: "PC-TEST", edited: "2026-12-19T10:00:00.000Z", info: { test: "1" } }] });

  // the live links of both apps
  const heard = { plain: [], test: [] };
  const sockets = [];
  for (const [who, k] of [["plain", plain], ["test", tester_]]) {
    const ws = new WebSocket(base.replace(/^http/, "ws") + "/v1/live?id=" + k.id);
    ws.onmessage = (e) => heard[who].push(String(e.data));
    await new Promise((ok, no) => ((ws.onopen = ok), (ws.onerror = () => no(new Error("the live link did not open")))));
    sockets.push(ws);
  }
  const waitFor = async (list, what, ms = 4000) => {
    for (let i = 0; i < ms / 50 && !list.includes(what); i++) await new Promise((r) => setTimeout(r, 50));
    return list.includes(what);
  };
  const clear = () => ((heard.plain.length = 0), (heard.test.length = 0));

  // the GitHub build's upload
  const v1 = randomBytes(5000);
  t.ok((await upload("1.0.1", v1, { token: "wrong" })).status === 403, "upload with a wrong build token: refused");
  t.ok((await fetch(`${base}/v1/build/1.0.1`, { method: "PUT", body: v1 })).status === 403, "upload without a token: refused");
  t.ok((await upload("1.0.1", v1, { signature: "not a signature!" })).status === 400, "upload without a proper signature: refused");
  t.ok((await upload("1.x", v1)).status === 400, "upload of a bad version number: refused");
  let r = await (await upload("1.0.1", v1)).json();
  t.ok(r.ok && r.size === 5000, "the build uploads 1.0.1");

  // nothing is offered before a team member releases it; only licensed copies are answered
  t.ok((await check(plain, A, "1.0.0")).status === 204, "ready, not released: nothing for the teachers");
  t.ok((await check(tester_, B, "1.0.0")).status === 204, "... nor for the test keys");
  t.ok((await check(null, A, "1.0.0")).status === 403, "no key: refused");
  t.ok((await check(plain, B, "1.0.0")).status === 403, "a key sent from another computer: refused");
  const ended = key({ from: "2026-01-01", until: "2026-06-01" });
  t.ok((await check(ended, A, "1.0.0")).status === 403, "an ended key: refused");
  t.ok((await check(key({}), A, "1.0.0")).status === 403, "a key never activated: refused");

  // everyone only after the test keys
  t.ok((await admin({ action: "update-release", version: "1.0.1", to: "all" })).error === "not-tested", "release to everyone before testing: refused");
  const notes = { ar: "إصلاح الطباعة", fr: "Impression corrigée", en: "Printing fixed" };
  clear();
  t.ok((await admin({ action: "update-release", version: "1.0.1", to: "test", notes, required: false })).ok, "release 1.0.1 to the test keys");
  t.ok(await waitFor(heard.test, "update"), "live link: the test key's app is rung");
  await new Promise((r) => setTimeout(r, 300));
  t.ok(!heard.plain.includes("update"), "... the ordinary app is not");
  t.ok((await check(plain, A, "1.0.0")).status === 204, "an ordinary key does not see it yet");
  r = await check(tester_, B, "1.0.0");
  t.ok(r.status === 200 && r.body.version === "1.0.1" && r.body.signature === SIG && r.body.kind === "up" && r.body.required === false, "the test key is offered 1.0.1");
  t.ok(r.body.texts.ar === notes.ar && r.body.texts.fr === notes.fr && r.body.notes === notes.en, "with the notes in the three languages");
  t.ok(r.body.url === `${base}/v1/update/file/1.0.1`, "and the address of its installer");
  const got = Buffer.from(await (await file(tester_, B, "1.0.1")).arrayBuffer());
  t.ok(got.equals(v1), "the test key downloads the very installer uploaded");
  t.ok((await file(plain, A, "1.0.1")).status === 404, "an ordinary key cannot download it yet");
  t.ok((await check(tester_, B, "1.0.1")).status === 204, "a copy already on 1.0.1: nothing");
  t.ok((await upload("1.0.1", randomBytes(5000))).status === 409, "a version out is never replaced by a new upload");

  t.ok((await admin({ action: "update-tested", version: "1.0.1", ok: true })).ok, "Tested OK");
  clear();
  t.ok((await admin({ action: "update-release", version: "1.0.1", to: "all" })).ok, "release 1.0.1 to everyone");
  t.ok(await waitFor(heard.plain, "update"), "live link: every app is rung");
  r = await check(plain, A, "1.0.0");
  t.ok(r.status === 200 && r.body.version === "1.0.1" && !r.body.required, "an ordinary key is offered 1.0.1, not required");
  t.ok((await file(plain, A, "1.0.1")).ok, "and can download it");

  // a required version, and one skipped over
  const ship = async (v, required) => {
    await upload(v, randomBytes(3000));
    await admin({ action: "update-release", version: v, to: "test", notes, required });
    await admin({ action: "update-tested", version: v, ok: true });
    return admin({ action: "update-release", version: v, to: "all" });
  };
  t.ok((await ship("1.0.2", true)).ok, "1.0.2 (required) out to everyone");
  r = await check(plain, A, "1.0.1");
  t.ok(r.body?.version === "1.0.2" && r.body.required === true, "from 1.0.1: 1.0.2, required");
  t.ok((await ship("1.0.3", false)).ok, "1.0.3 (not required) out to everyone");
  r = await check(plain, A, "1.0.0");
  t.ok(r.body?.version === "1.0.3" && r.body.required === true, "from 1.0.0: 1.0.3, required (it skips the required 1.0.2)");
  r = await check(plain, A, "1.0.2");
  t.ok(r.body?.version === "1.0.3" && r.body.required === false, "from 1.0.2: 1.0.3, not required");

  // a bad version is stopped: the copies on it go back
  clear();
  r = await admin({ action: "update-stop", version: "1.0.3" });
  t.ok(r.ok && r.fallback === "1.0.2", "stop 1.0.3 (the copies on it are sent 1.0.2)");
  t.ok(await waitFor(heard.plain, "update"), "live link: stopping rings every app");
  r = await check(plain, A, "1.0.3");
  t.ok(r.body?.version === "1.0.2" && r.body.kind === "back" && r.body.required === true, "a copy on 1.0.3: go back to 1.0.2, required");
  t.ok((await check(plain, A, "1.0.2")).status === 204, "a copy on 1.0.2: nothing");
  r = await check(plain, A, "1.0.1");
  t.ok(r.body?.version === "1.0.2", "a copy on 1.0.1 is offered 1.0.2, not the stopped 1.0.3");
  t.ok((await file(plain, A, "1.0.3")).status === 404, "the stopped installer cannot be downloaded");
  t.ok((await admin({ action: "update-release", version: "1.0.3", to: "all" })).error === "not-tested", "a stopped version cannot go straight back to everyone");
  t.ok((await ship("1.0.4", false)).ok, "the fixed 1.0.4 out to everyone");
  r = await check(plain, A, "1.0.3");
  t.ok(r.body?.version === "1.0.4" && r.body.kind === "up" && r.body.required === true, "a copy still on the stopped 1.0.3 goes up to 1.0.4, required");

  // the list for the key maker
  r = await admin({ action: "updates" });
  const v3 = r.releases?.find((x) => x.version === "1.0.3");
  t.ok(r.ok && r.releases[0].version === "1.0.4" && v3.stage === "stopped", "the key maker's list: newest first, 1.0.3 stopped");
  t.ok(r.events.some((e) => e.version === "1.0.1" && e.what === "tested" && e.by === "PC-TEST") && r.events.some((e) => e.what === "built" && e.by === "github"), "its history says who did what");
  t.ok(r.releases[0].notes.fr === notes.fr, "the notes come back in the three languages");

  // the key maker's "Build new version": the next number, asked of GitHub through the server
  r = await admin({ action: "updates" });
  t.ok(r.next === "1.0.5" && r.nextBig === "1.1.0" && r.github === "ok", `next numbers after 1.0.4: ${r.next}, bigger ${r.nextBig}`);
  r = await admin({ action: "update-build" });
  const d = gh.dispatches[0];
  t.ok(r.ok && r.version === "1.0.5", "Build new version asks for 1.0.5");
  t.ok(d && d.ref === "main" && d.inputs.version === "1.0.5" && d.inputs.by === "PC-TEST" && /\/repos\/Nerdy-team\/Examor-v1\.9-\//.test(d.path), "GitHub is asked to build main at 1.0.5 for PC-TEST, in the team's repository");
  t.ok(gh.auth.every((a) => a === "Bearer gh-test"), "with the server's GitHub token (never the key maker's)");
  r = await admin({ action: "update-build", bigger: true });
  t.ok(r.version === "1.1.0", "a bigger update: 1.1.0");
  r = await admin({ action: "updates" });
  t.ok(r.next === "1.1.1", "a number asked for is taken at once: next is 1.1.1");
  const b = r.builds.find((x) => x.version === "1.1.0");
  t.ok(b?.by === "PC-TEST" && b.run?.status === "queued" && b.run.url.startsWith("https://"), "the list shows each build with GitHub's state and link");
  t.ok(r.events.some((e) => e.what === "build-asked" && e.version === "1.0.5"), "the history says who asked for a build");
  gh.state.fail = true;
  r = await admin({ action: "update-build" });
  t.ok(r.error === "github" && /workflow_dispatch/.test(r.message), "GitHub refusing is told with its reason");
  t.ok((await admin({ action: "updates" })).next === "1.1.1", "a refused build takes no number");
  await upload("1.0.5", randomBytes(3000));
  r = await admin({ action: "updates" });
  t.ok(r.releases.some((x) => x.version === "1.0.5" && x.stage === "ready"), "once GitHub uploads it, the version is READY");

  // a real-size installer: kept in KV in pieces of 20 MiB, sent back joined
  const big = randomBytes(45 * 1048576);
  const sha = (await import("node:crypto")).createHash("sha256").update(big).digest("hex");
  r = await (await fetch(`${base}/v1/build/1.0.5`, { method: "PUT", headers: { authorization: "Bearer build-secret", "x-update-signature": SIG, "x-sha256": sha }, body: big })).json();
  t.ok(r.ok && r.parts === 3 && r.size === big.length && r.sha256 === sha, "a 45 MB installer (1.0.5 built again) is kept in 3 pieces, with the sha256 the build sent");
  await admin({ action: "update-release", version: "1.0.5", to: "test", notes });
  await admin({ action: "update-tested", version: "1.0.5", ok: true });
  await admin({ action: "update-release", version: "1.0.5", to: "all" });
  const res = await file(plain, A, "1.0.5");
  const back = Buffer.from(await res.arrayBuffer());
  t.ok(back.equals(big), "it is downloaded whole, byte for byte");
  t.ok(res.headers.get("content-length") === String(big.length), "with its length (the app's progress bar)");

  // only the installers that can still be given are kept (KV's free 1 GB)
  await upload("1.0.6", randomBytes(3000));
  r = await admin({ action: "updates" });
  const fileOf = (v) => r.releases.find((x) => x.version === v)?.file;
  t.ok(fileOf("1.0.1") === "" && fileOf("1.0.3") === "", "after the next upload: 1.0.1 (4th newest out) and the stopped 1.0.3 lose their installer");
  t.ok(["1.0.6", "1.0.5", "1.0.4", "1.0.2"].every((v) => fileOf(v)), "the 3 newest out and the newer READY one keep theirs");
  t.ok(r.events.some((e) => e.version === "1.0.1" && e.what === "removed"), "the history says so");
  t.ok((await file(plain, A, "1.0.1")).status === 404, "a removed installer cannot be downloaded");
  t.ok((await admin({ action: "update-release", version: "1.0.3", to: "test" })).error === "no-file", "a version without its installer cannot be released again");
  r = await check(plain, A, "1.0.0");
  t.ok(r.body?.version === "1.0.5", "the teachers are offered the newest one out (1.0.5)");

  // a blocked key gets nothing
  await admin({ action: "block", id: plain.id, blocked: true });
  t.ok((await check(plain, A, "1.0.0")).status === 403 && (await file(plain, A, "1.0.4")).status === 403, "a blocked key: no update, no download");
  for (const ws of sockets) ws.close();
} catch (e) {
  t.ok(false, "stopped: " + (e.stack ?? e.message));
} finally {
  server.close();
  gh.close();
}

// the database as it was online before the updates (no update tables): the server brings it up to date by itself,
// and activations keep working (2026-12-20: a column added before its table was made would have broken them)
const old = await localServer({ ...keys, buildToken: "build-secret", schema: join(REPO, "scripts/licence/test/fixtures/db-2026-12-19.sql") });
try {
  const k = key({});
  t.ok((await post(old.url + "/v1/activate", { key: k.key, machine: A })).ok, "the database as online on 2026-12-19: a key still activates");
  const c = await fetch(`${old.url}/v1/update?version=1.0.0`, { headers: { "x-nerdy-key": k.key, "x-nerdy-machine": A } });
  t.ok(c.status === 204, "... the update check answers (nothing yet)");
  const u = await fetch(`${old.url}/v1/build/1.0.0`, { method: "PUT", headers: { authorization: "Bearer build-secret", "x-update-signature": SIG }, body: randomBytes(3000) });
  const l = await post(old.url + "/v1/admin", S.adminRequest(keys.master, { action: "updates" }));
  t.ok(u.ok && l.ok && l.releases[0]?.version === "1.0.0" && l.releases[0].parts === 1, "... an upload is kept and listed (the update tables made by the server)");
} catch (e) {
  t.ok(false, "stopped: " + (e.stack ?? e.message));
} finally {
  old.close();
}
t.done();
