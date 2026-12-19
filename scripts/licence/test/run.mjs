// Runs the licence tests one after the other and sums them up. Throwaway keys only: the real keys and server are never used.
//   npm run test:licence                     the app's licence code (vitest + cargo), the server, the key maker (keys and
//                                            updates), the team
//   npm run test:licence -- --desktop        + the real desktop app, a real installed copy updating itself, the updates'
//                                            build script (Windows, builds them: several minutes)
//   npm run test:licence -- --only team,server
//   npm run test:licence -- --shots <folder> screenshots of the key maker, the team and the app
import { spawnSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { REPO } from "./common.mjs";

const args = process.argv.slice(2);
const opt = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : null);
const shots = opt("--shots") ? resolve(opt("--shots")) : null;
if (shots) mkdirSync(shots, { recursive: true });
const withShots = shots ? ["--shots", shots] : [];
const npx = process.platform === "win32" ? "npx.cmd" : "npx";

const ALL = [
  ["app", "the app's licence code (vitest app/_licence)", npx, ["vitest", "run", "app/_licence", "app/_update"], { shell: process.platform === "win32" }],
  ["rust", "the desktop side's licence check (cargo test licence)", "cargo", ["test", "--manifest-path", join(REPO, "src-tauri/Cargo.toml"), "--lib", "licence"]],
  ["server", "the activation server", "node", [join(REPO, "scripts/licence/test/server.e2e.mjs")]],
  ["updates", "the server's update service (releases, test keys first, stop, live link)", "node", [join(REPO, "scripts/licence/test/updates.e2e.mjs")]],
  ["keymaker", "the key maker", "node", [join(REPO, "scripts/licence/test/keymaker.e2e.mjs"), ...withShots]],
  ["keymaker-updates", "the key maker's Updates tab (Build through a pretend GitHub, test keys first, everyone, stop)", "node", [join(REPO, "scripts/licence/test/keymaker-updates.e2e.mjs"), ...withShots]],
  ["keymaker-setup", "the co-workers' key maker from the server (GitHub's upload, the real setup, the desktop icon's update)", "node", [join(REPO, "scripts/licence/test/keymaker-setup.e2e.mjs")]],
  ["team", "two team computers sharing the list", "node", [join(REPO, "scripts/licence/test/team.e2e.mjs"), ...withShots]],
  ["desktop", "the real desktop app, two pretend computers", "node", [join(REPO, "scripts/licence/test/desktop.e2e.mjs"), ...withShots]],
  ["desktop-update", "a real installed test copy updating itself and going back", "node", [join(REPO, "scripts/licence/test/update-desktop.e2e.mjs")]],
  ["build-publish", "the updates' build script: a real release build uploaded to a local server", "node", [join(REPO, "scripts/licence/test/publish.e2e.mjs")]],
];
const only = opt("--only")?.split(",");
// the long ones (they build the app): only with --desktop
const LONG = ["desktop", "desktop-update", "build-publish"];
const chosen = ALL.filter(([name]) => (only ? only.includes(name) : !LONG.includes(name) || args.includes("--desktop")));
if (!chosen.length) {
  console.log("Nothing to run. Names: " + ALL.map(([n]) => n).join(", "));
  process.exit(1);
}

const results = [];
for (const [name, what, cmd, cmdArgs, extra] of chosen) {
  console.log(`\n=== ${name}: ${what}`);
  const start = Date.now();
  const r = spawnSync(cmd, cmdArgs, { cwd: REPO, stdio: "inherit", ...extra });
  results.push([name, r.status === 0, Math.round((Date.now() - start) / 1000)]);
}
console.log("\n=== Summary");
for (const [name, good, secs] of results) console.log(`  ${good ? "OK  " : "FAIL"}  ${name.padEnd(16)} ${secs} s`);
if (!args.includes("--desktop") && !only) console.log("  (the desktop app test is left out: add --desktop)");
if (shots) console.log(`  screenshots in ${shots}`);
process.exit(results.every(([, good]) => good) ? 0 : 1);
