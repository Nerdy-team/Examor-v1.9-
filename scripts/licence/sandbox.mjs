// The licence practice setup: the key maker, a local activation server and the desktop app, all on THROWAWAY test keys,
// to try by hand what a seller and a teacher do. The real keys (../licences) and the real server are never used.
//
//   npm run licence:sandbox              everything (the app is a development build: the first start takes minutes)
//   npm run licence:sandbox -- --no-app  only the key maker and the server
//   npm run licence:sandbox -- --reset   start again from nothing (new test keys, empty list, empty server)
//
// Its files are in ../licences-test (NERDY_SANDBOX=<folder> chooses another): the test private key (password below), the
// test server key, the list of keys made, the server's database. While it runs, commands typed in the terminal stop or
// start the server (offline), open the app as a pretend second computer, reopen the key maker.
import { execFileSync, spawn } from "node:child_process";
import { createPrivateKey, createPublicKey, generateKeyPairSync } from "node:crypto";
import { existsSync, mkdirSync, openSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve, sep } from "node:path";
import { createInterface } from "node:readline";
import { REPO, TAURI, localServer, nextDev, stop } from "./test/common.mjs";

const args = process.argv.slice(2);
const SANDBOX = process.env.NERDY_SANDBOX ? resolve(process.env.NERDY_SANDBOX) : resolve(REPO, "../licences-test");
const PASSWORD = "test password";
const SERVER_PORT = 8790;
const APP_PORT = 3010;
const IDENTITY = "com.examor.licencetest";
// tauri dev names the program after mainBinaryName (Nerdy.exe); a plain cargo build leaves app.exe.
const exe = () => ["Nerdy.exe", "app.exe"].map((n) => join(REPO, "src-tauri/target/debug", n)).find(existsSync) ?? join(REPO, "src-tauri/target/debug/Nerdy.exe");
const LOCKED = join(SANDBOX, "nerdy-private-key.locked.json");
const SERVER_KEY = join(SANDBOX, "nerdy-server-key.txt");
const children = new Set();
let server = null;
const say = (s = "") => console.log(s);

if ((SANDBOX + sep).toLowerCase().startsWith((REPO + sep).toLowerCase())) throw new Error(`${SANDBOX} is inside the repo: choose a folder outside it`);
if (resolve(SANDBOX) === resolve(REPO, "../licences")) throw new Error("the practice setup never uses the real licences folder");

// ---- the test keys (made once) ----
if (args.includes("--reset") && existsSync(SANDBOX)) {
  rmSync(SANDBOX, { recursive: true, force: true });
  say("Practice setup reset: new test keys, empty list, empty server.");
}
if (!existsSync(LOCKED)) {
  mkdirSync(SANDBOX, { recursive: true });
  process.env.NERDY_LICENCES = SANDBOX; // before signer.mjs is loaded: it reads the folder once
  execFileSync("node", [join(REPO, "scripts/licence/keygen.mjs")], { env: { ...process.env }, stdio: "ignore" });
  const { setPassword } = await import("./signer.mjs");
  setPassword(PASSWORD);
  writeFileSync(SERVER_KEY, generateKeyPairSync("ed25519").privateKey.export({ format: "der", type: "pkcs8" }).toString("base64") + "\n");
  writeFileSync(
    join(SANDBOX, "README.txt"),
    `TEST KEYS ONLY - made by scripts/licence/sandbox.mjs for the licence practice setup.\r\nKeys made here work only in a development build of Nerdy started by that setup, never in a real copy.\r\nPassword of the test key maker: ${PASSWORD}\r\nDelete this folder (or run npm run licence:sandbox -- --reset) to start again.\r\n`,
  );
}
writeFileSync(join(SANDBOX, "settings.json"), JSON.stringify({ server: `http://127.0.0.1:${SERVER_PORT}` }, null, 2));
const masterHex = JSON.parse(readFileSync(LOCKED, "utf8")).publicKey;
const proofKey = readFileSync(SERVER_KEY, "utf8").trim();
const serverHex = createPublicKey(createPrivateKey({ key: Buffer.from(proofKey, "base64"), format: "der", type: "pkcs8" }))
  .export({ format: "der", type: "spki" })
  .subarray(-32)
  .toString("hex");
const testEnv = { NERDY_TEST_MASTER: masterHex, NERDY_TEST_SERVER: serverHex };

try {
  if ((await fetch(`http://127.0.0.1:${SERVER_PORT}/`, { signal: AbortSignal.timeout(1500) })).ok) {
    say("The practice setup is already running (in another terminal). Type its commands there.");
    process.exit(1);
  }
} catch {}

function cleanup() {
  for (const c of children) stop(c);
  server?.stop();
}
process.on("exit", cleanup);
process.on("SIGINT", () => process.exit(0));

// ---- the server ----
say("Starting the local activation server…");
server = await localServer({ masterHex, proofKey, data: join(SANDBOX, "server-data"), port: SERVER_PORT });

// ---- the key maker ----
function openKeyMaker() {
  const km = spawn("node", [join(REPO, "scripts/licence/keymaker.mjs")], {
    env: { ...process.env, NERDY_LICENCES: SANDBOX, NERDY_LICENCE_SERVER: server.url, NERDY_KEYMAKER_LABEL: "TEST KEYS" },
    stdio: "ignore",
  });
  children.add(km);
  km.on("exit", () => children.delete(km));
}
openKeyMaker();

// ---- the app ----
let tauriDev = null;
const appLog = join(SANDBOX, "app.log");
async function startApp() {
  say(`Starting the page server on localhost:${APP_PORT}…`);
  const next = await nextDev(APP_PORT, { NEXT_PUBLIC_LICENCE_IN_DEV: "1", NEXT_PUBLIC_LICENCE_SERVER: server.url });
  children.add(next);
  const conf = join(SANDBOX, "tauri.sandbox.json");
  writeFileSync(conf, JSON.stringify({ identifier: IDENTITY, build: { devUrl: `http://localhost:${APP_PORT}`, beforeDevCommand: "" } }, null, 2));
  say(`Building and opening the app (the first time takes several minutes; progress in ${appLog})…`);
  const log = openSync(appLog, "w");
  tauriDev = spawn("node", [TAURI, "dev", "--config", conf], { cwd: REPO, env: { ...process.env, ...testEnv }, stdio: ["ignore", log, log] });
  children.add(tauriDev);
  tauriDev.on("exit", () => {
    children.delete(tauriDev);
    tauriDev = null;
    say('The app was closed. Type "app" to open it again.');
  });
}
/** another window of the app (needs the build made by startApp), as this computer or as a pretend one */
function openApp(machine) {
  if (!existsSync(exe())) return say("The app is not built yet: wait for the first window.");
  const env = { ...process.env, ...testEnv };
  if (machine) env.NERDY_TEST_MACHINE = machine;
  const app = spawn(exe(), [], { cwd: dirname(exe()), env, stdio: "ignore" });
  children.add(app);
  app.on("exit", () => children.delete(app));
  say(machine ? `Opened the app as pretend computer "${machine}" (its own licence).` : "Opened the app again as this computer.");
}
if (!args.includes("--no-app")) await startApp();

say(`
------------------------------------------------------------------
 Nerdy licence practice setup - TEST KEYS ONLY
------------------------------------------------------------------
 Key maker     its own window, marked TEST KEYS. Password: ${PASSWORD}
 Server        ${server.url} (local; data in ${join(SANDBOX, "server-data")})
 App           ${args.includes("--no-app") ? "not started (--no-app)" : "opens by itself once built, on the activation screen"}

 Try: Generate key in the key maker, Copy key, paste it in the app.

 Commands (type one, then Enter):
   off / on      stop / start the server (to try without internet)
   app B         open the app as pretend computer "B" (another teacher's PC)
   app           open the app as this computer
   keymaker      open the key maker window again
   quit          stop everything (or Ctrl+C)

 Nothing here uses your real keys or the real server.
------------------------------------------------------------------`);

const rl = createInterface({ input: process.stdin });
rl.on("line", async (line) => {
  const [cmd, ...rest] = line.trim().split(/\s+/);
  try {
    if (cmd === "off") {
      server.stop();
      say("Server stopped: the app and the key maker now see no internet.");
    } else if (cmd === "on") {
      await server.start();
      say("Server running again.");
    } else if (cmd === "app") {
      if (!rest.length && !tauriDev && !args.includes("--no-app") && !existsSync(exe())) await startApp();
      else openApp(rest.join(" "));
    } else if (cmd === "keymaker") {
      openKeyMaker();
    } else if (cmd === "quit" || cmd === "exit") {
      process.exit(0);
    } else if (cmd) say("Commands: off, on, app, app <name>, keymaker, quit");
  } catch (e) {
    say("Could not: " + e.message);
  }
});
