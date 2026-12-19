// The key maker on a co-worker's computer comes from the activation server, not from GitHub: the repository is private
// and co-workers need no GitHub account. "Setup key maker (co-workers).cmd" puts it in %USERPROFILE%\Nerdy key maker\code;
// the desktop icon runs this file before the key maker, and it brings the latest files when the server has newer ones.
// GitHub sends them to the server each time main changes (.github/workflows/keymaker-files.yml, which runs
// scripts/update/publish-keymaker.mjs).
//
// The server gives them only to a computer that holds the team's locked key file: each request carries the file's
// fingerprint (teamFingerprint). A key maker tells the server the fingerprint of its file once it is unlocked (admin action
// "team-file", signed with the private key), so the server knows the file the team uses. The password is not needed to
// download, and the fingerprint opens nothing else: the files are the key maker's code, never a key.
//
//   node scripts/licence/teamfiles.mjs                  brings the latest key maker, if there is a newer one (never stops
//                                                       the key maker from opening: offline it only says so)
//   node scripts/licence/teamfiles.mjs --apply <file>   installs a download made by the setup, and writes the icon's launcher
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { basename, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { LOCKED_KEY, serverSettings } from "./folder.mjs";

/** the folder holding scripts/licence: the repository, or the setup's "code" folder */
export const CODE = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
/** the files a co-worker's key maker is made of, as paths from that folder (the same layout as the repository) */
export const TEAM_FILES = [
  "scripts/licence/keymaker.mjs",
  "scripts/licence/keymaker.html",
  "scripts/licence/signer.mjs",
  "scripts/licence/format.mjs",
  "scripts/licence/folder.mjs",
  "scripts/licence/issue.mjs",
  "scripts/licence/teamfiles.mjs",
  "scripts/licence/README.md",
  "licence-server/address.json",
  "src-tauri/icons/icon.ico",
];
/** the only paths a download may write (the server checks the same) */
export const TEAM_PATH = /^(scripts\/licence\/[A-Za-z0-9][A-Za-z0-9._-]{0,80}|licence-server\/address\.json|src-tauri\/icons\/icon\.ico)$/;
/** the desktop icon's launcher, next to the setup's "code" folder */
export const LAUNCHER = resolve(CODE, "..", "Open key maker.cmd");
const LAUNCHER_TEXT = [
  "@echo off",
  "rem Opens the Nerdy key maker (made by the setup). First brings the latest key maker from the activation server, when online.",
  "title Nerdy key maker",
  'set "PATH=%PATH%;%ProgramFiles%\\nodejs"',
  'cd /d "%~dp0code"',
  'node "scripts\\licence\\teamfiles.mjs"',
  'node "scripts\\licence\\keymaker.mjs"',
  "if errorlevel 1 pause",
  "",
].join("\r\n");

/**
 * The locked key file's fingerprint (64 hex digits). The setup works it out the same way in PowerShell: SHA-256 of these
 * fields of the file, one per line (UTF-8).
 */
export function teamFingerprint(lockedText) {
  const f = JSON.parse(lockedText);
  for (const k of ["publicKey", "salt", "iv", "tag", "data"]) if (typeof f[k] !== "string" || !f[k]) throw new Error("not a locked key file");
  return createHash("sha256").update(["nerdy-team-file-v1", f.publicKey, f.salt, f.iv, f.tag, f.data].join("\n"), "utf8").digest("hex");
}

/** this computer's key file's fingerprint, or null when there is no locked key file */
export function fingerprintHere() {
  if (!existsSync(LOCKED_KEY)) return null;
  return teamFingerprint(readFileSync(LOCKED_KEY, "utf8"));
}

/** the key maker's files in a repository, as the server takes them: {files: {path: base64}} */
export function packTeamFiles(repo = CODE) {
  const files = {};
  for (const p of TEAM_FILES) files[p] = readFileSync(resolve(repo, p)).toString("base64");
  return { files };
}

const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");

/** the id of the key maker here, from the server ("" when it did not come from the server); code/.keymaker.json holds
 *  {id, commit, at, files} of the last download */
export function installedId(root = CODE) {
  try {
    return String(JSON.parse(readFileSync(resolve(root, ".keymaker.json"), "utf8")).id ?? "");
  } catch {
    return "";
  }
}

/**
 * Installs a download from the server ({id, commit, at, files: {path: {data, sha256}}}) in `root`: every file checked
 * first (its path, its sha256), then each written next to its place and renamed over it, then the files of the last
 * download that are no longer in this one removed.
 */
export function applyBundle(bundle, root = CODE) {
  if (!bundle || typeof bundle !== "object" || !/^[0-9a-f]{16}$/.test(String(bundle.id)) || !bundle.files || typeof bundle.files !== "object") throw new Error("the download is not a key maker");
  const files = Object.entries(bundle.files).map(([path, f]) => {
    if (!TEAM_PATH.test(path) || typeof f?.data !== "string") throw new Error(`the download has a file it may not write: ${path}`);
    const bytes = Buffer.from(f.data, "base64");
    if (sha256(bytes) !== f.sha256) throw new Error(`the download is damaged (${path}): try again`);
    return [path, bytes];
  });
  for (const need of ["scripts/licence/keymaker.mjs", "scripts/licence/teamfiles.mjs", "scripts/licence/folder.mjs"]) {
    if (!files.some(([p]) => p === need)) throw new Error(`the download has no ${need}`);
  }
  let before = [];
  try {
    before = JSON.parse(readFileSync(resolve(root, ".keymaker.json"), "utf8")).files ?? [];
  } catch {}
  for (const [path, bytes] of files) {
    const to = resolve(root, path);
    mkdirSync(dirname(to), { recursive: true });
    writeFileSync(to + ".new", bytes);
    renameSync(to + ".new", to);
  }
  for (const old of before) {
    if (typeof old === "string" && TEAM_PATH.test(old) && !files.some(([p]) => p === old)) rmSync(resolve(root, old), { force: true });
  }
  const manifest = { id: bundle.id, commit: String(bundle.commit ?? ""), at: String(bundle.at ?? ""), files: files.map(([p]) => p) };
  writeFileSync(resolve(root, ".keymaker.json"), JSON.stringify(manifest, null, 2));
  return manifest;
}

/** writes the desktop icon's launcher when it is missing or not this one (a setup made before the server gave the files
 *  pulled from GitHub); only in a setup's "code" folder. -> true when written */
export function fixLauncher({ force = false } = {}) {
  if (basename(CODE) !== "code" || existsSync(resolve(CODE, "package.json"))) return false;
  if (!force && (!existsSync(LAUNCHER) || readFileSync(LAUNCHER, "utf8") === LAUNCHER_TEXT)) return false;
  writeFileSync(LAUNCHER, LAUNCHER_TEXT, "ascii");
  return true;
}

/** asks the server for a newer key maker and installs it -> a line to show */
export async function updateHere() {
  if (existsSync(resolve(CODE, "package.json"))) return "This is the repository: its key maker comes with git, not from the server.";
  let fp;
  try {
    fp = fingerprintHere();
  } catch {
    return "Key maker: the key file looks damaged; not checked for a newer version.";
  }
  if (!fp) return "Key maker: no key file yet; not checked for a newer version.";
  const server = serverSettings().server.replace(/\/+$/, "");
  if (!server) return "Key maker: no server address; not checked for a newer version.";
  const have = installedId();
  let r;
  try {
    r = await fetch(`${server}/v1/keymaker${have ? `?have=${have}` : ""}`, { headers: { "x-nerdy-team": fp }, signal: AbortSignal.timeout(20000) });
  } catch {
    return "Key maker: could not check for a newer version (no internet?).";
  }
  if (r.status === 204) return "Key maker: up to date.";
  if (r.status === 403) return "Key maker: the server does not know this key file yet (it learns it when a key maker is unlocked with it); not updated.";
  if (r.status === 404) return "Key maker: the server has no key maker files yet.";
  if (!r.ok) return `Key maker: the server could not answer (${r.status}); not updated.`;
  const m = applyBundle(await r.json());
  return `Key maker updated (${m.commit.slice(0, 7) || m.id}).`;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args[0] === "--apply") {
    // (the setup: a download it saved; any error stops the setup)
    try {
      const m = applyBundle(JSON.parse(readFileSync(args[1], "utf8")));
      fixLauncher({ force: true });
      console.log(`The key maker is installed (${m.commit.slice(0, 7) || m.id}).`);
    } catch (e) {
      console.error("Error: " + e.message);
      process.exit(1);
    }
  } else {
    // (the desktop icon: whatever happens, the key maker opens next)
    try {
      console.log(await updateHere());
    } catch (e) {
      console.log("Key maker: not updated: " + e.message);
    }
  }
}
