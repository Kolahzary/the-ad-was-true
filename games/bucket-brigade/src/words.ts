// Who helps with what, and why an evening was lost. No page in here.
import { t } from "../../../shared/texts.ts";
import { staff, type Barrel, type Fire, type Level, type Place, type Who } from "./rules.ts";
/** Who comes out of a barrel: what is said then, and what stands in the rules. */
export const HELPS: Record<Exclude<Who, "pump">, { out: string; rule: string }> = {
  smith: { out: "The smith: twice as much water!", rule: "<b>The smith:</b> twice as much water." },
  elephant: {
    out: "The elephant: a wave over the whole street, every 5 seconds!",
    rule: "<b>The elephant:</b> a wave over the whole street, every 5 seconds.",
  },
  snow: {
    out: "The penguin: nothing moves for 8 seconds, once!",
    rule: "<b>The penguin:</b> nothing moves for 8 seconds, once.",
  },
  cloud: {
    out: "The cloud: rain on all that the water can reach, once!",
    rule: "<b>The cloud:</b> rain on all that the water can reach, once.",
  },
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
/** Small numbers are words in English. Other languages get figures, because there a word would need an ending, or a big letter. */
export const number = (n: number) =>
  (typeof between === "undefined" || (between.language ?? "en") === "en" ? NUMBER[n] : undefined) ?? `${n}`;
/** The same at the beginning of a sentence. */
export const big = (n: number) => number(n).replace(/^[a-z]/, (c) => c.toUpperCase());
export const rule = (b: Barrel) =>
  b.who !== "pump"
    ? t(HELPS[b.who].rule)
    : b.times === 3
      ? t("<b>The pump:</b> {n} of you stay at the handles, and the others have three times the water.", {
          n: number(b.need),
        })
      : t("<b>The pump:</b> {n} of you stay at the handles, and the others have twice the water.", {
          n: number(b.need),
        });
/** Seconds in a place among the last n. */
export const spent = (f: Pick<Fire, "been">, where: Place, n: number) =>
  f.been.slice(-n).filter((p) => p === where).length;
const drops = (f: Fire, b: Barrel) => Math.ceil(b.need - f.fill);
/** A barrel that so few can't fill in half a minute may well sleep on. */
const tooDeep = (f: Fire, b: Barrel) => b.who !== "pump" && b.need > f.most * 3 * f.power * 15;
/** Why it was lost: what really happened, from the last seconds and from the whole evening. */
export const whyLost = (f: Fire, l: Level): string =>
  `${f.why === "big" ? t("The stove got to the house with {n} left.", { n: f.left }) : t("Ten flames got through, and the roof is on fire.")} ${reason(f, l)}`;
const reason = (f: Fire, l: Level): string => {
  const last = 15,
    all = Math.min(last, f.been.length),
    barrel = spent(f, "barrel", last),
    belt = spent(f, "buckets", last),
    atAll = spent(f, "buckets", 999),
    b = l.barrels?.[f.barrel];
  if (barrel >= 5 && barrel >= belt) {
    if (b?.who === "pump" && !staff(f, b))
      return t("You waited at the pump, but it wants {need}, and one has to be left for a hose. You were {n}.", {
        need: number(b.need),
        n: number(f.squad),
      });
    const v = { n: barrel, all };
    /* that side of the street isn't always a barrel */
    if (l.side) return t("For {n} of the last {all} seconds you were in the alley, and nobody was on the street.", v);
    if (!b) {
      /* since when nothing has been there, and whether somebody stood there longer after that than before */
      const empty = Math.max(0, ...Object.values(f.helpers)),
        idle = f.been.filter((p, i) => p === "barrel" && i >= f.been.length - last && i + 1 > empty).length;
      if (idle >= 5 && idle * 2 >= barrel)
        return t("Left of the street there was nothing to do: you stood there for {n} of the last {all} seconds.", {
          n: idle,
          all,
        });
    }
    const gone = b ?? l.barrels!.at(-1)!;
    if (gone.who === "pump") return t("The pump could wait: you were there for {n} of the last {all} seconds.", v);
    return b
      ? t(
          "The barrel could wait: you were there for {n} of the last {all} seconds, and {drops} drops were still missing.",
          { ...v, drops: drops(f, b) },
        )
      : t("The barrel could wait: you were there for {n} of the last {all} seconds.", v);
  }
  /* some evenings have no buckets at all */
  if (belt >= 5 && !l.buckets)
    return t("Right of the street there was nothing to do: you stood there for {n} of the last {all} seconds.", {
      n: belt,
      all,
    });
  if (belt >= 5)
    return t(
      "Enough is enough: for {n} of the last {all} seconds you were at the buckets, and nobody was on the street.",
      { n: belt, all },
    );
  if (f.alley >= 4)
    return l.side!.pace > l.pace
      ? t("{n} of them came down the alley. It is quick, so look in there often.", { n: f.alley })
      : t("{n} of them came down the alley. It is slow, but somebody has to look in there.", { n: f.alley });
  if (f.helpers.snow !== undefined && f.t - f.helpers.snow - 8 > 9 / l.pace && f.why === "big" && !l.early)
    return t("The penguin had been out for a while by then. Eight cold seconds help most right in front of a stove.");
  /* a cloud that rained on nearly nothing, or never */
  const poor = f.rained.findIndex((q) => q < 40);
  if (poor >= 0) {
    const n = f.rained[poor];
    return l.barrels!.filter((q) => q.who === "cloud").length < 2
      ? t(
          "The cloud rained on only {n} flames. Wait with the last drops until the street is full up to the white line.",
          { n },
        )
      : poor
        ? t(
            "The second cloud rained on only {n} flames. Wait with the last drops until the street is full up to the white line.",
            { n },
          )
        : t(
            "The first cloud rained on only {n} flames. Wait with the last drops until the street is full up to the white line.",
            { n },
          );
  }
  if (b?.who === "cloud")
    return l.barrels!.length < 2
      ? t(
          "The cloud still slept. Fill its barrel nearly to the rim while the street is quiet, and wake it when the blue ones are close.",
        )
      : f.barrel
        ? t(
            "The second cloud still slept. Fill its barrel nearly to the rim while the street is quiet, and wake it when the blue ones are close.",
          )
        : t(
            "The first cloud still slept. Fill its barrel nearly to the rim while the street is quiet, and wake it when the blue ones are close.",
          );
  /* the pump took more than it gave */
  if (f.paid) {
    const pump = l.barrels!.find((q) => q.who === "pump")!,
      [before, after] = f.paid,
      times = pump.times ?? 2;
    const v = { before: number(before), need: number(pump.need), after: number(after) };
    if (pump.never)
      return after === 1
        ? t(
            "The pump took {need} of you. You were {before}, and {after} with twice the water is less than that. You can't be many enough for this pump, so leave it alone.",
            v,
          )
        : t(
            "The pump took {need} of you. You were {before}, and {after} with twice the water are less than that. You can't be many enough for this pump, so leave it alone.",
            v,
          );
    if (after * times <= before) {
      return times === 3
        ? after === 1
          ? t(
              "The pump came too early: you were {before}, {need} stayed there, and {after} with three times the water is no more than before.",
              v,
            )
          : t(
              "The pump came too early: you were {before}, {need} stayed there, and {after} with three times the water are no more than before.",
              v,
            )
        : after === 1
          ? t(
              "The pump came too early: you were {before}, {need} stayed there, and {after} with twice the water is no more than before.",
              v,
            )
          : t(
              "The pump came too early: you were {before}, {need} stayed there, and {after} with twice the water are no more than before.",
              v,
            );
    }
    if (after < 8 && l.buckets)
      return t("Only {n} of you went on from the pump. Go there a few buckets later.", { n: number(after) });
  }
  /* the golden bucket doubles as many as there are */
  if (f.gold && !f.gold[1])
    return t("The golden bucket came by without you. You were {n}, and it would have made you {twice}.", {
      n: number(f.gold[0]),
      twice: number(f.gold[0] * 2),
    });
  if (f.gold && f.gold[0] < (l.gold ?? 0))
    return t(
      "You were only {n} at the golden bucket, so it brought only {n} more. Be {gold} or more before it comes.",
      { n: number(f.gold[0]), gold: number(l.gold!) },
    );
  /* somebody who would have helped, and wasn't out of reach */
  const asleep = !l.gold && b && b.who !== "pump" && !tooDeep(f, b) ? b : undefined,
    n = f.squad;
  if (l.buckets && atAll < 5) {
    const s = number(atAll);
    if (n === 1)
      return !atAll
        ? t("You were on the street, but one villager can't hold it, and you were never at the buckets.")
        : atAll === 1
          ? t(
              "You were on the street, but one villager can't hold it, and you were at the buckets for only one second.",
            )
          : t(
              "You were on the street, but one villager can't hold it, and you were at the buckets for only {s} seconds.",
              { s },
            );
    return !atAll
      ? t("You were on the street, but {n} villagers can't hold it, and you were never at the buckets.", { n })
      : atAll === 1
        ? t(
            "You were on the street, but {n} villagers can't hold it, and you were at the buckets for only one second.",
            { n },
          )
        : t(
            "You were on the street, but {n} villagers can't hold it, and you were at the buckets for only {s} seconds.",
            { n, s },
          );
  }
  /* the penguin is out of this, and the cloud had its turn above */
  if (asleep?.who === "smith" && !f.barrel)
    return n === 1
      ? t(
          "You were one villager on the street, and the smith still slept in the barrel. The sooner she is out, the longer she helps.",
        )
      : t(
          "You were {n} villagers on the street, and the smith still slept in the barrel. The sooner she is out, the longer she helps.",
          { n },
        );
  if (asleep?.who === "elephant" && !f.barrel)
    return n === 1
      ? t(
          "You were one villager on the street, and the elephant still slept in the barrel. The sooner it is out, the longer it helps.",
        )
      : t(
          "You were {n} villagers on the street, and the elephant still slept in the barrel. The sooner it is out, the longer it helps.",
          { n },
        );
  if (b?.who === "pump" && n > b.need * 2.5)
    return t("You were {n}, and nobody was at the pump. {need} at the handles would have been worth it.", {
      n: number(n),
      need: big(b.need),
    });
  const stove = f.bigs.find((w) => w.z <= 0);
  if (stove && stove.max - stove.hp > stove.max * 0.15)
    return t("It takes {all} drops and got only {n}. You need more hands or a helper before it is close.", {
      all: stove.max,
      n: stove.max - f.left,
    });
  if (stove) return t("Water that hits the flames in front of it never reaches the stove.");
  if (l.buckets && spent(f, "buckets", 20) < 2 && l.buckets.slice(f.taken - 40, f.taken).match(/[123]/))
    return t(
      "You were at the buckets in the beginning and then never again. As soon as the street in front of you is empty, there is time for a few more.",
    );
  return t("The street is wide: always go where they are nearest.");
};
