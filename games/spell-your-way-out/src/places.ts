// Walls, doors, roofs and water that the scenes are built from.
import { box, C, curve, done, line, mix, oval, poly, rod, spot } from "./art.ts";
import type { G } from "./art.ts";
/** The pictures are 360 wide, the floor is at 250. On long phones there is more above and below. */
export const TOP = -420,
  LOW = 620;
export const bricks = (g: G, c: string, d: string, x = 0, y = TOP, w = 360, h = 250 - TOP) => {
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  g.fillStyle = c;
  g.fillRect(x, y, w, h);
  g.fillStyle = d;
  for (let r = Math.floor(y / 22); r < (y + h) / 22; r++)
    for (let i = -1; i < w / 44 + 1; i++)
      if (spot(r * 31 + i, 4) > 0.55) g.fillRect(x + i * 44 + (r % 2 ? 22 : 0) + 2, r * 22 + 2, 40, 18);
  g.restore();
};
export const ground = (g: G, c: string, edge: string, y = 250, x = 0, w = 360) => {
  g.fillStyle = c;
  g.fillRect(x, y, w, LOW - y);
  g.fillStyle = edge;
  g.fillRect(x, y, w, 6);
  line(g, [x, y, x + w, y], C.ink, 3);
};
export const room = (g: G, wall: string, dark: string, floor: string, edge: string) => {
  bricks(g, wall, dark);
  g.fillStyle = "rgba(35,18,59,.13)";
  g.fillRect(0, 232, 360, 18);
  ground(g, floor, edge);
};
export const sky = (g: G, a: string, b: string, y = 250) => {
  const q = g.createLinearGradient(0, y - 340, 0, y);
  q.addColorStop(0, a);
  q.addColorStop(1, b);
  g.fillStyle = q;
  g.fillRect(0, TOP, 360, LOW - TOP);
};
export const night = (g: G, y = 250, a = "#1d2660", b = "#5b62b0") => {
  sky(g, a, b, y);
  g.fillStyle = "rgba(255,255,255,.8)";
  for (let i = 0; i < 40; i++) g.fillRect(spot(i, 1) * 360, y - 60 - spot(i, 2) * 360, 1.8, 1.8);
  oval(g, 292, y - 178, 20);
  done(g, "#fff3cf", 0);
};
export const clouds = (g: G, t: number, y: number, c = "rgba(255,255,255,.6)", speed = 14) => {
  g.fillStyle = c;
  for (let i = 0; i < 4; i++) {
    const x = ((spot(i, 7) * 460 + t * speed * (0.6 + spot(i, 8))) % 460) - 50;
    for (const [a, b, r] of [
      [0, 0, 14],
      [16, -7, 18],
      [34, 0, 14],
    ]) {
      g.beginPath();
      g.arc(x + a, y - i * 34 + b, r, 0, 7);
      g.fill();
    }
  }
};
/** A door in the wall that swings open: k from 0 to 1. */
export const door = (
  g: G,
  x: number,
  k: number,
  kind: "bars" | "wood" | "iron" | "gate" = "wood",
  y = 250,
  h = 118,
  behind = "#ffe9a8",
) => {
  const w = 62;
  box(g, x - w / 2 - 6, y - h - 6, w + 12, h + 6, [6, 6, 0, 0]);
  done(g, kind === "gate" ? "#5a4a78" : "#8d88a8");
  g.fillStyle = kind === "bars" ? "#54487e" : behind;
  g.fillRect(x - w / 2, y - h, w, h);
  const s = mix(1, 0.16, k);
  g.save();
  g.translate(x - w / 2, y - h);
  g.scale(s, 1);
  if (kind === "bars" || kind === "gate") {
    for (let i = 0; i < 5; i++) rod(g, [6 + i * 12.5, 2, 6 + i * 12.5, h - 2], C.iron, 3.4);
    for (const q of [8, h * 0.5, h - 8]) rod(g, [3, q, w - 3, q], C.iron, 3.4);
    box(g, w - 20, h * 0.5 - 11, 17, 24, 3);
    done(g, C.gold);
    oval(g, w - 11.5, h * 0.5 - 1, 3);
    done(g, C.ink, 0);
  } else {
    box(g, 0, 0, w, h, 2);
    done(g, kind === "iron" ? "#6d6a92" : C.wood);
    if (kind === "wood") for (const q of [15, 31, 47]) line(g, [q, 3, q, h - 3], C.woodD, 2.4);
    for (const q of [16, h - 20]) rod(g, [2, q, 26, q], "#4c4a68", 4);
    oval(g, w - 11, h * 0.54, 4.5);
    done(g, C.gold, 2);
  }
  g.restore();
  line(g, [x - w / 2, y, x + w / 2, y], C.ink, 3);
};
export const window_ = (g: G, x: number, y: number, w = 74, h = 62) => {
  box(g, x - w / 2 - 6, y - h / 2 - 6, w + 12, h + 12, 3);
  done(g, "#8d88a8");
  g.fillStyle = "#2b3a80";
  g.fillRect(x - w / 2, y - h / 2, w, h);
  g.fillStyle = "#fff3cf";
  oval(g, x + w * 0.2, y - h * 0.18, 9);
  g.fill();
  g.fillStyle = "#fff";
  for (let i = 0; i < 6; i++) g.fillRect(x - w / 2 + spot(i, 3) * w, y - h / 2 + spot(i, 5) * h, 2, 2);
};
/** Water up to y, over everything behind it. */
export const water = (g: G, y: number, t: number, c = "#3f93d8", front = true) => {
  g.beginPath();
  g.moveTo(0, LOW);
  for (let x = 0; x <= 372; x += 12) g.lineTo(x, y + Math.sin(x * 0.05 + t * 2) * 3);
  g.lineTo(372, LOW);
  g.closePath();
  g.globalAlpha = front ? 0.86 : 1;
  g.fillStyle = c;
  g.fill();
  g.globalAlpha = 1;
  g.beginPath();
  for (let x = 0; x <= 372; x += 12) g.lineTo(x, y + Math.sin(x * 0.05 + t * 2) * 3);
  g.strokeStyle = "rgba(255,255,255,.75)";
  g.lineWidth = 3;
  g.stroke();
  for (let i = 0; i < 9; i++) {
    const x = (spot(i, 61) * 400 + t * 9) % 400;
    line(g, [x - 20, y + 22 + i * 19, x + 4, y + 22 + i * 19], "rgba(255,255,255,.25)", 2.4);
  }
};
export const roofline = (g: G, x: number, w: number, y: number, c = "#7c3f55", wall = "#6a5a9c") => {
  bricks(g, wall, "#61528f", x + 8, y + 12, w - 16, LOW - y);
  g.strokeStyle = C.ink;
  g.lineWidth = 3;
  g.strokeRect(x + 8, y + 12, w - 16, LOW - y);
  box(g, x, y, w, 15, 3);
  done(g, c);
  for (let i = 14; i < w - 4; i += 16) line(g, [x + i, y + 3, x + i, y + 12], "#5e2f42", 2);
};
export const barrel = (g: G, x: number, y: number) => {
  curve(g, "M-14 0C-19 -12 -19 -24 -14 -36H14C19 -24 19 -12 14 0Z", x, y, C.wood);
  for (const q of [-9, -27]) line(g, [x - 16, y + q, x + 16, y + q], "#4c4a68", 3.4);
};
export const boat = (g: G, x: number, y: number, t: number) => {
  curve(g, "M-52 -12C-30 -3 30 -3 52 -12C46 12 30 17 0 17C-30 17 -46 12 -52 -12Z", x, y + Math.sin(t * 2) * 2, C.redD);
  line(g, [x - 32, y + 7 + Math.sin(t * 2) * 2, x + 32, y + 7 + Math.sin(t * 2) * 2], C.woodL, 3.4);
};
export const palm = (g: G, x: number, y: number, t: number) => {
  curve(g, "M-6 0C-8 -44 0 -76 12 -98L20 -95C10 -72 6 -42 9 0Z", x, y, C.wood);
  for (const a of [-3, -2.4, -1.7, -0.8, -0.2, 0.3]) {
    const w = a + Math.sin(t * 1.3 + a) * 0.05;
    oval(g, x + 16 + Math.cos(w) * 26, y - 98 + Math.sin(w) * 17, 28, 8, w);
    done(g, C.green);
  }
  for (const q of [9, 21]) (oval(g, x + q, y - 90, 6), done(g, C.brown, 2));
};
export { poly };
