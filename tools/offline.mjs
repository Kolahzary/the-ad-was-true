// Last step of the build: dist/sw.js, which keeps a copy of the website for when there is no internet.
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { DIST, ROOT, tiles } from "./lib.mjs";
/* pictures under shared links are for other websites */
const files = readdirSync(DIST, { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile())
  .map((f) => join(f.parentPath, f.name).slice(DIST.length + 1))
  .filter((f) => f !== "sw.js" && !f.startsWith("previews"))
  .sort();
/* the pictures of the start page first, in its order: whoever is there may slide down any moment */
const first = new Set(tiles().map((t) => `pictures/${t.game}.jpg`)),
  inOrder = [...first, ...files.filter((f) => !first.has(f))];
let bytes = 0;
const list = inOrder.map((f) => {
  const b = readFileSync(join(DIST, f));
  bytes += b.length;
  return `${JSON.stringify(f)}: "${createHash("sha256").update(b).digest("hex")}",`;
});
writeFileSync(
  join(DIST, "sw.js"),
  readFileSync(join(ROOT, "site/sw.js"), "utf8").replace("/*FILES*/", () => list.join("\n    ")),
);
console.log(`offline: ${files.length} files, ${Math.round(bytes / 1024)} KB`);
