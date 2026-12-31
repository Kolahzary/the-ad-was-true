// What stands on the hill. Every place is about 92 wide and 84 high, the middle of its foot at 0, 0.
import { t } from "../../../shared/texts.ts";
import { C, box, curve, done, line, oval, poly, spot, type G } from "./brush.ts";
import { person, thing, type Look } from "./people.ts";

interface Body {
  w?: number;
  h?: number;
  wall: string;
  roof: string;
  shape?: "gable" | "flat" | "round" | "hip";
  door?: string;
  windows?: number;
  awning?: string;
}
const lit = (g: G, x: number, y: number, w: number, h: number, night: number) => {
  box(g, x, y, w, h, 2);
  done(g, night > 0.5 ? "#ffd966" : "#bfe6f7", 2);
  line(g, [x + w / 2, y, x + w / 2, y + h], C.ink, 1.3);
};
const body = (g: G, b: Body, night: number) => {
  const w = b.w ?? 74,
    h = b.h ?? 44,
    x = -w / 2;
  box(g, x, -h, w, h, 2);
  done(g, b.wall, 2.4);
  g.fillStyle = "rgba(31,22,48,.12)";
  g.fillRect(x + 1, -7, w - 2, 6);
  const r = b.shape ?? "gable";
  if (r === "gable") poly(g, [x - 6, -h, 0, -h - 26, -x + 6, -h]);
  else if (r === "hip") poly(g, [x - 6, -h, x + 12, -h - 20, -x - 12, -h - 20, -x + 6, -h]);
  else if (r === "flat") box(g, x - 4, -h - 9, w + 8, 10, 2);
  else {
    g.beginPath();
    g.ellipse(0, -h, w / 2 + 3, 26, 0, Math.PI, 0);
    g.closePath();
  }
  done(g, b.roof, 2.4);
  if (b.door !== "") {
    box(g, -8, -24, 16, 24, [7, 7, 0, 0]);
    done(g, b.door ?? "#8a5a34", 2);
    oval(g, 4, -11, 1.3);
    done(g, C.gold, 0);
  }
  for (let i = 0; i < (b.windows ?? 2); i++) lit(g, i ? w / 2 - 22 : -w / 2 + 8, -31, 14, 13, night);
  if (b.awning) {
    const n = 7,
      q = (w + 6) / n;
    for (let i = 0; i < n; i++) {
      box(g, x - 3 + i * q, -h + 1, q, 11, [0, 0, 5, 5]);
      done(g, i % 2 ? "#fff8e6" : b.awning, 1.6);
    }
  }
};
/** A round sign on the roof with a small picture. */
const badge = (g: G, y: number, draw: () => void, fill = "#fff8e6") => {
  oval(g, 0, y, 13);
  done(g, fill, 2.4);
  g.save();
  g.translate(0, y);
  draw();
  g.restore();
};
const small = (g: G, k: Parameters<typeof thing>[1], n = 0.75) => {
  g.save();
  g.scale(n, n);
  thing(g, k);
  g.restore();
};
const smoke = (g: G, x: number, y: number, time: number) => {
  for (let i = 0; i < 3; i++) {
    const q = (time * 0.3 + i / 3) % 1;
    oval(g, x + Math.sin(q * 5 + i) * 3, y - q * 20, 3 + q * 4);
    g.fillStyle = `rgba(255,255,255,${0.7 * (1 - q)})`;
    g.fill();
  }
};
export type Draw = (g: G, time: number, night: number, done_: boolean) => void;
export const HOUSES: Record<string, Draw> = {
  crates: (g, _t, _n, off) => {
    for (const s of [-36, 36]) line(g, [s, 0, s, -46], "#a8713a", 5);
    for (let i = 0; i < 8; i++) {
      box(g, -42 + i * 10.5, -58, 10.5, 15, [0, 0, 5, 5]);
      done(g, i % 2 ? "#fff8e6" : "#e5484d", 1.8);
    }
    for (const [x, y] of off
      ? [[-22, 0]]
      : [
          [-24, 0],
          [-2, 0],
          [21, 0],
          [-13, -17],
          [10, -17],
        ]) {
      box(g, x - 10, y - 17, 20, 17, 2);
      done(g, "#d9a05c", 2);
      line(g, [x - 9, y - 9, x + 9, y - 9], "#a8713a", 2);
      for (const q of [-5, 0, 5]) (oval(g, x + q, y - 17, 3), done(g, y ? "#e5484d" : "#7fc44a", 1.3));
    }
  },
  dishes: (g, t, n, off) => {
    body(g, { wall: "#f3d9b0", roof: "#8c5a3c", shape: "hip" }, n);
    smoke(g, 26, -64, t);
    badge(g, -56, () => {
      oval(g, 0, 0, 7.5);
      done(g, "#d8f2ff", 1.6);
      oval(g, 0, 0, 4);
      done(g, "#fff", 1);
    });
    if (!off) for (let i = 0; i < 6; i++) (oval(g, 30, -3 - i * 3.4, 9, 2.8), done(g, i % 2 ? "#fff" : "#d8f2ff", 1.5));
  },
  school: (g, _t, n) => {
    body(g, { wall: "#f28a6a", roof: "#5b6b9a", windows: 2 }, n);
    box(g, -9, -84, 18, 18, 2);
    done(g, "#fff3d6", 2.2);
    poly(g, [-13, -83, 0, -96, 13, -83]);
    done(g, "#5b6b9a", 2.2);
    curve(g, "M-5 4C-5 -7 5 -7 5 4Z", 0, -75, C.gold, 1.8);
    badge(g, -52, () => (line(g, [-6, 5, 0, -7, 6, 5], C.ink, 2.6), line(g, [-3.5, 1, 3.5, 1], C.ink, 2.4)));
  },
  library: (g, _t, n) => {
    body(g, { wall: "#e8dcc0", roof: "#7a8fa8", windows: 0, w: 80 }, n);
    for (const x of [-32, -18, 18, 32]) (box(g, x - 4, -42, 8, 42, 1), done(g, "#fff8e6", 1.9));
    badge(g, -54, () => {
      curve(g, "M0 -4C-3 -7 -7 -6 -8 -5V5C-6 4 -3 4 0 6C3 4 6 4 8 5V-5C7 -6 3 -7 0 -4Z", 0, 0, "#8cc4f0", 1.7);
      line(g, [0, -4, 0, 5], C.ink, 1.4);
    });
  },
  cobbler: (g, _t, n) => {
    body(g, { wall: "#ffd9a0", roof: "#b5473a", awning: "#e5484d" }, n);
    badge(g, -57, () => small(g, "shoes", 0.8));
  },
  tailor: (g, _t, n, off) => {
    body(g, { wall: "#cfe3c4", roof: "#4e7f6c", awning: "#ffc928", windows: 1 }, n);
    badge(g, -57, () => small(g, "coat", 0.85));
    if (!off) {
      line(g, [26, 0, 26, -8], C.ink, 2.4);
      g.save();
      g.translate(26, -18);
      thing(g, "coat");
      g.restore();
    }
  },
  dance: (g, t, n) => {
    body(g, { wall: "#c9a4e0", roof: "#6d4a9c", shape: "round", windows: 0, door: "#4a2f6d" }, n);
    for (let i = 0; i < 9; i++) {
      oval(g, -34 + i * 8.5, -44, 2.6);
      done(g, (i + Math.floor(t * 3)) % 2 ? "#fff3d6" : "#ffc928", 1.2);
    }
    for (const [x, y] of [
      [-24, -22],
      [24, -26],
    ]) {
      oval(g, x, y + 4, 4, 3);
      done(g, C.ink, 0);
      line(g, [x + 3, y + 3, x + 3, y - 10, x + 9, y - 7], C.ink, 2.2);
    }
    badge(g, -62, () => small(g, "shoes", 0.75), "#ffc928");
  },
  lady: (g, t, n) => {
    body(g, { wall: "#ffd0d8", roof: "#d9728a", w: 62, h: 38, windows: 1 }, n);
    smoke(g, 18, -58, t);
    for (let i = 0; i < 6; i++) {
      line(g, [-30 + i * 4, 0, -30 + i * 4, -7], "#3e8a4e", 1.8);
      oval(g, -30 + i * 4, -9, 2.8);
      done(g, ["#ffc928", "#e5484d", "#fff"][i % 3], 1.2);
    }
  },
  bench: (g, t) => {
    curve(g, "M-22 0V-30", 0, 0, null, 8);
    curve(g, "M-22 0V-30", 0, 0, null, 4.4, "#8a5a34");
    for (const [x, y, r] of [
      [-34, -40, 14],
      [-10, -42, 15],
      [-22, -56, 17],
    ])
      (oval(g, x + Math.sin(t + x) * 0.8, y, r), done(g, "#6cb85c", 2.2));
    for (const s of [2, 32]) line(g, [s, 0, s, -12], C.ink, 3.4);
    for (const y of [-12, -22]) (box(g, -2, y - 3, 40, 6, 2), done(g, "#c98a4a", 2));
  },
  kitten: (g, t, _n, off) => {
    line(g, [0, 0, 0, -36], C.ink, 13);
    line(g, [0, 0, 0, -36], "#8a5a34", 9);
    for (const [x, y, r] of [
      [-20, -44, 17],
      [20, -44, 17],
      [0, -62, 21],
      [0, -44, 16],
    ])
      (oval(g, x, y + Math.sin(t * 1.2 + x) * 0.6, r), done(g, "#5aa856", 2.2));
    g.fillStyle = "#5aa856";
    g.fillRect(-18, -54, 36, 16);
    if (off) return;
    g.save();
    g.translate(16, -50 + Math.sin(t * 9) * 0.5);
    curve(g, "M8 6C16 4 15 -6 11 -8", 0, 0, null, 5);
    curve(g, "M8 6C16 4 15 -6 11 -8", 0, 0, null, 2.4, "#ff9d3c");
    curve(g, "M-9 8C-10 -2 10 -2 10 8Z", 0, 0, "#ff9d3c", 1.9);
    curve(g, "M-14 0C-15 -8 -14 -12 -13 -13L-9 -9H-3L1 -13C2 -11 2 -6 1 0C-2 5 -11 5 -14 0Z", 0, 0, "#ff9d3c", 1.9);
    for (const s of [-9, -3]) (oval(g, s, -4, 1.3, 2), done(g, C.ink, 0));
    g.restore();
  },
  post: (g, _t, n) => {
    body(g, { wall: "#ffd23f", roof: "#d98a0b", shape: "flat", windows: 2, door: "#3f86e0" }, n);
    badge(g, -56, () => small(g, "letter", 0.72));
    box(g, 26, -20, 12, 20, [6, 6, 1, 1]);
    done(g, "#e5484d", 2);
    line(g, [29, -13, 35, -13], C.ink, 2);
  },
  sailor: (g, t, n) => {
    body(g, { wall: "#fff8e6", roof: "#3f86e0", shape: "round", windows: 0, w: 54, h: 50, door: "#e5484d" }, n);
    for (const y of [-34, -46]) (box(g, -27, y - 4, 54, 7, 0), done(g, "#3f86e0", 1.6));
    badge(g, -62, () => {
      line(g, [0, -7, 0, 7], C.ink, 2.4);
      line(g, [-4, -4, 4, -4], C.ink, 2);
      curve(g, "M-7 1C-6 8 6 8 7 1", 0, 0, null, 2.2);
    });
    curve(g, "M34 0V-26", 0, 0, null, 2.4);
    poly(g, [35, -26, 46, -22 + Math.sin(t * 4) * 1.5, 35, -18]);
    done(g, "#e5484d", 1.6);
  },
  baker: (g, t, n) => {
    body(g, { wall: "#f7e3c0", roof: "#c9803c", awning: "#dd9a4a" }, n);
    smoke(g, -24, -66, t);
    badge(g, -57, () => small(g, "bread", 0.78));
  },
  florist: (g, t, _n, off) => {
    for (const s of [-34, 34]) line(g, [s, 0, s, -44], "#fff8e6", 4.4);
    for (let i = 0; i < 7; i++)
      (box(g, -40 + i * 11.5, -56, 11.5, 14, [0, 0, 6, 6]), done(g, i % 2 ? "#fff8e6" : "#7fc48a", 1.8));
    for (let k = 0; k < 2; k++)
      for (let i = 0; i < 4; i++) {
        const x = -25 + i * 16.5 + k * 3,
          y = -k * 16;
        for (let q = 0; q < (off ? 1 : 3); q++) {
          const a = x + (q - 1) * 4 + Math.sin(t * 2 + i + q) * 0.6;
          line(g, [x, y - 8, a, y - 17], "#3e8a4e", 1.8);
          oval(g, a, y - 18 - (q % 2) * 3, 3.2);
          done(g, ["#f28aa0", "#ffc928", "#e5484d", "#c9a4e0"][(i + k) % 4], 1.3);
        }
        poly(g, [x - 6, y - 10, x + 6, y - 10, x + 4.5, y, x - 4.5, y]);
        done(g, "#8794a8", 1.7);
      }
  },
  singer: (g, _t, n) => {
    body(g, { wall: "#f7b6c8", roof: "#a83a6a", shape: "hip", door: "#6d2f4f" }, n);
    badge(g, -57, () => {
      line(g, [-3, 5, -3, -6, 5, -7, 5, 3], C.ink, 2.2);
      for (const [x, y] of [
        [-5, 5],
        [3, 3],
      ])
        (oval(g, x, y, 3, 2.3), done(g, C.ink, 0));
    });
  },
  magician: (g, t) => {
    poly(g, [-36, 0, 0, -72, 36, 0]);
    done(g, "#4a3a8f", 2.4);
    poly(g, [-14, 0, 0, -72, -34, 0]);
    done(g, "#6d5abf", 0);
    poly(g, [-11, 0, 0, -30, 11, 0]);
    done(g, "#1f1630", 1.8);
    for (let i = 0; i < 7; i++) {
      const y = -10 - spot(i, 1) * 44,
        w = (36 * (72 + y)) / 72 - 5,
        x = (spot(i, 2) * 2 - 1) * w;
      if (Math.abs(x) < 10 && y > -34) continue;
      oval(g, x, y, 1.4 + (Math.sin(t * 3 + i) + 1) * 0.6);
      done(g, "#ffe88a", 0);
    }
    line(g, [0, -72, 0, -82], C.ink, 2.2);
    poly(g, [0, -83, 12, -79, 0, -75]);
    done(g, "#ffc928", 1.6);
  },
  band: (g, t) => {
    box(g, -40, -10, 80, 10, 2);
    done(g, "#c98a4a", 2.2);
    for (const s of [-34, 34]) line(g, [s, -10, s, -50], "#fff8e6", 4);
    curve(g, "M-44 -48C-30 -74 30 -74 44 -48Z", 0, 0, "#3f86e0", 2.4);
    curve(g, "M-15 -49C-12 -64 12 -64 15 -49Z", 0, -2, "#fff8e6", 0);
    for (const [x, c] of [
      [-20, "#e5484d"],
      [20, "#7fc48a"],
    ] as const)
      person(g, x, -10, { shirt: c, cut: "cap", hair: "#3f86e0", mood: "look", small: true, flip: x > 0 }, t);
    curve(g, "M-14 -28L2 -34V-20Z", 0, 0, C.gold, 1.8);
  },
  chimney: (g, t, n) => {
    body(g, { wall: "#c9b8a8", roof: "#5c5266", w: 64, windows: 2 }, n);
    box(g, 8, -86, 16, 34, 1);
    done(g, "#a8553f", 2.2);
    box(g, 5, -90, 22, 7, 1);
    done(g, "#7a4a3a", 2);
    for (let i = 0; i < 3; i++) {
      const q = (t * 0.35 + i / 3) % 1;
      oval(g, 16 + Math.sin(q * 6 + i) * 4, -92 - q * 12, 3 + q * 4);
      g.fillStyle = `rgba(50,40,60,${0.75 * (1 - q)})`;
      g.fill();
    }
    line(g, [-30, 0, -18, -44], "#a8713a", 3);
    line(g, [-22, 0, -10, -44], "#a8713a", 3);
    for (let i = 1; i < 6; i++) line(g, [-30 + i * 2, -i * 7.4, -22 + i * 2, -i * 7.4], "#a8713a", 2.2);
  },
  pigs: (g, t) => {
    body(g, { wall: "#c98a4a", roof: "#8c5a3c", w: 46, h: 34, windows: 0, door: "#5a3a24" }, 0);
    oval(g, 0, -1, 44, 6);
    done(g, "#7a5636", 2);
    for (const [x, s] of [
      [-26, 1],
      [25, -1],
    ]) {
      g.save();
      g.translate(x, -3 + Math.abs(Math.sin(t * 2 + x)) * -1.5);
      g.scale(s, 1);
      oval(g, 0, -9, 13, 9);
      done(g, "#f5a3b5", 2.1);
      oval(g, 11, -11, 7, 6.4);
      done(g, "#f5a3b5", 2);
      oval(g, 16, -10, 3, 3.6);
      done(g, "#e07f95", 1.5);
      oval(g, 11, -13, 1.2);
      done(g, C.ink, 0);
      poly(g, [6, -16, 8, -21, 12, -17]);
      done(g, "#e07f95", 1.5);
      for (const q of [-6, 5]) line(g, [q, -2, q, 2], C.ink, 4);
      oval(g, -4, -7, 3.6, 2.4);
      done(g, "#7a5636", 0);
      g.restore();
    }
  },
  bath: (g, t, n) => {
    body(g, { wall: "#cfeaf5", roof: "#59b7ee", shape: "round", windows: 2, door: "#2f7d9c" }, n);
    smoke(g, -22, -58, t);
    smoke(g, 22, -58, t + 0.5);
    badge(g, -60, () => small(g, "water", 0.75));
  },
  dinner: (g, t, n) => {
    body(g, { wall: "#8f3a4a", roof: "#3a2a4a", shape: "hip", door: "#ffc928", awning: "#c8963c" }, n);
    badge(g, -56, () => {
      line(g, [-4, 7, -4, -1], C.ink, 2.4);
      for (const x of [-6.5, -4, -1.5]) line(g, [x, -7, x, -2], C.ink, 1.5);
      line(g, [4, 7, 4, -7], C.ink, 2.6);
      curve(g, "M4 -8C9 -6 8 0 4 1Z", 0, 0, "#c9d2de", 1.4);
    });
    for (const s of [-16, 16]) {
      line(g, [s, 0, s, -12], C.ink, 2.4);
      oval(g, s, -15, 3.4 + Math.sin(t * 8 + s) * 0.3);
      done(g, "#ffd966", 1.4);
    }
  },
  newspaper: (g, _t, n) => {
    body(g, { wall: "#b9c4d2", roof: "#5c6c82", shape: "flat", h: 52 }, n);
    box(g, -32, -78, 64, 17, 2);
    done(g, "#fff8e6", 2.2);
    g.font = "800 12px 'Baloo 2'";
    g.textAlign = "center";
    g.fillStyle = C.ink;
    g.fillText(t("NEWS"), 0, -65);
    for (let i = 0; i < 4; i++) (box(g, 24 - (i % 2) * 2, -5 - i * 4, 18, 5, 1), done(g, "#fff8e6", 1.4));
  },
  chess: (g, t) => {
    for (const [x, y, r] of [
      [-30, -30, 14],
      [32, -32, 15],
    ])
      (line(g, [x, 0, x, y], C.ink, 6),
        line(g, [x, 0, x, y], "#8a5a34", 3),
        oval(g, x, y - 6, r),
        done(g, "#6cb85c", 2.2));
    line(g, [0, 0, 0, -18], C.ink, 6);
    box(g, -17, -23, 34, 6, 2);
    done(g, "#c98a4a", 2.2);
    for (let i = 0; i < 4; i++)
      (box(g, -14 + i * 7.2, -31 - (i % 2) * 3, 5, 8 + (i % 2) * 3, [3, 3, 0, 0]),
        done(g, i % 2 ? "#2b2750" : "#fff8e6", 1.4));
    person(g, -20, 0, { cut: "bald", beard: true, hair: "#d9d9e0", shirt: "#8a5fb8" }, t);
  },
  cart: (g, t, _n, off) => {
    if (off) {
      for (const [x, y] of [
        [-8, 0],
        [8, 0],
        [0, -12],
      ])
        (oval(g, x, y - 6, 8, 6), done(g, "#e8c46a", 2));
      return;
    }
    g.save();
    g.rotate(0.13);
    box(g, -34, -30, 52, 18, 3);
    done(g, "#d9a05c", 2.4);
    for (const [x, y] of [
      [-24, -31],
      [-10, -34],
      [5, -31],
      [-17, -42],
      [-2, -43],
    ])
      (oval(g, x, y, 9, 7), done(g, "#e8c46a", 2));
    line(g, [18, -20, 40, -17], "#a8713a", 4);
    for (const x of [-22, 8]) {
      oval(g, x, -6, 9);
      done(g, "#c98a4a", 2.4);
      oval(g, x, -6, 2.4);
      done(g, C.ink, 0);
    }
    g.restore();
    oval(g, -20, 0, 18, 4);
    done(g, "#7a5636", 1.8);
    person(g, 33, 0, { hair: "#2f7d57", cut: "cap", shirt: "#ff9d5c", skin: "#a86b45", mood: "wave", flip: true }, t);
  },
  piano: (g, _t, n, off) => {
    body(g, { wall: "#e8d0f0", roof: "#8a5fb8", w: 58, h: 52, windows: 1 }, n);
    if (off) return;
    curve(g, "M-42 -6V-30C-42 -34 -36 -36 -32 -34C-26 -30 -20 -30 -12 -30V-6Z", 0, 0, "#2b2750", 2.4);
    box(g, -44, -17, 34, 6, 1);
    done(g, "#fff8e6", 1.7);
    for (let i = 0; i < 6; i++) line(g, [-40 + i * 5, -16, -40 + i * 5, -14], C.ink, 2);
    for (const x of [-38, -16]) line(g, [x, -6, x, -1], C.ink, 3.4);
  },
  top: (g, t, n) => {
    box(g, -42, -52, 84, 52, 2);
    done(g, "#fff3d6", 2.6);
    for (const s of [-1, 1]) {
      box(g, s * 38 - 9, -66, 18, 66, 2);
      done(g, "#f3d9b0", 2.4);
      poly(g, [s * 38 - 13, -65, s * 38, -88, s * 38 + 13, -65]);
      done(g, "#e5484d", 2.4);
      lit(g, s * 38 - 4.5, -46, 9, 13, n);
    }
    poly(g, [-30, -52, 0, -78, 30, -52]);
    done(g, "#e5484d", 2.4);
    line(g, [0, -78, 0, -96], C.ink, 2.6);
    const f = Math.sin(t * 4) * 2;
    curve(g, `M1 -96C8 -${100 + f} 14 -${92 - f} 22 -95V-84C14 -${82 - f} 8 -${89 + f} 1 -85Z`, 0, 0, C.gold, 1.9);
    box(g, -11, -31, 22, 31, [10, 10, 0, 0]);
    done(g, "#7a3a2a", 2.4);
    oval(g, 6, -14, 1.8);
    done(g, C.gold, 1);
    for (const s of [-22, 22]) lit(g, s - 5, -34, 10, 14, n);
    curve(g, "M-15 0C-15 -4 15 -4 15 0Z", 0, 0, "#c9a58a", 2);
  },
};
/** Who stands there. */
export const FOLK: Record<string, Look & { x: number }> = {
  crates: { x: 34, shirt: "#7fc48a", cut: "hat", hair: "#d9a05c" },
  dishes: { x: -31, shirt: "#fff8e6", cut: "bald", beard: true, hair: "#5b3a29" },
  school: { x: 31, shirt: "#8a5fb8", cut: "bun", hair: "#8794a8" },
  library: { x: 0, shirt: "#5b6b9a", cut: "bun", hair: "#3a2a24", skin: "#c98f68" },
  cobbler: { x: 32, shirt: "#e8a24a", cut: "bald", beard: true, hair: "#d9d9e0" },
  tailor: { x: -31, shirt: "#2b2750", cut: "short", hair: "#d9a441" },
  dance: { x: 33, shirt: "#f28aa0", cut: "long", hair: "#2b1d1a", skin: "#8d5a3c" },
  lady: { x: 27, shirt: "#c9a4e0", cut: "bun", hair: "#e8e4ee", small: true },
  bench: { x: 18, shirt: "#8794a8", cut: "hat", hair: "#5c6c82", beard: true },
  kitten: { x: -28, shirt: "#ffc928", cut: "wild", hair: "#8a4a2a", small: true },
  post: { x: -30, shirt: "#3f86e0", cut: "cap", hair: "#ffc928" },
  sailor: { x: 29, shirt: "#3f86e0", cut: "cap", hair: "#fff8e6", beard: true },
  baker: { x: 31, shirt: "#fff8e6", cut: "bald" },
  florist: { x: 37, shirt: "#4e9a6c", cut: "long", hair: "#c8553d" },
  singer: { x: 31, shirt: "#e5484d", cut: "long", hair: "#ffd23f" },
  magician: { x: 34, shirt: "#4a3a8f", cut: "hat", hair: "#6d5abf", beard: true },
  chimney: { x: 31, shirt: "#3a3444", cut: "cap", hair: "#1f1630", skin: "#d9a57c" },
  pigs: { x: 0, shirt: "#6d8fc2", cut: "hat", hair: "#e8c46a" },
  bath: { x: 32, shirt: "#fff", cut: "bun", hair: "#2f7d9c", skin: "#c98f68" },
  dinner: { x: 0, shirt: "#2b2750", cut: "short", hair: "#1f1630", tie: true },
  newspaper: { x: -31, shirt: "#fff8e6", cut: "cap", hair: "#5c6c82" },
  chess: { x: 20, shirt: "#e5a03c", cut: "bun", hair: "#c9c2cf", flip: true },
  piano: { x: 32, shirt: "#8a5fb8", cut: "wild", hair: "#e8e4ee" },
  top: { x: 26, shirt: "#5a2a4a", cut: "top", beard: true, hair: "#d9d9e0" },
};
