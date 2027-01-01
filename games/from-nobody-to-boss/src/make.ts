// Looks for days: throws places on the hill and keeps what the judge lets through. Used by make.mjs, never by the page.
import { idle, LAZY, lazy, luck, UPWARD } from "./judge.ts";
import { STAIRS } from "./code.ts";
import { begin, isBoss, moves, solve, step, TOP, type Deal, type Town } from "./rules.ts";

export type Dice = () => number;
export const dice = (seed: number): Dice => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
const from = (d: Dice, a: number, b: number) => a + Math.floor(d() * (b - a + 1)),
  one = <T>(d: Dice, l: T[]) => l[Math.floor(d() * l.length)],
  mixed = <T>(d: Dice, l: T[]) => {
    const q = [...l];
    for (let i = q.length - 1; i > 0; i--) {
      const k = Math.floor(d() * (i + 1));
      [q[i], q[k]] = [q[k], q[i]];
    }
    return q;
  };
/** Every place with numbers that make sense for it. */
const PLACE: Record<string, (d: Dice) => Deal> = {
  crates: (d) => {
    const t = from(d, 1, 3);
    return { id: "crates", t, coins: t + from(d, 1, 3), hands: true };
  },
  dishes: (d) => ({ id: "dishes", t: 1, coins: from(d, 2, 3), hands: true }),
  school: (d) => {
    const up = from(d, 1, 3);
    return { id: "school", t: from(d, 1, 2), pay: up + from(d, 0, 2) || 2, up };
  },
  library: (d) => {
    const up = from(d, 1, 3);
    return { id: "library", t: up + from(d, 0, 2) || 2, up };
  },
  cobbler: (d) => ({ id: "cobbler", t: 1, pay: from(d, 3, 5), dress: "shoes" }),
  dance: (d) => ({ id: "dance", t: from(d, 1, 2), wear: "shoes", up: from(d, 2, 4) }),
  tailor: (d) => ({ id: "tailor", t: 1, pay: from(d, 3, 6), dress: "coat" }),
  dinner: (d) => ({ id: "dinner", t: from(d, 1, 2), wear: "coat", up: from(d, 2, 4) }),
  pigs: (d) => ({ id: "pigs", t: from(d, 1, 2), coins: from(d, 4, 6), hands: true, dirty: true }),
  chimney: (d) => ({ id: "chimney", t: 2, coins: from(d, 4, 6), hands: true, dirty: true }),
  bath: (d) => ({ id: "bath", t: 1, pay: from(d, 1, 2), wash: true }),
  lady: (d) => ({ id: "lady", t: from(d, 1, 2), heart: true }),
  bread: () => ({ id: "lady", t: 0, take: "bread", heart: true }),
  hat: () => ({ id: "lady", t: 0, take: "flowers", give: "hat", heart: true }),
  bench: (d) => ({ id: "bench", t: from(d, 1, 3), heart: true }),
  kitten: (d) => ({ id: "kitten", t: from(d, 1, 2), heart: true, dirty: true }),
  post: () => ({ id: "post", t: 0, give: "letter" }),
  sailor: (d) => ({ id: "sailor", t: 0, take: "letter", ...(d() < 0.5 ? { coins: from(d, 3, 6) } : { up: 2 }) }),
  baker: (d) => ({ id: "baker", t: 0, ...(d() < 0.4 ? { pay: from(d, 1, 2) } : {}), give: "bread" }),
  florist: (d) => ({ id: "florist", t: from(d, 0, 1), give: "flowers" }),
  singer: (d) => ({ id: "singer", t: from(d, 0, 1), take: "flowers", give: "drum" }),
  magician: (d) => ({ id: "magician", t: from(d, 0, 1), take: "hat", give: "drum" }),
  band: (d) => ({ id: "band", t: 1, take: "drum", up: from(d, 2, 4) }),
  newspaper: (d) => {
    const t = from(d, 1, 2);
    return { id: "newspaper", t, coins: t + from(d, 1, 3) };
  },
  chess: (d) => ({ id: "chess", t: 1, up: from(d, 1, 2), lv: from(d, 2, 4) }),
  cart: (d) => ({ id: "cart", t: from(d, 1, 2), friend: true }),
  piano: (d) => ({ id: "piano", t: from(d, 1, 2), two: true, coins: from(d, 4, 7) }),
};
/** What a weekday is about, Monday first: what is always there, and what may be there too. */
interface Kit {
  always: string[];
  some: string[];
  /** One of these, for the heart. */
  heart: string[];
  victor?: boolean;
  hours?: boolean;
  coat?: boolean;
}
const WORK = ["crates", "dishes", "newspaper"],
  LEARN = ["school", "library", "chess"];
export const KITS: Kit[] = [
  { always: ["cobbler", "dance"], some: [...WORK, ...LEARN], heart: ["lady", "bench"] },
  { always: ["post", "sailor", "baker"], some: [...WORK, ...LEARN], heart: ["bread"] },
  { always: [], some: [...WORK, ...LEARN, "cobbler dance"], heart: ["lady", "bench"], victor: true },
  {
    always: ["tailor", "dinner"],
    some: [...WORK, ...LEARN, "pigs", "chimney", "bath"],
    heart: ["lady", "bench", "kitten"],
    coat: true,
  },
  { always: ["cart", "piano"], some: [...WORK, ...LEARN, "post sailor"], heart: ["baker bread", "lady"] },
  {
    always: ["florist", "band"],
    some: [...WORK, ...LEARN],
    heart: ["hat singer", "hat magician", "hat singer magician"],
  },
  { always: [], some: [...WORK, ...LEARN, "cobbler dance", "tailor dinner"], heart: ["lady", "bench"], hours: true },
];
/** A hill, thrown together. */
export const thrown = (kit: Kit, d: Dice): Town | null => {
  const has = new Set([...kit.always, ...one(d, kit.heart).split(" ")]),
    all = from(d, 6, 8);
  for (const k of mixed(d, kit.some)) for (const x of k.split(" ")) if (has.size < all) has.add(x);
  if (has.size > 8) return null;
  const deals: (Deal | null)[] = mixed(d, [...[...has].map((k) => PLACE[k](d)), ...Array(8 - has.size).fill(null)]);
  deals.push({ id: "top", t: 0, lv: 1, ...(kit.coat && d() < 0.35 ? { wear: "coat" as const } : {}) });
  const w: Town = {
    stairs: mixed(d, STAIRS)
      .slice(0, from(d, 0, 2))
      .sort((a, b) => a[0] - b[0]),
    start: 0,
    dawn: 6,
    dusk: from(d, 18, 23),
    coins: d() < 0.15 ? 2 : 0,
    deals,
  };
  if (kit.victor) {
    const can = deals.flatMap((x, i) => (x && !x.heart && i !== TOP ? [i] : []));
    w.rival = { at: from(d, 2, 7), wants: mixed(d, can).slice(0, from(d, 2, 3)) };
    if (d() < 0.35) w.rival.wants.push(TOP);
  }
  if (kit.hours) {
    const can = mixed(
      d,
      deals.filter(
        (x): x is Deal =>
          !!x &&
          ["crates", "newspaper", "school", "library", "cobbler", "tailor", "dance", "dinner", "bench"].includes(x.id),
      ),
    ).slice(0, from(d, 2, 3));
    if (can.length < 2) return null;
    for (const x of can)
      if (["dance", "dinner"].includes(x.id) || (x.id === "school" && d() < 0.5)) x.from = from(d, 14, 18);
      else x.till = x.id === "crates" ? from(d, 8, 11) : from(d, 11, 15);
  }
  return w;
};
/** People who change their mind: one way for the first steps, another one after that. How many of them get up there. */
export const moody = (w: Town) => {
  const l = Object.values(LAZY);
  let n = 0,
    won = 0;
  for (const a of l)
    for (const b of l)
      for (const k of a === b ? [0] : [1, 2, 3]) {
        let s = begin(w);
        for (let i = 0; ; i++) {
          const can = moves(w, s),
            f = i < k ? a : b;
          if (isBoss(s) || !can.length) break;
          s = step(w, s, can.sort((x, y) => f(w, s, y) - f(w, s, x) || x - y)[0]);
        }
        n++;
        if (isBoss(s)) won++;
      }
  return won / n;
};
/** What belongs to the weekday, and has to be on the best way with a heart. */
const MUST = [["cobbler", "dance"], ["sailor", "lady"], [], ["tailor", "dinner"], ["cart"], ["band"], []];
/** Why this day is not good enough, or nothing. The cheapest questions first. */
export const wrongWith = (w: Town, weekday: number): string => {
  const s = begin(w),
    kind = solve(w, s, true);
  if (!kind) return "no way";
  const quick = solve(w, s, false)!,
    ids = kind.way.map((i) => w.deals[i]!.id),
    both = new Set([...kind.way, ...quick.way]);
  if (kind.way.length < 5 || kind.way.length > 8 || quick.way.length < 4) return "length";
  if (!MUST[weekday].every((id) => ids.includes(id))) return "not about its weekday";
  if (w.deals.filter((d, i) => d && !both.has(i)).length > 2) return "too much that nobody needs";
  /* one habit all day long, and people who change it */
  if ([...Object.values(LAZY), UPWARD].some((f) => isBoss(lazy(w, f).s))) return "lazy";
  const m = moody(w);
  if (m > 0.03) return "lazy";
  const l = luck(w);
  if (l[0] > 0.08 || l[1] > 0.035) return "luck";
  if (l[0] < 0.005 || l[1] < 0.0004) return "too hard";
  return idle(w, l, kind, quick)[0] ?? "";
};
/** One day for this weekday: the house asks for the highest level that can be had with the good deed. */
const found = (weekday: number, d: Dice, why?: Record<string, number>): Town => {
  for (;;) {
    const w = thrown(KITS[weekday], d);
    if (!w) continue;
    const top = w.deals[TOP]!;
    let lv = 1 + w.deals.reduce((n, x) => n + (x?.up ?? 0), 0);
    for (; lv > 3; lv--) {
      top.lv = lv;
      if (solve(w, begin(w), true)) break;
    }
    if (lv <= 3) continue;
    const no = wrongWith(w, weekday);
    if (why) why[no] = (why[no] ?? 0) + 1;
    if (!no) return w;
  }
};
/** The best of some: nothing stands around unused, and the good deed changes the plan. */
export const look = (weekday: number, d: Dice, why?: Record<string, number>, of = 4): Town => {
  const worth = (w: Town) => {
    const quick = solve(w, begin(w), false)!.way,
      kind = solve(w, begin(w), true)!.way,
      both = new Set([...quick, ...kind]),
      spare = w.deals.filter((x, i) => x && !both.has(i)).length,
      /* how much of the quick way is still right with the good deed in it */
      same = quick.filter((i) => kind.includes(i)).length / quick.length;
    return kind.length * 0.5 - spare - same * 2 - moody(w) * 20;
  };
  return Array.from({ length: of }, () => found(weekday, d, why))
    .map((w) => ({ w, n: worth(w) }))
    .sort((a, b) => b.n - a.n)[0].w;
};
