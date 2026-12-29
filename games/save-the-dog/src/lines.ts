// The random lines the odds are counted with: the same ones for a level every time. The recipe is Actual Gameplay's
// (scripts/savedog-suite.ts): bars, arcs, walls, corners and tents near the dog, 45 to 95% of the ink.
import type { Vec } from "../../../vendor/actual-gameplay/sim/sk";
import type { Level } from "./rules";

/** Numbers from 0 to 1 that only depend on the word, on every device. */
export const dice = (word: string) => {
  let s = 0x811c9dc5;
  for (const c of word) s = Math.imul(s ^ c.charCodeAt(0), 0x01000193);
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
export const randomLines = (level: Level, n: number): Vec[][] => {
  const roll = dice(level.id),
    between = (a: number, b: number) => a + (b - a) * roll(),
    pick = <T>(list: T[]) => list[Math.floor(roll() * list.length)],
    { x, y } = level.dogs[0],
    tenth = (v: number) => Math.round(v * 10) / 10;
  return Array.from({ length: n }, () => {
    const kind = pick(["bar", "bar", "arc", "arc", "arc", "wall", "l", "tent"]),
      long = between(0.45, 0.95) * level.inkBudget,
      cx = x + between(-40, 40),
      top = Math.min(y + between(25, 90), 760);
    let p: number[][];
    if (kind === "bar")
      p = [
        [cx - long / 2, top],
        [cx + long / 2, top],
      ];
    else if (kind === "arc") {
      const q = Math.min(long / Math.PI, 140),
        lift = between(0, 30);
      p = Array.from({ length: 11 }, (_, i) => [
        cx + q * Math.cos((Math.PI * i) / 10),
        y - 10 + lift + q * Math.sin((Math.PI * i) / 10),
      ]);
    } else if (kind === "wall") {
      const s = pick([-1, 1]),
        a = cx + s * between(28, 60),
        b = cx + s * between(28, 60);
      p = [
        [a, y - 14],
        [b, y - 14 + Math.min(long, 140)],
      ];
    } else if (kind === "l") {
      const s = pick([-1, 1]);
      p = [
        [cx - s * long * 0.35, top],
        [cx + s * 30, top],
        [cx + s * 30, top - Math.min(long * 0.45, 120)],
      ];
    } else {
      const h = Math.min(long / 2.3, 120);
      p = [
        [cx - h, y - 12],
        [cx, y - 12 + h * 0.9],
        [cx + h, y - 12],
      ];
    }
    return p.map(([a, b]) => ({ x: tenth(Math.min(Math.max(a, 8), 394)), y: tenth(Math.min(Math.max(b, 40), 800)) }));
  });
};

export interface Lazy {
  delay: number;
  points: number[][];
}
/** A finger that runs out of ink just stops there. A dot costs 8. */
const tillEmpty = (level: Level, lines: Lazy[]): Lazy[] => {
  let ink = level.inkBudget - (level.later ?? []).reduce((a, b) => a + b.ink, 0);
  return lines.flatMap(({ delay, points }) => {
    if (points.length === 1) ink -= 8;
    const out = [points[0]];
    for (let i = 1; i < points.length && ink > 1; i++) {
      const [a, b] = points[i - 1],
        [x, y] = points[i],
        far = Math.hypot(x - a, y - b),
        part = Math.min(1, ink / far);
      out.push([a + (x - a) * part, b + (y - b) * part]);
      ink -= far * part;
    }
    return points.length === 1 || out.length > 1 ? [{ delay, points: out }] : [];
  });
};
/** The lazy way: a tiny circle around every dog, as a finger draws it. Neat and sloppy, closed and nearly closed, a bit off the
 * middle, and every fourth one after a dot somewhere else, so it comes a little later. */
export const tinyCircles = (level: Level, n: number): Lazy[][] => {
  const roll = dice(`ring ${level.id}`),
    between = (a: number, b: number) => a + (b - a) * roll();
  return Array.from({ length: n }, (_, i) => {
    const r = [26, 30, 34, 38, 44, 50][i % 6] + between(-2, 2),
      kind = i % 5,
      late = i % 4 === 3 ? between(0.4, 1.3) : 0,
      lines: Lazy[] = level.dogs.map((dog, k) => {
        const start = 90 + between(-50, 50) + (roll() < 0.3 ? 180 : 0),
          round = kind === 2 ? between(320, 350) : kind === 3 ? between(365, 385) : 360,
          turn = roll() < 0.5 ? -round : round,
          rough = kind ? between(0.03, 0.1) : 0,
          wide = kind ? between(0.9, 1.12) : 1,
          x = dog.x + (kind === 4 ? between(-8, 8) : between(-3, 3)),
          y = dog.y + (kind === 4 ? between(-3, 8) : between(-1, 4)),
          [u, v] = [between(0, 6.28), between(0, 6.28)];
        return {
          delay: k ? 0.4 : late,
          points: Array.from({ length: 25 }, (_, j) => {
            const a = ((start + (turn * j) / 24) * Math.PI) / 180,
              q = r * (1 + rough * (0.6 * Math.sin(2 * a + u) + 0.4 * Math.sin(3 * a + v)));
            return [Math.min(394, Math.max(8, x + q * Math.cos(a) * wide)), Math.max(36, y + (q * Math.sin(a)) / wide)];
          }),
        };
      });
    return tillEmpty(level, late ? [{ delay: 0, points: [[8, 700]] }, ...lines] : lines);
  });
};
/** The other lazy drawings that could take its place: a small box or a small round roof right over every dog. */
export const smallRoofs = (level: Level): Lazy[][] =>
  [false, true].flatMap((round) =>
    [28, 36, 44].flatMap((half) =>
      [44, 56].map((high) =>
        tillEmpty(
          level,
          level.dogs.map(({ x, y }, k) => ({
            delay: k ? 0.4 : 0,
            points: round
              ? Array.from({ length: 9 }, (_, i) => [
                  x - half * Math.cos((Math.PI * i) / 8),
                  y - 14 + high * Math.sin((Math.PI * i) / 8),
                ])
              : [
                  [x - half, y - 14],
                  [x - half, y - 14 + high],
                  [x + half, y - 14 + high],
                  [x + half, y - 14],
                ],
          })),
        ),
      ),
    ),
  );
/** Small arches that hug every dog, as a finger draws them: one foot close by, the other a bit further out, neat or shaky, from
 * the left or from the right. The feet end just above what he stands on. */
export const smallArches = (level: Level, n: number): Lazy[][] => {
  const roll = dice(`arch ${level.id}`),
    between = (a: number, b: number) => a + (b - a) * roll();
  return Array.from({ length: n }, () =>
    tillEmpty(
      level,
      level.dogs.map(({ x, y }, k) => {
        const left = between(20, 46),
          right = between(20, 46),
          foot = [between(-14, -4), between(-14, -4)],
          high = between(26, 52),
          rough = between(0, 2.5),
          [u, v] = [between(0, 6.28), between(0, 6.28)],
          points = Array.from({ length: 17 }, (_, i) => {
            const a = (Math.PI * i) / 16,
              c = Math.cos(a),
              s = Math.sin(a);
            return [
              Math.min(394, Math.max(8, x - (c > 0 ? left : right) * c + rough * Math.sin(3 * a + u))),
              Math.max(36, y + foot[c > 0 ? 0 : 1] * (1 - s) + high * s + rough * Math.sin(4 * a + v)),
            ];
          });
        return { delay: k ? 0.4 : 0, points: roll() < 0.5 ? points : points.reverse() };
      }),
    ),
  );
};
/** The same, but drawn on into what he stands on, straight or curled under him, and from low over his head to twice as high. The game cuts the
 * ink off at the ground, so the feet stand exactly on it. */
export const rootedArches = (level: Level, n: number): Lazy[][] => {
  const roll = dice(`root ${level.id}`),
    between = (a: number, b: number) => a + (b - a) * roll();
  return Array.from({ length: n }, (_, i) =>
    tillEmpty(
      level,
      level.dogs.map(({ x, y }, k) => {
        const left = between(19, 44),
          right = between(19, 44),
          high = between(21, 56),
          /* a round roof, or nearly a box */
          square = i % 2 ? 1 : 0.45,
          deep = [between(20, 36), between(20, 36)],
          curl = [0, 1].map(() => (roll() < 0.4 ? between(8, 30) : 0)),
          rough = between(0, 2),
          [u, v] = [between(0, 6.28), between(0, 6.28)],
          roof = Array.from({ length: 17 }, (_, j) => {
            const a = (Math.PI * j) / 16,
              c = Math.cos(a),
              s = Math.sin(a) ** square;
            return [
              x - (c > 0 ? left : right) * Math.sign(c) * Math.abs(c) ** square + rough * Math.sin(3 * a + u),
              y + high * s + rough * Math.sin(4 * a + v),
            ];
          }),
          points = [
            [x - left + curl[0], y - deep[0]],
            [x - left, y - Math.min(18, deep[0] - 2)],
            ...roof,
            [x + right, y - Math.min(18, deep[1] - 2)],
            [x + right - curl[1], y - deep[1]],
          ].map(([a, b]) => [Math.min(394, Math.max(8, a)), Math.max(36, b)]);
        return { delay: k ? 0.4 : 0, points: roll() < 0.5 ? points : points.reverse() };
      }),
    ),
  );
};
