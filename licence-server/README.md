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
8. Give the address to:
   - **the app**: set it as `LICENCE_SERVER` in `app/_licence/licence.ts`, or build with
     `NEXT_PUBLIC_LICENCE_SERVER=<address>`. Every copy sold must be built with the right address. A `*.workers.dev`
     address is already allowed by the app window's security policy; an address on your own domain must also be added
     to `connect-src` in `src-tauri/tauri.conf.json`, or the app cannot reach it.
   - **the key maker**: the **Server** button at the top, on every team member's computer.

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
