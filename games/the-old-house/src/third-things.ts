// What there is to find with the third letter. Each is drawn around its middle, in the size it has in the room.
import { figures, t } from "../../../shared/texts.ts";
import { C, box, curve, done, line, oval, poly, rod, spot, words, type G } from "./brush.ts";
import { at, paper, script, type Art } from "./things.ts";
const WOOD = "#a9703f",
  WOODD = "#7a4a2a",
  STEEL = "#c9ced8",
  WOOL = "#d8434e",
  FROG = "#6fbf4a";
/** Bindweed, with its white flowers. */
const weed = (g: G, x: number, y: number, w: number, h: number, n: number) => {
  for (let i = 0; i < n; i++) {
    const a = x + spot(i, 41) * w,
      b = y + spot(i, 42) * h;
    curve(g, "M0 -5Q7 -6 6 1Q3 7 0 8Q-3 7 -6 1Q-7 -6 0 -5Z", a, b, i % 2 ? "#5fae6a" : "#4a9a5c", 1.5);
  }
  for (let i = 0; i < n / 4; i++) {
    const a = x + spot(i, 43) * w,
      b = y + spot(i, 44) * h;
    oval(g, a, b, 4.2);
    done(g, "#fff", 1.5);
    oval(g, a, b, 1.3);
    done(g, C.gold, 0);
  }
};
/** The sign at the gate, from the front or from behind. */
export const sign = (g: G, back = false, free = false) => {
  for (const x of [-26, 26]) rod(g, [x, -18, x, 38], WOODD, 5);
  box(g, -38, -30, 76, 38, 2);
  done(g, back ? "#c98f58" : "#fff8e6", 2.6);
  if (back) {
    for (const y of [-18, -6]) line(g, [-36, y, 36, y], WOOD, 1.8);
    oval(g, 0, -24, 1.8);
    done(g, STEEL, 1.4);
  } else {
    words(g, t("FOR SALE"), 0, -11, 15, "#c9302c", 0);
    if (free) script(g, -28, -2, 56, 2, 6, "#4a5478");
  }
  weed(g, -40, back ? 6 : free ? 12 : -6, 80, back || free ? 26 : 40, back || free ? 20 : 34);
};
/** A window in a wooden frame, with a garden behind it. */
const window3 = (g: G, w: number, h: number, f: () => void) => {
  box(g, -w / 2, -h / 2, w, h, 3);
  done(g, WOODD, 2.6);
  g.save();
  box(g, -w / 2 + 6, -h / 2 + 6, w - 12, h - 12, 1);
  done(g, "#a9dcf0", 2);
  g.clip();
  g.fillStyle = "#8fc66a";
  g.fillRect(-w / 2, 10, w, h);
  f();
  g.restore();
};
const coat = (g: G, x: number, c: string, name: string, check = false) => {
  g.save();
  g.translate(x, 0);
  line(g, [0, -38, 0, -30], C.ink, 5);
  curve(g, "M-7 -31Q0 -36 7 -31L16 -24L21 8L13 10L12 32Q0 36 -12 32L-13 10L-21 8L-16 -24Z", 0, 0, c, 2.4);
  if (check) {
    g.save();
    const p = new Path2D("M-7 -31Q0 -36 7 -31L16 -24L21 8L13 10L12 32Q0 36 -12 32L-13 10L-21 8L-16 -24Z");
    g.clip(p);
    for (let i = -24; i < 36; i += 9) {
      line(g, [-22, i, 22, i], "#fff3d6", 1.8);
      line(g, [i, -36, i, 36], "#fff3d6", 1.8);
    }
    g.restore();
  }
  line(g, [0, -30, 0, 32], C.ink, 1.6);
  for (const y of [-18, -6, 6]) {
    oval(g, 3.5, y, 1.6);
    done(g, C.gold, 1);
  }
  for (const [a, b] of [
    [-9, 40],
    [2, 46],
    [9, 38],
  ])
    curve(g, "M0 -4Q4 2 0 4Q-4 2 0 -4Z", a, b, "#8fd0f0", 1.2);
  box(g, -20, -52, 40, 11, 2);
  done(g, "#fff8e6", 1.8);
  words(g, name, 0, -43.5, 8, C.ink, 0);
  g.restore();
};
const handset = (g: G, c: string) => {
  curve(g, "M-20 2Q-22 -8 -12 -9L12 -9Q22 -8 20 2L11 2Q11 -3 7 -3L-7 -3Q-11 -3 -11 2Z", 0, 0, c, 2.4);
};
const plait = (g: G, p: number[]) => {
  rod(g, p, "#e0b46a", 4);
};
export const THIRD_ART: Record<string, Art> = {
  stairs3: [
    96,
    150,
    (g) => {
      /* the stairs of the hall once more, so that one sees in the bag where the flour lies */
      for (let i = 0; i < 6; i++) {
        box(g, -44 + i * 17, 64 - i * 22, 98 - i * 17, 24, 0);
        done(g, i % 2 ? "#b9774a" : "#c98757", 2.4);
      }
      /* flour on every stair, and a print on all but the third */
      for (let i = 0; i < 5; i++) {
        const x = -40 + i * 17,
          y = 62 - i * 22;
        box(g, x - 2, y - 1, 74 - i * 5, 8, 3);
        g.fillStyle = "#fffdf4";
        g.fill();
        if (i === 2) continue;
        for (const d of [14, 27]) {
          oval(g, x + d, y + 3, 5.5, 2.6, -0.2);
          done(g, "#8a5230", 1.2);
        }
      }
      for (let i = 0; i < 16; i++) {
        oval(g, spot(i, 51) * 90 - 45, spot(i, 52) * 130 - 50, 1.3);
        g.fillStyle = "#fffdf4";
        g.fill();
      }
    },
  ],
  broomcup: [
    54,
    82,
    (g) => {
      box(g, -24, -38, 48, 76, 2);
      done(g, "#3a2448", 2.6);
      /* the door, half open */
      poly(g, [-24, -38, -6, -32, -6, 42, -24, 38]);
      done(g, WOOD, 2.4);
      oval(g, -10, 4, 2);
      done(g, C.gold, 1.4);
      rod(g, [14, -30, 20, 22], "#e0b46a", 3);
      curve(g, "M14 22L27 20L30 38L12 40Z", 0, 0, "#e8c25a", 2);
      curve(g, "M4 30Q10 24 15 31Q9 38 4 30M8 34Q17 36 20 42", 0, 0, null, 2.6, WOOL);
    },
  ],
  chess: [
    50,
    34,
    (g) => {
      poly(g, [-22, 14, -14, 0, 14, 0, 22, 14]);
      done(g, "#fff3d6", 2.2);
      for (let i = 0; i < 4; i++)
        for (let k = 0; k < 2; k++)
          if ((i + k) % 2) {
            const a = -14 + i * 7 - k * 4,
              w = 7 + k * 2;
            poly(g, [
              a + i * k * 1.6,
              7 * k,
              a + w + i * k * 1.6,
              7 * k,
              a + w + 2 * i - 2,
              7 * k + 7,
              a - 3 + i * 1.5,
              7 * k + 7,
            ]);
            g.fillStyle = WOODD;
            g.fill();
          }
      for (const [x, y, c, k] of [
        [-9, 3, "#3a3344", 1.1],
        [6, 2, "#fff8e6", 1.3],
        [13, 9, "#3a3344", 0.9],
      ] as const)
        at(
          g,
          x,
          y,
          () => {
            curve(g, "M-5 4L5 4L2.500 -5L-2.500 -5Z", 0, 0, c, 1.8);
            oval(g, 0, -8, 3.6);
            done(g, c, 1.8);
          },
          k,
        );
    },
  ],
  sale: [
    62,
    80,
    (g) => {
      window3(g, 60, 78, () => at(g, 0, 12, () => sign(g, true), 0.54));
      line(g, [0, -33, 0, 33], WOODD, 3);
    },
  ],
  wooltuft: [
    40,
    34,
    (g) => {
      for (const [x, y, r] of [
        [-8, 4, 8],
        [6, 5, 9],
        [-1, -5, 9],
      ]) {
        oval(g, x, y, r);
        done(g, WOOL, 2.2);
      }
      curve(g, "M-12 2Q-4 -12 8 -6M-6 8Q4 0 12 4M0 -10Q-2 2 6 11", 0, 0, null, 1.6, "#f08a90");
      curve(g, "M12 9Q20 8 17 15", 0, 0, null, 2.6, WOOL);
    },
  ],
  bench3: [
    122,
    76,
    (g) => {
      for (const x of [-46, 46]) {
        rod(g, [x, 4, x, 34], "#4f8f36", 6);
        rod(g, [x, -34, x, 4], "#4f8f36", 5);
      }
      for (const [y, h] of [
        [-32, 9],
        [-20, 9],
        [-8, 9],
      ]) {
        box(g, -56, y, 112, h, 2);
        done(g, FROG, 2.2);
      }
      poly(g, [-58, 16, -50, 4, 50, 4, 58, 16]);
      done(g, FROG, 2.4);
      box(g, -58, 15, 116, 6, 1);
      done(g, "#5aa63a", 2.2);
      /* three clean places */
      for (const x of [-34, 0, 34]) {
        oval(g, x, 10, 11, 4);
        g.fillStyle = "#b9774a";
        g.fill();
        for (const y of [-27, -15]) {
          box(g, x - 9, y - 2, 18, 5, 2);
          g.fillStyle = "#b9774a";
          g.fill();
        }
      }
      for (const [x, h] of [
        [-50, 6],
        [-16, 9],
        [22, 5],
        [48, 8],
      ])
        rod(g, [x, 21, x, 21 + h], FROG, 1.6);
    },
  ],
  stripes: [
    128,
    74,
    (g) => {
      curve(g, "M-66 -28Q0 -18 66 -30", 0, 0, null, 3.6);
      curve(g, "M-66 -28Q0 -18 66 -30", 0, 0, null, 1.4, "#fff3d6");
      const on = (d: string, c: string, x: number) => {
        curve(g, d, x, 0, c, 2.4);
        g.save();
        g.translate(x, 0);
        g.clip(new Path2D(d));
        for (let i = 0; i < 7; i++) line(g, [-20, -12 + i * 6, 20, -12 + i * 6], FROG, 2.6);
        g.restore();
        curve(g, d, x, 0, null, 2.4);
        for (const q of [-9, 9]) {
          box(g, x + q - 1.5, -28, 4, 9, 1);
          done(g, "#e0b46a", 1.5);
        }
      };
      on("M-14 -22L14 -22L16 32L4 32L0 -4L-4 32L-16 32Z", "#5f7a9a", -42);
      on("M-10 -22L10 -22L20 26Q0 34 -20 26Z", "#c93a5c", 0);
      on("M-8 -22L8 -22L21 -10L16 2L12 -3L15 34L-15 34L-12 -3L-16 2L-21 -10Z", "#e8e4f4", 43);
    },
  ],
  greentin: [
    40,
    42,
    (g) => {
      rod(g, [6, -6, 17, -26], "#e0b46a", 3);
      oval(g, 18, -27, 5, 3.4, -1);
      done(g, FROG, 2);
      box(g, -15, -9, 30, 26, 2);
      done(g, STEEL, 2.4);
      oval(g, 0, -9, 15, 5);
      done(g, FROG, 2.2);
      curve(g, "M-15 -7Q-14 6 -10 4Q-9 -1 -6 -4Z", 0, 0, FROG, 1.6);
      box(g, -9, 2, 20, 10, 1);
      done(g, "#fff8e6", 1.6);
      oval(g, 1, 7, 3, 2.4);
      done(g, FROG, 1.2);
    },
  ],
  coldcup: [
    38,
    36,
    (g) => {
      oval(g, 0, 11, 16, 4.5);
      done(g, "#fff", 2.2);
      curve(g, "M-11 -8L11 -8Q11 9 3 10L-3 10Q-11 9 -11 -8Z", 0, 0, "#8fd0d6", 2.3);
      curve(g, "M11 -4Q19 -5 17 2Q15 6 9 5", 0, 0, null, 4.6);
      curve(g, "M11 -4Q19 -5 17 2Q15 6 9 5", 0, 0, null, 2, "#8fd0d6");
      oval(g, 0, -8, 11, 3.4);
      done(g, "#5a3626", 2);
      oval(g, -2, -8.4, 5, 1.4);
      g.fillStyle = "#8a6244";
      g.fill();
    },
  ],
  nails: [
    40,
    40,
    (g) => {
      curve(g, "M-14 -10L14 -10L17 15Q0 20 -17 15Z", 0, 0, "#d9b98a", 2.4);
      curve(g, "M-14 -10L-9 -16L-3 -11L3 -17L9 -11L14 -15L14 -10Z", 0, 0, "#c9a574", 2);
      for (const [x, a] of [
        [-6, -0.3],
        [2, 0.1],
        [8, 0.4],
      ]) {
        g.save();
        g.translate(x, -12);
        g.rotate(a);
        line(g, [0, 0, 0, -9], C.ink, 3.4);
        line(g, [0, 0, 0, -9], STEEL, 1.6);
        line(g, [-3, -9, 3, -9], C.ink, 3);
        g.restore();
      }
      words(g, figures("7"), 0, 9, 14, C.ink, 0);
    },
  ],
  hooks: [
    206,
    106,
    (g) => {
      box(g, -100, -42, 200, 9, 2);
      done(g, WOODD, 2.4);
      coat(g, -74, "#ffd23a", t("Barnaby"));
      coat(g, -25, "#9aa0ac", t("Anton"));
      coat(g, 25, "#a9603a", t("Linus"), true);
      coat(g, 74, "#d8434e", t("Coralie"));
    },
  ],
  deadlamp: [
    50,
    56,
    (g) => {
      line(g, [0, -40, 0, -14], C.ink, 3);
      curve(g, "M-20 4Q-17 -14 0 -14Q17 -14 20 4Z", 0, 0, "#8a7fa8", 2.5);
      oval(g, 0, 9, 7, 8);
      done(g, "#5a5468", 2.2);
      curve(g, "M-4 7L-1 11L1 6L4 10", 0, 0, null, 1.6, "#c9c3d8");
    },
  ],
  saleback: [
    62,
    80,
    (g) => {
      window3(g, 60, 78, () => at(g, 0, 12, () => sign(g), 0.54));
      line(g, [0, -33, 0, 33], WOODD, 3);
    },
  ],
  wetslip: [
    48,
    28,
    (g) => {
      oval(g, 0, 7, 23, 6);
      g.fillStyle = "rgba(120,190,225,.75)";
      g.fill();
      for (const [x, y] of [
        [-9, 0],
        [9, 4],
      ]) {
        curve(g, "M-11 4Q-13 -7 -3 -7Q8 -7 11 2Q12 6 6 6L-7 6Q-11 6 -11 4Z", x, y, "#5f7a9a", 2.2);
        curve(g, "M-8 1Q-6 -4 1 -3Q3 1 0 4L-7 4Z", x, y, "#2b2750", 1.4);
        line(g, [x - 2, y + 7, x - 4, y + 11], "#5fae6a", 1.8);
        line(g, [x + 3, y + 7, x + 5, y + 11], "#5fae6a", 1.8);
      }
    },
  ],
  littlekey: [
    34,
    40,
    (g) => {
      g.save();
      g.rotate(0.5);
      rod(g, [0, -4, 0, 15], C.gold, 3.2);
      rod(g, [0, 14, 6, 14], C.gold, 2.6);
      rod(g, [0, 8, 5, 8], C.gold, 2.6);
      oval(g, 0, -10, 7.5);
      done(g, C.gold, 2.3);
      oval(g, 0, -10, 3);
      done(g, "#6a4a1a", 1.6);
      g.restore();
    },
  ],
  swing3: [
    108,
    60,
    (g) => {
      /* the dents, one deep and one flat */
      oval(g, -24, 12, 23, 11);
      done(g, "#4f8a3a", 2);
      oval(g, -24, 15, 17, 7);
      g.fillStyle = "#3d6f2e";
      g.fill();
      oval(g, 28, 13, 18, 7);
      done(g, "#74b052", 1.8);
      curve(g, "M-44 -12Q-30 -26 -12 -12Q4 2 18 -10Q30 -20 46 -8", 0, 0, null, 7.4);
      curve(g, "M-44 -12Q-30 -26 -12 -12Q4 2 18 -10Q30 -20 46 -8", 0, 0, null, 4, "#e0b46a");
      for (const d of [-5, 0, 5]) line(g, [46, -8, 53, -8 + d], "#e0b46a", 2);
    },
  ],
  holds: [
    46,
    84,
    (g) => {
      plait(g, [0, -42, 0, 4]);
      for (const d of [-5, 0, 5]) line(g, [0, 4, d, 12], "#e0b46a", 2);
      line(g, [0, -14, 10, -8], C.ink, 1.6);
      g.save();
      g.translate(12, 4);
      g.rotate(0.1);
      box(g, -14, -12, 30, 24, 3);
      done(g, "#fff8e6", 2.2);
      words(g, figures("130"), 1, 2, 12, "#c9302c", 0);
      words(g, t("kilos"), 1, 10, 8, C.ink, 0);
      g.restore();
    },
  ],
  kilos: [
    40,
    42,
    (g) => {
      g.save();
      g.rotate(0.1);
      paper(g, 32, 38);
      for (let i = 0; i < 5; i++) {
        line(g, [-11, -12 + i * 6.4, 1, -12 + i * 6.4], "#4a5a9a", 1.8);
        line(g, [6, -12 + i * 6.4, 11, -12 + i * 6.4], "#c9302c", 2.2);
      }
      g.restore();
    },
  ],
  opera: [
    48,
    34,
    (g) => {
      rod(g, [16, 2, 24, 14], C.gold, 2.4);
      for (const x of [-9, 9]) {
        curve(g, "M-6 -10L6 -10L9 9L-9 9Z", x, 0, "#8a5fb5", 2.4);
        oval(g, x, 9, 9, 3.6);
        done(g, "#bfe3f2", 2);
        line(g, [x - 6, -6, x + 6, -6], C.gold, 2.6);
      }
      box(g, -4, -5, 8, 6, 1);
      done(g, C.gold, 1.8);
    },
  ],
  seat: [
    34,
    84,
    (g) => {
      g.save();
      g.rotate(0.16);
      box(g, -9, -40, 18, 80, 2);
      done(g, WOOD, 2.5);
      line(g, [-3, -30, -3, 32], WOODD, 1.6);
      line(g, [4, -34, 4, 24], WOODD, 1.6);
      for (const y of [-33, 33]) {
        oval(g, 0, y, 2.6);
        done(g, "#3a2a20", 1.4);
      }
      g.restore();
    },
  ],
  forA: [
    50,
    36,
    (g) => {
      box(g, -23, -14, 46, 28, 2);
      done(g, WOOD, 2.5);
      line(g, [-20, 8, 20, 9], WOODD, 1.6);
      words(g, t("for A."), 0, 3, 14, "#fff3d6", 0);
    },
  ],
  drip: [
    50,
    60,
    (g, t) => {
      /* the bright ring shows where the hole is */
      curve(g, "M1 24L1 6Q2 0 10 2", 0, 0, null, 10);
      curve(g, "M1 24L1 6Q2 0 10 2", 0, 0, null, 6, STEEL);
      rod(g, [-8, 2, 9, 2], C.gold, 3.4);
      oval(g, 1, 12, 2.2);
      done(g, C.ink, 0);
      const k = (t * 0.7) % 1;
      curve(g, "M0 -5Q5 2 0 5Q-5 2 0 -5Z", 11, 8 + k * k * 24, "#8fd0f0", 1.4);
    },
  ],
  runner: [
    104,
    30,
    (g) => {
      poly(g, [-46, -11, 46, -11, 52, 12, -52, 12]);
      done(g, "#b5485a", 2.5);
      poly(g, [-41, -7, 41, -7, 45, 8, -45, 8]);
      g.strokeStyle = "#f3d27a";
      g.lineWidth = 1.8;
      g.stroke();
      for (const x of [-30, -10, 10, 30]) {
        for (let i = 0; i < 5; i++) {
          const a = i * 1.257;
          oval(g, x + Math.cos(a) * 4.4, 1 + Math.sin(a) * 3, 3.2, 2.5);
          g.fillStyle = "#ffb3c4";
          g.fill();
        }
        oval(g, x, 1, 2.2, 1.7);
        g.fillStyle = C.gold;
        g.fill();
      }
      for (let i = 0; i < 6; i++) line(g, [-52 - 4, -7 + i * 3.6, -49, -7 + i * 3.6], "#f3d27a", 1.5);
    },
  ],
  cheese: [
    104,
    78,
    (g) => {
      /* the bathtub, and the cheese on its edge */
      for (const x of [-30, 30]) curve(g, "M-5 0Q-7 9 0 9Q7 9 5 0Z", x, 27, C.gold, 2);
      curve(g, "M-46 -12L46 -12Q44 26 24 30L-24 30Q-44 26 -46 -12Z", 0, 0, "#fff", 2.6);
      box(g, -51, -18, 102, 9, 4);
      done(g, "#f4f8fa", 2.5);
      curve(g, "M-18 -19L8 -34Q17 -31 18 -19Z", 0, 0, "#ffd23a", 2.3);
      curve(g, "M9 -36Q4 -29 11 -26Q11 -20 20 -21L22 -36Z", 0, 0, "#bfe3e6", 0);
      curve(g, "M8 -34Q4 -29 11 -26Q11 -20 18 -19", 0, 0, null, 2.3);
      for (const [x, y, r] of [
        [-5, -22, 2.2],
        [3, -27, 1.7],
      ]) {
        oval(g, x, y, r);
        done(g, "#e0a520", 1.2);
      }
    },
  ],
  pail: [
    34,
    40,
    (g, t) => {
      curve(g, "M-13 -8Q0 -28 13 -8", 0, 0, null, 2.6);
      curve(g, "M-14 -8L14 -8L10 16L-10 16Z", 0, 0, "#8fa0c0", 2.4);
      oval(g, 0, -8, 14, 4.4);
      done(g, "#8fd0f0", 2.2);
      const k = (t * 0.7) % 1;
      oval(g, 0, -8, 3 + k * 8, 1 + k * 2.4);
      g.strokeStyle = `rgba(255,255,255,${1 - k})`;
      g.lineWidth = 1.4;
      g.stroke();
      line(g, [-11, 3, 11, 3], "#6a7a9a", 2);
    },
  ],
  hairpin: [
    44,
    30,
    (g) => {
      g.save();
      g.rotate(-0.3);
      rod(g, [-18, 0, 14, 0], STEEL, 2);
      oval(g, 17, 0, 4);
      done(g, WOOL, 2);
      for (let i = 0; i < 4; i++) line(g, [-17 + i * 3, -3, -15 + i * 3, 3], C.ink, 1.3);
      g.restore();
    },
  ],
  keyhole3: [
    44,
    36,
    (g) => {
      g.save();
      g.rotate(-0.1);
      paper(g, 36, 28, "#fff3a8");
      script(g, -13, -6, 26, 4, 5, "#4a5a9a");
      for (let i = 0; i < 6; i++) line(g, [-14 + i * 5.6, -17, -14 + i * 5.6, -12], C.ink, 1.6);
      g.restore();
      rod(g, [8, 14, 20, 4], "#e5604d", 2.4);
    },
  ],
  phone: [
    70,
    92,
    (g) => {
      for (const x of [-20, 20]) rod(g, [x, 4, x, 42], WOODD, 4);
      box(g, -30, -2, 60, 8, 2);
      done(g, WOOD, 2.4);
      curve(g, "M-15 -4Q-15 -21 0 -21Q15 -21 15 -4Z", 2, 0, "#3a3344", 2.4);
      oval(g, 2, -12, 7);
      done(g, "#fff8e6", 2);
      for (let i = 0; i < 7; i++) {
        oval(g, 2 + Math.cos(i * 0.9) * 4.4, -12 + Math.sin(i * 0.9) * 4.4, 1);
        done(g, C.ink, 0);
      }
      at(g, 2, -23, () => handset(g, "#3a3344"), 0.95);
      poly(g, [-34, 2, -26, -6, -14, -2, -18, 5]);
      done(g, "#ffe37d", 2);
      words(g, t("B"), -23, 2.4, 8, C.ink, 0);
    },
  ],
  phone2: [
    62,
    82,
    (g) => {
      box(g, -29, -39, 58, 78, 3);
      done(g, WOODD, 2.6);
      box(g, -23, -33, 46, 66, 1);
      done(g, "#8fb0c9", 2);
      for (const x of [-12, 0, 12]) line(g, [x, -32, x, 32], "#83a4bf", 3);
      box(g, -11, -20, 22, 34, 3);
      done(g, WOOD, 2.3);
      for (const x of [-5, 5]) {
        oval(g, x, -14, 3);
        done(g, C.gold, 1.6);
      }
      curve(g, "M-4 2L4 2L7 8L-7 8Z", 0, 0, "#3a3344", 1.8);
      line(g, [-11, -6, -17, -6], C.ink, 3);
      curve(g, "M-20 -12L-14 -12L-15 8L-19 8Z", 0, 0, "#3a3344", 1.8);
      for (let i = 0; i < 7; i++) {
        oval(g, -17 + spot(i, 61) * 9 - 4, -10 + spot(i, 62) * 12, 1.2);
        g.fillStyle = "#ffe0ea";
        g.fill();
      }
      curve(g, "M-17 8Q-12 24 2 14", 0, 0, null, 1.8);
    },
  ],
  nuts: [
    42,
    38,
    (g) => {
      curve(g, "M-13 -8L13 -8L16 14Q0 19 -16 14Z", 0, 0, "#c98f58", 2.4);
      curve(g, "M-13 -8Q-7 -15 0 -9Q7 -16 13 -8Z", 0, 0, "#b57a44", 2);
      words(g, t("L"), 0, 9, 13, "#fff3d6", 0);
      for (const [x, y] of [
        [-3, -11],
        [18, 13],
      ]) {
        oval(g, x, y, 4.2, 4.8);
        done(g, "#a9602f", 1.8);
        line(g, [x - 3, y - 2, x + 3, y - 2], "#e0b46a", 1.6);
      }
    },
  ],
  cakeslip: [
    40,
    46,
    (g) => {
      paper(g, 32, 40);
      for (const [y, w] of [
        [6, 20],
        [0, 15],
        [-6, 10],
      ]) {
        box(g, -w / 2, y, w, 6, 1);
        done(g, "#fff", 1.8);
      }
      oval(g, 0, -9, 2.2);
      done(g, "#ff9ecb", 1.3);
      for (const x of [-7, 0, 7]) {
        oval(g, x, 9, 1.4);
        done(g, "#ff9ecb", 0.8);
      }
      line(g, [-10, 16, 10, 16], "#4a5478", 1.6);
    },
  ],
  salesign: [92, 84, (g) => at(g, 0, 0, () => sign(g, false, true), 1.06)],
  mendlist: [
    32,
    34,
    (g) => {
      g.save();
      g.rotate(-0.14);
      paper(g, 26, 30);
      for (let i = 0; i < 5; i++) {
        line(g, [-4, -10 + i * 5, 8, -10 + i * 5], "#4a5478", 1.5);
        curve(g, "M-9 0L-7.500 2L-5 -2", 0, -10 + i * 5, null, 1.4, "#4a9a5c");
      }
      g.restore();
    },
  ],
  shoes3: [
    42,
    26,
    (g) => {
      for (const [x, y] of [
        [-7, -2],
        [7, 3],
      ]) {
        curve(g, "M-10 -8L-2 -8Q0 -2 9 0Q14 2 12 6L-10 6Z", x, y, "#2e2a3a", 2.2);
        line(g, [x - 1, y - 3, x + 4, y - 0.5], "#fff", 1.5);
      }
      box(g, -16, -15, 9, 9, 1);
      done(g, "#fff8e6", 1.5);
    },
  ],
  yellowcar: [
    54,
    36,
    (g, t) => {
      g.save();
      g.translate(0, Math.sin(t * 9) * 0.6);
      curve(g, "M-20 6L-20 -2Q-19 -5 -12 -5Q-8 -14 0 -14Q9 -14 13 -5Q20 -4 20 1L20 6Z", 0, 0, "#ffd23a", 2.3);
      curve(g, "M-8 -5Q-6 -11 -1 -11L-1 -5ZM2 -5L2 -11Q7 -11 9 -5Z", 0, 0, "#bfe3f2", 1.6);
      for (const x of [-11, 11]) {
        oval(g, x, 7, 4.6);
        done(g, "#3a3344", 2);
      }
      g.restore();
      const k = (t * 0.8) % 1;
      if (k < 0.5) for (const a of [-5, 0, 5]) line(g, [-23, -2 + a * 0.5, -28, -3 + a], "#fff8e6", 1.8);
    },
  ],
};
