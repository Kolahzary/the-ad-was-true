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
