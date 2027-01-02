// The work with broken dishes: pieces that click when a crack really fits.
import { ease, quarter, type Area, type Bench, type Hooks } from "./bench.ts";
import type { Box } from "./boxes.ts";
import { C, type G } from "./brush.ts";
import { dish, type Paint } from "./paint.ts";
import { edgeFar, random, within, type Shard, type Shape } from "./shards.ts";
import type { Dish } from "./things.ts";

const TAU = Math.PI * 2;
type Look = { shape: Shape; paint: Paint };
export const looksOf = (d: Dish): Look[] => [d, ...(d.too ? [d.too] : []), ...(d.spare ? [d.spare] : [])];
const path = (l: [number, number][], shut = true) => {
  const p = new Path2D();
  l.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
  if (shut) p.closePath();
  return p;
};
interface Pic {
  c: HTMLCanvasElement;
  /** The shadow. */
  s: HTMLCanvasElement;
  /** Where the middle of the piece is in the picture, in pixels. */
  x: number;
  y: number;
}
/** Every piece as a picture of its own, k pixels for one unit. */
const cut = (shards: Shard[], looks: Look[], k: number): Pic[] => {
  const whole = looks.map((l) => {
    const c = document.createElement("canvas"),
      n = Math.ceil(k * 2.5);
    c.width = c.height = n;
    const g = c.getContext("2d")!;
    g.setTransform(k, 0, 0, k, n / 2, n / 2);
    dish(g, l.shape, l.paint, false);
    return c;
  });
  return shards.map((q) => {
    const xs = q.line.map((p) => p[0]),
      ys = q.line.map((p) => p[1]),
      a = Math.min(...xs) - 0.08,
      b = Math.min(...ys) - 0.08,
      w = Math.ceil((Math.max(...xs) + 0.08 - a) * k),
      h = Math.ceil((Math.max(...ys) + 0.08 - b) * k),
      c = document.createElement("canvas"),
      s = document.createElement("canvas"),
      line = path(q.line);
    c.width = s.width = w;
    c.height = s.height = h;
    const g = c.getContext("2d")!,
      e = s.getContext("2d")!;
    for (const o of [g, e]) o.setTransform(k, 0, 0, k, -a * k, -b * k);
    g.save();
    g.clip(line);
    const n = whole[q.of].width / k;
    g.drawImage(whole[q.of], -n / 2, -n / 2, n, n);
    /* the clay inside, where it broke */
    g.lineJoin = g.lineCap = "round";
    g.strokeStyle = "#f3ddbd";
    g.lineWidth = 0.1;
    for (const o of q.next) g.stroke(path(o.crack, false));
    for (const o of q.rim ?? []) g.stroke(path(o, false));
    g.restore();
    g.strokeStyle = C.ink;
    g.lineJoin = "round";
    g.lineWidth = 0.045;
    g.stroke(line);
    e.fillStyle = "#1f1630";
    e.fill(line);
    return { c, s, x: (q.at[0] - a) * k, y: (q.at[1] - b) * k };
  });
};
const gold = (g: G, l: Path2D, fresh: number) => {
  g.lineJoin = g.lineCap = "round";
  g.strokeStyle = "#7a4d0e";
  g.lineWidth = 0.062;
  g.stroke(l);
  g.strokeStyle = fresh > 0 ? "#fff6c0" : "#ffcf3a";
  g.lineWidth = 0.036 + fresh * 0.05;
  g.stroke(l);
};
/** A mended thing around 0, 0, for the shelf and the cards. The caller sets the size: one unit is half of it. */
export const mended = (g: G, look: Look, shards: Shard[], of = 0) => {
  dish(g, look.shape, look.paint);
  shards.forEach((s, i) => {
    if (s.of === of) for (const o of s.next) if (o.who > i) gold(g, path(o.crack, false), 0);
  });
};
export const makeDish = (
  job: Dish,
  box: Extract<Box, { kind: "dish" }>,
  seed: number,
  on: Hooks,
): Bench & { groups: () => number[] } => {
  const { shards, spare } = box,
    n = shards.length,
    looks = looksOf(job),
    cracks = shards.map((s) => s.next.map((o) => path(o.crack, false))),
    pos: [number, number][] = shards.map(() => [0, 0]),
    /** Quarter turns. They only go up, except for hints. */
    turn = box.turns.slice(),
    group = shards.map((_, i) => i),
    /** How far the picture still is from the place, by group. */
    off = shards.map((): [number, number] => [0, 0]),
    touched = shards.map((_, i) => -i),
    /** When a crack was closed. */
    fresh = new Map<string, number>();
  let area: Area = { x: 0, y: 0, w: 1, h: 1 },
    R = 0,
    dpr = 1,
    pics: Pic[] = [],
    spin: { g: number; x: number; y: number; a: number } | null = null,
    held = -1,
    grab = { x: 0, y: 0, x0: 0, y0: 0, moved: false, up: 0, t: 0 },
    end = -1,
    now = 0,
    touch = 0;
  const size = (k: number) => group.filter((q) => q === k).length,
    members = (k: number) => shards.map((_, i) => i).filter((i) => group[i] === k),
    order = () => shards.map((_, i) => i).sort((a, b) => size(group[b]) - size(group[a]) || touched[a] - touched[b]),
    /** From the middle of i to the middle of j, if they are together. */
    away = (i: number, j: number): [number, number] => {
      const [x, y] = quarter(shards[j].at[0] - shards[i].at[0], shards[j].at[1] - shards[i].at[1], turn[i]);
      return [x * R, y * R];
    },
    far = shards.map((s) => Math.max(...s.line.map(([x, y]) => Math.hypot(x - s.at[0], y - s.at[1]))));
  const scatter = () => {
    const r = random(seed + 5);
    /* as far from each other as possible, then pushed apart */
    shards.forEach((_, i) => {
      let best = -1e9;
      for (let t = 0; t < 40; t++) {
        const m = far[i] * R * 0.8,
          x = area.x + m + r() * Math.max(1, area.w - 2 * m),
          y = area.y + m + r() * Math.max(1, area.h - 2 * m),
          d = Math.min(900, ...pos.slice(0, i).map((p, j) => Math.hypot(p[0] - x, p[1] - y) - (far[i] + far[j]) * R));
        if (d > best) {
          best = d;
          pos[i] = [x, y];
        }
      }
    });
    for (let t = 0; t < 160; t++)
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < i; j++) {
          const dx = pos[i][0] - pos[j][0] || 0.1,
            dy = pos[i][1] - pos[j][1],
            d = Math.hypot(dx, dy),
            lack = ((far[i] + far[j]) * R * 0.86 - d) / 2;
          if (lack <= 0) continue;
          pos[i][0] += (dx / d) * lack;
          pos[i][1] += (dy / d) * lack;
          pos[j][0] -= (dx / d) * lack;
          pos[j][1] -= (dy / d) * lack;
        }
        for (const j of [i, i ? i - 1 : 0]) {
          const m = far[j] * R * 0.84;
          pos[j][0] = Math.max(area.x + m, Math.min(area.x + area.w - m, pos[j][0]));
          pos[j][1] = Math.max(area.y + m, Math.min(area.y + area.h - m, pos[j][1]));
        }
      }
    shards.forEach((_, i) => {
      keepIn(i);
      off[i] = [0, 0];
    });
  };
  const place = (a: Area, d: number) => {
    const was = area,
      wasR = R;
    area = a;
    dpr = d;
    R = Math.max(62, Math.min(0.258 * Math.sqrt(a.w * a.h), a.w / 2.25, a.h / 2.3, 180)) * (job.too ? 0.94 : 1);
    pics = cut(shards, looks, R * dpr);
    if (!wasR) return scatter();
    for (const k of new Set(group)) {
      const l = members(k),
        i = l[0];
      pos[i] = [a.x + ((pos[i][0] - was.x) / was.w) * a.w, a.y + ((pos[i][1] - was.y) / was.h) * a.h];
      for (const j of l.slice(1)) {
        const [x, y] = away(i, j);
        pos[j] = [pos[i][0] + x, pos[i][1] + y];
      }
      keepIn(k);
    }
  };
  const shift = (k: number, x: number, y: number, slide: boolean) => {
    for (const i of members(k)) {
      pos[i][0] += x;
      pos[i][1] += y;
    }
    if (slide) {
      off[k][0] -= x;
      off[k][1] -= y;
    }
  };
  /** Nothing gets lost under the edge of the table. True if something had to be pushed back. */
  const keepIn = (k: number) => {
    let a = 1e9,
      b = 1e9,
      c = -1e9,
      d = -1e9;
    for (const i of members(k))
      for (const p of shards[i].line) {
        const [x, y] = quarter(p[0] - shards[i].at[0], p[1] - shards[i].at[1], turn[i]);
        a = Math.min(a, pos[i][0] + x * R);
        c = Math.max(c, pos[i][0] + x * R);
        b = Math.min(b, pos[i][1] + y * R);
        d = Math.max(d, pos[i][1] + y * R);
      }
    const fit = (lo: number, hi: number, from: number, to: number) =>
      hi - lo > to - from ? (from + to - lo - hi) / 2 : lo < from ? from - lo : hi > to ? to - hi : 0;
    const x = fit(a, c, area.x + 3, area.x + area.w - 3),
      y = fit(b, d, area.y + 3, area.y + area.h - 3);
    if (x || y) shift(k, x, y, true);
    return !!(x || y);
  };
  const join = (a: number, b: number) => {
    /* the smaller one goes to the larger one */
    const [from, to] = size(a) > size(b) ? [b, a] : [a, b];
    for (const i of members(from)) {
      group[i] = to;
      for (const o of shards[i].next)
        if (group[o.who] === to) fresh.set(`${Math.min(i, o.who)}-${Math.max(i, o.who)}`, now);
    }
    return to;
  };
  /** Looks whether anything clicks on group k. */
  const click = (k: number) => {
    let some = false;
    for (let again = true; again;) {
      again = false;
      for (const i of members(k)) {
        for (const o of shards[i].next) {
          const j = o.who;
          if (group[j] === k || (turn[i] - turn[j]) % 4) continue;
          const [x, y] = away(i, j),
            dx = pos[j][0] - pos[i][0] - x,
            dy = pos[j][1] - pos[i][1] - y;
          if (Math.hypot(dx, dy) > 0.25 * R) continue;
          shift(k, dx, dy, true);
          const [mx, my] = o.crack[o.crack.length >> 1],
            [u, v] = quarter(mx - shards[i].at[0], my - shards[i].at[1], turn[i]);
          on.spark(pos[i][0] + u * R, pos[i][1] + v * R);
          const m = off[k].slice() as [number, number];
          k = join(k, group[j]);
          off[k] = size(k) > 2 ? [0, 0] : m;
          some = again = true;
          break;
        }
        if (again) break;
      }
    }
    if (some) {
      on.play("click");
      if (whole()) {
        keepIn(k);
        finish();
      } else settle(k);
    }
    return some;
  };
  /** Back onto the table, and there it may fit as well. */
  const settle = (k: number) => {
    if (keepIn(k)) click(k);
  };
  const whole = () => {
    for (let i = 0; i < n; i++)
      for (let j = 0; j < i; j++)
        if (i !== spare && j !== spare && shards[i].of === shards[j].of && group[i] !== group[j]) return false;
    return true;
  };
  const finish = () => {
    end = 0;
    held = -1;
    on.done();
  };
  const tap = (i: number) => {
    const k = group[i],
      l = members(k);
    if (!job.turns) {
      on.play("lay");
      return;
    }
    const x = l.reduce((s, j) => s + pos[j][0], 0) / l.length,
      y = l.reduce((s, j) => s + pos[j][1], 0) / l.length;
    for (const j of l) {
      const [u, v] = quarter(pos[j][0] - x, pos[j][1] - y, 1);
      pos[j] = [x + u, y + v];
      turn[j]++;
    }
    spin = { g: k, x, y, a: -1 };
    on.play("turn");
    if (!click(k)) settle(k);
  };
  /** Where a piece is on the screen, and how it is turned. */
  const seen = (i: number): [number, number, number] => {
    const k = group[i];
    let x = pos[i][0] + off[k][0],
      y = pos[i][1] + off[k][1],
      a = (turn[i] * TAU) / 4;
    if (spin?.g === k) {
      const u = (spin.a * TAU) / 4,
        dx = x - spin.x,
        dy = y - spin.y;
      x = spin.x + dx * Math.cos(u) - dy * Math.sin(u);
      y = spin.y + dx * Math.sin(u) + dy * Math.cos(u);
      a += u;
    }
    return [x, y, a];
  };
  const at = (x: number, y: number) => {
    let best = -1,
      d = 17;
    for (const i of order().reverse()) {
      const [px, py] = pos[i],
        [u, v] = quarter((x - px) / R, (y - py) / R, -turn[i]),
        X = u + shards[i].at[0],
        Y = v + shards[i].at[1];
      if (within(shards[i].line, X, Y)) return i;
      const e = edgeFar(shards[i].line, X, Y) * R;
      if (e < d) {
        d = e;
        best = i;
      }
    }
    return best;
  };
  const down = (x: number, y: number, finger: boolean) => {
    if (end >= 0) return false;
    held = at(x, y);
    if (held < 0) return false;
    grab = { x, y, x0: x, y0: y, moved: false, up: finger && size(group[held]) < 3 ? 26 : 0, t: now };
    touched[held] = ++touch;
    return true;
  };
  const move = (x: number, y: number) => {
    if (held < 0) return;
    const k = group[held];
    if (!grab.moved) {
      if (Math.hypot(x - grab.x0, y - grab.y0) < 9) return;
      grab.moved = true;
      on.play("lift");
      shift(k, 0, -grab.up, true);
    }
    shift(k, x - grab.x, y - grab.y, false);
    grab.x = x;
    grab.y = y;
  };
  const up = (lose: boolean) => {
    if (held < 0) return;
    const i = held;
    held = -1;
    if (!grab.moved) return lose ? undefined : tap(i);
    if (!click(group[i])) {
      on.play("lay");
      settle(group[i]);
    }
  };
  /** The next pair that belongs together: the larger heap, and what is brought to it. */
  const pair = (): [number, number, number] | null => {
    let best: [number, number, number] | null = null,
      most = 0;
    shards.forEach((s, i) => {
      if (i === spare) return;
      s.next.forEach((o) => {
        if (group[o.who] === group[i]) return;
        const v = size(group[i]) * 100 - size(group[o.who]);
        if (v > most) {
          most = v;
          best = [i, o.who, group[o.who]];
        }
      });
    });
    return best;
  };
  const hint = () => {
    const p = pair();
    if (!p || end >= 0) return;
    held = -1;
    const [i, j, k] = p,
      q = (((turn[i] - turn[j]) % 4) + 4) % 4,
      l = members(k),
      [cx, cy] = pos[j];
    for (const m of l) {
      const [u, v] = quarter(pos[m][0] - cx, pos[m][1] - cy, q);
      pos[m] = [cx + u, cy + v];
      turn[m] += q;
    }
    on.play("hint");
    const [x, y] = away(i, j);
    shift(k, pos[i][0] + x - cx, pos[i][1] + y - cy, true);
    touched[j] = ++touch;
    click(k);
  };
  const draw = (g: G, dt: number, time: number) => {
    now = time;
    const e = Math.min(1, dt * 14);
    for (const o of off) {
      o[0] -= o[0] * e;
      o[1] -= o[1] * e;
    }
    if (spin) {
      spin.a = Math.min(0, spin.a + dt * 7);
      if (!spin.a) spin = null;
    }
    if (end >= 0) {
      end += dt;
      return ready(g);
    }
    const s = 1 / dpr;
    for (const i of order()) {
      const [x, y, a] = seen(i),
        p = pics[i],
        high = held >= 0 && group[held] === group[i] && grab.moved ? 10 : 3;
      g.save();
      g.globalAlpha = 0.3;
      g.translate(x + high * 0.3, y + high);
      g.rotate(a);
      g.drawImage(p.s, -p.x * s, -p.y * s, p.c.width * s, p.c.height * s);
      g.restore();
    }
    let last = -1;
    const crack = () => {
      if (last < 0) return;
      for (const i of members(last)) {
        const [x, y, a] = seen(i);
        g.save();
        g.translate(x, y);
        g.rotate(a);
        g.scale(R, R);
        g.translate(-shards[i].at[0], -shards[i].at[1]);
        shards[i].next.forEach((o, m) => {
          if (o.who < i || group[o.who] !== last) return;
          gold(g, cracks[i][m], Math.max(0, 1 - (now - (fresh.get(`${i}-${o.who}`) ?? -9)) / 0.7));
        });
        g.restore();
      }
    };
    for (const i of order()) {
      if (group[i] !== last) {
        crack();
        last = group[i];
      }
      const [x, y, a] = seen(i),
        p = pics[i];
      g.save();
      g.translate(x, y);
      g.rotate(a);
      g.drawImage(p.c, -p.x * s, -p.y * s, p.c.width * s, p.c.height * s);
      g.restore();
    }
    crack();
  };
  /** The mended thing comes to the middle and stands upright. */
  const ready = (g: G) => {
    const u = ease(end / 0.9),
      two = !!job.too;
    if (spare >= 0) {
      const p = pics[spare],
        [x, y, a] = seen(spare);
      g.save();
      g.globalAlpha = 1 - u * 0.75;
      g.translate(x, y);
      g.rotate(a);
      g.drawImage(p.c, -p.x / dpr, -p.y / dpr, p.c.width / dpr, p.c.height / dpr);
      g.restore();
    }
    for (let d = 0; d < (two ? 2 : 1); d++) {
      const i = shards.findIndex((q) => q.of === d),
        [hx, hy] = quarter(shards[i].at[0], shards[i].at[1], turn[i]),
        x0 = pos[i][0] - hx * R,
        y0 = pos[i][1] - hy * R,
        q = ((turn[i] % 4) + 4) % 4,
        a = ((q > 2 ? q - 4 : q) * TAU) / 4,
        wide = Math.min(
          area.w / (two ? 4.5 : 2.5),
          (area.w > area.h ? area.h * 0.92 : Math.max(area.h - 330, area.h * 0.3)) / 2.3,
          R * 1.4,
        ),
        x1 = area.x + area.w * (two ? 0.27 + d * 0.46 : 0.5),
        y1 = area.y + (area.w > area.h ? area.h / 2 : wide * 1.14 + 8),
        k = R + (wide - R) * u + Math.sin(Math.min(1, end / 0.9) * Math.PI) * 7;
      g.save();
      g.translate(x0 + (x1 - x0) * u, y0 + (y1 - y0) * u);
      g.rotate(a * (1 - u));
      g.scale(k, k);
      g.save();
      g.translate(0.02, 0.07);
      g.globalAlpha = 0.28;
      g.fillStyle = "#1f1630";
      shards.forEach((s) => s.of === d && shards.indexOf(s) !== spare && g.fill(path(s.line)));
      g.restore();
      dish(g, looks[d].shape, looks[d].paint);
      /* the light runs along the gold */
      shards.forEach((s, m) => {
        if (s.of !== d || m === spare) return;
        s.next.forEach((o, c) => {
          if (o.who > m)
            gold(g, cracks[m][c], Math.max(0, 1 - Math.abs(((s.at[0] + s.at[1]) / 4 + 0.5) * 1.2 + 0.7 - end) * 3));
        });
      });
      g.restore();
    }
  };
  return {
    place,
    down,
    move,
    up,
    draw,
    hint,
    items: () => shards.map((_, i) => [pos[i][0], pos[i][1]]),
    end: () => end,
    groups: () => group.slice(),
    next: () => {
      const p = pair();
      if (!p || end >= 0) return null;
      const [i, j] = p,
        q = (((turn[i] - turn[j]) % 4) + 4) % 4;
      if (q) return { taps: 1, from: [...pos[j]], to: [...pos[j]] };
      const [x, y] = away(i, j);
      return { taps: 0, from: [...pos[j]], to: [pos[i][0] + x, pos[i][1] + y] };
    },
  };
};
