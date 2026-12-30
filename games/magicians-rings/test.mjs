// Solves every tangle and every day again, and lets people play who don't plan. "table" prints all of them.
import { FACES } from "../../tools/faces.mjs";
import { DAYS } from "./src/days.ts";
import * as R from "./src/rules.ts";
import { AD, chapters, shows, todayOf } from "./src/shows.ts";

let bad = 0;
const ok = (yes, ...what) => {
  if (yes) return;
  bad++;
  console.error("BAD", ...what);
};
let seed = 5;
const rnd = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const any = (l) => l[Math.floor(rnd() * l.length)],
  gone = (s) => s.filter((a) => a === R.GONE).length;

/* ---------- the rules, the slow and simple way ---------- */
const mod = (a) => ((a % R.N) + R.N) % R.N,
  slowFits = (t, s) =>
    t.cross.every((c) => {
      const a = s[c.i],
        b = s[c.j];
      if (a === R.GONE || b === R.GONE) return true;
      const m = mod(c.pi - a),
        n = mod(c.pj - b),
        [p, q] = [t.rings[c.i], t.rings[c.j]];
      return !(p.beads.includes(m) && !q.gaps.includes(n)) && !(q.beads.includes(n) && !p.gaps.includes(m));
    }),
  slowHeld = (t, s, i) =>
    t.cross.some((c) => {
      if ((c.i !== i && c.j !== i) || c.top === i || s[c.i] === R.GONE || s[c.j] === R.GONE) return false;
      return !t.rings[c.i].gaps.includes(mod(c.pi - s[c.i])) && !t.rings[c.j].gaps.includes(mod(c.pj - s[c.j]));
    });

/** The ring on the same ribbon, if both are still there, and which way it goes. */
const slowMate = (t, s, i) => {
  const q = t.ties?.find((c) => c.i === i || c.j === i),
    o = q && (q.i === i ? q.j : q.i);
  return q && s[o] !== R.GONE ? [o, q.way] : null;
};
/** The fewest turns, counted without any of the clever parts: from every position that k turns can reach, every ring is turned as far as it
    goes, wherever that leads, also through positions that were known before. Two rings on a ribbon are one: when one is off, the other goes on. */
const slowLeast = (t) => {
  const n = t.rings.length,
    off = (s) => {
      for (let i = 0; i < n; i++)
        if (s[i] !== R.GONE && !slowHeld(t, s, i)) {
          s[i] = R.GONE;
          i = -1;
        }
      return s;
    },
    known = new Set([`${off(t.start.slice())}`]);
  let level = [off(t.start.slice())];
  for (let turns = 0; level.length; turns++) {
    if (level.some((s) => gone(s) === n)) return turns;
    const next = [];
    for (const from of level)
      for (let i = 0; i < n; i++) {
        const q = t.ties?.find((c) => c.i === i || c.j === i),
          hand = q ? [q.i, q.j] : [i],
          here = new Set([`${from}`]),
          pile = [from];
        while (pile.length) {
          const s = pile.pop(),
            left = hand.filter((k) => s[k] !== R.GONE);
          if (!left.length || left.some((k) => t.rings[k].nail)) continue;
          for (const by of [1, R.N - 1]) {
            const q = s.slice();
            q[left[0]] = (q[left[0]] + by) % R.N;
            if (left.length > 1) q[left[1]] = mod(q[left[1]] + by * slowMate(t, s, left[0])[1]);
            if (!slowFits(t, q)) continue;
            off(q);
            const key = `${q}`;
            if (here.has(key)) continue;
            here.add(key);
            pile.push(q);
            if (known.has(key)) continue;
            known.add(key);
            next.push(q);
          }
        }
      }
    level = next;
  }
  return -1;
};

/** Whether a tangle can be drawn and touched: the places lie on notches, apart from each other, and it isn't too wide. */
const drawn = (name, t) => {
  ok(R.pack(R.unpack(R.pack(t))) === R.pack(t), name, "comes back different");
  for (const c of t.cross) ok(c.off <= 3.1, name, "a place is beside its notch", c.off);
  for (const [i, c] of t.cross.entries())
    for (const d of t.cross.slice(i + 1))
      ok(Math.hypot(c.x - d.x, c.y - d.y) >= 0.49, name, "two places are too close");
  for (const [i, r] of t.rings.entries()) {
    const at = t.cross.flatMap((c) => (c.i === i ? [c.pi] : c.j === i ? [c.pj] : []));
    ok(new Set(at).size === at.length && at.length >= 2, name, "places of ring", i, at);
    ok(new Set([...r.gaps, ...r.beads]).size === r.gaps.length + r.beads.length, name, "a bead in a gap");
    ok(r.r >= 0.85 && r.r <= 1.25, name, "size of ring", i);
  }
  const wide = (k) => Math.max(...t.rings.map((r) => r[k] + r.r)) - Math.min(...t.rings.map((r) => r[k] - r.r));
  ok(wide("x") <= 4.4 && wide("y") <= 5.3, name, "is too big");
  ok(t.rings.length <= 5 && t.rings.some((r) => !r.nail), name, "rings");
};
/** Solves it, does the turns again one notch at a time, and checks every position with the slow rules. */
const solved = (name, t, least) => {
  const T = R.tableOf(t);
  ok(slowFits(t, t.start), name, "begins where it can't stand");
  ok(
    t.start.every((_, i) => R.held(T, t.start, i) && slowHeld(t, t.start, i)),
    name,
    "something hangs on nothing",
  );
  const w = R.solve(T, t.start);
  ok(w, name, "can't be solved");
  if (!w) return { T, w: { turns: [], seen: 0 } };
  ok(w.turns.length === least, name, "least is", w.turns.length, "not", least);
  const slow = slowLeast(t);
  ok(slow === least, name, "counted slowly, the least is", slow, "not", least);
  let s = t.start.slice();
  for (const q of w.turns) {
    ok(!R.stuck(T, s, q.ring), name, "turns a ring that can't turn");
    for (let guard = 0; s.join() !== q.to.join(); guard++) {
      const leg = R.legOf(T, s, q.ring, q.to);
      if (!leg || guard > 9) {
        ok(false, name, "no way to do turn", q.ring);
        break;
      }
      for (let k = 0; k < Math.abs(leg); k++) {
        /* whichever of two on a ribbon is in the hand, it comes to the same */
        const m = slowMate(t, s, q.ring),
          other = s.slice(),
          by = leg > 0 ? 1 : -1;
        if (m) R.nudge(T, other, m[0], by * m[1]);
        ok(R.nudge(T, s, q.ring, by), name, "a step that doesn't go");
        ok(!m || `${other}` === `${s}`, name, "the other ring on the ribbon does it differently");
        ok(slowFits(t, s), name, "stands where it can't");
        for (let i = 0; i < T.n; i++) ok(s[i] === R.GONE || slowHeld(t, s, i), name, "nothing holds ring", i);
      }
    }
  }
  ok(gone(s) === T.n, name, "isn't apart at the end");
  return { T, w };
};

/* ---------- people who don't plan ---------- */
const reach = (T, s, i, memo) => {
  const key = `${i}/${s}`;
  if (memo.has(key)) return memo.get(key);
  const seen = new Map([[`${s}`, s]]),
    pile = [s];
  while (pile.length) {
    const q = pile.pop(),
      me = q[i] === R.GONE && T.mate[i] >= 0 ? T.mate[i] : i;
    for (const by of [1, -1]) {
      const n = q.slice();
      if (!R.nudge(T, n, me, by) || seen.has(`${n}`)) continue;
      seen.set(`${n}`, n);
      pile.push(n);
    }
  }
  seen.delete(`${s}`);
  const l = [...seen.values()];
  memo.set(key, l);
  return l;
};
const LAZY = {
  /** Turns any ring as far as it likes, but takes what comes off. */
  random: (T, s, can, memo) => {
    const i = any(can),
      l = reach(T, s, i, memo),
      most = Math.max(...l.map(gone));
    return l.length && [i, any(most > gone(s) ? l.filter((q) => gone(q) === most) : l)];
  },
  /** Always the turn after which the fewest places hold. */
  greedy: (T, s, can, memo) => {
    if (rnd() < 0.15) return LAZY.random(T, s, can, memo);
    const all = can.flatMap((i) => reach(T, s, i, memo).map((q) => [i, q])),
      cost = all.map(([, q]) => q.reduce((a, _, i) => a + R.holders(T, q, i).length, 0) - 10 * gone(q)),
      least = Math.min(...cost);
    return all.length && any(all.filter((_, k) => cost[k] === least));
  },
  /** One ring after the other, each until it knocks. */
  "in turn": (T, s, can, memo, k) => {
    const i = can[k % can.length],
      q = s.slice();
    for (let n = 0; n < R.N && gone(q) === gone(s); n++) if (!R.nudge(T, q, s[i] === R.GONE ? T.mate[i] : i, 1)) break;
    return [i, q];
  },
};
/** How many of n get it done within so many turns. */
const share = (T, start, how, within, n) => {
  const memo = new Map();
  let won = 0;
  for (let k = 0; k < n; k++) {
    let s = start.slice(),
      last = -1,
      turns = 0;
    for (let guard = 0; guard < within * 3 && turns < within && gone(s) < T.n; guard++) {
      /* one hand for each ribbon, and not the rings that can't turn */
      const left = [...s.keys()].filter(
          (i) => R.handOf(T, i) === i && [i, T.mate[i]].some((k) => k >= 0 && s[k] !== R.GONE && !R.stuck(T, s, k)),
        ),
        other = left.filter((i) => i !== last),
        p = LAZY[how](T, s, other.length ? other : left, memo, guard);
      if (!p || `${p[1]}` === `${s}`) continue;
      [last, s] = p;
      turns++;
    }
    if (gone(s) === T.n) won++;
  }
  return won / n;
};

/** These two only show what a ribbon does. */
const SHOWN = ["silk", "mirror"];
const rows = [];
ok(chapters.length === 7 && shows.length === 33, "acts and tangles", chapters.length, shows.length);
ok(new Set(shows.map((x) => x.id)).size === shows.length, "two with the same id");
for (const [n, x] of shows.entries()) {
  const { T, w } = solved(x.id, x.t, x.least),
    [three, two] = R.parOf(x.least);
  drawn(x.id, x.t);
  ok(x.name && x.after && x.say.length <= 86, x.id, "words", x.say.length);
  ok(R.starsFor(x.least, three, false) === 3 && R.starsFor(x.least, three + 1, false) === 2, x.id, "three stars");
  ok(R.starsFor(x.least, three, true) === 2 && R.starsFor(x.least, two + 1, false) === 1, x.id, "fewer stars");
  const lazy = Object.fromEntries(Object.keys(LAZY).map((k) => [k, share(T, x.t.start, k, three, 100)]));
  /* the first five only show how it goes, and so does the first one with a nail */
  if (n > 4 && x.id !== "nail" && !SHOWN.includes(x.id)) {
    ok(lazy.random <= 0.1, x.id, "three stars at random", lazy.random);
    ok(lazy.greedy <= 0.2, x.id, "three stars by opening as many places as one can", lazy.greedy);
  }
  if (x.least > 1) ok(lazy["in turn"] === 0, x.id, "three stars by turning one after the other");
  /* somebody has to be taken up again, that is the game */
  const again = w.turns.length - new Set(w.turns.map((q) => R.handOf(T, q.ring))).size;
  if (n > 4 && !SHOWN.includes(x.id)) ok(again > 0, x.id, "every ring is turned only once");
  /* whatever is special about a tangle has to matter */
  if (x.t.rings.some((r) => r.beads.length)) {
    const bare = { ...x.t, rings: x.t.rings.map((r) => ({ ...r, beads: [] })) },
      b = R.solve(R.tableOf(bare), x.t.start);
    if (x.least > 1) ok(b.turns.length < x.least, x.id, "is the same without beads");
  }
  if (x.t.rings.some((r) => r.nail)) {
    const loose = { ...x.t, rings: x.t.rings.map((r) => ({ ...r, nail: false })) };
    ok(R.solve(R.tableOf(loose), x.t.start).turns.length <= x.least, x.id, "is easier with nails");
  }
  /* the same rings without the ribbons are another tangle, and one of a shorter way */
  if (n > 17) ok(x.t.ties?.length, x.id, "has no ribbon");
  else ok(!x.t.ties, x.id, "is an old one and has a ribbon");
  if (x.t.ties) {
    const loose = { ...x.t, ties: undefined };
    ok(R.solve(R.tableOf(loose), x.t.start).turns.length < x.least, x.id, "is the same without a ribbon");
  }
  rows.push([
    `${n + 1}`.padStart(2),
    x.id.padEnd(9),
    `${x.t.rings.length} rings${x.t.rings.some((r) => r.nail) ? ", one of iron" : ""}`.padEnd(21),
    (x.t.ties ?? [])
      .map((q) => "rbgyp"[q.i] + (q.way > 0 ? "=" : "x") + "rbgyp"[q.j])
      .join(" ")
      .padEnd(8),
    `${x.least} turns, `,
    w.turns
      .map((q) => "rbgyp"[q.ring])
      .join("")
      .padEnd(9),
    `${w.seen} positions`.padEnd(15),
    ...Object.entries(lazy).map(([k, v]) => `${k} ${Math.round(v * 100)}%`.padEnd(13)),
  ]);
}

/* the ribbon that ties a ring to iron, and the one that falls: each has to be there somewhere */
{
  const T = (id) => {
    const x = shows.find((q) => q.id === id);
    return [R.tableOf(x.t), x.t.start.slice(), x];
  };
  for (const id of ["anchor", "leash"]) {
    const [t, s] = T(id);
    ok(R.stuck(t, s, 0) && !R.nudge(t, s, 0, 1) && !t.nail[0], id, "red can turn");
    s[3] = R.GONE;
    ok(!R.stuck(t, s, 0), id, "red can't turn without the iron ring");
  }
  const [t, s, x] = T("snip"),
    last = R.solve(t, s).turns.at(-1);
  ok(last.ring === 0 && x.t.ties[0].i === 0, "snip", "red isn't turned alone at the end");
}

/* ---------- the days ---------- */
ok(DAYS.length === 364, "days", DAYS.length);
ok(new Set(DAYS.map((d) => d[1])).size === DAYS.length, "two days are the same");
const hard = Array(7).fill(0);
for (const [i, [least, code]] of DAYS.entries()) {
  const t = R.unpack(code);
  drawn(`day ${i}`, t);
  solved(`day ${i}`, t, least);
  hard[i % 7] += least / 52;
}
/* day 0 is Thursday, 1 January 1970 */
ok(todayOf(0).name === "Thursday's rings" && todayOf(4).name === "Monday's rings", "the names of the days");
ok(todayOf(20817).name === "Wednesday's rings", "30 December 2026 is", todayOf(20817).name);
ok(hard[4] < hard[5] && hard[5] < hard[0] && hard[0] < hard[2] && hard[2] < hard[3], "from easy to hard", hard);
for (let d = 0; d < 364; d++) {
  const x = todayOf(d);
  if (x.name.startsWith("Wed"))
    ok(
      x.t.rings.some((r) => r.nail),
      d,
      "Wednesday without a nail",
    );
  if (x.name.startsWith("Fri")) ok(x.t.rings.length === 4, d, "Friday without four rings");
}

/* ---------- the ad ---------- */
{
  const T = R.tableOf(AD.show.t),
    s = AD.show.t.start.slice();
  for (const [ring, , by] of AD.pulls) while (R.nudge(T, s, ring, by > 0 ? 1 : -1));
  ok(gone(s) === 0, "the ad gets something off");
}
ok(JSON.parse(await FACES("magicians-rings")).now.two, "no faces");

if (process.argv[2] === "table") for (const r of rows) console.log(...r);
console.log(bad ? `${bad} BAD` : `the rings: ${shows.length} tangles and ${DAYS.length} days, all of them come apart`);
process.exit(bad ? 1 : 0);
