// Makes the activation server's own signing key pair. Run ONCE, ever: the server signs every activation proof with it, and
// every copy of the app only trusts proofs signed by it (its public half is SERVER_PUBLIC in src-tauri/src/licence.rs).
//
//   node scripts/licence/serverkey.mjs
//
// Writes ../licences/nerdy-server-key.txt (the private half, PKCS#8 in base64: the value of the server's PROOF_KEY secret,
// see licence-server/README.md; keep it with the private key's backup) and prints the public half's 32 bytes.
import { generateKeyPairSync } from "node:crypto";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { LICENCES, SERVER_KEY, checkOutsideRepo } from "./folder.mjs";

checkOutsideRepo();
if (existsSync(SERVER_KEY)) {
  console.error(`There is already a server key: ${SERVER_KEY}\nA new one would stop every activated copy of the app. Nothing was changed.`);
  process.exit(1);
}
mkdirSync(LICENCES, { recursive: true });
const { publicKey, privateKey } = generateKeyPairSync("ed25519");
writeFileSync(SERVER_KEY, privateKey.export({ type: "pkcs8", format: "der" }).toString("base64") + "\n", { flag: "wx" });
const raw = publicKey.export({ format: "der", type: "spki" }).subarray(-32);
console.log(`Server key written: ${SERVER_KEY}`);
console.log("SERVER_PUBLIC for src-tauri/src/licence.rs:");
console.log(`[${[...raw].map((b) => `0x${b.toString(16).padStart(2, "0")}`).join(", ")}]`);
