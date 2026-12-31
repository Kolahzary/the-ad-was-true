// What the levels with a heap look like: coins, the open sky behind the tower, his carpet, and the bar that counts.
import { TAU, clamp } from "../../../shared/kit";
import { COIN_RADIUS, type HeapSim } from "./heap";
import { position } from "../../../vendor/actual-gameplay/sim/sk";

type Ctx = CanvasRenderingContext2D;
const INK = "#23123b",
  FACES = 12,
  /* drawn a little bigger than they are, so that no gaps show in a heap */
  R = COIN_RADIUS + 0.7;
/** Under the tower: the bar that counts the coins. */
export const BAR = 36;

let sheet: HTMLCanvasElement | null = null,
  cell = 0;
/* one coin in twelve turns. The light comes from the same side whichever way it has rolled */
const mint = (scale: number) => {
  cell = Math.ceil((R + 1) * 2 * scale);
  sheet = document.createElement("canvas");
  sheet.width = cell * FACES;
  sheet.height = cell;
  const c = sheet.getContext("2d")!;
  for (let i = 0; i < FACES; i++) {
    c.setTransform(scale, 0, 0, scale, cell * (i + 0.5), cell / 2);
    const disc = (r: number, fill: string | CanvasGradient) => {
      c.beginPath();
      c.arc(0, 0, r, 0, TAU);
      c.fillStyle = fill;
      c.fill();
    };
    disc(R, "#8a4b06");
    const rim = c.createLinearGradient(-R, -R, R, R);
    rim.addColorStop(0, "#fff3ae");
    rim.addColorStop(0.45, "#ffc928");
    rim.addColorStop(1, "#d98a0b");
    disc(R - 0.7, rim);
    disc(R - 2.1, "#e79a12");
    disc(R - 2.6, "#ffcf3d");
    c.save();
    c.rotate((i / FACES) * TAU);
    c.beginPath();
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * TAU - Math.PI / 2,
        q = k % 2 ? 1.25 : 2.9;
      c.lineTo(Math.cos(a) * q, Math.sin(a) * q);
    }
    c.closePath();
    c.fillStyle = "#c97a08";
    c.fill();
    c.restore();
    c.beginPath();
    c.arc(0, 0, R - 1.5, Math.PI * 1.05, Math.PI * 1.55);
    c.strokeStyle = "rgba(255,255,255,.85)";
    c.lineWidth = 1.1;
    c.stroke();
  }
};
/** Everything has to be drawn anew: the screen has another size. */
export const melt = () => (sheet = null);

export const coins = (g: Ctx, sim: HeapSim, Y: (y: number) => number, scale: number) => {
  if (!sim.coins.length) return;
  if (!sheet) mint(scale);
  const d = cell / scale;
  for (const { body, look } of sim.coins) {
    const { x, y } = position(body),
      turn = (((-body.getAngle() / TAU + look) % 1) + 1) % 1;
    g.drawImage(sheet!, Math.floor(turn * FACES) * cell, 0, cell, cell, x - d / 2, Y(y) - d / 2, d, d);
  }
};

/** Daylight, hills and clouds, in the pixels of the picture. */
export const sky = (c: Ctx, w: number, h: number, spot: (x: number, y: number) => number) => {
  const air = c.createLinearGradient(0, 0, 0, h);
  air.addColorStop(0, "#3f9fe8");
  air.addColorStop(0.7, "#a9e0fb");
  air.addColorStop(1, "#d8f3ff");
  c.fillStyle = air;
  c.fillRect(0, 0, w, h);
  const u = Math.min(w, h) / 100;
  for (let i = 0; i < 7; i++) {
    const x = spot(i, 21) * w,
      y = (0.05 + spot(i, 22) * 0.5) * h,
      s = (4 + spot(i, 23) * 5) * u;
    c.fillStyle = "rgba(255,255,255,.8)";
    for (const [dx, dy, r] of [
      [0, 0, 1],
      [1.1, 0.25, 0.75],
      [-1.1, 0.3, 0.7],
      [0.4, -0.45, 0.7],
    ]) {
      c.beginPath();
      c.arc(x + dx * s, y + dy * s, r * s, 0, TAU);
      c.fill();
    }
  }
  for (const [base, high, color, k] of [
    [0.8, 0.05, "#7cc36a", 1.6],
    [0.87, 0.035, "#57a84f", 2.7],
    [0.94, 0.02, "#3c8a43", 4.1],
  ] as [number, number, string, number][]) {
    c.beginPath();
    c.moveTo(0, h);
    for (let i = 0; i <= 24; i++)
      c.lineTo((i / 24) * w, h * (base + high * Math.sin((i / 24) * TAU * (k / 2) + k * 2)));
    c.lineTo(w, h);
    c.closePath();
    c.fillStyle = color;
    c.fill();
  }
};

/** Where the coins have to go: a red carpet, and light that rises from it. */
export const carpet = (g: Ctx, sim: HeapSim, Y: (y: number) => number, time: number) => {
  const pot = sim.level.pot;
  if (!pot) return;
  const x = pot.x,
    y = Y(pot.y),
    top = Y(pot.y + Math.min(pot.h, 90)),
    glow = g.createLinearGradient(0, y, 0, top);
  glow.addColorStop(0, `rgba(255,214,90,${0.34 + 0.08 * Math.sin(time * 2.4)})`);
  glow.addColorStop(1, "rgba(255,214,90,0)");
  g.fillStyle = glow;
  g.fillRect(x, top, pot.w, y - top);
  g.fillStyle = "#c62a3f";
  g.fillRect(x, y - 3.5, pot.w, 5);
  g.fillStyle = "#ffd35a";
  for (let q = x + 3; q < x + pot.w - 3; q += 9) g.fillRect(q, y - 1.2, 4.5, 1.6);
};

const star = (g: Ctx, x: number, y: number, r: number, on: boolean) => {
  g.beginPath();
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * TAU - Math.PI / 2,
      q = k % 2 ? r * 0.47 : r;
    g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  g.closePath();
  g.fillStyle = on ? "#ffe04a" : "#5d5a86";
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = 2;
  g.lineJoin = "round";
  g.stroke();
};
let full = 0;
/** How many are there, how many could still come, and what one, two and three stars need. */
export const bar = (g: Ctx, sim: HeapSim, y: number, dt: number, figures: (n: number) => string) => {
  const { need, heaps } = sim.level;
  if (!need || !heaps) return;
  const all = heaps.reduce((a, h) => a + h.count, 0),
    x = 88,
    w = 270,
    at = (n: number) => x + w * clamp(n / all, 0, 1);
  full += (sim.got - full) * Math.min(1, dt * 9);
  g.beginPath();
  g.roundRect(24, y, 354, 28, 14);
  g.fillStyle = "#2c2550";
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = 2.5;
  g.stroke();
  g.fillStyle = "#ffe08a";
  g.font = "800 18px 'Baloo 2',sans-serif";
  g.textAlign = "center";
  g.fillText(figures(sim.got), 56, y + 20.5);
  const strip = (to: number, color: string) => {
    if (to <= x + 1) return;
    g.beginPath();
    g.roundRect(x, y + 9, to - x, 10, 5);
    g.fillStyle = color;
    g.fill();
  };
  strip(at(all), "#17122f");
  strip(at(sim.coins.length), "#6b5a35");
  strip(at(full), "#ffc928");
  need.forEach((n) => star(g, at(n), y + 14, 9.5, sim.got >= n));
};
let up = 0;
/** How far he has climbed: he stands on the heap that grows around him, up to his knees in it. */
export const climb = (sim: HeapSim, x: number, dt: number) => {
  const { pot } = sim.level;
  if (!pot || !sim.coins.length) return 0;
  let top = 0;
  for (const { body, was } of sim.coins) {
    const at = position(body);
    if (was < 60 && at.y < pot.y + pot.h && Math.abs(at.x - x) < 14) top = Math.max(top, at.y + COIN_RADIUS - pot.y);
  }
  up += (Math.max(0, top - 14) - up) * Math.min(1, dt * 7);
  return up;
};
/** A new level: the bar begins at nothing, and he on the floor. */
export const empty = () => (full = up = 0);
