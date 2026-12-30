// Walks a bridge with a railing in the real rules, side by side as told, with a finger that shakes and is a little late.
import { parts, walk } from "./src/bridges.js";
import * as rules from "./src/rules.js";

/** way: 0 left or 1 right for every part (both at once: 0 the other thing first, 1 only the gate). into: the part whose gate one walks into,
    red or not. */
export const cross = (b, way, { shaky = 0.4, slow = 0.1, seed = 1, blind, into } = {}) => {
  let q = seed * 7919 + 1,
    next = 0;
  const rnd = () => (q = (q * 48271) % 2147483647) / 2147483647,
    ps = parts(b);
  for (let i = 0; i < 5; i++) rnd();
  rules.newRun(b.lv, {}, null, 0, b);
  const G = rules.G;
  for (let k = 0; k < 60 * 200 && !G.over; k++) {
    if (blind) G.tx = blind(G.t);
    else if (G.t >= next) {
      next = G.t + slow;
      const i = G.walked.length,
        p = ps[i],
        near = G.ents.filter((e) => !e.used && e.y > 0 && e.k !== "door").sort((a, c) => a.y - c.y),
        foes = G.en.filter((e) => e.y < 26 && e.y > -1 && !e.side),
        mid = foes.length ? foes.reduce((s, e) => s + e.x, 0) / foes.length : null,
        saw = near.find((e) => e.k === "saw" && e.y < 9);
      let x = mid ?? 0;
      if (p?.pair) {
        const gate = near.find((e) => e.shoot),
          crate = near.find((e) => e.k === "crate");
        x = way[i] ? -1.8 : (mid ?? crate?.x ?? -1.8);
        if (gate && gate.y < 4) x = gate.v > 0 || into === i ? -1.8 : 1.8;
      } else if (p?.sides.length > 1) x = way[i] ? 1.8 : -1.8;
      else if (saw) x = Math.sin((G.t + saw.y / 6.5) * saw.sp + saw.ph) > 0 ? -1.9 : 1.9;
      G.tx = x + (rnd() - 0.5) * 2 * shaky;
    }
    rules.step(1 / 60);
  }
  return { n: G.n, won: G.over === "win", t: G.t, walked: G.walked, end: rules.mark() };
};

const worth = (t, n) =>
  t.k === "+"
    ? t.v
    : t.k === "x"
      ? n * (t.v - 1)
      : t.k === "-" || t.k === "s"
        ? -t.v
        : t.k === "/"
          ? -n / 2
          : t.k === "c"
            ? -5
            : 5;
const signs = (at) => (p, n) => (worth(p.sides[0].at(at), n) >= worth(p.sides[1].at(at), n) ? 0 : 1),
  bad = (side) => side.filter((t) => "-/sc".includes(t.k)).length;
/** Ways to choose without thinking. None of them may open a door. */
export const LAZY = {
  "always left": () => 0,
  "always right": () => 1,
  "left and right in turn": (p, n, i) => i % 2,
  "right and left in turn": (p, n, i) => 1 - (i % 2),
  "the better first sign": signs(0),
  "the better last sign": signs(-1),
  "no crowd and no minus": (p) => (bad(p.sides[0]) <= bad(p.sides[1]) ? 0 : 1),
  "always the gun": (p) => (p.sides[1].some((t) => t.k === "g") ? 1 : 0),
};
export const lazily = (b, choose) => {
  let at = { n: b.n, w: 0 };
  return parts(b).map((p, i) => {
    const k = p.sides.length > 1 ? choose(p, at.n, i) : 0;
    at = walk(at, p.sides[k]);
    return k;
  });
};
/** Fingers that look at nothing. */
export const BLIND = {
  "a finger that never moves": () => 0,
  "a finger at the left edge": () => -3,
  "a finger at the right edge": () => 3,
};
