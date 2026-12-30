// What the places are called, and what you think afterwards.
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
const hours = (n: number) => (n === 1 ? "1 hour" : `${n} hours`);
const list = (l: string[]) => (l.length > 1 ? `${l.slice(0, -1).join(", ")} and ${l[l.length - 1]}` : l[0]);
const coins = (n: number) => (n === 1 ? "1 coin" : `${n} coins`);
/** What it gives and what it costs, in one line. */
export const about = (d: Deal): string => {
  const get: string[] = [],
    p = PLACES[d.id];
  if (d.coins) get.push(coins(d.coins));
  if (d.up) get.push(d.up === 1 ? "1 level" : `${d.up} levels`);
  if (d.heart && d.give) get.push(THINGS[d.give].replace("the ", "a "));
  if (d.friend) get.push("a friend");
  if (d.heart) get.push("a heart");
  return `${p.todo}${d.pay ? ` for ${coins(d.pay)}` : ""}${get.length ? `: ${list(get)}` : ""}.${d.dirty ? " Dirty work." : ""}`;
};
/** How long it takes from here. */
export const journey = (d: Deal, r: Trip): string => {
  const l: string[] = [];
  if (r.walk) l.push(`${hours(r.walk)} of walking`);
  if (r.wait) l.push(`${r.wait} of waiting`);
  if (d.t) l.push(`${d.t} there`);
  return l.length ? `${list(l)}.`.replace(/^./, (c) => c.toUpperCase()) : "No time at all.";
};
/** Going to bed, here and now. */
export const bed = (w: Town, s: State): string => {
  const left = w.dusk - s.t;
  return `${left ? `There ${left === 1 ? "is an hour" : `are ${hours(left)}`} of sun left.` : "The sun is down."} You wake up here, with all you have.`;
};
/** Why not. */
export const wont = (w: Town, i: number, no: No): string => {
  const d = w.deals[i]!;
  switch (no) {
    case "done":
      return w.nights && (d.dress || d.friend || d.heart)
        ? "That is done. Once was enough."
        : "You have been there today.";
    case "gone":
      return i === 8 ? "Victor is sitting in the chair." : "Victor was here first.";
    case "late":
      return "The sun would be down before you are done.";
    case "shut":
      return `They shut at ${d.till}. You would be too late.`;
    case "level":
      return i === 8 ? `Only somebody of level ${d.lv} gets in here.` : `They only talk to level ${d.lv} and up.`;
    case "coins":
      return `That costs ${coins(d.pay!)}.`;
    case "thing":
      return `You need ${THINGS[d.take!]} for that.`;
    case "hands":
      return d.hands ? "That needs both hands, and yours are full." : "Your hands are full.";
    case "two":
      return "One person alone can't lift that.";
    case "wear":
      return d.wear === "coat" ? "Not without a good coat." : "Not without shoes.";
    case "dirty":
      return "Not in a dirty coat.";
    case "have":
      return "You have nothing to wash.";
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
      "Victor is the boss",
      "He got to the big house before you. The less you leave for him on the way, the sooner he is up there.",
    ];
  let at = w.start,
    steps = 0;
  for (const i of went) if (i !== SLEEP) ((steps += walk(w, at, i)), (at = i));
  const on = `You walked for ${steps} of the ${(w.dusk - w.dawn) * (1 + (w.nights ?? 0))} hours.`;
  if (s.level >= need) {
    if (top.wear && s.coat !== "clean")
      return [
        "Not like that",
        s.coat
          ? "You were high enough, but nobody opens the door for a dirty coat."
          : "You were high enough, but the big house wants a good coat too.",
      ];
    const short = s.t + walk(w, s.at, TOP) - w.dusk;
    return [
      "The sun is down",
      `You were level ${s.level}, and that was enough. Only ${short > 0 ? `${short === 1 ? "an hour was" : `${short} hours were`} missing` : "the door was shut"}. ${on} What lies on the way?`,
    ];
  }
  /* the best thing that was still there, and what was in the way */
  const left = w.deals
      .map((d, i) => ({ d: d!, i }))
      .filter(({ d, i }) => d?.up && i !== TOP && !(s.done & (1 << i)))
      .sort((a, b) => b.d.up! - a.d.up!)[0],
    early = w.dusk - s.t > 2,
    title = early ? "Nothing left to do" : "The sun is down",
    pocket = s.coins > 2 ? `And ${s.coins} coins are still in your pocket.` : on,
    say = (why: string, then = pocket): [string, string] => [
      title,
      `You are level ${s.level}, and the big house wants ${need}. ${why} ${then}`.trim(),
    ];
  if (!left) return say(on, "");
  const { d, i } = left,
    the = PLACES[d.id].name.replace(/^The /, "the "),
    no = trip(w, s, i).no;
  switch (no) {
    case "gone":
      return say(`Victor was quicker at ${the}.`);
    case "dirty":
      return say(`They didn't want a dirty coat at ${the}.`, on);
    case "shut":
      return say(`You were too late for ${the}.`);
    case "coins":
      return say(`${PLACES[d.id].name} costs ${coins(d.pay!)}, and you have ${s.coins || "none"}.`, on);
    case "wear": {
      const k = w.deals.findIndex((x) => x?.dress === d.wear),
        shop = w.deals[k]!,
        coat = d.wear === "coat",
        wants = `For ${the} you need ${coat ? "a coat" : "shoes"}.`;
      if (s.coins < (shop.pay ?? 0))
        return say(`${wants} That costs ${coins(shop.pay!)}, and you have ${s.coins || "none"}.`, on);
      if (trip(w, s, k).no === "shut")
        return say(`${wants} You had the coins, but the tailor shuts at ${shop.till}.`, on);
      return say(`${wants} You had the coins, but no time left to buy ${coat ? "it" : "them"}.`, on);
    }
    case "thing":
      return say(`For ${the} you were missing ${THINGS[d.take!]}.`);
    default:
      return say(on, s.coins > 2 ? pocket : "What lies on the way?");
  }
};
