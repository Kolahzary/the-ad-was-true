// Simulated players for balancing and for the tests. They only point and tap squares, like a real player, and only
// every so often: `eye` is the seconds between two looks at the field.
import {
  ARCHERS,
  DT,
  FAR,
  FORKS,
  KIND,
  LETTER,
  PADS,
  Siege,
  random,
  type Foe,
  type Kind,
  type Pad,
  type Sign,
} from "./rules";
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
/** How somebody uses the signposts: looks who goes where, leaves them alone, turns them on once, now this way and now that, or
 *  whenever. `lanes`: which lanes they like to build in, as in the level's text. */
export interface Habit {
  sign?: "wise" | "never" | "always" | "swing" | "any" | ((g: Siege, n: number) => boolean);
  lanes?: number[];
  /** what belongs in which lane, one text of letters for each, as in the level's tip. Whatever is named nowhere may go anywhere */
  sort?: [string, string, string];
  /** what they build in which lane, a for archers and f for forks: hardly ever anything else there */
  build?: [string, string, string];
  /** how much they like forks, 1 is as always */ forks?: number;
  /** false: they let the gold carrots run */ gold?: boolean;
}
/** How well a lane deals with one kind. Forks can't do anything about beans, and arrows little about a cabbage. */
const deals = (g: Siege, l: number, k: Kind) => {
  const [n, hit] = ARCHERS[g.archers[l]],
    [m, , jab] = FORKS[g.guards[l]];
  return (
    14 +
    n * Math.max(1, hit - KIND[k].armour) * 1.1 +
    (k === "bean" ? 0 : k === "chilli" ? -m * 6 : m * Math.max(1, jab - KIND[k].armour) * 1.2)
  );
};
/** Is it better when the sign is on? Counts what is still above it, and what each lane has to do then. */
const better = (g: Siege, s: Sign) => {
  const stone = (l: number) => g.stones.find((q) => q.lane === l),
    cost = (on: boolean) => {
      const load = [0, 0, 0];
      let more = 0;
      const add = (k: Kind, l: number, hp: number, y: number) => {
        const goes = l === s.from && y > s.y && (k !== "boss" || g.level.reads),
          to = goes ? (on ? s.to : s.off) : l;
        load[to] += (hp * (0.5 + KIND[k].speed * 0.4)) / deals(g, to, k);
        const q = stone(to);
        if (q && q.y < y && k !== "bean") more += KIND[k].push * 1.3;
      };
      for (const f of g.foes) if (f.kind !== "carrot") add(f.kind, f.lane, f.hp, f.y);
      for (const c of g.coming)
        if (c.at < g.waveT + 4 && c.kind !== "carrot") add(c.kind, c.lane, KIND[c.kind].hp, FAR);
      return load.reduce((a, n) => a + n * n, 0) + more * 3;
    };
  return cost(true) < cost(false) * (s.on ? 1.1 : 0.9);
};
const letter = (k: Kind) => Object.keys(LETTER).find((c) => LETTER[c] === k)!;
/** As the tip says: whoever comes to the sign next goes where he belongs, and nobody goes on pushing a stone. */
const sorted = (g: Siege, s: Sign, sort: string[]) => {
  const f = g.foes
    .filter((q) => q.lane === s.from && q.y > s.y && q.to === null && q.kind !== "carrot")
    .reduce<Foe | undefined>((m, q) => (!m || q.y < m.y ? q : m), undefined);
  if (!f) return s.on;
  const pushed = (l: number) => g.stones.some((q) => q.lane === l && q.y < s.y - 0.3 && q.y > 1.5) && f.kind !== "bean";
  if (pushed(s.to) !== pushed(s.off)) return pushed(s.off);
  const lanes = [0, 1, 2].filter((n) => sort[n].includes(letter(f.kind))).map((n) => (g.flipped ? 2 - n : n)),
    far = (l: number) => Math.min(...lanes.map((n) => Math.abs(l - n)));
  return lanes.length ? far(s.to) < far(s.off) : s.on;
};
const signs = (g: Siege, { sign: how, sort }: Habit, sharp: boolean, rnd: () => number) => {
  g.signs.forEach((s, n) => {
    const want =
      how === "never"
        ? false
        : how === "always"
          ? true
          : how === "swing"
            ? g.t % 12 > 6
            : how === "any"
              ? rnd() < 0.15
                ? !s.on
                : s.on
              : typeof how === "function"
                ? how(g, n)
                : sharp || rnd() < 0.7
                  ? sort
                    ? sorted(g, s, sort)
                    : better(g, s)
                  : s.on;
    if (want !== s.on) g.turn(n);
  });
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
export const act = (g: Siege, who: Who, rnd: () => number, habit: Habit = {}) => {
  if (g.signs.length && who !== "idle" && who !== "buys" && who !== "aims")
    signs(g, who === "poor" || who === "still" ? { sign: "any" } : habit, who !== "casual", rnd);
  const own = (l: number) => (g.flipped ? 2 - l : l),
    like = (l: number) => habit.lanes?.[own(l)] ?? 1,
    fits = (p: Pad, l: number) => (habit.build && !habit.build[own(l)].includes(p[0]) ? 0.1 : 1);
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
        return (
          PLAN[p[0] as "a" | "f"][k] *
          (1 + Math.min(3, danger(g, l) / force(g, l)) * PLAN.need) *
          like(l) *
          fits(p, l) *
          (p[0] === "f" ? (habit.forks ?? 1) : 1)
        );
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
  const carrot = habit.gold !== false && g.foes.find((f) => f.kind === "carrot" && f.y < 11),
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
export const play = (
  level: Level,
  who: Who,
  seed = 1,
  tries = 0,
  watch?: (g: Siege) => void,
  habit: Habit = level.habit ?? {},
) => {
  const g = new Siege(level, seed, tries),
    rnd = random(seed * 31 + 5);
  let wait = 0.8;
  while (!g.outcome && g.t < 600) {
    wait -= DT;
    if (wait <= 0) {
      wait = EYE[who] * (0.7 + rnd() * 0.6);
      act(g, who, rnd, habit);
    }
    g.step();
    watch?.(g);
    g.events.length = 0;
  }
  return g;
};
/** The same with a rougher hand, nearer to a person: looks less often, taps a third of a second late and up to a third of a step beside. */
export const hand = (level: Level, who: "good" | "casual", seed = 1, habit: Habit = level.habit ?? {}, tries = 0) => {
  const g = new Siege(level, seed, tries),
    rnd = random(seed * 31 + 5),
    todo: [number, () => void][] = [],
    late = (f: () => void) => {
      todo.push([g.t + 0.35, f]);
      return true;
    },
    off = () => (rnd() - 0.5) * 0.7,
    eyes = new Proxy(g, {
      get(o, k) {
        if (k === "turn") return (n: number) => late(() => g.turn(n));
        if (k === "buy") return (p: Pad) => late(() => g.buy(p));
        if (k === "point")
          return (x: number, y: number) => {
            const a = x + off(),
              b = y + off();
            late(() => g.point(a, b));
          };
        const v = Reflect.get(o, k, o);
        return typeof v === "function" ? v.bind(o) : v;
      },
    });
  let wait = 0.8;
  while (!g.outcome && g.t < 600) {
    while (todo.length && todo[0][0] <= g.t) todo.shift()![1]();
    wait -= DT;
    if (wait <= 0) {
      wait = (who === "good" ? 0.95 : 1.9) * (0.7 + rnd() * 0.6);
      act(eyes, who, rnd, habit);
    }
    g.step();
    g.events.length = 0;
  }
  return g;
};
