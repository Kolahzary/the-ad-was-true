// The shop around the work: the table, the shelf with everything that is mended, and the large clock at the end.
import type { Box } from "./boxes.ts";
import { C, box as rect, curve, done, line, oval, poly, spot, words, type G } from "./brush.ts";
import { looksOf, mended } from "./dish.ts";
import { machine, settle } from "./engine.ts";
import { window_ } from "./pane.ts";
import { dish } from "./paint.ts";
import { FAR_BANK, LOOKS, face, type Who } from "./people.ts";
import type { Job } from "./things.ts";
import { TINT, wheel } from "./tools.ts";
import { run, teethOf } from "./wheels.ts";

const TAU = Math.PI * 2;
/** The table, drawn once for every size. */
let wood: HTMLCanvasElement | null = null,
  key = "";
export const table = (g: G, w: number, h: number, dpr: number) => {
  const k = `${w},${h},${dpr}`;
  if (!wood || k !== key) {
    key = k;
    wood ??= document.createElement("canvas");
    wood.width = Math.round(w * dpr);
    wood.height = Math.round(h * dpr);
    const e = wood.getContext("2d")!;
    e.setTransform(dpr, 0, 0, dpr, 0, 0);
    e.fillStyle = "#c99a62";
    e.fillRect(0, 0, w, h);
    const plank = 86;
    for (let i = 0; i * plank < h; i++) {
      e.fillStyle = ["#c99a62", "#c2915a", "#cfa26b"][i % 3];
      e.fillRect(0, i * plank, w, plank);
      line(e, [0, i * plank, w, i * plank], "rgba(74,43,20,.45)", 2.5);
      for (let j = 0; j < w / 70; j++) {
        const x = spot(i, j) * w,
          y = i * plank + 12 + spot(j, i + 9) * (plank - 24);
        curve(
          e,
          `M0 0Q${40 + spot(i + j, 3) * 60} ${-5 + spot(j, 5) * 10} ${90 + spot(j, 7) * 120} 0`,
          x,
          y,
          null,
          1.6,
          "rgba(110,66,32,.3)",
        );
      }
      const x = ((spot(i, 21) * 0.8 + 0.1) * w) | 0;
      line(e, [x, i * plank, x, (i + 1) * plank], "rgba(74,43,20,.4)", 2);
    }
    /* the lamp above the table */
    const l = e.createRadialGradient(w / 2, h * 0.45, 20, w / 2, h * 0.45, Math.max(w, h) * 0.75);
    l.addColorStop(0, "rgba(255,240,190,.42)");
    l.addColorStop(0.55, "rgba(255,240,190,0)");
    l.addColorStop(1, "rgba(50,20,30,.42)");
    e.fillStyle = l;
    e.fillRect(0, 0, w, h);
  }
  g.drawImage(wood, 0, 0, w, h);
};
/** The finished thing, as it stands on the shelf: in a square of `s` pixels. */
export const mini = (g: G, job: Job, b: Box, s: number) => {
  g.save();
  g.translate(s / 2, s / 2);
  if (b.kind === "dish" && job.kind === "dish") {
    const l = looksOf(job);
    if (job.too) {
      for (const d of [0, 1]) {
        g.save();
        g.translate((d ? 0.22 : -0.22) * s, (d ? 0.14 : -0.12) * s);
        g.scale(s * 0.27, s * 0.27);
        mended(g, l[d], b.shards, d);
        g.restore();
      }
    } else {
      g.scale(s * 0.44, s * 0.44);
      mended(g, l[0], b.shards);
    }
  } else if (b.kind === "glass") {
    const q = b.window,
      k = (s * 0.86) / Math.max(q.w, q.h);
    g.scale(k, k);
    g.translate(-q.w / 2, -q.h / 2);
    window_(g, q, q.key, true);
  } else if (b.kind === "engine" && job.kind === "engine") {
    const m = b.machine,
      k = (s * 0.92) / (m.h + 0.62),
      teeth = teethOf(m, m.key),
      turn = m.pins.map(() => 0);
    settle(m, teeth, turn, 0.4);
    g.scale(k, k);
    g.translate(-m.w / 2, -(m.h - 0.62) / 2);
    machine(g, m, job.what, job.also, teeth, turn, run(m, teeth), 0.5);
  }
  g.restore();
};
/** The village. Those from the other bank come later. */
const PEOPLE = (Object.keys(LOOKS) as Who[]).filter((w) => !FAR_BANK.includes(w));
/** Twelve o'clock on the square. */
export const noon = (g: G, w: number, h: number, t: number, window: Extract<Box, { kind: "glass" }>["window"]) => {
  const k = Math.min(w / 360, h / 600, 1.7),
    wide = w > h;
  g.fillStyle = "#8fd0ea";
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 5; i++) {
    const x = ((spot(i, 1) * (w + 200) + t * 6) % (w + 200)) - 100,
      y = 40 + spot(i, 2) * h * 0.3;
    for (const [u, v, r] of [
      [-20, 4, 16],
      [0, -4, 22],
      [22, 4, 15],
    ])
      (oval(g, x + u * k, y + v * k, r * k), done(g, "#fff", 0));
  }
  /* houses around the square */
  const ground = h * (wide ? 0.86 : 0.62);
  for (let i = 0; i < 9; i++) {
    const x = (i - 0.6) * w * 0.14,
      a = 60 * k + spot(i, 4) * 60 * k;
    rect(g, x, ground - a, w * 0.13, a + 4, 0);
    done(g, ["#f0b090", "#f6dfae", "#b8c8f0", "#cfe6c4"][i % 4], 3);
    poly(g, [x - 6, ground - a, x + w * 0.065, ground - a - 30 * k, x + w * 0.13 + 6, ground - a]);
    done(g, ["#c8553d", "#7a5a8a", "#a8703a"][i % 3], 3);
  }
  g.fillStyle = "#d9c4a0";
  g.fillRect(0, ground, w, h - ground);
  line(g, [0, ground, w, ground], C.ink, 3);
  g.save();
  g.translate(wide ? w * 0.27 : w / 2, ground + 14 * k);
  const c = wide ? Math.min(k * 1.05, (ground - 10) / 420) : Math.min(k, (ground - 30) / 420);
  g.scale(c, c);
  /* the light of the window on the stones */
  g.save();
  g.globalAlpha = 0.7 * Math.min(1, t / 2);
  g.transform(18, 0, -11, 9, -30, 4);
  for (let i = 0; i < window.want.length; i++) {
    if (window.shut.includes(i)) continue;
    g.fillStyle = ["#fdf6e0", "#ffd42e", "#ee4a4e", "#ff9326", "#3f86e0", "#3fae5c", "#9450cc", "#5b3528"][
      window.want[i]
    ];
    g.fillRect(i % window.w, Math.floor(i / window.w), 1.03, 1.03);
  }
  g.restore();
  /* the clock */
  rect(g, -92, -330, 184, 330, 10);
  done(g, "#a8623a", 5);
  rect(g, -78, -316, 156, 302, 6);
  done(g, "#c98a52", 3);
  poly(g, [-112, -326, 0, -410, 112, -326]);
  done(g, "#c8343f", 5);
  oval(g, 0, -358, 13);
  done(g, C.gold, 3.5);
  g.save();
  g.translate(0, -246);
  g.scale(62, 62);
  dish(g, "plate", "dial");
  g.restore();
  line(g, [0, -246, 0, -286], C.ink, 7);
  line(g, [0, -246, 0, -274], C.ink, 10);
  oval(g, 0, -246, 6);
  done(g, C.gold, 3);
  g.save();
  g.translate(-14 * window.w * 0.5, -170);
  g.scale(14, 14);
  window_(g, window, window.key, true);
  g.restore();
  for (const [x, y, n, a] of [
    [-62, -168, 8, 1],
    [62, -168, 8, -1],
  ]) {
    g.save();
    g.translate(x, y);
    g.scale(28, 28);
    wheel(g, n, t * a, ...TINT.brass);
    g.restore();
  }
  /* two doors, and the way between them */
  for (const s of [-1, 1]) {
    rect(g, s * 54 - 20, -78, 40, 60, [20, 20, 0, 0]);
    done(g, "#3a2440", 3.5);
    curve(g, "M0 0L-14 6V62L0 56Z", s * 54 + (s > 0 ? 20 : -20), -74, "#8a4a2a", 3);
  }
  rect(g, -100, -20, 200, 20, 5);
  done(g, "#f2c14a", 4);
  /* out of the one door and into the other */
  const step = 1.15,
    all: (Who | "you")[] = [...PEOPLE, "you"];
  all.forEach((p, i) => {
    let u = (t - 1.2 - i * step) / 5.2;
    if (t > 30) u = (((t - 1.2 - i * step) % (all.length * step + 2)) + 0) / 5.2;
    if (u < 0 || u > 1) return;
    const x = -54 + 108 * u,
      y = -30 + Math.sin(u * Math.PI) * 10 - Math.abs(Math.sin(t * 5 + i)) * 3,
      r = 17 * Math.min(1, u * 7, (1 - u) * 7);
    if (r < 1) return;
    poly(g, [x - r * 0.6, y + r * 1.6, x + r * 0.6, y + r * 1.6, x, y]);
    done(g, "#f2c14a", 2);
    oval(g, x, y, r);
    done(g, "#fff3d6", 2.4);
    if (p !== "you") face(g, p, x, y, r * 0.94, "glad", t + i);
    else {
      /* the one who mends */
      g.save();
      g.translate(x, y);
      g.scale(r / 50, r / 50);
      oval(g, 0, 4, 30, 33);
      done(g, "#e0a878", 3);
      curve(g, "M-33 -2C-36 -44 36 -44 33 -2C18 -18 -18 -18 -33 -2Z", 0, 0, "#4b2f1c", 3);
      for (const s of [-1, 1]) curve(g, "M-6 2Q0 -6 6 2", s * 12, 4, null, 3);
      curve(g, "M-10 0Q0 10 10 0", 0, 18, null, 3);
      curve(g, "M-26 34H26L34 60H-34Z", 0, 0, "#3f8a70", 3);
      g.restore();
    }
  });
  g.restore();
  /* the village looks on */
  const n = wide ? 6 : 7;
  for (let i = 0; i < n; i++) {
    const x = wide ? w * 0.06 + i * w * 0.075 : ((i + 0.5) * w) / n,
      y = ground + (wide ? 34 : 74) * k + (i % 2) * 12 * k - Math.max(0, Math.sin(t * 4 + i * 2)) * 7 * k;
    face(g, PEOPLE[(i * 2 + 1) % PEOPLE.length], x, y, 22 * k, "glad", t);
  }
};
export { TAU, words };
