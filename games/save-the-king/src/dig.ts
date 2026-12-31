// Save the king, the cellars under the board: the rules. What one matches is gone for good and leaves a hole, nothing falls down and
// nothing comes in. Above the board stands a tank, and what is in it runs down through the holes into the rooms below. Nothing here
// draws or calls Math.random: the same level and moves always end the same way.
import { H, N, W, type Move } from "./rules";

export type Stuff = "water" | "lava";
/** What is in a room under the board: him, a key behind a fire (water puts it out), a key in ice (lava thaws it), or nothing. */
export type Room = "king" | "fire" | "ice" | "empty";
export interface Tank {
  stuff: Stuff;
  /** The columns it stands over. */ from: number;
  to: number;
  /** It breaks open by itself after so many moves. */ opens?: number;
}
export interface Dig {
  id: string;
  name: string;
  /** A row for each string, from the top: b y r g p a piece, a big letter a barrel of that colour, # rock, . a hole. */ dug: string[];
  tanks: Tank[];
  /** From the left, each so many columns wide. */ rooms: { what: Room; w: number }[];
  /** With this many moves the ceiling is all the way down. */ moves: number;
  /** Three stars and two stars, in moves. */ stars: [number, number];
  /** One way through, for the hint. */ way: [number, number][];
  tip?: string;
  fresh?: string[];
}
export type End = "won" | Stuff | "late" | "stuck";
export interface Pit {
  cells: string[];
  wet: (Stuff | null)[];
  left: number;
  made: number;
  /** The rooms whose key is free. */ free: number[];
  /** Columns at the bottom where something runs out. */ out: { col: number; stuff: Stuff }[];
  over: End | null;
  /** The cells it ran through on its way to him. */ path: number[];
}
const COLOURS = "byrgp",
  low = (c: string) => c.toLowerCase(),
  isPiece = (c: string) => COLOURS.includes(low(c));
export const isBarrel = (c: string) => c !== low(c);
/** Which room is under a column. */
export const roomOf = (l: Dig, col: number) => {
  let n = 0;
  for (let x = l.rooms[0].w; x <= col; x += l.rooms[n].w) n++;
  return n;
};

/** Where one tank runs to: down as long as it can, sideways where it can't, and up again in a hollow that is full. */
const runs = (s: Pit, t: Tank, taken: (Stuff | null)[]) => {
  const full = new Set<number>(),
    run = new Set<number>(),
    meet = new Set<number>(),
    out = new Set<number>();
  const shut = (i: number) => {
    if (taken[i] && taken[i] !== t.stuff) {
      meet.add(i);
      return true;
    }
    return s.cells[i] !== "." || full.has(i);
  };
  const fall = (top: number) => {
    const x = top % W,
      first = (top / W) | 0;
    let y = first;
    for (;;) {
      const i = y * W + x;
      if (shut(i)) return;
      run.add(i);
      if (y === H - 1) {
        out.add(x);
        return;
      }
      if (shut(i + W)) break;
      if (run.has(i + W)) return;
      y++;
    }
    for (; y >= first; y--) {
      const row = [y * W + x];
      let spills = false;
      for (const d of [-1, 1])
        for (let u = x + d; u >= 0 && u < W; u += d) {
          const i = y * W + u;
          if (shut(i)) break;
          row.push(i);
          run.add(i);
          if (y === H - 1 || !shut(i + W)) {
            spills = true;
            if (y === H - 1 || !run.has(i + W)) fall(i);
            break;
          }
        }
      run.add(y * W + x);
      if (spills) return;
      row.forEach((i) => full.add(i));
    }
  };
  /* each hollow that is full now is a new floor, so it all runs once more from the top */
  for (let n = -1; n !== full.size;) {
    n = full.size;
    run.clear();
    for (let x = t.from; x <= t.to; x++) if (!shut(x)) fall(x);
  }
  return { all: [...new Set([...run, ...full])], meet, out };
};
/** From where it came out back up to the tank, the shortest wet way. */
const traced = (s: Pit, end: number) => {
  const from = new Map([[end, -1]]),
    queue = [end];
  for (const i of queue) {
    if (i < W) {
      const way = [i];
      for (let k = from.get(i)!; k >= 0; k = from.get(k)!) way.push(k);
      return way;
    }
    for (const j of [i - W, i % W ? i - 1 : -1, i % W < W - 1 ? i + 1 : -1])
      if (j >= 0 && s.wet[j] === s.wet[end] && !from.has(j)) {
        from.set(j, i);
        queue.push(j);
      }
  }
  return [end];
};
/** Lets everything run until it rests. Where lava and water meet, that spot turns to rock. */
const flow = (l: Dig, s: Pit) => {
  for (;;) {
    const wet: Pit["wet"] = Array(N).fill(null),
      out: Pit["out"] = [];
    let rock = false;
    for (const t of l.tanks) {
      if (s.made < (t.opens ?? 0)) continue;
      const r = runs(s, t, wet);
      for (const i of r.meet) s.cells[i] = "#";
      if ((rock = r.meet.size > 0)) break;
      for (const i of r.all) wet[i] = t.stuff;
      for (const col of r.out) if (!out.some((o) => o.col === col)) out.push({ col, stuff: t.stuff });
    }
    if (rock) continue;
    s.wet = wet;
    s.out = out;
    break;
  }
  for (const { col, stuff } of s.out) {
    const n = roomOf(l, col),
      { what } = l.rooms[n];
    if (what === "king") {
      s.over = stuff;
      s.path = traced(s, (H - 1) * W + col);
    } else if ((what === "fire" ? stuff === "water" : what === "ice" && stuff === "lava") && !s.free.includes(n))
      s.free.push(n);
  }
  const keys = l.rooms.filter((r) => r.what === "fire" || r.what === "ice").length;
  if (!s.over && s.free.length === keys) s.over = "won";
};
export const digIn = (l: Dig): Pit => {
  const s: Pit = {
    cells: [...l.dug.join("")],
    wet: [],
    left: l.moves,
    made: 0,
    free: [],
    out: [],
    over: null,
    path: [],
  };
  flow(l, s);
  return s;
};
export const same = (s: Pit): Pit => ({
  ...s,
  cells: [...s.cells],
  wet: [...s.wet],
  free: [...s.free],
  out: [...s.out],
  path: [...s.path],
});

/** Every set of three or more in a row; rows and columns that share a piece are one set. */
export const setsIn = (c: string[]) => {
  const rows: number[][] = [];
  const scan = (start: number, step: number, len: number) => {
    for (let k = 0; k < len;) {
      const v = low(c[start + k * step]);
      let n = 1;
      while (k + n < len && low(c[start + (k + n) * step]) === v) n++;
      if (n > 2 && isPiece(v)) rows.push(Array.from({ length: n }, (_, j) => start + (k + j) * step));
      k += n;
    }
  };
  for (let y = 0; y < H; y++) scan(y * W, 1, W);
  for (let x = 0; x < W; x++) scan(x, W, H);
  const out: number[][] = [];
  for (const r of rows) {
    const all = new Set(r);
    for (const g of out.filter((q) => q.some((i) => r.includes(i)))) {
      g.forEach((i) => all.add(i));
      out.splice(out.indexOf(g), 1);
    }
    out.push([...all]);
  }
  return out;
};
/** What a move takes away, and which barrels it leaves. A barrel takes everything around it along, except rock. */
export const taken = (s: Pit, { a, b }: Move) => {
  const c = [...s.cells],
    gone = new Set<number>(),
    left: [number, string][] = [],
    queue: number[] = [];
  const hit = (i: number) => {
    if (gone.has(i)) return;
    gone.add(i);
    if (isBarrel(c[i])) queue.push(i);
  };
  if (a === b) hit(a);
  else {
    [c[a], c[b]] = [c[b], c[a]];
    for (const g of setsIn(c)) {
      g.forEach(hit);
      if (g.length > 3) left.push([[b, a].find((i) => g.includes(i)) ?? g[0], low(c[g[0]]).toUpperCase()]);
    }
  }
  for (const i of queue)
    for (let y = Math.max(0, ((i / W) | 0) - 1); y <= Math.min(H - 1, ((i / W) | 0) + 1); y++)
      for (let x = Math.max(0, (i % W) - 1); x <= Math.min(W - 1, (i % W) + 1); x++)
        if (isPiece(c[y * W + x])) hit(y * W + x);
  return { cells: c, gone, left };
};
/** Two pieces that may change places. Whether that makes a set is another question. */
export const loose = (s: Pit, a: number, b: number) => isPiece(s.cells[a]) && isPiece(s.cells[b]);
export const digMoves = (s: Pit): Move[] => {
  const out: Move[] = [];
  if (s.over) return out;
  for (let i = 0; i < N; i++) {
    if (isBarrel(s.cells[i])) out.push({ a: i, b: i });
    for (const j of [i % W < W - 1 ? i + 1 : N, i + W])
      if (j < N && loose(s, i, j) && low(s.cells[i]) !== low(s.cells[j])) {
        const c = [...s.cells];
        [c[i], c[j]] = [c[j], c[i]];
        if (setsIn(c).length) out.push({ a: i, b: j });
      }
  }
  return out;
};
export const digMove = (l: Dig, s: Pit, m: Move) => {
  const t = taken(s, m);
  s.cells = t.cells;
  for (const i of t.gone) s.cells[i] = ".";
  for (const [i, c] of t.left) s.cells[i] = c;
  s.made++;
  s.left--;
  flow(l, s);
  if (!s.over && s.left <= 0) s.over = "late";
  if (!s.over && !digMoves(s).length) s.over = "stuck";
};
/** The shortest way out from here, looking at so many boards at most. null: there is none, or it is too far to see. */
export const wayOut = (l: Dig, from: Pit, most = 6000): Move[] | null => {
  let at: { s: Pit; way: Move[] }[] = [{ s: from, way: [] }],
    n = 0;
  const seen = new Set<string>();
  while (at.length) {
    const next: typeof at = [];
    for (const q of at)
      for (const m of digMoves(q.s)) {
        const s = same(q.s),
          way = [...q.way, m];
        digMove(l, s, m);
        if (s.over === "won") return way;
        const key = s.cells.join("");
        if (++n > most) return null;
        if (s.over || seen.has(key)) continue;
        seen.add(key);
        next.push({ s, way });
      }
    at = next;
  }
  return null;
};
