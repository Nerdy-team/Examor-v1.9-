# Nerdy activation server

A Cloudflare Worker with a D1 database (free plan: 100,000 requests a day). It:

- ties each licence key to the first computer that activates it, and refuses it on any other computer;
- gives the app a signed proof, which the app trusts offline for 30 days. The app checks again quietly whenever it is online;
- answers the seller's key maker: which keys are activated (and on which computer), free a key, block a key, a key's history;
- keeps the team's shared list of teachers (table `sales`): every team member's key maker sends the lines it made
  (also those made offline) and gets everyone's lines back (`scripts/licence/README.md`). Lines deleted to the key
  maker's Bin are kept with the time they were deleted; a key whose every line is deleted is refused like a blocked one;
- keeps a live link with each open copy of Nerdy (a Durable Object `Live`, one per key, free plan): when a key is blocked,
  deleted or freed, its open app is told at once and checks, so it loses the licence within seconds. An app that is
  closed or offline loses it at its next check online.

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

## Changing the address

The `workers.dev` subdomain is the account's (Cloudflare dashboard → Workers & Pages → your subdomain), and the
worker's name (`name` in `wrangler.toml`) is the first part.

1. Make the new address answer first: rename the subdomain, or `npm run deploy` under the new name, or add a custom
   domain to the worker (dashboard → the worker → Settings → Domains & Routes).
2. Change `address` in `address.json`. A `https://*.workers.dev` address is already allowed by the app window's
   security policy; an address on your own domain must also be added to `connect-src` in `src-tauri/tauri.conf.json`,
   or the app cannot reach it.
3. Build the app again and give teachers the new copy. Team members pull the repo (their key makers then use it).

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
- Look at the data: Cloudflare dashboard → Storage & Databases → D1 → nerdy-licence (tables `keys`, `events`, `sales`;
  `admin_used` only keeps the key maker's requests of the last 15 minutes, so a copied one cannot be sent again).
- Too many requests: each address may send 60 a minute to each path (`[[ratelimits]]` in `wrangler.toml`); past that
  the server answers `busy` and the app simply tries again later.
- Try it on this computer without going online: `npx wrangler dev --var PROOF_KEY:<the line>` (local database:
  `npm run schema:local` first).

## Never change

- `MASTER_PUBLIC` in `wrangler.toml` must stay the seller's public key, the same as `PUBLIC_KEY` in
  `src-tauri/src/licence.rs`.
- Who may take a licence away: the server signs its refusals (freed, moved, blocked, deleted) with `PROOF_KEY` for the
  nonce the app sent; the app removes nothing on an unsigned answer. The live link only asks the app to check: it can
  take nothing away by itself.
- `PROOF_KEY` must stay the key whose public half is `SERVER_PUBLIC` in `licence.rs`. A different one would make every
  activated copy fail its next check.
