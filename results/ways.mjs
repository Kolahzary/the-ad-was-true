// Prints how people played the levels of Pull the pin and Save the dog, with a link to watch each. Reads what wrangler gives out, see README.md:
//   wrangler d1 execute results --remote --json --command "SELECT * FROM ways" > /tmp/ways.json
//   node results/ways.mjs /tmp/ways.json [level ...]
// Needs a build of both games. What is in the table came from anybody, so here it is read once more with the levels at hand.
import { build } from "../games/pull-the-pin/node_modules/esbuild/lib/main.js";
import { readFileSync } from "node:fs";
import { allLevels } from "../tools/results.mjs";

const src = (game) => new URL(`../games/${game}/src/`, import.meta.url).pathname,
  levelsOf = (game) => JSON.parse(readFileSync(`${src(game)}levels.gen.json`, "utf8")).levels;
const load = async (game) => {
  const out = await build({
    entryPoints: [`${src(game)}try.ts`],
    bundle: true,
    format: "esm",
    write: false,
  });
  return import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString("base64")}`);
};
const ABOUT = {
  "pull-the-pin": (t, level, { sameWay }) =>
    `pins ${t.pulls.map((p) => p.id).join(" ")}${t.stars ? (sameWay(t, level) ? ", our way" : ", ANOTHER WAY") : ""}, tries ${t.tries}${t.hints ? `, hints ${t.hints}` : ""}`,
  "save-the-dog": (t) => `lines ${t.lines.length}, tries ${t.tries}${t.hint ? ", with a hint" : ""}`,
};

/** rows as they are in the table. versions: from allLevels(). Gives lines of text. */
export const ways = async (rows, versions, only = []) => {
  const out = [`${rows.length} ways, from ${new Set(rows.map((r) => r.who)).size} people.`];
  let odd = 0;
  for (const [game, about] of Object.entries(ABOUT)) {
    const mine = rows.filter((r) => r.game === game);
    if (!mine.length) continue;
    const how = await load(game),
      levels = levelsOf(game);
    out.push("", game);
    versions[game].levels.forEach(([id, version], i) => {
      if (only.length && !only.includes(id)) return;
      const here = mine
        .filter((r) => r.level === id && r.version === version)
        .flatMap((r) => how.readTry(r.way, levels) ?? (odd++, []))
        .sort((a, b) => b.stars - a.stars);
      if (!here.length) return;
      out.push(`  ${i + 1} ${levels[id].name} (${id})`);
      for (const t of here)
        out.push(`    ${t.stars ? `${t.stars} stars` : "lost"}: ${about(t, levels[id], how)}  ${how.linkOf(t)}`);
    });
    const older = mine.filter((r) =>
      versions[game].levels.every(([id, v]) => r.level !== id || r.version !== v),
    ).length;
    if (older) out.push(`  (${older} are about older levels)`);
  }
  if (odd) out.push("", `${odd} could not be played in their level. Somebody made them up.`);
  return out;
};

if (process.argv[1] === import.meta.filename) {
  const [file, ...only] = process.argv.slice(2);
  if (!file) throw new Error("node results/ways.mjs FILE [level ...], see results/README.md");
  const got = JSON.parse(readFileSync(file, "utf8")),
    rows = Array.isArray(got) ? got.flatMap((q) => q.results ?? [q]) : got.results;
  console.log((await ways(rows, await allLevels(), only)).join("\n"));
}
