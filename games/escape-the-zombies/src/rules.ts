// The rules, without a page: a floor of squares with walls between them. Everything moves only when the player does.
// Zombies come straight at the player and never walk around anything. That is their weakness, and the whole game.
export type Item = "a" | "b" | "c" | "mop" | "clock";
export interface Level {
  id: string;
  name: string;
  /** Lines of walls and lines of squares, in turn. See `read`. */
  map: string[];
  /** Steps for three stars. The shortest way is a little shorter. */
  par: number;
  /** Things the player sees for the first time. */
  fresh?: string[];
  tip?: string;
}
/** A sliding door and its mats have the same mark. */
export type Mark = "1" | "2";
export interface Zombie {
  at: number;
  /** Two squares for every step of the player instead of one. */
  fast: boolean;
  awake: boolean;
}
export interface State {
  me: number;
  hand: Item[];
  /** Where the friend is, or -1. */
  friend: number;
  joined: boolean;
  zombies: Zombie[];
  items: Map<number, Item>;
  boxes: Set<number>;
  holes: Set<number>;
  /** Doors and planks that are still shut: edge to what it is. */
  shut: Map<number, "A" | "B" | "C" | "=">;
  clock: { at: number; left: number } | null;
  steps: number;
  over: "out" | "bitten" | "friend" | null;
}
/** Right, down, left, up, wait, wind up the clock. */
export type Move = 0 | 1 | 2 | 3 | 4 | 5;
export const WAIT = 4,
  WIND = 5,
  RING = 8;
export type Happening =
  | { what: "take"; item: Item; at: number }
  | { what: "drop"; item: Item; at: number }
  | { what: "open" | "smash"; edge: number }
  | { what: "hit" | "fall" | "wake"; zombie: number; at: number }
  | { what: "push" | "plug"; from: number; to: number }
  | { what: "walk"; zombie: number; path: number[] }
  | { what: "join" | "ring" | "silent"; at: number };

export interface Floor {
  w: number;
  h: number;
  exit: number;
  desks: Set<number>;
  /** Edges nobody ever gets through. */
  walls: Set<number>;
  /** Sliding doors, edge to mark, and the squares with the mats that hold them open. */
  slides: Map<number, Mark>;
  mats: Map<number, Mark>;
  start: State;
}
const DX = [1, 0, -1, 0],
  DY = [0, 1, 0, -1];
/** The edge on side d of square i. Every square owns the one on its right (even) and the one below it (odd). */
export const edge = (f: Floor, i: number, d: number) =>
  d === 0 ? i * 2 : d === 1 ? i * 2 + 1 : d === 2 ? (i - 1) * 2 : (i - f.w) * 2 + 1;
/** The square on side d, or -1 outside the building. */
export const next = (f: Floor, i: number, d: number) => {
  const x = (i % f.w) + DX[d],
    y = Math.floor(i / f.w) + DY[d];
  return x < 0 || y < 0 || x >= f.w || y >= f.h ? -1 : y * f.w + x;
};
const ITEM: Record<string, Item> = { a: "a", b: "b", c: "c", m: "mop", o: "clock" };
/** Somebody or something that stands on a mat with mark 1 when the floor begins. */
const ON: Record<string, string> = { Z: "z", R: "r", S: "s", T: "t", F: "f", H: "#" };
/** @ the player, E the way out, z a zombie, r a runner, s and t the same but asleep, f the friend,
    a b c keys, m a mop, o a clock, # a cabinet, O a hole, X a desk, 1 2 mats, Z R S T F H like z r s t f # but on a mat 1.
    On the edges: - and | walls, A B C locked doors, = planks, 1 2 sliding doors. */
export const read = (map: string[]): Floor => {
  const w = (map[0].length - 1) / 2,
    h = (map.length - 1) / 2,
    s: State = {
      me: -1,
      hand: [],
      friend: -1,
      joined: false,
      zombies: [],
      items: new Map(),
      boxes: new Set(),
      holes: new Set(),
      shut: new Map(),
      clock: null,
      steps: 0,
      over: null,
    },
    f: Floor = { w, h, exit: -1, desks: new Set(), walls: new Set(), slides: new Map(), mats: new Map(), start: s };
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x,
        sign = map[y * 2 + 1][x * 2 + 1] ?? " ",
        c = ON[sign] ?? sign;
      if (ON[sign]) f.mats.set(i, "1");
      if (c === "1" || c === "2") f.mats.set(i, c);
      if (c === "@") s.me = i;
      if (c === "E") f.exit = i;
      if ("zrst".includes(c)) s.zombies.push({ at: i, fast: c === "r" || c === "t", awake: c === "z" || c === "r" });
      if (c === "f") s.friend = i;
      if (c === "#") s.boxes.add(i);
      if (c === "O") s.holes.add(i);
      if (c === "X") f.desks.add(i);
      if (ITEM[c]) s.items.set(i, ITEM[c]);
      for (const [e, q] of [
        [i * 2, map[y * 2 + 1][x * 2 + 2]],
        [i * 2 + 1, map[y * 2 + 2][x * 2 + 1]],
      ] as [number, string][]) {
        if (q === "|" || q === "-") f.walls.add(e);
        if (q === "A" || q === "B" || q === "C" || q === "=") s.shut.set(e, q);
        if (q === "1" || q === "2") f.slides.set(e, q);
      }
    }
  return f;
};
export const copy = (s: State): State => ({
  ...s,
  hand: [...s.hand],
  zombies: s.zombies.map((z) => ({ ...z })),
  items: new Map(s.items),
  boxes: new Set(s.boxes),
  holes: new Set(s.holes),
  shut: new Map(s.shut),
  clock: s.clock && { ...s.clock },
});
/** Does somebody or something stand on square i? */
export const heavy = (s: State, i: number) =>
  s.me === i || s.friend === i || s.boxes.has(i) || s.zombies.some((z) => z.at === i);
/** Is the sliding door on edge e open? Every mat with its mark must be held down. It never shuts between two who walk together. */
export const slid = (f: Floor, s: State, e: number) => {
  const mark = f.slides.get(e);
  if (!mark) return true;
  if (s.joined) {
    const i = e >> 1,
      j = e % 2 ? i + f.w : i + 1;
    if ((s.me === i && s.friend === j) || (s.me === j && s.friend === i)) return true;
  }
  for (const [i, m] of f.mats) if (m === mark && !heavy(s, i)) return false;
  return true;
};
/** Is there nothing between square i and the one on side d? */
export const free = (f: Floor, s: State, i: number, d: number) => {
  const e = edge(f, i, d);
  return next(f, i, d) >= 0 && !f.walls.has(e) && !s.shut.has(e) && (!f.slides.size || slid(f, s, e));
};
/** Two hands with a friend, one alone. */
export const hands = (s: State) => (s.joined ? 2 : 1);

/** Which way a zombie on square i wants to go to reach t: the longer way first, sideways if both are as long. */
export const wants = (f: Floor, i: number, t: number) => {
  const dx = (t % f.w) - (i % f.w),
    dy = Math.floor(t / f.w) - Math.floor(i / f.w),
    h = dx > 0 ? 0 : 2,
    v = dy > 0 ? 1 : 3;
  return Math.abs(dx) >= Math.abs(dy) ? [...(dx ? [h] : []), ...(dy ? [v] : [])] : [v, ...(dx ? [h] : [])];
};
/** One step. Null if it can't be done: a wall, a locked door without the key, a hole. */
export const step = (f: Floor, old: State, move: Move, log?: Happening[]): State | null => {
  if (old.over) return null;
  const s = copy(old),
    from = s.me;
  if (move === WIND) {
    const k = s.hand.indexOf("clock");
    if (k < 0) return null;
    s.hand.splice(k, 1);
    s.clock = { at: from, left: RING + 1 };
    log?.push({ what: "ring", at: from });
    s.zombies.forEach((z, zombie) => {
      if (!z.awake) log?.push({ what: "wake", zombie, at: z.at });
      z.awake = true;
    });
  } else if (move !== WAIT) {
    const to = next(f, from, move),
      e = edge(f, from, move);
    if (to < 0 || f.walls.has(e) || f.desks.has(to) || (f.slides.size && !slid(f, s, e))) return null;
    const lock = s.shut.get(e);
    if (lock) {
      const k = s.hand.indexOf(lock === "=" ? "mop" : (lock.toLowerCase() as Item));
      if (k < 0) return null;
      s.hand.splice(k, 1);
      s.shut.delete(e);
      log?.push({ what: lock === "=" ? "smash" : "open", edge: e });
    } else {
      const z = s.zombies.findIndex((q) => q.at === to);
      if (z >= 0) {
        const k = s.hand.indexOf("mop");
        if (k < 0) {
          s.me = to;
          s.steps++;
          s.over = "bitten";
          return s;
        }
        s.hand.splice(k, 1);
        s.zombies[z].at = -1;
        log?.push({ what: "hit", zombie: z, at: to });
      } else {
        if (s.holes.has(to) || (s.friend === to && !s.joined)) return null;
        if (s.boxes.has(to)) {
          const on = next(f, to, move);
          if (
            on < 0 ||
            !free(f, s, to, move) ||
            f.desks.has(on) ||
            s.boxes.has(on) ||
            s.items.has(on) ||
            on === f.exit ||
            on === s.friend ||
            s.zombies.some((q) => q.at === on)
          )
            return null;
          s.boxes.delete(to);
          if (s.holes.delete(on)) log?.push({ what: "plug", from: to, to: on });
          else {
            s.boxes.add(on);
            log?.push({ what: "push", from: to, to: on });
          }
        }
        if (to === f.exit && s.friend >= 0 && !s.joined) return null;
        s.me = to;
        if (s.joined) s.friend = from;
        if (to === f.exit) {
          s.steps++;
          s.over = "out";
          return s;
        }
        const item = s.items.get(to);
        if (item) {
          s.items.delete(to);
          log?.push({ what: "take", item, at: to });
          if (s.hand.length >= hands(s)) {
            const put = s.hand.shift()!;
            s.items.set(to, put);
            log?.push({ what: "drop", item: put, at: to });
          }
          s.hand.push(item);
        }
      }
    }
  }
  s.steps++;
  if (s.friend >= 0 && !s.joined)
    for (let d = 0; d < 4; d++)
      if (free(f, s, s.me, d) && next(f, s.me, d) === s.friend) {
        s.joined = true;
        log?.push({ what: "join", at: s.friend });
      }
  if (s.clock && --s.clock.left <= 0) {
    log?.push({ what: "silent", at: s.clock.at });
    s.clock = null;
  }
  /* now they move, one after the other */
  s.zombies.forEach((z, zombie) => {
    if (z.at < 0 || s.over) return;
    if (!z.awake) {
      for (let d = 0; d < 4; d++)
        if (free(f, s, s.me, d) && next(f, s.me, d) === z.at) {
          z.awake = true;
          log?.push({ what: "wake", zombie, at: z.at });
        }
      return;
    }
    const path: number[] = [];
    for (let n = z.fast ? 2 : 1; n > 0; n--) {
      const goal = s.clock?.at ?? s.me,
        d = wants(f, z.at, goal).find((d) => {
          const to = next(f, z.at, d);
          return (
            free(f, s, z.at, d) &&
            !f.desks.has(to) &&
            !s.boxes.has(to) &&
            to !== f.exit &&
            (to !== s.friend || s.joined) &&
            !s.zombies.some((q) => q.at === to)
          );
        });
      if (d === undefined) break;
      z.at = next(f, z.at, d);
      path.push(z.at);
      if (z.at === s.me || z.at === s.friend) {
        s.over = z.at === s.me ? "bitten" : "friend";
        break;
      }
      if (s.holes.has(z.at)) {
        log?.push({ what: "walk", zombie, path });
        log?.push({ what: "fall", zombie, at: z.at });
        z.at = -1;
        return;
      }
    }
    if (path.length) log?.push({ what: "walk", zombie, path });
  });
  return s;
};
/** The same key for positions from which everything goes the same way. */
export const key = (s: State) =>
  String.fromCharCode(
    s.me + 1,
    s.friend + 1 + (s.joined ? 100 : 0),
    s.clock ? s.clock.at * 16 + s.clock.left : 1000,
    ...s.zombies.map((z) => z.at + 1 + (z.awake ? 100 : 0)),
  ) +
  s.hand.join("") +
  "|" +
  [...s.items]
    .sort((p, q) => p[0] - q[0])
    .map((p) => p.join(""))
    .join() +
  "|" +
  String.fromCharCode(...[...s.boxes].sort((p, q) => p - q), 999, ...s.holes, 999, ...s.shut.keys());

export const MOVES: Move[] = [0, 1, 2, 3, WAIT, WIND];
/** Looks for the shortest way out, all positions of one length after the other. Call `run` until it no longer says "more". */
export const search = (f: Floor, from: State, most = 400000) => {
  const all: { s: State; back: number; move: Move }[] = [{ s: from, back: -1, move: WAIT }],
    seen = new Set([key(from)]);
  let i = 0;
  const way = (k: number) => {
    const p: Move[] = [];
    for (; all[k].back >= 0; k = all[k].back) p.unshift(all[k].move);
    return p;
  };
  return {
    seen: () => seen.size,
    all,
    /** The way out, null if there is none (or it is too far), or "more" after n positions. */
    run: (n = Infinity): Move[] | null | "more" => {
      for (; i < all.length && n > 0; i++, n--) {
        if (all.length > most) return null;
        for (const move of MOVES) {
          const s = step(f, all[i].s, move);
          if (!s || (s.over && s.over !== "out")) continue;
          if (s.over) {
            all.push({ s, back: i, move });
            return way(all.length - 1);
          }
          const k = key(s);
          if (seen.has(k)) continue;
          seen.add(k);
          all.push({ s, back: i, move });
        }
        /* the way there is kept, the position itself is no longer needed */
      }
      return i < all.length ? "more" : null;
    },
  };
};
export const solve = (f: Floor, from = f.start, most?: number) => search(f, from, most).run() as Move[] | null;
/** After a loss: how many steps back there was still a way out. Once it is gone it never comes back, so halving is enough.
 * Call `run` until it no longer says "more". Null if nobody knows. */
export const lastWay = (f: Floor, past: State[], most?: number) => {
  /* from `good` there is a way, from `bad` there is none. Mostly only the last step was wrong */
  let good = -1,
    bad = past.length,
    at = past.length - 1,
    look = at >= 0 ? search(f, past[at], most) : null;
  return {
    run: (n = Infinity): number | null | "more" => {
      while (look) {
        const w = look.run(n);
        if (w === "more") return w;
        if (w) good = at;
        else bad = at;
        at = (good + bad) >> 1;
        look = bad - good > 1 ? search(f, past[at], most) : null;
        if (n < Infinity && look) return "more";
      }
      return good < 0 ? null : past.length - good;
    },
  };
};
