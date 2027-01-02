// The rooms of the house, 360 wide and 300 high, without the things that count.
import { C, box, curve, done, line, oval, poly, spot, type G } from "./brush.ts";
import { ART, horse } from "./things.ts";
import { MORE_ROOMS } from "./more-rooms.ts";
import { THIRD_ROOMS } from "./third-rooms.ts";
import { figure } from "./people.ts";
export const RW = 360,
  RH = 300,
  FLOOR = 214;
const wall = (g: G, a: string, b: string, how: "stripes" | "dots" | "tiles" | "plain" | "boards") => {
  g.fillStyle = a;
  g.fillRect(0, 0, RW, FLOOR);
  g.fillStyle = b;
  if (how === "stripes") for (let x = 0; x < RW; x += 28) g.fillRect(x, 0, 12, FLOOR);
  if (how === "dots")
    for (let y = 14; y < FLOOR; y += 26)
      for (let x = (y / 26) % 2 < 1 ? 12 : 30; x < RW; x += 36) {
        oval(g, x, y, 3.4);
        g.fill();
      }
  if (how === "tiles") {
    for (let y = 0; y < FLOOR; y += 24) g.fillRect(0, y, RW, 2);
    for (let x = 0; x < RW; x += 24) g.fillRect(x, 0, 2, FLOOR);
  }
  if (how === "boards") for (let x = 0; x < RW; x += 34) g.fillRect(x, 0, 3, FLOOR);
};
const floor = (g: G, a: string, b: string, skirt: string, how: "boards" | "tiles" = "boards") => {
  g.fillStyle = a;
  g.fillRect(0, FLOOR, RW, RH - FLOOR);
  g.fillStyle = b;
  if (how === "tiles") {
    for (let y = 0; y < 4; y++)
      for (let x = -1; x < 10; x++)
        if ((x + y) % 2 === 0)
          (poly(g, [
            x * 42 + (180 - x * 42) * (0.18 - y * 0.06),
            FLOOR + y * 22,
            (x + 1) * 42 + (180 - (x + 1) * 42) * (0.18 - y * 0.06),
            FLOOR + y * 22,
            (x + 1) * 42 + (180 - (x + 1) * 42) * (0.12 - y * 0.06),
            FLOOR + (y + 1) * 22,
            x * 42 + (180 - x * 42) * (0.12 - y * 0.06),
            FLOOR + (y + 1) * 22,
          ]),
            g.fill());
  } else
    for (let y = 0; y < 4; y++) {
      g.fillRect(0, FLOOR + 20 + y * 20, RW, 2);
      for (let i = 0; i < 4; i++) g.fillRect(((i * 97 + y * 53) % 340) + 8, FLOOR + 2 + y * 20, 2, 18);
    }
  box(g, -4, FLOOR - 9, RW + 8, 11, 0);
  done(g, skirt, 2.4);
};
const rug = (g: G, x: number, y: number, w: number, a: string, b: string) => {
  oval(g, x, y, w, w * 0.2);
  done(g, a, 2.4);
  oval(g, x, y, w * 0.8, w * 0.14);
  g.strokeStyle = b;
  g.lineWidth = 3;
  g.stroke();
};
const pane = (g: G, x: number, y: number, w: number, h: number, sky = "#a9d8ec") => {
  box(g, x, y, w, h, 3);
  done(g, "#8f5a32", 2.6);
  box(g, x + 5, y + 5, w - 10, h - 10, 1);
  done(g, sky, 2);
  line(g, [x + w / 2, y + 4, x + w / 2, y + h - 4], "#8f5a32", 4);
  line(g, [x + 4, y + h / 2, x + w - 4, y + h / 2], "#8f5a32", 4);
};
const plank = (g: G, x: number, y: number, w: number) => {
  for (const q of [x + 8, x + w - 8]) line(g, [q, y, q, y + 11], C.ink, 4);
  box(g, x, y, w, 7, 2);
  done(g, "#a9703f", 2.4);
};
const books = (g: G, x: number, y: number, w: number, seed: number) => {
  const c = ["#c9604c", "#4a79c4", "#5f9a6a", "#8a5fb5", "#e0a83a", "#d98aa8", "#4f8f9a"];
  for (let q = x, i = 0; q < x + w - 6; i++) {
    const b = 6 + spot(i, seed) * 6,
      h = 20 + spot(i, seed + 9) * 11;
    if (spot(i, seed + 3) > 0.1) {
      box(g, q, y - h, b, h, 1);
      done(g, c[Math.floor(spot(i, seed + 5) * 7)], 1.6);
    }
    q += b + 0.5;
  }
};
export const ROOM: Record<string, (g: G, time: number) => void> = {
  kitchen: (g, t) => {
    wall(g, "#f6e3b4", "#ecd298", "tiles");
    floor(g, "#d9734f", "#f0b48a", "#fff3d6", "tiles");
    pane(g, 176, 16, 70, 62);
    /* the rail with the hooks, right under the ceiling */
    line(g, [16, 9, 156, 9], C.ink, 7);
    line(g, [16, 9, 156, 9], "#c9ced8", 3.5);
    for (const [x, r] of [
      [34, 13],
      [70, 10],
    ] as const) {
      line(g, [x, 10, x, 22], C.ink, 4);
      oval(g, x, 24 + r, r);
      done(g, "#d98a4a", 2.4);
      oval(g, x, 24 + r, r * 0.6);
      g.strokeStyle = "#f3b880";
      g.lineWidth = 2.4;
      g.stroke();
    }
    /* stove */
    box(g, 262, 30, 84, 26, 3);
    done(g, "#8d9ab0", 2.4);
    poly(g, [272, 56, 336, 56, 346, 78, 262, 78]);
    done(g, "#a7b3c6", 2.4);
    /* counter */
    box(g, -4, 158, RW + 8, 52, 0);
    done(g, "#7fae9a", 2.6);
    box(g, -6, 141, RW + 12, 18, 3);
    done(g, "#c98f58", 2.6);
    for (let i = 0; i < 6; i++) {
      box(g, 6 + i * 59, 166, 50, 38, 3);
      done(g, "#93c2ae", 2);
      oval(g, 31 + i * 59, 174, 2.6);
      done(g, C.gold, 1.6);
    }
    /* a pot that steams */
    box(g, 146, 122, 34, 20, 4);
    done(g, "#d8434e", 2.4);
    box(g, 142, 118, 42, 6, 3);
    done(g, "#f07a80", 2.2);
    for (let i = 0; i < 3; i++) {
      const k = (t * 0.4 + i / 3) % 1;
      oval(g, 163 + Math.sin(k * 6 + i) * 5, 112 - k * 34, 3 + k * 5);
      g.fillStyle = `rgba(255,255,255,${0.6 * (1 - k)})`;
      g.fill();
    }
  },
  hall: (g) => {
    wall(g, "#8fb0c9", "#83a4bf", "stripes");
    floor(g, "#a5653a", "#8a5230", "#fff3d6");
    /* the stairs, up to the dark */
    for (let i = 0; i < 6; i++) {
      box(g, 262 + i * 17, 196 - i * 22, 120, 24, 0);
      done(g, i % 2 ? "#b9774a" : "#c98757", 2.4);
    }
    poly(g, [262, 0, 360, 0, 360, 62, 300, 62]);
    g.fillStyle = "rgba(30,18,50,.25)";
    g.fill();
    line(g, [258, 150, 352, 28], C.ink, 9);
    line(g, [258, 150, 352, 28], "#7a4a2a", 5);
    /* a small table */
    box(g, 92, 164, 50, 8, 2);
    done(g, "#a9703f", 2.4);
    for (const x of [98, 136]) (line(g, [x, 172, x, 210], C.ink, 6), line(g, [x, 172, x, 209], "#8f5a32", 3));
    box(g, 22, 34, 60, 78, 30);
    done(g, "#d9b25a", 2.8);
    box(g, 29, 41, 46, 64, 23);
    done(g, "#cfe6f0", 2.2);
    line(g, [40, 66, 56, 50], "#fff", 4);
    rug(g, 180, 262, 150, "#b5485a", "#f0a8a0");
  },
  music: (g) => {
    wall(g, "#c9a3c9", "#bd94bd", "dots");
    floor(g, "#a5653a", "#8a5230", "#fff3d6");
    /* a big window with curtains */
    pane(g, 206, 20, 88, 92);
    for (const s of [0, 1]) {
      const x = s ? 312 : 188;
      curve(g, s ? "M-26 -8Q-20 40 6 98L16 98L16 -8Z" : "M26 -8Q20 40 -6 98L-16 98L-16 -8Z", x, 18, "#8a3a5c", 2.6);
    }
    line(g, [166, 9, 334, 9], C.ink, 8);
    line(g, [166, 9, 334, 9], C.gold, 4);
    /* a stool for the fern */
    box(g, 232, 160, 48, 8, 3);
    done(g, "#a9703f", 2.4);
    for (const x of [240, 272])
      (line(g, [x, 168, x + (x < 250 ? -4 : 4), 211], C.ink, 6),
        line(g, [x, 168, x + (x < 250 ? -4 : 4), 210], "#8f5a32", 3));
    box(g, 26, 22, 50, 40, 2);
    done(g, "#d9b25a", 2.6);
    box(g, 32, 28, 38, 28, 1);
    done(g, "#7fb0c9", 2);
    oval(g, 51, 40, 6, 9);
    done(g, "#fff3d6", 1.8);
    rug(g, 196, 264, 140, "#4f7a9a", "#bfe0ea");
  },
  garden: (g, t) => {
    const s = g.createLinearGradient(0, 0, 0, 170);
    s.addColorStop(0, "#7cc4e8");
    s.addColorStop(1, "#dff3f4");
    g.fillStyle = s;
    g.fillRect(0, 0, RW, 170);
    for (const [x, y, k] of [
      [180, 34, 1],
      [290, 22, 0.8],
    ] as const) {
      const q = ((x + t * 3) % 430) - 30;
      g.fillStyle = "#fff";
      for (const [a, b, r] of [
        [0, 0, 12],
        [14, -5, 15],
        [30, 0, 11],
      ]) {
        oval(g, q + a * k, y + b * k, r * k);
        g.fill();
      }
    }
    /* the house with the attic window */
    box(g, 176, 62, 88, 110, 0);
    done(g, "#f0dcae", 2.6);
    poly(g, [164, 66, 220, 14, 276, 66]);
    done(g, "#c9604c", 2.8);
    oval(g, 220, 44, 9);
    done(g, "#fff3b0", 2.4);
    line(g, [220, 35, 220, 53], C.ink, 1.8);
    line(g, [211, 44, 229, 44], C.ink, 1.8);
    for (const x of [190, 228]) pane(g, x, 86, 24, 30);
    box(g, 208, 134, 24, 38, 2);
    done(g, "#8f5a32", 2.4);
    /* the line, from the window to the tree */
    curve(g, "M118 40Q170 62 212 44", 0, 0, null, 3.6);
    curve(g, "M118 40Q170 62 212 44", 0, 0, null, 1.6, "#fff3d6");
    g.fillStyle = "#8fc66a";
    g.fillRect(0, 168, RW, 140);
    line(g, [0, 168, RW, 168], C.ink, 2.6);
    for (let i = 0; i < 46; i++) {
      const x = spot(i, 1) * RW,
        y = 178 + spot(i, 2) * 116;
      line(g, [x, y, x - 2, y - 5], "#6fa84f", 2);
      line(g, [x, y, x + 3, y - 4], "#6fa84f", 2);
      if (i % 5 === 0) {
        oval(g, x + 8, y, 2.6);
        g.fillStyle = i % 2 ? "#fff" : "#ffd94d";
        g.fill();
      }
    }
    /* two poles, and nothing between them */
    for (const x of [150, 292]) {
      line(g, [x, 184, x, 116], C.ink, 7);
      line(g, [x, 183, x, 117], "#c98f58", 3.4);
      line(g, [x - 12, 122, x + 12, 122], C.ink, 6);
      line(g, [x - 11, 122, x + 11, 122], "#c98f58", 3);
    }
  },
  nursery: (g) => {
    wall(g, "#bfe0c9", "#acd3b9", "dots");
    floor(g, "#d9a866", "#c18f50", "#fff");
    pane(g, 116, 18, 66, 66);
    plank(g, 24, 90, 86);
    plank(g, 262, 120, 90);
    line(g, [204, 58, 228, 58], C.ink, 8);
    line(g, [204, 58, 228, 58], "#a9703f", 4);
    /* Tilda's armchair */
    curve(g, "M8 214L8 160Q6 140 22 142L30 110Q46 96 68 104Q84 108 82 142Q96 142 92 164L92 214Z", 0, 0, "#e08a6a", 2.8);
    curve(g, "M28 214L30 150Q46 142 70 150L74 214Z", 0, 0, "#f0a586", 2.2);
    for (const [x, c] of [
      [214, "#e5484d"],
      [234, "#4a79c4"],
    ] as const) {
      box(g, x - 9, 194, 18, 18, 2);
      done(g, c, 2.2);
    }
    box(g, 215, 176, 18, 18, 2);
    done(g, "#ffc928", 2.2);
    rug(g, 180, 266, 146, "#f3d27a", "#e08a6a");
  },
  library: (g) => {
    wall(g, "#7a5444", "#6d493b", "stripes");
    floor(g, "#8f5a3a", "#774628", "#4a2f28");
    for (const y of [150, 196]) {
      box(g, -6, y - 40, RW + 12, 46, 0);
      done(g, "#4a2f28", 2.4);
      books(g, 4, y, 352, y);
      box(g, -6, y, RW + 12, 7, 0);
      done(g, "#a9703f", 2.4);
    }
    for (const x of [118, 242]) {
      box(g, x - 4, 108, 8, 104, 0);
      done(g, "#a9703f", 2.4);
    }
    /* a lamp */
    line(g, [30, 0, 30, 34], C.ink, 3);
    curve(g, "M12 56Q16 34 30 34Q44 34 48 56Z", 0, 0, "#4f9a72", 2.6);
    const l = g.createRadialGradient(30, 58, 4, 30, 70, 80);
    l.addColorStop(0, "rgba(255,226,140,.6)");
    l.addColorStop(1, "rgba(255,226,140,0)");
    g.save();
    g.beginPath();
    g.arc(30, 70, 80, 0, 7);
    g.clip();
    g.fillStyle = l;
    g.fillRect(0, 56, 130, 110);
    g.restore();
    rug(g, 180, 264, 150, "#3f6a5a", "#a9cc9a");
  },
  dining: (g) => {
    wall(g, "#7a8fc0", "#6d82b4", "stripes");
    floor(g, "#a5653a", "#8a5230", "#fff3d6");
    const d = g.createLinearGradient(0, 0, 0, FLOOR);
    d.addColorStop(0, "rgba(30,18,60,.35)");
    d.addColorStop(1, "rgba(30,18,60,0)");
    g.fillStyle = d;
    g.fillRect(0, 0, RW, FLOOR);
    for (const x of [104, 262]) {
      curve(g, "M-14 0L-12 -52Q0 -66 12 -52L14 0Z", x, 172, "#8f5a32", 2.4);
      curve(g, "M-8 -6L-7 -46Q0 -54 7 -46L8 -6Z", x, 172, "#d9604c", 2);
    }
    box(g, 84, 158, 196, 20, 6);
    done(g, "#fffdf6", 2.6);
    curve(
      g,
      "M84 170L84 206Q100 214 116 206Q132 214 148 206Q164 214 182 206Q198 214 214 206Q230 214 248 206Q264 214 280 206L280 170Z",
      0,
      0,
      "#f0eade",
      2.6,
    );
    for (const x of [172, 226]) {
      oval(g, x, 163, 14, 4.5);
      done(g, "#dfeaf4", 2);
    }
    rug(g, 180, 268, 150, "#5a3f7a", "#c9a8e0");
  },
  attic: (g, t) => {
    wall(g, "#6a5570", "#5d4a64", "boards");
    /* the slope of the roof */
    poly(g, [0, 0, 96, 0, 0, 96]);
    done(g, "#8f5a4a", 2.8);
    poly(g, [360, 0, 264, 0, 360, 96]);
    done(g, "#8f5a4a", 2.8);
    for (const k of [0.3, 0.6]) {
      line(g, [96 * k, 0, 0, 96 * k], C.ink, 2);
      line(g, [360 - 96 * k, 0, 360, 96 * k], C.ink, 2);
    }
    floor(g, "#8a6048", "#744c38", "#4a3440");
    /* steps up to the little door */
    for (let i = 0; i < 3; i++) {
      box(g, 140 - i * 8, 172 + i * 13, 100 + i * 16, 15, 1);
      done(g, i % 2 ? "#a9703f" : "#b98050", 2.4);
    }
    const l = g.createRadialGradient(190, 150, 10, 190, 150, 130);
    l.addColorStop(0, `rgba(255,220,120,${0.32 + Math.sin(t * 3) * 0.05})`);
    l.addColorStop(1, "rgba(255,220,120,0)");
    g.fillStyle = l;
    g.fillRect(40, 20, 300, 270);
    for (let i = 0; i < 12; i++) {
      const k = (t * 0.05 + spot(i, 5)) % 1;
      oval(g, 70 + spot(i, 7) * 230 + Math.sin(t + i) * 6, 200 - k * 170, 1.5);
      g.fillStyle = `rgba(255,240,190,${Math.sin(k * 3.14) * 0.8})`;
      g.fill();
    }
  },
  /** Where the cases of the day happen. */
  store: (g) => {
    wall(g, "#e8c9a0", "#deba8c", "boards");
    floor(g, "#8f6a52", "#775440", "#fff3d6");
    for (const x of [24, 180, 336]) (line(g, [x, 146, x, 172], C.ink, 7), line(g, [x, 146, x, 171], "#8f5a32", 3.4));
    box(g, -6, 146, RW + 12, 10, 0);
    done(g, "#a9703f", 2.6);
    rug(g, 180, 264, 156, "#4f8f9a", "#bfe6e8");
  },
  /** Behind the little door: the merry-go-round. */
  round: (g, t) => {
    wall(g, "#4a3a68", "#413260", "boards");
    floor(g, "#8a6048", "#744c38", "#4a3440");
    const l = g.createRadialGradient(180, 120, 10, 180, 120, 190);
    l.addColorStop(0, "rgba(255,220,130,.75)");
    l.addColorStop(1, "rgba(255,220,130,0)");
    g.fillStyle = l;
    g.fillRect(0, 0, RW, RH);
    const X = 180,
      seats = Array.from({ length: 6 }, (_, i) => {
        const a = t * 0.7 + (i / 6) * 6.283;
        return { a, i, z: Math.sin(a) };
      }).sort((a, b) => a.z - b.z),
      C6 = ["#e5484d", "#4a79c4", "#ffc928", "#5fae6a", "#c97ac9", "#f08a4a"];
    oval(g, X, 208, 104, 22);
    done(g, "#c9604c", 3);
    oval(g, X, 201, 104, 21);
    done(g, "#f3d27a", 3);
    const ride = (s: (typeof seats)[number]) => {
      const x = X + Math.cos(s.a) * 80,
        y = 196 + s.z * 14,
        up = Math.sin(t * 3 + s.i * 1.7) * 6;
      line(g, [x, y, x, 82 + s.z * 6], C.ink, 4);
      line(g, [x, y, x, 82 + s.z * 6], C.gold, 2);
      g.save();
      g.translate(x, y - 34 + up);
      const k = 1 + s.z * 0.16;
      g.scale(Math.sin(s.a) >= 0 ? -k : k, k);
      horse(g, C6[s.i]);
      g.restore();
    };
    seats.filter((s) => s.z < 0).forEach(ride);
    box(g, X - 9, 70, 18, 132, 4);
    done(g, "#8a5fb5", 2.8);
    for (let i = 0; i < 6; i++) {
      oval(g, X, 84 + i * 20, 4);
      done(g, C.gold, 1.6);
    }
    seats.filter((s) => s.z >= 0).forEach(ride);
    /* the umbrella */
    for (let i = 0; i < 8; i++) {
      const a = -Math.PI + (i / 8) * Math.PI,
        b = -Math.PI + ((i + 1) / 8) * Math.PI;
      g.beginPath();
      g.moveTo(X, 20);
      g.quadraticCurveTo(X + Math.cos(a) * 74, 42, X + Math.cos(a) * 112, 84);
      g.quadraticCurveTo(X + Math.cos((a + b) / 2) * 112, 74, X + Math.cos(b) * 112, 84);
      g.quadraticCurveTo(X + Math.cos(b) * 74, 42, X, 20);
      done(g, i % 2 ? "#fff3d6" : "#d8434e", 2.4);
    }
    line(g, [X, 20, X, 10], C.ink, 5);
    for (let i = 0; i < 12; i++) {
      const a = -Math.PI + ((i + 0.5) / 12) * Math.PI,
        on = Math.floor(t * 4 + i) % 3 > 0;
      g.save();
      if (on) {
        g.shadowColor = "#ffd94d";
        g.shadowBlur = 14;
      }
      oval(g, X + Math.cos(a) * 110, 88, 4.4, 5.4);
      done(g, on ? "#fff3a0" : "#c9973f", 2);
      g.restore();
    }
  },
};
/** A room from one of the two letters. */
export const place = (id: string) => ROOM[id] ?? MORE_ROOMS[id] ?? THIRD_ROOMS[id];
export { floor, pane, plank, rug, wall };
/** The end: what stands in front of what. */
export const ending = (g: G, page: number, t: number) => {
  if (page === 2) {
    ROOM.garden(g, t);
    for (const [id, x, y] of [
      ["tree", 70, 92],
      ["well", 318, 122],
    ] as const) {
      g.save();
      g.translate(x, y);
      ART[id][2](g, t);
      g.restore();
    }
    const put = (w: Parameters<typeof figure>[1], x: number, y = 284, mood: "glad" | "calm" = "glad") => {
      g.save();
      g.translate(x, y);
      figure(g, w, { mood, talk: false, time: t + x });
      g.restore();
    };
    g.save();
    g.translate(304 + Math.min(120, t * 9), 206);
    ART.taxi[2](g, t);
    g.restore();
    put("anton", 60);
    put("mina", 98);
    put("pip", 136);
    put("tilda", 176);
    put("cora", 222);
    put("linus", 262);
    put("barn", 308);
    return;
  }
  ROOM.round(g, t);
  const put = (w: Parameters<typeof figure>[1], x: number, mood: "glad" | "calm" | "caught" = "glad") => {
    g.save();
    g.translate(x, 292);
    figure(g, w, { mood, talk: false, time: t + x });
    g.restore();
  };
  if (page === 0) {
    put("anton", 226);
    put("mina", 130, "caught");
  } else {
    put("anton", 206);
    put("mina", 164);
    put("pip", 300);
    put("cora", 332);
    put("barn", 36);
    put("tilda", 84);
    put("linus", 262);
  }
};
