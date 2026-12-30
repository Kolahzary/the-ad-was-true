// All levels there are, for the results that players send (see results/README.md): dist/lib/levels.json. The pages of the website read it
// unless that is switched off, and the Worker takes no other levels.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { FACES, LEVELS, facesOf } from "./faces.mjs";
const ROOT = join(import.meta.dirname, "..");
export const resultsAt = process.env.RESULTS_AT ?? readFileSync(join(ROOT, "results/address.txt"), "utf8").trim();

/** Not in LEVELS, because its list of bridges has no "Updated" badges. Only the endless road and One week at the court have no levels. */
const MORE = { "army-and-gates": { save: "bridges", from: "levels.js", list: (m) => m.BRIDGES, but: ["say"] } };
/** The most stars a level can have, where it isn't three. */
export const TOP = {
  "bring-the-sheep-home": 2,
  "drive-the-digger": 2,
  "everything-fits": 1,
  "from-nobody-to-boss": 2,
  "in-the-tall-grass": 2,
  "the-mending-shop": 1,
  "the-old-house": 2,
  "the-sushi-belt": 2,
  "three-tools": 2,
};
const json = (f) => JSON.parse(readFileSync(f, "utf8"));

/** { game: { save, changed, levels: [[id, version], ...] } }, the levels in the order in which they are played. */
export const allLevels = async () => {
  const out = {};
  for (const [game, how] of Object.entries({ ...MORE, ...LEVELS }).sort(([a], [b]) => (a < b ? -1 : 1))) {
    const now = await facesOf(game, how),
      { changed } = LEVELS[game] ? JSON.parse(await FACES(game)) : { changed: [] },
      ids = how.dirs
        ? how.dirs.flatMap((d) => json(join(ROOT, "games", game, d, "chapters.json")).flatMap((c) => c.levels))
        : Object.keys(now);
    if (ids.length !== Object.keys(now).length || !ids.every((id) => now[id]))
      throw new Error(`${game}: the chapters and the levels are not the same`);
    out[game] = { save: how.save, changed, levels: ids.map((id) => [id, now[id]]) };
  }
  return out;
};
