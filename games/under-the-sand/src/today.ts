// A new place every morning, the same for everyone.
import { WHO } from "./maps.ts";
import { play } from "./players.ts";
import { ROCK, TRUNK, begin, type Chart, type Folk, type Site } from "./rules.ts";

const luckOf = (seed: number) => {
  let a = (seed * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
/** What a map needs so that nobody gets stuck: enough trunks and boulders on this side of everything. */
const draft = (luck: () => number): Chart | null => {
  const int = (a: number, b: number) => a + Math.floor(luck() * (b - a + 1)),
    w = 16,
    /* from the camp at the bottom upwards */
    yards = [8, int(5, 6), int(5, 6)],
    h = yards.reduce((a, b) => a + b + 2, 0),
    rows = Array.from({ length: h }, () => Array<string>(w).fill("#")),
    sites: Site[] = [],
    people: Folk[] = [],
    names = Object.keys(WHO).sort(() => 0),
    name = () => names.splice(int(0, names.length - 1), 1)[0];
  let bottom = h - 2,
    logs = 0,
    stones = 0,
    okay = true;
  yards.forEach((high, i) => {
    const top = bottom - high + 1;
    for (let y = top; y <= bottom; y++) for (let x = 1; x < w - 1; x++) rows[y][x] = ".";
    const /* a free place, with a cell of air around it */
      put = (a: number, b: number, f: (x: number, y: number) => void) => {
        for (let t = 0; t < 80; t++) {
          const x = int(2, w - 2 - a),
            y = int(top + (i < 2 ? 1 : 0), bottom - b + 1 - (i ? 1 : 0));
          let free = true;
          for (let v = -1; v <= b; v++)
            for (let u = -1; u <= a; u++)
              if (x + u > 0 && x + u < w - 1 && y + v >= top && y + v <= bottom && rows[y + v][x + u] !== ".")
                free = false;
          if (free) return f(x, y);
        }
        okay = false;
      },
      one = (q: string) => put(1, 1, (x, y) => (rows[y][x] = q)),
      person = (deep: boolean) => {
        const n = name(),
          id = `${people.length + 1}`;
        people.push({ id, name: n, good: WHO[n] });
        if (!deep) return one(id);
        put(3, 3, (x, y) => {
          for (let v = 0; v < 3; v++) for (let u = 0; u < 3; u++) rows[y + v][x + u] = ":";
          rows[y + 1][x + 1] = id;
        });
      },
      site = (what: Site["what"], plank: number, stone: number) => {
        const id = "ABCDEFGH"[sites.length];
        sites.push({ id, what, plank: plank || undefined, stone: stone || undefined });
        logs -= plank;
        stones -= stone;
        return id;
      };
    if (!i) {
      put(1, 1, (x, y) => (rows[y][x] = "@"));
      put(2, 2, (x, y) => {
        rows[y][x] = "S";
        rows[y][x + 1] = "s";
      });
      person(false);
      person(luck() < 0.5);
      if (luck() < 0.45) one(luck() < 0.6 ? site("well", 0, 6) : site("tower", 8, 0));
    } else {
      person(luck() < 0.6);
      if (luck() < 0.6) {
        /* somebody behind a door */
        const id = site("door", int(5, 7) * 2, 0),
          n = name();
        one(id);
        people.push({ id: `${people.length + 1}`, name: n, good: WHO[n], in: id });
      } else person(false);
    }
    const plank = int(6, 10) * 2,
      stone = luck() < 0.4 ? int(3, 5) * 2 : 0;
    if (i < 2) {
      logs -= plank - (stone ? 6 : 0);
      stones -= stone;
    }
    while (logs < (i < 2 ? 4 : 0) || (!i && logs < 8)) {
      one("t");
      logs += TRUNK;
      if (!okay) return;
    }
    while (stones < 0) {
      one("o");
      stones += ROCK;
      if (!okay) return;
    }
    if (i < 2) {
      /* the way up */
      const id = "ABCDEFGH"[sites.length],
        what = luck() < 0.6 ? "bridge" : "ladder",
        x = int(3, w - 5);
      sites.push({ id, what, plank: plank - (stone ? 6 : 0), stone: stone || undefined });
      for (let y = top - 2; y < top; y++)
        for (let u = 0; u < w; u++) {
          if (what === "bridge") rows[y][u] = "~";
          if (u === x || u === x + 1) rows[y][u] = id;
        }
    }
    bottom = top - 3;
  });
  if (!okay) return null;
  return {
    id: "today",
    name: "Today's place",
    text: "",
    rows: rows.map((r) => r.join("").replace("s", ".")),
    sites,
    people,
    time: 999,
    left: [0, 0],
  };
};
const cache = new Map<number, Chart>();
export const todayOf = (n: number): Chart => {
  const old = cache.get(n);
  if (old) return old;
  const luck = luckOf(n);
  for (;;) {
    const c = draft(luck);
    if (!c) continue;
    if (begin(c).places.length !== c.sites.length) continue;
    const w = play(c, "once", 320);
    if (w.over !== "won" || w.t < 90 || w.t > 230) continue;
    c.time = timeOf(w.t);
    c.left = [Math.floor(c.time - w.t * 1.1), Math.floor(c.time - w.t * 1.25)];
    cache.set(n, c);
    return c;
  }
};
/** The storm gives two fifths more than somebody needs who gives everybody one job and leaves it at that. */
export const timeOf = (t: number, more = 1.42) => Math.ceil((t * more) / 5) * 5;
