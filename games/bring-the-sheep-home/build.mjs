// Puts the fields, the rules and the drawing into one page: dist/bring-the-sheep-home/index.html.
import { build } from "esbuild";
import { readFileSync as read } from "node:fs";
import { put } from "../../tools/lib.mjs";
process.chdir(import.meta.dirname);
const out = await build({
  entryPoints: ["src/main.ts"],
  bundle: true,
  minify: true,
  format: "iife",
  target: "es2020",
  write: false,
  legalComments: "none",
});
put(
  "bring-the-sheep-home",
  read("src/page.html", "utf8").replace("/*SCRIPT*/", () =>
    out.outputFiles[0].text.replaceAll("</script", "<\\/script"),
  ),
);
