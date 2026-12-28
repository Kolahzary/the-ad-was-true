// Simulated players. They dig like people do: along a line, not quite straight, at a finger's speed.
import { DT, Dig, H, W, type Level, type P, type Stroke } from "./rules.ts";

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
  while (!g.outcome && g.t < most) {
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
