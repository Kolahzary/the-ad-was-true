// The rooms that only the second letter needs, 360 wide and 300 high, and how its story ends.
import { C, box, curve, done, line, oval, poly, spot, type G } from "./brush.ts";
import { art } from "./things.ts";
import { parcel } from "./more-things.ts";
import { FLOOR, RH, ROOM, RW, floor, pane, plank, rug, wall } from "./rooms.ts";
import { figure, type Figure, type Mood } from "./people.ts";
const snow = (g: G, t: number, n: number, h = RH) => {
  for (let i = 0; i < n; i++) {
    const y = (spot(i, 81) * h + t * (12 + spot(i, 83) * 14)) % h;
    oval(g, spot(i, 82) * RW + Math.sin(t + i) * 5, y, 1.3 + spot(i, 84) * 1.4);
    g.fillStyle = "#fff";
    g.fill();
  }
};
export const MORE_ROOMS: Record<string, (g: G, time: number) => void> = {
  bath: (g) => {
    wall(g, "#bfe3e6", "#a9d3d8", "tiles");
    floor(g, "#dfe8ee", "#8fb8c4", "#fff", "tiles");
    /* a basin with a tap, behind Pip */
    box(g, 240, 150, 54, 12, 4);
    done(g, "#fff", 2.5);
    curve(g, "M246 162Q250 184 262 186L262 212L274 212L274 186Q286 184 290 162Z", 0, 0, "#f4f8fa", 2.4);
    curve(g, "M267 150L267 138Q268 133 276 134", 0, 0, null, 6);
    curve(g, "M267 150L267 138Q268 133 276 134", 0, 0, null, 3, "#c9ced8");
    /* the lamp */
    line(g, [152, 0, 152, 12], C.ink, 3);
    curve(g, "M134 26Q136 10 152 10Q168 10 170 26Z", 0, 0, "#ffd24d", 2.4);
    /* a towel on its rail */
    line(g, [16, 124, 74, 124], C.ink, 6);
    line(g, [16, 124, 74, 124], "#c9ced8", 3);
    box(g, 26, 122, 34, 50, 2);
    done(g, "#f0a8b8", 2.3);
    line(g, [27, 160, 59, 160], "#fff", 4);
    rug(g, 190, 264, 120, "#4f9aa8", "#dff4f4");
  },
  workshop: (g, t) => {
    wall(g, "#d9b98a", "#cfac7a", "boards");
    floor(g, "#8f6a52", "#775440", "#5a3f34");
    pane(g, 246, 16, 88, 100, "#cfe0f0");
    /* clocks everywhere, all of them showing the same */
    for (const [x, y, r, c] of [
      [112, 34, 11, "#8a5fb5"],
      [114, 72, 14, "#5f9a6a"],
      [226, 40, 10, "#d9604c"],
      [226, 78, 12, "#4a79c4"],
      [20, 108, 9, "#e0a83a"],
    ] as const) {
      oval(g, x, y, r);
      done(g, c, 2.3);
      oval(g, x, y, r * 0.74);
      done(g, "#fff8e6", 1.6);
      line(g, [x, y, x - r * 0.24, y - r * 0.4], C.ink, 2);
      line(g, [x, y, x + r * 0.5, y - r * 0.3], C.ink, 1.5);
      const a = Math.sin(t * 4 + x) * 3;
      line(g, [x, y + r, x + a, y + r + 9], C.ink, 1.6);
      oval(g, x + a, y + r + 10, 2.6);
      done(g, C.gold, 1.3);
    }
    /* the bench */
    box(g, -6, 154, RW + 12, 12, 2);
    done(g, "#a9703f", 2.6);
    for (const x of [16, 128, 240, 344]) {
      box(g, x - 6, 166, 12, 46, 1);
      done(g, "#8f5a32", 2.4);
    }
    for (const [x, c] of [
      [152, "#d8434e"],
      [166, "#4a79c4"],
      [180, "#ffc928"],
    ] as const) {
      line(g, [x, 152, x, 138], "#c9ced8", 3);
      box(g, x - 3, 130, 6, 12, 2);
      done(g, c, 1.8);
    }
    rug(g, 190, 268, 140, "#6a7f5a", "#cfdfae");
  },
  winter: (g, t) => {
    const s = g.createLinearGradient(0, 0, 0, 170);
    s.addColorStop(0, "#a9c4e2");
    s.addColorStop(1, "#eef4f8");
    g.fillStyle = s;
    g.fillRect(0, 0, RW, 170);
    curve(g, "M0 120Q60 84 130 112Q220 70 360 118L360 180L0 180Z", 0, 0, "#dfeaf4", 2, "#9fb8cf");
    /* the tree without its leaves */
    curve(
      g,
      "M60 172Q66 130 58 96M60 128Q40 108 28 84M60 118Q82 98 92 72M58 98Q50 78 54 58M80 96Q96 92 106 80M40 104Q26 102 16 96",
      0,
      0,
      null,
      8,
    );
    curve(
      g,
      "M60 172Q66 130 58 96M60 128Q40 108 28 84M60 118Q82 98 92 72M58 98Q50 78 54 58M80 96Q96 92 106 80M40 104Q26 102 16 96",
      0,
      0,
      null,
      4.5,
      "#8f5a3a",
    );
    /* the house, with snow on it */
    box(g, 176, 62, 88, 116, 0);
    done(g, "#f0dcae", 2.6);
    poly(g, [164, 66, 220, 14, 276, 66]);
    done(g, "#c9604c", 2.8);
    curve(
      g,
      "M160 68L220 10L280 68Q270 70 264 60Q250 56 244 44Q232 40 220 26Q206 40 198 44Q190 58 178 60Q172 70 160 68Z",
      0,
      0,
      "#fff",
      2.3,
    );
    for (const x of [190, 228]) pane(g, x, 84, 24, 32, "#ffe9a8");
    box(g, 206, 130, 28, 48, 2);
    done(g, "#8f5a32", 2.4);
    oval(g, 227, 156, 2);
    done(g, C.gold, 1.4);
    box(g, 250, 20, 13, 24, 1);
    done(g, "#b5554a", 2.3);
    for (let i = 0; i < 3; i++) {
      const k = (t * 0.25 + i / 3) % 1;
      oval(g, 257 + Math.sin(k * 5 + i) * 6, 14 - k * 26, 4 + k * 6);
      g.fillStyle = `rgba(255,255,255,${0.75 * (1 - k)})`;
      g.fill();
    }
    g.fillStyle = "#f4f9fc";
    g.fillRect(0, 174, RW, 130);
    line(g, [0, 174, 176, 174], "#9fb8cf", 2.4);
    line(g, [264, 174, RW, 174], "#9fb8cf", 2.4);
    for (let i = 0; i < 22; i++) {
      const x = spot(i, 91) * RW,
        y = 186 + spot(i, 92) * 108;
      curve(g, "M-9 0Q0 -5 9 0", x, y, null, 1.8, "#cfdeea");
    }
    /* a fence under its load */
    for (let i = 0; i < 4; i++) {
      const x = 286 + i * 21;
      box(g, x, 138, 9, 40, 1);
      done(g, "#a9703f", 2.2);
      curve(g, "M-2 2Q4 -8 11 2Z", x, 138, "#fff", 1.8);
    }
    line(g, [282, 156, 360, 156], C.ink, 6);
    line(g, [282, 156, 360, 156], "#a9703f", 3);
  },
  dressing: (g) => {
    wall(g, "#f0c4d0", "#e8b4c4", "stripes");
    floor(g, "#a5653a", "#8a5230", "#fff3d6");
    /* a little table for combs and scissors */
    box(g, 226, 162, 64, 9, 3);
    done(g, "#fff3d6", 2.4);
    for (const x of [234, 282]) {
      line(g, [x, 171, x, 212], C.ink, 6);
      line(g, [x, 171, x, 211], "#e3d1a5", 3);
    }
    /* hats, of course */
    plank(g, 230, 92, 66);
    for (const [x, c] of [
      [246, "#4a79c4"],
      [280, "#c93a5c"],
    ] as const) {
      curve(g, "M-15 0Q0 5 15 0Q8 -3 8 -11Q0 -15 -8 -11Q-8 -3 -15 0Z", x, 89, c, 2.2);
      line(g, [x - 7, 85, x + 7, 85], "#ffd24d", 2.6);
    }
    rug(g, 180, 266, 140, "#8a5fb5", "#e3cff4");
  },
  glass: (g, t) => {
    const s = g.createLinearGradient(0, 0, 0, FLOOR);
    s.addColorStop(0, "#9fc4e0");
    s.addColorStop(1, "#eaf4f4");
    g.fillStyle = s;
    g.fillRect(0, 0, RW, FLOOR);
    curve(g, "M0 150Q80 116 180 144Q270 116 360 146L360 214L0 214Z", 0, 0, "#fff", 2, "#b9cfdf");
    snow(g, t * 0.7, 26, 150);
    /* the roof and the panes */
    for (const x of [0, 60, 120, 180, 240, 300, 360]) {
      line(g, [180 + (x - 180) * 0.35, 0, x, 54], C.ink, 6);
      line(g, [180 + (x - 180) * 0.35, 0, x, 54], "#f4f8f4", 3);
      line(g, [x, 54, x, FLOOR], C.ink, 6);
      line(g, [x, 54, x, FLOOR], "#f4f8f4", 3);
    }
    for (const y of [54, 132]) {
      line(g, [0, y, RW, y], C.ink, 6);
      line(g, [0, y, RW, y], "#f4f8f4", 3);
    }
    floor(g, "#c9a27a", "#b48a62", "#6f9a7a", "tiles");
    /* others that are only sleeping */
    for (const [x, k, c] of [
      [20, 1, "#d98a5e"],
      [276, 0.9, "#8fa8c9"],
      [344, 1.1, "#d98a5e"],
    ] as const) {
      g.save();
      g.translate(x, 196);
      g.scale(k, k);
      for (const a of [-0.9, -0.45, 0, 0.45, 0.9]) {
        g.save();
        g.rotate(a);
        curve(g, "M0 -6Q-8 -28 0 -48Q8 -28 0 -6Z", 0, 0, a % 0.9 ? "#7fbf86" : "#5fa86e", 2);
        g.restore();
      }
      curve(g, "M-17 -10L17 -10L12 16L-12 16Z", 0, 0, c, 2.4);
      g.restore();
    }
  },
  cellar: (g) => {
    wall(g, "#7d7690", "#6f6884", "plain");
    for (let y = 0; y < 9; y++)
      for (let x = 0; x < 9; x++) {
        box(g, x * 46 - (y % 2) * 23 - 10, y * 24 + 1, 43, 21, 4);
        g.fillStyle = ["#857e98", "#79728c", "#8a839d"][(x * 2 + y) % 3];
        g.fill();
      }
    floor(g, "#5f586e", "#524b61", "#4a4358");
    /* how high the water stood in the end: everything below is a little darker */
    g.fillStyle = "rgba(40,60,110,.2)";
    g.fillRect(0, 147, RW, 153);
    line(g, [0, 147, RW, 147], "rgba(190,215,240,.5)", 2);
    /* a lantern */
    line(g, [118, 0, 118, 18], C.ink, 2.4);
    box(g, 109, 18, 18, 24, 4);
    done(g, "#ffe48a", 2.4);
    const l = g.createRadialGradient(118, 32, 4, 118, 60, 150);
    l.addColorStop(0, "rgba(255,226,140,.55)");
    l.addColorStop(1, "rgba(255,226,140,0)");
    g.fillStyle = l;
    g.fillRect(0, 0, 290, 220);
    for (const [x, y, w] of [
      [180, 276, 34],
      [292, 262, 26],
      [70, 284, 24],
    ]) {
      oval(g, x, y, w, w * 0.2);
      g.fillStyle = "rgba(150,190,225,.4)";
      g.fill();
    }
  },
};
/** Sixty times too late, and still in time. */
export const ending2 = (g: G, page: number, t: number) => {
  const put = (w: Figure, x: number, y = 292, mood: Mood = "glad", up = 0) => {
    g.save();
    g.translate(x, y - (up ? Math.abs(Math.sin(t * 5 + x)) * up : 0));
    figure(g, w, { mood, talk: false, time: t + x });
    g.restore();
  };
  if (page === 2) {
    MORE_ROOMS.winter(g, t);
    g.save();
    g.translate(286 + Math.min(150, t * 9), 214);
    art("bus")[2](g, t);
    g.restore();
    snow(g, t, 40);
    put("anton", 40);
    put("mina", 82);
    put("pip", 122);
    put("tilda", 162);
    put("cora", 208);
    put("linus", 252);
    put("barn", 304);
    return;
  }
  ROOM.round(g, t);
  for (const [x, y, w, h, n, c] of [
    [30, 252, 40, 32, 7, "#d8434e"],
    [66, 250, 30, 26, 31, "#4a79c4"],
    [38, 222, 38, 24, 23, "#8a5fb5"],
    [70, 225, 26, 28, 12, "#5fae6a"],
    [326, 252, 44, 34, 1, "#5fae6a"],
    [288, 250, 30, 26, 44, "#e0a83a"],
    [322, 220, 34, 26, 19, "#4a79c4"],
    [48, 199, 28, 20, 58, "#e0a83a"],
    [318, 195, 26, 22, 60, "#d8434e"],
  ] as const)
    parcel(g, x, y, w, h, n, c);
  if (page === 0) {
    put("mina", 140, 292, "calm");
    put("anton", 214, 292, "caught");
    return;
  }
  put("barn", 34);
  put("tilda", 82);
  put("cora", 276);
  put("linus", 320);
  put("mina", 142);
  put("pip", 236, 292, "glad", 12);
  put("anton", 188);
  g.save();
  g.translate(213, 160);
  g.scale(0.62, 0.62);
  g.rotate(-0.25);
  art("trumpet")[2](g, t);
  g.restore();
  for (let i = 0; i < 26; i++) {
    const y = (spot(i, 95) * 280 + t * (22 + spot(i, 96) * 20)) % 290;
    g.save();
    g.translate(spot(i, 97) * RW, y);
    g.rotate(t * 2 + i);
    g.fillStyle = ["#ffd94d", "#ff9ecb", "#8ff0e0", "#fff"][i % 4];
    g.fillRect(-3, -2, 6, 4);
    g.restore();
  }
};
