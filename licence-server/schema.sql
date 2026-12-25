-- Nerdy activation server: one line per key that was ever activated (or blocked), and what happened to each.
CREATE TABLE IF NOT EXISTS keys (
  id            TEXT PRIMARY KEY,           -- the key's id (16 hex digits)
  name          TEXT,                       -- the teacher's name, as written in the key
  expires       INTEGER,                    -- the last day (days since 2026-01-01); a renewal raises it
  machine       TEXT,                       -- the computer it is tied to ("XXXX-XXXX-XXXX-XXXX"); NULL = free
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

-- Nerdy updates (worker.js "Updates"). One line per version built by GitHub (uploaded to the KV namespace UPDATES); the
-- team's key makers release it: first to the test keys, then (once ticked "Tested OK") to everyone. Stopped = taken back:
-- the copies that installed it are offered the newest version still out, as a required update.
CREATE TABLE IF NOT EXISTS releases (
  version    TEXT PRIMARY KEY,              -- "1.0.3"
  ord        INTEGER NOT NULL,              -- major * 1000000 + minor * 1000 + patch: the order of the versions
  file       TEXT NOT NULL,                 -- its installer in KV: the pieces <file>/0, /1, ... ("" = removed to make room)
  parts      INTEGER NOT NULL DEFAULT 1,    -- how many pieces of 20 MiB (KV keeps at most 25 MiB in one)
  signature  TEXT NOT NULL,                 -- the installer's update signature (.sig, made with the update key)
  size       INTEGER NOT NULL,
  sha256     TEXT NOT NULL,                 -- as the build worked it out ('' if it sent none)
  commit_sha TEXT NOT NULL DEFAULT '',      -- the code it was built from
  built_at   TEXT NOT NULL,
  stage      TEXT NOT NULL DEFAULT 'ready', -- ready (not out) | test (test keys) | all (everyone) | stopped
  tested     INTEGER NOT NULL DEFAULT 0,    -- someone ticked "Tested OK" (needed for "everyone")
  required   INTEGER NOT NULL DEFAULT 0,    -- the teachers cannot put it off: editing waits until it is installed
  notes      TEXT NOT NULL DEFAULT '{}'     -- JSON {ar, fr, en}: what is new, shown in the app's language
);
CREATE TABLE IF NOT EXISTS release_events (
  at       TEXT NOT NULL,
  version  TEXT NOT NULL,
  what     TEXT NOT NULL,                   -- built, test, tested, untested, all, stopped, notes, removed
  by       TEXT NOT NULL DEFAULT ''         -- the team member's computer (key maker) or "github"
);
CREATE INDEX IF NOT EXISTS release_events_by_version ON release_events (version, at);
-- The builds a team member asked GitHub for (the key maker's "Build new version"): each takes the next number at once, so
-- two asked one after the other never get the same one. A build that failed on GitHub leaves its number unused.
CREATE TABLE IF NOT EXISTS builds (
  version   TEXT PRIMARY KEY,
  ord       INTEGER NOT NULL,
  by        TEXT NOT NULL DEFAULT '',
  asked_at  TEXT NOT NULL
);
-- The team's locked key file(s) (scripts/licence/teamfiles.mjs): a key maker, once unlocked, tells the server the
-- fingerprint of its file; the computers that send the same fingerprint may download the key maker's files
-- (GET /v1/keymaker). Only a SHA-256 of the fingerprint is kept.
CREATE TABLE IF NOT EXISTS team_files (
  hash  TEXT PRIMARY KEY,
  at    TEXT NOT NULL,
  by    TEXT NOT NULL DEFAULT ''
);
