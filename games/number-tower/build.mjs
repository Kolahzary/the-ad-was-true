// Puts the levels, the rules, the drawing and the licence text into one page: dist/number-tower/index.html.
import { build } from "esbuild";
import { put } from "../../tools/lib.mjs";
import { readFileSync as read, readdirSync, writeFileSync as write } from "node:fs";
process.chdir(import.meta.dirname);
const V = "../../vendor/actual-gameplay",
  json = (f) => JSON.parse(read(f, "utf8"));
const levels = Object.fromEntries(
  readdirSync(`${V}/tower-levels`)
    .filter((f) => f !== "chapters.json")
    .map((f) => [f.slice(0, -5), json(`${V}/tower-levels/${f}`)]),
);
const odds = Object.fromEntries(Object.entries(json(`${V}/tower-odds.json`)).map(([id, o]) => [id, o.win]));
write("src/levels.gen.json", JSON.stringify({ chapters: json(`${V}/tower-levels/chapters.json`), levels, odds }));
const out = await build({
  entryPoints: ["src/main.ts"],
  bundle: true,
  minify: true,
  format: "iife",
  target: "es2020",
  write: false,
  legalComments: "none",
});
const esc = (s) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;");
put(
  "number-tower",
  read("src/page.html", "utf8")
    .replace("/*LICENCES*/", () => esc(read(`${V}/LICENSE`, "utf8").trim()))
    .replace("/*SCRIPT*/", () => out.outputFiles[0].text.replaceAll("</script", "<\\/script")),
);
