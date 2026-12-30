// Who helps with what, and why an evening was lost. No page in here.
import type { Fire, Level, Place, Who } from "./rules.ts";
export const NAME: Record<Who, string> = {
  smith: "The smith",
  elephant: "The elephant",
  snow: "The penguin",
  cloud: "The cloud",
};
export const DOES: Record<Who, string> = {
  smith: "twice as much water",
  elephant: "a wave over the whole street, every 5 seconds",
  snow: "nothing moves for 8 seconds, once",
  cloud: "rain on all that the water can reach, once",
};
/** Seconds in a place among the last n. */
export const spent = (f: Pick<Fire, "been">, where: Place, n: number) =>
  f.been.slice(-n).filter((p) => p === where).length;
const hands = (n: number) => (n === 1 ? "one villager" : `${n} villagers`);
/** Why it was lost: what really happened, from the last seconds and from what was left. */
export const whyLost = (f: Fire, l: Level): string => {
  const last = 15,
    n = Math.min(last, f.been.length),
    barrel = spent(f, "barrel", last),
    belt = spent(f, "buckets", last),
    b = l.barrels?.[f.barrel],
    what =
      f.why === "big"
        ? `The stove got to the house with ${f.left} left. `
        : "Ten flames got through, and the roof is on fire. ";
  if (barrel >= 5 && barrel >= belt)
    return `${what}The barrel could wait: you were there for ${barrel} of the last ${n} seconds${b ? `, and ${Math.ceil(b.need - f.fill)} drops were still missing` : ""}.`;
  if (belt >= 5)
    return `${what}Enough is enough: for ${belt} of the last ${n} seconds you were at the buckets, and nobody was on the street.`;
  if (f.alley >= 4)
    return `${what}${f.alley} of them came down the alley. It is slow, but somebody has to look in there.`;
  const late = f.helpers.snow !== undefined && f.t - f.helpers.snow > 12 && f.why === "big";
  if (late)
    return `${what}The penguin had been out for a while by then. Eight cold seconds help most right in front of a stove.`;
  if (l.buckets && f.most < Math.max(10, l.squad * 2.5))
    return `${what}You were on the street, but ${hands(f.squad)} can't hold it. More buckets, earlier on.`;
  if (b?.who === "smith" && !f.barrel) return `${what}You were on the street, but the smith still slept in her barrel.`;
  if (f.why === "big") return `${what}Water that hits the flames in front of it never reaches the stove.`;
  return `${what}The street is wide: always go where they are nearest.`;
};
