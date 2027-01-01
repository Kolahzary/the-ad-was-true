// The day that is new every morning, the same for everyone. Made by the program, and tried by it first.
import * as P from "./players.ts";
import type { Day, Order } from "./rules.ts";

const SHAPES = [
  ["....", "....", "...."],
  [" .. ", "....", "....", " .. "],
  ["....", "....", "....", "...."],
  [".. ", "....", "....", " .."],
  ["...", "...", "...", "..."],
  ["....", ".  .", ".  .", "...."],
  ["  . ", "....", "....", " .. "],
];
export const todayOf = (n: number): Day => {
  let r = (n * 2654435761) >>> 0;
  const luck = () => {
      r = (Math.imul(r ^ (r >>> 15), 0x2c1b3c6d) + 0x9e3779b9) >>> 0;
      return ((r >>> 8) % 100000) / 100000;
    },
    int = (k: number) => Math.floor(luck() * k);
  for (let t = 0; ; t++) {
    const rows = [...SHAPES[(n + t) % SHAPES.length]],
      many = 4 + int(3),
      pool = [0, 1, 2, 3, 4, 5],
      kinds = Array.from({ length: many }, () => pool.splice(int(pool.length), 1)[0]),
      orders: Order[] = [];
    for (let i = 0; i < 6 + int(3); i++) {
      const k = kinds[i % many],
        q = luck();
      orders.push(
        q < 0.2 ? { is: "small", k } : q < 0.38 ? { is: "half", k, l: kinds[(i + 1) % many] } : { is: "whole", k },
      );
    }
    /* a glass cover or two, or the cat */
    for (let i = int(3); i > 0; i--) {
      const y = int(rows.length),
        x = int(rows[y].length);
      if (rows[y][x] === ".")
        rows[y] = rows[y].slice(0, x) + (luck() < 0.6 ? "c" : `${4 + int(4)}`) + rows[y].slice(x + 1);
    }
    const d: Day = {
        id: "today",
        name: "Today",
        rows,
        orders,
        kinds,
        seed: 1 + int(1e6),
        mixed: 0.7 + luck() * 0.25,
        par: [0, 0],
      },
      runs = [1, 2, 3].map((i) => P.play(d, P.good(i), 80));
    if (runs.some((s) => s.over !== "done")) continue;
    /* Nine more tries, each only as long as it can still be one of the two best. On some mornings most of them wait long for a cake of
       two kinds: three stars would be for hardly anything. On others one is lucky: nobody else would get them. */
    let [least, second] = runs.map((s) => s.used).sort((a, b) => a - b);
    for (let i = 4; i <= 12; i++) {
      const s = P.play(d, P.good(i), second - 1);
      if (s.over === "done") [least, second] = [least, s.used].sort((a, b) => a - b);
    }
    const three = Math.max(Math.ceil(least * 1.1), Math.min(Math.ceil(least * 1.3), second));
    d.par = [three, Math.ceil(three * 1.3) + 1];
    return d;
  }
};
