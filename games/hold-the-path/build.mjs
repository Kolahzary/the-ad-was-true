// Puts the maps, the rules and the drawing into one page: dist/hold-the-path/index.html.
import { build } from "esbuild";
import { put } from "../../tools/lib.mjs";
import { readFileSync as read } from "node:fs";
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
  "hold-the-path",
  read("src/page.html", "utf8").replace("/*SCRIPT*/", () =>
    out.outputFiles[0].text.replaceAll("</script", "<\\/script"),
  ),
);
