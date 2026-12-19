// Sends the key maker's files (scripts/licence/teamfiles.mjs TEAM_FILES) to the activation server, where the co-workers'
// setup and desktop icon take them. GitHub runs it each time main changes (.github/workflows/keymaker-files.yml).
//
//   node scripts/update/publish-keymaker.mjs [--server <address>] [--by <who>] [--commit <sha>]
//   npm run keymaker:publish
//
// The upload password: NERDY_BUILD_TOKEN (the GitHub secret), else ../licences/build-token.txt. On GitHub without the
// secret it only warns (the repo can be pushed before the updates are set up).
import { execFileSync } from "node:child_process";
import { packTeamFiles } from "../licence/teamfiles.mjs";
import { REPO, buildToken, parseArgs, serverAddress } from "./publish.mjs";

function commitHere() {
  try {
    return execFileSync("git", ["rev-parse", "HEAD"], { cwd: REPO, encoding: "utf8" }).trim();
  } catch {
    return "";
  }
}

/** PUT /v1/keymaker -> the server's answer {ok, id, commit, at, files, size}; throws with a clear message */
export async function sendTeamFiles({ server, token, commit = "", by = "" }) {
  const r = await fetch(`${server.replace(/\/+$/, "")}/v1/keymaker`, {
    method: "PUT",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json", "x-commit": commit, "x-built-by": by || "github" },
    body: JSON.stringify(packTeamFiles(REPO)),
  });
  let answer = {};
  try {
    answer = await r.json();
  } catch {}
  if (r.status === 403) throw new Error("the server refused the upload password (BUILD_TOKEN on the server, NERDY_BUILD_TOKEN here)");
  if (r.status === 404) throw new Error("the server does not take the key maker's files yet: deploy it (licence-server/README.md)");
  if (!r.ok || !answer.ok) throw new Error(`the server could not take them (${r.status} ${answer.error ?? ""})`);
  return answer;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const token = buildToken();
  if (!token) {
    if (process.env.GITHUB_ACTIONS) {
      console.log("::warning::NERDY_BUILD_TOKEN is not set in the repository's secrets: the key maker's files were not sent (scripts/update/README.md).");
      return;
    }
    throw new Error("no upload password: set NERDY_BUILD_TOKEN, or put it in ../licences/build-token.txt");
  }
  const server = (args.server ?? serverAddress()).replace(/\/+$/, "");
  const a = await sendTeamFiles({ server, token, commit: args.commit ?? process.env.GITHUB_SHA ?? commitHere(), by: args.by ?? "" });
  console.log(`The key maker's files are on ${server}: ${a.files} files, ${(a.size / 1024).toFixed(0)} KB, id ${a.id} (${a.commit.slice(0, 7) || "no commit"}).`);
  console.log("The co-workers' key makers take them the next time they open.");
}

if (process.argv[1] && process.argv[1].replace(/\\/g, "/").endsWith("scripts/update/publish-keymaker.mjs")) {
  main().catch((e) => {
    console.error("Error: " + e.message);
    process.exit(1);
  });
}
