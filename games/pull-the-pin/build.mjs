// Puts the levels, the rules, the drawing and the licence texts into one page: dist/pull-the-pin/index.html.
import { build } from "esbuild";
import { put } from "../../tools/lib.mjs";
import { createHash } from "node:crypto";
import { readFileSync as read, readdirSync, writeFileSync as write } from "node:fs";
process.chdir(import.meta.dirname);
const V = "../../vendor/actual-gameplay",
  json = (f) => JSON.parse(read(f, "utf8"));
const levels = Object.fromEntries(
  readdirSync(`${V}/levels`)
    .filter((f) => f !== "chapters.json")
    .map((f) => [f.slice(0, -5), json(`${V}/levels/${f}`)]),
);
/* changes with everything that decides how a level ends: a try somebody sent says which rules it was made with */
const rules = createHash("sha256")
  .update(JSON.stringify(levels))
  .update(json("node_modules/planck/package.json").version);
for (const f of readdirSync(`${V}/sim`, { recursive: true }).sort())
  if (/^(clock|sk|pinpull.*)\.ts$/.test(f)) rules.update(read(`${V}/sim/${f}`));
/* where the Worker of tries/ runs. Without an address the game has no button to send a try */
const sendTo = process.env.TRIES_AT ?? read("../../tries/address.txt", "utf8").trim();
write(
  "src/levels.gen.json",
  JSON.stringify({
    chapters: json(`${V}/levels/chapters.json`),
    levels,
    odds: json(`${V}/odds.json`),
    rules: rules.digest("hex").slice(0, 7),
    sendTo,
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
