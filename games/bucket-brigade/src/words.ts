// Who helps with what, and why an evening was lost. No page in here.
import { staff, type Barrel, type Fire, type Level, type Place, type Who } from "./rules.ts";
export const NAME: Record<Who, string> = {
  smith: "The smith",
  elephant: "The elephant",
  snow: "The penguin",
  cloud: "The cloud",
  pump: "The pump",
};
const DOES: Record<Exclude<Who, "pump">, string> = {
  smith: "twice as much water",
  elephant: "a wave over the whole street, every 5 seconds",
  snow: "nothing moves for 8 seconds, once",
  cloud: "rain on all that the water can reach, once",
};
const NUMBER = [
  "none",
  "one",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
  "ten",
  "eleven",
  "twelve",
];
export const number = (n: number) => NUMBER[n] ?? `${n}`;
export const does = (b: Barrel) =>
  b.who === "pump"
    ? `${number(b.need)} of you stay at the handles, and the others have ${b.times === 3 ? "three times" : "twice"} the water`
    : DOES[b.who];
/** Seconds in a place among the last n. */
export const spent = (f: Pick<Fire, "been">, where: Place, n: number) =>
  f.been.slice(-n).filter((p) => p === where).length;
const hands = (n: number) => (n === 1 ? "one villager" : `${n} villagers`);
const drops = (f: Fire, b: Barrel) => Math.ceil(b.need - f.fill);
/** A barrel that so few can't fill in half a minute may well sleep on. */
const tooDeep = (f: Fire, b: Barrel) => b.who !== "pump" && b.need > f.most * 3 * f.power * 15;
/** Why it was lost: what really happened, from the last seconds and from the whole evening. */
export const whyLost = (f: Fire, l: Level): string => {
  const last = 15,
    n = Math.min(last, f.been.length),
    barrel = spent(f, "barrel", last),
    belt = spent(f, "buckets", last),
    atAll = spent(f, "buckets", 999),
    b = l.barrels?.[f.barrel],
    what =
      f.why === "big"
        ? `The stove got to the house with ${f.left} left. `
        : "Ten flames got through, and the roof is on fire. ";
  if (barrel >= 5 && barrel >= belt) {
    if (b?.who === "pump" && !staff(f, b))
      return `${what}You waited at the pump, but it wants ${number(b.need)}, and one has to be left for a hose. You were ${number(f.squad)}.`;
    return `${what}The barrel could wait: you were there for ${barrel} of the last ${n} seconds${b && b.who !== "pump" ? `, and ${drops(f, b)} drops were still missing` : ""}.`;
  }
  if (belt >= 5)
    return `${what}Enough is enough: for ${belt} of the last ${n} seconds you were at the buckets, and nobody was on the street.`;
  if (f.alley >= 4)
    return `${what}${f.alley} of them came down the alley. ${l.side!.pace > l.pace ? "It is quick, so look in there often." : "It is slow, but somebody has to look in there."}`;
  if (f.helpers.snow !== undefined && f.t - f.helpers.snow - 8 > 9 / l.pace && f.why === "big" && !l.early)
    return `${what}The penguin had been out for a while by then. Eight cold seconds help most right in front of a stove.`;
  /* a cloud that rained on nearly nothing, or never */
  const poor = f.rained.findIndex((q) => q < 40);
  if (poor >= 0)
    return `${what}${l.barrels!.filter((q) => q.who === "cloud").length > 1 ? `The ${poor ? "second" : "first"} cloud` : "The cloud"} rained on only ${f.rained[poor]} flames. Wait with the last drops until the street is full up to the white line.`;
  if (b?.who === "cloud")
    return `${what}${l.barrels!.length > 1 ? `The ${f.barrel ? "second" : "first"} cloud` : "The cloud"} still slept. Fill its barrel nearly to the rim while the street is quiet, and wake it when the blue ones are close.`;
  /* the pump took more than it gave */
  if (f.paid) {
    const pump = l.barrels!.find((q) => q.who === "pump")!,
      [before, after] = f.paid,
      times = pump.times ?? 2;
    if (pump.never)
      return `${what}The pump took ${number(pump.need)} of you. You were ${number(before)}, and ${number(after)} with twice the water ${after === 1 ? "is" : "are"} less than that. You can't be many enough for this pump, so leave it alone.`;
    if (after * times <= before)
      return `${what}The pump came too early: you were ${number(before)}, ${number(pump.need)} stayed there, and ${number(after)} with ${times === 3 ? "three times" : "twice"} the water ${after === 1 ? "is" : "are"} no more than before.`;
    if (after < 8 && l.buckets)
      return `${what}Only ${number(after)} of you went on from the pump. Go there a few buckets later.`;
  }
  /* the golden bucket doubles as many as there are */
  if (f.gold && !f.gold[1])
    return `${what}The golden bucket came by without you. You were ${number(f.gold[0])}, and it would have made you ${number(f.gold[0] * 2)}.`;
  if (f.gold && f.gold[0] < (l.gold ?? 0))
    return `${what}You were only ${number(f.gold[0])} at the golden bucket, so it brought only ${number(f.gold[0])} more. Be ${number(l.gold!)} or more before it comes.`;
  /* somebody who would have helped, and wasn't out of reach */
  const asleep = !l.gold && b && b.who !== "pump" && !tooDeep(f, b) ? b : undefined;
  if (l.buckets && atAll < 5)
    return `${what}You were on the street, but ${hands(f.squad)} can't hold it, and you were ${atAll ? `at the buckets for only ${atAll === 1 ? "one second" : `${number(atAll)} seconds`}` : "never at the buckets"}.`;
  if (asleep && !f.barrel && asleep.who !== "snow")
    return `${what}You were ${hands(f.squad)} on the street, and ${NAME[asleep.who].toLowerCase()} still slept in the barrel. The sooner ${asleep.who === "smith" ? "she" : "it"} is out, the longer ${asleep.who === "smith" ? "she" : "it"} helps.`;
  if (b?.who === "pump" && f.squad > b.need * 2.5)
    return `${what}You were ${number(f.squad)}, and nobody was at the pump. ${number(b.need).replace(/^./, (c) => c.toUpperCase())} at the handles would have been worth it.`;
  const big = f.bigs.find((w) => w.z <= 0);
  if (big && big.max - big.hp > big.max * 0.15)
    return `${what}It takes ${big.max} drops and got only ${big.max - f.left}. You need more hands or a helper before it is close.`;
  if (big) return `${what}Water that hits the flames in front of it never reaches the stove.`;
  if (l.buckets && spent(f, "buckets", 20) < 2 && l.buckets.slice(f.taken - 40, f.taken).match(/[123]/))
    return `${what}You were at the buckets in the beginning and then never again. As soon as the street in front of you is empty, there is time for a few more.`;
  return `${what}The street is wide: always go where they are nearest.`;
};
