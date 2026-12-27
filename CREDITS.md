# Credits

Our own code is MIT (`LICENSE`). It stands on other people's open source work:

| Used in | What | From | Licence |
| --- | --- | --- | --- |
| Pull the pin | Rules, physics set-up, 30 levels, hints and counted odds (`vendor/actual-gameplay/`) | [BaesTheorem/actual-gameplay](https://github.com/BaesTheorem/actual-gameplay) at `43d499d`, © 2026 Alex Hedtke | MIT, `vendor/actual-gameplay/LICENSE` |
| Number tower | Rules, 32 levels, solver, counted odds and the daily tower (`vendor/actual-gameplay/`: `sim/tower*`, `tower-levels/`, `tower-odds.json`) | The same project and commit | MIT, the same file |
| Pull the pin | 2D physics | [Planck.js](https://github.com/piqnt/planck.js) 1.5.1, © Erin Catto, Ali Shakiba | MIT |
| Army and gates, Hold the path | 3D drawing | [Three.js](https://github.com/mrdoob/three.js) r160, © 2010-2023 three.js authors | MIT |
| All | Fonts: Luckiest Guy; Baloo 2, Bowlby One, Lilita One, Nunito | [Fontsource](https://fontsource.org) 6.0.0 copies of the Google Fonts | Apache 2.0; SIL OFL 1.1 |

The drawing, characters, sound, music, menus and fake ads are our own.

`pnpm build` puts every licence text on the credits page (`credits.html`), also inside the app.

## Rules for reusing code

- Only take code that has an open licence. No licence means no permission, however public the repo is.
- Put it in `vendor/<project>/` with its licence, note the commit here, and don't edit it there.
- Check art and music separately. The hero and music of Actual Gameplay were left out: the hero is another
  company's mascot, which the code licence does not cover, and the music is CC BY.
- Avoid GPL code: it would change the licence of the whole game.
