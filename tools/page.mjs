// For pages that need no building: check that their scripts parse, then copy the page to dist/<name>/.
//   node tools/page.mjs games/picnic-panic            check and copy
//   node tools/page.mjs games/picnic-panic --check    check only
import { Script } from "node:vm";
import { basename, join } from "node:path";
import { cpSync, mkdirSync, readFileSync } from "node:fs";
const dir = process.argv[2], name = basename(dir), root = join(import.meta.dirname, ".."), from = join(root, dir, "index.html"), page = readFileSync(from, "utf8");
const scripts = [...page.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
if (!scripts.length) throw new Error(`${name}: no script found`);
scripts.forEach((s, i) => new Script(s, { filename: `${name}/index.html script ${i + 1}` }));
if (process.argv[3] !== "--check") { mkdirSync(join(root, "dist", name), { recursive: true }); cpSync(from, join(root, "dist", name, "index.html")); }
console.log(name, Math.round(page.length / 1024) + " KB, scripts parse");
