// Save the king, the cellars under the board: the picture and the pace. The rules are in dig.ts.
import {
  digIn,
  digMove,
  digMoves,
  isBarrel,
  loose,
  roomOf,
  taken,
  wayOut,
  type Dig,
  type End,
  type Pit,
  type Stuff,
} from "./dig";
import { H, N, W, type Colour, type Move } from "./rules";
import {
  C,
  TALL,
  at,
  clamp,
  figure,
  flames,
  iceKey,
  king,
  oval,
  padlock,
  paint,
  pen,
  piece,
  poly,
  rr,
  spikes,
  spot,
  wall,
  type Mood,
} from "./art";

interface P {
  x: number;
  y: number;
}
export interface Hooks {
  play: (sound: string) => void;
  burst: (x: number, y: number, n: number, c: string[], v: number, grav?: number, r?: number, life?: number) => void;
  say: (s: string, p: P, c: string) => void;
  shake: (k: number) => void;
  /** People who asked for less movement. */ still: boolean;
}
const LETTER: Record<string, Colour> = { b: "blue", y: "yellow", r: "red", g: "green", p: "purple" },
  STUFF: Record<Stuff, { body: string; light: string; deep: string }> = {
    water: { body: "#2f9dff", light: "#bfe9ff", deep: "#1d6fd0" },
    lava: { body: "#ff6a1c", light: "#ffe27a", deep: "#c9280f" },
  };
const SWAP = 0.15,
  POP = 0.2,
  /** Seconds it takes to run through one place. */ RUN = 0.055,
  FALL = 0.16;

export const below = ({ play, burst, say, shake, still }: Hooks) => {
  let l: Dig,
    s: Pit,
    phase: "idle" | "swap" | "back" | "pop" | "run" | "end" = "idle",
    at0 = 0,
    move: Move = { a: 0, b: 0 },
    gone = new Set<number>(),
    waiting: Move | null = null,
    /** How full each place is, with what, when it starts, and from which side. */
    amount: number[] = [],
    stuff: (Stuff | null)[] = [],
    due: number[] = [],
    side: number[] = [],
    /** The same for the rooms. */
    level: number[] = [],
    fill: (Stuff | null)[] = [],
    /** What is on its way down into a room, and when it gets there. Whatever comes last is what one sees in the room. */
    pours: { n: number; q: Stuff; at: number }[] = [],
    /** Whether that has come which frees the key. */
    right: boolean[] = [],
    /** For each column under the board: since when something runs out there, and what. */
    outDue: number[] = [],
    outOf: (Stuff | null)[] = [],
    freed: number[] = [],
    keyT: number[] = [],
    down = 0,
    hatch: number[] = [],
    clock = 0,
    runEnds = 0,
    endT = 0;
  let bd = { x: 0, y: 0, c: 48 },
    top = 20,
    room = { y: 0, h: 180 };

  const begin = (d: Dig) => {
    l = d;
    s = digIn(d);
    phase = "idle";
    at0 = clock = down = endT = 0;
    gone = new Set();
    waiting = null;
    stuff = [...s.wet];
    amount = s.wet.map((w) => (w ? 1 : 0));
    due = Array(N).fill(0);
    side = Array(N).fill(0);
    level = d.rooms.map(() => 0);
    fill = d.rooms.map(() => null);
    pours = [];
    right = d.rooms.map(() => false);
    outDue = Array(W).fill(Infinity);
    outOf = Array(W).fill(null);
    freed = [];
    keyT = d.rooms.map(() => 0);
    hatch = d.tanks.map((t) => (t.opens ? 1 : 0));
  };
  /** The board in the middle, the tank on it, the rooms under it. */
  const place = (w: number, from: number, h: number) => {
    const c = Math.floor(Math.min((w - 12) / W, (h * 0.53) / H, 84));
    top = Math.round(c * 0.62);
    const rooms = Math.min(h - c * H - top - 10, c * 5),
      y = from + Math.max(0, (h - c * H - top - 10 - rooms) / 2);
    bd = { x: (w - c * W) / 2, y: y + top + 2, c };
    room = { y: bd.y + c * H + 5, h: rooms };
    return bd;
  };
  const left = (n: number) => l.rooms.slice(0, n).reduce((a, r) => a + r.w, 0),
    kk = () => {
      const w = Math.min(...l.rooms.filter((r) => r.what === "king").map((r) => r.w)) * bd.c;
      return Math.min((room.h * 0.5) / TALL, w / 92);
    },
    ground = () => room.y + room.h - Math.max(9, room.h * 0.06),
    cell = (i: number): P => ({ x: bd.x + (i % W) * bd.c, y: bd.y + ((i / W) | 0) * bd.c });

  /* ---------- what stands still ---------- */
  const back = (c: CanvasRenderingContext2D) => {
    const { x, y } = bd,
      b = bd.c,
      base = c.getTransform();
    rr(x - 5, y - top - 5, b * W + 10, top + b * H + room.h + 16, 14, c);
    c.fillStyle = "#2a1845";
    c.fill();
    c.fillStyle = "#170b2b";
    c.fillRect(x, y, b * W, b * H);
    l.rooms.forEach((r, n) => {
      const rx = x + left(n) * b,
        rw = r.w * b;
      c.save();
      c.beginPath();
      c.rect(rx, room.y, rw, room.h);
      c.clip();
      wall(
        c,
        rx,
        room.y,
        rw,
        room.h,
        r.what === "king"
          ? ["#6f5a9e", "#57447f", "#8470b3"]
          : r.what === "ice"
            ? ["#4f6f9e", "#3d5580", "#6d8fc0"]
            : r.what === "fire"
              ? ["#7a4a58", "#5c3546", "#96606a"]
              : ["#40335c", "#322748", "#4d3f6c"],
        0.8,
      );
      const g = c.createRadialGradient(rx + rw / 2, ground() - 30, 10, rx + rw / 2, ground() - 30, rw);
      g.addColorStop(
        0,
        r.what === "king"
          ? "rgba(255,222,150,.45)"
          : r.what === "ice"
            ? "rgba(190,235,255,.4)"
            : r.what === "fire"
              ? "rgba(255,150,60,.42)"
              : "rgba(0,0,0,0)",
      );
      g.addColorStop(1, "rgba(35,18,59,.5)");
      c.fillStyle = g;
      c.fillRect(rx, room.y, rw, room.h);
      c.fillStyle = r.what === "empty" ? "#5d4a78" : "#b98f56";
      c.fillRect(rx, ground(), rw, room.h);
      c.fillStyle = C.ink;
      c.fillRect(rx, ground() - 1.5, rw, 2.5);
      c.restore();
    });
    c.setTransform(base);
  };

  /* ---------- what one does ---------- */
  const swap = (a: number, b: number) => {
    if (s.over) return "";
    if (phase !== "idle") {
      waiting = { a, b };
      return "";
    }
    if (!loose(s, a, b)) return s.cells[a] === "#" || s.cells[b] === "#" ? "rock" : "hole";
    move = { a, b };
    phase = "swap";
    at0 = 0;
    play("swap");
    return "";
  };
  const tap = (i: number) => {
    if (s.over || !isBarrel(s.cells[i])) return false;
    if (phase !== "idle") {
      waiting = { a: i, b: i };
      return true;
    }
    move = { a: i, b: i };
    pop();
    return true;
  };
  const middle = (i: number): P => ({ x: cell(i).x + bd.c / 2, y: cell(i).y + bd.c / 2 });
  const pop = () => {
    const t = taken(s, move);
    gone = t.gone;
    phase = "pop";
    at0 = 0;
    const loud = [...gone].some((i) => isBarrel(t.cells[i]));
    if (loud) {
      play("burst");
      shake(0.7);
    } else play("nudge");
    for (const i of gone) {
      const p = middle(i);
      burst(p.x, p.y, 5, ["#8d879c", "#5c566c", "#fff6df"], 130, 420, 3, 0.45);
    }
  };
  /** When each place gets wet: as many steps after the start as it is away from the tank. */
  const plan = (was: Pit) => {
    const far = Array(N).fill(Infinity),
      queue: number[] = [];
    let last = 0;
    for (const t of l.tanks)
      for (let x = t.from; x <= t.to; x++)
        if (s.wet[x] === t.stuff && s.made >= (t.opens ?? 0)) {
          far[x] = 0;
          side[x] = 0;
          queue.push(x);
        }
    for (const i of queue)
      for (const [j, from] of [
        [i + W, 0],
        [i % W < W - 1 ? i + 1 : N, 1],
        [i % W ? i - 1 : N, 2],
        [i - W, 3],
      ]) {
        if (j < 0 || j >= N || s.wet[j] !== s.wet[i] || far[j] < Infinity) continue;
        far[j] = far[i] + 1;
        side[j] = from;
        queue.push(j);
      }
    /* what was wet already doesn't start again */
    const new0 = Math.min(...s.wet.map((w, i) => (w && was.wet[i] !== w ? far[i] : Infinity)));
    for (let i = 0; i < N; i++) {
      if (!s.wet[i]) continue;
      if (was.wet[i] === s.wet[i]) due[i] = clock;
      else {
        due[i] = clock + (far[i] - new0) * RUN;
        amount[i] = 0;
        last = Math.max(last, far[i] - new0 + 1);
      }
      stuff[i] = s.wet[i];
    }
    s.out.forEach(({ col, stuff: q }) => {
      const n = roomOf(l, col),
        already = was.out.some((o) => o.col === col && o.stuff === q),
        when = already ? clock : due[(H - 1) * W + col] + RUN;
      outDue[col] = already ? 0 : when;
      outOf[col] = q;
      if (!already) pours.push({ n, q, at: when + FALL });
      if (!already) last = Math.max(last, (when - clock) / RUN + (s.over ? 14 : 6));
    });
    for (let col = 0; col < W; col++) if (!s.out.some((o) => o.col === col)) outDue[col] = Infinity;
    runEnds = clock + last * RUN;
    if (last) {
      const hot = s.wet.some((w, i) => w === "lava" && was.wet[i] !== w);
      play(hot ? "flare" : "blue");
    }
    s.cells.forEach((c, i) => {
      if (c !== "#" || was.cells[i] === "#") return;
      const p = middle(i);
      burst(p.x, p.y, 16, ["#fff", "#dfe8ff", "#b9b4c6"], 110, -160, 5, 0.9);
      play("sizzle");
    });
  };
  const moved = () => {
    const was = { ...s, cells: [...s.cells], wet: [...s.wet], out: [...s.out] };
    digMove(l, s, move);
    gone = new Set();
    plan(was);
    l.tanks.forEach((t) => {
      if (t.opens === s.made) {
        play("crack");
        shake(0.8);
        for (let x = t.from; x <= t.to; x++)
          burst(bd.x + (x + 0.5) * bd.c, bd.y, 5, [C.wood, C.woodD], 160, 420, 4, 0.7);
      }
    });
    phase = "run";
    at0 = 0;
  };
  const advance = (dt: number) => {
    clock += dt;
    at0 += dt;
    if (phase === "swap" && at0 >= SWAP) {
      if (digMoves(s).some((m) => (m.a === move.a && m.b === move.b) || (m.a === move.b && m.b === move.a))) {
        play("made");
        pop();
      } else {
        play("no");
        phase = "back";
        at0 = 0;
      }
    } else if (phase === "back" && at0 >= SWAP) phase = "idle";
    else if (phase === "pop" && at0 >= POP) moved();
    else if (phase === "run" && clock >= runEnds) {
      phase = s.over ? "end" : "idle";
      at0 = 0;
      if (s.over && s.over !== "won") play("lose");
    }
    if (phase === "idle" && waiting) {
      const { a, b } = waiting;
      waiting = null;
      if (a === b) tap(a);
      else if (loose(s, a, b)) swap(a, b);
    }
    if (phase === "end") endT += dt;
    /* what runs, and what runs dry */
    for (let i = 0; i < N; i++) {
      if (s.wet[i] && phase !== "pop") {
        if (clock >= due[i]) amount[i] = Math.min(1, amount[i] + dt / (RUN * 1.3));
      } else if (!s.wet[i]) amount[i] = Math.max(0, amount[i] - dt * 6);
    }
    for (const { n, q } of pours.filter((p) => clock >= p.at).sort((a, b) => a.at - b.at)) {
      const { what, w } = l.rooms[n];
      if (what === "fire" ? q === "water" : what === "ice" && q === "lava") right[n] = true;
      if (fill[n] === q) continue;
      /* lava on water or water on lava: what was there goes up in steam, and the room fills once more */
      if (fill[n]) {
        burst(bd.x + (left(n) + w / 2) * bd.c, ground() - 16, 22, ["#fff", "#dfe8ff", "#b9b4c6"], 120, -160, 6, 0.9);
        play("sizzle");
        level[n] = 0;
      }
      fill[n] = q;
    }
    pours = pours.filter((p) => clock < p.at);
    l.rooms.forEach((r, n) => {
      if (!fill[n]) return;
      if (!level[n]) {
        const x = bd.x + (left(n) + r.w / 2) * bd.c;
        burst(x, ground() - 10, 18, [STUFF[fill[n]!].body, STUFF[fill[n]!].light], 170, 420, 4, 0.7);
        if (r.what === "fire" && fill[n] === "water") play("sizzle");
        else if (r.what !== "empty") play(fill[n] === "lava" ? "flare" : "blue");
      }
      const to = r.what !== "king" ? 0.4 : fill[n] === "lava" ? 0.36 : 1;
      level[n] = Math.min(to, level[n] + dt * (r.what === "king" ? 1.5 : 0.8));
      if (level[n] > 0.25 && right[n] && s.free.includes(n) && !freed.includes(n)) {
        freed.push(n);
        play("saved");
      }
    });
    for (const n of freed) {
      const was = keyT[n];
      keyT[n] = Math.min(1, was + dt * 1.6);
      if (was < 1 && keyT[n] === 1) {
        play("goal");
        const d = door();
        burst(d.x, d.y, 14, [C.gold, "#fff"], 150, 300, 3, 0.6);
        if (s.over === "won" && freed.length === s.free.length) play("win");
      }
    }
    /* one step down for each move, once it has all run */
    const to = s.over === "late" || phase === "idle" || phase === "end" ? s.made : s.made - 1;
    if (down < to && phase !== "swap" && s.over !== "won") {
      if (down === Math.floor(down)) {
        play("thud");
        shake(0.35);
      }
      down = Math.min(to, down + dt * 5);
      if (Math.abs(down - Math.round(down)) < 1e-6) down = Math.round(down);
    }
    l.tanks.forEach((t, k) => {
      if (t.opens && s.made >= t.opens) hatch[k] = Math.max(0, hatch[k] - dt * 5);
    });
  };

  /* ---------- drawing ---------- */
  const door = (): P => {
    const n = l.rooms.findIndex((r) => r.what === "king"),
      k = kk();
    return { x: bd.x + (left(n) + l.rooms[n].w) * bd.c - 21 * k, y: ground() - 26 * k };
  };
  /** Something that runs, in a place or in the tank: the body, light streaks that move with it, and a bright edge on top. */
  const liquid = (x: number, y: number, w: number, h: number, q: Stuff, falling: boolean, edge: boolean) => {
    const g = pen.g,
      c = STUFF[q],
      t = pen.time;
    g.fillStyle = c.body;
    g.fillRect(x, y, w, h);
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    const n = Math.max(1, Math.round(w / 16));
    for (let i = 0; i < n; i++) {
      const v = spot(Math.round(x) + i * 7, 3),
        px = x + ((i + 0.5) / n) * w + Math.sin(t * 2 + i) * 1.5,
        py = falling ? y + (((t * (q === "lava" ? 0.7 : 1.6) + v) % 1) * 1.5 - 0.25) * bd.c : y + h * (0.35 + v * 0.45);
      g.globalAlpha = q === "lava" ? 0.75 : 0.5;
      if (falling) {
        rr(px - 1.6, py - 7, 3.2, 14, 1.6);
        g.fillStyle = c.light;
        g.fill();
      } else oval(px, py, q === "lava" ? 5 : 3.2, q === "lava" ? 3 : 1.6, i % 2 ? c.deep : c.light, false);
    }
    g.globalAlpha = 1;
    if (edge) {
      g.strokeStyle = c.light;
      g.lineWidth = 3;
      g.beginPath();
      for (let u = 0; u <= w; u += 6) g.lineTo(x + u, y + 2 + Math.sin(t * 4 + (x + u) * 0.12) * 1.4);
      g.stroke();
    }
    g.restore();
  };
  const tanks = () => {
    const g = pen.g,
      b = bd.c;
    l.tanks.forEach((t, k) => {
      const x = bd.x + t.from * b,
        w = (t.to - t.from + 1) * b,
        y = bd.y - top;
      g.save();
      rr(x + 1, y, w - 2, top + 1, 7);
      g.clip();
      g.fillStyle = "#3a2a55";
      g.fillRect(x, y, w, top + 1);
      liquid(x, y + top * 0.22, w, top, t.stuff, false, true);
      g.restore();
      rr(x + 1, y, w - 2, top + 8, 7);
      g.strokeStyle = C.ink;
      g.lineWidth = 3;
      g.stroke();
      if (!t.opens || !hatch[k]) return;
      /* boards hold it back for now, and a sign says for how many moves */
      g.save();
      g.globalAlpha = hatch[k];
      rr(x + 1, bd.y - 6, w - 2, 10, 3);
      paint(C.wood, 2.4);
      for (const q of [0.06, 0.94]) oval(x + w * q, bd.y - 1, 2, 2, C.ink, false);
      const n = t.opens - s.made,
        near = n === 1 && !still ? 1 + Math.sin(pen.time * 9) * 0.08 : 1;
      at(x + w / 2, bd.y - top * 0.46, (b / 46) * near, () => {
        oval(0, 0, 12, 12, n === 1 ? "#ff4a3d" : "#533a7c");
        figure(`${n}`, 0, 5.5, 16, "#fff");
      });
      g.restore();
    });
  };
  const board = (picked: number, ring: Move | null) => {
    const g = pen.g,
      b = bd.c,
      u = b / 46,
      k = clamp(at0 / (phase === "pop" ? POP : SWAP), 0, 1),
      e = k * k * (3 - 2 * k);
    g.save();
    g.beginPath();
    g.rect(bd.x, bd.y, b * W, b * H + 6);
    g.clip();
    for (let i = 0; i < N; i++) {
      const { x, y } = cell(i),
        a = amount[i],
        q = stuff[i];
      if (a > 0 && q) {
        const h = side[i] === 0 || side[i] === 3 ? a : 1,
          w = side[i] === 1 || side[i] === 2 ? a : 1,
          above = i < W || (amount[i - W] > 0.5 && s.cells[i - W] === ".");
        liquid(
          x + (side[i] === 2 ? (1 - w) * b : 0) - 0.5,
          y + (side[i] === 3 ? (1 - h) * b : 0) - 0.5,
          w * b + 1,
          h * b + 1,
          q,
          side[i] === 0,
          !above,
        );
      }
    }
    for (let i = 0; i < N; i++) {
      const c = s.cells[i];
      if (c === ".") continue;
      const p = cell(i);
      if (!gone.has(i) || phase !== "pop") {
        g.fillStyle = ((i % W) + ((i / W) | 0)) % 2 ? "#4a3270" : "#533a7c";
        rr(p.x + 0.5, p.y + 0.5, b - 1, b - 1, 6);
        g.fill();
      }
    }
    for (let i = 0; i < N; i++) {
      const c = s.cells[i];
      if (c === ".") continue;
      let { x, y } = middle(i),
        z = 1,
        j = i;
      if ((phase === "swap" || phase === "back" || phase === "pop") && (i === move.a || i === move.b)) {
        j = i === move.a ? move.b : move.a;
        const o = middle(j),
          v = phase === "swap" ? e : phase === "back" ? 1 - e : 1;
        x += (o.x - x) * v;
        y += (o.y - y) * v;
      }
      if (phase === "pop" && gone.has(j)) z = k < 0.3 ? 1 + k * 0.6 : Math.max(0, 1.18 * (1 - (k - 0.3) / 0.7));
      if (i === picked) {
        const q = cell(i);
        rr(q.x + 2, q.y + 2, b - 4, b - 4, 9);
        g.fillStyle = "rgba(255,255,255,.28)";
        g.fill();
        g.strokeStyle = "#fff";
        g.lineWidth = 3;
        g.stroke();
      }
      if (z < 0.03) continue;
      if (c === "#") piece(x, y, u * 1.08, null, "stone");
      else piece(x, y, u * 0.94 * z, LETTER[c.toLowerCase()], isBarrel(c) ? "barrel" : "plain");
    }
    /* the way it took to him */
    if (s.path.length && phase === "end") {
      const show = Math.min(1, endT / 0.8) * (s.path.length + 1);
      for (const [w, c] of [
        [9, C.ink],
        [4.5, "#fff"],
      ] as [number, string][]) {
        g.strokeStyle = c;
        g.lineWidth = w;
        g.lineJoin = "round";
        g.beginPath();
        s.path.slice(0, Math.ceil(show)).forEach((i, n) => {
          const p = middle(i);
          if (!n) g.moveTo(p.x, bd.y);
          g.lineTo(p.x, p.y);
        });
        if (show >= s.path.length) g.lineTo(middle(s.path[s.path.length - 1]).x, bd.y + b * H + 6);
        g.stroke();
      }
    }
    g.restore();
    if (ring && phase === "idle")
      for (const i of new Set([ring.a, ring.b])) {
        const z = 1 + Math.sin(pen.time * 8) * 1.5,
          p = cell(i);
        g.strokeStyle = "#fff";
        g.lineWidth = 4;
        rr(p.x + 2 - z, p.y + 2 - z, b - 4 + z * 2, b - 4 + z * 2, 10);
        g.stroke();
      }
  };
  const rooms = () => {
    const g = pen.g,
      b = bd.c,
      k = kk(),
      floor = ground(),
      d = door(),
      keys = l.rooms.map((r, n) => (r.what === "fire" || r.what === "ice" ? n : -1)).filter((n) => n >= 0),
      all = keys.every((n) => keyT[n] === 1),
      open = s.over === "won" && all ? 1 : 0;
    l.rooms.forEach((r, n) => {
      const x = bd.x + left(n) * b,
        w = r.w * b,
        mid = x + w / 2,
        deep = level[n] * (r.what === "king" ? TALL * k * 1.12 : room.h),
        q = fill[n];
      g.save();
      g.beginPath();
      g.rect(x, room.y, w, room.h);
      g.clip();
      /* it pours in */
      for (let col = left(n); col < left(n) + r.w; col++)
        if (clock >= outDue[col]) {
          const part = clamp((clock - outDue[col]) / FALL, 0, 1);
          liquid(
            bd.x + col * b + b * 0.2,
            room.y - 2,
            b * 0.6,
            (floor - room.y - deep) * part + 4,
            outOf[col]!,
            true,
            false,
          );
        }
      if (r.what === "fire") {
        const burns = fill[n] === "water" ? clamp(1 - level[n] * 3.4, 0, 1) : 1;
        hung(mid, n, "fire");
        if (burns > 0) {
          const f = [];
          for (let i = 0; i < r.w * 3; i++)
            f.push({
              x: x + ((i + 0.5) / (r.w * 3)) * w,
              y: floor + 2,
              h: (30 + spot(i, n) * 22) * burns * (room.h / 190) * (q === "lava" ? 1.3 : 1),
              seed: i,
            });
          flames(f);
        }
      } else if (r.what === "ice") hung(mid, n, "ice");
      else if (r.what === "empty") {
        for (let i = 0; i < 4; i++) {
          g.fillStyle = C.ink;
          rr(mid - 15 + i * 8, floor + 2, 4.5, 6, 2);
          g.fill();
        }
      } else him(x, w, k, d, open, keys);
      if (deep > 0 && q) {
        g.globalAlpha = q === "water" ? 0.72 : 0.94;
        liquid(x, floor + 1 - deep, w, deep + 20, q, false, true);
        g.globalAlpha = 1;
      }
      g.restore();
    });
    /* the walls between them */
    for (let n = 1; n < l.rooms.length; n++) {
      const x = bd.x + left(n) * b;
      rr(x - 4, room.y - 3, 8, room.h + 5, 2);
      paint("#8d7bb0", 2.4);
    }
    /* a key that is free flies to its lock */
    for (const n of freed) {
      if (keyT[n] >= 1) continue;
      const t = keyT[n],
        e = t * t * (3 - 2 * t),
        a = { x: bd.x + (left(n) + l.rooms[n].w / 2) * b, y: floor - room.h * 0.4 };
      piece(a.x + (d.x - a.x) * e, a.y + (d.y - a.y) * e - Math.sin(t * Math.PI) * 30, k * 0.75, "yellow");
    }
  };
  /** The key of a room: on a chain over the fire, or in its block of ice. */
  const hung = (x: number, n: number, how: "fire" | "ice") => {
    if (freed.includes(n)) return;
    const g = pen.g,
      u = Math.min(1.5, (room.h / 190) * 1.25);
    if (how === "ice") {
      iceKey(x, ground(), u * 1.25, fill[n] === "lava" ? clamp(level[n] * 3, 0, 1) : 0);
      return;
    }
    const y = ground() - room.h * 0.45 + Math.sin(pen.time * 1.7) * 2;
    g.strokeStyle = C.ink;
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(x, room.y);
    g.lineTo(x, y - 16 * u);
    g.stroke();
    oval(x, y, 21 * u, 21 * u, "rgba(255,240,180,.35)", false);
    piece(x, y, u * 0.85, "yellow");
  };
  const him = (x: number, w: number, k: number, d: P, open: number, keys: number[]) => {
    const g = pen.g,
      floor = ground(),
      dw = 30 * k,
      dh = 58 * k,
      crown = floor - TALL * k - 3,
      size = Math.max(9, 13 * k),
      high = room.y + 4,
      /* on the last move the spikes stand on his crown, and then they come down on him */
      tip = high + size * 1.15,
      flat = s.over === "late" && phase === "end" ? clamp(endT * 4, 0, 1) : 0,
      y = high + (crown - tip) * clamp(down / l.moves, 0, 1) + flat * TALL * k * 0.55;
    rr(d.x - dw / 2 - 3, floor - dh - 3, dw + 6, dh + 4, 8);
    paint("#c7a469", 2.2);
    rr(d.x - dw / 2, floor - dh, dw, dh + 1, 6);
    paint(open ? "#fff3b8" : "#9a5f2e", 2.2);
    if (!open) {
      g.fillStyle = "#6a6480";
      for (const q of [0.16, 0.78]) g.fillRect(d.x - dw / 2 + 2, floor - dh + dh * q, dw - 4, 4 * k);
      const shut = keys.filter((n) => keyT[n] < 1).length;
      keys.forEach((n, i) => {
        if (i < shut) padlock(d.x, d.y + (i - (shut - 1) / 2) * 23 * k + 4 * k, k * 1.05);
      });
    }
    const wet = level[l.rooms.findIndex((r) => r.what === "king")],
      lost = s.over && s.over !== "won" && phase === "end",
      mood: Mood = open ? "happy" : lost ? "ko" : wet > 0 || l.moves - s.made <= 2 ? "scared" : "",
      walk = open ? clamp((endT - 0.35) * 1.3, 0, 1) : 0,
      kx = x + (w - dw) * 0.42,
      px = kx + (d.x - kx) * walk;
    if (walk < 1 || !open)
      at(px, floor, 1, () => {
        g.scale(1 + flat * 0.4, 1 - flat * 0.62);
        king(0, 0, k * (1 - walk * 0.12), {
          mood,
          face: 1,
          walk: walk > 0,
          soot: !!lost && s.over === "lava",
          look: wet > 0 ? 0 : keys.length && keys[0] < l.rooms.findIndex((r) => r.what === "king") ? -1 : 1,
        });
      });
    /* the ceiling, one step lower with each move */
    g.fillStyle = "#4b4560";
    g.fillRect(x, room.y - 2, w, y - room.y + 2);
    g.fillStyle = "#6d6685";
    g.fillRect(x, y - 5, w, 5);
    spikes(y, x + 2, x + w - 2, (w - 4) / Math.max(4, Math.round(w / size)));
  };

  return {
    begin,
    place,
    back,
    swap,
    tap,
    advance,
    draw: (picked: number, ring: Move | null) => {
      tanks();
      rooms();
      board(picked, ring);
    },
    /** A move that leads out: the known way as long as one is on it, or what a short search finds. */
    hint: (): Move | null => {
      const known = l.way.slice(0, s.made + 1).map(([a, b]) => ({ a, b })),
        p = digIn(l);
      for (const m of known.slice(0, s.made)) digMove(l, p, m);
      if (p.cells.join("") === s.cells.join("") && known[s.made]) return known[s.made];
      return wayOut(l, s)?.[0] ?? null;
    },
    get pit() {
      return s;
    },
    get level() {
      return l;
    },
    get idle() {
      return phase === "idle";
    },
    /** What one sees under the board: in each room, and out of each column. */
    get seen() {
      return {
        rooms: l.rooms.map(({ what }, n) => ({ what, fill: fill[n], level: level[n], freed: freed.includes(n) })),
        out: outOf.map((q, col) => (clock >= outDue[col] ? q : null)),
      };
    },
    /** How it ended, once everything has been seen. */
    get ended(): End | null {
      return phase === "end" && endT > (s.over === "won" ? 1.6 : 1.9) ? s.over : null;
    },
    /** Somebody has won, even if it isn't all drawn yet. */
    get won() {
      return s.over === "won";
    },
    say,
    barrel: (i: number) => isBarrel(s.cells[i]),
  };
};
