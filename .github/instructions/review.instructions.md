---
applyTo: "**"
---

# Reviewing a pull request here

`AGENTS.md` has the rules of this repo, `README.md` the layout. Small browser games, played by people on phones, on a website, in an Android app
and in Telegram. What they have won must never get lost.

## Look hardest at

- **Saves.** Old saves always work, also after going back a version. Levels keep their id, order and rules. What is saved in a new way needs a shape
  in `SHAPES` in `shared/progress.js` and an example in `shared/saves.json`.
- **Two devices.** `both()` and `weave()` in `shared/progress.js` bring saves together. Nothing that was won or begun on either side may vanish
  without a word, whichever device comes first.
- **Saves from outside.** Progress codes, linked devices and Telegram can bring damaged ones. A game must not stop or mix up levels because of them.
- **Older apps.** An installed app takes new games without a new app. Pages must not need an address or an answer that an older app doesn't have
  (`tools/android/`, `Versions.java`). Say what an older app would do.
- **The Workers** in `telegram/`, `results/`, `devices/` and `tries/` get input from strangers: limits, secrets, private words in a log or an answer.
- **Three languages.** A new sentence goes through `t()` and has a place in the texts. Persian is written from right to left: also look at it
  sideways and on 360x640.
- **Tests** that were weakened, skipped, or would also pass without the change.

## A useful comment

- Says what somebody does, and what goes wrong then. One problem, one comment.
- Is checked against the tests that are there. Say so when you only suspect something.
- Names everything that has the same mistake in one comment, not one comment for each place.

## Not worth a comment

- Style, short names, `a && b()` as a line, long lines, missing comments: Prettier and Oxlint decide.
- Code in `vendor/` and files called `*.gen.json`.
- Something that can't happen in play and wouldn't harm anybody.
