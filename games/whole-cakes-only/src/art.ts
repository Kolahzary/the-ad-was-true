// Cakes, plates, the glass covers and the cat. Everything is drawn around 0,0 for a plate of radius 40.
import { figures } from "../../../shared/texts";
import { C, box, curve, done, line, oval, poly, spot, words, type G } from "./brush";
import type { Order, Plate } from "./rules";

/** Name, top, side, light. The toppings differ too, so nobody needs the colours. */
export const CAKES = [
  { name: "lemon", c: ["#ffe05a", "#e0a800", "#fff3b0"] },
  { name: "chocolate", c: ["#8a5035", "#542c1c", "#b87a58"] },
  { name: "strawberry", c: ["#ff9db8", "#d94f78", "#ffd3df"] },
  { name: "mint", c: ["#8edcb4", "#3b9c74", "#cdf5e0"] },
  { name: "blueberry", c: ["#a99cf0", "#5f4bc0", "#d9d2ff"] },
  { name: "caramel", c: ["#e8a04c", "#a8601c", "#ffd9a0"] },
];
export const R = 40;
const A = (Math.PI * 2) / 6;
const wedge = (g: G, r: number, r0 = 0) => {
  g.beginPath();
  if (r0) g.arc(0, 0, r0, -A / 2, A / 2);
  else g.moveTo(0, 0);
  g.arc(0, 0, r, r0 ? A / 2 : -A / 2, r0 ? -A / 2 : A / 2, !!r0);
  g.closePath();
};
/** Drawing the same thing hundreds of times a second is work for a phone: draw it once, big, and copy it.
    box: how far the drawing reaches to every side. */
const BIG = 4,
  drawn: Record<string, HTMLCanvasElement> = {};
const copyOf = (g: G, id: string, box: number, draw: (g: G) => void) => {
  let c = drawn[id];
  if (!c) {
    c = drawn[id] = document.createElement("canvas");
    c.width = c.height = box * 2 * BIG;
    const q = c.getContext("2d")!;
    q.scale(BIG, BIG);
    q.translate(box, box);
    draw(q);
  }
  g.drawImage(c, -box, -box, box * 2, box * 2);
};
/** One slice with its tip at 0,0, pointing to the right. */
export const slice = (g: G, k: number) => copyOf(g, `slice${k}`, 38, (q) => icing(q, k, 33));
const icing = (g: G, k: number, r: number) => {
  const { c } = CAKES[k];
  wedge(g, r);
  done(g, c[1], 2);
  wedge(g, r - 5);
  g.fillStyle = c[0];
  g.fill();
  /* light on the icing */
  g.beginPath();
  g.arc(0, 0, r - 9, -A / 2 + 0.16, A / 2 - 0.16);
  g.strokeStyle = c[2];
  g.lineWidth = 2.4;
  g.lineCap = "round";
  g.stroke();
  g.save();
  g.translate(r * 0.6, 0);
  if (k === 0) {
    oval(g, 0, 0, 6);
    done(g, "#fffbe0", 1.4);
    for (let i = 0; i < 5; i++) {
      const a = i * 1.257;
      line(g, [Math.cos(a) * 1.4, Math.sin(a) * 1.4, Math.cos(a) * 4.4, Math.sin(a) * 4.4], "#f0b400", 1.7);
    }
  } else if (k === 1)
    for (let i = 0; i < 7; i++) {
      const x = -7 + spot(i, 3) * 15,
        y = (spot(i, 5) - 0.5) * 11,
        a = spot(i, 7) * 3;
      line(
        g,
        [x, y, x + Math.cos(a) * 3.2, y + Math.sin(a) * 3.2],
        ["#fff", "#ffc928", "#ff9db8", "#8edcb4"][i % 4],
        2.1,
      );
    }
  else if (k === 2) {
    curve(g, "M7 0C5 -7 -3 -7 -6 -4L-6 4C-3 7 5 7 7 0Z", 0, 0, "#e8304a", 1.5);
    for (const [x, y] of [
      [-2, -2],
      [2, 1],
      [-2.5, 2.8],
    ]) {
      oval(g, x, y, 0.8);
      g.fillStyle = "#ffe9a0";
      g.fill();
    }
    curve(g, "M-5 -5L-10 -3L-7 0L-10 3L-5 5Z", 0, 0, "#4fae5a", 1.3);
  } else if (k === 3) {
    curve(g, "M-8 0C-5 -8 4 -8 8 0C4 8 -5 8 -8 0Z", 0, 0, "#2f8a5c", 1.5);
    line(g, [-6, 0, 6, 0], "#cdf5e0", 1.5);
    line(g, [-1, 0, 2, -3.5], "#cdf5e0", 1.2);
    line(g, [-1, 0, 2, 3.5], "#cdf5e0", 1.2);
  } else if (k === 4)
    for (const [x, y] of [
      [-4.5, 0],
      [4, -4.6],
      [4, 4.6],
    ]) {
      oval(g, x, y, 4.2);
      done(g, "#3f4fc0", 1.4);
      oval(g, x - 1, y - 1.2, 1.2);
      g.fillStyle = "#b8c4ff";
      g.fill();
    }
  else {
    g.beginPath();
    for (let i = 0; i <= 26; i++) {
      const a = i * 0.42,
        q = 0.4 + i * 0.27;
      g.lineTo(Math.cos(a) * q, Math.sin(a) * q);
    }
    g.strokeStyle = "#7a3f0c";
    g.lineWidth = 2.2;
    g.stroke();
  }
  g.restore();
};
/** Where the slices of a plate lie: the kinds one after the other. */
export const seats = (p: Plate): number[] => p.flatMap((n, k) => Array(n).fill(k));
export const angle = (i: number) => -Math.PI / 2 + A / 2 + i * A;
export const dish = (g: G) => copyOf(g, "dish", 48, china);
const china = (g: G) => {
  oval(g, 0, 4, R, R);
  g.fillStyle = "rgba(70,30,40,.22)";
  g.fill();
  oval(g, 0, 0, R);
  done(g, C.plate, 2.4);
  oval(g, 0, 0, R - 6);
  g.strokeStyle = C.plateD;
  g.lineWidth = 2;
  g.stroke();
};
export const cakes = (g: G, p: Plate, skip = 0) => {
  const s = seats(p);
  for (let i = 0; i < s.length - skip; i++) {
    g.save();
    g.rotate(angle(i));
    slice(g, s[i]);
    g.restore();
  }
};
export const plate = (g: G, p: Plate, x: number, y: number, k = 1) => {
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  dish(g);
  cakes(g, p);
  g.restore();
};
/** A free place: a paper doily. */
export const doily = (g: G, on: boolean) => copyOf(g, `doily${on}`, 46, (q) => lace(q, on));
const lace = (g: G, on: boolean) => {
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8;
    oval(g, Math.cos(a) * 35, Math.sin(a) * 35, 7.4);
    g.fillStyle = on ? "#fff3c4" : "rgba(255,255,255,.5)";
    g.fill();
  }
  oval(g, 0, 0, 35);
  g.fillStyle = on ? "#fff3c4" : "rgba(255,255,255,.5)";
  g.fill();
  g.setLineDash([3, 5]);
  oval(g, 0, 0, 28);
  g.strokeStyle = on ? C.goldD : "rgba(150,90,60,.45)";
  g.lineWidth = 2;
  g.stroke();
  g.setLineDash([]);
};
export const cover = (g: G, p?: Plate) => {
  if (p) return dome(g, p);
  oval(g, 0, 26, 38, 11);
  done(g, "#e8c98a", 2.2);
  curve(g, "M-33 25V0C-33 -40 33 -40 33 0V25Q0 36 -33 25Z", 0, 0, "rgba(214,240,250,.72)", 2.4);
  oval(g, 0, -34, 5.5);
  done(g, C.gold, 2);
  curve(g, "M-24 12V0C-24 -14 -17 -20 -10 -23", 0, 0, null, 4, "rgba(255,255,255,.9)");
};
/** The glass with something under it, seen from above, so that one can count the slices. */
const dome = (g: G, p: Plate) => {
  dish(g);
  cakes(g, p);
  oval(g, 0, 0, R + 3);
  done(g, "rgba(205,236,250,.3)", 2.6);
  curve(g, "M-32 -8C-29 -22 -20 -30 -8 -33", 0, 0, null, 5, "rgba(255,255,255,.95)");
  curve(g, "M31 13C28 21 23 27 17 30", 0, 0, null, 3.4, "rgba(255,255,255,.8)");
  oval(g, 0, 0, 7);
  done(g, C.gold, 2.2);
};
export const cat = (g: G, time: number, n: number, up = 0) => {
  const b = Math.sin(time * 1.8) * 1.2;
  g.save();
  g.translate(0, -up * 50);
  g.globalAlpha = 1 - up;
  oval(g, 0, 20, 38, 10);
  g.fillStyle = "rgba(70,30,40,.22)";
  g.fill();
  curve(
    g,
    `M-36 14C-40 ${-14 - b} -8 ${-28 - b} 14 ${-20 - b}C34 -16 42 4 34 18C24 30 -26 30 -36 14Z`,
    0,
    0,
    "#8d8aa8",
    2.4,
  );
  for (const x of [-2, 9, 20]) line(g, [x, -20 - b, x - 2, -10 - b], "#66627f", 3);
  curve(g, "M34 14C44 26 14 34 -8 27C-14 25 -10 19 -4 21C10 24 24 22 26 14Z", 0, 0, "#a8a5c2", 2.2);
  curve(g, "M-36 2L-38 -13L-27 -7H-15L-5 -13L-5 3C-5 16 -36 16 -36 2Z", 0, 0, "#a8a5c2", 2.4);
  for (const x of [-28, -14]) curve(g, `M${x - 3.5} 1Q${x} 4 ${x + 3.5} 1`, 0, 0, null, 2);
  curve(g, "M-23 4H-19L-21 6.500Z", 0, 0, "#ff9db8", 1.2);
  if (n) {
    oval(g, 24, -24, 13);
    done(g, C.gold, 2.4);
    words(g, figures(n), 24, -17.5, 19, C.ink, 0);
  }
  g.restore();
};
/** A mouse with a slice on its mind: k is what it likes, n how many it still wants. up: on its way out. munch: 1 is a full mouth. */
export const mouse = (g: G, time: number, k: number, n: number, up = 0, munch = 0) => {
  const b = Math.sin(time * 3.1 + k) * 0.8,
    c = Math.sin(munch * Math.PI * 3) * 3;
  g.save();
  g.translate(-up * 46, up * 14);
  g.globalAlpha = 1 - up;
  oval(g, -2, 27, 30, 8);
  g.fillStyle = "rgba(70,30,40,.22)";
  g.fill();
  /* the tail, the body, the ears, the head */
  curve(g, "M14 22C34 30 42 14 33 6", 0, 0, null, 7);
  curve(g, "M14 22C34 30 42 14 33 6", 0, 0, null, 3, "#f2a3a8");
  curve(g, `M-24 28C-27 ${2 - b} -12 ${-6 - b} -2 ${-6 - b}C12 ${-6 - b} 24 6 20 28Z`, 0, 0, "#b98f74", 2.4);
  curve(g, "M-14 28C-16 14 -8 8 -2 8C6 8 12 14 10 28Z", 0, 0, "#f0dcc6", 0);
  for (const x of [-20, 14]) {
    oval(g, x, -22 - b, 11);
    done(g, "#b98f74", 2.4);
    oval(g, x, -21 - b, 6.4);
    g.fillStyle = "#f2a3a8";
    g.fill();
  }
  oval(g, -3, -9 - b, 17.5, 14.5 + c * 0.3);
  done(g, "#cda488", 2.4);
  for (const x of [-10, 4]) {
    oval(g, x, -12 - b, 2.6, 3);
    g.fillStyle = C.ink;
    g.fill();
    oval(g, x - 0.8, -13 - b, 0.9);
    g.fillStyle = "#fff";
    g.fill();
  }
  oval(g, -3, -5 - b, 3, 2.3);
  done(g, "#f2718c", 1.3);
  for (const [x, y] of [
    [-15, -5],
    [-15, -1],
    [9, -5],
    [9, -1],
  ])
    line(g, [x, y - b, x + (x < 0 ? -9 : 9), y - b + (y < -3 ? -1.5 : 1.5)], C.ink, 1.1);
  oval(g, -3, 0.5 - b, 2.4 + Math.abs(c) * 0.7, 1.2 + Math.abs(c) * 0.7);
  g.fillStyle = C.ink;
  g.fill();
  /* what it likes, on a sign that it holds up */
  if (n) {
    box(g, -39, 3, 32, 33, 6);
    done(g, "#fffdf4", 2.2);
    g.save();
    g.translate(-36, 19.5);
    g.scale(0.82, 0.82);
    slice(g, k);
    g.restore();
    oval(g, 24, -24, 13);
    done(g, "#fff", 2.4);
    words(g, figures(n), 24, -17.5, 19, C.ink, 0);
  }
  g.restore();
};
/** The box a cake goes home in. open: 1 is open, 0 is shut. */
export const parcel = (g: G, open: number) => {
  box(g, -30, -16, 60, 38, 4);
  done(g, C.rose, 2.6);
  line(g, [0, -15, 0, 21], C.cream, 7);
  if (open > 0.05) poly(g, [-33, -16, 33, -16, 27, -16 - 24 * open, -27, -16 - 24 * open]);
  else box(g, -34, -25, 68, 13, 3);
  done(g, "#ff86a4", 2.6);
  if (open < 0.3) {
    curve(g, "M0 -25C-20 -44 -24 -26 0 -25C20 -44 24 -26 0 -25Z", 0, 0, C.cream, 2.2);
  }
};
/** A note on the rail: what somebody wants. 44 wide, 46 high, the top in the middle at 0,0. */
export const note = (g: G, o: Order, ok: boolean, pop: number) => {
  const s = 1 + Math.sin(Math.min(1, pop) * Math.PI) * 0.25;
  g.save();
  g.scale(s, s);
  box(g, -21, 2, 42, 43, 5);
  done(g, ok ? "#d9f2c8" : "#fffdf4", 2);
  box(g, -5, -3, 10, 9, 2.5);
  done(g, C.rose, 1.8);
  g.save();
  g.translate(0, 26);
  g.scale(0.47, 0.47);
  if (ok) g.globalAlpha = 0.35;
  if (o.is === "whole") cakes(g, only([[o.k, 6]]));
  else if (o.is === "half")
    cakes(
      g,
      only([
        [o.k, 3],
        [o.l, 3],
      ]),
    );
  else if (o.is === "small") {
    oval(g, 0, 0, 33);
    g.strokeStyle = "#c9b8a0";
    g.lineWidth = 2.4;
    g.setLineDash([5, 5]);
    g.stroke();
    g.setLineDash([]);
    cakes(g, only([[o.k, 4]]));
  } else {
    oval(g, 0, 0, 33);
    done(g, "#efe3cf", 2.4);
    words(g, "?", 0, 15, 42, C.ink, 0);
  }
  g.restore();
  if (ok) {
    line(g, [-10, 27, -3, 34, 11, 17], C.ink, 9);
    line(g, [-10, 27, -3, 34, 11, 17], "#3fae5a", 5);
  }
  g.restore();
};
const only = (q: [number, number][]) => {
  const p: Plate = Array(6).fill(0);
  for (const [k, n] of q) p[k] = n;
  return p;
};
/** The shop behind and under everything. y: where the counter begins. */
export const shop = (g: G, w: number, h: number, y: number) => {
  g.fillStyle = C.wall;
  g.fillRect(0, 0, w, y);
  g.fillStyle = C.wallD;
  for (let x = 0; x < w; x += 44) g.fillRect(x, 0, 22, y);
  const s = g.createLinearGradient(0, y, 0, h);
  s.addColorStop(0, "#e3a268");
  s.addColorStop(1, "#c57f48");
  g.fillStyle = s;
  g.fillRect(0, y, w, h - y);
  for (let i = 0; i < h / 34; i++) {
    const q = y + 12 + i * 34;
    line(g, [0, q, w, q], "rgba(120,60,30,.16)", 2);
    for (let x = spot(i, 2) * 180; x < w; x += 190) line(g, [x, q, x, q + 34], "rgba(120,60,30,.16)", 2);
  }
  g.fillStyle = "#fff6df";
  g.fillRect(0, y - 5, w, 8);
  line(g, [0, y - 5, w, y - 5], C.ink, 2.4);
  line(g, [0, y + 4, w, y + 4], C.ink, 2.4);
};
