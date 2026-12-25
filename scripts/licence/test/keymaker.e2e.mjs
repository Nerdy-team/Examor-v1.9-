// The key maker window (scripts/licence/keymaker.mjs + keymaker.html) with a local activation server, throwaway keys and a
// throwaway licences folder: password, Generate key, the Teachers list, search, edit, free, block, renew, check, the bin, offline, change password.
//   node scripts/licence/test/keymaker.e2e.mjs [--shots <folder>]
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { REPO, browser, keyMaker, localServer, post, stop, tempFolder, tester } from "./common.mjs";

const t = tester("key maker");
const shots = process.argv.includes("--shots") ? process.argv[process.argv.indexOf("--shots") + 1] : null;
const shot = (page, name) => (shots ? page.screenshot({ path: join(shots, name) }) : null);
const folder = tempFolder("nerdy-keymaker-");
// a throwaway private key in the throwaway folder, made by the real keygen.mjs
const out = execFileSync("node", [join(REPO, "scripts/licence/keygen.mjs")], { env: { ...process.env, NERDY_LICENCES: folder } }).toString();
const masterHex = out.match(/\[(.+)\]/)[1].split(", ").map((b) => b.slice(2)).join("");
const { generateKeyPairSync } = await import("node:crypto");
const proofKey = generateKeyPairSync("ed25519").privateKey.export({ format: "der", type: "pkcs8" }).toString("base64");
const server = await localServer({ masterHex, proofKey });
const teacher = (key, machine, check = false) => post(server.url + "/v1/activate", { key, machine, check });
const km = await keyMaker({ NERDY_LICENCES: folder, NERDY_LICENCE_SERVER: server.url, NERDY_KEYMAKER_LABEL: "TEST KEYS" });
const b = await browser();
const errors = [];

try {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => {
    if (!r.url().startsWith("http://127.0.0.1:")) errors.push("request outside this computer: " + r.url());
  });
  await page.goto(km.url);
  t.ok((await page.textContent("#testMark")) === "TEST KEYS", "the TEST mark shows");
  await page.fill("#pw1", "throwaway password 99");
  await page.fill("#pw2", "throwaway password 99");
  await page.click("#setBtn");
  await page.waitForSelector("#app:not([hidden])", { timeout: 60000 });
  t.ok(true, "password set: the key is locked, the window unlocked");

  // Generate key
  await page.fill("#name", "أحمد بن علي");
  await page.fill("#phone", "0555 12 34 56");
  await page.fill("#wilaya", "31 Oran");
  await page.fill("#school", "Lycée Pasteur");
  await page.fill("#subject", "Physics");
  await page.click("#payment [data-v=BaridiMob]");
  await page.fill("#amount", "2900");
  await page.fill("#note", "found us on Facebook");
  await shot(page, "keymaker-1-form.png");
  await page.click("#makeBtn");
  await page.waitForSelector("#result:not([hidden])");
  const key1 = await page.textContent("#resKey");
  t.ok(key1.startsWith("NERDY-"), "Generate key gives a key");
  await page.waitForFunction(() => document.querySelector("#rows tr.row td.state")?.textContent.includes("Not activated"));
  t.ok(true, "the teacher is listed, Not activated");
  const csv = readFileSync(join(folder, "keys-issued.csv"), "utf8");
  t.ok(csv.includes("0555 12 34 56") && csv.includes("31 Oran") && csv.includes("BaridiMob"), "the teacher's info is kept in keys-issued.csv");

  // the teacher activates
  t.ok((await teacher(key1, "H15D-YA1E-7K2M-9QXR")).ok, "(the teacher activates on H15D-YA1E-7K2M-9QXR)");
  await page.click("#refreshBtn");
  await page.waitForFunction(() => document.querySelector("#rows tr.row td.state").textContent.includes("H15D-YA1E-7K2M-9QXR"));
  t.ok(true, "Refresh shows Activated on H15D-YA1E-7K2M-9QXR");
  t.ok((await teacher(key1, "3AMR-0EYW-4T8N-2VZC")).error === "other-machine", "(another computer is refused)");

  for (const q of ["0555", "oran", "pasteur", "physics", "h15d", "facebook"]) {
    await page.fill("#search", q);
    t.ok((await page.$$("#rows tr.row")).length === 1, `search "${q}" finds the teacher`);
  }
  await page.fill("#search", "constantine");
  t.ok((await page.$$("#rows tr.row")).length === 0, "search for something else finds nothing");
  await page.fill("#search", "");

  const openLine = async () => {
    if (!(await page.$("#rows tr.row.open"))) await page.click("#rows tr.row");
    await page.waitForSelector("tr.more");
  };
  const settled = () => page.waitForFunction(() => document.querySelector("#refreshBtn").textContent === "Refresh" && !document.querySelector("#refreshBtn").disabled);
  await openLine();
  await shot(page, "keymaker-2-details.png");
  await page.click("tr.more >> text=Edit info");
  await page.fill("#e_phone", "0661 00 00 00");
  await page.click(".modal:not([hidden]) >> text=Save");
  await page.waitForFunction(() => document.querySelector("#rows tr.row").textContent.includes("0661"));
  await settled();
  t.ok(readFileSync(join(folder, "keys-issued.csv"), "utf8").includes("0661 00 00 00"), "Edit info is saved");

  await openLine();
  await page.click("tr.more >> text=History");
  await page.waitForFunction(() => document.querySelector(".history li"));
  t.ok((await page.textContent(".history")).includes("Refused on another computer"), "History shows the refused computer");

  await page.click("tr.more >> text=Free this key");
  await page.click("#confirmYes");
  await page.waitForFunction(() => document.querySelector("#rows tr.row td.state").textContent.includes("Freed"));
  t.ok((await teacher(key1, "H15D-YA1E-7K2M-9QXR", true)).error === "freed", "Free: the old computer's check says freed");
  t.ok((await teacher(key1, "3AMR-0EYW-4T8N-2VZC")).ok, "Free: the same key activates on the new computer");

  await page.click("#refreshBtn");
  await page.waitForFunction(() => document.querySelector("#rows tr.row td.state").textContent.includes("3AMR-0EYW-4T8N-2VZC"));
  await openLine();
  await page.click("tr.more >> text=Block");
  await page.click("#confirmYes");
  await page.waitForFunction(() => document.querySelector("#rows tr.row td.state").textContent.includes("Blocked"));
  t.ok((await teacher(key1, "3AMR-0EYW-4T8N-2VZC", true)).error === "blocked", "Block: the teacher's check is refused");
  await openLine();
  await page.click("tr.more >> text=Unblock");
  await page.waitForFunction(() => document.querySelector("#rows tr.row td.state").textContent.includes("Activated"));
  t.ok((await teacher(key1, "3AMR-0EYW-4T8N-2VZC", true)).ok, "Unblock: works again");

  await openLine();
  await page.click("tr.more >> text=Renew");
  t.ok(await page.$eval("#name", (e) => e.readOnly), "Renew keeps the name");
  t.ok((await page.inputValue("#phone")) === "0661 00 00 00" && (await page.inputValue("#amount")) === "", "Renew copies the teacher, not the payment");
  await page.click("#makeBtn");
  await page.waitForSelector("#result:not([hidden])");
  const key2 = await page.textContent("#resKey");
  t.ok((await teacher(key2, "3AMR-0EYW-4T8N-2VZC")).ok, "the renewed key works on the same computer");
  t.ok((await teacher(key2, "H15D-YA1E-7K2M-9QXR")).error === "other-machine", "the renewed key is refused elsewhere");
  await page.waitForFunction(() => document.querySelectorAll("#rows tr.row").length === 2);
  t.ok((await page.textContent("#rows")).includes("Renewed"), "the old line says Renewed");

  await page.click("[data-tab=inspect]");
  await page.fill("#inspectKey", key2);
  await page.waitForFunction(() => document.querySelector("#inspectOut")?.textContent.includes("Activated on"));
  t.ok(true, "Check a key shows its activation");
  await page.click("[data-tab=sold]");
  await shot(page, "keymaker-3-list.png");

  // the bin: Delete stops the key, Restore brings it back, Delete forever and Empty bin keep nothing
  await page.click("#newOne");
  await page.fill("#name", "Bin Teacher");
  await page.fill("#phone", "0770 99 88 77");
  await page.click("#makeBtn");
  await page.waitForSelector("#result:not([hidden])");
  const key3 = await page.textContent("#resKey");
  t.ok((await teacher(key3, "BB11-CC22-BB11-CC22")).ok, "(the Bin Teacher activates on BB11-CC22-BB11-CC22)");
  await settled();
  const deleteLine = async (name) => {
    await page.click("[data-tab=sold]");
    await page.fill("#search", name);
    await page.waitForFunction(() => document.querySelectorAll("#rows tr.row").length >= 1);
    await openLine();
    await page.click("tr.more >> text=Delete");
    const asked = await page.textContent("#confirmText");
    await page.click("#confirmYes");
    await page.waitForFunction(() => document.querySelectorAll("#rows tr.row").length === 0);
    await page.fill("#search", "");
    await settled();
    return asked;
  };
  t.ok((await deleteLine("Bin Teacher")).includes("stops working"), "Delete asks first, saying the key stops working");
  t.ok(!(await page.textContent("#rows")).includes("Bin Teacher"), "deleted: gone from Teachers");
  t.ok((await teacher(key3, "BB11-CC22-BB11-CC22", true)).error === "blocked", "deleted: the teacher's app is refused at its check");
  t.ok((await teacher(key3, "BB11-CC22-BB11-CC22")).error === "blocked", "deleted: it cannot be activated again");
  await page.click("[data-tab=bin]");
  await page.waitForFunction(() => document.querySelector("#binRows")?.textContent.includes("Not working"));
  t.ok((await page.textContent("#binCount")) === "1" && (await page.textContent("#binRows")).includes("Bin Teacher"), "the Bin shows it: Not working");
  await shot(page, "keymaker-4b-bin.png");
  await page.click("#binRows >> text=Restore");
  await page.waitForFunction(() => !document.querySelector("#binRows tr"));
  await settled();
  t.ok((await teacher(key3, "BB11-CC22-BB11-CC22", true)).ok, "Restore: the key works again on the same computer");
  t.ok((await page.textContent("#rows")).includes("Bin Teacher"), "Restore: back in Teachers");

  await deleteLine("Bin Teacher");
  await page.click("[data-tab=bin]");
  await page.click("#binRows >> text=Delete forever");
  t.ok((await page.textContent("#confirmText")).includes("cannot be undone"), "Delete forever asks first");
  await page.click("#confirmYes");
  await page.waitForFunction(() => !document.querySelector("#binRows tr"));
  await settled();
  const csvNow = readFileSync(join(folder, "keys-issued.csv"), "utf8");
  t.ok(!csvNow.includes("Bin Teacher") && !csvNow.includes("0770 99 88 77") && !csvNow.includes(key3), "Delete forever: nothing about the teacher is left in keys-issued.csv");
  t.ok((await teacher(key3, "BB11-CC22-BB11-CC22", true)).error === "blocked", "Delete forever: the key stays refused");

  // a renewed key is one key: Delete takes both its lines, the Bin shows it once
  await deleteLine("أحمد");
  t.ok(!(await page.textContent("#rows")).includes("أحمد"), "a renewed key: both lines leave Teachers");
  await page.click("[data-tab=bin]");
  await page.waitForFunction(() => document.querySelectorAll("#binRows tr").length === 1);
  t.ok((await teacher(key2, "3AMR-0EYW-4T8N-2VZC", true)).error === "blocked", "a renewed key: deleted, its newest key is refused");
  await page.click("#emptyBin");
  await page.click("#confirmYes");
  await page.waitForFunction(() => !document.querySelector("#binRows tr") && !document.querySelector("#emptyBin").offsetParent);
  t.ok(!readFileSync(join(folder, "keys-issued.csv"), "utf8").includes("أحمد"), "Empty bin: the lines are gone");
  await page.click("[data-tab=sold]");

  // Test keys: kept in their own list, counted, with every action of a teacher's key
  const count = (id) => page.textContent("#" + id);
  const teachersBefore = await count("soldCount");
  await page.click("#newOne");
  await page.fill("#name", "Trial Teacher");
  await page.fill("#wilaya", "16 Alger");
  await page.check("#test");
  t.ok((await page.textContent("#makeBtn")) === "Generate test key", "ticking Test key says Generate test key");
  await page.click("#makeBtn");
  await page.waitForSelector("#result:not([hidden])");
  const trial = await page.textContent("#resKey");
  t.ok((await page.textContent("#resMeta")).includes("added to Test keys"), "a test key is added to Test keys");
  await page.waitForFunction(() => document.querySelector("#testCount").textContent === "1");
  t.ok((await page.getAttribute("[data-tab=tests]", "class")) === "on" && (await page.textContent("#whoHead")) === "Test key", "the Test keys tab opens with it, counted: 1");
  t.ok((await count("soldCount")) === teachersBefore, "the Teachers count does not change");
  t.ok((await page.textContent("#rows")).includes("Trial Teacher"), "the test key is listed");
  const trialLine = readFileSync(join(folder, "keys-issued.csv"), "utf8").split("\n").find((l) => l.includes("Trial Teacher"));
  t.ok(trialLine && trialLine.trim().endsWith('"1"'), "keys-issued.csv keeps it, marked as a test key");
  await page.click("[data-tab=sold]");
  t.ok(!(await page.textContent("#rows")).includes("Trial Teacher"), "it is not in Teachers");
  await page.click("[data-tab=tests]");

  t.ok((await teacher(trial, "TT11-TT22-TT11-TT22")).ok, "(the test key activates on TT11-TT22-TT11-TT22: it works like any key)");
  await page.click("#refreshBtn");
  await page.waitForFunction(() => document.querySelector("#rows tr.row td.state")?.textContent.includes("TT11-TT22-TT11-TT22"));
  t.ok((await page.textContent("#chips")).includes("Activated1"), "Test keys: the chips count them (Activated 1)");
  await openLine();
  await page.click("tr.more >> text=Block");
  await page.click("#confirmYes");
  await page.waitForFunction(() => document.querySelector("#rows tr.row td.state").textContent.includes("Blocked"));
  t.ok((await teacher(trial, "TT11-TT22-TT11-TT22", true)).error === "blocked", "Test keys: Block works");
  await openLine();
  await page.click("tr.more >> text=Unblock");
  await page.waitForFunction(() => document.querySelector("#rows tr.row td.state").textContent.includes("Activated"));
  t.ok((await teacher(trial, "TT11-TT22-TT11-TT22", true)).ok, "Test keys: Unblock works");
  await openLine();
  await page.click("tr.more >> text=Free this key");
  await page.click("#confirmYes");
  await page.waitForFunction(() => document.querySelector("#rows tr.row td.state").textContent.includes("Freed"));
  t.ok((await teacher(trial, "TT33-TT44-TT33-TT44")).ok, "Test keys: Free works (activates on another computer)");
  await settled();

  await openLine();
  await page.click("tr.more >> text=Renew");
  t.ok(await page.isChecked("#test"), "renewing a test key keeps Test key ticked");
  await page.click("#makeBtn");
  await page.waitForSelector("#result:not([hidden])");
  t.ok((await teacher(await page.textContent("#resKey"), "TT33-TT44-TT33-TT44")).ok, "Test keys: the renewal works on the same computer");
  await page.waitForFunction(() => document.querySelectorAll("#rows tr.row").length === 2);
  t.ok((await count("testCount")) === "2" && (await count("soldCount")) === teachersBefore, "the renewal is a test key too (2 lines)");
  await settled();
  await shot(page, "keymaker-6-testkeys.png");

  await openLine();
  await page.click("tr.more >> text=Move to Teachers");
  await page.waitForFunction(() => document.querySelector("#testCount").textContent === "");
  await page.click("[data-tab=sold]");
  t.ok((await page.textContent("#rows")).includes("Trial Teacher") && !readFileSync(join(folder, "keys-issued.csv"), "utf8").split("\n").some((l) => l.includes("Trial Teacher") && l.trim().endsWith('"1"')), "Move to Teachers moves both lines");
  await settled();
  await page.fill("#search", "Trial");
  await openLine();
  await page.click("tr.more >> text=Mark as test key");
  await page.waitForFunction(() => document.querySelector("#testCount").textContent === "2");
  await page.fill("#search", "");
  t.ok(!(await page.textContent("#rows")).includes("Trial Teacher"), "Mark as test key moves it back");
  await settled();

  await page.click("[data-tab=tests]");
  await openLine();
  await page.click("tr.more >> text=Delete");
  await page.click("#confirmYes");
  await page.waitForFunction(() => document.querySelector("#testCount").textContent === "");
  await settled();
  t.ok((await teacher(trial, "TT33-TT44-TT33-TT44", true)).error === "blocked", "Test keys: Delete stops the key");
  await page.click("[data-tab=bin]");
  t.ok((await page.textContent("#binRows")).includes("Trial Teacher") && (await page.textContent("#binRows .badge.test")) === "Test", "the Bin marks it as a test key");
  await page.click("#binRows >> text=Restore");
  await page.waitForFunction(() => document.querySelector("#testCount").textContent === "2");
  t.ok(true, "Restore puts it back in Test keys");
  await settled();
  await page.click("[data-tab=sold]");

  // offline: making keys still works
  server.stop();
  await page.click("#refreshBtn");
  await page.waitForSelector("#netBanner:not([hidden])");
  t.ok((await page.textContent("#netText")).includes("Can't reach"), "offline: the banner says so");
  await page.click("#newOne");
  await page.fill("#name", "Offline Teacher");
  await page.click("#makeBtn");
  await page.waitForSelector("#result:not([hidden])");
  t.ok((await page.textContent("#resKey")).startsWith("NERDY-"), "offline: Generate key still works");
  await shot(page, "keymaker-4-offline.png");

  // Change password: a wrong current one changes nothing; then the new one opens the same key, the old one no longer does
  const lockedPath = join(folder, "nerdy-private-key.locked.json");
  const before = readFileSync(lockedPath, "utf8");
  await page.click("#pwBtn");
  await page.waitForSelector("#pwModal:not([hidden])");
  t.ok(await page.$eval("#pwSave", (e) => e.disabled), "Change password: the button waits for both passwords");
  await page.fill("#pwOld", "not the password");
  await page.fill("#pwNew1", "a brand new password 7");
  await page.fill("#pwNew2", "a brand new password 7");
  await page.click("#pwSave");
  await page.waitForFunction(() => document.querySelector("#pwError").textContent.includes("wrong"), null, { timeout: 30000 });
  t.ok(readFileSync(lockedPath, "utf8") === before, "a wrong current password changes nothing");
  await page.fill("#pwOld", "throwaway password 99");
  await page.fill("#pwNew2", "a brand new password 8");
  t.ok((await page.textContent("#pwHint")).includes("not the same"), "two different new passwords are refused");
  await page.fill("#pwNew2", "a brand new password 7");
  await shot(page, "keymaker-5-password.png");
  await page.click("#pwSave");
  await page.waitForSelector("#pwModal", { state: "hidden", timeout: 60000 });
  const after = readFileSync(lockedPath, "utf8");
  t.ok(after !== before && JSON.parse(after).publicKey === JSON.parse(before).publicKey, "the key file is locked again, with the same key inside");
  t.ok(await page.isVisible("#app"), "the window stays unlocked");
  t.ok(!readdirSync(folder).some((f) => f.endsWith(".new")), "no half-written file is left");
  await page.click("#lockBtn");
  await page.waitForSelector("#gateLocked:not([hidden])");
  await page.fill("#pw", "throwaway password 99");
  await page.press("#pw", "Enter");
  await page.waitForFunction(() => document.querySelector("#unlockError").textContent.includes("Wrong"), null, { timeout: 30000 });
  t.ok(true, "the old password no longer opens it");
  await page.fill("#pw", "a brand new password 7");
  await page.press("#pw", "Enter");
  await page.waitForSelector("#app:not([hidden])", { timeout: 60000 });
  await page.click("#newOne");
  await page.fill("#name", "After the change");
  await page.click("#makeBtn");
  await page.waitForSelector("#result:not([hidden])");
  t.ok((await page.textContent("#resKey")).startsWith("NERDY-"), "the new password opens it and keys are made");

  // lock + wrong password
  await page.click("#lockBtn");
  await page.waitForSelector("#gateLocked:not([hidden])");
  await page.fill("#pw", "not the password");
  await page.press("#pw", "Enter");
  await page.waitForFunction(() => document.querySelector("#gateLocked .error")?.textContent.trim().length > 0, null, { timeout: 30000 });
  t.ok(!(await page.isVisible("#app")), "Lock, then a wrong password: stays locked");
  t.ok(errors.length === 0, "no page errors, no request outside this computer " + errors.join("; "));
} catch (e) {
  t.ok(false, "stopped: " + e.message);
} finally {
  await b.close();
  stop(km.child);
  server.close();
  try {
    rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
  } catch {}
}
t.done();
