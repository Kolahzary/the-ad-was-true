// The board, the refills and the clock are right, and simulated players show that every level can be won and that colour matters.
// node test.mjs          everything, shared out over half the cores
// node test.mjs table    how often each kind of player wins each level, for balancing
import { build } from "esbuild";
import { mkdirSync, rmSync } from "node:fs";
import { availableParallelism } from "node:os";
import { begin, parts, through } from "../../tools/parts.mjs";
process.chdir(import.meta.dirname);
const [, , share, of, lib] = process.argv;
if (lib === undefined) {
  const file = `./node_modules/.cache/king-${process.pid}.mjs`,
    n = Math.max(1, Math.min(8, availableParallelism() >> 1));
  mkdirSync("node_modules/.cache", { recursive: true });
  await build({
    stdin: {
      contents: `export * from "./src/rules"; export * from "./src/levels"; export * from "./src/players";`,
      resolveDir: ".",
    },
    bundle: true,
    format: "esm",
    platform: "node",
    outfile: file,
  });
  const { rows, faults, failed } = await parts(n, [file, share ?? ""]);
  rmSync(file);
  if (failed || share === "table")
    console.log(
      rows
        .sort()
        .map((r) => r.slice(3))
        .join("\n"),
    );
  if (faults.length) console.log(faults.join("\n"));
  console.log(failed ? "save-the-king: FAILED" : "save-the-king: 55 levels are right, and the right colour wins them");
  process.exit(failed ? 1 : 0);
}
const K = await import(lib),
  { W, H, N, HZ, BOARDS, levels, chapters, Rescue, playGame, movesOf, groupsOf, CURE, DANGERS, HALF } = K;
let bad = 0;
const say = (n, t) => console.log(String(n).padStart(2, "0") + " " + t),
  fail = (n, ...t) => {
    bad++;
    say(n, "BAD " + t.map((x) => (typeof x === "string" ? x : JSON.stringify(x))).join(" "));
  };

/* ---------- the board again, written separately and without thinking about speed ---------- */
const line = (c, a, b, d) => c[a] && c[a] === c[b] && c[b] === c[d];
const matched = (c) => {
  const s = new Set();
  for (let i = 0; i < N; i++) {
    if (i % W < W - 2 && line(c, i, i + 1, i + 2)) [i, i + 1, i + 2].forEach((j) => s.add(j));
    if (i < N - 2 * W && line(c, i, i + W, i + 2 * W)) [i, i + W, i + 2 * W].forEach((j) => s.add(j));
  }
  return s;
};
const colours = (g) => g.cells.map((p) => p.c);
const lies = (p) => p.kind === "thing" || p.kind === "bomb";
/** All swaps that make a match or use a jester, and all barrels, by trying each one. */
const tryAll = (g) => {
  const out = new Set(),
    stuck = (p) => p.ice || p.kind === "stone";
  g.cells.forEach((p, i) => {
    if (p.kind === "barrel" && !p.ice) out.add(i + "," + i);
    for (const j of [i + 1, i + W]) {
      if (j >= N || (j === i + 1 && i % W === W - 1) || stuck(p) || stuck(g.cells[j])) continue;
      const c = colours(g);
      [c[i], c[j]] = [c[j], c[i]];
      /* the jester only goes with colours */
      if ((p.kind === "jester" && lies(g.cells[j])) || (g.cells[j].kind === "jester" && lies(p))) continue;
      if (p.kind === "jester" || g.cells[j].kind === "jester" || matched(c).size) out.add(i + "," + j);
    }
  });
  return out;
};
/** The colours those moves put to work, again without asking the rules. */
const helped = (g, moves) => {
  const out = new Set();
  for (const m of moves) {
    const [a, b] = m.split(",").map(Number);
    if (a === b) {
      out.add(g.cells[a].c);
      continue;
    }
    if (g.cells[a].kind === "jester" || g.cells[b].kind === "jester") {
      out.add(g.cells[a].c);
      out.add(g.cells[b].c);
      continue;
    }
    const c = colours(g);
    [c[a], c[b]] = [c[b], c[a]];
    for (const i of matched(c)) out.add(c[i]);
  }
  return out;
};
/** What he needs: the open step and every danger that counts, or only the dangers that are close to killing him. */
const wanted = (g) => {
  /* some late levels lack a colour on purpose; what stops the danger there is another danger */
  const here = (c) => g.level.colours.includes(c),
    near = DANGERS.filter((d) => g.danger[d] >= 0.6)
      .map((d) => CURE[d])
      .filter(here);
  if (near.length) return near;
  const all = [...DANGERS.filter((d) => g.danger[d] > 0.15).map((d) => CURE[d]), g.level.goals[g.step]?.c].filter(here);
  return all.length ? all : g.level.colours;
};
const same = (a, b) => a.size === b.size && [...a].every((x) => b.has(x));
/** Watches a game tick by tick and checks every step of it. */
const guard = (n, name) => {
  let was = null;
  return (g) => {
    if (g.cells.length !== N || g.cells.some((p) => !p) || new Set(g.cells.map((p) => p.id)).size !== N)
      return fail(n, name, "a hole or a double piece");
    for (const d of DANGERS) {
      const v = g.danger[d];
      if (v !== undefined && !(v >= 0 && v <= 1)) fail(n, name, d, v);
    }
    for (const e of g.events) {
      if (e.e === "ready" || e.e === "mix" || e.e === "nudge") {
        const set = matched(colours(g)),
          moves = tryAll(g),
          mine = new Set(movesOf(g.cells).map((m) => m.a + "," + m.b));
        if (set.size) fail(n, name, "came to rest with a match on the board");
        if (g.cells.some((p, i) => i >= N - W && lies(p)) && !g.outcome)
          fail(n, name, "something lies at the bottom and did not fall out");
        if (!same(moves, mine)) fail(n, name, "the list of moves is wrong", [...moves], [...mine]);
        if (!moves.size) fail(n, name, "no move left");
        if ((was?.phase === "fall" || e.e !== "ready") && !g.outcome) {
          const h = helped(g, moves);
          /* something to bring down helps as well, whatever the colour */
          if (!g.level.things && !wanted(g).some((c) => h.has(c))) fail(n, name, "no move that helps");
        }
      }
      if (e.e === "pop" && e.power <= 0) fail(n, name, "a match worth nothing");
    }
    if (g.phase === "fall" && was?.phase === "pop") {
      /* column by column: what was not taken is still there in the same order, new pieces are on top, and each fell exactly to its place */
      for (let x = 0; x < W; x++) {
        const now = Array.from({ length: H }, (_, y) => g.cells[y * W + x]),
          before = Array.from({ length: H }, (_, y) => was.cells[y * W + x]),
          kept = now.filter((p) => before.some((q) => q.id === p.id)).map((p) => p.id),
          order = before.filter((q) => kept.includes(q.id)).map((q) => q.id);
        if (JSON.stringify(kept) !== JSON.stringify(order)) fail(n, name, "pieces changed order while falling");
        now.forEach((p, y) => {
          const from = before.findIndex((q) => q.id === p.id);
          if (from >= 0 && p.drop !== y - from) fail(n, name, "fell the wrong distance");
          if (p.c && !g.level.colours.includes(p.c)) fail(n, name, "a colour this level does not have", p.c);
        });
        for (const q of before) {
          const gone = !kept.includes(q.id),
            hit = was.gone.has(q.id);
          if (gone !== hit) fail(n, name, gone ? "a piece vanished" : "a matched piece stayed");
        }
      }
    }
    was = { phase: g.phase, cells: g.cells, gone: new Set([...(g.popping?.gone ?? [])].map((i) => g.cells[i].id)) };
  };
};
const print = (g) =>
  JSON.stringify([
    g.cells.map((p) => [p.id, p.c, p.kind, p.ice]),
    g.danger,
    g.step,
    g.left,
    g.ticks,
    g.phase,
    g.at,
    g.outcome,
    g.moves,
  ]);

const name = (l, n) => `${n} ${l.id}`;
begin(levels.map(name).filter((_, n) => n % of === +share));
if (+share === 0) {
  /* small boards with a known answer */
  const L = (board, extra = {}) => ({
    id: "t",
    name: "t",
    colours: ["blue", "yellow", "red", "green"],
    goals: [{ c: "yellow", n: 99 }],
    dangers: {
      fire: { from: 0.5, rate: 0.001 },
      water: { from: 0.5, rate: 0.001 },
      frost: { from: 0.5, rate: 0.001 },
      roof: { from: 0.5, rate: 0.001 },
    },
    stars: [1, 2],
    board,
    ...extra,
  });
  const base = ["gygygyg", "ygygygy", "rbrbrbr", "brbrbrb", "gygygyg", "ygygygy"],
    set = (rows) => base.map((r, i) => rows[i] ?? r);
  const settle = (g) => {
    let n = 0;
    const seen = [];
    do {
      g.tick();
      seen.push(...g.events.splice(0));
    } while (g.phase !== "idle" && n++ < 2000);
    return seen;
  };
  const until = (g) => {
    for (let n = 0; n < 40 && !g.popping; n++) g.tick();
  };
  const near = (a, b) => Math.abs(a - b) < 0.004,
    first = (ev) => ev.find((e) => e.e === "pop");
  const act = (rows, a, b, c, n, made) => {
    const g = new Rescue(L(set(rows))),
      d = { ...g.danger };
    if (!g.swap(a, b)) fail(0, "swap refused", rows);
    until(g);
    const p = first(g.events);
    if (p?.c !== c || p?.power !== n) fail(0, "expected", c, n, "got", p ?? null);
    const now = { ...g.danger };
    const ev = settle(g);
    if (made && !ev.some((e) => e.e === "made" && e.kind === made)) fail(0, "no", made);
    return { d, now, g };
  };
  {
    const { d, now, g } = act({ 0: "bbgbygy", 1: "ygygygy" }, 2, 3, "blue", 3);
    if (!near(d.fire - now.fire, 0.15) || !near(now.water - d.water, 0.054) || !near(now.roof, d.roof))
      fail(0, "blue does the wrong thing", d, now);
    if (g.moves !== 1) fail(0, "moves", g.moves);
  }
  {
    const { d, now } = act({ 0: "rrgrygy" }, 2, 3, "red", 3);
    if (!near(d.frost - now.frost, 0.15) || !near(now.fire - d.fire, 0.078))
      fail(0, "red does the wrong thing", d, now);
  }
  {
    const { d, now } = act({ 0: "ggygbyb" }, 2, 3, "green", 3);
    if (!near(d.water - now.water, 0.15)) fail(0, "green does the wrong thing", d, now);
  }
  {
    const { d, now, g } = act({ 0: "yygybgb" }, 2, 3, "yellow", 3);
    if (g.left > 96 || !near(d.fire, now.fire)) fail(0, "yellow does the wrong thing", g.left, d, now);
  }
  act({ 0: "bbgbbyg", 1: "ygbgygy" }, 2, 9, "blue", 8, "jester");
  act({ 0: "bbgbygy", 1: "ygbgygy" }, 2, 9, "blue", 5, "barrel");
  {
    const g = new Rescue(L(set({}))),
      a = print(g);
    if (movesOf(g.cells).some((m) => m.a === 0 && m.b === 1)) fail(0, "a useless swap counts as a move");
    g.swap(0, 1);
    settle(g);
    if (JSON.stringify(g.cells.map((p) => p.c)) !== JSON.stringify(JSON.parse(a)[0].map((p) => p[1])) || g.moves)
      fail(0, "a swap without a match must go back");
    if (g.swap(0, 2) || g.swap(6, 7)) fail(0, "swapped pieces that are not neighbours");
  }
  {
    const g = new Rescue(L(set({})));
    g.cells[16] = { ...g.cells[16], kind: "barrel" };
    const c = g.cells[16].c;
    if (!g.tap(16)) fail(0, "barrel does not go off");
    const p = first(g.events);
    if (p.c !== c || p.power !== 10 || g.popping.gone.size !== 9) fail(0, "barrel", p);
  }
  {
    const g = new Rescue(L(set({})));
    g.cells[16] = { ...g.cells[16], kind: "jester", c: null };
    const c = g.cells[17].c,
      n = g.cells.filter((p) => p.c === c).length;
    g.swap(16, 17);
    until(g);
    const p = first(g.events) ?? {};
    if (p.c !== c || p.power !== n * 2 || g.popping.gone.size !== n + 1) fail(0, "jester", p);
  }
  {
    const g = new Rescue(L(set({ 0: "bbgbygy" })));
    g.cells[7] = { ...g.cells[7], ice: true };
    g.cells[8] = { ...g.cells[8], kind: "stone", c: null };
    if (g.swap(7, 14) || g.swap(8, 9)) fail(0, "ice or stone can be moved");
    const ice = g.cells[7].id,
      stone = g.cells[8].id;
    g.swap(2, 3);
    settle(g);
    if (g.cells.find((p) => p.id === ice)?.ice || g.cells.some((p) => p.id === stone))
      fail(0, "a match next to ice or stone must break it");
  }
  {
    const g = new Rescue(L(set({ 0: "bbgbygy" })));
    g.swap(2, 3);
    g.tick();
    const [p, q] = [g.cells[35].id, g.cells[36].id];
    g.swap(35, 36);
    const ev = settle(g);
    settle(g);
    if (ev.filter((e) => e.e === "swap" || e.e === "no").length + 0 < 1 || g.cells[35].id !== p || g.cells[36].id !== q)
      fail(0, "a swap made too early must wait, then go back");
  }
  /* every way to lose */
  for (const d of DANGERS) {
    const g = new Rescue({
      ...levels[0],
      colours: ["blue", "yellow", "red", "green", "purple"],
      dangers: { [d]: { from: 0.9, rate: 0.05 } },
    });
    while (!g.outcome && g.ticks < 6000) g.tick();
    if (g.outcome?.won !== false || g.outcome.cause !== d) fail(0, "no loss by", d);
  }
  /* levels bring one new thing at a time, and never a danger, a goal or a colour that was not explained */
  const told = new Set();
  for (const l of levels) {
    if ((l.fresh ?? []).length > (l === levels[0] ? 2 : 1)) fail(0, l.id, "explains too much at once");
    (l.fresh ?? []).forEach((f) => told.add(f));
    for (const d of Object.keys(l.dangers)) {
      if (!told.has(CURE[d])) fail(0, l.id, d, "was never explained");
      const other = { fire: "drown", frost: "warm", water: "chill" }[d];
      if (!l.colours.includes(CURE[d]) && !l.ties?.includes(other) && !l.fresh?.includes("count"))
        fail(0, l.id, d, "cannot be stopped");
    }
    for (const g of l.goals)
      if (!g.melt && !g.drop && !g.blow && !l.colours.includes(g.c)) fail(0, l.id, "goal without its colour");
    for (const t of l.ties ?? []) if (!told.has(t)) fail(0, l.id, t, "was never explained");
    for (const [has, word] of [
      [l.still, "still"],
      [l.dragon, "dragon"],
      [l.chain, "chain"],
      [l.goals.some((g) => g.big), "big"],
      [l.goals.some((g) => g.melt), "melt"],
      [l.things?.some((t) => t.kind === "thing"), "thing"],
      [l.things?.some((t) => t.kind === "bomb"), "bomb"],
      [l.goals.some((g) => g.blow), "wall"],
    ])
      if (has && !told.has(word)) fail(0, l.id, word, "was never explained");
    const bags = l.things?.filter((t) => t.kind === "thing").length ?? 0,
      asked = l.goals.reduce((a, g) => a + (g.drop ? g.n : 0), 0);
    if (bags !== asked) fail(0, l.id, "asks for", asked, "things and has", bags);
    if (
      new Set((l.things ?? []).filter((t) => !t.later).map((t) => t.y * W + t.x)).size !==
      (l.things ?? []).filter((t) => !t.later).length
    )
      fail(0, l.id, "two things in one place");
    if (l.icy && !told.has("ice")) fail(0, l.id, "ice");
    if (l.stony && !told.has("stone")) fail(0, l.id, "stone");
    if (l.dangers.fire && l.dangers.water && !told.has("spill")) fail(0, l.id, "spill");
  }
  if (levels.length !== 55 || new Set(levels.map((l) => l.id)).size !== 55) fail(0, "levels", levels.length);
  if (levels.some((l, i) => !!l.still !== i > 24)) fail(0, "the first 25 levels have a clock, the others do not");
  if (levels.some((l, i) => !!l.things !== i > 39)) fail(0, "only the last 15 levels have something among the pieces");

  /* the levels without a clock */
  const S = (extra, rows = {}) => {
      const g = new Rescue({ ...L(set(rows), { still: true, ...extra }) });
      return g;
    },
    calm = { fire: { from: 0.4, rate: 0.1 }, water: { from: 0.1, rate: 0.1 } },
    rest = (g) => {
      const seen = settle(g);
      g.tick();
      return [...seen, ...g.events.splice(0)];
    },
    /* on this board b, y, r and g each have one match of three at the top left */
    three = (c) => ({ 0: { b: "bbgbygy", y: "yygybgb", r: "rrgrygy", g: "ggygbyb" }[c] });
  {
    const g = S({ dangers: calm }, three("y")),
      d = { ...g.danger };
    for (let i = 0; i < 1200; i++) g.tick();
    if (g.outcome || g.danger.fire !== d.fire || g.danger.water !== d.water)
      fail(0, "still: something moved by itself");
    g.swap(0, 1);
    rest(g);
    if (g.danger.fire !== d.fire || g.moves) fail(0, "still: a swap without a match must cost nothing");
    g.swap(2, 3);
    rest(g);
    const by = 1 + K.LATER;
    if (g.moves !== 1 || !near(g.danger.fire, 0.4 + 0.1 * by) || !near(g.danger.water, 0.1 + 0.1 * by))
      fail(0, "still: one step for one move", g.danger);
    if (g.left !== 96) fail(0, "still: only the player's own match counts", g.left);
  }
  /* what one move does with every rule, from the danger before it */
  const after = (extra, c) => {
    const g = S(extra, three(c)),
      moved = g.swap(2, 3),
      ev = rest(g);
    if (!moved) fail(0, "still: no move", extra);
    return { g, ev, d: g.danger };
  };
  const both = (a, b) => ({ [a[0]]: { from: a[1], rate: 0.1 }, [b[0]]: { from: b[1], rate: 0.1 } });
  for (const [tie, a, b] of [
    ["drown", "water", "fire"],
    ["warm", "fire", "frost"],
    ["chill", "frost", "water"],
  ])
    for (const [from, on] of [
      [HALF - 0.02, false],
      [HALF, true],
    ]) {
      const t = after({ ties: [tie], dangers: both([a, from], [b, 0.4]) }, "y").d[b],
        plain = after({ dangers: both([a, from], [b, 0.4]) }, "y").d[b];
      if (!(plain > 0.45) || (on ? t > 0.401 : t !== plain)) fail(0, "tie", tie, from, t);
    }
  {
    const tub = (w, r) =>
      after({ ties: ["tub"], dangers: { water: { from: w, rate: 0.05 }, roof: { from: r, rate: 0.05 } } }, "y").g
        .outcome;
    if (tub(0.4, 0.4) || tub(0.5, 0.45)?.cause !== "pinned") fail(0, "tub");
    const melt = (f) =>
      after({ goals: [{ c: "red", n: 12, melt: true }], dangers: { fire: { from: f, rate: 0.05 } } }, "y").g.left;
    if (melt(0.4) !== 12 || melt(0.6) !== 9) fail(0, "melt", melt(0.4), melt(0.6));
    if (after({ goals: [{ c: "red", n: 12, melt: true }], dangers: {} }, "r").g.left !== 12)
      fail(0, "red pieces must not thaw the block of ice");
    if (after({ goals: [{ c: "yellow", n: 20, big: true }], dangers: {} }, "y").g.left !== 20)
      fail(0, "three keys must not move the big lock");
    const four = S({ goals: [{ c: "yellow", n: 20, big: true }], dangers: {} }, { 0: "yygyybg", 1: "ygyrbgb" });
    four.swap(2, 9);
    rest(four);
    if (four.left > 15) fail(0, "four keys must move the big lock", four.left);
    const chain = after({ chain: 0.2, dangers: { roof: { from: 0.3, rate: 0 } } }, "y").d.roof;
    if (!near(chain, 0.5)) fail(0, "chain", chain);
  }
  {
    /* green helps nobody here, blue only while there is a fire */
    const alone = (from) => ({ dragon: 3, dangers: { fire: { from, rate: 0 } } });
    if (after(alone(0.5), "g").g.stirred !== 1) fail(0, "the dragon must hear green");
    if (after(alone(0.5), "b").g.stirred || after(alone(0.5), "y").g.stirred) fail(0, "the dragon must sleep on");
    if (after(alone(0), "b").g.stirred !== 1) fail(0, "blue without a fire is noise");
    const g = S(alone(0.5), three("g"));
    g.stirred = 2;
    g.swap(2, 3);
    rest(g);
    if (g.outcome?.cause !== "dragon") fail(0, "the third time the dragon is awake");
  }
  /* what lies among the pieces: here a thing or a bomb stands on the first match of three */
  const fallen = (kind, y, extra = {}) => {
    const g = S({
      things: [{ kind, x: 0, y: 0 }],
      dangers: { roof: { from: 0.2, rate: 0 }, water: { from: 0.2, rate: 0 } },
      ...extra,
    });
    g.cells.forEach((p, i) => {
      if (p.kind === kind) g.cells[i] = { ...g.cells[N - 1], id: 900 + i };
    });
    g.cells = base
      .flatMap((r, i) => [...(i === 5 ? "bbgbygy" : r)])
      .map((c, i) => ({
        id: i + 1,
        c: { b: "blue", y: "yellow", r: "red", g: "green" }[c],
        kind: "plain",
        ice: false,
        drop: 0,
      }));
    g.cells[y * W] = { id: 500, c: null, kind, ice: false, drop: 0, look: 0 };
    const m = { a: 37, b: 38 },
      told = g.falling(m, kind);
    g.do(m);
    const ev = rest(g);
    return { g, ev, told };
  };
  {
    const bring = {
      goals: [
        { c: "yellow", n: 1, drop: true },
        { c: "yellow", n: 9 },
      ],
    };
    const a = fallen("thing", 4, bring);
    if (a.told.out !== 1 || a.g.step !== 1 || !a.ev.some((e) => e.e === "saved"))
      fail(0, "a thing must fall out at the bottom", a.told);
    const b = fallen("thing", 2, bring);
    if (b.told.out || b.told.rows < 1 || b.g.step !== 0 || b.g.cells.findIndex((p) => p.id === 500) < 3 * W)
      fail(0, "a thing must fall with the pieces", b.told);
    if (fallen("bomb", 4).g.outcome?.cause !== "bomb") fail(0, "a bomb at the bottom must go off");
    if (fallen("bomb", 2).g.outcome) fail(0, "a bomb higher up must not go off");
    const deep = (from) => fallen("bomb", 4, { ties: ["wet"], dangers: { water: { from, rate: 0 } } }).g.outcome;
    /* the match is blue and brings a little water along */
    if (deep(HALF) || deep(HALF - 0.06)?.cause !== "bomb") fail(0, "deep water puts out a bomb");
    const wall = (from) =>
      fallen("bomb", 4, {
        goals: [
          { c: "yellow", n: 1, blow: true },
          { c: "yellow", n: 9 },
        ],
        dangers: { roof: { from, rate: 0 } },
      }).g;
    if (wall(0.3).step !== 1 || !near(wall(0.3).danger.roof, 0.8)) fail(0, "the wall", wall(0.3).danger);
    if (wall(0.5).outcome?.cause !== "roof") fail(0, "the bang needs room under the ceiling");
  }
  for (const [f, lit] of [
    [0, 3],
    [0.3, 5],
    [0.6, 7],
    [1, 7],
  ])
    if (S({ ties: ["dark"], dangers: { fire: { from: f, rate: 0 } } }).lit !== lit) fail(0, "light", f);
}
/* ---------- the same moves give the same game at any frame rate ---------- */
levels.forEach((l, n) => {
  if (n % of !== +share) return;
  const script = [];
  let last = 0;
  {
    const rnd = K.random(n + 5),
      g = new Rescue(l, n % BOARDS);
    while (!g.outcome && g.ticks < HZ * 60) {
      g.tick();
      if (g.ticks % 45 === 0) {
        const all = movesOf(g.cells),
          m = all[(rnd() * all.length) | 0];
        script.push([g.ticks, m]);
        g.do(m);
      }
    }
    last = g.ticks;
  }
  /* moves arrive between two frames, so cut the frame at the tick of each move */
  const film = (dt) => {
    const g = new Rescue(l, n % BOARDS),
      rnd = K.random(77);
    let t = 0,
      i = 0;
    while (t < last - 1e-6) {
      let step = dt || 0.002 + rnd() * 0.06;
      const until = (script[i]?.[0] ?? last) / HZ;
      if (t / HZ + step >= until - 1e-9) step = until - t / HZ;
      g.advance(step);
      t += step * HZ;
      if (script[i] && Math.abs(t - script[i][0]) < 1e-6) {
        t = script[i][0];
        g.do(script[i++][1]);
      }
    }
    return print(g);
  };
  const a = film(1 / 60);
  for (const dt of [1 / 24, 1 / 30, 1 / 144, 0])
    if (film(dt) !== a)
      fail(n, l.id, "plays differently at", dt ? Math.round(1 / dt) + " frames a second" : "an uneven frame rate");
});
/* ---------- simulated players ---------- */
const games = (l, skill, pace, each, watch) =>
    Array.from({ length: BOARDS * each }, (_, i) => playGame(l, i % BOARDS, skill, pace, i, watch?.(i))),
  rate = (g) => g.filter((x) => x.outcome?.won).length / g.length,
  pct = (v) => (Math.round(v * 100) + "%").padStart(5);
levels.forEach((l, n) => {
  if (n % of !== +share || l.still) return;
  const at = Math.floor(n / 5),
    each = process.argv[5] === "table" ? 12 : 5;
  const swipes = games(l, "swipes", 1, 4, (i) => (i < 9 ? guard(n, `${l.id} swipes ${i}`) : undefined)),
    matches = games(l, "matches", 2.6, each * 2, (i) => (i < 3 ? guard(n, `${l.id} matches ${i}`) : undefined)),
    good = games(l, "colours", 2.6, each * 2),
    slow = games(l, "colours", 3.5, each),
    master = games(l, "master", 1.2, 3, (i) => (i < 6 ? guard(n, `${l.id} master ${i}`) : undefined));
  const time = good
      .filter((g) => g.outcome.won)
      .map((g) => g.seconds)
      .sort((a, b) => a - b),
    mid = time[time.length >> 1] ?? 0,
    stars = good.filter((g) => g.outcome.won && g.stars === 3).length / good.length;
  if (n === 0) say(-1, "level".padEnd(24) + "swipe match | right colour: 2.6s 3.5s | sees all | seconds | 3 stars");
  say(
    n,
    l.id.padEnd(24) +
      pct(rate(swipes)) +
      pct(rate(matches)) +
      " |              " +
      pct(rate(good)) +
      pct(rate(slow)) +
      " |    " +
      pct(rate(master)) +
      " | " +
      mid.toFixed(0).padStart(7) +
      " | " +
      pct(stars),
  );
  for (const g of [...swipes, ...matches, ...good, ...slow, ...master])
    if (!g.outcome) {
      fail(n, l.id, "never ends");
      break;
    }
  if (rate(master) < 1) fail(n, l.id, "a player who sees everything must always win");
  if (rate(good) < 0.8) fail(n, l.id, "the sensible player wins too seldom");
  if (rate(slow) < 0.4) fail(n, l.id, "too hard for a slow player");
  for (let b = 0; b < BOARDS; b++)
    if (rate(good.filter((_, i) => i % BOARDS === b)) < 0.5) fail(n, l.id, "first board", b, "is unfair");
  if (n > 0 && rate(swipes) > (at ? 0.25 : 0.5)) fail(n, l.id, "random swipes win too often");
  if (at > 0 && n % 5 > 0 && rate(good) - rate(matches) < 0.2) fail(n, l.id, "the right colour does not matter enough");
  if (l.stars[0] >= l.stars[1] || stars < 0.2 || stars > 0.9) fail(n, l.id, "stars", stars);
  through(name(l, n));
});
/** How many bombs fell out although the move before it did not say so. */
const luck = (l) => {
  let n = 0;
  for (let k = 0; k < 12; k++) {
    const g = new Rescue(l, k % BOARDS),
      rnd = K.random(k + 91);
    while (!g.outcome && g.moves < 60) {
      while (g.phase !== "idle" && !g.outcome) g.tick();
      const safe = movesOf(g.cells).filter((m) => !g.falling(m, "bomb").out || g.fuse !== "boom");
      if (!safe.length) break;
      const m = safe[(rnd() * safe.length) | 0],
        told = g.falling(m, "bomb").out;
      g.do(m);
      do g.tick();
      while (g.phase !== "idle" && !g.outcome);
      g.tick();
      if (g.outcome?.cause === "bomb" && !told) n++;
    }
  }
  return n;
};
/* The levels without a clock: looking wins and being quick does not, and one has to understand how the dangers get in each other's way. */
levels.forEach((l, n) => {
  if (n % of !== +share || !l.still) return;
  const each = process.argv[5] === "table" ? 12 : 8,
    swipes = games(l, "swipes", 0.3, 4, (i) => (i < 6 ? guard(n, `${l.id} swipes ${i}`) : undefined)),
    matches = games(l, "matches", 1.5, each, (i) => (i < 6 ? guard(n, `${l.id} matches ${i}`) : undefined)),
    door = games(l, "door", 1.5, each),
    naive = games(l, "naive", 1.5, each),
    above = l.things ? games(l, "above", 1.5, each) : [],
    good = games(l, "colours", 5, each, (i) => (i < 6 ? guard(n, `${l.id} colours ${i}`) : undefined)),
    master = games(l, "master", 1.2, 1, (i) => guard(n, `${l.id} master ${i}`)),
    count = good
      .filter((g) => g.outcome?.won)
      .map((g) => g.moves)
      .sort((a, b) => a - b),
    stars = good.filter((g) => g.outcome?.won && g.stars === 3).length / good.length,
    tied = l.ties?.some((t) => t !== "dark"),
    byLuck = l.things ? luck(l) : 0;
  if (n === 25)
    say(24.5, "without a clock".padEnd(24) + "swipe match  door | naive | right colour | sees all | moves | 3 stars");
  say(
    n,
    l.id.padEnd(24) +
      [swipes, matches, door].map((g) => pct(rate(g))).join(" ") +
      ` | ${l.things ? pct(rate(above)) + " " : ""}${pct(rate(naive))} |        ${pct(rate(good))} |    ${pct(rate(master))} | ${String(count[count.length >> 1]).padStart(5)} | ${pct(stars)}`,
  );
  if ([...swipes, ...matches, ...door, ...naive, ...good, ...master].some((g) => !g.outcome))
    fail(n, l.id, "never ends");
  if (rate(master) < 1) fail(n, l.id, "a player who sees everything must win every first board");
  if (rate(good) < 0.7) fail(n, l.id, "the sensible player wins too seldom");
  if (l.things && rate(good) - rate(above) < 0.15) fail(n, l.id, "it does not matter where things lie", rate(above));
  if (byLuck) fail(n, l.id, "a bomb fell out that nobody could see coming", byLuck);
  if (rate(swipes) > 0.5 || rate(matches) > 0.5 || rate(door) > 0.6) fail(n, l.id, "wins without looking");
  if (tied && rate(good) - rate(naive) < 0.1) fail(n, l.id, "nobody has to understand the rule");
  if (l.stars[0] >= l.stars[1] || stars < 0.2 || stars > 0.9) fail(n, l.id, "stars", stars);
  through(name(l, n));
});
process.exit(bad ? 1 : 0);
