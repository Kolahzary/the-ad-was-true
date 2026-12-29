// Puts the levels, the rules, the drawing and the licence texts into one page: dist/pull-the-pin/index.html.
import { build } from "esbuild";
import { put } from "../../tools/lib.mjs";
import { createHash } from "node:crypto";
import { readFileSync as read, readdirSync, writeFileSync as write } from "node:fs";
process.chdir(import.meta.dirname);
const V = "../../vendor/actual-gameplay",
  json = (f) => JSON.parse(read(f, "utf8"));
/* the first six chapters are Actual Gameplay's, the rest are ours */
const from = (dir) =>
  Object.fromEntries(
    readdirSync(dir)
      .filter((f) => !["chapters.json", "odds.json"].includes(f))
      .map((f) => [f.slice(0, -5), json(`${dir}/${f}`)]),
  );
const theirs = from(`${V}/levels`),
  ours = from("levels");
/* changes with everything that decides how a level ends: a try somebody sent says which rules it was made with */
const markOf = (what) => {
  const mark = createHash("sha256")
    .update(JSON.stringify(what))
    .update(json("node_modules/planck/package.json").version);
  for (const f of readdirSync(`${V}/sim`, { recursive: true }).sort())
    if (/^(clock|sk|pinpull.*)\.ts$/.test(f)) mark.update(read(`${V}/sim/${f}`));
  return mark.digest("hex").slice(0, 7);
};
/* where the Worker of tries/ runs. Without an address the game has no button to send a try */
const sendTo = process.env.TRIES_AT ?? read("../../tries/address.txt", "utf8").trim();
/* that Worker only takes tries at levels it was put online with: this many chapters */
const sends = +read("../../tries/chapters.txt", "utf8");
write(
  "src/levels.gen.json",
  JSON.stringify({
    chapters: [...json(`${V}/levels/chapters.json`), ...json("levels/chapters.json")],
    levels: { ...theirs, ...ours },
    odds: { ...json(`${V}/odds.json`), ...json("levels/odds.json") },
    /* one mark for all the levels that are not ours, and one for each of ours: a new level leaves the others as they are */
    rules: markOf(theirs),
    marks: Object.fromEntries(Object.entries(ours).map(([id, level]) => [id, markOf(level)])),
    sendTo,
    sends,
  }),
);
const out = await build({
  entryPoints: ["src/main.ts"],
  nodePaths: ["node_modules"],
  bundle: true,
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
