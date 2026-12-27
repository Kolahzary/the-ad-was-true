# The ad was true

Small browser games that really play like the misleading mobile game ads.

**Play them: https://kolahzary.github.io/the-ad-was-true/**

| | Game | What you do |
| --- | --- | --- |
| <img src="site/pictures/picnic-panic.jpg" width="150" alt=""> | [Picnic Panic](games/picnic-panic) | Tower defence: keep the ants off the cake |
| <img src="site/pictures/army-and-gates.jpg" width="150" alt=""> | [Army and gates](games/army-and-gates) | Slide a squad through number gates, beat the boss |
| <img src="site/pictures/pull-the-pin.jpg" width="150" alt=""> | [Pull the pin](games/pull-the-pin) | Pull pins in the right order: water, lava, goblins, 30 levels |
| <img src="site/pictures/number-tower.jpg" width="150" alt=""> | [Number tower](games/number-tower) | Beat smaller numbers to grow, 32 towers and a new one every day |
| <img src="site/pictures/hold-the-path.jpg" width="150" alt=""> | [Hold the path](games/hold-the-path) | Run around the battle, collect coins, pay for buildings, push the orcs back, 5 islands |
| <img src="site/pictures/save-the-dog.jpg" width="150" alt=""> | [Save the dog](games/save-the-dog) | Draw one line that falls and keeps the bees off him, 30 levels |
| <img src="site/pictures/save-the-king.jpg" width="150" alt=""> | [Save the king](games/save-the-king) | Match-3 where the colour you match decides what happens to the king, 25 levels |

## Run it

Needs Node 22 or newer and pnpm.

```bash
pnpm install
pnpm build    # every game, plus the start page, into dist/
pnpm serve    # http://127.0.0.1:8930
pnpm test
pnpm app      # Android app with all the games: out/the-ad-was-true.apk
```

## Layout

| Path | What |
| --- | --- |
| `games/<name>/` | One folder per game. `pnpm build` in it adds it to `dist/<name>/`, one page that shares `dist/lib` with the others |
| `site/` | Start page that lists the games and how far you got, and the credits page. Also the app's first screen |
| `vendor/` | Other people's code with its licence. The few changes are listed in `CREDITS.md` |
| `tools/lib.mjs` | Writes pages to `dist/` with Three.js, fonts and licence texts from `dist/lib`, so nothing loads from the internet |
| `tools/page.mjs` | Checks and builds games that are one hand-written page |
| `tools/android/` | The app: one full-screen WebView around `dist/` |

Each game uses what suits it, as long as it builds to one page. Every game but Picnic
Panic opens with a short fake ad that goes wrong, then the player gets the same game for real.

## Android app

`pnpm app` needs the Android SDK (build tools 36.0.0, platform 36) and a JDK, no Gradle. The app is a little over 1 MB, works
offline and has no internet permission.

- **Adding a game:** put it in `games/`, add a tile to `site/index.html`, and give the page a `window.goBack()`.
- **Back button:** the app calls `goBack()`. It returns `true` if the game used it (paused, or went to its own menu),
  otherwise the app goes to the start page, and from there out.
- **Saving:** games save in `localStorage`, all under one address, so each needs its own key names.
- **Camera cutout:** keep buttons below `env(safe-area-inset-top)`.
- **Signing:** the local Android test key, fine for trying it out. A store needs a real key, kept outside this repo. An app
  signed with another key can't update this one; it has to be uninstalled first, which deletes the progress.

Raise `versionCode` in `tools/android/AndroidManifest.xml` for every build you share.

## Website

Every push to `main` runs `.github/workflows/pages.yml`: it tests and builds all games, then publishes `dist/` to GitHub
Pages. A failing test keeps the old site up.

## Tests

- **Pull the pin:** plays every level's solution and recounts the odds shown in the game. Levels with five pulls are
  recounted by name: `node games/pull-the-pin/test.mjs the-works`. Keep Planck at exactly 1.5.1, the levels depend on it.
- **Number tower:** plays every level and a year of daily towers, and recounts the best result and the odds with a second,
  separately written version of the rules.
- **Hold the path:** simulated players (`games/hold-the-path/bots.mjs`) play every map. A sensible one has to win; standing
  still, only fighting, or only building mines and walls has to lose. `node bots.mjs 8` there prints the full comparison.
- **Save the dog:** plays every level's solution, also drawn like a finger at four frame rates, and recounts the first 60 of
  the 500 random lines behind each level's odds (one line of difference is allowed: processors round differently). `node games/save-the-dog/test.mjs the-lot` recounts all 500 of one level.
  After a change to the rules or levels, `node test.mjs count` in its folder counts them all again. Needs Planck 1.5.1 too.
- **Save the king:** checks every step of the board against a second, separately written version, plays the same moves at
  five frame rates, and lets simulated players play every level: the right colour must win, random matches much less.
  `node test.mjs table` in its folder prints how often each kind of player wins, for balancing.
- **Army and gates:** checks what the laser and the minigun are good at, and lets the simulated players in `bot.js` play 14
  levels: good ones must win more often than poor ones, and no level may be a wall. `node test.mjs table` in its folder
  prints who wins how often, with which gun.
- **Picnic Panic:** `pnpm test` only checks that the scripts parse. `bot.js` holds simulated players for balancing: load it
  in the open page, then run `SWEEP()` in the console.

## Next

- A real signing key and a GitHub Release with the APK, before sharing the app.
- Pull the pin and Number tower repeat the same sound, menu and particle code. Move it to a shared file.
