// The house from the side: what stands still is drawn once, fire, water, smoke and everybody who moves on top of it.
import { figures } from "../../../shared/texts";
import { C, box, curve, done, line, mix, oval, poly, rod, spot, words, type G } from "./brush.ts";
import { future, trapped, type Event, type Plan, type State, type Why } from "./rules.ts";
import * as T from "./things.ts";

export const H = 100,
  ROOF = 50,
  SIDE = 27;
export interface View {
  /** Pixels for one unit, the width of a room in units, and where the first room begins. */
  k: number;
  W: number;
  x: number;
  y: number;
}
export const layout = (p: Plan, a: { x: number; y: number; w: number; h: number }): View => {
  const k = Math.min(a.h / (p.h * H + ROOF + 9), a.w / (p.w * 100 + 2 * SIDE), 1.9),
    W = Math.min(172, (a.w / k - 2 * SIDE) / p.w);
  return { k, W, x: a.x + (a.w - p.w * W * k) / 2, y: a.y + ROOF * k + (a.h - (p.h * H + ROOF + 9) * k) * 0.6 };
};
const at = (p: Plan, r: number) => [r % p.w, Math.floor(r / p.w)] as const;
/** Which room is under the finger, -1 for none. */
export const roomAt = (p: Plan, v: View, x: number, y: number) => {
  const c = Math.floor((x - v.x) / v.k / v.W),
    f = Math.floor((y - v.y) / v.k / H);
  return c < 0 || f < 0 || c >= p.w || f >= p.h ? -1 : f * p.w + c;
};
export const middle = (p: Plan, v: View, r: number): [number, number] => {
  const [c, f] = at(p, r);
  return [v.x + (c + 0.5) * v.W * v.k, v.y + (f + 0.5) * H * v.k];
};
const WALLS = ["#f3d9b0", "#cfe3d2", "#e9cfe0", "#cddcf0", "#f5c9b4", "#e6dfa8", "#d8cdf0"],
  PLAIN: T.Kind[] = ["sofa", "shelf", "piano", "bed", "trunk", "jars", "plant", "table"],
  WET: T.Kind[] = ["tub", "sink", "washer", "boiler"],
  HOT: T.Kind[] = ["toaster", "iron", "heater"],
  ON: T.Kind[] = ["radio", "tank", "lamp"];
/** What stands where. The same house is always furnished in the same way. */
export const furnish = (p: Plan): T.Kind[][] => {
  const n = p.w * p.h,
    seed = [...p.id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 997, 7),
    count = { plain: seed % 8, wet: seed % 4, hot: seed % 3, on: seed % 3 },
    /* in the streets with a grand piano that falls, no other one stands around */
    plain = p.piano < 0 && !p.snow.includes(true) ? PLAIN : PLAIN.filter((k) => k !== "piano");
  return Array.from({ length: n }, (_, r) => {
    const l: T.Kind[] = [];
    if (r === p.baby) return ["cot"];
    if (p.pipe[r]) l.push(WET[count.wet++ % 4]);
    if (p.live[r]) l.push(p.live[r] === "hot" ? HOT[count.hot++ % 3] : ON[count.on++ % 3]);
    if (!l.length && r !== p.dog && r !== p.cat) l.push(plain[count.plain++ % plain.length]);
    return l;
  });
};
/** Where the things of a room stand, as a part of its width. */
const PLACE = { hole: 0.79, one: 0.3, two: [0.22, 0.55], pet: 0.34, fire: 0.42, butler: 0.6 };
const deep = [0, 11, 27, 48, 78];
const depth = (w: number, open: boolean) => {
  const a = Math.min(4, Math.max(0, w)),
    i = Math.floor(a),
    d = i > 3 ? deep[4] : mix(deep[i], deep[i + 1], a - i);
  return open ? Math.min(6, d) : d;
};
const paper = (g: G, W: number, i: number) => {
  const c = WALLS[i % WALLS.length];
  g.fillStyle = c;
  g.fillRect(0, 0, W, H);
  g.save();
  g.beginPath();
  g.rect(0, 0, W, H);
  g.clip();
  g.fillStyle = "rgba(255,255,255,.32)";
  if (i % 3 === 0) for (let x = 5; x < W; x += 16) g.fillRect(x, 0, 6, H);
  else if (i % 3 === 1)
    for (let y = 0; y < 6; y++)
      for (let x = 0; x < W / 16 + 1; x++) (oval(g, x * 16 + (y % 2) * 8, 8 + y * 14, 2.2), g.fill());
  else
    for (let y = 0; y < 5; y++)
      for (let x = 0; x < W / 18 + 1; x++)
        (poly(g, [
          x * 18 + (y % 2) * 9,
          4 + y * 17,
          x * 18 + 4 + (y % 2) * 9,
          9 + y * 17,
          x * 18 + (y % 2) * 9,
          14 + y * 17,
          x * 18 - 4 + (y % 2) * 9,
          9 + y * 17,
        ]),
          g.fill());
  g.fillStyle = "rgba(31,22,48,.1)";
  g.fillRect(0, H - 34, W, 34);
  g.fillStyle = "rgba(255,255,255,.35)";
  g.fillRect(0, H - 36, W, 3);
  g.restore();
};
const windowFrame = (g: G, x: number, broken: boolean) => {
  g.save();
  g.translate(x, 30);
  box(g, -16, -17, 32, 34, 3);
  done(g, "#fff8e6");
  box(g, -12, -13, 24, 26, 1);
  done(g, broken ? "#8fd0ea" : "#bfe6f7", 2);
  if (broken) {
    curve(
      g,
      "M-12 -13L-3 -9L-6 -3L-12 0ZM12 13L4 9L7 3L12 2ZM12 -13L5 -10L8 -5L12 -5ZM-12 13L-7 8L-12 6Z",
      0,
      0,
      "#eafaff",
      1.6,
    );
  } else {
    line(g, [0, -13, 0, 13], C.ink, 2);
    line(g, [-12, 0, 12, 0], C.ink, 2);
    line(g, [-8, -4, -4, -9], "#fff", 2);
  }
  box(g, -18, 16, 36, 5, 2);
  done(g, "#fff8e6", 2);
  g.restore();
};
const picture = (g: G, x: number, i: number) => {
  g.save();
  g.translate(x, 28);
  box(g, -13, -10, 26, 20, 1);
  done(g, "#c98a4a", 2);
  box(g, -10, -7, 20, 14, 0);
  done(g, ["#8fd0ea", "#ffe0a0", "#f4b8c8"][i % 3], 1.4);
  if (i % 3 === 0) curve(g, "M-10 7L-3 -2L2 4L5 1L10 7Z", 0, 0, "#6fbf6a", 1.2);
  else if (i % 3 === 1) (oval(g, 0, 0, 4), done(g, "#e5484d", 1.2));
  else curve(g, "M0 5C-8 0 -5 -5 0 -2C5 -5 8 0 0 5Z", 0, 0, "#e5484d", 1.2);
  g.restore();
};
export const bolt = (g: G, x: number, y: number, k = 1, c = "#ffd23f") =>
  curve(g, `M${2 * k} ${-8 * k}L${-5 * k} ${1 * k}H${0}L${-2 * k} ${8 * k}L${5 * k} ${-1.5 * k}H${0}Z`, x, y, c, 1.8);
const things = (p: Plan, r: number, W: number) => {
  const l = furnish(p)[r];
  return l.map((k, i): [T.Kind, number] => [k, W * (l.length > 1 ? PLACE.two[i] : PLACE.one)]);
};
/** Walls, furniture, floors and the roof. */
const stand = (g: G, p: Plan, s: State, W: number) => {
  const w = p.w * W,
    h = p.h * H;
  /* the roof */
  box(g, w * 0.2 - 9, -ROOF + 6, 18, 34, 2);
  done(g, "#b9604a", 3);
  box(g, w * 0.2 - 12, -ROOF + 2, 24, 8, 2);
  done(g, "#d98a6a", 3);
  poly(g, [-14, 0, w * 0.13, -34, w * 0.87, -34, w + 14, 0]);
  done(g, "#c8553d", 3.4);
  g.save();
  g.clip();
  for (let y = 0; y < 3; y++)
    for (let x = -1; x < w / 16 + 1; x++)
      curve(g, "M0 0Q8 9 16 0", x * 16 + (y % 2) * 8, -26 + y * 11, null, 1.8, "rgba(31,22,48,.32)");
  g.restore();
  /* thick snow over the rooms of the top floor where it has not melted yet */
  s.snow.forEach((on, c) => {
    if (!on || s.snow[c - 1]) return;
    let end = c;
    while (s.snow[end + 1]) end++;
    const l = c ? c * W : -17,
      r = end < p.w - 1 ? (end + 1) * W : w + 17,
      up = (x: number) => (x < w * 0.13 ? mix(-9, -40, Math.max(0, (x + 17) / (w * 0.13 + 17))) : -40),
      top = (x: number) => (x > w * 0.87 ? up(w - x) : up(x));
    g.beginPath();
    g.moveTo(l, top(l));
    for (const x of [w * 0.13, w * 0.87]) if (x > l && x < r) g.lineTo(x, top(x));
    g.lineTo(r, top(r));
    g.lineTo(r, -5);
    const k = Math.max(3, Math.round((r - l) / 22));
    for (let i = 0; i < k; i++) {
      const x = r - ((i + 1) * (r - l)) / k;
      g.quadraticCurveTo(x + (r - l) / k / 2, 5 + 9 * spot(i, c + 3), x, -5);
    }
    g.closePath();
    done(g, "#fff", 3);
    line(g, [l + 12, -9, r - 14, -9], "#cfe4f4", 4);
  });
  box(g, -4, -4, w + 8, h + 13, 3);
  done(g, "#7a4b34", 3.4);
  for (let r = 0; r < p.w * p.h; r++) {
    const [c, f] = at(p, r);
    g.save();
    g.translate(c * W, f * H);
    g.save();
    g.beginPath();
    g.rect(c ? 2 : 0, 0, W - (c ? 2 : 0) - (c < p.w - 1 ? 2 : 0), H - 9);
    g.clip();
    paper(g, W, (r * 3 + p.id.charCodeAt(0) + p.id.charCodeAt(1)) % 7);
    /* a ladder up to every hole */
    if (f && p.hole[r - p.w]) {
      const x = W * PLACE.hole;
      for (let y = 9; y < 92; y += 13) line(g, [x - 8, y, x + 8, y], "#a8683a", 3);
      for (const e of [-9, 9]) line(g, [x + e, -2, x + e, 92], "#8a5634", 3.4);
    }
    const two = things(p, r, W).length > 1;
    if (p.window[r]) windowFrame(g, W * 0.6, s.window[r]);
    else if (!p.candle[r]) picture(g, W * 0.6, r);
    if (s.pipe[r]) {
      const x = two ? 7 : 9;
      rod(g, [x, -4, x, 62, W * (two ? 0.14 : 0.18), 62], "#7f92aa", 5);
      for (const y of [18, 40]) (box(g, x - 6, y, 12, 6, 2), done(g, "#9fb0c4", 2));
    }
    if (p.candle[r]) {
      box(g, W * 0.4, 44, W * 0.3, 5, 2);
      done(g, "#a8683a");
      if (s.candle[r]) {
        box(g, W * 0.55 - 4, 28, 8, 16, 2);
        done(g, "#fff8e6", 2);
        g.save();
        g.globalAlpha = 0.25;
        oval(g, W * 0.55, 20, 17);
        done(g, "#ffe05a", 0);
        g.restore();
        curve(g, "M0 -9C5 -3 4 2 0 2C-4 2 -5 -3 0 -9Z", W * 0.55, 25, "#ffc928", 1.6);
      }
    }
    g.restore();
    const k = Math.min(1, W / 128);
    for (const [q, x] of things(p, r, W)) {
      if (q === "cot") continue;
      g.save();
      g.translate(x, H - 9);
      g.scale(k, k);
      const cable = T.CABLE[q];
      if (cable) {
        const [a, b] = cable;
        if (s.live[r]) {
          curve(g, `M${a} ${b}C${a + 16} ${b + 4} ${26} ${-4} ${34} ${-16}`, 0, 0, null, 3);
          box(g, 29, -27, 13, 15, 3);
          done(g, "#fff", 2);
          bolt(g, 35.5, -19.5, 0.62);
        } else {
          curve(g, `M${a} ${b}C${a + 14} ${b + 6} ${18} ${-6} ${24} ${-3}L30 -2`, 0, 0, null, 3);
          box(g, 29, -27, 13, 15, 3);
          done(g, "#fff", 2);
          for (const e of [-3, 3]) (oval(g, 35.5 + e, -19.5, 1.4), done(g, C.ink, 0));
        }
      }
      T.furniture(g, q, 0.4);
      g.restore();
    }
    /* the floor, with or without a hole */
    const hx = W * PLACE.hole,
      last = f === p.h - 1;
    box(g, -2, H - 9, W + 4, 9, 0);
    done(g, last ? "#8a8296" : "#b9743f", 2.6);
    for (let x = 14; x < W; x += 22) line(g, [x, H - 8, x, H - 1], "rgba(31,22,48,.35)", 1.6);
    if (s.hole[r]) {
      box(g, hx - 17, H - 10.5, 34, 12, 0);
      done(g, "#2b1a33", 0);
      if (p.hole[r]) {
        for (const e of [-9, 9]) line(g, [hx + e, H - 20, hx + e, H + 2], "#8a5634", 3.4);
        line(g, [hx - 8, H - 15, hx + 8, H - 15], "#a8683a", 3);
        line(g, [hx - 8, H - 3, hx + 8, H - 3], "#a8683a", 3);
        for (const e of [-17, 17]) line(g, [hx + e, H - 10, hx + e, H], C.ink, 3);
      } else {
        curve(g, `M${hx - 17} ${H - 10}L${hx - 12} ${H - 7}L${hx - 16} ${H - 4}L${hx - 12} ${H}`, 0, 0, null, 2.6);
        curve(g, `M${hx + 17} ${H - 10}L${hx + 12} ${H - 6}L${hx + 15} ${H - 3}L${hx + 12} ${H}`, 0, 0, null, 2.6);
      }
    } else if (p.hole[r]) {
      /* the blanket lies over it */
      curve(
        g,
        `M${hx - 20} ${H - 9}Q${hx} ${H - 17} ${hx + 20} ${H - 9}L${hx + 18} ${H - 5}H${hx - 18}Z`,
        0,
        0,
        "#8a5fb8",
        2.4,
      );
      for (let i = -1; i < 2; i++)
        (box(g, hx + i * 11 - 4, H - 12.5, 8, 5, 1), done(g, ["#ffc928", "#7fc48a", "#f28aa0"][i + 1], 1.4));
    }
    if (p.drain[r]) {
      box(g, hx - 13, H - 11, 26, 5, 1);
      done(g, s.drain[r] ? "#2b2750" : "#c9d2de", 2);
      for (let i = -1; i < 2; i++) line(g, [hx + i * 7, H - 11, hx + i * 7, H - 6], C.ink, 1.8);
      if (!s.drain[r])
        (rod(g, [hx, H - 12, hx, H - 19], "#e5484d", 3), rod(g, [hx - 6, H - 20, hx + 6, H - 20], "#e5484d", 3));
    }
    if (c) (box(g, -2, 0, 4, H - 9, 0), done(g, "#7a4b34", 1.6));
    g.restore();
  }
};
let still: HTMLCanvasElement | null = null,
  stillKey = "";
/** The picture of everything that stands still, made again only if something has changed. */
const standing = (p: Plan, s: State, v: View, dpr: number) => {
  const key = [p.id, p.w, p.h, v.k, v.W, dpr, s.hole, s.window, s.live, s.drain, s.candle, s.pipe, s.snow].join("|"),
    pad = 34;
  if (!still || key !== stillKey) {
    stillKey = key;
    still ??= document.createElement("canvas");
    still.width = Math.ceil((p.w * v.W + pad * 2) * v.k * dpr);
    still.height = Math.ceil((p.h * H + ROOF + 24) * v.k * dpr);
    const g = still.getContext("2d")!;
    g.setTransform(v.k * dpr, 0, 0, v.k * dpr, pad * v.k * dpr, (ROOF + 6) * v.k * dpr);
    stand(g, p, s, v.W);
  }
  return { c: still, x: v.x - pad * v.k, y: v.y - (ROOF + 6) * v.k };
};
const arrow = (g: G, x: number, y: number, up: boolean, c: string, time: number) => {
  const o = ((time * 1.2) % 1) * 5 * (up ? -1 : 1);
  g.save();
  g.translate(x, y + o);
  if (up) g.scale(1, -1);
  curve(g, "M-8 -4L0 4L8 -4", 0, 0, null, 7);
  curve(g, "M-8 -4L0 4L8 -4", 0, 0, null, 3.6, c);
  g.restore();
};
const bubble = (g: G, x: number, y: number, n: number, c: string, time: number, sign?: (g: G) => void) => {
  const k = n <= 1 ? 1 + Math.sin(time * 9) * 0.09 : 1;
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  box(g, sign ? -20 : -11, -11, sign ? 40 : 22, 22, 11);
  done(g, c, 2.6);
  if (sign) {
    g.save();
    g.translate(-8, 0);
    sign(g);
    g.restore();
  }
  words(g, figures(n), sign ? 9 : 0, 6.4, 18, "#fff", 0);
  g.restore();
};
const drop = (g: G, k = 1) =>
  curve(
    g,
    `M0 ${-8 * k}C${6 * k} 0 ${6 * k} ${6 * k} 0 ${6 * k}C${-6 * k} ${6 * k} ${-6 * k} 0 0 ${-8 * k}Z`,
    0,
    0,
    "#59b7ee",
    1.8,
  );
const SIGN: Record<Why, (g: G) => void> = {
  burnt: (g) => curve(g, "M0 -8C6 -2 6 6 0 6C-6 6 -6 0 -3 -3C-2 -1 0 -4 0 -8Z", 0, 0, "#ff9326", 1.8),
  flood: (g) => drop(g),
  zap: (g) => bolt(g, 0, 0, 1),
  smokebaby: (g) => baby(g),
  wetbaby: (g) => baby(g),
  firebaby: (g) => baby(g),
  dogbaby: (g) => baby(g),
  catbaby: (g) => baby(g),
  pianobaby: (g) => baby(g),
};
const baby = (g: G) => {
  oval(g, 0, 0, 7.5, 7);
  done(g, "#ffd9b8", 1.8);
  oval(g, 0, 2.5, 2.6, 2.6);
  done(g, "#a8323c", 1);
  for (const s of [-3, 3]) (oval(g, s, -1.5, 1), done(g, C.ink, 0));
};
export interface Shown {
  p: Plan;
  /** Before and after the last hand, and how far the picture is between them. */
  a: State;
  b: State;
  u: number;
  events: Event[];
  /** Where the butler stands, -1 for in front of the house. */
  butler: number;
  hold: { kind: Plan["tools"][0]["kind"]; full: boolean } | null;
  mood: "calm" | "glad" | "worried" | "soot" | "wet" | "zap";
  /** Rooms where the tool in the hand could be used, and the one under it. */
  can: number[];
  over: number;
  time: number;
  signs: boolean;
}
export const house = (g: G, q: Shown, v: View, dpr: number) => {
  const { p, a, b, time } = q,
    W = v.W,
    u = q.u,
    e = u * u * (3 - 2 * u),
    pic = standing(p, u < 0.35 ? a : b, v, dpr),
    n = p.w * p.h,
    small = Math.min(1, W / 128),
    hx = W * PLACE.hole;
  g.drawImage(pic.c, pic.x, pic.y, pic.c.width / dpr, pic.c.height / dpr);
  g.save();
  g.translate(v.x, v.y);
  g.scale(v.k, v.k);
  const seen = q.events,
    is = (kind: Event["kind"], r: number) => seen.some((o) => o.kind === kind && o.room === r);
  for (let r = 0; r < n; r++) {
    const [c, f] = at(p, r);
    g.save();
    g.translate(c * W, f * H);
    g.save();
    g.beginPath();
    g.rect(c ? 2 : 0, 0, W - (c ? 2 : 0) - (c < p.w - 1 ? 2 : 0), H - (b.hole[r] ? 0 : 9));
    g.clip();
    const lost = b.lost && b.lost.room === r && u >= 1 ? b.lost.why : "",
      ground = H - 9;
    if (p.baby === r) {
      g.save();
      g.translate(W * 0.36, ground);
      g.scale(small, small);
      T.cot(g, !!lost, time);
      g.restore();
    }
    if (b.live[r] === "hot" && !b.fire[r]) {
      for (let i = 0; i < 4; i++) {
        const t = (time * 1.6 + i * 0.25) % 1,
          x = things(p, r, W).at(-1)![1] + Math.cos(i * 2.4) * t * 26;
        line(g, [x, ground - 46 - Math.sin(t * 3) * 16, x + 3, ground - 50 - Math.sin(t * 3) * 16], "#ffd23f", 3);
      }
    }
    /* the pipe */
    if (b.leak[r] || (a.leak[r] && u < 0.4)) {
      const x = things(p, r, W).length > 1 ? 7 : 9;
      for (let i = 0; i < 9; i++) {
        const t = (time * 1.5 + i / 9) % 1;
        oval(g, x + 4 + t * W * 0.26, 28 - Math.sin(t * 2.4) * 15 + t * t * 58, 2.8, 3.4);
        done(g, "#59b7ee", 1.2);
      }
      oval(g, x + 3, 29, 4);
      done(g, "#eafaff", 1.6);
    }
    /* water */
    const wa = depth(a.water[r], a.hole[r]),
      wb = lost === "flood" ? deep[4] : depth(b.water[r], b.hole[r]),
      w = mix(wa, wb, e);
    if (w > 0.5) {
      const top = ground - w,
        wave = (x: number) => top + Math.sin(x * 0.16 + time * 2.6) * Math.min(2, w * 0.2);
      g.beginPath();
      g.moveTo(0, ground);
      for (let x = 0; x <= W; x += 8) g.lineTo(x, wave(x));
      g.lineTo(W, wave(W));
      g.lineTo(W, ground);
      g.closePath();
      g.fillStyle = "rgba(63,150,222,.72)";
      g.fill();
      g.beginPath();
      for (let x = 0; x <= W; x += 8) g.lineTo(x, wave(x));
      g.strokeStyle = "#eafaff";
      g.lineWidth = 2.4;
      g.stroke();
      if (w > 34) {
        g.save();
        g.translate(W * 0.6 + Math.sin(time) * 6, wave(W * 0.6) - 2);
        g.rotate(Math.sin(time * 2) * 0.12);
        curve(g, "M-9 0C-10 -8 0 -7 1 -4C0 -12 11 -13 11 -6L16 -4L10 -2C10 4 -7 5 -9 0Z", 0, 0, "#ffc928", 2);
        oval(g, 7, -7, 1.2);
        done(g, C.ink, 0);
        g.restore();
      }
    }
    g.restore();
    if (b.drain[r] && (b.leak[r] || a.water[r] || is("fall", r - p.w))) {
      for (let i = 0; i < 3; i++)
        curve(g, `M${-8 + i * 2} 0Q0 4 ${8 - i * 2} 0`, hx, H - 14 + ((time * 9 + i * 3) % 7), null, 1.6, "#59b7ee");
    }
    g.restore();
  }
  /* everything that goes through a hole */
  for (const o of seen) {
    if (u >= 1 || o.to === undefined) continue;
    const [c, f] = at(p, o.room),
      x = c * W + hx;
    if (o.kind === "fall") {
      for (let i = 0; i < 12; i++) {
        const t = u * 1.7 - i * 0.055;
        if (t < 0 || t > 1) continue;
        oval(g, x + (spot(i, 1) - 0.5) * 16, (f + 1) * H - 10 + t * t * (H - 8), 3.4, 5);
        done(g, "#59b7ee", 1.4);
      }
    } else if (o.kind === "climb") {
      for (let i = 0; i < 7; i++) {
        const t = u * 1.5 - i * 0.06;
        if (t < 0 || t > 1) continue;
        g.save();
        g.globalAlpha = 0.85;
        oval(g, x + (spot(i, 2) - 0.5) * 20, f * H + 34 - t * (H - 20), 9 + t * 5);
        done(g, i % 2 ? "#837d92" : "#5a5568", 0);
        g.restore();
      }
    } else if (o.kind === "spread") {
      g.save();
      g.translate(x, f * H + 24);
      g.beginPath();
      g.rect(-20, -90, 40, 100);
      g.clip();
      T.fire(g, Math.sin(Math.min(1, u * 1.2) * Math.PI) * 4, time, 60);
      g.restore();
    }
  }
  /* what burns */
  for (let r = 0; r < n; r++) {
    const [c, f] = at(p, r),
      lost = b.lost && b.lost.room === r && u >= 1 && b.lost.why === "burnt",
      s = lost ? 5.2 : mix(a.fire[r], b.fire[r], e);
    if (s > 0.02) {
      g.save();
      g.beginPath();
      g.rect(c * W, f * H, W, H - 9);
      g.clip();
      if (s > 2) {
        g.fillStyle = `rgba(242,84,45,${Math.min(0.42, (s - 2) * 0.14)})`;
        g.fillRect(c * W, f * H, W, H - 9);
      }
      g.translate(c * W + W * PLACE.fire, f * H + H - 9);
      T.fire(g, s, time + r, W);
      g.restore();
    }
  }
  /* smoke is above everything that stands in the room */
  for (let r = 0; r < n; r++) {
    const [c, f] = at(p, r),
      s = mix(+a.smoke[r], +b.smoke[r], e) + (is("hiss", r) ? Math.sin(Math.min(1, u) * Math.PI) * 0.8 : 0);
    if (s <= 0.02) continue;
    g.save();
    g.beginPath();
    g.rect(c * W + (c ? 2 : 0), f * H, W - 3, H - 9);
    g.clip();
    g.translate(c * W, f * H);
    T.smoke(g, W, H, s, time + r);
    g.restore();
  }
  for (const o of seen)
    if (o.kind === "gone" && u < 1) {
      const [c, f] = at(p, o.room),
        out = b.window[o.room];
      for (let i = 0; i < 6; i++) {
        const t = u * 1.4 - i * 0.07;
        if (t < 0 || t > 1) continue;
        g.save();
        g.globalAlpha = 1 - t;
        oval(
          g,
          out ? c * W + W * 0.6 + Math.sin(i) * 9 : p.w * W * 0.2 + Math.sin(i * 2) * 7,
          out ? f * H + 30 - t * 12 : -ROOF - t * 40,
          (out ? 14 : 8) * (0.6 + t),
        );
        done(g, i % 2 ? "#837d92" : "#a49eb2", 0);
        g.restore();
      }
    }
  /* cat, dog and butler */
  const feet = (r: number, x: number): [number, number] => [(r % p.w) * W + W * x, Math.floor(r / p.w) * H + H - 9];
  if (p.cat >= 0) {
    const from = a.cat,
      to = b.cat;
    if (from !== to) {
      const [x, y] = feet(from, PLACE.pet),
        [X, Y] = to < 0 ? [x + 20, -34] : feet(to, 0.55);
      g.save();
      g.translate(mix(x, X, e), mix(y, Y, e) - Math.sin(e * Math.PI) * 14);
      g.scale(small, small);
      if (!(to < 0 && u >= 1)) T.cat(g, "jump", time);
      g.restore();
      if (to < 0 && u >= 1) (g.save(), g.translate(X, Y), T.cat(g, "sit", time), g.restore());
    } else {
      const sleeps = to === p.cat,
        [x, y] = to < 0 ? [(p.cat % p.w) * W + W * PLACE.pet + 20, -34] : feet(to, sleeps ? PLACE.pet : 0.55);
      g.save();
      g.translate(x, y);
      g.scale(small, small);
      T.cat(g, sleeps ? "sleep" : "sit", time);
      g.restore();
    }
  }
  if (p.dog >= 0) {
    const run = a.dog !== b.dog && u < 1,
      [x, y] = feet(a.dog, a.awake ? 0.5 : PLACE.pet),
      [X, Y] = feet(b.dog, b.awake ? 0.5 : PLACE.pet);
    g.save();
    g.translate(mix(x, X, e), mix(y, Y, e));
    g.scale((X > x && run ? -1 : 1) * small, small);
    T.dog(g, run ? "run" : b.awake || trapped(p, b) ? "sit" : "sleep", time);
    g.restore();
    if (b.bone >= 0 && !run) {
      g.save();
      g.translate(X - 26 * small, Y - 6);
      g.scale(0.22, 0.22);
      T.tool(g, "bone");
      g.restore();
    }
  }
  if (b.piano >= 0) {
    const fell = seen.find((o) => o.kind === "piano"),
      falls = fell && u < 1,
      X = (r: number) => (r % p.w) * W + Math.min(hx - 6, W - 42 * small),
      Y = (r: number) => Math.floor(r / p.w) * H + H - 9,
      t = falls ? Math.min(1, u / 0.6) : 1,
      hangs = !falls && b.hole[b.piano] && u >= 1;
    g.save();
    g.translate(X(b.piano), falls ? mix(Y(a.piano), Y(b.piano), t * t) : Y(b.piano) + (hangs ? 7 : 0));
    if (falls && t < 1) g.rotate(Math.sin(t * Math.PI) * 0.2);
    if (hangs) g.rotate(0.1 + Math.sin(time * 3) * 0.02);
    g.scale(small, small);
    T.grand(g, time, falls && t === 1 ? 1 - u : 0);
    g.restore();
    if (falls && t === 1) {
      const k = (u - 0.6) / 0.4;
      for (let i = 0; i < 6; i++) {
        const x = X(b.piano) + (i - 2.5) * 17 * (0.6 + k);
        g.save();
        g.globalAlpha = 1 - k * 0.8;
        T.note(g, x, Y(b.piano) - 34 - k * (26 + 22 * spot(i, 4)), 0.9, ["#ffd23f", "#f28aa0", "#59b7ee"][i % 3]);
        g.globalAlpha = 0.7 * (1 - k);
        oval(g, X(b.piano) + (i - 2.5) * 20 * (0.7 + k), Y(b.piano) - 4, 9 + k * 6, 6);
        done(g, "#e6ddcf", 0);
        g.restore();
      }
    }
  }
  /* the snow comes in as water */
  for (const o of seen)
    if (o.kind === "melt" && u < 1)
      for (let i = 0; i < 16; i++) {
        const t = u * 1.6 - i * 0.04;
        if (t < 0 || t > 1) continue;
        oval(g, o.room * W + W * (0.15 + 0.7 * spot(i, 8)), t * t * (H - 14), 3.2, 4.6);
        done(g, i % 3 ? "#59b7ee" : "#fff", 1.3);
      }
  for (const o of p.neighbour) {
    const [c, f] = at(p, o.room),
      left = c === 0,
      wait = o.at - b.t;
    if (wait < 0 || (wait === 0 && u >= 1)) continue;
    const x = left ? -15 : p.w * W + 15,
      throws = wait === 0 ? Math.min(1, u * 2) : 0;
    g.save();
    g.translate(x, f * H + 38);
    if (!left) g.scale(-1, 1);
    T.neighbour(g, throws, time);
    g.restore();
    if (throws)
      for (let i = 0; i < 10; i++) {
        const t = u * 1.6 - 0.2 - i * 0.04;
        if (t < 0 || t > 1) continue;
        oval(g, x + (left ? 1 : -1) * (12 + t * W * 0.55), f * H + 34 - Math.sin(t * 2.6) * 18 + t * t * 50, 3.4);
        done(g, "#59b7ee", 1.4);
      }
    else if (q.signs) bubble(g, left ? 3 : p.w * W - 3, f * H + 12, wait, "#2f6fc0", time, (e) => drop(e));
  }
  {
    const r = q.butler,
      [x, y] = r < 0 ? [p.w * W * 0.5, p.h * H + 4] : feet(r, PLACE.butler);
    g.save();
    g.translate(x, y);
    g.scale(small * (r < 0 ? 0.9 : 1), small * (r < 0 ? 0.9 : 1));
    if (r >= 0) T.butler(g, q.mood, time, q.mood === "calm" ? q.hold : null);
    g.restore();
  }
  if (b.lost?.why === "zap" && u >= 1) {
    const [c, f] = at(p, b.lost.room);
    for (let i = 0; i < 4; i++)
      bolt(
        g,
        c * W + W * (0.2 + i * 0.2),
        f * H + 40 + Math.sin(time * 17 + i * 2) * 14,
        2 + Math.sin(time * 30 + i) * 0.4,
      );
  }
  /* what is coming */
  if (q.signs && u >= 1 && !b.lost) {
    const next = future(p, b),
      doom = next.lost;
    for (let r = 0; r < n; r++) {
      const [c, f] = at(p, r),
        x = c * W + hx;
      if (b.piano === r && b.hole[r]) arrow(g, x - 22, (f + 1) * H + 2, false, C.gold, time);
      if (b.snow[r] && (b.smoke[r] || b.fire[r])) arrow(g, c * W + W * 0.2, 7, false, "#fff", time);
      if (b.water[r] && b.hole[r]) arrow(g, x, (f + 1) * H + 2, false, "#59b7ee", time);
      if (b.smoke[r] && f && b.hole[r - p.w]) arrow(g, x, f * H + 6, true, "#d8d3e4", time);
      if (b.fire[r] === 3 && f && b.hole[r - p.w]) arrow(g, x, f * H + 6, true, "#ff9326", time);
      if (b.fire[r]) bubble(g, c * W + W * PLACE.fire, f * H + H - 23, 5 - b.fire[r], C.red, time);
    }
    if (doom && doom.why !== "burnt") {
      const [c, f] = at(p, doom.room);
      bubble(g, c * W + W * 0.34, f * H + 16, next.all.length, C.red, time, SIGN[doom.why]);
    }
  }
  /* where the tool can go */
  for (const r of q.can) {
    const [c, f] = at(p, r),
      on = r === q.over;
    box(g, c * W + 3, f * H + 2, W - 6, H - 12, 7);
    if (on) {
      g.fillStyle = "rgba(255,255,255,.28)";
      g.fill();
    }
    g.strokeStyle = C.ink;
    g.lineWidth = on ? 9 : 7;
    g.stroke();
    g.strokeStyle = on ? "#fff" : C.gold;
    g.lineWidth = on ? 5.5 : 3.6;
    g.setLineDash(on ? [] : [9, 7]);
    g.lineDashOffset = -time * 14;
    g.stroke();
    g.setLineDash([]);
  }
  g.restore();
};
/** The garden around it. */
export const garden = (g: G, w: number, h: number, ground: number, time: number, winter = false) => {
  g.fillStyle = winter ? "#b9d3e6" : "#9ad8f0";
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 4; i++) {
    const x = ((spot(i, 1) * (w + 160) + time * 4) % (w + 160)) - 80,
      y = 62 + spot(i, 2) * h * 0.24;
    for (const [a, b, r] of [
      [-18, 4, 13],
      [0, -4, 18],
      [19, 4, 12],
    ])
      (oval(g, x + a, y + b, r), done(g, "#fff", 0));
  }
  g.fillStyle = winter ? "#e3eef6" : "#6cc05c";
  g.fillRect(0, ground, w, h - ground);
  g.fillStyle = winter ? "#fff" : "#7fd06e";
  for (let i = 0; i < w / 34 + 1; i++) (oval(g, i * 34, ground + 1, 21, 7), g.fill());
  if (winter) {
    for (let i = 0; i < w / 12; i++) {
      const t = (time * (0.05 + 0.04 * spot(i, 12)) + spot(i, 11)) % 1;
      oval(g, spot(i, 10) * w + Math.sin(time * 0.7 + i) * 9, t * h, 1.6 + 1.6 * spot(i, 13));
      done(g, "#fff", 0);
    }
    return;
  }
  for (let i = 0; i < w / 30; i++) {
    const x = spot(i, 6) * w,
      y = ground + 14 + spot(i, 7) * Math.max(10, h - ground - 24);
    line(g, [x, y, x, y - 5], "#3f8a45", 2);
    oval(g, x, y - 7, 2.6);
    done(g, ["#fff", "#ffd23f", "#f28aa0"][i % 3], 0);
  }
};
