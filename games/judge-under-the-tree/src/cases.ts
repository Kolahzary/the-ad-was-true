// The cases, in order. Who did it is not written anywhere: see tryIt() in rules.ts.
import type { Case, Say, Test } from "./rules.ts";
import type { Id, Trait } from "./village.ts";

/** What lies on the stump. */
export type Prop = "goose" | "pie" | "bell" | "coins" | "spoon" | "drum" | "cake" | "flag" | "pot" | "jug" | "robe";
export interface Told extends Case {
  name: string;
  prop: Prop;
  /** What happened, in two sentences. */
  before: string;
  /** What came of it. NAME: who it was. */
  after: string;
  /** What the button says, NAME: whom one has chosen. */
  say?: string;
  /** Whom it happens to be, if it could just as well be others. */
  tends?: Id;
  /** Another name for a test, and what it does. */
  call?: Partial<Record<Trait | "walk" | "saw", [string, string]>>;
}
const T = (...l: (Trait | [Trait, number])[]): Test[] =>
    l.map((t) => (typeof t === "string" ? { k: "trait", trait: t } : { k: "trait", trait: t[0], until: t[1] })),
  saw: Test = { k: "saw" },
  walk: Test = { k: "walk" },
  word = (of: number): Test => ({ k: "word", of }),
  /** What they say. */
  was = (...who: Id[]): Say => ({ who }),
  not = (...who: Id[]): Say => ({ who, not: true }),
  like = (t: Trait, v: string): Say => ({ like: [t, v] }),
  un = (t: Trait, v: string): Say => ({ like: [t, v], not: true });

const first: Told[] = [
  {
    id: "goose",
    name: "Whose goose?",
    prop: "goose",
    who: ["zeno", "hugo"],
    tests: T("voice", "home"),
    tries: 1,
    before: "Zeno and Hugo both say that the goose is theirs. You may try one thing.",
    after: "The goose lives with NAME. It has always known that, but nobody asked.",
    say: "It is NAME's!",
    call: {
      voice: ["Call it", "Somebody calls in the dark. The goose comes to the voice it knows."],
      home: ["Let it walk home", "Nobody holds it, and it walks home. Hill, river or wood?"],
    },
  },
  {
    id: "pie",
    name: "A bite out of the pie",
    prop: "pie",
    who: ["fina", "pip", "hugo"],
    tests: T("size", "hair", "voice"),
    tries: 1,
    before: "The pie stood in the window, and now a bite is missing. Three people were near, and you have one try.",
    after: "NAME only wanted to know if it was good. It was very good.",
  },
  {
    id: "bell",
    name: "The bell is gone",
    prop: "bell",
    who: ["pip", "mira", "bruno", "lena"],
    tests: T("shoes", "size", "hat", "voice"),
    tries: 2,
    before: "Somebody took the school bell, and it was found in the hay. Four people, and two tries.",
    after: "NAME wanted one morning without the bell. The children say thank you.",
  },
  {
    id: "drum",
    name: "Drums at midnight",
    prop: "drum",
    who: ["fina", "otto", "pip", "bruno", "mira", "greta"],
    tests: T("voice", "hat", "shoes", "home", "hair"),
    tries: 2,
    before:
      "Somebody drummed at midnight, and the whole village stood in bed. What you try second depends on what you saw first.",
    after: "NAME can't sleep without music. Now there are drums on Sundays, by day.",
  },
];
const once: Told[] = [
  {
    id: "coins",
    name: "Coins in the well",
    prop: "coins",
    who: ["otto", "mira", "pip", "greta", "hugo"],
    tests: T("smell", "size", "hands", "hat"),
    tries: 2,
    before: "Whose coins are in the well? Careful: what has been in the water smells of nothing any more.",
    after: "NAME made a wish and threw in the whole purse. The wish was to have a purse.",
    say: "They are NAME's!",
  },
  {
    id: "flag",
    name: "Before the rain",
    prop: "flag",
    who: ["fina", "bruno", "lena", "otto", "zeno", "pip"],
    tests: T("hair", "home", "voice", "hat", ["shoes", 1]),
    tries: 2,
    before:
      "Trousers hang where the flag should be. There are prints in the mud, but it will rain soon: only your first try can be the prints.",
    after: "They are NAME's trousers. The village voted, and they stay up there until spring.",
  },
  {
    id: "coat",
    name: "The long coat",
    prop: "spoon",
    who: ["hugo", "fina", "mira", "tilda", "bruno"],
    tests: T("hair", "home", "size", "hat", "shoes"),
    tries: 2,
    hidden: { who: "hugo", trait: "shoes", may: ["big", "small"] },
    before:
      "The big spoon is gone. Hugo wears a coat down to the ground today, and nobody knows which shoes are under it.",
    after: "NAME used the spoon to row a boat. It works better than one would think.",
  },
  {
    id: "jug",
    name: "One after the other",
    prop: "jug",
    who: ["greta", "lena", "otto", "mira", "fina", "hugo", "tilda", "pip"],
    tests: T("voice", "size", "smell", "hat", "hands"),
    tries: 3,
    before:
      "Who drank the lemonade? The dog runs over prints and frightens the parrot, and water takes every smell away. What comes first?",
    after: "NAME was thirsty, and says that it needs more sugar.",
  },
];
const up: Told[] = [
  {
    id: "cake",
    name: "The see-saw",
    prop: "cake",
    who: ["lena", "mira", "greta"],
    tests: [saw, ...T("size", "smell")],
    tries: 1,
    before:
      "A whole cake is gone. On the see-saw they all weigh the same, but whoever has a cake in the belly is a little heavier.",
    after: "NAME ate it all, and doesn't want any supper.",
  },
  {
    id: "honk",
    name: "Honk!",
    prop: "goose",
    who: ["pip", "bruno", "mira", "greta", "tilda", "otto"],
    tests: [walk, ...T("home", "voice", "hair")],
    tries: 2,
    before:
      "Somebody has the goose under their clothes. Send some behind the house and rattle the corn: then it honks, here or there.",
    after: "NAME only wanted to keep the goose warm. The goose was very warm.",
  },
  {
    id: "eight",
    name: "Eight and a cake",
    prop: "cake",
    who: ["bruno", "mira", "otto", "fina", "zeno", "tilda", "pip", "greta"],
    tests: [saw],
    tries: 2,
    before: "Another cake, and eight people. The see-saw may be used twice, and nothing else.",
    after: "NAME says that it was a small cake. It was not.",
  },
  {
    id: "heavy",
    name: "Two strong men",
    prop: "cake",
    who: ["otto", "bruno", "lena", "pip", "hugo", "mira"],
    heavy: { otto: 2, bruno: 2 },
    tests: [saw, ...T("smell", "size")],
    tries: 2,
    before:
      "And one more cake. Otto and Bruno weigh as much as two of the others, each of them, even without any cake.",
    after: "NAME asks if there will be cake tomorrow too.",
  },
  {
    id: "geese",
    name: "Two geese",
    prop: "goose",
    who: ["zeno", "mira", "fina", "pip", "hugo"],
    pair: true,
    tests: [walk, ...T("hair", "home", "smell")],
    tries: 2,
    before: "Two geese are gone, and two people did it together. Every test shows something of both of them.",
    after: "NAME say that the geese wanted to see the world. The geese say honk.",
  },
];
const lies: Told[] = [
  {
    id: "listen",
    name: "Only listen",
    prop: "pot",
    who: ["hugo", "greta", "mira", "tilda"],
    lies: "did",
    says: [like("home", "wood"), un("home", "wood"), like("size", "short"), was("greta", "mira")],
    tests: [],
    tries: 0,
    before:
      "Who let the soup burn? You can try nothing, only listen. Whoever did it lies, and all the others tell the truth.",
    after: "NAME looked at the clouds, and the soup looked at nobody.",
  },
  {
    id: "door",
    name: "Listen, then look",
    prop: "bell",
    who: ["mira", "otto", "tilda", "zeno", "fina", "lena"],
    lies: "did",
    says: [
      not("mira"),
      like("shoes", "small"),
      un("size", "short"),
      was("lena", "otto"),
      un("hands", "flour"),
      like("hat", "no hat"),
    ],
    tests: T("voice", "home", "shoes", "size"),
    tries: 1,
    before:
      "The bell is gone again. Whoever has it lies, and all the others tell the truth. One try is enough, if you listen first.",
    after: "NAME wanted to hear it once from close by. That was very loud.",
  },
  {
    id: "one",
    name: "Exactly one lie",
    prop: "spoon",
    who: ["tilda", "otto", "mira", "greta", "zeno"],
    lies: "one",
    says: [was("otto"), like("hat", "no hat"), un("hands", "soot"), not("tilda"), un("home", "hill")],
    tests: T("shoes", "home", "hair", "hat"),
    tries: 1,
    before: "Exactly one of them lies today. That needn't be the one who took the spoon!",
    after: "NAME needed it to scratch a cow. The cow is happy.",
  },
  {
    id: "ask",
    name: "Is that so?",
    prop: "jug",
    who: ["lena", "hugo", "tilda", "otto", "mira", "greta"],
    lies: "one",
    says: [un("hair", "dark"), like("hat", "no hat"), un("home", "wood"), un("hands", "clean"), not("mira"), null],
    tests: [...T("smell", "hair"), word(0), word(1), word(2)],
    tries: 2,
    before: "Again exactly one lies, no matter who took the jug. You can ask around whether somebody told the truth.",
    after: "NAME filled it with frogs. They like it there.",
  },
];
const feast: Told[] = [
  {
    id: "feast",
    name: "Rain at the feast",
    prop: "pie",
    who: ["mira", "fina", "pip", "lena", "hugo", "bruno", "greta", "tilda"],
    tests: T("size", "hands", ["shoes", 1], "voice", ["hat", 2]),
    tries: 3,
    before:
      "Half a pie, and eight guests. It rains after your first try, and the child at the window goes to bed after the second.",
    after: "NAME took the half without the plums. The other half was better.",
  },
  {
    id: "both",
    name: "The two in the dark",
    prop: "drum",
    who: ["tilda", "hugo", "zeno", "greta", "mira"],
    pair: true,
    tests: T("hair", "hands", "size", "voice", "hat"),
    tries: 3,
    before: "Two of them put frogs into the big drum. It was a short concert. Water washes hairs away, as you know.",
    after: "NAME will play the drum themselves from now on. The frogs may listen.",
  },
  {
    id: "last",
    name: "The last cake",
    prop: "cake",
    who: ["mira", "bruno", "otto", "tilda", "pip", "lena", "hugo"],
    lies: "did",
    says: [
      not("mira"),
      un("hands", "clean"),
      un("home", "wood"),
      was("lena", "mira"),
      un("shoes", "big"),
      un("size", "tall"),
      un("hair", "dark"),
    ],
    tests: [saw, ...T("home", "shoes", "voice")],
    tries: 1,
    before:
      "The last cake of the feast! Whoever ate it lies, all the others tell the truth, and you have one try for all seven.",
    after: "NAME is full until spring.",
  },
  {
    id: "you",
    name: "It was the judge!",
    prop: "robe",
    who: ["pip", "lena", "zeno", "greta", "otto", "tilda", "you"],
    lies: "did",
    says: [
      not("pip"),
      un("home", "river"),
      like("hat", "hat"),
      like("shoes", "small"),
      un("hands", "flour"),
      un("hair", "red"),
      null,
    ],
    tests: T("smell", "hat", "hands", "size", "hair"),
    tries: 2,
    before:
      "Somebody slept in the judge's robe, and the village looks at YOU. You remember nothing. Whoever did it lies, but for you: you say nothing.",
    tends: "you",
    after: "NAME was tired from the feast. The robe has pockets for the feet now.",
  },
];
export const chapters: { title: string; blurb: string; cases: Told[] }[] = [
  { title: "One good question", blurb: "Look at the people first. Which test can tell them apart?", cases: first },
  {
    title: "Everything works only once",
    blurb: "Water washes the smell away, the dog runs over the prints, and then it rains.",
    cases: once,
  },
  { title: "Everybody up!", blurb: "Now you say who sits where, and who goes behind the house.", cases: up },
  { title: "Somebody lies", blurb: "They all say something. Listen first, then try.", cases: lies },
  { title: "The big feast", blurb: "Everything together. And then somebody points at you.", cases: feast },
];
export const cases = chapters.flatMap((c) => c.cases);
