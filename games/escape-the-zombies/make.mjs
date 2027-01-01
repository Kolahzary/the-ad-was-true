// Makes floors of the day: node make.mjs <first day> <last day> [every how many days] [seed]. One line for each, "day steps think map". See src/make.ts.
import { dice } from "./src/players.ts";
import { grow, KITS } from "./src/make.ts";
const [from, to, every = 1, seed = 1] = process.argv.slice(2).map(Number);
for (let day = from; day <= to; day += every) {
  /* day 0 is a Thursday */
  const kits = KITS[(day + 3) % 7],
    began = Date.now();
  for (let n = 0; ; n++) {
    /* twelve beginnings without a good floor: with other things, then */
    const kit = kits[(Math.floor(day / 7) + Math.floor(n / 12)) % kits.length];
    const x = grow(kit, dice(seed * 1e6 + day * 1000 + n));
    if (!x) continue;
    console.log(JSON.stringify({ day, kit, n, sec: Math.round((Date.now() - began) / 1000), ...x }));
    break;
  }
}
