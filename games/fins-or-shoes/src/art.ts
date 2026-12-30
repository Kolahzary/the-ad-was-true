// Everything that is drawn: the runners in all their poses, the things, the ground, and what stands along the way.
import { C, box, curve, done, line, mix, oval, poly, rod, spot, words, type G } from "./brush.ts";
import { LOOKS, SKIN, head, type Mood } from "./people.ts";
import type { Kind, Seg, Tool } from "./rules.ts";

/* ---------- the five things ---------- */
/** An umbrella, its handle at 0,0, open upwards. */
export const umbrella = (g: G, k = 1, c = "#e5484d") => {
  g.save();
  g.scale(k, k);
  rod(g, [0, 0, 0, -44], C.woodL, 3.4);
  curve(g, "M0 -1C0 8 -9 8 -9 1", 0, 0, null, 7);
  curve(g, "M0 -1C0 8 -9 8 -9 1", 0, 0, null, 3.6, C.woodL);
  curve(
    g,
    "M-36 -38C-32 -72 32 -72 36 -38C28 -45 20 -45 12 -38C5 -45 -5 -45 -12 -38C-20 -45 -28 -45 -36 -38Z",
    0,
    0,
    c,
    3,
  );
  curve(g, "M-12 -38C-10 -56 -5 -62 0 -64C5 -62 10 -56 12 -38C5 -45 -5 -45 -12 -38Z", 0, 0, "#fff", 2.4);
  line(g, [0, -64, 0, -69], C.ink, 4);
  g.restore();
};
export const tray = (g: G, w = 30) => {
  curve(
    g,
    `M${-w} -5C${-w - 5} 5 ${-w + 6} 5 ${-w + 10} 5H${w - 10}C${w - 6} 5 ${w + 5} 5 ${w} -5C${w - 6} -1 ${-w + 6} -1 ${-w} -5Z`,
    0,
    0,
    "#c9ccd8",
    2.8,
  );
  line(g, [-w + 10, 1.5, w - 14, 1.5], "#fff", 2);
};
export const pick = (g: G) => {
  rod(g, [0, 14, 0, -20], C.woodL, 4.4);
  curve(g, "M-17 -12C-10 -24 10 -24 18 -14L14 -13C8 -19 -8 -19 -14 -9Z", 0, 0, "#c9d2e0", 2.6);
};
const shoe = (g: G, x: number, y: number, turn = 0, c = "#e5484d") => {
  g.save();
  g.translate(x, y);
  g.rotate(turn);
  curve(g, "M-6 -7H3C4 -3 12 -4 12 1V4H-6Z", 0, 0, c, 2.4);
  line(g, [-6, 4, 12, 4], "#fff", 2.4);
  g.restore();
};
const fin = (g: G, x: number, y: number, turn = 0, k = 1) => {
  g.save();
  g.translate(x, y);
  g.rotate(turn);
  g.scale(k, k);
  curve(g, "M-6 -6C0 -9 6 -6 24 0C28 2 27 6 22 6H-5C-9 5 -9 -3 -6 -6Z", 0, 0, "#25b39a", 2.6);
  line(g, [6, -1, 20, 3], "#8ff0d6", 2);
  g.restore();
};
/** Big, for a button. Around 0,0, about 60 wide. */
export const thing = (g: G, t: Tool) => {
  g.save();
  if (t === "shoes") {
    g.scale(2.1, 2.1);
    shoe(g, -7, -4);
    shoe(g, 0, 5);
  } else if (t === "fins") {
    g.scale(1.45, 1.45);
    fin(g, -11, -7, -0.25);
    fin(g, -9, 8, -0.08);
  } else if (t === "pick") {
    g.rotate(0.6);
    g.scale(1.5, 1.5);
    pick(g);
  } else if (t === "umbrella") {
    g.translate(0, 26);
    g.scale(0.82, 0.82);
    umbrella(g);
  } else {
    g.rotate(-0.25);
    oval(g, 0, 2, 32, 20);
    done(g, "#c9ccd8", 3);
    oval(g, 0, 1, 24, 13);
    done(g, "#e6e8f0", 2);
    line(g, [-10, -5, 6, -7], "#fff", 3);
  }
  g.restore();
};

/* ---------- a runner ---------- */
export interface Shown {
  who: number;
  k: Kind;
  tool: Tool;
  /** Grows with the way it ran, in metres. */
  far: number;
  time: number;
  mood: Mood;
  /** Lies there with stars around the head. */
  stun?: boolean;
  /** Which way the ground leans. */
  lean?: number;
  ghost?: boolean;
  /** Stands and waits. */
  wait?: boolean;
  /** Jumps for joy. */
  joy?: boolean;
}
const PANTS = "#3d3560";
const limb = (g: G, p: number[], c: string, w: number) => {
  line(g, p, C.ink, w + 4.4);
  line(g, p, c, w);
};
const foot = (g: G, tool: Tool, x: number, y: number, turn = 0) => {
  if (tool === "fins") fin(g, x + 1, y - 3, turn, 0.95);
  else shoe(g, x, y - 4, turn, tool === "shoes" ? "#e5484d" : "#8b5a3c");
};
/** Feet at 0,0, about 66 high. */
export const runner = (g: G, s: Shown) => {
  const l = LOOKS[s.who],
    skin = SKIN[l.skin],
    ph = s.far * 1.75,
    { k, tool } = s,
    sway = Math.sin(s.time * 3 + s.who);
  g.save();
  if (s.ghost) g.globalAlpha = 0.42;
  const face = (x: number, y: number, turn = 0) => {
    g.save();
    g.translate(x, y);
    g.rotate(turn);
    g.scale(0.43, 0.43);
    head(g, s.who, { signs: [0, 0, 0, 0, 0, 0], mood: s.stun ? "shock" : s.mood, time: s.time });
    g.restore();
    if (s.stun)
      for (let i = 0; i < 3; i++) {
        const a = s.time * 6 + i * 2.1;
        words(g, "★", x + Math.cos(a) * 19, y - 20 + Math.sin(a) * 5, 13, C.gold, 3);
      }
  };
  const body = (x: number, y: number, turn = 0) => {
    g.save();
    g.translate(x, y);
    g.rotate(turn);
    box(g, -10, -13, 20, 27, 9);
    done(g, l.coat, 2.8);
    line(g, [-6, 3, 6, 3], "rgba(255,255,255,.55)", 3);
    g.restore();
  };
  const carried = tool === "umbrella" || tool === "pick" || tool === "tray";
  /* what is on the back while it can't be used */
  const pack = (x: number, y: number) => {
    if (!carried) return;
    g.save();
    g.translate(x, y);
    if (tool === "umbrella") {
      g.rotate(-0.5);
      line(g, [0, 16, 0, -22], C.ink, 11);
      line(g, [0, 14, 0, -20], "#e5484d", 6);
    } else if (tool === "tray") {
      oval(g, 0, 0, 7, 17, 0.1);
      done(g, "#c9ccd8", 2.6);
    } else {
      g.rotate(-0.4);
      g.scale(0.85, 0.85);
      pick(g);
    }
    g.restore();
  };
  const legs = (spread: number, lift: number, hip: [number, number] = [0, -18]) => {
    for (const q of [Math.PI, 0]) {
      const x = Math.sin(ph + q) * spread,
        y = -Math.max(0, Math.cos(ph + q)) * lift;
      limb(g, [hip[0], hip[1], mix(hip[0], x, 0.5) + 4, mix(hip[1], y, 0.5) - 1, x, y - 5], PANTS, 6.5);
      foot(g, tool, x, y, y < -3 ? 0.5 : 0);
    }
  };
  const arms = (n: number) => {
    const a = Math.sin(ph) * n;
    limb(g, [2, -36, -4 - a * 0.6, -27, 4 - a, -22], l.coat, 5.5);
    oval(g, 4 - a, -22, 4);
    done(g, skin, 2);
  };
  const sit = () => {
    limb(g, [-4, -12, 9, -16, 20, -8], PANTS, 6.5);
    foot(g, tool === "tray" || tool === "umbrella" ? "tray" : tool, 20, -5, -0.4);
    body(-5, -24, -0.12);
  };
  const steep = k === "cliff";
  if (s.joy) {
    const h = Math.abs(Math.sin(s.time * 7)) * 12;
    g.translate(0, -h);
    legs(7, 3);
    body(0, -28);
    for (const d of [-1, 1]) {
      limb(g, [d * 8, -36, d * 17, -46, d * 15, -60], l.coat, 5.5);
      oval(g, d * 15, -61, 4);
      done(g, skin, 2);
    }
    face(0, -54);
  } else if (s.wait) {
    for (const x of [-5, 5]) {
      limb(g, [x * 0.6, -18, x, -6], PANTS, 6.5);
      foot(g, tool, x, 0);
    }
    body(0, -28);
    face(0, -54 + sway * 0.6);
    held(g, tool, 10, -28, s.time);
    limb(g, [6, -36, 12, -30], l.coat, 5.5);
    oval(g, 12, -29, 4);
    done(g, skin, 2);
  } else if (s.stun) {
    g.translate(0, -7);
    g.rotate(-1.45);
    legs(5, 0, [0, -16]);
    body(0, -28);
    face(0, -54, 0.4);
  } else if (tool === "umbrella" && (k === "gap" || k === "lift")) {
    g.translate(0, -14 + sway * 2);
    g.rotate(k === "gap" ? 0.1 + sway * 0.05 : sway * 0.05);
    for (const q of [-1, 1]) {
      const x = q * 5 - 5 + Math.sin(s.time * 5 + q) * 3;
      limb(g, [0, -18, x * 0.4 + 2, -10, x, -2], PANTS, 6.5);
      foot(g, tool, x, 3, 0.5);
    }
    body(0, -28);
    face(-2, -54);
    limb(g, [6, -36, 14, -44, 15, -58], l.coat, 5.5);
    g.save();
    g.translate(15, -56);
    umbrella(g, 1.12);
    g.restore();
    oval(g, 15, -58, 4.5);
    done(g, skin, 2);
  } else if (k === "river" && tool === "umbrella") {
    /* a boat */
    g.translate(0, sway * 2);
    g.save();
    g.translate(0, -2);
    g.scale(1.05, -0.78);
    curve(g, "M-36 8C-32 -44 32 -44 36 8Z", 0, 0, "#e5484d", 3);
    curve(g, "M-12 8C-10 -24 10 -24 12 8Z", 0, 0, "#fff", 2.4);
    g.restore();
    body(-2, -22);
    face(-2, -48);
    const a = Math.sin(s.time * 6) * 9;
    rod(g, [2 + a, -34, 22 - a, 6], C.woodL, 3.4);
    limb(g, [3, -28, 10 + a * 0.4, -22], l.coat, 5.5);
  } else if (k === "river" && tool === "fins") {
    /* swims */
    g.translate(-2, 3);
    for (const q of [0, 1]) {
      const y = Math.sin(s.time * 16 + q * Math.PI) * 5;
      limb(g, [-14, -8, -26, -6 + y * 0.4], PANTS, 6);
      fin(g, -30, -5 + y, Math.PI - 0.1 * y, 0.95);
    }
    g.save();
    g.translate(-4, -9);
    g.rotate(1.42);
    box(g, -9, -13, 18, 27, 9);
    done(g, l.coat, 2.8);
    g.restore();
    const a = s.time * 9,
      x = 8 + Math.cos(a) * 17,
      y = -10 + Math.sin(a) * 15;
    face(12, -20, 0.1);
    limb(g, [6, -11, (6 + x) / 2 + 4, (y - 11) / 2 - 4, x + 5, y], l.coat, 5.5);
    oval(g, x + 5, y, 4);
    done(g, skin, 2);
  } else if (tool === "tray" && k !== "cliff" && k !== "gap" && k !== "lift") {
    const push = k === "down" || k === "ice" ? 0 : Math.sin(ph * 1.2) * 8;
    g.translate(push * 0.3, k === "river" ? sway * 2 : 0);
    tray(g, 27);
    g.translate(0, -2);
    sit();
    face(-4, -50, k === "down" ? -0.1 : 0);
    if (k === "down" || k === "ice") {
      /* arms up */
      limb(g, [-2, -33, 9, -42, 12, -54], l.coat, 5.5);
      oval(g, 12, -55, 4);
      done(g, skin, 2);
    } else {
      limb(g, [-4, -30, -10 + push, -18, -14 + push * 1.6, -2], l.coat, 5.5);
      oval(g, -14 + push * 1.6, -1, 4);
      done(g, skin, 2);
    }
  } else if (steep) {
    /* on the wall, the face to it */
    const a = Math.sin(ph * (tool === "pick" ? 1.1 : 2)) * 8;
    pack(-13, -30);
    limb(g, [0, -18, 9, -14 + a * 0.6, 12, -5 + a], PANTS, 6.5);
    foot(g, tool, 10, -1 + a, -0.8);
    limb(g, [0, -18, 6, -6 - a * 0.6, 10, 2 - a], PANTS, 6.5);
    foot(g, tool, 8, 5 - a, -0.8);
    body(-2, -28, 0.1);
    face(-3, -54, 0.12);
    limb(g, [4, -36, 14, -42 + a, 16, -52 + a], l.coat, 5.5);
    if (tool === "pick") {
      g.save();
      g.translate(18, -56 + a);
      g.rotate(0.35 + a * 0.05);
      g.scale(0.9, 0.9);
      pick(g);
      g.restore();
    }
    oval(g, 16, -53 + a, 4);
    done(g, skin, 2);
  } else if (tool === "umbrella" && k === "wind") {
    /* the wind carries it: only the toes touch the ground */
    g.translate(0, -9 - Math.abs(Math.sin(s.time * 4)) * 8);
    g.rotate(0.3);
    legs(10, 4);
    body(0, -28);
    face(0, -54, -0.15);
    g.save();
    g.translate(15, -44);
    g.rotate(0.5);
    umbrella(g, 1.05);
    g.restore();
    limb(g, [4, -36, 15, -44], l.coat, 5.5);
    oval(g, 15, -45, 4.5);
    done(g, skin, 2);
  } else {
    /* on foot, well or badly */
    const slip = k === "ice" && tool !== "pick",
      wet = k === "river" || k === "mud" || k === "gap",
      clumsy = tool === "fins";
    if (slip) g.rotate(Math.sin(s.time * 11) * 0.16);
    else g.rotate(clumsy ? Math.sin(ph * 1.2) * 0.1 : wet ? 0.05 : 0.13);
    if (tool === "pick") pack(-12, -30);
    legs(slip ? 17 : clumsy || wet ? 9 : 14, clumsy ? 12 : wet ? 5 : 9);
    body(0, -28 - Math.abs(Math.sin(ph)) * 2);
    face(1, -54 - Math.abs(Math.sin(ph)) * 2);
    if (tool === "umbrella") {
      g.save();
      g.translate(13, -34);
      g.rotate(k === "ice" ? 0.35 : 0.08);
      umbrella(g, 1);
      g.restore();
      limb(g, [3, -36, 13, -34], l.coat, 5.5);
      oval(g, 13, -35, 4.5);
      done(g, skin, 2);
    } else if (slip) {
      for (const d of [-1, 1]) limb(g, [d * 6, -36, d * 20, -40 + Math.sin(s.time * 13 + d) * 8], l.coat, 5.5);
    } else arms(tool === "tray" ? 3 : 10);
    if (tool === "tray") {
      g.save();
      g.translate(8, -26);
      oval(g, 0, 0, 8, 19, 0.15);
      done(g, "#c9ccd8", 2.6);
      g.restore();
    }
  }
  g.restore();
};
/** In the hand of somebody who waits. */
const held = (g: G, t: Tool, x: number, y: number, time: number) => {
  g.save();
  g.translate(x, y);
  if (t === "umbrella") umbrella(g, 1);
  else if (t === "pick") {
    g.rotate(0.2 + Math.sin(time * 2) * 0.05);
    pick(g);
  } else if (t === "tray") {
    oval(g, 3, 2, 8, 19, 0.15);
    done(g, "#c9ccd8", 2.6);
  }
  g.restore();
};

/* ---------- small pictures of the ground ---------- */
export const NAMES: Record<Kind, string> = {
  road: "road",
  river: "river",
  cliff: "cliff",
  gap: "nothing",
  ice: "ice",
  down: "downhill",
  mud: "mud",
  wind: "wind",
  lift: "warm air",
};
/** Around 0,0, 44 wide and 34 high. */
export const sign = (g: G, k: Kind) => {
  g.save();
  box(g, -22, -17, 44, 34, 8);
  g.save();
  g.clip();
  g.fillStyle = k === "ice" ? "#d5f1ff" : "#bfe6ff";
  g.fillRect(-22, -17, 44, 34);
  const ground = (c: string, d: string) => curve(g, d, 0, 0, c, 2.4);
  if (k === "road" || k === "wind") {
    ground("#e2b877", "M-24 7H24V20H-24Z");
    for (const x of [-15, -3, 9]) line(g, [x, 12, x + 6, 12], "#fff", 2.4);
  }
  if (k === "road") {
    oval(g, 11, -5, 7);
    done(g, "#6cc36a", 2.2);
    line(g, [11, 1, 11, 7], C.ink, 3);
  }
  if (k === "wind") {
    line(g, [-6, 7, -6, -13], C.ink, 3);
    curve(g, "M-6 -13C2 -16 8 -9 16 -12V-3C8 0 2 -7 -6 -4Z", 0, 0, "#ff8a3c", 2.2);
  }
  if (k === "river") {
    ground("#3f9fe0", "M-24 0Q-18 -5 -12 0T0 0T12 0T24 0V20H-24Z");
    line(g, [-12, 9, -4, 9], "#cfeeff", 2.4);
    line(g, [4, 6, 12, 6], "#cfeeff", 2.4);
  }
  if (k === "cliff") ground("#a59bb5", "M-24 20V12H0L6 -10H24V20Z");
  if (k === "gap") {
    ground("#7cc367", "M-24 0H-12V20H-24ZM12 0H24V20H12Z");
    curve(g, "M0 -9V10M-5 5L0 11L5 5", 0, 0, null, 3);
  }
  if (k === "ice") {
    ground("#8fd6f7", "M-24 6H24V20H-24Z");
    for (const a of [0, 1.05, 2.1])
      line(g, [Math.cos(a) * -8, -6 + Math.sin(a) * -8, Math.cos(a) * 8, -6 + Math.sin(a) * 8], C.ink, 2.4);
  }
  if (k === "down") ground("#7cc367", "M-24 -9L24 14V20H-24Z");
  if (k === "mud") {
    ground("#8a5a3a", "M-24 2C-12 -3 0 6 10 1S24 2 24 2V20H-24Z");
    for (const [x, y, r] of [
      [-9, 9, 4],
      [6, 11, 3],
    ])
      (oval(g, x, y, r), done(g, "#a87148", 2));
  }
  if (k === "lift") {
    for (const x of [-10, 0, 10]) curve(g, "M0 14C-5 8 5 4 0 -2C-4 -6 3 -9 0 -13", x, 0, null, 3, "#ff8a3c");
  }
  g.restore();
  box(g, -22, -17, 44, 34, 8);
  g.strokeStyle = C.ink;
  g.lineWidth = 2.6;
  g.stroke();
  g.restore();
};

/* ---------- the ground ---------- */
/** How wide the track is on the screen, from the front to the back. */
export const BAND = 30;
const TOP: Record<Kind, string> = {
  road: "#e6c086",
  wind: "#ecd09a",
  river: "#4aa8e8",
  cliff: "#b7adc6",
  gap: "#000",
  ice: "#d9f3ff",
  down: "#8fd06f",
  mud: "#7a4c30",
  lift: "#000",
};
const FRONT: Record<Kind, string> = {
  road: "#a8683f",
  wind: "#a8683f",
  river: "#8a5636",
  cliff: "#8a7f9e",
  gap: "#6a4030",
  ice: "#7fb9dc",
  down: "#96603c",
  mud: "#5d3823",
  lift: "#000",
};
export interface Place {
  /** Metres to points. */
  X: (m: number) => number;
  Y: (m: number) => number;
  M: number;
  /** The lower edge of the picture. */
  low: number;
  time: number;
}
const quad = (g: G, x: number, y: number, a: number, b: number, h: number, c: string) => {
  poly(g, [x, y, a, b, a, b + h, x, y + h]);
  g.fillStyle = c;
  g.fill();
};
export const WET = 2.5;
/** Behind the runners. */
export const ground = (g: G, s: Seg, p: Place) => {
  const x = p.X(s.x),
    y = p.Y(s.y),
    a = p.X(s.x1),
    b = p.Y(s.y1),
    { k } = s,
    thin = s.way > 0;
  if (k === "lift") {
    /* a chimney, and warm air above it */
    const cx = x + 18;
    for (let i = 0; i < 4; i++) {
      const u = (p.time * 0.5 + i / 4) % 1;
      g.globalAlpha = 0.75 * (1 - u);
      curve(
        g,
        "M0 0C-9 -9 9 -17 0 -27C-7 -35 6 -40 0 -48",
        cx + (i % 2 ? 11 : -9),
        mix(y - 20, b - 20, u),
        null,
        5,
        "#ff9d4a",
      );
      g.globalAlpha = 1;
    }
    box(g, cx - 19, y - BAND - 26, 38, 40, 3);
    done(g, "#c25a45", 2.8);
    box(g, cx - 24, y - BAND - 34, 48, 12, 3);
    done(g, "#e2806a", 2.8);
    return;
  }
  if (k === "gap") {
    if (thin) return;
    const deep = 5.6 * p.M;
    /* one looks through: haze, and the far side of the valley lower down */
    const haze = g.createLinearGradient(0, y - BAND, 0, y + deep);
    haze.addColorStop(0, "#d3ebf5");
    haze.addColorStop(1, "#a9b9d6");
    g.fillStyle = haze;
    poly(g, [x, y - BAND, a, b - BAND, a, b + deep, x, y + deep]);
    g.fill();
    g.save();
    g.clip();
    [
      ["#a7b4d3", 0.34, 70],
      ["#8794bd", 0.58, 46],
    ].forEach(([c, h, w], j) => {
      g.fillStyle = c as string;
      g.beginPath();
      g.moveTo(x, y + deep);
      for (let i = 0; i * (w as number) < a - x + 140; i++) {
        const q = x + i * (w as number) - 30,
          v = y + deep * ((h as number) + spot(i, 3 + j) * 0.12);
        g.lineTo(q, v);
        g.lineTo(q + (w as number) * 0.62, v);
      }
      g.lineTo(a + 60, y + deep);
      g.fill();
    });
    /* the walls on both sides */
    g.fillStyle = "#6b4238";
    poly(g, [
      x,
      y - BAND,
      x + 12,
      y - BAND,
      x + 7,
      y + deep * 0.3,
      x + 20,
      y + deep * 0.6,
      x + 13,
      y + deep,
      x,
      y + deep,
    ]);
    g.fill();
    poly(g, [a, b - BAND, a - 24, b - BAND, a - 22, b + deep * 0.5, a - 28, b + deep, a, b + deep]);
    g.fill();
    g.restore();
    quad(g, x, y + deep - 8, a, b + deep - 8, Math.max(20, p.low - Math.min(y, b)), "#5d3a34");
    /* hay, and a ladder to come out */
    for (let i = 0; i < (a - x) / 26; i++) {
      oval(g, x + 14 + i * 26, y + deep - 6, 18, 11);
      done(g, i % 2 ? "#e8bf4c" : "#f0cf66", 2.2);
    }
    for (const q of [-19, -5]) line(g, [a + q, b - 4, a + q, b + deep - 10], C.ink, 6);
    for (const q of [-19, -5]) line(g, [a + q, b - 4, a + q, b + deep - 10], C.woodL, 2.8);
    for (let i = 10; i < deep - 10; i += 15) line(g, [a - 19, b + i, a - 5, b + i], C.woodL, 3.4);
    line(g, [x, y - BAND, x, y + deep], C.ink, 3);
    line(g, [a, b - BAND, a, b + deep], C.ink, 3);
    return;
  }
  const { under } = s;
  if (under) {
    /* a tunnel in the earth */
    const h = 4 * p.M;
    poly(g, [x, y - h, a, b - h, a, b + 3, x, y + 3]);
    g.fillStyle = "#3b2838";
    g.fill();
    line(g, [x, y - h, a, b - h], C.ink, 3);
    for (let q = x + 40; q < a - 20; q += 120) {
      const v = mix(y, b, (q - x) / (a - x));
      oval(g, q, v - h + 26, 24);
      g.fillStyle = "rgba(255,200,90,.22)";
      g.fill();
      oval(g, q, v - h + 26, 7);
      done(g, "#ffd95e", 2.2);
    }
  }
  const body = thin ? (k === "cliff" ? 0 : under ? 14 : 13) : Math.max(60, p.low - Math.min(y, b) + 40);
  if (k === "river") {
    const d = WET * p.M;
    /* the bed, and the water in front of the far bank */
    poly(g, [x, y - BAND + 4, a, b - BAND + 4, a, b + d, x, y + d]);
    g.fillStyle = "#2c7fc0";
    g.fill();
    quad(g, x, y + d - 14, a, b + d - 14, thin ? 26 : body, "#c79a62");
    line(g, [x, y + d - 14, a, b + d - 14], C.ink, 2.6);
    for (let i = 0; i * 46 < a - x - 30; i++) {
      const q = x + 24 + i * 46;
      if (spot(s.i, i) < 0.5) curve(g, "M0 0C-6 -9 6 -14 0 -24", q, y + d - 14, null, 4, "#2f9a6a");
      else (oval(g, q, y + d - 13, 9, 6), done(g, "#9a8f9c", 2.2));
    }
    line(g, [x, y - BAND + 4, x, y + d], C.ink, 3);
    line(g, [a, b - BAND + 4, a, b + d], C.ink, 3);
    return;
  }
  if (thin && k === "cliff") {
    /* a wall to climb, made of planks */
    poly(g, [x + 6, y, a + 6, b, a + 30, b, x + 30, y]);
    done(g, C.wood, 2.8);
    for (let i = 1; i < 9; i++) {
      const u = i / 9;
      oval(g, mix(x, a, u) + 15 + (i % 2 ? 6 : -4), mix(y, b, u), 4.5);
      done(g, ["#e5484d", "#ffc928", "#4aa8e8"][i % 3], 2);
    }
    return;
  }
  /* the front, then the top */
  quad(g, x, y, a, b, body, FRONT[k]);
  if (!thin) {
    for (let i = 0; i * 34 < a - x; i++) {
      const u = (i * 34 + 14) / (a - x),
        q = 20 + spot(s.i * 3 + i, 2) * 70;
      if (u < 0.97)
        (oval(g, mix(x, a, u), mix(y, b, u) + q, 5 + spot(i, 5) * 6, 4),
          (g.fillStyle = "rgba(255,255,255,.12)"),
          g.fill());
    }
  } else if (!under) {
    line(g, [x, y + body, a, b + body], C.ink, 2.6);
    /* ropes */
    for (const v of [0, -BAND]) line(g, [x, y + v - 24, a, b + v - 24], v ? "#8a5a3a" : "rgba(0,0,0,0)", 3);
  }
  poly(g, [x, y - BAND, a, b - BAND, a, b, x, y]);
  g.fillStyle = TOP[k];
  g.fill();
  if (k === "cliff") {
    /* a wall: holds to grip */
    poly(g, [x, y, a, b, a, b - BAND, x, y - BAND]);
    g.fillStyle = "#c6bdd4";
    g.fill();
    for (let i = 1; i < s.n * 1.4; i++) {
      const u = i / (s.n * 1.4);
      line(g, [mix(x, a, u) + 6, mix(y, b, u) + 4, mix(x, a, u) + 20, mix(y, b, u) + 1], "#5f5675", 3.4);
    }
  }
  if (k === "road" || k === "wind")
    for (const v of [10, 20])
      for (let q = x + 12; q < a - 26; q += 44) line(g, [q, y - v, q + 18, y - v], "rgba(255,255,255,.55)", 2.4);
  if (k === "ice")
    for (let q = x + 10; q < a - 34; q += 52) line(g, [q, y - 8 - spot(q | 0, 1) * 2, q + 26, y - 20], "#fff", 3);
  if (k === "mud")
    for (let i = 0; i * 40 < a - x - 30; i++) {
      const u = (p.time * 0.4 + spot(i, 4)) % 1;
      oval(g, x + 22 + i * 40, y - 8 - spot(i, 6) * 14, 7 * u + 1, 4.5 * u + 1);
      done(g, "#a87148", 1.8);
    }
  if (k === "down" && !thin)
    for (let i = 0; i * 38 < a - x; i++) {
      const u = (i * 38 + 12) / (a - x);
      if (u < 1)
        (oval(g, mix(x, a, u), mix(y, b, u) - 5 - spot(i, 3) * 20, 3),
          done(g, ["#fff", "#ffd95e", "#ff9db0"][i % 3], 1.4));
    }
  if (k === "wind")
    for (let i = 0; i * 90 < a - x - 20; i++) {
      const q = x + 40 + i * 90,
        w = mix(y, b, (q - x) / (a - x)) - BAND;
      line(g, [q, w, q, w - 58], C.ink, 5);
      line(g, [q, w, q, w - 58], "#fff", 2);
      const v = Math.sin(p.time * 9 + i) * 3;
      curve(
        g,
        `M0 0C10 ${-5 - v} 20 ${5 + v} 32 ${v}V15C20 ${20 + v} 10 ${10 - v} 0 15Z`,
        q,
        w - 57,
        ["#ff8a3c", "#4aa8e8", "#e5484d"][i % 3],
        2.4,
      );
    }
  line(g, [x, y - BAND, a, b - BAND], C.ink, 2.8);
  line(g, [x, y, a, b], C.ink, 2.8);
};
/** The striped ground in front of an edge. */
export const stripes = (g: G, s: Seg, len: number, p: Place, hot: boolean) => {
  const u0 = 1 - len / s.n,
    P = (u: number): [number, number] => [mix(p.X(s.x), p.X(s.x1), u), mix(p.Y(s.y), p.Y(s.y1), u)];
  const [x, y] = P(u0),
    [a, b] = P(1),
    flat = s.k === "cliff" || s.k === "lift" ? 0 : 1;
  g.save();
  if (flat) poly(g, [x, y - BAND, a, b - BAND, a, b, x, y]);
  else poly(g, [x, y, a, b, a + 24, b, x + 24, y]);
  g.clip();
  g.fillStyle = hot ? "#fff27a" : "#ffc928";
  g.fillRect(Math.min(x, a) - 40, Math.min(y, b) - 60, Math.abs(a - x) + 90, Math.abs(b - y) + 120);
  if (flat) for (let i = -2; i < 9; i++) line(g, [x + i * 20 - 14, y + 34, x + i * 20 + 32, y - BAND - 34], C.ink, 7);
  else for (let i = 0; i < 12; i++) line(g, [x - 10, y - i * 16 + 10, x + 60, y - i * 16 - 14], C.ink, 6);
  g.restore();
};
/** In front of the runners: water and mud over the legs. */
export const front = (g: G, s: Seg, p: Place) => {
  const x = p.X(s.x),
    y = p.Y(s.y),
    a = p.X(s.x1),
    b = p.Y(s.y1);
  if (s.k === "river") {
    const d = WET * p.M,
      w = Math.sin(p.time * 2.2) * 2;
    g.beginPath();
    g.moveTo(x, y + 2 + w);
    const n = Math.max(2, Math.round((a - x) / 20));
    for (let i = 1; i <= n; i++) {
      const u = i / n;
      g.quadraticCurveTo(
        mix(x, a, u - 0.5 / n),
        mix(y, b, u) + 2 + (i % 2 ? -5 - w : 5 + w),
        mix(x, a, u),
        mix(y, b, u) + 2 + (i === n ? w : 0),
      );
    }
    g.lineTo(a, b + d - 14);
    g.lineTo(x, y + d - 14);
    g.closePath();
    g.fillStyle = "rgba(74,168,232,.62)";
    g.fill();
    g.save();
    g.clip();
    line(g, [x, y + 4, a, b + 4], "rgba(255,255,255,.75)", 3);
    g.restore();
  }
  if (s.k === "mud") {
    g.beginPath();
    g.moveTo(x, y);
    for (let q = x; q < a; q += 14) g.quadraticCurveTo(q + 7, y - 9, Math.min(a, q + 14), y - 3);
    g.lineTo(a, b + 8);
    g.lineTo(x, y + 8);
    g.closePath();
    g.fillStyle = "#6b4229";
    g.fill();
  }
  if (s.k === "wind") {
    g.save();
    g.globalAlpha = 0.7;
    for (let i = 0; i < 5; i++) {
      const u = (p.time * 1.1 + i * 0.21) % 1,
        q = mix(x, a, u);
      if (q + 30 < a) curve(g, "M0 0C10 -4 20 4 34 -1", q, y - 44 - i * 13, null, 3, "#fff");
    }
    g.restore();
  }
};
/** The sign at a fork: hold this, and you go there. */
export const fork = (g: G, x: number, y: number, t: Tool, up: boolean, on: boolean, time: number) => {
  rod(g, [x, y, x, y - 64], C.wood, 6);
  g.save();
  g.translate(x, y - 92 + (on ? Math.sin(time * 9) * 3 : 0));
  box(g, -31, -31, 62, 62, 14);
  done(g, on ? C.gold : "#fff", 3.4);
  g.save();
  g.scale(0.68, 0.68);
  thing(g, t);
  g.restore();
  g.translate(33, up ? -25 : 25);
  oval(g, 0, 0, 15);
  done(g, "#3aa35e", 2.8);
  curve(g, up ? "M-6 3L0 -5L6 3M0 -5V7" : "M-6 -3L0 5L6 -3M0 5V-7", 0, 0, null, 4, "#fff");
  g.restore();
};
/** An awning with stripes, its middle on top at 0,0. */
const awning = (g: G, w: number, h: number, edge: number) => {
  for (let i = 0; i < 4; i++) {
    const a = -w / 2 + (i * w) / 4;
    curve(g, `M${a} 0H${a + w / 4}V${h}Q${a + w / 8} ${h * 1.45} ${a} ${h}Z`, 0, 0, i % 2 ? "#fff" : "#e5484d", edge);
  }
};
/** A stall beside the road: what hangs there is yours, for what is in your hand. */
export const stall = (g: G, x: number, y: number, t: Tool, on: boolean, time: number) => {
  g.save();
  g.translate(x, y);
  for (const q of [-33, 33]) rod(g, [q, 4, q, -86], C.wood, 5);
  box(g, -31, -84, 62, 62, 2);
  g.fillStyle = on ? "#fff3a8" : "#5b3a52";
  g.fill();
  box(g, -38, -24, 76, 27, 4);
  done(g, C.woodL, 2.8);
  /* two arrows: this for that */
  curve(g, "M-14 -14H12M6 -19L12 -14L6 -9", 0, 0, null, 3.4);
  curve(g, "M14 -5H-12M-6 -10L-12 -5L-6 0", 0, 0, null, 3.4);
  g.save();
  g.translate(0, -50 + (on ? Math.sin(time * 9) * 3 : 0));
  g.scale(0.72, 0.72);
  thing(g, t);
  g.restore();
  g.translate(0, -100);
  awning(g, 84, 20, 2.8);
  g.restore();
};
/** The same, small: for the map and the row at the top. About 30 wide and 34 high, around 0,0. */
export const booth = (g: G, t: Tool) => {
  box(g, -14, -12, 28, 28, 5);
  done(g, C.gold, 2.2);
  g.save();
  g.translate(0, 4);
  g.scale(0.34, 0.34);
  thing(g, t);
  g.restore();
  g.save();
  g.translate(0, -17);
  awning(g, 32, 6, 1.8);
  g.restore();
};
/** Water that throws people from the tunnel up to the road. */
export const geyser = (g: G, x: number, low: number, high: number, time: number) => {
  poly(g, [x - 17, low, x + 17, low, x + 13, high + 6, x - 13, high + 6]);
  g.fillStyle = "rgba(160,220,255,.85)";
  g.fill();
  for (let i = 0; i < 7; i++) {
    const u = (time * 1.6 + i / 7) % 1;
    line(g, [x - 9 + (i % 3) * 9, mix(low, high + 20, u), x - 9 + (i % 3) * 9, mix(low, high + 20, u) - 14], "#fff", 3);
    oval(g, x + Math.sin(i * 2.4) * 16, high + Math.sin(time * 9 + i) * 5, 9);
    g.fillStyle = "#fff";
    g.fill();
  }
};
/** Trees and houses beside the road. */
export const beside = (g: G, x: number, y: number, i: number, cold: boolean) => {
  const q = spot(i, 9);
  g.save();
  g.translate(x, y);
  if (q < 0.3 && !cold) {
    box(g, -26, -44, 52, 44, 2);
    done(g, ["#ffe2b0", "#ffc9b0", "#d8e8ff"][i % 3], 2.8);
    poly(g, [-33, -42, 0, -70, 33, -42]);
    done(g, "#c9564a", 2.8);
    box(g, -8, -26, 16, 26, 2);
    done(g, C.wood, 2.4);
  } else if (cold) {
    line(g, [0, 0, 0, -14], C.ink, 9);
    for (const [w, h] of [
      [24, -12],
      [19, -30],
      [13, -47],
    ])
      (poly(g, [-w, h, 0, h - 28, w, h]),
        done(g, "#3f8a6a", 2.6),
        line(g, [-w * 0.4, h - 16, 0, h - 27, w * 0.4, h - 16], "#fff", 4));
  } else {
    line(g, [0, 0, 0, -26], C.ink, 10);
    line(g, [0, 0, 0, -26], C.wood, 5);
    oval(g, 0, -42, 21, 23);
    done(g, i % 2 ? "#5fb85f" : "#7cc84f", 2.8);
    oval(g, -6, -49, 5);
    g.fillStyle = "rgba(255,255,255,.35)";
    g.fill();
  }
  g.restore();
};
export { mix };
