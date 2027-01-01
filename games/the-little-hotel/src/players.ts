// Simulated porters. They tap like a person does: one thing after another, with a moment to think.
import * as R from "./rules.ts";
import type { State, Need, Night, Build, Item } from "./rules.ts";

export interface Head {
  /** Seconds between two decisions. */
  think: number;
  /** Looks at who has waited longest, and at what lies on the way. Without it: whatever comes to mind first. */
  plans: boolean;
  /** Takes two things at a time. */
  both: boolean;
  /** Reads what the guests want of their room. */
  reads: boolean;
  /** Makes the beds before somebody needs them. */
  early: boolean;
  /** Thinks every tap through. */
  far?: boolean;
  /** Reads the guest book, and keeps the right rooms for those who come later. */
  book?: boolean;
  /** Only asks whether the room is right for the one at the desk. */
  now?: boolean;
  /** Sends whoever comes first across the street, and that was that. */
  away?: boolean;
  seed?: number;
}
export const GOOD: Head = { think: 0.5, plans: true, both: true, reads: true, early: true };
export const BEST: Head = { ...GOOD, far: true };
export const SLOW: Head = { think: 1.3, plans: true, both: true, reads: true, early: true };
export const PLAIN: Head = { think: 0.9, plans: false, both: false, reads: true, early: false };
export const BLIND: Head = { think: 1.2, plans: false, both: false, reads: false, early: false };

/** Instead of a room: across the street, to the Swan. */
export const SWAN = -2;
/** With the guest book: a room for everybody who still comes, so that as few as possible are in a wrong one. */
export const plan = (s: State): Map<number, number> => {
  /* the same as long as nobody comes or goes and no bed changes */
  const key = [
      Math.floor(s.t / 4),
      ...s.guests.map((g) => g.is + g.room),
      ...s.rooms.map((r) => r.bed + !!r.shut + !!r.wet),
    ].join(),
    old = plans.get(s);
  if (old?.key === key) return old.map;
  const map = planNow(s);
  plans.set(s, { key, map });
  return map;
};
const plans = new WeakMap<State, { key: string; map: Map<number, number> }>();
const planNow = (s: State): Map<number, number> => {
  const who = s.guests
      .filter((g) => g.is === "desk" || g.is === "door")
      .sort((a, b) => +(b.is === "desk") - +(a.is === "desk") || Math.max(s.t, a.plan.at) - Math.max(s.t, b.plan.at)),
    /* who is in each room, and until when */
    stay = s.rooms.map((r) => {
      const g = r.guest >= 0 ? s.guests[r.guest] : null;
      return g ? [{ who: g.who, from: 0, to: g.plan.leaves === undefined ? 1e9 : s.t + g.plan.leaves - g.t + 8 }] : [];
    }),
    ready = s.rooms.map((r) => Math.max(r.shut, r.bed === "clean" && !r.wet ? 0 : s.t + 14)),
    loud = (w: R.Who) => !!R.WHO[w].loud && !R.has(s, "wool"),
    top = Math.max(...s.rooms.map((r) => r.floor)),
    all = who.map((g) => ({ g, from: Math.max(s.t, g.plan.at + 2) }));
  let beds = s.swan?.beds ?? 0,
    best: number[] = [],
    least = 1e9,
    looked = 0;
  const now: number[] = [];
  const go = (i: number, bad: number) => {
    if (bad >= least || looked++ > 20000) return;
    if (i === all.length) {
      least = bad;
      best = [...now];
      return;
    }
    const { g, from } = all[i],
      k = R.WHO[g.who],
      list = s.rooms.map((r) => {
        const last = stay[r.n][stay[r.n].length - 1],
          free = Math.max(ready[r.n], last ? last.to + 16 : 0),
          at = Math.max(from, free),
          to = g.plan.leaves === undefined ? 1e9 : at + g.plan.leaves + 10;
        let cost = Math.max(0, at - from) * 0.02 + (at - from > 34 ? 5 : 0) + r.floor * 0.02;
        if (last && last.to > 1e8) cost += 100;
        if ((k.wish === "low" && r.floor > 2) || (k.wish === "high" && r.floor < top)) cost += 1;
        for (const q of R.neighbours(s, r.n))
          for (const o of stay[q.n])
            if (o.from < to && o.to > at)
              if ((k.wish === "still" && loud(o.who)) || (loud(g.who) && R.WHO[o.who].wish === "still")) cost += 1;
        return { n: r.n, at, to, cost };
      });
    for (const o of list.sort((a, b) => a.cost - b.cost)) {
      stay[o.n].push({ who: g.who, from: o.at, to: o.to });
      now.push(o.n);
      go(i + 1, bad + o.cost);
      now.pop();
      stay[o.n].pop();
    }
    /* or across the street, and then they may come back */
    if (s.swan && beds && from + (g.is === "desk" ? 0 : 10) < s.swan.until) {
      beds--;
      now.push(SWAN);
      if (s.swan.back !== undefined) all.push({ g, from: s.swan.back + 2 });
      go(i + 1, bad + 0.3);
      if (s.swan.back !== undefined) all.pop();
      now.pop();
      beds++;
    }
  };
  go(0, 0);
  return new Map(who.map((g, i) => [g.id, best[i] ?? -1]));
};

interface Job {
  to: string;
  item: Item | null;
  left: number;
}
/** Everything that somebody waits for right now. */
export const jobs = (s: State): Job[] => {
  const out: Job[] = [];
  for (const g of s.guests)
    for (const w of g.wishes) out.push({ to: "room" + g.room, item: R.WEARS[w.need as Need], left: w.left });
  return out;
};
/** Seconds to walk there, more or less. */
export const way = (s: State, a: { floor: number; x: number }, b: { floor: number; x: number }) => {
  const n = Math.abs(a.floor - b.floor);
  if (!n) return Math.abs(a.x - b.x) / 33;
  const st = (Math.abs(a.x - R.STAIRS) + Math.abs(b.x - R.STAIRS)) / 33 + n * 1.05,
    li = (Math.abs(a.x - R.LIFT) + Math.abs(b.x - R.LIFT)) / 33 + 0.5 + n * 0.42;
  return R.has(s, "lift") && !s.dark ? Math.min(st, li) : st;
};
const source = (item: Item) => (item === "case" ? "desk" : (item as string));
/** The best room for the guest at the desk. */
export const choose = (s: State, head: Head) => {
  const g = s.guests[s.asks],
    f = R.free(s);
  if (head.away && R.swan(s)) return SWAN;
  if (!f.length && !(head.book && s.book)) return R.swan(s) ? SWAN : -1;
  if (!head.reads) return f[0].n;
  if (s.book && head.now) {
    const fit = f.filter((r) => !R.wrong(s, g, r.n));
    if (!fit.length && R.swan(s)) return SWAN;
    const from = fit.length ? fit : f;
    return from[(Math.imul((head.seed ?? 1) + g.id * 7919, 0x2c1b3c6d) >>> 16) % from.length].n;
  }
  if (s.book && head.book) {
    /* wait for the right room, but not for too long */
    const n = plan(s).get(g.id) ?? -1;
    if (f.some((r) => r.n === n) || (n === SWAN && R.swan(s))) return n;
    if (!f.length || (g.desk && g.desk.left > 7)) return -1;
  }
  /* rooms that others will need are kept for them */
  const cost = (n: number) => {
    const bad = R.wrong(s, g, n),
      k = R.WHO[g.who],
      top = Math.max(...s.rooms.map((q) => q.floor)),
      r = s.rooms[n];
    return (
      (bad ? 100 : 0) +
      (k.wish !== "low" && r.floor === 2 ? 2 : 0) +
      (k.wish !== "high" && r.floor === top ? 1.5 : 0) +
      (k.loud ? -R.neighbours(s, n).filter((q) => q.guest >= 0).length : 0)
    );
  };
  return f.map((r) => r.n).sort((a, b) => cost(a) - cost(b))[0];
};
/** What to tap next. Empty: nothing to do. */
export const next = (s: State, head: Head): string => {
  const p = s.porter,
    h = p.hold,
    max = R.room4(s),
    all = jobs(s),
    spot = (id: string) => R.spotOf(s, id),
    desk = s.guests.filter((g) => g.is === "desk").sort((a, b) => a.desk!.left - b.desk!.left)[0],
    clean = R.free(s).length + +R.swan(s),
    booked = s.book && head.book ? plan(s) : null,
    front = s.guests.find((g) => g.is === "desk"),
    /* no use in going to the desk without the room for them */
    can0 =
      !booked ||
      !front ||
      front.desk!.left <= 7 ||
      (R.swan(s) && booked.get(front.id) === SWAN) ||
      R.free(s).some((r) => r.n === booked.get(front.id));
  if (s.dark && (head.plans || !all.length || all.some((j) => j.item === "tea" || j.item === "milk"))) return "fuse";
  /* what each thing in the hands is for */
  const mine = [...h],
    can: Job[] = [],
    need: Job[] = [];
  for (const j of all.sort((a, b) => a.left - b.left)) {
    if (!j.item) can.push(j);
    else if (mine.includes(j.item)) {
      if (j.item !== "mop") mine.splice(mine.indexOf(j.item), 1);
      can.push(j);
    } else need.push(j);
  }
  if (mine.includes("mop") && all.some((j) => j.item === "mop")) mine.splice(mine.indexOf("mop"), 1);
  /* the beds that are needed first */
  const turn = (n: number) => {
    const i = booked ? [...booked.values()].indexOf(n) : 0;
    return i < 0 ? 99 : i;
  };
  const bare = s.rooms.filter((r) => r.guest < 0 && r.bed === "bare" && !r.shut).sort((a, b) => turn(a.n) - turn(b.n)),
    used = s.rooms.filter((r) => r.guest < 0 && r.bed === "used" && !r.shut).sort((a, b) => turn(a.n) - turn(b.n)),
    wet = s.rooms.filter((r) => r.guest < 0 && r.wet),
    want = s.guests.filter((g) => g.is === "desk" || g.is === "door").length > clean,
    list: [string, number][] = [];
  const cost = (id: string, left: number, extra = 0) =>
    way(s, p, spot(id)) + extra + (head.plans ? left * 0.3 : left * 0.9);
  for (const j of can) list.push([j.to, cost(j.to, j.left) - 3]);
  /* it will strike: take what everybody will want */
  const stock = s.soon && head.book ? R.WEARS[s.soon] : null;
  if (stock && h.length < max && (stock !== "mop" || !h.includes("mop"))) list.push([stock, cost(stock, 12)]);
  /* water in an empty room */
  if (wet.length)
    if (h.includes("mop")) list.push(["room" + wet[0].n, cost("room" + wet[0].n, 14)]);
    else if (h.length < max) list.push(["mop", cost("mop", 14)]);
  if (desk && clean && can0) list.push(["desk", cost("desk", desk.desk!.left) - 1]);
  if (h.length < max && (head.both || !can.some((c) => c.item)))
    for (const j of need) {
      const id = source(j.item!),
        tight = can.some((c) => c.left < way(s, p, spot(id)) + way(s, spot(id), spot(c.to)) + 5);
      if (!tight) list.push([id, cost(id, j.left, 0.35 * way(s, spot(id), spot(j.to)))]);
    }
  if (mine.includes("sheets") && bare.length)
    list.push(["room" + bare[0].n, cost("room" + bare[0].n, desk ? desk.desk!.left : 25)]);
  if (head.early || (desk && !(clean && can0))) {
    const w = desk && !(clean && can0) ? desk.desk!.left - 14 : want ? 18 : 45;
    if (h.length < max) {
      if (bare.length && !h.includes("sheets")) {
        const id = source("sheets");
        list.push([id, cost(id, w, 2)]);
      }
      /* with sheets in the other hand it is one way */
      if (used.length) {
        const id = "room" + used[0].n;
        if (h.includes("sheets") || !head.both || bare.length) list.push([id, cost(id, w, 1)]);
        else list.push([source("sheets"), cost(source("sheets"), w, 2)]);
      }
    }
  }
  /* full of things nobody wants */
  if (mine.includes("dirty"))
    list.push(["dirty", h.length >= max ? cost("dirty", need.length || want ? 6 : 20) : cost("dirty", 40)]);
  if (h.length >= max && mine.length)
    for (const i of mine)
      if (i !== "dirty" && i !== "case" && i !== stock && !(i === "sheets" && bare.length))
        list.push([i, cost(i, need.length ? 8 : 40)]);
  if (!list.length) return !desk && p.floor !== 1 && !s.guests.some((g) => g.is === "in" && !g.asleep) ? "desk" : "";
  return list.sort((a, b) => a[1] - b[1])[0][0];
};
/** Tries every tap in the head first: how good the night can be played. */
export const ahead = (s: State, n: Night, head: Head): string => {
  const ids = R.spots(s)
    .map((q) => q.id)
    .filter((id) => {
      if (!id.startsWith("room")) return id !== "fuse" || s.dark;
      const r = s.rooms[+id.slice(4)];
      return r.wet || (r.guest < 0 ? r.bed !== "clean" : s.guests[r.guest].wishes.length > 0);
    });
  let best = "",
    top = -1e9;
  for (const id of ["", ...ids]) {
    const c = structuredClone(s);
    if (id) R.go(c, id);
    const end = s.t + 50;
    let wait = id ? 0 : 1.5;
    while (c.t < end && !c.over) {
      if (c.asks >= 0) {
        const r = choose(c, head);
        if (r === SWAN) R.send(c);
        else if (r < 0) R.later(c);
        else R.give(c, r);
      } else if (!c.plan.length && c.porter.busy <= 0) {
        wait -= R.DT;
        if (wait <= 0) {
          const t = next(c, head);
          if (t) R.go(c, t);
          wait = t ? head.think : 0.4;
        }
      }
      R.step(c, n);
    }
    let v = -60 * (c.forgot - s.forgot) + (c.coins - s.coins) - (c.over === "done" ? c.t - s.t : 50) * 0.4;
    for (const g of c.guests)
      for (const w of [...g.wishes, ...(g.desk ? [g.desk] : [])]) v -= 3 + 9 * (1 - w.left / w.all);
    if (v > top) {
      top = v;
      best = id;
    }
  }
  return best;
};
export interface Told {
  s: State;
  /** The taps, for playing the same night on the page. */
  taps: number;
}
export const play = (n: Night, builds: Build[], head: Head, each?: (s: State) => void, lost = 0): Told => {
  const s = R.begin(n, builds, lost);
  let wait = 1,
    taps = 0,
    asked = 0,
    r = (head.seed ?? 1) >>> 0;
  /* nobody is a clock */
  const luck = () => {
    r = (Math.imul(r ^ (r >>> 15), 0x2c1b3c6d) + 0x9e3779b9) >>> 0;
    return 0.6 + ((r >>> 8) % 1000) / 1250;
  };
  for (let i = 0; i < 30 * 900 && !s.over; i++) {
    if (s.asks >= 0) {
      const c = choose(s, head);
      if (c === SWAN) R.send(s);
      else if (c < 0) R.later(s);
      else R.give(s, c);
      taps++;
      wait = head.think * luck();
      if (++asked > 200) break;
    } else if (!s.plan.length && s.porter.busy <= 0) {
      wait -= R.DT;
      if (wait <= 0) {
        const id = head.far ? ahead(s, n, head) : next(s, head);
        if (id) {
          R.go(s, id);
          taps++;
        }
        wait = id ? head.think * luck() : 0.3;
      }
    }
    R.step(s, n);
    each?.(s);
  }
  return { s, taps };
};
