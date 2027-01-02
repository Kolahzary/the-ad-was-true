// The doctor's room at night, the town by day, and the road in the morning.
import { C, box, curve, done, line, mix, oval, poly, spot, words, type G } from "./brush.ts";
import * as I from "./icons.ts";
import * as P from "./people.ts";
import * as R from "./rules.ts";
import type { State, Town } from "./rules.ts";

/* ---------- the room ---------- */
/** x0-x1 and y0-y1: the part one sees. light: 0 the candle is out, 1 it is new. */
export const room = (g: G, w: number, h: number, floor: number, light: number, time: number) => {
  g.fillStyle = "#3b3364";
  g.fillRect(0, 0, w, h);
  g.fillStyle = "#443b72";
  for (let y = 0; y < floor; y += 34)
    for (let x = (y / 34) % 2 ? -30 : 0; x < w; x += 76)
      if (spot(x, y) > 0.55) (box(g, x + 3, y + 3, 68, 27, 5), g.fill());
  /* beams */
  for (const x of [w * 0.5 - 232, w * 0.5 - 118, w * 0.5 + 106, w * 0.5 + 220]) {
    box(g, x, -5, 13, floor + 5, 0);
    done(g, "#5a4036", 2.6);
  }
  /* the window with the moon and the rain */
  const wx = w / 2,
    wy = floor * 0.42,
    r = Math.min(86, floor * 0.36);
  g.save();
  curve(
    g,
    `M${-r} ${r * 0.9}V${-r * 0.2}C${-r} ${-r * 1.4} ${r} ${-r * 1.4} ${r} ${-r * 0.2}V${r * 0.9}Z`,
    wx,
    wy,
    "#6a4a3a",
    3,
  );
  const q = new Path2D(
    `M${wx - r + 9} ${wy + r * 0.9 - 9}V${wy - r * 0.2}C${wx - r + 9} ${wy - r * 1.24} ${wx + r - 9} ${wy - r * 1.24} ${wx + r - 9} ${wy - r * 0.2}V${wy + r * 0.9 - 9}Z`,
  );
  g.fillStyle = "#1d2550";
  g.fill(q);
  g.clip(q);
  oval(g, wx - r * 0.42, wy - r * 0.42, r * 0.2);
  g.fillStyle = "#fdf3c8";
  g.fill();
  for (let i = 0; i < 24; i++) {
    const x = wx - r + spot(i, 1) * r * 2.4 - ((time * 40 + i * 9) % 30),
      y = wy - r + ((spot(i, 2) * 3 + time * 1.7) % 1) * r * 2;
    line(g, [x, y, x - 4, y + 13], "rgba(160,190,255,.5)", 1.6);
  }
  g.restore();
  line(g, [wx, wy - r * 0.95, wx, wy + r * 0.85], "#6a4a3a", 5);
  line(g, [wx - r + 6, wy, wx + r - 6, wy], "#6a4a3a", 5);
  /* herbs hang from the ceiling */
  for (let i = 0; i < 7; i++) {
    const x = w / 2 + (i - 3) * 62 + 14,
      s = 0.55;
    if (Math.abs(x - wx) < r * 0.8 && floor < 330) continue;
    g.save();
    g.translate(x - 24 * s, 2);
    g.scale(s, -s);
    g.translate(0, -48);
    I.herb(g, i % 6);
    g.restore();
  }
  const a = g.createRadialGradient(
    w / 2,
    floor * 0.75,
    20,
    w / 2,
    floor * 0.75,
    Math.max(w, floor) * (0.42 + light * 0.4),
  );
  a.addColorStop(0, `rgba(255,196,92,${0.2 + light * 0.2 + Math.sin(time * 7) * 0.012})`);
  a.addColorStop(0.55, `rgba(120,70,90,${0.12 * (1 - light)})`);
  a.addColorStop(1, `rgba(14,8,34,${0.62 - light * 0.32})`);
  g.fillStyle = a;
  g.fillRect(0, 0, w, h);
};
/** Behind somebody who has a bed. */
export const pillow = (g: G) => {
  box(g, -98, -206, 196, 250, 18);
  done(g, "#7a5240", 3);
  box(g, -76, -196, 152, 96, 26);
  done(g, "#fff6ea", 3);
};
export const blanket = (g: G) => {
  curve(g, "M-104 8Q0 -16 104 8V90H-104Z", 0, 0, "#5f8fc4", 3);
  for (let i = -2; i < 3; i++) line(g, [i * 40, i ? 0 : -3, i * 42, 80], "#87b2e0", 7);
};
/** The gloved hand with the cup: u 0 to 1 from below to the mouth. */
export const serve = (g: G, u: number, tint: string) => {
  const e = u * u * (3 - 2 * u);
  g.save();
  g.translate(mix(120, 26, e), mix(60, -146, e));
  g.rotate(mix(0, -0.35, e));
  line(g, [30, 26, 96, 110], C.ink, 34);
  line(g, [30, 26, 96, 110], "#4a4266", 27);
  g.scale(1.15, 1.15);
  g.translate(-24, -24);
  I.cup(g, tint);
  g.restore();
  g.save();
  g.translate(mix(120, 26, e) + 24, mix(60, -146, e) + 10);
  oval(g, 0, 0, 13, 15, 0.4);
  done(g, "#6a5f92", 3);
  for (const y of [-6, 1, 8]) line(g, [-11, y, -3, y + 1], C.ink, 2.6);
  g.restore();
};

/* ---------- the town ---------- */
const ROOFS = ["#d9573f", "#3f7fb8", "#8a5fb0", "#d98a2c", "#4f9a62"],
  WALLS = ["#fff0d0", "#f6dcc0", "#e8ecf0", "#f8e6b0", "#f2d8d8"];
export interface Place {
  x: number;
  y: number;
}
const house = (g: G, i: number, shut: boolean, rats: boolean) => {
  oval(g, 0, 4, 40, 9);
  g.fillStyle = "rgba(40,60,40,.25)";
  g.fill();
  const kind = i % 3;
  box(g, -26, -30, 52, 34, 2);
  done(g, WALLS[i % 5], 2.6);
  if (kind === 1)
    (line(g, [-26, -14, 26, -14], "#8a5636", 3),
      line(g, [-10, -30, -10, -14], "#8a5636", 3),
      line(g, [12, -30, 12, -14], "#8a5636", 3));
  if (kind === 2) (box(g, 12, -68, 10, 24, 1), done(g, "#b0705a", 2.4));
  poly(g, kind === 1 ? [-33, -28, -20, -58, 20, -58, 33, -28] : [-34, -28, 0, -64, 34, -28]);
  done(g, ROOFS[(i * 2) % 5], 2.8);
  box(g, -19, -22, 13, 13, 2);
  done(g, rats ? "#7a5a5a" : "#ffe28a", 2.2);
  box(g, 3, -21, 14, 25, [7, 7, 0, 0]);
  done(g, "#8a5636", 2.4);
  if (shut) {
    line(g, [-28, 2, 28, 2], C.ink, 11);
    line(g, [-28, 2, 28, 2], "#c98a4a", 6.5);
    for (const x of [-22, -7, 7, 22]) (oval(g, x, 2, 1.7), done(g, C.ink, 0));
    oval(g, 25, -54, 13);
    done(g, "#4fae57", 2.6);
    line(g, [18, -54, 23, -49, 32, -60], "#fff", 4);
  }
};
export const townFloor = (g: G, w: number, h: number, t: Town, at: Place[], k: number) => {
  const s = g.createLinearGradient(0, 0, 0, h);
  s.addColorStop(0, "#b6d989");
  s.addColorStop(1, "#93c373");
  g.fillStyle = s;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 70; i++) {
    const x = spot(i, 4) * w,
      y = spot(i, 5) * h;
    if (i % 5) curve(g, "M-5 0L-3 -7M0 0V-9M5 0L3 -7", x, y, null, 2.2, "rgba(50,110,50,.35)");
    else {
      oval(g, x, y, 3.4);
      g.fillStyle = i % 2 ? "#fff" : "#ffe05a";
      g.fill();
    }
  }
  for (const pass of [0, 1])
    for (const [a, b] of t.roads) {
      const p = at[a],
        q = at[b],
        mx = (p.x + q.x) / 2 + (spot(a, b) - 0.5) * 26,
        my = (p.y + q.y) / 2 + (spot(b, a) - 0.5) * 18;
      g.beginPath();
      g.moveTo(p.x, p.y + 4);
      g.quadraticCurveTo(mx, my, q.x, q.y + 4);
      g.strokeStyle = pass ? "#e8d6a4" : "#a98f5c";
      g.lineWidth = (pass ? 15 : 20) * k;
      g.lineCap = "round";
      g.stroke();
    }
};
/** What is known about a house: the herbs that help there, -1 for one that isn't known yet, and whether it takes a bed. */
export interface Paper {
  herbs: number[];
  bed: boolean;
}
const paper = (g: G, { herbs, bed }: Paper) => {
  const n = herbs.length + +bed,
    /* three things stand a little closer */
    one = n > 2 ? 16 : 19,
    w = n * one + 6,
    /* the tick of a closed house stays free */
    left = Math.min(-38, 12 - w);
  box(g, left, -66, w, 25, 4);
  done(g, "#fff6df", 2.4);
  for (let i = 0; i < n; i++) {
    g.save();
    g.translate(left + 3 + i * one, -53.5 - one / 2);
    g.scale(one / 48, one / 48);
    if (i >= herbs.length) I.bed(g);
    else if (herbs[i] >= 0) I.herb(g, herbs[i]);
    else {
      curve(g, "M15 17C15 7 33 7 33 17C33 25 24 24 24 32", 0, 0, null, 6);
      oval(g, 24, 41, 3.6);
      done(g, C.ink, 0);
    }
    g.restore();
  }
};
/** pick: the house that was tapped. papers: what is known about each house, in the towns with one illness under one roof. */
export const town = (
  g: G,
  t: Town,
  s: State,
  at: Place[],
  k: number,
  time: number,
  pick: number,
  papers: (Paper | undefined)[] = [],
) => {
  const next = R.spread(t, s),
    falls = R.falls(t, s);
  t.houses
    .map((_, i) => i)
    .sort((a, b) => at[a].y - at[b].y)
    .forEach((i) => {
      const { x, y } = at[i],
        rats = s.rats.includes(i);
      g.save();
      g.translate(x, y);
      g.scale(k, k);
      if (pick === i) {
        oval(g, 0, -20, 50, 48);
        g.fillStyle = "rgba(255,240,150,.75)";
        g.fill();
      }
      house(g, i, s.shut.includes(i), rats);
      if (rats)
        for (let j = 0; j < 3; j++) {
          const a = time * 1.1 + j * 2.1 + i,
            l = Math.cos(a) < 0;
          g.save();
          g.translate(Math.sin(a) * 34, 2 + Math.cos(a * 1) * 7);
          g.scale(l ? -0.62 : 0.62, 0.62);
          g.translate(-24, -34);
          I.rat(g, time + j);
          g.restore();
        }
      if (papers[i]) paper(g, papers[i]);
      const who = t.houses[i].who;
      who.forEach((q, j) => {
        const fx = (j - (who.length - 1) / 2) * 25,
          fy = 23,
          f = s.fate[q],
          soon = falls.includes(q);
        oval(g, fx, fy, 12);
        done(
          g,
          f === "safe"
            ? "#a6e3a0"
            : f === "gone"
              ? "rgba(90,80,110,.55)"
              : soon
                ? "#ff9d94"
                : f === "ill"
                  ? "#cdbbe8"
                  : "#fff6df",
          2,
        );
        if (f === "gone") line(g, [fx - 5, fy, fx + 5, fy], "#fff", 3);
        else P.face(g, q, fx, fy, 11, f === "ill" ? "ill" : soon ? "shock" : "glad", time);
        if (soon) {
          oval(g, fx + 9, fy - 10, 6 + Math.sin(time * 6) * 0.8);
          done(g, C.red, 1.8);
          line(g, [fx + 9, fy - 13, fx + 9, fy - 10], "#fff", 2.2);
          oval(g, fx + 9, fy - 6.8, 1.2);
          done(g, "#fff", 0);
        }
      });
      g.restore();
    });
  /* where the rats go tonight */
  for (const [a, b] of next) {
    const p = at[a],
      q = at[b],
      n = 3;
    for (let i = 0; i < n; i++) {
      const u = 0.28 + ((i / n + time * 0.16) % 1) * 0.62;
      g.save();
      g.translate(mix(p.x, q.x, u), mix(p.y, q.y, u) - 2);
      g.rotate(Math.atan2(q.y - p.y, q.x - p.x));
      curve(g, "M-8 -10L10 0L-8 10L-4 0Z", 0, 0, "#ff4b50", 2.8);
      g.restore();
    }
  }
};

/* ---------- the morning ---------- */
/** floor: where the road is. home and cart: who goes where. */
export const morning = (
  g: G,
  w: number,
  h: number,
  floor: number,
  time: number,
  home: number[],
  cart: number[],
  all = false,
) => {
  const s = g.createLinearGradient(0, 0, 0, floor);
  s.addColorStop(0, "#6fa8dc");
  s.addColorStop(0.6, "#ffcfa0");
  s.addColorStop(1, "#ffe9b8");
  g.fillStyle = s;
  g.fillRect(0, 0, w, h);
  const sun = Math.min(1, time * 0.3);
  oval(g, w * 0.66, floor - 40 - sun * floor * 0.3, 44);
  g.fillStyle = "rgba(255,240,170,.5)";
  g.fill();
  oval(g, w * 0.66, floor - 40 - sun * floor * 0.3, 32);
  g.fillStyle = "#fff2a8";
  g.fill();
  for (let i = 0; i < 9; i++) {
    const x = (i / 8) * w + spot(i, 3) * 30 - 10,
      z = 22 + spot(i, 6) * 26;
    poly(g, [
      x - 24,
      floor - 28,
      x - 24,
      floor - 28 - z,
      x,
      floor - 50 - z,
      x + 24,
      floor - 28 - z,
      x + 24,
      floor - 28,
    ]);
    g.fillStyle = "#c99aa8";
    g.fill();
  }
  g.fillStyle = "#8fbf6c";
  g.fillRect(0, floor - 30, w, h);
  box(g, -10, floor - 12, w + 20, 44, 0);
  g.fillStyle = "#e8d6a4";
  g.fill();
  line(g, [0, floor - 12, w, floor - 12], "#a98f5c", 2.6);
  line(g, [0, floor + 32, w, floor + 32], "#a98f5c", 2.6);
  if (all) {
    /* everybody is there */
    const n = home.length,
      per = Math.max(4, Math.floor((w - 40) / 40));
    home.forEach((q, i) => {
      const r = Math.floor(i / per),
        here = Math.min(per, n - r * per);
      P.walker(
        g,
        q,
        w / 2 + ((i % per) - (here - 1) / 2) * 40,
        floor - 24 + r * 27 - Math.abs(Math.sin(time * 5 + i)) * 7,
        0.86,
        time + i * 0.4,
        i % 2 === 0,
      );
    });
    P.doctor(g, 52, floor + 34, 0.66, time, 1, true);
    return;
  }
  /* the doctor's house at the left */
  g.save();
  g.translate(46, floor - 6);
  g.scale(1.9, 1.9);
  house(g, 2, false, false);
  g.restore();
  P.doctor(g, 104, floor + 4, 0.6, time, 1, true);
  const gap = Math.min(34, (w * 0.9 - 150) / Math.max(1, cart.length));
  cart.forEach((q, i) => {
    const x = w * 0.9 - i * gap - time * 9;
    P.face(g, q, x, floor - 26, 15, "sad", time);
  });
  if (cart.length) {
    const x0 = w * 0.9 - (cart.length - 1) * gap - time * 9 - 22,
      x1 = w * 0.9 - time * 9 + 22;
    box(g, x0, floor - 22, x1 - x0, 20, 4);
    done(g, "#a9713f", 2.6);
    for (const x of [x0 + 8, x1 - 8]) {
      oval(g, x, floor, 11);
      done(g, "#d9a75c", 2.8);
      line(g, [x - 7, floor, x + 7, floor], C.ink, 2.4);
      line(g, [x, floor - 7, x, floor + 7], C.ink, 2.4);
    }
  }
  home.forEach((q, i) => {
    const u = time * 34 - i * 52,
      x = 96 + Math.max(0, u);
    if (u > 0)
      P.walker(
        g,
        q,
        Math.min(x, w - 26 - i * 34),
        floor + 24,
        0.95,
        x < w - 26 - i * 34 ? time : time * 0.3,
        x > w * 0.5,
      );
  });
};
export { words };
