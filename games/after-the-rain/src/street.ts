// The street after the rain: where everything stands, and the picture of it. What people talk about, the doors, cats, flowers, lamps and
// umbrellas, has to be seen at once; nothing else in the picture looks like one of these.
import { C, box, curve, done, line, mix, oval, poly, spot, type G } from "./brush.ts";
import { BACK, bust, type Mood } from "./people.ts";
import { floors, type Door, type Home, type Look, type Street, type Who } from "./rules.ts";

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface View {
  /** All of the picture, and where the houses stand on the ground. */
  w: number;
  h: number;
  ground: number;
  homes: Box[];
  doors: Box[];
  windows: Box[];
  /** How big a parcel is, and where the ones in the bag lie. */
  parcel: number;
  bag: [number, number][];
  flat: boolean;
}
/** The doors: every colour has a window of its own shape, for those who see red and green alike. */
export const PAINT: Record<Door, [string, string]> = {
  red: ["#d8393f", "#a3232f"],
  blue: ["#2f74dc", "#1f4fa3"],
  green: ["#2f9f55", "#1e7040"],
  yellow: ["#f5bd24", "#cf8d12"],
};
/** `top` and `low` are covered by something else. */
export const layout = (s: Street, w: number, h: number, top: number, low = 0): View => {
  const two = floors(s) === 2,
    parcel = Math.max(40, Math.min(58, h * 0.14, (w / s.who.length) * 0.84)),
    ground = h - low - parcel * 1.42,
    wide = Math.min(w - 8, s.cols * (two ? 190 : 150)),
    cw = wide / s.cols,
    left = (w - wide) / 2,
    high = Math.min(ground - top, two ? cw * 3 : cw * 4.2),
    roof = high * (two ? 0.14 : 0.2),
    ch = (high - roof) / (two ? 2 : 1),
    homes: Box[] = [],
    doors: Box[] = [],
    windows: Box[] = [];
  s.homes.forEach((_, d) => {
    const x = left + (d % s.cols) * cw,
      y = ground - ch * (two && d < s.cols ? 2 : 1),
      dw = two ? Math.min(cw * 0.32, ch * 0.42) : Math.min(cw * 0.5, ch * 0.3),
      dh = Math.min(dw * 1.72, ch * 0.72),
      base = y + ch - (two && d < s.cols ? 7 : 5);
    homes.push({ x, y, w: cw, h: ch });
    doors.push({ x: x + cw * (two ? 0.27 : 0.5) - dw / 2, y: base - dh, w: dw, h: dh });
    /* a lamp has room between a door and the window above it */
    const free = ch - dh - 31 * Math.max(0.8, dw / 36),
      ww = two ? cw * 0.3 : Math.min(cw * 0.54, ch * 0.34, free * 0.78),
      wh = two ? Math.min(ch * 0.44, ww * 1.3) : Math.min(ww * 1.16, free * 0.8);
    windows.push({
      x: x + cw * (two ? 0.76 : 0.5) - ww / 2,
      y: two ? y + ch * 0.2 : y + (free - wh) * 0.55,
      w: ww,
      h: wh,
    });
  });
  const gap = Math.min(parcel * 1.25, (w - 8) / s.who.length);
  return {
    w,
    h,
    ground,
    homes,
    doors,
    windows,
    parcel,
    bag: s.who.map((_, i) => [w / 2 + (i - (s.who.length - 1) / 2) * gap, h - low - parcel * 0.62]),
    flat: two,
  };
};

/* ---------- what people talk about ---------- */
const doorWindow = (g: G, c: Door, x: number, y: number, r: number) => {
  g.beginPath();
  if (c === "red") g.arc(x, y, r, 0, 7);
  else if (c === "blue") g.roundRect(x - r, y - r, r * 2, r * 2, r * 0.2);
  else if (c === "green") {
    g.moveTo(x - r, y + r);
    g.lineTo(x - r, y);
    g.arc(x, y, r, Math.PI, 0);
    g.lineTo(x + r, y + r);
    g.closePath();
  } else {
    g.moveTo(x, y - r * 1.3);
    g.lineTo(x + r * 1.1, y);
    g.lineTo(x, y + r * 1.3);
    g.lineTo(x - r * 1.1, y);
    g.closePath();
  }
};
export const door = (g: G, c: Door, b: Box, open = 0, inside?: () => void) => {
  const [light, dark] = PAINT[c],
    e = Math.max(1.6, b.w * 0.055);
  g.save();
  g.translate(b.x, b.y);
  if (open > 0) {
    /* warm light comes out */
    const l = g.createLinearGradient(0, 0, 0, b.h);
    l.addColorStop(0, "#ffdf8a");
    l.addColorStop(1, "#e88f3c");
    g.beginPath();
    g.roundRect(0, 0, b.w, b.h, [b.w * 0.2, b.w * 0.2, 0, 0]);
    done(g, l, e);
    if (inside) {
      g.save();
      g.clip();
      inside();
      g.restore();
    }
  }
  g.scale(1 - open * 0.8, 1);
  const f = g.createLinearGradient(0, 0, b.w, b.h);
  f.addColorStop(0, light);
  f.addColorStop(1, dark);
  g.beginPath();
  g.roundRect(0, 0, b.w, b.h, [b.w * 0.2, b.w * 0.2, 0, 0]);
  done(g, f, e);
  /* panels */
  g.strokeStyle = dark;
  g.lineWidth = e * 0.9;
  for (const q of [0.15, 0.55]) g.strokeRect(b.w * q, b.h * 0.58, b.w * 0.3, b.h * 0.32);
  g.strokeStyle = "rgba(255,255,255,.35)";
  g.lineWidth = e * 0.6;
  g.beginPath();
  g.moveTo(b.w * 0.1, b.h * 0.92);
  g.lineTo(b.w * 0.1, b.h * 0.18);
  g.stroke();
  doorWindow(g, c, b.w / 2, b.h * 0.3, b.w * 0.22);
  const l = g.createRadialGradient(b.w / 2, b.h * 0.3, 0, b.w / 2, b.h * 0.3, b.w * 0.3);
  l.addColorStop(0, "#fff3b8");
  l.addColorStop(1, "#ffc04d");
  done(g, l, e * 0.9);
  oval(g, b.w * 0.86, b.h * 0.54, b.w * 0.055);
  done(g, "#ffe08a", e * 0.6);
  g.restore();
};
/** 0, 0 is where it sits. About 30 high. */
export const cat = (g: G, time: number, seed = 0) => {
  const tail = Math.sin(time * 1.6 + seed) * 3,
    blink = Math.sin(time * 0.9 + seed * 2) > 0.97;
  curve(g, `M9 -3C18 -2 ${20 + tail} -10 ${15 + tail} -17`, 0, 0, null, 7.4);
  curve(g, `M9 -3C18 -2 ${20 + tail} -10 ${15 + tail} -17`, 0, 0, null, 4, "#f0913a");
  curve(g, "M-10 0C-12 -12 -7 -17 0 -17C7 -17 12 -12 10 0Z", 0, 0, "#f0913a", 2.1);
  curve(g, "M-5 0C-5 -8 5 -8 5 0Z", 0, 0, "#fff0d8", 0);
  curve(g, "M-10 -17L-10.500 -29L-4 -25H4L10.500 -29L10 -17C8 -11 -8 -11 -10 -17Z", 0, 0, "#f0913a", 2.1);
  for (const x of [-3, 0, 3]) line(g, [x, -25, x * 0.8, -22], "#b95d18", 1.6);
  for (const q of [-1, 1]) {
    if (blink) line(g, [q * 4 - 1.6, -18.5, q * 4 + 1.6, -18.5], C.ink, 1.5);
    else {
      oval(g, q * 4, -18.6, 1.6, 2.1);
      done(g, C.ink, 0);
    }
  }
  poly(g, [-1.6, -15.6, 1.6, -15.6, 0, -14]);
  done(g, "#d8506a", 0);
};
/** A box full of them, 40 wide, its upper edge at 0. */
export const flowers = (g: G) => {
  for (let i = 0; i < 9; i++) {
    const x = -18 + i * 4.5;
    line(g, [x, 2, x + (spot(i, 2) - 0.5) * 4, -5 - spot(i, 3) * 4], "#3f8a3c", 3);
  }
  for (let i = 0; i < 8; i++) {
    const x = -17.5 + i * 5,
      y = -5.5 - spot(i, 5) * 5.5,
      c = ["#ff6fa3", "#ffffff", "#ff8fc0", "#ffe3ef"][i % 4];
    for (let k = 0; k < 5; k++) {
      oval(g, x + Math.cos(k * 1.257) * 2.3, y + Math.sin(k * 1.257) * 2.3, 1.9);
      done(g, c, 0);
    }
    oval(g, x, y, 1.5);
    done(g, "#ffc928", 0);
  }
  box(g, -20, 0, 40, 10, 2);
  done(g, "#a5623a", 2);
  line(g, [-17, 4.6, 17, 4.6], "#c98052", 1.6);
};
/** Hangs from an arm on the wall, its middle at 0, 0. */
export const lamp = (g: G, time = 0, seed = 0) => {
  const f = 1 + Math.sin(time * 7 + seed * 3) * 0.03 + Math.sin(time * 17 + seed) * 0.02,
    l = g.createRadialGradient(0, 0, 1, 0, 0, 30 * f);
  l.addColorStop(0, "rgba(255,225,130,.85)");
  l.addColorStop(0.35, "rgba(255,190,80,.35)");
  l.addColorStop(1, "rgba(255,170,60,0)");
  oval(g, 0, 0, 30);
  g.fillStyle = l;
  g.fill();
  line(g, [0, -8, 0, -12], C.ink, 2.4);
  poly(g, [-5, -6, 5, -6, 4, 6, -4, 6]);
  done(g, "#fff2a8", 2);
  poly(g, [-7, -5.5, 0, -10.5, 7, -5.5]);
  done(g, "#4a4058", 1.8);
  line(g, [-4.6, 7, 4.6, 7], "#4a4058", 2.8);
};
/** Shut and still wet, leaning on the wall. Its tip at 0, 0, 34 high. */
export const umbrella = (g: G) => {
  g.save();
  g.rotate(0.16);
  curve(g, "M0 -25V-32C0 -37 6.500 -37 6.500 -32", 0, 0, null, 4.8);
  curve(g, "M0 -25V-32C0 -37 6.500 -37 6.500 -32", 0, 0, null, 2.2, "#c98052");
  curve(g, "M0 0L-6.500 -22C-4 -26 4 -26 6.500 -22Z", 0, 0, "#9a4fd0", 2.1);
  line(g, [0, -2, -2, -22.5], "#c58aee", 1.7);
  line(g, [0, -2, 3, -22], "#6d2fa0", 1.5);
  g.restore();
};
/** For a sentence: what it speaks of, in a square of 40 around 0, 0. */
export const sign = (g: G, look: Look) => {
  if (look in PAINT) return door(g, look as Door, { x: -11, y: -18, w: 22, h: 36 });
  g.save();
  if (look === "cat") {
    g.translate(-2, 15);
    cat(g, 0);
  } else if (look === "flowers") {
    g.translate(0, 4);
    g.scale(0.9, 0.9);
    flowers(g);
  } else if (look === "lamp") {
    g.scale(1.25, 1.25);
    lamp(g);
  } else {
    g.translate(-3, 18);
    umbrella(g);
  }
  g.restore();
};

/* ---------- the houses ---------- */
const WALL = ["#ecdcc2", "#cfc4d6", "#e6c9b4", "#c9d2d4", "#e9dab0", "#d9c3c6"],
  ROOF = ["#5d4a6b", "#7a4b45", "#46566e", "#6a5340", "#574a72", "#704a55"];
const windowOf = (g: G, b: Box) => {
  const e = 2;
  box(g, b.x - 4, b.y - 4, b.w + 8, b.h + 8, 3);
  done(g, "#fdf3df", e);
  box(g, b.x, b.y, b.w, b.h, 2);
  const l = g.createLinearGradient(0, b.y, 0, b.y + b.h);
  l.addColorStop(0, "#6a5a8c");
  l.addColorStop(0.5, "#c98a68");
  l.addColorStop(1, "#ffc870");
  done(g, l, e * 0.8);
  /* curtains */
  for (const q of [0, 1]) {
    g.save();
    g.translate(q ? b.x + b.w : b.x, b.y);
    g.scale(q ? -1 : 1, 1);
    g.beginPath();
    g.moveTo(1, 1);
    g.lineTo(b.w * 0.42, 1);
    g.quadraticCurveTo(b.w * 0.3, b.h * 0.42, 1, b.h * 0.5);
    g.closePath();
    g.fillStyle = "rgba(255,250,240,.82)";
    g.fill();
    g.restore();
  }
  line(g, [b.x - 7, b.y + b.h + 4, b.x + b.w + 7, b.y + b.h + 4], C.ink, 7);
  line(g, [b.x - 7, b.y + b.h + 4, b.x + b.w + 7, b.y + b.h + 4], "#fdf3df", 3.6);
};
const bricks = (g: G, b: Box, seed: number, n: number) => {
  g.strokeStyle = "rgba(90,60,70,.16)";
  g.lineWidth = 1.4;
  for (let i = 0; i < n; i++) {
    const x = b.x + 5 + spot(seed, i) * (b.w - 22),
      y = b.y + 8 + spot(seed + 3, i) * (b.h - 20);
    g.beginPath();
    g.roundRect(x, y, 9, 4.6, 1);
    g.roundRect(x + 5, y + 5.6, 9, 4.6, 1);
    g.stroke();
  }
};
const wallOf = (g: G, b: Box, c: string, seed: number) => {
  g.beginPath();
  g.rect(b.x, b.y, b.w, b.h);
  g.fillStyle = c;
  g.fill();
  /* light from the right, and damp below */
  const l = g.createLinearGradient(b.x, 0, b.x + b.w, 0);
  l.addColorStop(0, "rgba(70,40,110,.22)");
  l.addColorStop(0.6, "rgba(255,210,150,0)");
  l.addColorStop(1, "rgba(255,205,130,.3)");
  g.fillStyle = l;
  g.fillRect(b.x, b.y, b.w, b.h);
  const d = g.createLinearGradient(0, b.y + b.h * 0.7, 0, b.y + b.h);
  d.addColorStop(0, "rgba(60,40,90,0)");
  d.addColorStop(1, "rgba(60,40,90,.24)");
  g.fillStyle = d;
  g.fillRect(b.x, b.y, b.w, b.h);
  bricks(g, b, seed, Math.round((b.w * b.h) / 2600));
};
const tiles = (g: G, c: string, shape: () => void, b: Box) => {
  g.save();
  shape();
  done(g, c, 2.4);
  g.clip();
  g.strokeStyle = "rgba(20,10,40,.28)";
  g.lineWidth = 1.5;
  for (let y = b.y + 6, k = 0; y < b.y + b.h; y += 8, k++)
    for (let x = b.x - 6 + (k % 2) * 6; x < b.x + b.w + 6; x += 12) {
      g.beginPath();
      g.arc(x, y, 6, 0.1, Math.PI - 0.1);
      g.stroke();
    }
  const l = g.createLinearGradient(b.x, 0, b.x + b.w, 0);
  l.addColorStop(0.3, "rgba(255,190,120,0)");
  l.addColorStop(1, "rgba(255,200,130,.38)");
  g.fillStyle = l;
  g.fillRect(b.x, b.y, b.w, b.h);
  g.restore();
  shape();
  g.strokeStyle = C.ink;
  g.lineWidth = 2.4;
  g.stroke();
};
const step = (g: G, d: Box) => {
  /* the frame around a door, and the stone in front of it */
  g.beginPath();
  g.roundRect(d.x - 4, d.y - 4, d.w + 8, d.h + 5, [d.w * 0.24, d.w * 0.24, 0, 0]);
  done(g, "#fdf3df", 2);
  box(g, d.x - 8, d.y + d.h, d.w + 16, 6, 2);
  done(g, "#a9a0b4", 2);
};
/** Behind everything. The rainbow comes in front of it, and then the houses. */
export const paintSky = (g: G, v: View) => {
  const { w, h, ground } = v;
  const sky = g.createLinearGradient(0, 0, w * 0.3, ground);
  sky.addColorStop(0, "#4a5590");
  sky.addColorStop(0.45, "#a58bb5");
  sky.addColorStop(0.8, "#ffc28a");
  sky.addColorStop(1, "#ffdf9f");
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);
  /* the low sun behind the last house */
  const sun = g.createRadialGradient(w * 0.94, ground * 0.5, 4, w * 0.94, ground * 0.5, w * 0.6);
  sun.addColorStop(0, "rgba(255,240,180,.95)");
  sun.addColorStop(0.2, "rgba(255,214,130,.55)");
  sun.addColorStop(1, "rgba(255,190,110,0)");
  g.fillStyle = sun;
  g.fillRect(0, 0, w, ground);
  /* the rain that goes away */
  for (const [x, y, r, c] of [
    [0.08, 0.1, 0.2, "#3c4479"],
    [0.3, 0.05, 0.2, "#454d85"],
    [0.52, 0.08, 0.14, "#6a6399"],
    [0.02, 0.24, 0.13, "#555a92"],
  ] as [number, number, number, string][]) {
    g.fillStyle = c;
    for (const [a, b, q] of [
      [0, 0, 1],
      [0.8, 0.14, 0.7],
      [-0.8, 0.12, 0.72],
      [0.3, -0.3, 0.72],
    ]) {
      oval(g, (x + a * r) * w, y * ground + b * r * w, q * r * w * 0.72, q * r * w * 0.36);
      g.fill();
    }
  }
};
/** Everything else that stands still: houses and the ground under them. */
export const paintHouses = (g: G, s: Street, v: View) => {
  const { w, h, ground } = v,
    first = v.homes[0],
    last = v.homes[v.homes.length - 1],
    wide = { x: first.x, w: last.x + last.w - first.x };
  /* other roofs, far away */
  g.fillStyle = "#8b74a5";
  for (let i = 0; i < 9; i++) {
    const x = (i / 8.4) * w - 20,
      q = 34 + spot(i, 9) * 40,
      y = ground - (ground - first.y) * (0.72 + spot(i, 4) * 0.2);
    g.beginPath();
    g.moveTo(x - q * 0.7, ground);
    g.lineTo(x - q * 0.7, y + 20);
    g.lineTo(x, y);
    g.lineTo(x + q * 0.7, y + 20);
    g.lineTo(x + q * 0.7, ground);
    g.fill();
  }
  /* trees beside a street that doesn't fill the picture */
  if (first.x > 26)
    for (const x of [first.x - 30, wide.x + wide.w + 30, first.x - 92, wide.x + wide.w + 92]) {
      if (x < -40 || x > w + 40) continue;
      line(g, [x, ground, x, ground - 60], C.ink, 11);
      line(g, [x, ground, x, ground - 60], "#6b4a3a", 7);
      for (const [a, b, r] of [
        [-16, -66, 20],
        [16, -68, 20],
        [0, -90, 25],
      ]) {
        oval(g, x + a, ground + b, r);
        done(g, "#4c7a5c", 2.4);
      }
      for (const [a, b, r] of [
        [-14, -68, 17],
        [14, -70, 17],
        [1, -90, 21],
      ]) {
        oval(g, x + a, ground + b, r);
        done(g, "#5a8d66", 0);
      }
    }
  if (v.flat) {
    /* one big house with a gallery */
    const top = first.y,
      b: Box = { x: wide.x - 6, y: top - (ground - top) * 0.16, w: wide.w + 12, h: (ground - top) * 0.16 };
    for (const q of [0.2, 0.7]) chimney(g, b.x + b.w * q, b.y + 8);
    tiles(g, ROOF[1], () => poly(g, [b.x, b.y + b.h, b.x + 16, b.y, b.x + b.w - 16, b.y, b.x + b.w, b.y + b.h]), b);
    s.homes.forEach((_, d) => wallOf(g, v.homes[d], WALL[((d % s.cols) * 2 + (d < s.cols ? 0 : 1)) % WALL.length], d));
    g.strokeStyle = C.ink;
    g.lineWidth = 2.4;
    g.strokeRect(wide.x, top, wide.w, ground - top);
    for (let i = 1; i < s.cols; i++) {
      const x = wide.x + (i * wide.w) / s.cols;
      line(g, [x, top, x, ground], "rgba(50,30,70,.5)", 2);
    }
  } else
    v.homes.forEach((b, d) => {
      const q = (d * 2 + s.homes.length) % 3,
        up = b.h * (0.02 + spot(d, s.who.length) * 0.05),
        r: Box = { x: b.x, y: b.y - b.h * 0.24, w: b.w, h: b.h * 0.24 + up };
      chimney(g, b.x + b.w * (d % 2 ? 0.22 : 0.76), r.y + r.h * 0.42);
      wallOf(g, { ...b, y: b.y + up, h: b.h - up }, WALL[(d * 2 + 1 + s.cols) % WALL.length], d + 1);
      const y = r.y + r.h;
      tiles(
        g,
        ROOF[(d + s.cols) % ROOF.length],
        q === 0
          ? () => poly(g, [b.x - 2, y, b.x + b.w / 2, r.y, b.x + b.w + 2, y])
          : q === 1
            ? () =>
                poly(g, [
                  b.x - 2,
                  y,
                  b.x + b.w * 0.16,
                  r.y + r.h * 0.2,
                  b.x + b.w * 0.84,
                  r.y + r.h * 0.2,
                  b.x + b.w + 2,
                  y,
                ])
            : () => curve2(g, b.x - 2, y, b.w + 4, r.h),
        r,
      );
      if (q === 0) {
        oval(g, b.x + b.w / 2, r.y + r.h * 0.62, b.w * 0.08);
        done(g, "#ffd98a", 2);
      }
      g.strokeStyle = C.ink;
      g.lineWidth = 2.2;
      g.strokeRect(b.x, b.y + up, b.w, b.h - up);
    });
  s.homes.forEach((_, d) => {
    windowOf(g, v.windows[d]);
    step(g, v.doors[d]);
  });
  /* the pavement: wet stones */
  const wet = g.createLinearGradient(0, ground, 0, h);
  wet.addColorStop(0, "#6f6390");
  wet.addColorStop(1, "#3a3560");
  g.fillStyle = wet;
  g.fillRect(0, ground, w, h - ground);
};
const chimney = (g: G, x: number, y: number) => {
  box(g, x - 6, y - 16, 12, 34, 1);
  done(g, "#9a5f55", 2);
  box(g, x - 8, y - 20, 16, 6, 1);
  done(g, "#b87a6c", 2);
};
const curve2 = (g: G, x: number, y: number, w: number, h: number) => {
  g.beginPath();
  g.moveTo(x, y);
  g.bezierCurveTo(x + w * 0.1, y - h * 1.1, x + w * 0.35, y - h * 0.9, x + w / 2, y - h);
  g.bezierCurveTo(x + w * 0.65, y - h * 0.9, x + w * 0.9, y - h * 1.1, x + w, y);
  g.closePath();
};
let copy: HTMLCanvasElement | undefined;
/** What the houses throw onto the wet stones, and the joints between these. `all` is the picture with everything in it. */
export const mirror = (g: G, v: View, all: HTMLCanvasElement, dpr: number, time: number, still: boolean) => {
  const { w, h, ground } = v,
    deep = h - ground,
    slices = 22,
    /* a copy of what stands above the water, small: drawing a canvas onto itself costs a whole copy for every slice */
    small = Math.min(1, dpr) * 0.75,
    high = Math.min(ground, deep * 1.25 + 2),
    top = ground - high;
  copy ??= document.createElement("canvas");
  const cw = Math.ceil(w * small),
    ch = Math.ceil(high * small);
  if (copy.width !== cw || copy.height !== ch) Object.assign(copy, { width: cw, height: ch });
  copy.getContext("2d")!.drawImage(all, 0, top * dpr, w * dpr, high * dpr, 0, 0, cw, ch);
  g.save();
  for (let i = 0; i < slices; i++) {
    const y = (i / slices) * deep,
      q = deep / slices,
      shift = still ? 0 : Math.sin(time * 1.3 + i * 0.9) * (0.6 + i * 0.12),
      from = high - (y + q) * 1.25;
    g.globalAlpha = mix(0.55, 0.12, i / slices);
    g.drawImage(copy, 0, Math.max(0, from * small), cw, q * 1.25 * small, shift, ground + y, w, q + 0.6);
  }
  g.restore();
};
export const stones = (g: G, v: View) => {
  const { w, h, ground } = v;
  g.save();
  g.lineWidth = 1.5;
  for (let r = 0, y = ground + 7; y < h + 12; r++) {
    const q = 9 + r * 2.4,
      n = 30 + r * 7;
    for (let x = -n + (r % 2) * n * 0.5, i = 0; x < w + n; x += n, i++) {
      g.beginPath();
      g.roundRect(x + 1.5, y, n - 3, q - 2.4, 4);
      g.fillStyle = `rgba(30,22,60,${0.05 + spot(i, r) * 0.13})`;
      g.fill();
      g.strokeStyle = "rgba(25,18,52,.38)";
      g.stroke();
      g.strokeStyle = "rgba(255,225,190,.16)";
      g.beginPath();
      g.moveTo(x + 6, y + 0.8);
      g.lineTo(x + n - 7, y + 0.8);
      g.stroke();
    }
    y += q;
  }
  line(g, [0, ground, w, ground], C.ink, 3);
  line(g, [0, ground + 3.4, w, ground + 3.4], "#b9aecb", 3.6);
  g.restore();
};
/** What lives at a home: on top of the walls, and it moves. `open` from 0 to 1. */
export const homeThings = (g: G, h: Home, d: number, v: View, time: number, open: number, inside?: () => void) => {
  const r = v.doors[d],
    b = v.windows[d],
    c = v.homes[d];
  if (h.has.includes("cat")) {
    const k = Math.min(b.h / 34, b.w / 33);
    g.save();
    g.translate(b.x + b.w / 2 - 2 * k, b.y + b.h + 2);
    g.scale(k, k);
    cat(g, time, d * 1.7);
    g.restore();
  }
  if (h.has.includes("flowers")) {
    const k = (b.w + 12) / 40;
    g.save();
    g.translate(b.x + b.w / 2, b.y + b.h + 6);
    g.scale(k, k);
    flowers(g);
    g.restore();
  }
  door(g, h.door, r, open, inside);
  const k = Math.max(0.8, r.w / 36);
  /* well inside the walls of this home, so that nobody asks whose it is */
  const side = v.flat ? r.x + r.w + 12 * k : c.x + c.w - Math.max(9 * k, (c.w - r.w) / 4);
  if (h.has.includes("lamp")) {
    const x = v.flat ? side + 2 * k : r.x + r.w / 2,
      y = v.flat ? r.y + 8 * k : r.y - 15 * k;
    line(g, v.flat ? [x - 9 * k, y - 14 * k, x, y - 12 * k] : [x, y - 12 * k, x, y - 17 * k], C.ink, 3);
    g.save();
    g.translate(x, y);
    g.scale(k * 1.08, k * 1.08);
    lamp(g, time, d);
    g.restore();
  }
  if (h.has.includes("umbrella")) {
    g.save();
    g.translate(side - 2 * k, r.y + r.h + 1);
    g.scale(k * 1.05, k * 1.05);
    umbrella(g);
    g.restore();
  }
};
export const gallery = (g: G, v: View, cols: number) => {
  /* the floor of the upper doors, and a thin rail in front of it */
  const a = v.homes[0],
    b = v.homes[cols - 1],
    y = a.y + a.h;
  box(g, a.x - 4, y - 4, b.x + b.w - a.x + 8, 8, 2);
  done(g, "#8a7a98", 2);
  for (let i = 0; i < cols; i++) {
    const h = v.homes[i],
      d = v.doors[i],
      from = d.x + d.w + 12,
      to = h.x + h.w + (i < cols - 1 ? v.doors[i + 1].x - 12 - v.homes[i + 1].x : 0);
    line(g, [from, y - 20, to, y - 20], C.ink, 3);
    for (let x = from; x <= to + 0.1; x += (to - from) / Math.max(2, Math.round((to - from) / 9)))
      line(g, [x, y - 20, x, y - 4], C.ink, 1.8);
  }
};
export const stampOf = (g: G, w: Who, size: number, mood: Mood = "calm") => {
  const r = size / 2;
  g.beginPath();
  g.rect(-r, -r, size, size);
  g.fillStyle = "#fffdf4";
  g.fill();
  g.strokeStyle = C.ink;
  g.lineWidth = Math.max(1, size * 0.04);
  g.stroke();
  g.save();
  const e = r * 0.84;
  g.beginPath();
  g.rect(-e, -e, e * 2, e * 2);
  g.fillStyle = BACK[w];
  g.fill();
  g.clip();
  g.translate(0, r * 0.24);
  g.scale(size / 52, size / 52);
  bust(g, w, mood);
  g.restore();
};
/** Its middle at 0, 0. */
export const parcel = (g: G, w: Who, size: number, tall = 0) => {
  const r = size / 2;
  g.save();
  oval(g, 0, r * 0.95 + tall, r * 1.02, r * 0.2);
  done(g, `rgba(20,12,45,${tall ? 0.2 : 0.38})`, 0);
  box(g, -r, -r * 0.94, size, size * 0.94, size * 0.06);
  const c = g.createLinearGradient(-r, -r, r, r);
  c.addColorStop(0, "#dba365");
  c.addColorStop(1, "#b5763b");
  done(g, c, Math.max(1.8, size * 0.045));
  /* string, and the ink that ran */
  for (const q of [-0.72, 0.72]) line(g, [q * r, -r * 0.9, q * r, r * 0.9], "#f6e7c4", size * 0.045);
  g.translate(0, -r * 0.03);
  stampOf(g, w, size * 0.76);
  g.restore();
};

export const rainbow = (g: G, v: View, k: number) => {
  g.save();
  const r = Math.min(v.w * 0.62, v.ground * 0.95);
  ["#ff6b6b", "#ffa94d", "#ffe066", "#69db7c", "#4dabf7", "#9775fa"].forEach((c, i) => {
    g.globalAlpha = 0.5;
    g.strokeStyle = c;
    g.lineWidth = 7;
    g.beginPath();
    g.arc(v.w * 0.46, v.ground * 1.02, r - i * 6.4, Math.PI, Math.PI * (1 + k));
    g.stroke();
  });
  g.restore();
};
/** `much` from 0 to 1. */
export const rain = (g: G, v: View, much: number, time: number) => {
  g.save();
  if (much > 0) {
    g.fillStyle = `rgba(36,34,80,${much * 0.34})`;
    g.fillRect(0, 0, v.w, v.h);
    g.strokeStyle = "rgba(210,225,255,.55)";
    g.lineWidth = 1.5;
    g.lineCap = "round";
    g.beginPath();
    const n = Math.round(much * 130);
    for (let i = 0; i < n; i++) {
      const q = 1.5 + spot(i, 1) * 0.9,
        y = ((time * q + spot(i, 2)) % 1) * (v.h + 30) - 15,
        x = spot(i, 3) * (v.w + 60) - y * 0.14;
      g.moveTo(x, y);
      g.lineTo(x - 2.4, y + 15);
    }
    g.stroke();
  }
  /* rings on the wet stones, and a last drop now and then from the roofs */
  g.lineWidth = 1.3;
  for (let i = 0; i < 4 + much * 22; i++) {
    const t = (time * (0.5 + spot(i, 5) * 0.4) + spot(i, 6)) % 1,
      turn = Math.floor(time * (0.5 + spot(i, 5) * 0.4) + spot(i, 6));
    g.strokeStyle = `rgba(230,236,255,${0.5 * (1 - t)})`;
    oval(
      g,
      spot(i, turn + 7) * v.w,
      v.ground + 9 + spot(i, turn + 8) * (v.h - v.ground - 12),
      2 + t * 11,
      0.8 + t * 3.6,
    );
    g.stroke();
  }
  g.restore();
};
