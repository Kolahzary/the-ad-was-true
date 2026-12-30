// What is said while one plays: why a ring stops, what lies on it, and what came off.
import { GONE, handOf, type Bump, type Table, type Tangle } from "./rules";
import { paintOf, type Mark } from "./scene";
const name = (t: Tangle, i: number) => paintOf(t, i).name,
  Name = (t: Tangle, i: number) => name(t, i).replace(/^./, (c) => c.toUpperCase()),
  NUMBER = ["no", "one", "two", "three", "four", "five", "six"],
  list = (l: string[]) => (l.length > 1 ? `${l.slice(0, -1).join(", ")} and ${l.at(-1)}` : l[0]);
export const turnsOf = (n: number) => (n === 1 ? "1 turn" : `${n} turns`);
/** Ring i is in the hand and something knocks: at that ring, or at the one that comes along on the ribbon. */
export const bumped = (t: Tangle, T: Table, i: number, b: Bump) => {
  const along = b.bead !== i && b.ring !== i,
    own = handOf(T, b.bead) === handOf(T, i),
    both = own && handOf(T, b.ring) === handOf(T, i);
  if (along) {
    const o = own ? b.bead : b.ring;
    return own
      ? `Knock! ${Name(t, o)} comes along on the ribbon, and its bead has to stop at ${name(t, b.ring)}.`
      : `${Name(t, o)} comes along on the ribbon, and the ${name(t, b.bead)} bead sits in its gap.`;
  }
  if (both)
    return `Knock! The ${name(t, b.bead)} bead and the ${name(t, b.ring)} gap don't meet here. They turn together.`;
  return b.bead === i
    ? `Knock! The ${name(t, i)} bead can only pass where the ${name(t, b.ring)} ring has its gap.`
    : `The ${name(t, b.bead)} bead sits in this gap. The ${name(t, b.bead)} ring has to move first.`;
};
/** What a ribbon does to ring i. */
export const tiedTo = (t: Tangle, i: number, o: number) => {
  const way = t.ties!.find((q) => q.i === i || q.j === i)!.way;
  return t.rings[o].nail
    ? `${Name(t, i)} is tied to the iron ring. It can't turn before that one is off.`
    : `${Name(t, i)} and ${name(t, o)} turn together${way > 0 ? "" : ", one left, one right"}.`;
};
/** After a turn that opened a place, and nothing came off: what still holds the ring there. "" if there is nothing to say. */
export const notYet = (t: Tangle, i: number, by: number[]) => {
  const l = [...new Set(by)].map((o) => name(t, o));
  return `Open here, but ${list(l)} still hold${l.length > 1 ? "" : "s"} ${name(t, i)}. All of it has to be open at once.`;
};
export const holding = (t: Tangle, s: number[], i: number, marks: Mark[]) => {
  if (s[i] === GONE) return "";
  const shut = marks.filter((m) => !m.open),
    by = [...new Set(shut.map((m) => m.c.top))].map((o) => name(t, o));
  return `${Name(t, i)} is held in ${NUMBER[shut.length]} place${shut.length > 1 ? "s" : ""}, by ${list(by)}.${marks.length > shut.length ? ` ${NUMBER[marks.length - shut.length].replace(/^./, (c) => c.toUpperCase())} ${marks.length - shut.length > 1 ? "are" : "is"} open.` : ""}`;
};
export const fallen = (t: Tangle, l: number[], s: number[], loose: boolean) => {
  const left = s.filter((a) => a !== GONE).length;
  return `${list(l.map((i, n) => (n ? name(t, i) : Name(t, i))))} ${l.length > 1 ? "are" : "is"} free!${loose ? " The ribbon falls." : ""}${left ? ` ${NUMBER[left].replace(/^./, (c) => c.toUpperCase())} to go.` : ""}`;
};
