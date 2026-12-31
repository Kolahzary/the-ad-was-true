---
name: new-game
description: Build a new game after a misleading ad, from the first picture to the website. Use it when the owner names an ad or when an idea from issue 35 gets built.
---

# A new game

## Before any code

Write down: what does the player decide? Why is level 10 different from level 3? Why does the lazy move not win? No good answer means no game yet.
Look closely at the ad, picture by picture, and list what makes its feeling: camera, light, crowd, sounds, how fast the numbers fall. Stay close to that.
Everything drawn, named or heard is our own, so that both can be told apart side by side. Keep the ad's film and pictures outside the repo.

## Stops: the owner looks before you go on

1. **One still picture**, 412x915, made by the page itself. Compare it with the ad, point by point, before you show it.
2. **One level that can be played**, as one file. Measured on a slow phone (processor slowed 4 to 6 times), played with touch at 360x640 and 412x915.
3. Then the rest: 12 good levels are better than 40 alike. The points in the skill `new-levels` count here too.

## Building it in

Copy how a small game like `games/slide-the-glass` does it. README, "Android app", "Adding a game" is the list to follow: tile with `data-kind`, picture for shared
links, `goBack()`, `between.js`, "All games", sound switch, faces, release notes. Also:

- the rules in a file of their own without the page, so that the test can play them;
- `test.mjs` with simulated players: a good one wins, a casual one mostly, lazy habits lose;
- its save under `SHAPES` in `shared/progress.js`, and in `LESS` there if a smaller number is the better one (a time). **No test notices when this is missing**, and
  then progress that somebody moves to another phone gets lost or worse (README, "Moving progress");
- an entry in `shared/saves.json`, a visit in `tools/browser.mjs`, a paragraph under "Tests" in the README;
- a short fake ad that goes wrong, then the player gets the same game for real.

3D draws with the Three.js that is already there. Give it a way to draw less on weak phones, as Army and gates does.
