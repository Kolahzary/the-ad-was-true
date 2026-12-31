# The figures

All figures are rendered beforehand into small pictures (`../pictures`). To change one:

1. Get [Blender](https://www.blender.org/download/) 4.5 and the "Human Base Meshes" bundle 1.4.1 from the
   [demo files](https://www.blender.org/download/demo-files/) (CC0). Both stay outside the repo.
2. Render, for example the drummer. `out` is a full path, the last number list says which moments:

   ```bash
   blender -b --factory-startup --disable-autoexec human_base_meshes_bundle.blend -P drum.py -- "$PWD/out/b" 0,1,2,3,4,5,6,7
   ```

3. `python3 atlas.py` (needs Pillow) packs everything in `out/` into the sheets and writes `../src/cuts.ts`, which says how much of its field every
   figure fills.

| Script       | What                                                                                      | Into      | Moments                          |
| ------------ | ----------------------------------------------------------------------------------------- | --------- | -------------------------------- |
| `fig.py`     | bones, clothes, stances and light, used by all others                                     |           |                                  |
| `zombie.py`  | the horde, kinds 0 to 3                                                                   | `out/z`   | 0-7 running, 8-11 falling        |
| `soldier.py` | the squad (`s`) and the two strong heroes (`a`, `b`); into `out/s` they swim              | `out/aim` | 0-7 running, 8-9 standing; 0-7   |
| `helper.py`  | thrower (`t`), doctor (`m`), mechanic (`e`), the same way                                 | `out/aim` | the same                         |
| `big.py`     | the big one with the gun                                                                  | `out/b`   | 0-7                              |
| `boss.py`    | the last one with the sign                                                                | `out/b`   | 0-7 walking, 8-10 the blow       |
| `drum.py`    | the drummer                                                                               | `out/b`   | 0-7                              |
| `sand.py`    | the desert                                                                                | `out`     |                                  |
