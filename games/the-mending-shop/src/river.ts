// The evening on which the bridge comes down.
import { C, box as rect, curve, done, line, oval, poly, spot, type G } from "./brush.ts";
import { ease } from "./bench.ts";
import { LOOKS, face, type Who } from "./people.ts";
import { TINT, wheel } from "./tools.ts";

/** Seconds until the two halves meet. */
export const MEET = 4.6;
export const river = (g: G, w: number, h: number, t: number) => {
  const wide = w > h,
    k = Math.min(w / 360, h / (wide ? 420 : 600), 1.6),
    /* on a wide screen the card covers the right side */
    mid = wide ? w * 0.33 : w / 2,
    road = h * (wide ? 0.62 : 0.37),
    half = Math.min(wide ? w * 0.19 : w * 0.3, 190 * k),
    down = ease((t - 0.8) / (MEET - 0.8)),
    sky = g.createLinearGradient(0, 0, 0, road + 60 * k);
  sky.addColorStop(0, "#3d3a78");
  sky.addColorStop(0.6, "#e07a8a");
  sky.addColorStop(1, "#ffc98a");
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 26; i++) {
    g.globalAlpha = 0.35 + 0.45 * Math.abs(Math.sin(t * 1.3 + i));
    oval(g, spot(i, 61) * w, spot(i, 62) * road * 0.5, 1.1 + spot(i, 63) * 1.3);
    done(g, "#fff6d8", 0);
  }
  g.globalAlpha = 1;
  /* hills, and the houses of the two villages */
  curve(g, `M0 0Q${w * 0.2} ${-70 * k} ${w * 0.45} ${-16 * k}T${w} ${-30 * k}V${36 * k}H0Z`, 0, road, "#6a5a94", 0);
  for (let i = 0; i < 8; i++) {
    const left = i < 4,
      x = left ? mid - half - (46 + i * 42) * k : mid + half + (12 + (i - 4) * 42) * k,
      a = (38 + spot(i, 71) * 30) * k;
    rect(g, x, road - a, 34 * k, a + 6, 0);
    done(g, ["#f0b090", "#f6dfae", "#b8c8f0", "#cfe6c4"][i % 4], 2.6);
    poly(g, [x - 5 * k, road - a, x + 17 * k, road - a - 20 * k, x + 39 * k, road - a]);
    done(g, left ? "#c8553d" : "#4a7cc0", 2.6);
    rect(g, x + 11 * k, road - a + 12 * k, 11 * k, 12 * k, 2);
    done(g, t > MEET + i * 0.25 ? "#ffe28a" : "#5a4a78", 2);
  }
  /* the river */
  g.fillStyle = "#3f6fb8";
  g.fillRect(0, road + 34 * k, w, h);
  for (let i = 0; i < 16; i++) {
    const y = road + (54 + i * 21) * k,
      x = ((spot(i, 81) * (w + 160) + t * (7 + (i % 4) * 3)) % (w + 160)) - 80;
    curve(g, `M0 0Q${9 * k} ${-5 * k} ${18 * k} 0T${36 * k} 0`, x, y, null, 2, "rgba(255,236,200,.5)");
  }
  /* the banks */
  for (const s of [-1, 1]) {
    const e = mid + s * (half + 8 * k),
      out = s < 0 ? -10 : w + 10;
    poly(g, [e, road, out, road, out, road + 70 * k, e + s * 26 * k, road + 70 * k]);
    done(g, "#7fc48a", 3);
    line(g, [e, road + 1, out, road + 1], "#d9c4a0", 7 * k);
  }
  /* the ferry has a free evening */
  const fx = ((t * 9 * k + w * 0.3) % (w + 120 * k)) - 50 * k,
    fy = road + 128 * k + Math.sin(t * 1.4) * 2.5 * k;
  if (!wide) {
    curve(g, `M${-34 * k} 0H${34 * k}L${24 * k} ${17 * k}H${-26 * k}Z`, fx, fy, "#c98a52", 3);
    line(g, [fx, fy, fx, fy - 40 * k], C.ink, 3.4);
    poly(g, [fx + 3, fy - 40 * k, fx + 27 * k, fy - 8 * k, fx + 3, fy - 8 * k]);
    done(g, "#ee4a4e", 2.6);
  }
  /* lanterns between the towers, one after another */
  const lit = (t - MEET - 0.4) / 0.22;
  /* the two halves */
  for (const s of [-1, 1]) {
    const x = mid + s * half;
    g.save();
    g.translate(x, road);
    g.scale(-s, 1);
    g.save();
    g.rotate(-1.2 * (1 - down));
    rect(g, 0, -5 * k, half + 1, 10 * k, 2);
    done(g, "#c98a52", 3);
    for (let i = 1; i < 6; i++) line(g, [(half * i) / 6, -4 * k, (half * i) / 6, 4 * k], "rgba(31,22,48,.45)", 1.8);
    line(g, [4, -22 * k, half, -22 * k], C.ink, 5);
    line(g, [4, -22 * k, half, -22 * k], C.gold, 2.4);
    for (let i = 0; i < 5; i++) line(g, [(half * (i + 0.5)) / 5, -5 * k, (half * (i + 0.5)) / 5, -22 * k], C.ink, 2.4);
    g.restore();
    /* the chain that holds it */
    const a = -1.2 * (1 - down);
    line(g, [0, -78 * k, Math.cos(a) * half * 0.8, Math.sin(a) * half * 0.8 - 5 * k], C.ink, 2.6);
    g.restore();
    rect(g, x - (s < 0 ? 26 : 0) * k, road - 92 * k, 26 * k, 132 * k, 3);
    done(g, "#d9cbb8", 3);
    poly(g, [
      x - (s < 0 ? 31 : 5) * k,
      road - 90 * k,
      x + (s < 0 ? -13 : 13) * k,
      road - 122 * k,
      x + (s < 0 ? 5 : 31) * k,
      road - 90 * k,
    ]);
    done(g, s < 0 ? "#c8553d" : "#4a7cc0", 3);
    g.save();
    g.translate(x + (s < 0 ? -13 : 13) * k, road - 62 * k);
    g.scale(20 * k, 20 * k);
    /* they turn against each other */
    wheel(g, 8, -s * down * 9, ...TINT.brass, 0.09);
    g.restore();
  }
  if (lit > 0) {
    const l: number[] = [];
    for (let i = 0; i <= 18; i++)
      l.push(mid - half + (half * i) / 9, road - 78 * k + Math.sin((i / 18) * Math.PI) * 22 * k);
    g.globalAlpha = Math.min(1, lit);
    line(g, l, C.ink, 1.8);
  }
  for (let i = 0; i < 9; i++) {
    const u = (i + 0.5) / 9,
      x = mid - half + 2 * half * u,
      y = road - 78 * k + Math.sin(u * Math.PI) * 22 * k,
      on = Math.max(0, Math.min(1, lit - i));
    if (!on) continue;
    g.globalAlpha = on * 0.3;
    oval(g, x, y + 7 * k, 14 * k);
    done(g, "#ffe28a", 0);
    g.globalAlpha = on;
    oval(g, x, y + 7 * k, 5 * k, 6.5 * k);
    done(g, ["#ffd42e", "#ff9326", "#ee4a4e", "#3fae5c", "#9450cc"][i % 5], 2);
  }
  g.globalAlpha = 1;
  /* from both sides, one after another, until they stand together in the middle */
  const go = (who: Who, side: number, i: number) => {
    const start = side * (half + (60 + i * 30) * k),
      goal = side * (13 + i * 25) * k,
      u = ease((t - MEET - 0.5 - i * 0.35) / 3.2),
      x = start + (goal - start) * u,
      step = u > 0 && u < 1 ? Math.abs(Math.sin(t * 9 + i)) * 4 * k : Math.max(0, Math.sin(t * 3 + i * 1.7)) * 2.5 * k,
      r = 15 * k,
      y = road - 26 * k - step;
    poly(g, [mid + x - r * 0.7, road - 4 * k - step, mid + x + r * 0.7, road - 4 * k - step, mid + x, y]);
    done(g, LOOKS[who].coat, 2.4);
    face(g, who, mid + x, y, r, t > MEET ? "glad" : "calm", t + i);
  };
  const first: Who[] = ["violet", "mira", "pia", "bram"],
    then: Who[] = ["edda", "pelle", "noor", "jost"];
  for (let i = 3; i >= 0; i--) {
    go(first[i], -1, i);
    go(then[i], 1, i);
  }
};
