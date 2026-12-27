// Simulated players for balancing and for the tests. They only point and tap squares, like a real player, and only
// every so often: `eye` is the seconds between two looks at the field.
import { DT, FAR, KIND, PADS, Siege, random, type Pad } from "./rules";
import type { Level } from "./levels";
export type Who = "good" | "casual" | "poor" | "idle" | "aims" | "buys" | "archers" | "still";
const EYE: Record<Who, number> = {
  good: 0.45,
  casual: 1.6,
  poor: 2.8,
  idle: 1e9,
  aims: 0.45,
  buys: 0.45,
  archers: 0.45,
  still: 1.3,
};
/** What a sharp player wants most, per step. Found by trying many plans on tougher levels. */
export const PLAN = {
  a: [1.3, 0.75, 0.8],
  f: [1.5, 0.75, 0.65],
  bow: [1.6, 1.7, 1.9],
  spoon: [1.6, 0.5, 0.9],
  need: 0.03,
  mend: 45,
  wait: 1.5,
};
/** How bad a lane looks: who is there, how close, and how well it is defended. */
const danger = (g: Siege, l: number) => {
  let d = 0;
  for (const f of g.foes)
    if (f.lane === l && f.kind !== "carrot")
      d +=
        (Math.min(140, f.hp) + KIND[f.kind].armour * 6) *
        (0.35 + 1.6 * (1 - f.y / FAR)) *
        (0.5 + KIND[f.kind].speed * 0.6);
  for (const s of g.stones) if (s.lane === l) d += 60 * (1.3 - s.y / FAR);
  for (const w of g.next ?? []) if (w.lane === l) d += w.kind === "stone" ? 40 : KIND[w.kind].hp * w.n * 0.3;
  return d;
};
const force = (g: Siege, l: number) => 25 + g.archers[l] * 40 + g.guards[l] * 34;
export const act = (g: Siege, who: Who, rnd: () => number) => {
  const lanes = [0, 1, 2],
    buys = PADS.filter((p) => g.price(p));
  /* buying */
  if (who === "poor" || who === "still") {
    const can = buys.filter((p) => g.price(p) <= g.purse);
    if (can.length && rnd() < 0.75) g.buy(can[(rnd() * can.length) | 0]);
  } else if (who !== "aims") {
    const only = who === "archers" ? buys.filter((p) => p[0] === "a") : buys,
      sharp = who !== "casual";
    for (let n = 0; n < (sharp ? 2 : 1); n++) {
      const worth = (p: Pad) => {
        if (p === "mend") return g.wall < PLAN.mend ? 9 : 0;
        const k = g.built(p);
        if (p === "bow") return PLAN.bow[k];
        if (p === "spoon") return PLAN.spoon[k];
        const l = +p[1];
        return PLAN[p[0] as "a" | "f"][k] * (1 + Math.min(3, danger(g, l) / force(g, l)) * PLAN.need);
      };
      const list = only
        .filter((p) => g.price(p) > 0)
        .map((p) => [p, sharp ? worth(p) : worth(p) * (0.4 + rnd() * 1.2)] as const)
        .filter((q) => q[1] > 0)
        .sort((a, b) => b[1] - a[1]);
      if (!list.length) break;
      /* a sharp player waits for the best one if it is nearly paid, others take what they can get */
      const best = list[0][0];
      if (g.price(best) <= g.purse) g.buy(best);
      else if (!sharp || g.price(best) > g.purse * PLAN.wait) {
        const q = list.find(([p]) => g.price(p) <= g.purse);
        if (q) g.buy(q[0]);
        else break;
      } else break;
    }
  }
  /* aiming */
  if (who === "buys" || who === "still" || !g.foes.length) return;
  if (who === "poor") {
    const f = g.foes[(rnd() * g.foes.length) | 0];
    if (rnd() < 0.6) g.point(f.x + (rnd() - 0.5) * 2, f.y + (rnd() - 0.5) * 3);
    return;
  }
  const carrot = g.foes.find((f) => f.kind === "carrot" && f.y < 11),
    rank = lanes
      .filter((l) => g.foes.some((f) => f.lane === l && f.kind !== "carrot"))
      .map(
        (l) =>
          [
            l,
            (danger(g, l) / force(g, l)) * (l === g.aim.lane ? 1.25 : 1) * (who === "casual" ? 0.5 + rnd() : 1),
          ] as const,
      )
      .sort((a, b) => b[1] - a[1]),
    l = rank[0]?.[0];
  const close = g.foes.some((f) => f.y < 3 && f.kind !== "carrot");
  if (carrot && !close && (who !== "casual" || rnd() < 0.6)) {
    g.point(carrot.x, carrot.y);
    return;
  }
  const list = g.foes.filter((f) => f.lane === l && f.kind !== "carrot" && f.y < FAR - 1);
  if (!list.length) return;
  const s = g.stones.find((q) => q.lane === l),
    miss = who === "casual" ? 1.4 : 0.3;
  const score = (f: (typeof list)[0]) =>
      -f.y +
      (f.kind === "chilli" ? 3 : 0) +
      (f.kind === "cabbage" ? 1.2 : 0) +
      (s && f.y > s.y && f.y < s.y + 2.4 ? 2 : 0),
    f = list.reduce((a, b) => (score(b) > score(a) ? b : a));
  g.point(f.x + (rnd() - 0.5) * miss, f.y + (rnd() - 0.5) * miss);
};
export const play = (level: Level, who: Who, seed = 1, tries = 0, watch?: (g: Siege) => void) => {
  const g = new Siege(level, seed, tries),
    rnd = random(seed * 31 + 5);
  let wait = 0.8;
  while (!g.outcome && g.t < 600) {
    wait -= DT;
    if (wait <= 0) {
      wait = EYE[who] * (0.7 + rnd() * 0.6);
      act(g, who, rnd);
    }
    g.step();
    watch?.(g);
    g.events.length = 0;
  }
  return g;
};
