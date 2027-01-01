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
  {
    title: "Behind the big door",
    blurb: "Somebody has been down here and left lanterns. Each one fills your lamp, once.",
    ids: ["e1", "e2", "e3"],
  },
  {
    title: "What do you need?",
    blurb: "Not every mine wants a motor first. Look before you buy.",
    ids: ["f1", "f2", "f3"],
  },
  {
    title: "Strange ground",
    blurb: "A soft way, a big onion and a maze. Straight down is not the way.",
    ids: ["g1", "g2", "g3"],
  },
  {
    title: "The heart of the hill",
    blurb: "Islands, a castle, and then the deepest of them all. Something is ticking down there.",
    ids: ["h1", "h2", "h3"],
  },
  {
    title: "Powder",
    blurb: "Somebody has left barrels down here. Touch one, and get away. Quickly.",
    ids: ["i1", "i2", "i3"],
  },
  {
    title: "And bang",
    blurb: "A whole row of barrels, a short way home, and the room they all came from.",
    ids: ["j1", "j2", "j3"],
  },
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
  e1: {
    find: "helmet",
    before: "A lantern fills your lamp, but only once. Don't take it too early.",
    behind: "Behind the door: another hill. They forgot to mention that.",
    found: "A helmet with a lamp on it. Now you find it.",
  },
  e2: {
    find: "umbrella",
    before: "Old tunnels! They are quick, but they wind.",
    behind: "Behind the door: a sign. “You are the second.”",
    found: "An umbrella. Whoever dug here was ready for anything.",
  },
  e3: {
    find: "candle",
    before: "A tiny lamp, and six lanterns below. Which ones are for the gold, which for the way?",
    behind: "Behind the door: the switch. It was off.",
    found: "A candle. Nobody has ever dared to light it.",
  },
  f1: {
    find: "cage",
    before: "Nothing breaks the bars. But a wide blade reaches over them.",
    behind: "Behind the door: the man with the key. He is asleep.",
    found: "A bird cage. The bird had a wide blade, it seems.",
  },
  f2: {
    find: "bell",
    before: "There is a lake under the hall. What you sell up here can't be your way over it.",
    behind: "Behind the door: chairs for four hundred guests. You are early.",
    found: "A bell. It has rung for dinner once. In 1804.",
  },
  f3: {
    find: "thimble",
    before: "A bigger bed? Not at this price. So bring only the best.",
    behind: "Behind the door: a shop for beds. Everything must go.",
    found: "A thimble. It holds about as much as your digger.",
  },
  g1: {
    find: "snail",
    before: "Soil winds down through the hard ground. A better motor is dear today.",
    behind: "Behind the door: a snail. It has been here since Tuesday.",
    found: "A snail made of stone. It was on its way down, too.",
  },
  g2: {
    find: "onion",
    before: "Skin after skin, and every skin hides something better.",
    behind: "Behind the door: soup. Guess which one.",
    found: "A golden onion. You cry a little. Of joy.",
  },
  g3: {
    find: "wool",
    before: "A maze of grey stone. One way goes down, another one to the best of it.",
    behind: "Behind the door: somebody who asks you for the way out.",
    found: "A ball of wool. That would have helped.",
  },
  h1: {
    find: "duck",
    before: "What lies on an island pays for the way to the next one.",
    behind: "Behind the door: a towel. How kind.",
    found: "A rubber duck. It has seen everything down here.",
  },
  h2: {
    find: "shield",
    before: "A castle with a moat. Somewhere there must be a gate.",
    behind: "Behind the door: a king who has waited for a digger.",
    found: "A shield. There is a dent in it, as wide as your blade.",
  },
  h3: {
    find: "heart",
    before: "The heart of the hill. If you stop the motor, you hear it tick.",
    behind: "Behind the door: your own yard. The digger looks at itself for a long time.",
    found: "The heart of the hill. It is a clockwork, and it is warm. You wind it up again.",
  },
  i1: {
    find: "matches",
    before: "Grey stone from wall to wall. But there is a powder barrel. Touch it, and then away from it!",
    behind: "Behind the door: a sign. “No smoking.”",
    found: "A box of matches. One is missing.",
  },
  i2: {
    find: "earmuffs",
    before: "Gems all around the barrel. What lies too near goes up with it.",
    behind: "Behind the door: a jeweller. He is not amused.",
    found: "Ear muffs. Now you find them.",
  },
  i3: {
    find: "piggy",
    before: "The third motor costs a fortune today. But powder breaks blue rock, too.",
    behind: "Behind the door: a shop for motors. Closed on Saturdays.",
    found: "A piggy bank. It has been saving for the third motor since 1902.",
  },
  j1: {
    find: "domino",
    before: "Nine barrels in a row. Whoever wakes one wakes them all.",
    behind: "Behind the door: nine empty shelves.",
    found: "A domino. The others fell long ago.",
  },
  j2: {
    find: "map",
    before: "It goes round and round. From below, the barrels could make the way home short.",
    behind: "Behind the door: stairs. They go up to your yard.",
    found: "A map. “You are here”, it says. You were.",
  },
  j3: {
    find: "rocket",
    before: "This is where all the powder comes from. Lanterns don't mind it. You should.",
    behind:
      "Behind the door: the night sky, and everybody you have ever dug for. They look up and wait for the rocket.",
    found: "A rocket. You know what it is for.",
  },
};
export const THE_END =
  "Twelve doors, twelve shafts, and the hill is as full of holes as a cheese. The digger has earned an oil bath.";
export const THE_VERY_END =
  "Twenty-four doors. The hill is empty, the shelf is full, and somewhere below something is ticking, very pleased.";
export const THE_BANG = "Thirty doors, and a bang that they still talk about. The digger asks for a quiet week.";
