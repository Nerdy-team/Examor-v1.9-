# Building Nerdy updates

A new version goes out in three steps:

1. **Build.** GitHub builds the branch `main` on a Windows machine
   (`.github/workflows/build-update.yml` runs `scripts/update/publish.mjs`). The installer is signed with the team's
   update key and uploaded to the activation server, where it waits as **READY**. Nobody gets it yet.
2. **Test.** A team member releases it to the **test keys** from the key maker, tries it on a test copy, and ticks
   **Tested OK**.
3. **Everyone.** Released to everyone: every open Nerdy shows the update bar within seconds, the others when they start.
   **Stop** takes a bad version back (the copies that installed it are sent back to the previous version).

How the app and the server do it: `ARCHITECTURE.md`, "Updates"; the server's side: `licence-server/README.md`.

## Setting it up (once)

On GitHub (github.com/Nerdy-team/Examor-v1.9- → Settings → Secrets and variables → Actions → New repository secret):

| Name | Value |
|---|---|
| `TAURI_SIGNING_PRIVATE_KEY` | the whole text of `licences/nerdy-update.key` |
| `NERDY_BUILD_TOKEN` | the text of `licences/build-token.txt` (also sends the co-workers' key maker) |

On the server (in `licence-server`; the installers are kept in its free KV namespace, nothing to turn on): give it the same upload password and a GitHub token for the Build
button (`licence-server/README.md`, "Turning on the updates"): `npx wrangler secret put BUILD_TOKEN` (paste the text of
`licences/build-token.txt`) and `npx wrangler secret put GITHUB_TOKEN` (a fine-grained token, this repo only, Actions:
Read and write).

The `licences` folder sits next to the repo, never inside it. Keep a copy of `nerdy-update.key` on a USB stick: every
copy of Nerdy sold accepts only updates signed with it.

## Building a version

- **From the key maker** (Updates tab → **Build 1.0.x**): the button shows the next number (tick *Bigger update* for
  the next `1.x.0`); the server asks GitHub to build `main` with it and keeps the number, so two people never build the
  same one. The build shows above the list (waiting, building, failed, with a link to GitHub) and becomes a READY
  line about 20 minutes later. Open a line to write its notes (Arabic, French, English), tick *Required*, release it
  to the test keys, tick *Tested OK*, release it to everyone, or Stop it. Every step is in its history, with the
  computer that did it.
- **By hand on GitHub**: Actions → *Build Nerdy update* → *Run workflow*. Give the next version number (each build a new
  one, like `1.0.1`, then `1.0.2`; a bigger change `1.1.0`) and your name. *Only check that it builds* builds without
  uploading (it also works before the secrets are set).
- **On a team computer** with Node, Rust and the repo on `main`, and the `licences` folder next to it:
  `npm run update:publish -- --version 1.0.1`

A number already released is refused (give the next one); a number still READY may be built again.

## The launch installer (1.0.0)

The installer sold at launch must be signed too, and uploaded, so a stopped update has a version to go back to:

    git checkout main
    npm run update:publish -- --version 1.0.0 --out ../launch-installer

The folder `../launch-installer` then holds `Nerdy_1.0.0_x64-setup.exe` (the one to give teachers) and its `.sig`.
Release 1.0.0 to the test keys, tick Tested OK, then release it to everyone: copies already on 1.0.0 see nothing, and it
becomes the version to go back to.

## The co-workers' key maker

`.github/workflows/keymaker-files.yml` sends the key maker's files (the list is `TEAM_FILES` in
`scripts/licence/teamfiles.mjs`) to the server each time they change on `main`, with the same `NERDY_BUILD_TOKEN`; the
co-workers' desktop icons take them from there. By hand: `npm run keymaker:publish`. Before the secret is set the run
only warns. How the setup works: `scripts/licence/README.md`.

## Tests

- `node scripts/licence/test/publish.e2e.mjs`: this script, as GitHub runs it: a real release build at a test version with
  a throwaway key, uploaded to a local server (several minutes; `--upload-only <installer>` reuses one).
- `node scripts/licence/test/updates.e2e.mjs`: the server's update service (with a pretend GitHub for Build).
- `node scripts/licence/test/keymaker-updates.e2e.mjs`: the key maker's Updates tab, from Build to Stop.
- `node scripts/licence/test/keymaker-setup.e2e.mjs`: the co-workers' key maker: GitHub's upload, the real setup in a
  throwaway home, the desktop icon's update.
- `node scripts/licence/test/update-desktop.e2e.mjs`: a real installed test copy updating itself and going back.
