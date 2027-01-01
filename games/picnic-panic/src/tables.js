// The tables: where the trails run, where the plates stand, and who comes when.
//   ways   the trails: `in` leads to the cake. With `out` the thieves leave that way instead of turning round
//   air    the lines the wasps fly along
//   waves  who, how many, how many seconds apart, from which second on, and on which trail ("turns" takes them all in turn)
//   from   the wave from which on a bottle can be bought
//   tune   numbers that differ from TUNE in rules.js
//   set    bottles that stand there from the start
//   one    only one bottle of every kind
//   stand  the plate that is a high cake stand: who stands there reaches further
import { curve } from "./trails.js";

/* the first table: everything about it stays as it was */
const CAKE_TABLE = {
  id: "cake",
  name: "The first picnic",
  cake: [118, 552],
  coins: 110,
  plates: [
    [115, 170],
    [190, 170],
    [265, 170],
    [135, 300],
    [212, 300],
    [289, 300],
    [72, 430],
    [147, 430],
    [222, 430],
    [295, 430],
    [255, 494],
  ],
  ways: [
    {
      in: [
        [-56, 105],
        [352, 105],
        [352, 235],
        [66, 235],
        [66, 365],
        [352, 365],
        [352, 555],
        [172, 555],
      ],
    },
  ],
  air: [curve([480, 70], [120, 130], [420, 330], [140, 520])],
  waves: [
    [["ant", 9, 0.85, 0]],
    [
      ["ant", 14, 0.55, 0],
      ["runner", 5, 0.6, 6],
    ],
    [
      ["ant", 16, 0.42, 0],
      ["beetle", 3, 1.8, 3],
      ["runner", 6, 0.4, 10],
    ],
    [
      ["wasp", 5, 1.1, 0],
      ["runner", 12, 0.4, 4],
      ["ant", 16, 0.35, 8],
    ],
    [
      ["ant", 34, 0.26, 0],
      ["beetle", 6, 1.2, 4],
    ],
    [
      ["runner", 18, 0.3, 0],
      ["wasp", 10, 0.6, 4],
      ["ant", 26, 0.25, 8],
      ["beetle", 4, 1, 10],
    ],
    [
      ["beetle", 9, 0.9, 0],
      ["ant", 36, 0.22, 3],
      ["stag", 1, 1, 9],
    ],
    [
      ["ant", 34, 0.24, 0],
      ["runner", 16, 0.3, 5],
      ["raccoon", 1, 1, 7],
      ["wasp", 12, 0.6, 12],
      ["beetle", 6, 1, 14],
    ],
  ],
};
/* on the other tables a thumb helps, but the bottles have to do the work, and shells stay hard */
const HARDER = { grow: 1.8, thumb: 0.35, heavy: 1.5, armor: 0.9 };
const ALL = { ketchup: 1, popcorn: 1, slushie: 1, mustard: 1 };
const TABLES = [
  CAKE_TABLE,
  {
    id: "fork",
    name: "The fork",
    say: "The ants take turns: one left, one right",
    cake: [210, 574],
    coins: 170,
    from: { ketchup: 1, popcorn: 1, slushie: 2, mustard: 4 },
    tune: { ...HARDER, hp: 0.36, grow: 2.05 },
    price: { mustard: 170 },
    plates: [
      [332, 131],
      [142, 262],
      [278, 262],
      [210, 318],
      [142, 366],
      [278, 366],
      [122, 500],
      [298, 500],
    ],
    ways: [
      {
        in: [
          [-56, 95],
          [210, 95],
          [210, 180],
          [66, 180],
          [66, 428],
          [210, 428],
          [210, 522],
        ],
        sign: [44, 100],
      },
      {
        in: [
          [-56, 95],
          [210, 95],
          [210, 180],
          [354, 180],
          [354, 428],
          [210, 428],
          [210, 522],
        ],
      },
    ],
    air: [curve([476, 90], [300, 200], [120, 300], [190, 540])],
    waves: [
      [["ant", 12, 0.8, 0, "turns"]],
      [
        ["ant", 16, 0.5, 0, "turns"],
        ["runner", 8, 0.6, 6, "turns"],
      ],
      [
        ["ant", 20, 0.4, 0, "turns"],
        ["beetle", 6, 1.4, 3, "turns"],
      ],
      [
        ["runner", 22, 0.35, 0, "turns"],
        ["beetle", 6, 1.2, 5, "turns"],
        ["ant", 16, 0.35, 8, "turns"],
      ],
      [
        ["ant", 40, 0.25, 0, "turns"],
        ["beetle", 7, 1.2, 4, "turns"],
        ["wasp", 6, 1, 6],
      ],
      [
        ["stag", 2, 1.5, 0, "turns"],
        ["ant", 36, 0.25, 3, "turns"],
        ["runner", 20, 0.3, 8, "turns"],
      ],
    ],
  },
  {
    id: "wasps",
    name: "Wasps for lunch",
    say: "Wasps don't care about honey. Popcorn and slushies never reach them",
    cake: [226, 556],
    coins: 230,
    from: { ketchup: 1, mustard: 1, popcorn: 2, slushie: 3 },
    tune: { ...HARDER, hp: 0.35 },
    price: { mustard: 170 },
    plates: [
      [112, 190],
      [338, 188],
      [150, 300],
      [299, 290],
      [232, 396],
      [350, 410],
      [55, 505],
      [107, 386],
      [330, 520],
    ],
    ways: [
      {
        in: [
          [-56, 425],
          [118, 425],
          [118, 556],
          [168, 556],
        ],
        sign: [44, 425],
      },
    ],
    air: [
      [
        [476, 90],
        [250, 510],
      ],
      [
        [-56, 110],
        [212, 510],
      ],
    ],
    airSigns: [
      [368, 110],
      [58, 104],
    ],
    waves: [
      [["wasp", 6, 1.3, 0, 0]],
      [
        ["wasp", 5, 1.2, 0, 1],
        ["ant", 8, 0.7, 5],
      ],
      [
        ["wasp", 10, 0.8, 0, "turns"],
        ["runner", 6, 0.6, 5],
        ["beetle", 4, 1.3, 7],
      ],
      [
        ["wasp", 10, 0.6, 0, 0],
        ["ant", 24, 0.35, 3],
        ["beetle", 9, 1, 4],
      ],
      [
        ["wasp", 22, 0.45, 0, "turns"],
        ["runner", 16, 0.35, 5],
        ["beetle", 10, 0.9, 5],
      ],
      [
        ["wasp", 28, 0.35, 0, "turns"],
        ["stag", 1, 1, 1],
        ["ant", 16, 0.3, 6],
        ["beetle", 8, 0.9, 8],
      ],
    ],
  },
  {
    id: "door",
    name: "The back door",
    say: "Whoever has a slice leaves by the back door",
    cake: [212, 402],
    coins: 170,
    from: ALL,
    tune: { ...HARDER, hp: 0.58 },
    price: { mustard: 170 },
    plates: [
      [112, 170],
      [196, 170],
      [280, 170],
      [142, 316],
      [220, 316],
      [332, 281],
      [284, 474],
      [200, 486],
    ],
    ways: [
      {
        in: [
          [-56, 105],
          [352, 105],
          [352, 235],
          [70, 235],
          [70, 402],
          [152, 402],
        ],
        out: [
          [272, 402],
          [352, 402],
          [352, 522],
          [476, 522],
        ],
        sign: [44, 110],
      },
    ],
    air: [curve([476, 90], [120, 130], [420, 250], [250, 372])],
    waves: [
      [["ant", 12, 0.75, 0]],
      [
        ["runner", 12, 0.6, 0],
        ["ant", 8, 0.6, 5],
      ],
      [
        ["ant", 22, 0.35, 0],
        ["beetle", 4, 1.6, 3],
      ],
      [
        ["runner", 30, 0.28, 0],
        ["beetle", 4, 1.4, 4],
        ["wasp", 6, 1, 6],
      ],
      [
        ["stag", 1, 1, 0],
        ["ant", 36, 0.25, 2],
        ["runner", 10, 0.4, 9],
      ],
      [
        ["raccoon", 1, 1, 0],
        ["runner", 26, 0.3, 3],
        ["beetle", 9, 1, 5],
        ["wasp", 6, 0.8, 9],
      ],
    ],
  },
  {
    id: "sides",
    name: "Left or right?",
    say: "Bottles move for free. The sign shows the side",
    cake: [210, 566],
    coins: 110,
    from: { ketchup: 1, popcorn: 2, slushie: 2, mustard: 3 },
    tune: { ...HARDER, hp: 0.42, grow: 1.95, pay: 0.7 },
    price: { mustard: 170 },
    set: [
      ["ketchup", 1, 4],
      ["ketchup", 1, 5],
    ],
    plates: [
      [78, 168],
      [118, 304],
      [82, 446],
      [84, 540],
      [342, 168],
      [302, 304],
      [338, 446],
      [336, 540],
    ],
    ways: [
      {
        in: [
          [-56, 105],
          [150, 105],
          [150, 234],
          [48, 234],
          [48, 376],
          [156, 376],
          [156, 522],
        ],
        sign: [44, 110],
      },
      {
        in: [
          [476, 105],
          [270, 105],
          [270, 234],
          [372, 234],
          [372, 376],
          [264, 376],
          [264, 522],
        ],
        sign: [376, 110],
      },
    ],
    air: [curve([476, 60], [120, 90], [330, 330], [210, 530])],
    airSigns: [[210, 104]],
    waves: [
      [["ant", 12, 0.7, 0, 0]],
      [
        ["ant", 14, 0.5, 0, 1],
        ["runner", 8, 0.5, 5, 1],
      ],
      [
        ["ant", 20, 0.35, 0, 0],
        ["beetle", 5, 1.4, 3, 0],
      ],
      [
        ["runner", 20, 0.35, 0, 1],
        ["beetle", 7, 1.2, 4, 1],
        ["wasp", 7, 1, 5],
      ],
      [
        ["ant", 34, 0.25, 0, 0],
        ["stag", 1, 1, 4, 0],
        ["wasp", 9, 0.8, 6],
      ],
      [
        ["ant", 30, 0.28, 0, 1],
        ["beetle", 6, 1, 3, 1],
        ["raccoon", 1, 1, 2, 1],
        ["wasp", 8, 0.8, 10],
      ],
    ],
  },
  {
    id: "pretzel",
    name: "The pretzel",
    say: "Only five plates. Which one sees the most honey?",
    cake: [216, 552],
    coins: 170,
    from: ALL,
    tune: { ...HARDER, hp: 1, grow: 1.93, pay: 1.25 },
    price: { mustard: 170 },
    plates: [
      [210, 172],
      [112, 276],
      [299, 290],
      [210, 386],
      [142, 478],
    ],
    ways: [
      {
        in: [
          [-56, 112],
          [66, 112],
          [352, 424],
          [352, 140],
          [68, 424],
          [68, 552],
          [160, 552],
        ],
        sign: [44, 114],
      },
    ],
    air: [curve([476, 90], [300, 330], [420, 400], [240, 520])],
    waves: [
      [["ant", 12, 0.7, 0]],
      [
        ["runner", 14, 0.5, 0],
        ["ant", 8, 0.5, 5],
      ],
      [
        ["beetle", 7, 1.3, 0],
        ["ant", 14, 0.4, 3],
      ],
      [
        ["ant", 40, 0.22, 0],
        ["runner", 10, 0.4, 6],
        ["beetle", 7, 1, 3],
        ["wasp", 7, 0.9, 8],
      ],
      [
        ["stag", 1, 1, 0],
        ["beetle", 16, 0.8, 2],
      ],
      [
        ["ant", 30, 0.25, 0],
        ["raccoon", 1, 1, 3],
        ["runner", 24, 0.3, 6],
        ["beetle", 12, 0.8, 4],
        ["wasp", 8, 0.8, 10],
      ],
    ],
  },
  {
    id: "own",
    name: "Each to their own",
    say: "Shells on the right, legs on the left",
    cake: [212, 566],
    coins: 220,
    from: ALL,
    tune: { ...HARDER, hp: 0.7 },
    price: { mustard: 170 },
    plates: [
      [112, 170],
      [196, 170],
      [280, 170],
      [128, 300],
      [212, 300],
      [332, 416],
      [264, 418],
      [122, 446],
      [390, 470],
    ],
    ways: [
      {
        in: [
          [-56, 105],
          [352, 105],
          [352, 235],
          [64, 235],
          [64, 566],
          [152, 566],
        ],
        sign: [44, 110],
      },
      {
        in: [
          [476, 366],
          [180, 366],
          [180, 470],
          [334, 470],
          [334, 566],
          [272, 566],
        ],
        sign: [376, 366],
      },
    ],
    air: [curve([476, 90], [120, 130], [420, 330], [230, 530])],
    waves: [
      [
        ["ant", 10, 0.7, 0, 0],
        ["beetle", 2, 2, 2, 1],
      ],
      [
        ["runner", 14, 0.5, 0, 0],
        ["beetle", 4, 1.6, 2, 1],
      ],
      [
        ["ant", 26, 0.35, 0, 0],
        ["beetle", 7, 1.3, 2, 1],
      ],
      [
        ["runner", 26, 0.3, 0, 0],
        ["stag", 1, 1, 2, 1],
        ["wasp", 6, 1, 6],
      ],
      [
        ["ant", 40, 0.25, 0, 0],
        ["beetle", 14, 0.9, 2, 1],
        ["wasp", 8, 0.8, 7],
      ],
      [
        ["runner", 30, 0.3, 0, 0],
        ["ant", 20, 0.3, 6, 0],
        ["stag", 2, 5, 2, 1],
        ["beetle", 6, 1, 6, 1],
      ],
    ],
  },
  {
    id: "birthday",
    name: "Grandmother's birthday",
    say: "Two trails, wasps and two back doors. Read the signs",
    cake: [210, 344],
    coins: 260,
    from: ALL,
    tune: { ...HARDER, hp: 0.25 },
    price: { mustard: 220 },
    plates: [
      [84, 165],
      [210, 165],
      [336, 165],
      [118, 288],
      [210, 252],
      [302, 288],
      [132, 494],
      [212, 575],
      [300, 505],
      [322, 400],
    ],
    ways: [
      {
        in: [
          [-56, 105],
          [150, 105],
          [150, 226],
          [48, 226],
          [48, 348],
          [152, 348],
        ],
        out: [
          [172, 380],
          [146, 436],
          [62, 436],
          [62, 556],
          [-56, 556],
        ],
        sign: [44, 110],
      },
      {
        in: [
          [476, 105],
          [270, 105],
          [270, 226],
          [372, 226],
          [372, 348],
          [268, 348],
        ],
        out: [
          [248, 380],
          [274, 452],
          [372, 452],
          [372, 556],
          [476, 556],
        ],
        sign: [376, 110],
      },
    ],
    air: [curve([476, 420], [330, 620], [20, 560], [170, 350])],
    airSigns: [[380, 474]],
    waves: [
      [["ant", 14, 0.6, 0, 0]],
      [
        ["runner", 14, 0.5, 0, 1],
        ["ant", 10, 0.5, 4, 0],
      ],
      [
        ["ant", 20, 0.4, 0, "turns"],
        ["beetle", 6, 1.3, 2, 0],
      ],
      [
        ["wasp", 8, 0.8, 0],
        ["ant", 24, 0.3, 4, 1],
      ],
      [
        ["stag", 1, 1, 0, 0],
        ["runner", 26, 0.3, 3, 1],
      ],
      [
        ["ant", 44, 0.22, 0, "turns"],
        ["wasp", 10, 0.6, 5],
        ["beetle", 8, 1, 6, 1],
      ],
      [
        ["raccoon", 2, 1, 0, "turns"],
        ["ant", 30, 0.28, 3, "turns"],
        ["runner", 16, 0.35, 8, "turns"],
        ["wasp", 10, 0.6, 12],
      ],
    ],
  },
  {
    id: "brolly",
    name: "Under the umbrella",
    say: "Under an umbrella nobody gets wet. Tap it, and it shuts",
    cake: [338, 330],
    coins: 220,
    from: ALL,
    tune: { ...HARDER, hp: 1.15 },
    price: { mustard: 200 },
    plates: [
      [127, 180],
      [127, 290],
      [127, 400],
      [127, 500],
      [242, 180],
      [242, 300],
      [242, 420],
      [290, 490],
    ],
    ways: [
      {
        in: [
          [-56, 560],
          [70, 560],
          [70, 120],
          [185, 120],
          [185, 555],
          [352, 555],
          [352, 392],
        ],
        sign: [44, 480],
      },
    ],
    air: [curve([-56, 250], [120, 60], [330, 130], [318, 330])],
    airSigns: [[44, 200]],
    waves: [
      [["ant", 14, 0.6, 0]],
      [
        ["brolly", 1, 1, 0],
        ["ant", 16, 0.35, 0.5],
      ],
      [
        ["brolly", 3, 3, 0],
        ["ant", 26, 0.35, 0.5],
        ["wasp", 2, 1.5, 6],
      ],
      [
        ["brolly", 4, 2.5, 0],
        ["runner", 16, 0.35, 1],
        ["beetle", 4, 1.2, 6],
        ["wasp", 4, 1.2, 9],
      ],
      [
        ["brolly", 6, 1.8, 0],
        ["ant", 40, 0.22, 0.5],
        ["beetle", 6, 1, 6],
        ["wasp", 5, 1, 8],
      ],
      [
        ["brolly", 8, 1.5, 0],
        ["ant", 50, 0.2, 0.5],
        ["raccoon", 1, 1, 4],
        ["beetle", 7, 1, 8],
        ["wasp", 7, 0.9, 12],
      ],
    ],
  },
  {
    id: "four",
    name: "One of each",
    say: "Only one bottle of every kind. Where does it stand best?",
    cake: [210, 574],
    coins: 220,
    from: ALL,
    /* with so few bottles a quick thumb would win alone, so here it gets stronger more slowly */
    tune: { ...HARDER, hp: 0.52, thumb: 0.15 },
    price: { mustard: 170 },
    one: true,
    plates: [
      [60, 178],
      [118, 335],
      [60, 492],
      [360, 178],
      [302, 335],
      [360, 492],
    ],
    ways: [
      {
        in: [
          [-56, 105],
          [126, 105],
          [126, 250],
          [46, 250],
          [46, 420],
          [126, 420],
          [126, 574],
          [152, 574],
        ],
        sign: [44, 300],
      },
      {
        in: [
          [476, 105],
          [294, 105],
          [294, 250],
          [374, 250],
          [374, 420],
          [294, 420],
          [294, 574],
          [268, 574],
        ],
        sign: [376, 300],
      },
    ],
    air: [curve([476, 250], [300, 60], [60, 260], [205, 530])],
    airSigns: [[210, 130]],
    waves: [
      [["ant", 14, 0.6, 0, 0]],
      [["runner", 16, 0.45, 0, 1]],
      [
        ["ant", 24, 0.35, 0, "turns"],
        ["beetle", 4, 1.3, 3, 0],
      ],
      [
        ["wasp", 8, 0.8, 0],
        ["runner", 20, 0.3, 4, 1],
      ],
      [
        ["beetle", 9, 0.9, 0, 0],
        ["ant", 30, 0.25, 2, 1],
      ],
      [
        ["raccoon", 1, 1, 0, 1],
        ["ant", 36, 0.22, 3, 0],
        ["wasp", 10, 0.6, 8],
        ["beetle", 6, 1, 8, 1],
      ],
    ],
  },
  {
    id: "stand",
    name: "The cake stand",
    say: "From up there one sees much further. But only one can stand there",
    cake: [80, 262],
    coins: 220,
    from: ALL,
    tune: { ...HARDER, hp: 1, armor: 1.3 },
    price: { ketchup: 60, popcorn: 70, mustard: 230 },
    stand: 0,
    plates: [
      [210, 330],
      [144, 226],
      [276, 226],
      [276, 434],
      [144, 434],
      [210, 115],
      [210, 562],
    ],
    ways: [
      {
        in: [
          [-56, 160],
          [340, 160],
          [340, 500],
          [80, 500],
          [80, 330],
        ],
        sign: [44, 100],
      },
    ],
    air: [curve([476, 330], [300, 250], [300, 120], [120, 240])],
    airSigns: [[384, 300]],
    waves: [
      [["ant", 14, 0.6, 0]],
      [
        ["ant", 12, 0.35, 0],
        ["runner", 8, 0.35, 5],
      ],
      [
        ["ant", 20, 0.3, 0],
        ["wasp", 5, 1, 4],
      ],
      [
        ["beetle", 7, 1, 0],
        ["runner", 20, 0.3, 3],
      ],
      [
        ["ant", 30, 0.25, 0],
        ["wasp", 9, 0.7, 4],
        ["beetle", 6, 1, 7],
      ],
      [
        ["raccoon", 1, 1, 0],
        ["ant", 36, 0.22, 3],
        ["beetle", 7, 0.9, 6],
        ["wasp", 9, 0.7, 10],
        ["runner", 20, 0.25, 14],
      ],
    ],
  },
];
export { TABLES };
