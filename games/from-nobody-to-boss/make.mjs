// Makes days for src/days.ts: node make.mjs <first> <last> [every] [seed], one line for each. Then node list.mjs <files>
import { pack } from "./src/code.ts";
import { dice, look } from "./src/make.ts";
const [first, last, every = 1, seed = 0] = process.argv.slice(2).map(Number);
for (let day = first; day <= last; day += every) {
  const why = {},
    at = Date.now(),
    /* day 0 was a Thursday */
    w = look((day + 3) % 7, dice((day + 1) * 7919 + seed), why);
  console.log(JSON.stringify({ day, code: pack(w) }));
  if (process.env.WHY) console.error(day, Date.now() - at, "ms", JSON.stringify(why));
}
