// What people bring to the shop, chapter by chapter, and what grandmother left behind.
import { t } from "../../../shared/texts.ts";
import type { GlassPlan } from "./glass.ts";
import type { Paint } from "./paint.ts";
import type { Who } from "./people.ts";
import type { Shape } from "./shards.ts";
import type { Gadget } from "./tools.ts";
import type { WheelPlan } from "./wheels.ts";

export interface Dish {
  kind: "dish";
  shape: Shape;
  paint: Paint;
  /** How many pieces. */
  n: number;
  /** Whether the pieces come turned. */
  turns?: boolean;
  /** A second thing that broke with it. */
  too?: { shape: Shape; paint: Paint; n: number };
  /** One piece in the box is from something else. */
  spare?: { shape: Shape; paint: Paint };
}
export interface Glass extends GlassPlan {
  kind: "glass";
}
export interface Engine extends WheelPlan {
  kind: "engine";
  what: Gadget;
  /** What the second end is. */
  also?: Gadget;
}
export type Job = Dish | Glass | Engine;
export interface Thing {
  id: string;
  name: string;
  who: Who;
  before: string;
  after: string;
  seed: number;
  job: Job;
}
export interface Chapter {
  title: string;
  blurb: string;
  /** What happens in the evening when all six are mended. */
  end: string;
  things: Thing[];
}
/** The corners of a window with a round top. */
const arch = (w: number) => [0, w - 1];
const dish = (shape: Shape, paint: Paint, n: number, o: Partial<Dish> = {}): Dish => ({
  kind: "dish",
  shape,
  paint,
  n,
  ...o,
});
const glass = (w: number, h: number, panes: number, colours: number, mixed: number, o: Partial<Glass> = {}): Glass => ({
  kind: "glass",
  w,
  h,
  panes,
  colours,
  mixed,
  ...o,
});
/** A machine with arrows: so many wheels between the crank and the end, so many loose ones, so many pins that only look right. */
const riddle = (what: Gadget, chain: number, loose: number, traps: number, o: Partial<Engine> = {}): Engine => ({
  kind: "engine",
  what,
  w: 4.5,
  h: 4.9,
  chain,
  loose,
  empty: 0,
  traps,
  ...o,
});
/** Sun and sail, the boat, and the water: the light of every square. */
const BOAT = [
  [1, 1, 0, 2, 0],
  [1, 3, 2, 2, 0],
  [0, 2, 2, 2, 2],
  [4, 6, 6, 6, 4],
  [4, 5, 5, 4, 4],
].flat();
const engine = (what: Gadget, chain: number, loose: number, empty: number, o: Partial<Engine> = {}): Engine => ({
  kind: "engine",
  what,
  w: chain < 5 ? 4 : 4.5,
  h: chain < 5 ? 4.4 : 4.9,
  chain,
  loose,
  empty,
  ...o,
});
const CHAPTERS: Chapter[] = [
  {
    title: "The bell over the door",
    blurb: "Grandmother's shop is yours now. Under the cloth stands something large. A note says: not yet.",
    end: "On the back of the first plate you mended there is something in pencil, in grandmother's hand: “Whoever mends this may read on. Look after them. The cloth can wait.”",
    things: [
      {
        id: "a1",
        name: "The Sunday plate",
        who: "violet",
        seed: 3,
        before: "We eat from it every Sunday. Well, ate. The cat was quicker than the fish.",
        after: "You can see where it broke. Good. Now it has something to tell.",
        job: dish("plate", "sea", 4),
      },
      {
        id: "a2",
        name: "Pia's cup",
        who: "pia",
        seed: 9,
        before: "I didn't drop it. It jumped. It has strawberries, seven of them, I counted.",
        after: "Seven! You found them all! I'll hold it with two hands now. Mostly.",
        job: dish("cup", "berries", 5),
      },
      {
        id: "a3",
        name: "The kitchen window",
        who: "odile",
        seed: 11,
        before: "A little window above my oven. Lay the glass so that the light falls like in the old picture.",
        after: "Orange light on the bread again! Yellow over red. Who would have thought?",
        job: glass(3, 3, 3, 2, 1),
      },
      {
        id: "a4",
        name: "The alarm clock",
        who: "bram",
        seed: 2,
        before: "It fell down the stairs and took me with it. One wheel is still in my pocket.",
        after: "It ticks! Now I have no excuse at all. Thank you. I think.",
        job: engine("clock", 2, 1, 1),
      },
      {
        id: "a5",
        name: "The salad bowl",
        who: "kofi",
        seed: 10,
        before: "My garden is on it, look, that is the garland above the gate. Six pieces, all here.",
        after: "Tomorrow there will be lettuce in it. You will get the first one.",
        job: dish("bowl", "garland", 6),
      },
      {
        id: "a6",
        name: "The coffee mill",
        who: "hask",
        seed: 4,
        before: "I mill for the whole village, but my own coffee I had to chew this morning.",
        after: "Listen to that. That is the most beautiful noise in Fennel Hill.",
        job: engine("coffee", 3, 2, 1),
      },
    ],
  },
  {
    title: "Things that turn",
    blurb: "Word gets around. Tap a piece and it turns.",
    end: "Bram brings a parcel. Your grandmother posted it forty years ago, to this shop, with the words: “Deliver when the bell rings a lot again.” In it lies a small brass key.",
    things: [
      {
        id: "b1",
        name: "The sun from the wall",
        who: "kofi",
        seed: 10,
        before: "It hung over my door and looked at everybody. Now it looks in five directions.",
        after: "Hello, old friend. You have got a few golden wrinkles. So have I.",
        job: dish("tile", "sun", 5, { turns: true }),
      },
      {
        id: "b2",
        name: "The class window",
        who: "ines",
        seed: 21,
        before: "A ball, of course. Nobody did it, of course. Blue over yellow gives green, says the class.",
        after: "They all wanted to stand in the green light. So nobody learned anything today.",
        job: glass(3, 4, 4, 2, 2, {}),
      },
      {
        id: "b3",
        name: "The music box",
        who: "lou",
        seed: 6,
        before: "She danced on my piano for years. Then one day she just stood there and thought.",
        after: "She dances! A little faster than before, I believe. She has a lot to catch up on.",
        job: engine("dancer", 3, 3, 1),
      },
      {
        id: "b4",
        name: "The poppy vase",
        who: "odile",
        seed: 24,
        before: "From my wedding. The marriage held better than the vase, I must say.",
        after: "He will pretend that he didn't see it broken. I will pretend that I believe him.",
        job: dish("vase", "poppies", 6, { turns: true }),
      },
      {
        id: "b5",
        name: "The hall window",
        who: "berta",
        seed: 33,
        before: "The town hall needs light! Red, yellow, blue, and what comes of it. Voters look up there.",
        after: "Magnificent. I will say in my speech that I helped. You don't mind?",
        job: glass(4, 4, 5, 3, 3),
      },
      {
        id: "b6",
        name: "The toy boat",
        who: "juno",
        seed: 12,
        before: "It only swims in circles. Actually it only sinks. There are wheels left over from last time.",
        after: "It went all the way over the pond! The ducks were so offended!",
        job: engine("boat", 4, 3, 2),
      },
    ],
  },
  {
    title: "One piece too many",
    blurb: "Not everything in the box belongs in the box.",
    end: "In the drawer with leftover pieces everything has a label: “Bram's grandfather, 1961”, “Somebody will come for this.” The key does not fit the drawer. It is much too big.",
    things: [
      {
        id: "c1",
        name: "The lemon jug",
        who: "tamo",
        seed: 14,
        before: "I swept up everything I found under the table. There may be something else among it.",
        after: "And the blue bit? Ha! That is from the plate my wife has been looking for since May.",
        job: dish("jug", "lemons", 6, { turns: true, spare: { shape: "plate", paint: "sea" } }),
      },
      {
        id: "c2",
        name: "The boat house window",
        who: "tamo",
        seed: 40,
        before: "The glass can lie any way round. Just make it look like it did when I was a boy.",
        after: "That's the light. In that light I learned to tie a knot. The wrong one, but still.",
        job: glass(3, 4, 4, 3, 3, { turns: true }),
      },
      {
        id: "c3",
        name: "The ceiling fan",
        who: "hask",
        seed: 17,
        before: "Flour in the air, flour in the wheels, flour in me. And one wheel is not even mine.",
        after: "A breeze! Now the flour flies out of the window and over to Odile. She will be pleased.",
        job: engine("fan", 4, 3, 2, { spare: true }),
      },
      {
        id: "c4",
        name: "The big painted egg",
        who: "pia",
        seed: 22,
        before: "Something hatched out of it! I'm sure of it! Mum says it was my elbow.",
        after: "If it comes back, it can live in there again. I'll leave the window open.",
        job: dish("egg", "bands", 7, { turns: true, spare: { shape: "tile", paint: "sun" } }),
      },
      {
        id: "c5",
        name: "The greenhouse roof",
        who: "kofi",
        seed: 44,
        before: "Tomatoes like it red, cucumbers like it blue. They have written me letters.",
        after: "The violet corner is for me and my chair. Nobody has asked, but I like it.",
        job: glass(4, 4, 5, 3, 4, { turns: true, spare: true }),
      },
      {
        id: "c6",
        name: "The cuckoo clock",
        who: "anselm",
        seed: 23,
        before: "It is always ten past four, and the bird stays in. One wheel here is from the church.",
        after: "Cuckoo! Oh, how rude it sounds. I had forgotten. Wonderful.",
        job: engine("cuckoo", 5, 4, 2, { spare: true }),
      },
    ],
  },
  {
    title: "The day of the fair",
    blurb: "A windy day, a loose tent, and everything breaks at once.",
    end: "In the evening Violet stays for tea. “Your grandmother built something for the fair,” she says. “For the whole village. It ran for one single day.” Then she looks at the cloth and says no more.",
    things: [
      {
        id: "d1",
        name: "Two from one shelf",
        who: "violet",
        seed: 27,
        before: "The shelf came down, the birds and the hearts together. Don't ask me which is which.",
        after: "They want to stand side by side now. After such a day one doesn't let go.",
        job: dish("bowl", "birds", 4, { turns: true, too: { shape: "cup", paint: "checks", n: 4 } }),
      },
      {
        id: "d2",
        name: "The carousel",
        who: "berta",
        seed: 27,
        before: "Forty children in a queue, and four horses that don't move. Do something! Please.",
        after: "The horses run, the children scream. Everything is as it should be.",
        job: engine("carousel", 5, 4, 2),
      },
      {
        id: "d3",
        name: "The lantern",
        who: "lou",
        seed: 51,
        before: "It hung above the stage. When I sing in the green light, people cry. In the good way.",
        after: "Come tonight. Third row, in the middle. That's where the colours meet.",
        job: glass(4, 4, 5, 3, 5, { turns: true }),
      },
      {
        id: "d4",
        name: "The first prize",
        who: "bram",
        seed: 223,
        before: "The prize for the best pie. It fell off the winner's table. The winner was me. For a minute.",
        after: "I'll hang it up in the post office, very high, where I can't reach it.",
        job: dish("heart", "folk", 7, { turns: true, spare: { shape: "egg", paint: "bands" } }),
      },
      {
        id: "d5",
        name: "The barrel organ",
        who: "lou",
        seed: 32,
        before: "It plays, and the monkey on top turns. No monkey? Then just the drum and the fan, please.",
        after: "Hear that? It's a bit out of tune. Don't you dare to mend that as well.",
        job: engine("organ", 5, 4, 2, { also: "fan", second: 0 }),
      },
      {
        id: "d6",
        name: "The tent window",
        who: "juno",
        seed: 57,
        before: "I sat on it. But only for a short time! Can one also mend trousers here?",
        after: "Perfect! You can't see it at all. Well, the window. The trousers you can.",
        job: glass(4, 5, 6, 3, 6, { turns: true }),
      },
    ],
  },
  {
    title: "The long winter",
    blurb: "Snow up to the windowsill. The bell rings all the same.",
    end: "A woman nobody knows stands in the shop. “I am Mira. I had the one half of the plan, she had the other.” She lays a drawing on the table: a clock as tall as a door, with a window and little people in it.",
    things: [
      {
        id: "e1",
        name: "The captain's island",
        who: "rusk",
        seed: 36,
        before: "The only map of the island where I buried my best pipe. Eight pieces. Hurry, I want to smoke.",
        after: "There, the cross! Under the two trees. As soon as the ice is gone, we'll dig.",
        job: dish("plate", "map", 8, { turns: true, spare: { shape: "jug", paint: "lemons" } }),
      },
      {
        id: "e2",
        name: "The snow lamp",
        who: "rusk",
        seed: 37,
        before: "It shows ships the way into the harbour. And me the way home from the inn.",
        after: "I saw it from the hill. Everybody saw it. Nobody will get lost tonight.",
        job: engine("lamp", 6, 5, 2),
      },
      {
        id: "e3",
        name: "The chapel window",
        who: "anselm",
        seed: 74,
        before: "Three hundred years old, and then an icicle. One pane is not from us, I think.",
        after: "At noon the light touched the last bench. That's where your grandmother used to sit.",
        job: glass(4, 5, 6, 3, 6, { turns: true, spare: true, shut: arch(4) }),
      },
      {
        id: "e4",
        name: "Cat and house",
        who: "ines",
        seed: 39,
        before: "The class made them for me, a house and a cat. The cat was on the house. Then neither was.",
        after: "They have written on it: made twice, so it counts double. They are right.",
        job: dish("tile", "cat", 5, { turns: true, too: { shape: "house", paint: "front", n: 4 } }),
      },
      {
        id: "e5",
        name: "The snow train",
        who: "juno",
        seed: 59,
        before: "It has to run by tomorrow! Everybody is waiting! Well, me. I am waiting.",
        after: "Choo! I mean, thank you. CHOO!",
        job: engine("train", 5, 5, 3, { also: "lamp", second: 1, spare: true }),
      },
      {
        id: "e6",
        name: "The hundred-year fish",
        who: "tamo",
        seed: 123,
        before: "My great-grandfather caught it in clay, because nobody believed him. As big as this, he said.",
        after: "Look at it grin. I could swear that it has grown a little.",
        job: dish("fish", "scales", 8, { turns: true }),
      },
    ],
  },
  {
    title: "Under the cloth",
    blurb: "Everybody has been here. Now it is time.",
    end: "",
    things: [
      {
        id: "f1",
        name: "The night plate",
        who: "mira",
        seed: 71,
        before: "She threw it, I threw it, I don't remember. We were friends. It was about a wheel.",
        after: "Forty years over one wheel. Come, let us look what is under the cloth.",
        job: dish("plate", "night", 9, { turns: true, spare: { shape: "tile", paint: "lake" } }),
      },
      {
        id: "f2",
        name: "The view from the hill",
        who: "violet",
        seed: 53,
        before: "She painted it for the front of it, and the bird bowl's sister was beside it. Both broke that night.",
        after: "The lake, and the boat. We were all in that boat. She rowed.",
        job: dish("tile", "lake", 5, { turns: true, too: { shape: "vase", paint: "poppies", n: 5 } }),
      },
      {
        id: "f3",
        name: "The robot",
        who: "pia",
        seed: 50,
        before: "He will carry the ladder. He is strong. He only needs new insides.",
        after: "He said thank you. Very quietly. In robot.",
        job: engine("robot", 6, 5, 3, { spare: true }),
      },
      {
        id: "f4",
        name: "The large window",
        who: "anselm",
        seed: 220,
        before: "This belongs in the middle. At noon the sun is to fall through it onto the square.",
        after: "Every colour that there is, out of three. She used to say that about the village, too.",
        job: glass(5, 5, 7, 3, 8, { turns: true, spare: true, shut: arch(5) }),
      },
      {
        id: "f5",
        name: "The dial",
        who: "mira",
        seed: 60,
        before: "Day above, night below. This is the face of it. Take your time. It has waited so long.",
        after: "Now it knows what time it is. It only can't tell anybody yet.",
        job: dish("plate", "dial", 9, { turns: true }),
      },
      {
        id: "f6",
        name: "The heart of it",
        who: "mira",
        seed: 64,
        before: "This is the wheel we argued about. She was right. Put it in, and turn the key.",
        after: "",
        job: engine("clock", 6, 6, 3, { also: "dancer", second: 1, spare: true }),
      },
    ],
  },
  {
    title: "The other bank",
    blurb: "The clock was heard over the river, too. Nobody has crossed it for forty years. Until today: by boat.",
    end: "Edda, who keeps the bridge, stays for tea. “It went up on the evening when two women argued about a wheel,” she says. “It has never come down again.” Mira looks into her cup for a long time.",
    things: [
      {
        id: "g1",
        name: "The white plate",
        who: "noor",
        seed: 5,
        before: "There was never anything on it. Now one can't even see which way up it goes.",
        after: "White, with a little gold. Over there they will think that we have become rich.",
        job: dish("plate", "plain", 6, { turns: true }),
      },
      {
        id: "g2",
        name: "The clock that runs back",
        who: "jost",
        seed: 3057116,
        before: "It runs backwards. Every evening it is this morning again, and I miss the ferry. My own ferry!",
        after: "Forwards! So that is what they call tomorrow. I had heard of it.",
        job: riddle("clock", 3, 3, 3),
      },
      {
        id: "g3",
        name: "The double window",
        who: "noor",
        seed: 13468,
        before: "Two layers of glass, against the wind from the river. Everywhere one colour lies over another.",
        after: "The wind stays outside, and the green comes in. I never wanted more from a window.",
        job: glass(3, 4, 6, 3, 12, { turns: true, how: "double" }),
      },
      {
        id: "g4",
        name: "Two cups, one picture",
        who: "pelle",
        seed: 9,
        before: "My sister has the same cup as I do. They fell together. Now we don't know who drinks from which.",
        after: "This one is mine. I can tell by the gold. Hers has gold, too? Then that one is mine.",
        job: dish("cup", "garland", 4, { turns: true, too: { shape: "cup", paint: "garland", n: 4 } }),
      },
      {
        id: "g5",
        name: "The well",
        who: "edda",
        seed: 3430968,
        before: "Whoever turns the crank sends the bucket down. We have been thirsty since Tuesday.",
        after: "Up it comes! Cold, and with a frog in it. He may stay. He was there first.",
        job: riddle("well", 4, 4, 4),
      },
      {
        id: "g6",
        name: "The window around the stone",
        who: "anselm",
        seed: 1145,
        before: "The mason left a stone in the middle and said: it has to be so. The glass must go around it.",
        after: "Now the stone looks as if it had been waiting for all that colour. The mason was right, I'm afraid.",
        job: glass(5, 5, 7, 3, 7, { turns: true, shut: [0, 4, 12, 20, 24] }),
      },
    ],
  },
  {
    title: "Two halves",
    blurb: "Carts wait on both banks. Whatever is broken has to be whole on the day when the bridge comes down.",
    end: "",
    things: [
      {
        id: "h1",
        name: "One of twelve",
        who: "odile",
        seed: 35,
        before: "Twelve plates, all with the same fish, and I dropped two. Of the other one only this bit is left.",
        after: "Eleven. We'll lay the table for twelve and say that I'm not hungry.",
        job: dish("plate", "sea", 7, { turns: true, spare: { shape: "plate", paint: "sea" } }),
      },
      {
        id: "h2",
        name: "The backward horses",
        who: "berta",
        seed: 1510135,
        before: "It looks clever, but twelve children and one mayor feel very unwell. Forwards, please!",
        after: "Forwards! The horses look relieved. So does the mayor.",
        job: riddle("carousel", 5, 4, 4, { w: 4.6, h: 5 }),
      },
      {
        id: "h3",
        name: "The boat in the glass",
        who: "tamo",
        seed: 13653,
        before: "My boat, for the inn on the other bank. So that they know who it is that comes too late.",
        after: "Look, there is even some sun in the sail. In the evening it really is like that.",
        job: glass(5, 5, 7, 3, 4, { turns: true, picture: BOAT }),
      },
      {
        id: "h4",
        name: "Coffee for two banks",
        who: "violet",
        seed: 31,
        before: "My white jug and the white bowl, for the day of the bridge. I was looking forward to it. So I ran.",
        after: "We'll pour the first coffee in the middle of the bridge. Bring a cup, dear. Any cup.",
        job: dish("jug", "plain", 5, { turns: true, too: { shape: "bowl", paint: "plain", n: 4 } }),
      },
      {
        id: "h5",
        name: "Six equal panes",
        who: "ines",
        seed: 3186578,
        before: "The class has cut six panes, all alike. That was easy, they say. Now put them in, they say.",
        after: "They have learned that easy to cut is not easy to lay. So have I.",
        job: glass(4, 4, 6, 3, 6, { turns: true, how: "same" }),
      },
      {
        id: "h6",
        name: "The bridge",
        who: "edda",
        seed: 9115443,
        before: "Two halves and one crank. They have to turn against each other, or nobody ever meets in the middle.",
        after: "",
        job: riddle("bridge", 4, 4, 4, { w: 5, h: 5.3, also: "half", second: 1 }),
      },
    ],
  },
];
/** What is said about a thing, in the language of the page. */
const told = <T extends { before: string; after: string }>(x: T): T => ({
  ...x,
  before: t(x.before),
  /* after a large scene nothing is said */
  after: x.after && t(x.after),
});
export const chapters = CHAPTERS.map((c) => ({
  title: t(c.title),
  blurb: t(c.blurb),
  end: c.end && t(c.end),
  things: c.things.map((x) => ({ ...told(x), name: t(x.name) })),
}));
export const things = chapters.flatMap((c) => c.things);
export const BRIDGE_END = t(
  "The two halves come down and meet in the middle, with a small click. From one side comes Violet, from the other comes Edda, and both have brought coffee. Mira has painted a word on the railing, in gold: mended.",
);
export const THE_END = t(
  "The large clock of Fennel Hill strikes twelve. The coloured light falls onto the square, and out of the little door come figures, one after another: a baker, a postman, a captain, a girl with a cup. The last one has your face. She made it before you could walk.",
);
/** What people say with a thing of the day. */
const PEOPLE: { who: Who; before: string; after: string }[] = [
  {
    who: "bram",
    before: "Parcel for you. It rattles. It didn't rattle when I got it, I'm almost sure.",
    after: "Good as new. Better: it has gold in it now.",
  },
  {
    who: "odile",
    before: "I'll wait. I brought a bun for you. And one for me, for the waiting.",
    after: "That was quick. I only managed half a bun.",
  },
  {
    who: "kofi",
    before: "I found it in the garden, under the beans. It must be somebody's.",
    after: "Under the beans it wasn't half as pretty.",
  },
  {
    who: "ines",
    before: "The class has a new thing. The class had a new thing.",
    after: "I will put it on the highest shelf. They will find it.",
  },
  {
    who: "tamo",
    before: "The sea gave it back. In pieces, but she gave it back.",
    after: "She won't get this one again.",
  },
  {
    who: "violet",
    before: "I'm not in a hurry, dear. I haven't been in a hurry since spring.",
    after: "How nice. Now tell me what you really think of my hat.",
  },
  {
    who: "juno",
    before: "It was like that when I got here. I got here first, though.",
    after: "Wow. Can you teach me that? Not today. Today I have to run.",
  },
];
export const DAILY = PEOPLE.map(told);
