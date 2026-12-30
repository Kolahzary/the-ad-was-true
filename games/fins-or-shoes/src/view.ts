// The race on the canvas: where the camera is, and what is drawn in which order.
import * as A from "./art.ts";
import { C, box, curve, done, line, mix, oval, poly, rod, spot, type G } from "./brush.ts";
import type { Mood } from "./people.ts";
import { END, SPEED, STRIPES, UP, type Runner, type Seg, type Tool } from "./rules.ts";

export type Air = "village" | "mountain" | "canyon" | "storm" | "fair" | "coast";
/** What the eye sees of a runner. */
export interface Eye {
  who: number;
  /** Lane: 0 in front. */
  lane: number;
  r: Runner;
  /** Metres run, for the legs. */
  far: number;
  /** How deep it is in the water or how high in the air, in metres, a little behind the truth. */
  dip: number;
  /** World height last time, to fall softly. */
  y: number;
  ghost?: boolean;
  wait?: boolean;
  joy?: boolean;
}
/** Where a runner is, in metres. */
export const spotOf = (segs: Seg[], r: Runner): [number, number] => {
  const s = segs[r.seg],
    u = Math.min(1, r.at / s.n);
  return [mix(s.x, s.x1, u), mix(s.y, s.y1, u)];
};
/** Below the edge without the right thing, on top with it. */
export const dipOf = (segs: Seg[], r: Runner) => {
  const s = segs[r.seg];
  const shape = (a: number, b: number) => Math.max(0, Math.min(1, r.at / a, (s.n - r.at) / b));
  if (s.k === "river") {
    if (r.tool === "fins") return -0.1;
    if (r.tool === "umbrella" || r.tool === "tray") return 0.05;
    return -(A.WET - 0.55) * shape(1.6, 1.4);
  }
  if (s.k === "gap" && !s.way) return r.tool === "umbrella" ? 0.7 * shape(3, 3) : -5.2 * shape(1.4, 0.9);
  if (s.k === "mud" && r.tool !== "fins" && r.tool !== "tray") return -0.42 * shape(1, 1);
  return 0;
};
const SKY: Record<Air, [string, string, string, string, string]> = {
  village: ["#8fd6ff", "#e6f8ff", "#a8dba0", "#8ccb84", "#fff"],
  mountain: ["#7db8ea", "#e4f2ff", "#c4d4ec", "#a6bbdc", "#fff"],
  canyon: ["#ffc27a", "#fff0cf", "#e6a272", "#cf7f5c", "#fff3df"],
  fair: ["#ffb3a1", "#fff1c9", "#c9a5cf", "#a985ba", "#fff6ea"],
  coast: ["#5cc9d6", "#eafbe6", "#8fc7b4", "#5fa99b", "#fff"],
  storm: ["#5d6fae", "#d9b8d8", "#8d86b8", "#6f6aa0", "#cfc6e6"],
};
export interface Camera {
  x: number;
  y: number;
}
export interface Scene {
  segs: Seg[];
  eyes: Eye[];
  cam: Camera;
  time: number;
  air: Air;
  /** The striped ground that the player stands on shines. */
  hot: number;
  /** What the player holds. */
  tool: Tool;
  /** What the player left at the last stall, and at the end of which piece. */
  left?: { t: Tool; seg: number };
}
export const back = (g: G, W: number, H: number, s: { air: Air; cam: Camera; time: number }) => {
  const [a, b, c, d, cloud] = SKY[s.air],
    q = g.createLinearGradient(0, 0, 0, H);
  q.addColorStop(0, a);
  q.addColorStop(0.75, b);
  g.fillStyle = q;
  g.fillRect(0, 0, W, H);
  oval(g, W * 0.8, H * 0.16, 26);
  g.fillStyle = "rgba(255,246,190,.95)";
  g.fill();
  g.fillStyle = cloud;
  for (let i = 0; i < 5; i++) {
    const x = ((((i * 173 - s.cam.x * 3 - s.time * 5) % (W + 200)) + W + 200) % (W + 200)) - 100,
      y = 40 + spot(i, 1) * H * 0.3 + s.cam.y * 1.2;
    for (const [u, v, r] of [
      [-20, 4, 14],
      [0, -5, 20],
      [21, 3, 15],
    ])
      (oval(g, x + u, y + v, r, r * 0.8), g.fill());
  }
  for (const [far, col, high, wide] of [
    [5, c, 0.46, 260],
    [9, d, 0.6, 190],
  ] as const) {
    g.beginPath();
    g.moveTo(0, H);
    const y0 = H * high + s.cam.y * far * 0.3,
      sharp = s.air === "mountain" || s.air === "storm";
    for (let i = -1; i <= W / wide + 2; i++) {
      const n = Math.floor((s.cam.x * far) / wide) + i,
        x = n * wide - s.cam.x * far,
        h = 40 + spot(n, far) * 90;
      if (sharp) (g.lineTo(x, y0 + 50), g.lineTo(x + wide / 2, y0 - h));
      else (g.lineTo(x, y0 + 30), g.quadraticCurveTo(x + wide / 2, y0 - h, x + wide, y0 + 30));
    }
    g.lineTo(W, H);
    g.closePath();
    g.fillStyle = col;
    g.fill();
  }
};
const moodOf = (segs: Seg[], e: Eye): Mood => {
  const v = SPEED[segs[e.r.seg].k][e.r.tool];
  return v < 3 ? "shock" : v > 6.3 ? "glad" : "calm";
};
/** W and H: the size of the picture, M: points per metre. */
export const scene = (g: G, W: number, H: number, M: number, s: Scene) => {
  const { segs, cam } = s,
    p: A.Place = {
      X: (m) => (m - cam.x) * M + W * 0.3,
      Y: (m) => H * 0.62 - (m - cam.y) * M,
      M,
      low: H + 10,
      time: s.time,
    },
    seen = segs.filter((q) => p.X(q.x1) > -90 && p.X(q.x) < W + 90);
  back(g, W, H, s);
  const main = seen.filter((q) => !q.way),
    other = seen.filter((q) => q.way);
  /* beside the road */
  for (const q of main)
    if (q.k === "road" || q.k === "ice" || q.k === "mud")
      for (let i = 0; i * 5.5 + 2 < q.n - 2; i++)
        A.beside(g, p.X(q.x + 2 + i * 5.5), p.Y(q.y) - A.BAND, q.i * 7 + i, s.air === "mountain" || q.k === "ice");
  /* the start and the end */
  if (segs[0].x + 8 > cam.x - 30) {
    const x = p.X(segs[0].x);
    g.fillStyle = "#a8683f";
    g.fillRect(x - 700, p.Y(segs[0].y), 701, H);
    g.fillStyle = "#e6c086";
    g.fillRect(x - 700, p.Y(segs[0].y) - A.BAND, 701, A.BAND);
    line(g, [x - 700, p.Y(segs[0].y), x, p.Y(segs[0].y)], C.ink, 2.8);
    line(g, [x - 700, p.Y(segs[0].y) - A.BAND, x, p.Y(segs[0].y) - A.BAND], C.ink, 2.8);
  }
  for (const q of main) A.ground(g, q, p);
  const last = segs.find((q) => q.next === END && !q.way) ?? segs[segs.length - 1],
    ex = p.X(last.x1),
    ey = p.Y(last.y1);
  if (ex < W + 200) {
    g.fillStyle = "#a8683f";
    g.fillRect(ex - 1, ey, 900, H);
    g.fillStyle = "#e6c086";
    g.fillRect(ex - 1, ey - A.BAND, 900, A.BAND);
    line(g, [ex, ey, ex + 900, ey], C.ink, 2.8);
    line(g, [ex, ey - A.BAND, ex + 900, ey - A.BAND], C.ink, 2.8);
    for (let i = 0; i < 6; i++)
      for (let k = 0; k < 2; k++)
        (box(g, ex + k * 8, ey - A.BAND + i * 5, 8, 5, 0), (g.fillStyle = (i + k) % 2 ? "#fff" : C.ink), g.fill());
    gate(g, ex + 8, ey, s.time);
  }
  for (const q of other) A.ground(g, q, p);
  /* the stripes, and the signs */
  const under = Math.min(STRIPES, 99);
  for (const q of seen) if (q.next !== END) A.stripes(g, q, Math.min(under, q.n * 0.6), { ...p }, s.hot === q.i);
  for (const q of seen)
    if (q.stall) {
      const here = s.left?.seg === q.i;
      A.stall(
        g,
        p.X(q.x1 - Math.min(STRIPES, q.n * 0.6) * 0.5),
        p.Y(q.y1) - A.BAND,
        here ? s.left!.t : q.stall,
        s.hot === q.i,
        s.time,
      );
    }
  for (const q of seen)
    if (q.fork) {
      const x = p.X(q.x1 - Math.min(STRIPES, q.n * 0.6) * 0.5),
        y = p.Y(q.y1) - A.BAND;
      A.fork(g, x, y, q.fork.tool, UP.includes(q.fork.tool), s.tool === q.fork.tool, s.time);
    }
  for (const q of other)
    if (q.under && !segs[q.next]?.way)
      A.geyser(g, p.X(q.x1) + 6, p.Y(q.y1), p.Y(q.next === END ? q.y1 : segs[q.next].y) - 12, s.time);
  /* from the back to the front */
  for (const e of [...s.eyes].sort((a, b) => b.lane - a.lane)) {
    const [mx] = spotOf(segs, e.r),
      seg = segs[e.r.seg],
      x = p.X(mx) + (seg.k === "cliff" && !seg.way ? -9 : seg.k === "lift" ? 14 : 0),
      y = p.Y(e.y + e.dip) - 4 - e.lane * 10;
    if (x < -80 || x > W + 80) continue;
    if (e.dip > -0.2 && !e.ghost && (seg.k === "road" || seg.k === "ice" || seg.k === "wind")) {
      g.fillStyle = "rgba(40,20,50,.25)";
      oval(g, x, y, 16, 4.5);
      g.fill();
    }
    g.save();
    g.translate(x, y);
    g.scale(1.05, 1.05);
    if (seg.k === "down") g.rotate(Math.atan2(seg.y - seg.y1, seg.x1 - seg.x) * 0.8);
    A.runner(g, {
      who: e.who,
      k: e.wait ? "road" : seg.k,
      tool: e.r.next && e.r.tool !== e.r.next ? e.r.tool : e.r.tool,
      far: e.far,
      time: s.time,
      mood: e.wait ? "calm" : moodOf(segs, e),
      stun: e.r.stun > 0,
      ghost: e.ghost,
      wait: e.wait,
      joy: e.joy,
    });
    g.restore();
    if (e.r.boost > 0 && !e.ghost)
      for (let i = 0; i < 3; i++)
        line(
          g,
          [x - 26 - i * 5, y - 16 - i * 15, x - 46 - i * 9 - spot((s.time * 20) | 0, i) * 12, y - 16 - i * 15],
          "#fff",
          3.4,
        );
  }
  for (const q of seen) A.front(g, q, p);
  return p;
};
const gate = (g: G, x: number, y: number, time: number) => {
  for (const [u, v] of [
    [0, -A.BAND],
    [0, 0],
  ])
    rod(g, [x + u, y + v, x + u, y + v - 112], "#e5484d", 6);
  poly(g, [x - 4, y - A.BAND - 112, x + 4, y - 112, x + 4, y - 86, x - 4, y - A.BAND - 86]);
  done(g, "#fff", 2.8);
  for (let i = 0; i < 4; i++) {
    const v = Math.sin(time * 6 + i) * 3;
    curve(g, `M0 0L26 ${7 + v}L0 16Z`, x + 3, y - 108 + i * 18, ["#ffc928", "#4aa8e8", "#e5484d", "#6cc36a"][i], 2.4);
  }
};
