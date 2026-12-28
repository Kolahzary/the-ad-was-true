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
  seed?: number;
}
export const GOOD: Head = { think: 0.5, plans: true, both: true, reads: true, early: true };
export const BEST: Head = { ...GOOD, far: true };
export const SLOW: Head = { think: 1.3, plans: true, both: true, reads: true, early: true };
export const PLAIN: Head = { think: 0.9, plans: false, both: false, reads: true, early: false };
export const BLIND: Head = { think: 1.2, plans: false, both: false, reads: false, early: false };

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
  if (!f.length) return -1;
  if (!head.reads) return f[0].n;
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
    clean = R.free(s).length;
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
  const bare = s.rooms.filter((r) => r.guest < 0 && r.bed === "bare"),
    used = s.rooms.filter((r) => r.guest < 0 && r.bed === "used"),
    want = s.guests.filter((g) => g.is === "desk" || g.is === "door").length > clean,
    list: [string, number][] = [];
  const cost = (id: string, left: number, extra = 0) =>
    way(s, p, spot(id)) + extra + (head.plans ? left * 0.3 : left * 0.9);
  for (const j of can) list.push([j.to, cost(j.to, j.left) - 3]);
  if (desk && clean) list.push(["desk", cost("desk", desk.desk!.left) - 1]);
  if (h.length < max && (head.both || !can.some((c) => c.item)))
    for (const j of need) {
      const id = source(j.item!),
        tight = can.some((c) => c.left < way(s, p, spot(id)) + way(s, spot(id), spot(c.to)) + 5);
      if (!tight) list.push([id, cost(id, j.left, 0.35 * way(s, spot(id), spot(j.to)))]);
    }
  if (mine.includes("sheets") && bare.length)
    list.push(["room" + bare[0].n, cost("room" + bare[0].n, desk ? desk.desk!.left : 25)]);
  if (head.early || (desk && !clean)) {
    const w = desk && !clean ? desk.desk!.left - 14 : want ? 18 : 45;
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
      if (i !== "dirty" && i !== "case" && !(i === "sheets" && bare.length))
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
        if (r < 0) R.later(c);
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
      if (c < 0) R.later(s);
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
