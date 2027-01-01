// What is said while one plays: why a ring stops, what lies on it, and what came off.
import { t } from "../../../shared/texts";
import { GONE, handOf, type Bump, type Table, type Tangle } from "./rules";
import { paintOf, type Mark } from "./scene";
/** The colours as they stand in a sentence, and at its beginning. */
const COLOUR: Record<string, string> = {
    red: t("red"),
    blue: t("blue"),
    green: t("green"),
    yellow: t("yellow"),
    purple: t("purple"),
    iron: t("iron"),
  },
  FIRST: Record<string, string> = {
    red: t("Red"),
    blue: t("Blue"),
    green: t("Green"),
    yellow: t("Yellow"),
    purple: t("Purple"),
    iron: t("Iron"),
  };
export const name = (g: Tangle, i: number) => COLOUR[paintOf(g, i).name];
const first = (g: Tangle, i: number) => FIRST[paintOf(g, i).name],
  NUMBER = ["no", "one", "two", "three", "four", "five", "six"],
  /** Small numbers are words in English. Other languages get figures, because there a word would need an ending, or a big letter. */
  number = (n: number) => ((between.language ?? "en") === "en" ? NUMBER[n] : undefined) ?? `${n}`,
  /** The same at the beginning of a sentence. */
  big = (n: number) => number(n).replace(/^[a-z]/, (c) => c.toUpperCase()),
  list = (l: string[]) =>
    l.length > 1 ? t("{list} and {last}", { list: l.slice(0, -1).join(t(", ")), last: l.at(-1)! }) : l[0];
export const turnsOf = (n: number) => (n === 1 ? t("1 turn") : t("{n} turns", { n }));
/** Ring i is in the hand and something knocks: at that ring, or at the one that comes along on the ribbon. */
export const bumped = (g: Tangle, T: Table, i: number, b: Bump) => {
  const along = b.bead !== i && b.ring !== i,
    own = handOf(T, b.bead) === handOf(T, i),
    both = own && handOf(T, b.ring) === handOf(T, i),
    bead = name(g, b.bead),
    ring = name(g, b.ring);
  if (along)
    return own
      ? t("Knock! {bead} comes along on the ribbon, and its bead has to stop at {ring}.", {
          bead: first(g, b.bead),
          ring,
        })
      : t("{ring} comes along on the ribbon, and the {bead} bead sits in its gap.", { ring: first(g, b.ring), bead });
  if (both) return t("Knock! The {bead} bead and the {ring} gap don't meet here. They turn together.", { bead, ring });
  return b.bead === i
    ? t("Knock! The {bead} bead can only pass where the {ring} ring has its gap.", { bead, ring })
    : t("The {bead} bead sits in this gap. The {bead} ring has to move first.", { bead });
};
/** What a ribbon does to ring i. */
export const tiedTo = (g: Tangle, i: number, o: number) => {
  const way = g.ties!.find((q) => q.i === i || q.j === i)!.way,
    ring = first(g, i);
  if (g.rings[o].nail) return t("{ring} is tied to the iron ring. It can't turn before that one is off.", { ring });
  return t(way > 0 ? "{ring} and {other} turn together." : "{ring} and {other} turn together, one left, one right.", {
    ring,
    other: name(g, o),
  });
};
/** After a turn that opened a place, and nothing came off: what still holds the ring there. "" if there is nothing to say. */
export const notYet = (g: Tangle, i: number, by: number[]) => {
  const l = [...new Set(by)].map((o) => name(g, o));
  return t(
    l.length > 1
      ? "Open here, but {list} still hold {ring}. All of it has to be open at once."
      : "Open here, but {list} still holds {ring}. All of it has to be open at once.",
    { list: list(l), ring: name(g, i) },
  );
};
export const holding = (g: Tangle, s: number[], i: number, marks: Mark[]) => {
  if (s[i] === GONE) return "";
  const shut = marks.filter((m) => !m.open),
    by = [...new Set(shut.map((m) => m.c.top))].map((o) => name(g, o)),
    open = marks.length - shut.length,
    held = t(shut.length > 1 ? "{ring} is held in {n} places, by {list}." : "{ring} is held in {n} place, by {list}.", {
      ring: first(g, i),
      n: number(shut.length),
      list: list(by),
    });
  return open ? `${held} ${t(open > 1 ? "{n} are open." : "{n} is open.", { n: big(open) })}` : held;
};
export const fallen = (g: Tangle, l: number[], s: number[], loose: boolean) => {
  const left = s.filter((a) => a !== GONE).length,
    who = list(l.map((i, n) => (n ? name(g, i) : first(g, i))));
  return [
    t(l.length > 1 ? "{list} are free!" : "{list} is free!", { list: who }),
    loose ? t("The ribbon falls.") : "",
    left ? t("{n} to go.", { n: big(left) }) : "",
  ]
    .filter(Boolean)
    .join(" ");
};
