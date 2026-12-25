// Two team computers (two licences folders, the same throwaway locked key) and a local activation server: the shared list
// of teachers (old list taken in, a key made offline shared later, the latest edit wins, nothing given without the key).
//   node scripts/licence/test/team.e2e.mjs [--shots <folder>]
import { execFileSync } from "node:child_process";
import { generateKeyPairSync, sign } from "node:crypto";
import { copyFileSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { REPO, browser, keyMaker, localServer, post, stop, tempFolder, tester } from "./common.mjs";

const t = tester("team");
const shots = process.argv.includes("--shots") ? process.argv[process.argv.indexOf("--shots") + 1] : null;
const A = tempFolder("nerdy-teamA-");
const B = tempFolder("nerdy-teamB-");
const out = execFileSync("node", [join(REPO, "scripts/licence/keygen.mjs")], { env: { ...process.env, NERDY_LICENCES: A } }).toString();
const masterHex = out.match(/\[(.+)\]/)[1].split(", ").map((x) => x.slice(2)).join("");
const proofKey = generateKeyPairSync("ed25519").privateKey.export({ format: "der", type: "pkcs8" }).toString("base64");
const PW = "throwaway password 99";

// B already has a list from before the shared list (no by/edited/synced columns)
const oldHead = ["made", "name", "id", "from", "until", "phone", "contact", "wilaya", "school", "subject", "level", "payment", "amount", "receipt", "note", "key"];
const oldRow = ["2026-11-02T09:00:00.000Z", "Old Teacher", "00000000000000aa", "2026-11-02", "2027-11-02", "0770 11 22 33", "", "16 Alger", "", "", "", "Cash", "2500", "", "", "NERDY-old"];
writeFileSync(join(B, "keys-issued.csv"), "﻿" + [oldHead, oldRow].map((r) => r.map((c) => `"${c}"`).join(",")).join("\n") + "\n");

const server = await localServer({ masterHex, proofKey });
const b = await browser();
const errors = [];
const makers = [];
async function open(folder, label) {
  const km = await keyMaker({ NERDY_LICENCES: folder, NERDY_LICENCE_SERVER: server.url });
  makers.push(km);
  const page = await (await b.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  page.on("pageerror", (e) => errors.push(label + ": " + e.message));
  page.on("request", (r) => {
    if (!r.url().startsWith("http://127.0.0.1:")) errors.push(label + " outside request " + r.url());
  });
  await page.goto(km.url);
  return page;
}
const rows = (p) => p.$$eval("#rows tr.row", (all) => all.map((r) => r.textContent));
const settled = (p) => p.waitForFunction(() => document.querySelector("#refreshBtn").textContent === "Refresh" && !document.querySelector("#refreshBtn").disabled);
const refresh = async (p) => {
  await p.click("#refreshBtn");
  await settled(p);
};
const lines = (folder) => readFileSync(join(folder, "keys-issued.csv"), "utf8").trim().split("\n").length - 1;

try {
  // A sets the password; the locked file is then given to B
  const a = await open(A, "A");
  await a.fill("#pw1", PW);
  await a.fill("#pw2", PW);
  await a.click("#setBtn");
  await a.waitForSelector("#app:not([hidden])", { timeout: 60000 });
  copyFileSync(join(A, "nerdy-private-key.locked.json"), join(B, "nerdy-private-key.locked.json"));
  const bp = await open(B, "B");
  await bp.fill("#pw", PW);
  await bp.press("#pw", "Enter");
  await bp.waitForSelector("#app:not([hidden])", { timeout: 60000 });
  await settled(bp);
  await refresh(bp);
  t.ok(readFileSync(join(B, "keys-issued.csv"), "utf8").split("\n")[0].includes("synced"), "B's old list gets the new columns");
  await refresh(a);
  t.ok((await rows(a)).some((r) => r.includes("Old Teacher")), "A sees B's old line");

  // A makes a key -> B sees it
  await a.fill("#name", "Karim Haddad");
  await a.fill("#phone", "0555 01 02 03");
  await a.fill("#wilaya", "31 Oran");
  await a.click("#makeBtn");
  await a.waitForSelector("#result:not([hidden])");
  const keyA = await a.textContent("#resKey");
  await a.waitForFunction(() => document.querySelectorAll("#rows tr.row").length === 2);
  await settled(a);
  await refresh(bp);
  t.ok((await rows(bp)).some((r) => r.includes("Karim Haddad") && r.includes("0555 01 02 03")), "B sees A's new key with its info");
  await bp.click("#rows tr.row:has-text('Karim Haddad')");
  await bp.waitForSelector("tr.more");
  t.ok((await bp.textContent("tr.more")).includes(" on "), "B sees which computer made it");
  t.ok((await post(server.url + "/v1/activate", { key: keyA, machine: "H15D-YA1E-7K2M-9QXR" })).ok, "(the teacher activates A's key)");
  await refresh(bp);
  t.ok((await bp.textContent("#rows tr.row:has-text('Karim Haddad') td.state")).includes("H15D-YA1E-7K2M-9QXR"), "B sees it activated");

  // B offline: the line waits, then is shared
  server.stop();
  await bp.click("#newOne").catch(() => {});
  await bp.fill("#name", "Offline Teacher");
  await bp.fill("#school", "CEM Ibn Badis");
  await bp.click("#makeBtn");
  await bp.waitForSelector("#result:not([hidden])");
  t.ok((await bp.textContent("#resKey")).startsWith("NERDY-"), "B makes a key offline");
  await bp.waitForFunction(() => !document.querySelector("#netBanner").hidden && document.querySelector("#netText").textContent.includes("1 line"));
  t.ok(true, "B says 1 line waits to be shared");
  if (shots) await bp.screenshot({ path: join(shots, "team-offline.png") });
  await server.start();
  await refresh(bp);
  t.ok(await bp.$eval("#netBanner", (e) => e.hidden), "back online: nothing waits");
  await refresh(a);
  t.ok((await rows(a)).some((r) => r.includes("Offline Teacher") && r.includes("CEM Ibn Badis")), "A sees the key B made offline");

  // edits on both computers: the latest wins
  const editPhone = async (p, name, phone) => {
    if (!(await p.$(`#rows tr.row.open:has-text('${name}')`))) await p.click(`#rows tr.row:has-text('${name}')`);
    await p.waitForSelector("tr.more");
    await p.click("tr.more >> text=Edit info");
    await p.fill("#e_phone", phone);
    await p.click(".modal:not([hidden]) >> text=Save");
    await p.waitForFunction((ph) => [...document.querySelectorAll("#rows tr.row")].some((r) => r.textContent.includes(ph)), phone);
    await settled(p);
  };
  await editPhone(bp, "Karim Haddad", "0661 11 11 11");
  await refresh(a);
  t.ok((await rows(a)).some((r) => r.includes("0661 11 11 11")), "B's edit reaches A");
  await editPhone(a, "Karim Haddad", "0770 22 22 22");
  await refresh(bp);
  const now = await rows(bp);
  t.ok(now.some((r) => r.includes("0770 22 22 22")) && !now.some((r) => r.includes("0661 11 11 11")), "A's later edit wins on B");
  t.ok(lines(A) === 3 && lines(B) === 3, `both computers have the same 3 lines (A ${lines(A)}, B ${lines(B)})`);

  // the bin is shared: deleted on A, B sees it in its Bin; restored on B, A has it back; deleted forever, gone on both
  const binDelete = async (p, name) => {
    if (!(await p.$(`#rows tr.row.open:has-text('${name}')`))) await p.click(`#rows tr.row:has-text('${name}')`);
    await p.waitForSelector("tr.more");
    await p.click("tr.more >> text=Delete");
    await p.click("#confirmYes");
    await p.waitForFunction((n) => ![...document.querySelectorAll("#rows tr.row")].some((r) => r.textContent.includes(n)), name);
    await settled(p);
  };
  await binDelete(a, "Karim Haddad");
  await refresh(bp);
  t.ok(!(await rows(bp)).some((r) => r.includes("Karim Haddad")), "deleted on A: gone from B's Teachers");
  t.ok((await bp.textContent("#binRows")).includes("Karim Haddad"), "deleted on A: in B's Bin");
  t.ok((await post(server.url + "/v1/activate", { key: keyA, machine: "H15D-YA1E-7K2M-9QXR", check: true })).error === "blocked", "deleted on A: the teacher's key is refused");
  await bp.click("[data-tab=bin]");
  await bp.click("#binRows tr:has-text('Karim Haddad') >> text=Restore");
  await bp.waitForFunction(() => !document.querySelector("#binRows tr"));
  await settled(bp);
  await refresh(a);
  t.ok((await rows(a)).some((r) => r.includes("Karim Haddad")), "restored on B: back in A's Teachers");
  t.ok((await post(server.url + "/v1/activate", { key: keyA, machine: "H15D-YA1E-7K2M-9QXR", check: true })).ok, "restored on B: the key works again");
  await bp.click("[data-tab=sold]");
  await binDelete(a, "Karim Haddad");
  await a.click("[data-tab=bin]");
  await a.click("#binRows >> text=Delete forever");
  await a.click("#confirmYes");
  await a.waitForFunction(() => !document.querySelector("#binRows tr"));
  await settled(a);
  await refresh(bp);
  t.ok(!(await bp.textContent("#binRows")).includes("Karim Haddad") && !readFileSync(join(B, "keys-issued.csv"), "utf8").includes("Karim"), "deleted forever on A: gone from B's Bin and B's file");
  t.ok(lines(A) === 2 && lines(B) === 2, `both computers now have the same 2 lines (A ${lines(A)}, B ${lines(B)})`);

  // test keys are shared as test keys; moving one between the lists on B reaches A
  await a.click("[data-tab=sold]");
  await a.click("#newOne").catch(() => {});
  await a.fill("#name", "Trial Shared");
  await a.check("#test");
  await a.click("#makeBtn");
  await a.waitForSelector("#result:not([hidden])");
  await a.waitForFunction(() => document.querySelector("#testCount").textContent === "1");
  await settled(a);
  await refresh(bp);
  t.ok((await bp.textContent("#testCount")) === "1" && !(await rows(bp)).some((r) => r.includes("Trial Shared")), "A's test key reaches B as a test key, not in B's Teachers");
  await bp.click("[data-tab=tests]");
  t.ok((await rows(bp)).some((r) => r.includes("Trial Shared")), "B's Test keys list shows it");
  await bp.click("#rows tr.row:has-text('Trial Shared')");
  await bp.waitForSelector("tr.more");
  await bp.click("tr.more >> text=Move to Teachers");
  await bp.waitForFunction(() => document.querySelector("#testCount").textContent === "");
  await settled(bp);
  await refresh(a);
  await a.click("[data-tab=sold]");
  t.ok((await a.textContent("#testCount")) === "" && (await rows(a)).some((r) => r.includes("Trial Shared")), "moved to Teachers on B: A has it in Teachers");
  await a.click("#rows tr.row:has-text('Trial Shared')");
  await a.waitForSelector("tr.more");
  await a.click("tr.more >> text=Mark as test key");
  await a.waitForFunction(() => document.querySelector("#testCount").textContent === "1");
  await settled(a);
  await refresh(bp);
  t.ok((await bp.textContent("#testCount")) === "1", "marked as a test key on A: B counts it in Test keys again");
  await bp.click("[data-tab=sold]");

  // without the private key, nobody reads the list
  const req = JSON.stringify({ action: "sales-sync", ts: Date.now() });
  const other = await post(server.url + "/v1/admin", { req, sig: sign(null, Buffer.from("nerdy-admin-v1:" + req), generateKeyPairSync("ed25519").privateKey).toString("base64url") });
  t.ok(other.error === "signature" && !other.rows, "a request signed by another key cannot read the list");
  if (shots) await a.screenshot({ path: join(shots, "team-list.png") });
  t.ok(errors.length === 0, "no page errors, no request outside this computer " + errors.join("; "));
} catch (e) {
  t.ok(false, "stopped: " + e.message);
} finally {
  await b.close();
  makers.forEach((km) => stop(km.child));
  server.close();
  for (const f of [A, B]) {
    try {
      rmSync(f, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
    } catch {}
  }
}
t.done();
