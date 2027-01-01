// Puts the floors that make.mjs found into src/days.ts: node list.mjs <files>. With holes it says which days are missing.
import { readFileSync, writeFileSync } from "node:fs";
import { pack } from "./src/code.ts";
const found = process.argv
  .slice(2)
  .flatMap((f) => readFileSync(f, "utf8").trim().split("\n"))
  .filter(Boolean)
  .map((l) => JSON.parse(l))
  /* a day that was made again: the last one counts */
  .filter((x, i, all) => !all.slice(i + 1).some((y) => y.day === x.day))
  .sort((a, b) => a.day - b.day);
const missing = Array.from({ length: 364 }, (_, i) => i).filter((i) => !found.some((x) => x.day === i));
if (missing.length) console.log("still missing:", missing.join(" "));
writeFileSync(
  new URL("src/days.ts", import.meta.url),
  `// The floors of the day, made by make.mjs: how wide, how high, how many steps, then a sign for every square and one for its two edges.
// See code.ts. The first one is a Thursday, like the first day that is counted.
export const DAYS = [
${found.map((x) => `  "${pack(x.map, x.way)}",`).join("\n")}
];
`,
);
