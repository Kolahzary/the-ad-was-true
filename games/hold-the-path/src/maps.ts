// The maps: where the path runs, where the orc forts stand, and what can be built where.
// Units: x from -9 to 9, y from 0 (our castle) upwards to the orc camp. `s` is the distance walked along the path.
export type Build = "barracks" | "tower" | "cannon" | "wall" | "mine" | "smith";
export interface Theme {
  ground: string;
  ground2: string;
  path: string;
  path2: string;
  edge: string;
  sea: string;
  sky: string;
  tree: string;
  tree2: string;
  rock: string;
}
export interface MapDef {
  id: string;
  name: string;
  hint: string;
  theme: Theme;
  line: [number, number][];
  forts: number[];
  /** what, how far along the path (0..1), and how many forts must have fallen first */
  sites: [Build, number, number][];
  /** which orcs come: [kind, share, from which fort on] */
  foes: [string, number, number][];
  power: number;
  par: number;
}
const SNOW: Theme = {
  ground: "#f3f9ff",
  ground2: "#dcebf8",
  path: "#b5cfe6",
  path2: "#a3c1dc",
  edge: "#8fd3ea",
  sea: "#2f6f9f",
  sky: "#bfe3f5",
  tree: "#2f7d6b",
  tree2: "#f4fbff",
  rock: "#8d9db0",
};
const MEADOW: Theme = {
  ground: "#a5d96a",
  ground2: "#93cb58",
  path: "#e6c98d",
  path2: "#d8b777",
  edge: "#f3e2ae",
  sea: "#2f9fc4",
  sky: "#b9ecf5",
  tree: "#2f9a4a",
  tree2: "#54bd5c",
  rock: "#98a3ab",
};
const DESERT: Theme = {
  ground: "#f2cf86",
  ground2: "#e8bf70",
  path: "#d79a58",
  path2: "#c98a49",
  edge: "#fbe7b4",
  sea: "#22a5a8",
  sky: "#ffe6bd",
  tree: "#4f9a4c",
  tree2: "#79b757",
  rock: "#c07b50",
};
const SWAMP: Theme = {
  ground: "#7fa36b",
  ground2: "#6f935e",
  path: "#a08c68",
  path2: "#8f7b58",
  edge: "#5f8a72",
  sea: "#3a6470",
  sky: "#b7cfc0",
  tree: "#3d6b4b",
  tree2: "#5a8a57",
  rock: "#6d7a72",
};
const LAVA: Theme = {
  ground: "#6b5a6d",
  ground2: "#5d4d60",
  path: "#a08a90",
  path2: "#8f7a81",
  edge: "#ff9a3d",
  sea: "#d2451e",
  sky: "#f0b48a",
  tree: "#3b2f45",
  tree2: "#57455f",
  rock: "#40364a",
};

export const MAPS: MapDef[] = [
  {
    id: "snow",
    name: "Snow bend",
    hint: "Stand on a blue pad to pay for it.",
    theme: SNOW,
    power: 0,
    par: 300,
    line: [
      [2, -3],
      [1, 4],
      [-4, 11],
      [3, 20],
      [-3, 29],
      [1, 37],
    ],
    forts: [0.52, 1],
    sites: [
      ["barracks", 0.1, 0],
      ["tower", 0.24, 0],
      ["tower", 0.36, 0],
      ["mine", 0.16, 0],
      ["cannon", 0.34, 0],
      ["barracks", 0.52, 1],
      ["tower", 0.64, 1],
      ["cannon", 0.8, 1],
    ],
    foes: [["grunt", 1, 0]],
  },
  {
    id: "meadow",
    name: "Green valley",
    hint: "Runners are fast. A wall slows them down.",
    theme: MEADOW,
    power: 1,
    par: 390,
    line: [
      [-3, -3],
      [-3, 4],
      [4, 12],
      [-4, 21],
      [4, 31],
      [-3, 41],
      [0, 47],
    ],
    forts: [0.4, 0.72, 1],
    sites: [
      ["barracks", 0.08, 0],
      ["tower", 0.17, 0],
      ["wall", 0.24, 0],
      ["mine", 0.12, 0],
      ["cannon", 0.28, 0],
      ["smith", 0.2, 0],
      ["barracks", 0.42, 1],
      ["tower", 0.52, 1],
      ["cannon", 0.56, 1],
      ["tower", 0.76, 2],
      ["cannon", 0.86, 2],
    ],
    foes: [
      ["grunt", 3, 0],
      ["runner", 1, 0],
    ],
  },
  {
    id: "desert",
    name: "Dry canyon",
    hint: "Thieves steal the coins you leave lying around.",
    theme: DESERT,
    power: 2,
    par: 450,
    line: [
      [3, -3],
      [4, 5],
      [-4, 13],
      [4, 22],
      [-4, 31],
      [3, 40],
      [-1, 48],
    ],
    forts: [0.38, 0.7, 1],
    sites: [
      ["barracks", 0.07, 0],
      ["tower", 0.16, 0],
      ["mine", 0.11, 0],
      ["cannon", 0.27, 0],
      ["wall", 0.22, 0],
      ["smith", 0.19, 0],
      ["barracks", 0.42, 1],
      ["tower", 0.5, 1],
      ["wall", 0.56, 1],
      ["cannon", 0.58, 1],
      ["tower", 0.76, 2],
      ["cannon", 0.86, 2],
    ],
    foes: [
      ["grunt", 4, 0],
      ["runner", 1, 0],
      ["thief", 0.35, 1],
      ["brute", 0.4, 1],
    ],
  },
  {
    id: "swamp",
    name: "Old swamp",
    hint: "Orc archers hit from far away. Help your soldiers reach them.",
    theme: SWAMP,
    power: 2.6,
    par: 460,
    line: [
      [0, -3],
      [-4, 5],
      [3, 13],
      [4, 22],
      [-4, 30],
      [-3, 39],
      [4, 47],
      [1, 54],
    ],
    forts: [0.36, 0.68, 1],
    sites: [
      ["barracks", 0.07, 0],
      ["tower", 0.14, 0],
      ["cannon", 0.24, 0],
      ["mine", 0.1, 0],
      ["wall", 0.2, 0],
      ["smith", 0.17, 0],
      ["barracks", 0.38, 1],
      ["tower", 0.46, 1],
      ["cannon", 0.55, 1],
      ["mine", 0.42, 1],
      ["tower", 0.72, 2],
      ["barracks", 0.7, 2],
      ["cannon", 0.86, 2],
    ],
    foes: [
      ["grunt", 4, 0],
      ["archer", 1.2, 0],
      ["runner", 1, 1],
      ["brute", 0.6, 1],
    ],
  },
  {
    id: "lava",
    name: "Orc homeland",
    hint: "Everything they have, all at once.",
    theme: LAVA,
    power: 3.2,
    par: 550,
    line: [
      [-2, -3],
      [4, 5],
      [-4, 14],
      [4, 24],
      [-4, 34],
      [4, 44],
      [-3, 53],
      [0, 59],
    ],
    forts: [0.32, 0.6, 1],
    sites: [
      ["barracks", 0.06, 0],
      ["tower", 0.12, 0],
      ["tower", 0.21, 0],
      ["cannon", 0.22, 0],
      ["mine", 0.09, 0],
      ["wall", 0.15, 0],
      ["smith", 0.14, 0],
      ["barracks", 0.34, 1],
      ["tower", 0.4, 1],
      ["wall", 0.44, 1],
      ["cannon", 0.5, 1],
      ["mine", 0.37, 1],
      ["barracks", 0.64, 2],
      ["tower", 0.72, 2],
      ["cannon", 0.86, 2],
    ],
    foes: [
      ["grunt", 4, 0],
      ["runner", 1, 0],
      ["archer", 1, 0],
      ["thief", 0.5, 0],
      ["brute", 0.9, 0],
    ],
  },
];
