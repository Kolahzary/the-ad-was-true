# The ad was true

Small browser games that really play like the misleading mobile game ads.

| | Game | What you do |
| --- | --- | --- |
| <img src="site/pictures/picnic-panic.jpg" width="150" alt=""> | [Picnic Panic](games/picnic-panic) | Tower defence: keep the ants off the cake |
| <img src="site/pictures/army-and-gates.jpg" width="150" alt=""> | [Army and gates](games/army-and-gates) | Slide a squad through number gates, beat the boss |
| <img src="site/pictures/pull-the-pin.jpg" width="150" alt=""> | [Pull the pin](games/pull-the-pin) | Pull pins in the right order: water, lava, goblins, 30 levels |

## Run it

Needs Node 22 or newer and pnpm.

```bash
pnpm install
pnpm build    # every game, plus the start page, into dist/
pnpm serve    # http://127.0.0.1:8930
pnpm test
```

## Layout

| Path | What |
| --- | --- |
| `games/<name>/` | One folder per game. `pnpm build` in it writes `dist/<name>/index.html`, a single page |
| `site/` | Start page that lists the games |
| `vendor/` | Other people's code with its licence, never edited here (see `CREDITS.md`) |
| `tools/page.mjs` | Checks and copies games that are one hand-written page |
| `tools/android/build.sh <name>` | Turns a built game into `dist/<name>.apk`, signed with the local test key |

Each game uses what suits it, as long as it builds to one HTML page. Army and gates and Pull the
pin open with a short fake ad that goes wrong, then the player gets the same game for real.

## Tests

- **Pull the pin:** plays every level's solution and recounts the odds shown in the game. Levels with five pulls are
  recounted by name: `node games/pull-the-pin/test.mjs the-works`. Keep Planck at exactly 1.5.1, the levels depend on it.
- **Picnic Panic, Army and gates:** `pnpm test` only checks that the scripts parse. `bot.js` in each folder holds
  simulated players for balancing: load it in the open page, then run `SWEEP()` or `BOTS()` in the console.

## Next

- One Android app with all the games: the start page becomes its first screen. Needs Three.js and the fonts inside
  the app (they load from the internet now), and a Back button that works in every game.
- Number tower and Save the dog, on the same open source project as Pull the pin, with our own art.
- Pull out shared sound, menu and fake-ad code once a fourth game shows what really repeats.
