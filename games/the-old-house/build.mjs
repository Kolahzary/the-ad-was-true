// Puts the cases, the people and the rooms into one page: dist/the-old-house/index.html.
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
  "the-old-house",
  read("src/page.html", "utf8").replace("/*SCRIPT*/", () =>
    out.outputFiles[0].text.replaceAll("</script", "<\\/script"),
  ),
);
