// Makes a licence key from the terminal. (The key maker does the same in a window: double-click "Nerdy key maker.cmd" in
// the licences folder, or run node scripts/licence/keymaker.mjs.) Works offline: the key is tied to the teacher's computer
// when they activate it in Nerdy (licence-server/).
//
//   node scripts/licence/issue.mjs --name "Ahmed Benali" [--phone 0555... --wilaya Oran --school ... --subject Physics
//                                  --level ... --payment BaridiMob --amount 2900 --receipt ... --contact ... --note ...]
//                                  [--from 2026-12-22] [--months 12 | --until 2027-12-22] [--renew <key id>] [--test] [--no-record]
//
// --name     written in the key, shown in the app ("Licensed to …"); at most 60 bytes (about 30 Arabic letters)
// --from     the day of purchase (default: today); --months the length (default 12); --until sets the last day instead
// --renew    the id of the key being renewed (16 hex digits, in keys-issued.csv): the new key keeps it, so it works on the
//            computer the old one is activated on
// the others are kept only in keys-issued.csv, to find the teacher again
// --test       a test key: kept in keys-issued.csv marked as one (the key maker's Test keys list); it works like any key
// --no-record  written nowhere (it still works like any key: the key maker cannot track or block it by name)
//
// Asks for the private key's password (or reads NERDY_KEY_PASSWORD). Prints the key to send.
import { createInterface } from "node:readline";
import { parseArgs } from "node:util";
import { SALES } from "./folder.mjs";
import { INFO, issueKey, keyFileState, unlockKey } from "./signer.mjs";

const { values: a } = parseArgs({
  options: {
    name: { type: "string" },
    ...Object.fromEntries(INFO.map((k) => [k, { type: "string", default: "" }])),
    from: { type: "string" },
    months: { type: "string", default: "12" },
    until: { type: "string" },
    renew: { type: "string" },
    test: { type: "boolean", default: false },
    "no-record": { type: "boolean", default: false },
  },
});
if (!a.name) {
  console.error('Usage: node scripts/licence/issue.mjs --name "Teacher name" [--phone ... --wilaya ... --note ...] [--from YYYY-MM-DD] [--months 12 | --until YYYY-MM-DD] [--renew <key id>] [--test] [--no-record]');
  process.exit(1);
}
const state = keyFileState();
if (state === "missing") {
  console.error("No private key in the licences folder (run keygen.mjs once, or set NERDY_LICENCES to the folder that holds it).");
  process.exit(1);
}

/** reads a line without showing it */
function askHidden(question) {
  return new Promise((done) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    rl._writeToOutput = (s) => rl.output.write(s.startsWith(question) ? question : "");
    rl.question(question, (answer) => {
      rl.close();
      process.stdout.write("\n");
      done(answer);
    });
  });
}

const password = state === "locked" ? (process.env.NERDY_KEY_PASSWORD ?? (await askHidden("Password: "))) : "";
let privateKey;
try {
  privateKey = unlockKey(password);
} catch (e) {
  console.error(e.message === "wrong password" ? "Wrong password. Nothing was made." : e.message);
  process.exit(1);
}
const info = Object.fromEntries(INFO.map((k) => [k, a[k]]));
const k = issueKey(privateKey, { name: a.name, ...info, id: a.renew, from: a.from, months: a.months, until: a.until, test: a.test, record: !a["no-record"] });

console.log(`Name:      ${k.name}`);
console.log(`Key id:    ${k.id}${a.renew ? " (renewal: works on the same computer)" : ""}`);
console.log(`Works:     ${k.from} to ${k.until} (then 14 days of grace)`);
console.log(k.recorded ? `Recorded:  ${SALES}${k.test ? " (a test key)" : ""}\n` : "Recorded:  no (--no-record)\n");
if (state === "plain") console.log("(The private key has no password yet: open the key maker once to set one.)\n");
console.log(k.key);
