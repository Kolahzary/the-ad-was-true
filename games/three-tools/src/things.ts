// Tools, furniture and everybody in the house. A room is 100 high; every thing stands with its feet on 0, 0.
import { C, box, curve, done, line, oval, poly, rod, spot, type G } from "./brush.ts";
import type { Tool } from "./rules.ts";

const TAU = Math.PI * 2;
/** A tool in a square of 100, the middle at 0, 0. */
export const tool = (g: G, k: Tool, full = false, time = 0) => {
  g.save();
  switch (k) {
    case "bucket": {
      curve(g, "M-30 -16C-26 -52 26 -52 30 -16", 0, 0, null, 6);
      curve(g, "M-30 -16C-26 -52 26 -52 30 -16", 0, 0, null, 2.5, "#c9d2de");
      curve(g, "M-32 -16L-23 34C-20 41 20 41 23 34L32 -16Z", 0, 0, "#9fb0c4", 4);
      curve(g, "M12 -8L22 -8L16 34C13 36 9 37 5 37Z", 0, 0, "#7f92aa", 0);
      oval(g, 0, -16, 32, 9);
      done(g, full ? "#59b7ee" : "#5c6c82", 4);
      if (full) {
        curve(g, "M-18 -18Q-9 -23 0 -18T18 -18", 0, Math.sin(time * 3), null, 3, "#d8f2ff");
      }
      break;
    }
    case "wrench":
      g.rotate(0.7);
      curve(
        g,
        "M-9 40V-10C-24 -16 -24 -38 -11 -45V-27H11V-45C24 -38 24 -16 9 -10V40C9 48 -9 48 -9 40Z",
        0,
        0,
        "#e5484d",
        4,
      );
      curve(g, "M-11 -45V-27H11V-45C24 -38 24 -16 9 -10H-9C-24 -16 -24 -38 -11 -45Z", 0, 0, "#c9d2de", 4);
      oval(g, 0, 36, 3.4);
      done(g, C.ink, 0);
      break;
    case "blanket":
      curve(g, "M-38 -20C-20 -30 20 -32 36 -22L40 26C22 36 -20 36 -40 28Z", 0, 0, "#8a5fb8", 4);
      for (const [x, y, c] of [
        [-24, -14, "#ffc928"],
        [0, -16, "#7fc48a"],
        [22, -14, "#f28aa0"],
        [-25, 8, "#7fc48a"],
        [-1, 8, "#f28aa0"],
        [23, 7, "#ffc928"],
      ] as const) {
        box(g, x - 9, y - 6, 18, 17, 3);
        done(g, c, 2.4);
      }
      for (let i = -3; i < 4; i++) line(g, [i * 11, 31, i * 11, 38], "#8a5fb8", 4);
      break;
    case "hammer":
      g.rotate(0.6);
      box(g, -6, -22, 12, 66, 5);
      done(g, "#c98a4a", 4);
      box(g, -30, -44, 48, 24, 6);
      done(g, "#8794a8", 4);
      curve(g, "M18 -42C30 -44 36 -36 38 -26C30 -30 24 -28 18 -24Z", 0, 0, "#8794a8", 4);
      line(g, [-24, -38, 10, -38], "#c9d2de", 3);
      break;
    case "pliers":
      g.rotate(0.5);
      curve(g, "M-4 2C-22 14 -22 34 -18 46L-8 44C-12 30 -8 18 4 8Z", 0, 0, "#3f86e0", 4);
      curve(g, "M4 2C22 14 22 34 18 46L8 44C12 30 8 18 -4 8Z", 0, 0, "#3f86e0", 4);
      curve(g, "M-9 6C-18 -10 -14 -34 -2 -46V-12L4 8Z", 0, 0, "#c9d2de", 4);
      curve(g, "M9 6C18 -10 14 -34 2 -46V-12L-4 8Z", 0, 0, "#aab6c6", 4);
      oval(g, 0, 2, 6);
      done(g, "#fff3d6", 3);
      break;
    case "bone":
      g.rotate(-0.6);
      curve(
        g,
        "M-24 -8C-30 -22 -48 -16 -42 -2C-50 8 -34 22 -24 9H24C34 22 50 8 42 -2C48 -16 30 -22 24 -8Z",
        0,
        0,
        "#fff8e6",
        4,
      );
      line(g, [-20, -3, 18, -3], "#fff", 3);
      break;
  }
  g.restore();
};
/** A flame, standing on 0, 0. `s` from 0 to 4. */
export const fire = (g: G, s: number, time: number, wide: number) => {
  if (s <= 0.02) return;
  const h = 15 + s * 17,
    n = 1 + Math.round(Math.min(3.2, s) * 1.35),
    half = Math.min(wide * 0.42, 8 + s * 11);
  const tongue = (x: number, a: number, w: number, c: string, i: number, edge: number) => {
    const b = Math.sin(time * 7 + i * 2.1) * a * 0.09,
      t = a * (0.9 + 0.1 * Math.sin(time * 9 + i * 1.7));
    curve(
      g,
      `M${x - w} 0C${x - w * 1.35} ${-t * 0.45} ${x - w * 0.1 + b} ${-t * 0.5} ${x + b * 1.6} ${-t}C${x + w * 0.3 + b} ${-t * 0.62} ${x + w * 1.4} ${-t * 0.4} ${x + w} 0Z`,
      0,
      0,
      c,
      edge,
    );
  };
  for (const [k, c, e] of [
    [1, "#f2542d", 5],
    [1, "#f2542d", 0],
    [0.68, "#ff9326", 0],
    [0.4, "#ffe05a", 0],
  ] as const)
    for (let i = 0; i < n; i++) {
      const u = n === 1 ? 0 : i / (n - 1) - 0.5,
        a = h * (1 - Math.abs(u) * 0.55) * (0.88 + 0.24 * spot(i, 3));
      tongue(u * 2 * half * 0.8, a * k, (half / n + 5) * (k * 0.75 + 0.25), c, i, e);
    }
  for (let i = 0; i < s * 2; i++) {
    const t = (time * 0.7 + i * 0.37) % 1;
    oval(g, Math.sin(i * 5 + time * 2) * half * 0.8, -h * 0.6 - t * 34, 1.7 * (1 - t));
    done(g, "#ffd23f", 0);
  }
};
/** Smoke that fills a room, inside a box from 0, 0. */
export const smoke = (g: G, w: number, h: number, a: number, time: number) => {
  if (a <= 0.02) return;
  g.save();
  g.globalAlpha = Math.min(1, a) * 0.92;
  for (const [c, d] of [
    ["#5a5568", 0],
    ["#837d92", -5],
  ] as const)
    for (let i = 0; i < 9; i++) {
      const x = ((i + 0.5) / 9 + Math.sin(time * 0.5 + i * 2) * 0.05) * w,
        y = 13 + spot(i, 5) * h * 0.4 + Math.sin(time * 1.3 + i) * 3;
      oval(g, x, y + d, (15 + spot(i, 9) * 10) * (0.5 + a * 0.5));
      done(g, c, 0);
    }
  g.restore();
};
/** What stands in a room. */
export type Kind =
  | "tub"
  | "sink"
  | "washer"
  | "boiler"
  | "toaster"
  | "iron"
  | "heater"
  | "radio"
  | "lamp"
  | "tank"
  | "cot"
  | "sofa"
  | "shelf"
  | "piano"
  | "bed"
  | "trunk"
  | "jars"
  | "plant"
  | "table";
/** The one that falls through floors: a grand piano with its lid open. */
export const grand = (g: G, time = 0, shaken = 0) => {
  g.save();
  g.rotate(Math.sin(time * 34) * 0.05 * shaken);
  for (const x of [-27, 4, 28]) (rod(g, [x, -20, x, -3], "#4a3350", 5), oval(g, x, -2, 3), done(g, C.gold, 1.8));
  curve(g, "M-20 -40L16 -72C30 -66 38 -54 36 -40Z", 0, 0, "#5b3d63", 2.8);
  line(g, [4, -40, 13, -62], C.gold, 3);
  curve(g, "M-37 -40H36C40 -34 39 -26 35 -20H-37Z", 0, 0, "#3a2745", 2.8);
  line(g, [-18, -34, 31, -34], "#8a6796", 2.6);
  box(g, -43, -31, 23, 8, 2);
  done(g, "#fff", 2.2);
  for (let i = 0; i < 4; i++) line(g, [-39 + i * 5, -30, -39 + i * 5, -27], C.ink, 2);
  curve(g, "M4 -24C2 -29 8 -31 9 -27C10 -31 16 -29 14 -24L9 -19Z", 0, 0, C.gold, 1.6);
  g.restore();
};
/** A note that flies out of it. */
export const note = (g: G, x: number, y: number, k: number, c: string) => {
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  rod(g, [4, 0, 4, -15, 11, -12], c, 2);
  oval(g, 0, 0, 5, 3.8, -0.3);
  done(g, c, 2);
  g.restore();
};
const table = (g: G, w: number, h: number, c = "#b9743f") => {
  for (const s of [-1, 1]) rod(g, [s * (w / 2 - 5), -h, s * (w / 2 - 4), 0], c, 4);
  box(g, -w / 2, -h - 5, w, 8, 3);
  done(g, c);
};
export const furniture = (g: G, k: Kind, time = 0) => {
  switch (k) {
    case "tub":
      for (const s of [-1, 1]) curve(g, "M-5 -6Q-7 0 0 0Q5 -1 4 -7", s * 22, 0, C.gold);
      curve(g, "M-37 -30H37C38 -12 28 -4 18 -4H-18C-28 -4 -38 -12 -37 -30Z", 0, 0, "#fff");
      curve(g, "M12 -6H18C28 -6 36 -14 35 -28H27C27 -16 22 -9 12 -6Z", 0, 0, "#d3dcea", 0);
      box(g, -40, -34, 80, 7, 3.5);
      done(g, "#fff");
      break;
    case "sink":
      box(g, -26, -30, 52, 30, 3);
      done(g, "#8fb7a6");
      line(g, [0, -28, 0, -2], C.ink, 2);
      for (const s of [-5, 5]) (oval(g, s, -16, 1.8), done(g, C.gold, 1.4));
      box(g, -30, -36, 60, 8, 3);
      done(g, "#e9eef6");
      break;
    case "washer":
      box(g, -21, -44, 42, 44, 5);
      done(g, "#eef2f8");
      oval(g, 0, -19, 13);
      done(g, "#9fb0c4");
      oval(g, 0, -19, 9);
      done(g, "#59b7ee");
      curve(g, "M-7 -18Q-3 -22 0 -18T7 -18", 0, 0, null, 2, "#fff");
      oval(g, 13, -38, 2.4);
      done(g, C.red, 1.6);
      break;
    case "boiler":
      box(g, -17, -62, 34, 58, 13);
      done(g, "#d98a4a");
      curve(g, "M6 -60C14 -58 15 -52 15 -46V-18C15 -10 12 -6 6 -5Z", 0, 0, "#b96c30", 0);
      for (const s of [-1, 1]) line(g, [s * 10, -5, s * 10, 0], C.ink, 4);
      oval(g, 0, -42, 8);
      done(g, "#fff3d6");
      line(g, [0, -42, 4, -46], C.red, 2);
      break;
    case "toaster":
      table(g, 46, 26);
      box(g, -14, -49, 28, 19, 6);
      done(g, "#c9d2de");
      for (const s of [-5, 5]) (box(g, s - 4, -55, 8, 9, 2), done(g, "#d9964a", 2));
      line(g, [-14, -34, 14, -34], "#8794a8", 2);
      break;
    case "iron":
      line(g, [-14, 0, 12, -28], C.ink, 5);
      line(g, [14, 0, -12, -28], C.ink, 5);
      box(g, -30, -33, 60, 7, 3.5);
      done(g, "#f28aa0");
      curve(g, "M-14 -34C-12 -44 0 -46 14 -34Z", 2, 0, "#c9d2de");
      curve(g, "M-9 -42C-8 -52 8 -52 8 -44", 2, 0, null, 4.5);
      break;
    case "heater":
      for (const s of [-1, 1]) line(g, [s * 14, -4, s * 14, 0], C.ink, 4);
      box(g, -21, -34, 42, 30, 5);
      done(g, "#d8644a");
      for (let i = -2; i < 3; i++) line(g, [i * 7, -28, i * 7, -11], "#ffd23f", 3);
      break;
    case "radio":
      table(g, 44, 24, "#a8683a");
      curve(g, "M-16 -29V-44C-16 -60 16 -60 16 -44V-29Z", 0, 0, "#c98a4a");
      oval(g, 0, -45, 8);
      done(g, "#fff3d6", 2);
      for (const s of [-7, 0, 7]) (oval(g, s, -33.5, 1.8), done(g, C.gold, 1.2));
      break;
    case "lamp":
      oval(g, 0, -2, 12, 3.4);
      done(g, "#8a5a36");
      rod(g, [0, -4, 0, -54], "#c98a4a", 3);
      g.save();
      g.globalAlpha = 0.28;
      poly(g, [-16, -52, 16, -52, 34, 0, -34, 0]);
      done(g, "#ffe98a", 0);
      g.restore();
      poly(g, [-9, -72, 9, -72, 18, -52, -18, -52]);
      done(g, "#ffc928");
      break;
    case "tank":
      table(g, 50, 22, "#6a8ab0");
      box(g, -22, -56, 44, 29, 3);
      done(g, "#bfe6f7");
      box(g, -21, -49, 42, 21, 2);
      done(g, "#59b7ee", 0);
      g.save();
      g.translate(Math.sin(time * 0.8) * 9, -39 + Math.sin(time * 1.7) * 2);
      g.scale(Math.cos(time * 0.8) > 0 ? 1 : -1, 1);
      curve(g, "M-6 0C-3 -5 4 -5 7 0C4 5 -3 5 -6 0L-11 -4V4Z", 0, 0, "#ff9326", 1.8);
      g.restore();
      box(g, -22, -56, 44, 29, 3);
      g.strokeStyle = C.ink;
      g.lineWidth = 2.4;
      g.stroke();
      break;
    case "sofa":
      box(g, -36, -36, 72, 28, 9);
      done(g, "#d8644a");
      line(g, [0, -34, 0, -16], C.ink, 2);
      box(g, -34, -19, 68, 13, 5);
      done(g, "#e98468");
      for (const s of [-1, 1])
        (box(g, s * 36 - 7, -26, 14, 23, 6), done(g, "#d8644a"), line(g, [s * 30, -3, s * 30, 0], C.ink, 4));
      break;
    case "shelf":
      box(g, -24, -66, 48, 66, 2);
      done(g, "#8a5a36");
      for (let r = 0; r < 3; r++) {
        box(g, -21, -62 + r * 21, 42, 17, 1);
        done(g, "#5b3a24", 0);
        for (let i = 0, x = -20; x < 14; i++) {
          const w = 4 + spot(i, r) * 4,
            h = 10 + spot(i, r + 4) * 6;
          box(g, x, -45 + r * 21 - h, w, h, 1);
          done(g, ["#e5484d", "#ffc928", "#59b7ee", "#7fc48a", "#b98ad8"][(i * 3 + r) % 5], 1.4);
          x += w + 0.6;
        }
      }
      break;
    case "piano":
      box(g, -30, -50, 60, 50, 4);
      done(g, "#4b3a5e");
      box(g, -34, -28, 68, 8, 3);
      done(g, "#fff");
      for (let i = -4; i < 5; i++) line(g, [i * 7, -28, i * 7, -24], C.ink, 2.4);
      box(g, -12, -45, 24, 12, 1);
      done(g, "#fff3d6", 2);
      break;
    case "bed":
      box(g, -40, -40, 9, 40, 3);
      done(g, "#a8683a");
      box(g, 32, -26, 8, 26, 3);
      done(g, "#a8683a");
      box(g, -33, -19, 67, 13, 3);
      done(g, "#fff");
      box(g, -30, -27, 19, 11, 5);
      done(g, "#fff");
      curve(g, "M-10 -21C6 -29 24 -27 34 -20V-6H-10Z", 0, 0, "#6fb0d8");
      break;
    case "trunk":
      curve(g, "M-26 -22V-28C-26 -40 26 -40 26 -28V-22Z", 0, 0, "#b9743f");
      box(g, -26, -23, 52, 23, 3);
      done(g, "#a8683a");
      for (const s of [-15, 15]) line(g, [s, -34, s, -2], C.gold, 3.5);
      box(g, -5, -26, 10, 9, 2);
      done(g, C.gold, 2);
      break;
    case "jars":
      for (const y of [-24, -50]) (box(g, -28, y, 56, 5, 1), done(g, "#a8683a", 2));
      for (let i = 0; i < 8; i++) {
        const x = -21 + (i % 4) * 14,
          y = i < 4 ? -50 : -24;
        box(g, x - 5, y - 15, 10, 15, 3);
        done(g, ["#e5484d", "#ffc928", "#7fc48a", "#b98ad8", "#ff9326"][(i * 2) % 5], 2);
        box(g, x - 5.5, y - 18, 11, 4, 1);
        done(g, "#fff3d6", 1.6);
      }
      for (const s of [-1, 1]) line(g, [s * 27, -52, s * 27, 0], C.ink, 3);
      break;
    case "plant":
      for (let i = 0; i < 5; i++) {
        g.save();
        g.translate(0, -18);
        g.rotate((i - 2) * 0.5);
        curve(g, "M0 0C-9 -14 -6 -30 0 -36C6 -30 9 -14 0 0Z", 0, 0, i % 2 ? "#4f9a57" : "#6fbf6a", 2);
        g.restore();
      }
      poly(g, [-12, -20, 12, -20, 9, 0, -9, 0]);
      done(g, "#d8644a");
      break;
    case "table":
      table(g, 60, 26);
      curve(g, "M-9 -31H9L7 -43C5 -47 -5 -47 -7 -43Z", -10, 0, "#59b7ee", 2);
      box(g, 8, -39, 12, 8, 3);
      done(g, "#fff", 2);
      break;
    case "cot":
      break;
  }
};
/** Where the cable of a thing begins. */
export const CABLE: Partial<Record<Kind, [number, number]>> = {
  toaster: [14, -36],
  iron: [16, -36],
  heater: [21, -12],
  radio: [16, -36],
  lamp: [8, -3],
  tank: [22, -32],
};
/** The baby in the cot. `up`: awake, and everybody knows it. */
export const cot = (g: G, up: boolean, time: number) => {
  const b = up ? Math.abs(Math.sin(time * 11)) * 2 : Math.sin(time * 1.6) * 0.8;
  for (const s of [-1, 1]) (box(g, s * 27 - 3, -40, 6, 40, 3), done(g, "#fff"));
  box(g, -25, -16, 50, 9, 2);
  done(g, "#fff");
  g.save();
  g.translate(up ? 0 : -9, up ? -36 - b : -36 - b * 0.3);
  oval(g, 0, 0, 11, 10);
  done(g, "#ffd9b8");
  curve(g, "M-2 -10C-1 -16 5 -15 3 -11", 0, 0, null, 2.4, "#8a5636");
  if (up) {
    for (const s of [-1, 1]) line(g, [s * 6, -3, s * 2.5, -1.4], C.ink, 2);
    oval(g, 0, 4, 4.4, 4);
    done(g, "#a8323c", 2);
    for (const s of [-1, 1]) {
      const t = (time * 2 + (s > 0 ? 0.5 : 0)) % 1;
      oval(g, s * (10 + t * 11), -2 - Math.sin(t * Math.PI) * 8 + t * 8, 2.2, 2.8);
      done(g, "#59b7ee", 1.2);
    }
  } else {
    for (const s of [-1, 1]) curve(g, "M-2.4 0Q0 2 2.4 0", s * 4.4, -1, null, 1.8);
    oval(g, 0, 4, 2.6, 2.2);
    done(g, "#f28aa0", 1.4);
  }
  g.restore();
  if (!up) curve(g, "M-8 -20C2 -29 18 -27 24 -19V-10H-8Z", 0, 0, "#f7c6d4", 2.2);
  for (let i = -2; i < 3; i++)
    (line(g, [i * 9, -31, i * 9, -6], C.ink, 4.6), line(g, [i * 9, -31, i * 9, -6], "#fff", 2.4));
  box(g, -27, -34, 54, 5, 2.5);
  done(g, "#fff", 2);
  box(g, -27, -9, 54, 5, 2.5);
  done(g, "#fff", 2);
  if (!up) sleepy(g, 6, -44, time);
};
export const sleepy = (g: G, x: number, y: number, time: number) => {
  for (let i = 0; i < 2; i++) {
    const t = (time * 0.35 + i * 0.5) % 1;
    g.save();
    g.globalAlpha = Math.sin(t * Math.PI);
    g.translate(x + t * 9 + i * 3, y - t * 15);
    g.scale(0.5 + t * 0.6, 0.5 + t * 0.6);
    line(g, [-4, -4, 4, -4, -4, 4, 4, 4], C.ink, 5);
    line(g, [-4, -4, 4, -4, -4, 4, 4, 4], "#fff", 2.4);
    g.restore();
  }
};
export const dog = (g: G, how: "sleep" | "run" | "sit", time: number) => {
  const F = "#c98a52",
    D = "#8a5636";
  if (how === "sleep") {
    oval(g, 0, -6, 25, 8);
    done(g, "#6fa3c8");
    oval(g, 2, -12, 18, 9 + Math.sin(time * 1.7) * 0.7);
    done(g, F);
    curve(g, "M19 -12C28 -14 26 -5 17 -6", 0, 0, null, 6);
    curve(g, "M19 -12C28 -14 26 -5 17 -6", 0, 0, null, 3, F);
    oval(g, -14, -12, 9.5, 7.5);
    done(g, F);
    oval(g, -10, -11, 4, 7, 0.5);
    done(g, D, 2);
    oval(g, -22, -9, 5, 4);
    done(g, "#e9b880", 2);
    oval(g, -26, -11, 2.4, 2);
    done(g, C.ink, 0);
    curve(g, "M-2.4 0Q0 2 2.4 0", -17, -15, null, 1.8);
    sleepy(g, -14, -26, time);
    return;
  }
  const b = how === "run" ? Math.sin(time * 22) : 0;
  g.save();
  g.translate(0, how === "run" ? -Math.abs(b) * 5 : 0);
  for (const [x, s] of [
    [-10, 1],
    [-5, -1],
    [9, 1],
    [14, -1],
  ])
    rod(g, [x, -14, x + b * 7 * s, 0], F, 4);
  curve(g, "M16 -22C26 -26 25 -36 29 -38", 0, 0, null, 6.4);
  curve(g, "M16 -22C26 -26 25 -36 29 -38", 0, 0, null, 3.4, F);
  box(g, -15, -27, 34, 16, 8);
  done(g, F);
  line(g, [-9, -25, -11, -14], C.red, 4);
  oval(g, -18, -32, 10, 9);
  done(g, F);
  oval(g, -26, -29, 6, 4.6);
  done(g, "#e9b880", 2);
  oval(g, -31, -31, 2.6, 2.2);
  done(g, C.ink, 0);
  oval(g, -20, -35, 1.7);
  done(g, C.ink, 0);
  oval(g, -12, -30, 4.4, 8, -0.35);
  done(g, D, 2);
  curve(g, "M-27 -25C-26 -20 -22 -20 -22 -25Z", 0, 0, "#f28aa0", 1.6);
  g.restore();
};
export const cat = (g: G, how: "sleep" | "jump" | "sit", time: number) => {
  const F = "#5a5568";
  if (how === "sleep") {
    oval(g, 0, -4, 19, 6);
    done(g, "#e98468");
    oval(g, 0, -11, 14, 8 + Math.sin(time * 1.4) * 0.6);
    done(g, F);
    curve(g, "M12 -9C18 -4 4 -1 -6 -4", 0, 0, null, 5.6);
    curve(g, "M12 -9C18 -4 4 -1 -6 -4", 0, 0, null, 3, F);
  } else {
    curve(g, how === "jump" ? "M12 -10C22 -12 26 -22 22 -30" : "M12 -6C24 -6 24 -20 18 -26", 0, 0, null, 6);
    curve(g, how === "jump" ? "M12 -10C22 -12 26 -22 22 -30" : "M12 -6C24 -6 24 -20 18 -26", 0, 0, null, 3.2, F);
    curve(g, "M-8 0C-12 -20 -4 -28 4 -26C14 -22 16 -8 14 0Z", 0, 0, F);
    if (how === "jump") for (const s of [-8, 12]) rod(g, [s, -4, s - 7, 4], F, 4);
  }
  g.save();
  g.translate(-9, how === "sleep" ? -15 : -31);
  curve(g, "M-9 -3L-8 -14L-2 -8H3L9 -14L10 -3C10 8 -9 8 -9 -3Z", 0, 0, F);
  if (how === "sleep") for (const s of [-3.4, 4.4]) curve(g, "M-2 0Q0 1.7 2 0", s, -1, null, 1.6, "#fff");
  else
    for (const s of [-3.4, 4.4])
      (oval(g, s, -2, 2.8, how === "jump" ? 3.6 : 2.6),
        done(g, "#ffe05a", 1.2),
        oval(g, s, -2, 1, 2),
        done(g, C.ink, 0));
  curve(g, "M-1 2H2L0.500 3.500Z", 0, 0, "#f28aa0", 1);
  g.restore();
  if (how === "sleep") sleepy(g, -4, -28, time);
};
/** The butler. `how`: what the last idea has done to him. */
export const butler = (
  g: G,
  how: "calm" | "glad" | "worried" | "soot" | "wet" | "zap",
  time: number,
  hold: { kind: Tool; full: boolean } | null = null,
) => {
  const soot = how === "soot",
    skin = "#ffdcc0",
    coat = "#2f2a4a",
    b =
      how === "zap"
        ? Math.sin(time * 40) * 1.4
        : how === "glad"
          ? -Math.abs(Math.sin(time * 6)) * 4
          : Math.sin(time * 2) * 0.6;
  oval(g, 0, 0, 15, 3.5);
  done(g, "rgba(31,22,48,.25)", 0);
  g.save();
  g.translate(how === "zap" ? b : 0, how === "zap" ? 0 : b);
  for (const s of [-5, 5]) {
    rod(g, [s, -18, s, -3], "#4b4560", 5);
    oval(g, s - 2, -2, 5.5, 3);
    done(g, C.ink, 0);
  }
  /* coat and shirt */
  curve(g, "M-12 -40C-14 -26 -15 -16 -13 -12L-6 -16H6L13 -12C15 -16 14 -26 12 -40C8 -45 -8 -45 -12 -40Z", 0, 0, coat);
  poly(g, [-5, -43, 5, -43, 0, -24]);
  done(g, soot ? "#8a8296" : "#fff", 1.8);
  curve(g, "M-6 -43L0 -40L6 -43V-37L0 -40L-6 -37Z", 0, 0, C.red, 1.6);
  /* arms */
  if (hold) {
    rod(g, [-11, -37, -18, -30, -20, -36], coat, 5);
    rod(g, [11, -37, 19, -34, 21, -42], coat, 5);
    g.save();
    g.translate(24, -51);
    g.scale(0.34, 0.34);
    tool(g, hold.kind, hold.full, time);
    g.restore();
    oval(g, 21, -42, 3.6);
    done(g, "#fff", 1.8);
  } else if (how === "glad") {
    rod(g, [-11, -37, -20, -46], coat, 5);
    rod(g, [11, -37, 20, -46], coat, 5);
    for (const s of [-21, 21]) (oval(g, s, -48, 3.6), done(g, "#fff", 1.8));
  } else {
    rod(g, [-11, -37, -15, -24], coat, 5);
    rod(g, [11, -37, 15, -24], coat, 5);
    for (const s of [-15, 15]) (oval(g, s, -22, 3.6), done(g, "#fff", 1.8));
  }
  /* head */
  oval(g, 0, -55, 12.5, 13);
  done(g, skin);
  for (const s of [-12, 12]) (oval(g, s, -54, 3, 4), done(g, skin, 2));
  if (how === "zap")
    for (let i = -3; i < 4; i++) line(g, [i * 3.4, -65, i * 6.4, -80 + Math.abs(i) * 3 + b * 2], C.ink, 3);
  else if (how === "wet")
    curve(
      g,
      "M-13 -56C-14 -72 14 -72 13 -56C10 -62 7 -60 5 -56C2 -62 -3 -62 -5 -56C-8 -62 -11 -60 -13 -56Z",
      0,
      0,
      "#3a3350",
      2,
    );
  else curve(g, "M-13 -57C-14 -72 14 -72 13 -57C8 -64 -2 -62 -6 -65C-8 -61 -11 -62 -13 -57Z", 0, 0, "#3a3350", 2);
  const wide = how === "zap" || how === "worried" || soot;
  for (const s of [-4.4, 4.4]) {
    if (how === "glad") curve(g, "M-2.600 1Q0 -2.500 2.600 1", s, -55, null, 2);
    else {
      oval(g, s, -55, wide ? 3.2 : 2, wide ? 3.6 : 2.2);
      done(g, wide ? "#fff" : C.ink, wide ? 1.4 : 0);
      if (wide) (oval(g, s, -55, 1.1), done(g, C.ink, 0));
    }
  }
  if (how === "worried") for (const s of [-1, 1]) line(g, [s * 7, -60, s * 3, -62], C.ink, 1.8);
  oval(g, 0, -51.5, 2.2, 1.8);
  done(g, "#f0bd92", 1.4);
  curve(
    g,
    how === "glad"
      ? "M-8 -48C-5 -52 -2 -50 0 -49C2 -50 5 -52 8 -48C5 -47 2 -47 0 -48C-2 -47 -5 -47 -8 -48Z"
      : "M-8 -46C-6 -51 -2 -50 0 -49C2 -50 6 -51 8 -46C5 -47 2 -47 0 -48C-2 -47 -5 -47 -8 -46Z",
    0,
    0,
    "#3a3350",
    1.2,
  );
  if (how === "wet") {
    for (let i = 0; i < 3; i++) {
      const t = (time * 1.4 + i / 3) % 1;
      oval(g, -10 + i * 10, -44 + t * 34, 1.8, 2.6 * (1 - t * 0.4));
      done(g, "#59b7ee", 1);
    }
    g.save();
    g.translate(0, -70);
    curve(g, "M-6 0C-7 -6 1 -7 2 -2L7 -4L5 2C2 5 -4 4 -6 0Z", 0, 0, "#ffc928", 1.8);
    g.restore();
  }
  if (soot) {
    /* a few smudges, and his hair smokes */
    for (const [x, y, a, c] of [
      [-8, -49.5, 2.8, 1.7],
      [8.5, -58, 2.2, 1.5],
      [3, -64, 3, 1.4],
      [-6, -36, 3, 2],
    ]) {
      oval(g, x, y, a, c);
      done(g, "rgba(70,60,80,.6)", 0);
    }
  }
  if (soot)
    for (let i = 0; i < 2; i++) {
      const t = (time * 0.6 + i / 2) % 1;
      g.save();
      g.globalAlpha = 1 - t;
      oval(g, -4 + i * 8, -70 - t * 16, 3 + t * 3);
      done(g, "#837d92", 0);
      g.restore();
    }
  g.restore();
};
/** The neighbour on his ladder, with a bucket. */
export const neighbour = (g: G, throwing: number, time: number) => {
  for (const s of [-9, 9]) rod(g, [s, 60, s, -14], "#c98a4a", 3);
  for (let y = 54; y > -10; y -= 13) line(g, [-9, y, 9, y], C.ink, 3.4);
  g.save();
  g.translate(0, Math.sin(time * 2.4));
  curve(g, "M-11 14C-13 -4 -9 -10 0 -10C9 -10 13 -4 11 14Z", 0, 0, "#4f9a57");
  oval(g, 0, -20, 10.5, 11);
  done(g, "#c98a5b");
  curve(g, "M-15 -24C-10 -28 10 -28 15 -24C12 -36 -12 -36 -15 -24Z", 0, 0, "#ffc928", 2);
  for (const s of [-3.6, 3.6]) (oval(g, s, -20, 1.6), done(g, C.ink, 0));
  curve(g, "M-4 0Q0 5 4 0Z", 0, -15, "#fff", 1.6);
  g.save();
  g.translate(14, -4 - throwing * 8);
  g.rotate(throwing * 1.9);
  g.scale(0.27, 0.27);
  tool(g, "bucket", throwing < 0.5, time);
  g.restore();
  rod(g, [8, -4, 14, 0 - throwing * 8], "#4f9a57", 4);
  g.restore();
};
export { TAU };
