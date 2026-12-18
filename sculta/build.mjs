// Builds every sculta/models/*.sculta into public/models/sculta/<name>.glb
// plus a 4-view preview in sculta/previews/<name>.png.
//   npm run models:sculta              -> all models
//   npm run models:sculta -- rack      -> only sculta/models/rack.sculta
// Sculta (GPL-3.0) is a dev tool only: the app loads the .glb files, never the engine.
import { spawnSync } from "node:child_process";
import { mkdirSync, readdirSync } from "node:fs";
import { dirname, join, basename } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = dirname(here);
const srcDir = join(here, "models");
const outDir = join(root, "public", "models", "sculta");
const previewDir = join(here, "previews");
const cli = join(root, "node_modules", "sculta-3d", "bin", "sculta.mjs");

mkdirSync(outDir, { recursive: true });
mkdirSync(previewDir, { recursive: true });

const wanted = process.argv.slice(2);
const files = readdirSync(srcDir)
  .filter((f) => f.endsWith(".sculta"))
  .filter((f) => wanted.length === 0 || wanted.includes(basename(f, ".sculta")));

if (files.length === 0) {
  console.error(wanted.length ? `No model named: ${wanted.join(", ")}` : "No .sculta files in sculta/models");
  process.exit(1);
}

let failed = 0;
for (const f of files) {
  const name = basename(f, ".sculta");
  const r = spawnSync(
    process.execPath,
    [cli, "eval", "--strict", "--scene",
      "--out", join(outDir, `${name}.glb`),
      "--render", join(previewDir, `${name}.png`),
      join(srcDir, f)],
    { encoding: "utf-8" },
  );
  process.stdout.write(`\n== ${name} ==\n${r.stdout}${r.stderr}`);
  if (r.status !== 0) failed++;
}
console.log(`\n${files.length - failed}/${files.length} built -> public/models/sculta/`);
process.exit(failed ? 1 : 0);
