// What is said while one plays: why a ring stops, what lies on it, and what came off.
import { GONE, type Bump, type Tangle } from "./rules";
import { paintOf, type Mark } from "./scene";
const name = (t: Tangle, i: number) => paintOf(t, i).name,
  Name = (t: Tangle, i: number) => name(t, i).replace(/^./, (c) => c.toUpperCase()),
  NUMBER = ["no", "one", "two", "three", "four", "five", "six"],
  list = (l: string[]) => (l.length > 1 ? `${l.slice(0, -1).join(", ")} and ${l.at(-1)}` : l[0]);
export const turnsOf = (n: number) => (n === 1 ? "1 turn" : `${n} turns`);
/** Ring i is in the hand and something knocks. */
export const bumped = (t: Tangle, i: number, b: Bump) =>
  b.bead === i
    ? `Knock! The ${name(t, i)} bead can only pass where the ${name(t, b.ring)} ring has its gap.`
    : `The ${name(t, b.bead)} bead sits in this gap. The ${name(t, b.bead)} ring has to move first.`;
export const holding = (t: Tangle, s: number[], i: number, marks: Mark[]) => {
  if (s[i] === GONE) return "";
  const shut = marks.filter((m) => !m.open),
    by = [...new Set(shut.map((m) => m.c.top))].map((o) => name(t, o));
  return `${Name(t, i)} is held in ${NUMBER[shut.length]} place${shut.length > 1 ? "s" : ""}, by ${list(by)}.${marks.length > shut.length ? ` ${NUMBER[marks.length - shut.length].replace(/^./, (c) => c.toUpperCase())} ${marks.length - shut.length > 1 ? "are" : "is"} open.` : ""}`;
};
export const fallen = (t: Tangle, l: number[], s: number[]) => {
  const left = s.filter((a) => a !== GONE).length;
  return `${list(l.map((i, n) => (n ? name(t, i) : Name(t, i))))} ${l.length > 1 ? "are" : "is"} free!${left ? ` ${NUMBER[left].replace(/^./, (c) => c.toUpperCase())} to go.` : ""}`;
};
