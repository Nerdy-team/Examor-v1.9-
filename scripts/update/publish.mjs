// Builds a version of Nerdy for the updates, signs it with the team's update key and uploads it to the activation server,
// where it waits as "ready" until a team member releases it from the key maker (licence-server/src/worker.js "Updates").
// The GitHub build runs this (.github/workflows/build-update.yml); it also runs on a team computer (the launch installer).
//
//   node scripts/update/publish.mjs --version 1.0.1               build, sign, upload
//   node scripts/update/publish.mjs --version 1.0.0 --no-upload   build and sign only (the installer stays on this PC)
//   node scripts/update/publish.mjs --version 1.0.0 --upload-only <installer.exe>   upload one already built (its .sig next to it)
//   options: --server <address> (default: licence-server/address.json), --by <who> (shown in the key maker's history),
//            --commit <sha> (default: this checkout's), --out <folder> (copies the installer + .sig there)
//
// Secrets, from the environment (the GitHub build's secrets) or, on a team computer, from the licences folder next to
// the repo (never inside it):
//   TAURI_SIGNING_PRIVATE_KEY   the update key's text, or the path of its file   (else ../licences/nerdy-update.key)
//   NERDY_BUILD_TOKEN           the server's upload password (BUILD_TOKEN)       (else ../licences/build-token.txt)
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const LICENCES = resolve(REPO, "..", "licences");
const BUNDLE = join(REPO, "src-tauri/target/release/bundle/nsis");
export const VERSION_RE = /^(0|[1-9]\d{0,2})\.(0|[1-9]\d{0,2})\.(0|[1-9]\d{0,2})$/;

/** the arguments: --name value pairs and --flags */
export function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith("--")) throw new Error(`unexpected argument: ${a}`);
    const name = a.slice(2);
    if (["no-upload", "help"].includes(name)) out[name] = true;
    else {
      const v = argv[++i];
      if (v === undefined || v.startsWith("--")) throw new Error(`--${name} needs a value`);
      out[name] = v;
    }
  }
  return out;
}

/** the update key: the environment's (its text or a path), else the team computer's file; null when there is none */
export function signingKey(env = process.env) {
  if (env.TAURI_SIGNING_PRIVATE_KEY?.trim()) return env.TAURI_SIGNING_PRIVATE_KEY.trim();
  const file = join(LICENCES, "nerdy-update.key");
  return existsSync(file) ? file : null;
}

/** the server's upload password; null when there is none */
export function buildToken(env = process.env) {
  if (env.NERDY_BUILD_TOKEN?.trim()) return env.NERDY_BUILD_TOKEN.trim();
  const file = join(LICENCES, "build-token.txt");
  return existsSync(file) ? readFileSync(file, "utf8").trim() || null : null;
}

export const serverAddress = () => JSON.parse(readFileSync(join(REPO, "licence-server/address.json"), "utf8")).address.replace(/\/+$/, "");

/** builds the installer of this version, signed for the updates (key null: unsigned, only to check that it builds)
 *  -> {exe, sig} */
function build(version, key) {
  const config = { version, bundle: { createUpdaterArtifacts: !!key } };
  console.log(`Building Nerdy ${version} (next build, then the desktop app and its installer: several minutes)…`);
  // (node + the CLI's script, no shell: a shell on Windows would take the quotes out of the JSON)
  execFileSync(process.execPath, [join(REPO, "node_modules/@tauri-apps/cli/tauri.js"), "build", "--bundles", "nsis", "--config", JSON.stringify(config)], {
    cwd: REPO,
    stdio: "inherit",
    env: { ...process.env, NEXT_PUBLIC_OPEN_IN_BROWSER: "", TAURI_SIGNING_PRIVATE_KEY: key ?? "", TAURI_SIGNING_PRIVATE_KEY_PASSWORD: process.env.TAURI_SIGNING_PRIVATE_KEY_PASSWORD ?? "" },
  });
  const name = readdirSync(BUNDLE).find((f) => f === `Nerdy_${version}_x64-setup.exe`);
  if (!name) throw new Error(`no installer Nerdy_${version}_x64-setup.exe in ${BUNDLE}`);
  return { exe: join(BUNDLE, name), sig: join(BUNDLE, name + ".sig") };
}

/** uploads an installer and its signature -> the server's answer */
export async function upload({ server, version, exe, sig, token, commit = "", by = "" }) {
  if (!existsSync(sig)) throw new Error(`no signature next to the installer (${basename(sig)}): it was not built for the updates`);
  const signature = readFileSync(sig, "utf8").trim();
  const body = readFileSync(exe);
  const r = await fetch(`${server}/v1/build/${version}`, {
    method: "PUT",
    headers: { authorization: `Bearer ${token}`, "x-update-signature": signature, "x-sha256": createHash("sha256").update(body).digest("hex"), "x-commit": commit, "x-built-by": by || "github", "content-type": "application/octet-stream" },
    body,
  });
  const answer = await r.json().catch(() => ({ ok: false, error: `HTTP ${r.status}` }));
  if (!answer.ok) {
    const why = { "not-allowed": "the upload password (BUILD_TOKEN) is wrong", released: `version ${version} is already out: give the next number`, "bad-request": "the server refused the version number or the signature" }[answer.error];
    throw new Error(`the server refused the upload: ${why ?? answer.error}`);
  }
  return answer;
}

function commitHere() {
  try {
    return execFileSync("git", ["rev-parse", "HEAD"], { cwd: REPO, encoding: "utf8" }).trim();
  } catch {
    return "";
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help || !args.version) {
    console.log(readFileSync(fileURLToPath(import.meta.url), "utf8").split("\n").filter((l) => l.startsWith("//")).join("\n"));
    process.exit(args.help ? 0 : 1);
  }
  const version = args.version.trim();
  if (!VERSION_RE.test(version)) throw new Error(`"${version}" is not a version number like 1.0.1`);
  const server = (args.server ?? serverAddress()).replace(/\/+$/, "");
  const token = args["no-upload"] ? null : buildToken();
  if (!args["no-upload"] && !token) throw new Error("no upload password: set NERDY_BUILD_TOKEN, or put it in ../licences/build-token.txt");

  let files;
  if (args["upload-only"]) {
    const exe = resolve(args["upload-only"]);
    files = { exe, sig: exe + ".sig" };
  } else {
    const key = signingKey();
    if (!key && !args["no-upload"]) throw new Error("no update key: set TAURI_SIGNING_PRIVATE_KEY, or put it in ../licences/nerdy-update.key");
    if (!key) console.log("No update key: building WITHOUT the update signature (only to check that it builds).");
    files = build(version, key);
  }
  if (args.out) {
    mkdirSync(args.out, { recursive: true });
    for (const f of [files.exe, files.sig].filter((f) => existsSync(f))) copyFileSync(f, join(args.out, basename(f)));
    console.log(`Installer copied to ${resolve(args.out)}`);
  }
  if (args["no-upload"]) return console.log(`Built and signed: ${files.exe}`);
  const answer = await upload({ server, version, ...files, token, commit: args.commit ?? commitHere(), by: args.by ?? "" });
  console.log(`Nerdy ${version} uploaded to ${server} (${(answer.size / 1048576).toFixed(1)} MB, sha256 ${answer.sha256}).`);
  console.log("It waits as READY: release it from the key maker (test keys first, then everyone).");
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    console.error("Error: " + e.message);
    process.exit(1);
  });
}
