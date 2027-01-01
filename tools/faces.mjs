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
  "save-the-king": { save: "saveking", from: "levels.ts", but: ["tip", "fresh", "stars"] },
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
  "spell-your-way-out-fa": {
    save: "spellfa",
    from: "scenes.ts",
    list: (m) => m.levels.map(({ id, letters, ways }) => ({ id, letters, ways })),
  },
  "the-barber": { save: "barber", from: "customers.ts", but: ["text", "when", "glad", "say", "paper"] },
  "the-bus-that-grows": { save: "bus", from: "days.ts", but: ["tip", "fresh", "two", "three", "lost"] },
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
    but: ["name", "text", "place", "star", "cuts", "gold"],
  },
  "under-the-sand": { save: "sand", from: "maps.ts", list: (m) => m.maps, but: ["text", "left"] },
  "whole-cakes-only": { save: "cakes", from: "days.ts", list: (m) => m.days, but: ["text", "par"] },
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
  return JSON.stringify({ now, changed: Object.keys(now).filter((id) => was[id] && was[id] !== now[id]) });
};
