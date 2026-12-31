// How much faster than planned the crowd may walk before a wall and a hand lose. 1.00: just as planned, "-": they lose anyway.
// node strain.mjs                                  every level with its first wall
// node strain.mjs LEVEL ["wall;wall" ["hand;hand" ['{"speed":0.7}']]]
import { ANSWERS, LATER } from "./src/answers.ts";
import { levels } from "./src/levels.ts";
import { HANDS, LAZY, builder, play } from "./src/players.ts";
const [id, w, h, more] = process.argv.slice(2),
  MOST = 2,
  LEAST = 0.5;
export const strain = (l, walls, hand) => {
  let lo = LEAST,
    hi = MOST;
  for (let i = 0; i < 6; i++) {
    const p = (lo + hi) / 2;
    if (play({ ...l, speed: l.speed * p }, walls, hand).g.over === "won") lo = p;
    else hi = p;
  }
  return lo <= LEAST + 0.01 ? "-" : lo.toFixed(2);
};
for (const q of id ? levels.filter((l) => l.id === id) : levels) {
  const l = { ...q, ...JSON.parse(more || "{}") },
    walls = { ...ANSWERS[l.id], ...LAZY },
    hands = { ...HANDS };
  for (const [k, plan] of Object.entries(LATER[l.id] ?? {})) hands[k] = builder(plan, HANDS["2 by the drum"]);
  const names = h
    ? h.split(";")
    : ["no merging", "card only", "in the middle", "2 by the drum", "mixed", ...Object.keys(LATER[l.id] ?? {})];
  console.log(`${l.id.padEnd(22)}${names.map((n) => n.slice(0, 13).padStart(15)).join("")}`);
  const which = w ? w.split(";") : id ? Object.keys(walls) : [Object.keys(walls)[0], "nothing"];
  for (const a of which)
    console.log(`  ${a.padEnd(20)}${names.map((n) => strain(l, walls[a], hands[n]).padStart(15)).join("")}`);
}
