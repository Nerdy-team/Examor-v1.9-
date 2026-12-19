-- Nerdy activation server: one line per key that was ever activated (or blocked), and what happened to each.
CREATE TABLE IF NOT EXISTS keys (
  id            TEXT PRIMARY KEY,           -- the key's id (16 hex digits)
  name          TEXT,                       -- the teacher's name, as written in the key
  expires       INTEGER,                    -- the last day (days since 2026-01-01); a renewal raises it
  machine       TEXT,                       -- the computer it is tied to ("XXXX-XXXX"); NULL = free
  activated_at  TEXT,                       -- when it was tied to that computer
  last_seen     TEXT,                       -- the last activation or check
  blocked       INTEGER NOT NULL DEFAULT 0,
  deleted       INTEGER NOT NULL DEFAULT 0, -- every line of the key in the list is deleted (in the bin or forever)
  freed_count   INTEGER NOT NULL DEFAULT 0,
  freed_at      TEXT
);

CREATE TABLE IF NOT EXISTS events (
  at       TEXT NOT NULL,
  id       TEXT NOT NULL,
  what     TEXT NOT NULL,                   -- activated, refused-other-machine, freed, blocked, check-moved, ...
  machine  TEXT
);
CREATE INDEX IF NOT EXISTS events_by_key ON events (id, at);

-- The key maker's signed requests already taken (their signature), so a copy cannot be sent again; kept 15 minutes.
CREATE TABLE IF NOT EXISTS admin_used (
  sig  TEXT PRIMARY KEY,
  at   INTEGER NOT NULL                     -- when it was taken (ms since 1970)
);

-- The team's shared list of keys made (one line per key made; a renewal is a new line with the same id). Every key maker
-- keeps a copy in its keys-issued.csv, makes keys offline, and sends its new lines when it is online again. The latest
-- edit of a line wins.
CREATE TABLE IF NOT EXISTS sales (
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
  stored_at  TEXT NOT NULL,                 -- when this server last took a change
  deleted    TEXT NOT NULL DEFAULT ''       -- '' = in the list; the time it went to the bin; 'forever' = gone (nothing kept)
);
-- (a database made before `deleted` existed gets both columns from the server itself: worker.js ensureSchema)
