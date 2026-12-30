# The Telegram bot

People open the games inside Telegram, from the bot. A small Cloudflare Worker answers it, on the free plan.

- `/start` shows what this is, with a button that opens the start page. `/games` asks what kind (`/puzzles`, `/action` and so on), then lists
  those games, and a tap opens one. "Surprise me" opens another game each time. The kinds are `data-kind` on the tiles in `site/index.html`.
- **The name of a game whose ad somebody saw**, like Homescapes: the bot answers with our games of that kind, and where that was seen (`/ads` explains it).
  Small typing mistakes are fine, and the names of our own games work too. The names are in `ads.json`, see below.
- `/progress` says how to bring progress over from the app or the website, and opens the page to paste it. Apps before 1.8 can't copy it, although their
  Settings say "Newest" (that is about the games): they need the newest app first, installed over the old one. A code sent to the bot gets the same button.
- `/app` leads to the newest release. No older ones: Android doesn't install them over a newer app, and uninstalling deletes the progress.
- `https://t.me/<bot>?startapp=pull-the-pin` opens one game directly. The word is the game's folder in `games/`.
  `https://t.me/<bot>?start=pull-the-pin` opens the bot, with a picture of that game and a button to play it.
- The list comes from the website (`previews/games.json`, made by `tools/site.mjs`), so a new game is in the bot about 15 minutes after it is
  on the website, without a new `deploy`.
- `/wish`, and the button "Make a wish" under other answers: **more levels** for a game picked from a list, or **a new game** in a few words. When the
  bot doesn't know what somebody wrote, it offers to note it as a wish, and never does so by itself.
- **The Worker keeps nothing but the wishes**, see below. No logs, no names. Telegram and Cloudflare see what they always see: who writes, and what.
- **Share this game**, on the start page inside Telegram: the page asks the Worker for a card with the picture and a Play button (`POST /share`), and
  the player chooses who gets it. The Worker sees the player's number for that moment and only which game it is, not who it goes to. If there is no card,
  Telegram's plain sharing with a link opens instead.
- **Add to home screen**, next to it, shows up only where Telegram says that it can. The icon is the bot's photo.
- Only Telegram can talk to the Worker: a message or a tap has to show a secret made from the bot's token, and a page has to show what Telegram signed for the
  player, not older than a day.
- How far somebody got is saved on their device, and also in their own Telegram account (`shared/cloud.js`), in the storage that Telegram gives
  every bot for every player. So it is there on their other devices. We never see it. An old Telegram without this storage keeps it on the device only.
- What was played in the browser or in the app comes over with a code: "Play in Telegram" in the settings there copies it and opens
  `https://t.me/<bot>?startapp=progress`, which is the settings page with the box to paste it in. "Keep the best of both" takes the better result
  for every level.

What the pages do inside Telegram is at the end of `shared/between.js`: a drag in a game doesn't close the window, Telegram's Back button works like
the phone's in our app, games pause when the window is made small, and links to other websites open in the browser. Everywhere else it does nothing.

## What is kept of a wish

- **The day, the kind, and the game or the words**, at most 300 characters. No name, no number, no chat. The bot says so before anything is noted.
- **Against floods, for the day only:** a random secret of that day, and marks made with it from the person's number. They say who had their 3 wishes, and
  that the same wish twice is one. All together it takes 300 a day. Secret and marks are deleted within fifteen minutes after the day is over (UTC). As long
  as they are there, somebody with the secret could find out whether a number that they already know made a wish. Afterwards nobody can, we included.
- **The table is in the European Union.** Cloudflare's own backup of it goes back 7 days on the free plan, also to what was deleted. Only the account's owner can bring it back.
- **90 days after we went through a wish** it is deleted. How many asked for the same stays, in our words and not in theirs.
- Nobody can read the wishes over the web: there is no page for it, only the owner's own access to Cloudflare.
- What people write is text to read, never an instruction, and doesn't go into a public issue word for word.
- If the table can't be reached, the bot says so, and answers everything else as before.

**Going through them**, in this folder. `wrangler` stands for the long command below. First what is new:

```bash
wrangler d1 execute wishes --remote --command "SELECT wish, count(*) AS people FROM wishes WHERE kind = 'more' AND seen IS NULL GROUP BY wish ORDER BY people DESC"
wrangler d1 execute wishes --remote --command "SELECT id, day, wish FROM wishes WHERE kind = 'new' AND seen IS NULL ORDER BY id"
```

Then say that they are done, up to the last `id` that you have seen. For a new game, `topic` is what it is about in our own words, the same for all
that mean the same:

```bash
wrangler d1 execute wishes --remote --command "UPDATE wishes SET seen = date('now'), topic = 'a game with trains' WHERE id IN (3, 8)"
wrangler d1 execute wishes --remote --command "UPDATE wishes SET seen = date('now') WHERE kind = 'more' AND seen IS NULL AND id <= 20"
```

The counts of what is deleted are in the table `counts` (`kind`, `topic`, `n`).

## Put it online, once

The website has to be published with the Telegram part in it first. You need a Cloudflare account, and Telegram on your phone.

**1. Make the bot.** In Telegram, open [@BotFather](https://t.me/BotFather) (with the blue check mark) and send `/newbot`. It asks for a name, which
people see and you can change later, and for a username, which has to end in `bot` and can't be changed easily. It answers with a **token**, like
`123456:ABC...`. Whoever has it owns the bot: don't send it to anybody, and don't put it into a file.

**2. Put the Worker online.** In this folder. The second line makes the database for the wishes: put the `database_id` it prints into `wrangler.jsonc`. The
third makes its tables, and doing it again changes nothing:

```bash
pnpm dlx --allow-build=workerd --allow-build=esbuild wrangler@4.177.0 login
pnpm dlx --allow-build=workerd --allow-build=esbuild wrangler@4.177.0 d1 create wishes --jurisdiction eu
pnpm dlx --allow-build=workerd --allow-build=esbuild wrangler@4.177.0 d1 execute wishes --remote --file table.sql
```

```bash
pnpm dlx --allow-build=workerd --allow-build=esbuild wrangler@4.177.0 deploy
```

It prints an address like `https://the-ad-was-true-bot.<you>.workers.dev`. Copy it.

**3. Give it the token.** This asks for it. Paste it and press Enter:

```bash
pnpm dlx --allow-build=workerd --allow-build=esbuild wrangler@4.177.0 secret put BOT_TOKEN
```

**4. Connect the two.** The address from step 2 has to stand in `wrangler.jsonc` as `HERE`. If you change it there, `deploy` again. Then the Worker does
the rest by itself within fifteen minutes, and `https://the-ad-was-true-bot.<you>.workers.dev/status` says `"connected":true`. Don't want to wait?
This does the same at once. It asks for the token once more, without showing it:

```bash
node setup.mjs on https://the-ad-was-true-bot.<you>.workers.dev
```

Both set the webhook, the menu with the commands, the description and the Play button next to the text field, and keep the bot out of groups, where
its buttons don't work.

**5. Give it a face.** In @BotFather, `/setuserpic`, choose the bot, and send `photo.png` from this folder as a photo.

**6. For the links that open one game:** in @BotFather, `/mybots`, choose the bot, **Bot Settings**, **Configure Mini App**, **Enable Mini App**, and send
`https://kolahzary.github.io/the-ad-was-true/`. Leave full screen off. Telegram moves these menus now and then: it is the bot's "Main App". Then

```bash
node setup.mjs look
```

says whether everything is connected, and gives a link to try.

## Try it on a phone

Only a real phone shows these. Best on Android and on an iPhone:

1. Send `/start` and `/games`. Do both answer within a second or two, and does every button open?
2. In Save the dog, draw a long line downwards. In Army and gates, drag. The window must not move or close.
3. In a level, tap Telegram's Back (on Android also the phone's own): the game's pause or menu comes up. In some games a second Back goes on
   playing, and All games on the card leads out. On the start page Back closes the window.
4. Is anything hidden, at the top or behind the bar at the bottom? Turn the phone to dark mode too: the games must look the same.
5. Sound: on after the first tap, gone when the window is made small, back when it is opened again.
6. Win a level, close the window, close Telegram completely, open it again: are the stars still there? Look once more a week later.
7. Open the link from step 6 in a chat with somebody. Does it go straight into the game?
8. Open the bot on a second device with the same account, or in Telegram on a computer. After a moment, are the same stars there? Win something
   there, close it, and look on the first one.
9. On the start page, tap Share this game and choose Saved Messages. Is it a card with a picture, **without a red mark**, and does Play open the game?
   Telegram says "Sent message" even when it wasn't, so look into the chat.
10. Send `/wish`. Take More levels, a kind and a game: does it say "Noted"? Then take A new game and write a few words. Then send a word that the bot
    doesn't know and tap "Note it as a wish".
11. Add to home screen: does the icon open the games?
12. On the website, in Settings, tap Play in Telegram. Does Telegram open its settings page, and does pasting the code work?

## The names in `ads.json`

They only say that an ad for a game showed something like one of ours. So:

- No line without a public source that names the game **and** says what its ad showed: a review, a ruling, an article. `seen` is the month of that source.
- Neutral words only. The bot says what was seen, never what to think of it, and that our games have nothing to do with the makers.
- Names and links, no logos, pictures or films from the ads. The names stay here: not in our games, their titles or the app.
- Is a line wrong, or should a name go? [Open an issue](https://github.com/Kolahzary/the-ad-was-true/issues), it is quickly taken out.

A new line needs a `deploy`. The bot leaves out games that the website doesn't have.

## Later

- **After a change in this folder:** `deploy` again. The Worker looks every fifteen minutes whether the menu, the texts and the connection are as
  `connect.ts` says, and puts right what isn't. A new game needs nothing.
- **To switch it off:** take the token away from the Worker with `wrangler secret delete BOT_TOKEN`, or it switches itself on again. Then
  `node setup.mjs off`. The bot stays, but answers nobody. Step 3 brings it back. The links from step 6 only stop when you also
  disable the Mini App in @BotFather. To take the Worker away: `wrangler delete`, and the wishes with `wrangler d1 delete wishes`. To take the bot away for good: `/deletebot` in @BotFather.
- **If somebody else may have the token:** `/revoke` in @BotFather makes a new one. Then do step 3 again.
- **It does not answer:** `/status` at the Worker's address says whether it is connected and what is wrong, without anything secret. Opening it also
  repairs what it can. `node setup.mjs look` says what Telegram got from the Worker. `403` means that the tokens in steps 3 and 4 are not the same.
- **To try it here:** `d1 execute wishes --local --file table.sql`, then `dev --var BOT_TOKEN:123456:test`. Only messages with the right secret get an
  answer (`secretOf` in `worker.ts`).
- `node telegram/test.mjs` tests it without Telegram and without Cloudflare, and is part of `pnpm test`.
- `node telegram/flows.mjs` plays whole flows after a `pnpm build`, and is part of `pnpm browser`: somebody writes to the bot, taps a button, and
  the real page opens in a browser. The Telegram in between is the pretend one in `pretend.mjs`: a chat, accounts with their storage, several phones, and
  a window with Back. It refuses what Telegram refuses. When the real one refuses something that got through there, add the rule there first.
  `node telegram/flows.mjs links` runs one of them, and `PICTURES=out/look` keeps pictures.
