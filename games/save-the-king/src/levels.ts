// The levels, five chapters of five. Every number here was set with the simulated players in test.mjs: run `node test.mjs table`.
import type { Level } from "./rules";
const B = "blue", Y = "yellow", R = "red", G = "green", P = "purple";

export const chapters: { title: string; blurb: string; levels: Level[] }[] = [
  { title: "Too hot", blurb: "Blue puts out the fire. Yellow opens the locks.", levels: [
    { id: "small-fire", name: "Small fire", colours: [B, Y, G, P], goals: [{ c: Y, n: 27 }], dangers: { fire: { from: 0.25, rate: 0.0065 } }, stars: [40, 60], fresh: ["blue", "yellow"], tip: "Fire near him? Match blue. Then yellow." },
    { id: "no-more-heat", name: "No more heat", colours: [B, Y, G, R], goals: [{ c: Y, n: 42 }], dangers: { fire: { from: 0.3, rate: 0.0095 } }, stars: [50, 70], fresh: ["heat"], tip: "Red feeds the fire. Leave it alone." },
    { id: "four-in-a-row", name: "Four in a row", colours: [B, Y, P, R], goals: [{ c: Y, n: 42 }], dangers: { fire: { from: 0.3, rate: 0.0095 } }, stars: [55, 75], fresh: ["barrel"], tip: "Keep a blue barrel for when it gets hot." },
    { id: "door-on-fire", name: "Door on fire", colours: [B, Y, G, R], goals: [{ c: B, n: 27 }, { c: Y, n: 42 }], dangers: { fire: { from: 0.3, rate: 0.0105 } }, stars: [65, 95], fresh: ["order"], tip: "The way out has steps now. Do them in order." },
    { id: "send-in-the-jester", name: "Send in the jester", colours: [B, Y, P, R], goals: [{ c: Y, n: 30 }, { c: B, n: 18 }, { c: Y, n: 27 }], dangers: { fire: { from: 0.35, rate: 0.008 } }, stars: [85, 115], fresh: ["jester"], tip: "Five in a row calls the jester." },
  ] },
  { title: "Too wet", blurb: "Green plugs the leak and lets the water drain.", levels: [
    { id: "small-leak", name: "Small leak", colours: [B, Y, G, P], goals: [{ c: Y, n: 42 }], dangers: { water: { from: 0.2, rate: 0.0125 } }, stars: [50, 70], fresh: ["green"], tip: "Green stops the leak for a few seconds." },
    { id: "mind-the-gap", name: "Mind the gap", colours: [Y, G, P, R], goals: [{ c: G, n: 27 }, { c: Y, n: 36 }], dangers: { water: { from: 0.3, rate: 0.022 } }, stars: [55, 75], fresh: ["bridge"], tip: "Bridge first, then the lock." },
    { id: "fire-and-water", name: "Fire and water", colours: [B, Y, G, P], goals: [{ c: Y, n: 54 }], dangers: { fire: { from: 0.25, rate: 0.013 }, water: { from: 0.2, rate: 0.0115 } }, stars: [60, 85], fresh: ["spill"], tip: "The water you pour has to go somewhere." },
    { id: "deep-end", name: "Deep end", colours: [B, Y, G, R], goals: [{ c: G, n: 27 }, { c: Y, n: 45 }], dangers: { fire: { from: 0.2, rate: 0.0065 }, water: { from: 0.35, rate: 0.0075 } }, stars: [75, 105] },
    { id: "steam-bath", name: "Steam bath", colours: [B, Y, G, R], goals: [{ c: Y, n: 24 }, { c: B, n: 18 }, { c: G, n: 18 }, { c: Y, n: 27 }], dangers: { fire: { from: 0.35, rate: 0.0065 }, water: { from: 0.35, rate: 0.0065 } }, stars: [90, 120] },
  ] },
  { title: "Too cold", blurb: "Red keeps him warm, and thaws what is frozen.", levels: [
    { id: "cold-feet", name: "Cold feet", colours: [B, Y, R, P], goals: [{ c: Y, n: 42 }], dangers: { frost: { from: 0.25, rate: 0.016 } }, stars: [55, 75], fresh: ["red"], tip: "Now red is what he needs." },
    { id: "frozen-shut", name: "Frozen shut", colours: [G, Y, R, P], goals: [{ c: R, n: 27 }, { c: Y, n: 33 }], dangers: { frost: { from: 0.3, rate: 0.018 } }, stars: [65, 85], fresh: ["thaw"], tip: "Thaw the door, then open it." },
    { id: "cold-snap", name: "Cold snap", colours: [B, Y, R, G], goals: [{ c: Y, n: 48 }], dangers: { frost: { from: 0.45, rate: 0.017 } }, icy: true, stars: [70, 95], fresh: ["ice"], tip: "Keep him warm and the board stays free." },
    { id: "fire-and-ice", name: "Fire and ice", colours: [B, Y, R, G], goals: [{ c: Y, n: 24 }, { c: R, n: 18 }, { c: Y, n: 24 }], dangers: { fire: { from: 0.25, rate: 0.0075 }, frost: { from: 0.3, rate: 0.0095 } }, icy: true, stars: [70, 95], tip: "Red warms him, and the fire too." },
    { id: "ice-water", name: "Ice water", colours: [G, Y, R, P], goals: [{ c: R, n: 21 }, { c: G, n: 27 }, { c: Y, n: 36 }], dangers: { water: { from: 0.3, rate: 0.014 }, frost: { from: 0.35, rate: 0.014 } }, icy: true, stars: [80, 110] },
  ] },
  { title: "Too low", blurb: "Purple pushes the spiked ceiling back up.", levels: [
    { id: "low-ceiling", name: "Low ceiling", colours: [B, Y, G, P], goals: [{ c: Y, n: 45 }], dangers: { roof: { from: 0.25, rate: 0.017 } }, stars: [55, 75], fresh: ["purple"], tip: "It drops a notch every few seconds." },
    { id: "heavy-gate", name: "Heavy gate", colours: [R, Y, G, P], goals: [{ c: Y, n: 21 }, { c: P, n: 36 }], dangers: { roof: { from: 0.35, rate: 0.0205 } }, stars: [70, 100], fresh: ["gate"], tip: "Purple lifts the gate as well." },
    { id: "falling-stones", name: "Falling stones", colours: [B, Y, R, P], goals: [{ c: Y, n: 54 }], dangers: { roof: { from: 0.35, rate: 0.016 } }, stony: true, stars: [75, 105], fresh: ["stone"], tip: "Match next to a stone to break it." },
    { id: "hot-and-low", name: "Hot and low", colours: [B, Y, R, P], goals: [{ c: B, n: 24 }, { c: Y, n: 42 }], dangers: { fire: { from: 0.25, rate: 0.009 }, roof: { from: 0.3, rate: 0.009 } }, stony: true, stars: [70, 95] },
    { id: "sinking-cellar", name: "Sinking cellar", colours: [G, Y, R, P], goals: [{ c: P, n: 21 }, { c: Y, n: 18 }, { c: G, n: 18 }, { c: Y, n: 27 }], dangers: { water: { from: 0.35, rate: 0.0125 }, roof: { from: 0.35, rate: 0.0125 } }, stony: true, stars: [80, 110] },
  ] },
  { title: "Too much", blurb: "Everything he was afraid of, at the same time.", levels: [
    { id: "three-problems", name: "Three problems", colours: [B, Y, G, P], goals: [{ c: Y, n: 36 }, { c: B, n: 18 }, { c: Y, n: 30 }], dangers: { fire: { from: 0.2, rate: 0.0135 }, water: { from: 0.2, rate: 0.0115 }, roof: { from: 0.2, rate: 0.0115 } }, stars: [75, 105] },
    { id: "bad-weather", name: "Bad weather", colours: [B, Y, G, R], goals: [{ c: G, n: 21 }, { c: R, n: 21 }, { c: Y, n: 39 }], dangers: { fire: { from: 0.2, rate: 0.0065 }, water: { from: 0.25, rate: 0.0065 }, frost: { from: 0.25, rate: 0.0065 } }, icy: true, stars: [75, 100] },
    { id: "five-colours", name: "Five colours", colours: [B, Y, G, R, P], goals: [{ c: P, n: 15 }, { c: Y, n: 15 }, { c: G, n: 12 }, { c: Y, n: 12 }], dangers: { fire: { from: 0.2, rate: 0.004 }, frost: { from: 0.2, rate: 0.0053 }, roof: { from: 0.2, rate: 0.0053 } }, stars: [90, 125], fresh: ["five"], tip: "All five colours are on the board now." },
    { id: "last-stairs", name: "Last stairs", colours: [B, Y, G, R, P], goals: [{ c: P, n: 12 }, { c: Y, n: 12 }, { c: R, n: 9 }, { c: Y, n: 12 }], dangers: { water: { from: 0.25, rate: 0.008 }, frost: { from: 0.25, rate: 0.0075 }, roof: { from: 0.25, rate: 0.0075 } }, icy: true, stony: true, stars: [100, 135] },
    { id: "everything-at-once", name: "All at once", colours: [B, Y, G, R, P], goals: [{ c: B, n: 12 }, { c: Y, n: 12 }, { c: G, n: 12 }, { c: Y, n: 12 }], dangers: { fire: { from: 0.2, rate: 0.0045 }, water: { from: 0.2, rate: 0.0045 }, frost: { from: 0.2, rate: 0.0045 }, roof: { from: 0.2, rate: 0.0045 } }, icy: true, stony: true, stars: [100, 135], tip: "He is counting on you. Loudly." },
  ] },
];
export const levels = chapters.flatMap((c) => c.levels);
/** The game deals these first boards in turn, so every one of them can be tested. */
export const BOARDS = 6;
