# How a level went

The games tell us how the levels go, unless somebody switches that off in Settings: which are begun, lost and solved, with how many stars and on which try.
So we see which levels are too hard, and where people stop. A small Cloudflare Worker with one table takes it. It runs on the free plan, and has nothing to do with the
linked devices, the tries or the bot: a table, a number and an address of its own.

## What is sent

- **Switched on by default**, for as long as only a few people play who know each other. It is one line: `ON_BY_DEFAULT` in `shared/between.js`. Whoever has touched
  the switch keeps what they chose, also after an update and also when that line changes.
- **Switched off:** nothing. The pages don't even load the code for it, and remember nothing.
- **A browser that a program drives** (`navigator.webdriver`, as Playwright's): nothing either, whatever the switch says. Those are our own tests on the live website, no players.
  To see whether results arrive, a script has to hide it, see `telling` in `tools/browser.mjs`, and to delete afterwards what it sent.
- **For each result:** a random number of this device, how many seconds ago it was, the game, the level, the version of the level, what happened
  (`begun`, `lost`, `solved`, or `had` for stars that were there before), the stars, which try it was, where it was played (`web`, `telegram` or
  `app`), and the version of the games. In the app also the version of the app, because an older app can have newer games. The website has no
  number for its version: there it is the day of the build. And the language of the games: `en`, `tr` or `fa`.
- **The random number** has 128 bits. The device makes it when there is something to send for the first time, only for this, so that we see which results belong together. It is never the
  Telegram id, and never comes from a link code. It stays on this device: progress codes, linked devices and the Telegram account don't get it.
- **In Pull the pin and Save the dog also how it was played**, solved or lost: the same text as in "Send us this try" (`packed` in `src/try.ts` of the
  game), so which pins or lines and when, how it ended, tries and hints. With the same random number. A device sends the first one it loses at each level, and the first
  one for each number of stars. The service in [tries](../tries) knows nothing of it, and stays without numbers.
- **Which games somebody likes:** the hearts and "Not for me" of the start page, as they are at that moment, with the same random number, the place and the
  language. So one can see who likes what: which device, and what it played. Not who that person is. The hearts themselves also work when this is switched off.
- **Not sent:** a name, an address, the kind of device, what somebody did in a level of the other games, levels of the day, endless ones, and "One week at the court".
  Whoever only plays solved levels again, without more stars, sends nothing.

## What is kept

- What is sent, with the time in place of the seconds. The same result counts once, however often it arrives.
- Of how a level was played, ten for each number of stars and ten that were lost, for each version of the level. When a level has them, no more are kept.
  They have no time.
- How many results came on a day, against floods. Deleted with the first result of the next day (UTC).
- Logs are off. Cloudflare itself sees the address of whoever sends something, as every host does. The Worker uses it for a moment, to slow
  down whoever sends too much.
- **The table is in the European Union.** Cloudflare's own backup of it goes back 7 days on the free plan, also to what was deleted.
- **Deleting:** "Delete what I sent" in Settings deletes everything with the number of this device at once, and switches it off. Switching it on again makes a new number. Whoever only switches it off can still delete later. Without the number, for example after emptying the browser, nobody can find the
  results any more.
- **Results stay:** nothing deletes them by itself, only "Delete what I sent" does.
- The Worker gives nothing out. Only the account's owner can read the table.

- **Hearts:** one row for each device and game, with the day and time. Another one replaces it, taking it back deletes it. "Delete what I sent" deletes them, too.

## Limits

30 letters a minute from one address, 200 results or 8 ways to play a level in one, 25,000 of both a day from everybody, and nothing new once the table has 300 MB (the free plan
ends at 500; `show.mjs` says so). From a browser only pages of our own website may ask, and the app, which is no website. That keeps other websites out, but not somebody who writes a program: a few made-up
results are possible, so a number that looks strange may be one. Only levels that exist are taken: the Worker reads them from `lib/levels.json` on
the website and looks again after an hour, so new levels need nothing here.

## Put it online, once

Needs a Cloudflare account. In this folder. The second line makes the database: put the `database_id` it prints into `wrangler.jsonc`. The third makes the
table, and doing it again changes nothing. The Worker takes nothing before the website
has `lib/levels.json`. That comes with the same publishing as the address, and until then the pages keep what they have to say:

```bash
pnpm dlx --allow-build=workerd --allow-build=esbuild wrangler@4.177.0 login
pnpm dlx --allow-build=workerd --allow-build=esbuild wrangler@4.177.0 d1 create results --jurisdiction eu
pnpm dlx --allow-build=workerd --allow-build=esbuild wrangler@4.177.0 d1 execute results --remote --file table.sql
pnpm dlx --allow-build=workerd --allow-build=esbuild wrangler@4.177.0 deploy
```

Put the address that the last one prints, without a slash at the end, into `address.txt`. From the next publishing on, Settings
has the switch, on the website and in Telegram. While the file is empty, nothing of all this is to be seen. The app has the address in
`tools/android/res/values/values.xml`, and only an app that was installed with it can send something. Older ones show no switch and send nothing, also when they have newer games.

## Look at it

```bash
pnpm dlx --allow-build=workerd --allow-build=esbuild wrangler@4.177.0 d1 execute results --remote --json --command "SELECT * FROM results; SELECT * FROM likes" > /tmp/results.json
node results/show.mjs /tmp/results.json                 # everything
node results/show.mjs /tmp/results.json number-tower    # only this game
```

For each level: how many tried and solved it, how many of those with all stars, the middle number of tries, and where most people stop. Then which
games the same people play, how many devices there were in the last 7 days by place, version and language, who came back, and what people played last. Below 30 people it says "too few to say". Whoever switched it off is missing. Delete the file afterwards.

How levels of Pull the pin and Save the dog were played, each with a link to watch it (after a `pnpm build`). It says when somebody found another way than ours:

```bash
pnpm dlx --allow-build=workerd --allow-build=esbuild wrangler@4.177.0 d1 execute results --remote --json --command "SELECT * FROM ways" > /tmp/ways.json
node results/ways.mjs /tmp/ways.json              # everything
node results/ways.mjs /tmp/ways.json the-door     # only this level
```

## Later

- **After a change in this folder:** `deploy` again. If `table.sql` has a new table, make it first with the third line above: it changes nothing that is there.
- **A table from before 2027** needs `language.sql` once, before the Worker that knows languages: `d1 execute results --remote --file language.sql`. The
  Worker comes before the pages that send it: what it doesn't understand the pages throw away.
- **To take it away:** empty `address.txt` and publish. Then nothing is sent any more, but nobody can delete either: so delete everything too, with
  `wrangler d1 delete results`, and the Worker with `wrangler delete`.
- **To try it here:** `d1 execute results --local --file table.sql`, then `dev --var SITE:http://127.0.0.1:8930`, and build with `RESULTS_AT=http://127.0.0.1:8787`.
- `node shared/test.mjs` tests it without Cloudflare, and is part of `pnpm test`.
