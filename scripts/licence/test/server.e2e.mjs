// The activation server (licence-server/src/worker.js) under `wrangler dev`, with throwaway keys.
//   node scripts/licence/test/server.e2e.mjs
import { generateKeyPairSync, sign, verify } from "node:crypto";
import { load, localServer, post, tester, throwawayKeys } from "./common.mjs";

const t = tester("server");
const F = await load("scripts/licence/format.mjs");
const S = await load("scripts/licence/signer.mjs");
const keys = throwawayKeys();
const server = await localServer(keys);
const base = server.url;
const activate = (body) => post(base + "/v1/activate", body);
const admin = (body) => post(base + "/v1/admin", S.adminRequest(keys.master, body));
const key = (opts) => S.issueKey(keys.master, { name: "أحمد بن علي", record: false, ...opts });
const A = "H15D-YA1E-7K2M-9QXR";
const B = "3AMR-0EYW-4T8N-2VZC";

try {
  t.ok((await (await fetch(base + "/")).json()).ok, "answers at its address");

  // activation: the first computer keeps the key
  const k1 = key({});
  let r = await activate({ key: k1.key, machine: A });
  t.ok(r.ok, "activates a new key on computer A");
  const pb = Buffer.from(r.proof, "base64url");
  t.ok(verify(null, pb.subarray(0, 21), keys.serverPublic, pb.subarray(21)), "the proof is signed by the server key");
  t.ok(pb.subarray(0, 21).equals(F.makeProof({ id: k1.id, machine: F.decodeMachine(A), checked: F.dayOf(new Date()) })), "proof = key id + computer + today");
  t.ok((await activate({ key: k1.key, machine: A })).ok, "activating again on A is fine");
  t.ok((await activate({ key: k1.key, machine: B })).error === "other-machine", "refused on computer B");
  t.ok((await activate({ key: k1.key, machine: A, check: true })).ok, "re-check from A");
  t.ok((await activate({ key: k1.key, machine: B, check: true })).error === "moved", "re-check from B: moved");

  // the key maker's requests
  r = await admin({ action: "status", ids: [k1.id, "0000000000000000"] });
  t.ok(r.ok && r.rows.length === 1 && r.rows[0].machine === A && r.rows[0].name === "أحمد بن علي", "status: activated on A, name kept");
  t.ok((await post(base + "/v1/admin", S.adminRequest(generateKeyPairSync("ed25519").privateKey, { action: "free", id: k1.id }))).error === "signature", "request signed by another key: refused");
  const stale = JSON.stringify({ action: "status", ids: [], ts: Date.now() - 10 * 60 * 1000 });
  t.ok((await post(base + "/v1/admin", { req: stale, sig: sign(null, Buffer.from(F.ADMIN_CONTEXT + stale), keys.master).toString("base64url") })).error === "too-old", "request older than 5 minutes: refused");
  const signed = S.adminRequest(keys.master, { action: "status", ids: [] });
  t.ok((await post(base + "/v1/admin", { req: signed.req.replace("status", "free"), sig: signed.sig })).error === "signature", "changed request: refused");
  t.ok((await post(base + "/v1/admin", { req: signed.req, sig: "AAAA" })).error === "signature", "unsigned request: refused");

  // free, renew, block
  t.ok((await admin({ action: "free", id: k1.id })).ok, "free the key");
  t.ok((await activate({ key: k1.key, machine: A, check: true })).error === "freed", "old computer's re-check: freed");
  t.ok((await activate({ key: k1.key, machine: B })).ok, "freed key activates on B");
  t.ok((await activate({ key: k1.key, machine: A })).error === "other-machine", "now refused on A");
  const renewed = key({ id: k1.id, until: "2029-01-01" });
  t.ok((await activate({ key: renewed.key, machine: B })).ok, "renewed key (same id) works on the same computer");
  t.ok((await activate({ key: renewed.key, machine: A })).error === "other-machine", "renewed key refused elsewhere");
  t.ok((await admin({ action: "status", ids: [k1.id] })).rows[0].expires === F.dayOf("2029-01-01"), "the server keeps the renewed end");
  t.ok((await admin({ action: "block", id: k1.id, blocked: true })).ok, "block");
  t.ok((await activate({ key: k1.key, machine: B, check: true })).error === "blocked", "blocked: re-check refused");
  t.ok((await activate({ key: k1.key, machine: A })).error === "blocked", "blocked: activation refused");
  t.ok((await admin({ action: "block", id: k1.id, blocked: false })).ok, "unblock");
  t.ok((await activate({ key: k1.key, machine: B, check: true })).ok, "unblocked: works again");
  r = await admin({ action: "history", id: k1.id });
  t.ok(r.events.some((e) => e.what === "refused-other-machine") && r.events.some((e) => e.what === "freed"), "history: " + r.events.map((e) => e.what).reverse().join(", "));

  // bad keys
  const other = S.issueKey(generateKeyPairSync("ed25519").privateKey, { name: "X", record: false });
  t.ok((await activate({ key: other.key, machine: A })).error === "signature", "key from another key pair: signature");
  t.ok((await activate({ key: k1.key.slice(0, 40), machine: A })).error === "format", "cut key: format");
  t.ok((await activate({ key: k1.key, machine: "ABC" })).error === "bad-request", "bad computer code: bad-request");
  t.ok((await activate({ key: k1.key, machine: "H15D-YA1E" })).error === "bad-request", "a short code (from before the launch): bad-request");
  t.ok((await activate({ key: key({ from: "2026-01-01", until: "2026-06-01" }).key, machine: A })).error === "expired", "ended key: expired");
  t.ok((await activate({ key: key({ from: "2026-01-01", until: F.dateOf(F.dayOf(new Date()) - 5) }).key, machine: A })).ok, "key in its grace days still activates");

  // two computers at once on a fresh key: one wins
  const k2 = key({});
  const both = await Promise.all([activate({ key: k2.key, machine: A }), activate({ key: k2.key, machine: B })]);
  t.ok(both.filter((x) => x.ok).length === 1, "two computers at once: only one wins");
  const pre = await fetch(base + "/v1/activate", { method: "OPTIONS" });
  t.ok(pre.status === 204 && pre.headers.get("access-control-allow-origin") === "*", "the app's webview may call it (CORS)");

  // the team's shared list
  const line = { made: "2026-12-18T10:00:00.000Z", id: "00000000000000a1", name: "Teacher", from: "2026-12-18", until: "2027-12-18", key: "NERDY-x", by: "PC-A", edited: "2026-12-18T10:00:00.000Z", info: { phone: "0555", wilaya: "31 Oran" } };
  r = await admin({ action: "sales-sync", put: [line, { made: "not a date", id: "zz" }] });
  t.ok(r.ok && r.rows.length === 1 && r.rows[0].info.phone === "0555", "sales-sync keeps a line, drops a bad one");
  r = await admin({ action: "sales-sync", put: [{ ...line, edited: "2026-12-17T10:00:00.000Z", info: { phone: "old" } }] });
  t.ok(r.rows[0].info.phone === "0555", "an older edit does not replace a newer one");
  r = await admin({ action: "sales-sync", put: [{ ...line, edited: "2026-12-19T10:00:00.000Z", info: { phone: "0661" } }] });
  t.ok(r.rows[0].info.phone === "0661" && r.rows.length === 1, "a newer edit replaces it");
  t.ok((await post(base + "/v1/admin", { req: JSON.stringify({ action: "sales-sync", ts: Date.now() }), sig: "AAAA" })).rows === undefined, "the list is never given without a signed request");

  // the bin: a key whose every line is deleted is refused like a blocked one, until a line is restored
  const k3 = key({});
  t.ok((await activate({ key: k3.key, machine: A })).ok, "(a key in the list, activated on A)");
  const at = (h) => `2026-12-19T${String(h).padStart(2, "0")}:00:00.000Z`;
  const l3 = { made: at(1), id: k3.id, name: "Bin teacher", from: k3.from, until: k3.until, key: k3.key, by: "PC-A", edited: at(1), info: { phone: "0777" } };
  await admin({ action: "sales-sync", put: [l3] });
  r = await admin({ action: "sales-sync", put: [{ ...l3, edited: at(2), deleted: at(2) }] });
  t.ok(r.rows.find((x) => x.id === k3.id).deleted === at(2), "a line deleted to the bin is shared with its time");
  const nonce = "ab".repeat(16);
  r = await activate({ key: k3.key, machine: A, check: true, nonce });
  t.ok(r.error === "blocked" && !!r.refusal, "deleted: the app's check is refused as blocked, with a signed refusal");
  t.ok((await activate({ key: k3.key, machine: A })).error === "blocked", "deleted: activation refused");
  t.ok((await admin({ action: "status", ids: [k3.id] })).rows[0].deleted === 1, "status says deleted");
  await admin({ action: "sales-sync", put: [{ ...l3, edited: at(3), deleted: "" }] });
  t.ok((await activate({ key: k3.key, machine: A, check: true })).ok, "restored: works again on the same computer");
  const l3b = { ...l3, made: at(4), edited: at(4) }; // a renewal: a second line, same id
  await admin({ action: "sales-sync", put: [l3b, { ...l3, edited: at(5), deleted: at(5) }] });
  t.ok((await activate({ key: k3.key, machine: A, check: true })).ok, "one line of two deleted: the key still works");
  r = await admin({ action: "sales-sync", put: [{ ...l3b, edited: at(6), deleted: "forever" }] });
  const gone = r.rows.find((x) => x.made === at(4) && x.id === k3.id);
  t.ok(gone.deleted === "forever" && gone.name === "" && gone.key === "" && Object.keys(gone.info).length === 0, "deleted forever: nothing about the teacher is kept");
  t.ok((await activate({ key: k3.key, machine: A, check: true })).error === "blocked", "every line deleted (one forever): refused");
  r = await admin({ action: "sales-sync", put: [{ ...l3b, edited: at(7), deleted: "" }] });
  t.ok(r.rows.find((x) => x.made === at(4)).deleted === "forever", "deleted forever is final: a newer restore from another computer does not bring it back");
  t.ok((await activate({ key: k3.key, machine: A, check: true })).error === "blocked", "(and the key stays refused)");
  r = await admin({ action: "history", id: k3.id });
  t.ok(r.events.some((e) => e.what === "deleted") && r.events.some((e) => e.what === "restored"), "history: deleted, restored");

  // the live link: a block reaches the open app at once
  const k4 = key({});
  await activate({ key: k4.key, machine: B });
  t.ok((await fetch(base + "/v1/live?id=nothex")).status === 400, "live link: a bad id is refused");
  const ws = new WebSocket(base.replace(/^http/, "ws") + "/v1/live?id=" + k4.id);
  const heard = [];
  ws.onmessage = (e) => heard.push(String(e.data));
  await new Promise((ok, no) => ((ws.onopen = ok), (ws.onerror = () => no(new Error("the live link did not open")))));
  ws.send("ping");
  const waitFor = async (what, ms = 5000) => {
    for (let i = 0; i < ms / 50 && !heard.includes(what); i++) await new Promise((r) => setTimeout(r, 50));
    return heard.includes(what);
  };
  t.ok(await waitFor("pong"), "live link: ping gets pong");
  const t0 = Date.now();
  await admin({ action: "block", id: k4.id, blocked: true });
  t.ok(await waitFor("check"), `live link: Block rings the app (${Date.now() - t0} ms)`);
  heard.length = 0;
  await admin({ action: "block", id: k4.id, blocked: false });
  await admin({ action: "free", id: k4.id });
  t.ok(await waitFor("check"), "live link: Free rings it too");
  heard.length = 0;
  const l4 = { made: at(8), id: k4.id, name: "Live", key: k4.key, by: "PC-A", edited: at(8), info: {} };
  await admin({ action: "sales-sync", put: [l4] });
  await admin({ action: "sales-sync", put: [{ ...l4, edited: at(9), deleted: at(9) }] });
  t.ok(await waitFor("check"), "live link: deleting the key rings it");
  ws.close();
} catch (e) {
  t.ok(false, "stopped: " + e.message);
} finally {
  server.close();
}
t.done();
