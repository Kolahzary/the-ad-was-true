// Every word that is something. What it looks like, about 40 wide with the middle at 0, and what happens if a scene has no better idea.
import { C, critter, curve, done, line, oval, poly, rod, box, words } from "./art.ts";
import type { G } from "./art.ts";
/** food is eaten, a beast walks away, drop falls on his foot, noise wakes people, wear goes on his head, big lands next to him,
    look is looked at, guest is somebody who comes by (`who` in LOOKS), act is something he does. */
export type Kind = "food" | "beast" | "drop" | "noise" | "wear" | "big" | "look" | "guest" | "act";
export interface Thing {
  kind: Kind;
  say: string;
  draw: (g: G, t: number) => void;
  who?: string;
  /** Another word for the same thing. It counts once. */
  same?: string;
  /** In another language: the English thing whose film and place in the hands it has. */
  like?: string;
  /** For a new drawing. How it sits on the head: across, down, size, turn. */
  worn?: [number, number, number, number];
  /** For a new drawing, or for somebody with his arms up: the size in the small picture, and how far down it stands there. */
  small?: { s: number; y: number };
}
type Draw = Thing["draw"];
const ears: Draw = (g) => {
  curve(g, "M-8 14C-16 2 -14 -18 2 -18C16 -18 16 -2 8 4C4 8 6 18 -2 18C-6 18 -8 16 -8 14Z", 0, 0, C.skin);
  curve(g, "M-6 -2C-6 -12 8 -12 8 -4C8 2 0 2 0 8");
};
const leaf = (g: G, x: number, y: number, r: number, turn: number, c = C.green) => {
  oval(g, x, y, r, r * 0.45, turn);
  done(g, c, 1.8);
};
const sign =
  (t: string): Draw =>
  (g) => {
    rod(g, [0, 0, 0, 20], C.woodL, 3);
    box(g, -19, -20, 38, 24, 5);
    done(g, C.cream);
    words(g, t, 0, -1, 20, C.ink, 0);
  };
const wavy = (g: G, y: number, c: string) => {
  curve(g, `M-22 ${y}Q-16 ${y - 7} -11 ${y}T0 ${y}T11 ${y}T22 ${y}V18H-22Z`, 0, 0, c);
};
const boat: Draw = (g) => {
  curve(g, "M-34 -6C-20 2 20 2 34 -6C30 10 20 12 0 12C-20 12 -30 10 -34 -6Z", 0, 0, C.redD);
  line(g, [-20, 5, 20, 5], C.woodL, 3);
};
const round = (g: G, c: string) => {
  oval(g, 0, 0, 18);
  done(g, c);
};
const T = (kind: Kind, say: string, draw: Draw, more: Partial<Thing> = {}): Thing => ({ kind, say, draw, ...more });
const guest = (who: string, say: string): Thing => T("guest", say, () => {}, { who });
const act = (say: string, draw: Draw = () => {}): Thing => T("act", say, draw);
const also = (same: string): Thing => ({ ...THINGS[same], same });
const THINGS: Record<string, Thing> = {
  KEY: T("look", "A key, and no lock for it.", (g) => {
    rod(g, [-4, 0, 18, 0], C.gold, 3.4);
    rod(g, [12, 0, 12, 7], C.gold, 3);
    rod(g, [18, 0, 18, 8], C.gold, 3);
    oval(g, -11, 0, 8);
    done(g, C.gold);
    oval(g, -11, 0, 3);
    done(g, C.ink, 0);
  }),
  SKY: T("look", "A bit of sky. He had missed it.", (g, t) => {
    box(g, -24, -18, 48, 36, 4);
    done(g, "#8fd0f5", 3);
    oval(g, 11, -7, 6);
    done(g, C.gold, 1.6);
    for (const x of [-12, -4, 3]) (oval(g, x + Math.sin(t) * 3, 6, 7, 5), done(g, "#fff", 0));
  }),
  SAW: T("look", "Nothing here to saw.", (g) => {
    curve(g, "M-8 -8L24 -3V3L20 7L16 4L12 8L8 5L4 9L0 6L-4 10L-8 7Z", 0, 0, C.ironL);
    box(g, -22, -10, 15, 19, 5);
    done(g, C.wood);
    oval(g, -15, 0, 3, 4);
    done(g, C.ink, 0);
  }),
  WASP: T("beast", "Bzzz!", (g, t) => {
    for (const s of [-1, 1]) {
      oval(g, -2, -12 - s * Math.sin(t * 40) * 3, 6, 10, s * 0.5);
      done(g, "#e4f6ff", 1.6);
    }
    oval(g, 0, 0, 14, 9);
    done(g, C.gold);
    line(g, [-4, -8, -4, 8], C.ink, 3.6);
    line(g, [3, -8, 3, 8], C.ink, 3.6);
    line(g, [-14, 0, -20, 2], C.ink, 3);
    oval(g, 9, -2, 1.8);
    done(g, C.ink, 0);
  }),
  PAW: T("look", "A paw. It waves.", (g) => {
    rod(g, [0, 22, 0, 6], "#a9744c", 13);
    oval(g, 0, 0, 13, 11);
    done(g, "#a9744c");
    for (const x of [-9, 0, 9]) (oval(g, x, -10 - (x ? 0 : 3), 5), done(g, "#a9744c", 2));
    oval(g, 0, 1, 5, 4);
    done(g, "#7a4a2e", 0);
  }),
  SPA: T("act", "Ahh. Five minutes, then on with it.", (g, t) => {
    box(g, -26, -8, 52, 24, [4, 4, 14, 14]);
    done(g, C.cream);
    for (let i = 0; i < 6; i++) (oval(g, -19 + i * 8, -10 + Math.sin(t * 2 + i) * 1.5, 6), done(g, "#e4f6ff", 1.6));
  }),
  ROPE: T("look", "A good rope. But where to?", (g) => {
    for (let i = 0; i < 4; i++) (oval(g, 0, 9 - i * 6, 17, 7), done(g, i % 2 ? C.woodL : "#d9a566"));
    oval(g, 0, -9, 7, 2.6);
    done(g, C.woodD, 1.6);
    rod(g, [14, 9, 20, 18], C.woodL, 3.4);
  }),
  PEAR: T("food", "Juicy. It opens no doors.", (g) => {
    curve(g, "M0 -16C8 -16 7 -6 11 0C18 12 10 20 0 20C-10 20 -18 12 -11 0C-7 -6 -8 -16 0 -16Z", 0, 0, "#c6d84a");
    line(g, [0, -16, 2, -23], C.ink, 3);
    leaf(g, 8, -21, 7, -0.4);
  }),
  OPERA: { ...T("guest", "LAAAAA!", () => {}), who: "singer" },
  APE: T("beast", "Two hands, two feet, and all four can climb.", (g, t) => {
    const s = Math.sin(t * 12) * 3;
    for (const q of [-1, 1]) rod(g, [q * 10, -26, q * 19, -12, q * 15, -2 + q * s], C.brown, 5);
    for (const q of [-6, 6]) rod(g, [q, -10, q, 0], C.brown, 5);
    oval(g, 0, -18, 13, 14);
    done(g, C.brown);
    for (const q of [-12, 12]) (oval(g, q, -38, 5), done(g, "#e2b48a", 2));
    oval(g, 0, -38, 12, 11);
    done(g, C.brown);
    oval(g, 0, -35, 8.5, 7);
    done(g, "#e2b48a", 1.6);
    for (const q of [-3.5, 3.5]) (oval(g, q, -39, 1.7), done(g, C.ink, 0));
    line(g, [-3, -33, 0, -32, 3, -33], C.ink, 1.8);
  }),
  OAR: T("look", "An oar. The water is missing.", (g) => {
    g.rotate(0.6);
    rod(g, [0, -26, 0, 12], C.woodL, 4);
    oval(g, 0, 17, 7, 11);
    done(g, C.wood);
  }),
  PEA: T("food", "One pea. Lunch.", (g) => {
    oval(g, 0, 4, 7);
    done(g, C.green);
    oval(g, -2, 2, 1.8);
    done(g, "#d6f0b0", 0);
  }),
  EAR: T("look", "He listens. Somebody snores.", ears),
  BONE: T("look", "A bone. He isn't that hungry.", (g) => {
    g.rotate(-0.4);
    for (const x of [-15, 15]) for (const y of [-5, 5]) (oval(g, x, y, 6.5), done(g, C.cream));
    box(g, -15, -4.5, 30, 9, 3);
    done(g, C.cream, 0);
    line(g, [-10, -5, 10, -5]);
    line(g, [-10, 5, 10, 5]);
  }),
  STONE: T("drop", "Ow! A stone.", (g) => {
    curve(g, "M-20 12C-24 -2 -12 -14 2 -14C16 -14 24 0 20 12C10 17 -10 17 -20 12Z", 0, 0, "#9a94b4");
    line(g, [-8, -4, -2, 2, -6, 6], "#6d6890", 2.4);
  }),
  NEST: T("wear", "A nest. Somebody lives in it.", (g) => {
    for (const x of [-7, 0, 7]) (oval(g, x, -4, 5, 7), done(g, "#cfeaf5", 1.8));
    curve(g, "M-20 -3C-18 16 18 16 20 -3C10 4 -10 4 -20 -3Z", 0, 0, C.wood);
    line(g, [-14, 4, 2, 9], C.woodD, 2.2);
    line(g, [0, 5, 15, 2], C.woodD, 2.2);
  }),
  NOTE: T("look", "It says: “Good luck.” Thanks.", (g) => {
    g.rotate(-0.12);
    box(g, -14, -18, 28, 36, 2);
    done(g, C.cream);
    for (const y of [-10, -3, 4]) line(g, [-8, y, 8, y], C.iron, 2);
    line(g, [-8, 11, 2, 11], C.red, 2);
  }),
  NET: T("look", "Mostly holes.", (g) => {
    rod(g, [4, 6, 20, 22], C.woodL, 3.4);
    oval(g, -6, -5, 15, 13, 0.6);
    done(g, "#ffffff66");
    for (const q of [-8, 0, 8])
      (line(g, [-6 + q, -16, -6 + q, 6], C.ink, 1.3), line(g, [-19, -5 + q, 7, -5 + q], C.ink, 1.3));
  }),
  NOSE: T("act", "It suits him.", (g) => {
    oval(g, 0, 0, 9);
    done(g, C.red);
    oval(g, -3, -3, 2.4);
    done(g, "#ffb3a8", 0);
  }),
  TOE: T("look", "A toe. He counts his own. All there.", (g) => {
    box(g, -9, -14, 18, 30, 9);
    done(g, C.skin);
    box(g, -5, -11, 10, 9, 4);
    done(g, C.pink, 1.8);
  }),
  TON: T("drop", "One ton. He had asked for it.", (g) => {
    poly(g, [-20, 16, -14, -12, 14, -12, 20, 16]);
    done(g, "#4c4a68");
    curve(g, "M-6 -12C-6 -22 6 -22 6 -12", 0, 0, null, 3.4);
    words(g, "1 t", 0, 9, 17, "#fff", 0);
  }),
  RING: T("act", "Nobody here to give it to.", (g) => {
    oval(g, 0, 4, 11);
    g.strokeStyle = C.ink;
    g.lineWidth = 7;
    g.stroke();
    g.strokeStyle = C.gold;
    g.lineWidth = 3.6;
    g.stroke();
    poly(g, [-7, -10, -4, -16, 4, -16, 7, -10, 0, -3]);
    done(g, "#a9e3f5", 2);
  }),
  SPRING: T("look", "Boing.", (g, t) => {
    const h = 5 + Math.sin(t * 8);
    for (let i = 0; i < 5; i++) rod(g, [-11, 14 - i * h, 11, 14 - i * h - h / 2], C.ironL, 3);
    box(g, -14, 14 - 5 * h - 4, 28, 6, 2);
    done(g, C.red);
  }),
  PIG: T("beast", "Oink. It has somewhere to be.", (g, t) =>
    critter(
      g,
      { c: C.pink, w: 19, h: 14, ear: "point", tail: "M0 0C-8 -4 -4 -10 -2 -5C0 0 -8 2 -9 -3", nose: "#ffc3da" },
      t,
    ),
  ),
  PIN: T("look", "A pin. Small, but it could pick a lock.", (g) => {
    g.rotate(0.7);
    line(g, [0, -12, 0, 18], C.ink, 3);
    line(g, [0, -8, 0, 16], C.ironL, 1.4);
    oval(g, 0, -13, 5);
    done(g, C.red);
  }),
  MAGNET: T("look", "Nothing here is made of iron.", (g) => {
    g.rotate(-0.3);
    curve(g, "M-17 16V-2C-17 -24 17 -24 17 -2V16H7V-2C7 -11 -7 -11 -7 -2V16Z", 0, 0, C.red);
    for (const x of [-17, 7]) (box(g, x, 8, 10, 9, 1), done(g, "#fff", 2.2));
  }),
  MAT: T("look", "It says “Welcome”. Hm.", (g) => {
    poly(g, [-24, 8, -18, -7, 18, -7, 24, 8]);
    done(g, "#b5814f");
    words(g, "HI", 0, 6, 13, C.cream, 0);
    for (let i = -3; i < 4; i++) line(g, [i * 7, 9, i * 7, 13], C.ink, 2);
  }),
  MEAT: T("food", "Not bad for a prison.", (g) => {
    g.rotate(-0.4);
    rod(g, [8, 0, 21, 0], C.cream, 5);
    for (const y of [-3, 3]) (oval(g, 22, y, 3.6), done(g, C.cream, 2));
    oval(g, -5, 0, 16, 12);
    done(g, "#c0603c");
    oval(g, -9, -3, 6, 4);
    done(g, "#e08a5c", 0);
  }),
  TEA: T("food", "A nice cup of tea. Back to work.", (g, t) => {
    curve(g, "M12 -2C22 -4 22 8 10 7", 0, 0, null, 3);
    curve(g, "M-14 -6H13C13 8 8 13 0 13C-9 13 -14 8 -14 -6Z", 0, 0, "#fff");
    oval(g, -0.5, -6, 13.5, 3.6);
    done(g, "#b5702c", 2);
    for (const x of [-5, 4])
      curve(g, `M${x} -12C${x - 4} -16 ${x + 4} -19 ${x + Math.sin(t * 3) * 2} -24`, 0, 0, null, 2, "#ffffffaa");
  }),
  GEM: T("look", "Worth a fortune. Out there.", (g) => {
    poly(g, [-17, -5, -9, -15, 9, -15, 17, -5, 0, 16]);
    done(g, "#5ad0d8");
    line(g, [-17, -5, 17, -5], C.ink, 1.6);
    line(g, [-6, -5, 0, 14, 6, -5, 0, -14, -6, -5], C.ink, 1.4);
  }),
  GNAT: T("beast", "Eeeeeeee.", (g, t) => {
    for (const s of [-1, 1]) (oval(g, s * 4, -5, 5, 2.5, s * Math.sin(t * 50) * 0.5), done(g, "#e4f6ff", 1.2));
    oval(g, 0, 0, 5, 3);
    done(g, C.ink, 0);
    line(g, [5, 0, 10, 3], C.ink, 1.4);
    line(g, [-2, 2, -4, 7, 2, 2, 3, 7], C.ink, 1.2);
  }),
  GATE: T("big", "Now there is one more.", (g) => {
    for (let x = -24; x <= 24; x += 9.6) rod(g, [x, -46, x, 0], C.iron, 3);
    rod(g, [-28, -38, 28, -38], C.iron, 3.4);
    rod(g, [-28, -8, 28, -8], C.iron, 3.4);
  }),
  MAN: guest("man", "“Evening.”"),
  AGENT: guest("agent", "“You never saw me.” He is gone."),
  PAL: guest("pal", "A pal! He can't stay."),
  MATE: guest("mate", "A mate! “Can't stop, sorry.”"),
  LAD: guest("lad", "“Are you a real robber?”"),
  FATHER: guest("father", "“Did you eat?”"),
  BRIDE: guest("bride", "Wrong wedding."),
  PIRATE: guest("pirate", "“Where's the ship?” He is early."),
  PAINTER: guest("painter", "“Hold still.” Four seconds. Done."),
  SUMO: guest("sumo", "The floor shakes."),
  GAME: T("act", "One round. He wins against himself.", (g) => {
    box(g, -22, -12, 44, 24, 10);
    done(g, "#7a68b8");
    rod(g, [-17, 0, -7, 0], C.ink, 2);
    rod(g, [-12, -5, -12, 5], C.ink, 2);
    for (const [x, y, c] of [
      [9, 3, C.red],
      [15, -3, C.gold],
    ] as const)
      (oval(g, x, y, 3.6), done(g, c, 1.6));
  }),
  ANT: T("beast", "It can carry fifty times its weight. Not him.", (g, t) => {
    const m = Math.sin(t * 18) * 2;
    for (const x of [-4, 1, 6])
      (line(g, [x, -5, x - 4 + m, 0], C.ink, 1.8), line(g, [x, -5, x + 4 - m, 0], C.ink, 1.8));
    for (const [x, r] of [
      [-10, 6],
      [0, 4],
      [9, 5],
    ])
      (oval(g, x, -6, r, r * 0.8), done(g, "#8a3b24", 1.8));
    line(g, [12, -9, 17, -15], C.ink, 1.8);
  }),
  LAMP: T("look", "Now he can see that nothing has changed.", (g, t) => {
    if (Math.sin(t * 3) < 2) {
      oval(g, 0, 0, 24);
      done(g, "#ffe07a55", 0);
    }
    curve(g, "M-8 -14C-8 -24 8 -24 8 -14", 0, 0, null, 3);
    box(g, -9, -15, 18, 6, 2);
    done(g, C.iron);
    box(g, -10, -9, 20, 20, 4);
    done(g, "#ffe07a");
    curve(g, "M0 -5C6 2 4 8 0 8C-4 8 -6 2 0 -5Z", 0, 0, "#ff8a3a", 1.4);
    box(g, -12, 11, 24, 6, 2);
    done(g, C.iron);
  }),
  MAP: T("look", "An arrow: “You are here.” He knew that.", (g) => {
    poly(g, [-22, -13, -8, -17, 7, -13, 22, -17, 22, 13, 7, 17, -8, 13, -22, 17]);
    done(g, "#f0dcae");
    line(g, [-8, -17, -8, 13], "#cdb47e", 2);
    line(g, [7, -13, 7, 17], "#cdb47e", 2);
    g.setLineDash([4, 5]);
    line(g, [-16, 8, -4, -4, 8, 4], C.redD, 2.4);
    g.setLineDash([]);
    words(g, "x", 14, 0, 18, C.redD, 0);
  }),
  PALM: T("big", "A palm. Now it's a holiday.", (g) => {
    curve(g, "M-4 0C-6 -20 -2 -36 4 -48L9 -46C5 -34 4 -18 7 0Z", 0, 0, C.wood);
    for (const a of [-2.8, -2.2, -0.9, -0.3, 0.3]) leaf(g, 7 + Math.cos(a) * 16, -48 + Math.sin(a) * 12, 18, a);
    for (const x of [2, 11]) (oval(g, x, -43, 4.5), done(g, C.brown, 1.8));
  }),
  MEAL: T("food", "Three courses. He is a new man.", (g) => {
    oval(g, 0, 8, 24, 7);
    done(g, "#fff");
    curve(g, "M-16 6C-16 -14 16 -14 16 6Z", 0, 0, C.ironL);
    oval(g, 0, -11, 3);
    done(g, C.gold, 1.8);
  }),
  MAPLE: T("big", "It'll need forty years.", (g) => {
    rod(g, [0, 0, 0, -26], C.brown, 6);
    for (const [x, y, r] of [
      [-12, -34, 13],
      [12, -34, 13],
      [0, -46, 15],
    ])
      (oval(g, x, y, r), done(g, "#f07a3a"));
  }),
  OIL: T("look", "A drop of oil. For what?", (g) => {
    poly(g, [-14, 14, -10, -4, 10, -4, 14, 14]);
    done(g, C.redD);
    poly(g, [-3, -4, 14, -20, 16, -17, 5, -4]);
    done(g, C.ironL, 2);
    curve(g, "M19 -13C23 -7 21 -4 19 -4C17 -4 15 -7 19 -13Z", 0, 0, C.gold, 1.4);
  }),
  PILLOW: T("act", "Just for a minute.", (g) => {
    curve(g, "M-22 -12C-10 -8 10 -8 22 -12C19 -3 19 5 22 13C10 9 -10 9 -22 13C-19 5 -19 -3 -22 -12Z", 0, 0, "#fff");
    line(g, [-13, -4, -8, 0], C.iron, 2);
    line(g, [13, 4, 8, 1], C.iron, 2);
  }),
  PILL: T("look", "He isn't ill.", (g) => {
    g.rotate(-0.6);
    box(g, -16, -8, 32, 16, 8);
    done(g, "#fff");
    box(g, -16, -8, 16, 16, [8, 0, 0, 8]);
    done(g, C.red, 2);
  }),
  OWL: T("beast", "Hoo.", (g) => {
    curve(g, "M-14 -30L-9 -24H9L14 -30V-10C14 6 -14 6 -14 -10Z", 0, 0, "#a9744c");
    for (const q of [-6, 6]) {
      oval(g, q, -18, 6);
      done(g, "#fff", 1.8);
      oval(g, q, -18, 2.4);
      done(g, C.ink, 0);
    }
    poly(g, [-3, -13, 3, -13, 0, -8]);
    done(g, C.gold, 1.4);
    line(g, [-5, 0, -5, 3, 5, 3, 5, 0], C.ink, 2);
  }),
  PLOW: T("big", "The floor was fine as it was.", (g) => {
    rod(g, [-30, -30, 0, -8, 22, -8], C.wood, 4);
    curve(g, "M0 -10C10 -8 18 -4 24 2C14 2 4 0 -4 -2Z", 0, 0, C.ironL);
    oval(g, -14, -6, 7);
    done(g, C.iron);
  }),
  LIP: T("look", "Mwah.", (g) => {
    curve(g, "M-18 0C-10 -12 -4 -9 0 -6C4 -9 10 -12 18 0C10 13 -10 13 -18 0Z", 0, 0, C.red);
    line(g, [-14, 0, 0, 2, 14, 0], C.ink, 2);
  }),
  APRON: T("wear", "An apron. He feels at home at once.", (g) => {
    curve(g, "M-8 -16H8L10 -4L17 0V20H-17V0L-10 -4Z", 0, 0, "#fff");
    box(g, -8, 4, 16, 9, 2);
    done(g, C.red, 2);
  }),
  PAN: T("noise", "Bong!", (g) => {
    g.rotate(-0.3);
    rod(g, [10, 0, 27, 0], "#4c4a68", 4);
    oval(g, -4, 0, 16);
    done(g, "#4c4a68");
    oval(g, -4, 0, 11);
    done(g, "#6d6a92", 1.6);
  }),
  SOAP: T("look", "He washes his hands. Of everything.", (g, t) => {
    box(g, -17, -8, 34, 19, 7);
    done(g, C.pink);
    words(g, "SOAP", 0, 6, 10, "#fff", 0);
    for (const [x, y, r] of [
      [-10, -14, 5],
      [2, -19, 7],
      [12, -13, 4],
    ])
      (oval(g, x, y + Math.sin(t * 3 + x) * 2, r), done(g, "#e4f6ffaa", 1.4));
  }),
  SOUP: T("food", "Hot! But good.", (g, t) => {
    curve(g, "M-19 -4H19C18 10 8 14 0 14C-8 14 -18 10 -19 -4Z", 0, 0, C.blue);
    oval(g, 0, -4, 19, 5);
    done(g, "#ff9d4a", 2.2);
    for (const x of [-6, 6])
      curve(g, `M${x} -11C${x - 4} -15 ${x + 4} -18 ${x + Math.sin(t * 3) * 2} -23`, 0, 0, null, 2, "#ffffffaa");
  }),
  PUMA: T("beast", "He holds his breath. It walks past.", (g, t) =>
    critter(g, { c: "#5a4a78", w: 24, h: 12, ear: "round", tail: "M0 0C-14 -2 -10 -20 -18 -22", legs: 11 }, t, 1.15),
  ),
  MOP: T("look", "Clean. Still not out.", (g) => {
    g.rotate(0.35);
    rod(g, [0, -30, 0, 8], C.woodL, 3.4);
    curve(g, "M-9 6H9L13 22L7 18L4 23L0 18L-4 23L-7 18L-13 22Z", 0, 0, C.cream);
  }),
  BASKET: T("wear", "Dark in here. It smells of socks.", (g) => {
    poly(g, [-21, -10, 21, -10, 17, 16, -17, 16]);
    done(g, C.wood);
    for (const y of [-2, 5, 11]) line(g, [-18, y, 18, y], C.woodD, 2.2);
    box(g, -24, -14, 48, 7, 3);
    done(g, C.woodL);
  }),
  STEAK: T("food", "Medium. Just how he likes it.", (g) => {
    curve(g, "M-19 2C-22 -12 -2 -16 10 -12C24 -8 22 8 12 12C2 16 -16 14 -19 2Z", 0, 0, "#c0483c");
    curve(g, "M-11 1C-12 -7 0 -9 7 -6C14 -3 12 4 7 6C1 8 -9 8 -11 1Z", 0, 0, "#e0705c", 0);
    oval(g, 9, -2, 4, 3);
    done(g, C.cream, 1.8);
  }),
  SKATE: T("look", "One skate. Half a good idea.", (g) => {
    curve(g, "M-13 -18H0L2 -5C10 -4 15 -2 16 5H-13Z", 0, 0, "#fff");
    line(g, [-6, -14, 0, -14], C.red, 2.4);
    for (const x of [-9, 0, 10]) (oval(g, x, 11, 4.5), done(g, C.red, 2));
  }),
  BAT: T("beast", "Flap, flap. It lives here.", (g, t) => {
    const f = Math.sin(t * 16) * 9;
    curve(
      g,
      `M0 -2C-8 -12 -16 -10 -27 ${-10 + f}C-22 0 -20 4 -14 2C-10 8 -6 4 0 8C6 4 10 8 14 2C20 4 22 0 27 ${-10 + f}C16 -10 8 -12 0 -2Z`,
      0,
      0,
      "#5a4a78",
    );
    oval(g, 0, 0, 7, 8);
    done(g, "#5a4a78");
    for (const q of [-2.4, 2.4]) (oval(g, q, -1, 1.5), done(g, C.gold, 0));
  }),
  SEAT: T("act", "Better. Now think.", (g) => {
    rod(g, [-12, 22, -12, -22], C.wood, 4);
    rod(g, [12, 22, 12, 2], C.wood, 4);
    box(g, -15, -2, 30, 7, 2);
    done(g, C.red);
    box(g, -15, -20, 6, 14, 2);
    done(g, C.red, 2);
  }),
  BEAST: T("guest", "Grrr— oh. It only wanted to say hello.", (g, t) => {
    critter(g, { c: "#7a5fc0", w: 26, h: 24, ear: "point", nose: "#ff9d4a", legs: 8 }, t, 1.2);
  }),
  STAKE: T("look", "Pointy.", (g) => {
    g.rotate(0.5);
    poly(g, [-5, -18, 5, -18, 4, 14, 0, 24, -4, 14]);
    done(g, C.wood);
  }),
  BEAK: T("wear", "Quack.", (g) => {
    curve(g, "M-12 -8C4 -10 16 -6 24 0C14 3 0 4 -12 2Z", 0, 0, C.gold);
    curve(g, "M-12 2C0 4 10 4 18 2C10 10 -4 11 -12 8Z", 0, 0, "#f0a020", 2.2);
  }),
  PENCIL: T("look", "He draws a moustache on the wall.", (g) => {
    g.rotate(0.7);
    box(g, -5, -20, 10, 32, 1);
    done(g, C.gold);
    poly(g, [-5, 12, 5, 12, 0, 23]);
    done(g, C.woodL, 2);
    poly(g, [-2, 19, 2, 19, 0, 23]);
    done(g, C.ink, 0);
    box(g, -5, -26, 10, 7, 2);
    done(g, C.pink, 2);
  }),
  PEN: T("look", "Empty. Pens always are.", (g) => {
    g.rotate(0.7);
    box(g, -4, -20, 8, 32, 3);
    done(g, C.blue);
    poly(g, [-4, 12, 4, 12, 0, 21]);
    done(g, C.ironL, 2);
    line(g, [6, -18, 6, -6], C.ink, 2.4);
  }),
  PIE: T("food", "Cherry. He leaves the plate for the guard.", (g) => {
    poly(g, [-20, 4, 20, 4, 14, 14, -14, 14]);
    done(g, C.ironL);
    curve(g, "M-22 4C-18 -12 18 -12 22 4Z", 0, 0, C.woodL);
    for (const x of [-9, 0, 9]) line(g, [x, -5, x, 0], C.redD, 3);
  }),
  ICE: T("look", "Cold. Slippery. Gone.", (g) => {
    box(g, -13, -13, 26, 26, 4);
    done(g, "#bfe8ff");
    line(g, [-7, -7, -1, -7], "#fff", 3);
    line(g, [-7, -7, -7, 1], "#fff", 3);
  }),
  PINE: T("big", "Smells like a holiday.", (g) => {
    rod(g, [0, 0, 0, -12], C.brown, 6);
    for (const [y, w] of [
      [-8, 22],
      [-24, 17],
      [-38, 12],
    ])
      (poly(g, [-w, y, w, y, 0, y - 24]), done(g, C.greenD));
  }),
  CLIP: T("look", "A paper clip. You never know.", (g) => {
    g.rotate(0.5);
    const p = "M-6 10V-9C-6 -17 7 -17 7 -9V12C7 19 -11 19 -11 11V-8";
    curve(g, p, 0, 0, null, 6);
    curve(g, p, 0, 0, null, 2.6, C.ironL);
  }),
  LICE: T("act", "Now he has lice. Well done.", (g) => {
    for (const [x, y] of [
      [-10, 0],
      [2, -6],
      [10, 5],
    ])
      (oval(g, x, y, 4, 3), done(g, C.ink, 0));
  }),
  LINE: T("look", "A straight line. Very nice.", (g) => {
    line(g, [-24, 0, 24, 0], C.ink, 4);
  }),
  BRIDGE: T("big", "A bridge over nothing.", (g) => {
    curve(g, "M-44 0V-14C-20 -26 20 -26 44 -14V0H34C24 -14 -24 -14 -34 0Z", 0, 0, "#9a94b4");
  }),
  BIRD: T("beast", "Tweet. It can leave whenever it likes.", (g, t) => {
    const f = Math.sin(t * 18) * 7;
    oval(g, 0, -10, 12, 9);
    done(g, C.blue);
    oval(g, 10, -17, 7);
    done(g, C.blue);
    poly(g, [16, -18, 24, -15, 16, -13]);
    done(g, C.gold, 1.6);
    oval(g, 12, -18, 1.6);
    done(g, C.ink, 0);
    curve(g, `M-6 -12C-12 ${-20 + f} 0 ${-24 + f} 5 -12Z`, 0, 0, "#3f7fc8", 2);
  }),
  BED: T("act", "He makes it, like at home. Then he lies down.", (g) => {
    box(g, -30, -4, 60, 9, 2);
    done(g, C.wood);
    box(g, -27, -12, 16, 9, 4);
    done(g, "#fff", 2);
    box(g, -11, -13, 39, 10, 4);
    done(g, C.red, 2);
    for (const x of [-28, 28]) line(g, [x, -16, x, 14], C.ink, 4.5);
  }),
  RIB: T("look", "He feels for his own. Nothing missing.", (g) => {
    curve(g, "M-16 -10C2 -16 18 -2 14 14", 0, 0, null, 9);
    curve(g, "M-16 -10C2 -16 18 -2 14 14", 0, 0, null, 5, C.cream);
  }),
  BRIE: T("food", "French. Very soft.", (g) => {
    poly(g, [-20, 8, 16, 10, 18, -2, -4, -12]);
    done(g, "#fff");
    poly(g, [-20, 8, 16, 10, 17, 3, -12, 0]);
    done(g, "#ffe9a8", 1.8);
  }),
  LADDER: T("big", "A ladder to the ceiling. The ceiling is shut.", (g) => {
    for (const x of [-9, 9]) rod(g, [x, 0, x, -76], C.woodL, 3.4);
    for (let y = -9; y > -76; y -= 13) rod(g, [-9, y, 9, y], C.wood, 2.4);
  }),
  ADDER: T("beast", "A snake! It is more afraid than he is.", (g, t) => {
    const s = Math.sin(t * 8) * 3,
      p = `M-26 -3Q-18 ${-12 + s} -10 -4T6 -5T17 -13`;
    curve(g, p, 0, 0, null, 10);
    curve(g, p, 0, 0, null, 6, C.green);
    oval(g, 20, -15, 7, 5.5);
    done(g, C.green);
    oval(g, 21, -17, 1.6);
    done(g, C.ink, 0);
    line(g, [27, -14, 32, -14], C.red, 2);
  }),
  LEAD: T("drop", "Lead. Heavy as lead.", (g) => {
    poly(g, [-22, 10, -15, -9, 15, -9, 22, 10]);
    done(g, "#6d6a92");
    words(g, "Pb", 0, 7, 14, "#fff", 0);
  }),
  LARD: T("food", "Pure fat. He tries it. He regrets it.", (g) => {
    box(g, -16, -10, 32, 20, 5);
    done(g, "#fff3d8");
    line(g, [-10, -4, 2, -4], "#e2cfa0", 2.4);
  }),
  CRATE: T("wear", "Nobody looks at a crate.", (g) => {
    box(g, -22, -20, 44, 40, 2);
    done(g, C.wood);
    line(g, [-20, -7, 20, -7], C.woodD, 2.4);
    line(g, [-20, 7, 20, 7], C.woodD, 2.4);
    for (const x of [-17, 17]) line(g, [x, -18, x, 18], C.ink, 2);
    words(g, "UP", 0, 5, 13, C.ink, 0);
  }),
  CARPET: T("look", "Very soft. Slightly alive.", (g, t) => {
    const s = Math.sin(t * 5) * 3;
    curve(
      g,
      `M-34 0C-20 ${-7 + s} -8 ${7 - s} 6 0C16 ${-6 + s} 26 ${4 - s} 34 0V8C26 ${12 - s} 16 ${2 + s} 6 8C-8 ${15 - s} -20 ${1 + s} -34 8Z`,
      0,
      0,
      "#c04a5c",
    );
    for (const x of [-20, 0, 20]) (oval(g, x, 4, 4, 2.4), done(g, C.gold, 0));
    for (const x of [-37, 37]) line(g, [x, 0, x, 9], C.gold, 3);
  }),
  CAT: T("beast", "It looks at him as if he were the prisoner.", (g, t) =>
    critter(g, { c: "#ff9d4a", w: 15, h: 10, ear: "point", tail: "M0 0C-10 -4 -4 -16 -11 -20" }, t),
  ),
  RAT: T("beast", "It lives here. It nods.", (g, t) =>
    critter(g, { c: "#8d88a8", w: 13, h: 8, ear: "round", tail: "M0 4C-10 6 -12 0 -20 3", nose: C.pink, legs: 4 }, t),
  ),
  CAR: T("big", "No road.", (g) => {
    curve(g, "M-32 -8C-32 -18 -20 -18 -17 -20C-12 -32 12 -32 16 -20C28 -19 33 -16 33 -8Z", 0, 0, C.red);
    curve(g, "M-11 -20C-8 -28 -2 -28 -1 -28V-20ZM3 -20V-28C8 -28 10 -25 12 -20Z", 0, 0, "#bfe8ff", 1.8);
    for (const x of [-18, 18]) (oval(g, x, -7, 8), done(g, C.ink, 0), oval(g, x, -7, 3.6), done(g, C.ironL, 0));
  }),
  CARP: T("beast", "A fish on dry land. Awkward for both.", (g, t) => {
    g.rotate(Math.sin(t * 14) * 0.25);
    oval(g, 0, -10, 18, 9);
    done(g, "#ff9d4a");
    poly(g, [-15, -10, -27, -19, -27, -1]);
    done(g, "#ff9d4a");
    oval(g, 10, -12, 2);
    done(g, C.ink, 0);
    line(g, [2, -16, 0, -10, 2, -4], C.ink, 1.8);
  }),
  CAP: T("wear", "Now he looks like the guard's nephew.", (g) => {
    curve(g, "M-15 8C-16 -12 14 -14 15 7Z", 0, 0, "#4b62b4");
    curve(g, "M4 6C14 4 24 6 27 11C18 11 10 11 4 11Z", 0, 0, C.ink, 1.6);
  }),
  TRAP: T("drop", "SNAP. He finds out how it works.", (g) => {
    box(g, -21, 2, 42, 9, 2);
    done(g, C.wood);
    curve(g, "M-14 2C-14 -14 14 -14 14 2", 0, 0, null, 3.4);
    for (const x of [-9, -3, 3, 9]) (poly(g, [x - 3, 2, x, -5, x + 3, 2]), done(g, C.ironL, 1.4));
  }),
  CAPE: T("act", "He can feel it: he can fly!", (g) => {
    curve(g, "M-9 -18H9C12 0 20 10 22 20C10 15 4 21 0 18C-4 21 -10 15 -22 20C-20 10 -12 0 -9 -18Z", 0, 0, C.redD);
    oval(g, 0, -17, 4);
    done(g, C.gold, 1.8);
  }),
  TAPE: T("look", "It sticks to everything except what it should.", (g) => {
    oval(g, 0, 0, 16);
    done(g, C.ironL);
    oval(g, 0, 0, 8);
    done(g, "#5a4a78");
    poly(g, [10, 11, 26, 15, 25, 20, 4, 15]);
    done(g, C.ironL, 2);
  }),
  CART: T("big", "One wheel squeaks. Always the same one.", (g) => {
    poly(g, [-24, -30, 24, -30, 18, -12, -18, -12]);
    done(g, C.ironL);
    rod(g, [24, -30, 32, -38], C.red, 3);
    for (const x of [-13, 13]) (oval(g, x, -5, 5), done(g, C.ink, 0));
  }),
  TAR: T("act", "Sticky. Very sticky.", (g) => {
    curve(g, "M-24 6C-22 -4 -8 -8 4 -6C18 -4 26 2 22 8C10 14 -16 14 -24 6Z", 0, 0, "#2b2440");
    oval(g, -6, 0, 5, 2);
    done(g, "#6d6a92", 0);
  }),
  ACE: T("look", "Up his sleeve, just in case.", (g) => {
    g.rotate(0.12);
    box(g, -13, -18, 26, 36, 4);
    done(g, "#fff");
    words(g, "A", -6, -5, 13, C.red, 0);
    curve(g, "M0 12C-12 3 -7 -5 0 0C7 -5 12 3 0 12Z", 0, 1, C.red, 0);
  }),
  PET: T("look", "A stone with eyes. He calls it Doug.", (g) => {
    oval(g, 0, 3, 16, 12);
    done(g, "#9a94b4");
    for (const x of [-5, 5]) (oval(g, x, -1, 4), done(g, "#fff", 1.6), oval(g, x + 1, -1, 1.6), done(g, C.ink, 0));
  }),
  FEATHER: T("look", "It tickles. Hee.", (g) => {
    g.rotate(0.5);
    curve(g, "M0 22C-2 10 -14 4 -11 -10C-9 -20 0 -26 6 -26C12 -16 12 0 2 10Z", 0, 0, "#fff");
    curve(g, "M0 24C0 6 2 -8 5 -22", 0, 0, null, 2);
  }),
  HEART: T("look", "His. He puts it back.", (g, t) => {
    const s = 1 + 0.09 * Math.sin(t * 6);
    g.scale(s, s);
    curve(g, "M0 18C-28 -2 -16 -22 0 -9C16 -22 28 -2 0 18Z", 0, 0, C.red);
    oval(g, -8, -6, 4, 3, -0.6);
    done(g, "#ffb3a8", 0);
  }),
  TREE: T("big", "A tree, indoors. Why not.", (g) => {
    rod(g, [0, 0, 0, -24], C.brown, 6);
    for (const [x, y, r] of [
      [-12, -32, 13],
      [12, -32, 13],
      [0, -45, 15],
    ])
      (oval(g, x, y, r), done(g, C.green));
  }),
  HARE: T("beast", "Late, late, late.", (g, t) =>
    critter(g, { c: "#c9a37a", w: 14, h: 10, ear: "long", tail: "M0 0C-4 -2 -5 2 -2 3", nose: C.pink }, t),
  ),
  HAT: T("wear", "Distinguished.", (g) => {
    box(g, -11, -18, 22, 22, [3, 3, 0, 0]);
    done(g, "#3a3152");
    line(g, [-11, -1, 11, -1], C.red, 4);
    box(g, -20, 3, 40, 6, 3);
    done(g, "#3a3152");
  }),
  HEATER: T("big", "Cosy.", (g, t) => {
    box(g, -21, -36, 42, 32, 5);
    done(g, C.redD);
    for (const y of [-29, -21, -13]) line(g, [-14, y, 14, y], `hsl(${32 + Math.sin(t * 8 + y) * 10} 100% 62%)`, 4);
    for (const x of [-13, 13]) line(g, [x, -4, x, 0], C.ink, 4);
  }),
  FEET: T("beast", "Two feet, going for a walk.", (g, t) => {
    for (const q of [0, 1]) {
      const s = Math.sin(t * 10 + q * 3.1);
      curve(g, "M-6 -20H4V-9C10 -9 13 -5 13 0H-6Z", q * 16 - 8 + s * 5, -Math.max(0, s) * 5, C.skin);
    }
  }),
  EARTH: T("look", "Home. It looks so peaceful from here.", (g) => {
    round(g, C.water);
    curve(
      g,
      "M-12 -8C-6 -16 2 -12 0 -6C-2 0 -8 -2 -12 -8ZM2 2C8 -4 16 0 12 8C8 14 0 10 2 2ZM-10 6C-4 4 -4 12 -8 12Z",
      0,
      0,
      C.green,
      0,
    );
  }),
  KITE: T("look", "No wind in here.", (g, t) => {
    poly(g, [0, -26, 17, -4, 0, 20, -17, -4]);
    done(g, C.red);
    poly(g, [0, -26, 17, -4, 0, -4]);
    done(g, C.gold, 1.6);
    poly(g, [0, 20, -17, -4, 0, -4]);
    done(g, C.blue, 1.6);
    curve(g, `M0 20C${6 + Math.sin(t * 5) * 4} 26 ${-6 + Math.sin(t * 5) * 4} 32 2 38`, 0, 0, null, 2.4);
  }),
  INK: T("act", "Blub. Everything is blue now.", (g) => {
    curve(g, "M-6 -14H6V-6C16 -4 16 14 14 15H-14C-16 14 -16 -4 -6 -6Z", 0, 0, "#3a4ac0");
    box(g, -8, -19, 16, 7, 2);
    done(g, C.ink, 0);
  }),
  TIE: T("wear", "For the job interview. Later.", (g) => {
    poly(g, [-6, -20, 6, -20, 3, -12, 10, 12, 0, 22, -10, 12, -3, -12]);
    done(g, C.redD);
    line(g, [-5, 2, 6, -4], C.gold, 3);
    line(g, [-7, 11, 7, 4], C.gold, 3);
  }),
  SKI: T("look", "The snow will come. In December.", (g) => {
    g.rotate(-0.35);
    curve(g, "M-28 3C-10 3 14 3 26 1C32 -1 31 -9 27 -10", 0, 0, null, 8);
    curve(g, "M-28 3C-10 3 14 3 26 1C32 -1 31 -9 27 -10", 0, 0, null, 4.4, C.blue);
    box(g, -7, -6, 13, 8, 2);
    done(g, C.gold, 2);
  }),
  SINK: T("big", "It drips. Drip. Drip.", (g, t) => {
    rod(g, [0, 0, 0, -20], "#fff", 6);
    curve(g, "M-22 -32H22C20 -18 12 -16 0 -16C-12 -16 -20 -18 -22 -32Z", 0, 0, "#fff");
    curve(g, "M8 -33V-44H-2V-39", 0, 0, null, 3.6);
    oval(g, -2, -37 + ((t * 20) % 12), 1.8, 2.4);
    done(g, C.water, 0);
  }),
  KIT: T("look", "First aid. For the foot, later.", (g) => {
    curve(g, "M-7 -11V-17H7V-11", 0, 0, null, 3);
    box(g, -19, -11, 38, 26, 4);
    done(g, "#fff");
    rod(g, [-6, 2, 6, 2], C.red, 4);
    rod(g, [0, -4, 0, 8], C.red, 4);
  }),
  TIN: T("noise", "Clatter, clatter.", (g) => {
    box(g, -12, -15, 24, 30, 4);
    done(g, C.ironL);
    box(g, -12, -7, 24, 15, 0);
    done(g, C.green, 2);
    oval(g, 0, -15, 12, 3.4);
    done(g, "#e2e8f4", 2);
  }),
  TRAIN: T("big", "No rails.", (g) => {
    box(g, -34, -34, 26, 28, 3);
    done(g, C.redD);
    box(g, -29, -29, 15, 11, 2);
    done(g, "#bfe8ff", 2);
    box(g, -10, -24, 38, 18, [2, 8, 4, 2]);
    done(g, "#3f5f9c");
    box(g, 13, -38, 10, 15, 2);
    done(g, C.iron);
    for (const x of [-24, -4, 14]) (oval(g, x, -5, 7), done(g, C.iron));
  }),
  RAIN: T("act", "Indoors. Impressive.", (g, t) => {
    for (const x of [-13, 0, 13]) (oval(g, x, -8, 11, 8), done(g, C.ironL));
    box(g, -14, -9, 28, 8, 4);
    done(g, C.ironL, 0);
    for (let i = 0; i < 4; i++)
      line(g, [-13 + i * 9, 6 + ((t * 30 + i * 5) % 12), -15 + i * 9, 11 + ((t * 30 + i * 5) % 12)], C.water, 2.4);
  }),
  PAINT: T("look", "Fresh paint. Do not touch. He touches.", (g) => {
    curve(g, "M-14 -8C-14 -22 14 -22 14 -8", 0, 0, null, 2.4);
    box(g, -15, -9, 30, 25, 2);
    done(g, C.ironL);
    oval(g, 0, -9, 15, 4);
    done(g, C.red, 2);
    curve(g, "M4 -6V4C4 8 10 8 10 4V-7Z", 0, 0, C.red, 1.6);
  }),
  ART: T("look", "He doesn't get it. He nods anyway.", (g) => {
    box(g, -22, -18, 44, 36, 2);
    done(g, C.gold, 3);
    box(g, -17, -13, 34, 26, 1);
    done(g, "#fff", 2);
    oval(g, -5, 1, 7);
    done(g, C.red, 0);
    poly(g, [0, 9, 13, 9, 7, -9]);
    done(g, C.blue, 0);
  }),
  OCEAN: T("act", "Splash! Wet feet.", (g) => {
    wavy(g, -4, C.water);
    wavy(g, 5, "#5ab4f0");
  }),
  CANOE: T("big", "A canoe, and not a drop of water.", boat),
  CANE: T("look", "He practises being old.", (g) => {
    const p = "M4 24V-12C4 -24 -12 -24 -12 -12";
    curve(g, p, 0, 0, null, 7);
    curve(g, p, 0, 0, null, 3.6, C.wood);
  }),
  CONE: T("food", "Vanilla. Life is good.", (g) => {
    poly(g, [-10, -2, 10, -2, 0, 24]);
    done(g, C.woodL);
    for (const [x, y] of [
      [-6, -7],
      [6, -7],
      [0, -15],
    ])
      (oval(g, x, y, 8), done(g, "#fff3c8"));
    oval(g, 0, -24, 3.4);
    done(g, C.red, 1.6);
  }),
  CAN: T("noise", "Clank.", (g) => {
    box(g, -11, -15, 22, 31, 4);
    done(g, C.red);
    oval(g, 0, -15, 11, 3.2);
    done(g, C.ironL, 2);
    curve(g, "M-11 2C-4 -6 4 8 11 0", 0, 0, null, 3, "#fff");
  }),
  HAM: T("food", "A whole ham. No regrets.", (g) => {
    g.rotate(-0.3);
    rod(g, [12, 0, 21, 0], C.cream, 5);
    curve(g, "M14 -5C4 -18 -20 -16 -21 0C-20 16 4 18 14 5Z", 0, 0, "#f08a8a");
    oval(g, -10, 0, 8, 10);
    done(g, "#ffc3b8", 2);
    oval(g, -10, 0, 3);
    done(g, C.cream, 1.6);
  }),
  SHARK: T("beast", "A shark. On land it's just a heavy fish.", (g, t) => {
    g.rotate(Math.sin(t * 6) * 0.05);
    curve(g, "M34 -10C20 -26 -12 -24 -26 -12L-38 -24C-36 -14 -36 -6 -38 2L-26 -6C-12 2 20 4 34 -10Z", 0, 0, "#7f93b8");
    poly(g, [-2, -22, 2, -38, 12, -21]);
    done(g, "#7f93b8");
    oval(g, 20, -13, 2);
    done(g, C.ink, 0);
    line(g, [30, -7, 24, -4, 20, -7, 16, -3], "#fff", 2.4);
  }),
  MASK: T("wear", "Nobody will ever know.", (g) => {
    curve(g, "M-19 -7C-10 -12 -4 -8 0 -5C4 -8 10 -12 19 -7C18 6 6 9 0 2C-6 9 -18 6 -19 -7Z", 0, 0, "#2b2440");
    for (const x of [-9, 9]) (oval(g, x, -2, 4, 3), done(g, "#fff", 0));
  }),
  RAM: T("beast", "It has a hard head, and an opinion.", (g, t) => {
    critter(g, { c: "#f0ece0", w: 19, h: 14, legs: 8 }, t);
    curve(g, "M12 -30C4 -40 -6 -30 2 -24C8 -20 12 -26 6 -28", 0, 0, null, 6);
    curve(g, "M12 -30C4 -40 -6 -30 2 -24C8 -20 12 -26 6 -28", 0, 0, null, 3, C.wood);
  }),
  ARK: T("big", "Two of everything, please.", (g) => {
    curve(g, "M-46 -20C-30 -14 30 -14 46 -20C42 0 30 4 0 4C-30 4 -42 0 -46 -20Z", 0, 0, C.wood);
    box(g, -24, -36, 48, 20, 2);
    done(g, C.woodL);
    poly(g, [-30, -34, 0, -52, 30, -34]);
    done(g, C.redD);
    for (const x of [-12, 12]) (oval(g, x, -26, 5), done(g, "#bfe8ff", 2));
  }),
  ARM: T("look", "A third one would be handy.", (g) => {
    rod(g, [-20, 14, -4, 4, 12, -10], C.skin, 7);
    for (const a of [-0.2, -0.8, -1.4]) rod(g, [13, -11, 13 + Math.cos(a) * 9, -11 + Math.sin(a) * 9], C.skin, 2.6);
  }),
  MARS: T("look", "Red, dusty, no guards. Tempting.", (g) => {
    round(g, "#e0704a");
    for (const [x, y, r] of [
      [-7, -5, 4],
      [6, 3, 5],
      [-4, 9, 2.6],
    ])
      (oval(g, x, y, r, r * 0.8), done(g, "#b8502f", 0));
  }),
  SAIL: T("look", "A sail, and no boat for it.", (g) => {
    rod(g, [-6, 26, -6, -28], C.wood, 3.4);
    curve(g, "M-3 -26C20 -14 24 6 20 14H-3Z", 0, 0, "#fff");
    line(g, [0, 2, 20, 2], C.red, 4);
  }),
  LAND: T("look", "Land in sight. Under his feet.", (g) => {
    curve(g, "M-30 10C-20 -8 20 -10 30 10Z", 0, 0, "#e8cf8a");
    rod(g, [2, 0, 5, -18], C.wood, 3);
    for (const a of [-2.7, -1.9, -1, -0.2]) leaf(g, 6 + Math.cos(a) * 9, -19 + Math.sin(a) * 6, 10, a);
  }),
  SAND: T("look", "He builds a very small castle.", (g) => {
    curve(g, "M-24 12C-14 10 -8 -14 0 -14C8 -14 14 10 24 12Z", 0, 0, "#e8cf8a");
    for (const [x, y] of [
      [-6, 4],
      [4, -2],
      [9, 7],
    ])
      (oval(g, x, y, 1.5), done(g, C.woodD, 0));
  }),
  SNAIL: T("beast", "It will be there by Thursday.", (g) => {
    curve(g, "M-20 0C-14 -8 10 -6 14 -14C20 -18 26 -10 20 -4C16 0 0 1 -20 0Z", 0, 0, "#e2b48a");
    oval(g, -3, -13, 11);
    done(g, C.red);
    curve(g, "M-3 -13C0 -16 4 -12 0 -9C-6 -6 -10 -14 -4 -19", 0, 0, null, 2);
    line(g, [18, -16, 20, -24], C.ink, 2);
    line(g, [22, -14, 27, -21], C.ink, 2);
  }),
  NAIL: T("look", "He'd need a hammer.", (g) => {
    g.rotate(0.6);
    poly(g, [-3, -14, 3, -14, 2, 14, 0, 22, -2, 14]);
    done(g, C.ironL);
    box(g, -8, -19, 16, 6, 2);
    done(g, C.iron, 2);
  }),
  ANCHOR: T("drop", "An anchor. Now he isn't going anywhere.", (g) => {
    rod(g, [0, -14, 0, 18], C.iron, 4);
    rod(g, [-9, -7, 9, -7], C.iron, 3.4);
    const p = "M-18 4C-16 16 -8 19 0 19C8 19 16 16 18 4";
    curve(g, p, 0, 0, null, 7.4);
    curve(g, p, 0, 0, null, 4, C.iron);
    oval(g, 0, -18, 5);
    g.lineWidth = 3.4;
    g.stroke();
  }),
  CORN: T("food", "It takes both hands and all of his face.", (g) => {
    g.rotate(0.3);
    oval(g, 0, -4, 8, 19);
    done(g, C.gold);
    for (let i = -2; i < 3; i++) line(g, [-6, -4 + i * 6, 6, -4 + i * 6], "#d98a0b", 1.6);
    leaf(g, -8, 11, 12, 1.1);
    leaf(g, 8, 11, 12, -1.1);
  }),
  HORN: T("noise", "TOOOT!", (g) => {
    curve(g, "M-22 -3H4C12 -3 16 -10 22 -14V14C16 10 12 3 4 3H-22Z", 0, 0, C.gold);
    curve(g, "M-12 3C-12 13 2 13 2 3", 0, 0, null, 3);
  }),
  ACORN: T("look", "Give it a hundred years.", (g) => {
    curve(g, "M-10 -2C-10 12 -2 16 0 20C2 16 10 12 10 -2Z", 0, 0, C.woodL);
    curve(g, "M-13 -1C-13 -14 13 -14 13 -1Z", 0, 0, C.brown);
    line(g, [0, -11, 2, -17], C.ink, 3);
  }),
  ROACH: T("beast", "It has survived worse than this.", (g, t) => {
    const m = Math.sin(t * 20) * 2;
    for (const x of [-7, 0, 7]) (line(g, [x, -5, x - 5 + m, 0], C.ink, 2), line(g, [x, -5, x + 5 - m, 0], C.ink, 2));
    oval(g, 0, -7, 14, 7);
    done(g, "#8a4a2c");
    line(g, [-10, -7, 8, -7], C.ink, 1.6);
    line(g, [12, -10, 22, -16], C.ink, 1.6);
    line(g, [12, -9, 24, -10], C.ink, 1.6);
  }),
  ARCH: T("big", "Roman, probably.", (g) => {
    curve(g, "M-26 0V-24C-26 -52 26 -52 26 -24V0H14V-22C14 -36 -14 -36 -14 -22V0Z", 0, 0, "#c9b8a0");
  }),
  SPADE: T("look", "The floor is too hard for it.", (g) => {
    g.rotate(0.3);
    rod(g, [0, -26, 0, 4], C.woodL, 3.4);
    rod(g, [-7, -27, 7, -27], C.woodL, 3.4);
    curve(g, "M-10 2H10V12C10 20 4 23 0 26C-4 23 -10 20 -10 12Z", 0, 0, C.ironL);
  }),
  SEA: T("act", "Splash! Wet feet.", (g) => {
    wavy(g, -4, C.water);
    wavy(g, 5, "#5ab4f0");
  }),
  PAD: T("look", "A frog would like it.", (g) => {
    curve(g, "M0 0L22 -5C26 10 -24 14 -24 0C-24 -14 14 -14 18 -9Z", 0, 0, C.green);
  }),
  PLANE: T("big", "No runway in here.", (g) => {
    curve(g, "M-40 -30L-32 -14C-10 -4 24 -4 36 -12C34 -22 10 -24 -8 -22L-30 -24Z", 0, 0, "#fff");
    curve(g, "M-6 -14L-22 0H-8L14 -12Z", 0, 0, C.red);
    for (const x of [0, 9, 18]) (oval(g, x, -17, 2.4), done(g, C.blue, 1.4));
  }),
  PLANET: T("look", "It pulls at his hair a little.", (g) => {
    round(g, "#b58ae0");
    curve(g, "M-26 8C-14 14 18 2 27 -9", 0, 0, null, 7);
    curve(g, "M-26 8C-14 14 18 2 27 -9", 0, 0, null, 3.6, C.gold);
  }),
  PLANT: T("look", "He waters it every day.", (g) => {
    line(g, [0, 2, 0, -14], C.greenD, 3.4);
    leaf(g, -8, -10, 10, 0.6);
    leaf(g, 8, -14, 10, -0.6);
    leaf(g, 0, -21, 8, -1.57);
    poly(g, [-12, 1, 12, 1, 8, 18, -8, 18]);
    done(g, "#d0683c");
  }),
  PLATE: T("noise", "Crash! Broken glass brings luck, they say.", (g) => {
    oval(g, 0, 0, 19);
    done(g, "#fff");
    oval(g, 0, 0, 11);
    done(g, "#e8eef8", 1.8);
  }),
  PETAL: T("look", "Loves me, loves me not.", (g) => {
    curve(g, "M0 16C-16 4 -12 -16 0 -18C12 -16 16 4 0 16Z", 0, 0, C.pink);
    curve(g, "M0 13C0 2 0 -4 2 -12", 0, 0, null, 1.6, "#d0608a");
  }),
  PLAN: T("look", "Step one: get out. Step two: see step one.", (g) => {
    box(g, -21, -15, 42, 30, 2);
    done(g, "#4a7ac8");
    line(g, [-14, 6, -14, -7, 2, -7, 2, 6], "#fff", 2);
    line(g, [2, 0, 14, 0, 11, -3], "#fff", 2);
  }),
  TEN: T("look", "Ten. Out of ten.", sign("10")),
  ONE: T("look", "One. Is the loneliest number.", sign("1")),
  THREE: T("look", "Three. Two. One. Nothing.", sign("3")),
  /* things he does */
  YES: act("He nods. Yes. Good."),
  SWAP: act("Everything is the other way up now."),
  SING: act("La la la!"),
  SPIN: act("Wheee. Oh dear."),
  GRIN: act("He grins. It helps, a little."),
  SIP: act("Slurp."),
  EAT: act("He'd love to. What?"),
  AGE: act("Suddenly he is seventy."),
  TAN: act("Nicely done on both sides."),
  LEAP: act("Hop! Same place."),
  NAP: act("Zzz. What? Where?"),
  RIDE: act("Giddy up!"),
  DIG: act("With bare hands? Ow."),
  READ: act("Chapter one. It begins in a cell."),
  RED: act("He turns red."),
  BIG: act("Big! For a moment."),
  TEAR: act("One tear. That's all they get."),
  KNIT: act("Knit one, purl one. A very small sock."),
  SIT: act("He sits. He gets up again."),
  STINK: act("Oh no. Was that him?"),
  TEAM: T("guest", "Go team!", () => {}, { who: "lad" }),
  FAT: act("One pie too many."),
};
Object.assign(THINGS, {
  KEYS: { ...THINGS.KEY, say: "Many keys, and no lock for them." },
  BONES: also("BONE"),
  STONES: also("STONE"),
  NOTES: also("NOTE"),
  TONS: also("TON"),
  PINS: also("PIN"),
  RINGS: also("RING"),
  APES: also("APE"),
  PEAS: also("PEA"),
  PADS: also("PAD"),
  MEN: also("MAN"),
  BATS: also("BAT"),
  BIRDS: also("BIRD"),
  RATS: also("RAT"),
  CARS: also("CAR"),
  HAMS: also("HAM"),
  RAMS: also("RAM"),
  ARMS: also("ARM"),
  ARKS: also("ARK"),
  SNAILS: also("SNAIL"),
  NAILS: also("NAIL"),
  SAILS: also("SAIL"),
  ISLAND: { ...THINGS.LAND, say: "An island. He is on it already." },
  KITES: also("KITE"),
  SKIS: also("SKI"),
  TIES: also("TIE"),
  NETS: also("NET"),
  TINS: also("TIN"),
  KITS: also("KIT"),
  NESTS: also("NEST"),
  ACORNS: also("ACORN"),
  SAWS: also("SAW"),
  PAWS: also("PAW"),
  WASPS: also("WASP"),
  SPAS: also("SPA"),
  MOPS: also("MOP"),
  PUMAS: also("PUMA"),
  MAPS: also("MAP"),
  SOUPS: also("SOUP"),
  KEG: undefined,
});
delete (THINGS as Record<string, unknown>).KEG;
/* ---------- since he has to go back ---------- */
const shoe = (g: G, c: string) => {
  curve(g, "M-18 -10H-6C-4 -2 4 0 14 2C20 4 20 11 18 12H-18Z", 0, 0, c);
  line(g, [-18, 13, 18, 13], C.ink, 4);
};
/** Paper with something on it. */
const sheet = (g: G, c = C.cream) => {
  box(g, -15, -19, 30, 38, 2);
  done(g, c);
};
Object.assign(THINGS, {
  LENS: T("look", "Now everything is big. Also his thumb.", (g) => {
    rod(g, [7, 8, 18, 20], C.wood, 4.4);
    oval(g, -3, -3, 14);
    done(g, "#d6f1ffcc", 3.4);
    line(g, [-10, -5, -4, -11], "#fff", 3);
  }),
  LIST: T("look", "Milk, bread, eggs. Nothing about hats.", (g) => {
    sheet(g);
    for (const y of [-11, -3, 5, 13]) {
      line(g, [-10, y, -8, y + 2, -5, y - 3], C.greenD, 2);
      line(g, [-1, y, 10, y], C.ink, 2);
    }
  }),
  TILE: T("drop", "Ow! From the roof. He'll fix it one day.", (g) => {
    curve(g, "M-16 -14H16V8C16 18 -16 18 -16 8Z", 0, 0, C.redD);
    line(g, [-10, -7, 10, -7], "#ffb39a", 2.4);
  }),
  TINSEL: T("look", "Very festive. Very late.", (g, t) => {
    for (let i = 0; i < 13; i++) {
      const x = -24 + i * 4,
        y = Math.sin(i * 0.8) * 7;
      line(g, [x - 3, y - 6, x + 3, y + 6], i % 2 ? "#ffe27a" : C.gold, 3);
      line(g, [x + 3, y - 6, x - 3, y + 6], Math.sin(t * 5 + i * 2) > 0.5 ? "#fff" : "#d98a0b", 2.4);
    }
  }),
  SILENT: act("Shh. Not a sound."),
  LISTEN: act("He listens. A clock. A tap. A neighbour."),
  TONIC: T("food", "Bitter. It must be healthy.", (g) => {
    box(g, -5, -20, 10, 10, 2);
    done(g, C.woodL);
    box(g, -11, -11, 22, 30, 5);
    done(g, "#7cc9a0");
    box(g, -11, -3, 22, 13, 0);
    done(g, C.cream, 2);
    line(g, [0, 0, 0, 7], C.red, 3);
    line(g, [-3.5, 3.5, 3.5, 3.5], C.red, 3);
  }),
  COIN: T("look", "Heads. He wins against himself.", (g) => {
    round(g, C.gold);
    oval(g, 0, 0, 12);
    done(g, "#ffde70", 1.8);
    words(g, "1", 0, 7, 19, C.ink, 0);
  }),
  NOTICE: T("look", "“It is forbidden to read this.” Too late.", (g) => {
    sheet(g, "#fff");
    words(g, "!", 0, 4, 24, C.red, 0);
    line(g, [-9, 10, 9, 10], C.ink, 2);
    line(g, [-9, 14, 5, 14], C.ink, 2);
    oval(g, 0, -17, 2.6);
    done(g, C.blue, 1.4);
  }),
  CANDLE: T("look", "Romantic. He's alone, though.", (g, t) => {
    box(g, -7, -8, 14, 27, 2);
    done(g, C.cream);
    line(g, [0, -8, 0, -12], C.ink, 2);
    curve(g, "M0 0C-8 -6 -3 -12 0 -18C4 -12 8 -6 0 0Z", Math.sin(t * 7), -11, C.gold, 2);
  }),
  DANCE: act("One, two, cha-cha-cha."),
  LACE: T("look", "Finest lace. Grandmother would nod.", (g) => {
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      oval(g, Math.cos(a) * 14, Math.sin(a) * 14, 6);
      done(g, "#fff", 1.8);
    }
    oval(g, 0, 0, 13);
    done(g, "#fff", 1.6);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      oval(g, Math.cos(a) * 7, Math.sin(a) * 7, 2);
      done(g, C.pink, 1);
    }
  }),
  BEARD: T("wear", "Ten years older. Twenty years wiser.", (g) => {
    curve(g, "M-15 -14C-14 -6 -6 -6 0 -7C6 -6 14 -6 15 -14C20 4 10 20 0 20C-10 20 -20 4 -15 -14Z", 0, 0, "#8a5a3c");
    curve(g, "M0 -7C-5 -13 -11 -9 -13 -5C-8 -3 -3 -3 0 -6C3 -3 8 -3 13 -5C11 -9 5 -13 0 -7Z", 0, 0, "#6b4128", 2);
    for (const x of [-7, 0, 7]) line(g, [x, 3, x * 0.8, 12], "#6b4128", 2);
  }),
  BEAR: T("beast", "A bear! It only wants to know the way.", (g, t) => {
    for (const x of [9, 30]) {
      oval(g, x, -46, 7);
      done(g, "#8a5a3c");
      oval(g, x, -46, 3);
      done(g, "#d9ab82", 0);
    }
    critter(g, { c: "#8a5a3c", w: 24, h: 18, legs: 9 }, t);
    oval(g, 32, -30, 8, 6.5);
    done(g, "#d9ab82", 2);
    oval(g, 37, -33, 3, 2.4);
    done(g, C.ink, 0);
  }),
  BREAD: T("food", "Fresh bread. The best smell there is.", (g) => {
    curve(g, "M-20 12V-4C-26 -16 -8 -18 0 -16C8 -18 26 -16 20 -4V12Z", 0, 0, C.woodL);
    for (const x of [-10, 0, 10]) line(g, [x - 3, -10, x + 3, -3], C.woodD, 2.4);
  }),
  BEAD: T("look", "One bead. The rest of the necklace is missing.", (g) => {
    oval(g, 0, 0, 11);
    done(g, "#7f6ae0");
    oval(g, 0, 0, 3);
    done(g, C.ink, 0);
    line(g, [-7, -4, -4, -7], "#fff", 3);
  }),
  BAR: T("food", "Chocolate, in shiny paper.", (g) => {
    box(g, -11, -20, 22, 38, 3);
    done(g, "#7a4a2e");
    for (const y of [-13, -6]) line(g, [-8, y, 8, y], "#5a3420", 2);
    line(g, [0, -18, 0, 0], "#5a3420", 2);
    box(g, -13, 0, 26, 20, 2);
    done(g, "#e2e8f4");
    line(g, [-8, 6, 2, 6], C.red, 4);
  }),
  MARBLE: T("look", "Click. He used to be good at this.", (g) => {
    oval(g, 0, 0, 13);
    done(g, "#bfe8ff");
    curve(g, "M-7 6C-8 -4 4 -9 8 -4C6 2 0 9 -7 6Z", 0, 0, "#ff7a3d", 1.6);
    line(g, [-7, -5, -4, -8], "#fff", 3);
  }),
  AMBER: T("look", "Very old, and somebody is still inside.", (g) => {
    curve(g, "M-14 4C-18 -10 -4 -18 8 -14C20 -10 18 8 8 13C-2 17 -11 14 -14 4Z", 0, 0, "#ffb02e");
    oval(g, 1, 0, 4, 2.6);
    done(g, C.ink, 0);
    for (const q of [-4, 0, 4]) line(g, [q, -4, q + 1, 4], C.ink, 1.4);
    line(g, [-8, -5, -3, -10], "#fff3c0", 3);
  }),
  LAMB: T("beast", "Baa. It follows nobody in particular.", (g, t) => {
    critter(g, { c: "#fff", w: 14, h: 11, ear: "round", nose: C.pink }, t);
    for (const [x, y] of [
      [-10, -20],
      [-2, -23],
      [5, -20],
    ])
      (oval(g, x, y, 5), done(g, "#fff", 1.6));
  }),
  PIANO: T("big", "It needs tuning. After that landing, anyway.", (g) => {
    box(g, -28, -44, 56, 44, 3);
    done(g, "#3a2c55");
    box(g, -32, -23, 64, 9, 2);
    done(g, "#fff");
    for (let i = -3; i < 4; i++) line(g, [i * 8, -22, i * 8, -17], C.ink, 3.4);
    box(g, -12, -40, 24, 13, 1);
    done(g, C.cream, 1.8);
    for (const x of [-24, 24]) line(g, [x, -14, x, 0], C.ink, 4);
  }),
  CAPTION: T("look", "“Man reads caption.”", (g) => {
    box(g, -24, -9, 48, 20, 4);
    done(g, C.ink);
    line(g, [-17, -2, 17, -2], "#fff", 3);
    line(g, [-11, 5, 11, 5], "#fff", 3);
  }),
  COAT: T("look", "A warm one. It isn't his either.", (g) => {
    curve(g, "M-8 -20H8L20 -8L16 4L11 0V20H-11V0L-16 4L-20 -8Z", 0, 0, "#5f7fb4");
    line(g, [0, -18, 0, 19], C.ink, 2);
    for (const y of [-6, 2, 10]) (oval(g, 4, y, 1.8), done(g, C.gold, 1));
  }),
  POT: T("noise", "Bong. A deep one.", (g) => {
    line(g, [-22, -3, 22, -3], C.ink, 6);
    curve(g, "M-16 -9H16V8C16 17 -16 17 -16 8Z", 0, 0, "#5f8fb4");
    box(g, -18, -13, 36, 6, 3);
    done(g, "#7fb0d4");
    oval(g, 0, -16, 3.4);
    done(g, C.ink, 0);
  }),
  ACTION: act("And… cut! He was very convincing."),
  CURTAIN: T("look", "He looks behind it. More wall.", (g) => {
    rod(g, [-22, -20, 22, -20], C.gold, 3);
    curve(g, "M-19 -18H19V18C12 14 8 20 3 17C-3 14 -8 21 -19 17Z", 0, 0, C.redD);
    for (const x of [-9, 0, 9]) line(g, [x, -16, x, 13], "#8f2320", 2.4);
  }),
  URN: T("look", "Very old. He puts it down very slowly.", (g) => {
    curve(g, "M-9 -18H9L6 -11C20 -4 12 12 6 14L8 19H-8L-6 14C-12 12 -20 -4 -6 -11Z", 0, 0, "#d0683c");
    line(g, [-13, -1, 13, -1], C.ink, 2.4);
    line(g, [-12, 4, 12, 4], C.gold, 2.4);
  }),
  NUT: T("food", "Crack. It was worth the wait.", (g) => {
    curve(g, "M0 -15C14 -12 16 6 0 16C-16 6 -14 -12 0 -15Z", 0, 0, C.wood);
    line(g, [0, -13, 0, 14], C.woodD, 2.4);
    line(g, [-7, -5, -4, 5], C.woodD, 2);
    line(g, [7, -5, 4, 5], C.woodD, 2);
  }),
  TUNA: T("food", "He finds a fork in his pocket. Lucky.", (g) => {
    curve(g, "M-26 -9L-15 0L-26 9C-24 3 -24 -3 -26 -9Z", 0, 0, "#54719c");
    oval(g, 2, 0, 19, 10);
    done(g, "#7f9cc8");
    line(g, [10, -6, 8, 6], C.ink, 2);
    oval(g, 14, -2, 1.8);
    done(g, C.ink, 0);
  }),
  AUNT: guest("aunt", "“Have you eaten? You look thin.”"),
  SLIPPER: T("look", "Warm feet. One of them.", (g) => {
    curve(g, "M-20 11C-22 0 -16 -3 -8 -2C0 -14 16 -8 20 4C21 9 20 11 18 11Z", 0, 0, C.pink);
    line(g, [-20, 12, 19, 12], C.ink, 4);
    oval(g, 6, -6, 5);
    done(g, "#fff", 1.8);
  }),
  PLIERS: T("look", "They would pull anything out of anything.", (g) => {
    line(g, [-3, 0, -12, 20], C.ink, 8);
    line(g, [3, 0, 12, 20], C.ink, 8);
    line(g, [-3, 0, -12, 20], C.red, 4.6);
    line(g, [3, 0, 12, 20], C.red, 4.6);
    curve(g, "M-4 2C-14 -8 -8 -18 -1 -20V-6Z", 0, 0, C.ironL);
    curve(g, "M4 2C14 -8 8 -18 1 -20V-6Z", 0, 0, C.ironL);
    oval(g, 0, 0, 3.4);
    done(g, C.iron, 1.8);
  }),
  PIPE: T("look", "It only makes soap bubbles.", (g, t) => {
    rod(g, [-20, -6, 6, 6], C.woodD, 3.6);
    curve(g, "M2 -4H18C19 8 14 14 9 13C3 12 2 4 2 -4Z", 0, 0, C.wood);
    for (const q of [0, 0.5]) {
      const k = (t * 0.5 + q) % 1;
      oval(g, 11 + Math.sin(k * 7) * 4, -7 - k * 18, 2 + k * 3);
      done(g, "#d6f1ff", 1.4);
    }
  }),
  PIPER: guest("piper", "He pays the piper. With a nod."),
  WHALE: T("big", "It fills the room, and the mood.", (g, t) => {
    curve(
      g,
      "M-44 -20C-50 -32 -60 -30 -58 -40C-50 -40 -46 -36 -42 -30C-40 -38 -34 -42 -28 -40C-28 -32 -34 -26 -38 -20Z",
      0,
      0,
      "#4f7fc0",
    );
    curve(
      g,
      "M-44 -22C-30 -20 -20 -46 10 -46C36 -46 46 -26 44 -10C43 0 30 0 10 0C-20 0 -38 -8 -44 -22Z",
      0,
      0,
      "#5a8fd4",
    );
    curve(g, "M44 -12C30 -6 10 -8 -6 -2C10 1 43 2 44 -12Z", 0, 0, "#dbeafc", 2);
    oval(g, 28, -20, 2.4);
    done(g, C.ink, 0);
    for (const q of [-1, 1]) line(g, [14, -47, 14 + q * 3, -56, 14 + q * (9 + Math.sin(t * 6)), -58], "#8fd4ff", 3.4);
  }),
  SEAL: T("beast", "Arf! It claps. For him?", (g, t) => {
    curve(g, "M-24 0C-30 -4 -32 -8 -28 -10C-14 -8 0 -12 4 -24C6 -34 20 -34 22 -25C24 -10 14 0 6 0Z", 0, 0, "#8f9cb8");
    line(g, [6, -6, 14 + Math.sin(t * 12) * 3, 0], C.ink, 5);
    oval(g, 22, -26, 2.6);
    done(g, C.ink, 0);
    oval(g, 14, -28, 1.8);
    done(g, C.ink, 0);
    line(g, [19, -23, 28, -22], C.ink, 1.4);
  }),
  SHAWL: T("wear", "Grandmother's. It smells of soup.", (g) => {
    curve(g, "M-20 -8C-8 -14 8 -14 20 -8C16 4 8 10 0 18C-8 10 -16 4 -20 -8Z", 0, 0, "#b06ac4");
    for (const q of [-12, -6, 0, 6, 12]) line(g, [q, 9 - Math.abs(q) * 0.7, q, 18 - Math.abs(q) * 0.7], C.gold, 2.4);
    line(g, [-13, -4, 0, 5, 13, -4], "#fff", 2.4);
  }),
  LEASH: T("look", "He calls. No dog comes.", (g) => {
    curve(g, "M-18 -12C-24 -20 -10 -24 -10 -14C-10 0 10 -14 10 4", 0, 0, null, 7);
    curve(g, "M-18 -12C-24 -20 -10 -24 -10 -14C-10 0 10 -14 10 4", 0, 0, null, 3.6, C.red);
    oval(g, 10, 12, 8);
    g.strokeStyle = C.ink;
    g.lineWidth = 5;
    g.stroke();
  }),
  SALE: T("look", "Half price. Everything must go. So must he.", (g) => {
    rod(g, [0, 0, 0, 20], C.woodL, 3);
    box(g, -23, -20, 46, 24, 5);
    done(g, C.red);
    words(g, "SALE", 0, -2, 17, "#fff", 0);
  }),
  SNOW: T("look", "One snowball. Nobody to throw it at.", (g) => {
    round(g, "#fff");
    for (const [x, y] of [
      [-7, -6],
      [5, -9],
      [2, 4],
      [-6, 7],
    ])
      (oval(g, x, y, 1.8), done(g, "#c8dcf4", 0));
  }),
  SNOWMAN: T("big", "He's cold, but he smiles.", (g) => {
    oval(g, 0, -17, 19, 17);
    done(g, "#fff");
    oval(g, 0, -46, 14, 13);
    done(g, "#fff");
    for (const x of [-4, 6]) (oval(g, x, -49, 2), done(g, C.ink, 0));
    poly(g, [2, -46, 16, -43, 2, -41]);
    done(g, "#ff8a3a", 1.8);
    for (const y of [-24, -16]) (oval(g, 2, y, 2), done(g, C.ink, 0));
    line(g, [-16, -24, -28, -34], C.woodD, 3.4);
    line(g, [16, -24, 28, -32], C.woodD, 3.4);
  }),
  SWAN: T("beast", "It doesn't look at him. It never would.", (g, t) => {
    const s = Math.sin(t * 9) * 3;
    line(g, [-3, -6, -3 + s, 0], C.ink, 3.4);
    line(g, [4, -6, 4 - s, 0], C.ink, 3.4);
    curve(g, "M-24 -20C-14 -20 -8 -26 2 -22C10 -20 12 -8 0 -5C-14 -3 -22 -8 -24 -20Z", 0, 0, "#fff");
    curve(g, "M6 -16C16 -20 4 -34 14 -40", 0, 0, null, 8);
    curve(g, "M6 -16C16 -20 4 -34 14 -40", 0, 0, null, 4.4, "#fff");
    oval(g, 16, -40, 5.4);
    done(g, "#fff", 2);
    poly(g, [20, -42, 28, -38, 20, -36]);
    done(g, "#ff8a3a", 1.6);
    oval(g, 17, -41, 1.3);
    done(g, C.ink, 0);
  }),
  WOMAN: guest("woman", "“Are you allowed to be here?”"),
  SOW: T("beast", "Mother of eleven. She has no time.", (g, t) =>
    critter(
      g,
      { c: "#eda0b4", w: 23, h: 15, ear: "point", tail: "M0 0C-8 -4 -4 -10 -2 -5C0 0 -8 2 -9 -3", nose: "#ffc3da" },
      t,
    ),
  ),
  CROWN: T("wear", "It suits him better than it should.", (g) => {
    poly(g, [-16, 10, -18, -10, -8, -1, 0, -14, 8, -1, 18, -10, 16, 10]);
    done(g, C.gold);
    for (const [x, c] of [
      [-9, C.red],
      [0, C.blue],
      [9, C.red],
    ] as const)
      (oval(g, x, 5, 2.4), done(g, c, 1.2));
  }),
  CROW: T("beast", "Caw. It knows something.", (g, t) => {
    const s = Math.sin(t * 10) * 4;
    curve(g, `M-20 -2C-10 -12 4 -14 12 -8C16 0 8 10 -4 8L-22 8Z`, 0, 0, "#3a3458");
    curve(g, `M-8 -4C-2 ${-14 - s * 2} -14 ${-20 - s * 2} -20 ${-16 - s * 2}C-20 -8 -14 -2 -8 0Z`, 0, 0, "#564e7c", 2);
    poly(g, [12, -7, 23, -3, 12, 0]);
    done(g, "#f0a83a", 1.8);
    oval(g, 8, -6, 1.8);
    done(g, "#fff", 0);
  }),
  COW: T("beast", "Moo. She means it.", (g, t) => {
    critter(g, { c: "#fff", w: 24, h: 15, ear: "point", tail: "M0 0C-6 4 -4 10 -7 14", nose: C.pink, legs: 9 }, t);
    oval(g, -8, -24, 7, 5, 0.3);
    done(g, C.ink, 0);
    oval(g, 6, -16, 5, 4);
    done(g, C.ink, 0);
  }),
  ROW: act("He rows. The floor doesn't move."),
  SHOVEL: T("look", "He leans on it. That looks like work.", (g) => {
    g.rotate(0.35);
    rod(g, [0, -22, 0, 6], C.wood, 4);
    rod(g, [-6, -23, 6, -23], C.wood, 4);
    curve(g, "M-9 3H9V15C9 22 -9 22 -9 15Z", 0, 0, C.ironL);
  }),
  HOLE: T("look", "A hole. Careful, don't drop it.", (g) => {
    oval(g, 0, 0, 20, 17);
    done(g, "#160b28", 3);
    curve(g, "M-14 -6C-8 -14 6 -15 13 -8", 0, 0, null, 2, "#5a4a80");
  }),
  SHOE: T("look", "One shoe. Not his size.", (g) => shoe(g, "#8a5a3c")),
  LOVE: act("He thinks of somebody. He won't say who."),
  HOSE: T("look", "Drip. Somebody turned the water off.", (g) => {
    for (const r of [17, 11, 5]) {
      oval(g, -3, 0, r);
      g.strokeStyle = C.ink;
      g.lineWidth = 6;
      g.stroke();
      g.strokeStyle = C.green;
      g.lineWidth = 3;
      g.stroke();
    }
    rod(g, [12, 9, 24, 13], C.gold, 4);
  }),
  HOE: T("look", "For the garden he will have one day.", (g) => {
    rod(g, [-12, 20, 8, -18], C.wood, 4);
    poly(g, [4, -22, 22, -15, 19, -8, 6, -14]);
    done(g, C.ironL);
  }),
  VOLE: T("beast", "Like a mouse, but it reads more.", (g, t) =>
    critter(g, { c: "#a07a58", w: 12, h: 9, ear: "round", tail: "M0 0C-6 2 -8 4 -10 3", nose: C.pink, legs: 4 }, t),
  ),
  BLANKET: T("look", "Warm. He only closes his eyes for a second.", (g) => {
    curve(g, "M-22 -10C-10 -16 10 -6 22 -12V12C10 18 -10 8 -22 14Z", 0, 0, "#e4574f");
    for (const x of [-12, 0, 12]) line(g, [x, -11, x, 12], "#ffb39a", 3);
    line(g, [-21, 1, 21, 1], "#ffb39a", 3);
  }),
  TABLE: T("big", "Set for one.", (g) => {
    for (const x of [-24, 24]) line(g, [x, -26, x, 0], C.ink, 5);
    box(g, -32, -32, 64, 8, 3);
    done(g, C.wood);
    oval(g, 0, -34, 11, 3.4);
    done(g, "#fff", 2);
  }),
  TANK: T("big", "Nobody has seen a tank here. Understood?", (g) => {
    rod(g, [10, -30, 42, -34], "#6a8a5a", 5);
    box(g, -14, -38, 28, 17, 6);
    done(g, "#7fa36a");
    box(g, -32, -23, 62, 13, 4);
    done(g, "#6a8a5a");
    box(g, -34, -13, 66, 13, 7);
    done(g, "#4c4a68");
    for (let i = -2; i < 3; i++) (oval(g, i * 12 - 1, -6.5, 4), done(g, C.ironL, 1.6));
  }),
  BEAN: T("food", "One bean. It'll be heard later.", (g) => {
    curve(g, "M-13 -6C-10 -16 4 -12 5 -4C6 0 12 0 13 5C12 15 -4 14 -10 6C-14 2 -14 -2 -13 -6Z", 0, 0, "#c9543c");
    line(g, [-8, -6, -4, -9], "#ffb39a", 3);
  }),
  KALE: T("food", "Healthy. He chews. And chews.", (g) => {
    rod(g, [0, 18, 0, -8], "#a9d47a", 3.4);
    for (const [x, y, r] of [
      [-10, -2, 9],
      [10, -4, 9],
      [-7, -12, 8],
      [8, -13, 8],
      [0, -17, 8],
    ])
      (oval(g, x, y, r), done(g, C.greenD, 1.8));
  }),
  BELT: T("look", "Two holes further than last year.", (g) => {
    curve(g, "M-24 -4C-12 4 10 4 22 -4V5C10 13 -12 13 -24 5Z", 0, 0, C.woodD);
    box(g, 6, -4, 13, 14, 2);
    done(g, C.gold);
    for (const x of [-16, -8, 0]) (oval(g, x, 5, 1.4), done(g, C.ink, 0));
  }),
  LADLE: T("look", "Good for soup, bad for everything else.", (g) => {
    rod(g, [16, -20, -2, 8], C.ironL, 3.6);
    curve(g, "M-19 6H3C3 20 -19 20 -19 6Z", 0, 0, C.ironL);
  }),
  BELL: T("noise", "DING DONG!", (g, t) => {
    g.rotate(Math.sin(t * 9) * 0.16);
    oval(g, 0, 14, 4.4);
    done(g, C.woodD);
    curve(g, "M-17 12C-10 6 -13 -16 0 -17C13 -16 10 6 17 12Z", 0, 0, C.gold);
    oval(g, 0, -19, 3.4);
    done(g, C.gold, 2);
  }),
  LABEL: T("look", "“Made with love.” And in a hurry.", (g) => {
    g.rotate(-0.2);
    poly(g, [-22, 0, -13, -11, 22, -11, 22, 11, -13, 11]);
    done(g, C.cream);
    oval(g, -13, 0, 2.8);
    done(g, "#fff", 1.6);
    line(g, [-5, -3, 16, -3], C.ink, 2.4);
    line(g, [-5, 4, 9, 4], C.ink, 2.4);
  }),
  BALL: T("look", "Boing. Once upon a time he was a goalkeeper.", (g) => {
    oval(g, 0, 0, 15);
    done(g, "#fff");
    poly(g, [0, -6, 6, -1, 4, 6, -4, 6, -6, -1]);
    done(g, C.ink, 0);
    for (const a of [-1.57, -0.3, 0.95, 2.2, 3.45])
      line(g, [Math.cos(a) * 6, Math.sin(a) * 6, Math.cos(a) * 14, Math.sin(a) * 14], C.ink, 2);
  }),
  HONEST: act("Yes, he ate the last biscuit. It feels better."),
  HEN: T("beast", "Cluck. She was here first.", (g, t) => {
    const s = Math.sin(t * 14) * 3;
    line(g, [-3, -6, -3 + s, 0], "#d98a0b", 3);
    line(g, [4, -6, 4 - s, 0], "#d98a0b", 3);
    curve(
      g,
      "M-19 -24C-12 -16 -4 -20 4 -26C12 -32 18 -24 14 -14C10 -3 -8 -3 -14 -9C-18 -13 -20 -18 -19 -24Z",
      0,
      0,
      "#fff",
    );
    curve(g, "M6 -28C4 -35 10 -35 10 -31C12 -36 17 -33 14 -28Z", 0, 0, C.red, 1.8);
    poly(g, [16, -24, 23, -21, 16, -18]);
    done(g, C.gold, 1.6);
    oval(g, 11, -23, 1.6);
    done(g, C.ink, 0);
  }),
});
Object.assign(THINGS, {
  LINES: also("LINE"),
  TILES: also("TILE"),
  LISTS: also("LIST"),
  LIPS: also("LIP"),
  PIPES: also("PIPE"),
  WHALES: also("WHALE"),
  SEALS: also("SEAL"),
  HOLES: also("HOLE"),
  HOES: also("HOE"),
  SHOES: also("SHOE"),
  VOLES: also("VOLE"),
  HENS: also("HEN"),
});
/* ---------- what there is on the way to his mother ---------- */
const petals = (g: G, x: number, y: number, r: number, n: number, c: string) => {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 - 1.57;
    oval(g, x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.72, r * 0.62, a);
    done(g, c, 2);
  }
};
Object.assign(THINGS, {
  PRESENT: T("look", "For whom? It isn't his birthday.", (g) => {
    box(g, -18, -8, 36, 26, 3);
    done(g, C.blue);
    box(g, -21, -14, 42, 10, 3);
    done(g, "#7fc0ff");
    g.fillStyle = C.red;
    g.fillRect(-4, -13, 8, 30);
    for (const q of [-1, 1]) (oval(g, q * 8, -19, 8, 5, q * 0.4), done(g, C.red, 2));
    oval(g, 0, -17, 3.6);
    done(g, C.redD, 1.8);
  }),
  SERPENT: T("beast", "Sssomebody is in a hurry.", (g, t) => {
    const w = Math.sin(t * 8) * 2,
      p = [-30, -3, -21, -11 - w, -11, -4, -1, -12 + w, 8, -5, 15, -16];
    line(g, p, C.ink, 12);
    line(g, p, "#58b07a", 7.4);
    oval(g, 18, -19, 8.5, 6.5);
    done(g, "#58b07a");
    oval(g, 20, -21, 1.8);
    done(g, C.ink, 0);
    line(g, [26, -18, 32, -18, 35, -21], C.red, 1.8);
    line(g, [32, -18, 35, -15], C.red, 1.8);
  }),
  CLOVER: T(
    "look",
    "Four leaves. So he is lucky now.",
    (g) => {
      line(g, [0, 2, 4, 20], C.greenD, 4);
      for (const [x, y] of [
        [-8, -8],
        [8, -8],
        [-8, 6],
        [8, 6],
      ])
        (oval(g, x, y, 8.5), done(g, C.green, 2));
      for (const [x, y] of [
        [-8, -8],
        [8, -8],
        [-8, 6],
        [8, 6],
      ])
        line(g, [0, -1, x * 0.8, y * 0.8], "#a9dc8c", 2);
    },
    { small: { s: 0.95, y: -2 } },
  ),
  CORE: T("look", "Somebody was faster.", (g) => {
    curve(g, "M-11 -15C-4 -8 -4 8 -11 15C-4 19 4 19 11 15C4 8 4 -8 11 -15C4 -19 -4 -19 -11 -15Z", 0, 0, C.cream);
    curve(g, "M-11 -15C-4 -19 4 -19 11 -15C6 -10 -6 -10 -11 -15Z", 0, 0, C.red, 2);
    curve(g, "M-11 15C-4 19 4 19 11 15C6 10 -6 10 -11 15Z", 0, 0, C.red, 2);
    for (const y of [-3, 3]) (oval(g, 0, y, 1.6, 2.6), done(g, C.woodD, 0));
    line(g, [0, -18, 3, -25], C.ink, 2.8);
  }),
  DOMINO: T("look", "Six and one. It waits for the others.", (g) => {
    box(g, -11, -21, 22, 42, 4);
    done(g, C.cream);
    line(g, [-8, 0, 8, 0], C.ink, 2);
    for (const x of [-5, 5]) for (const y of [-16, -10.5, -5]) (oval(g, x, y, 1.9), done(g, C.ink, 0));
    oval(g, 0, 10, 2.2);
    done(g, C.ink, 0);
  }),
  MOON: T("look", "The moon, for taking along.", (g) => {
    oval(g, 0, 0, 19);
    done(g, "#fff3cf");
    for (const [x, y, r] of [
      [-7, -5, 4],
      [6, 4, 5],
      [5, -9, 2.6],
      [-5, 9, 3],
    ])
      (oval(g, x, y, r), done(g, "#ecdca6", 0));
  }),
  MOO: T("noise", "“Moo!” It sounds quite real.", (g) => {
    curve(g, "M-26 2C-28 -22 26 -24 26 0C26 14 8 16 -4 13L-16 20L-14 11C-22 9 -26 7 -26 2Z", 0, 0, "#fff");
    words(g, "MOO", 0, 2, 17, C.ink, 0);
  }),
  DOG: T("beast", "It sniffs at everything once. Then it has seen enough.", (g, t) => {
    critter(g, { c: "#c98d52", w: 18, h: 11, tail: "M0 0C-7 -4 -9 -10 -8 -14", nose: C.ink, legs: 9 }, t);
    oval(g, 11, -22, 4, 8, 0.3);
    done(g, C.woodD, 2);
  }),
  PAIL: T("noise", "Clonk. An empty pail is a loud one.", (g) => {
    curve(g, "M-15 -10C-14 -28 14 -28 15 -10", 0, 0, null, 2.6);
    curve(g, "M-17 -10H17L12 17C6 20 -6 20 -12 17Z", 0, 0, C.ironL);
    oval(g, 0, -10, 17, 4.5);
    done(g, "#8d93b4", 2);
  }),
  TAIL: T("look", "A tail. Somebody will miss it.", (g, t) => {
    const w = Math.sin(t * 5) * 4,
      p = [-16, 14, -6, 8, 2, -4, 8 + w, -14];
    line(g, p, C.ink, 8);
    line(g, p, "#fff", 4);
    oval(g, 10 + w, -17, 6, 8, 0.5);
    done(g, C.ink, 0);
  }),
  SALT: T("food", "Pfff. Salt is no meal.", (g) => {
    curve(g, "M-10 -8L-14 18H14L10 -8Z", 0, 0, "#e4f6ff");
    g.fillStyle = "#fff";
    g.fillRect(-10, 2, 20, 14);
    curve(g, "M-11 -8C-10 -20 10 -20 11 -8Z", 0, 0, C.ironL);
    for (const x of [-4, 0, 4]) (oval(g, x, -13, 1.2), done(g, C.ink, 0));
    words(g, "S", 0, 14, 13, C.ink, 0);
  }),
  WINGS: T(
    "wear",
    "He flaps. He stays. They are too small for him.",
    (g, t) => {
      const f = Math.sin(t * 9) * 0.25;
      for (const q of [-1, 1]) {
        g.save();
        g.scale(q, 1);
        g.rotate(f);
        curve(g, "M2 4C6 -16 20 -22 32 -18C30 -12 30 -10 27 -8C28 -4 24 0 21 0C20 5 12 8 2 4Z", 0, 0, "#fff");
        line(g, [10, -6, 24, -12], "#cfc3ea", 2);
        line(g, [9, 0, 20, -4], "#cfc3ea", 2);
        g.restore();
      }
    },
    { worn: [-2, 28, 0.9, 0] },
  ),
  SWING: T("look", "It hangs on nothing at all. Better not.", (g, t) => {
    g.rotate(Math.sin(t * 2.4) * 0.12);
    for (const x of [-14, 14]) line(g, [x, -24, x, 12], C.woodD, 3);
    box(g, -19, 10, 38, 7, 2);
    done(g, C.wood);
  }),
  WIG: T(
    "wear",
    "Hair! So that is what it's like.",
    (g) => {
      curve(
        g,
        "M-16 8C-26 -6 -18 -22 0 -21C18 -22 26 -6 16 8C19 14 12 18 10 11C13 0 8 -7 0 -7C-8 -7 -13 0 -10 11C-12 18 -19 14 -16 8Z",
        0,
        0,
        "#e8b23a",
      );
      for (const q of [-1, 1])
        curve(g, `M${q * 3} -17C${q * 12} -17 ${q * 17} -8 ${q * 15} 2`, 0, 0, null, 1.8, "#b57f16");
    },
    { worn: [0, -3, 0.95, 0] },
  ),
  MUD: T("look", "Mud. Now he has it on his hands, too.", (g) => {
    curve(g, "M-26 10C-30 2 -16 0 -12 -4C-6 -10 8 -9 12 -3C18 -1 30 2 26 10C18 17 -18 17 -26 10Z", 0, 0, "#7a5236");
    for (const [x, y, r] of [
      [-10, 5, 3],
      [6, 2, 4],
      [14, 8, 2.4],
    ])
      (oval(g, x, y, r, r * 0.6), done(g, "#a2734e", 0));
  }),
  MUSTARD: T("food", "Hot! Mustard alone was no good idea.", (g) => {
    box(g, -12, -10, 24, 30, 5);
    done(g, "#f2b81f");
    poly(g, [-7, -10, -2, -24, 2, -24, 7, -10]);
    done(g, C.redD);
    box(g, -12, -1, 24, 11, 0);
    done(g, C.cream, 1.8);
    words(g, "hot", 0, 8, 10, C.ink, 0);
  }),
  STAR: T("look", "A star. He makes a wish. It stays one.", (g) => {
    poly(
      g,
      Array.from({ length: 10 }, (_, i) =>
        [0, 1].map((k) => [Math.cos, Math.sin][k](-1.571 + i * 0.6283) * (i % 2 ? 9 : 21)),
      ).flat(),
    );
    done(g, C.gold);
  }),
  DRUM: T("noise", "Boom! One could get used to that. One.", (g) => {
    curve(g, "M-18 -8V11C-18 19 18 19 18 11V-8Z", 0, 0, C.red);
    line(g, [-18, -5, -9, 14, 0, -3, 9, 14, 18, -5], C.cream, 2.4);
    oval(g, 0, -8, 18, 6);
    done(g, C.cream);
    line(g, [-20, -22, -4, -9], C.woodD, 3.4);
    line(g, [20, -22, 5, -9], C.woodD, 3.4);
  }),
  GOLD: T("food", "Gold paper. Inside it is chocolate. Good chocolate.", (g) => {
    for (const [x, y] of [
      [-10, 9],
      [10, 9],
      [0, -3],
    ]) {
      poly(g, [x - 13, y + 7, x - 8, y - 6, x + 8, y - 6, x + 13, y + 7]);
      done(g, C.gold, 2.2);
      line(g, [x - 5, y - 2, x + 3, y - 2], "#fff3b0", 2);
    }
  }),
  GOLDEN: act("He shines. Golden! Golden what?", (g) => {
    for (let i = 0; i < 8; i++) {
      const a = i * 0.785;
      line(g, [Math.cos(a) * 11, Math.sin(a) * 11, Math.cos(a) * 20, Math.sin(a) * 20], C.gold, 3.6);
    }
    oval(g, 0, 0, 8);
    done(g, C.gold);
  }),
  LOG: T("drop", "Ow! It was a whole tree, once.", (g) => {
    box(g, -24, -9, 44, 19, 8);
    done(g, C.brown);
    line(g, [-16, -3, -2, -3], C.woodD, 2.2);
    line(g, [-10, 4, 6, 4], C.woodD, 2.2);
    oval(g, 20, 0.5, 6, 9.5);
    done(g, C.woodL);
    oval(g, 20, 0.5, 2.6, 4.6);
    done(g, C.woodL, 1.6);
  }),
  LEG: T("look", "A leg. He has two. That was enough so far.", (g) => {
    curve(g, "M-9 -22H5L3 6C4 11 16 10 17 16V19H-9L-7 2Z", 0, 0, C.skin);
    box(g, -11, -25, 18, 9, 3);
    done(g, C.blue);
  }),
  CARROT: T("food", "Crunch. Good for the eyes. He sees no way out yet.", (g) => {
    g.rotate(0.6);
    for (const q of [-0.5, 0, 0.5]) leaf(g, Math.sin(q) * 11, -21, 9, q + 1.57);
    curve(g, "M-9 -12C-4 -17 4 -17 9 -12C8 4 4 16 0 22C-4 16 -8 4 -9 -12Z", 0, 0, "#ff8a3a");
    line(g, [-5, -5, 1, -5], "#c9581a", 2);
    line(g, [-1, 4, 4, 4], "#c9581a", 2);
  }),
  PARROT: T(
    "beast",
    "“Hello, hello!” It doesn't mean him.",
    (g, t) => {
      const s = Math.sin(t * 9) * 2;
      line(g, [-2, -5, -2, 0], C.ink, 3);
      line(g, [4, -5, 4, 0], C.ink, 3);
      curve(g, "M-8 -10L-20 2L-12 3L-3 -6Z", 0, 0, C.blue, 2);
      curve(g, "M-9 -12C-9 -30 2 -38 10 -34C18 -30 14 -6 2 -4C-4 -4 -9 -7 -9 -12Z", 0, 0, C.red);
      curve(g, `M-6 -18C2 ${-22 - s} 6 -14 2 -8C-3 -7 -7 -12 -6 -18Z`, 0, 0, C.gold, 2);
      curve(g, "M12 -31C20 -32 21 -24 17 -21C16 -25 14 -26 12 -26Z", 0, 0, C.cream, 2);
      oval(g, 8, -29, 2);
      done(g, C.ink, 0);
    },
    { small: { s: 0.95, y: 17 } },
  ),
  FLOWER: T("look", "He loves me, he loves me not… He stops there.", (g) => {
    line(g, [0, 0, 1, 22], C.greenD, 4);
    leaf(g, 8, 12, 8, -0.5);
    petals(g, 0, -7, 9.5, 6, "#ff8fb4");
    oval(g, 0, -7, 6);
    done(g, C.gold, 2);
  }),
  WOLF: T("beast", "It looks at him as if he were lunch. But it's late.", (g, t) => {
    critter(g, { c: "#8d8aa6", w: 19, h: 11, ear: "point", tail: "M0 0C-8 -2 -14 4 -15 10", nose: C.ink, legs: 10 }, t);
    line(g, [14, -20, 24, -18], "#fff", 2);
  }),
  ELF: guest("elf", "“Have you seen six reindeer and a sleigh?”"),
  NOD: act("He nods. Everybody likes somebody who nods.", (g) => {
    for (const [y, c] of [
      [-10, "#cfc3ea"],
      [4, C.gold],
    ] as [number, string][])
      curve(g, "M-14 -6L0 8L14 -6", 0, y, null, 6, c);
  }),
  /* nobody can spell this one: he gets it as a present */
  CAKE: T("food", "It is not for him.", (g, t) => {
    oval(g, 0, 15, 25, 5);
    done(g, "#fff", 2);
    box(g, -19, -3, 38, 18, 4);
    done(g, "#ffe3b0");
    curve(g, "M-19 3V-6C-19 -10 19 -10 19 -6V3C15 9 11 1 7 4C3 9 -1 1 -5 4C-9 9 -13 1 -19 3Z", 0, 0, C.pink, 2.2);
    for (const x of [-11, 0, 11]) {
      line(g, [x, -8, x, -17], C.cream, 4);
      oval(g, x + Math.sin(t * 9 + x) * 0.6, -21, 2.2, 3.6);
      done(g, C.gold, 1.4);
    }
  }),
  FOWL: also("HEN"),
  PENS: also("PEN"),
  PETS: also("PET"),
  TREES: also("TREE"),
  PAILS: also("PAIL"),
  TAILS: also("TAIL"),
  PALS: also("PAL"),
  WIGS: also("WIG"),
  MATS: also("MAT"),
  DRUMS: also("DRUM"),
});
export { THINGS };
/* ---------- other languages ---------- */
/** The words of the language that is played. The English things stay there as drawings for the other languages. */
let spoken = Object.keys(THINGS);
const OLD = "EN:";
/** A game in another language puts its own things in, before anything else happens. A word that means something else in English (TON, TAR)
    takes the place, and the stage still finds the English one with en(). */
export const speak = (own: Record<string, Thing>) => {
  spoken = Object.keys(own);
  for (const w of spoken) if (THINGS[w]) THINGS[OLD + w] = THINGS[w];
  Object.assign(THINGS, own);
};
/** The English thing of this name, whatever the word means in the language that is played. */
export const en = (w: string) => (THINGS[OLD + w] ? OLD + w : w);
/** Which film a word has. In English its own. */
export const film = (w: string) => THINGS[w].like ?? w.replace(OLD, "");
/** A thing of another language that looks and plays like an English one: like("PILLOW", "..."). */
export const like = (name: string, say: string, more: Partial<Thing> = {}): Thing => ({
  ...THINGS[en(name)],
  same: undefined,
  like: name,
  say,
  ...more,
});
/** Whether this is a thing that somebody can spell. */
export const isThing = (w: string) => spoken.includes(w);
/** Whether the word can be spelled, every letter used once. */
export const fits = (word: string, letters: string) => {
  const have = [...letters];
  return [...word].every((c) => {
    const i = have.indexOf(c);
    if (i < 0) return false;
    have.splice(i, 1);
    return true;
  });
};
/** Everything that these letters can make. */
export const makes = (letters: string) => spoken.filter((w) => fits(w, letters) && !THINGS[w].same);
