// What lies on the stump, the things one can try, and the small signs for what they show. The middle at 0, 0, about 30 across.
import { C, box, curve, done, line, oval, poly, type G } from "./brush.ts";
import type { Prop } from "./cases.ts";

export const prop = (g: G, k: Prop) => {
  switch (k) {
    case "goose":
      curve(
        g,
        "M-15 6C-18 -4 -4 -8 2 -2C6 -6 4 -14 7 -18C10 -22 17 -19 15 -13C13 -9 13 0 11 6C8 14 -10 14 -15 6Z",
        0,
        0,
        "#fff",
        2.2,
      );
      curve(g, "M15 -17L23 -14L15 -12Z", 0, 0, "#ff9d3c", 1.8);
      oval(g, 11.4, -16, 1.4);
      done(g, C.ink, 0);
      curve(g, "M-11 2C-6 8 0 8 4 2", 0, 0, null, 1.8);
      line(g, [-3, 12, -4, 17, 1, 17], "#ff9d3c", 2.6);
      line(g, [4, 12, 4, 17, 9, 17], "#ff9d3c", 2.6);
      break;
    case "pie":
      curve(g, "M-18 0H18L13 11H-13Z", 0, 0, "#c9c3d6", 2.2);
      curve(g, "M-18 0C-16 -14 2 -13 6 -11C4 -7 8 -5 10 -6C10 -3 14 -2 16 -3L18 0Z", 0, 0, "#e3a24c", 2.2);
      for (const i of [-10, -3]) line(g, [i, -7, i + 2, -3], "#fff3d6", 2);
      break;
    case "bell":
      curve(g, "M-13 9C-8 5 -9 -12 0 -13C9 -12 8 5 13 9Z", 0, 0, "#ffc928", 2.2);
      oval(g, 0, 11, 3.6);
      done(g, "#d98a0b", 2);
      oval(g, 0, -15, 3);
      done(g, "#ffc928", 2);
      break;
    case "coins":
      for (const [a, b] of [
        [-8, 6],
        [7, 7],
        [0, 1],
        [-5, -5],
        [6, -6],
      ]) {
        oval(g, a, b, 8, 5.6);
        done(g, "#ffc928", 2);
        oval(g, a, b, 4, 2.6);
        g.strokeStyle = "#d98a0b";
        g.stroke();
      }
      break;
    case "spoon":
      line(g, [-14, 13, 5, -5], C.ink, 7);
      line(g, [-14, 13, 5, -5], "#c98a4a", 3.6);
      oval(g, 9, -9, 8, 6, -0.8);
      done(g, "#c98a4a", 2.2);
      oval(g, 9.5, -9.5, 4.6, 3.2, -0.8);
      done(g, "#a3682f", 0);
      break;
    case "drum":
      curve(g, "M-15 -6V8C-15 15 15 15 15 8V-6Z", 0, 0, "#e5484d", 2.2);
      oval(g, 0, -6, 15, 5.6);
      done(g, "#fff3d6", 2.2);
      line(g, [-14, 8, -7, 1, 0, 12, 7, 1, 14, 8], "#ffc928", 2);
      break;
    case "cake":
      oval(g, 0, 10, 18, 4.6);
      done(g, "#c9c3d6", 2.2);
      for (const [a, b] of [
        [-9, 6],
        [3, 8],
        [9, 5],
        [-2, 5],
      ])
        (oval(g, a, b, 2.4, 1.6), done(g, "#e3a24c", 1.2));
      line(g, [-4, 4, -2, -6], C.ink, 5);
      line(g, [-4, 4, -2, -6], "#8fd0ee", 2.4);
      break;
    case "flag":
      line(g, [-12, 16, -12, -18], C.ink, 5);
      line(g, [-12, 16, -12, -18], "#c98a4a", 2);
      curve(g, "M-10 -17H12L14 6H5L2 -7L-1 6H-10Z", 0, 0, "#5b8fe0", 2.2);
      line(g, [-9, -12, 12, -12], "#fff3d6", 2.4);
      break;
    case "pot":
      curve(g, "M-15 -3C-15 16 15 16 15 -3Z", 0, 0, "#4a4666", 2.2);
      oval(g, 0, -3, 15, 4.6);
      done(g, "#2a2430", 2.2);
      for (const i of [-6, 1, 8]) curve(g, "M0 0C-4 -4 4 -7 0 -11", i, -6, null, 2.4, "#8a8494");
      break;
    case "jug":
      curve(g, "M-9 -12H8L10 8C10 15 -11 15 -11 8Z", 0, 0, "#8fd0ee", 2.2);
      curve(g, "M-10 4H9.500V8C9 14 -10 14 -10.500 8Z", 0, 0, "#ffe07a", 1.6);
      curve(g, "M9 -7C18 -8 18 5 10 5", 0, 0, null, 3);
      break;
    case "robe":
      curve(g, "M-6 -15L-16 -5L-11 1L-9 -2L-12 14H12L9 -2L11 1L16 -5L6 -15L0 -9Z", 0, 0, "#6a4bb0", 2.2);
      line(g, [0, -8, 0, 13], "#ffc928", 2.4);
      break;
  }
};
export type Tool = "hands" | "size" | "shoes" | "smell" | "hat" | "hair" | "voice" | "home" | "walk" | "saw" | "word";
/** The thing one tries. */
export const tool = (g: G, k: Tool, water = "#7fcdf0") => {
  switch (k) {
    case "hands":
      curve(g, "M-16 -4C-15 14 15 14 16 -4Z", 0, 0, "#c98a4a", 2.2);
      oval(g, 0, -4, 16, 5.4);
      done(g, water, 2.2);
      curve(g, "M0 -19C3 -14 4 -13 4 -11C4 -7 -4 -7 -4 -11C-4 -13 -3 -14 0 -19Z", 0, 0, "#59b7ee", 1.8);
      break;
    case "size":
      box(g, -10, -17, 20, 33, [9, 9, 1, 1]);
      done(g, "#b06a3a", 2.2);
      oval(g, 6, 3, 1.7);
      done(g, "#ffc928", 1);
      line(g, [-15, 15, -15, -15], C.ink, 2);
      for (const i of [-15, -5, 5, 15]) line(g, [-17, i, -13, i], C.ink, 2);
      break;
    case "shoes":
      oval(g, 0, 4, 17, 11);
      done(g, "#9a7350", 2.2);
      oval(g, -3, 1, 4.4, 5.6, 0.4);
      done(g, "#5d402a", 0);
      oval(g, 5, 9, 2.8, 2.4);
      done(g, "#5d402a", 0);
      break;
    case "smell":
      curve(g, "M-10 -13C-19 -12 -18 5 -12 4L-9 -4Z", 0, 0, "#8a5a36", 2.2);
      curve(g, "M10 -13C19 -12 18 5 12 4L9 -4Z", 0, 0, "#8a5a36", 2.2);
      curve(g, "M-11 -8C-9 -17 9 -17 11 -8C12 2 8 14 0 14C-8 14 -12 2 -11 -8Z", 0, 0, "#c98a4a", 2.2);
      for (const q of [-1, 1]) (oval(g, q * 5, -5, 1.8, 2.2), done(g, C.ink, 0));
      oval(g, 0, 3, 4.6, 3.4);
      done(g, C.ink, 0);
      curve(g, "M0 6V9C-2 12 -5 11 -5 9M0 9C2 12 5 11 5 9", 0, 0, null, 1.8);
      break;
    case "hat":
      box(g, -15, -15, 30, 29, 3);
      done(g, "#2b3a6a", 2.4);
      oval(g, 0, 7, 7, 7);
      done(g, "#f0c09a", 1.8);
      curve(g, "M-7 5C-7 -4 7 -4 7 5C3 2 -3 2 -7 5Z", 0, 0, "#dd9a4a", 1.6);
      for (const q of [-1, 1]) (oval(g, q * 2.6, 7.5, 1.1), done(g, C.ink, 0));
      line(g, [0, -15, 0, -5], "#fff3d6", 2);
      box(g, -17, 12, 34, 4.4, 2);
      done(g, "#c98a4a", 2);
      break;
    case "hair":
      line(g, [7, 7, 16, 16], C.ink, 7);
      line(g, [7, 7, 16, 16], "#c98a4a", 3.4);
      oval(g, -2, -2, 12.4);
      done(g, "#d9f0fa", 2.6);
      curve(g, "M-9 2C-6 -8 0 4 5 -7", 0, 0, null, 2.4);
      break;
    case "voice":
      curve(g, "M-8 13C-15 2 -11 -15 1 -15C12 -14 12 -3 8 3C6 9 0 14 -2 17Z", 0, 0, "#3fae5a", 2.2);
      curve(g, "M9 -10C17 -10 17 -2 12 0C11 -3 9 -4 7 -4Z", 0, 0, "#ff9d3c", 1.8);
      oval(g, 3, -8, 3.4);
      done(g, "#fff", 1.4);
      oval(g, 4, -8, 1.4);
      done(g, C.ink, 0);
      curve(g, "M-9 0C-4 6 0 5 3 0C0 -2 -5 -3 -9 0Z", 0, 0, "#e5484d", 1.8);
      break;
    case "home":
      line(g, [0, 17, 0, -16], C.ink, 6);
      line(g, [0, 17, 0, -16], "#a3682f", 2.8);
      curve(g, "M-2 -14H12L17 -9L12 -4H-2Z", 0, 0, "#ffd23f", 2);
      curve(g, "M2 -2H-12L-17 3L-12 8H2Z", 0, 0, "#8fd07c", 2);
      break;
    case "walk":
      box(g, -13, -4, 26, 19, 1);
      done(g, "#fff3d6", 2.2);
      poly(g, [-18, -3, 0, -18, 18, -3]);
      done(g, "#d9534a", 2.2);
      box(g, -4, 4, 8, 11, [4, 4, 0, 0]);
      done(g, "#8a5a36", 2);
      break;
    case "saw":
      poly(g, [-6, 14, 0, 1, 6, 14]);
      done(g, "#d9534a", 2.2);
      line(g, [-17, 7, 17, -7], C.ink, 6.4);
      line(g, [-17, 7, 17, -7], "#ffc928", 3);
      oval(g, -14, -1, 4.6);
      done(g, "#8fd07c", 2);
      oval(g, 13, -12, 4.6);
      done(g, "#7fb4e0", 2);
      break;
    case "word":
      curve(g, "M-16 -12H16V7H-3L-10 15V7H-16Z", 0, 0, "#fff8e6", 2.2);
      curve(g, "M-4 -5C-4 -10 5 -10 4 -5C4 -2 0 -2 0 1", 0, 0, null, 2.8);
      oval(g, 0, 4.4, 1.7);
      done(g, C.ink, 0);
      break;
  }
};
const cross = (g: G) => line(g, [-11, 11, 11, -11], "#e5484d", 3.6);
/** What a test shows, or what somebody is like: one small picture each. */
export const sign = (g: G, trait: string, v: string) => {
  switch (`${trait} ${v}`) {
    case "hands clean":
    case "hands flour":
    case "hands soot":
      curve(
        g,
        "M-9 11V-1C-9 -5 -5 -5 -5 -1V-7C-5 -11 -1 -11 -1 -7V-9C-1 -13 3 -13 3 -9V-6C3 -10 7 -10 7 -6V1C8 -3 13 -3 12 1L8 11Z",
        -1,
        1,
        v === "flour" ? "#fff" : v === "soot" ? "#2a2430" : "#f0b48a",
        2,
      );
      if (v === "flour")
        for (const [a, b] of [
          [-13, -6],
          [12, -9],
          [-12, -13],
        ])
          (oval(g, a, b, 1.9), done(g, "#fff", 1.2));
      break;
    case "size tall":
    case "size short": {
      const h = v === "tall" ? 13 : 1;
      line(g, [-12, 13, 12, 13], C.ink, 2.6);
      line(g, [0, 13, 0, -h], C.ink, 9);
      line(g, [0, 13, 0, -h], v === "tall" ? "#5b8fe0" : "#ff9d3c", 5);
      oval(g, 0, -h + 1, 5);
      done(g, v === "tall" ? "#5b8fe0" : "#ff9d3c", 2);
      break;
    }
    case "shoes big":
      curve(g, "M-10 -12H1V0C6 1 14 2 14 11H-10Z", -1, 1, "#8a4f2c", 2.2);
      line(g, [-10, 10, 12, 10], "#5d3318", 3);
      break;
    case "shoes small":
      curve(g, "M-9 -5C-5 0 9 -1 10 8H-10V-4Z", 0, 0, "#d9534a", 2.2);
      break;
    case "smell fish":
      curve(g, "M-13 -7L-7 0L-13 7L-4 4C3 9 11 6 14 0C11 -6 3 -9 -4 -4Z", 0, 0, "#7fc4d8", 2);
      oval(g, 8, -1.4, 1.5);
      done(g, C.ink, 0);
      break;
    case "smell cheese":
      curve(g, "M-13 5L6 -10C11 -8 13 -2 13 5V10H-13Z", 0, 0, "#ffd23f", 2);
      for (const [a, b, r] of [
        [-3, 4, 2.4],
        [6, 1, 2.8],
        [7, 7, 1.6],
      ])
        (oval(g, a, b, r), done(g, "#e0a020", 0));
      break;
    case "smell nothing":
      curve(g, "M-2 -11C-3 -3 -9 1 -8 6C-7 10 -2 9 0 8C2 9 7 10 7 6", 0, 0, null, 2.8);
      cross(g);
      break;
    case "hat hat":
      curve(g, "M-14 6C-9 2 -8 2 -7 0C-6 -13 6 -13 7 0C8 2 9 2 14 6C8 9 -8 9 -14 6Z", 0, 1, "#8a5fb8", 2.2);
      line(g, [-6.6, 0.6, 6.6, 0.6], "#ffc928", 2.6);
      break;
    case "hat no hat":
      curve(g, "M-14 6C-9 2 -8 2 -7 0C-6 -13 6 -13 7 0C8 2 9 2 14 6C8 9 -8 9 -14 6Z", 0, 1, "#e3dccb", 2.2);
      cross(g);
      break;
    case "hair dark":
    case "hair red":
    case "hair white":
      curve(
        g,
        "M-12 11C-16 -16 16 -16 12 11C9 11 8 5 8 0C3 -1 -2 -3 -4 -5C-6 -1 -8 2 -8 5C-8 9 -9 11 -12 11Z",
        0,
        1,
        v === "dark" ? "#3b2830" : v === "red" ? "#dd5a2c" : "#fff",
        2.2,
      );
      break;
    case "voice deep":
      curve(g, "M4 -13V5", 0, 0, null, 3.4);
      curve(g, "M4 -13C6 -8 13 -8 11 -1", 0, 0, null, 3);
      oval(g, -2, 6, 7.6, 6, -0.3);
      done(g, "#6a4bb0", 2);
      break;
    case "voice high":
      line(g, [-6, 6, -6, -8, 7, -11, 7, 3], C.ink, 2.6);
      for (const [a, b] of [
        [-8.5, 7],
        [4.5, 4],
      ])
        (oval(g, a, b, 3.6, 2.9, -0.3), done(g, "#ffd23f", 1.8));
      break;
    case "home hill":
      curve(g, "M-15 11C-9 -3 -5 -11 0 -11C5 -11 9 -3 15 11Z", 0, 0, "#8fd07c", 2.2);
      box(g, -3.5, -14, 7, 7, 1);
      done(g, "#d9534a", 1.8);
      break;
    case "home river":
      for (const [i, c] of [
        [-7, "#59b7ee"],
        [1, "#59b7ee"],
        [9, "#59b7ee"],
      ] as [number, string][]) {
        const d = `M-13 ${i}C-9 ${i - 6} -5 ${i - 6} -1 ${i}C3 ${i + 5} 8 ${i + 5} 13 ${i - 1}`;
        curve(g, d, 0, 0, null, 6);
        curve(g, d, 0, 0, null, 2.8, c);
      }
      break;
    case "home wood":
      line(g, [0, 13, 0, 5], C.ink, 6);
      poly(g, [-11, 7, 0, -14, 11, 7]);
      done(g, "#2f8a4e", 2.2);
      line(g, [-5, -1, 5, -1], "#1f6a3a", 2);
      break;
    case "word true":
      line(g, [-10, 1, -3, 8, 11, -8], C.ink, 8);
      line(g, [-10, 1, -3, 8, 11, -8], "#5fc25a", 4.4);
      break;
    case "word lie":
      for (const p of [
        [-8, -8, 8, 8],
        [8, -8, -8, 8],
      ])
        line(g, p, C.ink, 8);
      for (const p of [
        [-8, -8, 8, 8],
        [8, -8, -8, 8],
      ])
        line(g, p, "#e5484d", 4.4);
      break;
    default:
      curve(g, "M-6 -6C-6 -14 8 -14 7 -6C7 -1 0 -1 0 4", 0, 1, null, 3.6);
      oval(g, 0, 11, 2.3);
      done(g, C.ink, 0);
  }
};
/** The same, or not: beside a sign. */
export const equal = (g: G, same: boolean) => {
  for (const [w, c] of [
    [7.5, C.ink],
    [3.6, same ? "#7fe07a" : "#ffb09a"],
  ] as [number, string][]) {
    line(g, [7, 5, 17, 5], c, w);
    line(g, [7, 12, 17, 12], c, w);
    if (!same) line(g, [8, 16, 16, 1], c, w);
  }
};
