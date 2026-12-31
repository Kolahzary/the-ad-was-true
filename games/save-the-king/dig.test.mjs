// The levels under the board: what runs, runs as it should, and every level can be won, but not by matching just anything.
// node dig.test.mjs          everything
// node dig.test.mjs table    how often each kind of player wins each level
import { build } from "esbuild";
process.chdir(import.meta.dirname);
const { outputFiles } = await build({
  stdin: { contents: `export * from "./src/dig"; export * from "./src/dig-levels";`, resolveDir: "." },
  bundle: true,
  format: "esm",
  write: false,
});
const { digIn, digMove, digMoves, digs, loose, roomOf, same, setsIn, taken, wayOut } = await import(
  `data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString("base64")}`
);
const W = 7,
  H = 6,
  N = W * H,
  table = process.argv[2] === "table",
  levels = digs.flatMap((c) => c.levels);
let bad = 0;
const fail = (...t) => {
  if (bad++ < 12) console.log("BAD", ...t);
};
const dice = (n) => () => {
  n = (n + 0x6d2b79f5) | 0;
  let t = Math.imul(n ^ (n >>> 15), 1 | n);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/* ---------- what must be true of anything that runs, on any holes ---------- */
const runsRight = (l, s) => {
  const sources = [];
  for (const t of l.tanks) {
    if (s.made < (t.opens ?? 0)) continue;
    for (let x = t.from; x <= t.to; x++)
      if (s.cells[x] === ".") {
        if (s.wet[x] !== t.stuff) return `dry under the tank at ${x}`;
        sources.push(x);
      }
  }
  const seen = new Set(sources);
  for (const i of seen)
    for (const j of [i - W, i + W, i % W ? i - 1 : -1, i % W < W - 1 ? i + 1 : -1])
      if (j >= 0 && j < N && s.wet[j] === s.wet[i]) seen.add(j);
  for (let i = 0; i < N; i++) {
    const q = s.wet[i],
      x = i % W;
    if (!q) continue;
    if (!seen.has(i)) return `wet from nowhere at ${i}`;
    if (s.cells[i] !== ".") return `wet inside something at ${i}`;
    if (i >= N - W) {
      if (!s.out.some((o) => o.col === x && o.stuff === q)) return `stops above the room at ${i}`;
      continue;
    }
    if (s.cells[i + W] === "." && s.wet[i + W] !== q) return `hangs in the air at ${i}`;
    if (s.cells[i + W] !== ".")
      for (const d of [-1, 1])
        if (x + d >= 0 && x + d < W && s.cells[i + d] === "." && s.wet[i + d] !== q) return `a wall of water at ${i}`;
  }
  return "";
};
for (let k = 0; k < 20000; k++) {
  const r = dice(k),
    p = 0.25 + r() * 0.5,
    from = (r() * W) | 0,
    two = k % 2 && from > 1,
    tanks = [{ stuff: "water", from, to: from + ((r() * (W - from)) | 0) }];
  if (two) tanks.push({ stuff: "lava", from: 0, to: (r() * (from - 1)) | 0 });
  const l = {
      dug: [Array.from({ length: N }, () => (r() < p ? "." : "#")).join("")],
      tanks,
      rooms: [{ what: "fire", w: W }],
      moves: 9,
    },
    s = digIn(l),
    why = runsRight(l, s);
  if (why) fail("random holes", k, why, s.cells.join("").match(/.{7}/g).join("/"));
}

/* ---------- lazy players, and one who thinks two moves ahead ---------- */
const wanted = (l, s, n) =>
  s.free.includes(n) ? null : l.rooms[n].what === "fire" ? "water" : l.rooms[n].what === "ice" ? "lava" : null;
const keysAt = (l, s) => [...Array(W).keys()].filter((x) => wanted(l, s, roomOf(l, x)));
const best = (ms, f, r) => {
  let b = ms[0],
    v = -1e9;
  for (const m of ms) {
    const w = f(m) + r() * 0.01;
    if (w > v) [v, b] = [w, m];
  }
  return b;
};
const after = (l, s, m) => {
  const q = same(s);
  digMove(l, q, m);
  return q;
};
const HABITS = {
  anything: (l, s, ms, r) => ms[(r() * ms.length) | 0],
  top: (l, s, ms, r) => best(ms, (m) => -Math.min(...taken(s, m).gone), r),
  bottom: (l, s, ms, r) => best(ms, (m) => Math.min(...taken(s, m).gone), r),
  most: (l, s, ms, r) => best(ms, (m) => taken(s, m).gone.size, r),
  "over a key": (l, s, ms, r) => {
    const keys = keysAt(l, s);
    return best(
      ms,
      (m) => -[...taken(s, m).gone].reduce((a, i) => a + Math.min(...keys.map((x) => Math.abs(x - (i % W)))), 0),
      r,
    );
  },
  "not onto him": (l, s, ms, r) => {
    const ok = ms.filter((m) => !["water", "lava"].includes(after(l, s, m).over));
    return HABITS.anything(l, s, ok.length ? ok : ms, r);
  },
};
const worth = (l, s) => {
  if (s.over) return s.over === "won" ? 100 : -50;
  let v = s.free.length * 14 + Math.min(8, digMoves(s).length) * 0.35;
  l.rooms.forEach((_, n) => {
    const stuff = wanted(l, s, n);
    if (!stuff) return;
    const cols = [...Array(W).keys()].filter((x) => roomOf(l, x) === n);
    let far = 0;
    s.wet.forEach((w, i) => {
      if (w === stuff)
        far = Math.max(far, ((i / W) | 0) + 1 - Math.min(...cols.map((x) => Math.abs(x - (i % W)))) * 0.8);
    });
    v += far * 1.6;
  });
  for (let x = 0; x < W; x++)
    if (l.rooms[roomOf(l, x)].what === "king") for (let y = H - 1; y >= 0 && s.cells[y * W + x] === "."; y--) v -= 0.7;
  return v;
};
/** Sees four of five moves, two deep, and doesn't judge them exactly. */
const thinks = (l, s, ms, r) =>
  best(
    ms.filter(() => r() < 0.8).concat(ms[0]),
    (m) => {
      const a = after(l, s, m);
      let v = worth(l, a);
      if (!a.over)
        v = v * 0.35 + 0.65 * Math.max(-40, ...digMoves(a).map((k) => (r() < 0.8 ? worth(l, after(l, a, k)) : -40)));
      return v + r() * 2.2;
    },
    r,
  );
const share = (l, how, rounds) => {
  let won = 0;
  for (let n = 0; n < rounds; n++) {
    const r = dice(n * 91 + 3),
      s = digIn(l);
    while (!s.over) {
      digMove(l, s, how(l, s, digMoves(s), r));
      const why = runsRight(l, s);
      if (why) fail(l.id, why);
    }
    if (s.over === "won") won++;
  }
  return won / rounds;
};

/* ---------- the levels ---------- */
if (levels.length !== 10 || new Set(levels.map((l) => l.id)).size !== 10) fail("ten levels, each with its own name");
const all = [];
levels.forEach((l, n) => {
  const s = digIn(l),
    k = `${12 + ((n / 5) | 0)}-${(n % 5) + 1}`;
  if (l.dug.length !== H || l.dug.some((r) => !/^[byrgpBYRGP#.]{7}$/.test(r))) fail(k, "the board");
  if (l.rooms.reduce((a, r) => a + r.w, 0) !== W) fail(k, "the rooms");
  if (l.rooms.filter((r) => r.what === "king").length !== 1) fail(k, "there is one king");
  if (setsIn(s.cells).length) fail(k, "three in a row at the start");
  if (s.over) fail(k, "over before it starts");
  for (const [a, b] of l.way) {
    if (s.over) fail(k, "the way out goes on after the end");
    if (a !== b && !loose(s, a, b)) fail(k, "the way out moves a hole");
    digMove(l, s, { a, b });
  }
  if (s.over !== "won") fail(k, "the way out leads nowhere", s.over);
  if (l.way.length !== l.stars[0] || l.stars[1] <= l.stars[0] || l.moves < l.stars[1]) fail(k, "the stars");
  /* there is no shorter way than the one for three stars */
  const short = wayOut({ ...l, moves: l.stars[0] - 1 }, { ...digIn(l), left: l.stars[0] - 1 }, 1e6);
  if (short) fail(k, "a shorter way", JSON.stringify(short));
  const lazy = Object.entries(HABITS).map(([name, how]) => [name, share(l, how, 40)]),
    clever = share(l, thinks, 20);
  all.push(clever);
  if (table)
    console.log(
      k,
      l.id.padEnd(12),
      `${l.stars[0]} of ${l.moves} moves, thinks ${Math.round(clever * 100)}%`,
      lazy.map(([a, b]) => `${a} ${Math.round(b * 100)}`).join(", "),
    );
  if (clever < 0.3) fail(k, "too hard for somebody who thinks two moves ahead", clever);
  for (const [name, w] of lazy) if (w > (n ? 0.2 : 0.7)) fail(k, `won by matching ${name}`, w);
});
if (all[0] < 0.8) fail("the first one is too hard", all[0]);
console.log(
  bad
    ? "save-the-king: FAILED under the board"
    : `save-the-king: 10 levels under the board, thinking ahead wins ${Math.round((all.reduce((a, b) => a + b) / all.length) * 100)}%`,
);
process.exit(bad ? 1 : 0);
