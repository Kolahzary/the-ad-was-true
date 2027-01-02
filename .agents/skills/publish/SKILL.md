---
name: publish
description: Bring a finished and tested change to the website safely, watch it go online, and take it back if something is wrong. Use it for every push to main.
---

# Publish a change

A push to `main` is the website, a few minutes later. **It needs the owner's yes** for this change.

1. On top of the newest main: `git fetch && git rebase origin/main`. Push the branch and open the pull request. After a later rebase:
   `git push --force-with-lease`, only ever to your own branch.
2. Somebody else is publishing? `node tools/lock.mjs` says who. You don't have to arrange anything: step 4 waits for its turn, also when the other one
   sits at another computer. It works only if everybody publishes with it, so never push to `main` by hand.
3. `node tools/publish.mjs <number of the pull request>` says whether the check `tests` is green for exactly this commit and whether it still fits on main, and whether a comment is still open. It changes nothing.
   Open ones come first: "Answering comments" in `AGENTS.md`.
4. With the yes: `node tools/publish.mjs <number> --publish`. It waits for its turn and the tests, pushes that commit to `main` and waits for the website. Has main
   moved on, it puts the branch on top, pushes it and has it tested again. Both changed the same lines? Then it stops, and you rebase. **Never the merge
   button** at GitHub: that makes a new commit which nobody has tested, with another address.
5. **Look at it live**: `LIVE=1 node tools/play.mjs start 412x915 "wait 3" shot` for the start page, and the same with the name of the changed game.
6. Broken? Prepare the repair at once, or a pull request that takes the change back, whichever is quicker, and ask the owner right away. The old site stays up
   when the tests fail.

A draft is not tested: `gh pr ready <number>` first. GitHub needs about 7 to 10 minutes for the tests, longer when many wait. Changing where a pull request goes or pushing again starts them anew and stops the first run: that is no failure.
The Workers don't go online with the website. Each has its own steps in its README, and its own yes.
