// Draws a world: snow, forest, village, people, and the night over all of it.
import { figures } from "../../../shared/texts.ts";
import * as A from "./art.ts";
import { C, box, done, line, mix, oval, spot, words, type G } from "./brush.ts";
import * as R from "./rules.ts";
const U = A.U;
export interface View {
  /** The middle of the screen, in cells, and how large a cell is on the screen. */
  x: number;
  y: number;
  k: number;
  w: number;
  h: number;
  dpr: number;
}
/** What the drawing remembers and the rules don't care about. */
export interface Memo {
  /** Land that was opened just now: the trees fall one after another from the sign outwards. */
  fresh: { land: string; x: number; y: number; t: number }[];
  /** Houses that were just built, signs that just came. */
  born: Record<string, number>;
  shake: Record<number, number>;
  walk: Record<string, number>;
  face: Record<string, { f: number; back: boolean }>;
  sway: number;
  swayV: number;
  swing: number;
  glad: number;
  /** For the end: how bright the lantern is. */
  glow: number;
  prints: { x: number; y: number; t: number }[];
  /** Nobody is there: this morning. */
  empty?: boolean;
  /** The sign that opens the forest he stands at. */
  call?: string;
}
export const memo = (): Memo => ({
  fresh: [],
  born: {},
  shake: {},
  walk: {},
  face: {},
  sway: 0,
  swayV: 0,
  swing: 0,
  glad: 0,
  glow: 0,
  prints: [],
});
/** Four trees, and the same four in forest that is still closed. */
const sheets: { k: number; pines: HTMLCanvasElement[] } = { k: 0, pines: [] };
const pines = (k: number) => {
  if (sheets.k === k) return sheets.pines;
  sheets.k = k;
  sheets.pines = [0, 1, 2, 3, 4, 5, 6, 7].map((v) => {
    const c = document.createElement("canvas");
    c.width = Math.ceil(48 * k);
    c.height = Math.ceil(74 * k);
    const g = c.getContext("2d")!;
    g.scale(k, k);
    A.pine(g, v % 4, 24, 66, 1, v > 3);
    return c;
  });
  return sheets.pines;
};
const landAt = (w: R.World, x: number, y: number) => {
  const Y = Math.max(0, Math.min(w.h - 1, y)),
    X = Math.max(0, Math.min(w.w - 1, x)),
    c = w.land[Y][X];
  if (X === x && Y === y) return c;
  return c === "=" || c === "~" ? c : "#";
};
const night = document.createElement("canvas");

const ground = (g: G, w: R.World, v: View, x0: number, y0: number, x1: number, y1: number, t: number) => {
  const buried = R.snowedIn(w);
  g.fillStyle = C.snow;
  g.fillRect(x0 * U, y0 * U, (x1 - x0) * U, (y1 - y0) * U);
  for (let y = y0; y < y1; y++)
    for (let x = x0; x < x1; x++) {
      const c = landAt(w, x, y),
        X = x * U,
        Y = y * U;
      if (c === "=" && buried) {
        /* heaps of snow where the road is */
        const d = spot(x * 5 + 1, y * 9 + 2);
        g.fillStyle = d > 0.5 ? "#dfe6fa" : "#e6ecfb";
        g.fillRect(X, Y, U + 0.6, U + 0.6);
        oval(g, X + 20 + (d - 0.5) * 14, Y + 22, 21 + d * 7, 12 + d * 5);
        g.fillStyle = C.snowL;
        g.fill();
        oval(g, X + 20 + (d - 0.5) * 14, Y + 30, 17 + d * 6, 5);
        g.fillStyle = C.snowD;
        g.fill();
      } else if (c === "=") {
        g.fillStyle = "#dcd3df";
        g.fillRect(X, Y, U + 0.6, U + 0.6);
        if (landAt(w, x, y - 1) !== "=") {
          g.fillStyle = C.snowL;
          g.fillRect(X, Y, U + 0.6, 6);
        }
        /* cart tracks */
        g.fillStyle = "#c5b9cd";
        g.fillRect(X, Y + (landAt(w, x, y - 1) === "=" ? 9 : 27), U + 0.6, 4);
        for (let i = 0; i < 2; i++) {
          oval(g, X + spot(x * 7 + i, y) * U, Y + spot(x * 3 + i, y + 5) * U, 2.4, 1.5);
          g.fill();
        }
      } else if (c === "~" || (c !== "#" && c !== "a" && !R.openAt(w, x, y) && R.wet(w, x, y))) {
        g.fillStyle = C.water;
        g.fillRect(X, Y, U + 0.6, U + 0.6);
        g.strokeStyle = "rgba(255,255,255,.4)";
        g.lineWidth = 2.4;
        g.lineCap = "round";
        const s = (t * 14 + spot(x, y) * 60) % U;
        g.beginPath();
        g.moveTo(X + 8 + spot(x, y + 3) * 12, Y + s);
        g.lineTo(X + 8 + spot(x, y + 3) * 12, Y + Math.min(U, s + 9));
        g.stroke();
      } else {
        const d = spot(x * 13, y * 7);
        if (c !== "#" && R.openAt(w, x, y) && R.wet(w, x, y)) {
          if (bridge(w, c)) {
            g.fillStyle = C.woodD;
            g.fillRect(X, Y, U + 0.6, U + 0.6);
            for (let i = 0; i < 4; i++) {
              box(g, X + i * 10 + 0.8, Y + 1, 8.6, U - 2, 1.5);
              g.fillStyle = i % 2 ? C.plank : "#e5b46e";
              g.fill();
            }
          } else {
            g.fillStyle = C.ice;
            g.fillRect(X, Y, U + 0.6, U + 0.6);
            line(g, [X + 6 + d * 12, Y + 28, X + 18 + d * 12, Y + 14], "#dff6ff", 2.6);
            line(g, [X + 15 + d * 12, Y + 30, X + 21 + d * 12, Y + 23], "#dff6ff", 2);
          }
          continue;
        }
        g.fillStyle = d > 0.5 ? "#e4eafb" : "#e9eefc";
        if (d > 0.72 || d < 0.2) {
          oval(g, X + spot(x, y) * U, Y + spot(y, x) * U, 7 + d * 6, 3 + d * 2);
          g.fill();
        }
        if (d > 0.9 && c !== "#") line(g, [X + 14, Y + 22, X + 17, Y + 15, X + 20, Y + 22], "#b9c6a8", 1.6);
      }
    }
};
const bridge = (w: R.World, land: string) => w.c.signs.some((q) => q.land === land && R.spans(q));

export const iconOf = (q: R.Sign): A.Icon =>
  q.icon ? q.icon : q.last ? "last" : q.fence ? "fence" : (q.tool ?? q.build ?? "land");

export const draw = (g: G, w: R.World, v: View, m: Memo, t: number, extra?: (g: G) => void) => {
  const { s } = w,
    K = (v.k * v.dpr) / 1;
  g.setTransform(K / U, 0, 0, K / U, (v.w / 2 - v.x * v.k) * v.dpr, (v.h / 2 - v.y * v.k) * v.dpr);
  const x0 = Math.floor(v.x - v.w / 2 / v.k) - 1,
    x1 = Math.ceil(v.x + v.w / 2 / v.k) + 1,
    y0 = Math.floor(v.y - v.h / 2 / v.k) - 1,
    y1 = Math.ceil(v.y + v.h / 2 / v.k) + 2,
    dark = R.nightOf(s.t);
  ground(g, w, v, x0, y0, x1, y1, t);
  /* footprints */
  g.fillStyle = "rgba(120,125,190,.3)";
  for (const p of m.prints) {
    g.globalAlpha = Math.max(0, 1 - p.t / 9);
    oval(g, p.x * U, p.y * U, 3, 2);
    g.fill();
  }
  g.globalAlpha = 1;
  /* holes in the ice */
  for (const q of s.holes) {
    if (!R.openAt(w, q.x, q.y)) continue;
    oval(g, (q.x + 0.5) * U, (q.y + 0.5) * U, 15, 10);
    done(g, "#2b5f9e", 2.4);
    oval(g, (q.x + 0.5) * U + Math.sin(t * 1.4 + q.y) * 5, (q.y + 0.5) * U + 1, 5, 2);
    g.fillStyle = "#6fa9dd";
    g.fill();
  }
  /* logs that swim to the mill */
  for (const o of s.river ?? []) {
    const c = R.streamOf(w, o.from),
      i = Math.min(c.length - 1, Math.floor(o.d)),
      j = Math.min(c.length - 1, i + 1),
      at = (q: number) => [(q % w.w) + 0.5, Math.floor(q / w.w) + 0.5],
      [a, b] = [at(c[i]), at(c[j])],
      u = o.d - i;
    A.good(
      g,
      "log",
      mix(a[0], b[0], u) * U,
      mix(a[1], b[1], u) * U + Math.sin(t * 3 + o.d) * 2,
      0.95,
      Math.sin(o.d) * 0.4,
    );
  }
  for (const d of s.dens)
    if (!d.shut && R.openAt(w, d.x, d.y) && !m.empty)
      A.den(g, (d.x + 0.5) * U, (d.y + 0.5) * U, s.bears.length ? 0 : dark, t);
  /* where one stands in front of a house */
  for (const q of s.houses)
    if (
      R.openAt(w, Math.floor(q.mx), Math.floor(q.my)) &&
      q.kind !== "hut" &&
      q.kind !== "home" &&
      q.kind !== "carrier" &&
      q.kind !== "seller"
    ) {
      box(g, (q.mx - q.mw) * U + 2, (q.my - 0.45) * U, q.mw * 2 * U - 4, 0.9 * U, 12);
      /* a whole line around it: he stands right */
      const on = !m.empty && R.near(q, s.hero.x, s.hero.y);
      g.fillStyle = on ? "rgba(255,240,190,.9)" : "rgba(255,255,255,.75)";
      g.fill();
      if (!on) g.setLineDash([6, 6]);
      g.strokeStyle = on ? C.goldD : "rgba(120,110,170,.55)";
      g.lineWidth = on ? 3.4 : 2;
      g.stroke();
      g.setLineDash([]);
    }
  const all: [number, () => void][] = [];
  /* what nobody needed is not in the picture at the end */
  if (!m.empty && !(s.over && w.c.tip))
    for (const q of R.signsNow(w)) {
      const [x, y] = w.spots[q.id],
        paid = s.paid[q.id] ?? 0,
        want = R.asks(q),
        or = q.or && w.c.signs.find((o) => o.id === q.or),
        full = want?.[1] ?? q.price,
        b = Math.min(1, m.born[q.id] === undefined ? 1 : (t - m.born[q.id]) * 3);
      const look: A.SignLook = {
        icon: iconOf(q),
        left: full - paid,
        good: want?.[0] ?? null,
        or: or ? iconOf(or) : undefined,
        part: paid / full,
        can: want ? s.hero.load.includes(want[0]) : s.coins >= full - paid,
        time: t,
        on: R.onSign(w, q.id, s.hero.x, s.hero.y),
        call: m.call === q.id,
        pop: Math.max(0.01, b < 1 ? b * (1.6 - 0.6 * b) : 1),
      };
      A.sign(g, (x + 0.5) * U, (y + 0.5) * U, look);
      /* right after the trees in the row in front of it */
      all.push([y + 1.81, () => A.price(g, (x + 0.5) * U, (y + 0.5) * U, look)]);
    }
  /* everything that stands, from the back to the front */
  const ps = pines(K / U),
    tree = (x: number, y: number, shut: boolean, k = 1, turn = 0) => {
      const n = Math.floor(spot(x * 5 + 2, y * 3 + 1) * 4) + (shut ? 4 : 0),
        px = (x + 0.5 + (spot(x, y * 2) - 0.5) * 0.24) * U,
        py = (y + 0.82) * U;
      if (turn || k !== 1) {
        g.save();
        g.translate(px, py);
        g.rotate(turn);
        g.scale(k, k);
        g.drawImage(ps[n], -24, -66, 48, 74);
        g.restore();
      } else g.drawImage(ps[n], px - 24, py - 66, 48, 74);
    };
  for (let y = y0; y < y1; y++)
    for (let x = x0; x < x1; x++) {
      const c = landAt(w, x, y);
      if (c === "=" || c === "~") continue;
      const inside = x >= 0 && y >= 0 && x < w.w && y < w.h;
      if (c === "#" || !inside || !R.openAt(w, x, y)) {
        if (inside && c !== "#" && R.wet(w, x, y)) continue;
        all.push([y + 0.8, () => tree(x, y, true)]);
        continue;
      }
      /* land that was opened just now */
      const f = m.fresh.find((f) => f.land === c);
      if (f && !R.wet(w, x, y)) {
        const u = (f.t - Math.hypot(x - f.x, y - f.y) * 0.09) / 0.45;
        if (u < 1 && !s.trees.some((q) => q.x === x && q.y === y))
          all.push([y + 0.8, () => tree(x, y, true, u < 0 ? 1 : 1 - u * u, u < 0 ? 0 : u * 1.3 * (x < f.x ? -1 : 1))]);
      }
    }
  s.trees.forEach((q, i) => {
    if (q.x < x0 || q.x > x1 || q.y < y0 || q.y > y1 || !R.openAt(w, q.x, q.y)) return;
    all.push([
      q.y + 0.8,
      () => {
        if (q.t) A.stump(g, (q.x + 0.5) * U, (q.y + 0.8) * U, 1 - q.t / 17);
        else {
          A.shade(g, (q.x + 0.55) * U, (q.y + 0.8) * U, 17, 6);
          const k = m.shake[i] ?? 0;
          tree(q.x, q.y, false, 1, k ? Math.sin(k * 40) * k * 0.3 : 0);
        }
      },
    ]);
  });
  s.houses.forEach((q, n) => {
    if (!R.openAt(w, Math.floor(q.mx), Math.floor(q.my))) return;
    const b = m.born[q.id] === undefined ? 9 : (t - m.born[q.id]) * 2.2,
      k = b >= 1 ? 1 : Math.max(0.02, b * (1.7 - 0.7 * b));
    all.push([
      q.y + q.h - 0.12,
      () => {
        A.house(g, q.kind, (q.x + q.w / 2) * U, (q.y + q.h) * U - 3, {
          lit: m.empty ? 0 : dark,
          time: t,
          n,
          has: q.has,
          busy: q.kind === "fire" ? q.has.log > 0 && dark > 0.3 : q.t > 0,
          k,
        });
        const out = R.gives(q);
        if (out && q.out && b > 1) A.heap(g, out, q.out, q.mx * U + (q.w > 2 ? 30 : 22), (q.y + q.h) * U + 9);
        if (q.kind === "shop" && s.plate > 0) {
          const c = Math.min(26, Math.ceil(s.plate / 6));
          for (let i = 0; i < c; i++)
            A.coin(g, (q.x + q.w - 0.5) * U + ((i % 3) - 1) * 10, (q.y + q.h) * U - 40 - Math.floor(i / 3) * 5, 5.5);
        }
        if (q.kind === "smoke" && q.has.fish) words(g, figures(q.has.fish), (q.x + 0.3) * U, (q.y + q.h) * U - 2, 15);
        if (q.eats && b > 1) {
          /* his fish hang at the wall, or he would like some */
          for (let i = 0; i < Math.min(6, q.has.fish); i++)
            A.good(g, "fish", (q.x + 0.35) * U + (i % 3) * 13, (q.y + q.h) * U + 4 + Math.floor(i / 3) * 8, 0.7);
          if (!q.has.fish) {
            const x = (q.x + q.w) * U - 6,
              y = (q.y + q.h) * U - 84 + Math.sin(t * 4) * 2;
            box(g, x - 15, y - 13, 30, 26, 10);
            done(g, C.cream, 2.2);
            A.good(g, "fish", x, y, 0.75);
          }
        }
        if (q.kind === "work" && q.has.plank) A.heap(g, "plank", q.has.plank, (q.x + 0.4) * U, (q.y + q.h) * U + 6);
      },
    ]);
    /* smoke from the chimneys */
    if (q.kind !== "shop" && q.kind !== "fire" && q.kind !== "saw" && q.kind !== "float" && q.kind !== "mill" && b > 1)
      all.push([
        q.y + q.h,
        () => {
          for (let i = 0; i < 3; i++) {
            const u = (t * 0.35 + i / 3 + n * 0.21) % 1,
              cx = (q.x + q.w / 2) * U + (q.w > 2 ? 108 : 72) * 0.22 + Math.sin(u * 5 + n) * 5 + u * 9;
            g.globalAlpha = 0.5 * (1 - u);
            oval(g, cx, (q.y + q.h) * U - 92 - u * 34, 4 + u * 8);
            g.fillStyle = "#fff";
            g.fill();
          }
          g.globalAlpha = 1;
        },
      ]);
  });
  for (const d of s.dens) if (d.shut) all.push([d.y + 0.6, () => A.fence(g, (d.x + 0.5) * U, (d.y + 0.6) * U)]);
  const last = w.c.signs.find((q) => q.last)!;
  if (s.done.includes(last.id)) {
    const [x, y] = w.spots[last.id];
    all.push([y + 0.5, () => A.lantern(g, (x + 0.5) * U, (y + 0.5) * U, m.glow, t)]);
  }
  for (const q of s.things)
    all.push([
      q.y,
      () => {
        const u = Math.min(1, q.t / 0.35);
        if (q.t > 38 && (q.t * 6) % 2 < 1) return;
        A.shade(g, q.x * U, q.y * U + 3, 11, 4);
        A.good(g, q.good, q.x * U, q.y * U - Math.sin(u * Math.PI) * 26, 1, (spot(q.id, 1) - 0.5) * 1.2);
      },
    ]);
  if (!m.empty) {
    const h = s.hero,
      hf = m.face.hero ?? { f: 1, back: false },
      busy = h.dizzy <= 0 && m.swing > 0;
    all.push([
      h.y,
      () =>
        A.person(g, h.x * U, h.y * U + 6, A.WOOD, {
          face: hf.f,
          back: hf.back && !busy,
          walk: m.walk.hero,
          swing: m.swing,
          axe: true,
          load: h.load,
          sway: m.sway,
          dizzy: h.dizzy > 0 ? 1 : 0,
          glad: m.glad,
          time: t,
          rod:
            !busy &&
            !h.load.some((q) => q !== "fish") &&
            !m.walk.hero &&
            s.holes.some((q) => R.openAt(w, q.x, q.y) && Math.hypot(q.x + 0.5 - h.x, q.y + 0.5 - h.y) < 1.4),
          lamp: dark > 0.4,
        }),
    ]);
    s.helpers.forEach((q) => {
      const f = m.face[q.id] ?? { f: 1, back: false },
        hole = q.role === "fisher" && !q.path.length && q.load.length < 4 && !q.busy;
      all.push([
        q.y,
        () =>
          A.person(g, q.x * U, q.y * U + 6, A.WORKER[q.role], {
            face: f.f,
            back: (f.back && !hole) || (q.role === "seller" && q.busy),
            walk: m.walk[q.id],
            swing: q.role === "cutter" && q.tree >= 0 && !q.path.length ? Math.max(0, q.t / 0.62) : 0,
            axe: q.role === "cutter",
            rod: hole,
            load: q.load,
            time: t + q.id.charCodeAt(0),
            lamp: dark > 0.4,
          }),
      ]);
    });
    for (const b of s.bears) {
      const f = m.face["b" + b.id] ?? { f: 1, back: false };
      all.push([
        b.y,
        () => A.bear(g, b.x * U, b.y * U + 8, { face: f.f, walk: m.walk["b" + b.id] ?? 0, mood: b.mood, time: t }),
      ]);
    }
    const shop = R.shopOf(s);
    const here = R.sledgeAt(w);
    if (here) {
      const away = s.t % R.ROUND > R.DAY + R.DUSK,
        x = shop.x + shop.w / 2 + (1 - here) * (away ? 15 : -15),
        y = shop.y - 1.1;
      all.push([
        y,
        () => {
          A.person(
            g,
            (x - 0.1) * U,
            y * U - 10,
            A.lookOf(7),
            { face: 1, time: t, glad: here === 1 ? 1 : 0, lamp: dark > 0.3 },
            0.9,
          );
          A.sledge(g, x * U, y * U + 8, here < 1 && !away ? 0 : 12, here < 1 ? 1 : 0, t);
        },
      ]);
    }
    s.guests.forEach((q, i) => {
      if (!q) return;
      const [x, y] = R.seatAt(shop, i),
        u = Math.min(1, 1 + q.t / 1.4),
        gx = mix(x + (i < 2 ? -7 : 7), x, u),
        gy = y - 0.12;
      all.push([
        gy,
        () => {
          A.person(
            g,
            gx * U,
            gy * U + 8,
            A.lookOf(q.who),
            {
              face: i < 2 ? 1 : -1,
              walk: u < 1 ? t * 11 + i : 0,
              time: t + i,
              glad: q.got >= q.n ? 1 : 0,
              lamp: dark > 0.4 && u < 1,
            },
            0.96,
          );
          if (u < 1) return;
          const bx = gx * U,
            by = gy * U - 62;
          box(g, bx - 18, by - 17, 36, 28, 10);
          done(g, C.cream, 2.2);
          A.good(g, q.want, bx - 5, by - 4, 0.72);
          words(g, figures(q.n - q.got), bx + 10, by + 3, 16, C.ink, 0);
        },
      ]);
    });
  }
  all.sort((a, b) => a[0] - b[0]);
  for (const [, f] of all) f();
  extra?.(g);
  dusk(g, w, v, m, dark, t);
};
/** The night: a dark sheet with holes where there is light. */
const dusk = (g: G, w: R.World, v: View, m: Memo, dark: number, t: number) => {
  if (dark < 0.02) return;
  const { s } = w,
    q = 0.25,
    W = Math.ceil(v.w * q),
    H = Math.ceil(v.h * q);
  if (night.width !== W || night.height !== H) [night.width, night.height] = [W, H];
  const n = night.getContext("2d")!;
  n.globalCompositeOperation = "source-over";
  n.clearRect(0, 0, W, H);
  n.fillStyle = `rgba(22,20,78,${0.6 * dark})`;
  n.fillRect(0, 0, W, H);
  n.globalCompositeOperation = "destination-out";
  const at = (x: number, y: number) => [((x - v.x) * v.k + v.w / 2) * q, ((y - v.y) * v.k + v.h / 2) * q],
    glow: [number, number, number, number][] = [];
  const hole = (x: number, y: number, r: number, a: number) => {
    const [X, Y] = at(x, y),
      z = r * v.k * q,
      o = n.createRadialGradient(X, Y, 0, X, Y, z);
    o.addColorStop(0, `rgba(0,0,0,${a})`);
    o.addColorStop(0.65, `rgba(0,0,0,${a * 0.75})`);
    o.addColorStop(1, "rgba(0,0,0,0)");
    n.fillStyle = o;
    n.fillRect(X - z, Y - z, z * 2, z * 2);
    glow.push([x, y, r, a]);
  };
  for (const f of R.lit(s)) hole(f.mx, f.y + 0.4, R.LIGHT + Math.sin(t * 8) * 0.06, 0.97);
  if (!m.empty) {
    hole(s.hero.x, s.hero.y - 0.4, 2.1, 0.6);
    for (const p of s.helpers) hole(p.x, p.y - 0.4, 1.3, 0.5);
    for (const p of s.houses)
      if (p.kind !== "fire" && p.kind !== "saw" && p.kind !== "float")
        hole(p.x + p.w / 2, p.y + p.h - 0.2, p.kind === "shop" ? 3 : 1.8, 0.6);
  }
  if (m.glow) {
    const last = w.spots[w.c.signs.find((q) => q.last)!.id];
    hole(last[0] + 0.5, last[1] - 1.5, 9 * m.glow, 0.95);
  }
  g.setTransform(v.dpr, 0, 0, v.dpr, 0, 0);
  g.imageSmoothingEnabled = true;
  g.drawImage(night, 0, 0, v.w, v.h);
  g.globalCompositeOperation = "lighter";
  for (const [x, y, r, a] of glow) {
    if (a < 0.9) continue;
    const X = (x - v.x) * v.k + v.w / 2,
      Y = (y - v.y) * v.k + v.h / 2,
      z = r * v.k * 0.8,
      o = g.createRadialGradient(X, Y, 0, X, Y, z);
    o.addColorStop(0, `rgba(255,150,50,${0.26 * dark})`);
    o.addColorStop(1, "rgba(255,120,40,0)");
    g.fillStyle = o;
    g.fillRect(X - z, Y - z, z * 2, z * 2);
  }
  g.globalCompositeOperation = "source-over";
};
