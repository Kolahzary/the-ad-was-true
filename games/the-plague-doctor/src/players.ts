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
const need = (t: Town, s: State, i: number) => BOOK[i].needs;
/** The place that tells most: where the illnesses that are left differ most. */
const wise = (t: Town, s: State, p: Patient) => {
  const left = R.possible(t, s, p, BOOK);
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
const union = (ills: number[]) => [...new Set(ills.flatMap((i) => BOOK[i].needs))];
const has = (s: State, cup: number[]) => cup.every((h) => s.herbs[h] > 0);
/** Looks until it is sure, the worst first; one cup for two illnesses if the candle is short. */
export const careful = (): Head => ({
  night: (t, s) => {
    for (let round = 0; round < 40; round++) {
      const wait = s.patients
        .filter((p) => !p.cup && !p.well)
        .filter((p) => !(p.bad > 0 && !p.bed && R.freeBeds(s) < 1))
        .sort((a, b) => b.bad - a.bad || R.possible(t, s, a, BOOK).length - R.possible(t, s, b, BOOK).length);
      if (!wait.length) return;
      let did = false;
      for (const p of wait) {
        const left = R.possible(t, s, p, BOOK),
          cup = union(left);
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
        const q = wise(t, s, p);
        if (q >= 0 && R.look(s, p, q)) {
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
      for (const p of s.patients) {
        const l = R.possible(t, s, p, BOOK);
        for (const i of l) for (const h of BOOK[i].needs) want[h] += 1 / l.length;
      }
      const h = want.map((w, i) => w * 1.4 - s.herbs[i]).reduce((a, v, i, all) => (v > all[a] ? i : a), 0);
      if (!R.pick(s, h)) break;
    }
  },
});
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
export const thorough = (): Head => {
  const base = careful();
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
