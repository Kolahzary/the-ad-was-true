// Simulated players in every bar, and the rules one by one.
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
ok(new Set(levels.map((l) => l.id)).size === 30 && chapters.length === 6, "30 bars in 6 chapters");
let all = 0,
  three = 0;
for (const b of levels) {
  const top = Math.max(...b.guests.flatMap((g) => g.want)),
    need = b.guests.flatMap((g) => g.want).reduce((a, k) => a + 2 ** (k - 1), 0),
    have = b.glasses.reduce((a, k) => a + 2 ** (k - 1), 0) + (b.there ?? []).reduce((a, t) => a + 2 ** (t[2] - 1), 0);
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
    if (s.over === "done") won++;
    if (R.starsFor(b, s) === 3) three++;
  }
  all += won;
  ok(won >= 2, b.id, "is too hard for a careful hand", won, "of", RUNS);
  let luck = 0;
  for (let i = 0; i < 60; i++) if (play(b, R.begin(b), null, dice(i * 13 + 1)).s.over === "done") luck++;
  ok(luck <= 21, b.id, "is won by pushing anyhow", luck, "of 60");
}
const n = levels.length * RUNS;
ok(all / n > 0.85, "a careful hand fails too often", all, "of", n);
ok(three / n > 0.4 && three / n < 0.98, "three stars are too rare or too cheap", three, "of", n);

/* ---------- always straight at a guest, without a look at the glass: no way through the later bars ---------- */
const GAMES = 20,
  /* of 20 games with the best order of guests: how many may serve everybody, how many may get three stars */
  most = { 3: [14, 5], 4: [10, 3], 5: [10, 2], 6: [10, 2] },
  /* the bar that shows the cat for the first time */
  first = ["cat"];
let lazy = 0,
  lazyBars = 0;
for (const [c, { levels: bars }] of chapters.entries())
  for (const b of bars) {
    if (!most[c + 1] || first.includes(b.id)) continue;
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

/* ---------- the long evening ---------- */
let good = 0,
  blind = 0;
for (let i = 1; i < 4; i++) {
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
ok(good > blind * 3 && good > 40, "a careful hand isn't better in the long evening", good, blind);
if (bad) process.exit(1);
console.log(
  `slide-the-glass ok: ${levels.length} bars, a careful hand serves everybody in ${Math.round((all / n) * 100)}% (three stars ${Math.round((three / n) * 100)}%), always straight at a guest ${Math.round((lazy / lazyBars / GAMES) * 100)}% from chapter 3 on, long evening ${Math.round(good / 3)} guests, blind ${Math.round(blind / 3)}`,
);
