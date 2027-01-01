// The work with small machines: wheels on pins, and the moment when everything starts to turn.
import { t } from "../../../shared/texts.ts";
import { type Area, type Bench, type Hooks } from "./bench.ts";
import { C, box as rect, done, line, oval, poly, type G } from "./brush.ts";
import { hat, mesh, prop, TINT, wheel, type Gadget } from "./tools.ts";
import { U, far, fits, good, meets, run, teethOf, works, type Machine } from "./wheels.ts";

const CASE: Record<Gadget, [string, string]> = {
  clock: ["#8fd0c0", "#5a9f90"],
  mill: ["#f0d6a0", "#b98a4a"],
  dancer: ["#f4b8c8", "#c9788f"],
  boat: ["#8fc4e8", "#4f8ab8"],
  carousel: ["#ffe0a0", "#d9a04a"],
  robot: ["#c9d2de", "#8f9bb0"],
  train: ["#9ad08a", "#5a9a52"],
  lamp: ["#f0b090", "#c0704a"],
  cuckoo: ["#c99a62", "#8a5a30"],
  fan: ["#b8c8f0", "#7a8fc8"],
  coffee: ["#e89a7a", "#b05f40"],
  organ: ["#d0a8e0", "#9068a8"],
  well: ["#c4d8a0", "#7f9a5a"],
  bridge: ["#a8cfe0", "#5f8fb0"],
  half: ["#a8cfe0", "#5f8fb0"],
};
/** The case with everything in it, from 0, 0. `turn`: how far every pin has turned. */
export const machine = (
  g: G,
  m: Machine,
  what: Gadget,
  also: Gadget | undefined,
  teeth: number[],
  turn: number[],
  speed: number[] | null,
  time: number,
  skip = -1,
) => {
  const [c, d] = CASE[what];
  hat(g, what, m.w / 2, 0, m.w, d);
  rect(g, 0, 0, m.w, m.h, 0.35);
  done(g, d, 0.06);
  rect(g, 0.12, 0.12, m.w - 0.24, m.h - 0.24, 0.26);
  done(g, c, 0.03);
  for (const [x, y] of [
    [0.3, 0.3],
    [m.w - 0.3, 0.3],
    [0.3, m.h - 0.3],
    [m.w - 0.3, m.h - 0.3],
  ]) {
    oval(g, x, y, 0.07);
    done(g, "#f2c14a", 0.025);
  }
  /* first the shadows, then the pins, then the wheels */
  g.fillStyle = "rgba(31,22,48,.22)";
  m.pins.forEach((p, i) => {
    if (!teeth[i]) return;
    g.beginPath();
    g.arc(p.x + 0.05, p.y + 0.1, teeth[i] * U + 0.05, 0, 7);
    g.fill();
  });
  m.pins.forEach((p, i) => {
    if (teeth[i]) return;
    oval(g, p.x, p.y + 0.03, 0.17);
    done(g, "rgba(31,22,48,.25)", 0);
    oval(g, p.x, p.y, 0.15);
    done(g, "#fff3d6", 0.045);
    oval(g, p.x, p.y, 0.06);
    done(g, C.ink, 0);
  });
  m.pins.forEach((p, i) => {
    if (!teeth[i] || i === skip) return;
    const end = m.ends.indexOf(i),
      [a, b] = i === 0 ? TINT.red : end >= 0 ? TINT.blue : m.fast[i] ? TINT.steel : TINT.brass;
    g.save();
    g.translate(p.x, p.y);
    wheel(g, teeth[i], turn[i], a, b);
    if (i === 0) {
      /* the crank */
      g.rotate(turn[0]);
      line(g, [0, 0, 0.44, 0], C.ink, 0.17);
      line(g, [0, 0, 0.44, 0], "#fff3d6", 0.1);
      oval(g, 0.44, 0, 0.13);
      done(g, "#7a4b2a", 0.04);
    }
    g.restore();
  });
  /* what the ends move is on top of everything */
  m.ends.forEach((e, k) => {
    g.save();
    g.translate(m.pins[e].x, m.pins[e].y);
    g.scale(0.98, 0.98);
    prop(g, k ? also! : what, turn[e], time, !!speed?.[e]);
    if (m.way) arrow(g, m.way[k], speed?.[e] ? (good(m, speed, k) ? "#7fe08a" : "#ff5a4e") : "#fff");
    g.restore();
  });
};
/** Which way the wheel under it has to turn. */
const arrow = (g: G, way: number, c: string) => {
  const r = 0.66,
    a = -Math.PI / 2 - way * 1.15,
    b = -Math.PI / 2 + way * 0.95,
    tip = b + way * 0.42,
    head = [
      Math.cos(b) * (r - 0.2),
      Math.sin(b) * (r - 0.2),
      Math.cos(tip) * r,
      Math.sin(tip) * r,
      Math.cos(b) * (r + 0.2),
      Math.sin(b) * (r + 0.2),
    ];
  g.lineCap = "round";
  g.beginPath();
  g.arc(0, 0, r, a, b, way < 0);
  g.strokeStyle = C.ink;
  g.lineWidth = 0.21;
  g.stroke();
  poly(g, head);
  done(g, c, 0.1);
  g.beginPath();
  g.arc(0, 0, r, a, b, way < 0);
  g.strokeStyle = c;
  g.lineWidth = 0.11;
  g.stroke();
};
/** All wheels as they stand when the crank stands at `start`. */
export const settle = (m: Machine, teeth: number[], turn: number[], start: number) => {
  turn[0] = start;
  const seen = new Set([0]),
    list = [0];
  for (const a of list)
    for (let b = 0; b < teeth.length; b++) {
      if (seen.has(b) || !teeth[b] || !meets(far(m.pins[a], m.pins[b]), teeth[a], teeth[b])) continue;
      turn[b] = mesh({ ...m.pins[a], n: teeth[a], turn: turn[a] }, { ...m.pins[b], n: teeth[b] });
      seen.add(b);
      list.push(b);
    }
};
export const makeEngine = (
  m: Machine,
  what: Gadget,
  also: Gadget | undefined,
  on: Hooks,
): Bench & { at: () => number[] } => {
  const n = m.box.length,
    at = m.box.map(() => -1),
    turn = m.pins.map((_, i) => i * 0.7),
    shown = m.box.map(() => ({ x: 0, y: 0, k: 0 })),
    slots = m.box.map(() => ({ x: 0, y: 0 }));
  let K = 60,
    X = 0,
    Y = 0,
    tray: Area = { x: 0, y: 0, w: 1, h: 1 },
    small = 0.6,
    held = -1,
    grab = { x: 0, y: 0, dx: 0, dy: 0, moved: false, up: 0, from: -1 },
    ghost = -1,
    end = -1,
    crank = 0,
    first = true,
    moving = 0;
  const place = (a: Area) => {
    const wide = a.w > a.h,
      top = 0.62;
    K = wide
      ? Math.min((a.h - 8) / (m.h + top), (a.w * 0.62) / m.w, 100)
      : Math.min((a.w - 8) / m.w, (a.h * 0.74) / (m.h + top), 100);
    X = wide ? a.x + a.w - m.w * K - 6 : a.x + (a.w - m.w * K) / 2;
    Y = a.y + top * K + (wide ? (a.h - (m.h + top) * K) / 2 : 2);
    tray = wide
      ? { x: a.x + 2, y: a.y + 4, w: X - a.x - 14, h: a.h - 8 }
      : { x: a.x + 4, y: Y + m.h * K + 10, w: a.w - 8, h: a.y + a.h - (Y + m.h * K) - 14 };
    /* rows of wheels, all at the same scale, as large as there is room */
    const lay = (k: number) => {
      const rows: { l: number[]; w: number; h: number }[] = [];
      m.box.forEach((t, i) => {
        const d = Math.max(46, (t * U + 0.075) * 2 * K * k + 8),
          r = rows[rows.length - 1];
        if (r && r.w + d <= tray.w) {
          r.l.push(i);
          r.w += d;
          r.h = Math.max(r.h, d);
        } else rows.push({ l: [i], w: d, h: d });
      });
      return rows;
    };
    small = 0.95;
    let rows = lay(small);
    while (small > 0.3 && rows.reduce((s, r) => s + r.h, 0) > tray.h) rows = lay((small -= 0.03));
    let y = tray.y + (tray.h - rows.reduce((s, r) => s + r.h, 0)) / 2;
    for (const r of rows) {
      let x = tray.x + (tray.w - r.w) / 2;
      for (const i of r.l) {
        const d = Math.max(46, (m.box[i] * U + 0.075) * 2 * K * small + 8);
        slots[i] = { x: x + d / 2, y: y + r.h / 2 };
        x += d;
      }
      y += r.h;
    }
    if (first) {
      first = false;
      m.box.forEach((_, i) => Object.assign(shown[i], goal(i)));
      settle(m, teethOf(m, at), turn, 0);
    }
  };
  const goal = (i: number) =>
    at[i] < 0 ? { ...slots[i], k: K * small } : { x: X + m.pins[at[i]].x * K, y: Y + m.pins[at[i]].y * K, k: K };
  const hits = (x: number, y: number) => {
    let best = -1,
      d = 1;
    shown.forEach((s, i) => {
      const e = Math.hypot(s.x - x, s.y - y) / Math.max(24, m.box[i] * U * s.k + 7);
      if (e < d) {
        d = e;
        best = i;
      }
    });
    return best;
  };
  /** The pin that is meant, whether the wheel fits there or not. */
  const nearest = (x: number, y: number) => {
    let best = -1,
      d = 0.5 * K;
    m.pins.forEach((p, i) => {
      if (m.fast[i]) return;
      const e = Math.hypot(X + p.x * K - x, Y + p.y * K - y);
      if (e < d) {
        d = e;
        best = i;
      }
    });
    return best;
  };
  const check = () => {
    if (end >= 0) return;
    if (works(m, at)) {
      end = 0;
      on.done();
      return;
    }
    if (m.way) {
      const v = run(m, teethOf(m, at));
      if (!v) return on.say(t("Stuck! These wheels want to turn both ways at once."));
      if (m.ends.some((e, k) => v[e] && !good(m, v, k)))
        return on.say(
          m.ends.length > 1
            ? t("It runs, but not the way both arrows show.")
            : t("It runs, but backwards. Look at the arrow."),
        );
      if (m.ends.every((_, k) => good(m, v, k))) return on.say(t("The right way! But no wheel may stay on the table."));
    }
    if (at.every((p) => p >= 0) && !m.spare) on.say(t("All wheels are in, but not everything turns yet."));
  };
  const put = (i: number, pin: number) => {
    if (pin >= 0) {
      const o = at.indexOf(pin);
      if (o >= 0 && o !== i) {
        /* the one that sits there makes room */
        at[o] = -1;
        if (!fits(m, at, i, pin)) {
          at[o] = pin;
          pin = -2;
        }
      } else if (!fits(m, at, i, pin)) pin = -2;
    }
    if (pin === -2) {
      on.play("no");
      on.say(t("The teeth are in the way of another wheel there."));
      return false;
    }
    at[i] = pin;
    on.play(pin < 0 ? "back" : "gear");
    if (pin >= 0) on.spark(X + m.pins[pin].x * K, Y + m.pins[pin].y * K);
    check();
    return true;
  };
  const down = (x: number, y: number, finger: boolean) => {
    if (end >= 0) return false;
    const i = hits(x, y);
    if (i < 0) return false;
    held = i;
    grab = {
      x,
      y,
      dx: shown[i].x - x,
      dy: shown[i].y - y,
      moved: false,
      up: finger && at[i] < 0 ? 30 : 0,
      from: at[i],
    };
    return true;
  };
  const move = (x: number, y: number) => {
    if (held < 0) return;
    if (!grab.moved) {
      if (Math.hypot(x - grab.x, y - grab.y) < 9) return;
      grab.moved = true;
      grab.dx *= K / shown[held].k;
      grab.dy *= K / shown[held].k;
      at[held] = -1;
      on.play("lift");
    }
    grab.x = x;
    grab.y = y;
    ghost = nearest(x + grab.dx, y + grab.dy - grab.up);
  };
  const up = (lose: boolean) => {
    const i = held;
    if (i < 0) return;
    held = -1;
    ghost = -1;
    if (!grab.moved) {
      on.play("lay");
      return;
    }
    if (lose) at[i] = grab.from;
    else put(i, nearest(grab.x + grab.dx, grab.y + grab.dy - grab.up));
  };
  /** A wheel that belongs somewhere else, and where. */
  const wrong = (): [number, number] | null => {
    const want = teethOf(m, m.key),
      now = teethOf(m, at);
    /* first out with what is in the way */
    for (let i = 0; i < n; i++) if (at[i] >= 0 && want[at[i]] !== m.box[i]) return [i, -1];
    for (let i = 0; i < n; i++) {
      if (at[i] >= 0) continue;
      const p = want.findIndex((t, k) => t === m.box[i] && !now[k]);
      if (p >= 0) return [i, p];
    }
    return null;
  };
  const hint = () => {
    if (end >= 0) return;
    held = -1;
    const w = wrong();
    if (!w) return;
    on.play("hint");
    put(...w);
  };
  const draw = (g: G, dt: number, time: number) => {
    const e = Math.min(1, dt * 15);
    if (end >= 0) end += dt;
    shown.forEach((s, i) => {
      const t = goal(i),
        mine = i === held && grab.moved;
      if (mine) Object.assign(t, { x: grab.x + grab.dx, y: grab.y + grab.dy - grab.up, k: K * 1.04 });
      const f = mine ? Math.min(1, e * 2.4) : e;
      s.x += (t.x - s.x) * f;
      s.y += (t.y - s.y) * f;
      s.k += (t.k - s.k) * e;
    });
    /* only wheels that have arrived turn */
    const real = at.map((p, i) => (p >= 0 && Math.hypot(shown[i].x - goal(i).x, shown[i].y - goal(i).y) < 3 ? p : -1)),
      teeth = teethOf(m, real),
      v = run(m, teeth);
    moving += ((v ? (end >= 0 ? 1.7 : 0.8) : 0) - moving) * Math.min(1, dt * 3);
    crank += dt * moving;
    settle(m, teeth, turn, v ? crank : crank + Math.sin(time * 50) * 0.02);
    rect(g, tray.x, tray.y, tray.w, tray.h, 16);
    done(g, "rgba(60,34,20,.28)", 0);
    g.save();
    g.translate(X, Y);
    g.scale(K, K);
    machine(g, m, what, also, teeth, turn, v, time);
    if (ghost >= 0 && held >= 0) {
      const p = m.pins[ghost];
      oval(g, p.x, p.y, 0.27);
      g.strokeStyle = "#fff";
      g.lineWidth = 0.08;
      g.stroke();
    }
    g.restore();
    m.box
      .map((_, i) => i)
      .filter((i) => real[i] < 0)
      .sort((a, b) => +(a === held) - +(b === held))
      .forEach((i) => {
        const s = shown[i];
        g.save();
        g.translate(s.x, s.y + (i === held ? 9 : 3));
        g.fillStyle = "rgba(31,22,48,.25)";
        oval(g, 2, 0, (m.box[i] * U + 0.05) * s.k);
        g.fill();
        g.restore();
        g.save();
        g.translate(s.x, s.y);
        g.scale(s.k, s.k);
        wheel(g, m.box[i], i * 0.5, ...TINT.brass);
        g.restore();
      });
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
    at: () => at,
    next: () => {
      const w = wrong();
      if (!w || end >= 0) return null;
      const [i, p] = w,
        s = shown[i];
      return {
        taps: 0,
        from: [s.x, s.y],
        to: p < 0 ? [slots[i].x, slots[i].y] : [X + m.pins[p].x * K, Y + m.pins[p].y * K],
      };
    },
  };
};
