// The dishes, seen a little from above. Each has a shape and a colour of its own, so that nobody has to know the names.
import { C, box, curve, done, line, oval, type G } from "./brush.ts";
import type { Dish } from "./rules.ts";
/** The rim of the plate: the same colour as the dish, for a quick look. */
export const RIM: Record<Dish, string> = {
  salmon: "#ff9a4d",
  tuna: "#e5383f",
  egg: "#ffd23f",
  roll: "#3fa85c",
  shrimp: "#f7a8b8",
  rice: "#5b6fc4",
  roe: "#a8203a",
  eel: "#8a5a36",
};
export const NAME: Record<Dish, string> = {
  salmon: "salmon",
  tuna: "tuna",
  egg: "egg",
  roll: "cucumber roll",
  shrimp: "shrimp",
  rice: "rice triangle",
  roe: "roe",
  eel: "eel",
};
const rice = (g: G, w = 21) => {
  curve(
    g,
    `M${-w} 4C${-w - 3} 14 ${-w + 4} 17 ${-w + 9} 17H${w - 9}C${w - 4} 17 ${w + 3} 14 ${w} 4Z`,
    0,
    0,
    "#fffdf5",
    2.6,
  );
  for (let i = -2; i < 3; i++) curve(g, "M-2 0Q0 2 2 0", i * 7 + 1, 11 + (i % 2) * 2, null, 1.2, "#c9bfae");
};
/** Only the food, in a square of about 60, the middle at 0, 0. */
export const food = (g: G, d: Dish) => {
  switch (d) {
    case "salmon":
      rice(g);
      curve(g, "M-27 5C-29 -11 -12 -17 4 -16C20 -15 29 -8 27 4C18 9 -16 11 -27 5Z", 0, 0, "#ff8a3d", 2.8);
      for (const x of [-15, -3, 9]) curve(g, "M-4 7Q2 0 -1 -10", x + 4, 0, null, 2.6, "#ffd9b8");
      break;
    case "tuna":
      rice(g);
      curve(g, "M-25 6L-27 -9L-14 -15L20 -14L27 -5L25 6Q0 10 -25 6Z", 0, 0, "#d92534", 2.8);
      curve(g, "M-19 -6Q0 -13 18 -8", 0, 0, null, 2.6, "#ff7a80");
      break;
    case "egg":
      rice(g);
      box(g, -25, -13, 50, 19, 5);
      done(g, "#ffd23f", 2.8);
      line(g, [-20, -8, 20, -8], "#fff0a8", 3);
      curve(g, "M-6 -14H6V17H-6Z", 0, 0, "#22392f", 2.4);
      break;
    case "roll":
      for (const [x, y] of [
        [-13, -5],
        [13, -5],
        [0, 9],
      ]) {
        oval(g, x, y, 13, 11.5);
        done(g, "#22392f", 2.4);
        oval(g, x, y - 1, 9.6, 8.2);
        done(g, "#fffdf5", 0);
        oval(g, x, y - 1, 4.4, 3.8);
        done(g, "#6fcf5a", 1.6);
      }
      break;
    case "shrimp":
      rice(g);
      curve(g, "M-22 6C-28 -8 -12 -17 4 -15C16 -13 22 -7 21 5C10 9 -12 10 -22 6Z", 0, 0, "#ffd3cf", 2.8);
      for (const x of [-12, -3, 6]) curve(g, "M-3 8Q4 -2 0 -13", x + 2, 0, null, 3.2, "#f2667a");
      curve(g, "M20 -4L34 -13L31 -2L35 7L20 3Z", 0, 0, "#f2667a", 2.6);
      break;
    case "rice":
      curve(g, "M0 -22C6 -22 28 12 24 16C20 20 -20 20 -24 16C-28 12 -6 -22 0 -22Z", 0, 0, "#fffdf5", 2.8);
      box(g, -9, 2, 18, 17, 2);
      done(g, "#22392f", 2.4);
      for (const [x, y] of [
        [-6, -8],
        [5, -5],
        [0, -14],
      ])
        (oval(g, x, y, 1.4), done(g, "#c9bfae", 0));
      break;
    case "roe":
      curve(g, "M-22 -6V9C-22 21 22 21 22 9V-6Z", 0, 0, "#22392f", 2.8);
      oval(g, 0, -6, 22, 9.5);
      done(g, "#fffdf5", 2.8);
      for (const [x, y] of [
        [-13, -8],
        [-4, -11],
        [6, -11],
        [14, -7],
        [-8, -3],
        [2, -4],
        [10, -2],
      ]) {
        oval(g, x, y, 5.4);
        done(g, "#e5263f", 1.8);
        oval(g, x - 1.6, y - 1.8, 1.4);
        done(g, "#ffc4c0", 0);
      }
      break;
    case "eel":
      rice(g);
      curve(g, "M-27 5C-28 -8 -20 -14 0 -14C20 -14 29 -9 27 5C14 10 -14 10 -27 5Z", 0, 0, "#7a4526", 2.8);
      for (const x of [-16, -6, 4, 14]) line(g, [x - 3, 4, x + 4, -9], "#c98a4a", 2.4);
      curve(g, "M-5 -15H4V17H-5Z", 0, 0, "#22392f", 2.2);
      break;
  }
};
/** A plate with something on it, about 72 wide. */
export const plate = (g: G, d: Dish | null) => {
  oval(g, 0, 14, 37, 22);
  done(g, "rgba(31,22,48,.22)", 0);
  oval(g, 0, 9, 36, 21);
  done(g, d ? RIM[d] : "#fff", 3);
  oval(g, 0, 8, 28, 15);
  done(g, "#fffaf0", 2);
  if (d) {
    g.save();
    g.translate(0, -2);
    g.scale(0.98, 0.98);
    food(g, d);
    g.restore();
  }
};
export { C };
