// Simulated players for balancing. They only steer the hero, like a real player.
import { build } from "esbuild";
import { rmSync } from "node:fs";
import { join } from "node:path";
export const load = async () => {
  const f = join(import.meta.dirname, `node_modules/.sim-${process.pid}.mjs`);
  await build({
    entryPoints: [join(import.meta.dirname, "src/sim.ts")],
    bundle: true,
    format: "esm",
    platform: "node",
    outfile: f,
  });
  const S = await import(f);
  rmSync(f);
  return S;
};

/** idle: stands still. fighter: fights and collects, never builds. random: pays for any pad he can. thinker: a sensible player.
    slow: the same plan, but slow to react and to move, like a beginner. */
const WISH = { barracks: 5, tower: 4, mine: 3.8, cannon: 5.6, smith: 2.8, wall: 1.2, bridge: 0, cart: 0 };
// Bad plans: they pay for the wrong things only.
const ONLY = {
  hoarder: ["mine", "wall"],
  noarmy: ["tower", "cannon", "wall", "mine", "smith"],
  nodefence: ["barracks", "smith"],
  onlysoldiers: ["barracks"],
  notower: ["barracks", "smith", "cannon", "mine"],
  nocannon: ["barracks", "smith", "tower", "wall", "mine"],
};
/** What one has to do oneself: `how.cart` is "army" (pays for the powder cart when soldiers are ahead, and pushes it behind them), "alone"
    (as soon as there is gold for it), or nothing. */
const job = (g, how, front) => {
  const c = g.cart;
  const army = (s) => g.units.filter((u) => u.mine && u.s > s).length >= (how.ahead ?? 9) && front > s + 4;
  if (!c && how.cart && !g.bossOut) {
    const s = g.sites.find((s) => s.type === "cart" && s.open);
    if (s && g.purse >= s.left && (how.cart === "alone" || army(s.s))) return s;
  }
  if (c && how.cart && !g.bossOut) {
    const f = g.forts[g.front];
    if (how.cart === "alone" || army(c.s) || f.s - c.s < 7) {
      const p = g.ways[0].pts[Math.min(g.ways[0].pts.length - 1, Math.round((c.s + 0.9) * 4))];
      return { x: p.x, y: p.y };
    }
  }
  return null;
};
/** Steers the hero of a game, call it before every step. */
export const player = (S, g, kind, seed = 1, how = {}) => {
  how ??= {};
  const pace = kind === "slow" ? 0.75 : 1;
  let goal = null,
    think = 0,
    r = seed * 31 + 7;
  const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  const go = (x, y, near = 0.3) => {
    /* over a river there is only the bridge */
    const R = g.river;
    if (R && Math.abs(g.hero.y - R.y) < 3 && Math.abs(g.hero.x - R.x) < 1.3 && y > R.y !== g.hero.y > R.y) x = R.x;
    else if (R && y > R.y !== g.hero.y > R.y) {
      x = R.x;
      y = R.y + (g.hero.y > R.y ? 2.1 : -2.1);
      near = 0.8;
    }
    const dx = x - g.hero.x,
      dy = y - g.hero.y,
      d = Math.hypot(dx, dy);
    g.move = d < near ? { x: 0, y: 0 } : { x: (dx / d) * pace, y: (dy / d) * pace };
  };
  return () => {
    think -= S.DT;
    if (think <= 0 && kind !== "idle") {
      think = kind === "thinker" ? 0.35 : kind === "slow" ? 1.5 : 0.6;
      const h = g.hero,
        foes = g.units.filter((u) => !u.mine),
        /* how close they are on each way, and where to help: on the way where they are closest */
        fronts = g.ways.map((_, w) =>
          Math.min(
            ...foes.filter((u) => u.way === w).map((u) => u.s),
            g.ways.length > 1 ? (g.head(w).down ? 99 : g.head(w).s) : (g.forts[g.front]?.s ?? 99),
          ),
        ),
        front = Math.min(...fronts),
        way = g.ways[fronts.indexOf(front)];
      const pads =
        kind === "fighter"
          ? []
          : g.sites.filter(
              (s) =>
                s.open &&
                s.left <= g.purse &&
                /* room for one: which of each pair, "l" or "r" */
                !(
                  how.pick &&
                  s.or >= 0 &&
                  how.pick[g.sites.filter((q) => q.or > q.i && q.i <= Math.min(s.i, s.or)).length - 1] ===
                    (s.or > s.i ? "r" : "l")
                ) &&
                !(g.river && kind !== "random" && s.y > g.river.y && s.s > front - 2) &&
                (s.type !== "bridge" || kind === "random") &&
                (s.type !== "cart" || (kind === "random" && !how.cart)) &&
                /* saves for these first, as long as one of them is still to be had */
                (!how.first ||
                  how.first.includes(s.type) ||
                  !g.sites.some((q) => q.open && !q.level && how.first.includes(q.type))) &&
                (!ONLY[kind] || ONLY[kind].includes(s.type)) &&
                /* looks after one of two ways only */ (kind !== "oneside" ||
                  (g.def.id === "night" ? s.y > g.base.y : s.x < 1.5)),
            );
      /* nobody sensible runs through a crowd of orcs to a pad behind them */
      const behind = (s) => g.river && kind !== "random" && s.y > g.river.y && s.s > front - 2;
      if (goal && (!goal.open || !g.purse || behind(goal))) goal = null;
      /* the bridge: "early", "middle" or never, only on the island that has one */
      const B = g.river && !g.river.open && kind !== "random" ? g.sites.at(-1) : null;
      if (B && g.t > (how.bridge ?? 95) && g.purse >= B.left) goal = B;
      if (!goal && pads.length)
        goal =
          kind === "random"
            ? pads[(rnd() * pads.length) | 0]
            : pads
                .map((s) => [
                  s,
                  (WISH[s.type] - s.level * 0.8) / Math.sqrt(s.left) +
                    (s.type === "mine" && g.t > 200 ? -0.4 : 0) +
                    /* while the river keeps them away, gold first */ (B && s.type === "mine" && g.t < 70 ? 0.6 : 0),
                ])
                .sort((a, b) => b[1] - a[1])[0][0];
      /* a sensible player saves for the thing they want when it is close */
      const weak = h.hp < h.max * 0.4;
      let best = null,
        d = 1e9;
      for (const c of g.coins) {
        const risky = g.ways.some((p, w) => {
          const q = S.onto(p, c.x, c.y);
          return q.d < 3 && q.s > fronts[w] - (weak ? 6 : g.river ? -(how.brave ?? 2) : 1);
        });
        if ((risky && kind !== "random") || (g.river && !g.river.open && c.y > g.river.y)) continue;
        const e =
          Math.hypot(c.x - h.x, c.y - h.y) - c.v * 0.1 + (g.river && c.y > g.river.y !== h.y > g.river.y ? 9 : 0);
        if (e < d) {
          d = e;
          best = c;
        }
      }
      const todo = weak ? null : job(g, how, front, fronts);
      if (todo) goal = null;
      if (todo) go(todo.x, todo.y, todo.near ?? 0.2);
      else if (weak && kind !== "random") {
        const p = S.at(way, Math.max(g.base.s + 1, front - 9));
        go(p.x, p.y);
      } else if (goal) go(goal.x, goal.y);
      else if (best) go(best.x, best.y, 0.1);
      else {
        const p = S.at(way, Math.max(g.base.s + 1, front - 0.9));
        go(p.x, p.y);
      }
      if (goal && Math.hypot(goal.x - h.x, goal.y - h.y) < 0.4) g.move = { x: 0, y: 0 };
    }
  };
};
export const play = (S, map, kind, { tries = 0, seed = 1, max = 900, how } = {}) => {
  const g = new S.Sim(map, tries, seed),
    steer = player(S, g, kind, seed, how);
  while (!g.over && g.t < max) {
    steer();
    g.step();
    g.low = Math.min(g.low ?? 1e9, g.base.hp);
    for (const e of g.events) if (e[0] === "heroDown") g.downs = (g.downs ?? 0) + 1;
    if (g.purse > 60 && !g.sites.some((s) => s.open)) g.bored = (g.bored ?? 0) + S.DT;
    g.events.length = 0;
  }
  return g;
};
if (process.argv[1] === import.meta.filename) {
  const S = await load(),
    n = +(process.argv[2] ?? 8),
    maps = process.argv[3] ? process.argv[3].split(",").map(Number) : S.MAPS.map((_, i) => i);
  for (const m of maps)
    for (const kind of ["idle", "fighter", "slow", "random", "thinker"]) {
      const t0 = Date.now(),
        runs = Array.from({ length: n }, (_, i) => play(S, m, kind, { seed: i + 1 })),
        won = runs.filter((g) => g.over === "win"),
        avg = (f, a = runs) => (a.length ? Math.round(a.reduce((q, g) => q + f(g), 0) / a.length) : "-");
      console.log(
        `${S.MAPS[m].id.padEnd(7)} ${kind.padEnd(8)} wins ${won.length}/${n} stuck ${runs.filter((g) => !g.over).length} time ${avg((g) => g.t)}s (won ${avg((g) => g.t, won)}s) castle ${avg((g) => g.base.hp)} earned ${avg((g) => g.earned)} spent ${avg((g) => g.spent)} fort ${avg((g) => g.front * 10) / 10} kills ${avg((g) => g.kills)} levels ${avg((g) => g.sites.reduce((a, s) => a + s.level, 0))}/${runs[0].sites.length * 3} ${Date.now() - t0}ms`,
      );
    }
}
