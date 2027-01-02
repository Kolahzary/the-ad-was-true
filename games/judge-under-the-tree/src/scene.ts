// The place under the old tree: where everybody stands, and what one sees while something is tried.
import { figures, t } from "../../../shared/texts.ts";
import { C, box, curve, done, line, mix, oval, poly, spot, words, type G } from "./brush.ts";
import type { Told } from "./cases.ts";
import { TALL, heightOf, person, type Mood } from "./people.ts";
import { bits, folk, part, traitOf } from "./rules.ts";
import { prop, sign, tool, type Tool } from "./things.ts";
import type { Trait, Traits } from "./village.ts";
import { TRAITS, VILLAGE } from "./village.ts";

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface View {
  area: Box;
  /** In how many rows they stand. */
  rows: number;
  k: number;
  /** The feet of everybody. */
  spots: [number, number][];
  stump: { x: number; y: number; k: number };
}
/** Room for a name under the feet. */
const NAME = 17;
/** How far somebody reaches up with the hat, when k is 1. */
const upTo = (t: Traits) => heightOf(t) + (t.hat === "hat" ? 13 : 3);
/** The bubble over a head: how big, and how far its middle is above the hat. */
const bubbleAt = (k: number) => Math.min(1.15, Math.max(0.86, k * 0.72)),
  OVER = 17;
/** Everybody from left to right: the back row first. How far apart, and from which one on they stand in front. */
const inRows = (w: number, n: number, rows: number, k: number) => {
  const back = rows > 1 ? Math.floor(n / 2) : n;
  return {
    back,
    xs: Array.from({ length: n }, (_, i) => {
      const m = i < back ? back : n - back;
      return ((i < back ? i : i - back) - (m - 1) / 2) * Math.min(w / m, k * 74);
    }),
  };
};
/** So far the front row stands from the back row at least, or a bubble in front lies on a name behind. */
const apart = (w: number, tall: number[], rows: number, k: number) => {
  const { back, xs } = inRows(w, tall.length, rows, k),
    b = bubbleAt(k);
  let far = 0;
  for (let i = back; i < xs.length; i++)
    /* a name is about 50 wide and ends 20 under the feet */
    if (xs.some((x, j) => j < back && Math.abs(x - xs[i]) < 18 * b + 25))
      far = Math.max(far, tall[i] * k + OVER + 18 * b + 20);
  return far;
};
/** `tall`: how far everybody reaches up. */
export const layout = (area: Box, tall: number[], keep = 0): View => {
  const n = tall.length,
    least = Math.min(130, Math.max(74, area.h * 0.27)),
    low = area.h - least;
  let best = { k: 0, rows: 1 };
  for (const rows of keep ? [keep] : [1, 2]) {
    if (rows > 1 && n < 4) break;
    let k = Math.min(area.w / Math.ceil(n / rows) / 46, (low / rows - NAME) / (TALL + 22), 2.1);
    if (rows > 1) while (k > 0.3 && k * (TALL + 22) + NAME + apart(area.w, tall, rows, k) > low) k *= 0.99;
    if (k > best.k * 1.08) best = { k, rows };
  }
  const { k, rows } = best,
    wish = Math.min(low / rows, k * (TALL + 40) + NAME),
    deep = rows > 1 ? Math.max(wish, apart(area.w, tall, rows, k)) : 0,
    high = Math.min(wish, low - deep),
    /* what is left over makes the stump bigger, and then goes between */
    top = Math.min(200, area.h - high - deep),
    from = area.y + top + (area.h - top - high - deep) * 0.6,
    { back, xs } = inRows(area.w, n, rows, k),
    spots = xs.map((x, i): [number, number] => [
      area.x + area.w / 2 + x,
      from + high + (i < back ? 0 : deep) - NAME - 3 * k,
    ]);
  return {
    area,
    rows,
    k,
    spots,
    stump: { x: area.x + area.w / 2, y: area.y + top * 0.56, k: Math.min(2, top / 62, area.w / 170) },
  };
};
/** Who stands there. */
export const personAt = (v: View, x: number, y: number) => {
  let best = -1,
    near = 1e9;
  v.spots.forEach(([a, b], i) => {
    const dx = Math.abs(x - a) / v.k,
      dy = (b - y) / v.k,
      d = dx + Math.abs(dy - TALL / 2) * 0.4;
    if (dx < 27 && dy > -12 && dy < TALL + 40 && d < near) ((near = d), (best = i));
  });
  return best;
};
export const traitsOf = (c: Told, i: number): Traits =>
  Object.fromEntries((Object.keys(TRAITS) as Trait[]).map((t) => [t, traitOf(c, i, t)])) as Traits;
export const tallOf = (c: Told) => c.who.map((_, i) => upTo(traitsOf(c, i)));

/** Something that is being tried. */
export interface Film {
  t: number;
  a: number;
  b: number;
  out: string;
  /** 0 to 1 */
  u: number;
}
export interface Shown {
  c: Told;
  time: number;
  mood: (i: number) => Mood;
  /** Bits of those who sit on the bench. */
  bench: number;
  /** Those one has chosen, as in World. */
  pick: number;
  /** The test one looks at, -1 if none. */
  test: number;
  /** Who goes behind the house or sits on the left, and who on the right. */
  a: number;
  b: number;
  film: Film | null;
  /** Those who did it, as in World, once it is known. */
  did: number;
  /** No signs over the heads. */
  quiet?: boolean;
}
const bubble = (g: G, x: number, y: number, k: number, fill: string, draw: () => void) => {
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  curve(g, "M-4 14L0 21L5 14Z", 0, 0, fill, 2);
  box(g, -17, -16, 34, 32, 10);
  done(g, fill, 2.2);
  box(g, -5, 10, 11, 5, 0);
  g.fillStyle = fill;
  g.fill();
  g.scale(0.86, 0.86);
  draw();
  g.restore();
};
const place = (g: G, w: number, h: number, v: View) => {
  const sky = g.createLinearGradient(0, 0, 0, h),
    ground = v.stump.y + 4;
  sky.addColorStop(0, "#bfe8f2");
  sky.addColorStop(1, "#fdf3cf");
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);
  const cx = v.stump.x,
    s = Math.max(1, v.area.w / 380);
  curve(
    g,
    `M0 ${ground + 6}C${w * 0.2} ${ground - 44} ${w * 0.4} ${ground - 40} ${w * 0.55} ${ground}S${w * 0.9} ${ground - 50} ${w} ${ground - 14}V${h}H0Z`,
    0,
    0,
    "#a9d98a",
    0,
  );
  g.fillStyle = "#92cc74";
  g.fillRect(0, ground + 4, w, h);
  /* houses far away */
  for (const [x, c] of [
    [-150, "#d9534a"],
    [-118, "#5b8fe0"],
    [140, "#d98a4a"],
  ] as [number, string][]) {
    box(g, cx + x * s, ground - 20, 20, 16, 1);
    done(g, "#fff3d6", 1.8);
    poly(g, [cx + x * s - 4, ground - 19, cx + x * s + 10, ground - 31, cx + x * s + 24, ground - 19]);
    done(g, c, 1.8);
  }
  /* the old tree */
  curve(
    g,
    "M-34 16C-20 4 -22 -40 -28 -120H28C22 -40 20 4 36 16C18 10 8 18 0 14C-10 18 -20 10 -34 16Z",
    cx,
    ground,
    "#8a5f3d",
    2.6,
  );
  line(g, [cx - 8, ground - 4, cx - 11, ground - 60], "#6d4629", 3);
  line(g, [cx + 11, ground - 12, cx + 12, ground - 50], "#6d4629", 3);
  const top = v.area.y - 6,
    many = Math.ceil(w / 2 / (62 * s));
  for (let i = -many; i <= many; i++) {
    const r = 46 + spot(i, 9) * 8;
    oval(g, cx + i * 62 * s, top - 16 + spot(i, 8) * 14, r * s, r * 0.72);
    done(g, "#4f9a4c", 2.6);
  }
  g.fillStyle = "#4f9a4c";
  g.fillRect(0, 0, w, Math.max(0, top - 18));
  for (let i = 0; i < 26; i++) {
    oval(g, cx + (spot(i, 1) - 0.5) * 290 * s, top + 10 - spot(i, 2) * 56, 4, 2.4, spot(i, 3) * 3);
    g.fillStyle = i % 2 ? "#6db863" : "#3d833d";
    g.fill();
  }
  /* grass */
  for (let i = 0; i < 40; i++) {
    const x = spot(i, 5) * w,
      y = ground + 30 + spot(i, 6) * (h - ground - 30);
    line(g, [x - 3, y - 5, x, y, x + 3, y - 6], i % 7 ? "#78b85c" : "#fff8e6", 1.8);
  }
};
const TOOL = (c: Told, t: number): Tool => {
  const q = c.tests[t];
  return q.k === "trait" ? q.trait! : q.k;
};
const WATER: Record<string, string> = { clean: "#7fcdf0", flour: "#fdfdf6", soot: "#3a3342" };
/** Eases in, and a little too far. */
const pop = (u: number) => (u <= 0 ? 0 : u >= 1 ? 1 : 1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2);
/** The looking glass over the stump, while something is tried. */
const look = (g: G, o: Shown, v: View, f: Film) => {
  const { x, y, k } = v.stump,
    q = o.c.tests[f.t],
    r = 40 * k,
    open = pop(Math.min(1, f.u * 6)),
    show = Math.max(0, Math.min(1, (f.u - 0.45) * 5)),
    outs = f.out.split("+");
  g.save();
  g.translate(x, y + 4);
  g.scale(open, open);
  box(g, -r * 1.7, -r, r * 3.4, r * 2, r * 0.5);
  done(g, "#fff8e6", 3.4);
  g.save();
  if (q.k === "saw") {
    const to = f.out === "left" ? -1 : f.out === "right" ? 1 : 0,
      lean = (f.u < 0.45 ? Math.sin(f.u * 34) * 0.12 : mix(0, to * 0.24, pop(show))) as number;
    g.scale(k, k);
    poly(g, [-10, 26, 0, 6, 10, 26]);
    done(g, "#d9534a", 2.4);
    g.translate(0, 6);
    g.rotate(lean);
    line(g, [-52, 0, 52, 0], C.ink, 8);
    line(g, [-52, 0, 52, 0], "#ffc928", 4.4);
    for (const [m, side] of [
      [f.a, -1],
      [f.b, 1],
    ]) {
      const l = bits(m),
        z = Math.min(0.42, 1.25 / Math.max(1, l.length));
      l.forEach((i, j) => {
        g.save();
        g.translate(side * (30 + (j - (l.length - 1) / 2) * Math.min(18, 44 / l.length)), -2);
        g.scale(z, z);
        person(g, o.c.who[i], traitsOf(o.c, i), { mood: "calm", time: o.time });
        g.restore();
      });
    }
  } else if (q.k === "walk") {
    g.scale(k, k);
    g.save();
    g.translate(26, 2);
    g.scale(1.25, 1.25);
    tool(g, "walk");
    g.restore();
    const on = (side: number) => {
      const j = Math.sin(o.time * 26) * 1.5;
      g.save();
      g.translate(side * 27 + j, side > 0 ? -20 : 8);
      g.scale(show * 0.95, show * 0.95);
      prop(g, o.c.prop);
      g.restore();
      if (show) words(g, t("HONK!"), side * 30, side > 0 ? 34 : -16, 15 * show, "#ffd23f", 4);
    };
    if (show) {
      if (f.out !== "here") on(1);
      if (f.out !== "there") on(-1);
    }
  } else {
    g.save();
    g.translate(-r * (outs.length > 1 ? 0.92 : 0.78), Math.sin(o.time * 18) * (f.u < 0.45 ? 2.4 : 0));
    g.scale(k * 1.5, k * 1.5);
    const w = q.trait === "hands" && show ? WATER[outs[outs.length - 1]] : undefined;
    tool(g, TOOL(o.c, f.t), w);
    if (q.trait === "hands" && f.u < 0.4) {
      g.translate(0, mix(-26, -8, f.u / 0.4));
      g.scale(0.5, 0.5);
      prop(g, o.c.prop);
    }
    g.restore();
    outs.forEach((v1, i) => {
      g.save();
      g.translate(r * (outs.length > 1 ? 0.74 : 0.8) + (i - (outs.length - 1) / 2) * r * 0.8, 0);
      const z = pop(show) * k * (outs.length > 1 ? 1.15 : 1.7);
      g.scale(z, z);
      if (show) sign(g, q.k === "word" ? "word" : q.trait!, v1);
      g.restore();
    });
  }
  g.restore();
  g.restore();
};
/** The place never changes, so it is painted once. */
const back = document.createElement("canvas");
let painted = "";
const still = (g: G, w: number, h: number, v: View) => {
  const { width, height } = g.canvas,
    key = [width, height, w, v.area.y, v.area.w, v.stump.x, v.stump.y].join();
  if (key !== painted) {
    painted = key;
    back.width = width;
    back.height = height;
    const e = back.getContext("2d")!;
    e.scale(width / w, height / h);
    place(e, w, h, v);
  }
  g.drawImage(back, 0, 0, w, h);
};
export const paint = (g: G, w: number, h: number, o: Shown, v: View) => {
  still(g, w, h, v);
  const { x, y, k } = v.stump;
  /* the stump and what is on it */
  curve(g, "M-26 0C-25 14 -30 20 -34 24H34C30 20 25 14 26 0Z", x, y + 10, "#a87449", 2.4);
  oval(g, x, y + 10, 26, 8);
  done(g, "#e3bd8a", 2.4);
  oval(g, x, y + 10, 14, 4);
  g.strokeStyle = "#b98a58";
  g.lineWidth = 1.6;
  g.stroke();
  g.save();
  g.translate(x, y - 6);
  g.scale(k * 0.86, k * 0.86);
  prop(g, o.c.prop);
  g.restore();
  const link = o.c.hand?.links[o.test - o.c.tests.length],
    q = link ? { k: "trait" as const, trait: link.trait } : o.test >= 0 ? o.c.tests[o.test] : null,
    chosen = folk(o.pick),
    guilty = folk(o.did),
    /* from hand to hand: who is the first and who the second */
    number = (i: number) =>
      o.c.hand && !q ? ([1, 2] as const).find((on) => (part(o.did || o.pick, on) >> i) & 1) : undefined;
  o.c.who.forEach((id, i) => {
    const [px, py] = v.spots[i],
      t = traitsOf(o.c, i),
      sits = ((o.bench >> i) & 1) === 1,
      on = ((chosen >> i) & 1) === 1,
      away = o.film && o.c.tests[o.film.t].k === "walk" && (o.film.a >> i) & 1,
      hidden = o.c.hidden?.who === id;
    if (on || (guilty >> i) & 1) {
      oval(g, px, py + v.k, 25 * v.k, 8 * v.k);
      done(g, o.did && (o.quiet || !o.c.say) ? "#ffb0a0" : "#ffd23f", 2.4);
    }
    g.save();
    g.translate(px, py);
    g.scale(v.k, v.k);
    if (away) g.globalAlpha = 0.15;
    else if (sits) g.globalAlpha = 0.5;
    if (sits) {
      box(g, -20, -13, 40, 7, 2);
      done(g, "#c98a4a", 2);
      line(g, [-15, -6, -15, 2], C.ink, 3);
      line(g, [15, -6, 15, 2], C.ink, 3);
      g.save();
      g.translate(0, 1);
      g.scale(0.94, 0.86);
      person(g, id, t, { mood: "sleepy", time: o.time, cover: hidden });
      g.restore();
    } else
      person(g, id, t, {
        mood: o.mood(i),
        time: o.time,
        cover: hidden,
        belly:
          !!((part(o.did, o.c.hand ? 2 : undefined) >> i) & 1) &&
          ["cake", "goose"].includes(o.c.prop) &&
          o.c.tests.some((z) => z.k === "saw" || z.k === "walk"),
      });
    g.restore();
    words(g, VILLAGE[id].name, px, py + 15, 14.5, sits ? "#e3ecd8" : "#fff", 3.6);
    /* over the heads: what the test would look at, or where they go */
    const by = py - upTo(t) * v.k - OVER,
      bk = bubbleAt(v.k);
    if (o.film || away || o.quiet) return;
    const nr = number(i);
    if (nr) bubble(g, px, by, bk, nr === 1 ? "#ffd23f" : "#9fd8f5", () => words(g, figures(nr), 0, 9, 25, C.ink, 0));
    else if (q?.k === "trait")
      bubble(g, px, by, bk, "#fff", () =>
        sign(g, q.trait!, hidden && q.trait === o.c.hidden!.trait ? "?" : t[q.trait!]),
      );
    else if (q?.k === "word" && "of" in q && q.of === i) bubble(g, px, by, bk, "#fff", () => sign(g, "word", "?"));
    else if (q?.k === "walk" && (o.a >> i) & 1)
      bubble(g, px, by, bk, "#fff", () => (g.scale(0.8, 0.8), tool(g, "walk")));
    else if (q?.k === "saw") {
      const side = (o.a >> i) & 1 ? -1 : (o.b >> i) & 1 ? 1 : 0;
      if (side)
        bubble(g, px, by, bk, side < 0 ? "#bfe6a8" : "#bcd8f5", () => {
          line(g, [side * -9, 0, side * 9, 0], C.ink, 4);
          line(g, [side * 2, -8, side * 10, 0, side * 2, 8], C.ink, 4);
        });
      else if (o.c.heavy?.[id])
        bubble(g, px, by, bk, "#fff8e6", () => words(g, `×${figures(o.c.heavy![id]!)}`, 0, 7, 20, C.ink, 0));
    } else if (!q && o.c.says?.[i] && !o.did)
      bubble(g, px, by, bk * 0.8, "#fff", () => {
        for (const d of [-8, 0, 8]) (oval(g, d, 0, 2.6), done(g, C.ink, 0));
      });
  });
  if (o.film) look(g, o, v, o.film);
};
