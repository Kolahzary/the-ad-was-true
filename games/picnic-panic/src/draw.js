// Draws the picnic: the cloth, the plates, the food, the ants and the cake.
import { $, figures } from "../../../shared/kit";
import { TAU, clamp, hyp, lerp } from "../../../shared/maths.ts";
import { c, cv, decals, flies, parts, rnd, ui } from "./effects.js";
import {
  AIR,
  BUGS,
  CAKE,
  G,
  H,
  MAXLV,
  PLATES,
  T,
  W,
  WAYS,
  first,
  place,
  stat,
  there,
  top,
  upCost,
  waveOf,
} from "./rules.js";
import { at, round } from "./trails.js";

/* ---------- drawing ---------- */
/* the board in the window: its scale and place, and the sharpness of the screen */
let S = 1,
  OX = 0,
  OY = 0,
  DPR = 1,
  bg;
const INK = "#3b1d0f";
const el = (g, x, y, rx, ry, col, rot = 0) => {
  g.fillStyle = col;
  g.beginPath();
  g.ellipse(x, y, rx, ry, rot, 0, TAU);
  g.fill();
};
const rr = (g, x, y, w, h, r, col) => {
  g.fillStyle = col;
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fill();
};
const poly = (g, pts, col) => {
  g.fillStyle = col;
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  g.fill();
};
const line = (g, pts, col, w) => {
  g.strokeStyle = col;
  g.lineWidth = w;
  g.lineCap = g.lineJoin = "round";
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.stroke();
};
const face = (g, x, y, look, mad) => {
  const dx = Math.cos(look) * 1.7,
    dy = Math.sin(look) * 1.7;
  for (const s of [-1, 1]) {
    el(g, x + s * 5.2, y, 4.6, 5.2, "#fff");
    el(g, x + s * 5.2 + dx, y + dy, 2.3, 2.7, INK);
  }
  if (mad)
    (line(
      g,
      [
        [x - 10, y - 7],
        [x - 2, y - 4],
      ],
      INK,
      2.2,
    ),
      line(
        g,
        [
          [x + 10, y - 7],
          [x + 2, y - 4],
        ],
        INK,
        2.2,
      ));
  g.strokeStyle = INK;
  g.lineWidth = 1.8;
  g.beginPath();
  g.arc(x, y + 6.5, 3, 0.2, Math.PI - 0.2);
  g.stroke();
};
const outline = (g, path, col) => {
  g.fillStyle = col;
  path();
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = 2.6;
  g.lineJoin = "round";
  g.stroke();
};
const KERN = [
  [-13, -38, 7],
  [13, -38, 7],
  [-6, -43, 8],
  [7, -44, 8],
  [0, -38, 8],
  [-1, -50, 6],
];
const tower = (g, type, lv, look = 0, rec = 0, pop = 0, wob = 0) => {
  g.save();
  const s = 0.92 + 0.065 * lv;
  g.scale(s * (1 + rec * 0.12 + pop * 0.35), s * (1 - rec * 0.14 + pop * 0.35));
  g.rotate(Math.cos(look) * (0.13 + rec * 0.1) + wob);
  if (type == "ketchup" || type == "mustard") {
    const k = type == "ketchup",
      a = k ? "#e8402f" : "#ffcb22",
      d = k ? "#b3261b" : "#dd9a0c",
      w = k ? 13 : 11.5,
      h = k ? 32 : 37;
    outline(
      g,
      () => {
        g.beginPath();
        g.moveTo(-4, -h - 6);
        g.lineTo(-1.8, -h - (k ? 17 : 23));
        g.lineTo(1.8, -h - (k ? 17 : 23));
        g.lineTo(4, -h - 6);
        g.closePath();
      },
      k ? "#fff" : "#a3541a",
    );
    outline(
      g,
      () => {
        g.beginPath();
        g.roundRect(-8, -h - 8, 16, 8, 3);
      },
      k ? "#f3e6d8" : "#7c3c10",
    );
    const body = () => {
      g.beginPath();
      g.roundRect(-w, -h, 2 * w, h + 4, [9, 9, 7, 7]);
    };
    outline(g, body, a);
    g.save();
    body();
    g.clip();
    g.fillStyle = d;
    g.fillRect(w - 6, -h, 8, h + 6);
    g.fillStyle = "rgba(255,255,255,.5)";
    g.fillRect(-w + 3, -h + 4, 3, h - 14);
    rr(g, -w - 2, -12, 2 * w + 4, 10, 0, "#fff5df");
    el(g, 0, -7, 3.6, 3.4, k ? "#e23a2e" : "#e9a60e");
    if (k) el(g, 0, -10.5, 2.4, 1.1, "#3fa535");
    g.restore();
    face(g, 0, -h + 10, look, 1);
  }
  if (type == "popcorn") {
    for (const [x, y, r] of KERN) {
      el(g, x, y - rec * 7, r + 1.4, r + 1.2, INK);
    }
    for (const [x, y, r] of KERN) {
      el(g, x, y - rec * 7, r, r, "#ffeab0");
      el(g, x - 1.5, y - 1.5 - rec * 7, r * 0.62, r * 0.6, "#fffaf0");
    }
    const b = () => {
      g.beginPath();
      g.moveTo(-17, -34);
      g.lineTo(17, -34);
      g.lineTo(12.5, 4);
      g.lineTo(-12.5, 4);
      g.closePath();
    };
    outline(g, b, "#fff");
    g.save();
    b();
    g.clip();
    for (let i = -2; i <= 2; i += 2)
      poly(
        g,
        [
          [i * 6.8 - 3.4, -34],
          [i * 6.8 + 3.4, -34],
          [i * 5 + 2.6, 4],
          [i * 5 - 2.6, 4],
        ],
        "#e23a2e",
      );
    g.fillStyle = "rgba(60,20,10,.16)";
    g.fillRect(8, -34, 12, 40);
    g.restore();
    b();
    g.stroke();
    el(g, 0, -17, 12.5, 10, "#fff");
    face(g, 0, -19, look, 1);
  }
  if (type == "slushie") {
    line(
      g,
      [
        [5, -30],
        [11, -58],
        [18, -60],
      ],
      INK,
      6.4,
    );
    line(
      g,
      [
        [5, -30],
        [11, -58],
        [18, -60],
      ],
      "#e23a2e",
      3.4,
    );
    outline(
      g,
      () => {
        g.beginPath();
        g.arc(0, -34, 15, Math.PI, 0);
        g.closePath();
      },
      "#7fdcff",
    );
    el(g, -5, -41, 4, 3, "#d8f6ff", -0.5);
    const b = () => {
      g.beginPath();
      g.moveTo(-15.5, -34);
      g.lineTo(15.5, -34);
      g.lineTo(11, 4);
      g.lineTo(-11, 4);
      g.closePath();
    };
    outline(g, b, "#2fa9dc");
    g.save();
    b();
    g.clip();
    g.fillStyle = "#1c84b8";
    g.fillRect(7, -34, 10, 40);
    g.fillStyle = "rgba(255,255,255,.45)";
    g.fillRect(-12, -30, 3, 26);
    g.restore();
    outline(
      g,
      () => {
        g.beginPath();
        g.roundRect(-18, -37, 36, 6, 3);
      },
      "#fff",
    );
    face(g, 0, -20, look);
  }
  if (lv >= MAXLV) {
    const y = type == "popcorn" ? -58 : type == "slushie" ? -50 : type == "mustard" ? -61 : -50;
    outline(
      g,
      () => {
        g.beginPath();
        [
          [-9, y],
          [-10, y - 11],
          [-4, y - 6],
          [0, y - 13],
          [4, y - 6],
          [10, y - 11],
          [9, y],
        ].forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b)));
        g.closePath();
      },
      "#ffc935",
    );
  }
  g.restore();
};
const slice = (g, x, y, s = 1) => {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  outline(
    g,
    () => {
      g.beginPath();
      g.moveTo(-12, -6);
      g.lineTo(11, -10);
      g.lineTo(13, -4);
      g.lineTo(13, 7);
      g.lineTo(-12, 7);
      g.closePath();
    },
    "#f6cf86",
  );
  g.fillStyle = "#ff7f9c";
  g.fillRect(-11, -0.5, 23, 3);
  poly(
    g,
    [
      [-12, -6],
      [11, -10.5],
      [13, -4],
      [13, -3],
    ],
    "#fff",
  );
  el(g, 7, -11, 4, 3.6, "#e23a2e");
  g.restore();
};
const cake = (g, n, [x, y] = [CAKE.x, CAKE.y]) => {
  el(g, x + 4, y + 10, 62, 28, "rgba(30,50,90,.28)");
  el(g, x, y + 4, 60, 27, "#c9d4e2");
  el(g, x, y, 60, 27, "#fff");
  el(g, x, y, 50, 21, "#e6edf5");
  const rx = 45,
    ry = 20,
    h = 32,
    N = 10,
    order = [...Array(N).keys()].sort((a, b) => Math.sin(((a + 0.5) / N) * TAU) - Math.sin(((b + 0.5) / N) * TAU)),
    rank = [...Array(N).keys()].sort(
      (a, b) => Math.cos(((b + 0.5) / N) * TAU - 0.5) - Math.cos(((a + 0.5) / N) * TAU - 0.5),
    );
  const gone = new Set(rank.slice(0, N - n)),
    pt = (a, k = 1) => [x + Math.cos(a) * rx * k, y - 1 + Math.sin(a) * ry * k],
    up = ([a, b], k = h) => [a, b - k];
  for (const i of order) {
    if (gone.has(i)) continue;
    const a = (i / N) * TAU,
      b = ((i + 1) / N) * TAU,
      o = [x, y - 1],
      A = pt(a),
      B = pt(b);
    for (const E of [A, B]) {
      poly(g, [o, E, up(E), up(o)], "#f3c678");
      poly(g, [up(o, 13), up(E, 13), up(E, 18), up(o, 18)], "#ff7f9c");
    }
    g.fillStyle = "#ffc4d2";
    g.beginPath();
    g.ellipse(x, y - 1, rx, ry, 0, a, b);
    g.ellipse(x, y - 1 - h, rx, ry, 0, b, a, true);
    g.closePath();
    g.fill();
    g.fillStyle = "#ff9fb6";
    g.beginPath();
    g.ellipse(x, y - 1, rx, ry, 0, a, b);
    g.ellipse(x, y - 7, rx, ry, 0, b, a, true);
    g.closePath();
    g.fill();
    g.fillStyle = "#fffaf2";
    g.beginPath();
    g.moveTo(x, y - 1 - h);
    g.ellipse(x, y - 1 - h, rx, ry, 0, a, b);
    g.closePath();
    g.fill();
    g.strokeStyle = "#f3dccb";
    g.lineWidth = 1.2;
    g.stroke();
    const m = (a + b) / 2,
      [sx, sy] = up(pt(m, 0.72));
    el(g, sx + 1, sy + 1, 5, 3.5, "#f0d6c4");
    el(g, sx, sy - 3, 4.6, 5, "#e23a2e");
    el(g, sx - 1.4, sy - 4.5, 1.3, 1.5, "#ff8d80");
    el(g, sx, sy - 7.5, 3, 1.3, "#3fa535");
  }
};
const legs = (g, n, len, ph, w, col) => {
  for (let i = 0; i < n; i++)
    for (const s of [-1, 1]) {
      const x = (i - (n - 1) / 2) * len * 0.5,
        k = Math.sin(ph + i * 2 + (s > 0 ? Math.PI : 0)) * len * 0.28;
      line(
        g,
        [
          [x, 0],
          [x + k * 0.5, s * len * 0.62],
          [x + k, s * len],
        ],
        col,
        w,
      );
    }
};
/** The umbrella, a little turned to us, so that one sees who walks under it. */
const brolly = (g, x, y, s = 1) => {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  line(
    g,
    [
      [0, 20],
      [0, -8],
    ],
    INK,
    3.4,
  );
  /* six pieces, from the tip to the edge, and the edge hangs in little bows */
  const X = [-30, -21, -8, 8, 21, 30],
    path = () => {
      g.beginPath();
      g.moveTo(-30, 4);
      g.quadraticCurveTo(-26, -24, 0, -26);
      g.quadraticCurveTo(26, -24, 30, 4);
      for (let i = 4; i >= 0; i--) g.quadraticCurveTo((X[i] + X[i + 1]) / 2, -3, X[i], 4);
      g.closePath();
    };
  outline(g, path, "#3f8fe0");
  g.save();
  path();
  g.clip();
  g.fillStyle = "#fff";
  for (const i of [0, 2, 4]) {
    g.beginPath();
    g.moveTo(0, -26);
    g.quadraticCurveTo(X[i] * 0.95, -20, X[i], 6);
    g.lineTo(X[i + 1], 6);
    g.quadraticCurveTo(X[i + 1] * 0.95, -20, 0, -26);
    g.fill();
  }
  g.restore();
  el(g, 0, -27, 2.6, 3.4, INK);
  g.restore();
};
/** The high cake stand. Whoever stands on it is drawn so much higher. */
const UP = 17;
const stand = (g, x, y) => {
  el(g, x + 4, y + 13, 30, 12, "rgba(24,54,100,.28)");
  outline(
    g,
    () => {
      g.beginPath();
      g.moveTo(x - 20, y + 14);
      g.quadraticCurveTo(x - 4, y + 10, x - 5, y - 4);
      g.lineTo(x + 5, y - 4);
      g.quadraticCurveTo(x + 4, y + 10, x + 20, y + 14);
      g.quadraticCurveTo(x, y + 21, x - 20, y + 14);
      g.closePath();
    },
    "#ff9fb6",
  );
  el(g, x, y - UP + 7, 34, 18, INK);
  el(g, x, y - UP + 6, 32, 16.5, "#ff7f9c");
  el(g, x, y - UP + 3, 32, 16.5, "#ffd3de");
  el(g, x, y - UP + 3, 24, 11.5, "#fff");
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU;
    el(g, x + Math.cos(a) * 28, y - UP + 3 + Math.sin(a) * 14, 2, 1.5, "#ff7f9c");
  }
};
const bug = (g, b) => {
  const t = G.t,
    ph = t * b.sp * (b.chill > 0 ? b.slow : 1) * 0.28 + b.ph,
    mv = b.stun > 0 ? 0 : 1;
  g.save();
  g.translate(b.x, b.y);
  if (b.type == "raccoon") {
    raccoon(g, b, ph * 0.55 * mv);
  } else {
    if (b.k.fly) {
      el(g, 0, 14, 11, 5, "rgba(60,30,0,.25)");
      g.translate(0, -16 + Math.sin(t * 7 + b.ph) * 3);
    } else el(g, 2, 4, b.k.r * 1.15, b.k.r * 0.75, "rgba(110,55,0,.35)", b.a);
    g.rotate(b.a + (b.stun > 0 ? Math.sin(t * 40) * 0.2 : 0));
    if (b.type == "ant" || b.type == "runner") {
      const r = b.type == "runner",
        a = r ? "#c8371f" : "#54290f",
        l = r ? "#f0694a" : "#8a5029";
      if (r) g.scale(1.05, 0.86);
      legs(g, 3, 12, ph * mv, 2, INK);
      line(
        g,
        [
          [9, -2],
          [14, -7],
          [18, -6],
        ],
        INK,
        1.6,
      );
      line(
        g,
        [
          [9, 2],
          [14, 7],
          [18, 6],
        ],
        INK,
        1.6,
      );
      el(g, -9, 0, 8.5, 6.8, INK);
      el(g, -9, 0, 7.2, 5.6, a);
      el(g, -10, -2, 3.6, 2, l);
      el(g, 0, 0, 4.6, 4, a);
      el(g, 8, 0, 6.2, 5.9, INK);
      el(g, 8, 0, 5.1, 4.9, a);
      for (const s of [-1, 1]) {
        el(g, 10.5, s * 3, 2.5, 2.4, "#fff");
        el(g, 11.5, s * 3, 1.2, 1.3, INK);
      }
    }
    if (b.type == "brolly") {
      legs(g, 3, 15, ph * mv, 2.4, INK);
      el(g, 11, 0, 6.5, 6.8, INK);
      el(g, 11, 0, 5.3, 5.6, "#4a7d3a");
      el(g, -2, 0, 13.5, 11.5, INK);
      el(g, -2, 0, 12, 10, "#7cc35a");
      for (const x of [-9, -3, 3])
        line(
          g,
          [
            [x, -8.5 + Math.abs(x + 2) * 0.35],
            [x, 8.5 - Math.abs(x + 2) * 0.35],
          ],
          "#4a7d3a",
          2,
        );
      for (const s of [-1, 1]) {
        el(g, 13.5, s * 3.2, 2.5, 2.4, "#fff");
        el(g, 14.6, s * 3.2, 1.2, 1.3, INK);
      }
      /* shut: under his arm */
      if (!b.cover) {
        line(
          g,
          [
            [-17, 9],
            [12, 12],
          ],
          INK,
          7,
        );
        line(
          g,
          [
            [-15, 9.2],
            [6, 11.4],
          ],
          "#3f8fe0",
          4,
        );
      }
    }
    if (b.type == "beetle" || b.type == "stag") {
      const m = b.type == "stag";
      if (m) g.scale(1.9, 1.9);
      legs(g, 3, 17, ph * mv, 2.6, INK);
      if (m)
        for (const s of [-1, 1]) {
          g.strokeStyle = INK;
          g.lineWidth = 4;
          g.beginPath();
          g.arc(20, s * 6, 8, s > 0 ? -0.4 : 0.4, s > 0 ? -3.4 : 3.4, s > 0);
          g.stroke();
        }
      el(g, 12, 0, 7, 7.5, INK);
      for (const s of [-1, 1]) {
        el(g, 15, s * 3.4, 2.6, 2.5, "#fff");
        el(g, 16.2, s * 3.4, 1.3, 1.4, INK);
      }
      el(g, -2, 0, 15.5, 12.5, INK);
      el(g, -2, 0, 13.8, 10.9, m ? "#9c2747" : "#6c43b4");
      g.save();
      g.beginPath();
      g.ellipse(-2, 0, 13.8, 10.9, 0, 0, TAU);
      g.clip();
      g.fillStyle = m ? "#74163a" : "#4d2c8c";
      g.fillRect(-20, 3, 40, 10);
      g.restore();
      line(
        g,
        [
          [-15, 0],
          [11, 0],
        ],
        INK,
        1.8,
      );
      el(g, -4, -5.5, 5, 2.2, m ? "#e2718c" : "#ab8bea");
      el(g, -7, 5, 2.2, 2, m ? "#ffc935" : "#ab8bea");
      el(g, 3, 5.5, 1.8, 1.7, m ? "#ffc935" : "#ab8bea");
    }
    if (b.type == "wasp") {
      const f = Math.sin(t * 60 + b.ph) * 0.4;
      el(g, -2, -9, 11, 5, "rgba(235,248,255,.85)", -0.7 + f);
      el(g, -2, 9, 11, 5, "rgba(235,248,255,.85)", 0.7 - f);
      poly(
        g,
        [
          [-15, -2.5],
          [-22, 0],
          [-15, 2.5],
        ],
        INK,
      );
      el(g, -5, 0, 12, 7.6, INK);
      el(g, -5, 0, 10.6, 6.3, "#ffc81f");
      g.save();
      g.beginPath();
      g.ellipse(-5, 0, 10.6, 6.3, 0, 0, TAU);
      g.clip();
      g.fillStyle = INK;
      for (const x of [-13, -7.5, -2]) g.fillRect(x, -8, 2.8, 16);
      g.restore();
      el(g, 8, 0, 6, 6, INK);
      el(g, 8, 0, 4.8, 4.8, "#ffc81f");
      for (const s of [-1, 1]) {
        el(g, 10.5, s * 2.9, 2.4, 2.3, "#fff");
        el(g, 11.4, s * 2.9, 1.2, 1.2, INK);
      }
    }
    if (b.hit > 0) {
      g.globalAlpha = 0.55;
      el(g, 0, 0, b.k.r * 1.3, b.k.r * 0.85, "#fff");
      g.globalAlpha = 1;
    }
    if (b.chill > 0 && !b.k.fly) {
      g.globalAlpha = 0.4;
      el(g, 0, 0, b.k.r * 1.35, b.k.r, "#54c8f0");
      g.globalAlpha = 1;
    }
    g.rotate(-(b.a + (b.stun > 0 ? Math.sin(t * 40) * 0.2 : 0)));
  }
  const top = b.type == "raccoon" ? -66 : -b.k.r - 9;
  if (b.carry && b.type != "raccoon")
    for (let i = 0; i < b.carry; i++) slice(g, 0, -15 - i * 10 + Math.sin(t * 12) * 1.5, 0.95);
  if (b.burn > 0) el(g, rnd(-6, 6), -8, 3, 4.5, "#ff8a1f");
  if (b.hp < b.max - 0.1 && !b.k.boss) {
    const w = b.k.boss ? 54 : b.k.r * 2,
      y = top - (b.carry && b.type != "raccoon" ? 22 : 0);
    rr(g, -w / 2 - 2, y - 2, w + 4, b.k.boss ? 11 : 7.5, 4, INK);
    rr(g, -w / 2, y, Math.max(2, (w * b.hp) / b.max), b.k.boss ? 7 : 3.5, 2.5, b.carry ? "#ff5a4a" : "#7be04f");
  }
  g.restore();
};
const raccoon = (g, b, ph) => {
  const s = Math.sin(ph),
    face = Math.cos(b.a) < -0.3 ? -1 : 1;
  el(g, 0, 6, 32, 12, "rgba(110,55,0,.35)");
  g.save();
  g.scale(face, 1);
  g.translate(0, -Math.abs(s) * 5);
  g.rotate(s * 0.06);
  for (let i = 6; i >= 0; i--)
    el(
      g,
      -20 - i * 4.5,
      -8 - i * 3.4 + Math.sin(ph + i * 0.4) * 2,
      8.5 - i * 0.3,
      8 - i * 0.3,
      i % 2 ? "#4a4d57" : "#a4a8b3",
    );
  el(g, -10, 2 + Math.max(0, s) * -4, 8, 5, INK);
  el(g, 10, 2 + Math.max(0, -s) * -4, 8, 5, INK);
  el(g, 0, -16, 23, 22, INK);
  el(g, 0, -16, 21, 20, "#8f939f");
  el(g, 2, -12, 13, 14, "#d5d8df");
  const up = b.carry ? 1 : 0;
  for (const k of [-1, 1]) {
    line(
      g,
      [
        [k * 17, -22],
        [k * (up ? 22 : 27), up ? -40 : -12 + s * 3 * k],
      ],
      INK,
      11,
    );
    line(
      g,
      [
        [k * 17, -22],
        [k * (up ? 22 : 27), up ? -40 : -12 + s * 3 * k],
      ],
      "#777b87",
      7,
    );
  }
  for (const k of [-1, 1]) {
    el(g, k * 16, -57, 8, 9, INK);
    el(g, k * 16, -57, 6, 7, "#8f939f");
    el(g, k * 16, -56, 3.2, 4, "#f0b9b9");
  }
  el(g, 0, -42, 25, 20, INK);
  el(g, 0, -42, 23, 18, "#a4a8b3");
  el(g, 0, -33, 12, 8, "#f1f2f5");
  el(g, -10, -43, 10, 7, "#33353d", 0.35);
  el(g, 10, -43, 10, 7, "#33353d", -0.35);
  for (const k of [-1, 1]) {
    el(g, k * 9, -44, 4.2, 4.6, "#fff");
    el(g, k * 9 + 1.4, -43.5, 2.2, 2.5, INK);
  }
  el(g, 1, -36, 4, 3, INK);
  line(
    g,
    [
      [-4, -30],
      [1, -28.5],
      [6, -31],
    ],
    INK,
    2,
  );
  poly(
    g,
    [
      [-17, -26],
      [17, -26],
      [3, -12],
    ],
    "#e23a2e",
  );
  el(g, -6, -23.5, 1.6, 1.6, "#fff");
  el(g, 5, -23, 1.6, 1.6, "#fff");
  el(g, 1, -18, 1.5, 1.5, "#fff");
  if (b.hit > 0) {
    g.globalAlpha = 0.4;
    el(g, 0, -28, 24, 32, "#fff");
    g.globalAlpha = 1;
  }
  if (b.chill > 0) {
    g.globalAlpha = 0.3;
    el(g, 0, -28, 26, 34, "#54c8f0");
    g.globalAlpha = 1;
  }
  g.restore();
  if (b.carry)
    for (let i = 0; i < b.carry; i++) slice(g, (i - (b.carry - 1) / 2) * 15, -72 - Math.abs(s) * 5 - (i % 2) * 7, 1);
};
const hand = (g, x, y, press) => {
  g.save();
  g.translate(x, y);
  g.scale(1 - press * 0.12, 1 - press * 0.12);
  g.rotate(-0.35);
  outline(
    g,
    () => {
      g.beginPath();
      g.moveTo(-6, 2);
      g.quadraticCurveTo(-6, -5, 0, -5);
      g.quadraticCurveTo(6, -5, 6, 2);
      g.lineTo(6, 20);
      g.quadraticCurveTo(13, 16, 15, 22);
      g.quadraticCurveTo(22, 18, 24, 25);
      g.quadraticCurveTo(31, 23, 31, 31);
      g.lineTo(30, 46);
      g.quadraticCurveTo(28, 58, 16, 58);
      g.lineTo(8, 58);
      g.quadraticCurveTo(0, 57, -5, 47);
      g.lineTo(-15, 33);
      g.quadraticCurveTo(-15, 25, -6, 29);
      g.closePath();
    },
    "#fff",
  );
  line(
    g,
    [
      [15, 24],
      [15, 34],
    ],
    INK,
    2,
  );
  line(
    g,
    [
      [24, 27],
      [24, 36],
    ],
    INK,
    2,
  );
  g.restore();
};
const sodaCan = (g, k = 0) => {
  g.save();
  g.rotate(Math.sin(ui.t * 30) * 0.06 * k);
  outline(
    g,
    () => {
      g.beginPath();
      g.moveTo(-6, -52);
      g.lineTo(6, -52);
      g.lineTo(7, -38);
      g.quadraticCurveTo(15, -32, 15, -22);
      g.lineTo(14, 2);
      g.lineTo(-14, 2);
      g.lineTo(-15, -22);
      g.quadraticCurveTo(-15, -32, -7, -38);
      g.closePath();
    },
    "#8a4216",
  );
  rr(g, -14, -24, 28, 16, 0, "#fff");
  el(g, 0, -16, 6, 6, "#e8662a");
  outline(
    g,
    () => {
      g.beginPath();
      g.roundRect(-7.5, -57, 15, 7, 2);
    },
    "#e23a2e",
  );
  el(g, -9, -28, 2, 5, "rgba(255,255,255,.5)");
  g.restore();
};
const TITLE = '"Lilita One","Arial Rounded MT Bold",sans-serif';
const label = (g, s, x, y, size, col, a = "center") => {
  g.font = `${size}px ${TITLE}`;
  g.textAlign = a;
  g.textBaseline = "middle";
  g.lineJoin = "round";
  g.lineWidth = size * 0.26;
  g.strokeStyle = INK;
  g.strokeText(s, x, y);
  g.fillStyle = col;
  g.fillText(s, x, y);
};

/* drops of honey beside the first trail */
const DROPS = [
  [30, 137, 7],
  [386, 170, 9],
  [388, 440, 7],
  [33, 300, 8],
  [320, 592, 6],
  [200, 268, 6],
];
const paintBg = () => {
  bg = document.createElement("canvas");
  bg.width = cv.width;
  bg.height = cv.height;
  const g = bg.getContext("2d");
  g.setTransform(S * DPR, 0, 0, S * DPR, OX * DPR, OY * DPR);
  const x0 = -OX / S - 5,
    y0 = -OY / S - 5,
    x1 = x0 + innerWidth / S + 10,
    y1 = y0 + innerHeight / S + 10;
  let q = 7;
  const r = () => (q = (q * 16807) % 2147483647) / 2147483647;
  const gr = g.createLinearGradient(0, y0, 0, y1);
  gr.addColorStop(0, "#86c750");
  gr.addColorStop(1, "#5da63a");
  g.fillStyle = gr;
  g.fillRect(x0, y0, x1 - x0, y1 - y0);
  if (x0 < -190 || x1 > 610)
    for (let i = 0; i < 900; i++) {
      const x = lerp(-1300, 1700, r()),
        y = lerp(-200, 1100, r());
      g.strokeStyle = r() < 0.5 ? "#4c9230" : "#9ad862";
      g.lineWidth = 2.5;
      g.lineCap = "round";
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + 2, y - 6, x + r() * 10 - 5, y - 13);
      g.stroke();
      if (i % 14 == 0) {
        for (let k = 0; k < 6; k++) el(g, x + Math.cos(k * 1.05) * 6, y + Math.sin(k * 1.05) * 6, 3.8, 3.8, "#fff");
        el(g, x, y, 3.6, 3.6, "#ffc935");
      }
    }
  const L = -190,
    Q = 610;
  g.fillStyle = "rgba(20,60,10,.3)";
  g.fillRect(L + 8, y0, Q - L + 6, y1 - y0);
  g.fillStyle = "#f4f9fd";
  g.fillRect(L, y0, Q - L, y1 - y0);
  g.fillStyle = "rgba(54,136,206,.42)";
  for (let x = L; x < Q; x += 50) g.fillRect(x, y0, 25, y1 - y0);
  for (let y = -250; y < y1; y += 50) g.fillRect(L, y, Q - L, 25);
  g.fillStyle = "rgba(255,255,255,.7)";
  g.fillRect(L, y0, 5, y1 - y0);
  g.fillRect(Q - 5, y0, 5, y1 - y0);
  // props around the board
  const sh = "rgba(24,54,100,.25)";
  el(g, -92, 352, 58, 26, sh);
  poly(
    g,
    [
      [-150, 330],
      [-34, 330],
      [-92, 240],
    ],
    "#2f8f3a",
  );
  poly(
    g,
    [
      [-143, 326],
      [-41, 326],
      [-92, 247],
    ],
    "#f1f6df",
  );
  poly(
    g,
    [
      [-136, 322],
      [-48, 322],
      [-92, 254],
    ],
    "#f0473c",
  );
  for (const [a, b] of [
    [-92, 280],
    [-108, 304],
    [-76, 304],
    [-92, 312],
  ])
    el(g, a, b, 2.6, 4, INK);
  rr(g, -168, 560, 140, 86, 14, sh);
  rr(g, -172, 548, 140, 86, 14, "#a9662c");
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 7; j++) rr(g, -168 + j * 19.5, 553 + i * 20, 17, 17, 4, (i + j) % 2 ? "#c98544" : "#d99a58");
  g.strokeStyle = "#8a5122";
  g.lineWidth = 9;
  g.beginPath();
  g.ellipse(-102, 550, 56, 48, 0, Math.PI, 0);
  g.stroke();
  rr(g, -178, 540, 152, 16, 8, "#8a5122");
  poly(
    g,
    [
      [-160, 540],
      [-60, 540],
      [-76, 592],
      [-108, 572],
      [-134, 600],
    ],
    "#fff",
  );
  poly(
    g,
    [
      [-160, 540],
      [-60, 540],
      [-68, 562],
      [-156, 556],
    ],
    "#e8eef4",
  );
  el(g, 512, 300, 44, 18, sh);
  poly(
    g,
    [
      [482, 212],
      [542, 212],
      [534, 298],
      [490, 298],
    ],
    "rgba(255,255,255,.75)",
  );
  poly(
    g,
    [
      [485, 230],
      [539, 230],
      [533, 294],
      [491, 294],
    ],
    "#ffd84a",
  );
  el(g, 512, 230, 27, 8, "#ffe88c");
  el(g, 526, 224, 16, 15, "#ffc935");
  el(g, 526, 224, 12, 11, "#fff3b0");
  line(
    g,
    [
      [504, 246],
      [494, 186],
    ],
    "#e23a2e",
    6,
  );
  /* the glasses lie where some tables have their back door */
  if (!WAYS[0].out) {
    for (const s of [0, 1]) {
      el(g, 486 + s * 50, 560, 22, 18, sh);
      el(g, 484 + s * 50, 552, 22, 18, INK);
      el(g, 484 + s * 50, 552, 17, 13, "#2b6f8a");
      el(g, 478 + s * 50, 547, 6, 3, "#9ad5e6", -0.5);
    }
    line(
      g,
      [
        [504, 548],
        [514, 548],
      ],
      INK,
      6,
    );
    line(
      g,
      [
        [463, 546],
        [446, 520],
      ],
      INK,
      5,
    );
    line(
      g,
      [
        [556, 546],
        [574, 520],
      ],
      INK,
      5,
    );
  }
  // the way out through the back door: crumbs, no honey
  for (const w of new Set(
    WAYS.map((w) => w.out)
      .filter(Boolean)
      .map((o) => JSON.stringify(o.line)),
  )) {
    const pts = JSON.parse(w);
    line(g, pts, "rgba(24,54,100,.2)", 46);
    line(g, pts, "#dfe7ef", 40);
    g.save();
    g.setLineDash([2, 17]);
    line(g, pts, "#c98544", 7);
    g.lineDashOffset = 8;
    line(
      g,
      pts.map(([x, y]) => [x + 7, y + 8]),
      "#e0a868",
      5,
    );
    g.restore();
  }
  /* wasps fly where nothing leads them, so on the other tables their line is drawn */
  if (!first())
    for (const p of AIR) {
      g.save();
      g.setLineDash([3, 15]);
      line(g, p.p, "rgba(59,29,15,.5)", 6);
      line(g, p.p, "#ffd84a", 3.5);
      g.restore();
    }
  // honey jars and trails
  const tr = (w, col, dy = 0) => {
    g.strokeStyle = col;
    g.lineWidth = w;
    g.lineCap = g.lineJoin = "round";
    g.beginPath();
    for (const { in: t } of WAYS) t.line.forEach(([x, y], i) => (i ? g.lineTo(x, y + dy) : g.moveTo(x, y + dy)));
    g.stroke();
  };
  tr(52, "rgba(24,54,100,.22)", 7);
  tr(50, "#b8660a", 2);
  tr(45, "#f0a01c");
  tr(32, "#f9b935");
  g.save();
  g.setLineDash([26, 60, 8, 40]);
  g.lineDashOffset = 10;
  tr(5, "rgba(255,240,180,.85)", -12);
  g.restore();
  for (const [x, y, rr2] of first() ? DROPS : []) {
    el(g, x, y + 2, rr2, rr2 * 0.8, "#b8660a");
    el(g, x, y, rr2, rr2 * 0.8, "#f0a01c");
    el(g, x - 2, y - 2, rr2 * 0.35, rr2 * 0.25, "#fff0b4");
  }
  for (const k of new Set(WAYS.map((w) => w.in.line[0].join()))) {
    const [x, y] = k.split(",").map(Number);
    g.save();
    g.translate(x < W / 2 ? 0 : W, y - 105);
    if (x > W / 2) g.scale(-1, 1);
    el(g, -104, 126, 62, 22, sh);
    rr(g, -160, 66, 96, 76, 20, "#c9760c");
    rr(g, -156, 70, 88, 66, 18, "#f5ab26");
    rr(g, -150, 74, 60, 12, 6, "rgba(255,255,255,.55)");
    rr(g, -136, 82, 42, 42, 8, "#fff5df");
    el(g, -115, 103, 12, 9, "#f0a01c");
    rr(g, -72, 60, 20, 88, 8, "#e23a2e");
    rr(g, -68, 64, 5, 80, 3, "#ff8d80");
    g.restore();
  }
  for (const [x, y] of PLATES) {
    if (PLATES[T.stand]?.[0] === x && PLATES[T.stand][1] === y) {
      stand(g, x, y);
      continue;
    }
    el(g, x + 3, y + 8, 30, 20, "rgba(24,54,100,.28)");
    el(g, x, y + 4, 29, 19.5, "#c3cfde");
    el(g, x, y + 1, 29, 19.5, "#fff");
    el(g, x, y + 1, 21, 13, "#e3ebf4");
    g.strokeStyle = "#ff9d92";
    g.lineWidth = 2;
    g.beginPath();
    g.ellipse(x, y + 1, 25, 16.2, 0, 0, TAU);
    g.stroke();
  }
};
/** Who comes next, and where: a little board at the start of every trail and of every line of wasps. */
const nextOnes = () => {
  const o = [];
  for (const air of [0, 1])
    (air ? AIR : WAYS).forEach((w, i, all) => {
      const at = air ? (T.airSigns?.[i] ?? [372, 118]) : w.sign,
        who = [];
      for (const [type, n, , , way] of waveOf(G.wave)) {
        if (!!BUGS[type].fly != !!air) continue;
        /* the two trails of a fork begin as one and have one sign */
        const one = !air && !all.every((v) => v.sign),
          k = way == "turns" ? (one ? n : Math.ceil((n - i) / all.length)) : (way || 0) == i ? n : 0;
        if (k) who.push([type, k]);
      }
      if (at && who.length) o.push({ at, who });
    });
  return o;
};
/** A small picture of a table, for the card on which one chooses. */
const map = (g, t, w, h) => {
  const k = h / 590;
  g.save();
  g.scale(k, k);
  g.translate((w / k - W) / 2, -62);
  g.fillStyle = "#f4f9fd";
  g.fillRect(-400, 0, 1300, 800);
  g.fillStyle = "rgba(54,136,206,.42)";
  for (let x = -390; x < 900; x += 80) g.fillRect(x, 0, 40, 800);
  for (let y = 0; y < 800; y += 80) g.fillRect(-400, y, 1300, 40);
  for (const v of t.ways) if (v.out) line(g, round(v.out, 38), "#fff", 44);
  for (const v of t.ways) if (v.out) line(g, round(v.out, 38), "#c98544", 12);
  for (const v of t.ways) line(g, round(v.in, 38), "#b8660a", 56);
  for (const v of t.ways) line(g, round(v.in, 38), "#f9b935", 40);
  if (t.id != "cake") for (const a of t.air) (g.setLineDash([4, 34]), line(g, a, INK, 14), g.setLineDash([]));
  for (const [x, y] of t.plates) (el(g, x, y, 27, 19, "#9fb0c4"), el(g, x, y - 3, 25, 17, "#fff"));
  if (t.stand !== undefined) stand(g, ...t.plates[t.stand]);
  g.translate(...t.cake);
  g.scale(1.25, 1.25);
  g.translate(-t.cake[0], -t.cake[1]);
  cake(g, 10, t.cake);
  g.restore();
};
const signs = (g) => {
  for (const { at: a, who } of nextOnes()) {
    const h = who.length * 27 + 8,
      [x, y] = [a[0], a[1] + Math.sin(ui.t * 3) * 1.5];
    rr(g, x - 38, y - h / 2 + 4, 76, h, 10, "rgba(24,54,100,.28)");
    rr(g, x - 38, y - h / 2, 76, h, 10, INK);
    rr(g, x - 35, y - h / 2 + 3, 70, h - 6, 8, "#d99a58");
    who.forEach(([type, n], i) => {
      const yy = y - h / 2 + 17.5 + i * 27,
        k = BUGS[type].boss ? 0.36 : type == "beetle" ? 0.7 : 0.82;
      g.save();
      g.translate(x - 17, yy + (type == "raccoon" ? 9 : BUGS[type].fly ? 13 * k : 0));
      g.scale(k, k);
      bug(g, {
        type,
        cover: !!BUGS[type].cover,
        k: BUGS[type],
        x: 0,
        y: 0,
        a: 0,
        ph: 0,
        sp: 0,
        hp: 1,
        max: 1,
        chill: 0,
        stun: 0,
        burn: 0,
        hit: 0,
      });
      g.restore();
      label(g, figures(n), x + 15, yy, 18, "#fff");
    });
  }
};
const splatShape = (g, d) => {
  g.globalAlpha = 0.42 * Math.min(1, (9 - d.t) / 3);
  g.fillStyle = d.col;
  g.beginPath();
  for (let i = 0; i <= 14; i++) {
    const a = d.a + (i / 14) * TAU,
      r = d.r * (i % 2 ? 1.15 : 0.72);
    i
      ? g.lineTo(d.x + Math.cos(a) * r, d.y + Math.sin(a) * r * 0.75)
      : g.moveTo(d.x + Math.cos(a) * r, d.y + Math.sin(a) * r * 0.75);
  }
  g.fill();
  g.globalAlpha = 1;
};
const nearPlate = (x, y, r = 46) => {
  let k = -1,
    m = r;
  PLATES.forEach(([a, b], i) => {
    const d = Math.min(hyp(a - x, b - y), hyp(a - x, b - 22 - y));
    if (d < m) {
      m = d;
      k = i;
    }
  });
  return k;
};
const onTower = (x, y) => PLATES.findIndex(([a, b], i) => G.tw[i] && Math.abs(x - a) < 31 && y > b - 46 && y < b + 37);
const dropAt = () => {
  const d = ui.drag;
  return d && d.moved ? nearPlate(d.x, d.y - (d.touch ? 26 : 0) + 12) : -1;
};
const draw = (dt) => {
  const g = c;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.drawImage(bg, 0, 0);
  const sh = ui.shake;
  g.setTransform(S * DPR, 0, 0, S * DPR, (OX + rnd(-sh, sh) * S * 0.5) * DPR, (OY + rnd(-sh, sh) * S * 0.5) * DPR);
  if (sh > 0) g.drawImage(bg, -OX / S, -OY / S, innerWidth / S, innerHeight / S);
  for (const d of decals) splatShape(g, d);
  const d = ui.drag,
    hot = dropAt(),
    placing = d && !d.from && d.from !== 0 ? d.type : ui.pick;
  if (placing || (d && d.moved))
    PLATES.forEach(([x, y], i) => {
      const t = G.tw[i],
        src = d && d.from != null ? G.tw[d.from] : null,
        mergeable =
          t &&
          (src
            ? t != src && t.type == src.type && t.lv == src.lv && t.lv < top(i)
            : t.type == placing && t.lv < top(i));
      if (t && !mergeable) return;
      /* not where it can't stand: too big for the cake stand, or its like stands somewhere already */
      if ((src?.lv ?? 1) > top(i) || (!src && !t && there(placing))) return;
      const k = i == hot ? 1.25 : 1 + Math.sin(ui.t * 7) * 0.05;
      g.strokeStyle = mergeable ? "#ffc935" : "#fff";
      g.lineWidth = i == hot ? 7 : 5;
      g.beginPath();
      g.ellipse(x, y + 1, 31 * k, 21 * k, 0, 0, TAU);
      g.stroke();
    });
  const rg = (t, x, y) => {
    const r = stat(t).range;
    g.fillStyle = "rgba(255,255,255,.2)";
    g.strokeStyle = "rgba(255,255,255,.9)";
    g.lineWidth = 2.5;
    g.setLineDash([9, 8]);
    g.lineDashOffset = -ui.t * 20;
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.fill();
    g.stroke();
    g.setLineDash([]);
  };
  if (d && d.moved) {
    const t = { type: d.type, lv: d.lv || 1, i: hot };
    if (hot >= 0) rg(t, ...PLATES[hot]);
    else if (d.y < 630) rg(t, d.x, d.y);
  } else if (ui.hover >= 0 && G.tw[ui.hover]) rg(G.tw[ui.hover], G.tw[ui.hover].x, G.tw[ui.hover].y);
  cake(g, G.over == "lose" ? 0 : G.slices);
  if (!G.started && first())
    for (let i = 0; i < 4; i++) {
      const s = Math.sin(ui.t * 2.2 + i * 1.7),
        b = {
          type: "ant",
          k: BUGS.ant,
          sp: 56,
          d: 92 - i * 24 + s * 9,
          dir: s > -2 ? 1 : -1,
          path: WAYS[0].in,
          lane: ((i % 2) - 0.5) * 14,
          ph: i,
          hp: 1,
          max: 1,
          chill: 0,
          stun: 0,
          burn: 0,
          hit: 0,
        };
      place(b);
      G.t = ui.t;
      bug(g, b);
    }
  if (!first() && !G.active && !G.over) signs(g);
  const bs = [...G.bugs].sort((a, b) => a.y - b.y);
  /* who stays dry: everybody in this ring */
  for (const b of bs)
    if (b.cover) {
      el(g, b.x, b.y, b.k.cover, b.k.cover, "rgba(120,190,255,.2)");
      g.strokeStyle = "rgba(63,143,224,.75)";
      g.lineWidth = 2;
      g.setLineDash([7, 7]);
      g.beginPath();
      g.arc(b.x, b.y, b.k.cover, 0, TAU);
      g.stroke();
      g.setLineDash([]);
    }
  for (const b of bs) if (!b.k.fly && !b.k.boss) bug(g, b);
  for (const b of bs) if (b.cover) brolly(g, b.x, b.y - 22 + Math.sin(G.t * 6 + b.ph) * 1.5);
  if (ui.blastV) {
    const v = ui.blastV;
    for (let i = 0; i < 16; i++) {
      const f = v.f + i * 0.012;
      if (f < 0 || f > 1) continue;
      for (const { in: t } of WAYS) {
        const [x, y] = at(t, f * t.len);
        el(
          g,
          x + rnd(-14, 14),
          y + rnd(-14, 14),
          rnd(9, 22) * (1 - i / 22),
          rnd(8, 18) * (1 - i / 22),
          ["#fff", "#ffe3c4", "#e89a5c"][i % 3],
        );
      }
    }
  }
  const ord = [...G.tw.filter(Boolean), ...bs.filter((b) => b.k.boss)].sort((a, b) => a.y - b.y);
  for (const t of ord) {
    if (t.k) {
      bug(g, t);
      continue;
    }
    if (d && d.moved && d.from === t.i) g.globalAlpha = 0.3;
    g.save();
    const high = T.stand === t.i;
    g.translate(t.x + (t.no > 0 ? Math.sin(t.no * 70) * 4 : 0), t.y - (high ? UP : 0));
    el(g, 3, 3, 17, 8, "rgba(24,54,100,.25)");
    tower(g, t.type, t.lv, t.look, t.rec, t.pop, Math.sin(ui.t * 2.4 + t.i) * 0.02);
    for (let i = 0; i < t.lv; i++) {
      const x = (i - (t.lv - 1) / 2) * 8;
      el(g, x, 9, 4.2, 4.2, INK);
      el(g, x, 9, 2.8, 2.8, "#ffc935");
    }
    g.restore();
    g.globalAlpha = 1;
  }
  for (const s of G.shots) {
    if (s.kind == "ketchup") {
      const r = 4 + s.lv * 0.7;
      g.save();
      g.translate(s.x, s.y);
      g.rotate(s.a || 0);
      el(g, -6, 0, r * 1.7, r * 0.6, "#b3261b");
      el(g, 0, 0, r, r * 0.9, "#f0483a");
      el(g, 1, -1.5, r * 0.4, r * 0.3, "#ffb0a6");
      g.restore();
    } else {
      const k = s.kid ? 0.6 : 1 + 0.08 * (s.lv || 1);
      el(
        g,
        lerp(s.x0, s.tx, s.t / s.T),
        lerp(s.y0 + (s.kid ? 0 : 40), s.ty, s.t / s.T),
        7 * k,
        4 * k,
        "rgba(60,30,0,.25)",
      );
      for (const [a, b] of [
        [-5, 2],
        [5, 2],
        [0, -4],
      ]) {
        el(g, s.x + a * k, s.y + b * k, 6.5 * k, 6.5 * k, "#e8b95a");
      }
      for (const [a, b] of [
        [-5, 2],
        [5, 2],
        [0, -4],
      ])
        el(g, s.x + a * k - 0.8, s.y + b * k - 1, 5 * k, 5 * k, "#fffaf0");
    }
  }
  for (const b of bs) if (b.k.fly) bug(g, b);
  if (!ui.modal && !d)
    for (const t of G.tw)
      if (t && t.lv < top(t.i) && G.coins >= upCost(t)) {
        const y = t.y + 25 + Math.sin(ui.t * 5 + t.i) * 1.5,
          s = figures(upCost(t)),
          w = 26 + s.length * 9;
        rr(g, t.x - w / 2 - 2, y - 12, w + 4, 25, 12, INK);
        rr(g, t.x - w / 2, y - 10, w, 20, 10, "#3fa535");
        poly(
          g,
          [
            [t.x - w / 2 + 6, y + 3],
            [t.x - w / 2 + 11, y - 5],
            [t.x - w / 2 + 16, y + 3],
          ],
          "#fff",
        );
        g.font = '15px "Lilita One",sans-serif';
        g.textAlign = "left";
        g.textBaseline = "middle";
        g.fillStyle = "#fff";
        g.fillText(s, t.x - w / 2 + 19, y + 0.5);
      }
  for (const p of parts) {
    const k = p.t / p.T,
      o = 1 - k;
    if (p.ring) {
      g.globalAlpha = o;
      if (p.fill) {
        g.fillStyle = "rgba(143,224,255,.35)";
        g.beginPath();
        g.arc(p.x, p.y, p.r * (0.3 + 0.7 * k), 0, TAU);
        g.fill();
      }
      g.strokeStyle = p.col;
      g.lineWidth = p.w * o + 0.5;
      g.beginPath();
      g.arc(p.x, p.y, p.r * (0.3 + 0.7 * Math.sqrt(k)), 0, TAU);
      g.stroke();
    } else if (p.jet) {
      g.globalAlpha = Math.min(1, o * 1.6);
      const ex = p.x0 + Math.cos(p.a) * p.L,
        ey = p.y0 + Math.sin(p.a) * p.L;
      line(
        g,
        [
          [p.x, p.y],
          [ex, ey],
        ],
        "#d98a0b",
        p.w * o + 3,
      );
      line(
        g,
        [
          [p.x, p.y],
          [ex, ey],
        ],
        "#ffd634",
        p.w * o,
      );
      line(
        g,
        [
          [p.x, p.y],
          [ex, ey],
        ],
        "#fff6c0",
        p.w * o * 0.35,
      );
    } else if (p.word !== undefined) {
      g.globalAlpha = Math.min(1, o * 2.2);
      const z = p.size * (k < 0.12 ? 0.6 + k * 4 : 1.08);
      /* a long word keeps clear of the edge. In English all but one do */
      g.font = `${p.size * 1.08}px ${TITLE}`;
      const half = document.documentElement.lang === "en" ? 46 : Math.max(46, g.measureText(p.word).width / 2 + 4);
      label(g, p.word + "", clamp(p.x, half, W - half), p.y, z, p.col);
    } else el(g, p.x, p.y, p.r * (0.4 + 0.6 * o), p.r * (0.4 + 0.6 * o), p.col);
    g.globalAlpha = 1;
  }
  for (const f of flies) {
    if (f.t < 0) continue;
    const k = f.t / f.T,
      e = k * k,
      x = lerp(f.x, f.tx, e) + Math.sin(k * Math.PI) * f.k,
      y = lerp(f.y, f.ty, e) - Math.sin(k * Math.PI) * 30;
    if (f.kind == "coin") {
      const w = Math.abs(Math.cos(f.t * 14)) * 6 + 2;
      el(g, x, y, w + 1.5, 9, "#9c5a06");
      el(g, x, y, w, 7.5, "#ffc935");
    } else slice(g, x, y, 1.1);
  }
  if (ui.banner) {
    const b = ui.banner,
      k = b.t / b.T,
      z = k < 0.15 ? k / 0.15 : k > 0.85 ? (1 - k) / 0.15 : 1;
    g.save();
    g.translate(W / 2, 300);
    g.scale(1, z);
    g.fillStyle = "#e23a2e";
    g.fillRect(-OX / S - W, -38, innerWidth / S + 2 * W, 76);
    g.fillStyle = "#b3261b";
    g.fillRect(-OX / S - W, 30, innerWidth / S + 2 * W, 8);
    label(g, b.s, 0, -2, 44, "#fff");
    g.restore();
  }
  if (d && d.moved) {
    g.save();
    const lift = d.touch ? 26 : 0;
    g.translate(d.x, d.y - lift + 20);
    g.scale(1.15, 1.15);
    tower(g, d.type, d.lv || 1, 0, 0, 0, Math.sin(ui.t * 9) * 0.06);
    g.restore();
  }
  if (!ui.modal && !d) {
    if (!G.started && !ui.pick && first()) {
      const k = (ui.t * 0.55) % 1,
        e = clamp((k - 0.15) / 0.55, 0, 1),
        m = e * e * (3 - 2 * e),
        x = lerp(48, 190, m),
        y = lerp(706, 176, m),
        p = k > 0.08 && k < 0.78 ? 1 : 0;
      if (p && k > 0.15) {
        g.globalAlpha = 0.85;
        g.save();
        g.translate(x, y + 6);
        tower(g, "ketchup", 1);
        g.restore();
        g.globalAlpha = 1;
      }
      hand(g, x + 4, y - 6, p);
    } else if (first() && G.started && !G.upgraded && !G.over) {
      const t = G.tw.find((t) => t && G.coins >= upCost(t));
      if (t && G.wave > 1) hand(g, t.x + 6, t.y - 22, Math.sin(ui.t * 6) > 0 ? 1 : 0);
    }
    if (G.soda >= 100 && G.active && !ui.shown.soda) hand(g, 378, 700, Math.sin(ui.t * 6) > 0 ? 1 : 0);
  }
};

const fit = () => {
  DPR = Math.min(between.dots(), 2.5);
  const w = innerWidth,
    h = innerHeight;
  S = Math.min(w / W, h / H);
  OX = (w - W * S) / 2;
  OY = (h - H * S) / 2;
  cv.width = w * DPR;
  cv.height = h * DPR;
  /* a small phone shrinks the board, but not what has to be read and tapped */
  const k = Math.min(1.25, Math.max(1, 1 / S)),
    big = parseFloat(getComputedStyle($("hud")).fontSize) / 16;
  $("hud").style.setProperty("--k", k);
  /* the phone may ask for larger text: only as large as fits in here */
  $("hud").style.setProperty("--t", Math.min(1.25, Math.max(1, big / S)) / big);
  $("hud").style.transform = `translate(${OX}px,${OY}px) scale(${S})`;
  paintBg();
};

export { OX, OY, S, draw, dropAt, el, fit, hand, map, nearPlate, onTower, slice, sodaCan, tower };
