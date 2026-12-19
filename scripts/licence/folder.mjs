import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

// Where the private key and the list of keys sold live: OUTSIDE every git repo, so they are never committed or pushed.
// Default: the folder "licences" next to the repo folders (the workspace root). NERDY_LICENCES=<folder> chooses another.
const repo = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
export const LICENCES = process.env.NERDY_LICENCES ? resolve(process.env.NERDY_LICENCES) : resolve(repo, "../licences");
/** the key as keygen.mjs makes it (unprotected), until a password is set */
export const PRIVATE_KEY = resolve(LICENCES, "nerdy-private-key.pem");
/** the key locked with the seller's password (signer.mjs) */
export const LOCKED_KEY = resolve(LICENCES, "nerdy-private-key.locked.json");
export const SALES = resolve(LICENCES, "keys-issued.csv");
/** the activation server's own private key (serverkey.mjs), the value of its PROOF_KEY secret */
export const SERVER_KEY = resolve(LICENCES, "nerdy-server-key.txt");
/** the key maker's settings (the activation server's address) */
export const SETTINGS = resolve(LICENCES, "settings.json");

/**
 * The activation server's address: the team's one in licence-server/address.json (the app is built with the same file),
 * unless this computer set its own with the key maker's Server button (settings.json; empty = the team's).
 * NERDY_LICENCE_SERVER chooses another one for the tests and the practice setup. -> {server, own, team}
 */
export function serverSettings() {
  let saved = {};
  let team = "";
  try {
    saved = JSON.parse(readFileSync(SETTINGS, "utf8"));
  } catch {}
  try {
    team = JSON.parse(readFileSync(resolve(repo, "licence-server/address.json"), "utf8")).address ?? "";
  } catch {}
  return { server: process.env.NERDY_LICENCE_SERVER || saved.server || team, own: saved.server || "", team };
}

/** refuses a licences folder inside this repo (the private key must never be committed) */
export function checkOutsideRepo() {
  const inside = (LICENCES + sep).toLowerCase().startsWith((repo + sep).toLowerCase()) || LICENCES.toLowerCase() === repo.toLowerCase();
  if (inside || existsSync(resolve(LICENCES, ".git"))) {
    throw new Error(`${LICENCES} is inside a git repo: keep the licences folder outside every repo`);
  }
}
