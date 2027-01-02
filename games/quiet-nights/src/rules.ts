// The week on the ship: who sleeps where, what the night does, and whether it can still end well. No luck, everything is known before.
// Evening: one move (two people change beds, or one goes into a free one), then money on what is broken, and everybody earns or learns tomorrow.
// Night: everybody sleeps well or badly. Day: who slept badly neither earns nor learns. Whoever goes ashore must have learnt their trade.
export const HOT = 1,
  WET = 2,
  COLD = 4,
  NOISE = 8;
export interface Person {
  /** Who it is: the name and the pictures. */
  who: string;
  /** What they sleep through, as bits. */
  minds: number;
  snores?: boolean;
  /** Snores only this week, and hears no noise: the page says why. */
  cold?: boolean;
  /** Coins for a day of work. */
  earn?: number;
  /** So many days they have to learn. Without money there is nothing to earn, so every good night is one: three at most. */
  need?: number;
  /** Has learnt already, and earns what the week calls raise on top. */
  learnt?: boolean;
  /** Goes ashore on the morning of this day, and is gone in the night of it. */
  leaves?: number;
  /** Comes aboard on this day. The bed is kept free until then. */
  comes?: number;
  /** Can mend things cheaply without money, but earns nothing that day. */
  hand?: boolean;
}
export interface Fault {
  cabin: number;
  /** HOT: a fan that stands still. WET: a porthole that leaks. */
  kind: number;
  /** Breaks only on this day. */
  from?: number;
}
export interface Week {
  id: string;
  name: string;
  /** What the page says on the first evening. */
  first?: string;
  /** Beds in each cabin, from the top. */
  beds: number[];
  people: Person[];
  /** The cabin of each of them on the first evening. */
  start: number[];
  faults: Fault[];
  /** What each night brings, as bits. 0: a calm one. */
  nights: number[];
  /** So many bad nights are allowed. One more, and the week is lost. */
  bad: number;
  /** Money. A week without it has no purse, no soup and no repairs. raise: what somebody earns more who has learnt. */
  mend?: { purse: number; soup: number; cheap: number; good: number; raise: number };
}
/** In this week somebody has other work than earning: to learn, or to mend something by hand. Without money there is nothing to choose. */
export const choice = (w: Week) => !!w.mend && w.people.some((p) => p.need || p.hand);
export const count = (bits: number) => {
  let n = 0;
  for (; bits; bits &= bits - 1) n++;
  return n;
};
/** Has gone ashore: the bed is free. */
export const away = (w: Week, p: number, d: number) => d >= (w.people[p].leaves ?? Infinity);
/** Not here in night d: has left, or comes later. */
export const gone = (w: Week, p: number, d: number) => away(w, p, d) || d < (w.people[p].comes ?? 0);
/** What keeps somebody awake in night d: HOT, WET, COLD, NOISE, or 0. at: the cabin of each, whole: what is mended, as bits. */
export const wakes = (w: Week, d: number, at: number[], whole: number, p: number): number => {
  if (gone(w, p, d)) return 0;
  const { minds } = w.people[p];
  for (const [i, f] of w.faults.entries())
    if (f.cabin === at[p] && d >= (f.from ?? 0) && !((whole >> i) & 1) && w.nights[d] & f.kind & ~minds) return f.kind;
  if (!(minds & NOISE) && at.some((c, q) => q !== p && c === at[p] && w.people[q].snores && !gone(w, q, d)))
    return NOISE;
  return 0;
};
/** Who sleeps badly in night d, as bits. */
export const badly = (w: Week, d: number, at: number[], whole: number) =>
  at.reduce((all, _, p) => (wakes(w, d, at, whole, p) ? all | (1 << p) : all), 0);
/** Everything one evening can make of the beds. The first is to leave them as they are. */
export const moves = (w: Week, d: number, at: number[]): number[][] => {
  const seen = new Map([[at.join(), at]]),
    /* these people lie there now */
    put = (...now: [number, number][]) => {
      const b = at.slice();
      for (const [p, c] of now) b[p] = c;
      if (!seen.has(b.join())) seen.set(b.join(), b);
    },
    free = w.beds.slice();
  at.forEach((c, p) => !away(w, p, d) && free[c]--);
  for (let p = 0; p < at.length; p++) {
    if (gone(w, p, d)) continue;
    for (let c = 0; c < free.length; c++) if (c !== at[p] && free[c] > 0) put([p, c]);
    for (let q = p + 1; q < at.length; q++) if (!gone(w, q, d) && at[p] !== at[q]) put([p, at[q]], [q, at[p]]);
  }
  return [...seen.values()];
};

/* ---------- the best that can be done ---------- */
/** One evening of a plan. */
export interface Evening {
  at: number[];
  /** Mended for this night, and for good, as bits. */
  cheap: number;
  good: number;
  /** Who sleeps badly. */
  ill: number;
  /** Who does their other work tomorrow: learns, or has mended something by hand. As bits. */
  jobs: number;
  purse: number;
}
interface State {
  bad: number;
  purse: number;
  evening: Evening | null;
  before: State | null;
}
interface Place {
  at: number;
  whole: number;
  /** What everybody still has to learn, two bits each. */
  left: number;
  /** None of them is worse than another in bad nights and in money. */
  states: State[];
}
/** [price, mended tonight, mended for good, who sleeps badly, 1 if somebody mends it by hand] */
type Shop = [number, number, number, number, number];
/** What a player may not do, to see what a week is about. */
export interface Without {
  moves?: boolean;
  /** Only moves that help tonight. */
  ahead?: boolean;
}
/** The fewest bad nights with which everybody goes ashore with their trade, and how. Null: more than `most`, or not at all.
    Exact: a good repair is only looked at in a night in which it helps somebody, earlier it would never be better. */
export const solve = (w: Week, most = w.bad, without: Without = {}): { bad: number; plan: Evening[] } | null => {
  const people = w.people,
    days = w.nights.length,
    cabins = w.beds.length,
    money = w.mend,
    learners = people.flatMap((p, i) => (p.need ? [i] : [])),
    beds = new Map<number, number[]>(),
    reached = new Map<string, number[]>(),
    slept = new Map<string, number>(),
    shops = new Map<string, Shop[]>();
  const code = (at: number[]) => {
    const k = at.reduce((x, c) => x * cabins + c, 0);
    if (!beds.has(k)) beds.set(k, at);
    return k;
  };
  const once = <T>(from: Map<string, T>, key: string, make: () => T): T => {
    if (!from.has(key)) from.set(key, make());
    return from.get(key)!;
  };
  const reach = (d: number, at: number) => once(reached, `${d} ${at}`, () => moves(w, d, beds.get(at)!).map(code));
  const ill = (d: number, at: number, whole: number) =>
    once(slept, `${d} ${at} ${whole}`, () => badly(w, d, beds.get(at)!, whole));
  const hand = people.findIndex((p) => p.hand);
  /* the ways to shop for these beds: every thing that is bought must help somebody tonight */
  const shop = (d: number, at: number, whole: number) =>
    once(shops, `${d} ${at} ${whole}`, () => {
      const list: Shop[] = [];
      if (!money) return [[0, 0, 0, ill(d, at, whole), 0]];
      const asked = w.faults.flatMap((f, i) =>
        !((whole >> i) & 1) &&
        w.nights[d] & f.kind &&
        d >= (f.from ?? 0) &&
        beds.get(at)!.some((c, p) => c === f.cabin && !gone(w, p, d))
          ? [i]
          : [],
      );
      for (let m = 0; m < 1 << asked.length; m++) {
        const on = asked.filter((_, i) => (m >> i) & 1),
          all = on.reduce((x, i) => x | (1 << i), 0),
          x = ill(d, at, whole | all);
        if (on.some((i) => ill(d, at, whole | (all & ~(1 << i))) === x)) continue;
        for (let g = 0; g < 1 << on.length; g++) {
          const good = on.reduce((y, i, j) => ((g >> j) & 1 ? y | (1 << i) : y), 0),
            cheap = all & ~good,
            price = count(good) * money.good + count(cheap) * money.cheap;
          list.push([price, cheap, good, x, 0]);
          if (hand >= 0 && cheap && !gone(w, hand, d)) list.push([price - money.cheap, cheap, good, x, 1]);
        }
      }
      return list;
    });
  const left = (all: number, i: number) => (all >> (2 * i)) & 3;
  let now: Place[] = [
    {
      at: code(w.start),
      whole: 0,
      left: learners.reduce((x, p, i) => x | (people[p].need! << (2 * i)), 0),
      states: [{ bad: 0, purse: money?.purse ?? 0, evening: null, before: null }],
    },
  ];
  for (let d = 0; d < days; d++) {
    const next = new Map<string, Place>(),
      /* the days that remain after this one */
      remain = learners.map((p) => (people[p].leaves ?? days) - d - 1);
    for (const from of now)
      for (const at of without.moves ? [from.at] : reach(d, from.at))
        for (const [price, cheap, good, x, byHand] of shop(d, at, from.whole)) {
          if (without.ahead && at !== from.at && count(x) >= count(ill(d, from.at, from.whole | cheap | good)))
            continue;
          /* who could learn tomorrow, and what the others bring */
          const can: number[] = [];
          let base = 0;
          for (const [p, one] of people.entries()) {
            if ((x >> p) & 1 || gone(w, p, d) || (byHand && p === hand)) continue;
            const i = learners.indexOf(p);
            if (i >= 0 && left(from.left, i)) can.push(i);
            else base += (one.earn ?? 0) + (i >= 0 || one.learnt ? (money?.raise ?? 0) : 0);
          }
          for (let u = 0; u < 1 << can.length; u++) {
            let earned = base,
              rest = from.left,
              jobs = byHand ? 1 << hand : 0;
            for (const [j, i] of can.entries())
              if ((u >> j) & 1) {
                rest -= 1 << (2 * i);
                if (money) jobs |= 1 << learners[i];
              } else earned += people[learners[i]].earn ?? 0;
            if (remain.some((n, i) => left(rest, i) > Math.max(0, n))) continue;
            const whole = from.whole | good,
              key = `${at} ${whole} ${rest}`;
            for (const s of from.states) {
              const bad = s.bad + count(x),
                purse = money ? s.purse - price + earned - money.soup : 0;
              if (bad > most || (money && (s.purse < price || purse < 0))) continue;
              const place = next.get(key) ?? { at, whole, left: rest, states: [] };
              next.set(key, place);
              if (place.states.some((y) => y.bad <= bad && y.purse >= purse)) continue;
              place.states = place.states.filter((y) => y.bad < bad || y.purse > purse);
              place.states.push({
                bad,
                purse,
                evening: { at: beds.get(at)!, cheap, good, ill: x, jobs, purse },
                before: s,
              });
            }
          }
        }
    now = [...next.values()];
  }
  const best = now
    .flatMap((q) => q.states)
    .reduce<State | null>((a, b) => (!a || b.bad < a.bad || (b.bad === a.bad && b.purse > a.purse) ? b : a), null);
  if (!best) return null;
  const plan: Evening[] = [];
  for (let s: State | null = best; s?.evening; s = s.before) plan.unshift(s.evening);
  return { bad: best.bad, plan };
};

/* ---------- a week that is being played ---------- */
export interface Now {
  /** The evening that comes next. */
  d: number;
  /** The cabin of each. */
  at: number[];
  /** Hearts lost so far. */
  bad: number;
  purse: number;
  /** What is mended for good, as bits. */
  whole: number;
  /** The good nights that each still needs before the exam. */
  left: number[];
  /** lost: too many hearts. poor: no money left for the soup. failed: an exam after too few good nights. */
  over: "" | "won" | "lost" | "poor" | "failed";
}
export const begin = (w: Week): Now => ({
  d: 0,
  at: w.start.slice(),
  bad: 0,
  purse: w.mend?.purse ?? 0,
  whole: 0,
  left: w.people.map((p) => p.need ?? 0),
  over: "",
});
/** The day of the exam: in the harbour, or when they go ashore. */
export const exam = (w: Week, p: number) => w.people[p].leaves ?? w.nights.length;
/** May they lie like this tonight? */
export const may = (w: Week, s: Now, at: number[]) => moves(w, s.d, s.at).some((a) => a.join() === at.join());
/** What is broken and matters tonight, as bits: only that can be mended. */
export const broken = (w: Week, s: Now) =>
  w.mend
    ? w.faults.reduce(
        (x, f, i) => (!((s.whole >> i) & 1) && w.nights[s.d] & f.kind && s.d >= (f.from ?? 0) ? x | (1 << i) : x),
        0,
      )
    : 0;
/** Who is mending something by hand tonight, as a bit: one thing, and it costs nothing. */
const byHand = (w: Week, cheap: number, jobs: number) =>
  cheap ? w.people.reduce((x, p, i) => (p.hand ? x | (jobs & (1 << i)) : x), 0) : 0;
export const price = (w: Week, cheap: number, good: number, jobs = 0) =>
  w.mend ? (count(cheap) - count(byHand(w, cheap, jobs))) * w.mend.cheap + count(good) * w.mend.good : 0;
/** What comes in tomorrow: whoever slept badly earns nothing, and neither does whoever has other work. left: what they still had to learn. */
export const earned = (w: Week, d: number, ill: number, jobs = 0, left: number[] = []) =>
  w.people.reduce((n, p, i) => (((ill | jobs) >> i) & 1 || gone(w, i, d) ? n : n + wage(w, i, left[i])), 0);
/** A night, and the morning after it. cheap, good: what is mended for this night, and for the whole week. jobs: who has other work than earning. */
export const sleep = (w: Week, s: Now, at: number[], cheap = 0, good = 0, jobs = 0): Now => {
  const ill = badly(w, s.d, at, s.whole | cheap | good),
    bad = s.bad + count(ill),
    d = s.d + 1,
    purse = w.mend ? s.purse - price(w, cheap, good, jobs) + earned(w, s.d, ill, jobs, s.left) - w.mend.soup : 0,
    /* without money every good night is a day of learning */
    learns = w.mend ? jobs : -1,
    left = s.left.map((n, p) => (n && (learns >> p) & 1 && !((ill >> p) & 1) && !gone(w, p, s.d) ? n - 1 : n));
  return {
    left,
    d,
    at: at.slice(),
    bad,
    purse,
    whole: s.whole | good,
    over:
      bad > w.bad
        ? "lost"
        : purse < 0
          ? "poor"
          : left.some((n, p) => n && exam(w, p) <= d)
            ? "failed"
            : d === w.nights.length
              ? "won"
              : "",
  };
};
/** Who can do other work tomorrow: learn for an exam that isn't done yet, or mend by hand. */
export const able = (w: Week, s: Now) =>
  choice(w) ? w.people.flatMap((p, i) => ((p.hand || s.left[i]) && !gone(w, i, s.d) ? [i] : [])) : [];
/** What somebody brings home from a day of work. left: the days they still have to learn. */
export const wage = (w: Week, p: number, left: number) => {
  const one = w.people[p];
  return (one.earn ?? 0) + (one.learnt || (one.need && !left) ? (w.mend?.raise ?? 0) : 0);
};
/** Everything that can be bought tonight, and who can do other work: [for this night, for the whole week, jobs], as bits. The first is nothing. */
export const shops = (w: Week, s: Now): [number, number, number][] => {
  const on = w.faults.flatMap((_, i) => ((broken(w, s) >> i) & 1 ? [i] : [])),
    other = able(w, s),
    all: [number, number, number][] = [];
  for (let c = 0; c < 3 ** on.length; c++) {
    let cheap = 0,
      good = 0;
    for (const [j, i] of on.entries()) {
      const way = Math.floor(c / 3 ** j) % 3;
      if (way === 1) cheap |= 1 << i;
      if (way === 2) good |= 1 << i;
    }
    for (let m = 0; m < 1 << other.length; m++) {
      const jobs = other.reduce((x, p, i) => ((m >> i) & 1 ? x | (1 << p) : x), 0);
      /* by hand, but nothing that is for one night */
      if (!cheap && other.some((p) => w.people[p].hand && (jobs >> p) & 1)) continue;
      if (price(w, cheap, good, jobs) <= s.purse) all.push([cheap, good, jobs]);
    }
  }
  return all;
};
/** What is left of the week, as a week of its own. */
export const remaining = (w: Week, s: Now): Week => {
  const later = (day: number | undefined) => day && Math.max(0, day - s.d);
  return {
    ...w,
    start: s.at,
    nights: w.nights.slice(s.d),
    faults: w.faults.flatMap((f, i) => ((s.whole >> i) & 1 ? [] : [{ ...f, from: later(f.from) }])),
    people: w.people.map((p, i) => ({
      ...p,
      leaves: later(p.leaves),
      comes: later(p.comes),
      need: s.left[i],
      learnt: p.learnt || (!!p.need && !s.left[i]),
    })),
    mend: w.mend && { ...w.mend, purse: s.purse },
  };
};
/** The fewest hearts this week can still cost, or null when it is more than `most`. */
export const fewest = (w: Week, s: Now, most = w.bad): number | null => {
  /* the week is over: nothing that is left could still go well */
  if (s.over) return s.over === "won" && s.bad <= most ? s.bad : null;
  const rest = solve(remaining(w, s), most - s.bad);
  return rest && rest.bad + s.bad;
};
/** 3 when it can't be done better, 2 with one heart less, 1 for everybody else who came to the harbour. */
export const starsFor = (w: Week, bad: number) => {
  const best = solve(w)!.bad;
  return bad <= best ? 3 : bad === best + 1 ? 2 : 1;
};

/* ---------- a week that somebody left in the middle ---------- */
/** An evening that is over: how it began, and what was done, as a word. */
export interface Past {
  now: Now;
  /** The bed of everybody: cabin * 2, and 1 more for the one on the right. */
  beds: number[];
  did: string;
}
/** Where everybody lies on the first evening. */
export const firstBeds = (w: Week) => {
  const full = w.beds.map(() => 0);
  return w.start.map((c) => c * 2 + full[c]++);
};
/** One sign for the bed of each, where there is a choice one for the work, and two for what was mended. */
export const word = (beds: number[], cheap: number, good: number, jobs: number | null = null) =>
  [...beds, ...(jobs === null ? [] : [jobs]), cheap, good].map((n) => n.toString(36)).join("");
/** What was done on an evening: who lay where, what was mended for that night and for good, and who had other work. */
export const done = (w: Week, { did }: Past) => {
  const all = [...did].map((c) => parseInt(c, 36)),
    [cheap, good] = all.slice(-2);
  return {
    at: all.slice(0, w.people.length).map((b) => b >> 1),
    cheap,
    good,
    jobs: choice(w) ? all[w.people.length] : 0,
  };
};
/** One thing more that there was money for on that evening, or a new one instead of gum, and with the same beds and the same work the week could still have ended with
    at most so many bad nights. The cheapest, or null. */
export const missed = (w: Week, past: Past, most = w.bad): { fault: number; good: boolean } | null => {
  const { at, cheap, good, jobs } = done(w, past);
  for (const better of [false, true])
    for (const fault of w.faults.keys()) {
      const bit = 1 << fault,
        now = better ? [cheap & ~bit, good | bit] : [cheap | bit, good];
      if (good & bit || (!better && cheap & bit)) continue;
      if (!shops(w, past.now).some(([c, g, j]) => c === now[0] && g === now[1] && j === jobs)) continue;
      if (fewest(w, sleep(w, past.now, at, now[0], now[1], jobs), most) !== null) return { fault, good: better };
    }
  return null;
};
/** Somebody who should have done the other thing: with the same beds, and nothing else mended than that by hand, the week could still be saved. to:
    whether the other work would have been right, and not earning. */
export const instead = (w: Week, past: Past, most = w.bad): { p: number; to: boolean } | null => {
  const { at, cheap, good, jobs } = done(w, past);
  for (const p of able(w, past.now)) {
    const other = jobs ^ (1 << p);
    for (const [c, g, j] of shops(w, past.now)) {
      /* whoever mends by hand needs something to mend, also when nothing was mended that evening */
      if (g !== good || j !== other || (c !== cheap && (cheap || !w.people[p].hand || count(c) > 1))) continue;
      if (fewest(w, sleep(w, past.now, at, c, good, other), most) !== null) return { p, to: !!(other & (1 << p)) };
    }
  }
  return null;
};
/** The first new one that cost too much: with gum or string there, and the same beds and work, the week could have gone better from then on. Or null. */
export const dear = (w: Week, past: Past[]): { d: number; fault: number } | null => {
  for (const p of past) {
    const { at, cheap, good, jobs } = done(w, p);
    for (const fault of w.faults.keys()) {
      const bit = 1 << fault;
      if (!(good & bit)) continue;
      const [was, could] = [
        sleep(w, p.now, at, cheap, good, jobs),
        sleep(w, p.now, at, cheap | bit, good & ~bit, jobs),
      ].map((s) => fewest(w, s) ?? Infinity);
      if (could < was) return { d: p.now.d, fault };
    }
  }
  return null;
};
/** Plays the evenings again, by the rules. null: that isn't possible in this week, or the week would be over. */
export const again = (w: Week, text: string): { past: Past[]; now: Now; beds: number[] } | null => {
  /* a save comes from outside */
  if (typeof text !== "string") return null;
  const past: Past[] = [];
  let now = begin(w),
    beds = firstBeds(w);
  for (const did of text.split(".")) {
    const all = [...did].map((c) => parseInt(c, 36)),
      next = all.slice(0, w.people.length),
      [cheap, good] = all.slice(-2),
      jobs = choice(w) ? all[w.people.length] : 0,
      at = next.map((b) => b >> 1),
      /* whoever is ashore keeps the number of a bed in which somebody else may lie by now */
      here = next.filter((_, p) => !away(w, p, now.d));
    if (
      all.length !== w.people.length + (choice(w) ? 3 : 2) ||
      new Set(here).size !== here.length ||
      next.some((b, p) => gone(w, p, now.d) && b !== beds[p]) ||
      !next.every((b) => b % 2 < w.beds[b >> 1]) ||
      !may(w, now, at) ||
      !shops(w, now).some(([c, g, j]) => c === cheap && g === good && j === jobs)
    )
      return null;
    past.push({ now, beds, did });
    now = sleep(w, now, at, cheap, good, jobs);
    beds = next;
    if (now.over) return null;
  }
  return { past, now, beds };
};
