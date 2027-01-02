// Simulated players for the test and the balance. They see what a player sees and move one person at a time.
import * as R from "./rules.ts";
import type { Happening, Journey, Kind, Person, State } from "./rules.ts";
export const dice = (n: number) => () => ((n = (n * 1103515245 + 12345) & 0x7fffffff) >>> 8) / 0x7fffff;
export interface Style {
  /** Seconds between two moves. */
  slow: number;
  /** More people to the fire, or more to the gun and the door. */
  run: boolean;
  /** Two at the fire when the horde behind is closer than this. */
  gap: number;
  /** Which gift this one takes: the first of these that is there. */
  likes: string[];
  /** Whether the line ahead is looked at. */
  looks: boolean;
  /** Whoever doesn't care about footbridges: neither fast before one nor anybody against those on the engine. */
  noabove?: boolean;
}
export const RUNNER: Style = {
  slow: 1.6,
  run: true,
  gap: 26,
  likes: ["coal", "person", "wagon", "food", "repair"],
  looks: true,
};
export const FIGHTER: Style = {
  slow: 1.6,
  run: false,
  gap: 10,
  likes: ["person", "wagon", "coal", "repair", "food"],
  looks: true,
};
const rooms = (s: State, k: Kind) =>
  s.wagons.flatMap((w, n) => w.rooms.flatMap((r, d) => (r === k ? [[n, d] as [number, number]] : [])));
/** What a sensible player does next: who, and where to. */
export const plan = (j: Journey, s: State, style: Style): [string, number, number] | "cut" | null => {
  const last = s.wagons.length - 1,
    speed = Math.max(0.3, s.speed),
    soon = (what: string, sec: number) => {
      const q = j.line.find((q) => q.what === what && q.at + ("long" in q ? q.long : 0) > s.x);
      return !!q && style.looks && (q.at - s.x) / speed < sec;
    },
    weak = j.line.find((q) => q.what === "bridge" && q.at + q.long > s.x && s.wagons.length - 1 > q.holds),
    calls = j.line.find((q) => q.what === "waits" && q.at + q.long > s.x && (q.at > s.x || s.waits.length)),
    over = j.line.find((q) => q.what === "above" && q.at > s.x && !style.noabove),
    /* a tree holds the train long enough for anybody, and under a footbridge it goes fast first */
    waits =
      !!calls &&
      s.tree <= 0 &&
      (calls.at - s.x) / speed < 2 + style.slow &&
      !(over && over.at < calls.at && style.looks),
    crawl = style.looks && ((!!weak && (weak.at - s.x) / speed < 5) || waits),
    dark = soon("tunnel", 4),
    horde = soon("horde", 16) || s.horde > 0;
  /* out of a wagon that breaks, and off with it */
  if (last > 0 && s.wagons[last].hp < 30 && s.on * R.BITES * 9 > s.wagons[last].hp) {
    const p = s.people.find((p) => p.wagon === last);
    if (!p) return "cut";
    for (let n = last - 1; n >= 0; n--)
      for (let d = 0; d < s.wagons[n].rooms.length; d++)
        if (R.inside(s, n, d).length < R.FULL && !(dark && s.wagons[n].rooms[d] === "gun")) return [p.id, n, d];
  }
  /* how many are wanted where, the most urgent first */
  const wants: [Kind | "door", number][] = [];
  const stokers = crawl
    ? 0
    : s.tree > 0
      ? 3
      : !style.noabove && soon("above", 6)
        ? 3
        : soon("tree", 4) || R.under(j, s, "hill") || soon("hill", 4)
          ? 2
          : s.gap < style.gap && s.coal > 6
            ? 2
            : 1;
  if (stokers) wants.push(["engine", 1]);
  if (s.food < 3) wants.push(["kitchen", 1]);
  if ((s.on || horde) && !dark) wants.push(["gun", 1]);
  /* off the engine with them, unless a tunnel does it soon */
  if (s.top && !style.noabove && !soon("tunnel", 5)) wants.unshift(["engine", s.top > 2 ? 3 : 2]);
  if (s.on > 4 && s.wagons[last].hp > 14) wants.push(["door", s.on > 8 ? 2 : 1]);
  if (stokers > 1) wants.push(["engine", stokers]);
  if ((s.on || horde) && !dark && !style.run) wants.push(["gun", 2]);
  if (s.food < 12) wants.push(["kitchen", 1]);
  if (s.wagons.some((w) => w.hp < 75)) wants.push(["workshop", 1]);
  const tired = (p: Person) => p.energy < (p.wagon >= 0 && R.kind(s, p) === "beds" ? 0.85 : 0.22),
    awake = s.people.filter((p) => !tired(p) && !p.out && p.walk <= 0),
    used = new Set<string>();
  for (const [k, n] of wants) {
    const places: [number, number][] =
      k === "door"
        ? [
            [last, 0],
            [last, Math.min(1, s.wagons[last].rooms.length - 1)],
          ]
        : rooms(s, k);
    if (!places.length) continue;
    const here = awake
      .filter((p) => !used.has(p.id) && places.some(([w, d]) => p.wagon === w && p.deck === d))
      .slice(0, n);
    const had =
      k === "engine" || k === "gun"
        ? [...used].filter((id) => {
            const p = s.people.find((q) => q.id === id)!;
            return R.kind(s, p) === k;
          }).length
        : 0;
    here.slice(0, n - had).forEach((p) => used.add(p.id));
    if (here.length + had >= n) continue;
    const free = awake.filter((p) => !used.has(p.id) && !here.includes(p) && p.walk <= 0);
    if (!free.length) break;
    const job = k === "engine" && s.top ? "door" : (k as string),
      p = free.sort(
        (a, b) => (R.who(b.id).good === job ? 1 : 0) - (R.who(a.id).good === job ? 1 : 0) || b.energy - a.energy,
      )[0],
      to = places.find(([w, d]) => R.inside(s, w, d).length < R.FULL);
    if (to) return [p.id, to[0], to[1]];
  }
  /* nobody on the roof in a tunnel, nobody at the fire on a bad bridge */
  const beds = rooms(s, "beds").filter(([w, d]) => R.inside(s, w, d).length < R.FULL && !(w === last && s.on));
  for (const p of s.people) {
    if (p.walk > 0) continue;
    const k = R.kind(s, p),
      away = (k === "gun" && dark) || (k === "engine" && crawl);
    if ((away || (k !== "beds" && !used.has(p.id) && p.energy < 0.6)) && beds.length) return [p.id, ...beds[0]];
    if (away) {
      const any = s.wagons
        .flatMap((w, n) => w.rooms.map((r, d) => [n, d, r] as const))
        .find(([n, d, r]) => r !== "gun" && r !== "engine" && R.inside(s, n, d).length < R.FULL);
      if (any) return [p.id, any[0], any[1]];
    }
  }
  return null;
};
export const ride = (j: Journey, style: Style, log: (Happening & { t?: number })[] = [], picks?: number[]): State => {
  const s = R.start(j);
  let wait = 1,
    n = 0;
  for (let i = 0; i < 20000 && !s.over; i++) {
    if (s.station) {
      const g = s.station.gifts,
        at = picks ? picks[n++] : style.likes.map((k) => g.findIndex((q) => q.give === k)).find((i) => i >= 0)!;
      R.choose(s, at);
    }
    const mine: Happening[] = [];
    R.step(j, s, 0.1, mine);
    log.push(...mine.map((e) => ({ ...e, t: s.t })));
    if ((wait -= 0.1) <= 0) {
      wait = style.slow;
      const a = plan(j, s, style);
      if (a === "cut") R.uncouple(s, log as Happening[]);
      else if (a) R.send(s, ...a);
      else wait = 0.4;
    }
  }
  return s;
};
/** Never sends anybody anywhere. */
export const lazy = (j: Journey) => ride(j, { ...RUNNER, slow: 1e9 });
/** Sends anybody anywhere. */
export const random = (j: Journey, seed: number) => {
  const s = R.start(j),
    d = dice(seed);
  for (let i = 0; i < 20000 && !s.over; i++) {
    if (s.station) R.choose(s, Math.floor(d() * s.station.gifts.length));
    R.step(j, s, 0.1);
    if (i % 25 === 0) {
      const w = Math.floor(d() * s.wagons.length);
      if (s.people.length && s.wagons[w])
        R.send(s, s.people[Math.floor(d() * s.people.length)].id, w, Math.floor(d() * s.wagons[w].rooms.length));
    }
  }
  return s;
};
/** Gives everybody one room when they come aboard, and never touches them again. */
export const fixed = (j: Journey, order: Kind[], picks: number[]) => {
  const s = R.start(j),
    done = new Set<string>();
  let n = 0;
  for (let i = 0; i < 20000 && !s.over; i++) {
    if (s.station) R.choose(s, picks[n++]);
    const p = i % 15 ? undefined : s.people.find((p) => !done.has(p.id));
    if (p) {
      const to = rooms(s, order[done.size % order.length])[0];
      done.add(p.id);
      if (to) R.send(s, p.id, ...to);
    }
    R.step(j, s, 0.1);
  }
  return s;
};
