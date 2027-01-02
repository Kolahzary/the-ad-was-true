// The rooms across the river, and the things that are held up there. As in places.ts: the floor line is y = 0, the middle x = 180.
import { t } from "../../../shared/texts.ts";
import { C, box, curve, done, line, oval, poly, rod, spot, words } from "./brush.ts";
import type { G } from "./brush.ts";
import { L, MORE, R, TOP, boards, bush, candle, flat, glow, tiles, wall, windowAt, wood } from "./places.ts";

/* ---------- outside ---------- */
const sky = (g: G, a: string, b: string) => {
  const q = g.createLinearGradient(0, -420, 0, -110);
  q.addColorStop(0, a);
  q.addColorStop(1, b);
  flat(g, L, TOP, R - L, -TOP, q);
};
const reed = (g: G, x: number, y: number, h: number, i: number) => {
  const a = (spot(i, 5) - 0.5) * 14;
  curve(g, `M0 0Q${a * 0.2} ${-h * 0.5} ${a} ${-h}`, x, y, null, 5.4, C.ink);
  curve(g, `M0 0Q${a * 0.2} ${-h * 0.5} ${a} ${-h}`, x, y, null, 2.6, "#7fa04a");
  if (i % 2) {
    box(g, x + a - 4.5, y - h - 8, 9, 24, 5);
    done(g, "#8a5428", 2.4);
  }
};
const duck = (g: G, x: number, y: number, s: number) => {
  g.save();
  g.translate(x, y);
  g.scale(s, Math.abs(s));
  curve(g, "M-18 0C-24 -14 -10 -12 0 -10C4 -26 22 -26 20 -12C20 -2 8 6 -18 0Z", 0, 0, "#fff7e0", 2.6);
  curve(g, "M19 -16L30 -13L19 -10Z", 0, 0, "#ff9d2a", 2.2);
  oval(g, 13, -16, 1.8);
  done(g, C.ink, 0);
  g.restore();
};
const water = (g: G, y: number, h: number) => {
  flat(g, L, y, R - L, h, "#5fb0dc");
  line(g, [L, y, R, y], C.ink, 2.6);
  for (let i = 0; i < 34; i++) {
    const x = L + spot(i, 1) * (R - L),
      q = y + 10 + spot(i, 2) * (h - 14);
    line(g, [x, q, x + 16 + spot(i, 3) * 22, q], "#a8dcf5", 2.6);
  }
};
const castle = (g: G, x: number, y: number, k: number) => {
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  for (const [a, w, h, c] of [
    [-46, 34, 62, "#4a9a8a"],
    [40, 34, 78, "#4a9a8a"],
    [0, 60, 50, "#2f7fb8"],
  ] as const) {
    box(g, a - w / 2, -h, w, h, 0);
    done(g, "#f3e4c4", 2.4);
    poly(g, [a - w / 2 - 5, -h, a + w / 2 + 5, -h, a, -h - w * 0.8]);
    done(g, c, 2.4);
    box(g, a - 4, -h + 14, 8, 13, 4);
    done(g, "#5a6a92", 1.6);
  }
  g.restore();
};
MORE.place.pier = (g) => {
  sky(g, "#7cc4ec", "#e4f5fb");
  for (const [x, y] of [
    [60, -340],
    [330, -370],
  ])
    for (let i = 0; i < 4; i++) (oval(g, x + i * 19, y - (i % 2) * 9, 18), done(g, "#fff", 0));
  curve(g, `M${L} 0C-200 -40 -60 -26 60 -34C180 -46 300 -20 ${R} -36V60H${L}Z`, 0, -140, "#9cc47a", 2.6);
  castle(g, 262, -166, 0.9);
  for (let i = 0; i < 9; i++) bush(g, -120 + i * 62, -150 + (i % 2) * 5, 13, "#6fa858");
  water(g, -140, 300);
  duck(g, 96, -112, 0.8);
  duck(g, 128, -106, 0.7);
  /* the landing stage */
  for (const x of [28, 118, 242, 332]) {
    box(g, x - 7, -100, 14, 150, 2);
    done(g, C.woodD, 2.8);
  }
  poly(g, [-80, -52, 440, -52, 560, 160, -200, 160]);
  done(g, C.woodL, 3);
  for (let i = 0; i < 5; i++) line(g, [-300, -34 + i * 24, 660, -34 + i * 24], C.wood, 2.6);
  /* the barrel */
  curve(g, "M-26 0C-34 -20 -34 -44 -26 -62H26C34 -44 34 -20 26 0Z", 322, -30, C.wood, 3);
  curve(g, "M-31 -18Q0 -10 31 -18M-31 -44Q0 -36 31 -44", 322, -30, null, 4.4, C.iron);
  oval(g, 322, -92, 26, 8);
  done(g, C.woodL, 2.8);
};
MORE.place.reeds = (g) => {
  sky(g, "#f7b98a", "#ffe9c4");
  oval(g, 270, -210, 30);
  done(g, "#ffd97a", 0);
  curve(g, `M${L} 0C-120 -30 60 -14 180 -22C300 -34 460 -10 ${R} -24V60H${L}Z`, 0, -140, "#86a866", 2.6);
  water(g, -138, 120);
  duck(g, 210, -104, -0.8);
  for (let i = 0; i < 26; i++)
    reed(g, i % 2 ? -110 + spot(i, 1) * 180 : 268 + spot(i, 2) * 220, -44, 80 + spot(i, 3) * 90, i);
  /* the old rowing boat */
  curve(g, "M-62 -20Q0 -8 62 -26C56 4 -44 10 -62 -20Z", 128, -66, C.wood, 3);
  line(g, [70, -82, 128, -75, 186, -88], C.woodL, 4);
  flat(g, L, -46, R - L, 300, "#93b765");
  line(g, [L, -46, R, -46], C.ink, 2.6);
  for (let i = 0; i < 26; i++) {
    const x = -140 + spot(i, 4) * 640,
      y = -34 + spot(i, 6) * 90;
    line(g, [x - 4, y - 8, x, y, x + 5, y - 9], "#6f9348", 2.4);
  }
};
/* ---------- inside ---------- */
MORE.place.little = (g) => {
  wall(g, "#2b6a8f", "#5aa3bd", "#e6d3a4", "#1f4f6e", 44);
  tiles(g, "#cdb47c");
  windowAt(g, 22, -230, 62, 116, "#d3f0ff");
  windowAt(g, 338, -230, 62, 116, "#d3f0ff");
  windowAt(g, -110, -230, 62, 116, "#d3f0ff");
  windowAt(g, 470, -230, 62, 116, "#d3f0ff");
  /* bunting, somebody was allowed to paint it himself */
  curve(g, "M-60 -330Q60 -286 180 -326Q300 -286 420 -330", 0, 0, null, 3);
  for (let i = 0; i < 10; i++) {
    const x = -34 + i * 47,
      y = -312 + Math.abs(Math.sin(((x + 60) / 240) * Math.PI)) * 14;
    curve(g, "M-10 -2H10L0 20Z", x, y, ["#ffcf3a", "#e2483d", "#4fae57", "#fff"][i % 4], 2.2);
  }
  /* a throne for somebody much bigger, and a footstool */
  curve(g, "M-64 0V-186C-64 -222 -34 -216 0 -246C34 -216 64 -222 64 -186V0Z", 180, -42, "#4a9a8a", 3.4);
  curve(g, "M-48 0V-176C-46 -200 -20 -198 0 -216C20 -198 46 -200 48 -176V0Z", 180, -42, "#ffcf3a", 2.8);
  curve(g, "M-12 0C-16 -14 -8 -20 -8 -26C-14 -36 14 -36 8 -26C8 -20 16 -14 12 0Z", 180, -204, "#4fae57", 2.4);
  poly(g, [138, -60, 222, -60, 300, 160, 60, 160]);
  done(g, "#4a9a8a", 2.6);
  curve(g, "M-26 0L-22 -16H22L26 0Z", 300, -34, C.wood, 2.8);
  curve(g, "M-26 -14Q0 -30 26 -14Z", 300, -34, "#e2483d", 2.8);
};
MORE.place.nursery = (g) => {
  wall(g, "#6fb4c4", "#bfe3d8", "#d99a5c", "#4f94a6", 0);
  boards(g, "#b87a40");
  for (let i = 0; i < 40; i++) {
    const x = -140 + (i % 10) * 66 + (Math.floor(i / 10) % 2) * 33,
      y = -110 - Math.floor(i / 10) * 78;
    curve(g, "M-7 4L-8 -5L-3 -1L0 -7L3 -1L8 -5L7 4Z", x, y, "#a5d6cf", 0);
  }
  windowAt(g, 196, -238, 72, 104, "#ffe7b8");
  /* the bed */
  box(g, 252, -190, 170, 140, [26, 26, 2, 2]);
  done(g, C.wood, 3);
  box(g, 266, -108, 170, 60, 6);
  done(g, "#fff", 2.8);
  curve(g, "M0 0C10 -28 60 -34 170 -26V44H0Z", 272, -92, "#e2483d", 3);
  for (let i = 0; i < 6; i++) (oval(g, 296 + (i % 3) * 34, -92 + Math.floor(i / 3) * 22, 5), done(g, "#ffcf3a", 1.8));
  curve(g, "M-9 6L-11 -9L-4 -3L0 -12L4 -3L11 -9L9 6Z", 330, -166, C.gold, 2.4);
  /* a horse on wheels, and a tower of bricks */
  curve(g, "M-30 0V-24C-34 -36 -24 -42 -14 -38H8L16 -58L32 -50L26 -40L22 -22V0H14V-18H-20V0Z", 26, -62, "#fff3d6", 2.8);
  line(g, [-8, -56, 62, -56], C.ink, 6);
  for (const x of [0, 52]) (oval(g, x, -52, 8), done(g, "#e2483d", 2.6));
  for (const [x, y, c] of [
    [104, -78, "#ffcf3a"],
    [128, -78, "#4fae57"],
    [116, -102, "#e2483d"],
  ] as const)
    (box(g, x - 12, y - 6, 24, 24, 2), done(g, c, 2.6));
};
MORE.place.coach = (g) => {
  wall(g, "#8a6a4c", "#b9946a", "#a89478", "#6a4c34", 0);
  tiles(g, "#978266");
  for (let i = -5; i < 11; i++) line(g, [i * 74 + 20, TOP, i * 74 + 20, -60], "#7a5c40", 3);
  /* harness on the wall */
  for (const x of [40, 330]) {
    line(g, [x, -276, x, -262], C.ink, 5);
    curve(g, "M-18 0C-30 30 -18 58 0 58C18 58 30 30 18 0", x, -264, null, 8, C.ink);
    curve(g, "M-18 0C-30 30 -18 58 0 58C18 58 30 30 18 0", x, -264, null, 4, "#a8552e");
  }
  /* the coach */
  box(g, 78, -232, 214, 26, 6);
  done(g, C.gold, 3);
  curve(g, "M-100 0C-104 -80 -84 -96 -80 -96H80C84 -96 104 -80 100 0C80 26 -80 26 -100 0Z", 184, -112, "#2f7fb8", 3.2);
  for (const x of [112, 220]) (box(g, x, -194, 40, 48, 8), done(g, "#d3f0ff", 2.8));
  box(g, 160, -198, 52, 98, 5);
  done(g, "#3f94cc", 2.8);
  curve(g, "M-12 7L-14 -9L-5 -2L0 -13L5 -2L14 -9L12 7Z", 186, -148, C.gold, 2.4);
  for (const [x, r] of [
    [104, 36],
    [270, 42],
  ] as const) {
    oval(g, x, -62 - r * 0.24, r);
    g.lineWidth = 11;
    g.strokeStyle = C.ink;
    g.stroke();
    g.lineWidth = 5.4;
    g.strokeStyle = C.woodL;
    g.stroke();
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI + 0.3;
      line(
        g,
        [x - Math.cos(a) * r, -62 - r * 0.24 - Math.sin(a) * r, x + Math.cos(a) * r, -62 - r * 0.24 + Math.sin(a) * r],
        C.woodD,
        4,
      );
    }
    oval(g, x, -62 - r * 0.24, 7);
    done(g, C.gold, 2.6);
  }
};
MORE.place.lamps = (g) => {
  wall(g, "#2f3358", "#565c8c", "#6a5a7a", "#23264a", 0);
  boards(g, "#584a68");
  windowAt(g, 180, -262, 58, 90, "#232a5c");
  for (const [x, y] of [
    [166, -280],
    [194, -252],
    [170, -236],
  ])
    (oval(g, x, y, 2), done(g, "#fff", 0));
  for (const y of [-128, -196]) {
    for (const [a, b] of [
      [-70, 132],
      [228, 440],
    ]) {
      box(g, a, y, b - a, 10, 2);
      done(g, C.wood, 2.8);
      for (let x = a + 24, i = 0; x < b - 10; x += 42, i++) {
        const on = (i + (y < -150 ? 1 : 0)) % 3 !== 1;
        if (on) glow(g, x, y - 22, 34, "rgba(255,210,110,.55)");
        box(g, x - 10, y - 34, 20, 28, 4);
        done(g, on ? "#ffe9a0" : "#8a90b8", 2.6);
        poly(g, [x - 14, y - 34, x + 14, y - 34, x, y - 46]);
        done(g, C.iron, 2.4);
        box(g, x - 12, y - 7, 24, 7, 2);
        done(g, C.iron, 2.4);
        if (on) curve(g, "M0 0C-4 -5 -1 -8 0 -13C2 -8 4 -5 0 0Z", x, y - 10, "#ff9d2a", 1.4);
      }
    }
  }
  /* the ladder and the oil */
  for (const x of [292, 330]) rod(g, [x, -44, x + 16, -330], C.woodL, 5);
  for (let i = 0; i < 8; i++) line(g, [294 + i * 2, -70 - i * 34, 332 + i * 2, -70 - i * 34], C.ink, 5);
  box(g, 30, -100, 44, 48, 6);
  done(g, C.iron, 3);
  words(g, t("OIL"), 52, -69, 15, "#fff", 0);
};
MORE.place.bakery = (g) => {
  wall(g, "#e8a0a8", "#f8d3c0", "#c98a6a", "#c46e7c", 0);
  tiles(g, "#b87656");
  /* the oven */
  curve(g, "M-84 0V-110C-84 -168 84 -168 84 -110V0Z", 66, -56, "#e8dcc8", 3.2);
  for (let i = 0; i < 12; i++)
    line(
      g,
      [-4 + (i % 4) * 40, -70 - Math.floor(i / 4) * 40, 20 + (i % 4) * 40, -70 - Math.floor(i / 4) * 40],
      "#c9b894",
      2.6,
    );
  curve(g, "M-42 0V-30Q0 -74 42 -30V0Z", 66, -84, "#3a2028", 3);
  glow(g, 66, -100, 70, "rgba(255,150,50,.6)");
  for (const x of [46, 70, 90]) {
    curve(g, "M-14 0C-14 -16 14 -16 14 0Z", x, -86, "#e8a950", 2.4);
  }
  box(g, 40, -330, 44, 130, 2);
  done(g, "#e8dcc8", 3);
  /* shelves of bread */
  for (const y of [-150, -214]) {
    box(g, 186, y, 280, 10, 2);
    done(g, C.woodD, 2.8);
    for (let i = 0; i < 6; i++) {
      const x = 212 + i * 42;
      if ((i + (y < -160 ? 1 : 0)) % 2) {
        curve(g, "M-18 0C-22 -20 22 -20 18 0Z", x, y, "#d98f3e", 2.6);
        line(g, [x - 7, y - 12, x - 3, y - 4], C.woodD, 2);
        line(g, [x + 3, y - 12, x + 7, y - 4], C.woodD, 2);
      } else {
        oval(g, x, y - 10, 12, 10);
        done(g, "#f0b860", 2.6);
        oval(g, x, y - 11, 4, 3.4);
        done(g, "#f8d3c0", 1.8);
      }
    }
  }
  box(g, 170, -104, 300, 16, 3);
  done(g, C.woodL, 3);
  for (const x of [186, 440]) (box(g, x, -88, 13, 40, 1), done(g, C.wood, 2.6));
  curve(g, "M-26 0C-34 -34 34 -34 26 0Z", 318, -104, "#fff", 2.8);
  words(g, t("FLOUR"), 318, -108, 10, C.ink, 0);
};
MORE.place.study = (g) => {
  wall(g, "#5a6a4a", "#8c9c70", "#8f5a3c", "#46543a", 50);
  boards(g, "#744429");
  windowAt(g, 180, -240, 70, 116, "#dff2ff");
  /* books, books */
  for (const [a, b] of [
    [-80, 122],
    [238, 460],
  ])
    for (let r = 0; r < 4; r++) {
      const y = -92 - r * 62;
      box(g, a, y - 54, b - a, 56, 2);
      done(g, "#3e2a20", 2.6);
      for (let x = a + 5, i = 0; x < b - 14; i++) {
        const w = 8 + spot(i, r + a) * 9,
          h = 34 + spot(i, r * 3 + 1) * 15;
        box(g, x, y - h, w, h, 1);
        done(g, ["#c2503e", "#3f7fb0", "#d9a83a", "#5d9a5a", "#8a5aa0", "#e8dcc0"][Math.floor(spot(i, r + 9) * 6)], 2);
        x += w + (spot(i, r + 4) > 0.86 ? 9 : 1);
      }
      box(g, a - 4, y, b - a + 8, 8, 1);
      done(g, C.wood, 2.6);
    }
};
MORE.board.study = (g) => {
  /* the desk */
  box(g, -60, -36, 480, 76, 6);
  done(g, C.wood, 3);
  line(g, [-60, -22, 420, -22], C.woodD, 2.6);
  curve(g, "M-16 0L-13 -20H13L16 0Z", 44, -36, "#2e3f6a", 2.8);
  curve(g, "M4 -18C10 -50 28 -66 38 -70C36 -50 24 -30 10 -16Z", 44, -36, "#fff", 2.6);
  candle(g, 326, -36, 24);
};
MORE.place.school = (g) => {
  wall(g, "#8a7ab0", "#bfb0d6", "#a8764a", "#6a5a90", 54);
  boards(g, "#8a5c36");
  windowAt(g, -40, -230, 60, 110);
  windowAt(g, 400, -230, 60, 110);
  /* the blackboard */
  box(g, 60, -300, 240, 134, 5);
  done(g, C.wood, 3.2);
  box(g, 70, -290, 220, 114, 2);
  done(g, "#2f5146", 2.6);
  /* sums run from left to right in every language */
  g.direction = "ltr";
  words(g, t("7 x 8 = 56"), 140, -256, 19, "#e8f4e6", 0);
  words(g, t("7 x 9 ="), 126, -226, 19, "#e8f4e6", 0);
  g.direction = "inherit";
  curve(
    g,
    "M0 0C8 -14 22 -14 26 -2C36 -2 38 8 32 12H-2C-10 10 -8 0 0 0ZM4 12L0 20M14 12V20M28 12L32 20",
    212,
    -222,
    null,
    2.6,
    "#e8f4e6",
  );
  line(g, [84, -190, 276, -190], "#6a9a86", 2.6);
  /* a globe */
  oval(g, 332, -118, 22);
  done(g, "#6ab8e0", 2.8);
  curve(
    g,
    "M-12 -12C0 -18 6 -6 0 0C-10 2 -4 12 -10 12C-20 6 -18 -6 -12 -12ZM8 2C16 0 16 10 8 14Z",
    332,
    -118,
    "#7cc460",
    1.8,
  );
  curve(g, "M-16 0Q0 -12 16 0Z", 332, -84, C.wood, 2.6);
  box(g, 296, -84, 90, 12, 2);
  done(g, C.woodL, 2.8);
  box(g, 334, -72, 12, 20, 1);
  done(g, C.wood, 2.6);
};
MORE.board.school = (g) => {
  box(g, -60, -30, 480, 70, 6);
  done(g, C.woodL, 3);
  for (const [x, c] of [
    [46, "#c2503e"],
    [312, "#3f7fb0"],
  ] as const) {
    box(g, x - 30, -42, 60, 12, 2);
    done(g, c, 2.6);
    box(g, x - 24, -53, 52, 11, 2);
    done(g, "#e8dcc0", 2.6);
  }
};

/* ---------- things to look at: about 170 wide, the middle is 0,0 ---------- */
const frog = (g: G, x: number, y: number, k = 1) => {
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  curve(
    g,
    "M-26 14C-40 16 -40 -2 -24 -2C-24 -22 24 -22 24 -2C40 -2 40 16 26 14C14 22 -14 22 -26 14Z",
    0,
    0,
    "#6cbf4a",
    3 / k,
  );
  for (const s of [-1, 1]) {
    oval(g, s * 13, -18, 8);
    done(g, "#6cbf4a", 3 / k);
    oval(g, s * 13, -19, 4.6);
    done(g, "#fff", 1.6 / k);
    oval(g, s * 13, -18, 2.2);
    done(g, C.ink, 0);
  }
  curve(g, "M-14 0Q0 10 14 0", 0, 0, null, 2.6 / k);
  g.restore();
};
const kite = (g: G, x: number, y: number, k = 1) => {
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  curve(g, "M0 34C10 44 -10 52 2 64C12 74 -6 80 4 88", 0, 0, null, 2.8 / k);
  for (const [a, b] of [
    [-2, 48],
    [6, 70],
  ])
    curve(g, "M0 0L-10 -5V5ZM0 0L10 -5V5Z", a, b, "#ffcf3a", 2 / k);
  poly(g, [0, -40, 28, -6, 0, 34, -28, -6]);
  done(g, "#e2483d", 3 / k);
  line(g, [0, -40, 0, 34], C.ink, 2.2 / k);
  line(g, [-28, -6, 28, -6], C.ink, 2.2 / k);
  g.restore();
};
const drum = (g: G, x: number, y: number, k = 1) => {
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  curve(g, "M-32 -14V20Q0 38 32 20V-14Z", 0, 0, "#3f86e0", 3 / k);
  for (let i = 0; i < 4; i++)
    line(g, [-32 + i * 16, -8 + (i % 2) * 34, -16 + i * 16, 26 - (i % 2) * 32], C.gold, 3 / k);
  oval(g, 0, -14, 32, 11);
  done(g, "#fff3d6", 3 / k);
  for (const s of [-1, 1]) {
    line(g, [s * 6, -18, s * 30, -46], C.ink, 6 / k);
    line(g, [s * 6, -18, s * 30, -46], C.woodL, 3 / k);
  }
  g.restore();
};
MORE.thing.trunk = (g) => {
  curve(g, "M-80 -30C-80 -76 80 -76 80 -30Z", 0, -14, C.woodD, 3.2);
  curve(g, "M-68 -30C-66 -62 66 -62 68 -30Z", 0, -14, "#5a2f3a", 2.4);
  frog(g, -46, 4, 0.92);
  kite(g, 4, -14, 0.86);
  drum(g, 50, 6, 0.8);
  curve(g, "M-84 14H84V72Q0 82 -84 72Z", 0, 0, C.wood, 3.2);
  for (const x of [-54, 54]) (box(g, x - 7, 14, 14, 62, 1), done(g, C.gold, 2.6));
  box(g, -11, 24, 22, 20, 4);
  done(g, C.gold, 2.8);
};
MORE.thing.lid = (g) => {
  oval(g, 0, 0, 84);
  done(g, C.woodL, 3.4);
  for (const x of [-44, 0, 44])
    line(g, [x, -Math.sqrt(84 * 84 - x * x) + 3, x, Math.sqrt(84 * 84 - x * x) - 3], C.wood, 3);
  oval(g, 0, 0, 84);
  g.strokeStyle = C.iron;
  g.lineWidth = 7;
  g.stroke();
  words(g, t("ONE OF THE FOUR"), 0, -26, 15.5, "#5a2f1a", 0);
  words(g, t("ALWAYS LIES"), 0, 0, 20, "#5a2f1a", 0);
  words(g, t("the others never"), 0, 26, 14, "#5a2f1a", 0);
  g.save();
  g.translate(30, 52);
  g.rotate(-0.5);
  oval(g, -24, 0, 11, 7);
  done(g, C.ironL, 2.6);
  rod(g, [-12, 0, 30, 0], C.ironL, 3);
  g.restore();
};
MORE.thing.geese = (g) => {
  wood(g);
  for (let y = 0; y < 5; y++)
    for (let x = 0; x < 5; x++) {
      if ((x < 1 || x > 3) && (y < 1 || y > 3)) continue;
      if (x < 4 && !((x + 1 > 3 || x < 1) && (y < 1 || y > 3)))
        line(g, [-56 + x * 28, -56 + y * 28, -28 + x * 28, -56 + y * 28], "#b89a5c", 3);
      if (y < 4 && !((y + 1 > 3 || y < 1) && (x < 1 || x > 3)))
        line(g, [-56 + x * 28, -56 + y * 28, -56 + x * 28, -28 + y * 28], "#b89a5c", 3);
    }
  for (const [x, y] of [
    [1, 0],
    [2, 0],
    [0, 1],
    [1, 1],
    [3, 1],
    [1, 2],
    [2, 1],
    [4, 2],
  ])
    curve(g, "M-9 8C-12 -2 0 -2 2 0V-10C2 -16 10 -14 9 -8C9 0 10 8 2 8Z", -56 + x * 28, -56 + y * 28, "#fff", 2.4);
  curve(g, "M-12 12L-13 -12L-5 -5H5L13 -12L12 12Q0 18 -12 12Z", 0, 28, "#e8762a", 2.8);
  for (const s of [-5, 5]) (oval(g, s, 27, 2), done(g, C.ink, 0));
};
const sheet = (g: G, x: number, y: number, w: number, h: number, turn = 0) => {
  g.save();
  g.translate(x, y);
  g.rotate(turn);
  box(g, -w / 2, -h / 2, w, h, 3);
  done(g, "#fff", 3);
  g.restore();
};
MORE.thing.novel = (g, x) => {
  sheet(g, 6, 4, 126, 158, 0.07);
  sheet(g, -4, 2, 126, 158, -0.04);
  sheet(g, 0, 0, 126, 158);
  if (x === "pirates") {
    curve(g, "M-44 0C-40 -46 40 -46 44 0Q33 -10 22 0Q11 -10 0 0Q-11 -10 -22 0Q-33 -10 -44 0Z", 0, -14, "#e2483d", 3);
    line(g, [0, -14, 0, 28], C.ink, 4);
    curve(g, "M0 0C0 12 -14 12 -14 2", 0, 28, null, 4);
    oval(g, 28, 16, 12);
    done(g, "#fff", 2.6);
    for (const s of [-4, 4]) (oval(g, 28 + s, 14, 2.8), done(g, C.ink, 0));
  } else if (x === "ghost") {
    curve(
      g,
      "M-32 42C-40 -40 -20 -58 0 -58C20 -58 40 -40 32 42Q22 30 12 42Q0 30 -12 42Q-22 30 -32 42Z",
      0,
      -8,
      "#dfe9ff",
      3,
    );
    for (const s of [-10, 10]) (oval(g, s, -32, 4), done(g, C.ink, 0));
    oval(g, 0, -20, 8, 7);
    done(g, "#f0776a", 2.4);
    curve(g, "M-14 -6H20V16H-14Z", 6, 0, "#ffcf3a", 2.4);
  } else {
    curve(g, "M-48 22L40 -26C52 -20 52 6 48 22Z", 0, -8, "#ffcf3a", 3);
    for (const [a, b, r] of [
      [10, 2, 7],
      [30, -14, 5],
      [-12, 8, 4],
    ])
      (oval(g, a, b, r), done(g, "#d9990f", 2));
    line(g, [-6, -44, 12, -2], C.ink, 9);
    line(g, [-5, -42, 11, -4], C.ironL, 5);
    line(g, [-14, -62, -5, -42], C.ink, 11);
  }
  for (let i = 0; i < 3; i++) line(g, [-46, 46 + i * 11, 40 - spot(i, 3) * 30, 46 + i * 11], "#8a80a8", 3);
  words(g, t("by me"), -38, -62, 12, "#8a80a8", 0);
};
const coin = (g: G, x: number, y: number, r = 13) => {
  oval(g, x, y, r);
  done(g, C.gold, 2.6);
  words(g, "h", x, y + r * 0.45, r * 1.5, "#8a5a10", 0);
};
MORE.thing.box = (g, x) => {
  wood(g);
  if (x === "empty") {
    curve(g, "M-58 -14L-46 -66H62L58 -14Z", 0, 0, "#5d6a86", 3);
    oval(g, 24, -42, 10, 13, 0.4);
    done(g, "rgba(40,50,60,.55)", 0);
    box(g, -58, -14, 116, 60, 5);
    done(g, "#7d8aa8", 3);
    box(g, -48, -8, 96, 26, 3);
    done(g, "#2e3448", 2.6);
    coin(g, 0, 8, 17);
  } else {
    box(g, -70, -20, 74, 60, 5);
    done(g, "#7d8aa8", 3);
    line(g, [-70, -2, 4, -2], C.ink, 2.6);
    box(g, -42, -10, 18, 18, 4);
    done(g, C.gold, 2.6);
    box(g, 10, -72, 60, 140, 3);
    done(g, "#fff", 3);
    for (let i = 0; i < 9; i++) line(g, [18, -60 + i * 13, 50 - spot(i, 8) * 12, -60 + i * 13], "#8a80a8", 3);
    for (let i = 0; i < 9; i++) curve(g, "M-4 -1L-1 3L5 -5", 60, -60 + i * 13, null, 2.4, "#4fae57");
    line(g, [16, 58, 54, 58], "#e2483d", 4);
  }
};
MORE.thing.purse = (g) => {
  curve(g, "M-22 -34C-70 -10 -74 62 0 64C74 62 70 -10 22 -34Z", 0, 4, "#a8552e", 3.4);
  curve(g, "M-22 -30C-40 -58 -10 -50 0 -62C10 -50 40 -58 22 -30Z", 0, 4, "#c46a3a", 3);
  line(g, [-24, -28, 24, -28], C.gold, 7);
  curve(g, "M20 -26C40 -20 30 0 44 6", 0, 4, null, 3.4, C.gold);
  curve(g, "M-14 -8Q-34 14 -26 40", 0, 4, null, 3, "#7c3a1c");
};
const spots: Record<string, [number, number]> = { mill: [-46, 30], oak: [4, -34], chapel: [48, 34] };
MORE.thing.map = (g, x) => {
  wood(g);
  curve(
    g,
    "M-84 -28C-40 -48 -20 6 20 -10C50 -22 60 -10 84 -20V20C60 26 50 14 24 26C-20 44 -40 -6 -84 12Z",
    0,
    0,
    "#5fb0dc",
    2.8,
  );
  for (let i = 0; i < 30; i++) {
    const a = -72 + spot(i, 1) * 144,
      b = i % 2 ? -72 + spot(i, 2) * 28 : 44 + spot(i, 2) * 30;
    line(g, [a - 4, b, a + 4, b], "#8fb8d0", 3);
  }
  for (const [k, [a, b]] of Object.entries(spots)) {
    if (k === x) {
      oval(g, a, b + 12, 25, 12);
      done(g, "#a5a2b4", 3);
      for (const q of [-10, 6]) line(g, [a + q, b + 10, a + q + 7, b + 16], "#7a778c", 2.4);
    }
    if (k === "mill") {
      curve(g, "M-9 8L-6 -14H6L9 8Z", a, b, "#fff", 2.6);
      line(g, [a - 14, b - 26, a + 14, b - 2], C.ink, 3);
      line(g, [a + 14, b - 26, a - 14, b - 2], C.ink, 3);
    } else if (k === "oak") {
      curve(g, "M-4 10C2 0 -10 -4 0 -12", a, b, null, 6, "#6b4024");
      oval(g, a + 5, b - 18, 15, 12);
      done(g, "#4fae57", 2.6);
    } else {
      box(g, a - 9, b - 8, 18, 18, 1);
      done(g, "#fff", 2.6);
      poly(g, [a - 12, b - 8, a + 12, b - 8, a, b - 26]);
      done(g, "#e2483d", 2.6);
    }
  }
};
MORE.thing.glass = (g, x, t) => {
  oval(g, 0, 0, 82);
  done(g, "#cfeaff", 3);
  g.save();
  oval(g, 0, 0, 80);
  g.clip();
  if (x === "boat") {
    flat(g, -90, -6, 180, 100, "#5fb0dc");
    for (let i = 0; i < 9; i++) reed(g, -74 + i * 18 + (i > 3 ? 14 : 0), 74, 70 + spot(i, 2) * 40, i);
    curve(g, "M-58 0Q0 16 58 -6C52 34 -40 40 -58 0Z", 0, 8, C.wood, 3);
    for (const [a, r] of [
      [16, 0],
      [34, Math.sin(t * 5) * 0.3],
    ]) {
      g.save();
      g.translate(a, 8);
      g.rotate(0.15 + r);
      curve(g, "M-7 4V-18C-8 -32 9 -32 8 -18L7 4Z", 0, 0, "#f0bd92", 2.6);
      for (let i = 0; i < 4; i++) (oval(g, -5 + i * 4, -27 + (i ? 1 : -1), 2.6), done(g, "#f0bd92", 1.6));
      g.restore();
    }
  } else if (x === "tree") {
    flat(g, -90, 46, 180, 60, "#8fd070");
    curve(g, "M-12 60C-4 20 -8 0 -14 -10H16C8 6 8 30 16 60Z", 0, 0, "#8a5a3c", 3);
    for (const [a, b, r] of [
      [-40, -14, 32],
      [40, -12, 34],
      [0, -44, 40],
    ])
      (oval(g, a, b, r), done(g, "#5aa850", 3));
    curve(g, "M-20 26C-22 -4 22 -4 20 26Q0 32 -20 26Z", 6, -18, "#fff", 2.8);
    curve(g, "M-15 9L-17 -13L-7 -5L0 -17L7 -5L17 -13L15 9Z", 6, -30, C.gold, 2.8);
    for (const [a, b] of [
      [-46, -20],
      [44, -24],
      [-18, -58],
      [28, 2],
    ])
      (oval(g, a, b, 7), done(g, "#e2483d", 2.4));
  } else {
    flat(g, -90, -90, 180, 180, "#c0a0d0");
    for (let i = 0; i < 4; i++) (box(g, -90, 50 + i * 14, 60 + i * 20, 20, 1), done(g, C.woodL, 2.6));
    box(g, -26, -70, 62, 140, [26, 26, 2, 2]);
    done(g, C.wood, 3.2);
    oval(g, 5, -40, 21);
    done(g, "#fff", 2.8);
    line(g, [5, -40, 5, -54], C.ink, 3);
    line(g, [5, -40, 14, -36], C.ink, 3);
    box(g, -14, -10, 38, 72, 3);
    done(g, C.woodD, 2.8);
    const b = Math.sin(t * 2.4) * 3;
    curve(g, `M0 0C14 -4 ${24 + b} 4 ${22 + b} 18C12 14 6 22 0 20Z`, 24, 34, "#fff", 2.8);
  }
  g.restore();
  oval(g, 0, 0, 82);
  g.lineWidth = 12;
  g.strokeStyle = C.ink;
  g.stroke();
  g.lineWidth = 6.5;
  g.strokeStyle = C.gold;
  g.stroke();
};
MORE.thing.treaty = (g) => {
  sheet(g, 5, 4, 120, 150, 0.06);
  sheet(g, 0, 0, 120, 150);
  words(g, t("THE BRIDGE"), 0, -46, 16, C.ink, 0);
  for (let i = 0; i < 6; i++) line(g, [-46, -28 + i * 12, 44 - spot(i, 2) * 24, -28 + i * 12], "#8a80a8", 3);
  line(g, [-46, 58, -8, 58], C.ink, 2.4);
  line(g, [8, 58, 46, 58], C.ink, 2.4);
  curve(g, "M-40 0C-30 -14 -30 4 -22 -6C-16 -12 -18 4 -12 -4", 2, 54, null, 2.6, "#3f86e0");
  oval(g, 40, 40, 12);
  done(g, "#d3263a", 2.6);
};
