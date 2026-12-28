// The family, drawn from their feet up. Tall ones are about 130 high, small ones about 98.
import { C, box, curve, done, line, oval, poly, type G } from "./brush.ts";
import type { Who } from "./logic.ts";
export type Mood = "calm" | "caught" | "glad" | "sad";
export type Figure = Who | "anton" | "cat";
export const TALL: Record<Figure, number> = {
  mina: 98,
  barn: 134,
  cora: 132,
  linus: 128,
  pip: 92,
  tilda: 98,
  anton: 156,
  cat: 46,
};
interface Look {
  mood: Mood;
  /** The mouth moves. */
  talk: boolean;
  time: number;
}
const face = (g: G, y: number, q: Look, glasses = false, k = 1, seed = 0) => {
  const blink = (q.time * 0.31 + seed * 0.37) % 1 > 0.965 && q.mood !== "caught",
    wide = q.mood === "caught";
  g.save();
  g.translate(0, y);
  g.scale(k, k);
  for (const x of [-6.5, 6.5]) {
    if (q.mood === "glad" || blink)
      curve(g, q.mood === "glad" ? "M-3 1Q0 -4 3 1" : "M-3 0Q0 1.500 3 0", x, 0, null, 2.2);
    else {
      if (wide) {
        oval(g, x, -0.5, 4.4, 5);
        done(g, "#fff", 1.8);
      }
      oval(g, x + (wide ? 1.4 : 0), 0, 2.1, 2.7);
      done(g, C.ink, 0);
    }
  }
  if (glasses)
    for (const x of [-6.5, 6.5]) {
      oval(g, x, 0, 6.2);
      g.fillStyle = "rgba(210,240,255,.12)";
      g.fill();
      g.strokeStyle = C.ink;
      g.lineWidth = 1.8;
      g.stroke();
    }
  if (q.mood === "sad" || wide) {
    line(g, [-10, -7, -4, wide ? -9 : -9.5], C.ink, 2);
    line(g, [10, -7, 4, wide ? -9 : -9.5], C.ink, 2);
  }
  const open = q.talk ? Math.abs(Math.sin(q.time * 11 + seed)) : 0;
  if (open > 0.25) {
    oval(g, 0, 9.5, 3.6, 1 + open * 2.8);
    done(g, "#8f2f3f", 1.6);
  } else if (wide) {
    oval(g, 1, 10, 2.2, 2);
    done(g, "#8f2f3f", 1.6);
  } else
    curve(
      g,
      q.mood === "glad" ? "M-5 7Q0 14 5 7" : q.mood === "sad" ? "M-4 11Q0 8 4 11" : "M-4 8.500Q0 11 4 8.500",
      0,
      0,
      null,
      2,
    );
  g.restore();
};
const legs = (g: G, h: number, w: number, c: string, shoe: string, gap = 6) => {
  for (const x of [-gap, gap]) {
    box(g, x - w / 2, -h, w, h - 4, 2);
    done(g, c, 2.2);
    g.beginPath();
    g.ellipse(x + (x > 0 ? 2.5 : -2.5), -3.6, w * 0.85, 4.2, 0, 0, 7);
    done(g, shoe, 2.2);
  }
};
const arm = (g: G, p: number[], sleeve: string, skin: string, w = 9) => {
  line(g, p, C.ink, w + 4);
  line(g, p, sleeve, w);
  const n = p.length;
  oval(g, p[n - 2], p[n - 1], w * 0.55);
  done(g, skin, 2);
};
export const figure = (g: G, who: Figure, q: Look) => {
  const t = q.time,
    sway = Math.sin(t * 1.7 + who.length) * 0.8;
  g.save();
  switch (who) {
    case "mina": {
      const skin = "#f6cfb0";
      legs(g, 16, 8, "#e9e0f2", "#d86a8a", 7);
      g.translate(sway * 0.4, 0);
      curve(g, "M-11 -62Q-25 -34 -24 -13Q0 -7 24 -13Q25 -34 11 -62Z", 0, 0, "#8a5fb5", 2.6);
      for (const [x, y] of [
        [-13, -22],
        [0, -19],
        [13, -22],
        [-7, -33],
        [7, -33],
      ]) {
        oval(g, x, y, 1.9);
        done(g, "#f3d9ff", 0);
      }
      arm(g, [-13, -55, -20, -42, -9, -36], "#8a5fb5", skin, 8);
      arm(g, [13, -55, 20, -42, 9, -36], "#8a5fb5", skin, 8);
      curve(g, "M-15 -58Q0 -66 15 -58L10 -46Q0 -41 -10 -46Z", 0, 0, "#fff3d6", 2.4);
      oval(g, 0, -47, 2.6);
      done(g, C.gold, 1.6);
      oval(g, 0, -98, 9, 8);
      done(g, "#f4f1f7", 2.4);
      oval(g, 0, -77, 18.5, 18);
      done(g, "#f4f1f7", 2.4);
      oval(g, 0, -74, 15, 15);
      done(g, skin, 2.2);
      curve(g, "M-15.500 -76Q-13 -90 0 -89.500Q13 -90 15.500 -76Q8 -84 0 -84Q-8 -84 -15.500 -76Z", 0, 0, "#f4f1f7", 2);
      face(g, -73, q, true, 0.92, 1);
      break;
    }
    case "tilda": {
      const skin = "#d99a6c";
      legs(g, 15, 8, "#6d5a4a", "#7a4a34", 7);
      g.translate(sway * 0.4, 0);
      curve(g, "M-13 -62Q-24 -36 -23 -13Q0 -7 23 -13Q24 -36 13 -62Z", 0, 0, "#4f9a72", 2.6);
      line(g, [0, -60, 0, -11], C.ink, 2);
      for (const y of [-52, -40, -28]) {
        oval(g, 4, y, 1.8);
        done(g, C.gold, 1.2);
      }
      const n = Math.sin(t * 6) * 2;
      curve(g, "M-10 -34Q0 -20 10 -34L8 -18Q0 -12 -8 -18Z", 0, 0, "#d8434e", 2);
      line(g, [-14, -30 + n, 7, -42], "#f1e5c8", 3);
      line(g, [14, -30 - n, -7, -42], "#f1e5c8", 3);
      arm(g, [-15, -54, -22, -38, -10, -32 + n], "#4f9a72", skin, 8);
      arm(g, [15, -54, 22, -38, 10, -32 - n], "#4f9a72", skin, 8);
      oval(g, 0, -76, 18, 18.5);
      done(g, "#b9b6c2", 2.4);
      oval(g, 0, -73, 15, 15);
      done(g, skin, 2.2);
      curve(g, "M-15.500 -74Q-14 -91 1 -90Q15 -90 15.500 -74Q10 -85 -2 -84Q-10 -83 -15.500 -74Z", 0, 0, "#b9b6c2", 2);
      line(g, [15, -66, 19, -56, 16, -46], C.ink, 9);
      line(g, [15, -66, 19, -56, 16, -46], "#b9b6c2", 5.5);
      oval(g, 16, -45, 3);
      done(g, "#d8434e", 1.6);
      face(g, -72, q, true, 0.92, 2);
      break;
    }
    case "barn": {
      const skin = "#f3bf98";
      legs(g, 40, 13, "#4a5478", "#3a2a2a", 10);
      g.translate(sway * 0.5, 0);
      oval(g, 0, -58, 27, 30);
      done(g, "#d9604c", 2.6);
      curve(g, "M-14 -80L14 -80L21 -50Q22 -30 15 -27L-15 -27Q-22 -30 -21 -50Z", 0, 0, "#fff8ea", 2.4);
      box(g, -9, -52, 18, 12, 3);
      done(g, "#fff8ea", 2);
      arm(g, [-24, -72, -33, -54, -22, -42], "#d9604c", skin, 11);
      arm(g, [24, -72, 33, -54, 22, -42], "#d9604c", skin, 11);
      oval(g, 0, -99, 17.5, 17);
      done(g, skin, 2.4);
      for (const x of [-17, 17]) {
        oval(g, x, -98, 3.6, 4.6);
        done(g, skin, 2);
      }
      curve(g, "M-14 -109Q-23 -124 -10 -126Q-6 -136 3 -132Q14 -137 16 -126Q24 -121 14 -109Z", 0, 0, "#fff", 2.4);
      box(g, -14, -113, 28, 7, 2);
      done(g, "#fff", 2.2);
      face(g, -99, q, false, 1, 3);
      curve(g, "M0 -93Q-6 -97 -12 -90Q-6 -88 0 -90Q6 -88 12 -90Q6 -97 0 -93Z", 0, 0, "#6b4226", 1.8);
      break;
    }
    case "cora": {
      const skin = "#8a5638";
      legs(g, 24, 6, skin, "#c93a5c", 6);
      g.translate(sway * 0.5, 0);
      curve(
        g,
        "M-10 -84Q-13 -62 -9 -56Q-22 -36 -23 -20Q0 -13 23 -20Q22 -36 9 -56Q13 -62 10 -84Z",
        0,
        0,
        "#25a0a0",
        2.6,
      );
      curve(g, "M-19 -26Q0 -19 19 -26", 0, 0, null, 2, "#bff0ea");
      arm(g, [-11, -80, -24, -68, -14, -56], "#25a0a0", skin, 7);
      arm(g, [11, -80, 26, -78, 27 + sway, -96], "#25a0a0", skin, 7);
      curve(g, "M-10 -84Q0 -78 10 -84L9 -76Q0 -71 -9 -76ZM6 -77L14 -50L7 -48L2 -76Z", 0, 0, "#ffd24d", 2.2);
      curve(g, "M-15 -104Q-20 -88 -12 -84Q0 -80 12 -84Q20 -88 15 -104Z", 0, 0, "#2a1a24", 2.4);
      oval(g, 0, -99, 14, 15);
      done(g, skin, 2.3);
      curve(g, "M-27 -108Q0 -101 27 -108Q15 -114 13 -125Q0 -131 -13 -125Q-15 -114 -27 -108Z", 0, 0, "#c93a5c", 2.6);
      curve(g, "M-13.500 -114Q0 -110 13.500 -114", 0, 0, null, 3, "#ffd24d");
      curve(g, "M12 -116Q26 -120 24 -136Q14 -132 11 -118Z", 0, 0, "#fff", 2.2);
      face(g, -96, q, false, 0.92, 4);
      for (const x of [-14.5, 14.5]) {
        oval(g, x, -91, 2.4);
        done(g, C.gold, 1.4);
      }
      break;
    }
    case "linus": {
      const skin = "#c98a5e";
      legs(g, 44, 8, "#7a5a3c", "#2f2430", 6);
      g.translate(sway * 0.5, 0);
      curve(g, "M-14 -86Q-17 -60 -15 -40L15 -40Q17 -60 14 -86Z", 0, 0, "#9a7148", 2.6);
      curve(g, "M-6 -87L0 -62L6 -87Z", 0, 0, "#fff", 2);
      curve(g, "M0 -82L-8 -87L-8 -77ZM0 -82L8 -87L8 -77Z", 0, 0, "#3f74c9", 1.8);
      line(g, [0, -62, 0, -42], C.ink, 2);
      arm(g, [-15, -80, -23, -62, -20, -45], "#9a7148", skin, 8);
      arm(g, [15, -80, 25, -66, 14, -58], "#9a7148", skin, 8);
      box(g, 6, -62, 8, 10, 1);
      done(g, "#fff8e6", 1.6);
      oval(g, 0, -103, 14.5, 16);
      done(g, skin, 2.3);
      curve(
        g,
        "M-15 -102Q-21 -112 -14 -117Q-15 -125 -5 -122Q0 -130 7 -122Q17 -125 15 -115Q21 -110 15 -102Q12 -112 4 -112Q-9 -110 -15 -102Z",
        0,
        0,
        "#3a2620",
        2.2,
      );
      face(g, -101, q, true, 0.95, 5);
      break;
    }
    case "pip": {
      const skin = "#b77a50";
      for (const x of [-6, 6]) {
        box(g, x - 5, -20, 10, 18, 3);
        done(g, "#ffc928", 2.2);
        curve(
          g,
          `M${x > 0 ? 3 : -3} -4Q${x > 0 ? 12 : -12} -5 ${x > 0 ? 11 : -11} 0L${x > 0 ? 1 : -1} 0Z`,
          0,
          0,
          "#ffc928",
          2,
        );
        g.beginPath();
        for (let i = 0; i < 10; i++)
          g.lineTo(
            x + Math.cos(i * 0.628 - 1.57) * (i % 2 ? 1.6 : 3.7),
            -13 + Math.sin(i * 0.628 - 1.57) * (i % 2 ? 1.6 : 3.7),
          );
        g.closePath();
        g.fillStyle = "#e5484d";
        g.fill();
      }
      g.translate(sway * 0.6, 0);
      curve(g, "M-12 -54Q-16 -36 -14 -19L14 -19Q16 -36 12 -54Z", 0, 0, "#e9f0f6", 2.4);
      curve(g, "M-9 -44L9 -44L13 -18L-13 -18Z", 0, 0, "#4a79c4", 2.2);
      line(g, [-8, -44, -9, -54], "#4a79c4", 3.4);
      line(g, [8, -44, 9, -54], "#4a79c4", 3.4);
      arm(g, [-13, -49, -21, -38, -17, -28], "#e9f0f6", skin, 7);
      arm(g, [13, -49, 21, -38, 17, -28], "#e9f0f6", skin, 7);
      for (const [x, y] of [
        [-15, -66],
        [15, -66],
        [-13, -58],
        [13, -58],
      ]) {
        oval(g, x, y, 6);
        done(g, "#4a2a1c", 2);
      }
      oval(g, 0, -67, 15, 14.5);
      done(g, skin, 2.3);
      curve(g, "M-16 -72Q-15 -91 0 -91Q15 -91 16 -72Q0 -79 -16 -72Z", 0, 0, "#d8434e", 2.4);
      oval(g, 0, -91, 4.4);
      done(g, "#fff3d6", 2);
      face(g, -65, q, false, 0.95, 6);
      break;
    }
    case "anton": {
      const skin = "#f1c7a4";
      for (const x of [-6, 6]) {
        box(g, x - 4, -66, 8, 40, 2);
        done(g, "#4a5478", 2.2);
        box(g, x - 4.4, -32, 8.8, 28, 3);
        done(g, "#d8434e", 2.2);
        g.beginPath();
        g.ellipse(x + (x > 0 ? 5 : -5), -3.5, 10, 4, 0, 0, 7);
        done(g, "#d8434e", 2.2);
      }
      g.translate(sway * 0.6, 0);
      curve(g, "M-12 -112Q-15 -84 -12 -62L12 -62Q15 -84 12 -112Z", 0, 0, "#3f74a8", 2.6);
      for (const y of [-102, -92, -82, -72]) line(g, [-12, y, 12, y], "#dcecf6", 3);
      arm(g, [-13, -107, -24, -86, -19, -66], "#3f74a8", "#4a8f6a", 7);
      arm(g, [13, -107, 25, -96, 30, -116 + sway * 2], "#3f74a8", skin, 7);
      oval(g, 0, -130, 13, 16);
      done(g, skin, 2.3);
      curve(
        g,
        "M-12 -126Q-14 -112 -6 -106Q0 -101 6 -106Q14 -112 12 -126Q8 -119 0 -119Q-8 -119 -12 -126Z",
        0,
        0,
        "#f4f1f7",
        2.2,
      );
      curve(
        g,
        "M-13 -132Q-21 -138 -16 -145Q-13 -154 -4 -150Q2 -157 9 -150Q18 -150 15 -141Q19 -136 13 -131Q9 -141 0 -141Q-9 -141 -13 -132Z",
        0,
        0,
        "#f4f1f7",
        2.2,
      );
      face(g, -131, { ...q, talk: false }, false, 0.9, 7);
      curve(g, "M-4 -118Q0 -114 4 -118", 0, 0, null, 2);
      break;
    }
    case "cat": {
      curve(g, "M14 -6Q30 -8 25 -26", 0, 0, null, 9);
      curve(g, "M14 -6Q30 -8 25 -26", 0, 0, null, 5, "#8d8aa3");
      curve(g, "M-14 0Q-17 -26 0 -28Q17 -26 15 0Z", 0, 0, "#8d8aa3", 2.4);
      poly(g, [-13, -34, -13, -47, -4, -41]);
      done(g, "#8d8aa3", 2.2);
      poly(g, [13, -34, 13, -47, 4, -41]);
      done(g, "#8d8aa3", 2.2);
      oval(g, 0, -31, 15, 12);
      done(g, "#8d8aa3", 2.4);
      face(g, -32, q, false, 0.8, 8);
      for (const s of [-1, 1]) line(g, [s * 9, -26, s * 19, -28], C.ink, 1.3);
      oval(g, 0, -13, 6, 7);
      done(g, "#d9d6e6", 0);
      break;
    }
  }
  g.restore();
};
