// Everything there is to find. Each is drawn around its middle, in the size it has in the room.
import { t } from "../../../shared/texts.ts";
import { MORE } from "./more-things.ts";
import { THIRD_ART } from "./third-things.ts";
import { C, box, curve, done, line, oval, poly, spot, words, type G } from "./brush.ts";
export type Art = [w: number, h: number, draw: (g: G, time: number) => void];
const WOOD = "#a9703f",
  WOODD = "#7a4a2a";
const cobweb = (g: G, r: number) => {
  g.strokeStyle = "rgba(255,255,255,.92)";
  g.lineWidth = 1.3;
  g.lineCap = "round";
  g.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 6.283 + 0.2;
    g.moveTo(0, 0);
    g.lineTo(Math.cos(a) * r * 1.35, Math.sin(a) * r);
  }
  for (const k of [0.3, 0.58, 0.86])
    for (let i = 0; i <= 8; i++) {
      const a = (i / 8) * 6.283 + 0.2,
        b = a - 0.3927,
        x = Math.cos(a) * r * 1.35 * k,
        y = Math.sin(a) * r * k;
      if (i) g.quadraticCurveTo(Math.cos(b) * r * 1.35 * k * 0.8, Math.sin(b) * r * k * 0.8, x, y);
      else g.moveTo(x, y);
    }
  g.stroke();
};
const script = (g: G, x: number, y: number, w: number, n: number, step = 5, c = "#5b7a5e", h = 1.3) => {
  for (let i = 0; i < n; i++) {
    g.beginPath();
    for (let k = 0; k <= 12; k++)
      g.lineTo(x + (k / 12) * w * (i === n - 1 ? 0.6 : 1), y + i * step + Math.sin(k * 2.1 + i) * h);
    g.strokeStyle = c;
    g.lineWidth = 1.5;
    g.stroke();
  }
};
const paper = (g: G, w: number, h: number, c = "#fff8e6") => {
  box(g, -w / 2, -h / 2, w, h, 2);
  done(g, c, 2.2);
};
const cog = (g: G, r: number, n: number, turn: number, c: string) => {
  g.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const a = turn + (i / n) * Math.PI,
      q = i % 2 ? r : r * 0.78;
    g.lineTo(Math.cos(a - 0.09) * q, Math.sin(a - 0.09) * q);
    g.lineTo(Math.cos(a + 0.09) * q, Math.sin(a + 0.09) * q);
  }
  g.closePath();
  done(g, c, 2);
  oval(g, 0, 0, r * 0.28);
  done(g, "#4a3a34", 1.6);
};
const at = (g: G, x: number, y: number, f: () => void, k = 1, turn = 0) => {
  g.save();
  g.translate(x, y);
  g.rotate(turn);
  g.scale(k, k);
  f();
  g.restore();
};
/** A bubble with something in it that is only to be seen close up. */
const bubble = (g: G, r: number, c: string, f: () => void) => {
  oval(g, 0, 0, r);
  done(g, c, 3);
  g.save();
  oval(g, 0, 0, r - 1.5);
  g.clip();
  f();
  g.restore();
  oval(g, 0, 0, r - 3);
  g.strokeStyle = "rgba(255,255,255,.7)";
  g.lineWidth = 2;
  g.stroke();
};
const horse = (g: G, c: string) => {
  curve(
    g,
    "M-13 -4Q-6 -9 4 -6L8 -15L14 -13L18 -8L13 -6L10 2L10 13L6 13L5 4L-6 4L-7 13L-11 13L-12 3Q-18 2 -17 8",
    0,
    0,
    c,
    2.2,
  );
  curve(g, "M4 -8L7 -16", 0, 0, null, 3, "#fff3d6");
  oval(g, 11.5, -10.5, 1);
  done(g, C.ink, 0);
};
const chest = (g: G) => {
  box(g, -42, -10, 84, 40, 4);
  done(g, WOOD, 2.6);
  curve(g, "M-42 -10Q-42 -34 -24 -34L24 -34Q42 -34 42 -10Z", 0, 0, "#8f5a32", 2.6);
  for (const x of [-26, 26]) {
    box(g, x - 4, -34, 8, 64, 1);
    done(g, "#5b6684", 2);
  }
  box(g, -8, -16, 16, 14, 3);
  done(g, C.gold, 2.2);
  line(g, [0, -10, 0, -6], C.ink, 2.4);
};
const fern = (g: G) => {
  for (const [a, l] of [
    [-1.15, 22],
    [-0.7, 28],
    [-0.2, 32],
    [0.3, 31],
    [0.75, 27],
    [1.2, 21],
  ]) {
    g.save();
    g.translate(0, 2);
    g.rotate(a);
    curve(g, `M0 0Q-7 ${-l * 0.6} 0 ${-l}Q7 ${-l * 0.6} 0 0Z`, 0, 0, a < 0 ? "#5fae6a" : "#4a9a5c", 2);
    g.restore();
  }
  curve(g, "M-17 2L17 2L13 26L-13 26Z", 0, 0, "#d9724c", 2.4);
  box(g, -19, -1, 38, 8, 2);
  done(g, "#e98a60", 2.4);
};
const sock = (g: G) => {
  curve(g, "M-9 -34L9 -34L9 12Q26 14 27 24Q26 32 14 32L-3 32Q-10 30 -9 20Z", 0, 0, "#d8434e", 2.4);
  box(g, -11, -37, 22, 9, 2);
  done(g, "#fff3d6", 2.2);
  for (const y of [-18, -6, 6]) line(g, [-7, y, 7, y], "#f08a90", 2.4);
};
const merry = (g: G, time: number) => {
  g.save();
  g.scale(0.62, 0.62);
  horse(g, "#e8a23a");
  g.restore();
  void time;
};
export const ART: Record<string, Art> = {
  cake: [
    62,
    46,
    (g) => {
      curve(g, "M-26 16L26 16L20 22L-20 22Z", 0, 0, "#dfe8ee", 2.2);
      box(g, -29, 11, 58, 7, 3);
      done(g, "#fff", 2.2);
      curve(g, "M-22 11L-22 -8Q-20 -16 4 -16L4 11Z", 0, 0, "#c98a4a", 2.4);
      curve(g, "M4 -16L4 11L10 9L10 -14Z", 0, 0, "#f2d9a0", 2.2);
      line(g, [-21, 1, 4, 1], "#fff3d6", 3);
      curve(
        g,
        "M-23 -7Q-19 -19 6 -18Q12 -17 10 -11Q2 -8 0 -12Q-4 -6 -8 -11Q-13 -5 -16 -9Q-20 -4 -23 -7Z",
        0,
        0,
        "#fff3d6",
        2.2,
      );
      for (const [x, y] of [
        [-14, -16],
        [-4, -18],
        [4, -17],
      ]) {
        oval(g, x, y, 3.4, 2.8);
        done(g, "#8f5a32", 1.6);
      }
    },
  ],
  knife: [
    30,
    64,
    (g) => {
      line(g, [-13, -30, 13, -30], WOODD, 5);
      line(g, [0, -30, 0, -24], C.ink, 3);
      box(g, -4.5, -25, 9, 20, 3);
      done(g, WOODD, 2.2);
      curve(g, "M-6 -5L7 -5L7 14Q6 26 -6 31Z", 0, 0, "#dfe8f2", 2.4);
      line(g, [-2, 0, -2, 20], "#fff", 2.4);
      curve(g, "M10 20Q14 26 10 28Q6 26 10 20Z", 0, 0, "#6fc3ea", 1.6);
    },
  ],
  ring: [
    58,
    22,
    (g) => {
      oval(g, 0, 0, 28, 9);
      g.fillStyle = "rgba(255,255,255,.85)";
      g.fill();
      oval(g, 0, 0, 19, 5);
      g.fillStyle = "#c98f58";
      g.fill();
      for (let i = 0; i < 9; i++) {
        oval(g, spot(i, 3) * 60 - 30, spot(i, 4) * 18 - 9, 1.6);
        g.fillStyle = "#fff";
        g.fill();
      }
    },
  ],
  bowl: [
    44,
    26,
    (g) => {
      curve(g, "M-20 -3L20 -3L15 11L-15 11Z", 0, 0, "#4a79c4", 2.4);
      oval(g, 0, -3, 20, 6);
      done(g, "#c98a5e", 2.4);
      for (let i = 0; i < 7; i++) {
        oval(g, spot(i, 1) * 26 - 13, -4 + spot(i, 2) * 4 - 2, 3, 2.4);
        done(g, "#a5653a", 1.2);
      }
      words(g, t("Button"), 0, 8, 9, "#fff", 0);
    },
  ],
  clock: [
    66,
    156,
    (g) => {
      curve(g, "M-27 -48Q-27 -78 0 -78Q27 -78 27 -48Z", 0, 0, "#8f5a32", 2.6);
      box(g, -25, -50, 50, 122, 3);
      done(g, WOOD, 2.6);
      box(g, -31, 64, 62, 13, 3);
      done(g, WOODD, 2.6);
      oval(g, 0, -46, 19);
      done(g, "#fff8e6", 2.6);
      for (let i = 0; i < 12; i++) {
        const a = i * 0.5236;
        line(g, [Math.sin(a) * 15, -46 - Math.cos(a) * 15, Math.sin(a) * 17, -46 - Math.cos(a) * 17], C.ink, 1.6);
      }
      line(g, [0, -46, -8, -51], C.ink, 3);
      line(g, [0, -46, 11, -52], C.ink, 2.2);
      box(g, -15, -18, 30, 72, 2);
      done(g, "#3a2a34", 2.2);
      line(g, [0, -16, 0, 32], "#ffd94d", 2.4);
      oval(g, 0, 36, 8);
      done(g, C.gold, 2);
      curve(g, "M-15 -18L-28 -10L-28 62L-15 54Z", 0, 0, "#b98050", 2.2);
    },
  ],
  gears: [
    58,
    58,
    (g, t) =>
      bubble(g, 28, "#5a4230", () => {
        at(g, -11, -9, () => cog(g, 15, 10, 0.2, "#e0a83a"));
        at(g, 15, 13, () => cog(g, 13, 9, 0.1, "#c9ced8"));
        g.setLineDash([3, 3]);
        oval(g, 10, -11, 7);
        g.strokeStyle = "#fff3b0";
        g.lineWidth = 2 + Math.sin(t * 4) * 0.5;
        g.stroke();
        g.setLineDash([]);
      }),
  ],
  windkey: [
    32,
    46,
    (g) => {
      oval(g, 0, -20, 2.6);
      done(g, "#c9ced8", 1.8);
      line(g, [0, -18, 0, -12], "#d8434e", 2.4);
      for (const x of [-6, 6]) {
        oval(g, x, -5, 6.5);
        done(g, C.gold, 2.4);
        oval(g, x, -5, 2.4);
        done(g, "#7a4a2a", 1.6);
      }
      box(g, -2.6, 0, 5.2, 18, 1);
      done(g, C.gold, 2.2);
      box(g, 1, 12, 8, 5, 1);
      done(g, C.gold, 2);
    },
  ],
  screw: [
    28,
    22,
    (g) => {
      g.save();
      g.rotate(0.6);
      box(g, -6, -4, 5, 8, 1.5);
      done(g, "#e6ebf2", 2);
      curve(g, "M-1 -2.500L9 0L-1 2.500Z", 0, 0, "#c9ced8", 1.8);
      g.restore();
      for (const [x, y] of [
        [-9, -8],
        [11, -5],
        [8, 8],
      ])
        line(g, [x, y, x * 1.25, y * 1.35], "#fff", 2);
    },
  ],
  pad: [
    40,
    30,
    (g) => {
      g.save();
      g.rotate(-0.12);
      paper(g, 32, 24, "#fff3a8");
      script(g, -12, -4, 24, 3, 6, "#4a5a9a");
      for (let i = 0; i < 6; i++) line(g, [-13 + i * 5.2, -15, -13 + i * 5.2, -10], C.ink, 1.6);
      g.restore();
    },
  ],
  stand: [
    40,
    64,
    (g) => {
      for (const [x, c] of [
        [-8, WOODD],
        [0, "#c9a05a"],
        [8, "#4a3a34"],
      ] as const) {
        line(g, [x * 0.6, 10, x, -22], C.ink, 6);
        line(g, [x * 0.6, 10, x, -22], c, 3);
        curve(g, `M${x} -22Q${x} -31 ${x + 6} -30Q${x + 10} -28 ${x + 8} -24`, 0, 0, null, 6);
        curve(g, `M${x} -22Q${x} -31 ${x + 6} -30Q${x + 10} -28 ${x + 8} -24`, 0, 0, null, 3, c);
      }
      curve(g, "M-16 -6L16 -6L13 30L-13 30Z", 0, 0, "#4f8f9a", 2.4);
      for (const y of [2, 22]) line(g, [-14, y, 14, y], "#8fd0d6", 2.6);
    },
  ],
  piano: [
    136,
    104,
    (g) => {
      box(g, -64, -46, 128, 88, 5);
      done(g, "#4a3040", 2.8);
      box(g, -56, -40, 112, 34, 3);
      done(g, "#2a1a28", 2.2);
      for (let i = 0; i < 17; i++) if (i !== 11) line(g, [-50 + i * 6.2, -37, -50 + i * 6.2, -9], "#e8c25a", 1.7);
      g.setLineDash([3, 3]);
      line(g, [-50 + 11 * 6.2, -37, -50 + 11 * 6.2, -9], "#ff8f8f", 2);
      g.setLineDash([]);
      box(g, -68, 2, 136, 14, 3);
      done(g, "#5f4054", 2.4);
      box(g, -60, -1, 120, 10, 1);
      done(g, "#fffaf0", 2);
      for (let i = 1; i < 18; i++) line(g, [-60 + i * 6.7, -1, -60 + i * 6.7, 9], C.ink, 1);
      for (let i = 0; i < 17; i++)
        if (![2, 6, 9, 13].includes(i)) {
          box(g, -55.5 + i * 6.7, -1, 4, 6, 0.5);
          done(g, C.ink, 0);
        }
      for (const x of [-56, 56]) {
        box(g, x - 5, 16, 10, 34, 2);
        done(g, "#4a3040", 2.4);
      }
    },
  ],
  book: [
    42,
    32,
    (g) => {
      curve(g, "M0 -10Q-10 -16 -20 -12L-20 11Q-10 7 0 13Q10 7 20 11L20 -12Q10 -16 0 -10Z", 0, 0, "#fff8e6", 2.4);
      line(g, [0, -10, 0, 13], C.ink, 2);
      script(g, -17, -6, 13, 3, 5.5, "#8f3a6a");
      for (const [x, y] of [
        [6, 2],
        [11, -3],
        [15, 1],
      ]) {
        oval(g, x, y, 2, 1.6);
        done(g, C.ink, 0);
        line(g, [x + 1.6, y, x + 1.6, y - 6], C.ink, 1.3);
      }
    },
  ],
  ticket: [
    44,
    30,
    (g) => {
      g.save();
      g.rotate(0.16);
      paper(g, 38, 22, "#dfeffb");
      box(g, -16, -8, 12, 15, 2);
      done(g, "#3f74c9", 1.8);
      words(g, t("P"), -10, 4, 12, "#fff", 0);
      script(g, 0, -3, 15, 3, 4.5, "#4a5478", 0.8);
      g.restore();
    },
  ],
  pliers: [
    48,
    64,
    (g) => {
      fern(g);
      g.save();
      g.translate(9, -4);
      g.rotate(0.35);
      line(g, [-4, 12, 3, -10], C.ink, 7);
      line(g, [4, 12, -3, -10], C.ink, 7);
      line(g, [-4, 12, 3, -10], "#d8434e", 4);
      line(g, [4, 12, -3, -10], "#d8434e", 4);
      curve(g, "M-5 -11L5 -11L3 -24L-3 -24Z", 0, 0, "#c9ced8", 2);
      oval(g, 0, -10, 2.6);
      done(g, "#8a94a8", 1.6);
      g.restore();
      curve(g, "M-17 2L17 2L13 26L-13 26Z", 0, 6, "#d9724c", 2.4);
      box(g, -19, 5, 38, 8, 2);
      done(g, "#e98a60", 2.4);
    },
  ],
  pot: [44, 64, fern],
  sheets: [
    48,
    34,
    (g) => {
      for (let i = 0; i < 3; i++) {
        curve(
          g,
          "M-20 0L16 -4Q21 -3 21 1L21 6L-16 10Q-21 9 -21 5Z",
          0,
          8 - i * 8,
          ["#dce8f4", "#fff", "#f4dfe8"][i],
          2.2,
        );
      }
      for (let i = 0; i < 6; i++) {
        oval(g, 2 + Math.cos(i * 1.05) * 4.4, -13 + Math.sin(i * 1.05) * 3.4, 2.6, 2);
        done(g, "#fff", 1);
      }
      oval(g, 2, -13, 2.6);
      done(g, C.gold, 1.2);
    },
  ],
  prints: [
    84,
    42,
    (g) => {
      for (const [x, y, a] of [
        [-32, 12, 0.3],
        [-16, 1, -0.1],
        [2, 7, 0.3],
        [18, -6, -0.1],
        [34, 0, 0.3],
      ]) {
        g.save();
        g.translate(x, y);
        g.rotate(a - 0.6);
        oval(g, 0, 0, 5.4, 9);
        g.fillStyle = "#4f6a34";
        g.fill();
        g.beginPath();
        for (let i = 0; i < 10; i++)
          g.lineTo(Math.cos(i * 0.628 - 1.57) * (i % 2 ? 1.8 : 4.4), Math.sin(i * 0.628 - 1.57) * (i % 2 ? 1.8 : 4.4));
        g.closePath();
        g.fillStyle = "#a9cc78";
        g.fill();
        g.restore();
      }
    },
  ],
  well: [
    68,
    82,
    (g) => {
      box(g, -28, 4, 56, 32, 4);
      done(g, "#9aa0b4", 2.6);
      for (const [x, y] of [
        [-20, 12],
        [-2, 12],
        [14, 12],
        [-12, 24],
        [6, 24],
      ]) {
        box(g, x - 3, y - 3, 15, 8, 3);
        done(g, "#b6bccd", 1.6);
      }
      for (const x of [-24, 24]) {
        box(g, x - 3, -30, 6, 36, 1);
        done(g, WOODD, 2.2);
      }
      poly(g, [-36, -26, 0, -44, 36, -26]);
      done(g, "#c9604c", 2.6);
      box(g, -31, -3, 62, 9, 3);
      done(g, WOOD, 2.4);
      at(g, 2, 2, () => cobweb(g, 13));
    },
  ],
  pond: [
    92,
    40,
    (g) => {
      oval(g, 0, 0, 44, 17);
      done(g, "#5fa35a", 2.6);
      for (let i = 0; i < 22; i++) {
        const a = spot(i, 1) * 6.28,
          r = Math.sqrt(spot(i, 2));
        oval(g, Math.cos(a) * 38 * r, Math.sin(a) * 13 * r, 4.4, 2.6);
        done(g, i % 3 ? "#8fcf78" : "#79bd66", 1);
      }
    },
  ],
  tree: [
    110,
    150,
    (g) => {
      curve(g, "M-9 78Q-4 40 -9 6L9 6Q5 40 11 78Z", 0, 0, WOODD, 2.8);
      line(g, [-2, 66, -1, 44], "#b98050", 3);
      line(g, [1, 34, 0, 16], "#b98050", 3);
      for (const [x, y, r] of [
        [-26, -6, 26],
        [24, -8, 27],
        [-14, -40, 26],
        [18, -42, 24],
        [0, -20, 30],
      ]) {
        oval(g, x, y, r);
        done(g, "#5fae5a", 2.8);
      }
      for (const [x, y, r] of [
        [-26, -6, 23],
        [24, -8, 24],
        [-14, -40, 23],
        [18, -42, 21],
        [0, -20, 28],
      ]) {
        oval(g, x, y, r);
        done(g, "#6fbe66", 0);
      }
      for (const [x, y] of [
        [-34, 4],
        [-12, -4],
        [14, 2],
        [34, -2],
        [-20, -24],
        [10, -20],
      ]) {
        oval(g, x, y, 5);
        done(g, "#e5484d", 2);
      }
      line(g, [-6, -34, 6, -50, 22, -44], "#8fd27f", 3);
    },
  ],
  chest: [
    96,
    82,
    (g) => {
      chest(g);
      g.fillStyle = "rgba(255,243,214,.85)";
      for (let i = 0; i < 6; i++)
        for (const [dx, dy] of [
          [0, 0],
          [5, 0],
          [0, 3],
          [5, 3],
        ]) {
          oval(g, -34 + i * 12.5 + dx - 1, 14 + dy + (i % 2) * 6, 1.4);
          g.fill();
        }
      curve(g, "M6 -10Q16 -8 14 2Q10 10 18 14", 0, 0, null, 2.6, "#d8434e");
    },
  ],
  chest0: [92, 74, chest],
  cap: [
    42,
    46,
    (g) => {
      oval(g, 0, -20, 3);
      done(g, WOODD, 2);
      curve(g, "M-16 12Q-16 -12 0 -13Q16 -12 16 12Z", 0, 4, "#d8434e", 2.6);
      box(g, -18, 11, 36, 9, 4);
      done(g, "#fff3d6", 2.4);
      oval(g, 0, -10, 5);
      done(g, "#fff3d6", 2.2);
    },
  ],
  hatbox: [
    66,
    60,
    (g) => {
      curve(g, "M-14 -14Q-10 -28 4 -26Q18 -28 20 -14Z", 0, 0, "#c93a5c", 2.4);
      curve(g, "M12 -20Q24 -28 24 -36Q14 -34 10 -22Z", 0, 0, "#fff", 2);
      box(g, -27, -8, 54, 34, 4);
      done(g, "#e9a6c4", 2.6);
      for (let i = 0; i < 5; i++) line(g, [-20 + i * 10, -6, -20 + i * 10, 24], "#fbd6e4", 4);
      g.save();
      g.translate(0, -12);
      g.rotate(-0.06);
      box(g, -31, -5, 62, 11, 3);
      done(g, "#c9789c", 2.6);
      g.restore();
    },
  ],
  toolbox: [
    66,
    48,
    (g) => {
      curve(g, "M-14 -12Q-14 -24 0 -24Q14 -24 14 -12", 0, 0, null, 7);
      curve(g, "M-14 -12Q-14 -24 0 -24Q14 -24 14 -12", 0, 0, null, 3, "#c9ced8");
      box(g, -29, -12, 58, 32, 4);
      done(g, "#d8583f", 2.6);
      box(g, -6, -4, 12, 9, 2);
      done(g, "#c9ced8", 2);
      curve(
        g,
        "M-30 -12Q-20 -19 -10 -14Q0 -20 10 -14Q22 -19 30 -12Q22 -7 12 -10Q0 -5 -10 -10Q-22 -6 -30 -12Z",
        0,
        0,
        "#d9d3cc",
        1.8,
      );
    },
  ],
  bag: [
    58,
    60,
    (g) => {
      line(g, [-6, 0, -16, -28], "#f1e5c8", 4);
      line(g, [6, 0, 18, -26], "#f1e5c8", 4);
      for (const [x, y] of [
        [-16, -28],
        [18, -26],
      ]) {
        oval(g, x, y, 3.2);
        done(g, "#d8434e", 1.8);
      }
      oval(g, -6, -8, 11);
      done(g, "#d8434e", 2.4);
      oval(g, 9, -7, 9);
      done(g, "#4a79c4", 2.4);
      curve(g, "M-24 -4Q0 4 24 -4Q28 26 14 27L-14 27Q-28 26 -24 -4Z", 0, 0, "#c9a05a", 2.6);
      for (const x of [-12, 0, 12]) line(g, [x, 5, x, 23], "#e4c27e", 3);
    },
  ],
  wool: [
    74,
    34,
    (g) => {
      curve(g, "M14 8Q34 14 36 -2Q36 -14 24 -12", 0, 0, null, 2.8, "#d8434e");
      curve(g, "M-12 10Q-26 18 -36 8", 0, 0, null, 2.8, "#d8434e");
      oval(g, 0, 0, 14);
      done(g, "#d8434e", 2.6);
      for (const d of ["M-11 -6Q0 -2 11 -8", "M-13 2Q0 6 13 0", "M-6 -12Q-2 0 -6 12", "M5 -13Q9 0 4 13"])
        curve(g, d, 0, 0, null, 2, "#f28a90");
    },
  ],
  sock: [56, 78, sock],
  picture: [
    118,
    86,
    (g) => {
      box(g, -56, -40, 112, 80, 3);
      done(g, "#c9973f", 3);
      box(g, -48, -32, 96, 64, 1);
      done(g, "#ecd9a8", 2.2);
      g.save();
      g.beginPath();
      g.rect(-47, -31, 94, 62);
      g.clip();
      g.fillStyle = "#c9b27c";
      g.fillRect(-48, 12, 96, 30);
      for (const [x, r] of [
        [-38, 14],
        [34, 17],
        [-24, 10],
      ]) {
        oval(g, x, -14, r);
        g.fillStyle = "#b39a63";
        g.fill();
      }
      /* young Mina, and nobody */
      curve(g, "M-20 34Q-22 8 -13 4Q-4 8 -6 34Z", 0, 0, "#8f7a50", 1.8);
      oval(g, -13, -4, 7.5);
      done(g, "#e9cf9a", 1.8);
      curve(g, "M-21 -4Q-20 -14 -13 -13Q-5 -14 -5 -4Q-10 -9 -13 -8Q-17 -9 -21 -4Z", 0, 0, "#6b5636", 1.6);
      curve(g, "M2 34L0 6Q-4 2 -4 -2L4 -1Q3 -22 12 -24Q22 -22 20 -4Q30 2 28 34Z", 0, 0, "#fff8e0", 1.8);
      g.setLineDash([3, 3]);
      curve(g, "M2 34L0 6Q-4 2 -4 -2L4 -1Q3 -22 12 -24Q22 -22 20 -4Q30 2 28 34", 0, 0, null, 1.4, "#a5803f");
      g.setLineDash([]);
      g.restore();
    },
  ],
  hand: [
    56,
    56,
    (g) =>
      bubble(g, 27, "#ecd9a8", () => {
        curve(g, "M-30 30Q-30 2 -14 -2Q4 0 6 30Z", 0, 0, "#8f7a50", 2.2);
        curve(
          g,
          "M24 -14L8 -9Q0 -10 -6 -6Q-14 -3 -13 1Q-10 2 -5 -1Q-12 4 -10 7Q-7 8 -2 3Q-7 9 -4 11Q0 11 4 5Q10 4 26 -3Z",
          0,
          0,
          "#e9cf9a",
          2,
        );
        for (const [x, y] of [
          [-10, 5],
          [-4, 9],
          [-11, 0],
        ]) {
          oval(g, x, y, 2.4);
          done(g, "#3f7a5a", 0);
        }
      }),
  ],
  paper: [
    56,
    56,
    (g) =>
      bubble(g, 27, "#b98a4a", () => {
        g.save();
        g.rotate(-0.1);
        paper(g, 40, 34, "#e2d3a4");
        /* a longer word for it stays on the paper */
        g.font = "800 11px 'Baloo 2'";
        words(g, t("NEWS"), 0, -5, Math.min(11, (11 * 34) / g.measureText(t("NEWS")).width), "#4a3a34", 0);
        script(g, -16, 1, 14, 4, 4, "#6b5a44", 0.6);
        script(g, 3, 1, 14, 4, 4, "#6b5a44", 0.6);
        g.restore();
      }),
  ],
  wedding: [
    38,
    46,
    (g) => {
      box(g, -16, -20, 32, 40, 3);
      done(g, "#8f5a32", 2.4);
      box(g, -11, -15, 22, 30, 1);
      done(g, "#dfe9d8", 1.8);
      curve(g, "M-7 15Q-8 2 0 1Q8 2 7 15Z", 0, 0, "#4f9a72", 1.6);
      oval(g, 0, -4, 5.5);
      done(g, "#d99a6c", 1.6);
      curve(g, "M-6 -4Q-6 -11 0 -11Q6 -11 6 -4Q0 -8 -6 -4Z", 0, 0, "#4a2a1c", 1.4);
    },
  ],
  lamp: [
    132,
    80,
    (g) => {
      line(g, [0, -40, 0, -14], C.ink, 5);
      line(g, [0, -40, 0, -14], C.gold, 2.4);
      for (const x of [-52, -34, -16, 16, 34, 52]) {
        curve(g, `M0 -8Q${x * 0.5} 26 ${x} 6`, 0, 0, null, 6);
        curve(g, `M0 -8Q${x * 0.5} 26 ${x} 6`, 0, 0, null, 2.8, C.gold);
      }
      oval(g, 0, -8, 9);
      done(g, C.gold, 2.4);
      for (const x of [-52, -34, -16, 16, 34, 52]) {
        box(g, x - 5, -4, 10, 9, 2);
        done(g, "#fff3d6", 2);
        oval(g, x, -5, 4.4, 1.8);
        done(g, "#3a2a34", 1.4);
      }
    },
  ],
  print: [
    66,
    28,
    (g) => {
      g.save();
      g.rotate(-0.08);
      curve(g, "M-30 0Q-30 -8 -18 -8L8 -9Q28 -10 28 0Q27 8 10 7L-18 7Q-30 7 -30 0Z", 0, 0, "#e9dfe6", 2);
      g.strokeStyle = "#c97a86";
      g.lineWidth = 1.6;
      for (let i = 0; i < 8; i++) {
        g.beginPath();
        g.moveTo(-24 + i * 6.5, -5);
        g.lineTo(-21 + i * 6.5, 0);
        g.lineTo(-24 + i * 6.5, 5);
        g.stroke();
      }
      g.restore();
    },
  ],
  web: [
    84,
    92,
    (g, t) => {
      box(g, -38, -42, 76, 84, 4);
      done(g, "#8f5a32", 2.8);
      box(g, -31, -35, 62, 70, 2);
      done(g, "#9fd0e8", 2.2);
      line(g, [0, -35, 0, 35], "#8f5a32", 5);
      line(g, [-31, 0, 31, 0], "#8f5a32", 5);
      cobweb(g, 26);
      const y = Math.sin(t * 1.3) * 3;
      oval(g, 6, 6 + y, 4.6);
      done(g, C.ink, 0);
      for (const s of [-1, 1]) for (const k of [-3, 0, 3]) line(g, [6, 6 + y, 6 + s * 9, 6 + y + k * 1.7], C.ink, 1.3);
    },
  ],
  lift: [
    64,
    78,
    (g) => {
      box(g, -29, -36, 58, 72, 4);
      done(g, "#8f5a32", 2.8);
      box(g, -22, -29, 44, 58, 2);
      done(g, "#2a1f30", 2.2);
      for (const x of [-7, 7]) line(g, [x, -29, x, 4], "#d9c08a", 2.6);
      box(g, -19, 4, 38, 22, 2);
      done(g, "#b98050", 2.2);
      line(g, [-19, 11, 19, 11], C.ink, 1.6);
      poly(g, [0, -26, -5, -18, 5, -18]);
      done(g, "#fff3d6", 1.4);
    },
  ],
  receipt: [
    30,
    44,
    (g) => {
      g.save();
      g.rotate(0.2);
      curve(g, "M-11 -18L11 -18L11 17L7 14L4 18L0 14L-4 18L-7 14L-11 17Z", 0, 0, "#fff", 2.2);
      script(g, -7, -11, 14, 5, 5, "#5b5668", 0.4);
      g.restore();
    },
  ],
  guests: [
    58,
    46,
    (g) => {
      line(g, [-29, 21, 29, 21], C.ink, 8);
      line(g, [-29, 21, 29, 21], WOOD, 4.5);
      curve(g, "M0 -11Q-12 -18 -25 -13L-25 14Q-12 10 0 16Q12 10 25 14L25 -13Q12 -18 0 -11Z", 0, 0, "#f2e3b4", 2.4);
      line(g, [0, -11, 0, 16], C.ink, 2);
      script(g, -21, -7, 16, 4, 5, "#6b4a8a");
      script(g, 5, -7, 16, 4, 5, "#3f6a8a");
    },
  ],
  keyhole: [
    76,
    136,
    (g, t) => {
      box(g, -34, -64, 68, 130, 4);
      done(g, WOODD, 3);
      box(g, -28, -58, 56, 124, 2);
      done(g, "#b98050", 2.4);
      for (const x of [-9, 9]) line(g, [x, -56, x, 64], "#8f5a32", 2.4);
      const c = ["#ffd94d", "#ff9ecb", "#8ff0e0", "#fff"][Math.floor(t * 3) % 4];
      g.save();
      g.shadowColor = c;
      g.shadowBlur = 16;
      curve(g, "M0 -7A6 6 0 0 1 3.500 4L6 15L-6 15L-3.500 4A6 6 0 0 1 0 -7Z", 16, 4, c, 0);
      g.restore();
      curve(g, "M0 -7A6 6 0 0 1 3.500 4L6 15L-6 15L-3.500 4A6 6 0 0 1 0 -7Z", 16, 4, c, 2.4);
      g.fillStyle = c;
      g.globalAlpha = 0.6;
      g.fillRect(-27, 62, 54, 3);
      g.globalAlpha = 1;
    },
  ],
  list: [
    42,
    30,
    (g) => {
      g.save();
      g.rotate(-0.1);
      paper(g, 34, 23);
      script(g, -13, -6, 26, 4, 4.5);
      g.restore();
    },
  ],
  calendar: [
    46,
    54,
    (g) => {
      paper(g, 40, 46);
      box(g, -20, -23, 40, 12, 2);
      done(g, "#d8434e", 2.2);
      for (let y = 0; y < 4; y++)
        for (let x = 0; x < 5; x++) {
          g.fillStyle = "#cbbf9f";
          g.fillRect(-16 + x * 7, -7 + y * 7, 4.6, 4.6);
        }
      curve(g, "M0 7C-13 -3 -7 -11 0 -4C7 -11 13 -3 0 7Z", 6, 9, "#ff7f96", 2);
    },
  ],
  plate: [
    48,
    48,
    (g) => {
      oval(g, 0, 0, 21);
      done(g, "#fff", 2.6);
      oval(g, 0, 0, 13);
      done(g, "#e6f0f6", 1.8);
      for (const [x, y] of [
        [-4, 2],
        [3, -4],
        [6, 5],
      ]) {
        oval(g, x, y, 1.5);
        done(g, "#a5653a", 0);
      }
      curve(g, "M9 -12Q13 -8 12 -3", 0, 0, null, 2, "#fff");
    },
  ],
  note: [
    44,
    38,
    (g) => {
      g.save();
      g.rotate(-0.1);
      paper(g, 36, 28);
      script(g, -14, -9, 28, 6, 3.6, "#3f7a5a", 0.6);
      g.restore();
    },
  ],
  waltz: [
    48,
    46,
    (g) => {
      paper(g, 40, 36);
      for (let i = 0; i < 4; i++) line(g, [-16, -9 + i * 6, 16, -9 + i * 6], "#8a8298", 1.2);
      for (const [x, y] of [
        [-10, 6],
        [0, 0],
        [10, -5],
      ]) {
        oval(g, x, y, 3.4, 2.6);
        done(g, C.ink, 0);
        line(g, [x + 3, y, x + 3, y - 11], C.ink, 1.8);
      }
    },
  ],
  line: [
    50,
    44,
    (g) => {
      curve(g, "M-20 -12Q0 8 20 -12", 0, 0, null, 6);
      curve(g, "M-20 -12Q0 8 20 -12", 0, 0, null, 2.8, "#f1e5c8");
      for (const [x, y, a] of [
        [-10, -3, 0.2],
        [0, 0, 0],
        [10, -3, -0.2],
      ]) {
        g.save();
        g.translate(x, y);
        g.rotate(a);
        box(g, -2.6, -5, 5.2, 16, 1.5);
        done(g, "#e0a35c", 1.8);
        g.restore();
      }
    },
  ],
  socks: [56, 78, sock],
  ink: [
    50,
    48,
    (g) => {
      curve(
        g,
        "M-10 22L-11 6Q-19 2 -18 -4Q-15 -7 -10 -2L-11 -17Q-10 -21 -7 -17L-5 -5L-4 -20Q-1 -24 1 -20L1 -5L5 -18Q8 -21 9 -17L7 -3L13 -11Q17 -12 16 -8L10 8L10 22Z",
        0,
        0,
        "#e9cf9a",
        2.4,
      );
      for (const [x, y] of [
        [-8, -15],
        [-1, -18],
        [8, -16],
        [14, -8],
      ]) {
        oval(g, x, y, 2.8);
        done(g, "#3f7a5a", 0);
      }
    },
  ],
  oil: [64, 78, (g, t) => ART.lift[2](g, t)],
  shelf: [
    150,
    40,
    (g) => {
      line(g, [-60, 12, 60, 12], C.ink, 11);
      line(g, [-60, 12, 60, 12], WOOD, 6.5);
      for (const [x, h, c] of [
        [-54, 24, "#c9604c"],
        [-46, 20, "#4a79c4"],
        [-37, 26, "#5f9a6a"],
        [44, 22, "#8a5fb5"],
        [53, 26, "#e0a83a"],
      ] as const) {
        box(g, x - 4, 8 - h, 8, h, 1);
        done(g, c, 2);
      }
      g.setLineDash([4, 4]);
      box(g, -16, -14, 32, 21, 4);
      g.strokeStyle = "rgba(31,22,48,.6)";
      g.lineWidth = 2.2;
      g.stroke();
      g.setLineDash([]);
    },
  ],
  cloth: [
    44,
    28,
    (g) => {
      curve(g, "M-18 -6Q-6 -12 2 -7Q12 -12 18 -4Q15 4 19 9Q6 7 0 11Q-8 7 -18 10Q-14 2 -18 -6Z", 0, 0, "#8fd0e8", 2.4);
      for (const x of [-5, 5]) {
        oval(g, x, 1, 4);
        g.strokeStyle = C.ink;
        g.lineWidth = 1.8;
        g.stroke();
      }
      line(g, [-1, 1, 1, 1], C.ink, 1.8);
    },
  ],
  swing: [
    70,
    84,
    (g, t) => {
      g.save();
      g.translate(0, -42);
      g.rotate(Math.sin(t * 2.6) * 0.3);
      line(g, [0, 0, 0, 36], C.ink, 3);
      curve(g, "M-22 56Q-18 36 0 35Q18 36 22 56Z", 0, 0, "#e0a83a", 2.6);
      oval(g, 0, 58, 7, 5);
      done(g, "#fff3b0", 2);
      g.restore();
    },
  ],
  hole: [
    44,
    68,
    (g) => {
      curve(g, "M-18 32L-18 -14Q-18 -32 0 -32Q18 -32 18 -14L18 32Z", 0, 0, WOODD, 2.6);
      curve(g, "M-13 32L-13 -13Q-13 -26 0 -26Q13 -26 13 -13L13 32Z", 0, 0, "#c98f58", 2.2);
      oval(g, 7, 4, 2.4);
      done(g, C.gold, 1.6);
    },
  ],
  letter: [
    90,
    66,
    (g) => {
      box(g, -40, -27, 80, 54, 4);
      done(g, "#fff3d6", 2.8);
      curve(g, "M-40 -26L0 6L40 -26", 0, 0, null, 2.6);
      oval(g, 0, 6, 8);
      done(g, "#d8434e", 2.4);
    },
  ],
  taxi: [
    120,
    70,
    (g) => {
      curve(
        g,
        "M-52 14L-52 -4Q-50 -10 -36 -11L-24 -28Q-22 -31 -16 -31L18 -31Q24 -31 28 -26L38 -11Q52 -9 53 0L53 14Z",
        0,
        0,
        C.gold,
        2.8,
      );
      curve(g, "M-29 -12L-20 -25L-3 -25L-3 -12ZM3 -12L3 -25L18 -25L28 -12Z", 0, 0, "#bfe3f2", 2.2);
      for (let i = 0; i < 13; i++) {
        g.fillStyle = i % 2 ? "#fff" : C.ink;
        g.fillRect(-50 + i * 7.8, -5, 7.8, 5);
      }
      box(g, -11, -40, 22, 9, 2);
      done(g, "#fff", 2);
      words(g, t("TAXI"), 0, -32.5, 8, C.ink, 0);
      for (const x of [-31, 31]) {
        oval(g, x, 15, 11);
        done(g, "#3a3344", 2.6);
        oval(g, x, 15, 4.5);
        done(g, "#d9d6e6", 1.8);
      }
    },
  ],
  spoon: [
    30,
    60,
    (g) => {
      box(g, -2.4, -8, 4.8, 34, 2);
      done(g, "#c9ced8", 2.2);
      oval(g, 0, -16, 8, 11);
      done(g, "#e6ebf2", 2.4);
      curve(g, "M-3 -20Q0 -24 3 -21", 0, 0, null, 2, "#fff");
    },
  ],
};
export { at, bubble, cobweb, cog, horse, merry, paper, script };
/** A thing from one of the three letters. */
export const art = (id: string): Art => ART[id] ?? MORE[id] ?? THIRD_ART[id];
/** As an icon in a square. */
export const icon = (g: G, id: string, size: number, time = 1) => {
  const [w, h, draw] = art(id),
    k = Math.min((size * 0.92) / w, (size * 0.92) / h, size / 34);
  g.save();
  g.translate(size / 2, size / 2);
  g.scale(k, k);
  draw(g, time);
  g.restore();
};
