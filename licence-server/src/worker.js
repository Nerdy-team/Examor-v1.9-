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
//   secret). "ping" is answered "pong" without waking the object.

const EPOCH_DAY = 20454; // 2026-01-01
const GRACE_DAYS = 14;
const KEY_VERSION = 2;
const PROOF_VERSION = 1;
const REFUSAL_VERSION = 2;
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
  for (let i = 7; i >= 0; i--) s += B32[Number((n >> BigInt(i * 5)) & 31n)];
  return `${s.slice(0, 4)}-${s.slice(4)}`;
}
function decodeMachine(text) {
  if (typeof text !== "string") return null;
  const s = text.toUpperCase().replace(/[\s-]/g, "").replace(/O/g, "0").replace(/[IL]/g, "1");
  if (s.length !== 8) return null;
  let n = 0n;
  for (const c of s) {
    const v = B32.indexOf(c);
    if (v < 0) return null;
    n = (n << 5n) | BigInt(v);
  }
  const out = new Uint8Array(5);
  for (let i = 4; i >= 0; i--) {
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
  const p = new Uint8Array(16);
  p[0] = PROOF_VERSION;
  p.set(fromHex(id), 1);
  p.set(machine, 9);
  new DataView(p.buffer).setUint16(14, checked);
  const sig = new Uint8Array(await crypto.subtle.sign({ name: "Ed25519" }, proofKey, p));
  const out = new Uint8Array(p.length + sig.length);
  out.set(p);
  out.set(sig, p.length);
  return toB64url(out);
}

/** a check refused, signed with the nonce the app sent (none without a nonce: the app then keeps its licence) */
async function refusal(id, machine, reason, nonce, proofKey) {
  if (!nonce) return undefined;
  const p = new Uint8Array(31);
  p[0] = REFUSAL_VERSION;
  p.set(fromHex(id), 1);
  p.set(machine, 9);
  p[14] = REASONS[reason];
  p.set(nonce, 15);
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

/** rings the open apps that hold this key: they check at once (a failure only leaves them to their next check) */
async function ring(env, id) {
  if (!env.LIVE) return;
  try {
    await env.LIVE.get(env.LIVE.idFromName(id)).fetch("https://live/ring", { method: "POST" });
  } catch (e) {
    console.error("ring", e);
  }
}

/** columns added after the first version, added to an existing database once per running copy of the server */
let schemaReady = false;
async function ensureSchema(env) {
  if (schemaReady) return;
  for (const [table, column, type] of [
    ["sales", "deleted", "TEXT NOT NULL DEFAULT ''"],
    ["keys", "deleted", "INTEGER NOT NULL DEFAULT 0"],
  ]) {
    const cols = await env.DB.prepare(`PRAGMA table_info(${table})`).all();
    if (!cols.results.some((c) => c.name === column)) {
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
    default:
      return json({ ok: false, error: "bad-request" }, 400);
  }
}

/**
 * The live links of one key (one object per key id, named by the id): the apps open a WebSocket here and are sent
 * "check" when the key is rung. Hibernating sockets: an idle link costs nothing, and "ping" gets "pong" without waking it.
 */
export class Live {
  constructor(ctx) {
    this.ctx = ctx;
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
  }
  async fetch(request) {
    if (new URL(request.url).pathname === "/ring") {
      for (const ws of this.ctx.getWebSockets()) {
        try {
          ws.send("check");
        } catch {}
      }
      return new Response("rung");
    }
    if (request.headers.get("upgrade")?.toLowerCase() !== "websocket") return new Response("expected a websocket", { status: 426 });
    // one key is one computer: a few links at most (a restart, a second window); more is someone else's noise
    if (this.ctx.getWebSockets().length >= 8) return new Response("busy", { status: 429 });
    const pair = new WebSocketPair();
    this.ctx.acceptWebSocket(pair[1]);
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
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
    if (request.method === "GET" && url.pathname === "/") return json({ ok: true, service: "nerdy-licence" });
    if (request.method === "GET" && url.pathname === "/v1/live") {
      const id = url.searchParams.get("id") ?? "";
      if (!/^[0-9a-f]{16}$/.test(id) || !env.LIVE) return json({ ok: false, error: "bad-request" }, 400);
      if (!(await allowed(request, env, url.pathname))) return json({ ok: false, error: "busy" }, 429);
      return env.LIVE.get(env.LIVE.idFromName(id)).fetch(request);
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
