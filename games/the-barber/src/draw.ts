// The people in the mirror, and their hair, lock by lock.
import { C, box, curve, done, line, oval, poly, spot, type G } from "./brush.ts";
import { AT, F, MID, TOP, eyeShut, of, point, seen, type Head, type Lock, type Zone } from "./rules.ts";

export interface Look {
  /** 0 to 4 */
  skin: number;
  hair: string;
  coat: string;
  glasses?: boolean;
  old?: boolean;
  lashes?: boolean;
  freckles?: boolean;
  moustache?: boolean;
  /** Earrings that hang below the ears. */
  rings?: boolean;
  /** A golden star in the left ear. */
  stud?: boolean;
  /** No eyebrow on the left. */
  bare?: boolean;
  tie?: string;
  chain?: boolean;
  parrot?: boolean;
  hat?: string;
}
export type Mood = "calm" | "glad" | "shock" | "oops";
export const SKIN = ["#ffdcc4", "#f3c39c", "#d09a6c", "#94603e", "#66402c"];
export const blend = (a: string, b: string, t: number) =>
  `#${[1, 3, 5]
    .map((i) =>
      Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;

/* ---------- hair ---------- */
export interface Shown {
  /** 0 dry to 1 wet, and past both ends while curls jump. */
  wet: number;
  blow?: number;
  time?: number;
  /** Under a hat hair lies close to the head. */
  hat?: boolean;
}
/** How much of a lock one sees while it gets wet or dries. */
export const hang = (h: Head, l: Lock, wet: number) =>
  seen(h.kind, l.long, false) + (l.long - seen(h.kind, l.long, false)) * wet;
type Pt = [number, number];
/** The middle line of a lock on the picture. */
export const trail = (h: Head, l: Lock, o: Shown, from = 0, to = hang(h, l, o.wet)): Pt[] => {
  const n = Math.max(2, Math.ceil((to - from) * 2.2)),
    all: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const s = from + ((to - from) * i) / n,
      [x, y] = point(l, s, h.way[l.zone], o.blow),
      flutter = o.blow ? Math.sin((o.time ?? 0) * 7 + l.x * 0.05 - s * 0.9) * s * 1.6 : 0;
    const side = l.zone === "left" || l.zone === "right" ? Math.sign(l.x) : 0,
      close = o.hat && side ? side * (62 + (Math.abs(x) - 55) * Math.max(0, Math.min(1, (s - 1.4) / 2.6))) : x;
    all.push([MID + close, y + flutter]);
  }
  return all;
};
/** The way from the parting down to where a lock begins to hang, so that hair falls from the top of the head. */
const lead = (l: Lock): Pt[] => {
  if (l.zone === "beard") return [];
  if (l.zone === "fringe") return [0.55, 0.8].map((u) => [MID + l.x * (0.7 + 0.3 * u), 58 + 42 * u]);
  const s = Math.sign(l.x),
    out = Math.abs(l.x),
    /* the outer ones begin higher up and bow out more */
    y0 = 86 - (out - 55),
    x0 = 56 - (out - 55) * 0.72;
  return [0, 0.14, 0.28, 0.42, 0.56, 0.7, 0.84].map((u) => {
    const a = (u * Math.PI) / 2;
    return [MID + s * (x0 + (out - x0) * Math.sin(a)), y0 + (TOP - y0) * (1 - Math.cos(a)) * 0.96];
  });
};
/** A straight lock as a shape: blunt where it was cut, thin where nobody ever did. */
const ribbon = (p: Path2D, t: Pt[], w: number, blunt: boolean, more = 0, lean = 0) => {
  const L: Pt[] = [],
    R: Pt[] = [],
    n = t.length - 1;
  t.forEach(([x, y], i) => {
    const [ax, ay] = t[Math.max(0, i - 1)],
      [bx, by] = t[Math.min(n, i + 1)],
      d = Math.hypot(bx - ax, by - ay) || 1,
      left = (n - i) / Math.min(n, 4),
      half = (blunt ? w : w * Math.min(1, 0.3 + left * 0.75)) / 2 + more,
      nx = (-(by - ay) / d) * half,
      ny = ((bx - ax) / d) * half,
      e = i === n ? more : 0,
      /* the end follows the line of the scissors */
      f = i === n && blunt ? lean : 0;
    L.push([x + nx + ((bx - ax) / d) * e, y + ny + ((by - ay) / d) * e + nx * f]);
    R.push([x - nx + ((bx - ax) / d) * e, y - ny + ((by - ay) / d) * e - nx * f]);
  });
  [...L, ...R.reverse()].forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
  p.closePath();
};
const WIDE: Record<Zone, number> = { fringe: 13.5, left: 11, right: 11, beard: 13.5 };
/** Curls as round bits along the lock. */
const curlsOf = (h: Head, l: Lock, o: Shown, from = 0): [number, number, number][] => {
  const end = hang(h, l, o.wet),
    w = Math.max(0, Math.min(1, o.wet)),
    step = 0.4 + w * 0.05,
    all: [number, number, number][] = [];
  for (let s = from; s < end + 0.01; s += step) {
    const [x, y] = point(l, Math.min(s, end), h.way[l.zone], o.blow),
      k = s / step + l.x;
    all.push([
      MID + x + Math.sin(k * 2.1) * (5 - 2 * w),
      y + (o.blow ? Math.sin((o.time ?? 0) * 7 - s) * s : 0),
      (8.6 - 3 * w) * (0.86 + 0.2 * spot(Math.round(k), 3)),
    ]);
  }
  return all;
};
const disc = (p: Path2D, x: number, y: number, r: number) => {
  p.moveTo(x + r, y);
  p.arc(x, y, r, 0, 7);
};
const CAP = "M113 128C100 8 260 8 247 128C243 106 226 91 180 91C134 91 117 106 113 128Z";
/** A group of locks with one edge around all of them. */
const strands = (g: G, h: Head, locks: Lock[], tint: string, o: Shown, cap: boolean) => {
  const w = Math.max(0, Math.min(1, o.wet)),
    c = blend(tint, "#120a1c", 0.24 * w),
    edge = new Path2D(),
    shades = [0, 1, 2].map(() => new Path2D()),
    top = new Path2D(CAP);
  if (h.kind === "curly") {
    const bump: [number, number, number][] = [];
    if (cap)
      for (let a = -0.18; a <= Math.PI + 0.19; a += 0.21)
        bump.push([
          MID - Math.cos(a) * 65,
          108 - Math.sin(a) * 66,
          (13 - 3 * w) * (0.85 + 0.3 * spot(Math.round(a * 9), 5)),
        ]);
    if (cap) for (let x = -52; x <= 52; x += 13) bump.push([MID + x, 96 - 6 * Math.cos(x / 34), 9 - 2 * w]);
    if (cap) for (const l of locks) if (l.zone !== "fringe") for (const [x, y] of lead(l)) bump.push([x, y, 9 - 2 * w]);
    const all = [...locks.flatMap((l) => curlsOf(h, l, o)), ...bump];
    for (const [x, y, r] of all) disc(edge, x, y, r + 2.6);
    all.forEach(([x, y, r], i) => disc(shades[i % 3], x, y, r));
    g.fillStyle = C.ink;
    g.fill(edge);
    if (cap) {
      g.fillStyle = c;
      g.fill(top);
    }
    shades.forEach((p, i) => {
      g.fillStyle = blend(c, i === 1 ? "#ffffff" : "#120a1c", i ? 0.09 : 0);
      g.fill(p);
    });
    g.beginPath();
    for (const [i, [x, y, r]] of all.entries())
      if (i % 2) {
        g.moveTo(x + r * 0.62 * Math.cos(3.6), y + r * 0.62 * Math.sin(3.6));
        g.arc(x, y, r * 0.62, 3.6, 5.6);
      }
    g.strokeStyle = blend(c, "#ffffff", 0.3);
    g.lineWidth = 1.5;
    g.lineCap = "round";
    g.stroke();
    return;
  }
  const ts = locks.map((l) => (cap ? [...lead(l), ...trail(h, l, o)] : trail(h, l, o)));
  locks.forEach((l, i) => {
    const wide = WIDE[l.zone] * (1 - 0.2 * w);
    ribbon(edge, ts[i], wide, l.cut, 2.6, l.lean);
    ribbon(shades[Math.abs(Math.round(l.x)) % 3], ts[i], wide, l.cut, 0, l.lean);
  });
  g.fillStyle = C.ink;
  g.fill(edge);
  if (cap) {
    g.strokeStyle = C.ink;
    g.lineWidth = 5.2;
    g.lineJoin = "round";
    g.stroke(top);
    g.fillStyle = c;
    g.fill(top);
  }
  shades.forEach((p, i) => {
    g.fillStyle = blend(c, i === 1 ? "#ffffff" : "#120a1c", i ? 0.08 : 0);
    g.fill(p);
  });
  /* thin lines, so that one sees that it is hair */
  g.beginPath();
  for (const t of ts) {
    const m = t.length;
    t.forEach(([x, y], i) => i < m - 0.5 && (i ? g.lineTo(x + 2.4, y) : g.moveTo(x + 2.4, y)));
  }
  g.strokeStyle = blend(c, "#120a1c", 0.32);
  g.lineWidth = 1.1;
  g.stroke();
  if (cap) {
    g.save();
    g.clip(top);
    g.beginPath();
    for (let i = -5; i <= 5; i++) {
      g.moveTo(MID + i * 3, 34);
      g.quadraticCurveTo(MID + i * 11, 52, MID + i * 12.4, 108);
    }
    g.strokeStyle = blend(c, "#120a1c", 0.26);
    g.lineWidth = 1.3;
    g.stroke();
    g.beginPath();
    g.ellipse(MID, 92, 52, 36, 0, 3.7, 5.7);
    g.strokeStyle = blend(c, "#ffffff", 0.34 + 0.2 * w);
    g.lineWidth = 5;
    g.lineCap = "round";
    g.stroke();
    g.restore();
  }
};

/* ---------- the rest of a person ---------- */
export interface Person {
  look: Look;
  h: Head;
  wet: number;
  mood: Mood;
  time: number;
  /** Where the eyes look, -1 to 1. */
  eye?: Pt;
  blow?: number;
  cape?: boolean;
  hat?: boolean;
  /** A statue. */
  stone?: boolean;
  blink?: boolean;
}
const STONE = "#c9ccd2";
const parrot = (g: G, time: number) => {
  const b = Math.sin(time * 2.2) * 1.5;
  curve(g, "M14 30C22 44 20 62 14 74L4 40Z", 283, 268, "#2f8f4e");
  curve(g, "M-14 6C-18 -22 20 -24 18 4C18 26 12 40 2 40C-10 40 -12 24 -14 6Z", 283, 268 + b, "#46b867");
  curve(g, "M4 4C16 2 20 18 10 32C2 26 0 12 4 4Z", 283, 268 + b, "#2f8f4e", 2);
  curve(g, "M-13 -8C-24 -8 -24 4 -17 8C-15 4 -12 2 -10 1Z", 283, 268 + b, "#f0a93a", 2);
  oval(g, 278, 260 + b, 4.6);
  done(g, "#fff", 1.6);
  oval(g, 277, 260 + b, 1.9);
  done(g, C.ink, 0);
};
const hatOn = (g: G, c: string) => {
  curve(g, "M112 134C104 6 256 6 248 134Z", 0, 0, c, 3);
  curve(
    g,
    "M106 134Q180 118 254 134Q258 148 250 150Q180 134 110 150Q102 148 106 134Z",
    0,
    0,
    blend(c, "#120a1c", 0.16),
    3,
  );
  oval(g, 180, 32, 12);
  done(g, blend(c, "#ffffff", 0.35), 3);
  line(
    g,
    [
      118, 104, 128, 96, 138, 104, 148, 96, 158, 103, 168, 96, 180, 103, 192, 96, 202, 103, 212, 96, 222, 104, 232, 96,
      242, 104,
    ],
    "#fff",
    4,
  );
};
/** Everything of a person, from the chest up. */
export const person = (g: G, p: Person) => {
  const { look, h } = p,
    skin = p.stone ? STONE : SKIN[look.skin],
    dark = blend(skin, "#5a1f2c", p.stone ? 0.1 : 0.26),
    hair = p.stone ? "#aeb2bb" : look.hair,
    coat = p.stone ? STONE : look.coat,
    o: Shown = { wet: p.wet, blow: p.blow, time: p.time, hat: p.hat },
    sides = [...of(h, "left"), ...of(h, "right")],
    behind = sides.filter((l) => h.way[l.zone] === "back"),
    front = sides.filter((l) => h.way[l.zone] !== "back");
  /* the hair on the back of the head: as long as the sides, only seen beside the neck */
  const nape = [...sides.map((l) => ({ ...l, x: l.x * 0.62 })), ...sides.map((l) => ({ ...l, x: l.x * 0.36 }))].filter(
    () => !p.blow,
  );
  if (nape.length)
    strands(g, { ...h, way: { ...h.way, left: "down", right: "down" } }, nape, blend(hair, "#120a1c", 0.3), o, false);
  /* neck and shoulders */
  curve(g, "M158 236V292C158 306 202 306 202 292V236Z", 0, 0, blend(skin, dark, 0.45), 3);
  if (p.cape) {
    curve(
      g,
      "M150 296C120 312 74 312 62 348L52 384H308L298 348C286 312 240 312 210 296C202 312 158 312 150 296Z",
      0,
      0,
      "#f4f7fb",
      3,
    );
    g.save();
    g.clip(
      new Path2D("M150 296C120 312 74 312 62 348L52 384H308L298 348C286 312 240 312 210 296C202 312 158 312 150 296Z"),
    );
    for (let x = 40; x < 330; x += 26)
      line(g, [180 + (x - 180) * 0.34, 296, 180 + (x - 180) * 1.12, 390], "#7fc3d6", 6);
    g.restore();
    curve(
      g,
      "M150 296C120 312 74 312 62 348L52 384M308 384L298 348C286 312 240 312 210 296C202 312 158 312 150 296",
      0,
      0,
      null,
      3,
    );
  } else {
    curve(
      g,
      "M150 294C118 310 74 312 58 350L44 446H316L302 350C286 312 242 310 210 294C202 312 158 312 150 294Z",
      0,
      0,
      coat,
      3,
    );
    curve(
      g,
      "M150 294L142 304L172 330L180 312L188 330L218 304L210 294C202 312 158 312 150 294Z",
      0,
      0,
      blend(coat, "#ffffff", 0.42),
      2.6,
    );
    line(g, [180, 332, 180, 446], blend(coat, "#120a1c", 0.3), 2.4);
  }
  if (behind.length) strands(g, h, behind, blend(hair, "#120a1c", 0.12), o, false);
  /* ears and head */
  for (const s of [-1, 1]) {
    oval(g, MID + s * 62, 186, 11, 19, s * 0.12);
    done(g, skin, 3);
    g.beginPath();
    g.arc(MID + s * 63, 184, 6, s > 0 ? -1.7 : 1.4, s > 0 ? 1.7 : 4.8);
    g.strokeStyle = dark;
    g.lineWidth = 2;
    g.stroke();
    if (look.stud && s < 0) {
      const p: number[] = [];
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5 - Math.PI / 2,
          r = i % 2 ? 4 : 9;
        p.push(MID - 65 + Math.cos(a) * r, 205 + Math.sin(a) * r);
      }
      poly(g, p);
      done(g, "#ffd23d", 2.2);
    }
    if (look.rings) {
      line(g, [MID + s * 65, 206, MID + s * 65, 213], C.ink, 2);
      oval(g, MID + s * 65, 221, 7.5);
      done(g, "#ffd23d", 2.6);
      oval(g, MID + s * 65 - 2, 219, 2.2);
      done(g, "#fff6c8", 0);
    }
  }
  curve(g, "M119 118C112 16 248 16 241 118L240 172C239 222 212 250 180 250C148 250 121 222 120 172Z", 0, 0, skin, 3);
  if (p.stone)
    curve(
      g,
      "M212 60C236 90 234 200 206 238C232 226 239 200 240 172L241 118C240 90 230 66 212 60Z",
      0,
      0,
      "rgba(70,74,90,.22)",
      0,
    );
  /* face */
  const glad = p.mood === "glad",
    [ex, ey] = p.eye ?? [0, 0];
  if (!p.stone) {
    g.globalAlpha = 0.5;
    for (const s of [-1, 1]) {
      oval(g, MID + s * 38, 206, 10, 6.5);
      done(g, look.skin > 2 ? "#c8604a" : "#ff9d8a", 0);
    }
    g.globalAlpha = 1;
  }
  if (look.freckles && !p.stone)
    for (const [x, y] of [
      [-40, 197],
      [-32, 201],
      [-44, 205],
      [40, 197],
      [32, 201],
      [44, 205],
    ]) {
      oval(g, MID + x, y, 1.5);
      done(g, dark, 0);
    }
  const shut = [eyeShut(h, -1), eyeShut(h, 1)];
  const eye = (s: number, ghost: boolean) => {
    const x = MID + s * 25,
      y = TOP + AT.eyes * F;
    if ((glad && !ghost && !shut[s < 0 ? 0 : 1]) || p.blink) {
      g.beginPath();
      if (glad) g.arc(x, y + 5, 9, 3.5, 5.92);
      else g.arc(x, y - 3, 9, 0.5, 2.64);
      g.strokeStyle = C.ink;
      g.lineWidth = 3.4;
      g.lineCap = "round";
      g.stroke();
      return;
    }
    const big = p.mood === "shock" ? 1.2 : 1;
    oval(g, x, y, 9.5 * big, 10.5 * big);
    done(g, p.stone ? "#dfe2e8" : "#fff", 2.6);
    if (!p.stone) {
      oval(g, x + ex * 4, y + ey * 4, 5);
      done(g, C.ink, 0);
      oval(g, x + ex * 4 - 1.6, y + ey * 4 - 2, 1.7);
      done(g, "#fff", 0);
    }
    if (look.lashes) line(g, [x + s * 8, y - 6, x + s * 14, y - 10], C.ink, 2.6);
  };
  for (const s of [-1, 1]) {
    eye(s, false);
    if (look.bare && s < 0) continue;
    const up = p.mood === "shock" ? -6 : p.mood === "oops" ? 3 : 0;
    g.beginPath();
    g.moveTo(MID + s * 14, 153 + up + (p.mood === "oops" ? -5 : 0));
    g.quadraticCurveTo(MID + s * 26, 146 + up, MID + s * 38, 153 + up);
    g.strokeStyle = blend(hair, "#120a1c", 0.35);
    g.lineWidth = 5;
    g.lineCap = "round";
    g.stroke();
  }
  if (look.old && !p.stone) {
    for (const s of [-1, 1]) line(g, [MID + s * 36, 214, MID + s * 33, 224], dark, 2);
    line(g, [166, 132, 180, 130, 194, 132], dark, 2);
  }
  curve(g, "M174 206Q180 211 187 206Q190 199 183 194", 0, 0, null, 2.6, dark);
  /* mouth */
  if (glad) curve(g, "M160 220Q180 226 200 220Q198 242 180 242Q162 242 160 220Z", 0, 0, "#7d1f33", 3);
  else if (p.mood === "shock") {
    oval(g, 180, 229, 8, 10);
    done(g, "#7d1f33", 3);
  } else if (p.mood === "oops") curve(g, "M166 232Q180 222 194 232", 0, 0, null, 3.4);
  else curve(g, "M166 225Q180 235 194 225", 0, 0, null, 3.4);
  if (glad) curve(g, "M166 224.5Q180 228 194 224.5L192 229Q180 232 168 229Z", 0, 0, "#fff", 0);
  if (look.glasses)
    for (const s of [-1, 1]) {
      oval(g, MID + s * 25, 176, 17, 16);
      g.strokeStyle = C.ink;
      g.lineWidth = 3;
      g.stroke();
      g.fillStyle = "rgba(255,255,255,.2)";
      g.fill();
      if (s > 0) line(g, [173, 173, 187, 173], C.ink, 3);
      line(g, [MID + s * 42, 173, MID + s * 58, 169], C.ink, 3);
    }
  /* what they wear at the neck */
  if (look.tie && !p.stone) {
    curve(g, "M180 300L156 289Q152 300 156 311Z", 0, 0, look.tie, 2.6);
    curve(g, "M180 300L204 289Q208 300 204 311Z", 0, 0, look.tie, 2.6);
    box(g, 173, 293, 14, 14, 4);
    done(g, blend(look.tie, "#ffffff", 0.25), 2.6);
  }
  if (look.chain) {
    const c = p.stone ? "#b4b8c1" : "#ffc928";
    if (!p.cape) {
      for (let i = -5; i <= 5; i++) {
        oval(g, MID + i * 13, 372 - i * i * 2.3, 6);
        done(g, c, 2.2);
      }
      oval(g, MID, 390, 13);
      done(g, c, 2.6);
    }
  }
  /* beard, from ear to ear */
  const beard = of(h, "beard");
  if (beard.length) {
    const c = blend(hair, "#120a1c", 0.24 * Math.max(0, Math.min(1, p.wet)));
    strands(g, h, beard, hair, o, false);
    curve(
      g,
      "M121 176C126 214 142 222 160 217Q180 208 200 217C218 222 234 214 239 176C246 236 214 262 180 262C146 262 114 236 121 176Z",
      0,
      0,
      c,
      3,
    );
    curve(g, "M142 238Q160 252 180 252Q200 252 218 238", 0, 0, c, 9, c);
    if (glad) curve(g, "M166 225Q180 229 194 225Q192 239 180 239Q168 239 166 225Z", 0, 0, "#7d1f33", 2.6);
    else if (p.mood === "shock") {
      oval(g, 180, 231, 6, 7);
      done(g, "#7d1f33", 2.6);
    } else curve(g, p.mood === "oops" ? "M170 233Q180 226 190 233" : "M169 228Q180 236 191 228", 0, 0, null, 3);
  }
  if (beard.length || look.moustache)
    curve(
      g,
      "M180 211C170 206 152 210 144 222C156 226 172 224 180 217C188 224 204 226 216 222C208 210 190 206 180 211Z",
      0,
      0,
      hair,
      2.6,
    );
  /* the hair in front */
  const fringe = h.way.fringe === "back" ? [] : of(h, "fringe");
  if (p.hat) {
    strands(g, h, [...front, ...fringe], hair, o, false);
    hatOn(g, look.hat ?? "#e8b23c");
  } else strands(g, h, [...front, ...fringe], hair, o, true);
  /* eyes behind hair still look out a little, so that one can see where they are */
  g.save();
  g.globalAlpha = 0.34;
  if (shut[0]) eye(-1, true);
  if (shut[1]) eye(1, true);
  g.restore();
  if (look.parrot) parrot(g, p.time);
  /* drops */
  if (p.wet > 0.5 && !p.stone && !p.blow) {
    const all = [...front, ...fringe, ...beard];
    for (let i = 0; i < all.length; i += 3) {
      const t = trail(h, all[i], o),
        [x, y] = t[t.length - 1],
        u = (p.time * 0.8 + spot(i, 9)) % 1;
      g.globalAlpha = 1 - u;
      curve(g, "M0 -4C3 0 3 4 0 4C-3 4 -3 0 0 -4Z", x, y + 4 + u * u * 60, "#8fd4f2", 1.4);
    }
    g.globalAlpha = 1;
  }
};
/** What falls: the piece of a lock below the cut. */
export interface Fall {
  t: Pt[];
  tint: string;
  curly: boolean;
  w: number;
  at: number;
  vx: number;
  spin: number;
  y: number;
}
export const fallOf = (h: Head, l: Lock, at: number, wet: number, tint: string): Fall => {
  const t = trail(h, l, { wet }, at, Math.max(at + 0.1, hang(h, l, wet)));
  return {
    t,
    tint,
    curly: h.kind === "curly",
    w: WIDE[l.zone] * 0.9,
    at: 0,
    vx: (spot(l.x, 1) - 0.5) * 60,
    spin: (spot(l.x, 2) - 0.5) * 3,
    y: 0,
  };
};
export const falling = (g: G, f: Fall) => {
  const [x, y] = f.t[Math.floor(f.t.length / 2)],
    u = f.at;
  g.save();
  g.globalAlpha = Math.max(0, Math.min(1, (1.5 - u) * 2));
  g.translate(x + f.vx * u, y + 420 * u * u);
  g.rotate(f.spin * u);
  g.translate(-x, -y);
  const p = new Path2D(),
    e = new Path2D();
  if (f.curly)
    f.t.forEach(([a, b], i) => {
      disc(e, a + Math.sin(i * 2) * 4, b, 8);
      disc(p, a + Math.sin(i * 2) * 4, b, 5.8);
    });
  else {
    ribbon(e, f.t, f.w, false, 2.2);
    ribbon(p, f.t, f.w, false);
  }
  g.fillStyle = C.ink;
  g.fill(e);
  g.fillStyle = f.tint;
  g.fill(p);
  g.restore();
};
