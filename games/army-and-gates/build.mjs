// Puts the rules, the drawing and the sound into one page: dist/army-and-gates/index.html.
import { build } from "esbuild";
import { readFileSync as read } from "node:fs";
import { put } from "../../tools/lib.mjs";
process.chdir(import.meta.dirname);
const out = await build({
  entryPoints: ["src/main.js"],
  bundle: true,
  minify: true,
  format: "iife",
  target: "es2020",
  write: false,
  legalComments: "none",
});
put(
  "army-and-gates",
  read("src/page.html", "utf8").replace("/*SCRIPT*/", () =>
    out.outputFiles[0].text.replaceAll("</script", "<\\/script"),
  ),
);
