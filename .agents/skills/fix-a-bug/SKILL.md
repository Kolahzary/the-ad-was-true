---
name: fix-a-bug
description: Repair a bug or an unfair or unclear level in one of the games, the website, the app or the Workers. Use it for every issue that is not a new game or a set of levels.
---

# Repair something

1. **See it yourself first.** Follow the issue with `tools/play.mjs` or a small script. Can't see it? Say so in the issue, with what you tried.
2. **Find the cause**, not only the place where it shows. Could the same mistake be in other games? They were built alike: look there too.
3. **A test that fails before the repair** and passes after it, where that is possible.
4. **Repair it in the smallest way.** Better levels come before new rules. A rule that is needed must be easy to see and the same everywhere.
5. A level that plays differently now gets "Updated" on its tile: `tools/faces.mjs`.
6. Check: `pnpm --filter <game> test` and `VISIT="part of a visit's name" pnpm browser <game>` while you work, then everything as in `AGENTS.md`.
7. Pull request with cause, repair and numbers before and after, in plain words. Alone: go on with the skill `publish`. In a team: stop here, planning
   publishes.

Not a real problem? Write the numbers into the issue and close it.
A test that fails only sometimes is a bug as well: find out why, don't just run it again.
