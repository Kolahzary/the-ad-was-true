// Save the king: the rules. Nothing here draws, looks at a clock or calls Math.random: the same level, board
// number and moves always end the same way, so simulated players can play it (see players.ts and test.mjs).

export type Colour = "blue" | "yellow" | "red" | "green" | "purple";
export type Danger = "fire" | "water" | "frost" | "roof";
export type Cause = Danger | "dragon" | "pinned";
export const W = 7,
  H = 6,
  N = W * H,
  HZ = 60;
/** The colour that helps against each danger. Yellow opens locks and does nothing else. */
export const CURE: Record<Danger, Colour> = { fire: "blue", water: "green", frost: "red", roof: "purple" };
export const DANGERS = Object.keys(CURE) as Danger[];

export interface Goal {
  c: Colour;
  n: number;
  /** A big lock: three pieces do not move it, only four or more at once, or a barrel. */ big?: boolean;
  /** A key in a block of ice: no piece thaws it, only the fire, while it is past the half. */ melt?: boolean;
}
/**
 * How the dangers get in each other's way, always from the half on:
 * drown: deep water puts out the fire. warm: a near fire thaws him. chill: hard frost freezes the leak.
 * tub: he floats, so water and ceiling together may not fill the room. dark: the fire is the only light on the board.
 */
export type Tie = "drown" | "warm" | "chill" | "tub" | "dark";
export interface Level {
  id: string;
  name: string;
  colours: Colour[];
  goals: Goal[];
  /** Where each danger starts (0 to 1, he is lost at 1) and how much it grows in a second. The roof falls in thuds, every four seconds. */
  dangers: Partial<Record<Danger, { from: number; rate: number }>>;
  /** Frost also freezes pieces on the board. */ icy?: boolean;
  /** Every thud of the roof drops a stone on the board. */ stony?: boolean;
  /** Three stars and two stars, in seconds, or in moves if the level is still. */ stars: [number, number];
  /** Nothing moves until the player does. The rates above are then for each move, and there is no clock. */ still?: boolean;
  ties?: Tie[];
  /** Matches that help nobody before the dragon by the door is awake. */ dragon?: number;
  /** The lock hangs on the chain of the ceiling: every match of keys lets it down by this much. */ chain?: number;
  /** What the card before the level explains. */ fresh?: string[];
  tip?: string;
  /** A fixed first board, a row per string: b y r g p. */ board?: string[];
}
/** plain: a normal piece. barrel: from four in a row. jester: from five. stone: in the way until something next to it goes. */
export type Kind = "plain" | "barrel" | "jester" | "stone";
export interface Piece {
  id: number;
  c: Colour | null;
  kind: Kind;
  ice: boolean;
  /** rows it falls in this phase */ drop: number;
}
/** Swap two neighbours, or tap a barrel (a and b the same). */
export interface Move {
  a: number;
  b: number;
}
export interface Group {
  c: Colour;
  cells: number[];
}
export type Phase = "idle" | "swap" | "back" | "pop" | "fall" | "nudge" | "mix";
export type Happening =
  | { e: "pop"; c: Colour; cells: number[]; power: number; wave: number }
  | { e: "burst"; at: number; c: Colour }
  | { e: "jester"; at: number; c: Colour | null }
  | { e: "made"; at: number; kind: Kind }
  | { e: "crack"; at: number; what: "ice" | "stone" }
  | { e: "swap" }
  | { e: "no" }
  | { e: "nudge" }
  | { e: "mix" }
  | { e: "ready" }
  | { e: "iced"; at: number }
  | { e: "stone"; at: number }
  | { e: "thud" }
  | { e: "out"; d: Danger }
  | { e: "goal"; step: number }
  | { e: "near" }
  | { e: "stir"; n: number }
  | { e: "tight" }
  | { e: "melt" }
  | { e: "end"; won: boolean };

/** How long each phase takes, in ticks. The dangers do not wait for the board. */
export const TICKS: Record<Phase, number> = { idle: 0, swap: 9, back: 9, pop: 13, fall: 17, nudge: 18, mix: 36 };
/** What a match is worth: three pieces do 3, four do 5, five do 8. */
export const worth = (n: number) => (n <= 3 ? 3 : n === 4 ? 5 : 8 + (n - 5) * 2);
/** What one point of the right colour takes off a danger, and what one point of the wrong one adds. */
export const RELIEF = 0.05,
  SPILL = 0.018,
  FAN = 0.026;
export const THUD = 4,
  REST = 5,
  FASTER = 0.014,
  ICY_FROM = 0.45,
  ICE_EVERY = 5,
  MAX_ICE = 7,
  MAX_STONES = 5;

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);

/* ---------- levels in which nothing moves until the player does ---------- */
export const HALF = 0.5,
  /** Moves for which a danger that is all the way down stays there. */ AWAY = 2,
  /** How much faster everything gets with each move. */ LATER = 0.012,
  DROWN = 0.3,
  WARM = 0.15,
  MELT = 3,
  BIG = 5;
export interface Now {
  danger: Partial<Record<Danger, number>>;
  away: Partial<Record<Danger, number>>;
  step: number;
  left: number;
  moves: number;
}
const forward = (l: Level, s: Now, by: number, tell: (e: Happening) => void) => {
  s.left -= by;
  if (s.left > 0) return;
  s.step++;
  s.left = l.goals[s.step]?.n ?? 0;
  tell({ e: "goal", step: s.step });
};
/** One set of a colour goes to work. */
export const work = (l: Level, s: Now, c: Colour, power: number, tell: (e: Happening) => void) => {
  const d = s.danger,
    more = (k: Danger, by: number) => {
      if (d[k] !== undefined) d[k] = Math.min(1, d[k]! + by);
    };
  for (const k of DANGERS)
    if (CURE[k] === c && d[k] !== undefined) {
      const was = d[k]!;
      d[k] = Math.max(0, was - power * RELIEF);
      if (d[k] === 0) {
        s.away[k] = AWAY;
        if (was > 0) tell({ e: "out", d: k });
      }
    }
  if (c === "blue") more("water", power * SPILL);
  if (c === "red" && d.fire !== undefined) {
    s.away.fire = 0;
    more("fire", power * FAN);
  }
  const g = l.goals[s.step];
  if (g?.c !== c || g.melt) return;
  if (g.big && power < BIG) {
    tell({ e: "tight" });
    return;
  }
  if (l.chain && c === "yellow") {
    more("roof", l.chain);
    tell({ e: "thud" });
  }
  forward(l, s, power, tell);
};
/** After a move, every danger comes one step closer. */
export const come = (l: Level, s: Now, tell: (e: Happening) => void) => {
  const d = s.danger,
    was = { ...d },
    past = (t: Tie, k: Danger) => !!l.ties?.includes(t) && (was[k] ?? 0) >= HALF,
    by = 1 + s.moves * LATER;
  const add = (k: Danger) => {
    if (d[k] === undefined) return;
    if (s.away[k]) s.away[k]!--;
    else d[k] = Math.min(1, d[k]! + l.dangers[k]!.rate * by);
  };
  if (l.goals[s.step]?.melt && (was.fire ?? 0) >= HALF) {
    tell({ e: "melt" });
    forward(l, s, MELT, tell);
  }
  if (past("drown", "water")) {
    d.fire = Math.max(0, d.fire! - DROWN);
    if (was.fire! > 0 && d.fire === 0) tell({ e: "out", d: "fire" });
  } else add("fire");
  if (!past("chill", "frost")) add("water");
  if (past("warm", "fire")) d.frost = Math.max(0, d.frost! - WARM);
  else add("frost");
  add("roof");
  if (l.dangers.roof?.rate) tell({ e: "thud" });
  tell({ e: "near" });
};
/** What has got him, if anything. */
export const caught = (l: Level, s: Now): Cause | undefined =>
  l.ties?.includes("tub") && (s.danger.water ?? 0) + (s.danger.roof ?? 0) >= 1
    ? "pinned"
    : DANGERS.find((d) => (s.danger[d] ?? 0) >= 1);
/** The columns of the board one can see, counted from the fire. */
export const litOf = (l: Level, fire = 1) =>
  l.ties?.includes("dark") ? 3 + Math.round(4 * Math.min(1, fire / 0.6)) : W;

export const random = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
export const seedOf = (text: string, n: number) => {
  let h = 2166136261 ^ n;
  for (const ch of text) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return h | 0;
};
const around = (i: number) => {
  const x = i % W,
    r: number[] = [];
  if (x) r.push(i - 1);
  if (x < W - 1) r.push(i + 1);
  if (i >= W) r.push(i - W);
  if (i < N - W) r.push(i + W);
  return r;
};
const LETTER: Record<string, Colour> = { b: "blue", y: "yellow", r: "red", g: "green", p: "purple" };

/** Every set of three or more in a row; rows and columns that share a piece count as one set. */
export const groupsOf = (cells: (Piece | null)[]): Group[] => {
  const runs: Group[] = [],
    c = (i: number) => cells[i]?.c ?? null;
  const scan = (start: number, step: number, len: number) => {
    for (let k = 0; k < len;) {
      const v = c(start + k * step);
      let n = 1;
      while (k + n < len && c(start + (k + n) * step) === v) n++;
      if (v && n >= 3) runs.push({ c: v, cells: Array.from({ length: n }, (_, j) => start + (k + j) * step) });
      k += n;
    }
  };
  for (let y = 0; y < H; y++) scan(y * W, 1, W);
  for (let x = 0; x < W; x++) scan(x, W, H);
  const out: Group[] = [];
  for (const r of runs) {
    const joined = out.filter((g) => g.cells.some((i) => r.cells.includes(i))),
      all = new Set(r.cells);
    for (const g of joined) {
      g.cells.forEach((i) => all.add(i));
      out.splice(out.indexOf(g), 1);
    }
    out.push({ c: r.c, cells: [...all].sort((a, b) => a - b) });
  }
  return out;
};
const lines = (cells: (Piece | null)[], i: number) => {
  const c = cells[i]?.c;
  if (!c) return false;
  const x = i % W,
    y = (i / W) | 0;
  let l = x,
    r = x,
    u = y,
    d = y;
  while (l > 0 && cells[y * W + l - 1]?.c === c) l--;
  while (r < W - 1 && cells[y * W + r + 1]?.c === c) r++;
  while (u > 0 && cells[(u - 1) * W + x]?.c === c) u--;
  while (d < H - 1 && cells[(d + 1) * W + x]?.c === c) d++;
  return r - l > 1 || d - u > 1;
};
const loose = (p: Piece | null) => !!p && !p.ice && p.kind !== "stone";
/** Every move that does something. */
export const movesOf = (cells: (Piece | null)[]): Move[] => {
  const out: Move[] = [];
  for (let i = 0; i < N; i++) {
    const p = cells[i];
    if (!p) continue;
    if (p.kind === "barrel" && !p.ice) out.push({ a: i, b: i });
    if (!loose(p)) continue;
    for (const j of [i + 1, i + W]) {
      if (j >= N || (j === i + 1 && j % W === 0) || !loose(cells[j])) continue;
      const q = cells[j]!;
      if (p.kind === "jester" || q.kind === "jester") {
        out.push({ a: i, b: j });
        continue;
      }
      if (p.c === q.c) continue;
      cells[i] = q;
      cells[j] = p;
      if (lines(cells, i) || lines(cells, j)) out.push({ a: i, b: j });
      cells[i] = p;
      cells[j] = q;
    }
  }
  return out;
};

interface Wave {
  gone: Set<number>;
  shares: { c: Colour; cells: number[]; power: number }[];
  made: { at: number; kind: Kind; c: Colour | null }[];
  bursts: { at: number; c: Colour }[];
}
/** What goes off at once: the sets, the barrels in them, and what those barrels take along. */
const waveOf = (
  cells: (Piece | null)[],
  groups: Group[],
  moved: number[],
  tapped = -1,
  jester?: { at: number[]; c: Colour | null },
): Wave => {
  const gone = new Set<number>(),
    shares: Wave["shares"] = [],
    made: Wave["made"] = [],
    bursts: Wave["bursts"] = [],
    queue: number[] = [];
  const hit = (i: number) => {
    gone.add(i);
    if (cells[i]!.kind === "barrel") queue.push(i);
  };
  if (jester) {
    jester.at.forEach((i) => gone.add(i));
    for (const c of Object.values(LETTER)) {
      if (jester.c && c !== jester.c) continue;
      const mine = cells.map((_, i) => i).filter((i) => cells[i]?.c === c);
      mine.forEach(hit);
      if (mine.length) shares.push({ c, cells: mine, power: mine.length * (jester.c ? 2 : 1) });
    }
  }
  if (tapped >= 0) hit(tapped);
  for (const g of groups) {
    g.cells.forEach(hit);
    shares.push({ c: g.c, cells: g.cells, power: worth(g.cells.length) });
    if (g.cells.length > 3) {
      const at = moved.find((i) => g.cells.includes(i)) ?? g.cells[g.cells.length >> 1];
      made.push({ at, kind: g.cells.length > 4 ? "jester" : "barrel", c: g.cells.length > 4 ? null : g.c });
    }
  }
  for (let i = queue.shift(); i !== undefined; i = queue.shift()) {
    const c = cells[i]!.c!,
      x = i % W,
      y = (i / W) | 0,
      took: number[] = [];
    bursts.push({ at: i, c });
    for (let v = Math.max(0, y - 1); v <= Math.min(H - 1, y + 1); v++)
      for (let u = Math.max(0, x - 1); u <= Math.min(W - 1, x + 1); u++) {
        const j = v * W + u,
          q = cells[j];
        if (!q || gone.has(j) || q.kind === "jester") continue;
        hit(j);
        took.push(j);
      }
    shares.push({ c, cells: [i, ...took], power: 2 + took.length });
  }
  return { gone, shares, made, bursts };
};

export class Rescue {
  cells: Piece[] = [];
  phase: Phase = "idle";
  at = 0;
  ticks = 0;
  events: Happening[] = [];
  danger: Partial<Record<Danger, number>> = {};
  step = 0;
  left: number;
  outcome: { won: boolean; cause?: Cause } | null = null;
  /** Ticks for which the leak stays plugged, and the fire stays out. */ plugged = 0;
  out = 0;
  /** In a still level: moves for which a danger stays away, and how often the dragon has stirred. */ away: Partial<
    Record<Danger, number>
  > = {};
  stirred = 0;
  private due = false;
  moves = 0;
  made = 0;
  wave = 0;
  pair: [number, number] = [0, 0];
  popping: Wave | null = null;
  private rnd: () => number;
  private bag: Colour[] = [];
  private ids = 0;
  private want: [number, number] | null = null;
  private iceIn = ICE_EVERY * HZ;
  thudIn = THUD * HZ;
  private stones = 0;
  private spare = 0;
  constructor(
    readonly level: Level,
    readonly board = 0,
  ) {
    this.rnd = random(seedOf(level.id, board));
    this.left = level.goals[0].n;
    for (const d of DANGERS) if (level.dangers[d]) this.danger[d] = level.dangers[d]!.from;
    if (level.board && board === 0) this.cells = level.board.flatMap((r) => [...r].map((l) => this.piece(LETTER[l])));
    else {
      this.cells = Array.from({ length: N }, () => this.piece(this.draw()));
      this.arrange();
    }
    this.events = [];
  }
  get goal(): Goal | null {
    return this.level.goals[this.step] ?? null;
  }
  get seconds() {
    return this.ticks / HZ;
  }
  /** Everything grows faster the longer it takes. */
  get haste() {
    return 1 + this.seconds * FASTER;
  }
  /** 0 to 1 through the current phase. */
  get k() {
    return this.phase === "idle" ? 1 : clamp(this.at / TICKS[this.phase], 0, 1);
  }
  /** 3, 2 or 1 stars for the time so far. */
  get stars() {
    const [three, two] = this.level.stars,
      v = this.level.still ? this.moves : this.seconds;
    return v <= three ? 3 : v <= two ? 2 : 1;
  }

  /** Runs whole ticks and keeps the rest for next time, so the frame rate changes nothing. */
  advance(dt: number) {
    this.spare += dt * HZ;
    while (this.spare >= 1 - 1e-9) {
      this.spare -= 1;
      this.tick();
    }
  }
  /** Swap two neighbours. While the board is moving the swap waits, and happens if the two are still next to each other. */
  swap(a: number, b: number) {
    if (this.outcome || !around(a).includes(b)) return false;
    if (this.phase !== "idle") {
      this.want = [this.cells[a].id, this.cells[b].id];
      return true;
    }
    if (!loose(this.cells[a]) || !loose(this.cells[b])) {
      this.events.push({ e: "no" });
      return false;
    }
    this.flip(a, b);
    this.pair = [a, b];
    this.go("swap");
    this.events.push({ e: "swap" });
    return true;
  }
  /** Set off a barrel. */
  tap(i: number) {
    const p = this.cells[i];
    if (this.outcome || p?.kind !== "barrel" || p.ice) return false;
    if (this.phase !== "idle") {
      this.want = [p.id, p.id];
      return true;
    }
    this.moved();
    this.pop(waveOf(this.cells, [], [], i));
    return true;
  }
  do(m: Move) {
    return m.a === m.b ? this.tap(m.a) : this.swap(m.a, m.b);
  }
  /** What goes off at once with a move, without the luck of what falls after. */
  look(m: Move): Wave {
    const c = [...this.cells];
    if (m.a === m.b) return waveOf(c, [], [], m.a);
    [c[m.a], c[m.b]] = [c[m.b], c[m.a]];
    const j = this.jesterIn(c, m.a, m.b);
    return waveOf(c, j ? [] : groupsOf(c), [m.a, m.b], -1, j);
  }
  /** The same, added up by colour. */
  preview(m: Move): Partial<Record<Colour, number>> {
    const out: Partial<Record<Colour, number>> = {};
    for (const s of this.look(m).shares) out[s.c] = (out[s.c] ?? 0) + s.power;
    return out;
  }
  /** Would the dragon sleep on? Yes, if one of the colours has something to do. */
  quiet(w: Pick<Wave, "shares">) {
    const g = this.goal;
    return w.shares.some(
      ({ c, power }) =>
        (g?.c === c && !g.melt && !(g.big && power < BIG)) || DANGERS.some((d) => CURE[d] === c && this.danger[d]! > 0),
    );
  }
  get lit() {
    return litOf(this.level, this.danger.fire);
  }
  /** The colours that help now. When something is close to killing him, only what stops that. */
  needs(): Colour[] {
    const has = (c: Colour) => this.level.colours.includes(c),
      near = DANGERS.filter((d) => (this.danger[d] ?? 0) >= 0.6)
        .map((d) => CURE[d])
        .filter(has);
    if (near.length) return near;
    const s = new Set<Colour>(
      DANGERS.filter((d) => (this.danger[d] ?? 0) > 0.15)
        .map((d) => CURE[d])
        .filter(has),
    );
    if (this.goal && has(this.goal.c)) s.add(this.goal.c);
    return s.size || !this.goal ? [...s] : this.level.colours;
  }

  tick() {
    if (this.outcome && this.phase === "idle") return;
    this.at++;
    if (!this.outcome) {
      this.ticks++;
      if (!this.level.still) this.grow();
    }
    if (this.phase !== "idle" && this.at >= TICKS[this.phase]) this.next();
    if (this.phase !== "idle" || this.outcome) return;
    /* a match under way may still save him, so he is only lost while the board is at rest */
    const lost = this.level.dragon && this.stirred >= this.level.dragon ? "dragon" : caught(this.level, this);
    if (lost) {
      this.end({ won: false, cause: lost });
      return;
    }
    this.disturb();
    if (this.want) {
      const [a, b] = this.want.map((id) => this.cells.findIndex((p) => p.id === id));
      this.want = null;
      if (a >= 0 && b >= 0) {
        if (a === b) this.tap(a);
        else this.swap(a, b);
      }
    }
  }

  /* ---------- the dangers ---------- */
  private grow() {
    const d = this.danger,
      l = this.level.dangers,
      by = this.haste / HZ,
      add = (k: Danger, v: number) => {
        d[k] = clamp(d[k]! + v, 0, 1);
      };
    if (d.fire !== undefined) {
      if (this.out > 0) this.out--;
      else add("fire", l.fire!.rate * (0.6 + 0.8 * d.fire) * by);
    }
    if (d.water !== undefined) {
      if (this.plugged > 0) this.plugged--;
      else add("water", l.water!.rate * by);
    }
    if (d.frost !== undefined) add("frost", l.frost!.rate * by);
    if (d.roof !== undefined && (this.thudIn -= this.haste) <= 0) {
      this.thudIn += THUD * HZ;
      add("roof", l.roof!.rate * THUD);
      this.events.push({ e: "thud" });
      if (this.level.stony && d.roof < 1) this.stones++;
    }
    if (this.iceIn > 0) this.iceIn--;
  }
  private moved() {
    this.moves++;
    this.wave = 0;
    this.due = !!this.level.still;
  }
  /** In a still level, once the board has come to rest after a move. */
  private near() {
    this.due = false;
    come(this.level, this, (e) => this.events.push(e));
    this.iceIn -= 2.5 * HZ;
    if (!this.goal) this.end({ won: true });
  }
  private act(c: Colour, power: number) {
    if (this.level.still) {
      work(this.level, this, c, power, (e) => this.events.push(e));
      if (!this.goal) this.end({ won: true });
      return;
    }
    const d = this.danger,
      less = (k: Danger) => {
        if (d[k] === undefined) return;
        const was = d[k]!;
        d[k] = Math.max(0, was - power * RELIEF);
        if (was > 0 && d[k] === 0) this.events.push({ e: "out", d: k });
      },
      more = (k: Danger, by: number) => {
        if (d[k] !== undefined) d[k] = Math.min(1, d[k]! + power * by);
      };
    if (c === "blue") {
      less("fire");
      if (d.fire === 0) this.out = REST * HZ;
      more("water", SPILL);
    }
    if (c === "green") {
      less("water");
      if (d.water !== undefined) this.plugged = Math.min(REST * HZ, this.plugged + power * 0.5 * HZ);
    }
    if (c === "red") {
      less("frost");
      if (d.fire !== undefined) {
        this.out = 0;
        more("fire", FAN);
      }
    }
    if (c === "purple") less("roof");
    if (this.goal?.c === c) {
      this.left -= power;
      if (this.left <= 0) {
        this.step++;
        this.left = this.goal?.n ?? 0;
        this.events.push({ e: "goal", step: this.step });
        if (!this.goal) this.end({ won: true });
      }
    }
  }
  private end(o: { won: boolean; cause?: Cause }) {
    if (this.outcome) return;
    this.outcome = o;
    this.want = null;
    this.events.push({ e: "end", won: o.won });
  }
  /** Ice and stones land only while the board is at rest, and never on the last useful move. */
  private disturb() {
    const plain = () => this.cells.map((_, i) => i).filter((i) => this.cells[i].kind === "plain" && !this.cells[i].ice),
      place = (f: (i: number) => void) => {
        const spots = plain();
        for (let n = 0; n < 8 && spots.length; n++) {
          const i = spots.splice((this.rnd() * spots.length) | 0, 1)[0],
            was = this.cells[i];
          f(i);
          if (this.useful()) return i;
          this.cells[i] = was;
        }
        return -1;
      };
    if (this.level.icy && this.iceIn <= 0 && (this.danger.frost ?? 0) >= ICY_FROM) {
      this.iceIn = ICE_EVERY * HZ;
      if (this.cells.filter((p) => p.ice).length < MAX_ICE) {
        const i = place((n) => {
          this.cells[n] = { ...this.cells[n], ice: true };
        });
        if (i >= 0) this.events.push({ e: "iced", at: i });
      }
    }
    if (this.stones) {
      this.stones--;
      if (this.cells.filter((p) => p.kind === "stone").length < MAX_STONES) {
        const i = place((n) => {
          this.cells[n] = this.piece(null, "stone");
        });
        if (i >= 0) this.events.push({ e: "stone", at: i });
      }
    }
  }

  /* ---------- the board ---------- */
  private piece(c: Colour | null, kind: Kind = "plain"): Piece {
    return { id: ++this.ids, c, kind, ice: false, drop: 0 };
  }
  private go(p: Phase) {
    this.phase = p;
    this.at = 0;
  }
  private flip(a: number, b: number) {
    [this.cells[a], this.cells[b]] = [this.cells[b], this.cells[a]];
  }
  private mix<T>(a: T[]) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = (this.rnd() * (i + 1)) | 0;
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  /** Colours come out of a bag with three of each, so none stays away for long. */
  private draw(): Colour {
    if (!this.bag.length) this.bag = this.mix(this.level.colours.flatMap((c) => [c, c, c]));
    return this.bag.pop()!;
  }
  private jesterIn(c: Piece[], a: number, b: number) {
    const p = c[a],
      q = c[b];
    return p.kind === "jester" && q.kind === "jester"
      ? { at: [a, b], c: null }
      : p.kind === "jester"
        ? { at: [a], c: q.c }
        : q.kind === "jester"
          ? { at: [b], c: p.c }
          : undefined;
  }
  private coloursOf(ms: Move[]) {
    const s = new Set<Colour>();
    for (const { a, b } of ms) {
      const p = this.cells[a],
        q = this.cells[b];
      if (a === b) s.add(p.c!);
      else if (p.kind === "jester" || q.kind === "jester") {
        if (p.c) s.add(p.c);
        if (q.c) s.add(q.c);
      } else {
        this.flip(a, b);
        if (lines(this.cells, a)) s.add(this.cells[a].c!);
        if (lines(this.cells, b)) s.add(this.cells[b].c!);
        this.flip(a, b);
      }
    }
    return s;
  }
  /** Is there a move with a colour that helps now? Stops at the first one, because this runs often. */
  useful() {
    const need = this.needs(),
      c = this.cells,
      lit = this.lit,
      helps = (i: number) => need.includes(c[i].c!) && lines(c, i);
    for (let i = 0; i < N; i++) {
      const p = c[i];
      if (!loose(p) || i % W >= lit) continue;
      if (p.kind === "barrel" && need.includes(p.c!)) return true;
      for (const j of [i + 1, i + W]) {
        if (j >= N || (j === i + 1 && j % W === 0) || !loose(c[j]) || j % W >= lit) continue;
        const q = c[j];
        if (p.kind === "jester" || q.kind === "jester") {
          if (need.includes(p.c!) || need.includes(q.c!)) return true;
          continue;
        }
        if (p.c === q.c) continue;
        this.flip(i, j);
        const ok = helps(i) || helps(j);
        this.flip(i, j);
        if (ok) return true;
      }
    }
    return false;
  }
  /** Let two pieces trade places so that a useful move appears, if one trade is enough. */
  private nudge() {
    const free = this.mix(
      this.cells.map((_, i) => i).filter((i) => this.cells[i].kind === "plain" && !this.cells[i].ice),
    );
    for (let i = 0; i < free.length; i++)
      for (let j = 0; j < i; j++) {
        const a = free[i],
          b = free[j];
        if (this.cells[a].c === this.cells[b].c) continue;
        this.flip(a, b);
        if (!lines(this.cells, a) && !lines(this.cells, b) && this.useful()) {
          this.pair = [a, b];
          this.events.push({ e: "nudge" });
          return true;
        }
        this.flip(a, b);
      }
    return false;
  }
  /** Give the plain pieces new places until nothing matches by itself and a useful move is there. */
  private arrange() {
    const free = this.cells.map((_, i) => i).filter((i) => this.cells[i].kind === "plain");
    for (let n = 0; ; n++) {
      if (n > 0 && n % 200 === 0)
        for (const i of n > 600 ? this.cells.keys() : free) this.cells[i] = this.piece(this.draw());
      const c = this.mix(free.map((i) => this.cells[i].c));
      free.forEach((i, k) => {
        this.cells[i].c = c[k];
      });
      if (n > 100) for (const p of this.cells) p.ice = false;
      if (!groupsOf(this.cells).length && this.useful()) return;
    }
  }
  private next() {
    const [a, b] = this.pair;
    if (this.phase === "swap") {
      const j = this.jesterIn(this.cells, a, b),
        g = j ? [] : groupsOf(this.cells);
      if (!j && !g.length) {
        this.flip(a, b);
        this.events.push({ e: "no" });
        this.go("back");
        return;
      }
      this.moved();
      if (j) this.events.push({ e: "jester", at: j.at[0], c: j.c });
      this.pop(waveOf(this.cells, g, [b, a], -1, j));
    } else if (this.phase === "pop") this.fall();
    else if (this.phase === "fall") {
      const g = groupsOf(this.cells);
      for (const p of this.cells) p.drop = 0;
      if (g.length) {
        this.wave++;
        this.pop(waveOf(this.cells, g, []));
        return;
      }
      if (this.due && !this.outcome) this.near();
      if (!this.outcome && !this.useful()) {
        if (this.nudge()) this.go("nudge");
        else {
          this.arrange();
          this.events.push({ e: "mix" });
          this.go("mix");
        }
      } else this.rest();
    } else this.rest();
  }
  private rest() {
    this.go("idle");
    this.events.push({ e: "ready" });
  }
  private pop(w: Wave) {
    this.popping = w;
    if (this.level.dragon && this.wave === 0 && !this.quiet(w)) this.events.push({ e: "stir", n: ++this.stirred });
    for (const b of w.bursts) this.events.push({ e: "burst", ...b });
    for (const i of [...w.gone])
      for (const j of around(i)) {
        const p = this.cells[j];
        if (w.gone.has(j)) continue;
        if (p.kind === "stone") {
          w.gone.add(j);
          this.events.push({ e: "crack", at: j, what: "stone" });
        } else if (p.ice) {
          this.cells[j] = { ...p, ice: false };
          this.events.push({ e: "crack", at: j, what: "ice" });
        }
      }
    for (const s of w.shares) {
      this.events.push({ e: "pop", ...s, wave: this.wave });
      /* in a still level only the player's own match counts, not what falls together after it */
      if (!this.outcome && !(this.level.still && this.wave)) this.act(s.c, s.power);
    }
    this.go("pop");
  }
  private fall() {
    const { gone, made } = this.popping!,
      left: (Piece | null)[] = this.cells.map((p, i) => (gone.has(i) ? null : p)),
      fresh: number[] = [];
    for (const m of made) {
      left[m.at] = this.piece(m.c, m.kind);
      this.made++;
      this.events.push({ e: "made", at: m.at, kind: m.kind });
    }
    for (let x = 0; x < W; x++) {
      let to = H - 1;
      for (let y = H - 1; y >= 0; y--) {
        const p = left[y * W + x];
        if (!p) continue;
        left[y * W + x] = null;
        left[to * W + x] = p;
        p.drop = to - y;
        to--;
      }
      for (let y = to; y >= 0; y--) {
        fresh.push(y * W + x);
        const p = this.piece(this.draw());
        p.drop = to + 1;
        left[y * W + x] = p;
      }
    }
    this.cells = left as Piece[];
    this.deal(fresh);
    this.popping = null;
    this.go("fall");
  }
  /** Which new piece goes where: tried a few ways, keeping the one without lucky matches and with the most colours that help. If none helps, a new piece or two change colour before anyone sees them. */
  private deal(fresh: number[]) {
    const falling = groupsOf(this.cells.map((p, i) => (fresh.includes(i) ? null : p))).length,
      c = fresh.map((i) => this.cells[i].c),
      need = this.needs();
    let best = -1e9,
      keep = c;
    const put = (v: (Colour | null)[]) =>
      fresh.forEach((i, k) => {
        this.cells[i].c = v[k];
      });
    for (let n = 0; n < (falling || best > 0 ? 24 : 120); n++) {
      const v = n ? this.mix([...c]) : c;
      if (n > 23)
        for (let m = n > 70 ? 2 : 1; m > 0; m--)
          v[(this.rnd() * v.length) | 0] = need[(this.rnd() * need.length) | 0] ?? v[0];
      put(v);
      const lucky = Math.max(0, groupsOf(this.cells).length - falling),
        s = this.coloursOf(movesOf(this.cells)),
        score = need.filter((q) => s.has(q)).length - lucky * 10;
      if (score > best) {
        best = score;
        keep = [...v];
      }
      if (score === need.length) break;
    }
    put(keep);
  }
}
