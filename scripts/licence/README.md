# Licence keys: the key maker

Nerdy needs a licence key. Keys are made by the **key maker**, a small window that runs only on the computer it is opened on. The whole system (key format, activation server, app side) is described in `ARCHITECTURE.md`, section "Licence keys".

## Setting up a team member's computer

Everyone on the team uses the same key maker with the same private key. The list of teachers is shared through the activation server.

**One click (easiest).** Copy `scripts\licence\Setup key maker (co-workers).cmd` and your `licences\nerdy-private-key.locked.json` onto a USB stick. On the co-worker's computer, double-click the setup on the stick. It installs Node.js if it is missing (Windows may ask for permission), puts the key file in `%USERPROFILE%\Nerdy key maker\licences`, downloads the key maker from the activation server and makes a **Nerdy key maker** icon on the desktop. Then give them the password in person. No Git and no GitHub account are needed: the repository can be private.

- The server gives the key maker only to a computer that holds the team's key file (it sends the file's fingerprint, `teamfiles.mjs`). It learns the file when a key maker is unlocked with it, so **open your own key maker once** (with this version or later) before the first setup, and again after a password change.
- The icon brings the latest key maker from the server each time it opens (offline it opens the one it has). GitHub sends the key maker's files to the server each time they change on `main` (`.github/workflows/keymaker-files.yml`; `npm run keymaker:publish` sends them by hand). The Updates tab says which one the co-workers get.
- After a password change, run the setup again with the new key file on the stick: it replaces the old one.
- A computer set up when the key maker came from GitHub switches by itself: its key maker rewrites the icon's launcher the next time it opens. Running the setup again does the same and removes the old GitHub copy.

**By hand:**

1. Install Node.js (version 22 or later) and clone this repository.
2. Next to the repository folder, make a folder named `licences`. For example:

   ```
   Documents\nerdy\Examor-redesign   <- the repository
   Documents\nerdy\licences          <- the private key, never inside a repository
   ```

3. Put the locked key file `nerdy-private-key.locked.json` in `licences`. Get it in person (USB stick) from whoever holds it. Get the password in person too, never by message. The file is useless without the password.
4. Open the key maker: double-click `scripts\licence\Nerdy key maker.cmd`, or run `npm run keymaker`.
5. Type the password. The activation server's address comes from `licence-server/address.json` in the repository (the same file the app is built with), so nothing else needs setting. **Server** (top right) only sets a different address for this computer; leave it empty to follow the file.

A `licences` folder somewhere else also works: set `NERDY_LICENCES=<folder>`. The key maker refuses a folder inside a git repository, so the key can never be committed.

## How the team's list works

- **Generate key works offline.** The new line goes into `licences\keys-issued.csv` on this computer.
- **Refresh** (it also runs after each new key and each change of info) sends the lines made or changed here to the server and brings back everyone's lines. A line not shared yet is announced above the list.
- When the same teacher's info is changed on two computers, the latest change wins.
- `keys-issued.csv` is this computer's copy of the list: it can be opened in Excel (close Excel before making a key).
- Free, Block and History act on the server, so they need internet.

## Test keys

- Tick **Test key** before **Generate key** for a key made to try Nerdy (a demo, a co-worker, a teacher's trial). It works exactly like a sold key, so it is kept: in the **Test keys** tab, not with the teachers. The number on the tab is how many there are; the chips above the list count how many are activated, ending soon, ended or blocked.
- A test key has every action of a teacher's key: Copy, Renew (the renewal stays a test key unless you untick the box), Edit info, Free, Block, History, Delete (to the Bin, marked **Test**).
- **Move to Teachers** (in an open test key) moves it to the Teachers list, for example when the teacher buys; **Mark as test key** moves a teacher's key the other way. A renewed key moves with all its lines.
- Test keys are shared with the team like the Teachers list (the mark travels in the line's info: the server needs no change). A co-worker's key maker must be up to date to show them apart: the desktop icon updates it when it opens.
- Test keys made before this existed were not kept anywhere, so they are not in the list. Pasting one in **Check a key** shows whether it is activated.
- `issue.mjs --test` makes a test key from the terminal; `--no-record` still writes nothing (the automatic tests use it).

## Deleting a key (the Bin)

- **Delete** (in a teacher's open line) puts the key in the **Bin** tab and stops it working: if Nerdy is open and online on the teacher's computer it loses the licence within seconds, otherwise at its next start online. A renewed key goes to the Bin with its older lines (one key, one teacher).
- **Restore** brings it back to Teachers and makes it work again; the teacher pastes the key into Nerdy again.
- **Delete forever** (or **Empty bin**) keeps nothing about the teacher, on any computer, and the key never works again. It cannot be undone.
- The Bin is shared with the team like the list. Deleted offline, the key stops working once this computer is online again.
- **Block** also reaches an open Nerdy within seconds now.

## Files in `licences` (outside every repository)

| File | What | Who has it |
| --- | --- | --- |
| `nerdy-private-key.locked.json` | the private key that signs the keys, locked with the password | every team member, plus a backup |
| `nerdy-private-key.pem` | the same key before a password is set (`keygen.mjs`); setting the password replaces it | nobody, once the password is set |
| `nerdy-server-key.txt` | the activation server's own key (its `PROOF_KEY` secret) | only whoever deploys the server, plus a backup |
| `keys-issued.csv` | this computer's copy of the list of teachers | made by the key maker |
| `settings.json` | this computer's own server address, if one was set with **Server** | made by the key maker |

Never make a new private key or server key: every key already sold, and every copy of Nerdy already installed, depends on them.

## Changing the password

**Change password** (top right, once unlocked) asks for the current password and the new one twice, then locks the same private key again with the new password. Keys already sold and installed copies of Nerdy are not affected.

Copies of `nerdy-private-key.locked.json` on other computers still open with the old password. When someone leaves the team: change the password, then give the new file and the new password, in person, to each member who stays, and ask them to replace their file. Keep your backup up to date with the new file.

## Trying it out: the practice setup (test keys)

Double-click `scripts\licence\Licence practice (test keys).cmd`, or run `npm run licence:sandbox`. It starts, on this computer only:

- the key maker, marked **TEST KEYS** (password `test password`);
- a local activation server (`http://127.0.0.1:8790`);
- the desktop app, on its activation screen. It is a development build, so the first start takes a few minutes.

Make a key, copy it, paste it in the app. Then type commands in the terminal window:

| Command | What it does |
| --- | --- |
| `off` / `on` | stops / starts the server, to see what happens without internet |
| `app B` | opens the app as a pretend second computer "B", with its own licence (try the same key there: refused; free it in the key maker: B can take it) |
| `app` | opens the app again as this computer |
| `keymaker` | opens the key maker window again |
| `quit` | stops everything |

Everything is test-only: throwaway keys in `..\licences-test` (outside the repository), a local database, an app with its own data folder (`com.examor.licencetest`). Test keys work only in a development build started this way, never in a real copy. `npm run licence:sandbox -- --reset` starts again from nothing; `-- --no-app` starts only the key maker and the server.

To see the end-of-licence screens: in the key maker, set **From** to an earlier date and **Until** to a past date (a few days ago: grace days; more than 14 days ago: the key is refused as ended).

## Automatic tests

```
npm run test:licence                    # app licence code, server, key maker, two team computers (about 1.5 minutes)
npm run test:licence -- --desktop       # + the real desktop app with two pretend computers (Windows; builds the app)
npm run test:licence -- --only server,team
npm run test:licence -- --shots shots   # screenshots of the key maker, the team list and the app
```

Every test makes its own throwaway keys, licences folder and server database, and removes them afterwards. They use the Edge already on Windows (no browser download). The tests are in `scripts/licence/test/`: `server.e2e.mjs`, `keymaker.e2e.mjs`, `team.e2e.mjs`, `desktop.e2e.mjs`, sharing `common.mjs`. Stop `npm run dev` (or the practice setup) in this folder before the desktop test: Next runs one dev server per folder.

## Developers

`npm run tauri dev` runs without a licence, so a developer's computer never takes a teacher's key. To test the licence screens in development, start with `NEXT_PUBLIC_LICENCE_IN_DEV=1`, or set `localStorage["nerdy.licence.enforce"] = "1"` (`app/_licence/licence.ts`). A production build always needs a key.

In a development build only, `NERDY_TEST_MASTER` / `NERDY_TEST_SERVER` (64 hex digits) replace the two public keys and `NERDY_TEST_MACHINE` pretends to be another computer (`src-tauri/src/licence.rs`); the practice setup and the desktop test set them. A release build has none of this.

The activation server is in `licence-server/` (see its README).
