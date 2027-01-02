// The rules: sand, people, their jobs, and the way of the wood. No drawing in here.
// Lengths are cells, times are seconds. The same steps always give the same day.
export type Good = "log" | "plank" | "stone";
export const GOODS: Good[] = ["log", "plank", "stone"];
export type Job = "dig" | "chop" | "carry" | "saw" | "build";
export const JOBS: Job[] = ["dig", "chop", "carry", "saw", "build"];
/** Not work, but somebody has to: on the plate that keeps a gate open. */
export type Task = Job | "stand";
/** A bridge and a ladder lead on, behind a door sits somebody. A tower shows where people are, and a well makes everybody quicker.
 *  A rock lies in the way until enough people push at the same moment. A gate is open as long as somebody stands on its plate, which
 *  has the same letter, but small. Where it may have stones: with enough of them on the plate it stays open. */
export type Work = "bridge" | "ladder" | "door" | "tower" | "well" | "rock" | "gate";
export interface Site {
  /** The letter on the map. */
  id: string;
  what: Work;
  plank?: number;
  stone?: number;
  /** How many have to push. */
  folk?: number;
  /** Another way to the same yard: when that one is open, nobody needs this one any more. */
  or?: string;
}
export interface Folk {
  /** The digit on the map. */
  id: string;
  name: string;
  /** What this one is good at. The dog has no job, it finds people. */
  good: Job | "sniff";
  /** Behind this door. */
  in?: string;
}
export interface Chart {
  id: string;
  name: string;
  text: string;
  /** # rock, ~ nothing below, space ground, . sand, : a dune, t a trunk, o a boulder, S the saw (two cells), @ the start,
   *  digits people, letters what has to be built. */
  rows: string[];
  sites: Site[];
  people: Folk[];
  /** Seconds until the storm, and what has to be left for three stars and for two. */
  time: number;
  left: [number, number];
}
export const DT = 1 / 30;
export const THIN = 0.35,
  DUNE = 1.5,
  CAP = 8,
  TRUNK = 8,
  ROCK = 6,
  NEAR = 1.45,
  /** Seconds of pushing until a rock is out of the way. */
  PUSH = 3;
/** How fast somebody works who is good at it, somebody who isn't, and you. */
export const GOOD = 2.2,
  PLAIN = 0.8,
  YOU = 1;
export const TAKES: Record<"dig" | "log" | "stone" | "saw" | "build", number> = {
  dig: 1,
  log: 1,
  stone: 1.3,
  saw: 1.5,
  build: 1.1,
};
export type Load = Record<Good, number>;
export const none = (): Load => ({ log: 0, plank: 0, stone: 0 });
export const sum = (l: Load) => l.log + l.plank + l.stone;
export interface Block {
  c: number;
  what: "log" | "stone";
  left: number;
  t: number;
}
export interface Man {
  id: string;
  folk: Folk;
  /** The cell where the sand hides this one. */
  c: number;
  state: "sand" | "door" | "up";
  job: Task | null;
  /** On which plate, and what the job was before. */
  post: string;
  was: Job | null;
  /** Stays there only until this one comes. */
  until: string;
  x: number;
  y: number;
  path: number[];
  /** What it does at the end of the path. */
  goal: {
    k: "dig" | "chop" | "saw" | "build" | "take" | "give" | "stand";
    c: number;
    at: string;
    good?: Good;
    to?: string;
    n?: number;
  } | null;
  load: Load;
  t: number;
  think: number;
  busy: boolean;
  /** Seconds of work, and of standing around. */
  did: number;
  stood: number;
  /** What was done in all: shown at the end. */
  made: number;
}
export interface Place {
  site: Site;
  cells: number[];
  /** Where one stands. */
  spot: number;
  has: Load;
  fixed: number;
  t: number;
  done: boolean;
  /** In front of a rock: where everybody stands, and how many push now. */
  front: number[];
  push: number;
  /** A gate: open right now. */
  open: boolean;
  /** Who is in the gateway. When nobody stands on the plate any more, only they still get through. */
  inside: string[];
}
export interface Saw {
  c: number;
  /** Where the logs lie, where the worker stands, where the planks come out. */
  log: number;
  plank: number;
  t: number;
  on: boolean;
}
export type Event =
  | { is: "sand"; c: number; deep: boolean }
  | { is: "chop"; c: number; what: "log" | "stone"; you: boolean }
  | { is: "made"; you: boolean }
  | { is: "nail"; site: string; you: boolean }
  | { is: "built"; site: string }
  | { is: "gate"; site: string; open: boolean }
  | { is: "found"; who: string }
  | { is: "move"; good: Good; from: [number, number]; to: [number, number]; you: boolean }
  | { is: "show"; what: string; c: number }
  | { is: "won" }
  | { is: "storm" };
export interface World {
  c: Chart;
  w: number;
  h: number;
  /** The map, one letter a cell. */
  map: string[];
  sand: number[];
  blocks: Block[];
  piles: Map<number, Load>;
  places: Place[];
  saw: Saw | null;
  men: Man[];
  you: {
    x: number;
    y: number;
    load: Load;
    t: number;
    vx: number;
    vy: number;
    act: string;
    at: number;
    /** What was just put down there is not picked up at once. */ left: number;
  };
  t: number;
  over: "" | "won" | "storm";
  /** The site that everybody should help first. */
  first: string;
  events: Event[];
}
/** A bridge and a ladder are ways, and so is the place where a rock was. The rest is not. */
const opens = (s: Site) => s.what === "bridge" || s.what === "ladder" || s.what === "rock" || s.what === "gate";
const isLetter = (q: string) => q >= "A" && q <= "Z" && q !== "S";
export const begin = (c: Chart): World => {
  const h = c.rows.length,
    w = Math.max(...c.rows.map((r) => r.length)),
    map = c.rows.flatMap((r) => [...r.padEnd(w, "#")]);
  let you = 0,
    saw: Saw | null = null;
  const blocks: Block[] = [];
  map.forEach((q, i) => {
    if (q === "@") you = i;
    if (q === "S" && !saw) saw = { c: i, log: 0, plank: 0, t: 0, on: false };
    if (q === "t") blocks.push({ c: i, what: "log", left: TRUNK, t: 0 });
    if (q === "o") blocks.push({ c: i, what: "stone", left: ROCK, t: 0 });
  });
  const W: World = {
    c,
    w,
    h,
    map,
    sand: map.map((q) =>
      q === "#" || q === "~" || q === " " || q === "@" || isLetter(q) ? 0 : q === ":" ? DUNE : THIN,
    ),
    blocks,
    piles: new Map(),
    places: [],
    saw,
    men: [],
    you: {
      x: (you % w) + 0.5,
      y: Math.floor(you / w) + 0.5,
      load: none(),
      t: 0,
      vx: 0,
      vy: 0,
      act: "",
      at: -1,
      left: -1,
    },
    t: 0,
    over: "",
    first: "",
    events: [],
  };
  /* sand lies thick where most of what is around is thick */
  map.forEach((q, i) => {
    if (!/[a-z1-9S]/.test(q)) return;
    const l = around(W, i).filter((k) => map[k] === ":" || map[k] === "." || map[k] === " ");
    if (l.filter((k) => map[k] === ":").length * 2 > l.length) W.sand[i] = DUNE;
  });
  for (const f of c.people) {
    const at = f.in ? map.indexOf(f.in) : map.indexOf(f.id);
    if (at < 0) throw new Error(`${c.id}: ${f.name} is nowhere`);
    W.men.push({
      id: f.id,
      folk: f,
      c: at,
      state: f.in ? "door" : "sand",
      job: null,
      post: "",
      was: null,
      until: "",
      x: (at % w) + 0.5,
      y: Math.floor(at / w) + 0.5,
      path: [],
      goal: null,
      load: none(),
      t: 0,
      think: 0,
      busy: false,
      did: 0,
      stood: 0,
      made: 0,
    });
  }
  /* where one stands to build: the first cell one can come to, when everything before it is built */
  const all = c.sites.map((site) => ({ site, cells: map.flatMap((q, i) => (q === site.id ? [i] : [])) })),
    seen = new Set([you]),
    list = [you],
    open = new Set<string>();
  for (;;) {
    for (let i = 0; i < list.length; i++)
      for (const k of sides(W, list[i]))
        if (!seen.has(k) && (/[ .:a-z1-9@]/.test(map[k]) || open.has(map[k]))) {
          seen.add(k);
          list.push(k);
        }
    let more = false;
    for (const q of all) {
      if (W.places.some((p) => p.site === q.site)) continue;
      const spot = list.find((i) =>
        q.site.what === "gate"
          ? map[i] === q.site.id.toLowerCase()
          : !isLetter(map[i]) &&
            !/[a-zS]/.test(map[i]) &&
            map[i - 1] !== "S" &&
            sides(W, i).some((k) => q.cells.includes(k)),
      );
      if (spot === undefined) continue;
      const front =
        q.site.what === "rock"
          ? list.filter((i) => !/[A-Za-z]/.test(map[i]) && around(W, i).some((k) => q.cells.includes(k)))
          : [];
      W.places.push({
        site: q.site,
        cells: q.cells,
        spot,
        has: none(),
        fixed: 0,
        t: 0,
        done: false,
        front,
        push: 0,
        open: false,
        inside: [],
      });
      if (opens(q.site)) {
        open.add(q.site.id);
        list.push(...list.splice(0));
      }
      more = true;
      break;
    }
    if (!more) break;
  }
  return W;
};
export const sides = (W: World, i: number) => {
  const x = i % W.w,
    out: number[] = [];
  if (i >= W.w) out.push(i - W.w);
  if (x) out.push(i - 1);
  if (x < W.w - 1) out.push(i + 1);
  if (i < W.w * (W.h - 1)) out.push(i + W.w);
  return out;
};
/** All eight. */
export const around = (W: World, i: number) => {
  const x = i % W.w,
    y = Math.floor(i / W.w),
    out: number[] = [];
  for (let v = -1; v < 2; v++)
    for (let u = -1; u < 2; u++)
      if ((u || v) && x + u >= 0 && x + u < W.w && y + v >= 0 && y + v < W.h) out.push(i + u + v * W.w);
  return out;
};
export const mid = (W: World, i: number): [number, number] => [(i % W.w) + 0.5, Math.floor(i / W.w) + 0.5];
export const cellAt = (W: World, x: number, y: number) =>
  Math.max(0, Math.min(W.h - 1, Math.floor(y))) * W.w + Math.max(0, Math.min(W.w - 1, Math.floor(x)));
const far = (W: World, i: number, x: number, y: number) =>
  Math.hypot((i % W.w) + 0.5 - x, Math.floor(i / W.w) + 0.5 - y);
/** Are you at it? At the cell where the people work, also in passing, or standing right beside the thing itself: from any side, but not with a
 *  wall in between. */
const atPlace = (W: World, p: Place, reach: number, moved: boolean) => {
  const { x, y } = W.you;
  if (far(W, p.spot, x, y) < reach) return true;
  if (moved || p.site.what === "gate") return false;
  const cx = Math.floor(x),
    cy = Math.floor(y);
  return p.cells.some((c) => {
    const px = c % W.w,
      py = Math.floor(c / W.w);
    if (Math.max(Math.abs(px - cx), Math.abs(py - cy)) > 1) return false;
    const free = (i: number) => p.cells.includes(i) || !solid(W, i);
    if (px !== cx && py !== cy && !free(cy * W.w + px) && !free(py * W.w + cx)) return false;
    return Math.hypot(Math.max(px - x, 0, x - px - 1), Math.max(py - y, 0, y - py - 1)) < 0.8;
  });
};
/** Can one ever stand there, sand or not? */
export const solid = (W: World, i: number) => {
  const q = W.map[i];
  if (q === "#" || q === "~") return true;
  if (q === "S" || (i && W.map[i - 1] === "S" && W.saw?.c === i - 1)) return true;
  if (q === "t" || q === "o") return W.blocks.some((b) => b.c === i && b.left > 0);
  if (isLetter(q)) {
    const p = W.places.find((p) => p.site.id === q);
    return !(p?.done || p?.open) || !opens(p.site);
  }
  return false;
};
export const walkable = (W: World, i: number) => W.sand[i] <= THIN && !solid(W, i);
/** Does somebody stand on the plate right now? */
const held = (W: World, p: Place) =>
  far(W, p.spot, W.you.x, W.you.y) < 0.75 ||
  W.men.some((m) => m.goal?.k === "stand" && m.goal.at === p.site.id && !m.path.length);
/** A gate that is only open because somebody is still in the gateway lets nobody else in. Otherwise whoever let it go could slip in
 *  behind them, and then everybody is shut in. */
const barred = (W: World, i: number, who: string) => {
  if (!isLetter(W.map[i])) return false;
  const p = W.places.find((p) => p.site.id === W.map[i]);
  return !!p && p.site.what === "gate" && p.open && !p.done && !p.inside.includes(who) && !held(W, p);
};
const passes = (W: World, i: number, who: string) => walkable(W, i) && !barred(W, i, who);
const clear = (W: World, i: number, deep = false) => {
  if (W.sand[i] <= 0) return;
  W.sand[i] = 0;
  W.events.push({ is: "sand", c: i, deep });
  const q = W.map[i];
  if (q === "t" || q === "o" || q === "S") W.events.push({ is: "show", what: q, c: i });
  for (const p of W.places) if (p.spot === i) W.events.push({ is: "show", what: p.site.id, c: i });
  for (const m of W.men) if (m.state === "sand" && m.c === i) up(W, m);
};
const up = (W: World, m: Man) => {
  m.state = "up";
  const at = walkable(W, m.c) ? m.c : (around(W, m.c).find((k) => walkable(W, k)) ?? m.c);
  [m.x, m.y] = mid(W, at);
  W.events.push({ is: "found", who: m.id });
  if (W.men.every((q) => q.state === "up")) {
    W.over = "won";
    W.events.push({ is: "won" });
  }
};
/** Takes sand away. True if there was some. */
const digAt = (W: World, i: number, n: number) => {
  if (W.sand[i] <= 0) return false;
  W.sand[i] -= n;
  if (W.sand[i] <= 0.02) {
    W.sand[i] = 1;
    clear(W, i, true);
  }
  return true;
};
export const known = (W: World, p: Place) =>
  !W.sand[p.spot] && !(p.site.or && !p.done && W.places.some((q) => q.done && q.site.id === p.site.or));
export const sawKnown = (W: World) => !!W.saw && !W.sand[W.saw.c];
export const lacks = (p: Place, k: Good) => (p.done ? 0 : ((k === "log" ? 0 : p.site[k]) ?? 0) - p.has[k]);
const pieces = (p: Place) => (p.site.plank ?? 0) + (p.site.stone ?? 0);
/** The first place where everything lies ready and only the hammer is missing. */
export const ready = (W: World) =>
  W.places.find(
    (p) => !p.done && !p.site.folk && p.site.what !== "gate" && known(W, p) && p.has.plank + p.has.stone >= pieces(p),
  );
/** On the way there on somebody's shoulder. */
const coming = (W: World, to: string, k: Good) =>
  W.men.reduce((a, m) => a + (m.goal?.to === to && m.goal.good === k ? (m.goal.n ?? 0) : 0), 0);
export const wants = (W: World, k: "log" | "stone") => {
  let need = 0;
  for (const p of W.places) if (!p.done && known(W, p)) need += lacks(p, k === "log" ? "plank" : "stone");
  const ways = [...W.piles.values(), ...W.men.map((m) => m.load), W.you.load];
  for (const l of ways) need -= k === "log" ? l.log + l.plank : l.stone;
  if (k === "log" && W.saw) need -= W.saw.log + W.saw.plank;
  return need;
};

/* ---------- ways ---------- */
/** From a point to every cell: how many steps. */
export const flood = (W: World, from: number, who = "") => {
  const d = new Int32Array(W.w * W.h).fill(-1),
    list = [from];
  d[from] = 0;
  for (let i = 0; i < list.length; i++)
    for (const k of sides(W, list[i]))
      if (d[k] < 0 && passes(W, k, who)) {
        d[k] = d[list[i]] + 1;
        list.push(k);
      }
  return d;
};
/** The way back along a flood, with short cuts over corners that are free. */
export const wayTo = (W: World, d: Int32Array, to: number) => {
  const out = [to];
  let i = to;
  while (d[i] > 0) {
    let next = sides(W, i).find((k) => d[k] === d[i] - 1)!;
    const slant = around(W, i).find(
      (k) =>
        d[k] === d[i] - 2 &&
        Math.abs((k % W.w) - (i % W.w)) === 1 &&
        walkable(W, k) &&
        walkable(W, Math.floor(i / W.w) * W.w + (k % W.w)) &&
        walkable(W, Math.floor(k / W.w) * W.w + (i % W.w)),
    );
    if (slant !== undefined) next = slant;
    out.push(next);
    i = next;
  }
  return out.reverse().slice(1);
};
/** The nearest cell next to c, from which one can work on it. */
const beside = (W: World, d: Int32Array, c: number, wide = false) => {
  let best = -1;
  for (const k of [c, ...(wide ? around(W, c) : sides(W, c))])
    if (d[k] >= 0 && walkable(W, k) && (best < 0 || d[k] < d[best])) best = k;
  return best;
};
/** Where one stands at the saw. */
export const sawSpots = (W: World) => {
  const s = W.saw!;
  return { work: [s.c + W.w, s.c + W.w + 1], logs: [s.c - 1, s.c + W.w], planks: [s.c + 2, s.c + W.w + 1] };
};
const nearest = (W: World, d: Int32Array, l: number[]) =>
  l.reduce((a, k) => (d[k] >= 0 && walkable(W, k) && (a < 0 || d[k] < d[a]) ? k : a), -1);

/* ---------- the others ---------- */
export const has = (W: World, what: Work) => W.places.some((p) => p.done && p.site.what === what);
export const DRINK = 1.35;
const speedOf = (W: World, m: Man) =>
  (m.folk.good === m.job ? GOOD : m.folk.good === "sniff" ? 1.2 : PLAIN) * (has(W, "well") ? DRINK : 1);
export const capOf = (m: Man) => (m.folk.good === "carry" ? 6 : 3);
const RUN = 3;
const go = (W: World, m: Man, d: Int32Array, to: number, goal: NonNullable<Man["goal"]>) => {
  m.path = wayTo(W, d, to);
  m.goal = goal;
  m.t = 0;
};
const think = (W: World, m: Man) => {
  const at = cellAt(W, m.x, m.y),
    d = flood(W, at, m.id),
    pick = <T>(l: T[], f: (q: T) => number) => {
      let best: T | null = null,
        v = 0;
      for (const q of l) {
        const s = f(q);
        if (s > v) {
          v = s;
          best = q;
        }
      }
      return best;
    };
  /* whoever still carries something brings it away first */
  if (sum(m.load)) {
    const good = GOODS.find((k) => m.load[k])!;
    if (good === "log") {
      const s = sawKnown(W) ? nearest(W, d, sawSpots(W).logs) : -1;
      if (s >= 0) return go(W, m, d, s, { k: "give", c: W.saw!.c, at: "saw", good, to: "saw", n: m.load.log });
    } else {
      const p = pick(W.places, (p) =>
        known(W, p) && d[p.spot] >= 0 && lacks(p, good) > 0 ? (W.first === p.site.id ? 9 : 1) / (4 + d[p.spot]) : 0,
      );
      if (p) return go(W, m, d, p.spot, { k: "give", c: p.spot, at: p.site.id, good, to: p.site.id, n: m.load[good] });
    }
    /* nobody needs it: put it down */
    drop(W, at, m.load);
  }
  if (m.job === "stand") {
    const p = W.places.find((p) => p.site.id === m.post)!;
    if (d[p.spot] >= 0) return go(W, m, d, p.spot, { k: "stand", c: p.spot, at: p.site.id });
    m.goal = null;
    return;
  }
  if (m.folk.good === "sniff") {
    /* the dog runs to whoever is nearest, and digs its way */
    let best = -1,
      v = 1e9;
    for (const q of W.men) {
      if (q.state !== "sand") continue;
      for (let c = 0; c < d.length; c++)
        if (W.sand[c] > 0 && !solidUnder(W, c) && sides(W, c).some((k) => d[k] >= 0)) {
          const [x, y] = mid(W, q.c),
            s = far(W, c, x, y) * 3 + d[sides(W, c).find((k) => d[k] >= 0)!] * 0.4;
          if (s < v) {
            v = s;
            best = c;
          }
        }
    }
    if (best >= 0) return go(W, m, d, beside(W, d, best), { k: "dig", c: best, at: "sand" });
    m.goal = null;
    return;
  }
  if (m.job === "dig") {
    let best = -1,
      v = 1e9;
    for (let c = 0; c < d.length; c++) {
      if (W.sand[c] <= 0) continue;
      const k = beside(W, d, c);
      if (k < 0) continue;
      /* two diggers go to different places */
      const s =
        d[k] + (W.men.some((q) => q !== m && q.goal?.k === "dig" && far(W, q.goal.c, ...mid(W, c)) < 2.5) ? 5 : 0);
      if (s < v) {
        v = s;
        best = c;
      }
    }
    if (best >= 0) return go(W, m, d, beside(W, d, best), { k: "dig", c: best, at: "sand" });
  }
  if (m.job === "chop") {
    const need = { log: wants(W, "log"), stone: wants(W, "stone") },
      b = pick(W.blocks, (b) => {
        if (!b.left || W.sand[b.c] > 0) return 0;
        const k = beside(W, d, b.c);
        if (k < 0) return 0;
        /* a few logs more than needed are fine */
        const n = need[b.what] + (b.what === "log" ? 8 : 0);
        return n > 0 ? (need[b.what] > 0 ? 8 : 1) / (3 + d[k]) : 0;
      });
    if (b) return go(W, m, d, beside(W, d, b.c), { k: "chop", c: b.c, at: b.what });
  }
  if (m.job === "saw" && sawKnown(W)) {
    const s = nearest(W, d, sawSpots(W).work);
    if (s >= 0) return go(W, m, d, s, { k: "saw", c: W.saw!.c, at: "saw" });
  }
  if (m.job === "build") {
    const p = pick(W.places, (p) => {
      if (p.done || p.site.what === "gate" || !known(W, p) || d[p.spot] < 0) return 0;
      const ready = p.has.plank + p.has.stone - p.fixed;
      /* a rock can wait, but not when somebody said "this first" */
      if (p.site.folk && W.first === p.site.id) return 99;
      /* somebody pushes already: helping there is worth more than waiting for planks */
      if (p.site.folk && p.push > 0) return 9 / (5 + d[p.spot]);
      return ((ready > 0 ? 5 : 1) * (W.first === p.site.id ? 3 : 1)) / (5 + d[p.spot]);
    });
    if (p) return go(W, m, d, p.site.folk ? inRow(W, m, p, d) : p.spot, { k: "build", c: p.spot, at: p.site.id });
  }
  if (m.job === "carry") {
    const cap = capOf(m);
    let best = 0,
      from = -1,
      goal: Man["goal"] = null;
    const offer = (good: Good, n: number, at: number, to: string, end: number, more = 1) => {
      if (at < 0 || end < 0 || d[at] < 0 || n <= 0) return;
      const s = (more * Math.min(n, cap)) / (4 + d[at] + Math.abs(d[end] - d[at]));
      if (s > best) {
        best = s;
        from = at;
        goal = { k: "take", c: at, at: good, good, to, n: Math.min(n, cap) };
      }
    };
    const taken = (good: Good, c: number) =>
      W.men.reduce(
        (a, q) => a + (q !== m && q.goal?.k === "take" && q.goal.good === good && q.goal.c === c ? (q.goal.n ?? 0) : 0),
        0,
      );
    const places = W.places.filter((p) => !p.done && known(W, p) && d[p.spot] >= 0);
    if (sawKnown(W)) {
      const s = W.saw!,
        out = nearest(W, d, sawSpots(W).planks),
        into = nearest(W, d, sawSpots(W).logs);
      for (const p of places)
        offer(
          "plank",
          Math.min(s.plank - (out < 0 ? 0 : taken("plank", out)), lacks(p, "plank") - coming(W, p.site.id, "plank")),
          out,
          p.site.id,
          p.spot,
          W.first === p.site.id ? 4 : 1.6,
        );
      for (const [c, l] of W.piles)
        if (l.log)
          offer(
            "log",
            Math.min(l.log - taken("log", stand(W, d, c)), 14 - s.log - coming(W, "saw", "log")),
            stand(W, d, c),
            "saw",
            into,
          );
    }
    for (const [c, l] of W.piles)
      for (const p of places)
        for (const k of ["stone", "plank"] as const)
          if (l[k])
            offer(
              k,
              Math.min(l[k] - taken(k, stand(W, d, c)), lacks(p, k) - coming(W, p.site.id, k)),
              stand(W, d, c),
              p.site.id,
              p.spot,
              W.first === p.site.id ? 4 : 1.2,
            );
    if (goal) return go(W, m, d, from, goal);
  }
  m.goal = null;
};
/** In front of a rock everybody has a place of their own. */
const inRow = (W: World, m: Man, p: Place, d: Int32Array) => {
  const taken = W.men.flatMap((q) =>
    q !== m && q.goal?.at === p.site.id ? [q.path.at(-1) ?? cellAt(W, q.x, q.y)] : [],
  );
  const best = p.front.reduce(
    (a, k) => (d[k] >= 0 && walkable(W, k) && !taken.includes(k) && (a < 0 || d[k] < d[a]) ? k : a),
    -1,
  );
  return best < 0 ? p.spot : best;
};
const solidUnder = (W: World, c: number) => W.map[c] === "S" || W.map[c] === "t" || W.map[c] === "o";
const stand = (W: World, d: Int32Array, c: number) => (d[c] >= 0 && walkable(W, c) ? c : beside(W, d, c));
const drop = (W: World, c: number, l: Load) => {
  const p = W.piles.get(c) ?? none();
  for (const k of GOODS) {
    p[k] += l[k];
    l[k] = 0;
  }
  if (sum(p)) W.piles.set(c, p);
};
const fly = (W: World, good: Good, from: [number, number], to: [number, number], you: boolean) =>
  W.events.push({ is: "move", good, from, to, you });
/** One hit on a trunk or a boulder. */
const hit = (W: World, b: Block, dt: number, you: boolean) => {
  b.t += dt;
  if (b.t < TAKES[b.what]) return false;
  b.t = 0;
  b.left--;
  W.events.push({ is: "chop", c: b.c, what: b.what, you });
  return true;
};
const nail = (W: World, p: Place, dt: number, you: boolean) => {
  if (p.done || p.site.what === "gate" || p.has.plank + p.has.stone <= p.fixed) return false;
  p.t += dt;
  if (p.t >= TAKES.build) {
    p.t = 0;
    p.fixed++;
    W.events.push({ is: "nail", site: p.site.id, you });
    if (p.fixed >= pieces(p)) {
      p.done = true;
      if (W.first === p.site.id) W.first = "";
      W.events.push({ is: "built", site: p.site.id });
      for (const m of W.men) if (m.state === "door" && m.folk.in === p.site.id) up(W, m);
      for (const m of W.men) if (m.goal?.at === p.site.id || m.goal?.to === p.site.id) m.goal = null;
    }
  }
  return true;
};
/** The rocks: who stands there pushes, and all have to push at once. */
const rocks = (W: World) => {
  for (const p of W.places) {
    if (!p.site.folk || p.done || !known(W, p)) continue;
    const y = W.you;
    p.push =
      W.men.filter((m) => m.goal?.k === "build" && m.goal.at === p.site.id && !m.path.length).length +
      (p.front.some((c) => far(W, c, y.x, y.y) < 0.8) ? 1 : 0);
    if (p.push < p.site.folk) {
      /* it rolls back slowly */
      p.t = Math.max(0, p.t - DT);
      continue;
    }
    p.t += DT;
    if (p.t < PUSH) continue;
    p.done = true;
    p.push = 0;
    if (W.first === p.site.id) W.first = "";
    W.events.push({ is: "built", site: p.site.id });
    for (const m of W.men)
      if (m.goal?.at === p.site.id) {
        m.goal = null;
        m.made++;
      }
  }
};
/** The gates: open while there is somebody on the plate, or still in the gateway. */
const gates = (W: World) => {
  for (const m of W.men) {
    if (!m.until) continue;
    const next = W.men.find((q) => q.id === m.until && q.job === "stand" && q.post === m.post);
    /* the new one is here, or was told something else on the way */
    if (!next) m.until = "";
    else if (stands(next)) told(m, m.was);
  }
  for (const p of W.places) {
    if (p.site.what !== "gate" || p.done || !known(W, p)) continue;
    const here = (x: number, y: number) => p.cells.some((c) => far(W, c, x, y) < 0.95),
      on = held(W, p),
      was = p.inside;
    p.inside = W.men.filter((m) => m.state === "up" && here(m.x, m.y)).map((m) => m.id);
    if (here(W.you.x, W.you.y)) p.inside.push("you");
    if (!on) p.inside = p.inside.filter((id) => was.includes(id));
    const open = on || (p.open && p.inside.length > 0);
    if (p.site.stone && p.has.stone >= p.site.stone) {
      p.done = p.open = true;
      if (W.first === p.site.id) W.first = "";
      W.events.push({ is: "built", site: p.site.id });
      for (const m of W.men) if (m.goal?.to === p.site.id) m.goal = null;
      post(W, null, p.site.id);
    } else if (open !== p.open) {
      p.open = open;
      W.events.push({ is: "gate", site: p.site.id, open });
    }
  }
};
const others = (W: World) => {
  const s = W.saw;
  if (s) s.on = false;
  for (const m of W.men) {
    if (m.state !== "up") continue;
    if (!m.job && m.folk.good !== "sniff") continue;
    let v = RUN * (m.folk.good === "carry" || m.folk.good === "sniff" ? 1.25 : 1) * DT;
    while (v > 0 && m.path.length) {
      const next = m.path[0];
      if (!passes(W, next, m.id)) {
        m.goal = null;
        m.path = [];
        break;
      }
      const [x, y] = mid(W, next),
        l = Math.hypot(x - m.x, y - m.y);
      if (l <= v) {
        m.x = x;
        m.y = y;
        v -= l;
        m.path.shift();
        clear(W, next);
      } else {
        m.x += ((x - m.x) / l) * v;
        m.y += ((y - m.y) / l) * v;
        v = 0;
      }
    }
    m.busy = m.path.length > 0;
    if (!m.busy) work(W, m);
    if (m.goal && m.busy) m.did += DT;
    else m.stood += DT;
    if (!m.goal) {
      m.think -= DT;
      if (m.think <= 0) {
        m.think = 0.4;
        think(W, m);
      }
    }
  }
};
const work = (W: World, m: Man) => {
  const q = m.goal;
  if (!q) return;
  const dt = DT * speedOf(W, m);
  if (q.k === "stand") {
    /* standing there is a job too */
    m.busy = true;
    return;
  }
  if (q.k === "dig") {
    m.busy = digAt(W, q.c, (dt / TAKES.dig) * 1.1);
    /* a shovel is wide */
    if (W.sand[q.c] <= 0) {
      m.made++;
      m.goal = null;
      m.think = 0;
    }
  } else if (q.k === "chop") {
    const b = W.blocks.find((b) => b.c === q.c)!;
    m.busy = true;
    if (!b.left || wants(W, b.what) + (b.what === "log" ? 8 : 0) <= 0) {
      m.goal = null;
      m.think = 0;
    } else if (hit(W, b, dt, false)) {
      m.made++;
      const l = none();
      l[b.what] = 1;
      drop(W, b.c, l);
    }
  } else if (q.k === "saw") {
    const s = W.saw!;
    if (s.log && !s.on) {
      m.busy = s.on = true;
      s.t += dt;
      if (s.t >= TAKES.saw) {
        s.t = 0;
        s.log--;
        s.plank++;
        m.made++;
        W.events.push({ is: "made", you: false });
      }
    }
  } else if (q.k === "build") {
    const p = W.places.find((p) => p.site.id === q.at)!;
    if (p.site.folk) {
      m.busy = p.push >= p.site.folk;
      /* alone it doesn't move: whoever is good with the hammer looks for nails meanwhile */
      if (
        !m.busy &&
        p.push < 2 &&
        W.first !== p.site.id &&
        W.places.some((o) => !o.done && o.site.what !== "gate" && known(W, o) && o.has.plank + o.has.stone > o.fixed)
      ) {
        m.goal = null;
        p.push = 0;
      }
      return;
    }
    const n = p.fixed;
    m.busy = nail(W, p, dt, false);
    m.made += p.fixed - n;
    /* perhaps something lies ready at another place */
    if (
      !m.busy &&
      W.places.some(
        (o) =>
          o !== p &&
          !o.done &&
          o.site.what !== "gate" &&
          known(W, o) &&
          (o.push > 0 || o.has.plank + o.has.stone > o.fixed),
      )
    )
      m.goal = null;
  } else if (q.k === "take" || q.k === "give") {
    m.busy = true;
    m.t += DT;
    if (m.t < 0.12) return;
    m.t = 0;
    const good = q.good!;
    if (q.k === "take") {
      const s = W.saw,
        at = good === "plank" && s && sawSpots(W).planks.includes(q.c) && s.plank ? s : null,
        pile = at ? null : ([...W.piles].find(([c, l]) => l[good] && far(W, c, m.x, m.y) < NEAR)?.[1] ?? null);
      if ((at || pile) && m.load[good] < q.n!) {
        if (at) at.plank--;
        else pile![good]--;
        m.load[good]++;
        fly(W, good, mid(W, at ? at.c + 1 : q.c), [m.x, m.y], false);
        tidy(W);
        if (m.load[good] < q.n!) return;
      }
      m.goal = null;
      m.think = 0;
      if (m.load[good]) think(W, m);
    } else {
      if (q.at === "saw") {
        W.saw!.log++;
        fly(W, good, [m.x, m.y], mid(W, W.saw!.c), false);
      } else {
        const p = W.places.find((p) => p.site.id === q.at)!;
        if (lacks(p, good) <= 0) {
          m.goal = null;
          m.think = 0;
          return;
        }
        p.has[good]++;
        fly(W, good, [m.x, m.y], mid(W, p.cells[0]), false);
      }
      m.load[good]--;
      m.made++;
      q.n = m.load[good];
      if (!m.load[good]) {
        m.goal = null;
        m.think = 0;
      }
    }
  }
};
const tidy = (W: World) => {
  for (const [c, l] of W.piles) if (!sum(l)) W.piles.delete(c);
};
const told = (m: Man, job: Task | null) => {
  m.job = job;
  m.post = m.until = "";
  m.goal = null;
  m.path = [];
  m.think = 0;
  m.t = 0;
};
export const give = (W: World, id: string, job: Job) => {
  const m = W.men.find((m) => m.id === id);
  if (!m || m.state !== "up" || m.folk.good === "sniff" || m.job === job) return;
  told(m, job);
};
/** Who stands on the plate of this gate, or is on the way there. */
export const onPost = (W: World, site: string) => W.men.find((m) => m.job === "stand" && m.post === site && !m.until);
const stands = (m: Man) => m.goal?.k === "stand" && !m.path.length;
/** This one stands there from now on, or nobody. The dog can do it too. Whoever stood there does again what they did before, but
 *  only once the new one is there: nobody lets a gate shut in front of somebody who is on the way through it. */
export const post = (W: World, id: string | null, site: string) => {
  const old = onPost(W, site),
    m = W.men.find((m) => m.id === id && m.state === "up");
  if (old && old === m) return;
  if (m?.until && m.post === site) {
    /* changed your mind: who still stands there stays */
    m.until = "";
    if (old) told(old, old.was);
    return;
  }
  if (m && old && stands(old)) old.until = m.id;
  else if (old) told(old, old.was);
  for (const q of W.men)
    if (q.until && q.post === site) {
      if (m && q !== m) q.until = m.id;
      else told(q, q.was);
    }
  if (!m) return;
  if (m.job !== "stand") m.was = m.job;
  told(m, "stand");
  m.post = site;
};

/* ---------- you ---------- */
/** Puts everything down that you carry. */
export const putDown = (W: World) => {
  const at = cellAt(W, W.you.x, W.you.y);
  if (W.over || !sum(W.you.load)) return;
  drop(W, at, W.you.load);
  W.you.left = at;
};
const SIZE = 0.3;
const free = (W: World, x: number, y: number) => {
  for (const u of [-SIZE, SIZE])
    for (const v of [-SIZE, SIZE]) {
      const X = x + u,
        Y = y + v;
      if (X < 0 || Y < 0 || X >= W.w || Y >= W.h || !passes(W, cellAt(W, X, Y), "you")) return false;
    }
  return true;
};
const PACE = 4.3;
/** One step. dx, dy: where the finger pulls, not longer than 1. */
export const step = (W: World, dx: number, dy: number) => {
  if (W.over) return;
  const y = W.you,
    l = Math.hypot(dx, dy);
  if (l > 1) {
    dx /= l;
    dy /= l;
  }
  y.vx = dx;
  y.vy = dy;
  const px = y.x,
    py = y.y,
    n = l > 0.1 ? 2 : 0;
  for (let i = 0; i < n; i++) {
    const X = y.x + (dx * PACE * DT) / n,
      Y = y.y + (dy * PACE * DT) / n;
    if (free(W, X, y.y)) y.x = X;
    else if (Math.abs(dx) > 0.4 && Math.abs(dy) < 0.75) {
      /* slips around corners */
      const c = Math.floor(y.y) + 0.5 - y.y;
      if (Math.abs(c) > 0.03 && free(W, y.x + Math.sign(dx) * 0.2, Math.floor(y.y) + 0.5))
        y.y += Math.sign(c) * Math.min(Math.abs(c), (PACE * DT * 0.7) / n);
    }
    if (free(W, y.x, Y)) y.y = Y;
    else if (Math.abs(dy) > 0.4 && Math.abs(dx) < 0.75) {
      const c = Math.floor(y.x) + 0.5 - y.x;
      if (Math.abs(c) > 0.03 && free(W, Math.floor(y.x) + 0.5, y.y + Math.sign(dy) * 0.2))
        y.x += Math.sign(c) * Math.min(Math.abs(c), (PACE * DT * 0.7) / n);
    }
  }
  const moved = Math.hypot(y.x - px, y.y - py) > 0.004,
    at = cellAt(W, y.x, y.y);
  /* thin sand flies away around you */
  for (const k of [at, ...around(W, at)])
    if (W.sand[k] > 0 && W.sand[k] <= THIN && far(W, k, y.x, y.y) < (solid(W, k) ? 1.5 : 1.12)) clear(W, k);
  yours(W, at, l > 0.1 ? [dx, dy] : null, moved);
  if (!W.over) {
    others(W);
    rocks(W);
    gates(W);
  }
  W.t += DT;
  if (!W.over && W.t >= W.c.time) {
    W.over = "storm";
    W.events.push({ is: "storm" });
  }
};
const yours = (W: World, at: number, pull: [number, number] | null, moved: boolean) => {
  const y = W.you;
  if (y.left >= 0 && far(W, y.left, y.x, y.y) > 1.9) y.left = -1;
  const here = (i: number) => far(W, i, y.x, y.y) < NEAR,
    dt = DT * YOU * (has(W, "well") ? DRINK : 1),
    s = W.saw,
    full = sum(y.load) >= CAP;
  y.act = "";
  y.at = -1;
  /* pick up, put down: quickly, one after another */
  y.t += DT;
  if (y.t > 0.075) {
    const spots = s && sawKnown(W) ? sawSpots(W) : null,
      p = W.places.find(
        (p) =>
          known(W, p) &&
          !p.done &&
          atPlace(W, p, 1.2, moved) &&
          (["plank", "stone"] as const).some((k) => y.load[k] && lacks(p, k) > 0),
      );
    let good: Good | undefined;
    if (p) {
      good = (["plank", "stone"] as const).find((k) => y.load[k] && lacks(p, k) > 0)!;
      p.has[good]++;
      y.load[good]--;
      fly(W, good, [y.x, y.y], mid(W, p.cells[0]), true);
    } else if (spots && y.load.log && spots.logs.concat(spots.work).some(here)) {
      s!.log++;
      y.load.log--;
      good = "log";
      fly(W, "log", [y.x, y.y], mid(W, s!.c), true);
    } else if (spots && s!.plank && !full && spots.planks.some((i) => far(W, i, y.x, y.y) < 1.1)) {
      s!.plank--;
      y.load.plank++;
      good = "plank";
      fly(W, "plank", mid(W, s!.c + 1), [y.x, y.y], true);
    } else if (!full)
      for (const [c, l] of W.piles) {
        if (c === y.left || far(W, c, y.x, y.y) > 1.25) continue;
        good = GOODS.find((k) => l[k]);
        if (!good) continue;
        l[good]--;
        y.load[good]++;
        fly(W, good, mid(W, c), [y.x, y.y], true);
        tidy(W);
        break;
      }
    if (good) y.t = 0;
  }
  /* and one kind of work at a time */
  if (pull) {
    /* a dune in the way */
    let best = -1,
      v = 0.35;
    for (const k of around(W, at)) {
      if (W.sand[k] <= THIN) continue;
      const [x, z] = mid(W, k),
        l = Math.hypot(x - y.x, z - y.y),
        q = ((x - y.x) * pull[0] + (z - y.y) * pull[1]) / l / l;
      if (q > v) {
        v = q;
        best = k;
      }
    }
    if (best >= 0 && !moved) {
      y.act = "dig";
      y.at = best;
      digAt(W, best, (dt / TAKES.dig) * 1.6);
      return;
    }
    if (best >= 0) digAt(W, best, (dt / TAKES.dig) * 0.8);
  }
  const p = W.places.find(
    (p) =>
      known(W, p) &&
      !p.done &&
      p.site.what !== "gate" &&
      atPlace(W, p, NEAR, moved) &&
      p.has.plank + p.has.stone > p.fixed,
  );
  if (p) {
    y.act = "build";
    y.at = p.cells[0];
    nail(W, p, dt, true);
    return;
  }
  if (
    s &&
    sawKnown(W) &&
    s.log &&
    !W.men.some((m) => m.goal?.k === "saw" && !m.path.length) &&
    sawSpots(W).work.some(here)
  ) {
    y.act = "saw";
    y.at = s.c;
    s.t += dt;
    if (s.t >= TAKES.saw) {
      s.t = 0;
      s.log--;
      s.plank++;
      W.events.push({ is: "made", you: true });
    }
    return;
  }
  if (sum(y.load) < CAP) {
    const b = W.blocks
      .filter((b) => b.left && !W.sand[b.c] && here(b.c))
      .sort((a, b) => far(W, a.c, y.x, y.y) - far(W, b.c, y.x, y.y))[0];
    if (b) {
      y.act = "chop";
      y.at = b.c;
      if (hit(W, b, dt, true)) {
        y.load[b.what]++;
        fly(W, b.what, mid(W, b.c), [y.x, y.y], true);
      }
    }
  }
};
export const missing = (W: World) => W.men.filter((m) => m.state !== "up").length;
export const starsFor = (c: Chart, left: number) => (left >= c.left[0] ? 3 : left >= c.left[1] ? 2 : 1);
