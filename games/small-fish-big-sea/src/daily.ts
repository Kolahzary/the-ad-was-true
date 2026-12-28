// The sea of the day: rocks, kelp and rounds by rule. Whole numbers only, so that it is the same sea everywhere.
import type { Plan } from "./sea.ts";
const FOES = [
  "Grumpy Gus",
  "Silent Selma",
  "Wide Wanda",
  "Hungry Hugo",
  "Count Carp",
  "Mean Maureen",
  "Baron Bass",
  "Tiny Tim",
  "Pale Paul",
  "Madame Moray",
  "Doctor Dace",
  "Loud Lars",
];
export const daily = (seed: number): Plan => {
  let n = (Math.imul(seed, 2654435761) ^ 0x5bd1e995) >>> 0;
  const int = (m: number) => {
      n ^= n << 13;
      n >>>= 0;
      n ^= n >>> 17;
      n ^= n << 5;
      n >>>= 0;
      return (n >>> 8) % m;
    },
    W = 16,
    big = int(3) > 0,
    H = big ? 28 : 24,
    m = Array.from({ length: H }, () => Array<string>(W).fill(".")),
    foe = big ? 4 : 3,
    put = (x: number, y: number, c: string) => {
      if (x >= 0 && y >= 0 && x < W && y < H) m[y][x] = c;
    };
  /* the corners are rock */
  for (let y = 0; y < 3; y++)
    for (let x = 0; x < 4 - y - (y > 1 ? 1 : 0); x++)
      for (const [a, b] of [
        [x, y],
        [W - 1 - x, y],
        [x, H - 1 - y],
        [W - 1 - x, H - 1 - y],
      ])
        put(a, b, "#");
  /* the rounds: rows that stay free */
  const rows = [H - 4 - int(2), Math.floor(H / 2) + int(3) - 1, ...(big && int(2) ? [7 + int(2)] : [])],
    clear = (y: number) => rows.some((r) => Math.abs(r - y) < 2);
  /* rocks and kelp in a grid with some play, so that there is always a way around them */
  for (let gy = 3; gy < H - 4; gy += 5)
    for (const gx of [3, 11]) {
      const x = gx + int(3) - 1,
        y = gy + int(2),
        k = int(5);
      if (clear(y) || clear(y + 1) || clear(y + 2)) continue;
      if (k < 2)
        for (const [a, b] of [
          [0, 0],
          [1, 0],
          [-1, 1],
          [0, 1],
          [1, 1],
          [2, 1],
          [0, 2],
          [1, 2],
        ])
          put(x + a, y + b, "#");
      else if (k < 4) for (let b = 0; b < 3; b++) for (let a = 0; a < 2 + (k & 1); a++) put(x + a, y + b, "k");
    }
  /* a crack for the pearl, behind one stone */
  const side = int(2),
    px = side ? 4 : W - 5;
  put(px, 0, "*");
  put(px - 1, 0, "#");
  put(px + 1, 0, "#");
  const spots: [number, number][] = [];
  for (let y = 1; y < H - 1; y++)
    for (let x = 1; x < W - 1; x++)
      if (
        m[y][x] === "." &&
        m[y][x - 1] !== "#" &&
        m[y][x + 1] !== "#" &&
        m[y - 1][x] !== "#" &&
        m[y + 1][x] !== "#" &&
        !rows.includes(y)
      )
        spots.push([x, y]);
  const take = (low = 0, high = H): [number, number] | null => {
    for (let t = 0; t < 60; t++) {
      const i = int(spots.length),
        [x, y] = spots[i];
      if (y < low || y >= high) continue;
      spots.splice(i, 1);
      /* not two right beside each other */
      for (let k = spots.length; k-- > 0;)
        if (Math.abs(spots[k][0] - x) + Math.abs(spots[k][1] - y) < 2) spots.splice(k, 1);
      return [x, y];
    }
    return null;
  };
  const drop = (c: string, times: number, low = 0, high = H) => {
    for (let i = 0; i < times; i++) {
      const p = take(low, high);
      if (p) put(p[0], p[1], c);
    }
  };
  drop("@", 1, 2, 6);
  drop("0", 5);
  drop("0", 3, 0, 9);
  drop("1", 4, 0, 12);
  drop("1", 3);
  drop("2", big ? 7 : 6);
  if (big) drop("3", 6, 10);
  const extra = int(4);
  if (extra === 1) drop("j", 3, 6);
  if (extra === 2) drop("f", 4, 8);
  if (extra === 3) drop("x", 3, 6);
  /* everybody at one end of a row, the other end at the other */
  const hunters: Record<string, number> = { A: foe };
  rows.forEach((y, i) => {
    const [a, b] = int(2) ? [1, W - 2] : [W - 2, 1],
      c = "ABC"[i];
    for (let x = 0; x < W; x++) for (let k = -1; k <= 1; k++) if (m[y + k][x] === "#") m[y + k][x] = ".";
    put(a, y, c);
    put(b, y, c.toLowerCase());
    if (i) hunters[c] = i === 1 && big ? 3 : 2 + (big ? 1 : 0);
  });
  return {
    id: "today",
    name: "Sea of the day",
    foe: FOES[int(FOES.length)],
    first: "The same sea for everybody, all day long.",
    map: m.map((r) => r.join("")),
    hunters,
  };
};
