// Puts the levels, the rules, the drawing and the licence texts into one page: dist/pull-the-pin/index.html.
import { build } from "esbuild";
import { FACES } from "../../tools/faces.mjs";
import { put } from "../../tools/lib.mjs";
import { markOf, sendTo, sends } from "../../tools/tries.mjs";
import { readFileSync as read, readdirSync, writeFileSync as write } from "node:fs";
process.chdir(import.meta.dirname);
const V = "../../vendor/actual-gameplay",
  json = (f) => JSON.parse(read(f, "utf8"));
/* the first six chapters are Actual Gameplay's, the rest are ours. A level that is in both is a repaired one: ours counts, with
   a mark of its own, so that the tries people sent at the others stay what they are */
const from = (dir) =>
  Object.fromEntries(
    readdirSync(dir)
      .filter((f) => !["chapters.json", "odds.json"].includes(f))
      .map((f) => [f.slice(0, -5), json(`${dir}/${f}`)]),
  );
const theirs = from(`${V}/levels`),
  ours = from("levels");
const planck = json("node_modules/planck/package.json").version,
  sim = readdirSync(`${V}/sim`, { recursive: true })
    .sort()
    .filter((f) => /^(clock|sk|pinpull.*)\.ts$/.test(f))
    .map((f) => `${V}/sim/${f}`),
  mark = (what, more = []) => markOf(what, planck, [...sim, ...more]);
write(
  "src/levels.gen.json",
  JSON.stringify({
    chapters: [...json(`${V}/levels/chapters.json`), ...json("levels/chapters.json")],
    levels: { ...theirs, ...ours },
    odds: { ...json(`${V}/odds.json`), ...json("levels/odds.json") },
    /* one mark for all the levels that are not ours, and one for each of ours: a new level leaves the others as they are */
    rules: mark(theirs),
    marks: Object.fromEntries(
      Object.entries(ours).map(([id, level]) => [
        id,
        mark(level, level.heaps ? ["src/ice.ts", "src/heap.ts"] : level.ice ? ["src/ice.ts"] : []),
      ]),
    ),
    sendTo,
    sends: sends("pull-the-pin"),
  }),
);
const out = await build({
  entryPoints: ["src/main.ts"],
  nodePaths: ["node_modules"],
  bundle: true,
  define: { FACES: await FACES("pull-the-pin") },
  minify: true,
  format: "iife",
  target: "es2020",
  write: false,
  legalComments: "none",
});
const js = out.outputFiles[0].text.replaceAll("</script", "<\\/script");
const esc = (s) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;");
const lic = `Actual Gameplay (rules and levels)\n\n${read(`${V}/LICENSE`, "utf8").trim()}\n\n\nPlanck.js\n\n${read("node_modules/planck/LICENSE.txt", "utf8").trim()}`;
put(
  "pull-the-pin",
  read("src/page.html", "utf8")
    .replace("/*LICENCES*/", () => esc(lic))
    .replace("/*SCRIPT*/", () => js),
);
