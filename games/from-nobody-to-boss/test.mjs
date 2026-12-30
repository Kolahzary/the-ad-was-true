// Wins every day twice, quickly and with the good deed, and lets people play who don't look ahead. "table" prints all days.
import { FACES } from "../../tools/faces.mjs";
import { TOP, begin, isBoss, later, moves, road, solve, stateKey, trip, walk } from "./src/rules.ts";
import { AD, chapters, days } from "./src/towns.ts";
import { PLACES, about, journey, lossOf, wont } from "./src/words.ts";

let bad = 0;
const ok = (yes, ...what) => {
  if (yes) return;
  bad++;
  console.error("BAD", ...what);
};
const cost = (w, s, i) => {
    const r = trip(w, s, i);
    return r.walk + r.wait + w.deals[i].t;
  },
  up = (w, i) => (w.deals[i].up ?? 0) + (i === TOP ? 50 : 0),
  net = (w, i) => (w.deals[i].coins ?? 0) - (w.deals[i].pay ?? 0),
  good = (w, i) => {
    const d = w.deals[i];
    return up(w, i) * 2 + (d.coins ?? 0) + (d.dress || d.friend ? 3 : 0) + (d.give || d.heart ? 2 : 0);
  };
/** People who take the best of the moment, whatever comes later. */
const LAZY = {
  nearest: (w, s, i) => -trip(w, s, i).walk - (i < s.at ? 0.1 : 0),
  "most levels": (w, s, i) => up(w, i) * 10 + net(w, i) - cost(w, s, i) * 0.1,
  "most coins": (w, s, i) => net(w, i) * 10 + up(w, i) - cost(w, s, i) * 0.1,
  quickest: (w, s, i) => -cost(w, s, i),
  "what closes": (w, s, i) => (w.deals[i].till ? 30 - w.deals[i].till : 0) + good(w, i) * 0.1,
  "best for the time": (w, s, i) => good(w, i) / (cost(w, s, i) + 0.5),
  "coins, then levels": (w, s, i) => (s.coins < 4 ? net(w, i) * 5 : up(w, i) * 5) - cost(w, s, i),
  "from the bottom up": (w, s, i) => -i,
};
const lazy = (w, f) => {
  let s = begin(w);
  const way = [];
  for (;;) {
    const l = moves(w, s);
    if (isBoss(s) || !l.length) return { s, way };
    const i = l.sort((a, b) => f(w, s, b) - f(w, s, a) || a - b)[0];
    way.push(i);
    s = trip(w, s, i).s;
  }
};
/** How often anything that is possible, one after the other, leads up there. */
const luck = (w) => {
  const memo = new Map(),
    go = (s) => {
      if (isBoss(s)) return [1, s.heart ? 1 : 0];
      const k = stateKey(s),
        old = memo.get(k);
      if (old) return old;
      const l = moves(w, s),
        r = [0, 0];
      for (const i of l) {
        const q = go(trip(w, s, i).s);
        r[0] += q[0] / l.length;
        r[1] += q[1] / l.length;
      }
      memo.set(k, r);
      return r;
    };
  return go(begin(w));
};
const pc = (x) => `${(x * 100).toFixed(1)}%`,
  table = [];
ok(
  days.length === 15 && new Set(days.map((d) => d.id)).size === 15 && new Set(days.map((d) => d.name)).size === 15,
  "fifteen days",
);
ok(
  chapters.every((c) => c.days.length === 3),
  "three in every chapter",
);
days.forEach((d, n) => {
  const w = d.town,
    s = begin(w),
    quick = solve(w, s, false),
    kind = solve(w, s, true);
  ok(w.deals.length === 9 && w.deals[TOP]?.id === "top", d.id, "no big house");
  ok(
    d.name.length <= 26 && d.before.length <= 96 && d.after.length <= 90,
    d.id,
    "too much text",
    d.name.length,
    d.before.length,
    d.after.length,
  );
  for (const [i, x] of w.deals.entries()) {
    if (!x) continue;
    ok(PLACES[x.id], d.id, "no name for", x.id);
    ok(about(x).length <= 62, d.id, "too much text", about(x));
    const r = trip(w, s, i);
    ok((r.no ? wont(w, i, r.no) : journey(x, r)).length > 5, d.id, "nothing to say", x.id, r.no);
  }
  ok(quick && kind, d.id, "it can't be won");
  if (!quick || !kind) return;
  for (const [a, heart] of [
    [quick, false],
    [kind, true],
  ]) {
    let q = s;
    for (const i of a.way) {
      const r = trip(w, q, i),
        before = JSON.stringify(q);
      ok(!r.no, d.id, "stuck at", i, r.no);
      ok(JSON.stringify(q) === before, d.id, "a step changes the past");
      q = r.s;
    }
    ok(isBoss(q) && (q.heart || !heart) && q.t <= w.dusk && q.level >= w.deals[TOP].lv, d.id, "not up there");
  }
  const l = luck(w),
    who = Object.entries(LAZY).map(([k, f]) => [k, lazy(w, f)]),
    boss = who.filter(([, r]) => isBoss(r.s)).map(([k]) => k),
    hearts = who.filter(([, r]) => isBoss(r.s) && r.s.heart).map(([k]) => k);
  for (const [k, r] of who) {
    if (isBoss(r.s)) continue;
    const t = lossOf(w, r.s, r.way);
    ok(t[1].length > 20 && t[1].length < 210 && !/undefined|NaN/.test(t[1]), d.id, k, "says", t[1]);
  }
  table.push([
    d.id,
    d.name,
    w.dusk - w.dawn,
    `${quick.way.length}/${kind.way.length}`,
    pc(l[0]),
    pc(l[1]),
    boss.join(", "),
  ]);
  if (n < 1) return;
  ok(!boss.length, d.id, "lazy people get up there:", boss);
  ok(!hearts.length, d.id, "lazy people do it with a heart:", hearts);
  ok(l[0] < 0.18 && l[1] < 0.09, d.id, "too easy by chance", l);
  if (n > 1) ok(l[0] < 0.12 && l[1] < 0.05, d.id, "too easy by chance", l);
  /* whatever is special about the day has to matter: without it somebody without a plan gets there more often, or sooner */
  const other = (change) => {
    const q = structuredClone(w);
    change(q);
    const m = luck(q),
      a = solve(q, begin(q), true);
    return m[0] + m[1] > (l[0] + l[1]) * 1.15 || !a || a.t < kind.t;
  };
  if (w.rival)
    ok(
      other((q) => delete q.rival),
      d.id,
      "Victor doesn't matter",
    );
  if (w.deals.some((x) => x?.dirty) && w.deals.some((x) => x?.dress === "coat"))
    ok(
      other((q) => q.deals.forEach((x) => x && delete x.dirty)),
      d.id,
      "the dirt doesn't matter",
    );
  if (w.deals.some((x) => x?.till || x?.from))
    ok(
      other((q) => q.deals.forEach((x) => x && (delete x.till, delete x.from))),
      d.id,
      "the hours don't matter",
    );
  if (w.deals.filter((x) => x?.give && !x.take).length > 1)
    ok(
      other((q) => (q.deals[q.deals.findIndex((x) => x?.give && !x.take)].friend = true)),
      d.id,
      "the hands don't matter",
    );
  if (w.stairs.length) {
    const q = { ...w, stairs: [] },
      a = solve(q, begin(q), true);
    const b = solve(q, begin(q), false),
      m = luck(q);
    ok(
      !a || a.t > kind.t || !b || b.t > quick.t || Math.abs(m[0] - l[0]) > l[0] * 0.05,
      d.id,
      "the stairs are only there to be looked at",
    );
  }
});
/* the rules, one by one */
{
  const w = {
      stairs: [[0, 5]],
      start: 0,
      dawn: 6,
      dusk: 20,
      coins: 0,
      deals: [
        { id: "post", t: 0, give: "letter" },
        { id: "crates", t: 2, coins: 4, hands: true },
        { id: "baker", t: 0, give: "bread" },
        { id: "tailor", t: 1, pay: 4, dress: "coat" },
        { id: "pigs", t: 1, coins: 1, hands: true, dirty: true },
        { id: "bath", t: 1, wash: true, till: 12 },
        { id: "dinner", t: 1, wear: "coat", up: 2, from: 18 },
        { id: "cart", t: 1, friend: true },
        { id: "top", t: 0, lv: 3 },
      ],
    },
    s = begin(w),
    go = (...l) => l.reduce((q, i) => (ok(!trip(w, q, i).no, "rules", l, i, trip(w, q, i).no), trip(w, q, i).s), s);
  ok(walk(w, 0, 5) === 1 && walk(w, 0, 6) === 2 && walk(w, 0, 8) === 4 && walk(w, 8, 0) === 4, "stairs are shorter");
  ok(road(w, 0, 4).join() === "5,4", "the way over the stairs", road(w, 0, 4));
  ok(trip(w, go(0), 1).no === "hands" && trip(w, go(0), 2).no === "hands", "two hands");
  ok(!trip(w, go(7, 0), 2).no && trip(w, go(7, 0), 1).no === "hands", "four hands");
  ok(trip(w, s, 3).no === "coins" && trip(w, s, 8).no === "level" && trip(w, s, 6).no === "wear", "not yet");
  const c = go(1, 3);
  ok(c.coat === "clean" && c.coins === 0 && c.t === 6 + 1 + 2 + 2 + 1, "a coat", c.t);
  ok(trip(w, c, 6).wait === 3 && trip(w, c, 6).s.t === 19, "waiting for the evening", trip(w, c, 6).wait);
  const d = go(1, 3, 4);
  ok(d.coat === "dirty" && trip(w, d, 6).no === "dirty" && trip(w, d, 5).no === "shut", "a dirty coat");
  ok(trip(w, go(1), 1).no === "done", "only once");
  /* Victor: he takes what he wants in that order, and what somebody else had first he leaves out */
  const v = { ...w, rival: { at: 2, wants: [1, 4] } },
    q = later(v, begin(v), 3);
  ok(q.gone === 1 << 1 && q.rat === 1, "he carries the crates", q);
  const e = trip(v, begin(v), 1);
  ok(!e.no, "whoever is there at the same hour is first");
  ok(later(v, e.s, 0).gone === 0 && e.s.rat !== 1, "and he goes on", e.s.rat);
  ok(later(v, begin(v), 9).gone === (1 << 1) + (1 << 4), "one after the other", later(v, begin(v), 9));
}
/* what the advert does */
{
  const at = (id) => AD.deals.findIndex((d) => d?.id === id);
  let s = begin(AD);
  for (const id of ["tailor", "pigs"]) (ok(!trip(AD, s, at(id)).no, "the ad", id), (s = trip(AD, s, at(id)).s));
  ok(trip(AD, s, at("dinner")).no === "dirty", "he is not thrown out");
}
{
  const { now, changed } = JSON.parse(await FACES("from-nobody-to-boss"));
  ok(!changed.length && Object.keys(now).length === 15, "faces", changed);
}
if (process.argv.includes("table"))
  for (const r of table)
    console.log(r[0], r[1].padEnd(26), `${r[2]} h`, r[3], r[4].padStart(6), r[5].padStart(6), r[6]);
console.log(
  `15 days, by chance ${table
    .slice(1)
    .map((r) => r[4])
    .join(" ")}`,
);
if (bad) {
  console.error(`${bad} problems`);
  process.exit(1);
}
