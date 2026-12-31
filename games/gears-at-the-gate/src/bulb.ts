// What the bulb says: one gear at a time, towards a machine that wins. No page in here.
import type { Fight } from "./fight.ts";
import { gearsOf, type Level } from "./levels.ts";
import { fits, type Board, type Gear } from "./rules.ts";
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
/** f: the fight, null before the lever. The next machine only comes when nobody needs the old one any more, at the latest at its moment. */
export const advice = (l: Known, b: Board, mine: Gear[], f: Pick<Fight, "t" | "all"> | null): Advice => {
  const nth = f ? changes(l).filter((q) => f.t >= q[0] || !need(q, f).length).length : 0,
    key = gearsOf(b, [l.key, l.then?.[1], l.later?.[1]][nth]!),
    more = mine.filter((q) => !key.some((k) => same(k, q))),
    next = key.find((k) => !mine.some((q) => same(k, q))) ?? null;
  if (next && more.length) {
    /* what is not in this machine goes first, if it is in the way or the box is empty */
    const block = more.filter((q) => !fits(b, [q], next)),
      none = mine.filter((q) => q.kind === next.kind).length >= b.box[next.kind];
    if (block.length || none) return { nth, away: block.length ? block : more, first: true, next: null };
    return { nth, away: [], first: false, next };
  }
  return { nth, away: next ? [] : more, first: false, next };
};
/** When this machine is right for now and another one comes later: whom it waits for. "" if nothing changes any more. */
export const notYet = (l: Known, nth: number, f: Pick<Fight, "all">): string => {
  const q = changes(l)[nth];
  if (!q) return "";
  const left = need(q, f).map((w) => w.kind),
    kinds = [...new Set(left)],
    list = kinds.map((k) => `the ${k}${left.filter((o) => o === k).length > 1 ? "s" : ""}`).join(" and "),
    who = left.length === 1 && f.all.filter((w) => w.kind === left[0]).length > 1 ? `one more ${left[0]}` : list,
    has = left.length === 1 ? "has" : "have";
  return `Not yet. First ${who} ${has} to ${left.includes("farmer") ? "come in" : "go down"}. Then ask me again.`;
};
