// Somebody who thinks a second and a half ahead: tries directions in a copy of the sea, and hides when somebody hunts. Every new sea has
// a way through it, as somebody would tell it to a friend: ["eat", size, from row, to row, from column, to column], ["fill", size, points,
// from row, to row], ["go", x, y], ["wait", x, y, until], ["ride", x, y, x of the stop, y of the stop], ["pearl"]. Then lunch.
import * as S from "./src/sea.ts";
const copy = (s) => ({
    ...s,
    ink: s.ink.map((c) => ({ ...c })),
    pearl: s.pearl && { ...s.pearl },
    fish: s.fish.map((f) => ({ ...f })),
  }),
  nearby = (s, g) => ({
    ...s,
    fish: s.fish.filter(
      (f) =>
        f === g ||
        (f.mood !== "gone" &&
          (f.kind === "turtle" || f.kind === "hunter"
            ? Math.hypot(f.x - s.x, f.y - s.y) < 13
            : Math.hypot(f.x - s.x, f.y - s.y) < (f.kind === "shark" ? 9 : 6))),
    ),
  }),
  sum = (c) => c.food + S.NEED.slice(1, c.size).reduce((a, b) => a + b, 0);
const DIRS = [
  [0, 0],
  ...Array.from({ length: 12 }, (_, i) => [Math.cos((i * Math.PI) / 6), Math.sin((i * Math.PI) / 6)]),
  ...Array.from({ length: 6 }, (_, i) => [0.5 * Math.cos((i * Math.PI) / 3), 0.5 * Math.sin((i * Math.PI) / 3)]),
];
const far = (s, x, y) => {
  const d = S.flow(s, x, y, S.R[s.size]),
    i = Math.round(s.x * 2),
    j = Math.round(s.y * 2);
  let q = 1e9;
  for (let b = -1; b < 2; b++)
    for (let a = -1; a < 2; a++) {
      const u = i + a,
        v = j + b;
      if (u < 0 || v < 0 || u > s.w * 2 || v > s.h * 2) continue;
      const k = d[v * (s.w * 2 + 1) + u];
      if (k >= 0) q = Math.min(q, k / 2);
    }
  return q;
};
/** The nearest place the ones who hunt can't look into, and that is nearer to you than to them. */
const cover = (s) => {
  const hs = s.fish.filter((h) => S.danger(s, h) && (h.kind === "hunter" || h.kind === "shark") && h.mood === "hunt");
  if (!hs.length || s.hidden) return null;
  const W = s.w * 2 + 1,
    d = S.flow(s, s.x, s.y, S.R[s.size]);
  let best = 1e9,
    g = null;
  for (let j = Math.max(1, Math.round(s.y * 2) - 14); j <= Math.min(s.h * 2 - 1, Math.round(s.y * 2) + 14); j++)
    for (let i = 1; i < W - 1; i++) {
      const n = d[j * W + i];
      if (n < 0 || n > 18) continue;
      const x = i / 2,
        y = j / 2,
        k =
          (s.size <= 3 && S.cell(s, x, y) === "k") ||
          s.ink.some((c) => c.t > 1 && Math.hypot(c.x - x, c.y - y) < S.cloud(c.t) * 0.7);
      let c = n / 2;
      for (const h of hs) {
        if (!k && S.sees(s, h.x, h.y, x, y)) c += 30;
        const q = Math.hypot(h.x - x, h.y - y);
        if (q < n / 2 + 0.5) c += 8;
        c -= Math.min(q, 6) * 0.25;
      }
      if (c < best) ((best = c), (g = { x, y, hide: true }));
    }
  for (const t of s.size <= 3 ? s.fish.filter((f) => f.kind === "turtle") : []) {
    const q = Math.hypot(t.x - s.x, t.y - s.y);
    if (q < best) ((best = q), (g = t));
  }
  for (const o of s.fish.filter((f) => f.kind === "octopus" && f.t <= 0)) {
    const q = Math.hypot(o.x - s.x, o.y - s.y);
    if (q < best + 1) ((best = q), (g = o));
  }
  return best < 12 ? g : null;
};
export const think = (late = 0.2, o = {}) => {
  let next = 0,
    cur = [0, 0],
    want = [0, 0],
    at = 0,
    goal = null,
    step = 0;
  const way = o.way ?? [];
  const food = (s, y0 = 0, y1 = 99, x0 = 0, x1 = 99) => {
    let best = 1e9,
      g = null;
    for (const f of s.fish) {
      if (f.mood === "gone" || !S.can(s, f) || f.y < y0 || f.y > y1 || f.x < x0 || f.x > x1) continue;
      const w = far(s, f.x, f.y);
      if (w > 1e8) continue;
      let c = w - Math.min(9, f.size * 2.2) - (f.boss ? 40 : 0) - (f === goal ? 2.5 : 0);
      if (f.kind === "spike") c += 3;
      for (const h of s.fish)
        if (S.danger(s, h) && Math.hypot(h.x - f.x, h.y - f.y) < 5) c += h.mood === "sleep" ? 3 : 7;
      if (c < best) ((best = c), (g = f));
    }
    return g;
  };
  const f = (s) => {
    if (s.time >= at) cur = want;
    if (s.time < next) return cur;
    next = s.time + Math.max(0.3, late + 0.05);
    const set = (d) => ((want = d), (at = s.time + late), cur);
    let g = null;
    for (; step < way.length; step++) {
      const [k, a, b, c, d, e] = way[step];
      f.step = step;
      if (k === "eat") {
        if (s.size >= a) continue;
        g = food(s, b, c, d, e);
        if (!g) {
          if (s.fish.some((q) => q.kind === "bug" && q.hy >= (b ?? 0) && q.hy <= (c ?? 99))) {
            g = { x: s.x, y: s.y };
          } else continue;
        }
        break;
      }
      if (k === "fill") {
        if (s.size > a || (s.size === a && s.food >= b)) continue;
        g = food(s, c, d);
        if (!g && s.size >= a) continue;
        g ??= { x: s.x, y: s.y };
        break;
      }
      if (k === "go") {
        if (Math.hypot(a - s.x, b - s.y) < 1) continue;
        g = { x: a, y: b };
        break;
      }
      if (k === "wait") {
        if (Math.hypot(a - s.x, b - s.y) < 2 && c(s)) continue;
        g = { x: a, y: b };
        break;
      }
      if (k === "pearl") {
        if (s.pearl.got || o.nopearl) continue;
        g = s.pearl;
        break;
      }
      if (k === "ride") {
        if (s.size > 3) continue;
        const T = s.fish
          .filter((q) => q.kind === "turtle" && !(q === f.left && way[step - 1]?.[0] === "ride"))
          .sort((p, q) => Math.hypot(p.x - s.x, p.y - s.y) - Math.hypot(q.x - s.x, q.y - s.y))[0];
        if (s.under && s.under === T) {
          if (Math.abs(s.under.y - b) < 0.9 && (a === null || Math.abs(s.under.x - a) < 2)) {
            f.left = s.under;
            continue;
          }
          return set([0, 0]);
        }
        const here = Math.hypot(T.x - s.x, T.y - s.y);
        g =
          here < 5 && (c === undefined || Math.hypot(T.x - c, T.y - d) < 4) ? T : c === undefined ? T : { x: c, y: d };
        break;
      }
    }
    f.step = step;
    if (step >= way.length) g = food(s);
    const bed = s.fish.some((q) => q.mood === "sleep" && q.size > s.size && Math.hypot(q.x - s.x, q.y - s.y) < 5.6);
    if (!o.nohide && !bed) {
      const c = cover(s);
      if (c && !g?.boss) g = c;
    }
    goal = g;
    if (!g) return cur;
    const n = nearby(s, g),
      i0 = n.fish.indexOf(g);
    let top = -1e9,
      pick = [0, 0];
    for (const d of bed ? DIRS.filter((d) => Math.hypot(...d) < 0.6) : DIRS) {
      const c = copy(n),
        b0 = c.bites,
        f0 = sum(c);
      let t = 0,
        m = 0;
      const gg = g === s.pearl ? c.pearl : i0 >= 0 ? c.fish[i0] : g;
      while (t < late && !c.over) (S.step(c, cur[0], cur[1], 1 / 16), (t += 1 / 16));
      let hunted = 0;
      while (t < late + (o.ahead ?? 1.7) && !c.over) {
        S.step(c, d[0], d[1], 1 / 16);
        t += 1 / 16;
        for (const h of c.fish) if (h.mood === "hunt") hunted += 1 / 16;
        if (c.pearl?.got && g === s.pearl) break;
        if (i0 < 0 && gg !== c.pearl && Math.hypot(gg.x - c.x, gg.y - c.y) < 0.8) {
          m += 3 - t;
          break;
        }
        if (gg.kind === "turtle" && c.under === gg) {
          m += 3;
          break;
        }
      }
      m -= (c.bites - b0) * 30;
      if (c.over === "won") m += 200;
      if (c.over === "lost") m -= 100;
      m += (sum(c) - f0) * 1.2;
      if (c.pearl?.got && !s.pearl.got) m += 8;
      m -= hunted * 2.2;
      if (gg.mood !== "gone" && !gg.got) m -= Math.min(60, far(c, gg.x, gg.y));
      for (const h of c.fish)
        if (S.danger(c, h) && (h.kind === "hunter" || (h.kind === "shark" && h.mood !== "sleep"))) {
          const q = Math.hypot(h.x - c.x, h.y - c.y);
          if (q < 5 && S.sees(c, h.x, h.y, c.x, c.y))
            m -= ((c.hidden ? 0.5 : h.mood === "hunt" ? 5 : 2.5) * (5 - q)) / 5;
        }
      if (d[0] === cur[0] && d[1] === cur[1]) m += 0.4;
      if (m > top) ((top = m), (pick = d));
    }
    return set(pick);
  };
  return f;
};
export const play = (p, seed, f, most = 150) => {
  const s = S.begin(p, seed);
  while (!s.over && s.time < most) {
    const [x, y] = s.time ? f(s) : [0.2, 0];
    S.step(s, x, y, 1 / 30);
  }
  return s;
};

export const WAYS = {
  d1: [["eat", 3, 0, 8], ["ride", null, 18.5, 9, 3.5], ["eat", 9, 14, 99], ["pearl"]],
  d2: [["eat", 3, 20, 99], ["ride", null, 9, 6, 24], ["eat", 9, 0, 11], ["pearl"]],
  d3: [["pearl"], ["eat", 3]],
  d4: [
    ["eat", 2, 0, 3],
    [
      "wait",
      3,
      2,
      (s) => {
        const b = s.fish.find((f) => f.kind === "hunter" && f.hy < 10);
        return b.y > 8.5 && b.leg === 1;
      },
    ],
    ["go", 1.7, 8],
    ["eat", 2, 7, 10],
    [
      "wait",
      2,
      7.6,
      (s) => {
        const b = s.fish.find((f) => f.kind === "hunter" && f.hy < 10);
        return b.y < 8.5 && b.leg === 0;
      },
    ],
    ["go", 14.3, 13],
    ["eat", 3, 11.5, 15],
    [
      "wait",
      14,
      12.6,
      (s) => {
        const b = s.fish.find((f) => f.kind === "hunter" && f.hy < 10),
          e = s.fish.find((f) => f.kind === "hunter" && !f.boss && f.hy > 20 && f.hy < 34);
        return b.y < 13 && b.leg === 0 && ((e.y > 23 && e.leg === 0) || e.y > 28);
      },
    ],
    ["go", 2, 23],
    ["eat", 3, 21.5, 25],
    [
      "wait",
      2,
      22.6,
      (s) => {
        const b = s.fish.find((f) => f.kind === "hunter" && !f.boss && f.hy > 20 && f.hy < 34);
        return b.y < 23.5 && b.leg === 1;
      },
    ],
    ["go", 14, 28],
    [
      "wait",
      14,
      27.6,
      (s) => {
        const b = s.fish.find((f) => f.kind === "hunter" && !f.boss && f.hy > 20 && f.hy < 34);
        return b.y < 27.5 && b.leg === 1;
      },
    ],
    ["go", 8, 34],
    ["eat", 9, 33],
    ["pearl"],
  ],
  d5: [["eat", 3, 0, 99, 0, 8], ["ride", 11.5, 11, 3, 9], ["ride", 22, 11, 12, 11], ["eat", 9, 0, 99, 16], ["pearl"]],
  e1: [["eat", 3], ["pearl"]],
  e2: [
    ["eat", 3, 0, 8, 0, 9],
    ["go", 16.5, 3],
    ["go", 18.7, 7],
    ["eat", 3, 0, 8, 16],
    [
      "wait",
      22.7,
      8,
      (s) => s.fish.some((f) => f.kind === "hunter" && f.size === 4 && f.y > 12 && f.x < 20.5 && !f.boss),
    ],
    ["go", 19.7, 19],
    ["eat", 9, 13, 99, 16],
    ["go", 10, 16],
    ["eat", 9, 13, 99, 0, 11],
    ["pearl"],
  ],
  e3: [],
  e4: [["eat", 3, 0, 9], ["ride", null, 25, 8, 3], ["pearl"], ["ride", null, 16, 8, 25]],
  e5: [["eat", 3, 0, 8], ["ride", null, 16, 7, 3], ["eat", 9, 13], ["pearl"]],
  f1: [["eat", 3], ["pearl"]],
  f2: [["eat", 3, 0, 6], ["eat", 4], ["pearl"]],
  f3: [["eat", 3, 0, 6], ["eat", 4], ["pearl"]],
  f4: [["eat", 3, 0, 6], ["eat", 4], ["pearl"]],
  f5: [["eat", 5], ["pearl"]],
  g1: [["eat", 3, 0, 6], ["eat", 4], ["pearl"]],
  g2: [["eat", 3, 0, 6], ["eat", 4], ["pearl"]],
  g3: [["eat", 3, 0, 6], ["eat", 4], ["pearl"]],
  g4: [["eat", 5], ["pearl"]],
  g5: [["eat", 5], ["pearl"]],
};
