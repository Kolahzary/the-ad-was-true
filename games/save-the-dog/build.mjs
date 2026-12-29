// Puts the levels, the rules, the drawing and the licence texts into one page: dist/save-the-dog/index.html.
import { build } from "esbuild";
import { put } from "../../tools/lib.mjs";
import { markOf, sendTo, sends } from "../../tools/tries.mjs";
import { faceOf } from "./face.mjs";
import { existsSync, readFileSync as read, readdirSync, writeFileSync as write } from "node:fs";
process.chdir(import.meta.dirname);
const V = "../../vendor/actual-gameplay",
  json = (f) => JSON.parse(read(f, "utf8"));
/* the first six chapters are Actual Gameplay's, the rest are ours */
const from = (dir) =>
  existsSync(dir)
    ? readdirSync(dir)
        .filter((f) => f !== "chapters.json")
        .map((f) => [f.slice(0, -5), json(`${dir}/${f}`)])
    : [];
const levels = Object.fromEntries([...from(`${V}/dog-levels`), ...from("levels")]);
const planck = json("node_modules/planck/package.json").version,
  rules = [
    ...readdirSync(`${V}/sim`, { recursive: true })
      .sort()
      .filter((f) => /^(clock|sk|savedog.*)\.ts$/.test(f))
      .map((f) => `${V}/sim/${f}`),
    "src/rules.ts",
  ];
write(
  "src/levels.gen.json",
  JSON.stringify({
    chapters: [...json(`${V}/dog-levels/chapters.json`), ...json("levels/chapters.json")],
    levels,
    marks: Object.fromEntries(Object.entries(levels).map(([id, level]) => [id, markOf(level, planck, rules)])),
    faces: Object.fromEntries(Object.entries(levels).map(([id, level]) => [id, faceOf(level)])),
    sendTo,
    sends: sends("save-the-dog"),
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
  "save-the-dog",
  read("src/page.html", "utf8")
    .replace("/*LICENCES*/", () => esc(lic))
    .replace("/*SCRIPT*/", () => js),
);
