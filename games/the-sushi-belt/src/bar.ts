// The bar from above: the belt with its trays, the cook in the middle, the guests around it and the rows in the kitchen.
import { C, box, curve, done, line, oval, spot, words, type G } from "./brush.ts";
import { food, plate, RIM } from "./dishes.ts";
import { face, LOOKS, type Who } from "./people.ts";
import { full, ROUND, takes, total, type Dish, type Evening, type State } from "./rules.ts";

export interface View {
  w: number;
  h: number;
  /** The middle line of the belt. */
  x: number;
  y: number;
  bw: number;
  bh: number;
  r: number;
  /** Size of a plate, 1 is 72 pixels. */
  k: number;
  /** The kitchen: the first row, and how far apart. */
  rows: Area & { k: number; step: number };
  head: number;
}
interface Area {
  x: number;
  y: number;
  w: number;
  h: number;
}
/** How high the kitchen has to be on a screen of this width. */
export const kitchenFor = (e: Evening, w: number, h: number) => {
  const most = Math.max(...e.rows.map((r) => r.length)),
    k = Math.min(0.9, Math.min(w, 620) / 440);
  return Math.min(h, 68 * k + (most - 1) * 38 * k + 20);
};
export const layout = (e: Evening, a: Area, q: Area): View => {
  const most = Math.max(...e.rows.map((r) => r.length)),
    n = e.rows.length,
    wide = Math.min(a.w, 640),
    k = Math.min(0.9, wide / 460, a.h / 440),
    col = Math.min(118, (q.w - 8) / n),
    K = Math.min(k, (col - 10) / 76, q.h / 150),
    head = Math.min(40, wide * 0.082, a.h * 0.085),
    bw = Math.min(wide - 4 * head - 44 * k - 12, a.h * 1.5),
    bh = Math.min(a.h - 2.4 * head - 52 * k - 8, bw * 1.55);
  return {
    w: a.w,
    h: a.h,
    x: a.x + (a.w - bw) / 2,
    y: a.y + 2.2 * head + 20 * k + (a.h - 2.4 * head - 52 * k - 8 - bh) / 2,
    bw,
    bh,
    r: Math.min(bw, bh) * 0.3,
    k,
    head,
    rows: {
      x: q.x + (q.w - col * n) / 2,
      y: q.y,
      w: col,
      h: q.h,
      k: K,
      step: Math.min(46 * K, (q.h - 68 * K - 16) / Math.max(1, most - 1)),
    },
  };
};
/** A point of the belt, u from 0 to 1: it begins at the kitchen, in the middle below, and goes round to the left. */
export const track = (v: View, u: number): [number, number, number, number] => {
  const { x, y, bw: w, bh: h, r } = v,
    a = w / 2 - r,
    q = (Math.PI / 2) * r,
    b = h - 2 * r,
    c = w - 2 * r,
    all = 2 * (b + c) + 4 * q;
  let d = ((((u % 1) + 1) % 1) * all) as number;
  const corner = (cx: number, cy: number, from: number, t: number): [number, number, number, number] => {
    const g = from + t / r;
    return [cx + Math.cos(g) * r, cy + Math.sin(g) * r, Math.cos(g), Math.sin(g)];
  };
  if (d < a) return [x + w / 2 - d, y + h, 0, 1];
  if ((d -= a) < q) return corner(x + r, y + h - r, Math.PI / 2, d);
  if ((d -= q) < b) return [x, y + h - r - d, -1, 0];
  if ((d -= b) < q) return corner(x + r, y + r, Math.PI, d);
  if ((d -= q) < c) return [x + r + d, y, 0, -1];
  if ((d -= c) < q) return corner(x + w - r, y + r, -Math.PI / 2, d);
  if ((d -= q) < b) return [x + w, y + r + d, 1, 0];
  if ((d -= b) < q) return corner(x + w - r, y + h - r, 0, d);
  return [x + w - r - (d - q), y + h, 0, 1];
};
/** Where somebody sits: outside the belt. */
export const seatOf = (e: Evening, v: View, i: number): [number, number] => {
  const [x, y, nx, ny] = track(v, e.guests[i].seat / ROUND),
    far = 27 * v.k + v.head * 1.02;
  return [x + nx * far, y + ny * far];
};
const PLAIN: Who[] = ["tetsuo", "noor", "gus", "amara", "sven", "mei", "hugo", "rosa"],
  POLITE: Who[] = ["count", "lady", "butler"],
  SMALL: Who[] = ["pim", "tariq", "ana"];
/** Who sits where: the same evening always has the same guests. */
export const whoOf = (e: Evening, id: string, cast: string[] = []): (Who | "cat" | "twins")[] => {
  const from = [...id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 997, 5);
  let a = from;
  const list = (l: Who[]) => {
      const first = l.filter((w) => cast.includes(w)),
        rest = l.filter((w) => !cast.includes(w));
      let n = 0;
      return () => (n < first.length ? first[n++] : rest[(from + n++) % rest.length]);
    },
    polite = list(POLITE),
    small = list(SMALL);
  return e.guests.map((g) =>
    g.kind === "cat"
      ? "cat"
      : g.kind === "pair"
        ? "twins"
        : g.kind === "polite"
          ? polite()
          : g.kind === "child"
            ? small()
            : PLAIN[a++ % 8],
  );
};
export const cat = (g: G, x: number, y: number, r: number, happy: boolean, time: number) => {
  g.save();
  g.translate(x, y);
  g.scale(r / 40, r / 40);
  curve(g, "M-32 44C-32 22 32 22 32 44Z", 0, 0, "#f2a04a", 3.4);
  curve(g, "M-32 -4L-34 -40L-13 -27H13L34 -40L32 -4C38 34 -38 34 -32 -4Z", 0, 0, "#f2a04a", 3.4);
  for (const s of [-1, 1]) curve(g, `M${s * 27} -30L${s * 27} -18L${s * 17} -24Z`, 0, 0, "#f7b8a8", 0);
  for (const q of [-8, 0, 8]) line(g, [q, -26, q * 0.8, -16], "#b8662a", 4);
  const blink = (time * 0.23) % 1 > 0.96;
  for (const s of [-13, 13])
    if (happy || blink) curve(g, happy ? "M-6 2Q0 -6 6 2" : "M-6 0Q0 4 6 0", s, -2, null, 3);
    else (oval(g, s, -2, 6.5, 7), done(g, "#fff3a0", 2.4), oval(g, s, -2, 2, 5.6), done(g, C.ink, 0));
  curve(g, "M-4 0H4L0 5Z", 0, 6, "#f28aa0", 2);
  curve(g, "M-8 0Q-4 6 0 0Q4 6 8 0", 0, 12, null, 2.6);
  for (const s of [-1, 1]) (line(g, [s * 20, 8, s * 40, 5], C.ink, 2), line(g, [s * 20, 13, s * 39, 15], C.ink, 2));
  g.restore();
};
/** The cook has more hands than anybody else. */
export const cook = (
  g: G,
  x: number,
  y: number,
  k: number,
  time: number,
  busy: number,
  mood: "calm" | "glad" | "sad",
) => {
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  for (let i = 0; i < 6; i++) {
    const s = i < 3 ? -1 : 1,
      n = i % 3,
      w = Math.sin(time * (busy ? 13 : 2.2) + i * 1.3) * (busy ? 9 : 3);
    const p = `M${s * 14} ${18 + n * 3}C${s * (34 + n * 6)} ${20 + n * 9} ${s * (52 - n * 5)} ${30 + n * 9 + w} ${s * (56 - n * 14)} ${12 + n * 21 + w}`;
    curve(g, p, 0, 0, null, 17);
    curve(g, p, 0, 0, null, 11.5, "#c86bb0");
  }
  curve(g, "M-32 14C-44 -44 44 -44 32 14C30 34 -30 34 -32 14Z", 0, 0, "#c86bb0", 3.4);
  curve(g, "M20 -16C28 -2 28 16 20 25C32 22 36 -4 20 -16Z", 0, 0, "#a84f94", 0);
  curve(g, "M-32 -14C-20 -27 20 -27 32 -14L31 -25C18 -37 -18 -37 -31 -25Z", 0, 0, "#fff", 3);
  curve(g, "M27 -22L42 -30L38 -20L45 -13L30 -15Z", 0, 0, "#fff", 2.6);
  oval(g, 0, -25, 5.5);
  done(g, C.red, 0);
  for (const s of [-12, 12])
    if (mood === "glad") curve(g, "M-7 3Q0 -7 7 3", s, 0, null, 3.4);
    else {
      oval(g, s, 0, 7.5, 8.5);
      done(g, "#fff", 2.6);
      oval(g, s + Math.sin(time * 0.7) * 1.6, 1, 3.6, 4.4);
      done(g, C.ink, 0);
    }
  curve(g, mood === "sad" ? "M-7 4Q0 -4 7 4" : "M-8 0Q0 8 8 0", 0, 14, null, 3);
  for (const s of [-1, 1]) (oval(g, s * 22, 11, 4.5, 3), done(g, "#f29ad0", 0));
  g.restore();
};
const sizeOf = (v: View, rest: number): [number, number] => [
  Math.max(48 * v.k * 1.12 + 6, rest * 27 * v.k + 8),
  42 * v.k * 1.12 + 4 + (rest ? 21 * v.k : 0),
];
const places = new WeakMap<View, [number, number][]>();
/** Where the bubbles are: next to the guest inside the belt, and moved apart until none covers another. */
const placesOf = (e: Evening, v: View) => {
  let l = places.get(v);
  if (l) return l;
  const size = e.guests.map((q) => sizeOf(v, Math.max(0, q.want.length - 1))),
    far = 25 * v.k + 5;
  l = e.guests.map((q, i) => {
    const [x, y, nx, ny] = track(v, q.seat / ROUND);
    return [x - nx * (far + size[i][0] / 2), y - ny * (far + size[i][1] / 2)];
  });
  for (let n = 0; n < 200; n++) {
    for (let a = 0; a < l.length; a++)
      for (let b = 0; b < a; b++) {
        const dx = l[a][0] - l[b][0],
          dy = l[a][1] - l[b][1],
          ox = (size[a][0] + size[b][0]) / 2 + 5 - Math.abs(dx),
          oy = (size[a][1] + size[b][1]) / 2 + 5 - Math.abs(dy);
        if (ox <= 0 || oy <= 0) continue;
        const k = n < 80 && ox < oy ? 0 : 1,
          m = ((k ? oy : ox) / 2) * ((k ? dy : dx) < 0 ? -1 : 1) * 0.6;
        l[a][k] += m;
        l[b][k] -= m;
      }
    l.forEach((p, i) => {
      p[0] = clamp(p[0], v.x + far + size[i][0] / 2, v.x + v.bw - far - size[i][0] / 2);
      p[1] = clamp(p[1], v.y + far + size[i][1] / 2, v.y + v.bh - far - size[i][1] / 2);
    });
  }
  places.set(v, l);
  return l;
};
const clamp = (x: number, a: number, b: number) => (a > b ? (a + b) / 2 : Math.max(a, Math.min(b, x)));
/** What somebody would like, in a bubble next to the head, towards the middle. */
const wish = (g: G, e: Evening, s: State, i: number, v: View) => {
  const q = e.guests[i],
    ate = s.ate[i],
    [x, y, nx, ny] = track(v, q.seat / ROUND),
    list = q.kind === "plain" || q.kind === "polite",
    left = total(q) - ate.length;
  if (!left) return;
  const now = 0.5 * v.k * 1.12,
    waits = q.kind === "polite" && !(s.ate[i - 1].length > ate.length || full(e.guests[i - 1], s.ate[i - 1])),
    rest = list ? q.want.slice(ate.length + 1) : [],
    small = 27 * v.k,
    [W, H] = sizeOf(v, rest.length),
    [cx, cy] = placesOf(e, v)[i],
    tx = x - nx * 21 * v.k - cx,
    ty = y - ny * 21 * v.k - cy,
    far = Math.hypot(tx, ty) || 1,
    tip = (wide: number, end: number) => {
      g.beginPath();
      g.moveTo((-ty / far) * wide, (tx / far) * wide);
      g.lineTo(tx * end, ty * end);
      g.lineTo((ty / far) * wide, (-tx / far) * wide);
    },
    paper = waits ? "#d9d3e4" : "#fff";
  g.save();
  g.translate(cx, cy);
  /* the tip points to the one who wishes */
  tip(15, 1);
  done(g, paper, 2.6);
  box(g, -W / 2, -H / 2, W, H, 11);
  done(g, paper, 2.6);
  tip(11, 0.9);
  done(g, paper, 0);
  let px = 0,
    py = rest.length ? -10 * v.k : 0;
  const at = (k: number, f: () => void) => {
    g.save();
    g.translate(px, py);
    g.scale(k, k);
    f();
    g.restore();
  };
  if (list) {
    g.globalAlpha = waits ? 0.55 : 1;
    at(now * 1.5, () => food(g, q.want[ate.length]));
    py = H / 2 - 13 * v.k;
    rest.forEach((d, n) => {
      px = (n - (rest.length - 1) / 2) * small;
      at(now * 0.78, () => food(g, d));
    });
    g.globalAlpha = 1;
    if (waits) {
      g.save();
      g.translate(-W / 2 + 5, -H / 2 + 2);
      box(g, -9, -9, 18, 18, 9);
      done(g, "#6a4a7c", 2);
      line(g, [-3, -4, -3, 4], "#fff", 2.6);
      line(g, [3, -4, 3, 4], "#fff", 2.6);
      g.restore();
    }
  } else {
    const last = ate[ate.length - 1];
    if (q.kind === "pair" && ate.length % 2) at(now * 1.5, () => food(g, last));
    else if (q.kind === "pair")
      at(now, () => {
        words(g, "?", 0, 17, 50, "#ffb020", 9);
      });
    else if (q.kind === "child")
      at(now * 1.1, () => {
        oval(g, 0, 0, 23);
        done(g, "#e5383f", 4);
        curve(g, "M-9 -10Q-4 -15 3 -14", 0, 0, null, 4, "#ffb0b0");
      });
    else
      at(now * 1.15, () => {
        curve(g, "M-24 0C-12 -17 10 -15 18 0C10 15 -12 17 -24 0Z", 0, 0, "#59b7ee", 3.6);
        curve(g, "M15 0L30 -12V12Z", 0, 0, "#59b7ee", 3.6);
        oval(g, -11, -3, 2.6);
        done(g, C.ink, 0);
      });
    words(g, `${left}`, W / 2 - 1, H / 2 + 1, 15, "#fff", 4.5);
  }
  g.restore();
};
let floor: HTMLCanvasElement | null = null,
  floorKey = "";
const room = (g: G, v: View, sw: number, sh: number, dpr: number, e: Evening) => {
  const key = [sw, sh, dpr, v.bw, v.bh, v.x, v.y, e.rows.length].join();
  if (!floor || floorKey !== key) {
    floorKey = key;
    floor ??= document.createElement("canvas");
    floor.width = Math.round(sw * dpr);
    floor.height = Math.round(sh * dpr);
    const f = floor.getContext("2d")!;
    f.setTransform(dpr, 0, 0, dpr, 0, 0);
    f.fillStyle = "#2f4a5e";
    f.fillRect(0, 0, sw, sh);
    for (let i = 0; i < sh / 26 + 1; i++) {
      f.fillStyle = i % 2 ? "#345268" : "#2f4a5e";
      f.fillRect(0, i * 26, sw, 26);
      line(f, [spot(i, 1) * sw, i * 26, spot(i, 1) * sw, i * 26 + 26], "rgba(20,28,44,.4)", 2);
    }
    const ring = (o: number, c: string, w: number) => {
      f.beginPath();
      f.roundRect(v.x - o, v.y - o, v.bw + 2 * o, v.bh + 2 * o, v.r + o);
      done(f, c, w);
    };
    ring(27 * v.k + 11, "#a8683a", 4);
    ring(27 * v.k + 5, "#c98a4a", 2);
    ring(23 * v.k, "#39404e", 3);
    f.beginPath();
    f.roundRect(v.x + 23 * v.k, v.y + 23 * v.k, v.bw - 46 * v.k, v.bh - 46 * v.k, Math.max(8, v.r - 23 * v.k));
    done(f, "#c98a4a", 3);
    f.save();
    f.clip();
    for (let i = 0; i < 24; i++) line(f, [v.x, v.y + i * 22, v.x + v.bw, v.y + i * 22], "rgba(110,66,32,.35)", 2);
    f.restore();
    /* the kitchen */
    const q = v.rows,
      side = v.rows.x > v.x + v.bw;
    f.fillStyle = "#e8dcc4";
    if (side) {
      f.fillRect(v.w + 4, 0, sw, sh);
      line(f, [v.w + 4, 0, v.w + 4, sh], C.ink, 4);
    } else {
      f.fillRect(0, q.y - 6, sw, sh);
      line(f, [0, q.y - 6, sw, q.y - 6], C.ink, 4);
    }
  }
  g.drawImage(floor, 0, 0, sw, sh);
};
export interface Shown {
  e: Evening;
  s: State;
  who: ReturnType<typeof whoOf>;
  /** Fine movement of the belt between two steps, 0 to 1. */
  turn: number;
  time: number;
  /** Plates in the air. */
  fly: { dish: Dish; x: number; y: number; k: number }[];
  /** How long ago somebody got something. */
  bite: number[];
  busy: number;
  mood: "calm" | "glad" | "sad";
  /** A row that is shown by the hint. */
  tip: number;
  /** How far each row still has to move up. */
  slide: number[];
}
/** Where the plate n of a row stands. */
export const rowAt = (v: View, row: number, n: number): [number, number] => [
  v.rows.x + (row + 0.5) * v.rows.w,
  v.rows.y + 26 * v.rows.k + 10 + n * v.rows.step,
];
export const rowUnder = (e: Evening, v: View, x: number, y: number) => {
  const i = Math.floor((x - v.rows.x) / v.rows.w);
  return y > v.rows.y - 12 && y < v.rows.y + v.rows.h + 40 && i >= 0 && i < e.rows.length ? i : -1;
};
export const bar = (g: G, q: Shown, v: View, sw: number, sh: number, dpr: number) => {
  const { e, s, time } = q,
    k = v.k;
  room(g, v, sw, sh, dpr, e);
  /* little marks on the belt show that it moves */
  for (let i = 0; i < 30; i++) {
    const [x, y, nx, ny] = track(v, (s.at + q.turn) / ROUND + i / 30);
    if (i % 5 === 2) {
      /* which way it goes */
      const [fx, fy] = [-ny * 6 * k, nx * 6 * k];
      line(
        g,
        [x - fx - nx * 9 * k, y - fy - ny * 9 * k, x + fx, y + fy, x - fx + nx * 9 * k, y - fy + ny * 9 * k],
        "#8d97a8",
        3.4,
      );
    } else line(g, [x - nx * 20 * k, y - ny * 20 * k, x + nx * 20 * k, y + ny * 20 * k], "#4d5566", 2.4);
  }
  for (let i = 0; i < e.guests.length; i++) {
    const [x, y] = seatOf(e, v, i),
      w = q.who[i],
      done_ = full(e.guests[i], s.ate[i]),
      b = q.bite[i] < 0.5 ? Math.sin(q.bite[i] * 26) * 2.4 : 0,
      r = v.head;
    /* the plates that are eaten, in a pile */
    const [, , nx] = track(v, e.guests[i].seat / ROUND);
    s.ate[i].forEach((d, n) => {
      oval(g, x + (nx > 0.5 ? -1 : 1) * r * 0.92, y + r * 0.95 - n * 4.5, 12, 5.5);
      done(g, RIM[d], 2);
    });
    if (w === "cat") cat(g, x, y + b, r * 0.9, done_, time);
    else if (w === "twins") {
      face(g, "li", x - r * 0.5, y + b, r * 0.78, done_ || s.ate[i].length % 2 ? "glad" : "calm", time);
      face(g, "lo", x + r * 0.5, y - b, r * 0.78, done_ ? "glad" : "calm", time + 1);
    } else face(g, w, x, y + b, r, done_ ? "glad" : q.mood === "sad" ? "sad" : "calm", time);
  }
  /* the cook */
  const free = v.bh - 46 * k;
  cook(
    g,
    v.x + v.bw / 2,
    v.y + v.bh - 23 * k - 44 * Math.min(0.9, free / 210, v.bw / 260),
    Math.min(0.9, free / 210, v.bw / 260),
    time,
    q.busy,
    q.mood,
  );
  for (let i = 0; i < e.guests.length; i++) wish(g, e, s, i, v);
  /* trays and plates */
  for (let t = 0; t < e.trays; t++) {
    const [x, y] = track(v, (s.at + q.turn) / ROUND + t / e.trays);
    g.save();
    g.translate(x, y);
    g.scale(k, k);
    box(g, -34, -20, 68, 50, 12);
    done(g, "rgba(20,24,36,.35)", 0);
    box(g, -34, -25, 68, 50, 12);
    done(g, "#d9a45e", 3);
    box(g, -28, -20, 56, 40, 8);
    done(g, "#b97f3e", 0);
    if (s.on[t]) {
      g.translate(0, -7);
      g.scale(0.9, 0.9);
      plate(g, s.on[t]);
    }
    g.restore();
  }
  /* the kitchen */
  e.rows.forEach((row, i) => {
    const left = row.length - s.gone[i];
    box(g, v.rows.x + i * v.rows.w + 4, v.rows.y + 2, v.rows.w - 8, v.rows.h - 4, 14);
    done(g, q.tip === i ? "#ffd23f" : "#cdbb98", 3);
    /* the last one first, so that the front one is on top */
    for (let n = left - 1; n >= 0; n--) {
      const [x, y] = rowAt(v, i, n + q.slide[i]);
      g.save();
      g.translate(x, y);
      g.scale(v.rows.k * (n ? 0.88 : 1), v.rows.k * (n ? 0.88 : 1));
      plate(g, row[s.gone[i] + n]);
      if (n) {
        oval(g, 0, 9, 36, 21);
        g.fillStyle = "rgba(60,40,60,.1)";
        g.fill();
      }
      g.restore();
    }
    if (!left) {
      const [x, y] = rowAt(v, i, 0);
      curve(g, "M-8 0L-2 6L9 -7", x, y, null, 5, "#8a7a5a");
    }
  });
  for (const f of q.fly) {
    g.save();
    g.translate(f.x, f.y);
    g.scale(f.k, f.k);
    plate(g, f.dish);
    g.restore();
  }
};
export { LOOKS, takes };
