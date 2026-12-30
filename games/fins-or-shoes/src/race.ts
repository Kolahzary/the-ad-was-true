// One race: the player, two others, and the player's own best run as a ghost.
import {
  HZ,
  SPEED,
  TOOLS,
  best,
  firstOf,
  hands,
  layOut,
  newRunner,
  onStripes,
  progress,
  step,
  tap,
  type Event,
  type Runner,
  type Seg,
  type Tapped,
  type Tool,
  type Track,
} from "./rules.ts";

/** A run that was kept. */
export interface Kept {
  bag: Tool[];
  first: Tool;
  taps: [number, Tool][];
}
/** As numbers: how many things are in the bag, which ones, the first one, and then step * 5 + thing for every tap. */
export const write = (k: Kept): number[] => [
  k.bag.length,
  ...[...k.bag, k.first].map((t) => TOOLS.indexOf(t)),
  ...k.taps.slice(0, 900).map(([n, t]) => n * TOOLS.length + TOOLS.indexOf(t)),
];
/** Null if it can't be read. */
export const read = (s: unknown): Kept | null => {
  if (!Array.isArray(s) || !s.every((q) => Number.isInteger(q) && q >= 0)) return null;
  const n = s[0] as number,
    things = (s as number[]).slice(1, n + 2).map((q) => TOOLS[q]);
  if (!(n >= 1 && n <= 3) || things.length !== n + 1 || things.includes(undefined as never)) return null;
  return {
    bag: things.slice(0, n),
    first: things[n],
    taps: s.slice(n + 2).map((q) => [Math.floor(q / TOOLS.length), TOOLS[q % TOOLS.length]]),
  };
};
export interface Race {
  track: Track;
  segs: Seg[];
  bag: Tool[];
  first: Tool;
  /** What the runner has with it now is in me.bag: a stall may have changed it. */
  me: Runner;
  others: Runner[];
  ghost: Runner | null;
  now: number;
  taps: [number, Tool][];
  /** Who was hit by a fin, for the picture. */
  slapped: number;
  brains: ReturnType<typeof hands>[];
  old: Kept | null;
}
export const newRace = (track: Track, bag: Tool[], old: Kept | null = null): Race => {
  const segs = layOut(track.pieces),
    first = firstOf(segs, bag);
  return {
    track,
    segs,
    bag,
    first,
    me: newRunner(first, bag),
    others: track.rivals.map((r) => newRunner(firstOf(segs, r.bag), r.bag)),
    ghost: old && newRunner(old.first, old.bag),
    now: 0,
    taps: [],
    slapped: -1,
    brains: track.rivals.map((r) => hands(segs, r)),
    old,
  };
};
/** Before the start one may take anything into the hand. */
export const choose = (q: Race, t: Tool) => {
  if (q.now || !q.bag.includes(t)) return;
  q.first = q.me.tool = t;
};
const near = (q: Race, a: Runner, b: Runner) =>
  a.seg === b.seg && Math.abs(a.at - b.at) < 1.5 && b.done < 0 && !b.stun && q.now > 30;
/** With big fins one easily hits whoever runs beside. */
const slap = (q: Race) => {
  q.others.forEach((o, i) => {
    if (near(q, q.me, o)) {
      o.stun = 50;
      q.slapped = i;
    }
  });
};
export const take = (q: Race, t: Tool): Tapped => {
  if (!q.me.bag.includes(t)) return "";
  const was = q.me.tool,
    r = tap(q.segs, q.me, t);
  if (r === "same" || !r) return r;
  q.taps.push([q.now, t]);
  if (t === "fins" && was !== t && r === "hop") slap(q);
  return r;
};
export const forward = (q: Race): Event => {
  q.others.forEach((o, i) => {
    const t = q.brains[i](o, q.now);
    if (t) tap(q.segs, o, t);
    step(q.segs, o, q.now);
  });
  if (q.ghost && q.old) {
    for (const [n, t] of q.old.taps) if (n === q.now) tap(q.segs, q.ghost, t);
    step(q.segs, q.ghost, q.now);
  }
  const was = q.me.tool,
    e = step(q.segs, q.me, q.now);
  if (q.me.tool === "fins" && was !== "fins") slap(q);
  q.now++;
  return e;
};
/** On the very first track time stands still at the first two edges: what has to be tapped now, or "" if nothing has to,
 * because it is chosen already or in the hand since before the stripes. */
export const lesson = (q: Race): Tool | "" => {
  if (q.me.seg > 1 || !onStripes(q.segs, q.me)) return "";
  const t = best(q.segs[q.segs[q.me.seg].next].k, q.bag);
  return t === (q.me.next ?? q.me.tool) ? "" : t;
};
/** 1, 2 or 3. */
export const place = (q: Race) => {
  const a = (r: Runner) => (r.done >= 0 ? 1e6 - r.done : progress(q.segs, r));
  return 1 + q.others.filter((o) => a(o) > a(q.me)).length;
};
/** What would be fastest where the runner is now, out of the bag. */
export const right = (q: Race) => best(q.segs[q.me.seg].k, q.me.bag);
export { HZ, SPEED };
