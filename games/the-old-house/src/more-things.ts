// What there is to find with the second letter. Each is drawn around its middle, in the size it has in the room.
import { figures, t } from "../../../shared/texts.ts";
import { C, box, curve, done, line, oval, poly, rod, spot, words, type G } from "./brush.ts";
import { at, bubble, cog, paper, script, type Art } from "./things.ts";
import { figure } from "./people.ts";
const WOOD = "#a9703f",
  WOODD = "#7a4a2a",
  STEEL = "#c9ced8";
/** The face of a clock. Hours and minutes. */
const dial = (g: G, r: number, h: number, m: number, c = "#fff8e6") => {
  oval(g, 0, 0, r);
  done(g, c, 2.4);
  for (let i = 0; i < 12; i++) {
    const a = i * 0.5236;
    line(
      g,
      [Math.sin(a) * r * 0.78, -Math.cos(a) * r * 0.78, Math.sin(a) * r * 0.9, -Math.cos(a) * r * 0.9],
      C.ink,
      i % 3 ? 1.2 : 2.2,
    );
  }
  const a = ((h + m / 60) / 12) * 6.283,
    b = (m / 60) * 6.283;
  line(g, [0, 0, Math.sin(a) * r * 0.46, -Math.cos(a) * r * 0.46], C.ink, 3.4);
  line(g, [0, 0, Math.sin(b) * r * 0.72, -Math.cos(b) * r * 0.72], "#d8434e", 2.2);
  oval(g, 0, 0, 2.2);
  done(g, C.ink, 0);
};
/** A parcel in old newspaper, with a number. */
export const parcel = (g: G, x: number, y: number, w: number, h: number, n: number, ribbon = "#d8434e") => {
  g.save();
  g.translate(x, y);
  box(g, -w / 2, -h, w, h, 2);
  done(g, n % 3 ? "#e9dfc4" : "#f3ecd8", 2.2);
  g.save();
  box(g, -w / 2, -h, w, h, 2);
  g.clip();
  for (let i = 0; i < h / 4; i++) {
    const a = -w / 2 + 3 + spot(i, n) * 4;
    line(g, [a, -h + 4 + i * 4, a + w * (0.3 + spot(i, n + 2) * 0.5), -h + 4 + i * 4], "rgba(80,70,90,.35)", 1.1);
  }
  g.restore();
  line(g, [0, -h, 0, 0], ribbon, 3);
  line(g, [-w / 2, -h / 2, w / 2, -h / 2], ribbon, 3);
  if (w > 17) {
    oval(g, 0, -h / 2, 7);
    done(g, "#fff", 1.6);
    words(g, figures(n), 0, -h / 2 + 3.4, 9.5, C.ink, 0);
  }
  g.restore();
};
const lemon = (g: G, x: number, y: number, k = 1) =>
  at(
    g,
    x,
    y,
    () => {
      curve(g, "M-4 -11Q0 -17 4 -11M-4 -11Q-10 -15 -7 -9M4 -11Q10 -15 7 -9", 0, 0, null, 1.8, "#f7f2e6");
      curve(g, "M0 -10Q9 -8 8 1Q7 9 0 12Q-7 9 -8 1Q-9 -8 0 -10Z", 0, 0, "#ffd93b", 2);
      curve(g, "M-4 -3Q-5 2 -2 5", 0, 0, null, 1.8, "#fff6c0");
    },
    k,
  );
const flake = (g: G, x: number, y: number, r: number, k: number, turn = 0) => {
  g.save();
  g.translate(x, y);
  g.rotate(turn);
  g.beginPath();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 6.283,
      q = i % 2 ? r * (0.45 + spot(i % 2, k) * 0.2) : r;
    g.lineTo(Math.cos(a) * q, Math.sin(a) * q);
  }
  g.closePath();
  done(g, "#fffdf4", 1.6);
  oval(g, 0, 0, r * 0.2);
  done(g, "#b7a6cf", 1);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * 6.283;
    oval(g, Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62, r * 0.09);
    done(g, C.ink, 0);
  }
  g.restore();
};
const trumpet = (g: G) => {
  rod(g, [-30, -5, 16, -5], C.gold, 5);
  curve(g, "M-14 -5L-14 10Q-14 14 -8 14L8 14Q14 14 14 9L14 -5", 0, 0, null, 8.4);
  curve(g, "M-14 -5L-14 10Q-14 14 -8 14L8 14Q14 14 14 9L14 -5", 0, 0, null, 5, C.gold);
  curve(g, "M14 -9Q26 -9 34 -20L34 11Q26 -1 14 -1Z", 0, 0, C.gold, 2.4);
  oval(g, 34, -4.5, 4, 15.5);
  done(g, "#8f5f10", 2.2);
  for (const x of [-6, 1, 8]) {
    box(g, x - 2.6, -16, 5.2, 20, 1.5);
    done(g, "#ffe08a", 1.8);
    oval(g, x, -17, 3, 1.8);
    done(g, "#fff", 1.4);
  }
  box(g, -35, -8.5, 6, 7, 1.5);
  done(g, "#ffe08a", 2);
};
const scarf = (g: G) => {
  for (let i = 0; i < 3; i++) {
    curve(g, "M-26 -5L24 -8Q30 -7 30 -2Q30 4 24 5L-24 8Q-30 7 -30 2Q-30 -4 -26 -5Z", 0, 15 - i * 12, "#d8434e", 2.3);
    for (let k = 0; k < 5; k++)
      line(g, [-19 + k * 10, 11 - i * 12, -20 + k * 10, 20 - i * 12], k % 2 ? "#fff3d6" : "#b52f3c", 3.4);
  }
  curve(g, "M16 -14L32 -20L36 -4L24 0Z", 0, 0, "#d8434e", 2.2);
  for (let k = 0; k < 4; k++) line(g, [32.5 + k, -18 + k * 4.4, 38 + k, -20 + k * 4.4], "#fff3d6", 2);
};
const shears = (g: G) => {
  for (const s of [-1, 1]) {
    line(g, [-3 * s, 2, 9 * s, -26], C.ink, 7);
    line(g, [-3 * s, 2, 9 * s, -26], STEEL, 4);
    line(g, [-3 * s, 2, -8 * s, 12], C.ink, 7);
    line(g, [-3 * s, 2, -8 * s, 12], "#4a79c4", 4);
    oval(g, -10 * s, 18, 7, 9, 0.3 * s);
    g.strokeStyle = C.ink;
    g.lineWidth = 7;
    g.stroke();
    g.strokeStyle = "#4a79c4";
    g.lineWidth = 3.6;
    g.stroke();
  }
  oval(g, 0, -3, 2.6);
  done(g, C.gold, 1.6);
};
const stilts = (g: G) => {
  for (const [x, t] of [
    [-9, -0.1],
    [10, 0.12],
  ]) {
    g.save();
    g.translate(x, 0);
    g.rotate(t);
    rod(g, [0, -40, 0, 38], "#e0a35a", 5);
    oval(g, 0, 39, 5.5, 4);
    done(g, "#4a3a34", 2);
    box(g, -3, 10, 16, 6, 2);
    done(g, "#d8434e", 2.2);
    line(g, [-3, -26, 3, -26], "#d8434e", 4);
    g.restore();
  }
};
const skate = (g: G, c: string) => {
  curve(g, "M-14 -20L4 -20L6 -4Q22 -2 24 8L-14 8Z", 0, 0, c, 2.4);
  box(g, -16, -24, 22, 7, 2);
  done(g, "#fff3d6", 2);
  for (let i = 0; i < 3; i++) line(g, [0, -13 + i * 5, 7 + i * 2, -12 + i * 4], "#fff", 1.8);
  line(g, [-10, 8, -10, 14], C.ink, 3);
  line(g, [16, 8, 16, 14], C.ink, 3);
  curve(g, "M-20 14L26 14Q33 13 32 7", 0, 0, null, 6);
  curve(g, "M-20 14L26 14Q33 13 32 7", 0, 0, null, 2.8, "#e6ebf2");
};
const mouthOrgan = (g: G, crumbs: boolean) => {
  g.save();
  g.rotate(-0.12);
  box(g, -27, -10, 54, 20, 5);
  done(g, STEEL, 2.4);
  box(g, -23, -6.5, 46, 13, 2);
  done(g, "#2f8f86", 1.8);
  for (let i = 0; i < 8; i++) {
    box(g, -20.5 + i * 5.2, -3.6, 3.6, 7, 0.6);
    done(g, "#1f2f3a", 0);
  }
  line(g, [-20, -8.4, 10, -8.4], "#fff", 1.6);
  g.restore();
  if (crumbs)
    for (let i = 0; i < 11; i++) {
      oval(g, spot(i, 31) * 52 - 26, spot(i, 32) * 22 - 6, 1.5 + spot(i, 33) * 1.5);
      done(g, i % 2 ? "#c98a4a" : "#8f5a32", 1);
    }
};
const kite = (g: G) => {
  poly(g, [0, -30, 19, -7, 0, 24, -19, -7]);
  done(g, "#4a79c4", 2.6);
  poly(g, [0, -30, 19, -7, 0, -7]);
  done(g, "#ffc928", 0);
  poly(g, [0, 24, -19, -7, 0, -7]);
  done(g, "#e5484d", 0);
  line(g, [0, -30, 0, 24], C.ink, 2);
  line(g, [-19, -7, 19, -7], C.ink, 2);
  poly(g, [0, -30, 19, -7, 0, 24, -19, -7]);
  g.stroke();
  curve(g, "M0 24Q-9 30 0 34Q8 38 -2 42", 0, 0, null, 2);
  for (const [x, y] of [
    [-4, 29],
    [4, 36],
  ])
    curve(g, "M-4 -3L4 3L4 -3L-4 3Z", x, y, "#fff3d6", 1.5);
};
const scrap = (g: G, h: number, title = t("NEWS")) => {
  poly(g, [-26, -h / 2, 20, -h / 2 - 3, 27, h / 2 - 8, 14, h / 2 - 2, 4, h / 2 - 7, -8, h / 2, -24, h / 2 - 5]);
  done(g, "#e9dcb4", 2.3);
  words(g, title, -1, -h / 2 + 12, 12, C.ink, 0);
  line(g, [-20, -h / 2 + 16, 19, -h / 2 + 15], C.ink, 1.4);
  script(g, -20, -h / 2 + 22, 16, 4, 5, "#7a6f60", 0.4);
  script(g, 2, -h / 2 + 22, 18, 3, 5, "#7a6f60", 0.4);
};
const ticket = (g: G) => {
  g.save();
  g.rotate(-0.1);
  curve(g, "M-27 -15L27 -15L27 -5A5 5 0 0 0 27 5L27 15L-27 15L-27 5A5 5 0 0 0 -27 -5Z", 0, 0, "#bfe6c4", 2.4);
  words(g, t("BUS"), -9, 0, 13, "#1f5a3a", 0);
  words(g, figures("6:00"), -9, 11, 10, "#1f5a3a", 0);
  g.setLineDash([2.5, 3]);
  line(g, [10, -13, 10, 13], C.ink, 1.4);
  g.setLineDash([]);
  for (let i = 0; i < 3; i++) {
    oval(g, 18, -6 + i * 6, 5, 2);
    g.fillStyle = "rgba(50,60,140,.45)";
    g.fill();
  }
  g.restore();
};
const suitcase = (g: G, lid: () => void) => {
  curve(g, "M-9 -17Q-9 -26 0 -26Q9 -26 9 -17", 0, 0, null, 6);
  curve(g, "M-9 -17Q-9 -26 0 -26Q9 -26 9 -17", 0, 0, null, 2.8, WOODD);
  box(g, -34, -17, 68, 38, 6);
  done(g, "#b9774a", 2.6);
  for (const x of [-21, 21]) {
    box(g, x - 4, -17, 8, 38, 0);
    done(g, WOODD, 2);
    box(g, x - 5, -3, 10, 7, 1.5);
    done(g, C.gold, 1.8);
  }
  lid();
};
export const MORE: Record<string, Art> = {
  /* the bathroom */
  snowman: [
    150,
    178,
    (g) => {
      /* the back of the tub, the guest, and the front of the tub */
      oval(g, 0, 44, 70, 15);
      done(g, "#dbe9f0", 2.6);
      oval(g, 0, 22, 41, 34);
      done(g, "#fff", 2.6);
      oval(g, 0, -28, 29, 27);
      done(g, "#fff", 2.6);
      curve(g, "M-27 -8Q0 6 27 -8L25 3Q0 16 -25 3Z", 0, 0, "#d8434e", 2.4);
      curve(g, "M12 2L26 -1L31 34L18 36Z", 0, 0, "#d8434e", 2.4);
      for (const y of [10, 18, 26]) line(g, [17, y, 28, y - 2], "#fff3d6", 3);
      for (const x of [-9, 10]) {
        oval(g, x, -36, 3, 3.6);
        done(g, C.ink, 0);
      }
      curve(g, "M-10 -21Q0 -12 11 -21", 0, 0, null, 2.8);
      curve(g, "M0 -31L17 -26L0 -24Z", 0, 0, "#f08a3a", 2);
      for (const y of [22, 36]) {
        oval(g, -3, y, 2.8);
        done(g, C.ink, 0);
      }
      box(g, -17, -84, 34, 32, 3);
      done(g, "#4a3a68", 2.6);
      box(g, -17, -63, 34, 8, 0);
      done(g, "#ffd24d", 2);
      box(g, -27, -56, 54, 7, 3);
      done(g, "#4a3a68", 2.6);
      curve(g, "M-72 44Q-70 86 -44 88L44 88Q70 86 72 44Q40 58 0 58Q-40 58 -72 44Z", 0, 0, "#f7fbfd", 2.8);
      curve(g, "M-56 62Q-52 76 -40 79", 0, 0, null, 3, "#cfdfe8");
    },
  ],
  carrot: [
    50,
    50,
    (g) =>
      bubble(g, 24, "#eef6fa", () => {
        curve(g, "M-14 -9Q-18 2 -11 9Q6 8 19 1Q4 -10 -14 -9Z", 0, 0, "#f08a3a", 2.4);
        for (const [x, y] of [
          [-7, -4],
          [0, 3],
          [6, -2],
        ])
          line(g, [x, y, x + 4, y - 1], "#c9601a", 1.8);
        line(g, [-8, -6, 4, -4], "#ffd0a0", 2);
      }),
  ],
  sill: [
    72,
    78,
    (g) => {
      box(g, -34, -37, 68, 70, 3);
      done(g, "#8f5a32", 2.6);
      box(g, -28, -31, 56, 58, 1);
      done(g, "#a9c8e2", 2);
      for (let i = 0; i < 9; i++) {
        oval(g, spot(i, 41) * 50 - 25, spot(i, 42) * 32 - 28, 1.5);
        g.fillStyle = "#fff";
        g.fill();
      }
      /* the little roof: snow at the edges, and a bare patch in the middle */
      box(g, -28, 10, 56, 17, 0);
      done(g, "#b5554a", 2);
      curve(g, "M-28 12Q-22 3 -14 11L-17 20L-28 21Z", 0, 0, "#fff", 1.8);
      curve(g, "M28 12Q22 3 17 11L20 21L28 21Z", 0, 0, "#fff", 1.8);
      line(g, [0, -31, 0, 26], "#8f5a32", 5);
      /* open by a hand's breadth */
      poly(g, [0, -33, 10, -28, 10, 30, 0, 27]);
      done(g, "#c98f58", 2.2);
      box(g, -38, 31, 76, 7, 2);
      done(g, "#fff3d6", 2.4);
    },
  ],
  duck: [
    44,
    42,
    (g) => {
      curve(g, "M-18 4Q-22 -4 -17 -9Q-10 -2 0 -3Q10 -3 17 1Q18 17 0 18Q-15 18 -18 4Z", 0, 0, C.gold, 2.4);
      oval(g, 8, -8, 10, 9.5);
      done(g, C.gold, 2.4);
      curve(g, "M16 -9Q23 -10 23 -6Q21 -3 16 -4Z", 0, 0, "#f0703a", 2);
      oval(g, 10, -10, 1.9);
      done(g, C.ink, 0);
      curve(g, "M-9 5Q-2 12 6 5", 0, 0, null, 2);
      for (const [x, y, r] of [
        [2, -17, 5],
        [9, -19, 5.5],
        [15, -15, 3.6],
        [-16, 17, 4],
        [15, 18, 5],
      ]) {
        oval(g, x, y, r);
        done(g, "#fff", 1.6);
      }
    },
  ],
  cold: [
    30,
    64,
    (g) => {
      box(g, -13, -30, 26, 60, 4);
      done(g, "#fff8e6", 2.4);
      box(g, -3, -24, 6, 38, 3);
      done(g, "#fff", 1.8);
      oval(g, 0, 19, 6.5);
      done(g, "#4a79c4", 2);
      line(g, [0, 18, 0, 8], "#4a79c4", 3.4);
      for (let i = 0; i < 6; i++) line(g, [6, -20 + i * 6, i % 2 ? 8.5 : 10.5, -20 + i * 6], C.ink, 1.3);
    },
  ],
  scarf: [72, 60, scarf],
  /* the workshop */
  fallen: [
    66,
    50,
    (g) => {
      g.save();
      g.rotate(0.22);
      box(g, -21, -23, 42, 42, 5);
      done(g, "#4f8f9a", 2.5);
      dial(g, 16, 12, 0);
      line(g, [-9, -14, -3, -4, -8, 4], "#8a7a8c", 1.4);
      g.restore();
      curve(g, "M22 8Q30 0 27 10Q36 6 30 16", 0, 0, null, 2.4, "#8a94a8");
      at(g, -27, 15, () => cog(g, 7, 8, 0.2, "#e0a83a"));
    },
  ],
  bigclock: [
    74,
    92,
    (g, t) => {
      curve(g, "M-26 -22L0 -44L26 -22Z", 0, 0, WOODD, 2.6);
      box(g, -28, -26, 56, 56, 5);
      done(g, WOOD, 2.6);
      at(g, 0, 2, () => dial(g, 23, 11, 10));
      const a = Math.sin(t * 3) * 7;
      line(g, [0, 30, a, 40], C.gold, 2.4);
      oval(g, a, 41, 4.4);
      done(g, C.gold, 1.8);
    },
  ],
  tower: [
    84,
    96,
    (g) => {
      box(g, -41, -47, 82, 94, 3);
      done(g, "#8f5a32", 2.6);
      box(g, -35, -41, 70, 82, 1);
      done(g, "#a9c8e2", 2);
      g.save();
      box(g, -34, -40, 68, 80, 1);
      g.clip();
      curve(g, "M-40 28Q-18 12 6 24Q24 14 44 24L44 50L-40 50Z", 0, 0, "#fff", 2);
      for (const [x, y] of [
        [-28, 26],
        [24, 25],
      ]) {
        box(g, x - 7, y, 14, 12, 1);
        done(g, "#d9a06a", 1.8);
        poly(g, [x - 10, y + 1, x, y - 9, x + 10, y + 1]);
        done(g, "#fff", 1.8);
      }
      box(g, -15, -14, 30, 48, 1);
      done(g, "#e9dcc0", 2.2);
      poly(g, [-18, -13, 0, -40, 18, -13]);
      done(g, "#b5554a", 2.2);
      at(g, 0, 2, () => dial(g, 12.5, 10, 10));
      g.restore();
    },
  ],
  trumpet: [76, 50, trumpet],
  cuckoo: [
    52,
    76,
    (g) => {
      line(g, [-8, 18, -8, 32], C.ink, 1.6);
      line(g, [8, 18, 8, 26], C.ink, 1.6);
      for (const [x, y] of [
        [-8, 33],
        [8, 27],
      ]) {
        oval(g, x, y, 3.4, 5.4);
        done(g, WOODD, 1.8);
      }
      box(g, -19, -18, 38, 38, 2);
      done(g, "#a9604a", 2.4);
      poly(g, [-26, -14, 0, -37, 26, -14]);
      done(g, "#5f9a6a", 2.4);
      at(g, 0, 8, () => dial(g, 9.5, 4, 30));
      oval(g, 0, -13, 7.5);
      done(g, "#3a2a34", 1.8);
      oval(g, 0, -12, 5);
      done(g, "#8fd0e6", 1.6);
      oval(g, -1, -13.5, 1);
      done(g, C.ink, 0);
      curve(g, "M3 -13L9 -11L3 -9Z", 0, 0, "#f0a03a", 1.2);
      line(g, [4.5, -14, 6, -8], "#d8434e", 3);
    },
  ],
  receipt2: [
    76,
    54,
    (g) => {
      trumpet(g);
      at(
        g,
        14,
        10,
        () => {
          paper(g, 30, 24, "#fffdf4");
          script(g, -11, -6, 20, 2, 5, "#4a5478", 0.7);
          words(g, t("PAID"), 0, 9, 9, "#2f8a4a", 0);
        },
        1,
        -0.12,
      );
    },
  ],
  /* the kitchen */
  flour: [
    112,
    42,
    (g) => {
      curve(
        g,
        "M-60 6Q-56 -12 -30 -11Q-6 -20 20 -12Q54 -14 60 3Q58 17 26 15Q-6 21 -30 15Q-56 17 -60 6Z",
        0,
        0,
        "#fff",
        1.8,
        "#cbb9a0",
      );
      for (let i = 0; i < 6; i++) {
        oval(g, -46 + i * 18, i % 2 ? -4 : 7, 5.4, 3.3);
        done(g, "#cf8a5e", 1.4);
      }
      curve(g, "M36 -18L58 -14L52 -1L32 -5Z", 0, 0, "#e3c890", 2.2);
      words(g, t("Flour"), 45, -6, 8, C.ink, 0);
    },
  ],
  milk: [
    88,
    46,
    (g) => {
      curve(g, "M-38 9Q-40 -2 -20 -2Q-4 -9 16 -3Q38 -4 38 8Q34 18 6 16Q-32 20 -38 9Z", 0, 0, "#eaf4fb", 2.2, "#8fb4c9");
      for (const [x, y, r] of [
        [-16, 5, 8],
        [-2, 9, 7],
        [6, 3, 6],
      ]) {
        curve(g, `M${-r} 2Q0 ${-r} ${r} 2Q0 5 ${-r} 2Z`, x, y, "#fff", 1.5, "#cbb9a0");
      }
      g.save();
      g.translate(26, -6);
      g.rotate(1.25);
      box(g, -7, -8, 14, 24, 3);
      done(g, "#cfe6f0", 2.2);
      box(g, -4, -16, 8, 9, 1);
      done(g, "#cfe6f0", 2);
      box(g, -6, 6, 12, 9, 2);
      done(g, "#fff", 0);
      g.restore();
    },
  ],
  shards: [
    66,
    52,
    (g) => {
      curve(g, "M-30 -4Q-30 -23 -12 -23L12 -23Q30 -23 30 -4Z", 0, 0, "#e98a60", 2.4);
      box(g, -31, -4, 62, 26, 4);
      done(g, "#d9724c", 2.5);
      words(g, t("Bread"), 0, 14, 13, "#fff3d6", 0);
      for (const [x, y, a] of [
        [-15, -7, 0.3],
        [-3, -9, -0.4],
        [10, -7, 0.9],
      ]) {
        g.save();
        g.translate(x, y);
        g.rotate(a);
        poly(g, [-7, 4, -4, -6, 5, -5, 8, 3]);
        done(g, "#fff", 2);
        line(g, [-3, -3, 4, -2], "#4a79c4", 2);
        g.restore();
      }
    },
  ],
  handlamp: [
    56,
    66,
    (g) => {
      line(g, [0, -42, 0, -18], C.ink, 3);
      curve(g, "M-26 14Q-22 -20 0 -20Q22 -20 26 14Z", 0, 0, "#4f9a72", 2.6);
      oval(g, 0, 15, 9, 6);
      done(g, "#fff3b0", 2);
      /* a small round hand in flour */
      oval(g, -3, 3, 5, 4.6);
      done(g, "#fff", 0);
      for (let i = 0; i < 4; i++) {
        const a = -2.3 + i * 0.5;
        line(g, [-3 + Math.cos(a) * 5, 3 + Math.sin(a) * 5, -3 + Math.cos(a) * 8.5, 3 + Math.sin(a) * 8.5], "#fff", 3);
      }
      line(g, [1, 3, 5, 1], "#fff", 3);
    },
  ],
  button: [
    54,
    56,
    (g, t) => {
      g.save();
      g.translate(-3, 27);
      figure(g, "cat", { mood: "calm", talk: false, time: t });
      oval(g, 0, -27.5, 3.4, 2.6);
      done(g, "#fff", 0);
      for (const x of [-7, 7]) {
        oval(g, x, -2, 4.6, 3.2);
        done(g, "#fff", 1.6);
      }
      g.restore();
    },
  ],
  stilts: [52, 92, stilts],
  /* the garden in winter */
  track: [
    100,
    54,
    (g) => {
      for (let i = 0; i < 6; i++) {
        g.save();
        g.translate(-40 + i * 15, (i % 2 ? 2 : 15) - i * 5);
        g.rotate(1.2);
        g.scale(0.82, 0.82);
        oval(g, 0, -3, 5, 8);
        done(g, "#a9c4dc", 1.7);
        oval(g, 0, 8, 4, 4);
        done(g, "#a9c4dc", 1.7);
        line(g, [-3, -6, 0, -4, 3, -6], "#6f8fb0", 1.4);
        line(g, [-3, -1, 0, 1, 3, -1], "#6f8fb0", 1.4);
        g.restore();
      }
    },
  ],
  ruler: [
    46,
    64,
    (g) => {
      box(g, -6, -30, 12, 56, 1.5);
      done(g, "#ffd94d", 2.3);
      for (let i = 0; i < 9; i++) line(g, [-5, -25 + i * 5.5, i % 2 ? -1.5 : 1.5, -25 + i * 5.5], C.ink, 1.3);
      curve(g, "M-21 29Q-14 14 0 17Q14 14 21 29Z", 0, 0, "#fff", 2, "#9fb8cf");
      at(
        g,
        10,
        -14,
        () => {
          paper(g, 24, 18, "#fff");
          words(g, figures("9:00"), 0, 4.5, 11, "#d8434e", 0);
        },
        1,
        0.14,
      );
    },
  ],
  boots: [
    50,
    40,
    (g) => {
      for (const x of [-12, 9]) {
        curve(g, "M-8 -18L6 -18L6 4Q17 5 16 13L-9 13Z", x, 0, "#4f7a4a", 2.4);
        box(g, x - 10, 12, 27, 4.6, 1);
        done(g, "#2f3a34", 1.8);
        line(g, [x - 5, -13, x - 5, 2], "#8fbf80", 2);
        box(g, x - 9, -20, 16, 5, 1);
        done(g, "#6f9a64", 1.8);
      }
      for (const [x, y] of [
        [-20, 18],
        [2, 19],
        [22, 18],
      ]) {
        oval(g, x, y, 3.4, 1.6);
        done(g, "#8fc4e2", 1);
      }
    },
  ],
  pond2: [
    112,
    52,
    (g) => {
      oval(g, 0, 0, 53, 23);
      done(g, "#b9dcec", 2.6);
      oval(g, 0, 1, 47, 18.5);
      g.strokeStyle = "#e8f6fb";
      g.lineWidth = 3;
      g.stroke();
      curve(g, "M-30 -2Q-22 -14 -12 -2Q-2 10 8 -2Q0 -13 -12 -2Q-22 10 -30 -2Z", 0, 0, null, 1.8, "#fff");
      curve(g, "M6 8Q20 14 32 4Q36 -8 22 -8Q12 -6 18 2", 0, 0, null, 1.8, "#fff");
      for (const [x, y] of [
        [-20, 10],
        [14, -11],
        [30, 9],
        [-36, 5],
      ]) {
        oval(g, x, y, 7, 3.6);
        done(g, "#86b6d0", 1.4);
        line(g, [x, y - 3, x, y + 3], "#6a9cba", 1.3);
      }
    },
  ],
  sill2: [
    38,
    44,
    (g) => {
      box(g, -15, -20, 30, 36, 2);
      done(g, "#8f5a32", 2.4);
      box(g, -11, -16, 22, 28, 1);
      done(g, "#ffe9a8", 1.8);
      line(g, [0, -16, 0, 11], "#8f5a32", 2.4);
      box(g, -19, 13, 38, 5, 1);
      done(g, "#fff3d6", 2);
      for (const x of [-7, 0]) {
        oval(g, x, 9, 3);
        g.strokeStyle = C.ink;
        g.lineWidth = 1.7;
        g.stroke();
      }
      box(g, 5, 5, 6, 8, 1);
      done(g, "#d86a8a", 1.6);
    },
  ],
  skates: [
    76,
    56,
    (g) => {
      at(g, -9, -8, () => skate(g, "#8f5a32"), 0.9);
      at(g, 4, 9, () => skate(g, "#a9703f"), 0.95);
    },
  ],
  /* the music room */
  drum: [
    76,
    66,
    (g) => {
      /* the chair with the cushions */
      line(g, [30, -30, 30, 28], C.ink, 7);
      line(g, [30, -30, 30, 28], WOOD, 3.6);
      for (let i = 0; i < 4; i++) {
        box(g, 6, 8 - i * 8, 24, 9, 4);
        done(g, ["#d8434e", "#4a79c4", "#ffc928", "#5fae6a"][i], 1.9);
      }
      curve(g, "M-34 -10L-34 18Q-14 30 6 18L6 -10Z", 0, 0, "#d8434e", 2.6);
      for (let i = 0; i < 4; i++)
        line(g, [-34 + i * 10, -5 + (i % 3 ? 5 : 0), -29 + i * 10, 20 + (i % 3 ? 3 : 0)], C.gold, 2);
      oval(g, -14, -10, 20, 7);
      done(g, "#fff8ea", 2.6);
      line(g, [-24, -26, -8, -11], C.ink, 4.6);
      line(g, [-24, -26, -8, -11], "#e0a35a", 2.2);
      line(g, [0, -28, -13, -10], C.ink, 4.6);
      line(g, [0, -28, -13, -10], "#e0a35a", 2.2);
    },
  ],
  organ: [62, 32, (g) => mouthOrgan(g, true)],
  organ2: [
    62,
    52,
    (g) => {
      at(g, 0, -6, () => scrap(g, 40), 1.05);
      at(g, 0, 11, () => mouthOrgan(g, false), 0.95);
    },
  ],
  cards: [
    42,
    46,
    (g) => {
      g.save();
      g.rotate(-0.15);
      box(g, -14, -18, 28, 38, 4);
      done(g, "#4a79c4", 2.5);
      box(g, -10, -14, 20, 30, 2);
      done(g, "#fff", 1.6);
      curve(g, "M0 -4Q-6 -10 -7 -3Q-6 3 0 7Q6 3 7 -3Q6 -10 0 -4Z", 0, 1, "#e5484d", 1.5);
      line(g, [-14, -8, 14, -8], "rgba(255,255,255,.8)", 2);
      g.restore();
      oval(g, 12, 14, 8);
      done(g, C.gold, 1.8);
      words(g, figures("2.-"), 12, 17.5, 9, C.ink, 0);
    },
  ],
  /* the dressing room */
  leftdoor: [
    58,
    146,
    (g) => {
      box(g, -27, -72, 54, 144, 3);
      done(g, WOODD, 2.6);
      box(g, -21, -66, 42, 138, 2);
      done(g, "#c98f58", 2.3);
      for (const y of [-46, 14]) {
        box(g, -14, y, 28, 46, 2);
        done(g, "#b97a48", 1.9);
      }
      box(g, -2, -62, 20, 7, 2);
      done(g, STEEL, 2);
      oval(g, 3, -58.5, 3.4);
      done(g, C.gold, 1.7);
    },
  ],
  rightdoor: [
    56,
    92,
    (g) => {
      curve(g, "M-26 44L-26 -18Q-26 -44 0 -44Q26 -44 26 -18L26 44Z", 0, 0, WOODD, 2.6);
      curve(g, "M-20 44L-20 -16Q-20 -38 0 -38Q20 -38 20 -16L20 44Z", 0, 0, "#8fc4d9", 2.3);
      g.beginPath();
      for (let i = 0; i < 10; i++)
        g.lineTo(Math.cos(i * 0.628 - 1.57) * (i % 2 ? 4 : 9), -12 + Math.sin(i * 0.628 - 1.57) * (i % 2 ? 4 : 9));
      g.closePath();
      done(g, C.gold, 1.8);
      oval(g, -13, 10, 3);
      done(g, C.gold, 1.7);
    },
  ],
  mirror: [
    76,
    128,
    (g) => {
      oval(g, 0, -12, 35, 50);
      done(g, "#d9b25a", 2.8);
      oval(g, 0, -12, 28.5, 43.5);
      done(g, "#cfe6f0", 2.3);
      line(g, [-14, -32, 2, -48], "#fff", 4);
      line(g, [-14, -18, 12, -44], "#fff", 2.4);
      /* the armchair, seen from behind */
      curve(g, "M-29 62L-29 34Q-30 20 -18 21Q-16 4 0 4Q16 4 18 21Q30 20 29 34L29 62Z", 0, 0, "#c9668a", 2.7);
      curve(g, "M-17 24L-15 60M17 24L15 60", 0, 0, null, 2, "#9a4a6a");
      line(g, [-6, 16, -6, 16], "#f0a8c0", 4);
      line(g, [6, 16, 6, 16], "#f0a8c0", 4);
    },
  ],
  frost: [
    44,
    56,
    (g) => {
      box(g, -20, -26, 40, 52, 3);
      done(g, "#8f5a32", 2.5);
      box(g, -14, -20, 28, 40, 1);
      done(g, "#8fb8dc", 2);
      for (const [x, y, k] of [
        [-8, 12, 1],
        [8, 14, 0.8],
        [6, -10, 1],
        [-7, -9, 0.7],
      ])
        at(
          g,
          x,
          y,
          () => {
            for (let i = 0; i < 6; i++) {
              const a = i * 1.047 + 0.2;
              line(g, [0, 0, Math.cos(a) * 9, Math.sin(a) * 9], "#fff", 2);
              line(g, [Math.cos(a) * 5, Math.sin(a) * 5, Math.cos(a + 0.5) * 8, Math.sin(a + 0.5) * 8], "#fff", 1.4);
            }
          },
          k,
        );
    },
  ],
  scissors: [48, 60, shears],
  scissors2: [48, 60, shears],
  flakes: [
    150,
    62,
    (g, t) => {
      for (let i = 0; i < 6; i++) {
        const x = -62 + i * 25,
          y = 4 + spot(i, 51) * 14;
        line(g, [x, -40, x, y], "rgba(255,255,255,.8)", 1.3);
        flake(g, x, y, 10 + spot(i, 52) * 4, i, Math.sin(t + i) * 0.25);
      }
    },
  ],
  /* the glass house */
  lemons: [
    108,
    150,
    (g) => {
      curve(g, "M-22 44L22 44L17 73L-17 73Z", 0, 0, "#d9724c", 2.6);
      box(g, -26, 38, 52, 10, 2);
      done(g, "#e98a60", 2.5);
      curve(g, "M-3 38Q2 0 -2 -58L4 -58Q8 0 5 38Z", 0, 0, WOOD, 2.3);
      for (const [x, y, r] of [
        [-26, -6, 20],
        [27, -12, 20],
        [0, 2, 22],
        [-17, -34, 18],
        [19, -38, 17],
        [1, -56, 16],
      ]) {
        oval(g, x, y, r, r * 0.86);
        done(g, "#5fae6a", 2.4);
      }
      for (let i = 0; i < 16; i++) {
        const x = spot(i, 61) * 74 - 37,
          y = spot(i, 62) * 66 - 56;
        curve(g, "M-5 0Q0 -5 5 0Q0 5 -5 0Z", x, y, "#7fcc84", 1.2);
      }
      for (const [x, y] of [
        [-32, 2],
        [30, -4],
        [-2, 8],
        [-20, -28],
        [22, -34],
        [4, -20],
        [2, -62],
      ])
        lemon(g, x, y);
    },
  ],
  bow: [
    52,
    52,
    (g) =>
      bubble(g, 25, "#dff0d8", () => {
        curve(g, "M-2 -4Q-20 -18 -19 -3Q-17 8 -2 -2ZM2 -4Q20 -18 19 -3Q17 8 2 -2Z", 0, -3, "#f7f2e6", 2.2);
        line(g, [-2, -5, -12, 13], C.ink, 4.4);
        line(g, [2, -5, 9, 15], C.ink, 4.4);
        line(g, [-2, -5, -12, 13], "#f7f2e6", 2.2);
        line(g, [2, -5, 9, 15], "#f7f2e6", 2.2);
        oval(g, 0, -6, 4.5);
        done(g, "#f7f2e6", 2);
        lemon(g, 0, 21, 1.1);
      }),
  ],
  top: [
    52,
    52,
    (g) =>
      bubble(g, 25, "#bfe0ee", () => {
        line(g, [-26, -14, 26, -14], C.ink, 6);
        line(g, [-26, -14, 26, -14], "#e9f4f0", 3);
        line(g, [-10, -26, -10, -14], C.ink, 4);
        oval(g, 0, 26, 21, 14);
        done(g, "#5fae6a", 2.2);
        lemon(g, 0, 4, 1.15);
      }),
  ],
  can: [
    68,
    52,
    (g) => {
      line(g, [-12, 8, -29, -14], C.ink, 9);
      line(g, [-12, 8, -29, -14], "#6fa8c9", 5);
      oval(g, -29, -15, 7, 4, -0.8);
      done(g, "#8fc4e0", 2.2);
      curve(g, "M12 -10Q32 -16 30 4Q29 16 17 16", 0, 0, null, 7);
      curve(g, "M12 -10Q32 -16 30 4Q29 16 17 16", 0, 0, null, 3.4, "#8fc4e0");
      box(g, -15, -9, 33, 31, 4);
      done(g, "#6fa8c9", 2.6);
      /* the snail */
      curve(g, "M-9 -9Q-2 -12 10 -9L12 -13", 0, 0, null, 5);
      curve(g, "M-9 -9Q-2 -12 10 -9L12 -13", 0, 0, null, 2.4, "#e9cfa8");
      oval(g, 0, -16, 7.5);
      done(g, "#d98a4a", 2);
      curve(g, "M0 -16Q3 -19 4 -15Q3 -11 -2 -12Q-6 -15 -2 -20", 0, 0, null, 1.7);
    },
  ],
  net: [
    56,
    42,
    (g) => {
      curve(
        g,
        "M-22 14Q-26 -4 -8 -6Q0 -14 12 -7Q26 -2 22 13Q0 20 -22 14Z",
        0,
        0,
        "rgba(240,120,60,.25)",
        2.2,
        "#d9602a",
      );
      for (let i = 0; i < 6; i++) {
        line(g, [-19 + i * 7, -3 + (i % 2), -15 + i * 7, 14], "#d9602a", 1.3);
        line(g, [-15 + i * 7, -3, -20 + i * 7, 14], "#d9602a", 1.3);
      }
      at(
        g,
        11,
        -7,
        () => {
          paper(g, 28, 17, "#fff3a8");
          words(g, figures("7 = 6!"), 0, 4, 10, "#d8434e", 0);
        },
        1,
        0.16,
      );
    },
  ],
  kite: [46, 82, kite],
  /* the cellar */
  chalk: [
    112,
    110,
    (g) => {
      for (let i = 0; i < 5; i++) {
        box(g, -54, 32 - i * 21, 96 - i * 17, 22, 0);
        done(g, i % 2 ? "#9a94a8" : "#aba5b8", 2.4);
      }
      for (let i = 1; i < 4; i++) words(g, t("+{i} h", { i }), 26 - i * 17, 48 - i * 21, 12.5, "#fff", 2);
      /* how high the water stood in the end */
      line(g, [-54, -29, -24, -29], "#6f8fb0", 2);
    },
  ],
  galoshes: [
    62,
    42,
    (g) => {
      for (const x of [-15, 12]) {
        curve(g, "M-9 -18L7 -18L7 3Q20 4 19 14L-10 14Z", x, 0, "#4a4258", 2.4);
        box(g, x - 11, 12, 31, 5, 1);
        done(g, "#2f2838", 1.8);
        curve(g, "M-9 -5L7 -5L7 3Q20 4 19 12L-9 12Z", x, 0, "#7f9ab8", 0);
        line(g, [x - 9, -5, x + 7, -5], "#dfeaf4", 2);
      }
    },
  ],
  nook: [
    82,
    98,
    (g) => {
      box(g, -34, -46, 62, 94, 2);
      done(g, "#2a2036", 2.6);
      for (let i = 0; i < 4; i++)
        for (let k = 0; k < 3; k++) {
          box(g, -28 + k * 18 + (i % 2) * 3, -34 + i * 20, 12 + ((i + k) % 3) * 2, 11, 1);
          done(g, "#54476a", 1.3);
        }
      /* the shelf that hid it, pushed to one side */
      poly(g, [28, -46, 40, -40, 40, 48, 28, 48]);
      done(g, WOOD, 2.4);
      for (const y of [-22, 2, 26]) {
        line(g, [28, y, 40, y + 3], WOODD, 2.4);
        oval(g, 34, y - 5, 3.4, 4.4);
        done(g, "#d8434e", 1.4);
      }
    },
  ],
  potpipe: [
    128,
    62,
    (g, t) => {
      line(g, [-62, -20, -12, -20, 4, -8, 20, -20, 62, -20], C.ink, 13);
      line(g, [-62, -20, -12, -20, 4, -8, 20, -20, 62, -20], "#b98a6a", 8.5);
      for (const x of [-34, 44]) {
        box(g, x - 4, -28, 8, 16, 1);
        done(g, "#8f6a52", 2);
      }
      line(g, [0, -13, 5, -8, 1, -4, 8, -1], C.ink, 2);
      line(g, [4, -8, 4, 4], C.ink, 3);
      box(g, -20, 5, 48, 24, 5);
      done(g, "#d8434e", 2.5);
      box(g, -24, 2, 56, 6, 3);
      done(g, "#f07a80", 2.2);
      const k = (t * 0.6) % 1;
      oval(g, -7, -8 + k * 24, 2, 3 * (1 - k * 0.5));
      done(g, "#8fc4e2", 1.2);
    },
  ],
  flap: [
    72,
    56,
    (g) => {
      box(g, -34, -26, 68, 50, 3);
      done(g, "#3a3344", 2.6);
      box(g, -29, -21, 58, 13, 1);
      done(g, "#fff", 1.8);
      poly(g, [-29, -8, 29, -8, 33, 20, -33, 20]);
      done(g, "#6a6478", 2.3);
      line(g, [-17, -7, -19, 19], C.ink, 1.6);
      line(g, [17, -7, 19, 19], C.ink, 1.6);
      oval(g, 0, 9, 5);
      g.strokeStyle = C.gold;
      g.lineWidth = 3;
      g.stroke();
    },
  ],
  scrap: [60, 56, (g) => scrap(g, 50)],
  /* the hall */
  rugedge: [
    110,
    34,
    (g) => {
      curve(g, "M-50 12L-46 -8Q-10 -13 22 -9L14 12Z", 0, 0, "#b5485a", 2.4);
      curve(g, "M22 -9Q48 -16 46 -2Q42 8 22 5L14 12Z", 0, 0, "#e9a8a0", 2.4);
      for (let i = 0; i < 6; i++) line(g, [-51 + i * 0.8, 10 - i * 3.4, -56 + i * 0.8, 10 - i * 3.4], "#fff3d6", 2);
      oval(g, 32, 13, 13, 3);
      g.fillStyle = "rgba(90,80,90,.45)";
      g.fill();
      line(g, [27, 12, 38, 12], C.ink, 3.4);
      for (let i = 0; i < 4; i++) line(g, [28 + i * 3, 12, 28 + i * 3, 16], C.ink, 1.4);
    },
  ],
  coats: [
    72,
    116,
    (g) => {
      box(g, -34, -56, 68, 9, 3);
      done(g, WOOD, 2.5);
      for (const [x, c, l] of [
        [-22, "#4a79c4", 58],
        [-8, "#d9604c", 70],
        [8, "#5f7a4a", 100],
        [23, "#8a5fb5", 54],
      ] as const) {
        line(g, [x, -50, x, -43], C.ink, 3);
        curve(g, `M-4 -44Q-12 -38 -12 ${l - 52}L12 ${l - 52}Q12 -38 4 -44Z`, x, 0, c, 2.4);
        line(g, [x, -40, x, l - 54], C.ink, 1.6);
        box(g, x - 9, -8, 7, 7, 1);
        done(g, "rgba(255,255,255,.35)", 1.3);
      }
    },
  ],
  hat: [
    76,
    72,
    (g) => {
      g.save();
      g.translate(0, 12);
      suitcase(g, () => {
        curve(g, "M-15 -20L-12 -36Q0 -42 12 -36L15 -20Z", 0, 0, "#5f7a4a", 2.4);
        box(g, -14, -26, 28, 6, 0);
        done(g, "#3a4a34", 1.8);
        curve(g, "M-25 -20Q0 -26 25 -20Q22 -15 0 -16Q-22 -15 -25 -20Z", 0, 0, "#5f7a4a", 2.4);
      });
      g.restore();
    },
  ],
  ticket2: [62, 42, ticket],
  /* in front of the merry-go-round */
  pile: [
    120,
    122,
    (g) => {
      for (const [x, y, w, h, n, c] of [
        [-40, 60, 34, 30, 7, "#d8434e"],
        [-6, 60, 30, 24, 31, "#4a79c4"],
        [30, 60, 42, 34, 1, "#5fae6a"],
        [-28, 32, 40, 22, 23, "#8a5fb5"],
        [14, 34, 34, 26, 12, "#d8434e"],
        [44, 27, 24, 20, 44, "#e0a83a"],
        [-14, 10, 28, 24, 58, "#5fae6a"],
        [18, 8, 30, 20, 19, "#4a79c4"],
        [2, -14, 22, 22, 60, "#d8434e"],
      ] as const)
        parcel(g, x, y, w, h, n, c);
      at(g, -46, 18, () => stilts(g), 0.52, -0.3);
    },
  ],
  case: [
    74,
    52,
    (g) => {
      g.save();
      g.translate(0, 4);
      suitcase(g, () => flake(g, 2, -18, 12, 3, 0.2));
      g.restore();
    },
  ],
  passport: [
    44,
    48,
    (g) => {
      g.save();
      g.rotate(0.12);
      box(g, -17, -21, 34, 42, 4);
      done(g, "#8a3a4c", 2.5);
      box(g, -13, -16, 26, 19, 1);
      done(g, "#fff3d6", 1.7);
      oval(g, -5, -7, 4.6, 5.2);
      done(g, "#f1c7a4", 1.5);
      curve(g, "M-9 -4Q-5 5 -1 -4Z", 0, 0, "#f4f1f7", 1.3);
      script(g, 2, -11, 9, 3, 4.5, "#4a5478", 0.5);
      oval(g, 0, 11, 9, 4.5);
      g.fillStyle = "rgba(60,70,170,.7)";
      g.fill();
      g.restore();
    },
  ],
  snowbus: [
    80,
    76,
    (g, t) => {
      box(g, -38, -36, 76, 72, 3);
      done(g, "#8f5a32", 2.6);
      box(g, -32, -30, 64, 60, 1);
      done(g, "#34406e", 2);
      g.save();
      box(g, -31, -29, 62, 58, 1);
      g.clip();
      curve(g, "M-34 8Q-10 -10 10 4Q26 -6 40 2L40 34L-34 34Z", 0, 0, "#c3d4ea", 1.8);
      const x = -12 + ((t * 1.2) % 26);
      for (const d of [0, 6]) {
        oval(g, x + d, 14, 2.6);
        done(g, "#ffe98a", 1.2);
      }
      poly(g, [x + 6, 14, x + 26, 9, x + 26, 21]);
      g.fillStyle = "rgba(255,233,138,.4)";
      g.fill();
      for (let i = 0; i < 14; i++) {
        oval(g, spot(i, 71) * 62 - 31, ((spot(i, 72) * 58 + t * 9) % 58) - 29, 1.4);
        g.fillStyle = "#fff";
        g.fill();
      }
      g.restore();
      line(g, [0, -30, 0, 29], "#8f5a32", 4);
    },
  ],
  bus: [
    130,
    74,
    (g) => {
      box(g, -60, -30, 120, 46, 8);
      done(g, "#e5604d", 2.8);
      box(g, -60, -2, 120, 7, 0);
      done(g, "#fff3d6", 2);
      for (let i = 0; i < 4; i++) {
        box(g, -52 + i * 23, -23, 18, 17, 2);
        done(g, "#ffeeb0", 2);
      }
      box(g, 41, -23, 15, 35, 2);
      done(g, "#bfe3f2", 2.2);
      curve(g, "M-58 -30Q-30 -39 0 -35Q34 -40 58 -30Z", 0, 0, "#fff", 2);
      for (const x of [-34, 30]) {
        oval(g, x, 17, 11);
        done(g, "#3a3344", 2.6);
        oval(g, x, 17, 4.5);
        done(g, "#d9d6e6", 1.8);
      }
    },
  ],
};
