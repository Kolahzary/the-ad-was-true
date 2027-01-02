// The weeks. Who stands what stays the same in all of them: Gregor the heat of the boilers, Henrik and Amara the rain on deck.
import { HOT, NOISE, WET } from "./rules.ts";
import type { Person, Week } from "./rules.ts";
const GREGOR: Person = { who: "gregor", minds: HOT },
  NILA: Person = { who: "nila", minds: HOT | NOISE },
  HENRIK: Person = { who: "henrik", minds: WET },
  AMARA: Person = { who: "amara", minds: WET },
  ALFONS: Person = { who: "alfons", minds: NOISE, snores: true };
const paid = (p: Person): Person => ({ ...p, earn: 1 });
const beds: Week[] = [
  {
    /* Only moving. New: one move an evening. When the weather turns two have to change places, so the calm evening before is there to begin.
       Whoever never moves has three bad nights, whoever only thinks of tonight has one. */
    id: "turns",
    name: "The weather turns",
    first: "Drag somebody into another bed: one change every evening.",
    beds: [2, 2],
    people: [GREGOR, NILA, HENRIK, AMARA],
    start: [0, 1, 0, 1],
    faults: [
      { cabin: 0, kind: HOT },
      { cabin: 0, kind: WET },
    ],
    nights: [HOT, 0, WET, 0, HOT],
    bad: 2,
  },
  {
    /* New: somebody snores, and two beds are free. Alfons moves away on Monday. Henrik and Amara have to be down before the heat, in the only
       quiet cabin, and there Gregor is in the way: he goes up, he doesn't mind it hot. Three evenings, three changes. */
    id: "snores",
    name: "Alfons snores",
    first: "Two beds are free: drag somebody there. Tap somebody to see what they are like.",
    beds: [2, 2, 2],
    people: [ALFONS, GREGOR, HENRIK, AMARA],
    start: [1, 1, 0, 0],
    faults: [{ cabin: 0, kind: HOT }],
    nights: [0, 0, HOT, HOT],
    bad: 2,
  },
  {
    /* Like a river with one small boat. Alfons and Nila have to go down into the dry and the other two up, and on the way only Nila can lie
       next to Alfons. It takes three evenings, so it begins on the calm Monday, by putting Alfons where nobody is. */
    id: "past",
    name: "Past Alfons, and nobody wakes up",
    first: "On Wednesday only the lowest cabin is dry.",
    beds: [2, 2, 2],
    people: [ALFONS, AMARA, HENRIK, NILA],
    start: [0, 2, 2, 0],
    faults: [
      { cabin: 0, kind: WET },
      { cabin: 1, kind: WET },
    ],
    nights: [0, 0, WET, WET],
    bad: 2,
  },
];
const money: Week[] = [
  {
    /* New: money. Two have to go down out of the rain, and only one can change each evening: one piece of gum is for the first night. Before
       the heat there is money for one new fan, so those who can't stand it have to lie in one cabin by then.
       Whoever is kind on Monday and only buys gum still arrives, as does whoever only ever buys string, but not with three stars.
       Whoever buys a new porthole first has too little left for the heat. */
    id: "gum",
    name: "Chewing gum holds till morning",
    first: "Gum holds till morning, a new one all week.",
    beds: [2, 2],
    people: [GREGOR, NILA, HENRIK, AMARA].map(paid),
    start: [0, 0, 1, 1],
    faults: [
      { cabin: 0, kind: HOT },
      { cabin: 1, kind: HOT },
      { cabin: 0, kind: WET },
    ],
    nights: [WET, WET, HOT, HOT, HOT],
    bad: 2,
    mend: { purse: 5, soup: 3, cheap: 2, good: 4, raise: 0 },
  },
  {
    /* Not enough for everybody. All four lie in the wrong cabin, it takes two evenings to turn that, and there is money for one repair.
       String on Monday and everybody sleeps, but then the gum is missing in the rain: two hearts at least. Whoever lets one of them sweat
       and begins to change beds has the two coins on Tuesday, and that is all it costs. */
    id: "sweat",
    name: "Not everybody can sleep well",
    first: "Only two coins, and it rains tomorrow.",
    beds: [2, 2],
    people: [GREGOR, NILA, HENRIK, AMARA].map(paid),
    start: [0, 0, 1, 1],
    faults: [
      { cabin: 1, kind: HOT },
      { cabin: 0, kind: WET },
      { cabin: 1, kind: WET },
    ],
    nights: [HOT, WET, HOT, HOT],
    bad: 2,
    mend: { purse: 2, soup: 3, cheap: 2, good: 4, raise: 0 },
  },
  {
    /* Other weather every night. Gregor can lie under the fan, but not under the porthole, so he and Alfons change places again and again, and
       the few coins are for the nights in which that isn't enough. */
    id: "changes",
    name: "Other weather every night",
    first: "The weather changes every night.",
    beds: [2, 2, 2],
    people: [ALFONS, HENRIK, GREGOR, AMARA].map(paid),
    start: [0, 2, 2, 1],
    faults: [
      { cabin: 0, kind: HOT },
      { cabin: 1, kind: WET },
      { cabin: 2, kind: WET },
    ],
    nights: [HOT, WET, HOT, WET, HOT],
    bad: 2,
    mend: { purse: 3, soup: 3, cheap: 2, good: 4, raise: 0 },
  },
];
const coming: Week[] = [
  {
    /* New: somebody comes, somebody goes, and something breaks later. From tomorrow Alfons lies in the lowest cabin, and there it rains in: he
       has to come up, and only Nila can lie beside him, so she has to be up there on Monday already, when nothing is wrong yet. Henrik goes
       down into the wet for him. Then it gets hot there, and with Amara ashore he is the only one who still needs another bed. */
    id: "comes",
    name: "One comes, one goes",
    first: "Alfons comes tomorrow.",
    beds: [2, 2, 2],
    people: [{ ...ALFONS, comes: 1 }, { ...AMARA, leaves: 2 }, NILA, HENRIK],
    start: [2, 0, 2, 0],
    faults: [
      { cabin: 1, kind: WET },
      { cabin: 2, kind: HOT },
      { cabin: 2, kind: WET, from: 1 },
    ],
    nights: [WET, WET, HOT, WET],
    bad: 2,
  },
  {
    /* New: an exam. Hearts are no longer all there is: it matters whose night is bad. Gregor needs every night before Thursday, so he climbs up
       and out of the rain, and Nila gets wet for him on Tuesday. On Wednesday Alfons comes, and in the heat upstairs only Gregor and Nila can
       sleep: she changes with Alfons. When Gregor is ashore his bed is free for Alfons, beside the only one who doesn't mind the snoring. */
    id: "exam",
    name: "Gregor has an exam",
    first: "Gregor needs three good nights before Thursday.",
    beds: [2, 2, 2],
    people: [{ ...ALFONS, comes: 2 }, { ...GREGOR, leaves: 3, need: 3 }, HENRIK, NILA, AMARA],
    start: [0, 2, 1, 2, 0],
    faults: [
      { cabin: 0, kind: HOT, from: 2 },
      { cabin: 1, kind: WET },
      { cabin: 2, kind: WET },
    ],
    nights: [HOT, WET, HOT, WET],
    bad: 2,
  },
  {
    /* New: two who snore. Gregor has a cold, so he and Alfons belong in one cabin, and there it gets hot on Tuesday and wet on Thursday. Only
       Gregor stands the heat. So Nila has to lie alone upstairs by then, for Alfons; on Wednesday she and Gregor change places, and the two
       snore together; on Thursday Henrik goes down into the wet for her. Four evenings, four changes. */
    id: "cold",
    name: "Two who snore",
    first: "Gregor has a cold and snores, and Alfons comes tomorrow.",
    beds: [2, 2, 2],
    people: [{ ...ALFONS, comes: 1 }, { ...GREGOR, minds: HOT | NOISE, snores: true, cold: true }, HENRIK, AMARA, NILA],
    start: [2, 2, 0, 1, 1],
    faults: [
      { cabin: 2, kind: HOT },
      { cabin: 2, kind: WET },
    ],
    nights: [0, HOT, HOT, WET],
    bad: 2,
  },
];
const working: Week[] = [
  {
    /* New: somebody can learn instead of earning, and earns more afterwards. Tuesday needs gum downstairs, and on Monday there is only one coin: so
       all four have to earn first. Amara learns on the day after that, and from then on brings home two. Without her raise the gum for Friday
       can't be paid, so the last evening for it is too late. */
    id: "learn",
    name: "Earn or learn?",
    first: "Amara has to learn for a day before Thursday. Then she earns 2 coins a day.",
    beds: [2, 2],
    people: [{ ...AMARA, leaves: 3, need: 1 }, GREGOR, HENRIK, NILA].map(paid),
    start: [1, 0, 1, 0],
    faults: [
      { cabin: 0, kind: WET },
      { cabin: 1, kind: HOT },
      { cabin: 1, kind: WET },
    ],
    nights: [0, WET, HOT, HOT, WET],
    bad: 2,
    mend: { purse: 1, soup: 3, cheap: 2, good: 4, raise: 1 },
  },
  {
    /* New: Nila can mend one thing by hand, and it costs nothing but her coin for the next day. Three coins are enough for that three times, and
       something breaks on four evenings: so moving has to do the rest. Alfons goes down on Monday, and Nila follows him, because nobody else can
       sleep there. Gregor and Henrik then change places with the weather: Gregor in the middle when it is hot, Henrik when it rains. */
    id: "hands",
    name: "With her own hands",
    first: "Nila can mend one thing each evening, but then she brings no coin.",
    beds: [2, 2, 2],
    people: [ALFONS, HENRIK, AMARA, GREGOR, { ...NILA, hand: true }].map(paid),
    start: [1, 0, 0, 2, 1],
    faults: [
      { cabin: 0, kind: HOT },
      { cabin: 1, kind: HOT },
      { cabin: 1, kind: WET },
    ],
    nights: [0, WET, WET, HOT, WET],
    bad: 2,
    mend: { purse: 3, soup: 5, cheap: 2, good: 4, raise: 0 },
  },
  {
    /* All of it. Alfons comes tomorrow and can only lie beside Nila, upstairs. Nila mends, but on Thursday she is ashore. Amara's raise pays for
       the rest of the week, so she learns while Nila still mends for nothing. By Thursday Gregor lies in the heat below and Henrik above him, and
       on Friday nobody is left who doesn't mind the rain but Henrik: so Gregor gets gum, for the coins that Amara has brought. */
    id: "everything",
    name: "Everything at once",
    first: "The last week, and everything in it. Look at the calendar first.",
    beds: [2, 2, 2],
    people: [
      { ...ALFONS, comes: 1 },
      { ...AMARA, leaves: 4, need: 1 },
      GREGOR,
      HENRIK,
      { ...NILA, leaves: 3, hand: true },
    ].map(paid),
    start: [1, 2, 1, 2, 0],
    faults: [
      { cabin: 1, kind: WET },
      { cabin: 2, kind: HOT },
      { cabin: 2, kind: WET },
    ],
    nights: [HOT, HOT, WET, HOT, WET],
    bad: 2,
    mend: { purse: 3, soup: 4, cheap: 2, good: 4, raise: 1 },
  },
];
export const weeks: Week[] = [...beds, ...money, ...coming, ...working];
export const chapters = [
  {
    id: "beds",
    title: "Who sleeps where?",
    blurb: "No money at all: everything that is broken stays broken. You can only move people.",
    levels: beds,
  },
  {
    id: "money",
    title: "Gum or a new one?",
    blurb: "Now there is a little money. But the soup costs nearly everything that comes in.",
    levels: money,
  },
  {
    id: "coming",
    title: "Coming and going",
    blurb: "People come aboard and go ashore, and things break in the middle of the week. The calendar knows when.",
    levels: coming,
  },
  {
    id: "working",
    title: "Everybody lends a hand",
    blurb: "Some can do more than earn a coin. But in that time they earn nothing.",
    levels: working,
  },
];
