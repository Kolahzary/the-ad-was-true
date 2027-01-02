// The twenty days. Every day the camp has a little more, the river is a different one, and more people come. From the thirteenth on the fish
// are in one place for a while, and it counts where and when one swims.
export type Thing = "net" | "mate" | "ice" | "kitchen" | "belt" | "cook" | "fins" | "fire" | "rope" | "grill";
export type Light = "morning" | "noon" | "grey" | "evening" | "night" | "storm" | "feast";
export interface Day {
  id: string;
  name: string;
  tip: string;
  /** What stands there in the morning, and what the signs sell today: what it costs in notes. */
  has: Thing[];
  signs: [Thing, number][];
  /** How many are hungry for fish, and how many for soup. */
  fish: number;
  soup: number;
  light: Light;
  /** How many fish swim here. */
  swim: number;
  /** One of so many is red once the ice is open, 0 to 1. A red one is worth three. */
  red: number;
  /** x, z and radius. A net round a stone hangs on it. */
  stones?: [number, number, number][];
  /** Ice that drifts by, how many. It pushes. */
  floes?: number;
  seals?: number;
  /** Seconds between one big shoal and the next. */
  shoal?: number;
  /** Gulls that know where a shoal comes up: seconds from one to the next, how long it stays, how many fish, and the places (x, z) by turns.
   *  shown: the arrow leads round them. Only where they are new, later one has to look for oneself. */
  gulls?: { every: number; stay: number; n: number; at: [number, number][]; shown?: boolean };
  /** Clouds of little ones, x and z of their middle and how many. In the net each takes the place of a grown one. */
  little?: [number, number, number][];
  /** Jellyfish that drift by. One in the net spoils half of it. */
  jelly?: number;
  /** The old one swims here: big, shy, and worth OLD pieces. */
  old?: boolean;
  /** Metres per second towards the waterfall. */
  stream?: number;
  /** Seconds for three and for two stars. */
  stars: [number, number];
}
export interface Chapter {
  title: string;
  blurb: string;
  levels: Day[];
}

const river: Thing[] = ["net", "mate", "ice"],
  kitchen: Thing[] = [...river, "kitchen"],
  crew: Thing[] = [...kitchen, "belt", "cook"],
  all: Thing[] = [...crew, "fins", "fire", "rope"],
  /** In the second winter the last gate stands open. */
  later: Thing[] = [...all, "grill"];

export const chapters: Chapter[] = [
  {
    title: "The river",
    blurb: "One net, two posts, and a lot of hungry people behind the fence.",
    levels: [
      {
        id: "first",
        name: "The first net",
        tip: "Swim round the fish with the net, and bring it to the other post.",
        has: [],
        signs: [],
        fish: 40,
        soup: 0,
        light: "morning",
        swim: 560,
        red: 0,
        stars: [45, 80],
      },
      {
        id: "rope",
        name: "More rope",
        tip: "A longer net catches twice as much. The sign is beside the left post.",
        has: [],
        signs: [["net", 60]],
        fish: 90,
        soup: 0,
        light: "noon",
        swim: 560,
        red: 0,
        stars: [85, 140],
      },
      {
        id: "hands",
        name: "A pair of hands",
        tip: "With a helper who carries, you can stay in the water.",
        has: ["net"],
        signs: [["mate", 90]],
        fish: 130,
        soup: 0,
        light: "grey",
        swim: 600,
        red: 0,
        shoal: 26,
        stars: [80, 135],
      },
      {
        id: "ice",
        name: "Under the ice",
        tip: "The red ones live under the ice. One of them is worth three.",
        has: ["net", "mate"],
        signs: [["ice", 150]],
        fish: 165,
        soup: 0,
        light: "noon",
        swim: 560,
        red: 0.42,
        stars: [90, 150],
      },
    ],
  },
  {
    title: "The kitchen",
    blurb: "Behind the gate stands a pot. Soup pays twice as much as fish.",
    levels: [
      {
        id: "gate",
        name: "Behind the gate",
        tip: "Open the gate, light the fire, and bring fish to the pot.",
        has: river,
        signs: [["kitchen", 150]],
        fish: 80,
        soup: 30,
        light: "morning",
        swim: 760,
        red: 0.25,
        stars: [85, 140],
      },
      {
        id: "stones",
        name: "Stones",
        tip: "A net round a stone hangs on it, and half of the fish get out.",
        has: kitchen,
        signs: [["belt", 120]],
        fish: 110,
        soup: 40,
        light: "noon",
        swim: 820,
        red: 0.2,
        stones: [
          [-3.2, -6.7, 0.85],
          [2.9, -5.2, 0.95],
          [-6.9, -9.6, 0.8],
          [6.5, -3.4, 0.9],
        ],
        stars: [135, 215],
      },
      {
        id: "seal",
        name: "The seal",
        tip: "Leave the seal outside. In the net it eats a third of the fish.",
        has: [...kitchen, "belt"],
        signs: [["cook", 180]],
        fish: 90,
        soup: 70,
        light: "evening",
        swim: 820,
        red: 0.25,
        seals: 1,
        stars: [125, 200],
      },
      {
        id: "drift",
        name: "Drift ice",
        tip: "The ice comes down the river and pushes you and the net.",
        has: crew,
        signs: [["fins", 200]],
        fish: 120,
        soup: 70,
        light: "grey",
        swim: 820,
        red: 0.3,
        floes: 9,
        stars: [120, 190],
      },
    ],
  },
  {
    title: "The big fire",
    blurb: "Longer nights, more people, and one gate that nobody has ever seen open.",
    levels: [
      {
        id: "lantern",
        name: "By lantern",
        tip: "At night the fish follow your lantern. Take them along before you close the net.",
        has: [...crew, "fins"],
        signs: [["fire", 200]],
        fish: 100,
        soup: 100,
        light: "night",
        swim: 520,
        red: 0.3,
        stars: [135, 215],
      },
      {
        id: "shoal",
        name: "The great shoal",
        tip: "The river is nearly empty. Wait for the big shoal, and be there in time.",
        has: [...crew, "fins", "fire"],
        signs: [["rope", 250]],
        fish: 130,
        soup: 90,
        light: "morning",
        swim: 170,
        red: 0.15,
        shoal: 17,
        stars: [140, 230],
      },
      {
        id: "storm",
        name: "Storm",
        tip: "The stream pulls everything to the waterfall. Start further up.",
        has: all,
        signs: [],
        fish: 169,
        soup: 110,
        light: "storm",
        swim: 820,
        red: 0.3,
        stream: 1.5,
        seals: 1,
        stars: [110, 180],
      },
      {
        id: "last",
        name: "The last gate",
        tip: "In the ad this gate stays shut. Feed everybody, and then open it.",
        has: all,
        signs: [["grill", 500]],
        fish: 150,
        soup: 110,
        light: "evening",
        swim: 820,
        red: 0.35,
        stones: [
          [-1.8, -6.2, 0.9],
          [4.8, -10.5, 1.05],
        ],
        seals: 1,
        stars: [180, 290],
      },
    ],
  },
  {
    title: "What the gulls know",
    blurb:
      "The next winter. A storm took half of the camp, and the river is nearly empty. But somebody up there sees more than you.",
    levels: [
      {
        id: "gulls",
        name: "Gulls",
        tip: "Where the gulls circle, a shoal comes up a moment later. Be there with the net.",
        has: [...crew, "fins", "grill"],
        signs: [["fire", 200]],
        fish: 110,
        soup: 60,
        light: "morning",
        swim: 50,
        red: 0.1,
        gulls: {
          every: 20,
          stay: 7,
          shown: true,
          n: 130,
          at: [
            [4, -8.6],
            [-4.6, -9],
            [-1, -4.4],
            [3.6, -9],
          ],
        },
        stars: [195, 290],
      },
      {
        id: "between",
        name: "Between the stones",
        tip: "The shoal feeds beside a stone. Go round the fish, not round the stone.",
        has: [...crew, "fins", "fire", "grill"],
        signs: [["rope", 250]],
        fish: 130,
        soup: 60,
        light: "noon",
        swim: 50,
        red: 0.1,
        stones: [
          [0.6, -6, 1],
          [5.6, -5, 0.9],
        ],
        gulls: {
          every: 18,
          stay: 8,
          n: 130,
          at: [
            [3.6, -8.6],
            [-2, -3.8],
            [-4.4, -9],
          ],
        },
        stars: [175, 260],
      },
      {
        id: "little",
        name: "The little ones",
        tip: "Little fish take the room of the big ones. Keep their clouds out of the net.",
        has: later,
        signs: [],
        fish: 150,
        soup: 80,
        light: "grey",
        swim: 420,
        red: 0.25,
        little: [
          [-4.8, -4.6, 16],
          [0.2, -7.6, 18],
        ],
        stars: [150, 240],
      },
      {
        id: "near",
        name: "Near and far",
        tip: "One shoal near, one far out. The far one is bigger, and the way is long.",
        has: later,
        signs: [],
        fish: 140,
        soup: 70,
        light: "evening",
        swim: 40,
        red: 0.1,
        gulls: {
          every: 18,
          stay: 7,
          n: 130,
          at: [
            [-1.8, -3.6],
            [3.8, -9],
            [-4.4, -9],
          ],
        },
        stars: [165, 250],
      },
    ],
  },
  {
    title: "The old one",
    blurb: "Everybody in the camp has seen it once. Nobody has had it in the net.",
    levels: [
      {
        id: "jelly",
        name: "Violet bells",
        tip: "One jellyfish in the net spoils half of it. They drift by: find the gap.",
        has: later,
        signs: [],
        fish: 150,
        soup: 80,
        light: "noon",
        swim: 480,
        red: 0.3,
        jelly: 8,
        stars: [160, 240],
      },
      {
        id: "old",
        name: "The old one",
        tip: "It sees you and swims off. Go far round it, and close the net behind it.",
        has: later,
        signs: [],
        fish: 140,
        soup: 80,
        light: "morning",
        swim: 260,
        red: 0.15,
        old: true,
        stars: [150, 230],
      },
      {
        id: "beside",
        name: "Side by side",
        tip: "The shoal comes up right beside the little ones. Take the one and leave the other.",
        has: later,
        signs: [],
        fish: 140,
        soup: 80,
        light: "evening",
        swim: 80,
        red: 0.15,
        gulls: {
          every: 18,
          stay: 8,
          n: 140,
          at: [
            [3.4, -8.4],
            [-1.6, -4],
            [-4.2, -9.2],
          ],
        },
        little: [
          [0.2, -7, 18],
          [-5.2, -5.6, 16],
        ],
        stars: [135, 210],
      },
      {
        id: "great",
        name: "The long way home",
        tip: "Gulls, stones, the stream, and the old one somewhere below.",
        has: later,
        signs: [],
        fish: 169,
        soup: 110,
        light: "storm",
        swim: 110,
        red: 0.1,
        stream: 0.8,
        old: true,
        stones: [[-3.6, -6.4, 0.9]],
        gulls: {
          every: 18,
          stay: 9,
          n: 150,
          at: [
            [3.6, -8.4],
            [-0.6, -4.2],
            [-4.4, -9.6],
          ],
        },
        stars: [165, 260],
      },
    ],
  },
];
export const days: Day[] = chapters.flatMap((c) => c.levels);
/** What the ad shows. Nobody can play it. */
export const AD: Day = { ...days[0], id: "ad", light: "noon", fish: 169 };
