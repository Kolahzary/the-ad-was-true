// The five ages: names, colours and our own little icons, used on gates, badges and in the menu.
import type { Age, Place } from "./sim";

export const NAMES = ["", "Caveman", "Gladiator", "Knight", "Biker", "Robot"];
/** The same on a gate, where they stand in capitals. */
export const SHOUT = ["", "CAVEMAN", "GLADIATOR", "KNIGHT", "BIKER", "ROBOT"];
export const COLORS = ["", "#c9853f", "#d9453b", "#7f93b5", "#2f9e6b", "#7a55d6"];
/** What you hear in your head when the right age meets its obstacle. */
export const WORDS = ["", "SMASH!", "SLASH!", "BLOCKED!", "VROOOM!", "BZZZT!"];
export const BLUE = "#2f8bff",
  ORANGE = "#ff8a1f",
  GREEN = "#3ddc5a";
export interface World {
  name: Place;
  sky: string[];
  ground: string[];
  road: string[];
  edge: string;
  hill: string;
  fog: string;
  wall: string[];
  beast: "lion" | "scorpion" | "bear" | "wolf" | "dragon";
  shot: "arrow" | "spear" | "snowball" | "fire arrow" | "fireball";
  pit: string;
  laser: string;
  hint: string;
  beats: string[];
}
/** A world for every three levels. beats: what each age does to this world's five obstacles. */
export const WORLDS: World[] = [
  {
    name: "Meadow",
    edge: "#c98a48",
    hill: "#5fb06a",
    hint: "",
    sky: ["#4fb4ff", "#a8e0ff", "#ffe3b8"],
    ground: ["#86cf57", "#7cc64f"],
    road: ["#f3d9a0", "#eccb8b"],
    fog: "#ffe3b8",
    wall: ["#8d8579", "#a39a8c"],
    beast: "lion",
    shot: "arrow",
    pit: "#2f8fe0",
    laser: "#ff3b4e",
    beats: ["", "smash the rocks", "fight the lion", "block the arrows", "jump the river", "walk through the lasers"],
  },
  {
    name: "Desert",
    edge: "#a8643a",
    hill: "#d9a04c",
    hint: "Gates slide here. Aim well, or dodge them!",
    sky: ["#ff9d5c", "#ffc98a", "#ffe9c2"],
    ground: ["#efc56a", "#e6ba5d"],
    road: ["#d99a62", "#cf8e57"],
    fog: "#ffe9c2",
    wall: ["#d9a45b", "#c98f48"],
    beast: "scorpion",
    shot: "spear",
    pit: "#a9772f",
    laser: "#19c3b1",
    beats: [
      "",
      "smash the barrels",
      "fight the scorpion",
      "block the spears",
      "jump the quicksand",
      "walk through the lasers",
    ],
  },
  {
    name: "Snow",
    edge: "#7fa6d6",
    hill: "#cfe0f5",
    hint: "Dodge the snowballs!",
    sky: ["#6f9fd8", "#b9d6f2", "#eef6ff"],
    ground: ["#f4f9ff", "#e6f0fb"],
    road: ["#b9d3ee", "#aac7e6"],
    fog: "#eef6ff",
    wall: ["#9fe2ff", "#c8efff"],
    beast: "bear",
    shot: "snowball",
    pit: "#12456e",
    laser: "#3f7bff",
    beats: [
      "",
      "smash the ice",
      "fight the polar bear",
      "block the snowballs",
      "jump the crack",
      "walk through the lasers",
    ],
  },
  {
    name: "Night",
    edge: "#4b4680",
    hill: "#1d2a55",
    hint: "These gates swap. Look twice!",
    sky: ["#0d1240", "#2b2a6e", "#6a4a8c"],
    ground: ["#2f5c56", "#29524d"],
    road: ["#6f6a9e", "#66618f"],
    fog: "#6a4a8c",
    wall: ["#a86b32", "#8f5826"],
    beast: "wolf",
    shot: "fire arrow",
    pit: "#05060f",
    laser: "#39ff7a",
    beats: [
      "",
      "smash the crates",
      "fight the wolf",
      "block the fire arrows",
      "jump the hole",
      "walk through the lasers",
    ],
  },
  {
    name: "Volcano",
    edge: "#5c3f45",
    hill: "#35202c",
    hint: "Red circle? A rock lands there!",
    sky: ["#3a0f1e", "#8e2b2b", "#ff8a3d"],
    ground: ["#4a3440", "#412d39"],
    road: ["#8a6a6a", "#7f6060"],
    fog: "#ff8a3d",
    wall: ["#3b2a33", "#5a3b3b"],
    beast: "dragon",
    shot: "fireball",
    pit: "#ff5a14",
    laser: "#ffd23f",
    beats: [
      "",
      "smash the lava rocks",
      "fight the dragon",
      "block the fireballs",
      "jump the lava",
      "walk through the lasers",
    ],
  },
];
export const inPlace = (name: Place) => WORLDS.find((w) => w.name === name)!;
const INK = "#1b2340";

/** A coin: blue with arrows up takes you forward in time, orange with arrows down takes you back. */
export const coin = (g: CanvasRenderingContext2D, forward: boolean, x: number, y: number, r: number) => {
  g.save();
  g.translate(x, y);
  g.scale(r / 50, r / 50);
  g.lineJoin = g.lineCap = "round";
  g.beginPath();
  g.arc(0, 0, 45, 0, 7);
  g.fillStyle = INK;
  g.fill();
  g.beginPath();
  g.arc(0, 0, 38, 0, 7);
  g.fillStyle = forward ? BLUE : ORANGE;
  g.fill();
  g.beginPath();
  g.arc(0, 0, 32, 3.6, 5.2);
  g.strokeStyle = "#ffffffaa";
  g.lineWidth = 5;
  g.stroke();
  if (!forward) g.rotate(Math.PI);
  for (const cy of [2, 20])
    for (const [w, c] of [
      [17, INK],
      [10, "#fff"],
    ] as [number, string][]) {
      g.beginPath();
      g.moveTo(-17, cy);
      g.lineTo(0, cy - 17);
      g.lineTo(17, cy);
      g.lineWidth = w;
      g.strokeStyle = c;
      g.stroke();
    }
  g.restore();
};
export const tick = (g: CanvasRenderingContext2D, x: number, y: number, r: number) => {
  g.save();
  g.translate(x, y);
  g.scale(r / 50, r / 50);
  g.lineJoin = g.lineCap = "round";
  g.beginPath();
  g.arc(0, 0, 45, 0, 7);
  g.fillStyle = INK;
  g.fill();
  g.beginPath();
  g.arc(0, 0, 38, 0, 7);
  g.fillStyle = GREEN;
  g.fill();
  for (const [w, c] of [
    [20, INK],
    [12, "#fff"],
  ] as [number, string][]) {
    g.beginPath();
    g.moveTo(-18, 1);
    g.lineTo(-5, 15);
    g.lineTo(19, -14);
    g.lineWidth = w;
    g.strokeStyle = c;
    g.stroke();
  }
  g.restore();
};
/** An arrow to the left (-1) or to the right (1): your side is over there. */
export const side = (g: CanvasRenderingContext2D, to: number, x: number, y: number, r: number) => {
  g.save();
  g.translate(x, y);
  g.scale((r / 50) * to, r / 50);
  g.lineJoin = "round";
  g.beginPath();
  for (const [px, py] of [
    [43, 0],
    [5, -37],
    [5, -16],
    [-40, -16],
    [-40, 16],
    [5, 16],
    [5, 37],
  ])
    g.lineTo(px, py);
  g.closePath();
  g.lineWidth = 13;
  g.strokeStyle = INK;
  g.stroke();
  g.fillStyle = GREEN;
  g.fill();
  g.restore();
};
/** What to look for, painted on the road behind the runner: forward (1), back (-1), or just right (0). Never like a coin. */
export const sign = (g: CanvasRenderingContext2D, way: number, x: number, y: number, r: number) => {
  g.save();
  g.translate(x, y);
  g.scale(r / 50, (r / 50) * (way < 0 ? -1 : 1));
  g.lineJoin = g.lineCap = "round";
  g.beginPath();
  for (const [px, py] of way
    ? [
        [0, -42],
        [40, 2],
        [17, 2],
        [17, 42],
        [-17, 42],
        [-17, 2],
        [-40, 2],
      ]
    : [
        [-40, 6],
        [-26, -8],
        [-10, 8],
        [26, -30],
        [40, -16],
        [-10, 36],
      ])
    g.lineTo(px, py);
  g.closePath();
  g.lineWidth = 13;
  g.strokeStyle = INK;
  g.stroke();
  g.fillStyle = way > 0 ? BLUE : way < 0 ? ORANGE : GREEN;
  g.fill();
  g.restore();
};
const url = (size: number, f: (g: CanvasRenderingContext2D, r: number) => void) => {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  f(c.getContext("2d")!, size / 2);
  return c.toDataURL();
};
export const coinUrl = (forward: boolean) => url(96, (g, r) => coin(g, forward, r, r, r));

/** Draws the icon of an age in a box of size r*2 around (x, y). */
export const icon = (g: CanvasRenderingContext2D, age: Age, x: number, y: number, r: number) => {
  g.save();
  g.translate(x, y);
  g.scale(r / 50, r / 50);
  g.lineWidth = 7;
  g.strokeStyle = INK;
  g.lineJoin = g.lineCap = "round";
  const shape = (color: string, f: () => void) => {
    g.beginPath();
    f();
    g.fillStyle = color;
    g.stroke();
    g.fill();
  };
  if (age === 1) {
    // club
    g.rotate(0.7);
    shape("#b97a3c", () => {
      g.moveTo(-6, 40);
      g.lineTo(6, 40);
      g.lineTo(18, -22);
      g.quadraticCurveTo(0, -50, -18, -22);
      g.closePath();
    });
    shape("#f4e4c4", () => g.arc(-5, -20, 5, 0, 7));
    shape("#f4e4c4", () => g.arc(7, -8, 4, 0, 7));
  } else if (age === 2) {
    // gladiator helmet: brush crest, round dome, dark T-shaped opening
    shape("#e8463c", () => {
      g.moveTo(-42, -8);
      g.quadraticCurveTo(-34, -54, 8, -48);
      g.quadraticCurveTo(38, -42, 42, -10);
      g.lineTo(24, -14);
      g.quadraticCurveTo(0, -40, -26, -12);
      g.closePath();
    });
    shape("#f2c14e", () => {
      g.moveTo(-30, 40);
      g.lineTo(-30, 4);
      g.arc(0, 4, 30, Math.PI, 0);
      g.lineTo(30, 40);
      g.lineTo(9, 30);
      g.lineTo(-9, 30);
      g.closePath();
    });
    shape(INK, () => {
      g.rect(-20, -2, 40, 9);
      g.rect(-5, 4, 10, 24);
    });
  } else if (age === 3) {
    // shield
    shape("#dfe7f5", () => {
      g.moveTo(-34, -36);
      g.lineTo(34, -36);
      g.quadraticCurveTo(36, 20, 0, 42);
      g.quadraticCurveTo(-36, 20, -34, -36);
    });
    shape("#3f6fd8", () => {
      g.rect(-7, -28, 14, 54);
      g.rect(-24, -14, 48, 14);
    });
  } else if (age === 4) {
    // motorbike
    for (const wx of [-28, 28]) {
      shape("#39415f", () => g.arc(wx, 18, 17, 0, 7));
      shape("#cfd6e6", () => g.arc(wx, 18, 5, 0, 7));
    }
    shape("#2fc07a", () => {
      g.moveTo(-34, -4);
      g.lineTo(0, -8);
      g.lineTo(14, -22);
      g.lineTo(28, -20);
      g.lineTo(24, 8);
      g.lineTo(-12, 12);
      g.closePath();
    });
    g.beginPath();
    g.moveTo(16, -24);
    g.lineTo(8, -36);
    g.stroke();
  } else {
    // robot head
    g.beginPath();
    g.moveTo(0, -28);
    g.lineTo(0, -42);
    g.stroke();
    shape("#ff6b5e", () => g.arc(0, -42, 7, 0, 7));
    shape("#cfd6e6", () => g.roundRect(-34, -28, 68, 62, 14));
    for (const ex of [-15, 15]) shape("#39e0ff", () => g.arc(ex, -4, 9, 0, 7));
    shape("#39415f", () => g.rect(-18, 16, 36, 8));
  }
  g.restore();
};

export const iconUrl = (age: Age) => url(96, (g, r) => icon(g, age, r, r, r * 0.9));
export const sideUrl = (to: number) => url(96, (g, r) => side(g, to, r, r, r));
export const tickUrl = () => url(96, (g, r) => tick(g, r, r, r));
