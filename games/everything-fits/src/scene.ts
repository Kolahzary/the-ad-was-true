// The house on its lawn, the pieces, the people who move in.
import { t } from "../../../shared/texts.ts";
import { COLOR, U, around, badge, faceAt, isRoom, person, piece } from "./art.ts";
import { C, box, curve, done, line, mix, oval, spot as rnd, type G } from "./brush.ts";
import { STEP, WALK, beside, cover, deep, isLoud, type Flat, type Shape, type Spot } from "./rules.ts";

export interface Shown {
  /** The middle on the screen, the size, and the angle. */
  x: number;
  y: number;
  s: number;
  r: number;
  img: HTMLCanvasElement | null;
}
export interface View {
  w: number;
  h: number;
  dpr: number;
  /** One square on the screen, and the first corner. */
  k: number;
  x: number;
  y: number;
}
export const open = (f: Flat, c: number) => c >= 0 && f.rows[Math.floor(c / f.w)][c % f.w] !== "#";
export const cellsIn = (f: Flat): Shape => {
  const l: Shape = [];
  for (let c = 0; c < f.w * f.h; c++) if (open(f, c)) l.push([c % f.w, Math.floor(c / f.w)]);
  return l;
};
export const sizeOf = (s: Shape): [number, number] => [
  Math.max(...s.map((q) => q[0])) + 1,
  Math.max(...s.map((q) => q[1])) + 1,
];
const pad = 8;
export const picture = (f: Flat, i: number, k: number) => {
  const c = document.createElement("canvas"),
    [w, h] = sizeOf(f.pieces[i].shape);
  c.width = Math.ceil((w * U + pad * 2) * k);
  c.height = Math.ceil((h * U + pad * 2) * k);
  const g = c.getContext("2d")!;
  g.scale(k, k);
  g.translate(pad, pad);
  piece(g, f.pieces[i]);
  return c;
};
/** The middle of the face on a room, on the screen, and how big it is there. Small rooms get a face one can still see. */
export const faceOn = (f: Flat, i: number, q: Shown, k: number) => {
  const p = f.pieces[i],
    [w, h] = sizeOf(p.shape),
    [cx, cy] = faceAt(p),
    e = q.s * k,
    x = (cx + 0.5 - w / 2) * e,
    y = (cy + 0.5 - h / 2) * e,
    s = Math.sin(q.r),
    c = Math.cos(q.r);
  return { x: q.x + x * c - y * s, y: q.y + x * s + y * c, s: Math.max((e / U) * 0.86, 0.6) };
};
export const drop = (g: G, x: number, y: number, k = 1, fill = "#4db8ea") => {
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  curve(g, "M0 -11C5 -4 8 0 8 4A8 8 0 0 1 -8 4C-8 0 -5 -4 0 -11Z", 0, 0, fill, 2.4);
  curve(g, "M-4 4Q-3.500 7.500 0 8", 0, 0, null, 1.8, "#fff");
  g.restore();
};
/** Doors: the best side between a room and a hall. */
export interface Door {
  c: number;
  s: number;
  wide: boolean;
}
export const doorsOf = (f: Flat, on: Int8Array): Door[] => {
  const best = new Map<string, Door & { v: number }>();
  for (let c = 0; c < on.length; c++) {
    if (on[c] < 0) continue;
    for (let s = 0; s < 4; s++) {
      const k = beside(f, c, s);
      if (k < 0 || on[k] < 0 || on[k] === on[c]) continue;
      const a = f.pieces[on[c]].kind,
        b = f.pieces[on[k]].kind;
      if (!isRoom(a) || !WALK.includes(b)) continue;
      const both = WALK.includes(a);
      if (both && on[c] > on[k]) continue;
      /* one door for every room. Better in the middle of a wall than in a corner */
      const id = both ? `${on[c]}-${on[k]}` : `${on[c]}`,
        side = [(s + 1) % 4, (s + 3) % 4].filter((q) => {
          const n = beside(f, c, q);
          return n >= 0 && on[n] === on[c];
        }).length,
        v = side + rnd(c, s) * 0.5;
      if ((best.get(id)?.v ?? -1) < v) best.set(id, { c, s, wide: both, v });
    }
  }
  return [...best.values()];
};
/** The way in from the front door, from square to square. */
export const wayTo = (f: Flat, on: Int8Array, doors: Door[], to: number): number[] => {
  const from = f.door >> 2,
    came = new Map<number, number>([[from, -1]]),
    list = [from],
    through = new Set(doors.flatMap((d) => [`${d.c}-${beside(f, d.c, d.s)}`, `${beside(f, d.c, d.s)}-${d.c}`]));
  for (const c of list) {
    if (on[c] === to) {
      const out = [c];
      for (let q = came.get(c)!; q >= 0; q = came.get(q)!) out.unshift(q);
      return out;
    }
    for (let s = 0; s < 5; s++) {
      /* and up or down the stairs */
      const up = f.stairs?.indexOf(c) ?? -1,
        k = s < 4 ? beside(f, c, s) : up < 0 ? -1 : f.stairs![1 - up];
      if (k < 0 || came.has(k) || on[k] < 0) continue;
      if (s < 4 && on[k] !== on[c] && !through.has(`${c}-${k}`)) continue;
      came.set(k, c);
      list.push(k);
    }
  }
  return [];
};
const edge = (f: Flat, q: number) => {
  const c = q >> 2,
    s = q & 3;
  return {
    x: ((c % f.w) + 0.5 + STEP[s][0] * 0.5) * U,
    y: (Math.floor(c / f.w) + 0.5 + STEP[s][1] * 0.5) * U,
    a: (s * Math.PI) / 2,
  };
};
const wants = (f: Flat, ...is: string[]) => f.wishes.some((w) => is.includes(w.is));
export const sidesOf = (f: Flat) => ({ street: wants(f, "street", "quiet"), sun: wants(f, "sun") });

export interface Scene {
  f: Flat;
  spots: (Spot | null)[];
  shown: Shown[];
  /** The one in the hand, and where it would land. */
  held: number;
  ghost: Shape | null;
  /** 0 by day, 1 in the evening. */
  night: number;
  /** Seconds since the last piece fitted. */
  party: number;
  bad: number[];
  /** Shows which squares are too loud for whoever wants it quiet. */
  loud: boolean;
  time: number;
  doors: Door[];
  walkers: { who: string; way: number[]; wait: number }[];
  tray: [number, number, number, number] | null;
}
/** Light at the top, dark at the bottom. */
const STEPS = ["#cb9a52", "#ddb06b", "#ecc688", "#f7d9a6", "#ffe9c4"];
/** The stairs from above: up from downstairs, down from upstairs. */
export const steps = (g: G, x: number, y: number, up: boolean) => {
  box(g, x - 15, y - 17, 30, 34, 4);
  done(g, "#b8743c", 2.6);
  for (let i = 0; i < 5; i++) {
    const w = 25 - (up ? i : 4 - i) * 2.4;
    box(g, x - w / 2, y + 9 - i * 6.1, w, 5.4, 1.5);
    done(g, STEPS[up ? i : 4 - i], 1.5);
  }
};
const car = (g: G, y: number, c: string) => {
  box(g, -34, y, 20, 34, 6);
  done(g, c, 2.4);
  box(g, -31, y + 8, 14, 8, 2);
  done(g, "#bfe6f7", 1.6);
  box(g, -31, y + 23, 14, 5, 2);
  done(g, "#bfe6f7", 1.6);
};
export const draw = (g: G, v: View, S: Scene) => {
  const { f, night, time } = S,
    side = sidesOf(f),
    all = cellsIn(f);
  g.setTransform(v.dpr, 0, 0, v.dpr, 0, 0);
  g.fillStyle = "#9bd67f";
  g.fillRect(0, 0, v.w, v.h);
  g.fillStyle = "#86c56c";
  for (let i = 0; i < 60; i++) {
    const x = rnd(i, 1) * v.w,
      y = rnd(i, 2) * v.h;
    g.beginPath();
    g.moveTo(x - 5, y);
    g.lineTo(x - 3, y - 8);
    g.lineTo(x, y);
    g.lineTo(x + 3, y - 7);
    g.lineTo(x + 5, y);
    g.fill();
  }
  const k = v.k / U,
    H = f.h * U,
    W = f.w * U;
  g.save();
  g.translate(v.x, v.y);
  g.scale(k, k);
  if (side.street) {
    g.fillStyle = "#6e6880";
    g.fillRect(-46, -900, 32, 2400);
    line(g, [-46, -900, -46, 1500], C.ink, 2.4);
    line(g, [-14, -900, -14, 1500], C.ink, 2.4);
    g.setLineDash([12, 12]);
    line(g, [-30, -900, -30, 1500], "#fff6df", 2.4);
    g.setLineDash([]);
    const u = (time * 60) % 900;
    car(g, H + 260 - u, "#ff6a5a");
    car(g, H + 700 - u, "#5aa9e6");
  }
  if (side.sun && night < 1) {
    g.save();
    g.globalAlpha = 1 - night;
    g.translate(W / 2, H + 34);
    for (let i = 0; i < 9; i++) {
      const a = Math.PI + (i / 8) * Math.PI,
        r = 22 + Math.sin(time * 2 + i) * 1.5;
      line(
        g,
        [Math.cos(a) * r, Math.sin(a) * r * 0.9, Math.cos(a) * (r + 7), Math.sin(a) * (r + 7) * 0.9],
        "#ff9d0b",
        4,
      );
    }
    oval(g, 0, 2, 16);
    done(g, "#ffd23f", 2.6);
    g.restore();
  }
  if (night) {
    g.fillStyle = `rgba(24,18,70,${night * 0.74})`;
    g.fillRect(-v.x / k - 9, -v.y / k - 9, v.w / k + 18, v.h / k + 18);
    /* light falls out of the windows */
    for (const q of f.windows) {
      const e = edge(f, q);
      g.save();
      g.translate(e.x, e.y);
      g.rotate(e.a);
      const l = g.createLinearGradient(0, -8, 0, -46);
      l.addColorStop(0, `rgba(255,220,120,${0.75 * night})`);
      l.addColorStop(1, "rgba(255,220,120,0)");
      g.fillStyle = l;
      g.beginPath();
      g.moveTo(-14, -6);
      g.lineTo(-28, -46);
      g.lineTo(28, -46);
      g.lineTo(14, -6);
      g.fill();
      g.restore();
    }
  }
  /* the walls and the empty floor */
  const out = around(all, -9, 5);
  g.save();
  g.translate(0, 5);
  g.fillStyle = "rgba(43,26,63,.25)";
  g.fill(out);
  g.restore();
  g.fillStyle = "#c8694a";
  g.fill(out);
  g.strokeStyle = C.ink;
  g.lineWidth = 3;
  g.lineJoin = "round";
  g.stroke(out);
  const inn = around(all, 0, 2);
  g.fillStyle = "#fff6df";
  g.fill(inn);
  g.save();
  g.clip(inn);
  g.strokeStyle = "#dcc89a";
  g.lineWidth = 2;
  g.setLineDash([5, 5]);
  g.beginPath();
  for (let i = 0; i <= f.w; i++) {
    g.moveTo(i * U, 0);
    g.lineTo(i * U, H);
  }
  for (let i = 0; i <= f.h; i++) {
    g.moveTo(0, i * U);
    g.lineTo(W, i * U);
  }
  g.stroke();
  g.setLineDash([]);
  g.restore();
  g.strokeStyle = C.ink;
  g.lineWidth = 2.6;
  g.stroke(inn);
  /* which floor is which, never smaller than one can read */
  if (f.stairs) {
    const e = Math.max(1, 0.92 / k),
      names = [t("Upstairs"), t("Downstairs")];
    g.save();
    g.translate(W / 2, (deep(f) / f.w - 0.5) * U);
    g.scale(e, e);
    g.font = `800 12px "Baloo 2", Nunito, system-ui, sans-serif`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    const wide = names.map((w) => g.measureText(w).width + 22),
      free = Math.max(4, Math.min(40, W / e - wide[0] - wide[1] - 16));
    let x = -(wide[0] + free + wide[1]) / 2;
    names.forEach((w, i) => {
      const s = i * 2 - 1;
      box(g, x, -8.5, wide[i], 17, 8.5);
      g.fillStyle = "rgba(43,26,63,.78)";
      g.fill();
      g.fillStyle = "#fff6df";
      g.fillText(w, x + wide[i] / 2 + 5, 1);
      g.beginPath();
      g.moveTo(x + 6, -s * 2.5);
      g.lineTo(x + 14, -s * 2.5);
      g.lineTo(x + 10, s * 4);
      g.fill();
      x += wide[i] + free;
    });
    g.restore();
  }
  /* the front door with a few stones in front */
  const d = edge(f, f.door);
  g.save();
  g.translate(d.x, d.y);
  g.rotate(d.a);
  for (const [x, y] of [
    [-3, -19],
    [4, -31],
  ]) {
    oval(g, x, y, 9, 5);
    done(g, "#d8d0c4", 2);
  }
  g.restore();
  g.restore();

  if (S.tray) {
    const [x, y, w, h] = S.tray;
    box(g, x, y, w, h, 18);
    g.fillStyle = "rgba(43,26,63,.3)";
    g.fill();
  }
  const show = (i: number) => {
    const q = S.shown[i];
    if (!q.img) return;
    const e = (q.s * v.k) / U;
    g.save();
    g.translate(q.x, q.y);
    if (i === S.held) {
      g.shadowColor = "rgba(43,26,63,.4)";
      g.shadowOffsetY = 9 * v.dpr;
    }
    g.rotate(q.r);
    g.scale(e, e);
    const w = q.img.width / IMG.k,
      h = q.img.height / IMG.k;
    g.drawImage(q.img, -w / 2, -h / 2, w, h);
    g.restore();
    /* the face stays upright, and goes when its owner comes in */
    const who = f.pieces[i].who;
    if (!who || S.party >= 0) return;
    const a = faceOn(f, i, q, v.k);
    g.save();
    g.translate(a.x, a.y);
    g.scale(a.s, a.s);
    badge(g, who);
    g.restore();
  };
  S.shown.forEach((_, i) => {
    if (i !== S.held) show(i);
  });
  /* over the rooms: what belongs to the house */
  g.save();
  g.translate(v.x, v.y);
  g.scale(k, k);
  const on = cover(f, S.spots);
  for (const q of S.doors) {
    const e = edge(f, q.c * 4 + q.s),
      [a] = COLOR[f.pieces[on[q.c]].kind];
    g.save();
    g.translate(e.x, e.y);
    g.rotate(e.a);
    const r = q.wide ? 17 : 11;
    g.fillStyle = a;
    g.fillRect(-r, -5.6, r * 2, 11.2);
    for (const s of [-1, 1]) line(g, [s * r, -5.6, s * r, 5.6], C.ink, 2.4);
    if (!q.wide) {
      g.save();
      g.translate(-r, 3);
      g.rotate(0.5);
      box(g, 0, -2.4, r * 2 - 1, 5, 2);
      done(g, "#b8743c", 2);
      g.restore();
    }
    g.restore();
  }
  for (const q of f.windows) {
    const e = edge(f, q);
    g.save();
    g.translate(e.x, e.y);
    g.rotate(e.a);
    box(g, -15, -9.6, 30, 9.6, 2);
    done(g, night > 0.5 ? "#ffe28a" : "#a9e2f7", 2.6);
    line(g, [0, -9, 0, -1], C.ink, 2);
    g.restore();
  }
  g.save();
  g.translate(d.x, d.y);
  g.rotate(d.a);
  box(g, -14, -10, 28, 10.6, 2);
  done(g, "#8edcb4", 2.6);
  oval(g, 8, -4.6, 2);
  done(g, C.gold, 1.2);
  g.restore();
  for (let c = 0; c < f.w * f.h; c++)
    if (f.rows[Math.floor(c / f.w)][c % f.w] === "P") {
      const wet = on[c] >= 0,
        x = (c % f.w) * U,
        y = Math.floor(c / f.w) * U;
      if (wet) {
        if (S.party < 0) drop(g, x + U - 10, y + U - 10, 0.72);
      } else {
        oval(g, x + U / 2, y + U / 2, 15);
        done(g, "#d5f1fb", 2.4);
        drop(g, x + U / 2, y + U / 2, 1);
      }
    }
  f.stairs?.forEach((c, i) => steps(g, ((c % f.w) + 0.5) * U, (Math.floor(c / f.w) + 0.5) * U, i === 1));
  if (S.loud)
    for (const [x, y] of all) {
      if (!isLoud(f, y * f.w + x)) continue;
      box(g, x * U + 2.5, y * U + 2.5, U - 5, U - 5, 6);
      g.fillStyle = "rgba(229,72,77,.5)";
      g.fill();
      g.strokeStyle = "#e5484d";
      g.lineWidth = 3;
      g.stroke();
      /* noise */
      for (const r of [6, 12, 18]) {
        g.beginPath();
        g.arc(x * U + 11, (y + 0.5) * U, r, -0.8, 0.8);
        g.lineWidth = 3;
        g.strokeStyle = "#fff";
        g.stroke();
      }
    }
  if (S.ghost) {
    const p = around(S.ghost, 3, 4);
    g.fillStyle = "rgba(255,201,40,.45)";
    g.fill(p);
    g.strokeStyle = "#d98a0b";
    g.lineWidth = 3;
    g.stroke(p);
  }
  for (const i of S.bad) {
    const s = S.spots[i];
    if (!s) continue;
    const l: Shape = [];
    on.forEach((q, c) => {
      if (q === i) l.push([c % f.w, Math.floor(c / f.w)]);
    });
    g.strokeStyle = `rgba(229,72,77,${0.65 + Math.sin(time * 6) * 0.35})`;
    g.lineWidth = 5;
    g.stroke(around(l, 5, 3));
  }
  if (S.party >= 0)
    for (const q of S.walkers) {
      const u = Math.max(0, (S.party - q.wait) * 3.2),
        n = q.way.length - 1,
        a = Math.min(Math.floor(u), n),
        b = Math.min(a + 1, n),
        t = a === n ? 0 : u - a,
        at = (c: number) => [((c % f.w) + 0.5) * U, (Math.floor(c / f.w) + 0.78) * U];
      if (S.party < q.wait || n < 0) continue;
      const [x1, y1] = at(q.way[a]),
        [x2, y2] = at(q.way[b]),
        there = u >= n,
        /* on the stairs somebody gets small and comes out again on the other floor */
        climb = f.stairs?.includes(q.way[a]) && f.stairs.includes(q.way[b]) && a !== b;
      if (climb) person(g, q.who, t < 0.5 ? x1 : x2, t < 0.5 ? y1 : y2, u * 5, 0, 0.92 * Math.abs(1 - 2 * t));
      else person(g, q.who, mix(x1, x2, t), mix(y1, y2, t), there ? time * 1.2 : u * 5, there ? 1 : 0, 0.92);
    }
  g.restore();
  if (S.held >= 0) show(S.held);
};
/** How many dots of the kept pictures make one unit. */
export const IMG = { k: 2 };
