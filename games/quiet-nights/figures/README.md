# The figures

The ship, the crew and what breaks are rendered beforehand into small pictures (`../pictures`). To change one:

1. Get Blender 4.5 and the "Human Base Meshes" bundle 1.4.1, as `games/one-more-soldier/figures/README.md` says. Both stay outside the repo.
   Bones, clothes and light come from `fig.py` in that folder.
2. Render. `out` is a full path, for example Gregor asleep, too hot, wet and with a box on deck:

   ```bash
   blender -b --factory-startup --disable-autoexec human_base_meshes_bundle.blend -P bed.py -- "$PWD/out" s 0,1,2,4
   ```

3. `python3 web.py` (needs Pillow) makes the small ones out of them. The page uses only those that `../src/ship.ts` names.

| Script     | What                                                                                          | After `--`               |
| ---------- | --------------------------------------------------------------------------------------------- | ------------------------ |
| `bed.py`   | somebody of the crew: `s` Gregor, `g` Nila, `f` Henrik, `m` Amara, `c` Alfons, `b` Jonte        | `"$PWD/out" s 0,1,2,4`   |
| `thing.py` | the fan and the porthole: broken, mended for a night, new                                     | `"$PWD/out"`             |
| `ship.py`  | the ship, cut across. A third cabin is the upper one drawn twice, see `../src/ship.ts`         | `"$PWD/out" 900 1400`    |

Moments of somebody: 0 asleep, 1 too hot, 2 wet, 3 kept awake by noise, 4 carrying a box, 5 reading.
