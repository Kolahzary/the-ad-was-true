// Eight neighbours, down to the chest. The middle of the head is at 0, 0, the shoulders end at about 30. Every hat and every colour has to be
// told apart on a stamp as big as a fingernail.
import { C, curve, done, line, oval, poly, type G } from "./brush.ts";
import type { Who } from "./rules.ts";

export type Mood = "calm" | "glad" | "cross" | "sly";
/** The colour behind somebody, on the stamp and in front of what they say. */
export const BACK: Record<Who, string> = {
  baker: "#ffcf70",
  sailor: "#8fd0f2",
  granny: "#d9b6ef",
  painter: "#ffb08f",
  gardener: "#b5dd86",
  doctor: "#9fe3d6",
  fiddler: "#f3a7c0",
  smith: "#c3c8d8",
};
const SKIN: Record<Who, string> = {
  baker: "#ffd9bd",
  sailor: "#f3c19b",
  granny: "#ffdfca",
  painter: "#a8683f",
  gardener: "#ffd3b0",
  doctor: "#d79e6c",
  fiddler: "#e9b58a",
  smith: "#7d4c32",
};
const COAT: Record<Who, string> = {
  baker: "#f7f3e8",
  sailor: "#ffffff",
  granny: "#8d5bb8",
  painter: "#3e6fb5",
  gardener: "#4f9a45",
  doctor: "#ffffff",
  fiddler: "#9c2f55",
  smith: "#8a5a34",
};
const eyes = (g: G, mood: Mood, shut: boolean, c: string = C.ink) => {
  for (const q of [-1, 1]) {
    const x = q * 4.6;
    if (shut || mood === "glad") {
      g.beginPath();
      g.arc(x, 1, 2.3, Math.PI * 1.1, Math.PI * 1.9);
      g.strokeStyle = c;
      g.lineWidth = 1.9;
      g.stroke();
      continue;
    }
    oval(g, x + (mood === "sly" ? 1 : 0), 0, 1.9, mood === "sly" ? 1.7 : 2.5);
    done(g, c, 0);
    oval(g, x + 0.6, -0.9, 0.7);
    done(g, "#fff", 0);
    if (mood === "cross") line(g, [q * 2.2, -3.6, q * 7.4, -5.8], c, 1.8);
    if (mood === "sly") line(g, [q * 2.2, -3.8, q * 7, q > 0 ? -5.8 : -3.4], c, 1.6);
  }
};
const mouth = (g: G, mood: Mood, y: number, c: string = C.ink) => {
  g.beginPath();
  if (mood === "cross") g.arc(0, y + 3.4, 3, Math.PI * 1.15, Math.PI * 1.85);
  else if (mood === "sly") g.arc(1.2, y - 1.4, 3.6, 0.1, Math.PI * 0.75);
  else g.arc(0, y - (mood === "glad" ? 2 : 1.4), mood === "glad" ? 4 : 3, 0.15, Math.PI - 0.15);
  if (mood === "glad") {
    g.closePath();
    g.fillStyle = "#a33a3a";
    g.fill();
  }
  g.strokeStyle = c;
  g.lineWidth = 1.7;
  g.lineCap = "round";
  g.stroke();
};
const cheeks = (g: G, c = "rgba(240,110,100,.38)") => {
  for (const q of [-1, 1]) {
    oval(g, q * 7.6, 4, 2.6, 1.8);
    done(g, c, 0);
  }
};
/** Clothes that say who it is too. */
const clothes = (g: G, w: Who) => {
  const wide = w === "smith" ? 23 : w === "baker" ? 21 : 18.5;
  curve(
    g,
    `M-${wide} 62V34C-${wide} 20 -${wide - 4} 13 -6 11H6C${wide - 4} 13 ${wide} 20 ${wide} 34V62Z`,
    0,
    0,
    COAT[w],
    2.4,
  );
  g.save();
  const p = new Path2D(`M-${wide} 62V34C-${wide} 20 -${wide - 4} 13 -6 11H6C${wide - 4} 13 ${wide} 20 ${wide} 34V62Z`);
  g.clip(p);
  switch (w) {
    case "baker":
      curve(g, "M-9 11L-8 62H8L9 11", 0, 0, "#fff", 1.6);
      curve(g, "M-8 11C-4 17 4 17 8 11L5 20L0 16L-5 20Z", 0, 0, "#e5484d", 1.6);
      break;
    case "sailor":
      for (const y of [17, 23, 29, 35, 41, 47]) line(g, [-24, y, 24, y], "#2f5fa8", 3);
      break;
    case "granny":
      curve(g, "M-20 14L0 27L20 14V9H-20Z", 0, 0, "#c79be0", 1.8);
      oval(g, 0, 24, 2.6);
      done(g, "#ffd23f", 1.4);
      break;
    case "painter":
      curve(g, "M-9 10C-4 19 6 19 10 10L6 18L9 30L2 20L-5 20Z", 0, 0, "#ffd23f", 1.6);
      for (const [x, y, c] of [
        [-13, 24, "#e5484d"],
        [13, 27, "#7fd06a"],
        [-9, 30, "#fff"],
      ] as [number, number, string][]) {
        oval(g, x, y, 2.2, 1.7);
        done(g, c, 0);
      }
      break;
    case "gardener":
      for (const q of [-1, 1]) line(g, [q * 9, 9, q * 8, 36], "#a8622a", 4.4);
      curve(g, "M-11 24H11V64H-11Z", 0, 0, "#a8622a", 1.8);
      break;
    case "doctor":
      curve(g, "M-5 10L0 22L5 10Z", 0, 0, "#3f9aa8", 1.6);
      curve(g, "M-8 12C-9 26 3 30 6 24M8 12C9 18 8 20 7 23", 0, 0, null, 2.2, "#4a4666");
      oval(g, 7, 25, 2.8);
      done(g, "#cfd6e4", 1.4);
      break;
    case "fiddler":
      curve(g, "M0 15L-8 11V20ZM0 15L8 11V20Z", 0, 0, "#ffd23f", 1.6);
      break;
    case "smith":
      for (const q of [-1, 1]) line(g, [q * 8, 9, q * 11, 20], "#5b3a22", 4);
      curve(g, "M-13 20H13V64H-13Z", 0, 0, "#5b3a22", 1.8);
      break;
  }
  g.restore();
};
export const bust = (g: G, w: Who, mood: Mood = "calm", shut = false) => {
  const skin = SKIN[w];
  g.save();
  /* hair behind the head */
  if (w === "fiddler")
    curve(g, "M-12 -7C-20 2 -17 9 -20 14C-12 21 -7 15 0 15C7 15 12 21 20 14C17 9 20 2 12 -7Z", 0, 0, "#3a2338", 2.2);
  if (w === "doctor") curve(g, "M-13 -6C-18 4 -15 12 -14 15H14C15 12 18 4 13 -6Z", 0, 0, "#2a2030", 2.2);
  clothes(g, w);
  /* plaits in front of the shoulders */
  if (w === "gardener")
    for (const q of [-1, 1]) {
      curve(g, `M${q * 10} 4C${q * 17} 8 ${q * 16} 18 ${q * 13} 24`, 0, 0, null, 8.6);
      curve(g, `M${q * 10} 4C${q * 17} 8 ${q * 16} 18 ${q * 13} 24`, 0, 0, null, 5, "#e2702e");
      oval(g, q * 13, 23, 2.8);
      done(g, "#ffd23f", 1.4);
    }
  /* ears */
  if (w !== "fiddler" && w !== "doctor")
    for (const q of [-1, 1]) {
      oval(g, q * 12.4, 1, 3, 3.6);
      done(g, skin, 2);
    }
  const big = w === "smith" || w === "baker";
  oval(g, 0, 0, big ? 13 : 12.2, big ? 12.8 : 12.4);
  done(g, skin, 2.4);
  if (w !== "painter" && w !== "smith") cheeks(g);
  switch (w) {
    case "baker":
      eyes(g, mood, shut);
      mouth(g, mood, 9);
      curve(
        g,
        "M0 4.500C3 2 9 3 10.500 7.500C7 8.500 3 8 0 6C-3 8 -7 8.500 -10.500 7.500C-9 3 -3 2 0 4.500Z",
        0,
        0,
        "#7a4526",
        1.4,
      );
      curve(g, "M-11 -7V-15C-19 -18 -15 -30 -7 -27C-4 -34 5 -34 8 -27C16 -30 19 -18 11 -15V-7Z", 0, 0, "#fff", 2.3);
      line(g, [-4, -16, -4.6, -22], "#d8cfe0", 1.8);
      line(g, [4, -16, 4.6, -22], "#d8cfe0", 1.8);
      break;
    case "sailor":
      curve(
        g,
        "M-12.600 -1C-14 19 14 19 12.600 -1C10 5 6 5.500 0 5.500C-6 5.500 -10 5 -12.600 -1Z",
        0,
        0,
        "#d9562b",
        2.2,
      );
      eyes(g, mood, shut);
      mouth(g, mood, 11, "#5a1f12");
      curve(g, "M-14 -6C-18 -20 18 -20 14 -6Z", 0, 0, "#fff", 2.3);
      curve(g, "M-13 -5C-13 -11 13 -11 13 -5C8 -7 -8 -7 -13 -5Z", 0, 0, "#274b8f", 2.2);
      oval(g, 0, -11, 2.4);
      done(g, "#ffc928", 1.4);
      break;
    case "granny":
      curve(g, "M-12.500 1C-14 -17 14 -17 12.500 1C10 -7 5 -9 0 -9C-5 -9 -10 -7 -12.500 1Z", 0, 0, "#e9e6ee", 2.2);
      oval(g, 0, -17, 7, 5.6);
      done(g, "#e9e6ee", 2.2);
      line(g, [-9, -21, 9, -14], "#e5484d", 2);
      eyes(g, mood, shut);
      for (const q of [-1, 1]) {
        oval(g, q * 4.9, 0.4, 4.4, 4.4);
        g.strokeStyle = "#6a4bb0";
        g.lineWidth = 1.8;
        g.stroke();
      }
      mouth(g, mood, 8);
      break;
    case "painter":
      eyes(g, mood, shut);
      curve(g, "M0 5C3 4 6 5 11 1.500C10 7 4 8 0 6.500C-4 8 -10 7 -11 1.500C-6 5 -3 4 0 5Z", 0, 0, "#1f1630", 1);
      mouth(g, mood, 10);
      curve(g, "M-15 -6C-21 -19 5 -25 13 -15C17 -9 11 -6 8 -6C0 -9 -9 -8 -15 -6Z", 0, 0, "#e0343b", 2.3);
      line(g, [-3, -19, -4, -24], C.ink, 3.4);
      oval(g, 8, 4.5, 2.1, 1.5, 0.4);
      done(g, "#7fd06a", 0);
      break;
    case "gardener":
      for (const [x, y] of [
        [-6, 3],
        [-8.5, 1.8],
        [6, 3],
        [8.5, 1.8],
      ]) {
        oval(g, x, y, 0.8);
        done(g, "#c96f3c", 0);
      }
      curve(g, "M-12 -1C-12 -12 12 -12 12 -1C6 -6 -6 -6 -12 -1Z", 0, 0, "#e2702e", 2);
      eyes(g, mood, shut);
      mouth(g, mood, 7.5);
      curve(g, "M-10 -8C-10 -22 10 -22 10 -8Z", 0, 0, "#f4cf6b", 2.2);
      curve(g, "M-22 -5C-14 -12 14 -12 22 -5C14 -3.500 -14 -3.500 -22 -5Z", 0, 0, "#f4cf6b", 2.2);
      line(g, [-9.4, -10.4, 9.4, -10.4], "#4f9a45", 3.4);
      break;
    case "doctor":
      curve(g, "M-13 3C-15 -17 15 -17 13 3C11 -3 9 -6 8 -6H-8C-9 -6 -11 -3 -13 3Z", 0, 0, "#2a2030", 2.2);
      eyes(g, mood, shut);
      mouth(g, mood, 7.5);
      line(g, [-12.4, -9, 12.4, -9], "#5a5470", 2.8);
      oval(g, 0, -11, 5);
      done(g, "#e9f1f7", 2);
      oval(g, 0, -11, 1.4);
      done(g, "#7c8aa5", 0);
      break;
    case "fiddler":
      curve(g, "M-12.500 2C-12 -10 12 -10 12.500 2C9 -5 -9 -5 -12.500 2Z", 0, 0, "#3a2338", 1.8);
      eyes(g, mood, shut);
      mouth(g, mood, 7.5);
      curve(
        g,
        "M-17 -6C-12 -9 -11 -10 -9 -21C-3 -24 6 -23 9 -20C10 -11 12 -9 17 -6C8 -3.500 -8 -3.500 -17 -6Z",
        0,
        0,
        "#3f8f5c",
        2.3,
      );
      line(g, [-10.4, -10.6, 10.4, -10.6], "#ffd23f", 2.8);
      curve(g, "M7 -12C10 -22 17 -28 20 -27C19 -20 14 -14 7 -12Z", 0, 0, "#fff", 1.8);
      break;
    case "smith":
      curve(g, "M-13.400 0C-15 21 15 21 13.400 0C10 7 6 6 0 6C-6 6 -10 7 -13.400 0Z", 0, 0, "#1d1620", 2);
      eyes(g, mood, shut, "#140c12");
      for (const q of [-1, 1]) line(g, [q * 2.4, -4.4, q * 7.4, -4.8], "#1d1620", 2.6);
      mouth(g, mood, 11, "#f0b9a0");
      curve(g, "M-13.400 -4C-12 -19 12 -19 13.400 -4C6 -8 -6 -8 -13.400 -4Z", 0, 0, "#c8452f", 2.2);
      poly(g, [12, -6, 20, -10, 18, -2]);
      done(g, "#c8452f", 1.8);
      for (const [x, y] of [
        [-6, -11],
        [0, -13],
        [6, -11],
      ]) {
        oval(g, x, y, 1.1);
        done(g, "#fff", 0);
      }
      break;
  }
  g.restore();
};
/** The postman in front of the doors, feet on 0, 0, about 62 high. */
export const postman = (g: G, step: number, walk: boolean, ringing: boolean) => {
  const s = walk ? Math.sin(step * 11) : 0,
    up = walk ? Math.abs(Math.cos(step * 11)) * -1.6 : 0;
  g.save();
  oval(g, 0, 1, 15, 3.4);
  done(g, "rgba(20,14,40,.35)", 0);
  for (const q of [-1, 1]) {
    line(g, [q * 3, -20, q * 3 + q * s * 7, -3], C.ink, 9);
    line(g, [q * 3, -20, q * 3 + q * s * 7, -3], "#2c3f73", 5);
    oval(g, q * 3 + q * s * 7 + 2, -2, 5, 3);
    done(g, "#3a2a24", 1.8);
  }
  g.translate(0, up);
  curve(g, "M-10 -17C-12 -30 -9 -37 0 -37C9 -37 12 -30 10 -17Z", 0, 0, "#3a5aa8", 2.3);
  for (const y of [-31, -25]) {
    oval(g, 4, y, 1.2);
    done(g, "#ffd23f", 0);
  }
  line(g, [8, -36, -9, -22], "#6b3f1d", 3);
  curve(g, "M-18 -25H-5V-13H-18Z", 0, 0, "#a8622a", 2.1);
  curve(g, "M-18 -25H-5L-11 -18Z", 0, 0, "#c47c3c", 1.8);
  const hand = ringing ? [13, -42] : [13 - s * 4, -21];
  line(g, [7, -33, 12, -28, ...hand], C.ink, 7.6);
  line(g, [7, -33, 12, -28, ...hand], "#3a5aa8", 4.2);
  oval(g, hand[0], hand[1], 3.2);
  done(g, "#ffd9bd", 1.8);
  oval(g, 1, -45, 9.4, 9.2);
  done(g, "#ffd9bd", 2.3);
  for (const x of [1.6, 7]) {
    oval(g, x, -45.5, 1.4, 1.9);
    done(g, C.ink, 0);
  }
  g.beginPath();
  g.arc(4.4, -42.4, 2.6, 0.2, 2.6);
  g.strokeStyle = C.ink;
  g.lineWidth = 1.5;
  g.stroke();
  curve(g, "M-9 -48C-10 -59 11 -60 11 -49Z", 0, 0, "#3a5aa8", 2.2);
  line(g, [-8, -49, 17, -48], C.ink, 4.4);
  line(g, [-8, -49.4, 11, -49.2], "#e5484d", 2.4);
  oval(g, 4, -54, 2);
  done(g, "#ffd23f", 1.2);
  g.restore();
};
