# Tries people send

A small Cloudflare Worker that takes the tries people send from Pull the pin and Save the dog, and lists them for us. It runs on the free plan.

- It keeps the day and the try: level, pins or lines and when they were pulled or drawn, how it ended, tries, hints, whether it felt like
  cheating, and a mark for the rules. No address, no name, no player number, and logs are off. Cloudflare itself sees the address of whoever sends, as every host does. The
  Worker uses it for a moment, to slow down whoever sends more than about ten in a minute.
- It takes only what `readTry` in `src/try.ts` of the two games understands, writes it anew, and takes at most 1000 a day.
- The website sends from the game. The app's pages can't go online, so there the button opens the Worker's own page in the browser.
- `/list` shows the newest 500 by level, each with a link to watch it. The browser asks for a name and a password: any name will do.

## Put it online, once

Needs a Cloudflare account. In this folder, after a `pnpm build`:

```bash
pnpm dlx --allow-build=workerd --allow-build=esbuild wrangler@4.177.0 login
pnpm dlx --allow-build=workerd --allow-build=esbuild wrangler@4.177.0 d1 create tries
```

Put the `database_id` it prints into `wrangler.jsonc`. Then make the table and publish the Worker:

```bash
pnpm dlx --allow-build=workerd --allow-build=esbuild wrangler@4.177.0 d1 execute tries --remote --file table.sql
pnpm dlx --allow-build=workerd --allow-build=esbuild wrangler@4.177.0 deploy
```

Put the address it prints into `address.txt`, without a slash at the end. Last, choose a long password for the list. It is asked for, and
never goes into this repo:

```bash
pnpm dlx --allow-build=workerd --allow-build=esbuild wrangler@4.177.0 secret put LIST_PASSWORD
```

While `address.txt` is empty the game has no button, and `pnpm browser` fails to say so.

## Later

- **After new or changed levels:** `pnpm build`, then `deploy` again. Until then the Worker refuses tries at levels it doesn't know,
  and the game doesn't offer to send them: `knows.json` says how many chapters of each game the Worker online knows. Raise it after the
  `deploy`.
- **To take the button away:** empty `address.txt` and publish the website. To stop taking tries at once: `wrangler delete`.
- **To delete tries:** `wrangler d1 execute tries --remote --command "DELETE FROM tries WHERE day = '2027-01-31'"`.
- **To try it here:** `d1 execute tries --local --file table.sql`, then `dev --var LIST_PASSWORD:test`, and build the game with
  `TRIES_AT=http://127.0.0.1:8787`.
- `node tries/test.mjs` tests it without Cloudflare, and is part of `pnpm test`.
