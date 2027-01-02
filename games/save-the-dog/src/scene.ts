// Drawing of our own additions: fans and wind, kennels, planks, honey, walls on a timer. y goes down here, the rules count it up.
import type { Vec } from "../../../vendor/actual-gameplay/sim/sk";
import { C, TAU, at, clamp, dog, ink, oval, paint, pen, poly, ring, rr, spot } from "./art";
import { STEM } from "./flowers";
import { HOME, PLANK, type FanSpec, type Sim } from "./rules";

const HONEY = "#f7a81b",
  HONEYL = "#ffd76a",
  HONEYD = "#c9720a";
type Up = (y: number) => number;

/** The housing with its blades, at the end the wind comes from. */
const housing = (f: FanSpec, Y: Up, turn: number) => {
  const g = pen.g,
    side = f.way === "left" || f.way === "right",
    long = side ? f.h : f.w,
    n = Math.max(1, Math.round(long / 44)),
    one = long / n;
  for (let i = 0; i < n; i++) {
    const c = -long / 2 + one * (i + 0.5),
      x = side ? (f.way === "right" ? f.x + 7 : f.x + f.w - 7) : f.x + f.w / 2 + c,
      y = side ? Y(f.y + f.h / 2) + c : f.way === "up" ? Y(f.y) - 7 : Y(f.y + f.h) + 7;
    at(x, y, 1, side ? (f.way === "right" ? 0 : Math.PI) : f.way === "up" ? -Math.PI / 2 : Math.PI / 2, () => {
      rr(-7, -one / 2 + 1, 11, one - 2, 4);
      paint("#6f86b5", 2.2);
      g.fillStyle = "rgba(255,255,255,.35)";
      g.fillRect(-4.5, -one / 2 + 5, 2.5, one - 10);
      const r = one / 2 - 4,
        k = Math.sin(turn + i);
      g.beginPath();
      g.ellipse(5, 0, 2.6, Math.abs(k) * r + 2, 0, 0, TAU);
      paint("#dbe8ff", 1.6);
      oval(6, 0, 3, 3.6, C.red);
    });
  }
};
export const wind = (sim: Sim, Y: Up) => {
  const g = pen.g;
  for (const f of sim.fans) {
    const b = sim.blowing(f),
      y = Y(f.y + f.h),
      side = f.way === "left" || f.way === "right",
      sign = f.way === "right" || f.way === "down" ? 1 : -1,
      long = side ? f.w : f.h,
      wide = side ? f.h : f.w,
      gust = !!f.on;
    g.save();
    g.beginPath();
    g.rect(f.x, y, f.w, f.h);
    g.fillStyle = b.on ? "rgba(74,170,235,.13)" : "rgba(74,170,235,.05)";
    g.fill();
    g.clip();
    if (b.on) {
      const pace = 60 + f.push * 0.16,
        dash = 26 + f.push * 0.02;
      g.strokeStyle = "rgba(52,132,205,.62)";
      g.lineWidth = 2.6;
      g.lineCap = "round";
      for (let i = 0; i < Math.max(3, wide / 15); i++) {
        const across = ((i + 0.5) / Math.max(3, wide / 15)) * wide + (spot(i, 3) - 0.5) * 8,
          go = ((pen.time * pace * (0.8 + spot(i, 1) * 0.4) + spot(i, 2) * (long + 60)) % (long + 60)) - 30,
          p = sign > 0 ? go : long - go;
        g.beginPath();
        for (let k = 0; k <= 6; k++) {
          const along = p - sign * (k / 6) * dash,
            o = across + Math.sin(along * 0.05 + i) * 3,
            px = side ? f.x + along : f.x + o,
            py = side ? y + o : y + along;
          k ? g.lineTo(px, py) : g.moveTo(px, py);
        }
        g.stroke();
      }
    }
    g.restore();
    g.save();
    g.setLineDash([3, 8]);
    g.strokeStyle = "rgba(52,132,205,.45)";
    g.lineWidth = 2;
    g.strokeRect(f.x, y, f.w, f.h);
    g.restore();
    housing(f, Y, b.on ? pen.time * 24 : 1.2);
    /* a gust shows how long it still blows, or how long it rests */
    if (gust)
      ring(
        side ? (f.way === "right" ? f.x + 26 : f.x + f.w - 26) : f.x + f.w / 2,
        side ? y + 16 : f.way === "up" ? Y(f.y) - 30 : y + 30,
        8,
        1 - b.part,
      );
  }
};
/** A kennel, its door in the middle, standing on (x, y). The one that got home looks out of it. */
export const kennel = (x: number, y: number, who: string | null) => {
  const g = pen.g,
    w = HOME.w,
    h = HOME.h;
  rr(x - w / 2 + 4, y - h * 0.62, w - 8, h * 0.62, 2);
  paint("#e2b071", 2.4);
  g.strokeStyle = "rgba(90,45,15,.4)";
  g.lineWidth = 1.4;
  for (let i = 1; i < 4; i++) {
    g.beginPath();
    g.moveTo(x - w / 2 + 6, y - i * 7.5);
    g.lineTo(x + w / 2 - 6, y - i * 7.5);
    g.stroke();
  }
  g.beginPath();
  g.moveTo(x - 13, y);
  g.lineTo(x - 13, y - 17);
  g.arc(x, y - 17, 13, Math.PI, 0);
  g.lineTo(x + 13, y);
  g.closePath();
  paint("#4a2c33", 2);
  if (who) {
    g.save();
    g.beginPath();
    g.moveTo(x - 13, y);
    g.lineTo(x - 13, y - 17);
    g.arc(x, y - 17, 13, Math.PI, 0);
    g.lineTo(x + 13, y);
    g.closePath();
    g.clip();
    dog(x, y - 9, who, "calm", { x: 0, y: -0.6 }, 0, 0.72);
    g.restore();
  }
  poly([
    [x - w / 2 - 5, y - h * 0.58],
    [x, y - h - 4],
    [x + w / 2 + 5, y - h * 0.58],
    [x + w / 2 - 1, y - h * 0.5],
    [x, y - h + 8],
    [x - w / 2 + 1, y - h * 0.5],
  ]);
  paint(C.red, 2.4);
};
/** What the planks turn on, drawn on the page behind them. */
export const posts = (sim: Sim, Y: Up, low: number) => {
  for (const p of sim.planks)
    if (!p.spec.ropes) {
      const h = p.hooks[0],
        y = Y(h.y),
        under = sim.terrain
          .filter((t) => t.type === "rect" && h.x > t.rect.x && h.x < t.rect.x + t.rect.w && t.rect.y + t.rect.h < h.y)
          .reduce((a, t) => (t.type === "rect" ? Math.min(a, Y(t.rect.y + t.rect.h)) : a), low + 10);
      poly([
        [h.x - 3, y],
        [h.x + 3, y],
        [h.x + 11, under],
        [h.x - 11, under],
      ]);
      paint("#a99cc4", 2.4);
    }
};
export const planks = (sim: Sim, Y: Up) => {
  const g = pen.g;
  for (const p of sim.planks) {
    const q = p.position,
      w = p.spec.w;
    if (p.spec.ropes)
      for (const [i, s] of [-1, 1].entries()) {
        const e = p.at(s * (w / 2 - 8)),
          t = p.hooks[i];
        for (const [k, c] of [
          [4.4, C.ink],
          [2, "#d9b27a"],
        ] as [number, string][]) {
          g.strokeStyle = c;
          g.lineWidth = k;
          g.beginPath();
          g.moveTo(t.x, Y(t.y));
          g.lineTo(e.x, Y(e.y));
          g.stroke();
        }
        oval(t.x, Y(t.y), 5, 5, C.steelD);
      }
    at(q.x, Y(q.y), 1, -p.angle, () => {
      rr(-w / 2, -PLANK / 2, w, PLANK, 3);
      paint(C.wood, 2.5);
      g.strokeStyle = "rgba(90,45,15,.55)";
      g.lineWidth = 1.5;
      for (let x = -w / 2 + 24; x < w / 2 - 8; x += 32) {
        g.beginPath();
        g.moveTo(x, -3);
        g.lineTo(x, 3);
        g.stroke();
      }
      g.fillStyle = "rgba(255,255,255,.35)";
      g.fillRect(-w / 2 + 3, -PLANK / 2 + 1.4, w - 6, 2);
    });
    if (!p.spec.ropes) {
      const h = p.hooks[0];
      oval(h.x, Y(h.y), 5.5, 5.5, C.gold);
      oval(h.x, Y(h.y), 1.6, 1.6, C.ink, false);
    }
  }
};
export const honey = (sim: Sim, Y: Up) => {
  const g = pen.g;
  for (const { rect: r } of sim.honey) {
    const y = Y(r.y + r.h),
      b = y + r.h;
    g.beginPath();
    g.moveTo(r.x + 4, y);
    g.lineTo(r.x + r.w - 4, y);
    g.quadraticCurveTo(r.x + r.w, y, r.x + r.w, y + 4);
    g.lineTo(r.x + r.w, b - 2);
    /* drips, the same ones each time, slowly breathing */
    const n = Math.max(1, Math.round(r.w / 13)),
      one = r.w / n;
    for (let i = n - 1; i >= 0; i--) {
      const d = 3 + spot(i, r.x) * 8 + Math.sin(pen.time * 1.3 + i * 2) * 1.2,
        x = r.x + i * one;
      g.bezierCurveTo(x + one * 0.85, b + d, x + one * 0.15, b + d, x, b - 2);
    }
    g.lineTo(r.x, y + 4);
    g.quadraticCurveTo(r.x, y, r.x + 4, y);
    g.closePath();
    paint(HONEY, 2.5);
    g.save();
    g.clip();
    g.fillStyle = HONEYL;
    for (let i = 0; i < (r.w * r.h) / 260; i++) {
      const x = r.x + spot(i, 7) * r.w,
        q = y + spot(i, 8) * r.h;
      oval(x, q, 2.4, 2.4, HONEYL, false);
    }
    g.restore();
    g.strokeStyle = "rgba(255,255,255,.75)";
    g.lineWidth = 2.4;
    g.lineCap = "round";
    g.beginPath();
    if (r.w > r.h) {
      g.moveTo(r.x + 6, y + 4);
      g.lineTo(r.x + r.w * 0.6, y + 4);
    } else {
      g.moveTo(r.x + 4, y + 6);
      g.lineTo(r.x + 4, y + r.h * 0.6);
    }
    g.stroke();
  }
};
/** The strings of honey between the ink and what holds it. Over the ink. */
export const strings = (sim: Sim, Y: Up) => {
  const g = pen.g;
  for (const k of sim.glue) {
    if (!k.stroke.body) continue;
    const p = k.stroke.toWorld(k.local);
    for (const [w, c] of [
      [13, C.ink],
      [9, HONEY],
    ] as [number, string][]) {
      g.strokeStyle = c;
      g.lineWidth = w;
      g.lineCap = "round";
      g.beginPath();
      g.moveTo(p.x, Y(p.y));
      g.lineTo(k.to.x, Y(k.to.y));
      g.stroke();
    }
    oval(p.x - 1.5, Y(p.y) - 1.5, 1.8, 1.4, HONEYL, false);
  }
};
export const gates = (sim: Sim, Y: Up) => {
  const g = pen.g;
  for (const { spec: r, open } of sim.gates) {
    if (open) continue;
    const y = Y(r.y + r.h),
      left = sim.waitLeft(r.at),
      shake = sim.released && left < 0.18 ? Math.sin(pen.time * 60) * 1.4 : 0;
    g.save();
    g.translate(shake, 0);
    rr(r.x, y, r.w, r.h, 3);
    g.save();
    g.clip();
    g.fillStyle = "#ffcf3b";
    g.fillRect(r.x, y, r.w, r.h);
    g.strokeStyle = "#3a3557";
    g.lineWidth = 7;
    g.lineCap = "butt";
    g.beginPath();
    for (let q = -r.h; q < r.w + r.h; q += 20) {
      g.moveTo(r.x + q, y + r.h);
      g.lineTo(r.x + q + r.h, y);
    }
    g.stroke();
    g.restore();
    rr(r.x, y, r.w, r.h, 3);
    g.strokeStyle = C.ink;
    g.lineWidth = 2.5;
    g.stroke();
    oval(r.x + r.w / 2, y + r.h / 2, 13, 13, C.paper);
    ring(r.x + r.w / 2, y + r.h / 2, 7, left);
    g.restore();
  }
};
/** A box to push about: the same crate everywhere. */
export const crate = (x: number, y: number, w: number, h: number, turn: number) =>
  at(x, y, 1, turn, () => {
    const g = pen.g;
    rr(-w / 2, -h / 2, w, h, 2);
    paint(C.wood, 2.4);
    g.strokeStyle = C.woodD;
    g.lineWidth = 2;
    g.strokeRect(-w / 2 + 4, -h / 2 + 4, w - 8, h - 8);
    g.beginPath();
    g.moveTo(-w / 2 + 4, -h / 2 + 4);
    g.lineTo(w / 2 - 4, h / 2 - 4);
    g.stroke();
  });
/** The way the bee came that got him, and where his last line was. */
export const trail = (p: Vec[], Y: Up, part: number) => {
  if (p.length < 2) return;
  const g = pen.g,
    n = Math.max(2, Math.floor(p.length * clamp(part, 0, 1)));
  for (const [w, c] of [
    [7, C.paper],
    [3.6, C.red],
  ] as [number, string][]) {
    g.save();
    g.setLineDash([1, 9]);
    g.lineCap = "round";
    g.strokeStyle = c;
    g.lineWidth = w;
    g.beginPath();
    p.slice(0, n).forEach((q, i) => (i ? g.lineTo(q.x, Y(q.y)) : g.moveTo(q.x, Y(q.y))));
    g.stroke();
    g.restore();
  }
};
export const ghost = (lines: Vec[][], Y: Up) => {
  const g = pen.g;
  g.save();
  g.globalAlpha = 0.2;
  for (const l of lines)
    ink(
      l.map((q) => ({ x: q.x, y: Y(q.y) })),
      8,
      1,
      C.line,
    );
  g.restore();
};
/** A flower loses its petals one by one while they drink. The ring at its foot says how much is left. */
export const flowers = (sim: Sim, Y: Up) => {
  const g = pen.g,
    many = 9;
  for (const [n, f] of sim.flowers.entries()) {
    const { x, y } = f.spec,
      foot = Y(y),
      full = f.part,
      sway = Math.sin(pen.time * 1.6 + n * 2) * (f.guests ? 2.6 : 1.4),
      hx = x + sway + (full ? 0 : 9),
      hy = foot - STEM + (full ? 0 : 8);
    for (const [w, c] of [
      [7, C.ink],
      [3.6, full ? "#3fae55" : "#a59a6a"],
    ] as [number, string][]) {
      g.strokeStyle = c;
      g.lineWidth = w;
      g.lineCap = "round";
      g.beginPath();
      g.moveTo(x, foot - 1);
      g.quadraticCurveTo(x - 3, foot - STEM * 0.6, hx, hy);
      g.stroke();
    }
    for (const s of [-1, 1])
      at(x + s * 7, foot - 8, 1, s * -0.5, () => {
        g.beginPath();
        g.ellipse(0, 0, 7.5, 3.6, 0, 0, TAU);
        paint(full ? "#58c96d" : "#b9ae7c", 2);
      });
    const left = Math.ceil(full * many - 1e-6);
    at(hx, hy, 1, sway * 0.03, () => {
      for (let i = 0; i < left; i++)
        at(0, 0, 1, (i / many) * TAU - Math.PI / 2, () => {
          g.beginPath();
          g.ellipse(11, 0, 8, 5.4, 0, 0, TAU);
          paint(PETALS[i % 2], 2);
        });
      oval(0, 0, 7.5, 7.5, full ? C.gold : "#8d7f5a", true);
      if (full)
        for (const [a, b] of [
          [-2.5, -1.5],
          [2, -2.6],
          [0.4, 2.6],
        ])
          oval(a, b, 1.2, 1.2, "#b9690f", false);
    });
    if (full && sim.released) {
      oval(x, foot + 13, 10.5, 10.5, C.paper);
      ring(x, foot + 13, 6, full);
    }
  }
};
export const PETALS = ["#ff8ac6", "#ff6bb3", "#ffd0e8"];
export const HONEYS = [HONEY, HONEYL, HONEYD];
