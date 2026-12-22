# Nerdy activation server

A Cloudflare Worker with a D1 database (free plan: 100,000 requests a day). It:

- ties each licence key to the first computer that activates it, and refuses it on any other computer;
- gives the app a signed proof, which the app trusts offline for 30 days. The app checks again quietly whenever it is online;
- answers the seller's key maker: which keys are activated (and on which computer), free a key, block a key, a key's history;
- keeps the team's shared list of teachers (table `sales`): every team member's key maker sends the lines it made
  (also those made offline) and gets everyone's lines back (`scripts/licence/README.md`). Lines deleted to the key
  maker's Bin are kept with the time they were deleted; a key whose every line is deleted is refused like a blocked one;
- keeps a live link with each open copy of Nerdy (a Durable Object `Live`: one object holds every link, each tagged with
  its key, free plan): when a key is blocked, deleted or freed, its open app is told at once and checks, so it loses the
  licence within seconds. An app that is closed or offline loses it at its next check online;
- hands out Nerdy's **updates** (2026-12-19): the GitHub build uploads each new version (kept as "ready" in the KV namespace
  `nerdy-updates`, free plan); a team member releases it from the key maker, first to the test keys, then (once ticked "Tested OK")
  to everyone, or stops it. Only an active licence on its own computer may ask and download (`GET /v1/update`); the
  live link tells the open apps at once. A copy on a stopped version is sent back to the newest version still out.
  The installers are signed with the team's update key (`../licences/nerdy-update.key`, made 2026-12-19; its public
  half is `plugins.updater.pubkey` in `src-tauri/tauri.conf.json`): the app installs nothing else.

Keys are still made offline by the key maker. The server only checks them with the seller's **public** key. Formats:
`scripts/licence/format.mjs`. Code: `src/worker.js`. Tables: `schema.sql`.

## Putting it online (once, about 10 minutes)

You need: a free Cloudflare account (https://dash.cloudflare.com/sign-up), Node.js, and the `licences` folder next to the
repos (it holds `nerdy-server-key.txt`).

In a terminal, in this folder (`licence-server`):

1. `npm install`
2. `npx wrangler login`: a browser page opens; allow access to your Cloudflare account.
3. `npx wrangler d1 create nerdy-licence`: it prints a `database_id`. Copy it into `wrangler.toml` (replace the zeros).
4. `npm run schema`: creates the tables in the online database.
5. `npx wrangler secret put PROOF_KEY`: when asked, paste the one line in `..\..\licences\nerdy-server-key.txt`.
6. `npm run deploy`: it prints the address, like `https://nerdy-licence.<your-name>.workers.dev`.
7. Open that address in a browser: it should show `{"ok":true,"service":"nerdy-licence"}`.
8. Put the address in `address.json` (this folder). That one file gives it to both:
   - **the app**: built into each copy when it is built (`app/_licence/licence.ts`). Build with
     `NEXT_PUBLIC_LICENCE_SERVER=<address>` to use another one for a single build.
   - **the key maker**: on every team member's computer that has the repo. The **Server** button is only needed to
     use a different address on one computer (leave it empty to follow `address.json`).

Online now (deployed 2026-12-18): `https://nerdy-licence.mo3tazx.workers.dev`, database `nerdy-licence`
(id in `wrangler.toml`, region WEUR).

## Turning on the updates (once)

1. The installers are kept in Workers KV (free plan, no payment card): the namespace `nerdy-updates` was made on
   2026-12-20 (`npx wrangler kv namespace create nerdy-updates`); its id is in `wrangler.toml`. Free: 1 GB, 100,000
   reads and 1,000 writes a day, at most 25 MiB in one value. So an installer is kept in pieces of 20 MiB, and only the
   installers that can still be given are kept (the 3 newest out to everyone, and the newer ones): the older ones are
   removed at each upload, and the key maker shows them as "installer removed". About 25 MB a version: far below 1 GB.
   (R2 was the first plan; it needs a payment card.)
2. `npx wrangler secret put BUILD_TOKEN`: paste a long random text (the GitHub build's upload password; the same text
   goes into the GitHub build's secrets).
3. The key maker's **Build** button asks GitHub through this server, so the server needs a GitHub token: github.com →
   Settings → Developer settings → Fine-grained tokens → Generate new token; Repository access: only
   `Nerdy-team/Examor-v1.9-`; Permissions: **Actions: Read and write** (nothing else); an expiry date you will remember
   (a new token is put the same way). Then `npx wrangler secret put GITHUB_TOKEN` and paste it. The repo's name is
   `GITHUB_REPO` in `wrangler.toml`. Without the token the key maker says so and only the Build button is off.
   (The same KV namespace keeps the co-workers' key maker, `keymaker/bundle`, sent by GitHub with the same
   BUILD_TOKEN: `scripts/licence/README.md`.)
4. `npm run deploy`.
5. Keep `../licences/nerdy-update.key` safe (a USB stick next to the other keys) and put it into the GitHub build's
   secrets. **Lost, no copy sold can ever be updated again**: they would all need a new installer by hand.

## Changing the address

The `workers.dev` subdomain is the account's (Cloudflare dashboard → Workers & Pages → your subdomain), and the
worker's name (`name` in `wrangler.toml`) is the first part.

1. Make the new address answer first: rename the subdomain, or `npm run deploy` under the new name, or add a custom
   domain to the worker (dashboard → the worker → Settings → Domains & Routes).
2. Change `address` in `address.json`. Change `known` with it (the new server's IP addresses; how: the note in that file). A `https://*.workers.dev` address is already allowed by the app window's
   security policy; an address on your own domain must also be added to `connect-src` in `src-tauri/tauri.conf.json`,
   or the app cannot reach it.
3. Build the app again and give teachers the new copy. Push it to `main`: the co-workers' key makers download the new
   `address.json` from the old address (keep it answering) and use the new one from then on.
4. Change the address in `scripts/licence/Setup key maker (co-workers).cmd` too (the line `$Server = …`: the setup has no
   copy of the repo to read it from; `keymaker-setup.e2e.mjs` checks the two match). Co-workers already set up follow
   `address.json`, which their key maker downloads.

Copies already sold keep the address they were built with: they cannot check in with the new one. Keep the old address
answering (same worker, same database) until every teacher has the new copy. A copy that cannot reach any server
still works for 30 days after its last check, then asks to go online. Renaming the subdomain stops the old address at
once, so a custom domain (or a second route to the same worker) is the safer move.

## Later

- After a change in `schema.sql` (such as the `sales` table, added after the first version): `npm run schema` again; it
  only adds missing tables. Columns added to an existing table (`deleted`, for the Bin) are added by the server itself
  the first time it runs (`ensureSchema` in `src/worker.js`), so nothing needs doing for them.
- The live link (`[[durable_objects.bindings]]` and `[[migrations]]` in `wrangler.toml`) is set up by `npm run deploy`
  itself. Copies of Nerdy built before it simply keep checking every few hours.

- New code (after a change in `src/worker.js`): `npm run deploy`.
- The updates: tables `releases` (one line per version: stage ready / test / all / stopped, required, notes) and
  `release_events` (who did what); both are made by the server itself (`ensureSchema`). Tests:
  `node ../scripts/licence/test/updates.e2e.mjs` (the server) and `node ../scripts/licence/test/update-desktop.e2e.mjs`
  (a real installed test copy updating itself and going back).
- Look at the data: Cloudflare dashboard → Storage & Databases → D1 → nerdy-licence (tables `keys`, `events`, `sales`;
  `admin_used` only keeps the key maker's requests of the last 15 minutes, so a copied one cannot be sent again).
- Too many requests: each address may send 60 a minute to each path (`[[ratelimits]]` in `wrangler.toml`); past that
  the server answers `busy` and the app simply tries again later.
- Try it on this computer without going online: `npx wrangler dev --var PROOF_KEY:<the line>` (local database:
  `npm run schema:local` first).

## Never change

- `MASTER_PUBLIC` in `wrangler.toml` must stay the seller's public key, the same as `PUBLIC_KEY` in
  `src-tauri/src/licence.rs`.
- The update key (`../licences/nerdy-update.key`): its public half is built into every copy sold. A new key means no
  copy already sold accepts an update anymore.
- Who may take a licence away: the server signs its refusals (freed, moved, blocked, deleted) with `PROOF_KEY` for the
  nonce the app sent; the app removes nothing on an unsigned answer. The live link only asks the app to check: it can
  take nothing away by itself.
- `PROOF_KEY` must stay the key whose public half is `SERVER_PUBLIC` in `licence.rs`. A different one would make every
  activated copy fail its next check.
