// The page of the day. A page is made from a number, with whole numbers only, so everyone gets the same one. Which numbers
// are used was found out beforehand: src/days.json has only pages with a line that surely saves him, and that line.
import { dice, randomLines } from "./lines";
import { inkOf, type FanSpec, type Level } from "./rules";
import days from "./days.json";

type Stone = NonNullable<Level["statics"]>[number];
export const KINDS = 6;
export const page = (seed: number): Level => {
  const roll = dice(`page ${seed}`),
    int = (a: number, b: number, step = 1) => a + step * Math.floor(roll() * (Math.floor((b - a) / step) + 1)),
    chance = (n: number) => int(1, 100) <= n;
  const kind = seed % KINDS,
    rect =
      (skin: string) =>
      (x: number, y: number, w: number, h: number): Stone => ({ type: "rect", x, y, w, h, skin }),
    stone = rect("stone"),
    earth = (x: number, w: number, top = 74) => rect("grass")(x, 34, w, top - 34),
    wet = (): string => (chance(65) ? "water" : "lava");
  const l: Level = {
      id: `day-${seed}`,
      name: "Page of the day",
      hint: "Everyone gets this page today. There is a new one tomorrow.",
      inkBudget: int(240, 340, 10),
      stars: [0, 0],
      statics: [],
      killers: [],
      dogs: [],
      hives: [],
    },
    st = l.statics!,
    pits = l.killers!,
    x = int(140, 262, 2);
  let top = 74;
  if (kind === 0) {
    /* a meadow with a stone or two */ st.push(earth(0, 402));
    if (chance(70)) st.push(stone(x + int(44, 90, 2), 74, int(12, 40, 2), int(30, 90, 5)));
    if (chance(50)) st.push(stone(x - int(80, 120, 2), 74, int(12, 36, 2), int(20, 80, 5)));
    l.inkBudget -= 90;
  } else if (kind === 1) {
    /* a pillar in the water */ const w = int(76, 130, 2),
      a = x - int(30, w - 30, 2);
    top = int(90, 130, 5);
    st.push(stone(a, 34, w, top - 34));
    const k = wet();
    pits.push({ x: 0, y: 34, w: a, h: 36, kind: k }, { x: a + w, y: 34, w: 402 - a - w, h: 36, kind: k });
  } else if (kind === 2) {
    /* a hollow */ const a = x - int(40, 80, 2),
      b = x + int(40, 80, 2),
      h = int(30, 80, 5);
    st.push(earth(0, a, 74 + h), earth(a, b - a), earth(b, 402 - b, 74 + int(20, 80, 5)));
    l.inkBudget -= 110;
  } else if (kind === 3) {
    /* a shelf with one wall */ const left = chance(50),
      w = int(110, 160, 2),
      a = left ? x - int(34, 50, 2) : x - w + int(34, 50, 2);
    top = int(90, 120, 5);
    st.push(stone(a, 34, w, top - 34), stone(left ? a : a + w - 14, top, 14, int(60, 130, 5)));
    const k = wet();
    pits.push({ x: 0, y: 34, w: a, h: 36, kind: k }, { x: a + w, y: 34, w: 402 - a - w, h: 36, kind: k });
  } else if (kind === 4) {
    /* a seesaw */ top = 155;
    l.planks = [{ x: x + int(-10, 10, 2), y: 150, w: int(180, 280, 10), limit: int(16, 28, 2) }];
    pits.push({ x: 0, y: 34, w: 402, h: 40, kind: "water" });
  } else {
    /* half a house, with honey under the roof */ const left = chance(50),
      w = int(130, 180, 2),
      a = left ? x - 50 : x + 50 - w;
    st.push(earth(0, 402), stone(a, 160, w, 14), stone(left ? a : a + w - 14, 74, 14, 86));
    l.honey = [{ x: left ? a + w - 44 : a + 4, y: 144, w: 40, h: 16 }];
    l.inkBudget -= 80;
  }
  l.dogs.push({ id: "dog", x, y: top + 18 });
  if (kind !== 5 && kind !== 4 && chance(kind === 0 || kind === 2 ? 55 : 35))
    l.fans = [
      {
        x: 0,
        y: chance(50) ? top : top + 90,
        w: 402,
        h: int(110, 170, 10),
        way: chance(50) ? "left" : "right",
        push: int(400, 1300, 50),
        bees: 60,
      } as FanSpec,
    ];
  if (kind !== 5 && chance(kind === 0 || kind === 2 ? 60 : 30))
    l.rocks = [{ x: x + int(-60, 60, 5), y: int(400, 460, 10), r: int(15, 20), at: int(2, 7) }];
  if (kind !== 5 && chance(25)) {
    const s = chance(50) ? 1 : -1;
    l.forbidden = [
      { x: x + (s > 0 ? int(56, 80, 2) : -int(126, 150, 2)), y: top + int(0, 30, 5), w: 70, h: int(50, 100, 5) },
    ];
  }
  /* and something close to him that a tiny circle would have to go through: a flame beside him where he has room, a blade or a patch
     without ink over his head */
  const side = chance(50) ? 1 : -1,
    fx = x + side * int(38, 42),
    room = st.some((q) => q.type === "rect" && q.y! + q.h! === top && q.x! <= fx - 16 && q.x! + q.w! >= fx + 16),
    way = !st.some((q) => q.type === "rect" && q.y! + q.h! > top && q.x! < fx + 14 && q.x! + q.w! > fx - 14);
  const near = int(0, 2);
  if (near === 0 && room && way) l.fires = [{ x: fx, y: top }];
  else if (near === 1 && kind !== 5) l.saws = [{ x, y: top + int(53, 56), r: 9 }];
  else l.forbidden = [...(l.forbidden ?? []), { x: x - 24, y: top + 40, w: 48, h: int(16, 24, 2) }];
  l.inkBudget += 50;
  const at = [60, 131, 201, 271, 342].filter(() => chance(45)),
    n = int(9, 14);
  if (!at.length) at.push(201);
  l.hives = at.map((q, i) => ({ x: q, y: 660, count: Math.ceil(n / at.length), delay: 1 + (i && chance(30) ? 3 : 0) }));
  return l;
};
/** A page with its stored line as the solution: [number, which random line, how many of 500 random lines win, of 60 tiny circles, of 12 small roofs]. */
export const dressed = ([seed, line]: readonly number[]): Level => {
  const l = page(seed),
    p = randomLines(l, line + 1)[line],
    ink = inkOf([p]);
  l.stars = [Math.round(ink * 1.08), Math.min(l.inkBudget - 5, Math.round(ink * 1.3))];
  l.solution = { strokes: [{ points: p.map((q) => [q.x, q.y]) }], waitSeconds: 14 };
  return l;
};
export const DAYS = days as number[][];
/** Days since the first of January 2026 by the calendar on the wall, so a page changes at midnight. */
export const dayNumber = (d = new Date()) =>
  Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(2026, 0, 1)) / 864e5);
export const pageOf = (day: number) => DAYS[((day % DAYS.length) + DAYS.length) % DAYS.length];
