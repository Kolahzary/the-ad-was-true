// The rules of a night. Everything moves in turns: first you, then what is out there. No chance anywhere, no drawing in here.
/** What a square can be:
 *  # trees   . path   , tall grass (hides you, and nothing sees through it)   ~ water
 *  o a stone that sinks in when somebody stands on it   G a gate, open while a stone is down
 *  H the way home */
export interface Night {
  id: string;
  name: string;
  rows: string[];
  you: [number, number];
  /** Which creatures come along. */
  with: Helper[];
  strange: Strange[];
}
/** Lumi gives light, Dob is heavy, Skree sings, Wim swims. */
export type Helper = "lumi" | "dob" | "skree" | "wim";
/** shade: comes when it sees you. twin: does what you do, like in a mirror. still: moves when you don't look. hollow: comes slowly, always.
 *  small: goes where you were three turns ago. */
export type Foe = "shade" | "twin" | "still" | "hollow" | "small";
/** So many turns the small one is behind you. */
export const BEHIND = 3;
export interface Strange {
  kind: Foe;
  at: [number, number];
}
/** Everything that can change. A square is y * w + x. */
export interface State {
  you: number;
  /** Where you look: 0 up, 1 right, 2 down, 3 left. */
  face: number;
  /** One for every creature: a square, -1 with you, -2 gone. */
  help: number[];
  foes: number[];
  /** Where a shade last saw you, -1 for nowhere. */
  mind: number[];
  /** Hollows take every second turn. */
  odd: number;
  /** Where you were one, two and three turns ago. Only kept while a small one is out there. */
  trail: number[];
  end: "" | "caught" | "home";
}
export type Move =
  | { do: "go"; dir: number }
  | { do: "wait" }
  /** Put a creature down, or pick one up. */
  | { do: "put"; who: number; dir: number }
  | { do: "take"; who: number };
export interface Map {
  n: Night;
  w: number;
  h: number;
  cell: string[];
  /** The squares beside every square, -1 outside. */
  next: number[][];
  stones: number[];
}
export const mapOf = (n: Night): Map => {
  const w = n.rows[0].length,
    h = n.rows.length,
    cell = [...n.rows.join("")];
  return {
    n,
    w,
    h,
    cell,
    stones: cell.flatMap((t, c) => (t === "o" ? [c] : [])),
    next: cell.map((_, c) => [
      c >= w ? c - w : -1,
      c % w < w - 1 ? c + 1 : -1,
      c < w * (h - 1) ? c + w : -1,
      c % w ? c - 1 : -1,
    ]),
  };
};
export const begin = (m: Map): State => {
  const at = ([x, y]: [number, number]) => y * m.w + x;
  return {
    you: at(m.n.you),
    face: 2,
    help: m.n.with.map(() => -1),
    foes: m.n.strange.map((s) => at(s.at)),
    mind: m.n.strange.map(() => -1),
    odd: 0,
    trail: m.n.strange.some((s) => s.kind === "small") ? Array(BEHIND).fill(at(m.n.you)) : [],
    end: "",
  };
};
const who = (m: Map, s: State, k: Helper) => {
  const i = m.n.with.indexOf(k);
  return i < 0 ? -9 : s.help[i];
};
/** Is a stone down? You, Dob and everything strange are heavy enough. */
export const gateOpen = (m: Map, s: State) => {
  const dob = who(m, s, "dob");
  for (const c of m.stones) if (s.you === c || dob === c || s.foes.includes(c)) return true;
  return false;
};
export const lit = (m: Map, s: State, c: number) => {
  /* Lumi shines on the ground, not in your arms */
  const l = who(m, s, "lumi");
  if (l < 0) return false;
  const dx = Math.abs((c % m.w) - (l % m.w)),
    dy = Math.abs(Math.floor(c / m.w) - Math.floor(l / m.w));
  return dx + dy <= 2;
};
/** Can anybody stand there? */
const ground = (m: Map, s: State, c: number, open: boolean) => {
  const t = m.cell[c];
  if (t === "#") return false;
  if (t === "G") return open;
  if (t === "~") return who(m, s, "wim") === c;
  return true;
};
const free = (m: Map, s: State, c: number, open: boolean) => {
  if (c < 0 || !ground(m, s, c, open)) return false;
  for (let i = 0; i < s.help.length; i++) if (s.help[i] === c && m.n.with[i] !== "wim") return false;
  return true;
};
/** Nothing sees through trees, tall grass, shut gates and Dob. You in the grass are hidden, unless it is right beside you. */
export const sees = (m: Map, s: State, from: number, to: number, open: boolean) => {
  if (from === to) return true;
  const fx = from % m.w,
    fy = Math.floor(from / m.w),
    tx = to % m.w,
    ty = Math.floor(to / m.w);
  if (fx !== tx && fy !== ty) return false;
  const step = fx === tx ? (ty > fy ? m.w : -m.w) : tx > fx ? 1 : -1;
  if (from + step === to) return true;
  if (m.cell[to] === ",") return false;
  const dob = who(m, s, "dob");
  for (let c = from + step; c !== to; c += step) {
    const t = m.cell[c];
    if (t === "#" || t === "," || (t === "G" && !open) || c === dob) return false;
  }
  return true;
};
/** One step on the shortest way, or the same square. The order of the sides decides between equal ways. */
const far = new Int16Array(400),
  list = new Int16Array(400);
const toward = (m: Map, from: number, to: number, ok: (c: number) => boolean) => {
  if (from === to) return from;
  far.fill(-1, 0, m.cell.length);
  let n = 1;
  list[0] = to;
  far[to] = 0;
  for (let i = 0; i < n && far[from] < 0; i++) {
    const c = list[i],
      l = m.next[c];
    for (let d = 0; d < 4; d++) {
      const q = l[d];
      if (q >= 0 && far[q] < 0 && (q === from || ok(q))) {
        far[q] = far[c] + 1;
        list[n++] = q;
      }
    }
  }
  if (far[from] < 0) return from;
  for (const q of m.next[from]) if (q >= 0 && far[q] === far[from] - 1 && (q === to || ok(q))) return q;
  return from;
};
/** What is out there takes its turn. `went`: the direction of your step, or -1. */
const night = (m: Map, s: State, went: number) => {
  const open = gateOpen(m, s),
    song = who(m, s, "skree");
  s.odd ^= 1;
  for (let i = 0; i < s.foes.length; i++) {
    const kind = m.n.strange[i].kind,
      at = s.foes[i];
    /* light holds everything */
    if (lit(m, s, at)) {
      s.mind[i] = -1;
      continue;
    }
    const ok = (c: number) =>
      c >= 0 &&
      ground(m, s, c, open) &&
      m.cell[c] !== "H" &&
      !lit(m, s, c) &&
      !s.foes.some((f, k) => k !== i && f === c) &&
      !s.help.some((h, k) => h === c && m.n.with[k] === "dob");
    let to = at;
    if (kind === "twin") {
      /* like in a mirror: left is right */
      const n = went < 0 ? -1 : m.next[at][went % 2 ? 4 - went : went];
      if (n >= 0 && ok(n)) to = n;
    } else if (kind === "shade") {
      /* the song is stronger than the eyes */
      if (song >= 0 && sees(m, s, at, song, open)) s.mind[i] = song;
      else if (sees(m, s, at, s.you, open)) s.mind[i] = s.you;
      /* it stops beside the singer and listens */
      if (s.mind[i] >= 0 && !(s.mind[i] === song && m.next[at].includes(song))) {
        to = toward(m, at, s.mind[i], ok);
        if (to === s.mind[i]) s.mind[i] = -1;
      }
    } else if (kind === "still") {
      /* only while it is behind your back */
      const dx = (at % m.w) - (s.you % m.w),
        dy = Math.floor(at / m.w) - Math.floor(s.you / m.w),
        seen = [dy < 0, dx > 0, dy > 0, dx < 0][s.face];
      if (!seen) to = toward(m, at, s.you, ok);
    } else if (kind === "small") {
      /* in your footsteps, or the shortest way back to them. What is in its way there stops it */
      const n = toward(m, at, s.trail[BEHIND - 1], ok);
      if (ok(n)) to = n;
    } else if (!s.odd) to = toward(m, at, s.you, ok);
    s.foes[i] = to;
    if (to === s.you) {
      s.end = "caught";
      return;
    }
    /* whatever it walks over is gone. Dob is too heavy */
    for (let k = 0; k < s.help.length; k++)
      if (s.help[k] === to && m.n.with[k] !== "dob" && m.n.with[k] !== "wim") s.help[k] = -2;
  }
  /* a gate that shuts pushes nobody: whoever stands in it keeps it open for himself */
};
/** Is there a tall one that Skree's song has reached, or nobody it could reach? */
export const heard = (m: Map, s: State) => {
  const song = who(m, s, "skree"),
    tall = m.n.strange.flatMap((q, i) => (q.kind === "shade" ? [i] : []));
  return song < 0 || !tall.length || tall.some((i) => s.mind[i] === song);
};
/** The state after a move, or null if that can't be done. */
export const after = (m: Map, s0: State, v: Move): State | null => {
  if (s0.end) return null;
  const s: State = {
      you: s0.you,
      face: s0.face,
      help: s0.help.slice(),
      foes: s0.foes.slice(),
      mind: s0.mind.slice(),
      odd: s0.odd,
      trail: s0.trail.length ? [s0.you, ...s0.trail.slice(0, -1)] : s0.trail,
      end: "",
    },
    open = gateOpen(m, s);
  let went = -1;
  if (v.do === "go") {
    const n = m.next[s.you][v.dir];
    if (n < 0 || !free(m, s, n, open) || s.foes.includes(n)) return null;
    s.you = n;
    s.face = v.dir;
    went = v.dir;
    if (m.cell[n] === "H") {
      s.end = "home";
      return s;
    }
  } else if (v.do === "put") {
    const n = m.next[s.you][v.dir],
      k = m.n.with[v.who];
    if (s.help[v.who] !== -1 || n < 0 || s.foes.includes(n) || s.help.includes(n) || m.cell[n] === "H") return null;
    if (k === "wim" ? m.cell[n] !== "~" : m.cell[n] === "~" || !ground(m, s, n, open)) return null;
    s.help[v.who] = n;
    s.face = v.dir;
  } else if (v.do === "take") {
    const h = s.help[v.who],
      d = m.next[s.you].indexOf(h);
    if (h < 0 || (d < 0 && h !== s.you) || (h === s.you && m.cell[h] === "~")) return null;
    /* somebody stands on Wim */
    if (s.foes.includes(h)) return null;
    s.help[v.who] = -1;
    if (d >= 0) s.face = d;
  }
  night(m, s, went);
  return s;
};
export const moves = (m: Map, s: State): Move[] => {
  const l: Move[] = [0, 1, 2, 3].map((dir) => ({ do: "go", dir }) as Move);
  l.push({ do: "wait" });
  s.help.forEach((h, who) => {
    if (h === -1) for (let dir = 0; dir < 4; dir++) l.push({ do: "put", who, dir });
    else if (h >= 0) l.push({ do: "take", who });
  });
  return l;
};
export const allHome = (s: State) => s.end === "home" && s.help.every((h) => h === -1);
/** A number for every state. */
export const keyOf = (m: Map, s: State) => {
  const b = m.cell.length + 3;
  let k = s.you;
  for (const h of s.help) k = k * b + h + 2;
  for (const f of s.foes) k = k * b + f;
  for (let i = 0; i < s.mind.length; i++) if (m.n.strange[i].kind === "shade") k = k * b + s.mind[i] + 1;
  /* every footstep is beside the one before, or the same */
  s.trail.forEach((c, i) => (k = k * 5 + m.next[i ? s.trail[i - 1] : s.you].indexOf(c) + 1));
  return (k * 4 + s.face) * 2 + s.odd;
};
/** Which numbers were there already. Much quicker than a Set. */
const makeSeen = () => {
  let size = 4096,
    t = new Float64Array(size).fill(-1),
    n = 0;
  const put = (k: number) => {
    let i = (k % 2147483629) % size;
    while (t[i] >= 0) {
      if (t[i] === k) return false;
      i = i + 1 === size ? 0 : i + 1;
    }
    t[i] = k;
    n++;
    return true;
  };
  return (k: number) => {
    if (n * 2 > size) {
      const old = t;
      size *= 4;
      t = new Float64Array(size).fill(-1);
      n = 0;
      for (const q of old) if (q >= 0) put(q);
    }
    return put(k);
  };
};
export interface Answer {
  /** The shortest way with everybody, and the shortest at all. */
  all: Move[] | null;
  any: Move[] | null;
  states: number;
  /** Creatures that are left on the shortest way. */
  left: number;
}
/** Tries everything, the short ways first. Stops now and then, so that a page can go on in between. */
function* search(m: Map, most: number, from: State): Generator<void, Answer> {
  const needFace = m.n.strange.some((q) => q.kind === "still"),
    needOdd = m.n.strange.some((q) => q.kind === "hollow"),
    norm = (s: State) => {
      if (!needFace) s.face = 0;
      if (!needOdd) s.odd = 0;
      return s;
    };
  const list: { s: State; back: number; v: Move | null }[] = [{ s: norm({ ...from }), back: -1, v: null }],
    fresh = makeSeen();
  fresh(keyOf(m, list[0].s));
  const way = (i: number) => {
    const l: Move[] = [];
    for (let k = i; list[k].v; k = list[k].back) l.unshift(list[k].v!);
    return l;
  };
  let any: Move[] | null = null,
    left = 0;
  for (let i = 0; i < list.length && list.length < most; i++) {
    const { s } = list[i];
    if (i % 100 === 99) yield;
    if (s.end === "home") {
      if (!any) {
        any = way(i);
        left = s.help.filter((h) => h !== -1).length;
      }
      if (allHome(s)) return { all: way(i), any, states: list.length, left };
      continue;
    }
    for (const v of moves(m, s)) {
      const n = after(m, s, v);
      if (!n || n.end === "caught") continue;
      norm(n);
      if (!fresh(keyOf(m, n))) continue;
      list.push({ s: n, back: i, v });
    }
  }
  return { all: null, any, states: list.length, left };
}
export const solve = (m: Map, most = 400000, from = begin(m)): Answer => {
  const it = search(m, most, from);
  for (;;) {
    const a = it.next();
    if (a.done) return a.value;
  }
};
/** So many steps ago there was still a way home for everybody, or null if there never was one. `past`: all states before the one now.
 *  From a state with a way every one before it has a way, too: so it looks in the middle, and in the middle of what is left. */
export function* lastWay(m: Map, past: State[], most = 300000): Generator<void, number | null> {
  let good = -1,
    bad = past.length;
  for (let at = bad - 1; bad - good > 1; at = (good + bad) >> 1) {
    const a = yield* search(m, most, past[at]);
    if (a.all) good = at;
    else bad = at;
  }
  return good < 0 ? null : past.length - good;
}
