// Wheels, coloured glass, and what the small machines do when they run.
import { C, box, curve, done, line, oval, poly, type G } from "./brush.ts";
import { U } from "./wheels.ts";

const TAU = Math.PI * 2;
/** A wheel with teeth around 0, 0. One is one unit of the machine. */
export const wheel = (g: G, teeth: number, turn: number, fill: string, dark: string, w = 0.045) => {
  const r = teeth * U,
    deep = 0.075;
  g.save();
  g.rotate(turn);
  g.beginPath();
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * TAU,
      s = TAU / teeth;
    /* a tooth has its middle at a */
    g.arc(0, 0, r - deep, a - s * 0.5, a - s * 0.27);
    g.lineTo(Math.cos(a - s * 0.15) * (r + deep), Math.sin(a - s * 0.15) * (r + deep));
    g.lineTo(Math.cos(a + s * 0.15) * (r + deep), Math.sin(a + s * 0.15) * (r + deep));
    g.lineTo(Math.cos(a + s * 0.27) * (r - deep), Math.sin(a + s * 0.27) * (r - deep));
  }
  g.closePath();
  done(g, fill, w);
  if (teeth > 9) {
    /* holes, so that one sees it turn */
    const n = teeth > 12 ? 5 : 4,
      m = r * 0.53;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + 0.4;
      oval(g, Math.cos(a) * m, Math.sin(a) * m, r * (n > 4 ? 0.19 : 0.2));
      done(g, dark, w * 0.8);
    }
  } else {
    oval(g, 0, 0, r * 0.58);
    done(g, dark, w * 0.7);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * TAU;
      line(g, [0, 0, Math.cos(a) * r * 0.56, Math.sin(a) * r * 0.56], fill, 0.12);
    }
  }
  oval(g, 0, 0, 0.13);
  done(g, fill, w * 0.8);
  g.restore();
  oval(g, 0, 0, 0.055);
  done(g, C.ink, 0);
};
/** How a wheel has to stand so that its teeth fall between those of its neighbour. */
export const mesh = (a: { x: number; y: number; n: number; turn: number }, b: { x: number; y: number; n: number }) => {
  const f = Math.atan2(b.y - a.y, b.x - a.x),
    p = ((f - a.turn) * a.n) / TAU,
    q = 0.5 - p;
  return f + Math.PI - (q * TAU) / b.n;
};
export const TINT = {
  brass: ["#f2c14a", "#c98d22"],
  steel: ["#c9d2de", "#8f9bb0"],
  red: ["#ef7a5a", "#c04a34"],
  blue: ["#7fb0e8", "#4a7cc0"],
} as const;

/* ---------- glass ---------- */
export const LIGHT = ["#fdf6e0", "#ffd42e", "#ee4a4e", "#ff9326", "#3f86e0", "#3fae5c", "#9450cc", "#5b3528"];
/** The small signs in the glass, for eyes that see colours differently: sun, heart, drop. */
export const signs = (g: G, colour: number, x: number, y: number, s: number) => {
  const l = [1, 2, 4].filter((k) => colour & k),
    step = l.length > 2 ? 0.3 : 0.36;
  l.forEach((k, i) => {
    g.save();
    g.translate(x + (i - (l.length - 1) / 2) * s * step, y);
    g.scale(s * (l.length > 2 ? 0.75 : 1), s * (l.length > 2 ? 0.75 : 1));
    if (k === 1) {
      g.beginPath();
      for (let j = 0; j < 16; j++) {
        const a = (j / 16) * TAU,
          r = j % 2 ? 0.09 : 0.17;
        g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
    } else if (k === 2) {
      g.beginPath();
      g.moveTo(0, 0.16);
      g.bezierCurveTo(-0.28, -0.04, -0.16, -0.26, 0, -0.09);
      g.bezierCurveTo(0.16, -0.26, 0.28, -0.04, 0, 0.16);
    } else {
      g.beginPath();
      g.moveTo(0, -0.18);
      g.bezierCurveTo(0.2, 0.06, 0.1, 0.17, 0, 0.17);
      g.bezierCurveTo(-0.1, 0.17, -0.2, 0.06, 0, -0.18);
    }
    g.fillStyle = colour === 7 ? "rgba(255,243,214,.6)" : "rgba(31,22,48,.5)";
    g.fill();
    g.restore();
  });
};

/* ---------- what the machines are ---------- */
export type Gadget =
  | "clock"
  | "mill"
  | "dancer"
  | "boat"
  | "carousel"
  | "robot"
  | "train"
  | "lamp"
  | "cuckoo"
  | "fan"
  | "coffee"
  | "organ"
  | "well"
  | "bridge"
  | "half";
/** On top of the case: what one sees from outside. x is the middle, y the upper edge, one is one unit. */
export const hat = (g: G, k: Gadget, x: number, y: number, w: number, d: string) => {
  const l = 0.05;
  g.save();
  g.translate(x, y);
  switch (k) {
    case "clock":
      for (const s of [-1, 1]) {
        g.beginPath();
        g.arc(s * 0.62, -0.02, 0.38, Math.PI, 0);
        done(g, "#ffd23f", l);
      }
      line(g, [0, 0, 0, -0.3], C.ink, 0.12);
      oval(g, 0, -0.34, 0.12);
      done(g, "#ef7a5a", l);
      break;
    case "mill":
      poly(g, [-w * 0.36, 0.04, 0, -0.55, w * 0.36, 0.04]);
      done(g, "#c8553d", l);
      break;
    case "dancer":
      box(g, -w * 0.4, -0.16, w * 0.8, 0.2, 0.08);
      done(g, d, l);
      for (const s of [-1, 0, 1]) {
        oval(g, s * w * 0.24, -0.18, 0.12);
        done(g, "#ff8fa3", l);
      }
      break;
    case "boat":
      box(g, -0.36, -0.5, 0.5, 0.54, 0.06);
      done(g, "#ef7a5a", l);
      box(g, -0.36, -0.34, 0.5, 0.14, 0);
      done(g, "#fff3d6", l);
      line(g, [0.7, 0, 0.7, -0.5], C.ink, 0.06);
      poly(g, [0.7, -0.52, 1.12, -0.38, 0.7, -0.24]);
      done(g, "#ffd23f", l);
      break;
    case "carousel":
      curve(g, `M${-w * 0.44} 0.04Q${-w * 0.2} -0.2 0 -0.62Q${w * 0.2} -0.2 ${w * 0.44} 0.04Z`, 0, 0, "#ff8fa3", l);
      curve(g, `M${-w * 0.16} 0.02Q${-w * 0.06} -0.24 0 -0.62Q${w * 0.06} -0.24 ${w * 0.16} 0.02Z`, 0, 0, "#fff3d6", l);
      break;
    case "robot":
      line(g, [0, 0, 0, -0.42], C.ink, 0.07);
      oval(g, 0, -0.46, 0.12);
      done(g, "#ef4a4e", l);
      for (const s of [-1, 1]) {
        box(g, s * w * 0.3 - 0.18, -0.16, 0.36, 0.2, 0.05);
        done(g, "#8f9bb0", l);
      }
      break;
    case "train":
      poly(g, [w * 0.18, 0.03, w * 0.13, -0.5, w * 0.35, -0.5, w * 0.3, 0.03]);
      done(g, "#4b4560", l);
      box(g, -w * 0.42, -0.3, w * 0.32, 0.33, 0.05);
      done(g, d, l);
      oval(g, 0, -0.03, 0.2);
      done(g, "#ffd23f", l);
      break;
    case "lamp":
      box(g, -0.5, -0.12, 1, 0.16, 0.05);
      done(g, d, l);
      g.beginPath();
      g.arc(0, -0.1, 0.4, Math.PI, 0);
      done(g, "#ffe28a", l);
      break;
    case "cuckoo":
      poly(g, [-w * 0.5, 0.06, 0, -0.62, w * 0.5, 0.06, w * 0.42, 0.06, 0, -0.4, -w * 0.42, 0.06]);
      done(g, "#7a4b2a", l);
      oval(g, 0, -0.2, 0.13);
      done(g, "#4f9a57", l);
      break;
    case "fan":
      curve(g, "M-0.5 0.03C-0.5 -0.5 0.5 -0.5 0.5 0.03", 0, 0, null, 0.12, C.ink);
      break;
    case "coffee":
      poly(g, [-0.75, -0.5, 0.75, -0.5, 0.4, 0.04, -0.4, 0.04]);
      done(g, "#c9d2de", l);
      for (const u of [-0.4, -0.13, 0.13, 0.4]) {
        oval(g, u, -0.52, 0.14, 0.1, 0.4);
        done(g, "#7a4b2a", l * 0.8);
      }
      break;
    case "well":
      for (const s of [-1, 1]) {
        box(g, s * 0.62 - 0.07, -0.36, 0.14, 0.4, 0.02);
        done(g, "#a8703a", l);
      }
      poly(g, [-1.05, -0.3, 0, -0.66, 1.05, -0.3]);
      done(g, "#c8553d", l);
      break;
    case "bridge":
    case "half":
      for (const s of [-1, 1]) {
        box(g, s * w * 0.36 - 0.24, -0.42, 0.48, 0.46, 0.03);
        done(g, "#d9cbb8", l);
        poly(g, [s * w * 0.36 - 0.32, -0.4, s * w * 0.36, -0.64, s * w * 0.36 + 0.32, -0.4]);
        done(g, "#4a7cc0", l);
        line(g, [s * w * 0.36 - s * 0.24, -0.02, s * 0.3, -0.42], C.ink, 0.15);
        line(g, [s * w * 0.36 - s * 0.24, -0.02, s * 0.3, -0.42], "#c98a52", 0.07);
      }
      break;
    case "organ":
      for (let i = -3; i < 4; i++) {
        const h = 0.62 - Math.abs(i) * 0.1;
        box(g, i * 0.24 - 0.1, -h, 0.2, h + 0.03, [0.1, 0.1, 0, 0]);
        done(g, i % 2 ? "#f2c14a" : "#ffe28a", l);
      }
      break;
  }
  g.restore();
};
/** What sits on the last wheel and has waited for it to turn. */
export const prop = (g: G, k: Gadget, turn: number, time: number, on: boolean) => {
  const l = 0.045,
    /* how something looks that turns around an upright axis */
    side = Math.cos(turn);
  switch (k) {
    case "clock":
    case "cuckoo":
      oval(g, 0, 0, 0.52);
      done(g, "#fff3d6", 0.05);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU;
        line(
          g,
          [Math.cos(a) * 0.4, Math.sin(a) * 0.4, Math.cos(a) * 0.45, Math.sin(a) * 0.45],
          C.ink,
          i % 3 ? 0.03 : 0.055,
        );
      }
      line(g, [0, 0, Math.cos(turn - 1.57) * 0.34, Math.sin(turn - 1.57) * 0.34], C.ink, 0.06);
      line(g, [0, 0, Math.cos(turn / 6 - 0.6) * 0.24, Math.sin(turn / 6 - 0.6) * 0.24], "#c8343f", 0.075);
      oval(g, 0, 0, 0.055);
      done(g, "#ffd23f", 0.03);
      if (k === "cuckoo") {
        const out = on ? Math.max(0, Math.sin(time * 3)) : 0;
        g.save();
        g.translate(0, -0.62 - out * 0.16);
        box(g, -0.2, -0.24, 0.4, 0.3, 0.06);
        done(g, "#4b2f1c", l);
        oval(g, 0, -0.06, 0.13, 0.12);
        done(g, "#7fb0e8", l);
        poly(g, [0.1, -0.1, 0.3, -0.04, 0.1, 0.01]);
        done(g, "#ffb020", l * 0.8);
        oval(g, 0.03, -0.09, 0.025);
        done(g, C.ink, 0);
        g.restore();
      }
      break;
    case "mill":
    case "fan":
      g.save();
      g.rotate(turn);
      for (let i = 0; i < 4; i++) {
        g.rotate(TAU / 4);
        if (k === "mill") {
          line(g, [0, 0, 0, -0.78], C.ink, 0.07);
          box(g, 0.02, -0.78, 0.24, 0.56, 0.03);
          done(g, i % 2 ? "#ffd23f" : "#fff3d6", l);
          line(g, [0.14, -0.76, 0.14, -0.24], C.ink, 0.025);
          line(g, [0.04, -0.5, 0.24, -0.5], C.ink, 0.025);
        } else {
          g.beginPath();
          g.moveTo(0, 0);
          g.bezierCurveTo(-0.34, -0.3, -0.16, -0.74, 0.1, -0.7);
          g.bezierCurveTo(0.26, -0.5, 0.12, -0.2, 0, 0);
          done(g, i % 2 ? "#7fb0e8" : "#8fd0c0", l);
        }
      }
      g.restore();
      oval(g, 0, 0, 0.12);
      done(g, "#c8553d", l);
      break;
    case "dancer":
      g.save();
      oval(g, 0, 0.36, 0.46, 0.14);
      done(g, "#ff8fa3", l);
      g.translate(0, on ? Math.sin(time * 4) * 0.015 : 0);
      line(g, [0, 0.36, 0, 0.04], "#ffdcc0", 0.09);
      line(g, [-0.045, 0.36, -0.045, 0.04], C.ink, 0.026);
      line(g, [0.045, 0.36, 0.045, 0.04], C.ink, 0.026);
      g.scale(Math.abs(side) * 0.55 + 0.45, 1);
      poly(g, [-0.42, 0.12, 0, -0.18, 0.42, 0.12, 0.2, 0.17, 0, 0.11, -0.2, 0.17]);
      done(g, "#fff3d6", l);
      line(g, [-0.09, -0.24, -0.26, -0.5, -0.02, -0.76], C.ink, 0.1);
      line(g, [-0.09, -0.24, -0.26, -0.5, -0.02, -0.76], "#ffdcc0", 0.055);
      line(g, [0.09, -0.24, 0.26, -0.5, 0.02, -0.76], C.ink, 0.1);
      line(g, [0.09, -0.24, 0.26, -0.5, 0.02, -0.76], "#ffdcc0", 0.055);
      poly(g, [-0.13, -0.26, 0.13, -0.26, 0.08, 0, -0.08, 0]);
      done(g, "#e85d75", l);
      oval(g, 0, -0.42, 0.13);
      done(g, "#ffdcc0", l);
      g.beginPath();
      g.arc(0, -0.44, 0.13, Math.PI, 0);
      done(g, "#6b3d22", l);
      oval(g, 0, -0.6, 0.06);
      done(g, "#6b3d22", l);
      if (side > 0) for (const s of [-1, 1]) (oval(g, s * 0.05, -0.39, 0.016), done(g, C.ink, 0));
      g.restore();
      break;
    case "boat":
      g.save();
      g.rotate(turn);
      for (let i = 0; i < 3; i++) {
        g.rotate(TAU / 3);
        oval(g, 0.28, 0, 0.28, 0.14, 0.3);
        done(g, "#f2c14a", l);
      }
      g.restore();
      oval(g, 0, 0, 0.1);
      done(g, "#ef7a5a", l);
      break;
    case "carousel":
      oval(g, 0, 0, 0.6);
      done(g, "#8fd0ea", l);
      for (let i = 0; i < 4; i++) {
        const a = turn + (i / 4) * TAU,
          z = Math.sin(a);
        if (z > 0) continue;
        horse(g, a, i, time, on);
      }
      box(g, -0.09, -0.62, 0.18, 1, 0.03);
      done(g, "#ffd23f", l);
      for (let i = 0; i < 4; i++) {
        const a = turn + (i / 4) * TAU;
        if (Math.sin(a) > 0) horse(g, a, i, time, on);
      }
      break;
    case "robot":
      box(g, -0.42, -0.4, 0.84, 0.76, 0.12);
      done(g, "#8fd0ea", 0.05);
      for (const s of [-1, 1]) {
        oval(g, s * 0.2, -0.1, 0.13);
        done(g, on ? "#fff" : "#6b7488", l);
        if (on) (oval(g, s * 0.2 + Math.cos(turn) * 0.05, -0.1 + Math.sin(turn) * 0.05, 0.05), done(g, C.ink, 0));
      }
      if (on) curve(g, "M-0.2 0.12H0.2Q0.16 0.28 0 0.28Q-0.16 0.28 -0.2 0.12Z", 0, 0, "#c8343f", l);
      else line(g, [-0.16, 0.2, 0.16, 0.2], C.ink, 0.05);
      break;
    case "train":
      g.save();
      g.rotate(turn);
      oval(g, 0, 0, 0.56);
      done(g, "#c8343f", 0.05);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU;
        line(g, [0, 0, Math.cos(a) * 0.54, Math.sin(a) * 0.54], "#ffd23f", 0.075);
      }
      oval(g, 0, 0, 0.13);
      done(g, "#ffd23f", l);
      g.restore();
      line(g, [Math.cos(turn) * 0.34, Math.sin(turn) * 0.34, -0.9 + Math.cos(turn) * 0.2, 0], C.ink, 0.12);
      line(g, [Math.cos(turn) * 0.34, Math.sin(turn) * 0.34, -0.9 + Math.cos(turn) * 0.2, 0], "#c9d2de", 0.065);
      break;
    case "lamp":
      if (on) {
        g.save();
        g.rotate(turn);
        for (const s of [0, Math.PI]) {
          g.rotate(s);
          g.beginPath();
          g.moveTo(0, 0);
          g.lineTo(1.5, -0.42);
          g.lineTo(1.5, 0.42);
          g.closePath();
          g.fillStyle = "rgba(255,226,110,.55)";
          g.fill();
        }
        g.restore();
      }
      oval(g, 0, 0, 0.36);
      done(g, on ? "#fff3a0" : "#8f8aa0", 0.05);
      oval(g, -0.1, -0.12, 0.08);
      done(g, "#fff", 0);
      break;
    case "coffee":
      g.save();
      g.rotate(turn);
      line(g, [0, 0, 0.5, 0], C.ink, 0.15);
      line(g, [0, 0, 0.5, 0], "#c9d2de", 0.08);
      g.restore();
      oval(g, Math.cos(turn) * 0.5, Math.sin(turn) * 0.5, 0.14);
      done(g, "#c8553d", l);
      oval(g, 0, 0, 0.1);
      done(g, "#f2c14a", l);
      break;
    case "well": {
      /* the crank winds the rope: the bucket comes up one way and sinks the other */
      const u = (((-turn * 0.11) % 1) + 1) % 1;
      g.save();
      oval(g, 0, 0, 0.52);
      done(g, "#4b4560", 0.05);
      g.clip();
      box(g, -0.6, 0.3, 1.2, 0.4, 0);
      done(g, "#4a90d8", 0.03);
      g.translate(0, 0.62 - u * 0.95);
      line(g, [0, -1.4, 0, -0.16], C.ink, 0.07);
      line(g, [0, -1.4, 0, -0.16], "#f2d27a", 0.035);
      curve(g, "M-0.19 0A0.19 0.2 0 0 1 0.19 0", 0, 0, null, 0.04);
      poly(g, [-0.21, 0, 0.21, 0, 0.16, 0.3, -0.16, 0.3]);
      done(g, "#c98a52", 0.04);
      line(g, [-0.19, 0.1, 0.19, 0.1], "#8f9bb0", 0.05);
      g.restore();
      break;
    }
    case "bridge":
    case "half": {
      /* one half of a bridge that goes up and comes down */
      const s = k === "bridge" ? 1 : -1,
        a = on ? 0.5 - Math.cos(turn * 0.7) * 0.5 : 0;
      g.save();
      oval(g, 0, 0, 0.52);
      done(g, "#ffe0a0", 0.05);
      g.clip();
      box(g, -0.6, 0.2, 1.2, 0.5, 0);
      done(g, "#4a90d8", 0.03);
      g.scale(s, 1);
      box(g, -0.6, -0.12, 0.34, 0.7, 0.02);
      done(g, "#d9cbb8", 0.04);
      g.translate(-0.26, 0.02);
      g.rotate(-1.15 * (1 - a));
      box(g, 0, -0.06, 0.68, 0.13, 0.03);
      done(g, "#c98a52", 0.04);
      for (const x of [0.2, 0.42]) line(g, [x, -0.05, x, 0.06], C.ink, 0.02);
      g.restore();
      break;
    }
    case "organ":
      g.save();
      g.rotate(turn);
      oval(g, 0, 0, 0.5);
      done(g, "#fff3d6", 0.05);
      for (let i = 0; i < 14; i++) {
        const r = 0.16 + (i % 3) * 0.12,
          a = i * 1.7;
        oval(g, Math.cos(a) * r, Math.sin(a) * r, 0.035);
        done(g, C.ink, 0);
      }
      g.restore();
      if (on)
        for (let i = 0; i < 2; i++) {
          const u = (time * 0.7 + i / 2) % 1;
          g.save();
          g.translate(0.4 + i * 0.25 + Math.sin(time * 3 + i) * 0.06, -0.4 - u * 0.7);
          g.globalAlpha = 1 - u;
          oval(g, 0, 0, 0.09, 0.07, -0.4);
          done(g, C.ink, 0);
          line(g, [0.08, -0.02, 0.08, -0.32, 0.22, -0.24], C.ink, 0.045);
          g.restore();
        }
      break;
  }
};
const horse = (g: G, a: number, i: number, time: number, on: boolean) => {
  const x = Math.cos(a) * 0.56,
    z = Math.sin(a),
    k = 0.8 + z * 0.2,
    way = -Math.sign(Math.sin(a) || 1),
    y = 0.1 + z * 0.12 + (on ? Math.sin(time * 5 + i * 1.6) * 0.05 : 0);
  line(g, [x, -0.6, x, 0.42 + z * 0.1], C.ink, 0.05);
  line(g, [x, -0.6, x, 0.42 + z * 0.1], "#f2c14a", 0.02);
  g.save();
  g.translate(x, y);
  g.scale(way * k, k);
  for (const u of [-0.14, 0.13]) line(g, [u, 0.05, u + (u > 0 ? 0.08 : -0.06), 0.24], C.ink, 0.07);
  oval(g, 0, 0, 0.23, 0.13);
  done(g, ["#fff", "#c98a5b", "#8f9bb0", "#f2d27a"][i], 0.04);
  curve(
    g,
    "M0.1 -0.04L0.18 -0.28L0.38 -0.2L0.34 -0.12L0.26 -0.12L0.22 0.04Z",
    0,
    0,
    ["#fff", "#c98a5b", "#8f9bb0", "#f2d27a"][i],
    0.04,
  );
  curve(g, "M-0.22 -0.02Q-0.36 0 -0.32 0.18", 0, 0, null, 0.07, "#4b2f1c");
  box(g, -0.09, -0.15, 0.16, 0.12, 0.04);
  done(g, ["#e85d75", "#4a90d8", "#ffd23f", "#8a5fb8"][i], 0.03);
  g.restore();
};
