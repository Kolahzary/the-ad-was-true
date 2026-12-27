// For games that are one hand-written page: check that the scripts parse, then put the page in dist/<name>/.
//   node tools/page.mjs games/picnic-panic            check and build
//   node tools/page.mjs games/picnic-panic --check    check only
import { Script } from "node:vm";
import { basename, join } from "node:path";
import { readFileSync } from "node:fs";
import { ROOT, put } from "./lib.mjs";
const dir = process.argv[2],
  name = basename(dir),
  page = readFileSync(join(ROOT, dir, "index.html"), "utf8");
const scripts = [...page.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
if (!scripts.length) throw new Error(`${name}: no script found`);
scripts.forEach((s, i) => new Script(s, { filename: `${name}/index.html script ${i + 1}` }));
if (!page.includes("window.goBack = ")) throw new Error(`${name}: no window.goBack, the app's Back button needs it`);
if (process.argv[3] === "--check") console.log(name, "scripts parse");
else put(name, page);
