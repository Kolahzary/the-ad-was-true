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
const WISH = { barracks: 5, tower: 4, mine: 3.8, cannon: 5.6, smith: 2.8, wall: 1.2 };
// Bad plans: they pay for the wrong things only.
const ONLY = {
  hoarder: ["mine", "wall"],
  noarmy: ["tower", "cannon", "wall", "mine", "smith"],
  nodefence: ["barracks", "smith"],
  notower: ["barracks", "smith", "cannon", "mine"],
  nocannon: ["barracks", "smith", "tower", "wall", "mine"],
};
export const play = (S, map, kind, { tries = 0, seed = 1, max = 900 } = {}) => {
  const g = new S.Sim(map, tries, seed);
  const pace = kind === "slow" ? 0.75 : 1;
  let goal = null,
    think = 0,
    r = seed * 31 + 7;
  const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  const go = (x, y, near = 0.3) => {
    const dx = x - g.hero.x,
      dy = y - g.hero.y,
      d = Math.hypot(dx, dy);
    g.move = d < near ? { x: 0, y: 0 } : { x: (dx / d) * pace, y: (dy / d) * pace };
  };
  while (!g.over && g.t < max) {
    think -= S.DT;
    if (think <= 0 && kind !== "idle") {
      think = kind === "thinker" ? 0.35 : kind === "slow" ? 1.5 : 0.6;
      const h = g.hero,
        foes = g.units.filter((u) => !u.mine),
        front = Math.min(...foes.map((u) => u.s), g.forts[g.front]?.s ?? 99);
      const pads =
        kind === "fighter"
          ? []
          : g.sites.filter((s) => s.open && s.left <= g.purse && (!ONLY[kind] || ONLY[kind].includes(s.type)));
      if (goal && (!goal.open || !g.purse)) goal = null;
      if (!goal && pads.length)
        goal =
          kind === "random"
            ? pads[(rnd() * pads.length) | 0]
            : pads
                .map((s) => [
                  s,
                  (WISH[s.type] - s.level * 0.8) / Math.sqrt(s.left) + (s.type === "mine" && g.t > 200 ? -0.4 : 0),
                ])
                .sort((a, b) => b[1] - a[1])[0][0];
      /* a sensible player saves for the thing they want when it is close */
      const weak = h.hp < h.max * 0.4;
      let best = null,
        d = 1e9;
      for (const c of g.coins) {
        const q = S.onto(g.path, c.x, c.y),
          risky = q.d < 3 && q.s > front - (weak ? 6 : 1);
        if (risky && kind !== "random") continue;
        const e = Math.hypot(c.x - h.x, c.y - h.y) - c.v * 0.1;
        if (e < d) {
          d = e;
          best = c;
        }
      }
      if (weak && kind !== "random") {
        const p = S.at(g.path, Math.max(g.base.s + 1, front - 9));
        go(p.x, p.y);
      } else if (goal) go(goal.x, goal.y);
      else if (best) go(best.x, best.y, 0.1);
      else {
        const p = S.at(g.path, Math.max(g.base.s + 1, front - 0.9));
        go(p.x, p.y);
      }
      if (goal && Math.hypot(goal.x - h.x, goal.y - h.y) < 0.4) g.move = { x: 0, y: 0 };
    }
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
