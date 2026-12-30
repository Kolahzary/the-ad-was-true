# Devices in step

A small Cloudflare Worker with one table. Devices that somebody has linked in Settings leave their progress here for each other. It runs on the
free plan. How the devices do it is in the main README under "Devices in step".

## What is kept

- **Nothing, until somebody links a device.** There is no account, and nobody is counted.
- **One entry for each link:** a number, a hash of the secret that opens it, the locked progress, how often it was changed, and the day of the last change. No name,
  no address, no player number, no kind of device.
- **We can't read the progress.** It is locked on the device, with a key made from the link code. The code never comes here, also not in the
  link for another phone: there it stands behind the `#`, which browsers keep to themselves. We could see how long the locked text is.
- **Whoever has the link code** can read, change and delete the progress. It has 140 random bits, so nobody guesses it. A lost code can't be brought back,
  but every linked device shows it in Settings.
- How many entries were new on a day, against floods. Deleted when the day is over (UTC), at the next daily tidying.
- Logs are off. Cloudflare itself sees the address of whoever asks, as every host does. The Worker uses it for a moment, to slow down whoever asks too much.
- **The table is in the European Union.** Cloudflare's own backup of it goes back 7 days on the free plan, also to what was deleted, but that is locked as well.
  Only the account's owner can bring it back.
- **Deleting:** "Stop everywhere and delete the copy" in Settings does it at once. The other devices notice the next time and go on by themselves; none of them
  brings the entry back. What nobody has changed for a year is deleted by a daily job.
- In Telegram the link code lies in the player's own Telegram account, as their progress does already. Telegram could read it there.

## Limits

60 questions a minute and 5 new entries a minute from one address, 300 new entries a day from everybody, 100,000 letters in an entry (all 40 games finished are about
30,000), and no new ones once the table has 400 MB (the free plan ends at 500). From a browser only pages of our own website may ask. The free plan's 100,000 questions a
day are for all Workers of the account together: a linked device asks once for every page it opens, and once for what it has won.

## Put it online, once

Needs a Cloudflare account. In this folder. The second line makes the database: put the `database_id` it prints into `wrangler.jsonc`. The third makes the
table, and doing it again changes nothing:

```bash
pnpm dlx --allow-build=workerd --allow-build=esbuild wrangler@4.177.0 login
pnpm dlx --allow-build=workerd --allow-build=esbuild wrangler@4.177.0 d1 create devices --jurisdiction eu
pnpm dlx --allow-build=workerd --allow-build=esbuild wrangler@4.177.0 d1 execute devices --remote --file table.sql
pnpm dlx --allow-build=workerd --allow-build=esbuild wrangler@4.177.0 deploy
```

Put the address that the last one prints, without a slash at the end, into `address.txt` **and** into `tools/android/res/values/values.xml` under `devices`
(`shared/test.mjs` checks that both are the same). From the next publishing on, Settings on the website and in Telegram offers it. The app gets it only with a new
app that somebody installs: the ones before can't ask the Worker, and show nothing of it.

To try it before that, with made-up progress: `DEVICES_AT=<the address> pnpm build`, and for a moment `SITE` in `wrangler.jsonc` as `http://127.0.0.1:8930` for `pnpm serve`.

## Later

- **After a change in this folder:** `deploy` again.
- **To take the offer away:** empty both addresses and publish. Linked devices then go on by themselves, with everything they have. To delete all entries:
  `wrangler d1 delete devices`, and the Worker: `wrangler delete`.
- **How many there are:** `wrangler d1 execute devices --remote --command "SELECT count(*), sum(length(data)) FROM entries"`.
- **To try it here:** `d1 execute devices --local --file table.sql`, then `dev --var SITE:http://127.0.0.1:8930`, and build with `DEVICES_AT=http://127.0.0.1:8787`.
- `node shared/test.mjs` tests it without Cloudflare, and is part of `pnpm test`.
