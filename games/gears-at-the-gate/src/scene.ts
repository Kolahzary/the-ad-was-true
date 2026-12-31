// The picture above the board: the gate from the side, what the machine drives, and who comes.
import { figures } from "../../../shared/texts";
import { FOES, HEARTS, NOSES, type Device, type Fight, type Foe } from "./fight";
type G = CanvasRenderingContext2D;
const TAU = Math.PI * 2,
  INK = "#241a2e";
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
const dot = (g: G, x: number, y: number, r: number, fill: string, line = 2) => {
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  g.fillStyle = fill;
  g.fill();
  if (!line) return;
  g.lineWidth = line;
  g.strokeStyle = INK;
  g.stroke();
};
const block = (g: G, x: number, y: number, w: number, h: number, r: number, fill: string, line = 2) => {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fillStyle = fill;
  g.fill();
  if (!line) return;
  g.lineWidth = line;
  g.strokeStyle = INK;
  g.stroke();
};
const poly = (g: G, p: number[], fill: string, line = 2) => {
  g.beginPath();
  for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
  g.closePath();
  g.fillStyle = fill;
  g.fill();
  if (!line) return;
  g.lineWidth = line;
  g.lineJoin = "round";
  g.strokeStyle = INK;
  g.stroke();
};
const COAT: Record<Foe, string> = {
  runner: "#f08a3c",
  raider: "#d1453b",
  shield: "#8a6bb8",
  giant: "#5e9a68",
  farmer: "#4f8fd0",
};
/** Somebody who walks to the left. x is the middle, y the ground; k: 1 for people of 26 px. */
export const person = (g: G, kind: Foe, x: number, y: number, k: number, walk: number, hit = 0) => {
  g.save();
  g.translate(x, y);
  const big = kind === "giant" ? 1.75 : kind === "runner" ? 0.86 : 1;
  g.scale(k * big, k * big);
  const s = Math.sin(walk),
    up = Math.abs(Math.cos(walk)) * 1.4;
  /* legs */
  g.lineWidth = 3.4;
  g.lineCap = "round";
  g.strokeStyle = INK;
  g.beginPath();
  g.moveTo(-2, -7);
  g.lineTo(-2 - s * 4, -1);
  g.moveTo(3, -7);
  g.lineTo(3 + s * 4, -1);
  g.stroke();
  g.translate(0, -up);
  if (kind === "runner") g.rotate(-0.16);
  block(g, -6.5, -17, 13, 12, 5, COAT[kind]);
  dot(g, -1, -21, 6, kind === "farmer" ? "#f3c9a0" : kind === "giant" ? "#a9cf8d" : "#e9b48a");
  /* eyes look to the left */
  g.fillStyle = INK;
  g.fillRect(-5, -22, 1.9, 2.6);
  g.fillRect(-1.6, -22, 1.9, 2.6);
  if (kind === "farmer") {
    poly(g, [-9, -24, 7, -24, 4, -26, 3, -31, -4, -31, -5, -26], "#f2cf62", 1.8);
  } else if (kind === "giant") {
    poly(g, [-6, -25, -8, -31, -3, -27, 1, -27, 6, -31, 5, -25], "#f3e6c8", 1.8);
    g.save();
    g.translate(-7, -12);
    g.rotate(-0.5 - hit * 1.5);
    block(g, -2, -17, 4.4, 18, 2, "#9a6a3c", 1.8);
    g.restore();
  } else if (kind === "runner") {
    block(g, -7, -25.5, 12, 3.4, 1.6, "#fff3d6", 1.6);
  } else {
    poly(g, [-7.5, -22.5, -6, -28, -1, -30.5, 4, -28, 5.5, -22.5], "#8f98a5", 1.8);
    g.save();
    g.translate(-6, -12);
    g.rotate(-0.4 - hit * 1.6);
    block(g, -1.4, -13, 2.8, 14, 1.4, "#b98a55", 1.6);
    g.restore();
  }
  if (kind === "shield") {
    g.beginPath();
    g.ellipse(-8.5, -12.5, 4.6, 11, 0, 0, TAU);
    g.fillStyle = "#aeb9c6";
    g.fill();
    g.lineWidth = 2.2;
    g.strokeStyle = INK;
    g.stroke();
    dot(g, -9.5, -12.5, 2, "#f2c94c", 1.4);
  }
  g.restore();
};
/** The things the machine drives, small enough for a line of text. */
export const sign = (g: G, d: Device, x: number, y: number, k: number) => {
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  g.lineCap = "round";
  if (d === "bow") {
    g.lineWidth = 2.6;
    g.strokeStyle = "#7a4a22";
    g.beginPath();
    g.arc(-3, 0, 7.5, -1.25, 1.25);
    g.stroke();
    g.lineWidth = 1.2;
    g.strokeStyle = INK;
    g.beginPath();
    g.moveTo(-0.6, -7.1);
    g.lineTo(-0.6, 7.1);
    g.stroke();
    g.lineWidth = 1.8;
    g.beginPath();
    g.moveTo(-6, 0);
    g.lineTo(8, 0);
    g.moveTo(5, -3);
    g.lineTo(8, 0);
    g.lineTo(5, 3);
    g.stroke();
  } else if (d === "hammer") {
    g.rotate(0.35);
    block(g, -1.3, -3, 2.8, 12, 1.2, "#a9743f", 1.4);
    block(g, -7, -8, 14, 6.6, 2, "#8f98a5", 1.6);
  } else {
    block(g, -7, -8, 14, 16, 2, "#a9743f", 1.6);
    g.lineWidth = 1.3;
    g.strokeStyle = INK;
    g.beginPath();
    g.moveTo(-2.4, -7);
    g.lineTo(-2.4, 7);
    g.moveTo(2.4, -7);
    g.lineTo(2.4, 7);
    g.moveTo(-6, 0);
    g.lineTo(6, 0);
    g.stroke();
  }
  g.restore();
};
/** Where things are in the picture: the front of the gate, the ground, and how many pixels a step is. */
export const place = (b: Box) => {
  const k = Math.max(0.85, Math.min(1.7, b.h / 128)),
    gate = b.x + 74 * k;
  return { k, gate, ground: b.y + b.h - 15 * k, step: (b.x + b.w - gate - 18 * k) / 9 };
};
export interface Shown {
  f: Fight;
  devices: Device[];
  /** The groups that are still to come, while nobody is on the way yet. */
  queue: [Foe, number][] | null;
  time: number;
  /** Since the last blow at the gate, for the shaking. */
  bang: number;
  mood: "calm" | "glad" | "sad";
}
const hammerAngle = (at: number) => {
  /* lifts slowly, falls quickly */
  const p = (at * NOSES) % 1;
  return p < 0.05
    ? 0.12 * Math.sin(p * 60)
    : p < 0.88
      ? -1.15 * ((p - 0.05) / 0.83)
      : -1.15 * (1 - ((p - 0.88) / 0.12) ** 2);
};
export const scene = (g: G, b: Box, s: Shown) => {
  const { f, devices, time } = s,
    { k, gate, ground, step } = place(b);
  g.save();
  g.beginPath();
  g.roundRect(b.x, b.y, b.w, b.h, 14);
  g.clip();
  const sky = g.createLinearGradient(0, b.y, 0, ground);
  sky.addColorStop(0, "#8fd0ec");
  sky.addColorStop(1, "#fdf1cf");
  g.fillStyle = sky;
  g.fillRect(b.x, b.y, b.w, b.h);
  /* hills */
  g.fillStyle = "#b9d99a";
  g.beginPath();
  g.ellipse(b.x + b.w * 0.55, ground + 8, b.w * 0.35, 34 * k, 0, 0, TAU);
  g.ellipse(b.x + b.w * 0.95, ground + 8, b.w * 0.3, 52 * k, 0, 0, TAU);
  g.fill();
  g.fillStyle = "#8dbb63";
  g.fillRect(b.x, ground - 2, b.w, b.h);
  g.fillStyle = "#d8b884";
  g.fillRect(b.x, ground + 1, b.w, 7 * k);
  const shake = s.bang < 0.3 ? Math.sin(s.bang * 60) * 2 * (1 - s.bang / 0.3) : 0,
    has = (d: Device) => devices.indexOf(d);
  /* the tower, with a dark hole where the door is */
  g.save();
  g.translate(shake, 0);
  const top = ground - 74 * k,
    left = b.x - 6,
    wide = gate - left;
  block(g, left, top, wide, ground - top + 2, 3, "#c8b9a2", 2.4);
  g.fillStyle = "#b3a28a";
  for (let r = 0; r < 5; r++)
    for (let c = 0; c < 4; c++)
      if ((r * 3 + c * 5) % 4 === 0)
        g.fillRect(left + 8 + c * 19 * k + (r % 2) * 8, top + 8 + r * 14 * k, 13 * k, 7 * k);
  for (let c = 0; c < 4; c++)
    block(g, left + 2 + c * ((wide - 4) / 4), top - 11 * k, (wide - 4) / 4 - 5 * k, 13 * k, 2, "#d6c8b1", 2.2);
  const dw = 26 * k,
    dh = 42 * k,
    dx = gate - dw,
    door = has("door"),
    open = door < 0 ? 0 : f.at[door];
  g.fillStyle = "#3c2c2a";
  g.fillRect(dx, ground - dh, dw, dh);
  g.save();
  g.beginPath();
  g.rect(dx - 2, ground - dh, dw + 4, dh + 2);
  g.clip();
  g.translate(0, -open * dh * 0.92);
  block(g, dx + 1, ground - dh, dw - 2, dh, 2, door < 0 ? "#8b5a34" : "#a9743f", 2);
  g.lineWidth = 2;
  g.strokeStyle = INK;
  g.beginPath();
  for (let i = 1; i < 3; i++) {
    g.moveTo(dx + (dw * i) / 3, ground - dh);
    g.lineTo(dx + (dw * i) / 3, ground);
  }
  g.moveTo(dx, ground - dh * 0.66);
  g.lineTo(gate, ground - dh * 0.66);
  g.moveTo(dx, ground - dh * 0.3);
  g.lineTo(gate, ground - dh * 0.3);
  g.stroke();
  g.restore();
  g.lineWidth = 2.4;
  g.strokeRect(dx, ground - dh, dw, dh);
  /* somebody looks out of the window */
  dot(g, left + 24 * k, ground - 40 * k, 9 * k, "#3c2c2a");
  dot(g, left + 24 * k, ground - 38 * k, 5.5 * k, "#f3c9a0", 1.6);
  g.fillStyle = INK;
  g.fillRect(left + 24 * k, ground - 40 * k, 1.8, 2.6);
  g.fillRect(left + 27.5 * k, ground - 40 * k, 1.8, 2.6);
  g.lineWidth = 1.5;
  g.beginPath();
  if (s.mood === "glad") g.arc(left + 25.5 * k, ground - 37 * k, 2.6 * k, 0.2, 2.9);
  else if (s.mood === "sad") g.arc(left + 25.5 * k, ground - 33.5 * k, 2.4 * k, 3.5, 5.9);
  else {
    g.moveTo(left + 24 * k, ground - 35.5 * k);
    g.lineTo(left + 27.5 * k, ground - 35.5 * k);
  }
  g.stroke();
  /* the bow stands on the tower */
  const bow = has("bow"),
    by = top - 15 * k,
    bx = gate - 22 * k;
  if (bow >= 0) {
    const p = f.at[bow];
    block(g, bx - 4 * k, by + 1, 8 * k, 14 * k, 2, "#8b5a34", 2);
    g.save();
    g.translate(bx, by);
    g.rotate(0.12);
    g.lineWidth = 4 * k;
    g.lineCap = "round";
    g.strokeStyle = INK;
    g.beginPath();
    g.arc(4 * k, 0, 13 * k, -1.2, 1.2);
    g.stroke();
    g.lineWidth = 2.2 * k;
    g.strokeStyle = "#a9743f";
    g.stroke();
    g.lineWidth = 1.4;
    g.strokeStyle = INK;
    g.beginPath();
    g.moveTo(8.7 * k, -12 * k);
    g.lineTo((8 - 17 * p) * k, 0);
    g.lineTo(8.7 * k, 12 * k);
    g.stroke();
    g.lineWidth = 2.6;
    g.beginPath();
    g.moveTo((8 - 17 * p) * k, 0);
    g.lineTo((27 - 17 * p) * k, 0);
    g.stroke();
    g.restore();
  }
  /* the hammer hangs on a beam above the door */
  const hammer = has("hammer");
  if (hammer >= 0) {
    const hx = gate - 4 * k,
      hy = ground - 52 * k;
    block(g, hx - 10 * k, hy - 4 * k, 16 * k, 8 * k, 3, "#8b5a34", 2);
    g.save();
    g.translate(hx + 4 * k, hy);
    g.rotate(hammerAngle(f.at[hammer]) + 0.95);
    block(g, 0, -2.4 * k, 34 * k, 5 * k, 2, "#a9743f", 2);
    block(g, 30 * k, -8 * k, 15 * k, 20 * k, 4, "#7d8794", 2.4);
    g.restore();
  }
  g.restore();
  /* everybody, the farthest first */
  const l = f.all.map((w, i) => ({ w, i })).sort((p, q) => q.w.x - p.w.x);
  for (const { w, i } of l) {
    const x = gate + 13 * k + w.x * step;
    if (x > b.x + b.w + 40 || w.in) continue;
    const gone = w.gone < 0 ? 0 : (f.t - w.gone) / 0.7;
    if (gone >= 1) continue;
    const pk = k * 1.02,
      stand = w.x < 2.3 && w.gone < 0 && w.wait < FOES[w.kind].wait;
    if (!gone) {
      person(
        g,
        w.kind,
        x,
        ground + 4 * k,
        pk,
        stand ? 0 : time * 6 * Math.sqrt(FOES[w.kind].speed) + i,
        stand && w.wait < 0.35 ? 1 : 0,
      );
      /* what a tough one has left */
      const hp = FOES[w.kind].hp;
      if (hp > 2 && w.hp < hp) {
        block(g, x - 15 * k, ground - 62 * k, 30 * k, 6 * k, 3, INK, 0);
        block(g, x - 14 * k, ground - 61 * k, (28 * k * w.hp) / hp, 4 * k, 2, "#ff7a5c", 0);
      }
    } else {
      g.save();
      g.globalAlpha = 1 - gone;
      g.translate(x + gone * 26 * k, ground + 4 * k - Math.sin(gone * Math.PI) * 26 * k);
      g.rotate(gone * 2.6);
      person(g, w.kind, 0, 0, pk, 0);
      g.restore();
    }
  }
  /* arrows */
  for (const a of f.shots) {
    const w = f.all[a.who],
      tx = gate + 13 * k + w.x * step,
      ty = ground - 13 * k,
      sx = bx + 14 * k,
      x = sx + (tx - sx) * a.t,
      hill = 20 * k,
      y = by + (ty - by) * a.t - Math.sin(a.t * Math.PI) * hill,
      turn = Math.atan2(ty - by - Math.cos(a.t * Math.PI) * Math.PI * hill, tx - sx);
    g.save();
    g.translate(x, y);
    g.rotate(turn);
    g.lineWidth = 2.6;
    g.strokeStyle = INK;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(-15 * k, 0);
    g.lineTo(0, 0);
    g.moveTo(-5 * k, -3.4 * k);
    g.lineTo(0, 0);
    g.lineTo(-5 * k, 3.4 * k);
    g.stroke();
    g.restore();
  }
  /* what the gate can still take */
  for (let i = 0; i < HEARTS; i++) {
    const x = b.x + 11 + (i % 3) * 14,
      y = b.y + 11 + Math.floor(i / 3) * 13;
    g.save();
    g.translate(x, y);
    g.beginPath();
    g.moveTo(-5, -5);
    g.lineTo(5, -5);
    g.lineTo(5, 0);
    g.quadraticCurveTo(4, 5, 0, 7);
    g.quadraticCurveTo(-4, 5, -5, 0);
    g.closePath();
    g.fillStyle = i < f.hearts ? "#ff6f59" : "rgba(60,40,40,.25)";
    g.fill();
    g.lineWidth = 1.6;
    g.strokeStyle = INK;
    g.stroke();
    g.restore();
  }
  /* who comes, in their order */
  if (s.queue) {
    const n = s.queue.length,
      each = Math.min(46, (b.w - (gate - b.x) - 14) / n),
      from = b.x + b.w - each * n - 6;
    block(g, from - 5, b.y + 5, each * n + 6, 45, 10, "rgba(255,248,230,.88)", 2);
    s.queue.forEach(([kind, many], i) => {
      const x = from + each * (i + 0.5) - (many > 1 ? 7 : 0);
      person(g, kind, x, b.y + 45, kind === "giant" ? 0.72 : 1, 0);
      if (many < 2) return;
      g.font = "800 15px 'Baloo 2',system-ui,sans-serif";
      g.fillStyle = INK;
      g.textAlign = "left";
      g.textBaseline = "alphabetic";
      g.fillText(figures(`×${many}`), x + 8, b.y + 43);
    });
  }
  g.restore();
  g.beginPath();
  g.roundRect(b.x, b.y, b.w, b.h, 14);
  g.lineWidth = 3;
  g.strokeStyle = INK;
  g.stroke();
};
/** The horde in groups, the nearest first. */
export const groups = (foes: [Foe, number][]) => {
  const out: [Foe, number][] = [];
  for (const [k] of [...foes].sort((a, b) => a[1] / FOES[a[0]].speed - b[1] / FOES[b[0]].speed))
    if (out.length && out[out.length - 1][0] === k) out[out.length - 1][1]++;
    else out.push([k, 1]);
  return out;
};
