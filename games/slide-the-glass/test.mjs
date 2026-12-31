// Simulated players in every bar, and the rules one by one.
import { fork } from "node:child_process";
import { availableParallelism } from "node:os";
import { chapters, levels } from "./src/bars.ts";
import { evening } from "./src/evening.ts";
import { careful, dice, orders, play, straightAt, think } from "./src/hands.ts";
import * as R from "./src/rules.ts";
let bad = 0;
const ok = (c, ...t) => {
  if (!c) {
    bad++;
    console.log("FAIL", ...t);
  }
};
const RUNS = 4;
// node test.mjs   shares the bars out over at most 4 processes, or as many as SHARES says; the sums over all bars are looked at here
const [share, shares] = process.argv.slice(2).map(Number);
if (!shares) {
  const n = +process.env.SHARES || Math.max(1, Math.min(4, availableParallelism() >> 1)),
    sum = { rows: 0, all: 0, three: 0, lazy: 0, lazyBars: 0, bars: 0, good: 0, blind: 0, evenings: 0 },
    codes = await Promise.all(
      Array.from(
        { length: n },
        (_, i) =>
          new Promise((done) =>
            fork(import.meta.filename, [String(i), String(n)])
              .on("message", (part) => {
                for (const k in sum) sum[k] += part[k];
              })
              .on("exit", (c) => done(c ?? 1)),
          ),
      ),
    ),
    games = levels.length * RUNS;
  ok(sum.bars === levels.length && sum.evenings === 3, "not every bar was played", sum);
  ok(sum.rows > 200, "hardly any long rows on the full tables", sum.rows);
  ok(sum.all / games > 0.85, "a careful hand fails too often", sum.all, "of", games);
  ok(
    sum.three / games > 0.4 && sum.three / games < 0.98,
    "three stars are too rare or too cheap",
    sum.three,
    "of",
    games,
  );
  ok(sum.good > sum.blind * 3 && sum.good > 40, "a careful hand isn't better in the long evening", sum.good, sum.blind);
  if (bad || codes.some((c) => c)) process.exit(1);
  console.log(
    `slide-the-glass ok: ${levels.length} bars, a careful hand serves everybody in ${Math.round((sum.all / games) * 100)}% (three stars ${Math.round((sum.three / games) * 100)}%), always straight at a guest ${Math.round((sum.lazy / sum.lazyBars / 20) * 100)}% from chapter 3 on, long evening ${Math.round(sum.good / 3)} guests, blind ${Math.round(sum.blind / 3)}`,
  );
  process.exit(0);
}
let turn = 0;
/** Is this one ours? */
const mine = () => turn++ % shares === share;

/* ---------- the rules ---------- */
const plain = {
    ...levels.find((l) => l.id === "first"),
    guests: [{ x: 50, y: 200, side: "t", want: [7] }],
    glasses: [1, 1, 1, 1, 1, 1],
  },
  after = (b, ...ways) => {
    const s = R.begin(b);
    for (const [a, p] of ways) {
      ok(R.push(b, s, a, p), "a push is refused");
      R.settle(b, s);
    }
    return s;
  };
{
  const one = after(plain, [0.1, 0.6]),
    two = after(plain, [0.1, 0.6]);
  ok(JSON.stringify(one) === JSON.stringify(two), "the same push slides differently");
  ok(one.glasses[0].y > 60 && one.glasses[0].y < 190, "a middling push stops somewhere else", one.glasses[0]);
  ok(after(plain, [0, 0.75]).glasses[0].y > after(plain, [0, 0.55]).glasses[0].y, "harder doesn't mean further");
  ok(after(plain, [0, 1]).broken === 1, "full strength stays on the bar");
  const three = after(plain, [0, 1], [0, 1], [0, 1]);
  ok(three.over === "broken" && !R.push(plain, three, 0, 0.5), "three broken glasses don't close the bar");
  const pair = after(plain, [0, 0.6], [0, 0.6]);
  ok(
    pair.glasses.length === 1 && pair.glasses[0].k === 2 && pair.bestRow === 1,
    "two equal ones stay two",
    pair.glasses,
  );
  const row = R.begin({
    ...plain,
    there: [
      [50, 90, 1],
      [50, 110, 2],
      [50, 132, 3],
    ],
  });
  R.push(plain, row, 0, 1);
  R.settle(plain, row);
  ok(row.bestRow === 3 && row.glasses.some((g) => g.k === 4), "no three in a row", row.glasses);
  /* one push along the whole bar, past two others, to the guest at the end */
  const relay = {
    ...plain,
    there: [
      [32, 60, 1],
      [68, 60, 2],
    ],
    guests: [{ x: 50, y: 200, side: "t", want: [3] }],
    glasses: [3],
  };
  let both = 0;
  for (let p = 0.8; p <= 0.9; p += 0.005) {
    const s = after(relay, [0.03, p]),
      far = relay.there.every(([x, y], i) => s.glasses[i] && Math.hypot(s.glasses[i].x - x, s.glasses[i].y - y) > 2);
    if (s.over === "done" && !s.broken && far) both++;
  }
  ok(both, "no push bumps two glasses and still reaches the guest");
  const cushion = after(plain, [1.1, 0.6]);
  ok(cushion.glasses[0].x > 5 && cushion.glasses[0].x < 95, "through the rail");
  const wet = after({ ...plain, wet: [{ x: 50, y: 60, rx: 40, ry: 40 }] }, [0, 0.55]),
    dry = after(plain, [0, 0.55]),
    cloth = after({ ...plain, cloth: [{ x: 50, y: 60, rx: 40, ry: 40 }] }, [0, 0.55]);
  ok(
    (wet.glasses[0]?.y ?? 999) > dry.glasses[0].y + 20 && cloth.glasses[0].y < dry.glasses[0].y - 20,
    "wet spots and cloths do nothing",
  );
  ok(
    after({ ...plain, cats: [[50, 100]] }, [0, 0.8]).broken === 1 &&
      after({ ...plain, holes: [{ x: 50, y: 100, rx: 12, ry: 12 }] }, [0, 0.8]).broken === 1,
    "past the cat or over the hatch",
  );
  ok(
    after({ ...plain, lean: [20] }, [0, 0.6]).glasses[0].x > 52 &&
      after({ ...plain, lean: [-20] }, [0, 0.6]).glasses[0].x < 48,
    "the boat doesn't lean",
  );
  /* the cherry: what touches it becomes better, pushed or lying there, and it doesn't break */
  const C = R.CHERRY,
    on = after({ ...plain, there: [[50, 120, 2]], glasses: [C] }, [0, 0.8]),
    over = after({ ...plain, there: [[50, 90, C]] }, [0, 0.6]),
    cherries = after({ ...plain, there: [[50, 90, C]], glasses: [C, 1] }, [0, 0.8]),
    gone = after({ ...plain, glasses: [C, 1] }, [0, 1]),
    best = after(
      { ...plain, there: [[50, 120, 7]], guests: [{ x: 50, y: 200, side: "t", want: [1] }], glasses: [C] },
      [0, 0.8],
    );
  ok(on.glasses.length === 1 && on.glasses[0].k === 3, "a cherry on a lemonade", on.glasses);
  ok(over.glasses.length === 1 && over.glasses[0].k === 2 && over.glasses[0].y > 90, "over a cherry", over.glasses);
  ok(
    cherries.glasses.length === 2 && cherries.glasses.every((q) => q.k === C),
    "two cherries become something",
    cherries.glasses,
  );
  ok(gone.broken === 0 && !gone.glasses.length && !gone.over, "a cherry breaks", gone);
  ok(best.glasses.length === 2, "a cherry on the best drink there is", best.glasses);
  const more = {
      ...plain,
      there: [
        [50, 60, C],
        [50, 90, C],
      ],
    },
    l = R.line(more, R.begin(more), 0, 0.7),
    t = after(more, [0, 0.7]).glasses[0];
  ok(l.k === 3 && t.k === 3 && Math.abs(l.pts.at(-1).y - t.y) < 1, "the thin line stops at a cherry", l.k, t);
  /* the ring: only on a full table, only from two lemonades on, and it pushes what is near away */
  const table = {
      ...plain,
      there: [
        [50, 90, 2],
        [76, 96, 5],
        [90, 170, 5],
      ],
      glasses: [2],
    },
    calm = after(table, [0, 0.6]),
    wild = after({ ...table, ring: true }, [0, 0.6]),
    small = after({ ...table, ring: true, there: [[50, 90, 1], ...table.there.slice(1)], glasses: [1] }, [0, 0.6]),
    x = (s) => s.glasses.filter((q) => q.k === 5).map((q) => q.x);
  ok(x(calm)[0] === 76 && x(small)[0] === 76, "a ring where there is none", x(calm), x(small));
  ok(x(wild)[0] > 78 && x(wild)[1] === 90, "the ring pushes nobody, or somebody far away", x(wild));
  ok(
    levels.every((l, i) => !l.ring === i < 45),
    "an old bar has a ring, or a full table has none",
  );
  /* somebody who has gone home is no star */
  const late = { ...plain, guests: [{ x: 0, y: 150, side: "l", want: [5], wait: [2] }], spare: 1 },
    home = after(late, [0.6, 0.4], [0.7, 0.3]);
  ok(home.over === "done" && home.left === 1 && R.starsFor(late, home) === 1, "stars for a thirsty guest", home);
  const thirsty = { ...plain, guests: [{ x: 50, y: 200, side: "t", want: [1] }] };
  ok(
    [0.78, 0.8, 0.82].some((p) => after(thirsty, [0, p]).over === "done"),
    "nobody takes the right glass",
  );
}

/* ---------- the thin line tells the truth ---------- */
for (const b of levels) {
  const r = dice(b.name.length);
  for (let i = 0; i < 12; i++) {
    const a = (r() * 2 - 1) * 1.2,
      p = 0.2 + r() * 0.8,
      free = { ...b, there: [], guests: [{ x: -900, y: 0, side: "l", want: [1] }] },
      l = R.line(free, R.begin(free), a, p),
      t = R.begin(free);
    R.push(free, t, a, p);
    R.settle(free, t);
    const end = l.pts.at(-1);
    if (l.end) ok(t.broken === 1, b.id, "the line says it falls, and it doesn't");
    else
      ok(
        t.glasses.length === 1 && Math.hypot(t.glasses[0].x - end.x, t.glasses[0].y - end.y) < 1,
        b.id,
        "the line ends somewhere else",
        end,
        t.glasses[0],
      );
  }
}

/* ---------- every bar ---------- */
ok(new Set(levels.map((l) => l.id)).size === 55 && chapters.length === 11, "55 bars in 11 chapters");
let all = 0,
  three = 0,
  bars = 0;
for (const b of levels) {
  if (!mine()) continue;
  bars++;
  const top = Math.max(...b.guests.flatMap((g) => g.want)),
    need = b.guests.flatMap((g) => g.want).reduce((a, k) => a + 2 ** (k - 1), 0),
    pushed = [...b.glasses, ...(b.there ?? []).map((t) => t[2])],
    /* a cherry is worth at least one water */
    have = pushed.reduce((a, k) => a + (k === R.CHERRY ? 1 : 2 ** (k - 1)), 0);
  ok(have >= need && top <= R.KINDS, b.id, "can't be done with these glasses");
  ok(R.inside(b.shape, b.start.x, b.start.y), b.id, "starts beside the bar");
  for (const g of b.guests) {
    const h = R.handOf(g);
    ok(R.inside(b.shape, h.x, h.y), b.id, "has a mat beside the bar");
    ok(!(b.cats ?? []).some(([x, y]) => Math.hypot(h.x - x, h.y - y) < R.CAT + 13), b.id, "the cat sleeps on a mat");
    for (const q of b.guests)
      ok(q === g || Math.hypot(h.x - R.handOf(q).x, h.y - R.handOf(q).y) > 27, b.id, "two mats on top of each other");
  }
  let won = 0;
  for (let i = 0; i < RUNS; i++) {
    const { s } = play(b, R.begin(b), careful, dice(i * 101 + 3));
    if (s.over === "done" && !s.left) won++;
    if (R.starsFor(b, s) === 3) three++;
  }
  all += won;
  ok(won >= 2, b.id, "is too hard for a careful hand", won, "of", RUNS);
  let luck = 0;
  for (let i = 0; i < 60; i++) if (play(b, R.begin(b), null, dice(i * 13 + 1)).s.over === "done") luck++;
  ok(luck <= 21, b.id, "is won by pushing anyhow", luck, "of 60");
}
/* ---------- always straight at a guest, without a look at the glass: no way through the later bars ---------- */
const GAMES = 20,
  /* of 20 games with the best order of guests: how many may serve everybody, how many may get three stars */
  most = {
    3: [14, 5],
    4: [10, 3],
    5: [10, 2],
    6: [10, 2],
    7: [10, 2],
    8: [10, 3],
    9: [10, 2],
    10: [10, 3],
    11: [10, 3],
  },
  /* the bars that show the cat and the cherry for the first time */
  first = ["cat", "cherry"];
let lazy = 0,
  lazyBars = 0;
for (const [c, { levels: row }] of chapters.entries())
  for (const b of row) {
    if (!most[c + 1] || first.includes(b.id) || !mine()) continue;
    let won = 0,
      stars = 0;
    for (const order of orders(b.guests.length))
      for (const direct of [false, true]) {
        const r = dice(order.join("").length * 7 + order[0] * 3 + 11),
          got = Array.from({ length: GAMES }, () => R.starsFor(b, straightAt(b, order, direct, r)));
        won = Math.max(won, got.filter((n) => n).length);
        stars = Math.max(stars, got.filter((n) => n === 3).length);
      }
    const [w, s] = most[c + 1];
    ok(won <= w && stars <= s, b.id, "is won by pushing straight at a guest", won, "of", GAMES, "three stars", stars);
    lazy += won;
    lazyBars++;
  }

/* ---------- the later bars: two more habits that must not be enough ---------- */
const start = ({ start: { x, y } }, q) => [Math.atan2(q.x - x, q.y - y), Math.hypot(q.x - x, q.y - y)];
for (const b of chapters.slice(6).flatMap((c) => c.levels)) {
  if (first.includes(b.id) || !mine()) continue;
  /* always at the nearest glass that would become a better one, whatever comes of it */
  let twin = 0,
    same = 0;
  for (let i = 0; i < GAMES; i++) {
    const r = dice(i * 7 + 2),
      s = R.begin(b);
    while (!s.over) {
      const k = b.glasses[s.pushed],
        fits = s.glasses.filter((q) => (q.k === R.CHERRY || k === R.CHERRY ? q.k !== k : q.k === k)),
        near = fits.map((q) => start(b, q)).sort((x, y) => x[1] - y[1])[0],
        [a, d] = near ?? start(b, { x: b.start.x, y: 150 });
      R.push(b, s, a + (r() - 0.5) * 0.05, Math.sqrt(2 * 62 * (d + 8)) / R.FAST);
      R.settle(b, s);
    }
    if (s.over === "done" && !s.left) twin++;
  }
  ok(twin <= 6, b.id, "is won by always pushing at the nearest equal one", twin, "of", GAMES);
  /* one push, again and again */
  for (let i = 0; i < 100; i++) {
    const r = dice(i * 17 + 5),
      a = (r() * 2 - 1) * 0.8,
      p = 0.4 + r() * 0.6,
      s = R.begin(b);
    while (!s.over) {
      R.push(b, s, a + (r() - 0.5) * 0.05, p + (r() - 0.5) * 0.03);
      R.settle(b, s);
    }
    if (s.over === "done" && !s.left) same++;
  }
  ok(same <= 10, b.id, "is won by the same push again and again", same, "of 100");
}

/* ---------- full tables: a long row is a joy, not the end of the bar ---------- */
let rows = 0;
for (const b of chapters.slice(9).flatMap((c) => c.levels)) {
  if (!mine()) continue;
  const r = dice(9);
  let shut = 0,
    lost = 0;
  for (let i = 0; i < 60; i++) {
    const s = R.begin(b);
    while (!s.over) {
      /* hard at a glass that stands there, whatever comes of it */
      const q = s.glasses[Math.floor(r() * s.glasses.length)] ?? { x: b.start.x, y: 150 },
        was = s.broken;
      s.bestRow = 0;
      R.push(b, s, start(b, q)[0] + (r() - 0.5) * 0.1, 0.5 + r() * 0.5);
      R.settle(b, s);
      ok(s.broken - was <= R.MOST, b.id, "one push costs", s.broken - was, "glasses");
      ok(s.pushed > 1 || s.over !== "broken", b.id, "is closed by the first push");
      if (s.bestRow > 4) rows++;
      if (s.bestRow > 4 && s.over === "broken" && !was) shut++;
    }
    if (s.over !== "done") lost++;
  }
  ok(!shut && lost >= 10, b.id, "careless pushes: closed by a row", shut, "lost", lost, "of 60");
}

/* ---------- the long evening ---------- */
let good = 0,
  blind = 0,
  evenings = 0;
for (let i = 1; i < 4; i++) {
  if (!mine()) continue;
  evenings++;
  const b = evening(i),
    s = R.begin(b),
    t = R.begin(b),
    r = dice(i);
  while (!s.over && s.pushed < 300) {
    R.push(b, s, ...think(b, s, { ...careful, tries: 120, again: 2 }, r));
    R.settle(b, s);
  }
  while (!t.over && t.pushed < 300) {
    R.push(b, t, (r() * 2 - 1) * 0.7, 0.3 + r() * 0.7);
    R.settle(b, t);
  }
  ok(s.over === "broken" && t.over === "broken", "an evening never ends", i, s.pushed, t.pushed);
  good += R.servedOf(s);
  blind += R.servedOf(t);
}
process.send({ rows, all, three, lazy, lazyBars, bars, good, blind, evenings });
process.disconnect();
if (bad) process.exitCode = 1;
