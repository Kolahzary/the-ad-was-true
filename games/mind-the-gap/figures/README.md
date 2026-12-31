# The figures

Everything one sees in the field is rendered beforehand into the pictures in `../pictures`. To change something:

1. Get [Blender](https://www.blender.org/download/) 4.5 and the "Human Base Meshes" bundle 1.4.1 from the
   [demo files](https://www.blender.org/download/demo-files/) (CC0). Both stay outside the repo.
2. Render, for example the men with hammers. `out` is a full path:

   ```bash
   blender -b --factory-startup --disable-autoexec human_base_meshes_bundle.blend -P army.py -- "$PWD/out/e" h 0,1,2,3,4,5,6,7,8,9,10,11
   ```

3. `python3 atlas.py` (needs Pillow) packs everything in `out/` into the pictures.

Bones, clothes, stances and light come from `fig.py` of [One more soldier](../../one-more-soldier/figures).

| Script         | What                                                                                                            | Into            | Then                              |
| -------------- | --------------------------------------------------------------------------------------------------------------- | --------------- | --------------------------------- |
| `army.py`      | the crowd (`0`, `1`, `2`), big shields `t`, hammers `h`, quick feet `q`; moments 0-7 run, 8-11 fall              | `out/e`         | which one, moments                |
| `army.py`      | archers `a`, `a2`, `a3` and drummers `d`, `d2`, `d3`, one for each number of stars; moments 0, 1 and 0, 2          | `out/e`         | which one, moments                |
| `army.py`      | the pictures on the cards, `a` and `d`                                                                          | `out/card`      | which one, 0                      |
| `dragon.py`    | the dragon with one, two and three stars                                                                        | `out/e/dragon1.png` | 1, 2 or 3                     |
| `stake.py`     | six stakes                                                                                                      | `out/e`         |                                   |
| `rock.py`      | three heaps of rock                                                                                             | `out/e`         |                                   |
| `ground.py`    | what lies on the ground: a fire, the same one burnt down, two ponds                                             | `out/e`         | samples, threads                  |
| `card_wood.py` | the picture on the card for wood                                                                                | `out/card-wood.png` |                               |
| `land.py`      | the land, seen by the same camera as in the game: `land`, or `ford` with a stream                               | `out`           | which one, width, height, samples, threads |
