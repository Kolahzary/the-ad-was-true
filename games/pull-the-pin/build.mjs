// Puts the levels, the rules, the drawing and the licence texts into one page: dist/pull-the-pin/index.html.
import { build } from "esbuild";
import { readFileSync as read, readdirSync, mkdirSync, writeFileSync as write } from "node:fs";
process.chdir(import.meta.dirname);
const OUT = "../../dist/pull-the-pin", V = "../../vendor/actual-gameplay", json = (f) => JSON.parse(read(f, "utf8"));
const levels = Object.fromEntries(readdirSync(`${V}/levels`).filter((f) => f !== "chapters.json").map((f) => [f.slice(0, -5), json(`${V}/levels/${f}`)]));
write("src/levels.gen.json", JSON.stringify({ chapters: json(`${V}/levels/chapters.json`), levels, odds: json(`${V}/odds.json`) }));
const out = await build({ entryPoints: ["src/main.ts"], nodePaths: ["node_modules"], bundle: true, minify: true, format: "iife", target: "es2020", write: false, legalComments: "none" });
const js = out.outputFiles[0].text.replaceAll("</script", "<\\/script");
const esc = (s) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;");
const lic = `Actual Gameplay (rules and levels)\n\n${read(`${V}/LICENSE`, "utf8").trim()}\n\n\nPlanck.js\n\n${read("node_modules/planck/LICENSE.txt", "utf8").trim()}`;
mkdirSync(OUT, { recursive: true });
write(`${OUT}/index.html`, read("src/page.html", "utf8").replace("/*LICENCES*/", () => esc(lic)).replace("/*SCRIPT*/", () => js));
console.log("pull-the-pin", Math.round(read(`${OUT}/index.html`).length / 1024) + " KB");
