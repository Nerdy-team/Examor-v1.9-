// Making keys: the private key (locked with the seller's password), signing, and the list of keys sold. Used by the key
// maker (keymaker.mjs, the window) and by issue.mjs (the terminal), so both make keys the same way.
//
// The private key is kept ENCRYPTED in ../licences/nerdy-private-key.locked.json: scrypt (N = 2^17, r = 8, p = 1) turns
// the password into an AES-256-GCM key that encrypts the key's PKCS#8 bytes. A copy of the file is useless without the
// password. (Before a password is set, the key is the plain nerdy-private-key.pem made by keygen.mjs; setting the password
// replaces it by the locked file.) Changing the password writes a new locked file for the same key: copies of the old
// file (a teammate's) still open with the old password.
import { createCipheriv, createDecipheriv, createPrivateKey, createPublicKey, randomBytes, scryptSync, sign, verify } from "node:crypto";
import { appendFileSync, existsSync, readFileSync, renameSync, rmSync, unlinkSync, writeFileSync } from "node:fs";
import { hostname } from "node:os";
import { ADMIN_CONTEXT, addMonths, dateOf, dayOf, keyText, makePayload, parsePayload, readKey } from "./format.mjs";
import { LOCKED_KEY, PRIVATE_KEY, SALES, checkOutsideRepo } from "./folder.mjs";

const SCRYPT = { N: 1 << 17, r: 8, p: 1, maxmem: 256 * 1024 * 1024 };
export const MIN_PASSWORD = 10;

/** "locked" (password needed), "plain" (no password yet), or "missing" */
export function keyFileState() {
  checkOutsideRepo();
  if (existsSync(LOCKED_KEY)) return "locked";
  if (existsSync(PRIVATE_KEY)) return "plain";
  return "missing";
}

const rawPublic = (privateKey) => createPublicKey(privateKey).export({ format: "der", type: "spki" }).subarray(-32).toString("hex");

/** the private key; throws "wrong password" for a bad password */
export function unlockKey(password) {
  const state = keyFileState();
  if (state === "missing") throw new Error(`no private key in ${LOCKED_KEY}`);
  if (state === "plain") return createPrivateKey(readFileSync(PRIVATE_KEY));
  return openLocked(JSON.parse(readFileSync(LOCKED_KEY, "utf8")), password);
}

/** the key in a locked file's contents; throws "wrong password" */
function openLocked(f, password) {
  const kdf = scryptSync(String(password ?? "").normalize("NFC"), Buffer.from(f.salt, "base64"), 32, { N: f.N, r: f.r, p: f.p, maxmem: SCRYPT.maxmem });
  const d = createDecipheriv("aes-256-gcm", kdf, Buffer.from(f.iv, "base64"));
  d.setAuthTag(Buffer.from(f.tag, "base64"));
  let der;
  try {
    der = Buffer.concat([d.update(Buffer.from(f.data, "base64")), d.final()]);
  } catch {
    throw new Error("wrong password");
  }
  const key = createPrivateKey({ key: der, format: "der", type: "pkcs8" });
  if (rawPublic(key) !== f.publicKey) throw new Error("the locked key file does not match its public key");
  return key;
}

/** Locks the plain key with a password: writes the locked file, checks it opens to the same key, then deletes the plain one. */
export function setPassword(password) {
  if (keyFileState() !== "plain") throw new Error("there is no unlocked key file to protect");
  const pw = newPassword(password);
  const key = createPrivateKey(readFileSync(PRIVATE_KEY));
  const tmp = LOCKED_KEY + ".new";
  writeFileSync(tmp, JSON.stringify(lockedFile(key, pw), null, 2), { flag: "wx" });
  renameSync(tmp, LOCKED_KEY);
  // it must open with the password, to the very same key, before the plain file goes
  const back = unlockKey(pw);
  if (rawPublic(back) !== rawPublic(key)) throw new Error("the locked file does not give back the same key");
  unlinkSync(PRIVATE_KEY);
  return back;
}

/**
 * Locks the key with a new password: the old password must open the current locked file; the new file is written next
 * to it and must open with the new password to the same key before it replaces the old one (nothing changes otherwise).
 */
export function changePassword(oldPassword, password) {
  if (keyFileState() !== "locked") throw new Error("the key has no password to change yet");
  const key = unlockKey(oldPassword);
  const pw = newPassword(password);
  if (pw === String(oldPassword ?? "").normalize("NFC")) throw new Error("the new password is the same as the old one");
  const tmp = LOCKED_KEY + ".new";
  rmSync(tmp, { force: true });
  writeFileSync(tmp, JSON.stringify(lockedFile(key, pw), null, 2), { flag: "wx" });
  let back;
  try {
    back = openLocked(JSON.parse(readFileSync(tmp, "utf8")), pw);
    if (rawPublic(back) !== rawPublic(key)) throw new Error("the new locked file does not give back the same key");
  } catch (e) {
    rmSync(tmp, { force: true });
    throw e;
  }
  renameSync(tmp, LOCKED_KEY);
  return back;
}

function newPassword(password) {
  const pw = String(password ?? "").normalize("NFC");
  if (pw.length < MIN_PASSWORD) throw new Error(`the password needs at least ${MIN_PASSWORD} characters`);
  return pw;
}

/** a locked file's contents: the key encrypted with the password */
function lockedFile(key, pw) {
  const salt = randomBytes(16);
  const iv = randomBytes(12);
  const kdf = scryptSync(pw, salt, 32, SCRYPT);
  const c = createCipheriv("aes-256-gcm", kdf, iv);
  const data = Buffer.concat([c.update(key.export({ format: "der", type: "pkcs8" })), c.final()]);
  const file = {
    note: "Nerdy private signing key, locked with the seller's password (scripts/licence/signer.mjs). Back this file up.",
    v: 1,
    kdf: "scrypt",
    N: SCRYPT.N,
    r: SCRYPT.r,
    p: SCRYPT.p,
    salt: salt.toString("base64"),
    iv: iv.toString("base64"),
    tag: c.getAuthTag().toString("base64"),
    data: data.toString("base64"),
    publicKey: rawPublic(key),
  };
  return file;
}

/** what the seller keeps about each teacher (only in keys-issued.csv, never in the key), to find them again */
export const INFO = ["phone", "contact", "wilaya", "school", "subject", "level", "payment", "amount", "receipt", "note"];
// by: the computer that made the key; edited: the last change of the info (or of `deleted`); synced: the edit the team's
// shared list (the activation server) already has ("" = still to send); deleted: "" = in the list, the time it went to the
// bin, or "forever" (kept here only until the team's list has it, then dropped); test: "1" = a test key (the Test keys
// list: a key that works like any other, made to try Nerdy, not sold), "" = a teacher's key
const COLUMNS = ["made", "name", "id", "from", "until", ...INFO, "key", "by", "edited", "synced", "deleted", "test"];

/** one line of text, at most 300 characters */
const clean = (v) => String(v ?? "").replace(/[\r\n\t]+/g, " ").trim().slice(0, 300);
const pickInfo = (o) => Object.fromEntries(INFO.map((k) => [k, clean(o?.[k])]));

/** the list as the file holds it, oldest first, each line an object (columns by name) */
function readRows() {
  if (!existsSync(SALES)) return { head: COLUMNS, rows: [] };
  const all = parseCsv(readFileSync(SALES, "utf8").replace(/^﻿/, ""));
  const [head = COLUMNS, ...body] = all;
  return { head, rows: body.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ""]))) };
}

/** writes the whole list (a new file, then swapped in: a failure never leaves half a list) */
function writeRows(rows) {
  const csv = (s) => `"${String(s ?? "").replace(/"/g, '""')}"`;
  const text = "﻿" + [COLUMNS.join(","), ...rows.map((r) => COLUMNS.map((c) => csv(r[c])).join(","))].join("\n") + "\n";
  const tmp = SALES + ".new";
  try {
    writeFileSync(tmp, text);
    renameSync(tmp, SALES);
  } catch (e) {
    if (existsSync(tmp)) unlinkSync(tmp);
    if (e.code === "EBUSY" || e.code === "EPERM") throw new Error("keys-issued.csv is open in another program (Excel?): close it and try again");
    throw e;
  }
}

/**
 * Makes and checks a key. `from` / `until` "YYYY-MM-DD" (from defaults to today, until to from + `months`, default 12);
 * `id` (16 hex digits) only for a renewal, which keeps the key's id so the computer it is tied to carries over; the INFO
 * fields are kept in the list; `test` true = a test key (kept in the list, marked as a test key); `record` false = written
 * nowhere (the automated tests' keys).
 */
export function issueKey(privateKey, { id, name, from, months = 12, until, record = true, test = false, ...rest }) {
  if (id !== undefined && id !== "" && !/^[0-9a-f]{16}$/i.test(String(id))) throw new Error("a key id has 16 hex digits");
  const keyId = id ? Buffer.from(String(id), "hex") : randomBytes(8);
  const issued = from ? dayOf(from) : dayOf(new Date());
  const expires = until ? dayOf(until) : addMonths(issued, Number(months));
  const payload = makePayload({ id: keyId, issued, expires, name: clean(name) });
  const key = keyText(payload, sign(null, payload, privateKey));
  // read back the way the app will, before it is sent
  const back = readKey(key);
  if (!verify(null, back.payload, createPublicKey(privateKey), back.signature)) throw new Error("the new key does not verify");
  const info = parsePayload(back.payload);
  const made = new Date().toISOString();
  const row = { made, name: info.name, id: info.id, from: dateOf(info.issued), until: dateOf(info.expires), ...pickInfo(rest), key, by: clean(hostname()).slice(0, 60), edited: made, synced: "", deleted: "", test: test ? "1" : "" };
  if (record) {
    const { head, rows } = readRows();
    if (head.join() === COLUMNS.join()) {
      const csv = (s) => `"${String(s ?? "").replace(/"/g, '""')}"`;
      if (!existsSync(SALES)) writeRows([row]);
      else appendFileSync(SALES, COLUMNS.map((c) => csv(row[c])).join(",") + "\n");
    } else writeRows([...rows, row]); // a list from an older version: rewritten with today's columns
  }
  return { ...row, recorded: record };
}

/** changes what is kept about a teacher (not the key, nor the name written in it): the line made at `made` with this `key` */
export function updateInfo({ key, made, ...rest }) {
  const { rows } = readRows();
  const row = rows.find((r) => r.key === key && r.made === made);
  if (!row) throw new Error("this key is no longer in the list");
  Object.assign(row, pickInfo(rest), { edited: new Date().toISOString() });
  writeRows(rows);
  return row;
}

// ---- the bin ----
// Deleting a key puts its lines in the bin (deleted = the time; a renewed key's older lines go with it: one key, one
// teacher). When every line of a key is deleted the activation server refuses that key, as if blocked, until it is
// restored. "Delete forever" keeps nothing about the teacher, and the key stays refused. All of it is shared with the team
// like any change of info.

const FORGET = { name: "", from: "", until: "", key: "", ...Object.fromEntries(INFO.map((k) => [k, ""])) };

/** sets `deleted` on every line of the key whose line is given ({key, made}) that `which` picks; -> how many */
function setDeleted({ key, made }, which, deleted) {
  const { rows } = readRows();
  const row = rows.find((r) => r.key === key && r.made === made);
  if (!row) throw new Error("this key is no longer in the list");
  const at = new Date().toISOString();
  const lines = rows.filter((r) => r.id === row.id && r.deleted !== "forever" && which(r));
  for (const r of lines) Object.assign(r, { deleted: deleted === "now" ? at : deleted, edited: at }, deleted === "forever" ? FORGET : {});
  if (lines.length) writeRows(rows);
  return lines.length;
}
/** moves the key (all its lines) to the Test keys list (`on` true) or to the Teachers list; -> how many lines */
export function setTest({ key, made }, on) {
  const { rows } = readRows();
  const row = rows.find((r) => r.key === key && r.made === made);
  if (!row) throw new Error("this key is no longer in the list");
  const at = new Date().toISOString();
  const lines = rows.filter((r) => r.id === row.id && r.deleted !== "forever" && (r.test === "1") !== !!on);
  for (const r of lines) Object.assign(r, { test: on ? "1" : "", edited: at });
  if (lines.length) writeRows(rows);
  return lines.length;
}

/** puts the key (all its lines) in the bin */
export const deleteLine = (line) => setDeleted(line, (r) => !r.deleted, "now");
/** takes the key back out of the bin */
export const restoreLine = (line) => setDeleted(line, (r) => !!r.deleted, "");
/** removes a key in the bin for good (nothing about the teacher is kept; the key stays refused) */
export const forgetLine = (line) => setDeleted(line, (r) => !!r.deleted, "forever");
/** deletes forever every key in the bin; -> how many lines */
export function emptyBin() {
  const { rows } = readRows();
  const at = new Date().toISOString();
  const lines = rows.filter((r) => r.deleted && r.deleted !== "forever");
  for (const r of lines) Object.assign(r, { deleted: "forever", edited: at }, FORGET);
  if (lines.length) writeRows(rows);
  return lines.length;
}

// ---- the team's shared list ----
// Every key maker keeps the whole list in its keys-issued.csv (so it works offline) and sends the lines the server does
// not have yet (new keys, changed info) when it is online; the server keeps the latest edit of each line and gives back
// every line, which are merged in here.

const lineOf = (r) => `${r.made}|${r.id}`;
const editedOf = (r) => r.edited || r.made;

// the test mark travels in the line's info: the server keeps every short info field as it is
const infoOut = (r) => ({ ...pickInfo(r), test: r.test === "1" ? "1" : "" });
const testOf = (s) => (s.info?.test === "1" ? "1" : "");

/** the lines to send to the shared list (made or changed here since the last sync) */
export function salesToSend() {
  return readRows()
    .rows.filter((r) => r.id && r.made && r.synced !== editedOf(r))
    .map((r) => ({ made: r.made, id: r.id, name: r.name, from: r.from, until: r.until, key: r.key, by: r.by ?? "", edited: editedOf(r), deleted: r.deleted ?? "", info: infoOut(r) }));
}

/**
 * Merges the shared list into keys-issued.csv: new lines are added, a newer edit replaces the info (and the bin state,
 * and the test mark) here. A line deleted forever in the team's list is dropped here (forever is final, whatever this computer had).
 */
export function mergeShared(shared) {
  const { rows } = readRows();
  const here = new Map(rows.map((r) => [lineOf(r), r]));
  let changed = false;
  const deletedOf = (s) => (s.deleted === "forever" ? "forever" : clean(s.deleted));
  for (const s of shared) {
    if (!s?.made || !/^[0-9a-f]{16}$/.test(s.id ?? "")) continue;
    const local = here.get(lineOf(s));
    if (s.deleted === "forever") {
      if (local) {
        here.delete(lineOf(s));
        changed = true;
      }
    } else if (!local) {
      here.set(lineOf(s), { made: s.made, name: clean(s.name), id: s.id, from: clean(s.from), until: clean(s.until), ...pickInfo(s.info), key: clean(s.key), by: clean(s.by), edited: s.edited, synced: s.edited, deleted: deletedOf(s), test: testOf(s) });
      changed = true;
    } else if (s.edited > editedOf(local)) {
      Object.assign(local, pickInfo(s.info), { edited: s.edited, synced: s.edited, deleted: deletedOf(s), test: testOf(s) });
      changed = true;
    } else if (s.edited === editedOf(local) && local.synced !== s.edited) {
      local.synced = s.edited;
      changed = true;
    }
  }
  if (changed) writeRows([...here.values()].sort((a, b) => (a.made < b.made ? -1 : a.made > b.made ? 1 : 0)));
  return salesToSend().length;
}

/** the public key, read without the password (from the locked file, or from the plain key) */
export function publicKey() {
  const state = keyFileState();
  if (state === "plain") return createPublicKey(createPrivateKey(readFileSync(PRIVATE_KEY)));
  if (state === "missing") throw new Error("no private key");
  const raw = Buffer.from(JSON.parse(readFileSync(LOCKED_KEY, "utf8")).publicKey, "hex");
  return createPublicKey({ key: Buffer.concat([Buffer.from("302a300506032b6570032100", "hex"), raw]), format: "der", type: "spki" });
}

/** what a key says, and whether this seller signed it (a key a teacher sends back) */
export function inspectKey(text) {
  const k = readKey(text);
  const info = parsePayload(k.payload);
  return { name: info.name, id: info.id, from: dateOf(info.issued), until: dateOf(info.expires), genuine: verify(null, k.payload, publicKey(), k.signature) };
}

/** a request to the activation server, signed with the private key: { req, sig } (the server checks it with the public key) */
export function adminRequest(privateKey, body) {
  // (n: two requests made in the same millisecond still differ, the server takes each signed request once)
  const req = JSON.stringify({ ...body, ts: Date.now(), n: randomBytes(8).toString("hex") });
  return { req, sig: sign(null, Buffer.from(ADMIN_CONTEXT + req, "utf8"), privateKey).toString("base64url") };
}

/** the list of keys sold, newest first, each with every column (an older list's missing columns are empty); lines in
 *  the bin have `deleted` set; lines deleted forever (waiting to reach the team's list) are left out */
export function readSales() {
  return readRows()
    .rows.filter((r) => r.deleted !== "forever")
    .map((r) => Object.fromEntries(COLUMNS.map((c) => [c, r[c] ?? ""])))
    .reverse();
}

/** CSV text -> rows of cells (quotes, doubled quotes, commas and line breaks inside quotes) */
function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      cell = "";
      if (row.some((c) => c !== "")) rows.push(row);
      row = [];
    } else cell += ch;
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}