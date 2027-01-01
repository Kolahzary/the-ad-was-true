import { make } from "./make.mjs"; import { solve } from "./rules.mjs"; import { show, showPlan } from "./words.mjs"; import fs from "node:fs";
const all = JSON.parse(fs.readFileSync("pick.json")); for (const s of process.argv.slice(2)) { const x = all.find((y) => y[0] === +s), w = make(x[0], x[1], x[4]); console.log("\n" + s, x[3], "\n" + showPlan(w, solve(w))); }
