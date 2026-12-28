// Small pictures: the signs, the herbs, the beds and everything else that stands on a button. All in a square of 48.
import { C, box, curve, done, line, oval, poly, type G } from "./brush.ts";

export const WORDS: [string, string, string][] = [
  ["head", "hot", "cold"],
  ["eyes", "red eyes", "yellow eyes"],
  ["tongue", "green", "white"],
  ["chest", "rattles", "whistles"],
  ["hands", "spots", "shaking"],
  ["belly", "a drum", "growls"],
];
/** What they say at the door. */
export const SAYS: [string, string][] = [
  ["I could fry an egg on my head!", "I'm so cold, my hat is frozen."],
  ["My eyes burn like onions.", "Is it me, or is everything yellow?"],
  ["My tongue is green, look!", "My tongue feels like a woolly sock."],
  ["It rattles when I breathe.", "I whistle when I breathe."],
  ["Look at my hands! So many spots!", "I can't hold my hands still."],
  ["My belly is as round as a drum.", "Do you hear that growling? That's my belly."],
];
/** A sign: the place 0-5, and which of its two. n = 0: the place itself, not looked at yet. */
export const sign = (g: G, part: number, n: number) => {
  g.save();
  g.translate(24, 24);
  const skin = "#f0bd92";
  if (part === 0) {
    if (n === 2) {
      for (let i = 0; i < 3; i++) {
        g.save();
        g.rotate((i * Math.PI) / 3);
        line(g, [0, -17, 0, 17], C.ink, 7);
        for (const s of [-1, 1]) line(g, [-5, s * 14, 0, s * 9, 5, s * 14], C.ink, 6);
        g.restore();
      }
      for (let i = 0; i < 3; i++) {
        g.save();
        g.rotate((i * Math.PI) / 3);
        line(g, [0, -17, 0, 17], "#8fd6ff", 3.4);
        for (const s of [-1, 1]) line(g, [-5, s * 14, 0, s * 9, 5, s * 14], "#8fd6ff", 2.8);
        g.restore();
      }
    } else if (n === 1) {
      curve(
        g,
        "M0 -20C4 -10 15 -6 14 7C13 16 7 20 0 20C-8 20 -14 15 -14 7C-14 0 -9 -2 -8 -9C-4 -7 -2 -10 0 -20Z",
        0,
        0,
        "#ff7a2e",
        2.8,
      );
      curve(g, "M0 -3C3 3 7 5 6 11C5 16 -5 16 -6 11C-7 6 -2 4 0 -3Z", 0, 2, "#ffe05a", 0);
    } else {
      oval(g, 0, 2, 14, 16);
      done(g, skin, 2.8);
      curve(g, "M-14 0C-16 -20 16 -20 14 0C6 -8 -6 -8 -14 0Z", 0, 0, "#6b3d22", 2.8);
    }
  } else if (part === 1) {
    curve(g, "M-20 0Q0 -20 20 0Q0 20 -20 0Z", 0, 0, n === 1 ? "#ff9a94" : n === 2 ? "#ffe23d" : "#fff", 2.8);
    if (n === 1)
      for (const [a, b, c, d] of [
        [-16, 0, -9, -2],
        [-12, 5, -7, 3],
        [16, 0, 9, 2],
        [12, -5, 8, -3],
      ])
        line(g, [a, b, c, d], "#c9252d", 2);
    oval(g, 0, 0, 6.5);
    done(g, C.ink, 0);
    oval(g, 2, -2, 2);
    done(g, "#fff", 0);
  } else if (part === 2) {
    curve(g, "M-18 -10Q0 -20 18 -10Q14 6 0 6Q-14 6 -18 -10Z", 0, 0, "#7c1f36", 2.8);
    curve(g, "M-9 -4C-11 22 11 22 9 -4Q0 -8 -9 -4Z", 0, 0, n === 1 ? "#6fc24e" : n === 2 ? "#f6f6f0" : "#f58a9a", 2.8);
    line(g, [0, -1, 0, 9], n === 1 ? "#3f8a2c" : n === 2 ? "#b8b8b0" : "#c9506a", 2.4);
  } else if (part === 3) {
    if (n === 2) {
      curve(g, "M-18 -8H6V-2H18V6H8C6 18 -14 18 -16 4C-17 -1 -18 -4 -18 -8Z", 0, 2, "#8fb6e8", 2.8);
      oval(g, -5, 5, 4);
      done(g, C.ink, 0);
      line(g, [8, -14, 12, -19], C.ink, 3);
      line(g, [0, -13, 0, -19], C.ink, 3);
    } else {
      for (const s of [-1, 1])
        curve(
          g,
          `M${s * 3} -9C${s * 5} -15 ${s * 13} -15 ${s * 16} -3C${s * 20} 12 ${s * 16} 17 ${s * 9} 16C${s * 3} 15 ${s * 3} 8 ${s * 3} -9Z`,
          0,
          0,
          "#f58a9a",
          2.8,
        );
      line(g, [0, -20, 0, -8], C.ink, 4);
      if (n === 1) for (const x of [-10, 10]) curve(g, "M-4 -8L3 -4L-4 0L3 4L-4 8", x, 4, null, 3, "#9c1f2c");
    }
  } else if (part === 4) {
    const s = n === 2 ? 0.86 : 1;
    g.save();
    g.scale(s, s);
    curve(
      g,
      "M-9 19V6L-18 -3C-20 -8 -14 -10 -11 -6L-7 -2L-9 -15C-9 -20 -3 -20 -2 -15L-1 -17C1 -22 6 -20 6 -15V-13C9 -17 13 -14 12 -10L12 -7C16 -8 17 -4 16 0C15 8 13 12 9 19Z",
      0,
      0,
      skin,
      2.8,
    );
    if (n === 1)
      for (const [x, y] of [
        [-5, 3],
        [3, -4],
        [8, 4],
        [0, 11],
        [2, 3],
      ]) {
        oval(g, x, y, 2.6);
        done(g, "#d8262f", 0);
      }
    g.restore();
    if (n === 2) for (const q of [-1, 1]) curve(g, `M${q * 20} -10Q${q * 24} -3 ${q * 20} 4`, 0, 0, null, 3);
  } else if (n === 1) {
    curve(g, "M-16 -9V9C-16 18 16 18 16 9V-9Z", 0, 0, "#e5484d", 2.8);
    line(g, [-15, -4, -8, 12, 0, -2, 8, 12, 15, -4], C.cream, 2.6);
    oval(g, 0, -9, 16, 6.5);
    done(g, "#fff3d6", 2.8);
    line(g, [4, -12, 17, -21], C.ink, 4);
  } else {
    oval(g, 0, 2, 17, 16);
    done(g, skin, 2.8);
    oval(g, 0, 8, 1.8);
    done(g, C.ink, 0);
    if (n === 2) curve(g, "M-13 0L-7 -8L-1 5L5 -8L12 1", 0, 0, null, 3.6, "#e5484d");
  }
  g.restore();
};
/** The six herbs: sage, mint, marigold, garlic, nettle, elder. */
export const herb = (g: G, n: number) => {
  g.save();
  g.translate(24, 24);
  const leaf = (x: number, y: number, a: number, c: string, w = 8, h = 13) => {
    g.save();
    g.translate(x, y);
    g.rotate(a);
    curve(
      g,
      `M0 0C${-w} ${-h * 0.4} ${-w * 0.7} ${-h * 1.1} 0 ${-h * 1.5}C${w * 0.7} ${-h * 1.1} ${w} ${-h * 0.4} 0 0Z`,
      0,
      0,
      c,
      2.4,
    );
    line(g, [0, -2, 0, -h], "rgba(20,30,40,.35)", 1.6);
    g.restore();
  };
  if (n === 0) {
    line(g, [0, 20, 0, -4], "#5f7d6a", 4);
    for (const s of [-1, 1]) (leaf(0, 14, s * 1.1, "#a8c8b4"), leaf(0, 5, s * 0.75, "#bcd8c6"));
    leaf(0, -1, 0, "#cfe6d6");
  } else if (n === 1) {
    line(g, [0, 20, 0, -8], "#2f7a4a", 4);
    for (const s of [-1, 1]) (leaf(0, 14, s * 1.35, "#3fae68", 10, 13), leaf(0, 2, s * 1.05, "#55c47e", 9, 11));
    leaf(0, -5, 0, "#7bdc9c", 8, 10);
  } else if (n === 2) {
    line(g, [0, 20, 0, 0], "#3f8a4c", 4);
    leaf(0, 18, 1.1, "#55a860", 6, 10);
    for (let i = 0; i < 10; i++) {
      const a = i * 0.628;
      oval(g, Math.cos(a) * 11, -5 + Math.sin(a) * 11, 6.4, 4.4, a);
      done(g, "#ff9a1f", 2);
    }
    oval(g, 0, -5, 6.5);
    done(g, "#c45a10", 2.2);
  } else if (n === 3) {
    curve(g, "M0 -20C2 -8 17 -4 16 8C15 18 6 20 0 20C-6 20 -15 18 -16 8C-17 -4 -2 -8 0 -20Z", 0, 0, "#fbf3ea", 2.8);
    curve(g, "M0 -12C-9 0 -8 12 -4 19M0 -12C9 0 8 12 4 19", 0, 0, null, 2.2, "#c79ac8");
  } else if (n === 4) {
    line(g, [0, 20, 0, -10], "#2f5a2c", 4);
    for (const [y, w] of [
      [12, 17],
      [2, 14],
      [-8, 10],
    ])
      for (const s of [-1, 1])
        poly2(g, [
          0,
          y,
          s * 5,
          y - 7,
          s * w * 0.55,
          y - 4,
          s * w * 0.7,
          y - 8,
          s * w,
          y - 2,
          s * w * 0.7,
          y + 2,
          s * w * 0.4,
          y + 3,
        ]);
    leaf(0, -8, 0, "#5f9a3a", 5, 8);
  } else {
    line(g, [0, -18, 0, -4], "#6a3f6a", 3);
    line(g, [0, -12, -9, -2], "#6a3f6a", 3);
    line(g, [0, -12, 9, -2], "#6a3f6a", 3);
    for (const [x, y] of [
      [-10, 2],
      [0, 0],
      [10, 2],
      [-5, 10],
      [5, 10],
      [0, 18],
    ]) {
      oval(g, x, y, 5.6);
      done(g, "#5a3a9c", 2.2);
      oval(g, x - 1.6, y - 1.8, 1.5);
      done(g, "#cbb8f5", 0);
    }
    leaf(2, -14, 1.2, "#5fa860", 5, 8);
  }
  g.restore();
};
const poly2 = (g: G, p: number[]) => {
  poly(g, p);
  done(g, "#4a8a34", 2);
};
export const HERB_NAMES = ["Sage", "Mint", "Marigold", "Garlic", "Nettle", "Elderberry"];
export const bed = (g: G) => {
  g.save();
  g.translate(24, 24);
  line(g, [-19, -12, -19, 16], C.ink, 5);
  line(g, [19, 0, 19, 16], C.ink, 5);
  box(g, -18, 0, 36, 10, 3);
  done(g, "#e5484d", 2.8);
  box(g, -17, -7, 13, 8, 3);
  done(g, "#fff", 2.6);
  g.restore();
};
export const hand = (g: G) => {
  g.save();
  g.translate(24, 24);
  curve(
    g,
    "M-9 19V6L-18 -3C-20 -8 -14 -10 -11 -6L-7 -2L-9 -15C-9 -20 -3 -20 -2 -15L-1 -17C1 -22 6 -20 6 -15V-13C9 -17 13 -14 12 -10L12 -7C16 -8 17 -4 16 0C15 8 13 12 9 19Z",
    0,
    0,
    "#c98a5b",
    2.8,
  );
  box(g, -12, 14, 24, 8, 3);
  done(g, "#6a4f9c", 2.6);
  g.restore();
};
export const cup = (g: G, full: string | null) => {
  g.save();
  g.translate(24, 24);
  oval(g, 15, 2, 7, 8);
  g.strokeStyle = C.ink;
  g.lineWidth = 7;
  g.stroke();
  g.strokeStyle = "#b98a4a";
  g.lineWidth = 3;
  g.stroke();
  curve(g, "M-16 -10V8C-16 20 14 20 14 8V-10Z", 0, 0, "#d9a75c", 2.8);
  oval(g, -1, -10, 15, 5);
  done(g, full ?? "#8a5f2c", 2.6);
  g.restore();
};
export const rat = (g: G, t = 0) => {
  g.save();
  g.translate(24, 26);
  const a = Math.sin(t * 16) * 2;
  curve(g, "M-14 4C-26 6 -24 -8 -18 -8", 0, 0, null, 6);
  curve(g, "M-14 4C-26 6 -24 -8 -18 -8", 0, 0, null, 2.6, "#e8a0ac");
  line(g, [-8, 8, -8 + a, 13], C.ink, 4);
  line(g, [6, 8, 6 - a, 13], C.ink, 4);
  curve(g, "M-16 8C-18 -10 0 -13 8 -8C16 -7 21 0 22 4C20 9 8 9 -16 8Z", 0, 0, "#8a7f98", 2.6);
  oval(g, 6, -9, 5);
  done(g, "#c9a0b4", 2.2);
  oval(g, 13, -1, 1.9);
  done(g, C.ink, 0);
  oval(g, 22, 4, 2.4);
  done(g, "#e8708a", 0);
  g.restore();
};
/** A picture for a button. */
const made: Record<string, string> = {};
export const url = (id: string, draw: (g: G) => void) => {
  if (made[id]) return made[id];
  const c = document.createElement("canvas");
  c.width = c.height = 144;
  const g = c.getContext("2d")!;
  g.scale(3, 3);
  draw(g);
  return (made[id] = c.toDataURL());
};
