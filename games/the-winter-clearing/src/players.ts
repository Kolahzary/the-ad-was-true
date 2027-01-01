// Simulated players: a head that decides what to do next, and legs that walk there. They prove that every map can be finished.
import * as R from "./rules.ts";
export interface Head {
  /** The order in which they want to pay for the signs. Left out: the cheapest first. */
  plan?: string;
  /** How long they think between two jobs. */
  slow: number;
  /** Whether they put wood on the fire before the night. */
  fire: boolean;
  /** How full the back should be before they go. */
  full: number;
  /** Takes the nearest sign there is money for, whatever it is. */
  nearest?: boolean;
  /** Lays everything down before the night and runs at the bears. */
  hunt?: boolean;
  /** Fetches or makes what a sign wants, and doesn't only bring it when it happens to be there. */
  aims?: boolean;
}
export const good = (plan?: string): Head => ({ plan, slow: 0.3, fire: true, full: 0.9 });
export const poor: Head = { slow: 1.1, fire: false, full: 0.5 };
interface Job {
  what: string;
  path: number[];
  /** Done when this holds. */
  until: (w: R.World) => boolean;
  t: number;
}
const near = (w: R.World, q: R.House) => R.near(q, w.s.hero.x, w.s.hero.y);
export const player = (head: Head) => {
  let job: Job | null = null,
    wait = 0;
  const go = (w: R.World, what: string, there: (x: number, y: number) => boolean, until: Job["until"]): Job | null => {
    const h = w.s.hero;
    if (there(h.x, h.y)) return { what, path: [], until, t: 0 };
    const path = R.way(w, h.x, h.y, (c) => there((c % w.w) + 0.5, Math.floor(c / w.w) + 0.5));
    return path.length ? { what, path, until, t: 0 } : null;
  };
  const toHouse = (w: R.World, q: R.House, until: Job["until"]) =>
    go(w, q.id, (x, y) => R.near(q, x, y) && Math.abs(x - q.mx) < 1, until);
  const chop = (w: R.World, want: number) =>
    w.s.trees.some((t) => !t.t && R.openAt(w, t.x, t.y))
      ? go(
          w,
          "chop",
          (x, y) =>
            w.s.trees.some((t) => !t.t && R.openAt(w, t.x, t.y) && Math.hypot(t.x + 0.5 - x, t.y + 0.5 - y) < 1.25),
          (w) =>
            w.s.hero.load.length >= want ||
            (!w.s.trees.some(
              (t) => !t.t && R.openAt(w, t.x, t.y) && Math.hypot(t.x + 0.5 - w.s.hero.x, t.y + 0.5 - w.s.hero.y) < 1.3,
            ) &&
              !w.s.things.some((t) => Math.hypot(t.x - w.s.hero.x, t.y - w.s.hero.y) < 1.15)),
        )
      : null;
  const ice = (w: R.World, want: number) =>
    go(
      w,
      "fish",
      (x, y) => w.s.holes.some((o) => R.openAt(w, o.x, o.y) && Math.hypot(o.x + 0.5 - x, o.y + 0.5 - y) < 1.3),
      (w) => w.s.hero.load.length >= want,
    );
  const goal = (w: R.World) => {
    /* nobody can bring planks before there is a saw */
    const has = (g: R.Good) =>
        g === "log" ||
        w.s.houses.some((o) => R.gives(o) === g) ||
        (g === "fish" && w.s.holes.some((o) => R.openAt(w, o.x, o.y))),
      all = R.signsNow(w),
      now = head.aims ? all.filter((q) => !R.asks(q) || has(R.asks(q)![0])) : all,
      left = (q: R.Sign) => (R.asks(q) ? 0 : q.price - (w.s.paid[q.id] ?? 0));
    if (head.nearest) {
      const far = (q: R.Sign) => Math.hypot(w.spots[q.id][0] - w.s.hero.x, w.spots[q.id][1] - w.s.hero.y),
        can = now.filter((q) => (R.asks(q) ? w.s.hero.load.includes(R.asks(q)![0]) : w.s.coins >= left(q)));
      if (can.length) return can.sort((a, b) => far(a) - far(b))[0];
    }
    if (head.plan) {
      for (const id of head.plan) {
        const q = now.find((q) => q.id === id);
        if (q) return q;
      }
    }
    return [...now].sort((a, b) => left(a) - left(b))[0];
  };
  const decide = (w: R.World): Job | null => {
    const { s } = w,
      h = s.hero,
      room = R.cap(w),
      shop = R.shopOf(s),
      q = goal(w),
      has = (g: R.Good) => h.load.filter((k) => k === g).length;
    /* chase the bear away with empty hands */
    const bear = s.bears
      .filter((b) => b.mood !== "home" && Math.hypot(b.x - h.x, b.y - h.y) < (head.hunt ? 40 : 7))
      .sort((a, b) => (head.hunt ? Math.hypot(a.x - h.x, a.y - h.y) - Math.hypot(b.x - h.x, b.y - h.y) : 0))[0];
    if (head.hunt && h.load.length && (bear || (s.t % R.ROUND > R.DAY && R.isNight(s.t + 5)))) {
      const j = s.dens.some((d) => !d.shut && R.openAt(w, d.x, d.y))
        ? toHouse(w, shop, (w) => !w.s.hero.load.some((g) => R.takes(shop, g)))
        : null;
      if (j) return j;
    }
    if (bear && !h.load.length)
      return go(
        w,
        "boo",
        (x, y) => Math.hypot(x - bear.x, y - bear.y) < 1.2,
        (w) => !w.s.bears.includes(bear) || bear.mood === "home" || w.s.hero.load.length > 0,
      );
    const want = q ? R.asks(q) : null;
    if (q && want) {
      const miss = want[1] - (s.paid[q.id] ?? 0);
      if (has(want[0]) >= Math.min(miss, room * 0.4))
        return go(
          w,
          "sign",
          (x, y) => R.onSign(w, q.id, x, y),
          (w) => !w.s.hero.load.includes(want[0]) || w.s.done.includes(q.id),
        );
      if (head.aims && h.load.length < room) {
        const o = s.houses.find((o) => R.gives(o) === want[0] && o.out >= Math.min(3, miss));
        if (o) return toHouse(w, o, (w) => !o.out || w.s.hero.load.length >= R.cap(w));
        if (want[0] === "log") return chop(w, room);
        if (want[0] === "fish") return ice(w, room);
      }
    } else if (q) {
      const miss = q.price - (s.paid[q.id] ?? 0);
      const j =
        s.coins >= miss
          ? go(
              w,
              "sign",
              (x, y) => R.onSign(w, q.id, x, y),
              (w) => w.s.done.includes(q.id) || !w.s.coins,
            )
          : null;
      if (j) return j;
      if (s.coins < miss && s.coins + s.plate >= miss)
        return toHouse(w, shop, (w) => !w.s.plate && !w.s.hero.load.some((g) => R.takes(shop, g)));
    }
    const u = s.t % R.ROUND;
    /* the sledge comes: whatever is on the back goes on the counter, and whoever waits there takes the money */
    if (w.c.sledge && u > R.DAY - 12 && u < R.DAY + 4 && h.load.some((g) => R.takes(shop, g)))
      return toHouse(w, shop, (w) => !w.s.hero.load.some((g) => R.takes(shop, g)));
    if (w.c.sledge && u >= R.DAY && !R.GOODS.some((g) => shop.has[g]) && s.plate)
      return toHouse(w, shop, (w) => !w.s.plate);
    /* wood on the fire before it gets dark */
    if (head.fire && u > R.DAY - 14 && s.dens.some((d) => !d.shut && R.openAt(w, d.x, d.y))) {
      const f = s.houses.find(
        (o) => o.kind === "fire" && o.has.log < 4 && R.openAt(w, Math.floor(o.mx), Math.floor(o.my)),
      );
      if (f)
        return has("log") >= 3
          ? toHouse(w, f, (w) => !w.s.hero.load.includes("log") || f.has.log >= R.FIREMAX)
          : chop(w, 5);
    }
    if (h.load.length >= room * head.full || (h.load.length && !w.s.trees.some((t) => !t.t))) {
      /* where is it worth the most? */
      let best: Job | null = null,
        top = 0;
      for (const o of s.houses) {
        if (o.kind === "fire") continue;
        const n = h.load.filter((g) => R.takes(o, g)).length;
        if (!n) continue;
        if (want && o.kind === "shop" && has(want[0]) > h.load.length / 2) continue;
        const m = R.MAKES[o.kind],
          fits = m ? Math.min(n, 12 - o.has[m.from]) : n,
          v = o.eats
            ? n * 12 * (o.has.fish < 3 ? 1 : 0.3)
            : o.kind === "float"
              ? n * R.PRICE.plank * 0.85
              : m
                ? fits * (R.PRICE[m.to] / m.need) * 0.85
                : h.load.reduce((a, g) => a + R.PRICE[g] * (o.has[g] < (o.room ?? 24) / 2 ? 1 : 0.3), 0),
          d = Math.hypot(o.mx - h.x, o.my - h.y);
        if (v / (d + 7) > top) {
          const j = toHouse(
            w,
            o,
            (w) =>
              !w.s.hero.load.some((g) => R.takes(o, g)) &&
              (o.kind !== "shop" || !w.s.plate) &&
              (!R.gives(o) || !o.out || w.s.hero.load.length >= R.cap(w)),
          );
          if (j) [best, top] = [j, v / (d + 7)];
        }
      }
      if (best) return best;
      /* nobody takes it now: to the counter, until something is sold */
      if (head.aims && h.load.length >= room)
        return toHouse(w, shop, (w) => w.s.hero.load.some((g) => R.takes(shop, g)) || w.s.hero.load.length < room);
    }
    /* something ready to be fetched, or a tree, or a hole in the ice */
    let best: Job | null = null,
      top = 0;
    const free = room - h.load.length;
    for (const o of s.houses) {
      const g = R.gives(o);
      if (!g || o.out < Math.min(5, free)) continue;
      const v =
        (Math.min(free, o.out) * R.PRICE[g]) /
        (Math.hypot(o.mx - h.x, o.my - h.y) / 3.5 + 1.5 + Math.hypot(o.mx - shop.mx, o.my - shop.my) / 3.5);
      if (v > top) {
        const j = toHouse(w, o, (w) => !o.out || w.s.hero.load.length >= R.cap(w));
        if (j) [best, top] = [j, v];
      }
    }
    const wood = (free * 2.6) / (free * 0.5 + 5);
    if (wood > top) best = chop(w, Math.ceil(room * head.full)) ?? best;
    if (!best && s.holes.some((o) => R.openAt(w, o.x, o.y))) best = ice(w, room * head.full);
    if (!best && h.load.length) best = toHouse(w, shop, () => true);
    return best;
  };
  const drive = (w: R.World): [number, number] => {
    const h = w.s.hero;
    if (wait > 0) {
      wait -= R.DT;
      return [0, 0];
    }
    if (!job) {
      job = decide(w);
      if (!job) wait = 0.4;
      return [0, 0];
    }
    job.t += R.DT;
    const c = job.path[0];
    if (c === undefined) {
      if (job.until(w) || job.t > 25) {
        job = null;
        wait = head.slow;
      }
      return [0, 0];
    }
    const x = (c % w.w) + 0.5 - h.x,
      y = Math.floor(c / w.w) + 0.5 - h.y,
      d = Math.hypot(x, y);
    if (d < 0.2) job.path.shift();
    else if (w.solid[c] || job.t > 25 || h.dizzy > 0) job = null;
    return d < 0.05 ? [0, 0] : [x / d, y / d];
  };
  return Object.assign(drive, { job: () => job });
};
export const play = (c: R.Chart, head: Head, seed: number, max = 2400, each?: (w: R.World) => void) => {
  const w = R.begin(c, seed),
    p = player(head);
  while (!w.s.over && w.s.t < max) {
    R.step(w, ...p(w));
    each?.(w);
    w.s.events.length = 0;
  }
  return w;
};
export { near };
