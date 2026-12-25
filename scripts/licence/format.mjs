// The Nerdy licence formats. The app checks them in src-tauri/src/licence.rs and the activation server in
// licence-server/src/worker.js: all three must read exactly this.
//
// KEY (made offline by the seller's key maker, sent to the teacher)
// key text  = "NERDY-" + base64url( payload ‖ signature )   (no padding; spaces and line breaks are ignored when read)
// payload   = [0]       version, 2
//             [1..9]    the key's id: 8 random bytes (a renewal keeps the id, so the computer it is tied to carries over)
//             [9..11]   the day the key was made   (u16, big endian, days since 2026-01-01 UTC)
//             [11..13]  the last day it works      (same; the app adds 14 days of grace after it)
//             [13]      n, the length of the name in bytes (at most 60)
//             [14..]    the teacher's name, UTF-8
// signature = Ed25519 of the payload by the seller's private key (kept outside the repos, ../licences/)
//
// PROOF (made by the activation server when a key is activated or checked again on a computer)
// proof text = base64url( payload ‖ signature )
// payload    = [0]       version, 3
//              [1..9]    the key's id
//              [9..19]   the computer: the first 10 bytes of SHA-256("nerdy-machine-v2:" + id, lower case), where id is
//                        the Windows MachineGuid + "|fw:" + the firmware's system UUID (SMBIOS type 1, 32 hex digits), or
//                        the MachineGuid alone when the firmware has none (licence.rs this_machine). The server only sees
//                        the code.
//              [19..21]  the day the server checked it (the app works offline up to OFFLINE_DAYS after it)
// signature  = Ed25519 of the payload by the server's own key (its public half is in licence.rs)
//
// The computer code the app shows: those 10 bytes in Crockford base32, "XXXX-XXXX-XXXX-XXXX". (It was 5 bytes before the
// launch: short enough to search for a Windows MachineGuid that gives another computer the same code.)
//
// REFUSAL (made by the activation server when a re-check finds the key freed, moved to another computer, or blocked)
// refusal text = base64url( payload ‖ signature )
// payload      = [0]       version, 4
//                [1..9]    the key's id
//                [9..19]   the computer
//                [19]      why: 1 freed, 2 moved, 3 blocked
//                [20..36]  the nonce the app sent with that check (16 random bytes): an old refusal cannot be sent again
// signature    = Ed25519 of the payload by the server's own key. The app removes its licence only on a refusal that fits
//                its key, this computer and the nonce it has just sent: anyone else answering (a fake server, a network in
//                the middle) cannot take a licence away.
//
// ADMIN REQUEST (the key maker asks the server about keys): JSON {action, ts, ...}, sent with the Ed25519 signature of
// "nerdy-admin-v1:" + that JSON by the seller's private key; the server refuses it 5 minutes after ts.

export const PREFIX = "NERDY-";
export const VERSION = 2;
// (a proof and a refusal are signed by the same key: their versions never share a number)
export const PROOF_VERSION = 3;
export const REFUSAL_VERSION = 4;
/** the bytes of a computer's code */
export const MACHINE_BYTES = 10;
/** a refusal's reason; its code is the place in this list + 1 */
export const REASONS = ["freed", "moved", "blocked"];
export const EPOCH_DAY = 20454; // 2026-01-01 as days since 1970-01-01 (UTC)
export const MAX_NAME = 60;
export const GRACE_DAYS = 14;
export const OFFLINE_DAYS = 30;
export const ADMIN_CONTEXT = "nerdy-admin-v1:";
const B32 = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

/** 10 bytes -> "XXXX-XXXX-XXXX-XXXX" */
export function encodeMachine(bytes) {
  let n = 0n;
  for (const b of bytes) n = (n << 8n) | BigInt(b);
  let s = "";
  for (let i = 15; i >= 0; i--) s += B32[Number((n >> BigInt(i * 5)) & 31n)];
  return s.match(/.{4}/g).join("-");
}

/** "k7q2-9xmd-..." (any case, dashes and spaces ignored, O read as 0, I and L as 1) -> 10 bytes */
export function decodeMachine(text) {
  const s = String(text).toUpperCase().replace(/[\s-]/g, "").replace(/O/g, "0").replace(/[IL]/g, "1");
  if (s.length !== 16) throw new Error(`a computer code has 16 characters, "${text}" has ${s.length}`);
  let n = 0n;
  for (const c of s) {
    const v = B32.indexOf(c);
    if (v < 0) throw new Error(`"${c}" cannot be in a computer code`);
    n = (n << 5n) | BigInt(v);
  }
  const out = new Uint8Array(MACHINE_BYTES);
  for (let i = MACHINE_BYTES - 1; i >= 0; i--) {
    out[i] = Number(n & 255n);
    n >>= 8n;
  }
  return out;
}

/** a date (or "YYYY-MM-DD") -> licence day number */
export function dayOf(date) {
  const d = typeof date === "string" ? new Date(`${date}T00:00:00Z`) : date;
  if (Number.isNaN(d.getTime())) throw new Error(`not a date: ${date}`);
  return Math.floor(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) / 86400000) - EPOCH_DAY;
}

/** licence day number -> "YYYY-MM-DD" */
export function dateOf(day) {
  return new Date((day + EPOCH_DAY) * 86400000).toISOString().slice(0, 10);
}

/** the key's payload bytes; `id` is 8 bytes */
export function makePayload({ id, issued, expires, name }) {
  const nameBytes = Buffer.from(String(name).normalize("NFC"), "utf8");
  if (nameBytes.length === 0) throw new Error("the teacher's name is empty");
  if (nameBytes.length > MAX_NAME) throw new Error(`the name is ${nameBytes.length} bytes long, at most ${MAX_NAME}`);
  if (!id || id.length !== 8) throw new Error("a key id has 8 bytes");
  for (const d of [issued, expires]) if (!Number.isInteger(d) || d < 0 || d > 65535) throw new Error(`day out of range: ${d}`);
  if (expires < issued) throw new Error("the key would end before it starts");
  const p = Buffer.alloc(14 + nameBytes.length);
  p[0] = VERSION;
  Buffer.from(id).copy(p, 1, 0, 8);
  p.writeUInt16BE(issued, 9);
  p.writeUInt16BE(expires, 11);
  p[13] = nameBytes.length;
  nameBytes.copy(p, 14);
  return p;
}

export function parsePayload(p) {
  if (p.length < 15 || p[0] !== VERSION || p.length !== 14 + p[13]) throw new Error("not a Nerdy licence");
  return {
    id: Buffer.from(p.subarray(1, 9)).toString("hex"),
    issued: p.readUInt16BE(9),
    expires: p.readUInt16BE(11),
    name: p.subarray(14).toString("utf8"),
  };
}

export function keyText(payload, signature) {
  return PREFIX + Buffer.concat([payload, signature]).toString("base64url");
}

/** key text -> { payload, signature } */
export function readKey(text) {
  const s = String(text).replace(/\s+/g, "");
  if (!s.toUpperCase().startsWith(PREFIX)) throw new Error(`a key starts with ${PREFIX}`);
  const bytes = Buffer.from(s.slice(PREFIX.length), "base64url");
  if (bytes.length < 15 + 64) throw new Error("the key is too short");
  return { payload: bytes.subarray(0, bytes.length - 64), signature: bytes.subarray(bytes.length - 64) };
}

/** the proof's payload bytes */
export function makeProof({ id, machine, checked }) {
  const p = Buffer.alloc(21);
  p[0] = PROOF_VERSION;
  Buffer.from(id, "hex").copy(p, 1, 0, 8);
  Buffer.from(machine).copy(p, 9, 0, MACHINE_BYTES);
  p.writeUInt16BE(checked, 19);
  return p;
}

/** the refusal's payload bytes; `nonce` is 16 bytes */
export function makeRefusal({ id, machine, reason, nonce }) {
  const code = REASONS.indexOf(reason) + 1;
  if (!code) throw new Error(`not a reason: ${reason}`);
  const p = Buffer.alloc(36);
  p[0] = REFUSAL_VERSION;
  Buffer.from(id, "hex").copy(p, 1, 0, 8);
  Buffer.from(machine).copy(p, 9, 0, MACHINE_BYTES);
  p[19] = code;
  Buffer.from(nonce).copy(p, 20, 0, 16);
  return p;
}

/** "2026-12-22" + 12 months -> "2027-12-22" (a 29 February becomes 1 March) */
export function addMonths(day, months) {
  const d = new Date((day + EPOCH_DAY) * 86400000);
  const target = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + months, d.getUTCDate()));
  return dayOf(target);
}
