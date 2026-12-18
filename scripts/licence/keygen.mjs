// Makes the Nerdy signing key pair. Run ONCE, ever: every key sold is signed by this private key, and every copy of the app
// only accepts keys signed by it. A new pair would make every key already sold stop working.
//
//   node scripts/licence/keygen.mjs
//
// Writes the private key to ../licences/nerdy-private-key.pem (outside the repos; back it up, keep it secret) and prints the
// public key's 32 bytes for PUBLIC_KEY in src-tauri/src/licence.rs.
import { generateKeyPairSync } from "node:crypto";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { LICENCES, LOCKED_KEY, PRIVATE_KEY, checkOutsideRepo } from "./folder.mjs";

checkOutsideRepo();
if (existsSync(PRIVATE_KEY) || existsSync(LOCKED_KEY)) {
  console.error(`There is already a private key: ${PRIVATE_KEY}\nA new one would make every key sold stop working. Nothing was changed.`);
  process.exit(1);
}
mkdirSync(LICENCES, { recursive: true });
const { publicKey, privateKey } = generateKeyPairSync("ed25519");
writeFileSync(PRIVATE_KEY, privateKey.export({ type: "pkcs8", format: "pem" }), { flag: "wx" });
const raw = publicKey.export({ format: "der", type: "spki" }).subarray(-32);
console.log(`Private key written: ${PRIVATE_KEY}`);
console.log("Back it up now (a USB key and one other place). Without it no new key can be made.\n");
console.log("PUBLIC_KEY for src-tauri/src/licence.rs:");
console.log(`[${[...raw].map((b) => `0x${b.toString(16).padStart(2, "0")}`).join(", ")}]`);
