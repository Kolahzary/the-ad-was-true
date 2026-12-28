// What is told about the mines, what is behind their doors, and what is found.
import type { FindKind } from "./draw.ts";
export const CHAPTERS: { title: string; blurb: string; ids: string[] }[] = [
  {
    title: "Down we go",
    blurb: "Dig, fill the bed, bring it to the crusher, buy something better. The door is at the bottom.",
    ids: ["a1", "a2", "a3"],
  },
  {
    title: "It isn't that simple",
    blurb: "Grey stone never breaks. Gravel runs after you. And blue rock wants the third motor.",
    ids: ["b1", "b2", "b3"],
  },
  {
    title: "Water and light",
    blurb: "Drive into the water with a full bed, and what you have dug up becomes a way.",
    ids: ["c1", "c2", "c3"],
  },
  { title: "The old works", blurb: "Everything at once, and deeper than ever.", ids: ["d1", "d2", "d3"] },
];
export const TOLD: Record<string, { find: FindKind; before: string; behind: string; found: string }> = {
  a1: {
    find: "shell",
    before: "Hold and drag anywhere: the digger drives that way.",
    behind: "Behind the door: a broom, a bucket and a note. “Back in five minutes.”",
    found: "A stone shell. If you listen closely, you hear the digger.",
  },
  a2: {
    find: "bone",
    before: "Purple clay breaks only with the second motor.",
    behind: "Behind the door: a cellar full of jam. From 1911. Still good.",
    found: "A bone. The dog upstairs is very interested.",
  },
  a3: {
    find: "crown",
    before: "Copper on the left, gold on the right. The gold is deeper.",
    behind: "Behind the door: two doors. Left or right?",
    found: "A small crown. For a small king, or a proud hen.",
  },
  b1: {
    find: "boot",
    before: "Nothing breaks the dark grey stone. Look for the gaps.",
    behind: "Behind the door: a kitchen. The kettle is still warm.",
    found: "A left boot. The right one must be even deeper.",
  },
  b2: {
    find: "clock",
    before: "The light gravel slides. Don't let it close the way home.",
    behind: "Behind the door: somebody who asks you to please close the door.",
    found: "A pocket watch. It is right twice a day, down here too.",
  },
  b3: {
    find: "egg",
    before: "Blue rock wants the third motor. Can you pay for it?",
    behind: "Behind the door: a lift. It has been here all the time.",
    found: "A green egg, as big as your head. It has just moved.",
  },
  c1: {
    find: "key",
    before: "Water! Drive in with a full bed, and the load makes a way.",
    behind: "Behind the door: a rowing boat. Now they tell you.",
    found: "A golden key. It fits no door in this mine. You have tried.",
  },
  c2: {
    find: "trumpet",
    before: "The lamp is small today. Short trips, and home in time.",
    behind: "Behind the door: four thousand candles. All new.",
    found: "A trumpet. Whoever played it down here had good reasons.",
  },
  c3: {
    find: "tooth",
    before: "Something glitters on the island. How much is it worth to you?",
    behind: "Behind the door: a beach. With a deckchair. For you.",
    found: "A tooth. Longer than your arm. The rest is somewhere, too.",
  },
  d1: {
    find: "teapot",
    before: "They left when the water came. In a hurry, it seems.",
    behind: "Behind the door: eleven helmets on eleven hooks. One hook is free.",
    found: "A teapot, without a scratch. There is still tea in it.",
  },
  d2: {
    find: "star",
    before: "The straight way down is full of gravel. The good things are beside it.",
    behind: "Behind the door: the sky. You have come out on the other side of the hill.",
    found: "A fallen star. It is warm, and a bit offended.",
  },
  d3: {
    find: "robot",
    before: "The deepest one. Nobody has ever seen the big door.",
    behind: "Behind the door: the machine that made the hill. It says “Finally!” and makes tea.",
    found: "A tin robot. It says your name. How does it know your name?",
  },
};
export const THE_END =
  "Twelve doors, twelve shafts, and the hill is as full of holes as a cheese. The digger has earned an oil bath.";
