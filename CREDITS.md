# Credits

Our own code is MIT (`LICENSE`). It stands on other people's open source work:

| Used in | What | From | Licence |
| --- | --- | --- | --- |
| Pull the pin | Rules, physics set-up, the first 30 levels, their hints and counted odds (`vendor/actual-gameplay/`; "Down and out" is changed in `games/pull-the-pin/levels/`) | [BaesTheorem/actual-gameplay](https://github.com/BaesTheorem/actual-gameplay) at `43d499d`, © 2026 Alex Hedtke | MIT, `vendor/actual-gameplay/LICENSE` |
| Number tower | Rules (the snowmen in them are ours), the first 32 towers, solver, counted odds and the daily tower (`vendor/actual-gameplay/`: `sim/tower*`, `tower-levels/`, `tower-odds.json`) | The same project and commit | MIT, the same file |
| Save the dog | Rules, the first 30 levels and their hints, with the changes below (`vendor/actual-gameplay/`: `sim/savedog*`, `dog-levels/`) | The same project and commit | MIT, the same file |
| Pull the pin, Save the dog | 2D physics | [Planck.js](https://github.com/piqnt/planck.js) 1.5.1, © Erin Catto, Ali Shakiba | MIT |
| Army and gates, Hold the path, King on the wall, Evolution run, One more soldier, Mind the gap, The long net, Two down the slide, The last chest | 3D drawing | [Three.js](https://github.com/mrdoob/three.js) r160, © 2010-2023 three.js authors | MIT |
| One more soldier, Mind the gap, Quiet nights at sea, The last chest | The body under all figures, in Quiet nights at sea under those of the men: "Body Male - Realistic" from Human Base Meshes 1.4.1. Clothes, faces, weapons, colours and movement are ours, and the games have only the pictures rendered from it | [Blender Studio](https://www.blender.org/download/demo-files/), Dan Ulrich | CC0 |
| Quiet nights at sea | The body under the women, the female realistic one from the same Human Base Meshes 1.4.1. The rest is ours, as above | [Blender Studio](https://www.blender.org/download/demo-files/) and community contributions | CC0 |
| All | Fonts: Luckiest Guy; Baloo 2, Bowlby One, Lilita One, Nunito; in Persian Lalezar and Vazirmatn | [Fontsource](https://fontsource.org) 6.0.0 copies of the Google Fonts | Apache 2.0; SIL OFL 1.1 |

The drawing, characters, sound, music, menus and fake ads are our own.

Changed in the copied files of Save the dog:

- The hero has our own names: `dog` and `pup` in the levels, `dog_…` for its moods in the rules, and the same in comments.
- `sim/savedog.ts`, `split()`: a line that burns in two could get a zero-length end, which the physics turned into a big
  invisible box. Those ends are now dropped.
- `sim/savedog.ts` and `sim/savedog/stroke.ts`: `emit`, `fieldCountdown`, `ground()`, `handle()`, `win()` and `lose()` can be used
  by a subclass, and the ink in the pot can grow. Nothing in the copied levels plays differently.
- `slope`, `two-fires` and `heads-up` are played in our own version (`games/save-the-dog/levels/`): the same level with a saw
  or a flame closer to him, so that a tiny circle around him is not enough. The copied files are as they were.
- `lid`, `across-the-water`, `holes-below`, `moat`, `two-cliffs`, `two-caves` and `campfire` are also played in our own version, so
  that a small arch around him is not enough: the water or lava is higher, his stone is smaller, or the flame is closer.
- The odds are our own count: 500 random lines per level (`games/save-the-dog/src/odds.json`), made with the project's recipe.

Chapters 7 to 31 of Save the dog (`games/save-the-dog/levels/`), its wind, walking dogs, planks, honey, timed walls and later
ink (`src/rules.ts`) and its page of the day (`src/daily.ts`) are our own.

`pnpm build` puts every licence text on the credits page (`credits.html`), also inside the app.

## Rules for reusing code

- Only take code that has an open licence. No licence means no permission, however public the repo is.
- Put it in `vendor/<project>/` with its licence, note the commit here, and list every change to it here.
- Check art and music separately. The hero and music of Actual Gameplay were left out: the hero is another
  company's mascot, which the code licence does not cover, and the music is CC BY.
- Avoid GPL code: it would change the licence of the whole game.
