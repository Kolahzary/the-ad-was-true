// A new track every morning, the same for everyone.
import { TOOLS, bagsOf, layOut, runAlone, type Kind, type Piece, type Tool, type Track } from "./rules.ts";
import { WHO, way } from "./tracks.ts";

const PARTS: Record<string, [number, number]> = {
  road: [17, 30],
  river: [18, 30],
  cliff: [6, 11],
  gap: [17, 26],
  ice: [18, 28],
  down: [26, 42],
  mud: [14, 26],
  wind: [22, 34],
};
const FORKS = [
  "[pick: cliff 6 road 28 / river 34]",
  "[pick: cliff 6 ice 28 / mud 30]",
  "[umbrella: lift 7 gap 30 / cliff 7 road 22]",
  "[umbrella: lift 7 wind 30 / ice 32]",
  "[fins: river 34 / road 18 cliff 6]",
  "[fins: river 32 / mud 16 road 18]",
  "[tray: down 38 / road 20 river 16]",
];
const luckOf = (seed: number) => {
  let a = (seed * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
const cache = new Map<number, Track>();
export const todayOf = (n: number): Track => {
  const old = cache.get(n);
  if (old) return old;
  const luck = luckOf(n),
    int = (k: number) => Math.floor(luck() * k);
  for (;;) {
    /* never the same ground twice in a row, a road at the end, one or two signs */
    const kinds = Object.keys(PARTS) as Kind[],
      pieces: Piece[] = way("road 20"),
      signs = [2 + int(2), luck() < 0.5 ? 6 + int(2) : -1];
    let was: Kind = "road";
    for (let i = 0; i < 9; i++) {
      if (signs.includes(i)) {
        pieces.push(...way(FORKS[int(FORKS.length)]));
        was = "lift";
        continue;
      }
      const all = kinds.filter((k) => k !== was && (i < 8 || k !== "road")),
        k = all[int(all.length)],
        [a, b] = PARTS[k];
      pieces.push({ k, n: a + int(b - a + 1) });
      was = k;
    }
    pieces.push({ k: "road", n: 20 });
    const segs = layOut(pieces),
      runs = bagsOf(TOOLS)
        .map((bag) => ({
          bag,
          good: runAlone(segs, { bag, late: [-0.2, 0.25, -0.2, 0.3] }).secs,
          slow: runAlone(segs, { bag, late: [0.9] }).secs,
        }))
        .sort((a, b) => a.good - b.good);
    /* more than one good bag, and about forty seconds */
    if (runs[1].good > runs[0].good * 1.06 || runs[0].good < 28 || runs[0].good > 42) continue;
    const main = Math.min(
        Math.max(runs[0].good * 1.05, runs[1].good * 1.012),
        Math.min(...runs.map((r) => r.slow)) * 0.98,
      ),
      goal = [Math.max(main * 1.06, runs[0].slow * 1.01), main],
      who = Object.keys(WHO),
      rivals = goal.map((g) => {
        const w = WHO[who.splice(int(who.length), 1)[0]],
          own = runs.filter((r) => r.bag.includes(w.loves));
        let best = { d: 1e9, bag: own[0].bag as Tool[], late: w.late };
        for (const { bag } of own.slice(0, 3))
          for (let q = -0.2; q < 1.4; q += 0.1) {
            const late = w.late.map((x) => Math.round((x + q) * 100) / 100),
              d = Math.abs(runAlone(segs, { bag, late }).secs - g);
            if (d < best.d) best = { d, bag, late };
          }
        return { name: w.name, bag: best.bag, late: best.late, d: best.d };
      });
    if (rivals.some((r) => r.d > 0.8)) continue;
    const t: Track = {
      id: "today",
      name: "Today's track",
      pieces,
      shelf: [...TOOLS],
      rivals: rivals.map(({ name, bag, late }) => ({ name, bag, late })),
    };
    cache.set(n, t);
    return t;
  }
};
