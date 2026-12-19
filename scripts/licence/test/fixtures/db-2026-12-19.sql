-- The activation server's database as it was online on 2026-12-19 (before the updates): its tables, read from the
-- live database (SELECT sql FROM sqlite_master). updates.e2e.mjs starts a server on it: ensureSchema must bring it up to
-- date without breaking activations.
CREATE TABLE keys (
  id            TEXT PRIMARY KEY,           -- the key's id (16 hex digits)
  name          TEXT,                       -- the teacher's name, as written in the key
  expires       INTEGER,                    -- the last day (days since 2026-01-01); a renewal raises it
  machine       TEXT,                       -- the computer it is tied to ("XXXX-XXXX"); NULL = free
  activated_at  TEXT,                       -- when it was tied to that computer
  last_seen     TEXT,                       -- the last activation or check
  blocked       INTEGER NOT NULL DEFAULT 0,
  freed_count   INTEGER NOT NULL DEFAULT 0,
  freed_at      TEXT
, deleted INTEGER NOT NULL DEFAULT 0);
CREATE TABLE events (
  at       TEXT NOT NULL,
  id       TEXT NOT NULL,
  what     TEXT NOT NULL,                   -- activated, refused-other-machine, freed, blocked, check-moved, ...
  machine  TEXT
);
CREATE INDEX events_by_key ON events (id, at);
CREATE TABLE admin_used (
  sig  TEXT PRIMARY KEY,
  at   INTEGER NOT NULL                     -- when it was taken (ms since 1970)
);
CREATE TABLE sales (
  line       TEXT PRIMARY KEY,              -- made + "|" + id
  made       TEXT NOT NULL,                 -- when the key was made (ISO time, on the key maker's computer)
  id         TEXT NOT NULL,
  name       TEXT,
  from_date  TEXT,
  until      TEXT,
  key        TEXT,
  info       TEXT,                          -- JSON: phone, wilaya, school, payment, ... (scripts/licence/signer.mjs INFO)
  by         TEXT,                          -- the computer that made it
  edited     TEXT NOT NULL,                 -- the last change of the info (ISO time)
  stored_at  TEXT NOT NULL                  -- when this server last took a change
, deleted TEXT NOT NULL DEFAULT '');
