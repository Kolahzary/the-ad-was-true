// The hill: three terraces, the road that climbs them, the signs, the sun and everybody who walks.
import { C, box, curve, done, line, mix, oval, spot, words, type G } from "./brush.ts";
import { FOLK, HOUSES } from "./houses.ts";
import { FRIEND, RIVAL, hero, person, thing } from "./people.ts";
import { figures, t } from "../../../shared/texts.ts";
import { TOP, road, trip, type Deal, type State, type Town } from "./rules.ts";

export interface View {
  k: number;
  x: number;
  y: number;
  /** Height of a terrace. */
  h: number;
  /** Where the sun is drawn. */
  sun: { x: number; y: number; w: number };
}
export const WIDE = 360;
export const row = (i: number) => Math.floor(i / 3);
export const col = (i: number) => (row(i) % 2 ? 2 - (i % 3) : i % 3);
const X = (i: number) => 60 + col(i) * 120;
/** The ground of a terrace. */
const Y = (v: View, r: number) => (3 - r) * v.h - 20;
export const layout = (area: { x: number; y: number; w: number; h: number }, sun: View["sun"]): View => {
  let k = area.w / WIDE,
    h = area.h / k / 3;
  if (h < 126) ((h = 126), (k = area.h / 378));
  h = Math.min(h, 180);
  return { k, h, x: area.x + (area.w - WIDE * k) / 2, y: area.y + (area.h - h * 3 * k) / 2, sun };
};
export const middle = (v: View, i: number): [number, number] => [v.x + X(i) * v.k, v.y + (Y(v, row(i)) - 44) * v.k];
export const placeAt = (v: View, x: number, y: number) => {
  const a = (x - v.x) / v.k,
    b = (y - v.y) / v.k;
  if (a < -10 || a >= WIDE + 10 || b < -8 || b >= v.h * 3 + 6) return -1;
  const r = Math.min(2, Math.max(0, 2 - Math.floor(b / v.h))),
    c = Math.min(2, Math.max(0, Math.floor(a / 120)));
  return r * 3 + (r % 2 ? 2 - c : c);
};
const STAIR = (a: number) => (col(a) === 2 ? 346 : 120 + col(a) * 120);
/** The line that feet take from one place to the next. */
const steps = (v: View, a: number, b: number): [number, number][] => {
  const [p, q] = a < b ? [a, b] : [b, a],
    y0 = Y(v, row(p)) + 10,
    y1 = Y(v, row(q)) + 10;
  let l: [number, number][];
  if (row(p) === row(q))
    l = [
      [X(p), y0],
      [X(q), y1],
    ];
  else if (q === p + 1) {
    const e = col(p) === 2 ? 352 : 8;
    l = [
      [X(p), y0],
      [e, y0 - 4],
      [e, y1 + 4],
      [X(q), y1],
    ];
  } else
    l = [
      [X(p), y0],
      [STAIR(p), y0],
      [STAIR(p), y1],
      [X(q), y1],
    ];
  return a < b ? l : l.reverse();
};
const along = (l: [number, number][], u: number): [number, number, number] => {
  const d = l.slice(1).map((p, i) => Math.hypot(p[0] - l[i][0], p[1] - l[i][1])),
    all = d.reduce((a, b) => a + b, 0);
  let q = u * all;
  for (let i = 0; i < d.length; i++) {
    if (q <= d[i] || i === d.length - 1) {
      const f = d[i] ? Math.min(1, q / d[i]) : 0,
        dx = l[i + 1][0] - l[i][0];
      return [mix(l[i][0], l[i + 1][0], f), mix(l[i][1], l[i + 1][1], f), dx];
    }
    q -= d[i];
  }
  return [l[0][0], l[0][1], 0];
};
export interface Walker {
  a: number;
  b: number;
  u: number;
}
export interface Shown {
  w: Town;
  s: State;
  /** The hour, with everything in between. */
  t: number;
  me: Walker;
  rat: Walker | null;
  mood: "look" | "wave" | "sad" | "glad";
  /** The place under the finger, and what the day would look like. */
  pick: number;
  plan: { walk: number; wait: number; work: number } | null;
  tip: number;
  /** How far into the night: 0 is day, 1 is dark. */
  dim: number;
  asleep: boolean;
  /** Busy at a place. */
  work: boolean;
  signs: boolean;
  time: number;
  finger?: [number, number] | null;
}
const night = (o: Shown) => Math.min(1, Math.max(0, (o.t - (o.w.dusk - 4.5)) / 4.5));
const rgb = (a: number[], b: number[], t: number) => `rgb(${a.map((x, i) => Math.round(mix(x, b[i], t)))})`;
const SKY: [number, number[], number[]][] = [
  [0, [246, 170, 160], [255, 224, 170]],
  [0.16, [126, 200, 240], [232, 246, 238]],
  [0.62, [110, 188, 238], [226, 244, 240]],
  [0.84, [246, 146, 92], [255, 214, 140]],
  [1, [56, 44, 106], [196, 96, 120]],
];
const sky = (g: G, w: number, h: number, o: Shown) => {
  const f = Math.min(1, Math.max(0, (o.t - o.w.dawn) / (o.w.dusk - o.w.dawn)));
  let i = 0;
  while (i < SKY.length - 2 && f > SKY[i + 1][0]) i++;
  const q = (f - SKY[i][0]) / (SKY[i + 1][0] - SKY[i][0]),
    p = g.createLinearGradient(0, 0, 0, h * 0.8);
  p.addColorStop(0, rgb(SKY[i][1], SKY[i + 1][1], q));
  p.addColorStop(1, rgb(SKY[i][2], SKY[i + 1][2], q));
  g.fillStyle = p;
  g.fillRect(0, 0, w, h);
  if (f > 0.86)
    for (let n = 0; n < 40; n++) {
      g.fillStyle = `rgba(255,255,230,${(f - 0.86) * 5 * spot(n, 3)})`;
      g.fillRect(spot(n, 1) * w, spot(n, 2) * h * 0.5, 2, 2);
    }
  for (let n = 0; n < 4; n++) {
    const x = ((spot(n, 5) * 1.4 + o.time * 0.004 * (1 + n * 0.3)) % 1.4) * w - w * 0.2,
      y = h * (0.1 + spot(n, 6) * 0.35);
    g.fillStyle = `rgba(255,255,255,${0.5 - night(o) * 0.35})`;
    for (const [a, b, r] of [
      [-22, 3, 13],
      [0, -4, 19],
      [23, 3, 14],
    ])
      (oval(g, x + a, y + b, r * 1.3, r), g.fill());
  }
};
/** The hours of the day, the sun on its way, and what you are thinking about. */
const day = (g: G, o: Shown, v: View) => {
  const { x, y, w } = v.sun,
    n = o.w.dusk - o.w.dawn,
    at = (t: number) => x + ((t - o.w.dawn) / n) * w;
  box(g, x - 16, y - 13, w + 32, 40, 14);
  g.fillStyle = "rgba(255,248,230,.9)";
  g.fill();
  line(g, [x, y, x + w, y], C.ink, 9);
  line(g, [x, y, x + w, y], "#cfe6ee", 5.5);
  if (o.t > o.w.dawn) line(g, [x, y, at(Math.min(o.t, o.w.dusk)), y], "#ffb24d", 5.5);
  if (o.plan) {
    let t = o.s.t;
    for (const [k, c] of [
      ["walk", "#3f86e0"],
      ["wait", "#8794a8"],
      ["work", "#e5484d"],
    ] as const) {
      const d = o.plan[k];
      if (!d) continue;
      g.lineCap = "butt";
      g.beginPath();
      g.moveTo(at(t), y);
      g.lineTo(at(Math.min(t + d, o.w.dusk + 0.4)), y);
      g.strokeStyle = c;
      g.lineWidth = 5.5;
      g.stroke();
      t += d;
    }
  }
  for (let i = 0; i <= n; i++) {
    const h = o.w.dawn + i;
    line(g, [at(h), y - 2.5, at(h), y + 2.5], "rgba(31,22,48,.55)", 1.4);
    if (h % 3 === 0 && h < o.w.dusk - 0.5 && h > o.w.dawn + 0.5) words(g, figures(h), at(h), y + 21, 14, C.ink, 0);
  }
  words(g, figures(o.w.dawn), x, y + 21, 14, C.ink, 0);
  words(g, figures(o.w.dusk), x + w, y + 21, 14, o.s.day < (o.w.nights ?? 0) ? C.ink : "#a8242a", 0);
  oval(g, x + w, y, 9);
  done(g, "#4a3a8f", 2.2);
  curve(g, "M2 -5A5.500 5.500 0 1 0 5 3A5 5 0 0 1 2 -5Z", x + w, y, "#fff3d6", 0);
  const sun = (t: number, a: number) => {
    g.globalAlpha = a;
    g.save();
    g.translate(at(Math.min(t, o.w.dusk)), y);
    for (let i = 0; i < 8; i++) {
      g.rotate(Math.PI / 4);
      line(g, [0, -10, 0, -13.5], C.ink, 4);
      line(g, [0, -10, 0, -13.5], C.gold, 2);
    }
    oval(g, 0, 0, 8.4);
    done(g, C.gold, 2.2);
    g.restore();
    g.globalAlpha = 1;
  };
  if (o.plan) sun(o.s.t + o.plan.walk + o.plan.wait + o.plan.work, 0.55);
  sun(o.t, 1);
};
type Chip = { k: Parameters<typeof thing>[1] | "lock"; n?: string; bad?: boolean };
/** What a place asks for and what it gives. */
const chips = (d: Deal, s: State, top: boolean): [Chip[], Chip[]] => {
  const a: Chip[] = [],
    b: Chip[] = [];
  if (d.lv) a.push({ k: "lock", n: figures(d.lv), bad: s.level < d.lv });
  if (d.wear) a.push({ k: d.wear, bad: d.wear === "coat" ? s.coat !== "clean" : !s.shoes });
  if (d.two) a.push({ k: "friend", bad: !s.friend });
  if (d.take) a.push({ k: d.take, bad: !s.held.includes(d.take) });
  if (d.pay) a.push({ k: "coin", n: figures(d.pay), bad: s.coins < d.pay });
  if (top) return [a, b];
  if (d.coins) b.push({ k: "coin", n: figures(d.coins) });
  if (d.up) b.push({ k: "level", n: figures(d.up) });
  if (d.dress) b.push({ k: d.dress });
  if (d.give) b.push({ k: d.give });
  if (d.friend) b.push({ k: "friend" });
  if (d.wash) b.push({ k: "water" });
  if (d.heart) b.push({ k: "heart" });
  return [a, b];
};
const chipWide = (c: Chip) => (c.k === "lock" ? 24 : 19) + (c.n && c.k !== "lock" ? 9.5 * c.n.length : 0);
const chip = (g: G, c: Chip, x: number, y: number) => {
  if (c.bad) {
    box(g, x - 1, y - 11, chipWide(c) + 1, 22, 6);
    g.fillStyle = "#ffc2bd";
    g.fill();
  }
  if (c.k === "lock") {
    box(g, x + 1, y - 8.5, 21, 17, 4);
    done(g, c.bad ? "#e5484d" : "#4e9a6c", 1.8);
    words(g, c.n!, x + 11.5, y + 5.3, 15, "#fff", 0);
    return;
  }
  g.save();
  g.translate(x + 9.5, y);
  g.scale(0.76, 0.76);
  thing(g, c.k);
  g.restore();
  if (c.n) words(g, c.n, x + 18.5 + 4.75 * c.n.length, y + 5.6, 16, C.ink, 0);
};
const pill = (g: G, t: string, x: number, y: number, fill: string, ink: string = C.ink) => {
  g.font = "800 13.5px 'Baloo 2'";
  const w = g.measureText(t).width + 9;
  box(g, x - w / 2, y - 9, w, 17, 6);
  done(g, fill, 1.8);
  words(g, t, x, y + 4.4, 13.5, ink, 0);
};
const face = (g: G, x: number, y: number, n: number) => {
  g.save();
  g.beginPath();
  g.ellipse(x, y, n, n, 0, 0, 7);
  g.fillStyle = "#e9dcff";
  g.fill();
  g.strokeStyle = C.ink;
  g.lineWidth = 1.8;
  g.stroke();
  g.clip();
  g.translate(x, y + n * 2.55);
  g.scale(n / 14, n / 14);
  person(g, 0, 0, RIVAL);
  g.restore();
};
const sign = (g: G, o: Shown, v: View, i: number) => {
  const d = o.w.deals[i]!,
    bit = 1 << i,
    x = X(i),
    y = Y(v, row(i)) - 98,
    did = o.s.done & bit,
    gone = o.s.gone & bit;
  if (did || gone) {
    if (did) {
      oval(g, x, y, 11);
      done(g, "#5fb86a", 2.2);
      line(g, [x - 5, y, x - 1.5, y + 4.5, x + 5.5, y - 4.5], "#fff", 3.2);
    } else {
      face(g, x, y, 12);
      oval(g, x + 11, y + 7, 6.5);
      done(g, "#5b3f8f", 1.6);
      line(g, [x + 8, y + 7, x + 10.3, y + 9.4, x + 14, y + 4.6], "#fff", 2);
    }
    return;
  }
  const [a, b] = chips(d, o.s, i === TOP),
    wa = a.reduce((n, c) => n + chipWide(c) + 2, 0),
    wb = b.reduce((n, c) => n + chipWide(c) + 2, 0),
    arrow = a.length && b.length ? 13 : 0,
    w = wa + wb + arrow + 8,
    can = !a.some((c) => c.bad);
  let q = Math.min(WIDE - 2 - w, Math.max(2, x - w / 2));
  line(g, [x, y + 10, x, y + 17], C.ink, 3);
  box(g, q, y - 12, w, 24, 8);
  done(g, can ? "#fffaf0" : "#efe6d6", 2.2);
  q += 5;
  for (const c of a) (chip(g, c, q, y), (q += chipWide(c) + 2));
  if (arrow) {
    curve(g, "M1 0H8M5 -3.500L8.500 0L5 3.500", q, y, null, 2.2);
    q += arrow;
  }
  for (const c of b) (chip(g, c, q, y), (q += chipWide(c) + 2));
  const f = Y(v, row(i));
  if (d.t) pill(g, t("{n} h", { n: d.t }), x - 38, f - 3, "#fff3d6");
  if (d.till) pill(g, t("till {n}", { n: d.till }), x + 30, f - 3, o.t >= d.till ? "#8a8296" : "#ff9d8c");
  else if (d.from) pill(g, t("from {n}", { n: d.from }), x + 28, f - 3, o.t < d.from ? "#b9c4d2" : "#bfe8b0");
  const mud = d.dirty && o.w.deals.some((q) => q?.dress === "coat"),
    both = d.hands && o.w.deals.some((q) => q?.give);
  if (mud || both) {
    box(g, x + 24, f - 13, 21, 19, 6);
    done(g, "#fff3d6", 1.8);
    if (mud) {
      curve(g, "M-7 1C-9 -3 -4 -4 -4 -7C0 -9 3 -7 4 -4C9 -4 8 2 5 3C3 8 -5 6 -7 1Z", x + 34.5, f - 3, "#6b4a30", 1.3);
    } else {
      g.save();
      g.translate(x + 34.5, f - 3.5);
      g.scale(0.62, 0.62);
      thing(g, "hand");
      g.restore();
    }
  }
  const n = o.w.rival ? o.w.rival.wants.filter((k) => !((o.s.done | o.s.gone) & (1 << k))).indexOf(i) : -1;
  if (n >= 0) {
    face(g, x - 45, y + 27, 11);
    oval(g, x - 36, y + 35, 6.6);
    done(g, "#5b3f8f", 1.6);
    words(g, figures(n + 1), x - 36, y + 39.3, 12.5, "#fff", 0);
  }
};
const tree = (g: G, x: number, y: number, n: number, t: number, k: number) => {
  line(g, [x, y, x, y - 14 * n], C.ink, 7 * n);
  line(g, [x, y, x, y - 14 * n], "#8a5a34", 4 * n);
  oval(g, x + Math.sin(t + x) * 0.6, y - 25 * n, 13 * n, 15 * n);
  done(g, k > 0.5 ? "#6cb85c" : "#4e9a5a", 2);
};
/** The hill with everything that stands on it. */
const town = (g: G, o: Shown, v: View, wide: number, high: number) => {
  const dark = night(o),
    left = -v.x / v.k - 4,
    right = (wide - v.x) / v.k + 4,
    low = (high - v.y) / v.k + 4;
  g.save();
  g.translate(v.x, v.y);
  g.scale(v.k, v.k);
  const near = o.pick >= 0 ? road(o.w, o.s.at, o.pick) : [];
  for (let r = 2; r >= 0; r--) {
    const y = Y(v, r);
    /* the terrace */
    g.beginPath();
    g.moveTo(left, low);
    g.lineTo(left, y - 4);
    for (let x = left; x <= right + 20; x += 20) g.lineTo(x, y - 4 + Math.sin(x * 0.05 + r * 2) * 1.6);
    g.lineTo(right, low);
    g.closePath();
    g.fillStyle = ["#8fd07c", "#84c672", "#7abc69"][r];
    g.fill();
    g.strokeStyle = C.ink;
    g.lineWidth = 2.2;
    g.stroke();
    g.fillStyle = "#e9cf9c";
    g.fillRect(left, y + 2, right - left, 16);
    g.fillStyle = "rgba(31,22,48,.1)";
    g.fillRect(left, y + 15, right - left, 3);
    g.fillStyle = "rgba(160,110,60,.35)";
    for (let n = 0; n < 16; n++) g.fillRect(left + spot(n, r) * (right - left), y + 5 + spot(n, r + 9) * 9, 4, 1.6);
    /* the wall below it */
    if (r) {
      g.fillStyle = "#c9b48c";
      g.fillRect(left, y + 18, right - left, v.h - 20);
      line(g, [left, y + 18, right, y + 18], C.ink, 2);
      g.strokeStyle = "rgba(110,80,50,.3)";
      g.lineWidth = 1.5;
      for (let n = 0; n < 34; n++) {
        const a = left + spot(n, r + 3) * (right - left),
          b = y + 24 + spot(n, r + 5) * (v.h - 40);
        box(g, a, b, 14 + spot(n, 8) * 12, 7, 3);
        g.stroke();
      }
    }
  }
  /* roads up and stairs */
  const strip = (a: number, b: number) => {
    const l = steps(v, a, b).flat();
    line(g, l, C.ink, 16);
    line(g, l, "#e9cf9c", 12);
  };
  strip(2, 3);
  strip(5, 6);
  /* the roads run into each other */
  for (let r = 0; r < 3; r++) {
    g.fillStyle = "#e9cf9c";
    g.fillRect(-4, Y(v, r) + 3.2, WIDE + 8, 13.6);
  }
  for (const [a, b] of o.w.stairs) {
    const x = STAIR(Math.min(a, b)),
      y0 = Y(v, row(Math.min(a, b))) + 4,
      y1 = Y(v, row(Math.max(a, b))) + 14;
    box(g, x - 11, y1, 22, y0 - y1, 2);
    done(g, "#fff3d6", 2.4);
    for (let y = y1 + 7; y < y0 - 2; y += 7) line(g, [x - 10, y, x + 10, y], "#a08a64", 1.8);
  }
  /* the way you are thinking about */
  if (near.length) {
    let a = o.s.at;
    g.setLineDash([1, 9]);
    for (const b of near) {
      line(g, steps(v, a, b).flat(), "#3f86e0", 5);
      a = b;
    }
    g.setLineDash([]);
  }
  for (let r = 2; r >= 0; r--) {
    const y = Y(v, r);
    for (let c = 0; c < 3; c++) {
      const i = r * 3 + (r % 2 ? 2 - c : c),
        d = o.w.deals[i],
        x = X(i);
      if (!d) {
        tree(g, x - 24, y + 1, 1.5, o.time, spot(i, 1));
        tree(g, x + 20, y + 1, 1.15, o.time, spot(i, 2));
        tree(g, x + 2, y + 1, 0.8, o.time, spot(i, 4));
        continue;
      }
      if (i === o.pick || i === o.tip) {
        oval(g, x, y - 40, 56, 52);
        g.fillStyle =
          i === o.pick ? "rgba(255,240,150,.75)" : `rgba(255,255,255,${0.45 + Math.sin(o.time * 6) * 0.25})`;
        g.fill();
      }
      const did = !!(o.s.done & (1 << i));
      g.save();
      g.translate(x, y + 1);
      g.scale(0.88, 0.88);
      HOUSES[d.id]?.(g, o.time, dark, did);
      const f = FOLK[d.id];
      if (f && !(d.id === "crates" && o.work && o.s.at === i)) {
        const n = 2 + Math.floor(spot(i, 7) * 2);
        person(
          g,
          f.x,
          3,
          { ...f, mood: did || o.s.level >= n + 2 ? "wave" : o.s.level >= n ? "look" : "away" },
          o.time,
        );
      }
      g.restore();
    }
  }
  g.restore();
};
const walkers = (g: G, o: Shown, v: View) => {
  if (o.rat) {
    const [x, y, dx] = along(steps(v, o.rat.a, o.rat.b), o.rat.u),
      go = o.rat.a !== o.rat.b && o.rat.u < 1;
    person(g, go ? x : x + 20, y, { ...RIVAL, mood: "look", step: go ? o.rat.u * 4 : undefined, flip: dx < 0 }, o.time);
    if (o.signs && (go || o.rat.a !== o.me.a || o.me.a !== o.me.b))
      words(g, t("Victor"), go ? x : x + 24, y - 50, 14, "#e9dcff", 4);
  }
  {
    const go = o.me.a !== o.me.b && o.me.u < 1,
      [x, y, dx] = along(steps(v, o.me.a, o.me.b), o.me.u),
      step = go || o.work ? (go ? o.me.u * 4 : o.time * 2) : undefined;
    if (o.s.friend)
      person(
        g,
        x - (dx < 0 ? -21 : 21),
        y + 1,
        { ...FRIEND, mood: o.mood === "glad" ? "glad" : "look", step, flip: dx < 0 },
        o.time,
      );
    hero(g, x, y + 2, o.s, { mood: o.mood, step, flip: dx < 0 }, o.time);
    o.s.held.forEach((k, n) => {
      const a = n ? x - (dx < 0 ? -21 : 21) : x;
      g.save();
      g.translate(a + (dx < 0 ? -13 : 13), y - 17);
      g.scale(0.8, 0.8);
      thing(g, k);
      g.restore();
    });
    if (o.s.heart) {
      g.save();
      g.translate(x + 15, y - 50);
      g.scale(0.7, 0.7);
      thing(g, "heart");
      g.restore();
    }
    if (o.asleep)
      for (let n = 0; n < 3; n++) {
        const u = (o.time * 0.7 + n / 3) % 1;
        g.globalAlpha = Math.sin(u * Math.PI);
        words(g, "z", x + 30 + u * 14 + Math.sin(u * 7) * 3, y - 52 - u * 30, 15 + u * 9, "#fff", 4);
        g.globalAlpha = 1;
      }
    words(g, t("Level {level}", { level: o.s.level }), x, y - 54, 15, "#fff", 4.5);
  }
};
/** What takes long to draw is kept for a moment: the hill for an eighth of a second, the signs until one of them changes. */
interface Layer {
  c: HTMLCanvasElement;
  key: string;
}
const layers: Record<string, Layer> = {};
const layer = (g: G, name: string, key: string, draw: (e: G) => void) => {
  const l = (layers[name] ??= { c: document.createElement("canvas"), key: "" }),
    { width, height } = g.canvas,
    all = `${key} ${width} ${height}`;
  if (l.key !== all) {
    l.key = all;
    if (l.c.width !== width || l.c.height !== height) ((l.c.width = width), (l.c.height = height));
    const e = l.c.getContext("2d")!;
    e.setTransform(1, 0, 0, 1, 0, 0);
    e.clearRect(0, 0, width, height);
    e.setTransform(g.getTransform());
    draw(e);
  }
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.drawImage(l.c, 0, 0);
  g.restore();
};
export const paint = (g: G, wide: number, high: number, o: Shown, v: View) => {
  const { s } = o,
    dark = night(o),
    where = `${v.x} ${v.y} ${v.k} ${v.h}`,
    now = `${s.done} ${s.gone} ${s.level}`;
  layer(g, "hill", `${where} ${now} ${o.pick} ${o.tip} ${s.at} ${o.work} ${Math.floor(o.time * 8)}`, (e) => {
    sky(e, wide, high, o);
    town(e, o, v, wide, high);
  });
  if (o.dim) {
    g.fillStyle = `rgba(24,16,66,${o.dim * 0.72})`;
    g.fillRect(0, 0, wide, high);
  }
  g.save();
  g.translate(v.x, v.y);
  g.scale(v.k, v.k);
  walkers(g, o, v);
  g.restore();
  if (dark && !o.dim) {
    g.fillStyle = `rgba(44,26,96,${dark * 0.3})`;
    g.fillRect(0, 0, wide, high);
  }
  if (o.signs && !o.dim)
    layer(
      g,
      "signs",
      `${where} ${now} ${s.coins} ${s.held} ${s.shoes} ${s.coat} ${s.friend} ${Math.floor(o.t)} ${o.w.dusk} ${o.w.deals.map((d) => d?.id)}`,
      (e) => {
        e.translate(v.x, v.y);
        e.scale(v.k, v.k);
        for (let i = 8; i >= 0; i--) if (o.w.deals[i]) sign(e, o, v, i);
      },
    );
  day(g, o, v);
};
export const planOf = (w: Town, s: State, i: number) => {
  const r = trip(w, s, i);
  return { r, plan: { walk: r.walk, wait: r.wait, work: w.deals[i]?.t ?? 0 } };
};
