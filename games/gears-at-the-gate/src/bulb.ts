// What the bulb says: one gear at a time, towards a machine that wins. No page in here.
import { t } from "../../../shared/texts.ts";
import type { Fight, Foe } from "./fight.ts";
import { gearsOf, type Level } from "./levels.ts";
import { fits, run, type Board, type Gear } from "./rules.ts";
export interface Advice {
  /** Which machine it is about: 0 the first one, then after every change. */
  nth: number;
  /** Take these away. */
  away: Gear[];
  /** Another gear comes after that. */
  first: boolean;
  /** Put this one there. */
  next: Gear | null;
}
const same = (p: Gear, q: Gear) => p.at === q.at && p.kind === q.kind;
type Known = Pick<Level, "key" | "then" | "later" | "foes">;
const changes = (l: Known) => [l.then, l.later].filter((q) => !!q);
/** Who still needs the machine before change q. */
const need = (q: [number, string, number], f: Pick<Fight, "all">) => f.all.slice(0, q[2]).filter((w) => w.gone < 0);
/** Whether nothing turns: a ring that is stuck, or something too heavy. */
const dead = (b: Board, all: Gear[]) => {
  const r = run(b, all);
  return r.stuck.length > 0 || r.heavy.length > 0;
};
/** What to take away of `more`, so that these gears turn again: one is enough if there is such a one. */
const freeing = (b: Board, all: Gear[], more: Gear[]) => {
  const without = (q: Gear) => all.filter((g) => g !== q),
    one = more.find((q) => !dead(b, without(q)));
  return one ? [one] : more;
};
/** f: the fight, null before the lever. The next machine only comes when nobody needs the old one any more, at the latest at its moment. */
export const advice = (l: Known, b: Board, mine: Gear[], f: Pick<Fight, "t" | "all"> | null): Advice => {
  const nth = f ? changes(l).filter((q) => f.t >= q[0] || !need(q, f).length).length : 0,
    key = gearsOf(b, [l.key, l.then?.[1], l.later?.[1]][nth]!),
    more = mine.filter((q) => !key.some((k) => same(k, q))),
    next = key.find((k) => !mine.some((q) => same(k, q))) ?? null;
  if (next && more.length) {
    /* a machine that is stuck is freed before anything else */
    if (dead(b, mine)) return { nth, away: freeing(b, mine, more), first: true, next: null };
    /* what is not in this machine goes first, if it is in the way or the box is empty */
    const block = more.filter((q) => !fits(b, [q], next)),
      none = mine.filter((q) => q.kind === next.kind).length >= b.box[next.kind];
    if (block.length || none) return { nth, away: block.length ? block : more, first: true, next: null };
    /* and what the next one would get stuck with goes before it comes */
    if (dead(b, [...mine, next])) return { nth, away: freeing(b, [...mine, next], more), first: true, next: null };
    return { nth, away: [], first: false, next };
  }
  return { nth, away: next ? [] : more, first: false, next };
};
/** One of a kind, several, and the last one of several. */
const WHO: Record<Foe, [string, string, string]> = {
  runner: ["the runner", "the runners", "one more runner"],
  raider: ["the raider", "the raiders", "one more raider"],
  shield: ["the shield", "the shields", "one more shield"],
  giant: ["the giant", "the giants", "one more giant"],
  farmer: ["the farmer", "the farmers", "one more farmer"],
};
/** When this machine is right for now and another one comes later: whom it waits for. "" if nothing changes any more. */
export const notYet = (l: Known, nth: number, f: Pick<Fight, "all">): string => {
  const q = changes(l)[nth];
  if (!q) return "";
  const left = need(q, f).map((w) => w.kind),
    one = left.length === 1,
    who = [...new Set(left)]
      .map((k) => {
        const several = left.filter((o) => o === k).length > 1,
          more = one && f.all.filter((w) => w.kind === k).length > 1;
        return t(WHO[k][several ? 1 : more ? 2 : 0]);
      })
      .reduce((a, b) => t("{a} and {b}", { a, b }));
  return t(
    left.includes("farmer")
      ? one
        ? "Not yet. First {who} has to come in. Then ask me again."
        : "Not yet. First {who} have to come in. Then ask me again."
      : one
        ? "Not yet. First {who} has to go down. Then ask me again."
        : "Not yet. First {who} have to go down. Then ask me again.",
    { who },
  );
};
