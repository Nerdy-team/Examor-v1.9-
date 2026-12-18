# Licence keys: the key maker

Nerdy needs a licence key. Keys are made by the **key maker**, a small window that runs only on the computer it is opened on. The whole system (key format, activation server, app side) is described in `ARCHITECTURE.md`, section "Licence keys".

## Setting up a team member's computer

Everyone on the team uses the same key maker with the same private key. The list of teachers is shared through the activation server.

1. Install Node.js (version 22 or later) and clone this repository.
2. Next to the repository folder, make a folder named `licences`. For example:

   ```
   Documents\nerdy\Examor-redesign   <- the repository
   Documents\nerdy\licences          <- the private key, never inside a repository
   ```

3. Put the locked key file `nerdy-private-key.locked.json` in `licences`. Get it in person (USB stick) from whoever holds it. Get the password in person too, never by message. The file is useless without the password.
4. Open the key maker: double-click `scripts\licence\Nerdy key maker.cmd`, or run `npm run keymaker`.
5. Type the password, then use **Server** (top right) to set the activation server's address, the same one for everyone: `https://nerdy-licence.<name>.workers.dev`.

A `licences` folder somewhere else also works: set `NERDY_LICENCES=<folder>`. The key maker refuses a folder inside a git repository, so the key can never be committed.

## How the team's list works

- **Generate key works offline.** The new line goes into `licences\keys-issued.csv` on this computer.
- **Refresh** (it also runs after each new key and each change of info) sends the lines made or changed here to the server and brings back everyone's lines. A line not shared yet is announced above the list.
- When the same teacher's info is changed on two computers, the latest change wins.
- `keys-issued.csv` is this computer's copy of the list: it can be opened in Excel (close Excel before making a key).
- Free, Block and History act on the server, so they need internet.

## Files in `licences` (outside every repository)

| File | What | Who has it |
| --- | --- | --- |
| `nerdy-private-key.locked.json` | the private key that signs the keys, locked with the password | every team member, plus a backup |
| `nerdy-private-key.pem` | the same key before a password is set (`keygen.mjs`); setting the password replaces it | nobody, once the password is set |
| `nerdy-server-key.txt` | the activation server's own key (its `PROOF_KEY` secret) | only whoever deploys the server, plus a backup |
| `keys-issued.csv` | this computer's copy of the list of teachers | made by the key maker |
| `settings.json` | the activation server's address | made by the key maker |

Never make a new private key or server key: every key already sold, and every copy of Nerdy already installed, depends on them.

## Developers

`npm run tauri dev` runs without a licence, so a developer's computer never takes a teacher's key. To test the licence screens in development, start with `NEXT_PUBLIC_LICENCE_IN_DEV=1`, or set `localStorage["nerdy.licence.enforce"] = "1"` (`app/_licence/licence.ts`). A production build always needs a key.

The activation server is in `licence-server/` (see its README).
