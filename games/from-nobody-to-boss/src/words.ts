// What the places are called, and what you think afterwards.
import { t } from "../../../shared/texts.ts";
import { SLEEP, TOP, trip, walk, type Deal, type No, type State, type Thing, type Town, type Trip } from "./rules.ts";
export const PLACES: Record<string, { name: string; todo: string; told: string }> = {
  crates: {
    name: "The market",
    todo: "Carry crates",
    told: "Forty crates of apples. Your arms are a little longer now.",
  },
  dishes: { name: "The inn", todo: "Wash the dishes", told: "Clean plates, wrinkled fingers." },
  school: { name: "The school", todo: "Take a class", told: "You can count to a million now. You might need to." },
  library: { name: "The library", todo: "Read a whole book", told: "The librarian nods. She never nods." },
  cobbler: { name: "The shoemaker", todo: "Buy shoes", told: "New shoes! The old ones were mostly holes." },
  tailor: { name: "The tailor", todo: "Buy a good coat", told: "A coat with six pockets, and nothing in them. Yet." },
  dance: { name: "The dance", todo: "Dance", told: "Nobody watched your feet. Everybody watched your shoes." },
  lady: { name: "Old Mrs. Plum", todo: "Help her", told: "“What a kind person,” she tells everyone, twice." },
  bench: { name: "Grandad Otto", todo: "Listen to him", told: "It was a long story. He hadn't told it for years." },
  kitten: { name: "A cat in a tree", todo: "Climb up", told: "It scratched you, and then it purred." },
  post: {
    name: "The post office",
    todo: "Take the captain's letter",
    told: "“For the captain,” it says. “It is urgent. It was, in May.”",
  },
  sailor: { name: "The captain", todo: "Bring the letter", told: "He reads it, laughs, and blows his nose in it." },
  baker: { name: "The baker", todo: "Take a loaf", told: "It's warm. You must not eat it. It smells very good." },
  florist: { name: "The flower stall", todo: "Take a bunch", told: "Eleven tulips, and one for free." },
  singer: {
    name: "The singer",
    todo: "Swap the flowers for a drum",
    told: "“For ME?” She sings a very high thank you.",
  },
  magician: {
    name: "The magician",
    todo: "Swap the hat for a drum",
    told: "He looks into the hat. A rabbit looks out.",
  },
  band: {
    name: "The brass band",
    todo: "Play the drum",
    told: "You came in too early, and louder than anybody. They loved it.",
  },
  chimney: { name: "The tall chimney", todo: "Sweep it", told: "It's clean. All of it is on you now." },
  pigs: { name: "The pigs", todo: "Muck out", told: "The pigs are clean. That took one second to change." },
  bath: { name: "The bath house", todo: "Wash the coat", told: "The water was grey. You are not, any more." },
  dinner: { name: "The fine dinner", todo: "Sit down with them", told: "You took the right fork, by pure luck." },
  newspaper: {
    name: "The newspaper",
    todo: "Sell the papers",
    told: "You are on page seven yourself. It's a small town.",
  },
  chess: { name: "Chess in the park", todo: "Play a game", told: "You lost beautifully. People respect that." },
  cart: { name: "Mia's cart is stuck", todo: "Push it", told: "It moves! “Now I come with you,” says Mia." },
  piano: { name: "The piano", todo: "Carry it upstairs", told: "Two people, one piano, five floors. Never again." },
  top: { name: "The big house", todo: "Go in", told: "" },
};
/** On the second day. */
export const AGAIN: Record<string, string> = {
  crates: "Forty crates again. They are the same crates. You are not the same any more.",
  dishes: "The same plates. Somebody has eaten from them again.",
  school: "Today you learned what comes after a million.",
  library: "The second part. The gardener did it.",
  dance: "They have kept the dance floor free for you.",
  post: "Another letter. It says: “And one more thing.”",
  sailor: "He reads it, and he has something in his eye. Salt, he says.",
  baker: "Another loaf. You still must not eat it.",
  florist: "Eleven tulips, and one for free. Every day.",
  singer: "“AGAIN?” Two windows and a glass are broken now.",
  magician: "The rabbit looks out. It nods at you.",
  band: "Today you came in at the right place. They were a little sad about it.",
  chimney: "It was clean for one day. So were you.",
  pigs: "The pigs were glad to see you. That is the problem.",
  bath: "The same bath, with new water. Mostly.",
  dinner: "This time you knew the fork. Everybody else looked at you.",
  newspaper: "You are on page two today.",
  chess: "You lost in eleven moves. Yesterday it was nine.",
  piano: "Down again. They want it in the other room.",
};
export const THINGS: Record<Thing, string> = {
  letter: "the letter",
  bread: "the loaf",
  flowers: "the flowers",
  hat: "the hat",
  drum: "the drum",
};
const hours = (n: number) => t(n === 1 ? "{n} hour" : "{n} hours", { n });
const coins = (n: number) => t(n === 1 ? "{n} coin" : "{n} coins", { n });
/** In the middle of a sentence. */
const place = (d: Deal) => t(PLACES[d.id].name).replace(/^The /, "the ");
/** What it gives and what it costs, in one line. */
export const about = (d: Deal): string => {
  const get: string[] = [],
    what = t(PLACES[d.id].todo),
    price = d.pay ? coins(d.pay) : "";
  if (d.coins) get.push(coins(d.coins));
  if (d.up) get.push(t(d.up === 1 ? "{n} level" : "{n} levels", { n: d.up }));
  if (d.heart && d.give) get.push(t(THINGS[d.give]).replace(/^the /, "a "));
  if (d.friend) get.push(t("a friend"));
  if (d.heart) get.push(t("a heart"));
  /* nobody gives more than two things */
  const gain = get.length > 1 ? t("{a} and {b}", { a: get[0], b: get[1] }) : get[0],
    all = { what, price, gain };
  return (
    (price
      ? gain
        ? t("{what} for {price}: {gain}.", all)
        : t("{what} for {price}.", all)
      : gain
        ? t("{what}: {gain}.", all)
        : t("{what}.", all)) + (d.dirty ? ` ${t("Dirty work.")}` : "")
  );
};
/** How long it takes from here. */
export const journey = (d: Deal, r: Trip): string => {
  const { walk, wait } = r,
    all = { walk: hours(walk), wait, work: d.t };
  if (walk && wait && d.t) return t("{walk} of walking, {wait} of waiting and {work} there.", all);
  if (walk && wait) return t("{walk} of walking and {wait} of waiting.", all);
  if (walk && d.t) return t("{walk} of walking and {work} there.", all);
  if (walk) return t("{walk} of walking.", all);
  if (wait && d.t) return t("{wait} of waiting and {work} there.", all);
  if (wait) return t("{wait} of waiting.", all);
  return d.t ? t("{work} there.", all) : t("No time at all.");
};
/** Going to bed, here and now. */
export const bed = (w: Town, s: State): string => {
  const left = w.dusk - s.t;
  return `${
    left
      ? t(left === 1 ? "There is an hour of sun left." : "There are {n} hours of sun left.", { n: left })
      : t("The sun is down.")
  } ${t("You wake up here, with all you have.")}`;
};
/** Why not. */
export const wont = (w: Town, i: number, no: No): string => {
  const d = w.deals[i]!;
  switch (no) {
    case "done":
      return t(
        w.nights && (d.dress || d.friend || d.heart) ? "That is done. Once was enough." : "You have been there today.",
      );
    case "gone":
      return t(i === 8 ? "Victor is sitting in the chair." : "Victor was here first.");
    case "late":
      return t("The sun would be down before you are done.");
    case "shut":
      return t("They shut at {n}. You would be too late.", { n: d.till! });
    case "level":
      return t(i === 8 ? "Only somebody of level {n} gets in here." : "They only talk to level {n} and up.", {
        n: d.lv!,
      });
    case "coins":
      return t("That costs {price}.", { price: coins(d.pay!) });
    case "thing":
      return t("You need {thing} for that.", { thing: t(THINGS[d.take!]) });
    case "hands":
      return t(d.hands ? "That needs both hands, and yours are full." : "Your hands are full.");
    case "two":
      return t("One person alone can't lift that.");
    case "wear":
      return t(d.wear === "coat" ? "Not without a good coat." : "Not without shoes.");
    case "dirty":
      return t("Not in a dirty coat.");
    case "have":
      return t("You have nothing to wash.");
    default:
      return "";
  }
};
/** Why the day ended like this. */
export const lossOf = (w: Town, s: State, went: number[]): [string, string] => {
  const top = w.deals[TOP]!,
    need = top.lv ?? 0;
  /* he sits there, or he will before you can be up there */
  if (s.gone & (1 << TOP) || trip(w, s, TOP).no === "gone")
    return [
      t("Victor is the boss"),
      t("He got to the big house before you. The less you leave for him on the way, the sooner he is up there."),
    ];
  let at = w.start,
    steps = 0;
  for (const i of went) if (i !== SLEEP) ((steps += walk(w, at, i)), (at = i));
  const on = t("You walked for {n} of the {all} hours.", {
    n: steps,
    all: (w.dusk - w.dawn) * (1 + (w.nights ?? 0)),
  });
  if (s.level >= need) {
    if (top.wear && s.coat !== "clean")
      return [
        t("Not like that"),
        t(
          s.coat
            ? "You were high enough, but nobody opens the door for a dirty coat."
            : "You were high enough, but the big house wants a good coat too.",
        ),
      ];
    const short = s.t + walk(w, s.at, TOP) - w.dusk;
    return [
      t("The sun is down"),
      `${t(
        short > 1
          ? "You were level {level}, and that was enough. Only {n} hours were missing."
          : short === 1
            ? "You were level {level}, and that was enough. Only an hour was missing."
            : "You were level {level}, and that was enough. Only the door was shut.",
        { level: s.level, n: short },
      )} ${on} ${t("What lies on the way?")}`,
    ];
  }
  /* the best thing that was still there, and what was in the way */
  const left = w.deals
      .map((d, i) => ({ d: d!, i }))
      .filter(({ d, i }) => d?.up && i !== TOP && !(s.done & (1 << i)))
      .sort((a, b) => b.d.up! - a.d.up!)[0],
    early = w.dusk - s.t > 2,
    title = t(early ? "Nothing left to do" : "The sun is down"),
    pocket = s.coins > 2 ? t("And {n} coins are still in your pocket.", { n: s.coins }) : on,
    say = (why: string, then = pocket): [string, string] => [
      title,
      `${t("You are level {level}, and the big house wants {need}.", { level: s.level, need })} ${why} ${then}`.trim(),
    ];
  if (!left) return say(on, "");
  const { d, i } = left,
    there = { place: place(d) },
    /* what something costs, and what is in the pocket */
    dear = (d: Deal) => ({ price: coins(d.pay!), n: s.coins }),
    no = trip(w, s, i).no;
  switch (no) {
    case "gone":
      return say(t("Victor was quicker at {place}.", there));
    case "dirty":
      return say(t("They didn't want a dirty coat at {place}.", there), on);
    case "shut":
      return say(t("You were too late for {place}.", there));
    case "coins":
      return say(
        t(s.coins ? "{place} costs {price}, and you have {n}." : "{place} costs {price}, and you have none.", {
          ...dear(d),
          place: t(PLACES[d.id].name),
        }),
        on,
      );
    case "wear": {
      const k = w.deals.findIndex((x) => x?.dress === d.wear),
        shop = w.deals[k]!,
        coat = d.wear === "coat",
        wants = t(coat ? "For {place} you need a coat." : "For {place} you need shoes.", there),
        why = trip(w, s, k).no;
      if (why === "gone") return say(`${wants} ${t("Victor was quicker at {place}.", { place: place(shop) })}`, on);
      if (s.coins < (shop.pay ?? 0))
        return say(
          `${wants} ${t(s.coins ? "That costs {price}, and you have {n}." : "That costs {price}, and you have none.", dear(shop))}`,
          on,
        );
      if (why === "shut")
        return say(
          `${wants} ${t(coat ? "You had the coins, but the tailor shuts at {n}." : "You had the coins, but the shoemaker shuts at {n}.", { n: shop.till! })}`,
          on,
        );
      return say(
        `${wants} ${t(coat ? "You had the coins, but no time left to buy it." : "You had the coins, but no time left to buy them.")}`,
        on,
      );
    }
    case "thing":
      return say(t("For {place} you were missing {thing}.", { ...there, thing: t(THINGS[d.take!]) }));
    default:
      return say(on, s.coins > 2 ? pocket : t("What lies on the way?"));
  }
};
