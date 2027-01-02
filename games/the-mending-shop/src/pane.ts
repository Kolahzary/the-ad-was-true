// The work with windows: coloured panes over each other, until the light is right.
import { t } from "../../../shared/texts.ts";
import { ease, type Area, type Bench, type Hooks } from "./bench.ts";
import { C, box as rect, done, line, oval, words, type G } from "./brush.ts";
import { light, right, turned, under, type Pane, type Spot, type Window } from "./glass.ts";
import { LIGHT, signs } from "./tools.ts";

const TAU = Math.PI * 2;
/** The way around some squares, moved inwards by `inset`, for squares of size 1. */
const around = (cells: [number, number][], inset: number, round: number) => {
  const has = new Set(cells.map(([x, y]) => `${x},${y}`)),
    next = new Map<string, [number, number][]>(),
    put = (a: [number, number], b: [number, number]) => next.set(`${a}`, [...(next.get(`${a}`) ?? []), b]);
  for (const [x, y] of cells) {
    if (!has.has(`${x},${y - 1}`)) put([x, y], [x + 1, y]);
    if (!has.has(`${x + 1},${y}`)) put([x + 1, y], [x + 1, y + 1]);
    if (!has.has(`${x},${y + 1}`)) put([x + 1, y + 1], [x, y + 1]);
    if (!has.has(`${x - 1},${y}`)) put([x, y + 1], [x, y]);
  }
  const p = new Path2D();
  while (next.size) {
    const first = [...next.keys()][0],
      loop: [number, number][] = [];
    let at = first;
    do {
      const l = next.get(at)!,
        b = l.pop()!;
      if (!l.length) next.delete(at);
      loop.push(at.split(",").map(Number) as [number, number]);
      at = `${b}`;
    } while (at !== first && next.has(at));
    const n = loop.length,
      c = loop.filter((q, i) => (loop[(i + n - 1) % n][0] === q[0]) !== (q[0] === loop[(i + 1) % n][0])),
      m = c.length,
      l = c.map((q, i) => {
        const a = c[(i + m - 1) % m],
          b = c[(i + 1) % m],
          d1 = [Math.sign(q[0] - a[0]), Math.sign(q[1] - a[1])],
          d2 = [Math.sign(b[0] - q[0]), Math.sign(b[1] - q[1])];
        return [q[0] + (-d1[1] - d2[1]) * inset, q[1] + (d1[0] + d2[0]) * inset];
      });
    p.moveTo((l[m - 1][0] + l[0][0]) / 2, (l[m - 1][1] + l[0][1]) / 2);
    l.forEach((q, i) => {
      const b = l[(i + 1) % m];
      p.arcTo(q[0], q[1], (q[0] + b[0]) / 2, (q[1] + b[1]) / 2, round);
      p.lineTo((q[0] + b[0]) / 2, (q[1] + b[1]) / 2);
    });
    p.closePath();
  }
  return p;
};
const openOf = (q: Window) =>
  q.want.map((_, i): [number, number] => [i % q.w, Math.floor(i / q.w)]).filter((_, i) => !q.shut.includes(i));
/** The window with its light, from 0, 0; one square is one unit. */
export const window_ = (g: G, q: Window, spots: (Spot | null)[], small = false) => {
  const frame = around(openOf(q), -0.16, q.shut.length ? 0.5 : 0.16),
    l = light(q, spots);
  g.fillStyle = "#8a5a36";
  g.fill(frame);
  g.strokeStyle = C.ink;
  g.lineWidth = small ? 0.12 : 0.07;
  g.stroke(frame);
  for (const [x, y] of openOf(q)) {
    g.fillStyle = LIGHT[l[y * q.w + x]];
    g.fillRect(x, y, 1, 1);
  }
  g.strokeStyle = "rgba(31,22,48,.28)";
  g.lineWidth = small ? 0.05 : 0.025;
  for (const [x, y] of openOf(q)) g.strokeRect(x, y, 1, 1);
  if (!small) for (const [x, y] of openOf(q)) signs(g, l[y * q.w + x], x + 0.5, y + 0.5, 0.86);
  /* a stone with glass all around it */
  for (const c of q.shut) {
    const x = c % q.w,
      y = Math.floor(c / q.w);
    if (!x || !y || x === q.w - 1 || y === q.h - 1) continue;
    rect(g, x - 0.04, y - 0.04, 1.08, 1.08, 0.12);
    done(g, "#8a5a36", small ? 0.12 : 0.05);
    oval(g, x + 0.5, y + 0.5, 0.36);
    done(g, "#d9cbb8", small ? 0.1 : 0.05);
    oval(g, x + 0.5, y + 0.5, 0.14);
    done(g, C.gold, small ? 0.08 : 0.04);
  }
  spots.forEach((s, i) => {
    if (!s) return;
    const p = around(
      turned(q.panes[i].cells, s.turn).map(([x, y]) => [x + s.x, y + s.y]),
      0.035 + (i % 3) * 0.035,
      0.1,
    );
    g.strokeStyle = C.ink;
    g.lineWidth = small ? 0.08 : 0.05;
    g.stroke(p);
  });
};
export const makePane = (q: Window, on: Hooks): Bench & { spots: () => (Spot | null)[] } => {
  const n = q.panes.length,
    spots: (Spot | null)[] = q.panes.map(() => null),
    turn = q.panes.map(() => 0),
    /** Middle, size of a square, how far it is turned. */
    shown = q.panes.map(() => ({ x: 0, y: 0, k: 0, r: 0 })),
    slots = q.panes.map(() => ({ x: 0, y: 0, k: 20 }));
  let area: Area = { x: 0, y: 0, w: 1, h: 1 },
    K = 40,
    X = 0,
    Y = 0,
    tray: Area = area,
    /** The old picture: place and size of a square. */
    old = { x: 0, y: 0, k: 14 },
    held = -1,
    grab = { x: 0, y: 0, dx: 0, dy: 0, moved: false, up: 0, from: null as Spot | null },
    ghost: Spot | null = null,
    end = -1,
    told = false,
    first = true;
  const boxOf = (i: number, t = turn[i]) => {
    const l = turned(q.panes[i].cells, t);
    return [Math.max(...l.map((c) => c[0])) + 1, Math.max(...l.map((c) => c[1])) + 1];
  };
  const pack = () => {
    /* every pane has its own place in the tray, large enough for all its turns */
    const flat = tray.w < tray.h * 1.3,
      cols = flat ? Math.max(2, Math.round(Math.sqrt((n * tray.w) / tray.h))) : n < 5 ? n : Math.ceil(n / 2),
      rows = Math.ceil(n / cols),
      w = tray.w / cols,
      h = tray.h / rows;
    q.panes.forEach((p, i) => {
      const a = boxOf(i, 0),
        m = q.turns ? Math.max(...a) : 0,
        r = Math.floor(i / cols),
        inRow = r === rows - 1 ? n - r * cols : cols;
      slots[i] = {
        x: tray.x + tray.w / 2 + ((i % cols) - (inRow - 1) / 2) * w,
        y: tray.y + (r + 0.5) * h,
        k: Math.min((w - 8) / (m || a[0]), (h - 8) / (m || a[1]), K * 0.72),
      };
      void p;
    });
  };
  const place = (a: Area) => {
    area = a;
    const wide = a.w > a.h;
    if (wide) {
      /* the tray stands on the left, then the window, then the picture */
      const k = Math.min((a.h - 26) / q.h, (a.w * 0.42) / q.w, 84);
      K = k;
      old.k = Math.min(k * 0.42, 26);
      X = a.x + a.w - q.w * K - 18 - (q.w + 1) * old.k;
      Y = a.y + (a.h - q.h * K) / 2;
      old.x = a.x + a.w - (q.w + 0.5) * old.k;
      old.y = Y + 24;
      tray = { x: a.x + 2, y: a.y + 4, w: X - a.x - 18, h: a.h - 8 };
    } else {
      old.k = Math.min(24, (a.w * 0.25) / q.w);
      K = Math.min((a.w - 34 - (q.w + 0.8) * old.k) / q.w, (a.h * 0.6) / q.h, 78);
      const all = q.w * K + 18 + (q.w + 0.6) * old.k;
      X = a.x + (a.w - all) / 2 + (q.w + 0.6) * old.k + 14;
      Y = a.y + 14;
      old.x = a.x + (a.w - all) / 2 + 4;
      old.y = Y + 24;
      tray = { x: a.x + 4, y: Y + q.h * K + 20, w: a.w - 8, h: a.y + a.h - (Y + q.h * K) - 24 };
    }
    pack();
    if (first) {
      first = false;
      q.panes.forEach((_, i) => Object.assign(shown[i], goal(i)));
    }
  };
  const goal = (i: number) => {
    const s = spots[i],
      r = (turn[i] * TAU) / 4;
    if (!s) return { x: slots[i].x, y: slots[i].y, k: slots[i].k, r };
    const [w, h] = boxOf(i);
    return { x: X + (s.x + w / 2) * K, y: Y + (s.y + h / 2) * K, k: K, r };
  };
  const near = (i: number, x: number, y: number): Spot | null => {
    const [w, h] = boxOf(i),
      cx = (x - X) / K - w / 2,
      cy = (y - Y) / K - h / 2;
    let best: Spot | null = null,
      d = 0.95;
    for (let v = Math.floor(cy) - 1; v <= cy + 2; v++)
      for (let u = Math.floor(cx) - 1; u <= cx + 2; u++) {
        const e = Math.hypot(u - cx, v - cy),
          s = { x: u, y: v, turn: turn[i] };
        if (e < d && under(q, i, s)) {
          d = e;
          best = s;
        }
      }
    return best;
  };
  const check = () => {
    if (end >= 0) return;
    if (right(q, spots)) {
      end = 0;
      on.done();
      return;
    }
    const left = spots.filter((s) => !s).length;
    if (left > (q.spare ? 1 : 0)) return ((told = false), undefined);
    if (!told) {
      told = true;
      on.say(
        q.spare && left
          ? t("Almost. Hold it next to the old picture.")
          : t("All the glass is in, but the light isn't right yet."),
      );
    }
  };
  const at = (x: number, y: number) => {
    const u = Math.floor((x - X) / K),
      v = Math.floor((y - Y) / K);
    if (u >= 0 && v >= 0 && u < q.w && v < q.h) {
      /* the smallest one on top: it can always be reached */
      const c = v * q.w + u,
        l = spots.map((s, i) => (s && under(q, i, s)!.includes(c) ? i : -1)).filter((i) => i >= 0);
      return l.length ? l.sort((a, b) => q.panes[a].cells.length - q.panes[b].cells.length)[0] : -1;
    }
    let best = -1,
      d = 26;
    q.panes.forEach((p, i) => {
      if (spots[i]) return;
      const s = shown[i],
        [w, h] = boxOf(i);
      for (const [cx, cy] of turned(p.cells, turn[i])) {
        const a = s.x + (cx - w / 2) * s.k,
          b = s.y + (cy - h / 2) * s.k,
          e = Math.hypot(Math.max(a - x, 0, x - a - s.k), Math.max(b - y, 0, y - b - s.k));
        if (e < d) {
          d = e;
          best = i;
        }
      }
    });
    return best;
  };
  const tap = (i: number) => {
    if (!q.turns) return on.play("lay");
    const s = spots[i],
      [w, h] = boxOf(i);
    turn[i]++;
    on.play("turn");
    if (!s) return;
    const [a, b] = boxOf(i);
    /* around its middle, or a bit beside, or out */
    spots[i] = near(
      i,
      X + (s.x + w / 2) * K + (a % 2 !== w % 2 ? 1 : 0),
      Y + (s.y + h / 2) * K + (b % 2 !== h % 2 ? 1 : 0),
    );
    check();
  };
  const down = (x: number, y: number, finger: boolean) => {
    if (end >= 0) return false;
    const i = at(x, y);
    if (i < 0) return false;
    held = i;
    grab = {
      x,
      y,
      dx: shown[i].x - x,
      dy: shown[i].y - y,
      moved: false,
      up: finger && !spots[i] ? 38 : 0,
      from: spots[i],
    };
    return true;
  };
  const move = (x: number, y: number) => {
    if (held < 0) return;
    if (!grab.moved) {
      if (Math.hypot(x - grab.x, y - grab.y) < 9) return;
      grab.moved = true;
      const k = K / shown[held].k;
      grab.dx *= k;
      grab.dy *= k;
      spots[held] = null;
      on.play("lift");
    }
    grab.x = x;
    grab.y = y;
    ghost = near(held, x + grab.dx, y + grab.dy - grab.up);
  };
  const up = (lose: boolean) => {
    const i = held;
    if (i < 0) return;
    held = -1;
    if (!grab.moved) return lose ? undefined : tap(i);
    if (lose) spots[i] = grab.from;
    else {
      spots[i] = near(i, grab.x + grab.dx, grab.y + grab.dy - grab.up);
      on.play(spots[i] ? "clink" : "back");
    }
    ghost = null;
    check();
  };
  /** How often the one has to turn to look like the other, -1 if it never does. */
  const like = (a: Pane, b: Pane) => {
      const l = turned(b.cells, 0).join();
      return [0, 1, 2, 3].findIndex((t) => turned(a.cells, t).join() === l);
    },
    same = (a: Pane, b: Pane) => like(a, b) >= 0,
    swap = (i: number, j: number) => {
      const a = q.key[i]!,
        b = q.key[j]!,
        t = like(q.panes[i], q.panes[j]);
      q.key[i] = { ...b, turn: (b.turn + t) % 4 };
      q.key[j] = { ...a, turn: (a.turn + 4 - t) % 4 };
    };
  /** A pane that is not where it belongs, the wrong ones in the window first. */
  const wrong = () => {
    /* two equal panes may have changed places */
    q.panes.forEach((a, i) => {
      const s = spots[i],
        cells = s && under(q, i, s)!.join(),
        j = s
          ? q.panes.findIndex(
              (b, k) => k !== i && b.colour === a.colour && q.key[k] && under(q, k, q.key[k]!)!.join() === cells,
            )
          : -1;
      if (j >= 0 && same(a, q.panes[j])) swap(i, j);
    });
    const l = q.key.map((k, i) => ({ k, i })),
      off = ({ k, i }: { k: Spot | null; i: number }) => {
        const s = spots[i];
        if (!k || !s) return k !== s;
        return (
          under(q, i, k)!
            .sort((a, b) => a - b)
            .join() !==
          under(q, i, s)!
            .sort((a, b) => a - b)
            .join()
        );
      };
    return l
      .filter(off)
      .sort((a, b) => +!spots[a.i] - +!spots[b.i] || q.panes[b.i].cells.length - q.panes[a.i].cells.length)[0];
  };
  const hint = () => {
    if (end >= 0) return;
    held = -1;
    ghost = null;
    const w = wrong();
    if (!w) return;
    if (w.k) while ((turn[w.i] - w.k.turn) % 4) turn[w.i]++;
    spots[w.i] = w.k ? { ...w.k, turn: turn[w.i] } : null;
    on.play("hint");
    check();
  };
  const pane = (g: G, i: number, s: { x: number; y: number; k: number; r: number }, glow: number) => {
    /* drawn as it came, and turned as a whole */
    const p = q.panes[i],
      [w, h] = boxOf(i, 0);
    g.save();
    g.translate(s.x, s.y);
    g.rotate(s.r);
    g.scale(s.k, s.k);
    g.translate(-w / 2, -h / 2);
    const l = around(turned(p.cells, 0), 0.03, 0.12);
    g.fillStyle = LIGHT[p.colour];
    g.globalAlpha = glow;
    g.fill(l);
    g.globalAlpha = 1;
    g.strokeStyle = C.ink;
    g.lineWidth = 0.075;
    g.lineJoin = "round";
    g.stroke(l);
    for (const [x, y] of turned(p.cells, 0)) {
      g.save();
      g.translate(x + 0.5, y + 0.5);
      g.rotate(-s.r);
      signs(g, p.colour, 0, 0, 0.86);
      g.restore();
      line(g, [x + 0.16, y + 0.3, x + 0.3, y + 0.16], "rgba(255,255,255,.75)", 0.06);
    }
    g.restore();
  };
  const draw = (g: G, dt: number, time: number) => {
    const e = Math.min(1, dt * 15);
    if (end >= 0) end += dt;
    shown.forEach((s, i) => {
      const t = goal(i);
      if (i === held && grab.moved)
        Object.assign(t, { x: grab.x + grab.dx, y: grab.y + grab.dy - grab.up, k: K * 1.02 });
      const f = i === held ? Math.min(1, e * 2.4) : e;
      s.x += (t.x - s.x) * f;
      s.y += (t.y - s.y) * f;
      s.k += (t.k - s.k) * e;
      s.r += (t.r - s.r) * e;
    });
    const u = end < 0 ? 0 : ease(end / 1.1);
    /* the tray */
    g.save();
    g.globalAlpha = 1 - u;
    rect(g, tray.x, tray.y, tray.w, tray.h, 16);
    done(g, "rgba(60,34,20,.28)", 0);
    g.restore();
    /* the old picture */
    g.save();
    g.translate(old.x, old.y);
    g.rotate(-0.03);
    const o = old.k;
    rect(g, -o * 0.35, -20, (q.w + 0.7) * o, q.h * o + 27, 4);
    done(g, "#fff8e6", 2);
    words(g, t("It was"), (q.w * o) / 2, -4, 14, C.ink, 0);
    for (const [x, y] of openOf(q)) {
      const c = q.want[y * q.w + x];
      g.fillStyle = LIGHT[c];
      g.fillRect(x * o, y * o, o + 0.5, o + 0.5);
    }
    g.strokeStyle = "rgba(31,22,48,.35)";
    g.lineWidth = 1;
    for (const [x, y] of openOf(q)) g.strokeRect(x * o, y * o, o, o);
    for (const [x, y] of openOf(q)) signs(g, q.want[y * q.w + x], (x + 0.5) * o, (y + 0.5) * o, o * 1.05);
    g.restore();
    /* the light on the table */
    if (u) {
      const far = Math.min(area.y + area.h - (Y + q.h * K) - 6, q.h * K * 0.9);
      g.save();
      g.globalAlpha = 0.75 * u;
      g.transform(1, 0, -0.35, far > 60 ? far / (q.h * K) : 0.5, X, Y + q.h * K + 14);
      for (const [x, y] of openOf(q)) {
        g.fillStyle = LIGHT[q.want[y * q.w + x]];
        g.fillRect(x * K, y * K, K + 0.5, K + 0.5);
      }
      g.restore();
    }
    g.save();
    g.translate(X, Y);
    g.scale(K, K);
    /* only what has arrived is in the window */
    window_(
      g,
      q,
      spots.map((s, i) => (s && Math.hypot(shown[i].x - goal(i).x, shown[i].y - goal(i).y) < 3 ? s : null)),
    );
    if (ghost && held >= 0) {
      g.fillStyle = "rgba(255,255,255,.5)";
      for (const c of under(q, held, ghost) ?? []) g.fillRect(c % q.w, Math.floor(c / q.w), 1, 1);
    }
    if (u) {
      g.globalAlpha = 0.25 + Math.sin(time * 3) * 0.1;
      g.fillStyle = "#fff";
      const x = ((end * 0.8) % 1.8) * (q.w + 2) - 1.5;
      g.beginPath();
      g.rect(0, 0, q.w, q.h);
      g.clip();
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x + 0.7, 0);
      g.lineTo(x - 0.5, q.h);
      g.lineTo(x - 1.2, q.h);
      g.fill();
    }
    g.restore();
    shown.forEach((s, i) => {
      if (i === held) return;
      const t = goal(i),
        there = spots[i] && Math.hypot(s.x - t.x, s.y - t.y) < 3;
      if (!there) pane(g, i, s, 0.95);
    });
    if (held >= 0) pane(g, held, shown[held], grab.moved ? 0.72 : 0.95);
  };
  return {
    place,
    down,
    move,
    up,
    draw,
    hint,
    items: () => shown.map((s) => [s.x, s.y]),
    end: () => end,
    spots: () => spots,
    next: () => {
      const w = wrong();
      if (!w || end >= 0) return null;
      const { i, k } = w,
        /* a square that is in it, not only its middle */
        l = turned(q.panes[i].cells, turn[i]),
        [bw, bh] = boxOf(i),
        s = shown[i],
        c = l[0],
        from: [number, number] = [s.x + (c[0] + 0.5 - bw / 2) * s.k, s.y + (c[1] + 0.5 - bh / 2) * s.k];
      if (!k) return { taps: 0, from, to: [slots[i].x, slots[i].y] };
      const turns = (((k.turn - turn[i]) % 4) + 4) % 4,
        looks = turned(q.panes[i].cells, turn[i]).join() === turned(q.panes[i].cells, k.turn).join();
      if (turns && !looks) return { taps: 1, from, to: from };
      return { taps: 0, from, to: [X + (k.x + c[0] + 0.5) * K, Y + (k.y + c[1] + 0.5) * K] };
    },
  };
};
