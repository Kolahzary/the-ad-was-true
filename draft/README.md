# Draft of the game on the old ship (issue 524)

Two weeks that can be played, the rules, the pictures and everything that was counted. This folder never goes to `main`: it is there to be read and copied from.
The code is a quick try-out, written tight. Write it anew for the repo, in TypeScript like the other games. The rules and the pictures can be taken over.

## Look at it

Open `ship/the-ship.html` in a browser. It is one file and needs nothing else. `#1` or `#2` at the end of the address opens that week.

## What is where

| File | What |
| --- | --- |
| `ship/rules.mjs` | the rules and the solver, without a page |
| `ship/weeks.json` | the two weeks |
| `ship/play/` | the page. After `pnpm install`, `cd draft/ship && node make.mjs` makes `the-ship.html` from it |
| `ship/out/web/` | the pictures as the page uses them: the ship, six people in six states each, fan and porthole broken, mended and new |
| `ship/src/*.py`, `b.sh`, `web.py` | how the pictures are made with Blender. The body is the one from `games/one-more-soldier/figures/README.md`, free for everybody, and is in `CREDITS.md`. New people: `bed.py` |
| `ship/check.mjs` | plays random weeks on the page and counts again what it shows. `CHROME=/path/to/chrome node check.mjs 15` |
| `ship/speed.mjs`, `see.mjs` | how long a picture takes on a slowed processor, and single pictures of an evening |
| `weeks/NOTES.md` | the rules in words, what was counted, what is weak. Read this first |
| `weeks/twelve.mjs` | the twelve ideas for a week, and the search that finds good weeks for each |
| `weeks/both-*.json`, `twelve-*.json` | the weeks that were found. `cd draft/weeks && node quiz2.mjs 7` shows one for idea 7 in words |

The people in the pictures: `s` Gregor the stoker, `c` Alfons the cook, `g` Nila, and `b`, `f`, `m` the boy, the fisher and the mate. Their names are in `ship/play/main.js`.
