// Simulated doctors.
import * as R from "./rules.ts";
import { BOOK, PEOPLE } from "./towns.ts";
import type { Patient, State, Town } from "./rules.ts";

export interface Head {
  night: (t: Town, s: State) => void;
  day: (t: Town, s: State) => void;
}
const parts = [0, 1, 2, 3, 4, 5],
  rng = (seed: number) => {
    let i = 0;
    return () => R.luck(seed, ++i);
  };
/** The place that tells most: where the illnesses that are left differ most. */
const wise = (p: Patient, left: number[]) => {
  let best = -1,
    low = left.length;
  for (const q of parts)
    if (!p.seen[q]) {
      const n = [0, 1, 2].map((v) => left.filter((i) => BOOK[i].signs[q] === v).length),
        w = n.reduce((a, b) => a + b * b, 0) / left.length;
      if (w < low - 1e-9) {
        low = w;
        best = q;
      }
    }
  return best;
};
/** All pairs of herbs that could be the right ones for this patient. */
const pairs = (t: Town, s: State, p: Patient, all: ReturnType<typeof R.readings>) => {
  const out = new Map<string, number[]>();
  for (const n of all)
    for (const i of R.pages(t, s))
      if (R.mates(t, s, p).every((q) => R.fits(q, i, BOOK, n[i]))) out.set([...n[i]].sort().join(""), n[i]);
  return [...out.values()];
};
/** The cup that covers most of these pairs, from what is there; more of what one has plenty of. */
const tries = (s: State, all: number[][]) => {
  let best: number[] = [],
    top = 0;
  const h = R.HERBS.map((_, i) => i).filter((i) => s.herbs[i] > 0);
  for (const a of h)
    for (const b of h)
      for (const c of h) {
        if (!(a < b && b < c)) continue;
        const v =
          all.filter((q) => q.every((k) => [a, b, c].includes(k))).length +
          (s.herbs[a] + s.herbs[b] + s.herbs[c]) / 100;
        if (v > top) {
          top = v;
          best = [a, b, c];
        }
      }
  return top >= 1 ? best : [];
};
const has = (s: State, cup: number[]) => cup.every((h) => s.herbs[h] > 0);
/** Looks until it is sure, the worst first; one cup for two illnesses if the candle is short. */
export const careful = (): Head => ({
  night: (t, s) => {
    for (let round = 0; round < 40; round++) {
      const book = R.readings(t, s, BOOK),
        fit = new Map(s.patients.map((p) => [p, R.possible(t, s, p, BOOK, book)]));
      const wait = s.patients
        .filter((p) => !p.cup && !p.well)
        .filter((p) => !(p.bad > 0 && !p.bed && R.freeBeds(s) < 1))
        .sort((a, b) => b.bad - a.bad || fit.get(a)!.length - fit.get(b)!.length);
      if (!wait.length) return;
      let did = false;
      const test: Patient[] = [];
      for (const p of wait) {
        const left = fit.get(p)!,
          all = pairs(t, s, p, book),
          cup = [...new Set(all.flat())];
        if (left.length === 1 && cup.length > R.CUP) {
          /* a torn page: try what could be missing */
          test.push(p);
          continue;
        }
        if (left.length === 1 || cup.length <= R.CUP) {
          if (has(s, cup) && !R.whyNot(s, p, cup)) {
            R.give(s, p, cup, BOOK);
            did = true;
            break;
          }
          if (left.length === 1) continue;
        }
        /* keep one for the cup */
        if (s.candle < 2) continue;
        const q = wise(p, left);
        if (q >= 0 && R.look(s, p, q)) {
          did = true;
          break;
        }
      }
      /* what may go wrong is tried last, and with those who can still be ill for a night */
      if (!did)
        for (const p of test.sort((a, b) => a.bad - b.bad)) {
          const cup = tries(s, pairs(t, s, p, book));
          if (cup.length && !R.whyNot(s, p, cup)) {
            R.give(s, p, cup, BOOK);
            did = true;
            break;
          }
        }
      if (!did) return;
    }
  },
  day: (t, s) => {
    /* tries every way to close houses and takes the one after which fewest fall ill */
    const after = (c: State) => {
      const d = R.copy(c);
      let n = 0;
      for (let i = s.night; i < t.nights; i++) {
        const f = R.falls(t, d);
        n += f.length * (i === s.night ? 1.3 : 1);
        for (const w of f) d.fate[w] = "ill";
        for (const [, to] of R.spread(t, d)) d.rats.push(to);
        for (const [m, h] of t.later ?? [])
          if (m === i + 1 && !d.shut.includes(h) && !d.rats.includes(h)) d.rats.push(h);
      }
      return n;
    };
    for (;;) {
      let best = -1,
        low = after(s) - 0.4;
      t.houses.forEach((_, h) => {
        const c = R.copy(s),
          cost = R.costOf(s, h);
        if (!R.close(c, h)) return;
        const v = after(c) + cost * 0.35;
        if (v < low) {
          low = v;
          best = h;
        }
      });
      if (best < 0) break;
      R.close(s, best);
    }
    while (s.hands > 0) {
      /* what is short for those who are ill or will be */
      const want = R.HERBS.map(() => 0),
        n = R.falls(t, s).length + s.patients.length,
        about = t.ills.filter(([, f]) => f <= s.night);
      for (const [i] of about) for (const h of BOOK[i].needs) want[h] += n / about.length;
      const book = R.readings(t, s, BOOK);
      for (const p of s.patients) {
        const l = R.possible(t, s, p, BOOK, book);
        for (const i of l) for (const h of BOOK[i].needs) want[h] += 1 / l.length;
      }
      const h = want.map((w, i) => w * 1.4 - s.herbs[i]).reduce((a, v, i, all) => (v > all[a] ? i : a), 0);
      if (!R.pick(s, h)) break;
    }
  },
});
/** Goes on from here to the end, on a copy. */
export const goOn = (t: Town, from: State, head: Head) => {
  const s = R.copy(from);
  while (s.now !== "end")
    if (s.now === "night") {
      head.night(t, s);
      R.dawn(t, s, PEOPLE);
    } else {
      head.day(t, s);
      R.evening(t, s, BOOK);
    }
  return s;
};
/** For the card after a lost town: the last of its mornings from which a careful doctor still brings it through, -1 if there is none. */
export const lastGood = (t: Town, mornings: State[]) => {
  let i = mornings.length - 1;
  while (i >= 0 && !goOn(t, mornings[i], careful()).won) i--;
  return i;
};
/** Takes the first illness that fits what is seen, and mostly picks herbs. */
export const hasty = (seed: number, looks = 1): Head => {
  const r = rng(seed);
  return {
    night: (t, s) => {
      for (const p of [...s.patients]) {
        for (let i = 0; i < looks; i++) {
          const q = parts.filter((k) => !p.seen[k]);
          if (R.possible(t, s, p, BOOK).length > 1) R.look(s, p, q[Math.floor(r() * q.length)]);
        }
        const left = R.possible(t, s, p, BOOK),
          i = left[Math.floor(r() * left.length)];
        R.give(s, p, BOOK[i].needs, BOOK);
      }
    },
    day: (t, s) => {
      while (s.hands > 0) {
        if (r() < 0.55) {
          const h =
            r() < 0.7 && s.rats.length ? s.rats[Math.floor(r() * s.rats.length)] : Math.floor(r() * t.houses.length);
          if (R.close(s, h)) continue;
        }
        const low = s.herbs.indexOf(Math.min(...s.herbs));
        if (!R.pick(s, r() < 0.5 ? low : Math.floor(r() * 6))) break;
      }
    },
  };
};
/** Gives anybody any cup. */
export const careless = (seed: number): Head => {
  const r = rng(seed);
  return {
    night: (t, s) => {
      for (const p of [...s.patients]) R.give(s, p, BOOK[t.ills[Math.floor(r() * t.ills.length)][0]].needs, BOOK);
    },
    day: (t, s) => {
      while (s.hands > 0 && R.pick(s, Math.floor(r() * 6)));
    },
  };
};
/** Doesn't notice that one roof means one illness. */
export const unaware = (head: Head): Head => ({
  night: (t, s) => head.night({ ...t, roof: false }, s),
  day: head.day,
});
export const play = (t: Town, head: Head, log?: (w: string) => void) => {
  const s = R.begin(t, PEOPLE.length, BOOK);
  for (let i = 0; i < 40 && s.now !== "end"; i++) {
    if (s.now === "night") {
      const had = s.patients.length,
        c = s.candle;
      head.night(t, s);
      log?.(
        `night ${s.night} ill ${had} candle ${c}->${s.candle} well ${s.patients.filter((p) => p.well).length} herbs ${s.herbs} beds ${R.freeBeds(s)}/${s.beds} rats ${s.rats}`,
      );
      R.dawn(t, s, PEOPLE);
    } else {
      head.day(t, s);
      R.evening(t, s, BOOK);
    }
  }
  return s;
};

/** Thinks every day through to the end, for every pair of things that can be done. */
export const thorough = (base = careful()): Head => {
  const rest = (t: Town, s: State) => {
    const c = R.copy(s);
    R.evening(t, c, BOOK);
    while (c.now !== "end") {
      if (c.now === "night") {
        base.night(t, c);
        R.dawn(t, c, PEOPLE);
      } else {
        base.day(t, c);
        R.evening(t, c, BOOK);
      }
    }
    return R.lost(c) * 100 + c.fate.filter((f) => f !== "ok").length - c.night * 0.1;
  };
  type Way = { s: State; v: number };
  return {
    night: base.night,
    day: (t, s) => {
      const b = R.copy(s);
      base.day(t, b);
      let best: Way = { s: b, v: rest(t, b) },
        ways: Way[] = [{ s, v: 0 }];
      while (ways.length) {
        const on: Way[] = [],
          seen = new Set<string>();
        for (const w of ways)
          for (let m = 0; m < t.houses.length + 6; m++) {
            const c = R.copy(w.s);
            if (!(m < 6 ? R.pick(c, m) : R.close(c, m - 6))) continue;
            const key = JSON.stringify([c.herbs, [...c.shut].sort()]);
            if (seen.has(key)) continue;
            seen.add(key);
            const v = rest(t, c);
            on.push({ s: c, v });
            if (v < best.v) best = { s: c, v };
          }
        ways = on.sort((a, b) => a.v - b.v).slice(0, 12);
      }
      Object.assign(s, best.s);
    },
  };
};

/* ---------- doctors with a habit: a careful night, but every day the same ---------- */
const least = (s: State) => s.herbs.indexOf(Math.min(...s.herbs)),
  well = (t: Town, s: State, h: number) => t.houses[h].who.filter((w) => s.fate[w] === "ok").length;
const garden = (s: State) => {
  while (s.hands > 0 && R.pick(s, least(s)));
};
export const HABITS: Record<string, Head["day"]> = {
  "rests all day": () => {},
  "only picks herbs": (_t, s) => garden(s),
  "always drives rats out": (t, s) => {
    for (const h of [...s.rats].sort((a, b) => well(t, s, b) - well(t, s, a))) R.close(s, h);
    garden(s);
  },
  "always closes where the arrows point": (t, s) => {
    for (const [, to] of R.spread(t, s)) R.close(s, to);
    garden(s);
  },
  "closes one house and picks": (t, s) => {
    const first = R.spread(t, s)[0];
    if (first) R.close(s, first[1]);
    garden(s);
  },
};
export const habit = (name: string): Head => ({ night: careful().night, day: HABITS[name] });
/** The herbs of a page, as far as the book of this town knows them. */
const read = (t: Town, s: State, i: number) => R.readings(t, s, BOOK)[0]?.[i] ?? BOOK[i].needs;
/** Looks at one, and gives the same cup to everybody who begins alike. */
export const alike = (): Head => ({
  day: careful().day,
  night: (t, s) => {
    const known: Record<string, number[]> = {};
    for (const p of [...s.patients]) {
      const first = p.seen.map((v, i) => (v ? `${i}${BOOK[p.ill].signs[i]}` : "")).join("");
      if (!known[first]) {
        for (const q of parts) if (R.possible(t, s, p, BOOK).length > 1) R.look(s, p, q);
        known[first] = read(t, s, R.possible(t, s, p, BOOK)[0]);
      }
      R.give(s, p, known[first], BOOK);
    }
  },
});
/** Never looks: the newest page that fits. */
export const blind = (): Head => ({
  day: careful().day,
  night: (t, s) => {
    for (const p of [...s.patients]) R.give(s, p, read(t, s, R.possible(t, s, p, BOOK).at(-1)!), BOOK);
  },
});
