// Simulated players. They dig like people do: along a line, not quite straight, at a finger's speed.
import { Tunnel } from "./finger.ts";
import { DT, Dig, H, W, type Fish, type Level, type P, type Stroke } from "./rules.ts";

export type Player = (
  level: Level,
  chance: () => number,
) => { strokes: Stroke[]; speed: number; late: number; shaky: number };
const middle = (level: Level, i: number): P => {
  const s = level.water[i];
  if ("o" in s) return [s.o[0], s.o[1]];
  if ("bar" in s) return [(s.bar[0] + s.bar[2]) / 2, (s.bar[1] + s.bar[3]) / 2];
  return [s.box[0] + s.box[2] / 2, s.box[1] + s.box[3] / 2];
};
export const PLAYERS: Record<string, Player> = {
  /** Knows a good way and takes it. */
  good: (l) => ({ strokes: l.way, speed: 260, late: 1.2, shaky: 5 }),
  /** Knows it too, but thinks for a while and digs slowly. */
  slow: (l) => ({ strokes: l.way, speed: 150, late: 3, shaky: 7 }),
  /** Straight from every pond to the nearest fish, whatever is in between. */
  straight: (l) => ({
    strokes: l.water.map((_, i) => {
      const a = middle(l, i),
        f = l.fish.reduce((m, q) => (Math.abs(q.x - a[0]) < Math.abs(m.x - a[0]) ? q : m));
      return { p: [a, [f.x, f.y - 8]] as P[] };
    }),
    speed: 260,
    late: 1.2,
    shaky: 5,
  }),
  /** Scribbles. */
  random: (_, chance) => ({
    strokes: Array.from({ length: 8 }, () => ({
      p: Array.from({ length: 3 }, () => [chance() * W, 60 + chance() * (H - 160)] as P),
    })),
    speed: 260,
    late: 0.5,
    shaky: 0,
  }),
  /** Watches. */
  idle: () => ({ strokes: [], speed: 1, late: 0, shaky: 0 }),
};
/** The closest pond to a fish comes first for whoever does not think. */
const closest = (l: Level) =>
  l.water
    .map((_, i): { at: P; fish: Fish } => ({ at: middle(l, i), fish: l.fish[i % l.fish.length] }))
    .sort((a, b) => far(l, a.at) - far(l, b.at));
const far = (l: Level, [x, y]: P) => Math.min(...l.fish.map((f) => Math.hypot(x - f.x, y - f.y)));
const always =
  (line: (a: P, f: Fish, side: number) => P[]): Player =>
  (l, chance) => {
    const side = chance() < 0.5 ? 26 : W - 26;
    return {
      strokes: closest(l).map(({ at, fish }) => ({ p: line(at, fish, side) })),
      speed: 260,
      late: 1.2,
      shaky: 5,
    };
  };
/** More of them, for the levels from the fourth chapter on. */
export const MORE: Record<string, Player> = {
  /** Knows a good way, but has a thick finger. */
  sloppy: (l) => ({ strokes: l.way, speed: 220, late: 2, shaky: 10 }),
  /** Knows a good way, digs slowly, and stops to think before every line. */
  thinker: (l) => ({
    strokes: l.way.map((s) => ({ ...s, wait: 3 + (s.wait ?? 0) })),
    speed: 120,
    late: 2,
    shaky: 6,
  }),
  /** Always straight down, then over to the fish. */
  down: always((a, f) => [a, [a[0], f.y - 14], [f.x, f.y - 10]]),
  /** Always over first, then straight down on the fish. */
  over: always((a, f) => [a, [f.x, a[1] + 40], [f.x, f.y - 8]]),
  /** Always along the edge, where nothing is in the way. */
  edge: always((a, f, side) => [a, [side, a[1] + 40], [side, f.y - 40], [f.x, f.y - 8]]),
  /** Takes all the earth away, from the top or from the bottom. */
  clear: (l, chance) => {
    const rows: number[] = [];
    for (let y = 60; y < Math.max(...l.fish.map((f) => f.y)); y += 26) rows.push(y);
    if (chance() < 0.5) rows.reverse();
    return {
      strokes: [
        {
          p: rows.flatMap((y, i): P[] =>
            i % 2
              ? [
                  [W - 26, y],
                  [26, y],
                ]
              : [
                  [26, y],
                  [W - 26, y],
                ],
          ),
        },
      ],
      speed: 500,
      late: 0.8,
      shaky: 3,
    };
  },
};
/** For the levels with ducks. */
export const DUCKS: Record<string, Player> = {
  /** Fills every duck from the closest pond, and digs on from it through its door to the closest fish. */
  ducks: (l) => ({
    strokes: (l.ducks ?? []).flatMap((d) => {
      const near = (list: P[], [x, y]: P) =>
          list.reduce((m, q) => (Math.hypot(q[0] - x, q[1] - y) < Math.hypot(m[0] - x, m[1] - y) ? q : m)),
        [ax, ay, bx, by] = d.door.bar,
        way: P = [(ax + bx) / 2, (ay + by) / 2],
        pond = near(
          l.water.map((_, i) => middle(l, i)),
          [d.x, d.y],
        ),
        fish = near(
          l.fish.map((f): P => [f.x, f.y - 8]),
          way,
        );
      return [{ p: [pond, [d.x, d.y - 8]] as P[] }, { p: [[d.x, d.y - 12], way, fish] as P[] }];
    }),
    speed: 260,
    late: 1.2,
    shaky: 5,
  }),
  /** The same, and then straight from every pond to a fish. */
  both: (l, chance) => {
    const a = DUCKS.ducks(l, chance);
    return { ...a, strokes: [...a.strokes, ...PLAYERS.straight(l, chance).strokes] };
  },
};
/** Plays a level to its end. */
export const playOut = (level: Level, who: Player, seed: number, most = 60) => {
  let s = seed * 7919 + 17;
  const chance = () => {
      s = (s * 48271) % 2147483647;
      return s / 2147483647;
    },
    g = new Dig(level),
    { strokes, speed, late, shaky } = who(level, chance);
  let wait = late,
    line: P[] = [],
    n = 0;
  /* all lines are dug, no lava is on its way and no water has arrived for a long time: nothing will change any more */
  const still = () => n === strokes.length && !line.length && !level.lava && g.quiet > 9;
  while (!g.outcome && g.t < most && !still()) {
    if (wait > 0) wait -= DT;
    else if (line.length) {
      /* the finger goes along the line */
      let go = speed * DT;
      while (go > 0 && line.length > 1) {
        const [a, b] = line,
          d = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (d <= go) line.shift();
        else line[0] = [a[0] + ((b[0] - a[0]) / d) * go, a[1] + ((b[1] - a[1]) / d) * go];
        g.dig(...line[0]);
        go -= d;
      }
      if (line.length === 1) {
        line = [];
        wait = 0.35;
      }
    } else if (n < strokes.length) {
      const q = strokes[n++];
      line = q.p.map(([x, y]) => [x + (chance() - 0.5) * 2 * shaky, y + (chance() - 0.5) * 2 * shaky]);
      wait = q.wait ?? 0;
    }
    g.step();
    g.events.length = 0;
  }
  return g;
};
/** Draws the good way with a quick finger, which is seen 60 times a second. It digs through the same code as the page. */
export const playQuick = (level: Level, speed: number, seed: number) => {
  let s = seed * 7919 + 17;
  const chance = () => {
      s = (s * 48271) % 2147483647;
      return s / 2147483647;
    },
    g = new Dig(level),
    tunnel = new Tunnel(),
    pass = (seconds: number) => {
      for (let t = 0; t < seconds && !g.outcome; t += DT) {
        if (tunnel.at) tunnel.dig(g, DT);
        g.step();
        g.events.length = 0;
      }
    };
  pass(1.2);
  for (const q of level.way) {
    pass(q.wait ?? 0);
    const line = q.p.map(([x, y]): P => [x + (chance() - 0.5) * 10, y + (chance() - 0.5) * 10]);
    tunnel.start(line[0]);
    /* the finger is somewhere between two points when it is seen */
    let go = speed * DT * chance();
    for (let i = 1; i < line.length; i++) {
      const [a, b] = [line[i - 1], line[i]],
        d = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (; go < d; go += speed * DT) {
        tunnel.move([a[0] + ((b[0] - a[0]) / d) * go, a[1] + ((b[1] - a[1]) / d) * go]);
        pass(DT);
      }
      go -= d;
    }
    tunnel.move(line[line.length - 1]);
    tunnel.lift();
    while (tunnel.at && !g.outcome) pass(DT);
    pass(0.35);
  }
  while (!g.outcome && g.t < 30 && (level.lava || g.quiet < 9)) pass(0.25);
  return g;
};
