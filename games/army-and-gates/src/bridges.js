// The bridges with a railing: how they are written down, laid out and counted. No drawing in here, and nothing about the endless road.
//
// A bridge is a list of parts. "a b | c d" is a part with a railing: whoever goes left gets a and then b, on the right c and then d.
// One thing on each side ("x2 | +30") is an ordinary pair of gates without a railing. Without a bar it goes right across.
//   +5 -5 x2 /2   gates
//   s20           a gate at -20 that wants to be shot
//   c30           a crowd of 30
//   g12           a crate with a better gun, to be opened by 12 people
//   k12+30        a crate with 30 people in it, to be opened by 12
//   w             two saws, only right across
// "s20 & c30" is no railing either: a gate that wants to be shot on the left, a crowd on the right, and fire for both.
// One rule for everything that is shot at: on the way there each of you takes one off a crowd or a crate, or lifts a gate by one.
// Better guns do more of it.

/** What each gun does for one person. */
export const FIRE = [1, 1.55, 2.3];
/** How far they shoot here. What is shot at stands so far behind the thing before it that everybody shoots the whole way. */
export const RANGE = 25;
const NEAR = 11,
  APART = RANGE + 1,
  /* the shots that are still flying at the one before */
  FLYING = 3;

const thing = (t) => {
  const [, k, a, b] = t.match(/^([-+x/sckgw])(\d*)(?:\+(\d+))?$/) ?? [];
  if (!k) throw new Error(`what is ${t}?`);
  return { k, v: +a, ...(b && { men: +b }) };
};
export const shot = (t) => "sckg".includes(t.k);
/** The parts of a bridge: { sides } with one or two lists of things, and what kind of part it is. */
export const parts = (b) =>
  b.way.map((p) => {
    if (p.includes("&")) {
      const pair = p.split("&").map((s) => thing(s.trim()));
      return { pair, sides: [[{ k: "&", pair, first: 1 }], [{ k: "&", pair, first: 0 }]] };
    }
    const sides = p.split("|").map((s) => s.trim().split(/\s+/).map(thing));
    return { sides, rail: sides.length > 1 && sides.some((s) => s.length > 1 || s.some(shot)) };
  });

/** What becomes of n people with gun w after this thing. near: how much of the way they really aim at it. */
export const after = ({ n, w }, t, near = 1) => {
  const fire = n * FIRE[w] * near;
  if (t.k === "+") n += t.v;
  if (t.k === "-") n -= t.v;
  if (t.k === "x") n *= t.v;
  if (t.k === "/") n = Math.ceil(n / t.v);
  if (t.k === "s") n += Math.round(fire) - t.v;
  if (t.k === "c") n -= Math.max(0, t.v - Math.round(fire));
  if (t.k === "g" || t.k === "k") {
    if (fire < t.v) n = Math.floor(n * 0.7);
    else if (t.k === "g") w = Math.min(2, w + 1);
    else n += t.men;
  }
  if (t.k === "w" && n > 20) n = Math.floor(n * 0.82);
  /* the gate takes nobody when one runs past it on the other side */
  if (t.k === "&") {
    const [gate, other] = t.pair,
      spare = t.first ? Math.max(0, fire - other.v) : fire,
      up = Math.round(spare) - gate.v;
    if (up > 0) n += up;
    /* a crate one doesn't open stands aside */
    if (other.k === "c" || (t.first && fire >= other.v)) ({ n, w } = after({ n, w }, other, t.first ? 1 : 0));
  }
  return { n: Math.max(0, n), w };
};
export const walk = (at, things) => things.reduce((s, t) => (s.n > 0 ? after(s, t) : s), at);
/** Every way over the bridge from part i on, as [sides, state at the end]. */
export const ways = (ps, at, i = 0) =>
  i === ps.length
    ? [[[], at]]
    : ps[i].sides.flatMap((s, k) => ways(ps, walk(at, s), i + 1).map(([way, end]) => [[k, ...way], end]));
export const best = (ps, at, i = 0) => ways(ps, at, i).reduce((a, b) => (b[1].n > a[1].n ? b : a));

/** Where everything stands: rows as the endless road has them, the railings, and the door at the end. unit: what one person does on the way. */
export const lay = (b, { RW, speed, unit }) => {
  const rows = [],
    rails = [],
    ends = [],
    pairs = [],
    put = (y, ...items) => rows.push({ y, items });
  let y = 30,
    last = 0;
  const item = (t, s, rail) => {
    const lane = s ? (s < 0 ? [-RW + 0.4, -0.45] : [0.45, RW - 0.4]) : [-2.7, 2.7];
    if (t.k === "s") return { k: "gate", s, op: "+", v: -t.v, shoot: 1, soft: Infinity, cost: unit.gate };
    if (t.k === "c") {
      const pow = Math.ceil(t.v / (s ? 60 : 90)),
        m = Math.round(t.v / pow);
      return {
        k: "horde",
        m,
        hp: (unit[s ? "lane" : "wide"] * t.v) / m,
        pow,
        x0: lane[0],
        x1: lane[1],
        kind: 0,
        side: rail ? s : 0,
        all: t.v,
      };
    }
    if (t.k === "g" || t.k === "k")
      return { k: "crate", x: s * 1.8, hp: t.v * unit.crate, unit: unit.crate, gun: t.k === "g", men: t.men ?? 0 };
    return { k: "gate", s, op: t.k, v: t.v };
  };
  for (const { sides, rail, pair } of parts(b)) {
    const from = y,
      sizes = [];
    if (pair) {
      y = Math.max(y, last + APART);
      put(y, item(pair[0], -1), item(pair[1], 1));
      last = y + FLYING;
      y += NEAR;
    } else if (!rail && sides.length === 1 && sides[0][0].k === "w") {
      put(y, { k: "saw", ph: 0.6, sp: 1.5 }, { k: "saw", ph: 2.4, sp: 1.25, dy: 7 });
      last = y + 7;
      y += 20;
    } else {
      sides.forEach((things, i) => {
        const s = sides.length > 1 ? (i ? 1 : -1) : 0;
        let at = from + (rail ? 9 : 0),
          end = last;
        for (const t of things) {
          if (shot(t)) at = Math.max(at + (rail && at < from + 18 ? 9 : 0), end + APART);
          put(at, item(t, s, rail));
          end = at + (shot(t) ? FLYING : 0);
          at += NEAR;
        }
        sizes.push([at, end]);
      });
      const to = Math.max(...sizes.map((e) => e[0]));
      /* time to go over to the other side before the next thing comes into reach */
      last = Math.max(...sizes.map((e) => e[1])) + (rail ? 6 : 0);
      if (rail) rails.push([from, to - NEAR + 2]);
      y = to + (rail ? 12 : 3);
    }
    pairs.push(!!pair);
    ends.push(Math.max(...rows.map((r) => r.y + (r.items[0].k === "saw" ? 7 : 0))) + 1);
  }
  rows.sort((p, q) => p.y - q.y);
  y += 12;
  put(y, { k: "door", need: b.need[0] });
  return { rows, rails, ends, pairs, len: y, par: b.need[2], boss: { hp: 1 }, speed };
};

/** What happened, for the card at the end. walked: { n, w, side, red, took } after every part that was crossed; now: the same where it ended.
    Returns what cost the most, or null if every side was the right one: the number of its part, and red, if that was a gate one walked into
    while it was still red. */
export const cost = (b, walked, now) => {
  const ps = parts(b);
  let at = { n: b.n, w: b.w ?? 0 },
    most = null;
  [...walked, ...(walked.length < ps.length && now ? [now] : [])].forEach((here, i) => {
    const p = ps[i];
    if (p.sides.length > 1 && here.side !== undefined) {
      const [mine, other] = [here.side, 1 - here.side].map((k) => best(ps, walk(at, p.sides[k]), i + 1)[1].n);
      if (other > mine * 1.04 && (!most || other - mine > most.lost)) most = { part: i, lost: other - mine };
    }
    if (here.red) {
      const [is, was] = [here.n, here.n + here.took].map((n) => best(ps, { n, w: here.w }, i + 1)[1].n);
      if (was > is * 1.04 && (!most || was - is > most.lost)) most = { part: i, lost: was - is, red: here.red };
    }
    at = here;
  });
  return most;
};
/** Only the number of the part. */
export const costly = (...all) => cost(...all)?.part ?? null;
