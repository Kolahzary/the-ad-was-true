// The rules of the house. Nothing happens by chance and nothing by the clock: the house takes one step after every hand of the player.
// Water falls one floor a step where there is a hole, smoke climbs one floor, fire grows and climbs when it is big.
// A grand piano falls like water and puts out what it lands on. Snow on the roof melts when it gets warm below.
export type Tool = "bucket" | "wrench" | "blanket" | "hammer" | "pliers" | "bone";
/** What a tool does in a room. */
export type Way =
  "scoop" | "pour" | "close" | "drain" | "smother" | "cover" | "window" | "hole" | "cable" | "pipe" | "bone";
export interface Plan {
  id: string;
  name: string;
  w: number;
  h: number;
  /** For every room, the top floor first. */
  hole: boolean[];
  leak: boolean[];
  pipe: boolean[];
  /** Something with a cable: "hot" makes a new fire again and again until the plug is out. */
  live: ("" | "on" | "hot")[];
  drain: boolean[];
  /** A candle that falls when the cat comes. */
  candle: boolean[];
  fire: number[];
  water: number[];
  smoke: boolean[];
  window: boolean[];
  baby: number;
  dog: number;
  cat: number;
  /** A grand piano, -1 for none. */
  piano: number;
  /** Snow on the roof above a room of the top floor. */
  snow: boolean[];
  /** The neighbour throws water into a room, after so many steps. */
  neighbour: { room: number; at: number }[];
  tools: { kind: Tool; uses: number; full?: boolean }[];
}
export type Why =
  "burnt" | "flood" | "zap" | "smokebaby" | "wetbaby" | "firebaby" | "dogbaby" | "catbaby" | "pianobaby";
export interface State {
  t: number;
  fire: number[];
  water: number[];
  smoke: boolean[];
  leak: boolean[];
  pipe: boolean[];
  live: ("" | "on" | "hot")[];
  /** A drain that is open. */
  drain: boolean[];
  /** The hole in the floor of the room is open. */
  hole: boolean[];
  candle: boolean[];
  window: boolean[];
  dog: number;
  /** 0 sleeps, 1 is awake and has done his work. */
  awake: number;
  /** -1: away over the roof. */
  cat: number;
  piano: number;
  snow: boolean[];
  bone: number;
  uses: number[];
  full: boolean[];
  lost: { room: number; why: Why } | null;
}
export interface Hand {
  /** Which of the three, -1 to wait. */
  tool: number;
  room: number;
  way?: Way;
}
/** What there was to see in a step. */
export type Event = {
  kind:
    | "fall"
    | "climb"
    | "hiss"
    | "spread"
    | "spark"
    | "gone"
    | "throw"
    | "dog"
    | "cat"
    | "plug"
    | "candle"
    | "grow"
    | "piano"
    | "melt";
  room: number;
  to?: number;
};

export const begin = (p: Plan): State => ({
  t: 0,
  fire: p.fire.slice(),
  water: p.water.slice(),
  smoke: p.smoke.slice(),
  leak: p.leak.slice(),
  pipe: p.pipe.slice(),
  live: p.live.slice(),
  drain: p.fire.map(() => false),
  hole: p.hole.slice(),
  candle: p.candle.slice(),
  window: p.fire.map(() => false),
  dog: p.dog,
  awake: 0,
  cat: p.cat,
  piano: p.piano,
  snow: p.snow.slice(),
  bone: -1,
  uses: p.tools.map((t) => t.uses),
  full: p.tools.map((t) => !!t.full),
  lost: null,
});
export const copy = (s: State): State => ({
  ...s,
  fire: s.fire.slice(),
  water: s.water.slice(),
  smoke: s.smoke.slice(),
  leak: s.leak.slice(),
  pipe: s.pipe.slice(),
  live: s.live.slice(),
  drain: s.drain.slice(),
  hole: s.hole.slice(),
  candle: s.candle.slice(),
  window: s.window.slice(),
  snow: s.snow.slice(),
  uses: s.uses.slice(),
  full: s.full.slice(),
});
const below = (p: Plan, r: number) => (r + p.w < p.w * p.h ? r + p.w : -1),
  above = (p: Plan, r: number) => r - p.w;
/** The room next door on the same floor, for a house that is two rooms wide or more. */
export const nextDoor = (p: Plan, r: number) => (p.w < 2 ? -1 : r % p.w === p.w - 1 ? r - 1 : r + 1);
const lose = (s: State, room: number, why: Why) => {
  s.lost ??= { room, why };
};
/** The dog has noticed something and wants to go, but next door it burns, or there is no next door. */
export const trapped = (p: Plan, s: State) =>
  s.dog >= 0 && !s.awake && (s.smoke[s.dog] || s.water[s.dog] > 0 || s.fire[s.dog] > 0);
/** Everything that happens at once when water meets fire, a cable or somebody asleep. */
const react = (p: Plan, s: State, out: Event[], loud = -1) => {
  for (let again = true; again;) {
    again = false;
    s.fire.forEach((f, r) => {
      if (f && s.water[r]) {
        s.fire[r] = Math.max(0, f - 2);
        s.water[r]--;
        s.smoke[r] = true;
        out.push({ kind: "hiss", room: r });
        again = true;
      }
      if (s.water[r] && s.live[r]) lose(s, r, "zap");
      if (s.window[r] && s.smoke[r]) {
        s.smoke[r] = false;
        out.push({ kind: "gone", room: r });
      }
    });
    if (s.dog >= 0 && !s.awake && (s.smoke[s.dog] || s.water[s.dog] || s.fire[s.dog] || s.dog === loud)) {
      const to = nextDoor(p, s.dog);
      if (to >= 0 && !s.fire[to]) {
        run(s, to, out);
        again = true;
      }
    }
    if (
      s.cat >= 0 &&
      (s.smoke[s.cat] || s.water[s.cat] || s.fire[s.cat] || (s.awake && s.dog === s.cat) || s.cat === loud)
    ) {
      const to = above(p, s.cat);
      if (s.cat === loud) loud = -1;
      out.push({ kind: "cat", room: s.cat, to });
      s.cat = Math.max(-1, to);
      if (to >= 0 && s.candle[to]) {
        s.candle[to] = false;
        s.fire[to] = Math.max(1, s.fire[to]);
        out.push({ kind: "candle", room: to });
      }
      again = true;
    }
  }
  const b = p.baby;
  if (b >= 0) {
    if (s.piano === b) lose(s, b, "pianobaby");
    else if (s.fire[b]) lose(s, b, "firebaby");
    else if (s.water[b]) lose(s, b, "wetbaby");
    else if (s.smoke[b]) lose(s, b, "smokebaby");
    else if (s.awake && s.dog === b) lose(s, b, "dogbaby");
    else if (s.cat === b && p.cat !== b) lose(s, b, "catbaby");
  }
};
/** The dog runs, and where he arrives the plug comes out. */
const run = (s: State, to: number, out: Event[]) => {
  out.push({ kind: "dog", room: s.dog, to });
  s.dog = to;
  s.awake = 1;
  if (s.live[to]) {
    s.live[to] = "";
    out.push({ kind: "plug", room: to });
  }
};
/** What a tool could do here. The first one is what it does. */
export const wayOf = (p: Plan, s: State, tool: number, r: number): Way | null => {
  const k = p.tools[tool].kind;
  if (!s.uses[tool]) return null;
  switch (k) {
    case "bucket":
      return s.full[tool] ? "pour" : s.water[r] ? "scoop" : null;
    case "wrench":
      return s.leak[r] ? "close" : p.drain[r] && !s.drain[r] ? "drain" : null;
    case "blanket":
      return s.fire[r] ? "smother" : s.hole[r] ? "cover" : null;
    case "hammer":
      return p.window[r] && !s.window[r] && s.smoke[r] ? "window" : !s.hole[r] && below(p, r) >= 0 ? "hole" : null;
    case "pliers":
      return s.live[r] ? "cable" : s.pipe[r] && !s.leak[r] ? "pipe" : null;
    case "bone":
      return s.dog >= 0 && r !== s.dog && !s.fire[r] ? "bone" : null;
  }
};
/** The hand itself, before the house moves. */
export const use = (p: Plan, s: State, tool: number, r: number, out: Event[] = []) => {
  const way = wayOf(p, s, tool, r);
  if (!way) return null;
  if (p.tools[tool].kind !== "bucket") s.uses[tool]--;
  if (way === "scoop") {
    s.water[r]--;
    s.full[tool] = true;
  } else if (way === "pour") {
    s.water[r]++;
    s.full[tool] = false;
  } else if (way === "close") s.leak[r] = s.pipe[r] = false;
  else if (way === "drain") {
    s.drain[r] = true;
    s.water[r] = 0;
  } else if (way === "smother") s.fire[r] = 0;
  else if (way === "cover") s.hole[r] = false;
  else if (way === "window") s.window[r] = true;
  else if (way === "hole") s.hole[r] = true;
  else if (way === "cable") s.live[r] = "";
  else if (way === "pipe") s.leak[r] = true;
  else if (way === "bone") {
    s.bone = r;
    run(s, r, out);
  }
  react(p, s, out);
  return way;
};
/** Warm air under the roof: the snow comes in as one lot of water. */
const thaw = (s: State, r: number, water: number[], out: Event[]) => {
  if (!s.snow[r]) return;
  s.snow[r] = false;
  water[r]++;
  out.push({ kind: "melt", room: r });
};
/** One step of the house. */
export const step = (p: Plan, s: State, out: Event[] = []) => {
  if (s.lost) return s;
  const n = p.w * p.h,
    water = Array<number>(n).fill(0),
    smoke = Array<boolean>(n).fill(false);
  let loud = -1;
  s.t++;
  /* the piano comes first: what it lands on is out before it can grow */
  if (s.piano >= 0 && s.hole[s.piano] && below(p, s.piano) >= 0) {
    loud = below(p, s.piano);
    out.push({ kind: "piano", room: s.piano, to: loud });
    s.piano = loud;
    s.fire[loud] = 0;
    s.live[loud] = "";
  }
  const fire = s.fire.slice();
  for (let r = 0; r < n; r++) {
    /* water */
    const d = below(p, r);
    if (s.water[r]) {
      if (s.hole[r] && d >= 0) {
        water[d] += s.water[r];
        out.push({ kind: "fall", room: r, to: d });
      } else water[r] += s.water[r];
    }
    if (s.leak[r]) water[r]++;
    /* smoke goes up through the hole of the room above, and out of the roof */
    if (s.smoke[r]) {
      const u = above(p, r);
      if (u < 0) {
        out.push({ kind: "gone", room: r });
        thaw(s, r, water, out);
      } else if (s.hole[u]) {
        smoke[u] = true;
        out.push({ kind: "climb", room: r, to: u });
      } else smoke[r] = true;
    }
    /* fire */
    if (s.fire[r]) {
      fire[r]++;
      out.push({ kind: "grow", room: r });
      const u = above(p, r);
      if (u < 0) thaw(s, r, water, out);
      if (s.fire[r] === 3 && u >= 0 && s.hole[u] && !fire[u]) {
        fire[u] = 1;
        out.push({ kind: "spread", room: r, to: u });
      }
    } else if (s.live[r] === "hot" && !fire[r]) {
      fire[r] = 1;
      out.push({ kind: "spark", room: r });
    }
  }
  for (const v of p.neighbour)
    if (v.at === s.t) {
      water[v.room]++;
      out.push({ kind: "throw", room: v.room });
    }
  s.water = water;
  s.smoke = smoke;
  s.fire = fire;
  react(p, s, out, loud);
  for (let r = 0; r < n; r++) if (s.drain[r]) s.water[r] = 0;
  for (let r = 0; r < n; r++) {
    if (s.fire[r] > 4) lose(s, r, "burnt");
    if (s.water[r] > 3) lose(s, r, "flood");
  }
  return s;
};
/** Two states with the same key go on in the same way. One letter for every room. */
const key = (p: Plan, s: State) => {
  let k = "";
  for (let r = 0; r < s.fire.length; r++) {
    const live = s.live[r];
    k += String.fromCharCode(
      s.fire[r] +
        s.water[r] * 8 +
        (live ? (live === "hot" ? 128 : 64) : 0) +
        (s.smoke[r] ? 256 : 0) +
        (s.leak[r] ? 512 : 0) +
        (s.drain[r] ? 1024 : 0) +
        (s.hole[r] ? 2048 : 0) +
        (s.window[r] ? 4096 : 0) +
        (s.pipe[r] ? 8192 : 0) +
        (s.candle[r] ? 16384 : 0) +
        (s.snow[r] ? 32768 : 0),
    );
  }
  k += String.fromCharCode(s.dog + 1, s.awake, s.cat + 1, s.piano + 1);
  for (let i = 0; i < s.uses.length; i++) k += String.fromCharCode(s.uses[i] * 2 + (s.full[i] ? 1 : 0));
  for (const v of p.neighbour) k += String.fromCharCode(Math.max(0, v.at - s.t));
  return k;
};
/** Nothing burns, nothing smokes, nobody still comes with a bucket. */
export const calm = (p: Plan, s: State) =>
  !s.lost &&
  !s.fire.some(Boolean) &&
  !s.smoke.some(Boolean) &&
  !s.live.includes("hot") &&
  p.neighbour.every((v) => v.at <= s.t);
/** What becomes of the house if nobody does anything: all steps until it is quiet, or until something is lost. */
export const future = (p: Plan, s: State) => {
  const all: State[] = [];
  let q = s,
    last = key(p, s);
  for (let i = 0; i < 24 && !q.lost; i++) {
    q = step(p, copy(q));
    all.push(q);
    const k = key(p, q);
    if (k === last) break;
    last = k;
  }
  const end = all[all.length - 1] ?? s;
  return {
    all,
    lost: end.lost,
    saved: !end.lost && calm(p, end) && (all.length < 2 || key(p, end) === key(p, all[all.length - 2])),
  };
};
export const hands = (p: Plan, s: State): Hand[] => {
  const l: Hand[] = [{ tool: -1, room: -1 }];
  p.tools.forEach((_, tool) => {
    for (let room = 0; room < p.w * p.h; room++) {
      const way = wayOf(p, s, tool, room);
      if (way) l.push({ tool, room, way });
    }
  });
  return l;
};
/** A hand and the step after it. */
export const act = (p: Plan, s: State, h: Hand, out: Event[] = []) => {
  const q = copy(s);
  if (h.tool >= 0) use(p, q, h.tool, h.room, out);
  if (!q.lost) step(p, q, out);
  return q;
};
/** The shortest ways to save the house, and how many different first hands lead there. */
export const solve = (p: Plan, from = begin(p), deep = 9, most = 60000) => {
  const seen = new Map<string, { back: string; hand: Hand | null; ways: number; n: number }>(),
    first = key(p, from);
  let front: [string, State][] = [[first, from]];
  seen.set(first, { back: "", hand: null, ways: 1, n: 0 });
  if (future(p, from).saved) return { way: [] as Hand[], ways: 1, seen: 1 };
  for (let d = 1; d <= deep && front.length; d++) {
    const next: [string, State][] = [];
    let found = "",
      ways = 0;
    for (const [k, s] of front)
      for (const h of hands(p, s)) {
        const q = act(p, s, h);
        if (q.lost) continue;
        const kq = key(p, q),
          old = seen.get(kq),
          mine = seen.get(k)!.ways;
        if (old) {
          if (old.n === d) old.ways += mine;
          continue;
        }
        seen.set(kq, { back: k, hand: h, ways: mine, n: d });
        next.push([kq, q]);
      }
    for (const [k, q] of next)
      if (future(p, q).saved) {
        found ||= k;
        ways += seen.get(k)!.ways;
      }
    if (found) {
      const way: Hand[] = [];
      for (let k = found; seen.get(k)!.hand; k = seen.get(k)!.back) way.unshift(seen.get(k)!.hand!);
      return { way, ways, seen: seen.size };
    }
    if (seen.size > most) return null;
    front = next;
  }
  return null;
};
