// The rooms, and the things that are held up for you to look at. The floor line is y = 0, the middle x = 180.
import { t } from "../../../shared/texts.ts";
import { C, box, curve, done, line, oval, poly, spot, words } from "./brush.ts";
import type { G } from "./brush.ts";
import { DYE, bustOf } from "./people.ts";
import type { Colour, Place } from "./week.ts";
export const L = -400,
  R = 760,
  TOP = -900;
export const flat = (g: G, x: number, y: number, w: number, h: number, c: string | CanvasGradient) => {
  g.fillStyle = c;
  g.fillRect(x, y, w, h);
};
export const glow = (g: G, x: number, y: number, r: number, c: string) => {
  const q = g.createRadialGradient(x, y, 0, x, y, r);
  q.addColorStop(0, c);
  q.addColorStop(1, "rgba(255,255,255,0)");
  flat(g, x - r, y - r, r * 2, r * 2, q);
};
export const wall = (g: G, a: string, b: string, floor: string, edge: string, dado = 0) => {
  const q = g.createLinearGradient(0, -420, 0, -60);
  q.addColorStop(0, a);
  q.addColorStop(1, b);
  flat(g, L, TOP, R - L, -TOP, q);
  if (dado) {
    flat(g, L, -60 - dado, R - L, dado, edge);
    line(g, [L, -60 - dado, R, -60 - dado], C.ink, 2.4);
  }
  flat(g, L, -60, R - L, 400, floor);
  line(g, [L, -60, R, -60], C.ink, 2.6);
};
export const boards = (g: G, c: string) => {
  for (let i = -10; i < 24; i++) line(g, [180 + (i - 6.5) * 34, -60, 180 + (i - 6.5) * 90, 160], c, 2);
};
export const tiles = (g: G, c: string) => {
  for (let r = 0; r < 5; r++) {
    const y0 = -60 + r * r * 6 + r * 14,
      y1 = -60 + (r + 1) * (r + 1) * 6 + (r + 1) * 14;
    for (let i = -14; i < 14; i++) {
      if ((i + r) % 2) continue;
      const k0 = 1 + (y0 + 60) / 80,
        k1 = 1 + (y1 + 60) / 80,
        w = 34;
      poly(g, [180 + i * w * k0, y0, 180 + (i + 1) * w * k0, y0, 180 + (i + 1) * w * k1, y1, 180 + i * w * k1, y1]);
      done(g, c, 0);
    }
  }
};
export const frame = (g: G, x: number, y: number, w: number, h: number, fill = "#4a3a63") => {
  box(g, x - w / 2 - 6, y - h / 2 - 6, w + 12, h + 12, 4);
  done(g, C.gold, 2.6);
  box(g, x - w / 2, y - h / 2, w, h, 2);
  done(g, fill, 2.2);
};
export const windowAt = (g: G, x: number, y: number, w = 64, h = 120, sky = "#bfe6ff") => {
  curve(g, `M${-w / 2} ${h / 2}V${-h / 2 + 20}Q0 ${-h / 2 - 24} ${w / 2} ${-h / 2 + 20}V${h / 2}Z`, x, y, sky, 3);
  line(g, [x, y - h / 2 - 2, x, y + h / 2], C.ink, 2.6);
  line(g, [x - w / 2, y, x + w / 2, y], C.ink, 2.6);
  box(g, x - w / 2 - 6, y + h / 2 - 2, w + 12, 8, 2);
  done(g, C.cream, 2.4);
};
const curtain = (g: G, x: number, c: string, d: string, s = 1) => {
  for (let i = 0; i < 4; i++) {
    curve(g, `M${s * i * 16} -900V-46Q${s * (i * 16 + 8)} -38 ${s * (i + 1) * 16} -46V-900Z`, x, 0, i % 2 ? d : c, 2.2);
  }
};
export const candle = (g: G, x: number, y: number, h = 22, lit = true) => {
  box(g, x - 4, y - h, 8, h, 1);
  done(g, C.white, 2);
  if (!lit) return;
  glow(g, x, y - h - 8, 40, "rgba(255,214,110,.5)");
  curve(g, "M0 0C-6 -6 -1 -10 0 -17C2 -10 6 -6 0 0Z", x, y - h, "#ffb02e", 1.8);
};
export const bush = (g: G, x: number, y: number, r: number, c: string, roses = "") => {
  for (let i = 0; i < 5; i++) {
    oval(g, x + (i - 2) * r * 0.55, y - r * (0.5 + 0.5 * Math.sin((i / 4) * Math.PI)), r * 0.66);
    done(g, c, 2.6);
  }
  flat(g, x - r * 1.2, y - r * 0.7, r * 2.4, r * 0.7, c);
  if (roses)
    for (let i = 0; i < 7; i++) {
      oval(g, x - r * 1.2 + spot(i, x) * r * 2.4, y - r * 1.2 * spot(i, 7) - 8, 5.5);
      done(g, roses, 2);
    }
};
/** The rooms, tables and things across the river. They are in lands.ts and are added from there. */
export const MORE: {
  place: Partial<Record<Place, (g: G) => void>>;
  board: Partial<Record<Place, (g: G, t: number) => void>>;
  thing: Record<string, (g: G, x: string, t: number) => void>;
} = { place: {}, board: {}, thing: {} };
/** The colours of the paintings, so that every wall looks different. */
export const place = (g: G, w: Place) => {
  if (MORE.place[w]) return MORE.place[w]!(g);
  if (w === "throne") {
    wall(g, "#5b2f86", "#8a4fb0", "#d9c3e8", "#4a2670", 40);
    tiles(g, "#bfa2d6");
    for (const x of [40, 320]) {
      flat(g, x - 14, TOP, 28, -TOP - 60, "#efe0f7");
      line(g, [x - 14, TOP, x - 14, -60], C.ink, 2.4);
      line(g, [x + 14, TOP, x + 14, -60], C.ink, 2.4);
      box(g, x - 20, -76, 40, 16, 3);
      done(g, "#d9c3e8", 2.6);
    }
    windowAt(g, -40, -220);
    windowAt(g, 400, -220);
    /* the throne */
    curve(g, "M-66 0V-190C-66 -230 -30 -226 0 -262C30 -226 66 -230 66 -190V0Z", 180, -40, C.gold, 3.4);
    curve(g, "M-50 0V-180C-46 -206 -20 -206 0 -228C20 -206 46 -206 50 -180V0Z", 180, -40, "#c2304e", 2.8);
    for (let i = 0; i < 9; i++)
      (oval(g, 180 + ((i % 3) - 1) * 30, -90 - Math.floor(i / 3) * 42, 3), done(g, C.gold, 1.8));
    poly(g, [130, -60, 230, -60, 330, 160, 30, 160]);
    done(g, "#c2304e", 2.6);
  } else if (w === "corridor") {
    wall(g, "#3f5f86", "#6d93b8", "#c98d52", "#35506f", 60);
    boards(g, "#a86e3a");
    for (const x of [70, 290]) {
      box(g, x - 36, -210, 72, 150, [30, 30, 0, 0]);
      done(g, C.wood, 3);
      box(g, x - 24, -196, 48, 56, [22, 22, 2, 2]);
      done(g, C.woodL, 2.2);
      box(g, x - 24, -130, 48, 58, 2);
      done(g, C.woodL, 2.2);
      oval(g, x + 26, -126, 4);
      done(g, C.gold, 2);
    }
    for (const x of [180, 420, -60]) {
      box(g, x - 9, -230, 18, 10, 2);
      done(g, C.gold, 2.4);
      candle(g, x, -230, 18);
    }
  } else if (w === "gallery") {
    wall(g, "#9c3d4c", "#c0606a", "#c98d52", "#7c2c3b", 34);
    boards(g, "#a86e3a");
    for (const [x, y, a, b, c] of [
      [-60, -210, 70, 90, "#6c7fae"],
      [40, -230, 74, 96, "#50406e"],
      [142, -300, 60, 76, "#6a8a62"],
      [232, -240, 82, 60, "#7a6a4c"],
      [330, -220, 70, 92, "#5a4a72"],
      [430, -250, 74, 60, "#6c7fae"],
      [132, -176, 60, 60, "#7a4a5a"],
      [226, -148, 56, 56, "#46607e"],
    ] as const) {
      frame(g, x, y, a, b, c);
      oval(g, x, y - 4, 13, 15);
      done(g, "#f3d9c4", 2);
      curve(g, "M-22 0C-20 -16 20 -16 22 0Z", x, y + b / 2 - 1, "#c9bfe0", 2);
      curve(g, "M-10 0L-12 -10L-4 -5L0 -12L4 -5L12 -10L10 0Z", x, y - 18, C.gold, 1.8);
    }
  } else if (w === "laundry") {
    wall(g, "#5fa7b8", "#9fd3d8", "#b9b3c9", "#4a8a9c", 0);
    tiles(g, "#a19bb5");
    windowAt(g, 300, -250, 60, 90);
    line(g, [L, -300, 100, -270, 360, -300, R, -270], C.ink, 2.6);
    for (const [x, y, c] of [
      [-60, -286, "#ffcf3a"],
      [30, -280, C.white],
      [110, -270, "#f59ac0"],
      [200, -280, C.white],
      [420, -290, "#7fc4f0"],
    ] as const) {
      curve(g, "M-24 0H24V54Q12 48 0 54Q-12 60 -24 54Z", x, y, c, 2.6);
      for (const s of [-16, 16]) (box(g, x + s - 2, y - 5, 4, 12, 1), done(g, C.woodL, 1.8));
    }
    curve(g, "M-52 0L-60 -50H60L52 0Z", 60, -40, C.wood, 3);
    for (let i = 0; i < 9; i++) (oval(g, 12 + i * 12, -92 - spot(i, 3) * 12, 9 + spot(i, 1) * 5), done(g, "#fff", 1.8));
  } else if (w === "kitchen") {
    wall(g, "#c9783c", "#eab06a", "#a9685a", "#a55c2a", 0);
    tiles(g, "#955648");
    box(g, 6, -238, 128, 178, 6);
    done(g, "#8d5a4c", 3);
    for (let i = 0; i < 15; i++)
      line(
        g,
        [6 + (i % 5) * 26, -230 + Math.floor(i / 5) * 60, 28 + (i % 5) * 26, -230 + Math.floor(i / 5) * 60],
        "#6b3f36",
        2,
      );
    curve(g, "M-44 0V-70Q0 -104 44 -70V0Z", 70, -60, "#2e1d2e", 3);
    glow(g, 70, -80, 90, "rgba(255,160,50,.55)");
    curve(g, "M-26 0C-32 -20 -14 -24 -12 -44C0 -34 4 -30 6 -52C22 -34 32 -18 24 0Z", 70, -62, "#ff8a2a", 2.4);
    curve(g, "M-12 0C-16 -12 -4 -16 0 -30C10 -18 16 -10 10 0Z", 70, -62, "#ffd23a", 0);
    line(g, [160, -272, 380, -272], C.ink, 5);
    for (const [x, r] of [
      [186, 17],
      [230, 22],
      [282, 15],
      [326, 20],
    ] as const) {
      line(g, [x, -272, x, -244], C.ink, 3);
      oval(g, x, -244 + r, r);
      done(g, "#d98a4a", 3);
      oval(g, x - r * 0.3, -244 + r * 0.7, r * 0.25);
      done(g, "#ffd9a8", 0);
    }
    box(g, 190, -106, 260, 14, 3);
    done(g, C.woodL, 3);
    for (const x of [206, 420]) (box(g, x, -92, 12, 40, 1), done(g, C.wood, 2.6));
    for (const [x, c] of [
      [222, "#e2483d"],
      [244, "#e2483d"],
      [318, "#e8d8b8"],
      [334, "#e8d8b8"],
    ] as const)
      (oval(g, x, -115, 10), done(g, c, 2.4));
  } else if (w === "garden") {
    const q = g.createLinearGradient(0, -420, 0, -60);
    q.addColorStop(0, "#6cc0f0");
    q.addColorStop(1, "#d8f3ff");
    flat(g, L, TOP, R - L, -TOP, q);
    for (const [x, y] of [
      [40, -320],
      [300, -350],
      [500, -300],
    ])
      for (let i = 0; i < 3; i++) (oval(g, x + i * 20, y - (i % 2) * 8, 18), done(g, "#fff", 0));
    /* the palace, far away */
    for (const [x, h] of [
      [226, 90],
      [262, 130],
      [298, 100],
    ] as const) {
      box(g, x - 16, -100 - h, 32, h, 0);
      done(g, "#e9dcf4", 2.2);
      poly(g, [x - 20, -100 - h, x + 20, -100 - h, x, -134 - h]);
      done(g, C.purple, 2.2);
      box(g, x - 4, -84 - h, 8, 13, 4);
      done(g, "#6a5a92", 1.6);
    }
    flat(g, L, -104, R - L, 300, "#7cc460");
    for (let i = 0; i < 10; i++) bush(g, -150 + i * 66, -84, 34, "#4f9e4a", i % 2 ? "#e2483d" : "#ff9fc0");
    flat(g, L, -84, R - L, 400, "#8fd070");
    poly(g, [150, -84, 210, -84, 330, 160, 30, 160]);
    done(g, "#ecd8a6", 2.4);
    /* the pear tree */
    curve(g, "M-14 0C-6 -60 -10 -100 -18 -150H18C8 -100 10 -60 16 0Z", 24, -74, "#8a5a3c", 3);
    for (const [x, y, r] of [
      [-20, -250, 44],
      [40, -270, 50],
      [74, -236, 36],
      [20, -220, 40],
    ] as const)
      (oval(g, x, y, r), done(g, "#5aa850", 2.8));
    for (const [x, y] of [
      [-10, -230],
      [40, -240],
      [70, -226],
      [20, -276],
    ])
      curve(g, "M0 -9C5 -4 8 2 6 7C2 12 -4 12 -6 7C-8 2 -4 -4 0 -9Z", x, y, "#dfe05a", 2);
  } else if (w === "stables") {
    wall(g, "#7a4d2c", "#a87343", "#e0bd72", "#6b4024", 0);
    for (let i = -5; i < 11; i++) line(g, [i * 70, TOP, i * 70, -60], "#6b4024", 3);
    windowAt(g, 60, -260, 70, 70, "#d9f2ff");
    for (const x of [230, 360]) (box(g, x - 7, -330, 14, 270, 1), done(g, C.woodD, 3));
    for (const y of [-160, -112]) (box(g, 160, y, 420, 13, 1), done(g, C.woodL, 2.8));
    for (let i = 0; i < 60; i++) {
      const x = -60 + spot(i, 1) * 480,
        y = -52 + spot(i, 2) * 110;
      line(g, [x, y, x + 14 * (spot(i, 3) - 0.5), y - 8], "#b88f3e", 2.2);
    }
    curve(g, "M-60 0C-54 -48 -20 -70 0 -70C26 -70 56 -46 62 0Z", 20, -50, "#edc85c", 3);
    for (let i = 0; i < 14; i++)
      line(g, [-26 + i * 7, -58 - spot(i, 4) * 40, -20 + i * 7, -66 - spot(i, 4) * 40], "#b88f3e", 2);
  } else if (w === "salon") {
    wall(g, "#3f8a7c", "#79bfa8", "#b06a4a", "#2f6d62", 44);
    boards(g, "#8f5238");
    windowAt(g, 180, -240, 90, 150);
    curtain(g, 98, "#e8b04a", "#cf9330", -1);
    curtain(g, 262, "#e8b04a", "#cf9330", 1);
    for (const x of [-30, 390]) frame(g, x, -230, 66, 84, "#6a8a62");
  } else if (w === "council") {
    wall(g, "#394a6e", "#5f77a6", "#9c6a44", "#2c3a58", 70);
    boards(g, "#7f5233");
    frame(g, 180, -250, 170, 104, "#e8d9a8");
    curve(
      g,
      "M-60 20C-40 -30 -20 -10 0 -34C24 -20 40 -40 62 -10C50 10 60 30 20 34C-10 26 -30 40 -60 20Z",
      180,
      -250,
      "#9cc47a",
      2.2,
    );
    line(g, [150, -264, 172, -240, 200, -256, 226, -238], "#4a8fd0", 4);
    curve(g, "M-6 0L0 -12L6 0Z", 200, -262, "#e2483d", 1.8);
    for (const x of [20, 340]) {
      box(g, x - 10, -210, 20, 10, 2);
      done(g, C.gold, 2.4);
      candle(g, x, -210, 22);
    }
  } else if (w === "hall") {
    wall(g, "#3a2360", "#6b3f94", "#d6b27a", "#2d1a4e", 30);
    boards(g, "#b98f56");
    for (let i = 0; i < 7; i++) {
      const x = -210 + i * 130;
      curve(g, "M0 0Q65 54 130 0", x, -330, null, 7, C.ink);
      curve(g, "M0 0Q65 54 130 0", x, -330, null, 3.6, C.gold);
      for (let k = 1; k < 5; k++) {
        const u = k / 5;
        poly(g, [
          x + u * 130 - 9,
          -330 + 108 * u * (1 - u),
          x + u * 130 + 9,
          -330 + 108 * u * (1 - u),
          x + u * 130,
          -306 + 108 * u * (1 - u),
        ]);
        done(g, ["#e2483d", "#3f86e0", "#4fae57", "#ffcf3a"][k - 1], 2);
      }
    }
    for (const x of [30, 180, 330]) {
      line(g, [x, TOP, x, -250], C.ink, 3);
      curve(g, "M-34 -6Q0 22 34 -6", x, -246, null, 5, C.gold);
      for (const s of [-34, 0, 34]) candle(g, x + s, -248 + (s ? 0 : 8), 12);
    }
  } else if (w === "dungeon") {
    wall(g, "#2f2c44", "#4e4a68", "#5d5874", "#2f2c44", 0);
    for (let r = 0; r < 9; r++)
      for (let i = -6; i < 9; i++)
        (box(g, i * 74 + (r % 2) * 37, -96 - r * 40, 70, 36, 5), done(g, spot(i, r) > 0.5 ? "#565272" : "#4a4664", 2));
    box(g, 230, -290, 70, 60, 4);
    done(g, "#a8c8f0", 3);
    for (let i = 1; i < 4; i++) line(g, [230 + i * 17, -290, 230 + i * 17, -230], C.ink, 5);
    box(g, 20, -100, 130, 16, 3);
    done(g, C.wood, 3);
    /* Otto */
    curve(g, "M-22 0C-26 -22 6 -26 18 -8L26 -2Q20 2 10 0Z", 270, -40, "#8d88a8", 2.6);
    curve(g, "M-20 -2C-40 2 -44 -14 -54 -8", 270, -40, null, 3);
    oval(g, 282, -52, 6);
    done(g, "#c9a8b8", 2.2);
    oval(g, 286, -46, 1.8);
    done(g, C.ink, 0);
  } else {
    /* the northern border */
    const q = g.createLinearGradient(0, -420, 0, -60);
    q.addColorStop(0, "#8fa9c9");
    q.addColorStop(1, "#dfe9f2");
    flat(g, L, TOP, R - L, -TOP, q);
    poly(g, [L, -90, -60, -250, 60, -140, 170, -300, 300, -150, 420, -240, R, -100, R, 0, L, 0]);
    done(g, "#a3b6cc", 2.6);
    poly(g, [170, -300, 140, -258, 164, -266, 180, -252, 204, -262]);
    done(g, "#fff", 2.2);
    flat(g, L, -96, R - L, 400, "#a7c08a");
    line(g, [L, -96, R, -96], C.ink, 2.6);
    for (let i = 0; i < 9; i++) goat(g, 6 + ((i * 97) % 350), -76 + (i % 4) * 30, 0.7 + (i % 4) * 0.16, i % 2 ? 1 : -1);
    box(g, 296, -210, 10, 130, 1);
    done(g, C.wood, 2.6);
    box(g, 258, -206, 88, 30, 3);
    done(g, C.woodL, 2.8);
    words(g, t("NORTH"), 302, -185, 17, C.ink, 0);
  }
};
export const goat = (g: G, x: number, y: number, k: number, s: number) => {
  g.save();
  g.translate(x, y);
  g.scale(k * s, k);
  for (const q of [-14, -6, 8, 15]) line(g, [q, -10, q, 2], C.ink, 4);
  curve(g, "M-20 -10C-26 -34 18 -36 20 -20C24 -8 10 -4 -20 -10Z", 0, 0, "#fff", 2.8);
  curve(g, "M14 -26C12 -44 34 -44 36 -30L30 -22C24 -18 16 -18 14 -26Z", 0, 0, "#fff", 2.8);
  curve(g, "M20 -40C16 -50 10 -52 6 -52M27 -41C26 -52 20 -56 16 -57", 0, 0, null, 3);
  oval(g, 27, -33, 1.8);
  done(g, C.ink, 0);
  line(g, [31, -22, 30, -14], C.ink, 3);
  g.restore();
};

/* ---------- things to look at: about 170 wide, the middle is 0,0 ---------- */
export const wood = (g: G) => {
  box(g, -84, -84, 168, 168, 16);
  done(g, C.cream, 3.4);
};
const coat = (g: G, c: Colour, mark = false) => {
  const [a, b] = DYE[c];
  curve(
    g,
    "M-20 -62C-44 -58 -56 -44 -72 4L-52 14L-42 -8L-46 70H46L42 -8L52 14L72 4C56 -44 44 -58 20 -62L0 -48Z",
    0,
    0,
    a,
    3.2,
  );
  curve(g, "M-20 -62L0 -20L20 -62L30 -50L0 4L-30 -50Z", 0, 0, b, 2.8);
  line(g, [0, 4, 0, 70], b, 3);
  for (let i = 0; i < 3; i++) (oval(g, 8, 18 + i * 17, 4), done(g, C.gold, 2));
  if (mark) {
    /* a slipper print */
    g.save();
    g.translate(-22, 34);
    g.rotate(-0.5);
    oval(g, 0, -8, 9, 14);
    done(g, "rgba(40,20,20,.55)", 0);
    oval(g, 0, 14, 6, 6);
    done(g, "rgba(40,20,20,.55)", 0);
    g.restore();
  }
};
export const coatIcon = coat;
const seal = (g: G, x: number, y: number, r = 20) => {
  oval(g, x, y, r);
  done(g, C.gold, 3);
  oval(g, x, y, r * 0.72);
  done(g, "#ffe07a", 1.8);
  curve(g, "M-9 6L-11 -6L-4 -1L0 -9L4 -1L11 -6L9 6Z", x, y, C.goldD, 1.6);
};
const battle = (g: G, w: string) => {
  if (w === "bridge") {
    curve(g, "M-60 26V8Q0 -34 60 8V26Q0 -10 -60 26Z", 0, 0, "#c9b8a0", 2.6);
    line(g, [-64, 34, 64, 34], "#4a8fd0", 9);
    for (const x of [-34, 0, 34])
      curve(g, "M0 -12C12 -8 12 6 0 8C-12 6 -12 -8 0 -12ZM0 -12V-19", x, -14 - (x ? 0 : 6), "#e8b04a", 2.4);
  } else if (w === "hill") {
    curve(g, "M-66 40C-40 -20 -10 -34 0 -34C20 -34 44 -10 66 40Z", 0, 0, "#7cc460", 2.6);
    for (const [x, y] of [
      [0, -40],
      [-28, -8],
      [30, -2],
    ]) {
      curve(
        g,
        "M-14 0C-16 -14 6 -14 12 -8L8 -24C10 -32 18 -30 18 -24L26 -22L18 -19L16 -4C10 4 -8 6 -14 0Z",
        x - 4,
        y,
        "#fff",
        2.4,
      );
    }
  } else {
    curve(g, "M-68 20C-60 2 -20 6 0 2C30 -4 64 4 68 20C60 42 -60 42 -68 20Z", 0, 6, "#5aa8e6", 2.6);
    for (const x of [-30, 6, 36]) {
      curve(g, "M-8 0V-22H6V-8L16 -4V0Z", x, 18, "#6b4024", 2.4);
      curve(g, "M-16 6Q0 14 18 6", x, 18, null, 2, "#fff");
    }
  }
};
/** Something large on the screen. `what` has a second word for how it is this week. */
export const thing = (g: G, name: string, time: number) => {
  const [w, x] = name.split(" ");
  if (MORE.thing[w]) return MORE.thing[w](g, x, time);
  if (w === "portrait" || w === "portraits") {
    const one = (px: number, py: number, k: number, c: Colour | null) => {
      g.save();
      g.translate(px, py);
      g.scale(k, k);
      box(g, -74, -88, 148, 176, 8);
      done(g, C.gold, 3.4 / k);
      box(g, -62, -76, 124, 152, 3);
      done(g, c ? "#8fc6b4" : "#6a5a80", 3 / k);
      g.save();
      box(g, -62, -76, 124, 152, 3);
      g.clip();
      bustOf(g, "queen", 0, 6, 0.86, { mood: c ? "glad" : "cross", t: 0.4, talk: 0 });
      if (c) {
        poly(g, [-60, 44, -40, 34, 52, 84, 20, 90]);
        done(g, DYE[c][0], 3);
        curve(g, "M0 0C-16 -12 -16 10 0 0C16 -12 16 10 0 0Z", -44, 44, DYE[c][1], 2.6);
      }
      g.restore();
      g.restore();
    };
    if (w === "portrait") one(0, 0, 1, x as Colour);
    else for (let i = 0; i < 6; i++) one(-58 + (i % 3) * 58, -42 + Math.floor(i / 3) * 82, 0.4, null);
    return;
  }
  if (w === "coat") return coat(g, x as Colour, true);
  if (w === "battle") {
    box(g, -86, -68, 172, 136, 6);
    done(g, C.gold, 3.4);
    box(g, -74, -56, 148, 112, 3);
    done(g, "#d9ecf5", 2.8);
    battle(g, x);
    return;
  }
  if (w === "candle") {
    glow(g, 0, -44, 120, "rgba(255,214,110,.6)");
    curve(g, "M-46 76Q0 90 46 76L36 62H-36Z", 0, 0, C.gold, 3);
    box(g, -20, -28, 40, 94, 3);
    done(g, C.white, 3);
    curve(g, "M-20 -28V-4Q-14 6 -10 -8V-28Z", 0, 0, "#eee3cc", 2);
    line(g, [0, -28, 0, -38], C.ink, 3);
    const k = Math.sin(time * 7) * 2;
    curve(g, `M0 0C-15 -12 -4 -24 ${k} -44C6 -26 15 -12 0 0Z`, 0, -34, "#ff9d2a", 2.6);
    curve(g, `M0 0C-7 -7 -2 -13 ${k / 2} -22C4 -13 7 -7 0 0Z`, 0, -35, "#ffe07a", 0);
    return;
  }
  wood(g);
  if (w === "wax") {
    const own = x === "test";
    curve(g, "M-70 -34L30 -46C58 -40 62 20 40 40L-70 34Z", 0, 0, own ? C.purple : "#7d8498", 3.2);
    curve(
      g,
      own
        ? "M28 -50C44 -52 72 -46 70 -4C72 34 52 48 38 46C52 20 50 -24 28 -50Z"
        : "M30 -48C48 -46 62 -30 60 0C60 26 52 42 40 44C50 16 48 -24 30 -48Z",
      0,
      0,
      own ? C.white : "#a8b0c4",
      3,
    );
    if (own)
      for (const [a, b] of [
        [54, -30],
        [60, -6],
        [56, 22],
      ])
        line(g, [a, b, a + 1, b + 5], C.ink, 3);
    else for (const b of [-22, 0, 22]) (oval(g, 26, b, 4.6), done(g, C.ironL, 2));
    curve(g, "M-18 -8C-10 -26 8 -20 12 -8C22 4 10 20 -2 14C-10 26 -28 8 -18 -8Z", -6, 4, "#d3263a", 2.8);
    oval(g, -10, 0, 4);
    done(g, "#ff8a8a", 0);
  } else if (w === "book") {
    curve(
      g,
      "M0 -46C-20 -60 -56 -58 -72 -50V44C-54 36 -20 36 0 50C20 36 54 36 72 44V-50C56 -58 20 -60 0 -46Z",
      0,
      0,
      "#fff",
      3.2,
    );
    line(g, [0, -46, 0, 50], C.ink, 2.6);
    for (let i = 0; i < 5; i++) {
      line(g, [-60, -34 + i * 14, -14 - spot(i, 1) * 14, -30 + i * 14], "#8a80a8", 2.6);
      if (i !== 2) line(g, [14, -30 + i * 14, 46 + spot(i, 2) * 12, -34 + i * 14], "#8a80a8", 2.6);
    }
    box(g, 6, -10, 62, 20, 4);
    done(g, "#ffe07a", 2.4);
    words(g, t("{n} a month", { n: 400 }), 37, 4, 10.5, C.ink, 0);
    candle(g, 58, -58 + 22, 16, false);
  } else if (w === "horse") {
    curve(
      g,
      "M-60 74C-60 20 -40 -10 -18 -30C-22 -52 -8 -62 -4 -70C4 -62 10 -54 12 -46C30 -38 50 -16 62 6C66 20 52 30 42 24C30 14 20 14 10 14C14 36 24 54 26 74Z",
      0,
      0,
      "#a86a42",
      3.2,
    );
    curve(g, "M-4 -66C-34 -58 -62 -20 -66 40C-50 30 -46 4 -34 -10C-26 -24 -20 -34 -10 -46Z", 0, 0, "#4a2c22", 2.8);
    oval(g, 18, -18, 4);
    done(g, C.ink, 0);
    oval(g, 52, 10, 2.4);
    done(g, C.ink, 0);
    for (const [a, b, c, r] of [
      [-30, 40, "#e2483d", 7],
      [-8, 46, "#3f86e0", 7],
      [12, 44, "#4fae57", 12],
    ] as const) {
      box(g, a - 4, b - 14 - r / 2, 8, 14, 1);
      done(g, c, 2);
      oval(g, a, b + r / 2, r);
      done(g, C.gold, 2.4);
    }
  } else if (w === "brew") {
    curve(g, "M-46 -22C-46 44 -26 58 0 58C26 58 46 44 46 -22Z", -8, 4, "#e9f2fa", 3.2);
    curve(g, "M40 -10C70 -16 70 30 34 28", -8, 4, null, 8);
    curve(g, "M40 -10C70 -16 70 30 34 28", -8, 4, null, 3.6, "#e9f2fa");
    oval(g, -8, -18, 46, 13);
    done(g, "#5f9a2e", 3);
    for (let i = 0; i < 4; i++)
      (oval(g, -34 + i * 17, -20 + Math.sin(time * 3 + i * 2) * 3, 4 + (i % 2) * 2), done(g, "#9ccf4a", 2));
    for (let i = 0; i < 3; i++)
      curve(g, "M0 0C-8 -10 8 -16 0 -28", -30 + i * 22, -34 - ((time * 10 + i * 5) % 8), null, 3, "#7fae48");
  } else if (w === "letter") {
    box(g, -62, -40, 124, 82, 4);
    done(g, "#fff", 3.2);
    line(g, [-62, -38, 0, 10, 62, -38], C.ink, 2.8);
    curve(g, "M-18 -4C-12 -22 8 -18 14 -6C24 6 10 22 0 16C-10 26 -28 12 -18 -4Z", 2, 8, "#d3263a", 2.8);
  } else if (w === "notes") {
    box(g, -50, -62, 100, 124, 4);
    done(g, "#fff", 3.2);
    for (let i = 0; i < 7; i++)
      line(g, [-38, -44 + i * 15, 34 - spot(i, 4) * 26, -44 + i * 15], i === 3 ? "#d3263a" : "#8a80a8", 3);
    line(g, [40, 62, 66, -10], C.ink, 9);
    line(g, [40, 62, 66, -10], C.gold, 5);
  } else if (w === "seal") {
    g.setLineDash([7, 7]);
    oval(g, 0, 0, 44);
    g.strokeStyle = "#a08a5a";
    g.lineWidth = 4;
    g.stroke();
    g.setLineDash([]);
    words(g, "?", 0, 20, 60, "#a08a5a", 0);
  } else if (w === "nest") {
    curve(g, "M-66 0C-60 50 60 50 66 0C40 18 -40 18 -66 0Z", 0, 14, "#9c6b3c", 3.2);
    for (let i = 0; i < 15; i++)
      line(g, [-56 + i * 8, 26 + spot(i, 1) * 14, -44 + i * 8, 22 + spot(i, 2) * 20], "#6b4424", 2.4);
    if (x) seal(g, 6, 2, 22);
    for (const [a, b] of [
      [-34, 14],
      [-20, 20],
    ])
      (oval(g, a, b, 7), done(g, "#7fc4f0", 2.4));
    curve(g, "M-8 0V-14Q0 -20 8 -14V0Z", 38, 18, C.ironL, 2.4);
    curve(g, "M-14 0C-18 -20 10 -28 20 -14L34 -10L20 -5C16 10 -6 14 -14 0L-34 8Z", -34, -38, "#2a2238", 3);
    oval(g, -36, -36, 8, 6);
    done(g, "#fff", 0);
    oval(g, -20, -48, 2.4);
    done(g, "#fff", 0);
  } else if (w === "gloves") {
    for (const s of [-1, 1]) {
      g.save();
      g.translate(s * 34, 4);
      g.scale(s, 1);
      curve(
        g,
        "M-22 56V6C-24 -30 -20 -44 -14 -44C-8 -44 -8 -30 -8 -18C-8 -50 -4 -58 2 -58C8 -58 8 -46 8 -18C10 -40 14 -46 19 -44C25 -42 22 -20 22 0C28 -8 36 -4 32 6C28 18 22 24 20 32V56Z",
        0,
        0,
        "#fff",
        3,
      );
      for (const [a, b] of [
        [-14, -38],
        [2, -50],
        [19, -36],
      ]) {
        oval(g, a, b, 6, 7);
        done(g, x ? C.gold : "#8e2f4b", 0);
        if (x) (oval(g, a + 8, b - 10 + spot(a, b) * 5, 2), done(g, C.goldD, 0));
      }
      g.restore();
    }
  } else if (w === "table") {
    const a = x ? 0 : Math.sin(time * 5) * 0.05;
    g.save();
    g.translate(-50, 52);
    g.rotate(a);
    box(g, -10, -80, 122, 14, 3);
    done(g, C.woodL, 3.2);
    for (const q of [0, 90]) (box(g, q, -66, 12, 66 - (q ? 8 : 0), 1), done(g, C.wood, 2.8));
    curve(g, "M-16 0L16 -4L12 -18L-10 -16Z", 42, -80, "#fff", 2.4);
    line(g, [70, -80, 82, -110], C.ink, 3);
    g.restore();
    if (x) {
      box(g, 32, 44, 26, 8, 3);
      done(g, C.gold, 2.6);
      curve(g, "M38 40L34 32M46 38V28M54 40L60 32", 0, 0, null, 2.6, C.goldD);
    } else {
      curve(g, "M-18 0Q0 -9 18 0Z", 46, 53, "#3d4263", 2.6);
    }
  } else if (w === "jacket") {
    curve(
      g,
      "M-18 -58C-40 -54 -50 -42 -62 4L-44 12L-38 -8V56H38V-8L44 12L62 4C50 -42 40 -54 18 -58L0 -46Z",
      0,
      0,
      "#3a4a7a",
      3.2,
    );
    line(g, [0, -46, 0, 56], C.ink, 2.6);
    for (let i = 0; i < 4; i++) for (const s of [-9, 9]) (oval(g, s, -26 + i * 20, 3), done(g, C.gold, 1.6));
    if (x === "kitchen")
      for (let i = 0; i < 26; i++)
        (oval(g, (i % 2 ? -1 : 1) * (16 + spot(i, 1) * 24), -52 + spot(i, 2) * 24, 2 + spot(i, 3) * 4),
          done(g, "#fff", 0));
    else if (x === "roses")
      for (let i = 0; i < 9; i++)
        curve(g, "M-4 4L0 -8L4 4Z", (i % 2 ? -1 : 1) * (44 + spot(i, 1) * 12), -30 + spot(i, 2) * 34, "#4fae57", 2);
    else {
      for (const [a, b] of [
        [-20, -34],
        [18, 8],
        [-14, 30],
      ])
        curve(g, "M-8 0C-8 -8 8 -8 8 0V10Q6 16 3 9Q0 20 -3 10Q-8 14 -8 0Z", a, b, "#fff3d0", 2);
      curve(g, "M0 0L24 -4M0 0L20 14M0 0L6 24M10 -2Q12 6 3 11M18 -3Q20 8 5 19", 14, -46, null, 1.8, "#dfe3f0");
    }
  } else if (w === "onions") {
    for (let r = 0; r < 4; r++)
      for (let i = 0; i < 5 - r; i++) {
        const x = (i - (4 - r) / 2) * 31,
          y = 52 - r * 27;
        curve(
          g,
          "M0 -19C2 -12 16 -8 16 4C16 16 -16 16 -16 4C-16 -8 -2 -12 0 -19Z",
          x,
          y,
          (i + r) % 2 ? "#e8b45a" : "#c98ab8",
          2.6,
        );
        curve(g, "M-6 -6Q-10 4 -6 11M6 -6Q10 4 6 11", x, y, null, 1.6, "rgba(35,18,59,.45)");
      }
  } else if (w === "boots") {
    for (const s of [-1, 1]) {
      g.save();
      g.translate(s * 34 - 6, 0);
      curve(g, "M-16 -50H16V10C34 14 38 26 36 40H-16Z", 0, 0, "#6b4024", 3.2);
      curve(g, "M12 40C16 28 26 24 34 30V40Z", 0, 0, "#2e1d2e", 2.4);
      oval(g, 24, 32, 5, 4);
      done(g, "#ffdcc0", 2);
      for (let i = 0; i < 3; i++) line(g, [-8, -34 + i * 14, 8, -30 + i * 14], C.gold, 2.4);
      g.restore();
    }
  }
};
export const seat = (g: G, x: number, y: number) => {
  /* the chair next to the throne */
  curve(g, "M-58 0V-150C-58 -196 58 -196 58 -150V0Z", x, y, C.wood, 3.2);
  curve(g, "M-46 0V-146C-44 -180 44 -180 46 -146V0Z", x, y, "#3f86e0", 2.6);
};
/** A long table at the lower edge, with what is on it. */
export const board = (g: G, w: Place, time: number) => {
  if (MORE.board[w]) return MORE.board[w]!(g, time);
  if (w === "salon") {
    box(g, -60, -34, 480, 70, 6);
    done(g, C.white, 3);
    curve(g, "M-14 -14C-18 8 18 8 14 -14Z", 52, -36, "#fff", 2.6);
    curve(
      g,
      "M-26 0C-28 -34 28 -34 26 0ZM26 -8C44 -8 38 -30 48 -30M-26 -6C-44 -4 -44 -26 -26 -24M-6 -28Q0 -38 6 -28",
      306,
      -34,
      "#cfe2f5",
      2.8,
    );
    for (let i = 0; i < 2; i++)
      curve(
        g,
        "M0 0C-6 -8 6 -12 0 -22",
        48 + i * 10,
        -54 - ((time * 12 + i * 6) % 9),
        null,
        2.6,
        "rgba(255,255,255,.8)",
      );
  } else if (w === "council" || w === "hall") {
    box(g, -60, -30, 480, 70, 6);
    done(g, w === "hall" ? C.white : C.woodL, 3);
    if (w === "council") {
      curve(g, "M-30 0L-24 -14H26L32 0Z", 70, -30, "#fff", 2.6);
      curve(g, "M-34 0L-30 -12H24L30 0Z", 292, -30, "#fff", 2.6);
      line(g, [306, -40, 322, -72], C.ink, 3);
    } else
      for (const [x, c] of [
        [40, "#e2483d"],
        [120, "#ffcf3a"],
        [240, "#ffcf3a"],
        [322, "#e2483d"],
      ] as const) {
        curve(g, "M-10 -34H10C10 -16 4 -14 2 -12V-4H9V0H-9V-4H-2V-12C-4 -14 -10 -16 -10 -34Z", x, -30, "#dff0ff", 2.4);
        curve(g, "M-8 -26H8C7 -16 3 -15 0 -14C-3 -15 -7 -16 -8 -26Z", x, -30, c, 0);
      }
  }
};
