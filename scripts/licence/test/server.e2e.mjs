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
const A = "H15D-YA1E";
const B = "3AMR-0EYW";

try {
  t.ok((await (await fetch(base + "/")).json()).ok, "answers at its address");

  // activation: the first computer keeps the key
  const k1 = key({});
  let r = await activate({ key: k1.key, machine: A });
  t.ok(r.ok, "activates a new key on computer A");
  const pb = Buffer.from(r.proof, "base64url");
  t.ok(verify(null, pb.subarray(0, 16), keys.serverPublic, pb.subarray(16)), "the proof is signed by the server key");
  t.ok(pb.subarray(0, 16).equals(F.makeProof({ id: k1.id, machine: F.decodeMachine(A), checked: F.dayOf(new Date()) })), "proof = key id + computer + today");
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
} catch (e) {
  t.ok(false, "stopped: " + e.message);
} finally {
  server.close();
}
t.done();
