// The rooms that only the third letter needs, 360 wide and 300 high, and how its story ends.
import { C, box, curve, done, line, oval, poly, rod, spot, type G } from "./brush.ts";
import { art } from "./things.ts";
import { FLOOR, RH, RW, floor, pane, plank, rug, wall } from "./rooms.ts";
import { figure, type Figure, type Mood } from "./people.ts";
const sky = (g: G, a: string, b: string, h = 190) => {
  const s = g.createLinearGradient(0, 0, 0, h);
  s.addColorStop(0, a);
  s.addColorStop(1, b);
  g.fillStyle = s;
  g.fillRect(0, 0, RW, h);
};
const grass = (g: G, y: number, a = "#8fc66a", b = "#6fa84f") => {
  g.fillStyle = a;
  g.fillRect(0, y, RW, RH - y + 8);
  line(g, [0, y, RW, y], C.ink, 2.6);
  for (let i = 0; i < 46; i++) {
    const x = spot(i, 1) * RW,
      q = y + 10 + spot(i, 2) * (RH - y - 14);
    line(g, [x, q, x - 2, q - 5], b, 2);
    line(g, [x, q, x + 3, q - 4], b, 2);
    if (i % 4 === 0) {
      oval(g, x + 8, q, 2.6);
      g.fillStyle = i % 8 ? "#fff" : "#ffd94d";
      g.fill();
    }
  }
};
const hedge = (g: G, x: number, y: number, w: number) => {
  for (let i = 0; i <= w / 20; i++) {
    oval(g, x + i * 20, y + (i % 2) * 3, 15, 13);
    done(g, i % 2 ? "#5fae6a" : "#4f9f5c", 2.2);
  }
  box(g, x - 8, y + 2, w + 16, 30, 0);
  g.fillStyle = "#4f9f5c";
  g.fill();
};
export const THIRD_ROOMS: Record<string, (g: G, time: number) => void> = {
  veranda: (g) => {
    sky(g, "#9fd6ee", "#e6f5ea", FLOOR);
    curve(g, "M-10 150Q60 96 140 132Q230 84 370 138L370 214L-10 214Z", 0, 0, "#a9d48a", 2, "#7fb56a");
    hedge(g, 4, 176, 360);
    /* the railing */
    for (let x = 12; x < RW; x += 24) rod(g, [x, 160, x, FLOOR], "#fff8e6", 4);
    rod(g, [-6, 158, 366, 158], "#fff8e6", 6);
    /* two posts, and the roof with its roses */
    for (const x of [14, 346]) {
      box(g, x - 6, 14, 12, 200, 1);
      done(g, "#fff8e6", 2.4);
    }
    box(g, -6, -6, 372, 24, 0);
    done(g, "#c9604c", 2.6);
    for (let x = 6; x < RW; x += 22) curve(g, "M-11 0Q0 12 11 0", x, 18, "#e07a62", 2.2);
    for (let i = 0; i < 9; i++) {
      const y = 26 + i * 20;
      oval(g, 346 + Math.sin(i * 2) * 8, y, 7, 6);
      done(g, i % 2 ? "#4f9f5c" : "#5fae6a", 1.8);
      if (i % 2) {
        oval(g, 342 + Math.sin(i * 2) * 8, y + 6, 4.6);
        done(g, "#ff8fa8", 1.6);
      }
    }
    floor(g, "#c98f58", "#a9703f", "#fff3d6");
    /* Tilda's own chair, and a small table beside it */
    curve(g, "M300 210L296 130Q300 104 320 104Q340 104 344 130L340 210Z", 0, 0, "#e0b46a", 2.6);
    for (let i = 0; i < 4; i++) curve(g, "M-18 0Q0 7 18 0", 320, 124 + i * 15, null, 1.8, "#b5853f");
    rod(g, [276, 152, 276, 212], "#a9703f", 4);
    oval(g, 276, 152, 20, 5);
    done(g, "#c98f58", 2.4);
  },
  cloak: (g) => {
    wall(g, "#a9b98a", "#9caf7c", "stripes");
    floor(g, "#8f5a3a", "#774628", "#fff3d6", "tiles");
    plank(g, 66, 42, 230);
    /* hats nobody has worn for years */
    for (const [x, c] of [
      [96, "#8a5fb5"],
      [150, "#c9a05a"],
      [258, "#4f8f9a"],
    ] as const) {
      curve(g, "M-17 0Q0 6 17 0Q9 -3 9 -12Q0 -17 -9 -12Q-9 -3 -17 0Z", x, 39, c, 2.2);
      line(g, [x - 8, 35, x + 8, 35], "#fff3d6", 2.6);
    }
    /* a bench for putting on boots */
    box(g, 78, 176, 204, 9, 3);
    done(g, "#a9703f", 2.4);
    for (const x of [90, 180, 270]) rod(g, [x, 186, x, 212], "#7a4a2a", 4);
    for (const [x, c] of [
      [112, "#e5484d"],
      [136, "#e5484d"],
      [214, "#3f6a5a"],
      [240, "#3f6a5a"],
    ] as const)
      curve(g, "M-6 -16L5 -16L5 -3Q12 -2 12 4L-6 4Z", x, 208, c, 2.1);
    rug(g, 180, 264, 150, "#7a5444", "#e0b46a");
  },
  orchard: (g, t) => {
    sky(g, "#7cc4e8", "#e6f5f0", 180);
    for (const [x, y, k] of [
      [150, 30, 1],
      [330, 20, 0.8],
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
    hedge(g, 110, 160, 90);
    /* the house, and Coralie's window with roses under it */
    box(g, 196, 26, 170, 156, 0);
    done(g, "#f0dcae", 2.6);
    poly(g, [184, 30, 210, -14, 372, -14, 372, 30]);
    done(g, "#c9604c", 2.8);
    pane(g, 222, 58, 44, 56, "#ffe9a8");
    curve(g, "M224 60Q236 84 224 112M264 60Q252 84 264 112", 0, 0, null, 5, "#ff9ecb");
    pane(g, 304, 58, 36, 56);
    grass(g, 178);
    for (let i = 0; i < 16; i++) {
      const x = 204 + spot(i, 21) * 84,
        y = 150 + spot(i, 22) * 34;
      oval(g, x, y, 10, 9);
      done(g, i % 2 ? "#4f9f5c" : "#5fae6a", 1.9);
    }
    for (let i = 0; i < 9; i++) {
      oval(g, 206 + spot(i, 23) * 82, 148 + spot(i, 24) * 34, 4.6);
      done(g, i % 2 ? "#ff8fa8" : "#e5484d", 1.6);
    }
    /* the apple tree, with one long branch */
    curve(
      g,
      "M18 214Q30 160 22 96Q20 60 2 34L20 26Q34 46 38 62Q70 50 128 60L128 70Q76 64 44 84Q44 160 58 214Z",
      0,
      0,
      "#8f5a3a",
      2.8,
    );
    for (let i = 0; i < 26; i++) {
      oval(g, -8 + spot(i, 25) * 148, -4 + spot(i, 26) * 50, 17, 14);
      done(g, i % 2 ? "#5fae6a" : "#4f9f5c", 2);
    }
    for (let i = 0; i < 9; i++) {
      oval(g, 2 + spot(i, 27) * 130, 6 + spot(i, 28) * 42, 5.4);
      done(g, "#e5484d", 1.9);
    }
  },
  gate: (g, t) => {
    sky(g, "#ffb27a", "#ffe9b8", 190);
    oval(g, 210, 62, 22);
    g.fillStyle = "#fff3c0";
    g.fill();
    curve(g, "M-10 112Q70 66 160 104Q260 58 370 104L370 200L-10 200Z", 0, 0, "#c9a0b8", 0);
    curve(g, "M-10 138Q90 96 190 132Q280 100 370 132L370 200L-10 200Z", 0, 0, "#9fbf7a", 2, "#7f9f5f");
    /* the village down there, and the little house by the brook */
    for (const [x, y] of [
      [176, 124],
      [194, 128],
      [228, 120],
    ]) {
      box(g, x - 6, y - 7, 12, 10, 0);
      done(g, "#fff3d6", 1.6);
      poly(g, [x - 9, y - 6, x, y - 14, x + 9, y - 6]);
      done(g, "#c9604c", 1.6);
    }
    curve(g, "M140 150Q180 138 236 146Q290 152 366 140", 0, 0, null, 5, "#8fd0f0");
    grass(g, 176, "#a9cf78", "#7fa84f");
    /* the road, round its bends up to the gate */
    curve(g, "M300 104Q250 116 290 128Q344 142 262 156Q190 168 214 190Q232 212 196 300", 0, 0, null, 19);
    curve(g, "M300 104Q250 116 290 128Q344 142 262 156Q190 168 214 190Q232 212 196 300", 0, 0, null, 15, "#e8cf9a");
    /* the gate stands open */
    for (const x of [140, 340]) {
      box(g, x - 9, 112, 18, 96, 1);
      done(g, "#c9b8a8", 2.6);
      box(g, x - 13, 104, 26, 10, 2);
      done(g, "#dfd2c4", 2.4);
      oval(g, x, 96, 9);
      done(g, "#dfd2c4", 2.4);
    }
    for (let i = 0; i < 4; i++) rod(g, [300 + i * 9, 130 + i * 3, 300 + i * 9, 196], "#4a5a6a", 3);
    line(g, [298, 142, 332, 150], "#4a5a6a", 4);
    hedge(g, 0, 178, 30);
    void t;
  },
};
export const ending3 = (g: G, page: number, t: number) => {
  /* they stand further up than in the room: the words lie over what is below */
  const put = (w: Figure, x: number, mood: Mood = "glad", up = 0) => {
    g.save();
    g.translate(x, 236 - (up ? Math.abs(Math.sin(t * 5 + x)) * up : 0));
    figure(g, w, { mood, talk: false, time: t + x });
    g.restore();
  };
  const thing = (id: string, x: number, y: number, k = 1) => {
    g.save();
    g.translate(x, y);
    g.scale(k, k);
    art(id)[2](g, t);
    g.restore();
  };
  THIRD_ROOMS.gate(g, t);
  if (page < 3) thing("salesign", 60, 108);
  if (page === 0) {
    put("tilda", 196, "caught");
    put("anton", 250);
    return;
  }
  if (page === 1) {
    put("barn", 32, "caught");
    put("pip", 84, "caught");
    put("linus", 130, "caught");
    put("mina", 180, "caught");
    put("tilda", 232);
    put("anton", 278);
    put("cora", 328);
    return;
  }
  if (page === 2) {
    /* there they come */
    thing("yellowcar", 262, 148 + Math.min(40, t * 9), 1.5);
    put("mina", 34);
    put("barn", 84);
    put("tilda", 148, "glad", 7);
    put("anton", 196);
    put("pip", 330, "glad", 12);
    return;
  }
  /* the cake with its three floors. The last words are the longest, so they all stand a little higher still */
  g.save();
  g.translate(0, -34);
  rod(g, [46, 212, 46, 246], "#a9703f", 4);
  rod(g, [122, 212, 122, 246], "#a9703f", 4);
  rod(g, [34, 208, 134, 208], "#c98f58", 6);
  for (const [w, y, h] of [
    [78, 178, 27],
    [56, 153, 25],
    [36, 130, 23],
  ]) {
    box(g, 84 - w / 2, y, w, h, 3);
    done(g, "#fffdf4", 2.5);
    for (let x = -w / 2 + 7; x < w / 2; x += 11) {
      oval(g, 84 + x, y + h - 4, 3.6);
      done(g, "#ff9ecb", 1.5);
    }
  }
  for (const [x, c] of [
    [79, "#4a79c4"],
    [89, "#4f9f5c"],
  ] as const) {
    curve(g, "M-4 0L4 0L2.5 -9L-2.5 -9Z", x, 130, c, 1.6);
    oval(g, x, 118, 3.4);
    done(g, x < 80 ? "#f6cfb0" : "#a9714c", 1.6);
  }
  put("barn", 22);
  put("pip", 152, "glad", 12);
  put("tilda", 192);
  put("anton", 230);
  put("mina", 270);
  put("cora", 308);
  put("linus", 342);
  g.restore();
  for (let i = 0; i < 26; i++) {
    const y = (spot(i, 95) * 280 + t * (22 + spot(i, 96) * 20)) % 290;
    g.save();
    g.translate(spot(i, 97) * RW, y);
    g.rotate(t * 2 + i);
    g.fillStyle = ["#fff", "#ff9ecb", "#fff3d6", "#ffd94d"][i % 4];
    g.fillRect(-3, -2, 6, 4);
    g.restore();
  }
};
