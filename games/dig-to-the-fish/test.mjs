// The water, the lava and the earth do what they should, and simulated players show that every level is fair: who follows a good
// way wins, also slowly and with a shaky finger, and who digs without looking does not.
// node test.mjs          everything, shared out over half the cores
// node test.mjs table    how often each kind of player wins each level, for balancing
import { createHash } from "node:crypto";
import { availableParallelism } from "node:os";
import { begin, parts, through } from "../../tools/parts.mjs";
import { chapters, levels } from "./src/levels.ts";
import { SPEED, Tunnel } from "./src/finger.ts";
import { DUCKS, MORE, PLAYERS, playOut, playQuick } from "./src/players.ts";
import { CELL, Dig, GX, GY, H, LAVA, TIGHT, W, WATER, thirst } from "./src/rules.ts";
process.chdir(import.meta.dirname);
const [, , share, of] = process.argv;
/* the first three chapters are as they were when people collected their stars there */
const OLD = 15,
  /* and so are the three after them. Then come the ducks */
  DRY = 27,
  /* then the sponges */
  WET = 40,
  LAZY = ["down", "over", "edge", "clear"];
let bad = 0;
const ok = (yes, ...t) => {
  if (!yes) {
    bad++;
    console.log("BAD", ...t);
  }
};

/* ways that look right in the newer levels, and are what the level is about: they must not win */
const WRONG = {
  "under-the-wall": { "far too deep": [[80, 230, 80, 470, 210, 470, 210, 230, 244, 224]] },
  "a-push": { "without a push": [[134, 350, 146, 380, 168, 394, 194, 380, 206, 316, 240, 310]] },
  "after-you": {
    "water first": [
      [174, 116, 174, 212],
      [180, 240, 210, 300, 270, 330, 290, 428],
    ],
    "too soon": [
      [216, 322, 250, 324, 286, 342, 290, 428],
      [174, 116, 174, 212],
    ],
  },
  "the-cork": {
    "cork first": [
      [180, 290, 180, 428],
      [50, 114, 46, 260, 60, 370, 168, 430],
      [312, 114, 314, 260, 300, 370, 192, 430],
    ],
    "only one side": [[50, 114, 46, 260, 60, 370, 168, 430]],
  },
  "from-below": { "far too deep": [[80, 250, 80, 500, 200, 500, 200, 310, 246, 302]] },
  "fill-it-with-fire": {
    "no lava": [
      [234, 254, 290, 272, 300, 350, 268, 430],
      [70, 110, 60, 180, 110, 244],
    ],
  },
  "even-shares": { "only one bowl": [[90, 160, 90, 290]] },
  "under-the-fire": { "through the lava": [[100, 226, 152, 282, 216, 270, 246, 254]] },
  "the-whole-ad": {
    "two from the pond": [
      [110, 236, 126, 284, 158, 306, 186, 290, 194, 256, 226, 250],
      [110, 236, 110, 476],
    ],
  },
  "the-duck": { "no duck": [[190, 112, 240, 300, 240, 428]] },
  "small-change": { "the little pond for the fish": [[66, 180, 70, 300, 90, 420]] },
  "small-drinker": {
    "the big drinker": [
      [130, 104, 120, 178],
      [64, 180, 50, 200, 40, 260, 86, 300, 86, 350, 116, 428],
    ],
  },
  "which-duck": { "the violet duck": [[130, 104, 118, 166]] },
  "fire-floats": {
    "water for the duck": [
      [110, 106, 220, 214],
      [200, 214, 130, 250, 98, 310, 104, 370, 150, 428],
    ],
  },
  "no-duck-today": {
    "fill the duck": [
      [80, 100, 180, 60, 240, 104],
      [326, 106, 336, 180, 256, 190, 256, 240, 276, 288],
    ],
  },
  /* a number is a wait in seconds */
  "be-ready": { "too late": [[66, 90, 66, 154], 1.5, [282, 214, 272, 280, 190, 296, 176, 340, 260, 428]] },
  "down-and-up": {
    "far too deep": [
      [64, 180, 64, 270],
      [90, 270, 120, 460, 170, 460, 170, 300, 214, 300, 226, 240, 260, 234],
    ],
  },
  "one-by-one": {
    "the big duck first": [
      [170, 86, 190, 240],
      [284, 196, 200, 238],
      [146, 240, 96, 280, 96, 360, 140, 420, 220, 438],
    ],
  },
  "upstairs-first": {
    "the duck first": [
      [100, 216, 92, 380, 170, 420],
      [160, 110, 200, 120, 222, 150],
      [160, 96, 230, 98, 292, 114],
    ],
    "all at once": [
      [100, 216, 92, 380, 170, 420],
      [160, 110, 222, 144, 270, 116, 296, 116],
    ],
  },
  "the-rest": {
    "no way out": [
      [120, 120, 120, 200],
      [110, 150, 40, 200, 40, 320, 110, 400, 226, 434],
    ],
  },
  "fire-helps": {
    "no hole": [
      [78, 90, 78, 140],
      [62, 138, 26, 144, 26, 280, 44, 330, 46, 370, 80, 420, 160, 430],
    ],
    "water for the big duck": [
      [110, 90, 170, 160, 240, 246],
      [200, 248, 170, 320, 46, 330, 46, 370, 80, 420, 160, 430],
    ],
  },
  "the-short-way": { "past the sponge": [[110, 112, 108, 232, 118, 430]] },
  "leaky-bucket": {
    "through the hole": [
      [66, 130, 66, 233],
      [112, 300, 200, 350, 298, 390],
    ],
  },
  "a-gulp-each": {
    "the gulp is enough": [[146, 108, 60, 140, 48, 186]],
  },
  "fire-first": {
    "water first": [
      [78, 106, 78, 222],
      [90, 212, 230, 212],
      [280, 106, 244, 222],
      [78, 258, 90, 430],
    ],
  },
  "sip-or-gulp": {
    "the small sponge": [
      [166, 92, 190, 150, 192, 192],
      [286, 184, 300, 300, 256, 430],
    ],
  },
  "only-a-sip": {
    "the big sponge": [
      [326, 196, 330, 260, 320, 400, 280, 438, 220, 438],
      [250, 112, 260, 186, 326, 196],
    ],
  },
  "both-at-once": {
    "the duck first": [
      [256, 236, 310, 246, 314, 320, 262, 362, 156, 368],
      [320, 98, 313, 162],
      2,
      [46, 104, 40, 200, 60, 236, 120, 236],
    ],
    "no water for the sponge": [
      [256, 236, 310, 246, 314, 320, 262, 362, 156, 368],
      [320, 98, 313, 162],
    ],
  },
  "all-together": {
    "the little pond for the yellow duck": [
      [286, 94, 300, 160, 316, 226],
      [60, 278, 40, 330, 60, 410, 116, 434],
      2,
      [324, 138, 322, 224],
    ],
    "no violet duck": [
      [60, 278, 40, 330, 60, 410, 116, 434],
      [324, 138, 322, 224],
    ],
  },
  "all-the-ducks": {
    "not ready": [[254, 94, 300, 118], [164, 92, 222, 96], 9, [98, 214, 90, 320, 130, 410, 180, 440]],
  },
};
/** One of the wrong ways, as somebody with a finger draws it. */
const wrongWay = (lines) => () => ({
  strokes: lines.flatMap((n, k) =>
    Array.isArray(n)
      ? [
          {
            p: n.flatMap((x, i) => (i % 2 ? [] : [[x, n[i + 1]]])),
            ...(lines[k - 1] > 0 ? { wait: lines[k - 1] } : {}),
          },
        ]
      : [],
  ),
  speed: 260,
  late: 1.2,
  shaky: 5,
});
const tempting = (id) =>
  Object.fromEntries(Object.entries(WRONG[id] ?? {}).map(([name, lines]) => [`wrong: ${name}`, wrongWay(lines)]));

if (of !== undefined) {
  /* one part of the levels: how often does each player win? */
  begin(levels.map((l) => l.id).filter((_, i) => i % +of === +share));
  for (const [i, l] of levels.entries()) {
    if (i % +of !== +share) continue;
    const row = {};
    for (const [name, player] of Object.entries(
      i < OLD ? PLAYERS : { ...PLAYERS, ...MORE, ...(i < DRY ? {} : DUCKS), ...tempting(l.id) },
    )) {
      /* seeds 1 and 3: the two sides, and the two directions, of those who always do the same */
      const seeds =
        name === "idle"
          ? [1]
          : i < OLD || name === "random"
            ? [1, 2, 3, 4, 5]
            : LAZY.includes(name)
              ? [1, 3]
              : [1, 2, 3];
      let won = 0,
        stars = 0;
      for (const k of seeds) {
        const o = playOut(l, player, k, name === "thinker" ? 40 : 25).outcome;
        if (o?.won) {
          won++;
          stars += o.stars;
        }
      }
      row[name] = [won / seeds.length, stars / Math.max(1, won)];
    }
    /* a finger that is two and three times as quick as the tunnel */
    for (const speed of [1000, 1500]) {
      const all = [1, 2].map((k) => playQuick(l, speed, k).outcome).filter((o) => o?.won);
      row[`quick ${speed}`] = [all.length / 2, all.reduce((sum, o) => sum + o.stars, 0) / Math.max(1, all.length)];
    }
    console.log(JSON.stringify([i, l.id, row]));
    through(l.id);
  }
  process.exit(0);
}

/* ---------- the rules ---------- */
const plain = (more) => ({
  id: "x",
  name: "x",
  water: [{ box: [100, 60, 160, 60, 20] }],
  fish: [{ x: 180, y: 430, w: 104, h: 66 }],
  stars: [0.3, 0.5, 0.8],
  way: [],
  ...more,
});
const run = (g, seconds, each = () => {}) => {
  for (let i = 0; i < seconds * 60; i++) {
    each(i);
    g.step();
  }
  return g;
};
const drops = (g, kind) => Array.from({ length: g.n }, (_, i) => i).filter((i) => g.kind[i] === kind);
const lowest = (g, kind) => Math.max(...drops(g, kind).map((i) => g.y[i]));
const shaft = (g, x, from, to) => {
  for (let y = from; y <= to; y += 4) g.dig(x, y);
};
{
  const g = run(new Dig(plain()), 5);
  ok(g.n === g.all && lowest(g, WATER) < 122, "closed in, the water stays where it is", lowest(g, WATER));
  ok(!g.outcome, "nothing happens and it is over", g.outcome);
  shaft(g, 180, 110, 425);
  run(g, 6);
  ok(g.outcome?.won && g.outcome.stars === 3, "straight down fills the bowl", JSON.stringify(g.outcome), g.got);
  ok(g.n === g.all, "drops got lost on the way", g.n, g.all);
  for (let i = 0; i < g.n; i++)
    ok(
      Number.isFinite(g.x[i]) && g.x[i] > 0 && g.x[i] < W && g.y[i] > 0 && g.y[i] < H && g.solidAt(g.x[i], g.y[i]) < 3,
      "a drop is inside the earth",
      g.x[i],
      g.y[i],
    );
}
{
  /* water finds its level: down one side, under a wall and up the other */
  const g = new Dig(plain({ water: [{ box: [40, 60, 120, 110, 20] }] }));
  shaft(g, 70, 160, 330);
  for (let x = 70; x <= 230; x += 4) g.dig(x, 330);
  shaft(g, 230, 210, 330);
  run(g, 7);
  const up = Math.min(
    ...drops(g, WATER)
      .filter((i) => g.x[i] > 218 && g.x[i] < 242)
      .map((i) => g.y[i]),
  );
  ok(up < 290, "water does not rise on the other side", up);
}
{
  const g = new Dig(plain({ rock: [{ box: [60, 200, 240, 40, 10] }] }));
  shaft(g, 180, 110, 425);
  run(g, 5);
  ok(g.got[0] === 0 && lowest(g, WATER) < 205, "water runs through rock", g.got, lowest(g, WATER));
  ok(!g.dig(180, 220), "rock can be dug");
}
{
  /* lava waits for the first dig, then melts its way down, but not through rock */
  const hot = { lava: [{ box: [140, 160, 80, 40, 14] }], water: [{ box: [20, 60, 80, 50, 14] }], heat: 20 },
    g = new Dig(plain(hot)),
    from = lowest(run(g, 3), LAVA);
  ok(from < 202, "lava starts before the player", from);
  g.dig(330, 300);
  run(g, 5);
  const after = lowest(g, LAVA);
  ok(after > from + 70 && after < from + 160, "lava melts down by", after - from);
  run(g, 14);
  ok(g.outcome?.cause === "lava", "lava does not reach the fish", JSON.stringify(g.outcome));
  const r = new Dig(plain({ ...hot, rock: [{ box: [40, 260, 280, 30, 6] }] }));
  r.dig(330, 520);
  run(r, 9);
  ok(lowest(r, LAVA) < 264, "lava melts rock", lowest(r, LAVA));
}
{
  /* one drop of each makes stone, and nobody can dig that */
  const g = new Dig(plain({ lava: [{ box: [150, 200, 60, 40, 14] }] })),
    water = drops(g, WATER).length,
    lava = drops(g, LAVA).length;
  shaft(g, 180, 110, 196);
  run(g, 4);
  const w = water - drops(g, WATER).length,
    l = lava - drops(g, LAVA).length;
  ok(w > 1 && w === l, "water and lava used up", w, l);
  const k = g.crust.findIndex((d) => d > 4),
    [x, y] = [(k % 73) * 5, Math.floor(k / 73) * 5];
  g.dig(x, y);
  ok(k > 0 && g.solidAt(x, y) > 0, "the new stone can be dug");
}
{
  const g = new Dig(plain({ empty: [{ x: 180, y: 240, w: 170, h: 60 }] }));
  shaft(g, 180, 110, 230);
  run(g, 9);
  ok(g.outcome?.cause === "dry", "an empty bowl gives its water back", JSON.stringify(g.outcome), g.got);
}
{
  /* a duck on enough water, or on lava, opens its door for good, and only its own */
  const pair = {
      water: [{ box: [30, 60, 110, 50, 16] }],
      lava: [{ box: [220, 60, 110, 50, 16] }],
      rock: [{ bar: [-10, 330, 370, 330, 9] }],
      ducks: [
        { x: 85, y: 200, w: 60, h: 36, door: { bar: [60, 330, 110, 330, 8] } },
        { x: 275, y: 200, w: 60, h: 36, door: { bar: [250, 330, 300, 330, 8] } },
      ],
    },
    wide = {
      ...pair,
      rock: [
        [-10, 51],
        [119, 241],
        [309, 370],
      ].map(([a, b]) => ({ bar: [a, 330, b, 330, 9] })),
    };
  for (const [who, x] of [
    [0, 85],
    [1, 275],
  ]) {
    const g = new Dig(plain(wide)),
      door = [who ? 275 : 85, 330];
    run(g, 2);
    g.dig(...door);
    ok(g.solidAt(...door) > 4, "a shut door can be dug", who);
    ok(g.lift[who] > 10 && g.held[who] === 0 && g.open.every((t) => t < 0), "a door is open before its duck floats");
    shaft(g, x, 105, 190);
    const heard = [];
    run(g, 6, () => {
      heard.push(...g.events.filter((e) => e.what === "door"));
      g.events.length = 0;
    });
    ok(g.open[who] > 0 && g.open[1 - who] < 0, "the wrong door is open", who, g.open);
    ok(g.solidAt(...door) < TIGHT, "the door is open and still in the way", g.solidAt(...door));
    ok(heard.length === 1 && heard[0].n === who, "a door opens once", heard.length);
  }
  /* less than it takes: the duck stays down */
  const g = new Dig(plain({ ...wide, water: [{ box: [60, 60, 40, 30, 10] }] }));
  shaft(g, 85, 85, 190);
  run(g, 5);
  ok(g.held[0] > 3 && g.held[0] < g.lift[0] && g.open[0] < 0, "a duck floats on next to nothing", g.held, g.lift);
}
{
  /* a sponge lets about as much past as it drinks, from above, from the side and in a trickle. Then the gap is shut for good */
  for (const long of [20, 44, 76])
    for (const how of ["above", "side", "trickle"]) {
      const [a, b] = [180 - long / 2, 180 + long / 2],
        from = how === "above" ? 180 : 60,
        bar = [a, 300, b, 300, 8],
        g = new Dig(
          plain({
            water: [{ box: [30, 50, 300, 60, 20] }],
            rock: [{ bar: [-10, 300, a - 12, 300, 9] }, { bar: [b + 12, 300, 370, 300, 9] }],
            sponges: [{ bar }],
            caves: [
              { box: [20, 255, 320, 38, 8] },
              { box: [a - 20, 312, long + 40, 140, 8] },
              { bar: [from, 90, from, 260, how === "trickle" ? 7 : 15] },
            ],
            fish: [{ x: 180, y: 470, w: 150, h: 60 }],
          }),
        ),
        past = () => drops(g, WATER).filter((i) => g.y[i] > 305).length;
      let heard = 0;
      run(g, 9, () => {
        heard += g.events.filter((e) => e.what === "full").length;
        g.events.length = 0;
      });
      const first = past(),
        most = thirst({ bar });
      ok(g.full[0] > 0 && g.drank[0] === most && heard === 1, "a sponge is full once", long, how, g.drank, most, heard);
      ok(first >= most / 3 && first <= most + 2, "a sponge lets past", first, "and drinks", most, long, how);
      ok(g.n + most === g.all, "drops got lost at a sponge", g.n, most, g.all);
      run(g, 20);
      ok(past() === first, "a full sponge leaks", past(), first, long, how);
      ok(
        drops(g, WATER).every((i) => g.solidAt(g.x[i], g.y[i]) < 1),
        "a drop is inside a sponge",
        long,
        how,
      );
      g.dig(180, 300);
      ok(g.solidAt(180, 300) > TIGHT, "a full sponge can be dug");
    }
  /* lava goes past and is not drunk, as long as the sponge is dry. And a full one stays shut when a door opens beside it */
  const hot = new Dig(levels.find((l) => l.id === "fire-first"));
  for (let k = 0; k <= 40; k++) hot.dig(280 - k * 0.9, 106 + k * 2.9);
  run(hot, 9);
  ok(hot.open[0] > 0 && !hot.drank[0] && hot.full[0] < 0, "lava lifts the duck past a dry sponge", hot.held, hot.drank);
  const l = levels.find((l) => l.id === "both-at-once"),
    g = playOut(l, PLAYERS.good, 1);
  ok(
    g.outcome?.won && g.open[0] > g.full[0] && g.solidAt(136, 262) > TIGHT,
    "the door opens the gap of the full sponge again",
  );
  run(g, 9);
  ok(!drops(g, LAVA).some((i) => g.y[i] > 275), "lava is past a full sponge");
}
{
  const a = playOut(levels[7], PLAYERS.good, 3),
    b = playOut(levels[7], PLAYERS.good, 3);
  ok(a.t === b.t && a.x.join() === b.x.join(), "the same dig gives another result");
}

/* ---------- what looks open is open, and what is said is true ---------- */
{
  /* is there a way from one place to another over corners of the grid that are all lower than this? */
  const way = (field, a, b, most) => {
    const [from, to] = [a, b].map(([x, y]) => Math.round(y / CELL) * GX + Math.round(x / CELL)),
      seen = new Uint8Array(GX * GY),
      next = field[from] <= most ? [from] : [];
    seen[from] = 1;
    for (let k = next.pop(); k !== undefined; k = next.pop()) {
      if (k === to) return true;
      for (const n of [k - 1, k + 1, k - GX, k + GX])
        if (n >= 0 && n < seen.length && !seen[n] && field[n] <= most) {
          seen[n] = 1;
          next.push(n);
        }
    }
    return false;
  };
  const round = (q) => q.map((v) => Math.round(v / CELL) * CELL);
  let places = 0,
    lies = 0,
    hidden = 0;
  /* a tunnel that ends beside a bowl, on both sides of every bowl, from touching it to well away */
  for (const l of levels) {
    const g = new Dig(l),
      fresh = [g.earth.slice(), g.solid.slice()];
    for (const f of l.fish)
      for (const side of [-1, 1])
        for (let up = -24; up <= 16; up += 5)
          for (let off = 0; off <= 28; off += 4) {
            const x = f.x + side * (f.w / 2 + 9 + off),
              y = f.y + up;
            g.earth.set(fresh[0]);
            g.solid.set(fresh[1]);
            if (x < 26 || x > W - 26) continue;
            for (let d = 0; d <= 60; d += 4) g.dig(x, y + d);
            const seen = g.shown([Math.min(x, f.x) - 40, y - 60, Math.max(x, f.x) + 40, y + 60]),
              looks = g.solid.map((_, k) => Math.max(seen.earth[k], seen.crust[k], g.rock[k])),
              /* the corner of the grid with the most room in the tunnel */
              ends = [
                [-2, -1, 0, 1, 2]
                  .map((d) => [x + d * CELL, y + 10])
                  .reduce((m, q) => (g.solidAt(...round(q)) < g.solidAt(...round(m)) ? q : m)),
                [f.x, f.y - 10],
              ];
            if (g.solidAt(...ends[0]) > TIGHT || g.solidAt(...ends[1]) > TIGHT) continue;
            places++;
            const open = way(g.solid, ...ends, TIGHT);
            if (!open && way(looks, ...ends, -0.01)) lies++;
            if (open && !way(looks, ...ends, -0.01)) hidden++;
          }
  }
  ok(places > 2000 && !lies, "places that look open and are shut:", lies, "of", places);
  ok(!hidden, "places that are open and look shut:", hidden, "of", places);

  const line = (g, n) => {
      for (let i = 0; i + 3 < n.length; i += 2) {
        const [x, y, u, v] = n.slice(i, i + 4),
          steps = Math.ceil(Math.hypot(u - x, v - y) / 4);
        for (let k = 0; k <= steps; k++) g.dig(x + ((u - x) * k) / steps, y + ((v - y) * k) / steps);
      }
    },
    said = (id, ...todo) => {
      const g = new Dig(levels.find((l) => l.id === id));
      for (const n of todo)
        if (Array.isArray(n)) line(g, n);
        else run(g, n);
      ok(!g.outcome, id, "is over before anything is said", JSON.stringify(g.outcome));
      return g.advice();
    };
  /* the lava lies still in its bowl or both ponds are one, and only the last bit of earth beside a bowl is missing */
  for (const [id, ...todo] of [
    ["after-you", [174, 236, 174, 330], 5, [251, 340, 288, 430], [174, 116, 174, 216], 8],
    ["fill-it-with-fire", [202, 160, 198, 262], 6, [274, 280, 262, 430], [90, 110, 140, 262], 8],
    ["a-push", [134, 350, 146, 380, 168, 394, 194, 380, 200, 340], [90, 114, 90, 312], 8],
  ]) {
    const text = said(id, ...todo);
    ok(/earth/.test(text) && !/start over|more water/i.test(text), id, "only earth is missing, and it says", text);
  }
  /* a door is in the way: can its duck still be lifted, or is it time to start over? */
  const again = said("small-change", [66, 180, 70, 300, 90, 420], 8);
  ok(/lift the duck.*Start over/.test(again), "nothing can lift the duck any more, and it says", again);
  const low = said("the-duck", [190, 112, 240, 300, 240, 428], 8);
  ok(/float high enough/.test(low), "the door is all that is missing, and it says", low);
  /* and who let the lava out */
  const hot = playOut(
      levels.find((l) => l.id === "which-duck"),
      tempting("which-duck")["wrong: the violet duck"],
      1,
    ),
    cool = playOut(levels[7], PLAYERS.idle, 1);
  ok(hot.outcome?.cause === "lava" && hot.freed() === 1 && cool.freed() < 0, "the wrong duck let the lava out");
  /* a full sponge between the lava and its duck: no digging helps. And if the way is only longer, it does */
  const cut = said("fire-first", [78, 106, 78, 222], [90, 212, 230, 212], 4, [280, 106, 244, 222], 9);
  ok(/sponge is full.*duck\. Start over/.test(cut), "the sponge has cut off the duck, and it says", cut);
  /* the same with quick fingers, while the sponge still drinks */
  for (const fast of [2, 8, 16]) {
    const g = new Dig(levels.find((l) => l.id === "fire-first"));
    for (const [x, y, u, v] of [
      [78, 106, 78, 222],
      [90, 212, 230, 212],
      [280, 106, 244, 222],
      [78, 258, 90, 430],
    ])
      for (let k = 0, n = Math.ceil(Math.hypot(u - x, v - y) / fast); k <= n; k++) {
        g.dig(x + ((u - x) * k) / n, y + ((v - y) * k) / n);
        g.step();
      }
    run(g, 14);
    ok(!g.outcome && /Start over/.test(g.advice()), "water first, and quickly:", JSON.stringify(g.outcome), g.advice());
  }
  const around = said("the-short-way", WRONG["the-short-way"]["past the sponge"][0], 9);
  ok(
    around === "The sponge is full, and nothing gets past it any more. Dig another way.",
    "there is a way around the sponge, and it says",
    around,
  );
  /* dug only as far as the sponge: whoever digs on below it digs for nothing, so it is said before that */
  const above = said("the-short-way", [110, 112, 108, 218], 9);
  ok(above === around, "the sponge is full, the earth below it is still there, and it says", above);
  /* and where the sponge has to be full, or the way doesn't lead past it, nothing is wrong yet */
  for (const [id, n] of [
    ["thirsty", [70, 116, 62, 206]],
    ["leaky-bucket", [66, 130, 66, 233]],
    ["a-gulp-each", [146, 108, 60, 140, 48, 186]],
  ]) {
    const text = said(id, n, 12);
    ok(/earth/.test(text), id, "the sponge is full as it should be, and it says", text);
  }
  /* the little pond is gone, and only the violet duck could open the way down. Nobody has dug below its door yet */
  const LAVA_OUT = [324, 138, 322, 224];
  for (const [how, ...todo] of [
    ["the lava first", LAVA_OUT, 6, [286, 94, 312, 160, 320, 226], 12],
    ...[13, 20, 27, 34].map((s) => ["the pond first", [280, 100, 300, 160, 316, 226], 4, LAVA_OUT, s]),
  ]) {
    const gone = said("all-together", ...todo);
    ok(
      gone === "Too little is left to lift the violet duck, and the door stays shut. Start over.",
      how,
      "nothing can lift the violet duck any more, and it says",
      gone,
    );
  }
  for (const [how, ...todo] of [
    ["the pond is full", LAVA_OUT, 12],
    /* a part of it still lies above the duck, and a short tunnel from there lifts it */
    ["a part of the pond is left", [292, 98, 318, 150, 320, 226], 10, LAVA_OUT, 20],
  ]) {
    const there = said("all-together", ...todo);
    ok(/earth/.test(there), how, "and can still lift the violet duck, and it says", there);
  }
  /* and nobody who is on a way that wins is told to start over */
  for (const l of levels.filter((l) => l.ducks || l.sponges)) {
    const g = new Dig(l),
      wrong = new Set(),
      look = (i) => i % 30 || g.outcome || (/Start over\.$/.test(g.advice()) && wrong.add(g.advice()));
    for (const s of l.way) {
      run(g, (s.wait ?? 0) + 4, look);
      line(g, s.p.flat());
    }
    run(g, 40, look);
    ok(!wrong.size, l.id, "can still be won, and it says", [...wrong].join(" / "), g.outcome?.won);
  }
  const waits = said("fire-first", [280, 106, 244, 222], 9);
  ok(/earth/.test(waits), "the door is open, and it says", waits);
  /* and where the level's own words are true, they are still said */
  ok(
    /more water/.test(said("a-push", WRONG["a-push"]["without a push"][0], 8)),
    "a push is missing, and it doesn't say so",
  );
  ok(/Start over/.test(said("after-you", [174, 116, 174, 212], 8)), "stone has shut the way, and it doesn't say so");
}

/* ---------- the levels ---------- */
/* new levels go behind the old ones, which stay as they are: the stars people have belong to exactly these */
ok(
  createHash("sha256")
    .update(JSON.stringify(levels.slice(0, OLD)))
    .digest("hex")
    .slice(0, 16) === "1e7b8bfbde2c60b9",
  "one of the first 15 levels has changed",
);
ok(
  createHash("sha256")
    .update(JSON.stringify(levels.slice(OLD, DRY)))
    .digest("hex")
    .slice(0, 16) === "c75adc150adb4b6f",
  "one of the 12 levels after them has changed",
);
ok(
  createHash("sha256")
    .update(JSON.stringify(levels.slice(DRY, WET)))
    .digest("hex")
    .slice(0, 16) === "be23f56dbaf9020d",
  "one of the 13 levels with ducks has changed",
);
/* the little pond on top makes a lid of stone and saves nobody: the lava melts on below it. So no hint opens it */
/* lava that will melt its way down has cracks under it from the start, unless it stands on stone. Lava that stays has none, also later */
for (const l of levels) {
  if (!l.lava) continue;
  const g = new Dig(l),
    first = g.melting(20).length,
    low = lowest(g, LAVA);
  for (const [x, y] of g.melting(20)) ok(g.solidAt(x, y + 5) > 0, l.id, "has a crack in the air at", x, y);
  g.dig(8, H - 30);
  run(g, 8);
  const down = lowest(g, LAVA) - low > 20;
  ok(
    l.heat ? first || !down : !first && !g.melting(20).length,
    l.id,
    "has",
    first,
    "cracks, and its lava goes down:",
    down,
  );
  if (!l.heat) ok(!down, l.id, "its lava stays, but it went down");
}
/* not below a bowl either: its wall is thin, and lava in it goes nowhere */
{
  const l = levels.find((q) => q.id === "from-below"),
    g = new Dig(l),
    [f] = l.fish;
  g.dig(8, H - 30);
  run(g, 15);
  ok(
    drops(g, LAVA).some((i) => Math.abs(g.x[i] - f.x) < 20 && g.y[i] > f.y),
    "no lava in the bowl",
  );
  ok(!g.melting(20).some(([x, y]) => Math.abs(x - f.x) < 30 && y > f.y), "the bowl has cracks under it");
}
for (const [id, small] of [
  [
    "put-it-out",
    [
      [266, 92],
      [266, 196],
    ],
  ],
  [
    "the-ad",
    [
      [290, 80],
      [286, 156],
    ],
  ],
]) {
  const l = levels.find((l) => l.id === id),
    o = playOut(l, () => ({ strokes: [{ p: small }], speed: 260, late: 1, shaky: 0 }), 1, 25).outcome;
  ok(o && !o.won && o.cause === "lava", id, "the little pond alone", JSON.stringify(o));
  ok(l.way.length === 1, id, "the hint shows more than the pond that helps");
}
for (const id of Object.keys(WRONG))
  ok(
    levels.some((l) => l.id === id),
    "a wrong way for no level",
    id,
  );
ok(new Set(levels.map((l) => l.id)).size === levels.length, "two levels with one id");
ok(chapters.flatMap((c) => c.levels).length === levels.length, "a level in no chapter");
for (const l of levels) {
  const g = new Dig(l);
  ok(g.need[0] < g.need[1] && g.need[1] < g.need[2], l.id, "stars", g.need);
  /* what three stars take has to fit in the bowl, and be there */
  for (const f of l.fish) ok(g.need[2] * 50 <= f.w * f.h * 1.18, l.id, "the bowl is too small for", g.need[2]);
  ok(g.need[2] * l.fish.length < g.all * 0.95, l.id, "asks for", g.need[2], "of", g.all);
  ok(g.n < 600, l.id, "has too many drops for an old phone:", g.n);
  /* a duck has room to come up, and three stars are there also when every duck has had its share */
  for (const [i, d] of (l.ducks ?? []).entries())
    ok(g.lift[i] > 10 && g.lift[i] < ((d.w * d.h) / 50) * 0.9, l.id, "the line of a duck", g.lift[i]);
  for (const f of [...l.fish, ...(l.ducks ?? [])])
    ok(f.x - f.w / 2 >= 22 && f.x + f.w / 2 <= W - 22 && f.y + f.h <= H - 16, l.id, "a bowl sticks out");
}

/* ---------- the finger ---------- */
{
  const tunnel = new Tunnel(),
    places = [],
    earth = { dig: (...p) => (places.push(p), true), solidAt: () => 0 },
    second = (n) => {
      for (let i = 0; i < n * 60; i++) tunnel.dig(earth, 1 / 60);
    },
    near = (x, y) => Math.min(...places.map((p) => Math.hypot(p[0] - x, p[1] - y)));
  /* down, right and up again, all before the first picture, and the finger is gone */
  tunnel.start([50, 50]);
  for (const p of [
    [50, 250],
    [250, 250],
    [250, 50],
  ])
    tunnel.move(p);
  tunnel.lift();
  tunnel.move([300, 300]);
  second(0.5);
  ok(
    places.length && Math.abs(places.at(-1)[0] - (50 + SPEED / 2 - 200)) < 9,
    "the tunnel has its own speed",
    tunnel.at,
  );
  second(1);
  for (let d = 0; d <= 200; d += 4)
    ok(
      near(50, 50 + d) < 4 && near(50 + d, 250) < 4 && near(250, 250 - d) < 4,
      "the tunnel leaves out a part of the line",
      d,
    );
  ok(near(50, 50) < 0.01 && near(250, 50) < 0.01, "the tunnel does not reach both ends of the line");
  ok(
    places.every(([x, y]) => Math.min(Math.abs(x - 50), Math.abs(y - 250), Math.abs(x - 250)) < 0.01),
    "the tunnel cuts a corner",
  );
  ok(tunnel.at === null, "the tunnel goes on after the end of the line");
  /* a second line waits for the first, and nothing is dug between the two */
  places.length = 0;
  tunnel.start([50, 50]);
  tunnel.move([50, 150]);
  tunnel.lift();
  tunnel.start([200, 50]);
  tunnel.move([200, 150]);
  second(1);
  ok(near(50, 150) < 0.01 && near(200, 50) < 0.01 && near(200, 150) < 0.01, "the second line is not dug");
  ok(near(125, 100) > 70, "the tunnel jumps from line to line through the earth");
  /* the finger is still there: it goes on from the same place */
  tunnel.move([200, 200]);
  second(1);
  ok(near(200, 200) < 0.01, "a finger that waits can not go on");
  /* a line that was not meant ends at once, the one before it does not */
  places.length = 0;
  tunnel.stop();
  tunnel.start([50, 50]);
  tunnel.move([50, 150]);
  tunnel.lift();
  tunnel.start([200, 50]);
  tunnel.move([200, 150]);
  tunnel.cancel();
  second(1);
  ok(near(50, 150) < 0.01 && near(200, 50) > 100, "a line that was taken back is dug, or the one before it is not");
}

/* ---------- the players ---------- */
const all = await parts(Math.max(1, Math.min(8, availableParallelism() >> 1))),
  rows = all.rows.map(JSON.parse);
ok(!all.failed && rows.length === levels.length, "the players did not finish", rows.length, ...all.faults);
rows.sort((a, b) => a[0] - b[0]);
for (const [i, id, r] of rows) {
  ok(r.good[0] === 1 && r.good[1] >= 2.6, id, "a good player wins", r.good);
  ok(r.slow[0] >= 0.75, id, "a slow player wins", r.slow);
  ok(r.random[0] <= 0.5, id, "scribbling wins", r.random);
  ok(r.idle[0] === 0, id, "watching wins");
  /* the first of each kind may be simple, everywhere else a straight line has to go wrong */
  if (![0, 5].includes(i)) ok(r.straight[0] <= 0.25, id, "a straight line wins", r.straight);
  /* the tunnel grows faster than a careful finger moves, so lava comes faster too: two stars are fair */
  for (const speed of [1000, 1500]) {
    const [won, stars] = r[`quick ${speed}`];
    ok(won === 1 && stars >= 2, id, `a finger at ${speed} points a second does not win`, won, stars);
  }
  if (i < OLD) continue;
  ok(r.sloppy[0] === 1, id, "a thick finger does not win", r.sloppy);
  ok(r.thinker[0] === 1, id, "who stops to think does not win", r.thinker);
  for (const name of LAZY)
    /* the one exception: led along the edge, the middle pond of the cork lets the lava out far away from the fish */
    if (id !== "the-cork" || name !== "edge") ok(r[name][0] === 0, id, `always the same wins: ${name}`, r[name]);
  if (i >= DRY)
    for (const name of Object.keys(DUCKS))
      ok(r[name][0] === 0, id, `every duck, whatever its door does: ${name}`, r[name]);
  for (const [name, [won]] of Object.entries(r)) if (name.startsWith("wrong")) ok(won === 0, id, name, "wins");
}
if (share === "table" || bad)
  for (const [, id, r] of rows)
    console.log(
      id.padEnd(17),
      Object.entries(r)
        .map(([k, [w, s]]) => `${k} ${String(Math.round(w * 100)).padStart(3)}%${w ? ` ${s.toFixed(1)}*` : "     "}`)
        .join("  "),
    );
console.log(
  bad
    ? "dig-to-the-fish: FAILED"
    : `dig-to-the-fish: water, lava, ducks and all ${levels.length} levels are right and fair`,
);
/* the obvious way: a hole from the pond into the duck's bowl, a look at the door, a hole through the door to the fish. Most of the water is in
   the bowl then. The game soon says so, and whoever digs on from there wins */
for (const [id, duck] of [
  ["the-duck", 0],
  ["small-drinker", 1],
  ["which-duck", 0],
])
  for (const pause of [1, 3, 5]) {
    const l = levels.find((q) => q.id === id),
      d = l.ducks[duck],
      [x, y, w, h] = l.water[0].box,
      over = (to) => [Math.max(x + 14, Math.min(x + w - 14, to)), y + h / 2],
      [a, top, b] = l.ducks[duck].door.bar,
      door = (a + b) / 2,
      side = Math.sign(door - d.x),
      holes = [
        [over(d.x), [d.x, d.y - 8]],
        [over(door), [door, top - 26], [door, top + 20], [l.fish[0].x, l.fish[0].y - 10]],
        [
          [d.x + side * (d.w / 2 - 6), d.y - 8],
          [d.x + side * (d.w / 2 + 26), d.y + 4],
          [door, top - 26],
        ],
      ],
      g = new Dig(l),
      play = (secs, until) => {
        const from = g.t;
        while (g.t - from < secs && !g.outcome && !until?.()) g.step();
        return g.t - from;
      },
      hole = (p) => {
        for (let i = 1; i < p.length; i++) {
          const n = Math.ceil(Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]) / 5);
          for (let k = 0; k <= n; k++) {
            g.dig(p[i - 1][0] + ((p[i][0] - p[i - 1][0]) * k) / n, p[i - 1][1] + ((p[i][1] - p[i - 1][1]) * k) / n);
            g.step();
          }
        }
      };
    play(0.5);
    hole(holes[0]);
    play(pause);
    hole(holes[1]);
    const late = play(40, () => g.stands());
    ok(late < 12, id, "says nothing for", late.toFixed(0), "s, after a look of", pause);
    ok(/duck's bowl is full to the top\. Dig on from there/.test(g.advice()), id, "says", g.advice());
    hole(holes[2]);
    play(40);
    ok(g.outcome?.won && g.outcome.stars === 3, id, "from the full bowl it ends with", g.outcome);
  }

/* a sponge is never there for nothing: with an open gap in its place the good way loses, or one of the wrong ways wins */
for (const l of levels.slice(WET)) {
  const bare = {
      ...l,
      sponges: [],
      caves: [...(l.caves ?? []), ...l.sponges.map(({ bar: [a, b, c, d, r] }) => ({ bar: [a, b, c, d, r + 10] }))],
    },
    good = playOut(bare, PLAYERS.good, 1).outcome?.won,
    wrong = Object.entries(WRONG[l.id] ?? {}).filter(([, lines]) => playOut(bare, wrongWay(lines), 1).outcome?.won);
  if (process.argv[2] === "table") console.log(l.id.padEnd(16), "without the sponge: good", !!good, "| wrong ways that win:", wrong.map(([n]) => n).join(", ") || "none"); // prettier-ignore
  ok(!good || wrong.length, l.id, "is the same without its sponge");
}
/* the first level with a sponge, from any place on the left, the way out dug before or after, with any pause: it always works */
for (const x of [44, 70, 100])
  for (const pause of [0, 2, 6])
    for (const first of [0, 1]) {
      const l = levels[WET],
        down = {
          p: [
            [x, 90],
            [x, 204],
          ].map(([a, b]) => [a, b]),
        },
        out = { p: [[322, 226], [322, 330], [284, 434]] }, // prettier-ignore
        o = playOut(
          l,
          () => ({ strokes: (first ? [out, down] : [down, out]).map((q) => ({ ...q, wait: pause })), speed: 260, late: 1, shaky: 4 }), // prettier-ignore
          1,
        ).outcome;
      ok(
        o?.won && o.stars === 3,
        l.id,
        "from",
        x,
        "after",
        pause,
        first ? "way out first" : "way out last",
        JSON.stringify(o),
      );
    }

process.exit(bad ? 1 : 0);
