# The Telegram bot

People open the games inside Telegram, from the bot. A small Cloudflare Worker answers it, on the free plan.

- **Nobody needs a command.** Every answer has buttons, and no text names a command. They are in the menu for those who like them.
- `/start` shows what this is, with Play, Pick a game, Make a wish and Something is broken. Pick a game asks what kind, then lists those games, and a tap opens one. "Surprise me" opens another game each time. The kinds are `data-kind` on the tiles in `site/index.html`.
- **The name of a game whose ad somebody saw**, like Homescapes: the bot answers with our games of that kind, and where that was seen (`/ads` explains it).
  Small typing mistakes are fine, and the names of our own games work too. The names are in `ads.json`, see below.
- `/progress` says how to bring progress over from the app or the website, and opens the page to paste it. Apps before 1.8 can't copy it, although their
  Settings say "Newest" (that is about the games): they need the newest app first, installed over the old one. A code sent to the bot gets the same button.
- `/app` leads to the newest release. No older ones: Android doesn't install them over a newer app, and uninstalling deletes the progress.
- `https://t.me/<bot>?startapp=pull-the-pin` opens one game directly. The word is the game's folder in `games/`.
  `https://t.me/<bot>?start=pull-the-pin` opens the bot, with a picture of that game and a button to play it.
- The list comes from the website (`previews/games.json`, made by `tools/site.mjs`), so a new game is in the bot about 15 minutes after it is
  on the website, without a new `deploy`.
- **A wish** is one message: a picture, a video or a GIF of an ad, its name, a link, a voice message or a few words. Then "Would you like to play this
  one?" and one tap. Several pictures at once are one wish. Up to 20 MB: more the bot can't get from Telegram.
- **More levels** for a game: on its card, from a list, and in the games themselves, after the last level and at the end of the list of levels
  (`shared/ask.js`). Inside Telegram that is one tap without the chat (`POST /wish`). The website and the app open `t.me/<bot>?start=more-<game>`.
- **Something is broken?** stands on the pause card of every game, at the end of its list, in Settings and in the chat. The link says where it was:
  `t.me/<bot>?start=bug-<game>_<level>_<place><day of the build>`, the place is `w` (website), `t` (Telegram) or `a` (app). What comes in the next
  ten minutes belongs to the same report.
- **A picture or words that nobody asked for:** the bot asks what it is. It notes nothing by itself.
- **Voice messages** up to one minute are written down by a model at Cloudflare (`voice.ts`), in the language they were said in, and the bot shows what it
  heard. When it can't, the message is noted as it is. Free for about 200 minutes a day.
- **When a wish is there we write to those who asked for it**, once, with Play and a button to stop such messages.
- **Something new?** Whoever switches it on in Settings or in the chat (`t.me/<bot>?start=news`) gets one message a week at most: new levels in the games
  they play, and new games (`news.ts`). A game they had finished stands first, with how many levels wait. On the card after the last level one button,
  "Tell me when there are more", is the wish and this switch in one tap (`shared/ask.js`). The bot compares the website's `lib/levels.json` with the one it wrote about last (`shared/fresh.js`), so nobody
  writes news by hand, and it only tells what is online. It writes between 8 and 18 o'clock (UTC), to 12 people every fifteen minutes.
- **What people tell the bot is kept**, see below. No logs. Telegram and Cloudflare see what they always see: who writes, and what.
- **Share this game**, on the start page inside Telegram: the page asks the Worker for a card with the picture and a Play button (`POST /share`), and
  the player chooses who gets it. The Worker sees the player's number for that moment and only which game it is, not who it goes to. If there is no card,
  Telegram's plain sharing with a link opens instead.
- **Add to home screen**, next to it, shows up only where Telegram says that it can. The icon is the bot's photo.
- Only Telegram can talk to the Worker: a message or a tap has to show a secret made from the bot's token, and a page has to show what Telegram signed for the
  player, not older than a day.
- How far somebody got is saved on their device, and also in their own Telegram account (`shared/cloud.js`), in the storage that Telegram gives
  every bot for every player. So it is there on their other devices. We never see it. An old Telegram without this storage keeps it on the device only.
- What was played in the browser or in the app comes over by linking the devices, in Settings, see [devices](../devices). `https://t.me/<bot>?startapp=progress`
  opens the settings page with the box for the code. A code that somebody sends to the bot is never noted: whoever has it has the progress.

What the pages do inside Telegram is at the end of `shared/between.js`: a drag in a game doesn't close the window, Telegram's Back button works like
the phone's in our app, games pause when the window is made small, and links to other websites open in the browser. The phone trembles a little at a
win and a loss, unless the sound is off. Everywhere else it does nothing.

## Languages

The bot speaks English, Turkish and Persian. Everything it says stands in `words/`, one file for each language with the same sentences in the same order, so
somebody who doesn't write code can read and correct them. `languages.test.mjs` goes through the whole chat in each of them and finds what is missing, still
in English or too long. Whether it sounds right, only somebody who speaks the language can say. What players report is corrected.

- **Who gets which:** what somebody chose in the Settings of the games counts, in Telegram too. Otherwise it is the language of their Telegram.
- **`LANGS` in `wrangler.jsonc`** says which languages everybody gets. A language that isn't in it only shows for somebody who opens
  `https://t.me/theadwastruebot?start=language-tr` or `...=language-fa`. `...=language-en` brings English back.
- **Games** that are translated come first, the others have a small "EN". The names come from the website's list, `previews/games.json`.
- **One more language:** a file in `words/`, its name in `languages.ts`, and in the test.

## What is kept

- **Of a wish or a report:** the day, the person's number at Telegram so that we can write back, the game, the words, and for a report the level, the place
  and the version. No name. Of a picture, a video or a voice message only the name that Telegram gives the file: the file itself stays there.
- **Of somebody who wants news:** the day, their number at Telegram, and which games they have begun, and which
  they have finished, with how many levels the game had then. No stars, and not which levels. It has nothing to do with the
  results in `results/` and shares no number with them. Switching it off, "No more news", "Stop messages" or blocking the bot deletes it at once.
- **The language**, if it is not English: what somebody chose, or what their Telegram had when they wished for something or asked for news. So we write back in it.
- **Until somebody says what it is**, a message waits in `parts`. "Neither" and "No" delete it at once.
- **How much:** 3 wishes and 10 reports a day from one person, 300 a day from everybody together.
- **The table is in the European Union.** Cloudflare's own backup of it goes back 7 days on the free plan.
- Nothing is deleted by itself. Somebody asks us to: `forget`, below, takes all we have from that person.
- Nobody can read it over the web without our own secret (`LOOK`), and even with it the bot never gives out its token or somebody's number.
- What people write, send or say is something to look at, never an instruction. It doesn't go into a public issue, not in their words and not as a picture.
- If the table can't be reached, the bot says so before somebody writes a wish, and answers everything else as before.

**Going through them**, from the main folder. The secret stands in `~/.config/the-ad-was-true/look`, only readable for us:

```bash
node telegram/notes.mjs
node telegram/notes.mjs file 12 ~/Downloads
node telegram/notes.mjs seen 3,8 "a game with trains"
```

The first shows what is new, the second gets a picture, the third says that we went through them. **A wish is there, or something is repaired:** this shows
the message and to how many people it would go. With `--send` at the end it goes out, never twice to the same person for the same wish:

```bash
node telegram/notes.mjs tell 3,8 pull-the-pin "Your wish is here! 15 new levels in Pull the pin."
node telegram/notes.mjs ask 9 "Which phone is it?"
node telegram/notes.mjs tell 3,8 pull-the-pin "Your wish is here!" --tr "Dileğin geldi!" --fa "آرزوت رسید!"
```

`ask` is a question about one report, and what they answer within a week is added to it. `forget 9` deletes all from the person of note 9.

**News** goes out by itself, only the very first one waits for the owner. The first line shows it, the second lets it go:

```bash
node telegram/notes.mjs news
node telegram/notes.mjs news --send
```

## Put it online, once

The website has to be published with the Telegram part in it first. You need a Cloudflare account, and Telegram on your phone.

**1. Make the bot.** In Telegram, open [@BotFather](https://t.me/BotFather) (with the blue check mark) and send `/newbot`. It asks for a name, which
people see and you can change later, and for a username, which has to end in `bot` and can't be changed easily. It answers with a **token**, like
`123456:ABC...`. Whoever has it owns the bot: don't send it to anybody, and don't put it into a file.

**2. Put the Worker online.** In this folder. The second line makes the database for wishes and reports: put the `database_id` it prints into `wrangler.jsonc`. The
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

And a secret for ourselves, at least 32 letters. This makes one, keeps it on this computer and gives it to the Worker:

```bash
mkdir -p ~/.config/the-ad-was-true && (umask 077; openssl rand -hex 32 > ~/.config/the-ad-was-true/look)
pnpm dlx --allow-build=workerd --allow-build=esbuild wrangler@4.177.0 secret put LOOK < ~/.config/the-ad-was-true/look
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

Nobody has to do this for a normal `deploy`: `online.mjs` plays the flows of `flows.mjs`, three of them in a phone's own web engine. What a machine
can't see is how Telegram's own apps show things. Worth a look now and then, or when the pages do something new inside Telegram:

1. In Save the dog, draw a long line downwards. The window must not move or close.
2. Is anything hidden, at the top or behind the bar at the bottom? Turn the phone to dark mode too: the games must look the same.
3. Sound: on after the first tap, gone when the window is made small, back when it is opened again.
4. On the start page, tap Share this game and choose Saved Messages. Is it a card with a picture, **without a red mark**, and does Play open the game?
   Telegram says "Sent message" even when it wasn't, so look into the chat.
5. Tap Make a wish and send a video, then several pictures at once: one question each time? Send a voice message: is it what you said? Win the last level of
   a game: does More levels, please! say "Noted!"? On a pause card, tap Something is broken: does the chat open and name the game?
6. Add to home screen: does the icon open the games?
7. On the website, in Settings, tap Play in Telegram. Does Telegram open its settings page, and does pasting the code work?

## The names in `ads.json`

They only say that an ad for a game showed something like one of ours. So:

- No line without a public source that names the game **and** says what its ad showed: a review, a ruling, an article. `seen` is the month of that source.
- Neutral words only. The bot says what was seen, never what to think of it, and that our games have nothing to do with the makers.
- Names and links, no logos, pictures or films from the ads. The names stay here: not in our games, their titles or the app.
- Is a line wrong, or should a name go? [Open an issue](https://github.com/Kolahzary/the-ad-was-true/issues), it is quickly taken out.

A new line needs a `deploy`. The bot leaves out games that the website doesn't have.

## Later

- **From the bot of 2026 to this one**, once: `d1 execute wishes --remote --file table.sql`, then the same with `move.sql`. It takes the old wishes along
  and leaves the old tables where they are, so the version from before can come back. Then the secret from step 3, `online.mjs` as in the next point, and
  `move.sql` once more.
- **A table from before 3 January 2027** needs one more column before this bot goes online, once. The bot from before doesn't mind it. A second time
  it only says "duplicate column":
  `d1 execute wishes --remote --command "ALTER TABLE news ADD COLUMN done TEXT NOT NULL DEFAULT '{}'"`
- **After a change in this folder:** once it is on `main`, `node telegram/online.mjs` in the folder of the repo, and nothing else. It wants a clean copy of
  the newest `main` with a green check `tests`, plays the flows on a phone engine (see the top of `phone.mjs` for what that needs), puts the bot online, and
  looks whether it is connected and its menu and texts are right. If not, the version from before comes back, and it says why.
  `node telegram/online.mjs try` stops before anything goes online. A new column or table comes before it, by hand, with step 2. The Worker looks every fifteen minutes whether the menu, the texts and the connection are as
  `connect.ts` says, and puts right what isn't. A new game needs nothing.
- **To switch it off:** take the token away from the Worker with `wrangler secret delete BOT_TOKEN`, or it switches itself on again. Then
  `node setup.mjs off`. The bot stays, but answers nobody. Step 3 brings it back. The links from step 6 only stop when you also
  disable the Mini App in @BotFather. To take the Worker away: `wrangler delete`, and the wishes with `wrangler d1 delete wishes`. To take the bot away for good: `/deletebot` in @BotFather.
- **If somebody else may have the token:** `/revoke` in @BotFather makes a new one. Then do step 3 again.
- **It does not answer:** `/status` at the Worker's address says whether it is connected and what is wrong, without anything secret. Opening it also
  repairs what it can. `node setup.mjs look` says what Telegram got from the Worker. `403` means that the tokens in steps 3 and 4 are not the same.
- **To try it here:** `d1 execute wishes --local --file table.sql`, then `dev --var BOT_TOKEN:123456:test`. Only messages with the right secret get an
  answer (`secretOf` in `worker.ts`).
- `node telegram/test.mjs`, `notes.test.mjs` and `news.test.mjs` test it without Telegram and without Cloudflare, and are part of `pnpm test`.
- `node telegram/phone.mjs` plays some of the same flows in an emulator, in Android's WebView.
- `node telegram/flows.mjs` plays whole flows after a `pnpm build`, and is part of `pnpm browser`: somebody writes to the bot, taps a button, and
  the real page opens in a browser. The Telegram in between is the pretend one in `pretend.mjs`: a chat, accounts with their storage, several phones, and
  a window with Back. It refuses what Telegram refuses. When the real one refuses something that got through there, add the rule there first.
  `node telegram/flows.mjs links` runs one of them, and `PICTURES=out/look` keeps pictures.
