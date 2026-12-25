// Nerdy activation server (a Cloudflare Worker with a D1 database). It ties each licence key to the first computer that
// activates it, refuses it on any other computer, and gives the app a signed proof that the app keeps and trusts offline for
// 30 days. The seller's key maker asks it which keys are activated, and frees or blocks a key.
//
// The formats are written once in scripts/licence/format.mjs (the key, the proof, the admin request); the app reads them in
// src-tauri/src/licence.rs.
//
// Settings (wrangler.toml / secrets):
//   MASTER_PUBLIC  the seller's public key (64 hex digits): checks the keys and the key maker's requests
//   PROOF_KEY      secret: this server's own Ed25519 private key (PKCS#8, base64) that signs the proofs; the app holds its
//                  public half. Set with `npx wrangler secret put PROOF_KEY`.
//   DB             the D1 database (schema.sql; columns added after the first version are added by ensureSchema)
//   LIVE           the Durable Object class Live (wrangler.toml): the open apps' live links, one object per key
//   LIMIT          a rate limit (wrangler.toml [[ratelimits]]): requests per address and minute, "busy" (429) past it.
//                  RATE_LIMIT_OFF = "1" turns it off (the local test servers send many requests at once)
//
// POST /v1/activate  {key, machine, check?, nonce?}   from the app. check: a re-check, which never ties a key to a new
//   computer that is not its own (a key this server has no line for, e.g. after its database was lost, is taken by the
//   computer that checks it, as an activation would).
//   -> {ok: true, proof, checked} | {ok: false, error, refusal?}
//      errors: bad-request, format, signature, expired, blocked, other-machine (activate), freed / moved (check)
//      refusal: on a check refused as freed, moved or blocked, when the app sent a nonce (32 hex digits): the reason signed
//      by this server's key with that nonce (format.mjs). The app removes its licence only on such a signed refusal.
// POST /v1/admin     {req, sig}               from the key maker; req is JSON {action, ts, ...} signed (see format.mjs);
//   each signed request is taken once: the same one sent again is refused ("replayed")
//   actions: status {ids}, free {id}, block {id, blocked}, history {id},
//            sales-sync {put: [lines]} -> {rows}: the team's shared list of keys made (every key maker sends its new lines).
//            A line has `deleted`: "" (in the list), the time it went to the bin, or "forever" (gone: only its made + id
//            stay, so every key maker drops it too). A key whose every line is deleted is refused like a blocked one
//            (keys.deleted), until a line is restored; "forever" keeps it refused.
// GET /v1/live?id=<key id>  (WebSocket) from the app while it is open: a doorbell. The server sends "check" when that key
//   is blocked, deleted or freed; the app then makes its usual signed check (so the link itself proves nothing and needs no
//   secret). It sends "update" when a version is released or stopped: the app then asks /v1/update. "ping" is answered
//   "pong" without waking the object.
//
// Updates (the installers built by GitHub, kept in the KV namespace UPDATES; the team releases them from the key maker).
// KV is on the free plan (no card): 1 GB, a value at most 25 MiB, so an installer is kept in pieces of 20 MiB
// (<releases.file>/0, /1, ...; releases.parts) and sent back joined. Only the installers that can still be given are kept
// (pruneFiles: the 3 newest out to everyone, and the versions newer than those): a removed one has file = "".
// (The server never hashes an installer: the free plan gives a request about 10 ms of CPU. The build sends its sha256,
// and the app checks the update signature itself.)
// GET /v1/update?version=<the app's version>   from the app's updater (src-tauri/src/update.rs), with the headers
//   x-nerdy-key (its licence key) and x-nerdy-machine (this computer's code). Only an active licence (or one in its grace
//   days) on its own computer gets an answer: 204 = nothing to install, 403 = not licensed, else the Tauri updater's
//   JSON {version, url, signature, notes, pub_date} + {required, kind: "up" | "back", texts: {ar, fr, en}}.
//   The test keys (their line in the shared list is marked test) see the versions released to the test keys as well.
// GET /v1/update/file/<version>  the installer, to the same licensed copies (same headers).
// PUT /v1/build/<version>  from the GitHub build: the installer as the body; Authorization: Bearer <BUILD_TOKEN>,
//   x-update-signature (the .sig text), x-sha256, x-commit. Kept as "ready": nobody gets it until a team member releases it.
// Admin actions for updates: updates {} -> {releases, events, builds, next, nextBig, github}; update-build {bigger, by}
//   (asks GitHub to build the next version from main: .github/workflows/build-update.yml); update-release {version,
//   to: "test" | "all", notes, required, by}; update-tested {version, ok, by}; update-stop {version, by}.
//
// The key maker's files, for the co-workers' computers (scripts/licence/teamfiles.mjs; kept in KV as keymaker/bundle):
// PUT /v1/keymaker  from GitHub each time main changes (.github/workflows/keymaker-files.yml): {files: {path: base64}};
//   Authorization: Bearer <BUILD_TOKEN>, x-commit, x-built-by. Only the key maker's paths are taken (TEAM_PATH).
// GET /v1/keymaker?have=<id>  from a co-worker's setup or desktop icon, with the header x-nerdy-team: the fingerprint of
//   its locked key file. A fingerprint the team's key maker told this server (admin action team-file {file}, sent once
//   unlocked) gets the files: 204 = already has them (have), else {id, commit, at, by, files: {path: {data, sha256}}};
//   403 = unknown key file, 404 = none sent yet.
// (BUILD_TOKEN: a secret, `npx wrangler secret put BUILD_TOKEN`, the same text as the GitHub build's secret.
//  GITHUB_TOKEN: a secret, a GitHub token that may start the build (Actions: read and write on the repository only);
//  GITHUB_REPO: "owner/name" in wrangler.toml; GITHUB_API: another GitHub address, for the tests.)

const EPOCH_DAY = 20454; // 2026-01-01
const GRACE_DAYS = 14;
const KEY_VERSION = 2;
const PROOF_VERSION = 3;
const REFUSAL_VERSION = 4;
const MACHINE_BYTES = 10;
const REASONS = { freed: 1, moved: 2, blocked: 3 };
const PREFIX = "NERDY-";
const ADMIN_CONTEXT = "nerdy-admin-v1:";
const ADMIN_WINDOW_MS = 5 * 60 * 1000;
const B32 = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "POST, OPTIONS",
  "access-control-allow-headers": "content-type",
  "access-control-max-age": "86400",
};

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store", ...CORS } });

const today = () => Math.floor(Date.now() / 86400000) - EPOCH_DAY;
const now = () => new Date().toISOString();

function fromB64url(s) {
  const b64 = s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4);
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
/** standard base64 (with +, / and = padding) -> bytes; throws on anything else */
function fromB64(s) {
  if (s.length % 4 || !/^[A-Za-z0-9+/]*={0,2}$/.test(s)) throw new Error("not base64");
  return fromB64url(s);
}

function toB64url(bytes) {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
const hex = (bytes) => [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
const fromHex = (h) => new Uint8Array(h.match(/../g).map((x) => parseInt(x, 16)));

function encodeMachine(bytes) {
  let n = 0n;
  for (const b of bytes) n = (n << 8n) | BigInt(b);
  let s = "";
  for (let i = 15; i >= 0; i--) s += B32[Number((n >> BigInt(i * 5)) & 31n)];
  return s.match(/.{4}/g).join("-");
}
function decodeMachine(text) {
  if (typeof text !== "string") return null;
  const s = text.toUpperCase().replace(/[\s-]/g, "").replace(/O/g, "0").replace(/[IL]/g, "1");
  if (s.length !== 16) return null;
  let n = 0n;
  for (const c of s) {
    const v = B32.indexOf(c);
    if (v < 0) return null;
    n = (n << 5n) | BigInt(v);
  }
  const out = new Uint8Array(MACHINE_BYTES);
  for (let i = MACHINE_BYTES - 1; i >= 0; i--) {
    out[i] = Number(n & 255n);
    n >>= 8n;
  }
  return out;
}

let cached = null;
async function keys(env) {
  if (cached) return cached;
  const master = await crypto.subtle.importKey("raw", fromHex(env.MASTER_PUBLIC), { name: "Ed25519" }, false, ["verify"]);
  const proof = await crypto.subtle.importKey("pkcs8", fromB64url(env.PROOF_KEY.replace(/\s+/g, "").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")), { name: "Ed25519" }, false, ["sign"]);
  cached = { master, proof };
  return cached;
}

/** key text -> {id, issued, expires, name} | {error} */
async function readKey(text, master) {
  const s = String(text ?? "").replace(/\s+/g, "");
  if (!s.toUpperCase().startsWith(PREFIX)) return { error: "format" };
  let bytes;
  try {
    bytes = fromB64url(s.slice(PREFIX.length));
  } catch {
    return { error: "format" };
  }
  if (bytes.length < 15 + 64) return { error: "format" };
  const payload = bytes.subarray(0, bytes.length - 64);
  const sig = bytes.subarray(bytes.length - 64);
  if (payload[0] !== KEY_VERSION || payload.length !== 14 + payload[13]) return { error: "format" };
  if (!(await crypto.subtle.verify({ name: "Ed25519" }, master, sig, payload))) return { error: "signature" };
  const dv = new DataView(payload.buffer, payload.byteOffset, payload.byteLength);
  let name = "";
  try {
    name = new TextDecoder("utf-8", { fatal: true }).decode(payload.subarray(14));
  } catch {
    return { error: "format" };
  }
  return { id: hex(payload.subarray(1, 9)), issued: dv.getUint16(9), expires: dv.getUint16(11), name };
}

async function makeProof(id, machine, checked, proofKey) {
  const p = new Uint8Array(21);
  p[0] = PROOF_VERSION;
  p.set(fromHex(id), 1);
  p.set(machine, 9);
  new DataView(p.buffer).setUint16(19, checked);
  const sig = new Uint8Array(await crypto.subtle.sign({ name: "Ed25519" }, proofKey, p));
  const out = new Uint8Array(p.length + sig.length);
  out.set(p);
  out.set(sig, p.length);
  return toB64url(out);
}

/** a check refused, signed with the nonce the app sent (none without a nonce: the app then keeps its licence) */
async function refusal(id, machine, reason, nonce, proofKey) {
  if (!nonce) return undefined;
  const p = new Uint8Array(36);
  p[0] = REFUSAL_VERSION;
  p.set(fromHex(id), 1);
  p.set(machine, 9);
  p[19] = REASONS[reason];
  p.set(nonce, 20);
  const sig = new Uint8Array(await crypto.subtle.sign({ name: "Ed25519" }, proofKey, p));
  const out = new Uint8Array(p.length + sig.length);
  out.set(p);
  out.set(sig, p.length);
  return toB64url(out);
}

const log = (env, id, what, machine = null) => env.DB.prepare("INSERT INTO events (at, id, what, machine) VALUES (?, ?, ?, ?)").bind(now(), id, what, machine).run();

async function activate(body, env) {
  const machine = decodeMachine(body?.machine);
  if (!machine || typeof body?.key !== "string") return json({ ok: false, error: "bad-request" }, 400);
  const { master, proof } = await keys(env);
  const k = await readKey(body.key, master);
  if (k.error) return json({ ok: false, error: k.error });
  const t = today();
  const code = encodeMachine(machine);
  const check = body.check === true;
  const nonce = typeof body.nonce === "string" && /^[0-9a-f]{32}$/.test(body.nonce) ? fromHex(body.nonce) : null;
  const refused = async (error) => json({ ok: false, error, refusal: check ? await refusal(k.id, machine, error, nonce, proof) : undefined });
  if (t > k.expires + GRACE_DAYS) return json({ ok: false, error: "expired" });

  const row = await env.DB.prepare("SELECT machine, blocked, deleted FROM keys WHERE id = ?").bind(k.id).first();
  if (row?.blocked || row?.deleted) {
    await log(env, k.id, check ? "check-blocked" : "refused-blocked", code);
    return refused("blocked");
  }

  if (check && row) {
    // a re-check never ties the key to another computer: it only confirms the one it is tied to
    const r = await env.DB.prepare("UPDATE keys SET last_seen = ?, expires = max(coalesce(expires, 0), ?) WHERE id = ? AND machine = ?").bind(now(), k.expires, k.id, code).run();
    if (!r.meta.changes) {
      const error = row.machine ? "moved" : "freed";
      await log(env, k.id, "check-" + error, code);
      return refused(error);
    }
  } else {
    // ties the key to this computer, only if it is free or already this computer's (one statement: two computers
    // activating the same key at once cannot both win). Also a re-check of a key this server has no line for (its
    // database lost, or a new server): the computer that has it keeps it, instead of every teacher losing their licence.
    const at = now();
    const r = await env.DB.prepare(
      `INSERT INTO keys (id, name, expires, machine, activated_at, last_seen) VALUES (?1, ?2, ?3, ?4, ?5, ?5)
       ON CONFLICT(id) DO UPDATE SET
         name = excluded.name,
         expires = max(coalesce(keys.expires, 0), excluded.expires),
         activated_at = CASE WHEN keys.machine IS NULL THEN excluded.activated_at ELSE keys.activated_at END,
         machine = excluded.machine,
         last_seen = excluded.last_seen
       WHERE keys.machine IS NULL OR keys.machine = excluded.machine`,
    )
      .bind(k.id, k.name, k.expires, code, at)
      .run();
    if (!r.meta.changes) {
      // (a re-check that lost the race for a key with no line yet: another computer has just taken it)
      await log(env, k.id, check ? "check-moved" : "refused-other-machine", code);
      return check ? refused("moved") : json({ ok: false, error: "other-machine" });
    }
    if (row?.machine !== code) await log(env, k.id, check ? "adopted" : "activated", code);
  }
  return json({ ok: true, proof: await makeProof(k.id, machine, t, proof), checked: t });
}

/** the one Live object that holds every open app's link (each tagged with its key id) */
const liveHub = (env) => env.LIVE.get(env.LIVE.idFromName("all"));

/** rings the open apps that hold this key: they check at once (a failure only leaves them to their next check) */
async function ring(env, id) {
  if (!env.LIVE) return;
  try {
    await liveHub(env).fetch("https://live/ring?id=" + id, { method: "POST" });
  } catch (e) {
    console.error("ring", e);
  }
}

/** tells the open apps to ask for an update: those of these key ids, or every one (ids null) */
async function ringUpdate(env, ids = null) {
  if (!env.LIVE) return;
  try {
    await liveHub(env).fetch("https://live/update", { method: "POST", body: JSON.stringify({ ids }) });
  } catch (e) {
    console.error("ring update", e);
  }
}

/** tables and columns added after the first version, added to an existing database once per running copy of the server
 *  (the tables first: a column is added only to a table that is already there) */
let schemaReady = false;
async function ensureSchema(env) {
  if (schemaReady) return;
  // tables added after the first version (the same as in schema.sql)
  await env.DB.batch([
    env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS releases (version TEXT PRIMARY KEY, ord INTEGER NOT NULL, file TEXT NOT NULL, signature TEXT NOT NULL,
       size INTEGER NOT NULL, sha256 TEXT NOT NULL, commit_sha TEXT NOT NULL DEFAULT '', built_at TEXT NOT NULL, stage TEXT NOT NULL DEFAULT 'ready',
       tested INTEGER NOT NULL DEFAULT 0, required INTEGER NOT NULL DEFAULT 0, notes TEXT NOT NULL DEFAULT '{}', parts INTEGER NOT NULL DEFAULT 1)`,
    ),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS release_events (at TEXT NOT NULL, version TEXT NOT NULL, what TEXT NOT NULL, by TEXT NOT NULL DEFAULT '')"),
    env.DB.prepare("CREATE INDEX IF NOT EXISTS release_events_by_version ON release_events (version, at)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS builds (version TEXT PRIMARY KEY, ord INTEGER NOT NULL, by TEXT NOT NULL DEFAULT '', asked_at TEXT NOT NULL)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS team_files (hash TEXT PRIMARY KEY, at TEXT NOT NULL, by TEXT NOT NULL DEFAULT '')"),
  ]);

  // columns added after the first version
  for (const [table, column, type] of [
    ["sales", "deleted", "TEXT NOT NULL DEFAULT ''"],
    ["keys", "deleted", "INTEGER NOT NULL DEFAULT 0"],
    ["releases", "parts", "INTEGER NOT NULL DEFAULT 1"],
  ]) {
    const cols = await env.DB.prepare(`PRAGMA table_info(${table})`).all();
    // (a table not there: it is made with the column, here above or by schema.sql)
    if (cols.results.length && !cols.results.some((c) => c.name === column)) {
      try {
        await env.DB.prepare(`ALTER TABLE ${table} ADD COLUMN ${column} ${type}`).run();
      } catch (e) {
        if (!/duplicate column/i.test(String(e?.message ?? e))) throw e; // (another copy added it just now)
      }
    }
  }
  schemaReady = true;
}

const ISO = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?Z$/;
const text = (v, max = 300) => String(v ?? "").replace(/[\r\n\t]+/g, " ").trim().slice(0, max);

/** one line of the shared list from a key maker, checked; null when it is not one */
function saleOf(r) {
  if (!r || typeof r !== "object" || !ISO.test(r.made) || !ISO.test(r.edited) || !/^[0-9a-f]{16}$/.test(r.id)) return null;
  const info = {};
  const deleted = r.deleted === "forever" ? "forever" : ISO.test(r.deleted ?? "") ? r.deleted : "";
  const gone = deleted === "forever";
  for (const [k, v] of Object.entries(r.info && typeof r.info === "object" ? r.info : {}).slice(0, 30)) if (/^[a-z]{1,20}$/.test(k)) info[k] = text(v);
  return {
    line: `${r.made}|${r.id}`,
    made: r.made,
    id: r.id,
    // a line deleted forever keeps nothing about the teacher
    name: gone ? "" : text(r.name, 120),
    from_date: gone ? "" : text(r.from, 10),
    until: gone ? "" : text(r.until, 10),
    key: gone ? "" : text(r.key, 400),
    info: gone ? "{}" : JSON.stringify(info),
    by: text(r.by, 60),
    edited: r.edited,
    deleted,
  };
}

/**
 * The shared list: takes a key maker's new or changed lines (`put`; a line already here changes only if its edit is
 * newer), then gives back every line. A key whose lines are now all deleted is refused from then on (and its open apps
 * are rung); a key with a line restored works again.
 */
async function salesSync(req, env) {
  const put = (Array.isArray(req.put) ? req.put : []).slice(0, 5000).map(saleOf).filter(Boolean);
  const at = now();
  const stmt = env.DB.prepare(
    `INSERT INTO sales (line, made, id, name, from_date, until, key, info, by, edited, stored_at, deleted) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12)
     ON CONFLICT(line) DO UPDATE SET info = excluded.info, edited = excluded.edited, stored_at = excluded.stored_at, deleted = excluded.deleted,
       name = CASE WHEN excluded.deleted = 'forever' THEN '' ELSE sales.name END,
       from_date = CASE WHEN excluded.deleted = 'forever' THEN '' ELSE sales.from_date END,
       until = CASE WHEN excluded.deleted = 'forever' THEN '' ELSE sales.until END,
       key = CASE WHEN excluded.deleted = 'forever' THEN '' ELSE sales.key END
     WHERE excluded.edited > sales.edited AND sales.deleted <> 'forever'`, // (forever is final: an older copy cannot bring it back)
  );
  for (let i = 0; i < put.length; i += 50) {
    await env.DB.batch(put.slice(i, i + 50).map((s) => stmt.bind(s.line, s.made, s.id, s.name, s.from_date, s.until, s.key, s.info, s.by, s.edited, at, s.deleted)));
  }
  for (const id of new Set(put.map((s) => s.id))) await deletedKey(env, id);
  const r = await env.DB.prepare("SELECT made, id, name, from_date, until, key, info, by, edited, deleted FROM sales ORDER BY made").all();
  const rows = r.results.map((s) => {
    let info = {};
    try {
      info = JSON.parse(s.info || "{}");
    } catch {}
    return { made: s.made, id: s.id, name: s.name, from: s.from_date, until: s.until, key: s.key, by: s.by, edited: s.edited, deleted: s.deleted ?? "", info };
  });
  return { ok: true, rows, stored: put.map((s) => s.line) };
}

/** keys.deleted from the key's lines in the list: 1 when it has lines and every one is deleted */
async function deletedKey(env, id) {
  const c = await env.DB.prepare("SELECT count(*) AS lines, sum(CASE WHEN deleted = '' THEN 1 ELSE 0 END) AS kept FROM sales WHERE id = ?").bind(id).first();
  const deleted = c.lines > 0 && !c.kept ? 1 : 0;
  const was = await env.DB.prepare("SELECT deleted FROM keys WHERE id = ?").bind(id).first();
  if ((was?.deleted ?? 0) === deleted) return;
  await env.DB.prepare("INSERT INTO keys (id, deleted) VALUES (?, ?) ON CONFLICT(id) DO UPDATE SET deleted = excluded.deleted").bind(id, deleted).run();
  await log(env, id, deleted ? "deleted" : "restored");
  if (deleted) await ring(env, id);
}

// ---- Updates ----

const VERSION_RE = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;
/** "1.2.3" -> 1002003 (each part below 1000); null when it is not a version */
function ordOf(v) {
  const m = VERSION_RE.exec(String(v ?? ""));
  return m ? Number(m[1]) * 1e6 + Number(m[2]) * 1e3 + Number(m[3]) : null;
}

const logRelease = (env, version, what, by = "") => env.DB.prepare("INSERT INTO release_events (at, version, what, by) VALUES (?, ?, ?, ?)").bind(now(), version, what, text(by, 60)).run();

/** is this key a test key (one of its lines in the team's list, not deleted, is marked test) */
async function isTestKey(env, id) {
  const r = await env.DB.prepare("SELECT 1 AS yes FROM sales WHERE id = ? AND deleted = '' AND json_extract(info, '$.test') = '1' LIMIT 1").bind(id).first();
  return !!r;
}

/**
 * The copy asking (headers x-nerdy-key, x-nerdy-machine): its key must be the seller's, not ended past its grace days,
 * not blocked or deleted, and activated on this very computer. -> {id, test} | null
 */
async function licensedCopy(request, env) {
  const machine = decodeMachine(request.headers.get("x-nerdy-machine"));
  const keyText = request.headers.get("x-nerdy-key");
  if (!machine || !keyText) return null;
  const { master } = await keys(env);
  const k = await readKey(keyText, master);
  if (k.error || today() > k.expires + GRACE_DAYS) return null;
  const row = await env.DB.prepare("SELECT machine, blocked, deleted FROM keys WHERE id = ?").bind(k.id).first();
  if (!row || row.blocked || row.deleted || row.machine !== encodeMachine(machine)) return null;
  return { id: k.id, test: await isTestKey(env, k.id) };
}

/** the stages a copy sees: everyone's, and the test keys' too for a test key */
const stagesFor = (copy) => (copy.test ? ["test", "all"] : ["all"]);

/**
 * What this copy, at version `current`, should install: the newest version out for it. A copy on a stopped version is
 * sent the newest version still out (older or newer), as a required one. Otherwise only a newer version, required when
 * it or any version it skips is required. -> {release, required, kind} | null
 */
async function updateFor(env, copy, current) {
  const cur = ordOf(current);
  if (cur === null) return null;
  const stages = stagesFor(copy);
  const marks = stages.map(() => "?").join(",");
  const target = await env.DB.prepare(`SELECT * FROM releases WHERE stage IN (${marks}) AND file != '' ORDER BY ord DESC LIMIT 1`).bind(...stages).first();
  const here = await env.DB.prepare("SELECT stage FROM releases WHERE version = ?").bind(current).first();
  if (here?.stage === "stopped") {
    if (!target || target.ord === cur) return null;
    return { release: target, required: true, kind: target.ord < cur ? "back" : "up" };
  }
  if (!target || target.ord <= cur) return null;
  const req = await env.DB.prepare(`SELECT 1 AS yes FROM releases WHERE stage IN (${marks}) AND ord > ? AND ord <= ? AND required = 1 LIMIT 1`).bind(...stages, cur, target.ord).first();
  return { release: target, required: !!req, kind: "up" };
}

function notesOf(s) {
  try {
    const n = JSON.parse(s || "{}");
    return { ar: text(n.ar ?? "", 2000), fr: text(n.fr ?? "", 2000), en: text(n.en ?? "", 2000) };
  } catch {
    return { ar: "", fr: "", en: "" };
  }
}
/** notes from the key maker: the three languages, each kept short; line breaks kept */
function cleanNotes(n) {
  const one = (v) => String(v ?? "").replace(/\r\n?/g, "\n").replace(/[\t\v\f]/g, " ").trim().slice(0, 2000);
  return { ar: one(n?.ar), fr: one(n?.fr), en: one(n?.en) };
}

/** GET /v1/update?version=: the Tauri updater's answer for this copy */
async function updateCheck(request, env, url) {
  const copy = await licensedCopy(request, env);
  if (!copy) return json({ ok: false, error: "not-licensed" }, 403);
  const u = await updateFor(env, copy, url.searchParams.get("version"));
  if (!u) return new Response(null, { status: 204, headers: { "cache-control": "no-store" } });
  const texts = notesOf(u.release.notes);
  return json({
    version: u.release.version,
    url: `${url.origin}/v1/update/file/${u.release.version}`,
    signature: u.release.signature,
    notes: texts.en || texts.fr || texts.ar,
    pub_date: u.release.built_at,
    required: u.required,
    kind: u.kind,
    texts,
  });
}

/** GET /v1/update/file/<version>: the installer of a version out for this copy */
async function updateFile(request, env, version, ctx) {
  const copy = await licensedCopy(request, env);
  if (!copy) return json({ ok: false, error: "not-licensed" }, 403);
  const stages = stagesFor(copy);
  const r = await env.DB.prepare(`SELECT file, size, parts FROM releases WHERE version = ? AND stage IN (${stages.map(() => "?").join(",")})`).bind(version, ...stages).first();
  if (!r || !r.file || !env.UPDATES) return json({ ok: false, error: "not-found" }, 404);
  const first = await env.UPDATES.get(`${r.file}/0`, { type: "stream" });
  if (!first) return json({ ok: false, error: "not-found" }, 404);
  // the pieces one after the other, as one file of a known length (the app shows the download's progress)
  const { readable, writable } = typeof FixedLengthStream === "function" ? new FixedLengthStream(r.size) : new TransformStream();
  const joining = (async () => {
    try {
      await first.pipeTo(writable, { preventClose: r.parts > 1 });
      for (let i = 1; i < r.parts; i++) {
        const part = await env.UPDATES.get(`${r.file}/${i}`, { type: "stream" });
        if (!part) throw new Error(`a piece of ${version} is missing`);
        await part.pipeTo(writable, { preventClose: i < r.parts - 1 });
      }
    } catch (e) {
      console.error(e);
      try {
        await writable.abort(e);
      } catch {}
    }
  })();
  ctx?.waitUntil(joining);
  return new Response(readable, {
    headers: { "content-type": "application/octet-stream", "cache-control": "no-store", "content-disposition": `attachment; filename="Nerdy_${version}_x64-setup.exe"` },
  });
}

/** KV keeps a value of at most 25 MiB: an installer is kept in pieces of this size */
const PART = 20 * 1048576;

/** removes a kept installer (its pieces) */
async function removeFile(env, file, parts) {
  if (!file) return;
  for (let i = 0; i < parts; i++) await env.UPDATES.delete(`${file}/${i}`);
}

/**
 * Keeps only the installers that can still be given, so the free 1 GB is never full: the 3 newest versions out to
 * everyone (where a stop sends teachers back) and every version newer than the newest out (ready, on the test keys,
 * stopped). The others lose their file (file = ""): they are never offered again, and the key maker says so.
 */
async function pruneFiles(env) {
  const all = (await env.DB.prepare("SELECT version, ord, stage, file, parts FROM releases WHERE file != '' ORDER BY ord DESC").all()).results;
  const out = all.filter((r) => r.stage === "all");
  const newest = out[0]?.ord ?? -1;
  const keep = new Set(out.slice(0, 3).map((r) => r.version));
  for (const r of all) {
    if (keep.has(r.version) || (r.stage !== "all" && r.ord > newest)) continue;
    await removeFile(env, r.file, r.parts);
    await env.DB.prepare("UPDATE releases SET file = '' WHERE version = ?").bind(r.version).run();
    await logRelease(env, r.version, "removed", "server");
  }
}

/** the same text, compared without telling by its timing where it first differs */
async function sameSecret(a, b) {
  const enc = new TextEncoder();
  const [x, y] = await Promise.all([crypto.subtle.digest("SHA-256", enc.encode(String(a))), crypto.subtle.digest("SHA-256", enc.encode(String(b)))]);
  const p = new Uint8Array(x);
  const q = new Uint8Array(y);
  let diff = 0;
  for (let i = 0; i < p.length; i++) diff |= p[i] ^ q[i];
  return diff === 0;
}

/** PUT /v1/build/<version>: a version built by GitHub, kept as "ready" */
async function buildUpload(request, env, version) {
  const auth = request.headers.get("authorization") ?? "";
  if (!env.BUILD_TOKEN || !auth.startsWith("Bearer ") || !(await sameSecret(auth.slice(7), env.BUILD_TOKEN))) return json({ ok: false, error: "not-allowed" }, 403);
  const ord = ordOf(version);
  const signature = (request.headers.get("x-update-signature") ?? "").trim();
  if (ord === null || !/^[A-Za-z0-9+/=]{40,2000}$/.test(signature) || !env.UPDATES) return json({ ok: false, error: "bad-request" }, 400);
  const was = await env.DB.prepare("SELECT stage, file, parts FROM releases WHERE version = ?").bind(version).first();
  if (was && was.stage !== "ready") return json({ ok: false, error: "released" }, 409); // (a version out is never replaced)
  const bytes = new Uint8Array(await request.arrayBuffer());
  if (bytes.length < 1024 || bytes.length > 10 * PART) return json({ ok: false, error: "bad-request" }, 400);
  const sha = (request.headers.get("x-sha256") ?? "").toLowerCase();
  const sha256 = /^[0-9a-f]{64}$/.test(sha) ? sha : "";
  // (each upload under its own name: a copy of an earlier upload of the same version still cached somewhere is never mixed in)
  const file = `nerdy/${version}/${hex(crypto.getRandomValues(new Uint8Array(6)))}`;
  const parts = Math.ceil(bytes.length / PART);
  for (let i = 0; i < parts; i++) await env.UPDATES.put(`${file}/${i}`, bytes.subarray(i * PART, Math.min(bytes.length, (i + 1) * PART)));
  const commit = text(request.headers.get("x-commit") ?? "", 40);
  await env.DB.prepare(
    `INSERT INTO releases (version, ord, file, parts, signature, size, sha256, commit_sha, built_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)
     ON CONFLICT(version) DO UPDATE SET file = excluded.file, parts = excluded.parts, signature = excluded.signature, size = excluded.size,
       sha256 = excluded.sha256, commit_sha = excluded.commit_sha, built_at = excluded.built_at`,
  )
    .bind(version, ord, file, parts, signature, bytes.length, sha256, commit, now())
    .run();
  if (was?.file) await removeFile(env, was.file, was.parts); // (the same version built again: the first upload goes)
  await logRelease(env, version, "built", text(request.headers.get("x-built-by") ?? "github", 60));
  await pruneFiles(env);
  return json({ ok: true, version, size: bytes.length, sha256, parts });
}

const versionOf = (ord) => `${Math.floor(ord / 1e6)}.${Math.floor(ord / 1e3) % 1000}.${ord % 1000}`;
const WORKFLOW = "build-update.yml";

/** the next version numbers: after the highest one built or asked for (1.0.0, the launch, when there is none) */
async function nextVersions(env) {
  const r = await env.DB.prepare("SELECT max(ord) AS top FROM (SELECT ord FROM releases UNION ALL SELECT ord FROM builds)").first();
  const top = r?.top ?? ordOf("1.0.0");
  const major = Math.floor(top / 1e6);
  const minor = Math.floor(top / 1e3) % 1000;
  return { next: versionOf(top + 1), nextBig: versionOf(major * 1e6 + (minor + 1) * 1e3) };
}

/** a request to GitHub's API with the server's token -> {status, body} | null when GitHub is not set up */
async function github(env, path, init = {}) {
  if (!env.GITHUB_TOKEN || !env.GITHUB_REPO) return null;
  const base = (env.GITHUB_API || "https://api.github.com").replace(/\/+$/, "");
  const r = await fetch(`${base}/repos/${env.GITHUB_REPO}${path}`, {
    ...init,
    headers: { authorization: `Bearer ${env.GITHUB_TOKEN}`, accept: "application/vnd.github+json", "x-github-api-version": "2022-11-28", "user-agent": "nerdy-licence", ...(init.body ? { "content-type": "application/json" } : {}) },
  });
  let body = null;
  try {
    body = await r.json();
  } catch {}
  return { status: r.status, body };
}

/** the builds asked for lately, with what GitHub says of each (its run is named "Build Nerdy <version>") */
async function buildsWithRuns(env) {
  const b = await env.DB.prepare("SELECT * FROM builds ORDER BY ord DESC LIMIT 20").all();
  const builds = b.results;
  let runs = [];
  let reached = false;
  if (builds.length) {
    try {
      const r = await github(env, `/actions/workflows/${WORKFLOW}/runs?per_page=30`);
      if (r?.status === 200) {
        reached = true;
        runs = r.body?.workflow_runs ?? [];
      }
    } catch {}
  }
  return {
    reached,
    builds: builds.map((x) => {
      const run = runs.find((w) => String(w.display_title ?? w.name ?? "").trim() === `Build Nerdy ${x.version}`);
      return { ...x, run: run ? { status: run.status, conclusion: run.conclusion, url: run.html_url, started: run.run_started_at ?? run.created_at, updated: run.updated_at } : null };
    }),
  };
}

// ---- the key maker's files, for the co-workers' computers ----
const TEAM_BUNDLE = "keymaker/bundle";
/** the paths a key maker download may hold (the same as scripts/licence/teamfiles.mjs) */
const TEAM_PATH = /^(scripts\/licence\/[A-Za-z0-9][A-Za-z0-9._-]{0,80}|licence-server\/address\.json|src-tauri\/icons\/icon\.ico)$/;
const sha256Hex = async (bytes) => hex(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)));

/** a key file the team's key maker told this server (only a hash of its fingerprint is kept) */
async function teamMember(request, env) {
  const fp = request.headers.get("x-nerdy-team") ?? "";
  if (!/^[0-9a-f]{64}$/.test(fp)) return false;
  const hash = await sha256Hex(new TextEncoder().encode(fp));
  return !!(await env.DB.prepare("SELECT 1 FROM team_files WHERE hash = ?").bind(hash).first());
}

/** GET /v1/keymaker: the key maker's files, to a computer holding the team's key file */
async function keymakerGet(request, env, url) {
  if (!(await teamMember(request, env))) return json({ ok: false, error: "not-team" }, 403);
  const { value, metadata } = env.UPDATES ? await env.UPDATES.getWithMetadata(TEAM_BUNDLE, { type: "stream" }) : {};
  if (!value) return json({ ok: false, error: "none" }, 404);
  if (url.searchParams.get("have") === metadata?.id) {
    await value.cancel();
    return new Response(null, { status: 204, headers: CORS });
  }
  return new Response(value, { headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...CORS } });
}

/** PUT /v1/keymaker: the key maker's files from GitHub (main) */
async function keymakerUpload(request, env) {
  const auth = request.headers.get("authorization") ?? "";
  if (!env.BUILD_TOKEN || !auth.startsWith("Bearer ") || !(await sameSecret(auth.slice(7), env.BUILD_TOKEN))) return json({ ok: false, error: "not-allowed" }, 403);
  if (!env.UPDATES || Number(request.headers.get("content-length") ?? 0) > 6 * 1048576) return json({ ok: false, error: "bad-request" }, 400);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: "bad-request" }, 400);
  }
  const entries = body && typeof body.files === "object" && body.files ? Object.entries(body.files) : [];
  if (!entries.length || entries.length > 60) return json({ ok: false, error: "bad-request" }, 400);
  const files = {};
  let total = 0;
  for (const [path, data] of entries.sort(([a], [b]) => (a < b ? -1 : 1))) {
    if (!TEAM_PATH.test(path) || typeof data !== "string") return json({ ok: false, error: "bad-request", path }, 400);
    let bytes;
    try {
      bytes = fromB64(data);
    } catch {
      return json({ ok: false, error: "bad-request", path }, 400);
    }
    total += bytes.length;
    files[path] = { data, sha256: await sha256Hex(bytes) };
  }
  if (total > 4 * 1048576 || !["scripts/licence/keymaker.mjs", "scripts/licence/teamfiles.mjs", "scripts/licence/folder.mjs"].every((p) => files[p])) return json({ ok: false, error: "bad-request" }, 400);
  const id = (await sha256Hex(new TextEncoder().encode(Object.entries(files).map(([p, f]) => `${p}:${f.sha256}`).join("\n")))).slice(0, 16);
  const meta = { id, commit: text(request.headers.get("x-commit") ?? "", 40), at: now(), by: text(request.headers.get("x-built-by") ?? "github", 60) };
  await env.UPDATES.put(TEAM_BUNDLE, JSON.stringify({ ...meta, files }), { metadata: meta });
  return json({ ok: true, ...meta, files: entries.length, size: total });
}

/** what the co-workers' key makers are given: {id, commit, at, by} | null */
async function keymakerInfo(env) {
  try {
    const { value, metadata: m } = env.UPDATES ? await env.UPDATES.getWithMetadata(TEAM_BUNDLE, { type: "stream" }) : {};
    if (!value) return null;
    await value.cancel();
    return { id: m?.id ?? "", commit: m?.commit ?? "", at: m?.at ?? "", by: m?.by ?? "" };
  } catch {
    return null;
  }
}

/** the key maker's update actions (already checked as signed by the master key) */
async function updateAdmin(req, env) {
  const by = text(req.by ?? "", 60);
  const version = String(req.version ?? "");
  const general = req.action === "updates" || req.action === "update-build";
  const row = general ? null : await env.DB.prepare("SELECT * FROM releases WHERE version = ?").bind(version).first();
  if (!general && !row) return json({ ok: false, error: "not-found" }, 404);
  switch (req.action) {
    case "updates": {
      const r = await env.DB.prepare("SELECT * FROM releases ORDER BY ord DESC LIMIT 200").all();
      const e = await env.DB.prepare("SELECT * FROM release_events ORDER BY at DESC LIMIT 300").all();
      const { builds, reached } = await buildsWithRuns(env);
      return json({
        ok: true,
        releases: r.results.map((x) => ({ ...x, notes: notesOf(x.notes) })),
        events: e.results,
        builds,
        ...(await nextVersions(env)),
        github: !env.GITHUB_TOKEN || !env.GITHUB_REPO ? "not-set" : builds.length && !reached ? "unreachable" : "ok",
        keymaker: await keymakerInfo(env),
      });
    }
    case "update-build": {
      const { next, nextBig } = await nextVersions(env);
      const v = req.bigger ? nextBig : next;
      const r = await github(env, `/actions/workflows/${WORKFLOW}/dispatches`, { method: "POST", body: JSON.stringify({ ref: "main", inputs: { version: v, by: by || "key maker" } }) });
      if (!r) return json({ ok: false, error: "no-github" }, 409);
      if (r.status !== 204) return json({ ok: false, error: "github", status: r.status, message: text(r.body?.message ?? "", 200) }, 502);
      await env.DB.prepare("INSERT INTO builds (version, ord, by, asked_at) VALUES (?, ?, ?, ?)").bind(v, ordOf(v), by, now()).run();
      await logRelease(env, v, "build-asked", by);
      return json({ ok: true, version: v });
    }
    case "update-release": {
      const to = req.to;
      if (to !== "test" && to !== "all") return json({ ok: false, error: "bad-request" }, 400);
      if (!row.file && row.stage !== to) return json({ ok: false, error: "no-file" }, 409); // (its installer was removed: pruneFiles)
      // everyone only after the test keys had it and someone ticked "Tested OK"
      // (a version already out to everyone: only its notes and required change)
      if (to === "all" && row.stage !== "all" && !(row.stage === "test" && row.tested)) return json({ ok: false, error: "not-tested" }, 409);
      if (to === "test" && !["ready", "test", "stopped"].includes(row.stage)) return json({ ok: false, error: "already-out" }, 409);
      const notes = req.notes === undefined ? notesOf(row.notes) : cleanNotes(req.notes);
      const required = req.required === undefined ? row.required : req.required ? 1 : 0;
      // (back to the test keys after a stop: it has to be tested again)
      const tested = to === "test" && row.stage !== "test" ? 0 : row.tested;
      await env.DB.prepare("UPDATE releases SET stage = ?, notes = ?, required = ?, tested = ? WHERE version = ?").bind(to, JSON.stringify(notes), required, tested, version).run();
      await logRelease(env, version, row.stage === to ? "notes" : to, by);
      if (to === "all") await ringUpdate(env);
      else {
        const ids = await env.DB.prepare("SELECT DISTINCT id FROM sales WHERE deleted = '' AND json_extract(info, '$.test') = '1'").all();
        await ringUpdate(env, ids.results.map((x) => x.id));
      }
      return json({ ok: true });
    }
    case "update-tested": {
      if (row.stage !== "test") return json({ ok: false, error: "not-on-test" }, 409);
      await env.DB.prepare("UPDATE releases SET tested = ? WHERE version = ?").bind(req.ok ? 1 : 0, version).run();
      await logRelease(env, version, req.ok ? "tested" : "untested", by);
      return json({ ok: true });
    }
    case "update-stop": {
      if (row.stage !== "test" && row.stage !== "all") return json({ ok: false, error: "not-out" }, 409);
      await env.DB.prepare("UPDATE releases SET stage = 'stopped', tested = 0 WHERE version = ?").bind(version).run();
      await logRelease(env, version, "stopped", by);
      await ringUpdate(env);
      // what the copies that installed it are sent instead (none: they stay on it until a version is released)
      const back = await env.DB.prepare("SELECT version FROM releases WHERE stage = 'all' ORDER BY ord DESC LIMIT 1").first();
      return json({ ok: true, fallback: back?.version ?? null });
    }
    default:
      return json({ ok: false, error: "bad-request" }, 400);
  }
}

async function admin(body, env) {
  if (typeof body?.req !== "string" || typeof body?.sig !== "string") return json({ ok: false, error: "bad-request" }, 400);
  const { master } = await keys(env);
  let sig;
  try {
    sig = fromB64url(body.sig);
  } catch {
    return json({ ok: false, error: "signature" }, 403);
  }
  if (sig.length !== 64) return json({ ok: false, error: "signature" }, 403);
  const signed = new TextEncoder().encode(ADMIN_CONTEXT + body.req);
  if (!(await crypto.subtle.verify({ name: "Ed25519" }, master, sig, signed))) return json({ ok: false, error: "signature" }, 403);
  let req;
  try {
    req = JSON.parse(body.req);
  } catch {
    return json({ ok: false, error: "bad-request" }, 400);
  }
  if (!req || typeof req !== "object" || !(Math.abs(Date.now() - Number(req.ts)) <= ADMIN_WINDOW_MS)) return json({ ok: false, error: "too-old" }, 403);
  // taken once: a request copied on its way cannot be sent again within its minutes (kept a little longer than they last)
  const at = Date.now();
  const fresh = await env.DB.prepare("INSERT INTO admin_used (sig, at) VALUES (?, ?) ON CONFLICT(sig) DO NOTHING").bind(hex(sig), at).run();
  if (!fresh.meta.changes) return json({ ok: false, error: "replayed" }, 403);
  await env.DB.prepare("DELETE FROM admin_used WHERE at < ?").bind(at - 3 * ADMIN_WINDOW_MS).run();
  const isId = (v) => typeof v === "string" && /^[0-9a-f]{16}$/.test(v);

  switch (req.action) {
    case "status": {
      const ids = (Array.isArray(req.ids) ? req.ids : []).filter(isId).slice(0, 2000);
      const rows = [];
      for (let i = 0; i < ids.length; i += 90) {
        const part = ids.slice(i, i + 90);
        const r = await env.DB.prepare(`SELECT * FROM keys WHERE id IN (${part.map(() => "?").join(",")})`).bind(...part).all();
        rows.push(...r.results);
      }
      return json({ ok: true, rows, today: today() });
    }
    case "free": {
      if (!isId(req.id)) return json({ ok: false, error: "bad-request" }, 400);
      const row = await env.DB.prepare("SELECT machine FROM keys WHERE id = ?").bind(req.id).first();
      await env.DB.prepare("UPDATE keys SET machine = NULL, freed_at = ?, freed_count = freed_count + 1 WHERE id = ?").bind(now(), req.id).run();
      await log(env, req.id, "freed", row?.machine ?? null);
      await ring(env, req.id);
      return json({ ok: true });
    }
    case "block": {
      if (!isId(req.id)) return json({ ok: false, error: "bad-request" }, 400);
      const blocked = req.blocked ? 1 : 0;
      await env.DB.prepare("INSERT INTO keys (id, blocked) VALUES (?, ?) ON CONFLICT(id) DO UPDATE SET blocked = excluded.blocked").bind(req.id, blocked).run();
      await log(env, req.id, blocked ? "blocked" : "unblocked");
      if (blocked) await ring(env, req.id);
      return json({ ok: true });
    }
    case "history": {
      if (!isId(req.id)) return json({ ok: false, error: "bad-request" }, 400);
      const r = await env.DB.prepare("SELECT at, what, machine FROM events WHERE id = ? ORDER BY at DESC LIMIT 100").bind(req.id).all();
      return json({ ok: true, events: r.results });
    }
    case "sales-sync":
      return json(await salesSync(req, env));
    case "team-file": {
      // the team's locked key file (its fingerprint): computers holding it may download the key maker's files
      if (typeof req.file !== "string" || !/^[0-9a-f]{64}$/.test(req.file)) return json({ ok: false, error: "bad-request" }, 400);
      const hash = await sha256Hex(new TextEncoder().encode(req.file));
      await env.DB.prepare("INSERT INTO team_files (hash, at, by) VALUES (?, ?, ?) ON CONFLICT(hash) DO NOTHING").bind(hash, now(), text(req.by ?? "", 60)).run();
      return json({ ok: true });
    }
    case "updates":
    case "update-release":
    case "update-tested":
    case "update-stop":
    case "update-build":
      return updateAdmin(req, env);
    default:
      return json({ ok: false, error: "bad-request" }, 400);
  }
}

/**
 * Every open app's live link, in ONE object (named "all"), each link tagged with its key id: a key is rung alone ("check":
 * blocked, deleted, freed), and a release rings everyone, or the test keys ("update"). Hibernating sockets: an idle link
 * costs nothing, and "ping" gets "pong" without waking it.
 * (Before 2026-12-19 there was one object per key; a deploy closes the old links and the apps reconnect here.)
 */
export class Live {
  constructor(ctx) {
    this.ctx = ctx;
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
  }
  send(sockets, message) {
    for (const ws of sockets) {
      try {
        ws.send(message);
      } catch {}
    }
  }
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === "/ring") {
      this.send(this.ctx.getWebSockets(url.searchParams.get("id") ?? "-"), "check");
      return new Response("rung");
    }
    if (url.pathname === "/update") {
      const { ids } = await request.json();
      if (Array.isArray(ids)) for (const id of new Set(ids)) this.send(this.ctx.getWebSockets(String(id)), "update");
      else this.send(this.ctx.getWebSockets(), "update");
      return new Response("rung");
    }
    if (request.headers.get("upgrade")?.toLowerCase() !== "websocket") return new Response("expected a websocket", { status: 426 });
    const id = url.searchParams.get("id") ?? "";
    // one key is one computer: a few links at most (a restart, a second window); more is someone else's noise
    if (this.ctx.getWebSockets(id).length >= 8) return new Response("busy", { status: 429 });
    const pair = new WebSocketPair();
    this.ctx.acceptWebSocket(pair[1], [id]);
    return new Response(null, { status: 101, webSocket: pair[0] });
  }
  webSocketMessage() {}
  webSocketClose(ws, code) {
    try {
      ws.close(code === 1005 ? 1000 : code, "bye");
    } catch {}
  }
  webSocketError() {}
}

/** the requests per address and minute (429 "busy" past it); false = refused */
async function allowed(request, env, path) {
  if (!env.LIMIT || env.RATE_LIMIT_OFF === "1") return true;
  const address = request.headers.get("cf-connecting-ip") ?? "local";
  return (await env.LIMIT.limit({ key: `${address}|${path}` })).success;
}

const worker = {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
    if (request.method === "GET" && url.pathname === "/") return json({ ok: true, service: "nerdy-licence" });
    if (request.method === "GET" && url.pathname === "/v1/live") {
      const id = url.searchParams.get("id") ?? "";
      if (!/^[0-9a-f]{16}$/.test(id) || !env.LIVE) return json({ ok: false, error: "bad-request" }, 400);
      if (!(await allowed(request, env, url.pathname))) return json({ ok: false, error: "busy" }, 429);
      return liveHub(env).fetch(request);
    }
    if ((request.method === "GET" && (url.pathname === "/v1/update" || url.pathname.startsWith("/v1/update/file/"))) || (request.method === "PUT" && url.pathname.startsWith("/v1/build/"))) {
      try {
        if (!(await allowed(request, env, url.pathname.startsWith("/v1/update") ? "/v1/update" : "/v1/build"))) return json({ ok: false, error: "busy" }, 429);
        await ensureSchema(env);
        if (url.pathname === "/v1/update") return await updateCheck(request, env, url);
        const version = decodeURIComponent(url.pathname.split("/").pop());
        if (ordOf(version) === null) return json({ ok: false, error: "bad-request" }, 400);
        if (request.method === "PUT") return await buildUpload(request, env, version);
        return await updateFile(request, env, version, ctx);
      } catch (e) {
        console.error(e);
        return json({ ok: false, error: "server" }, 500);
      }
    }
    if (url.pathname === "/v1/keymaker" && (request.method === "GET" || request.method === "PUT")) {
      try {
        if (!(await allowed(request, env, url.pathname))) return json({ ok: false, error: "busy" }, 429);
        await ensureSchema(env);
        return request.method === "PUT" ? await keymakerUpload(request, env) : await keymakerGet(request, env, url);
      } catch (e) {
        console.error(e);
        return json({ ok: false, error: "server" }, 500);
      }
    }
    if (request.method !== "POST") return json({ ok: false, error: "not-found" }, 404);
    let body;
    try {
      body = await request.json();
    } catch {
      return json({ ok: false, error: "bad-request" }, 400);
    }
    try {
      if (!(await allowed(request, env, url.pathname))) return json({ ok: false, error: "busy" }, 429);
      await ensureSchema(env);
      if (url.pathname === "/v1/activate") return await activate(body, env);
      if (url.pathname === "/v1/admin") return await admin(body, env);
      return json({ ok: false, error: "not-found" }, 404);
    } catch (e) {
      console.error(e);
      return json({ ok: false, error: "server" }, 500);
    }
  },
};

export default worker;
