// What every level is like to play, as a short word. It changes when the level does, and then the players who have already done it see
// "Updated" on its tile (shared/updated.ts). The build puts the words into each game.
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
const GAMES = join(import.meta.dirname, "../games"),
  THEIRS = "../../vendor/actual-gameplay";

/** Where a game keeps its levels, how they are saved, and what doesn't count: words, scenery, what the stars ask for, stored ways to do it.
 *  `dirs`: folders with one file for each level.
 *  `rules`: a rule that changed how some levels are won, without a change in the levels: which ones, and a word for the rule.
 *  Not here: Army and gates (one long bridge) and One week at the court (endings). */
export const LEVELS = {
  "bucket-brigade": { save: "buckets", from: "levels.ts", but: ["say", "key"] },
  "bring-the-sheep-home": { save: "sheep", from: "fields.ts", list: (m) => m.CHAPTERS.flatMap((c) => c.fields) },
  "dig-to-the-fish": { save: "digfish", from: "levels.ts", but: ["tip", "stuck", "say", "fresh", "stars", "way"] },
  "drive-the-digger": { save: "digger", from: "mines.ts", list: (m) => m.PLANS, but: ["par"] },
  "escape-the-zombies": { save: "zombies", from: "levels.ts", but: ["tip", "fresh", "par"] },
  "everything-fits": { save: "flat", from: "homes.ts", list: (m) => m.homes, but: ["keys"] },
  "evolution-run": { save: "evorun", from: "levels.ts", but: ["hint", "world"] },
  "fins-or-shoes": { save: "fins", from: "tracks.ts", list: (m) => m.tracks, but: ["text"] },
  "freezing-town": { save: "freezetown", from: "levels.ts", but: ["tip", "fresh", "stars"] },
  "from-nobody-to-boss": { save: "boss", from: "towns.ts", list: (m) => m.days, but: ["before", "after"] },
  "gears-at-the-gate": { save: "gears", from: "levels.ts", but: ["say", "few", "key", "then", "later"] },
  "hold-the-path": { save: "holdpath", from: "maps.ts", list: (m) => m.MAPS, but: ["hint", "theme", "par"] },
  "in-the-tall-grass": { save: "grass", from: "nights.ts", list: (m) => m.nights },
  "judge-under-the-tree": {
    save: "judge",
    from: "cases.ts",
    list: (m) => m.cases,
    but: ["name", "before", "after", "say", "call", "prop", "tends"],
  },
  "keep-them-warm": { save: "warm", from: "levels.ts", but: ["tip", "fresh", "stars"] },
  "king-on-the-wall": { save: "kingwall", from: "levels.ts", but: ["tip", "habit"] },
  "magicians-rings": { save: "rings", from: "shows.ts", list: (m) => m.shows, but: ["name", "say", "after"] },
  "the-short-runway": { save: "runway", from: "levels.ts", but: ["say", "key", "tip", "pick", "stops", "sky"] },
  "after-the-rain": { save: "rain", from: "levels.ts", but: ["tip"] },
  "mind-the-gap": { save: "gap", from: "levels.ts", but: ["hint"] },
  "the-long-net": { save: "longnet", from: "days.ts", list: (m) => m.days, but: ["name", "tip", "stars"] },
  "one-more-soldier": { save: "squad", from: "levels.ts", but: ["hint", "stars", "look"] },
  "number-tower": { save: "numtower", dirs: [`${THEIRS}/tower-levels`, "levels"], but: ["hint", "solution", "stars"] },
  "picnic-panic": { save: "picnicTables", from: "tables.js", list: (m) => m.TABLES, but: ["say", "airSigns"] },
  "pull-the-pin": { save: "pullpin", dirs: [`${THEIRS}/levels`, "levels"], but: ["hint", "solution", "stars"] },
  "save-the-dog": {
    save: "savedog",
    dirs: [`${THEIRS}/dog-levels`, "levels"],
    but: ["hint", "decor", "solution", "stars"],
    rules: [[(level) => level.homes, "has to get home"]],
  },
  "save-the-king": {
    save: "saveking",
    from: "dig-levels.ts",
    list: (m) => [...m.levels, ...m.digs.flatMap((c) => c.levels)],
    but: ["tip", "fresh", "stars"],
  },
  "slide-the-glass": { save: "bar", from: "bars.ts", but: ["hint", "spare"] },
  "small-fish-big-sea": {
    save: "fish",
    from: "seas.ts",
    list: (m) => m.CHAPTERS.flatMap((c) => c.seas),
    but: ["foe", "first"],
  },
  "something-is-wrong": { save: "wrong", from: "levels.ts", but: ["text"] },
  "spell-your-way-out": {
    save: "spell",
    from: "scenes.ts",
    list: (m) => m.levels.map(({ id, letters, ways }) => ({ id, letters, ways })),
  },
  "spell-your-way-out-tr": {
    save: "spelltr",
    from: "scenes.ts",
    list: (m) => m.levels.map(({ id, letters, ways }) => ({ id, letters, ways })),
  },
  "spell-your-way-out-fa": {
    save: "spellfa",
    from: "scenes.ts",
    list: (m) => m.levels.map(({ id, letters, ways }) => ({ id, letters, ways })),
  },
  "the-barber": { save: "barber", from: "customers.ts", but: ["text", "when", "glad", "say", "paper"] },
  "the-bus-that-grows": { save: "bus", from: "days.ts", but: ["tip", "fresh", "two", "three", "lost", "without"] },
  "the-last-train": { save: "train", from: "journeys.ts", but: ["tip", "fresh"] },
  "the-little-hotel": { save: "hotel", from: "nights.ts", list: (m) => m.NIGHTS, but: ["text", "after", "soon"] },
  "the-mending-shop": { save: "mend", from: "things.ts", list: (m) => m.things, but: ["who", "before", "after"] },
  "the-old-house": {
    save: "attic",
    from: "cases.ts",
    list: (m) => m.CASES,
    but: ["title", "intro", "line", "end", "keep", "look", "text", "note", "asks", "x", "y"],
  },
  "the-plague-doctor": { save: "doctor", from: "towns.ts", list: (m) => m.TOWNS, but: ["text", "par"] },
  "the-sushi-belt": { save: "belt", from: "evenings.ts", list: (m) => m.nights, but: ["before", "after", "cast"] },
  "the-winter-clearing": { save: "glade", from: "maps.ts", list: (m) => m.maps, but: ["text", "tip", "par"] },
  "three-tools": {
    save: "house",
    from: "houses.ts",
    /* a house without a piano and without snow says nothing about them, as before there were any */
    list: (m) =>
      m.houses.map(({ plan: { piano, snow, ...plan }, ...h }) => ({
        ...h,
        plan: { ...plan, ...(piano < 0 ? {} : { piano }), ...(snow.includes(true) ? { snow } : {}) },
      })),
    but: ["before", "after", "least"],
  },
  "two-down-the-slide": {
    save: "twoslide",
    from: "slides.ts",
    list: (m) => m.slides,
    but: ["name", "text", "place", "star", "cuts", "gold", "ways", "also"],
  },
  "the-last-chest": { save: "chest", from: "levels.ts", but: ["hint"] },
  "quiet-nights": { save: "ship", from: "weeks.ts", list: (m) => m.weeks },
  "under-the-sand": { save: "sand", from: "maps.ts", list: (m) => m.maps, but: ["text", "left"] },
  "whole-cakes-only": { save: "cakes", from: "days.ts", list: (m) => m.days, but: ["text", "par"] },
};

/** How many levels came at once, the newest set last. Whoever had finished all before a set is told that there is more (shared/more.js).
 *  New levels? Put their number at the end, or nothing builds. A new game starts with one number. */
export const SETS = {
  "after-the-rain": [21, 10],
  "army-and-gates": [12],
  "bring-the-sheep-home": [30, 15],
  "bucket-brigade": [15, 12],
  "dig-to-the-fish": [15, 12, 13, 9],
  "drive-the-digger": [12, 12, 6],
  "escape-the-zombies": [30, 15],
  "everything-fits": [30, 15],
  "evolution-run": [15, 12],
  "fins-or-shoes": [24, 12],
  "freezing-town": [12, 12],
  "from-nobody-to-boss": [15, 12],
  "gears-at-the-gate": [15, 15],
  "hold-the-path": [5, 5, 3],
  "in-the-tall-grass": [24, 12],
  "judge-under-the-tree": [21, 15],
  "keep-them-warm": [30, 15],
  "king-on-the-wall": [15, 15],
  "magicians-rings": [18, 15],
  "mind-the-gap": [14, 12],
  "number-tower": [32, 15, 10],
  "one-more-soldier": [14, 12],
  "picnic-panic": [8, 3],
  "pull-the-pin": [30, 15, 15, 15],
  "quiet-nights": [12],
  "the-last-chest": [12],
  "save-the-dog": [30, 25, 100, 10],
  "save-the-king": [25, 15, 15, 10],
  "slide-the-glass": [30, 15, 10],
  "small-fish-big-sea": [15, 10, 10],
  "something-is-wrong": [36, 12],
  "spell-your-way-out": [25, 15, 10],
  "spell-your-way-out-tr": [10, 10],
  "spell-your-way-out-fa": [10, 10],
  "the-barber": [16, 12],
  "the-bus-that-grows": [20, 12, 8],
  "the-last-train": [12, 12, 6],
  "the-little-hotel": [7, 11, 6],
  "the-long-net": [12, 8],
  "the-mending-shop": [36, 12],
  "the-old-house": [8, 10, 7],
  "the-plague-doctor": [4, 13, 7],
  "the-short-runway": [20, 12],
  "the-sushi-belt": [30, 15],
  "the-winter-clearing": [4, 6, 3],
  "three-tools": [30, 15],
  "two-down-the-slide": [10, 10],
  "under-the-sand": [10, 12, 10],
  "whole-cakes-only": [36, 15],
};
/** Stops when somebody has added levels and doesn't say so in SETS. */
export const counted = (name, n, sets = SETS[name] ?? []) => {
  const all = sets.reduce((a, b) => a + b, 0);
  if (all !== n)
    throw new Error(
      `${name} has ${n} levels, but SETS in tools/faces.mjs speaks of ${all} (${sets.join(" + ") || "nothing"}). Put the number of new levels at its end.`,
    );
};

/** The same whatever order the parts are written in. `but` is left out, however deep it is. */
const sorted = (v, but) =>
  Array.isArray(v)
    ? v.map((x) => sorted(x, but))
    : v && typeof v === "object"
      ? Object.fromEntries(
          Object.keys(v)
            .filter((k) => !but.includes(k))
            .sort()
            .map((k) => [k, sorted(v[k], but)]),
        )
      : v;
export const faceOf = ({ id, ...plays }, { but = [], rules = [] } = {}) =>
  createHash("sha256")
    .update(
      JSON.stringify([sorted(plays, ["name", ...but]), ...rules.filter(([has]) => has(plays)).map(([, word]) => word)]),
    )
    .digest("hex")
    .slice(0, 6);

/** The word of every level of a game, or null for a game without. */
export const facesOf = async (name, how = LEVELS[name]) => {
  if (!how) return null;
  const now = await wordsOf(name, how),
    n = Object.keys(now).length;
  counted(name, n);
  return now;
};
/** The levels of a game in the order in which they are played. Where every level is a file, facesOf has them as the folder does. */
export const orderOf = (name, now, how = LEVELS[name]) => {
  if (!how?.dirs) return Object.keys(now);
  const ids = how.dirs.flatMap((d) =>
    JSON.parse(readFileSync(join(GAMES, name, d, "chapters.json"), "utf8")).flatMap((c) => c.levels),
  );
  if (ids.length !== Object.keys(now).length || !ids.every((id) => now[id]))
    throw new Error(`${name}: the chapters and the levels are not the same`);
  return ids;
};
const wordsOf = async (name, how) => {
  const dir = join(GAMES, name);
  if (how.dirs)
    return Object.fromEntries(
      how.dirs.flatMap((d) =>
        readdirSync(join(dir, d))
          .filter((f) => !["chapters.json", "odds.json"].includes(f))
          .map((f) => [f.slice(0, -5), faceOf(JSON.parse(readFileSync(join(dir, d, f), "utf8")), how)]),
      ),
    );
  const { build } = createRequire(join(dir, "package.json"))("esbuild"),
    out = await build({
      absWorkingDir: dir,
      entryPoints: [`./src/${how.from}`],
      bundle: true,
      format: "esm",
      platform: "node",
      write: false,
      logLevel: "error",
    }),
    code = Buffer.from(out.outputFiles[0].text).toString("base64"),
    m = await import(`data:text/javascript;base64,${code}`);
  return Object.fromEntries((how.list?.(m) ?? m.levels).map((l, i) => [l.id ?? i, faceOf(l, how)]));
};

/** What the levels were like in version 1.14 (Save the dog) and 1.15 (all others). Nothing saved until then says what a level was like, so
 *  this never changes again. A game or a level that came later isn't in it and doesn't need to be. */
const BEFORE = JSON.parse(readFileSync(join(import.meta.dirname, "faces-before.json"), "utf8"));
/** What the page of a game gets: the words now, and the levels that are not as they were in BEFORE. */
export const FACES = async (name) => {
  const now = await facesOf(name);
  if (!now) return "null";
  const was = BEFORE[name] ?? {};
  return JSON.stringify({
    now,
    order: orderOf(name, now),
    sets: SETS[name],
    changed: Object.keys(now).filter((id) => was[id] && was[id] !== now[id]),
  });
};
