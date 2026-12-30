// Puts the levels, the rules, the drawing and the licence text into one page: dist/number-tower/index.html.
import { game } from "../../tools/lib.mjs";
import { readFileSync as read, readdirSync, writeFileSync as write } from "node:fs";
process.chdir(import.meta.dirname);
const V = "../../vendor/actual-gameplay",
  json = (f) => JSON.parse(read(f, "utf8"));
/* the first four chapters are Actual Gameplay's, the rest are ours */
const from = (dir) =>
  Object.fromEntries(
    readdirSync(dir)
      .filter((f) => !["chapters.json", "odds.json"].includes(f))
      .map((f) => [f.slice(0, -5), json(`${dir}/${f}`)]),
  );
const odds = Object.fromEntries(Object.entries(json(`${V}/tower-odds.json`)).map(([id, o]) => [id, o.win]));
write(
  "src/levels.gen.json",
  JSON.stringify({
    chapters: [...json(`${V}/tower-levels/chapters.json`), ...json("levels/chapters.json")],
    levels: { ...from(`${V}/tower-levels`), ...from("levels") },
    odds: { ...odds, ...json("levels/odds.json") },
  }),
);
await game("number-tower", read(`${V}/LICENSE`, "utf8").trim());
