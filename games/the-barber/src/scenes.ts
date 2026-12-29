// The shop with its mirror, the things on the shelf, and the places where people go afterwards.
import { C, box, curve, done, line, oval, poly, rod, spot, words, type G } from "./brush.ts";
import type { Place, Thing } from "./customers.ts";
import { blend, person } from "./draw.ts";
import { F, TOP, grow } from "./rules.ts";
export const W = 360,
  H = 440,
  /** The glass. */
  GLASS = [14, 10, 332, 362] as const;
const fill = (g: G, c: string | [string, string], x = 0, y = 0, w = W, h = H) => {
  if (typeof c === "string") g.fillStyle = c;
  else {
    const q = g.createLinearGradient(0, y, 0, y + h);
    q.addColorStop(0, c[0]);
    q.addColorStop(1, c[1]);
    g.fillStyle = q;
  }
  g.fillRect(x, y, w, h);
};
const flake = (g: G, x: number, y: number, r: number) => {
  oval(g, x, y, r);
  done(g, "#fff", 0);
};
const house = (g: G, x: number, y: number, w: number, h: number, c: string, lit = false) => {
  box(g, x, y, w, h, 2);
  done(g, c, 2.6);
  poly(g, [x - 7, y + 2, x + w / 2, y - w * 0.42, x + w + 7, y + 2]);
  done(g, blend(c, "#5a1f2c", 0.55), 2.6);
  for (const u of [0.18, 0.6]) {
    box(g, x + w * u, y + 14, w * 0.24, 16, 2);
    done(g, lit ? "#ffe28a" : "#bfe3f0", 2);
  }
};

/** What doesn't move in the shop. out: the weather in the window. */
export const shop = (g: G, out: "sun" | "snow" | "wind" | "rain") => {
  fill(g, "#a8443f");
  for (let x = -10; x < W + 20; x += 24) fill(g, "#b9524b", x, 0, 12, H);
  /* the glass */
  const [x, y, w, h] = GLASS;
  box(g, x - 8, y - 6, w + 16, h + 14, 26);
  done(g, "#e0a63c", 3);
  box(g, x, y, w, h, 18);
  done(g, "#bfe0dc", 3);
  g.save();
  g.clip();
  fill(g, ["#cfe9e2", "#a9d3cf"], x, y, w, h);
  for (let i = 0; i < 12; i++) fill(g, "rgba(255,255,255,.16)", x + i * 32, y, 14, h);
  /* a window behind the customer, with the weather */
  box(g, 262, 34, 70, 88, 6);
  done(g, out === "snow" ? "#c4d6e8" : out === "rain" ? "#8fa3b5" : "#9fdcf5", 3);
  g.save();
  g.clip();
  curve(g, "M255 104Q280 92 300 104T340 100V130H255Z", 0, 0, out === "snow" ? "#fff" : "#7cbf6a", 2);
  if (out === "sun") {
    oval(g, 316, 52, 11);
    done(g, "#ffd84d", 2);
  }
  if (out === "wind") {
    line(g, [290, 118, 290, 58], "#6b4a33", 4);
    curve(g, "M290 58Q306 52 318 60L318 74Q304 66 290 72Z", 0, 0, "#ff7a4a", 2);
    for (const q of [48, 86]) line(g, [266, q, 284, q - 3], "#fff", 2);
  }
  if (out === "snow") for (let i = 0; i < 12; i++) flake(g, 264 + spot(i, 1) * 66, 38 + spot(i, 2) * 80, 2);
  if (out === "rain")
    for (let i = 0; i < 12; i++)
      line(
        g,
        [264 + spot(i, 1) * 66, 38 + spot(i, 2) * 70, 261 + spot(i, 1) * 66, 48 + spot(i, 2) * 70],
        "#dff2ff",
        1.6,
      );
  g.restore();
  line(g, [297, 36, 297, 120], "#fff", 4);
  line(g, [264, 78, 330, 78], "#fff", 4);
  box(g, 262, 34, 70, 88, 6);
  g.strokeStyle = C.ink;
  g.lineWidth = 3;
  g.stroke();
  /* a shelf with bottles */
  box(g, 34, 86, 62, 7, 2);
  done(g, C.wood, 2.4);
  for (const [i, c] of ["#e85d75", "#4aa3c9", "#f0b93a"].entries()) {
    box(g, 40 + i * 18, 62 + (i % 2) * 6, 12, 24 - (i % 2) * 6, 3);
    done(g, c, 2.2);
    box(g, 43 + i * 18, 56 + (i % 2) * 6, 6, 7, 1);
    done(g, "#fff", 2);
  }
  g.restore();
  /* the shelf below the mirror */
  box(g, -6, 378, W + 12, 70, 0);
  done(g, "#c98a4c", 3);
  box(g, -6, 424, W + 12, 30, 0);
  done(g, "#8a5530", 3);
  line(g, [20, 396, 130, 396], "#b9783f", 2);
  line(g, [200, 412, 330, 412], "#b9783f", 2);
};
/** Light on the glass, and fingers to measure with: they begin where the hair begins. */
export const glass = (g: G) => {
  const [x, y, w, h] = GLASS;
  g.save();
  box(g, x, y, w, h, 18);
  g.clip();
  g.globalAlpha = 0.13;
  poly(g, [x + 40, y, x + 90, y, x - 20, y + h * 0.8, x - 70, y + h * 0.8]);
  done(g, "#fff", 0);
  poly(g, [x + 110, y, x + 124, y, x + 14, y + h * 0.8, x, y + h * 0.8]);
  done(g, "#fff", 0);
  g.globalAlpha = 1;
  for (let i = 0; i <= 10; i++) {
    line(g, [x + 3, TOP + i * F, x + (i % 5 ? 10 : 14), TOP + i * F], C.ink, 2.4);
    if (i) words(g, `${i}`, x + 20 + (i % 5 ? 0 : 3), TOP + i * F + 4.5, 13, C.ink, 0);
  }
  g.restore();
};
/** The tea: hot 1 to 0. */
export const tea = (g: G, x: number, y: number, hot: number, time: number) => {
  curve(g, "M16 -16C32 -18 32 6 12 4", x, y, null, 5);
  curve(g, "M-20 -20H20C20 4 12 12 0 12C-12 12 -20 4 -20 -20Z", x, y, "#fff", 3);
  oval(g, x, y - 20, 20, 5.5);
  done(g, blend("#8f6a4c", "#c9702e", hot), 3);
  line(g, [x - 13, y - 6, x + 13, y - 6], "#e85d75", 3);
  oval(g, x, y + 13, 27, 4.5);
  done(g, "#fff", 2.6);
  if (hot <= 0) return;
  for (let i = -1; i <= 1; i++) {
    g.globalAlpha = hot * 0.75;
    g.beginPath();
    for (let s = 0; s <= 10; s++) {
      const q = y - 27 - s * 2.4 * (0.5 + hot / 2);
      g.lineTo(x + i * 10 + Math.sin(s * 0.7 - time * 3 + i) * 3, q);
    }
    g.strokeStyle = "#fff";
    g.lineWidth = 3.4;
    g.lineCap = "round";
    g.stroke();
  }
  g.globalAlpha = 1;
};
/** The things on the shelf, standing at x, 412. */
export const thing = (g: G, t: Thing, x: number, y = 414) => {
  g.save();
  g.translate(x, y);
  const card = (w: number, h: number, c = "#fffaf0") => {
    box(g, -w / 2, -h, w, h, 3);
    done(g, c, 2.6);
  };
  switch (t.icon) {
    case "photo":
    case "wallet": {
      if (t.icon === "wallet") {
        box(g, -30, -34, 60, 38, 5);
        done(g, "#7a4b2c", 2.6);
        line(g, [0, -34, 0, 4], C.ink, 2);
      }
      const w = t.icon === "wallet" ? 26 : 44,
        h = t.icon === "wallet" ? 30 : 52,
        dx = t.icon === "wallet" ? 14 : 0;
      g.translate(dx, 0);
      box(g, -w / 2, -h, w, h, 3);
      done(g, "#fff", 2.6);
      if (t.photo) portrait(g, t, -w / 2 + 3, -h + 3, w - 6, h - 8);
      break;
    }
    case "paper":
      g.rotate(-0.05);
      card(42, 52);
      for (let i = 0; i < 5; i++)
        line(g, [-14, -43 + i * 8, i === 4 ? 2 : 14, -43 + i * 8], i ? "#9aa3b5" : "#e2483d", i ? 2.4 : 4);
      break;
    case "news":
      card(56, 42, "#f3efe4");
      words(g, "NEWS", 0, -27, 15, C.ink, 0);
      for (let i = 0; i < 3; i++) line(g, [-22, -20 + i * 7, -3, -20 + i * 7], "#8d8a94", 2.2);
      box(g, 3, -22, 20, 17, 1);
      done(g, "#b7c4d4", 1.6);
      break;
    case "snips":
      line(g, [-14, -4, 12, -40], "#aab4c4", 5);
      line(g, [14, -4, -12, -40], "#ccd5e2", 5);
      for (const s of [-1, 1]) {
        oval(g, s * 16, -4, 9);
        g.strokeStyle = C.ink;
        g.lineWidth = 7.5;
        g.stroke();
        g.strokeStyle = "#e85d75";
        g.lineWidth = 3.6;
        g.stroke();
      }
      break;
    case "flake":
      card(44, 46, "#7fa9cf");
      for (let i = 0; i < 9; i++) flake(g, -17 + spot(i, 4) * 34, -41 + spot(i, 5) * 34, 2.6);
      curve(g, "M-20 -4Q-4 -14 20 -6V-2H-20Z", 0, 0, "#fff", 0);
      break;
    case "box":
      box(g, -22, -22, 44, 24, 4);
      done(g, "#7d3f9c", 2.6);
      curve(g, "M-22 -22L-17 -42H17L22 -22Z", 0, 0, "#9a5cbb", 2.6);
      oval(g, 0, -14, 6);
      done(g, "#ffd23d", 2.4);
      break;
    case "rings":
      box(g, -24, -18, 48, 20, 6);
      done(g, "#c2354f", 2.6);
      for (const s of [-1, 1]) {
        oval(g, s * 9, -24, 10);
        g.strokeStyle = C.ink;
        g.lineWidth = 7.5;
        g.stroke();
        g.strokeStyle = "#ffd23d";
        g.lineWidth = 3.6;
        g.stroke();
      }
      break;
    case "goggles":
      line(g, [-34, -18, 34, -18], "#e2483d", 6);
      for (const s of [-1, 1]) {
        oval(g, s * 15, -16, 14, 11);
        done(g, "#58c4ea", 3.4);
        oval(g, s * 15 - 4, -20, 4, 2.6);
        done(g, "#e2f8ff", 0);
      }
      break;
    case "map":
      curve(g, "M-26 -40L-9 -46L9 -40L26 -46V-2L9 4L-9 -2L-26 4Z", 0, 0, "#f0dba6", 2.6);
      line(g, [-16, -30, -6, -22, 4, -28, 10, -14], "#c2354f", 2.6);
      line(g, [8, -18, 16, -10], "#c2354f", 3.4);
      line(g, [16, -18, 8, -10], "#c2354f", 3.4);
      break;
    case "seeds":
      curve(g, "M-18 2V-34Q0 -42 18 -34V2Z", 0, 0, "#e9b13b", 2.6);
      oval(g, 0, -18, 10);
      done(g, "#6b3d22", 2.2);
      for (let i = 0; i < 8; i++) {
        oval(g, Math.cos(i * 0.785) * 12, -18 + Math.sin(i * 0.785) * 12, 4);
        done(g, "#ffe05e", 1.4);
      }
      for (const a of [-26, 24, 30]) {
        oval(g, a, 0, 4, 2.4, 0.5);
        done(g, "#4a3a3a", 1.4);
      }
      break;
    case "pick":
      curve(g, "M0 0C-14 -16 -22 -34 0 -36C22 -34 14 -16 0 0Z", 0, 0, "#e85d75", 3);
      words(g, "♪", 0, -14, 19, "#fff", 0);
      break;
    case "bowler":
      curve(g, "M-22 -10C-24 -46 24 -46 22 -10Z", 0, 0, "#3a3440", 3);
      curve(g, "M-36 -9Q0 -20 36 -9Q32 3 0 1Q-32 3 -36 -9Z", 0, 0, "#4a4452", 3);
      break;
    case "hat":
      curve(g, "M-26 -8C-28 -50 28 -50 26 -8Z", 0, 0, "#e8b23c", 3);
      box(g, -29, -13, 58, 14, 6);
      done(g, "#c9922c", 3);
      oval(g, 0, -42, 7);
      done(g, "#f5dfae", 2.6);
      break;
    case "vane":
      card(48, 52, "#9fdcf5");
      line(g, [0, -4, 0, -38], C.ink, 3);
      line(g, [-16, -30, 16, -30], "#c2354f", 4);
      curve(g, "M12 -38L22 -30L12 -22Z", 0, 0, "#c2354f", 2);
      line(g, [-22, -44, -10, -44], "#fff", 2.6);
      line(g, [-22, -16, -12, -16], "#fff", 2.6);
      break;
    case "can":
      curve(g, "M-16 -30H14V2H-16Z", 0, 0, "#4aa3c9", 3);
      line(g, [14, -8, 32, -28], C.ink, 8);
      line(g, [14, -8, 32, -28], "#4aa3c9", 3.6);
      line(g, [27, -33, 37, -24], C.ink, 6);
      curve(g, "M-14 -30C-12 -48 12 -48 12 -30", 0, 0, null, 4);
      break;
    case "bowl":
      curve(g, "M-30 -22H30C28 -2 16 2 0 2C-16 2 -28 -2 -30 -22Z", 0, 0, "#f4f1ea", 3);
      oval(g, 0, -22, 30, 7);
      done(g, "#8fbf4a", 3);
      line(g, [12, -22, 26, -44], "#aab4c4", 5);
      break;
    case "shoes":
      for (const s of [0, 1]) curve(g, "M-28 0V-20H-12C-8 -10 6 -10 12 -2V2H-28Z", s * 20 - 2, -s * 5, "#c2354f", 2.8);
      break;
  }
  g.restore();
};
/** Somebody in a photo, or in stone. */
export const portrait = (g: G, t: Thing, x: number, y: number, w: number, h: number, look = t.photo?.look) => {
  const p = t.photo!;
  if (!look) return;
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  fill(g, p.stone ? ["#a9d9f0", "#dff2ea"] : ["#ffe6b8", "#f7c98a"], x, y, w, h);
  const k = Math.max(w / 250, h / 330);
  g.translate(x + w / 2 - 180 * k, y + h / 2 - 190 * k);
  g.scale(k, k);
  const head = grow(p.hair);
  Object.assign(head.way, p.way);
  for (const l of head.locks) l.cut = true;
  person(g, { look, h: head, wet: 0, mood: "calm", time: 0, hat: p.hat, stone: p.stone, blow: p.wind });
  g.restore();
};
/** A thing held up to be looked at: a photo or something to read. */
export const show = (g: G, t: Thing, u: number) => {
  const k = 0.8 + 0.2 * Math.min(1, u);
  g.save();
  g.globalAlpha = Math.min(1, u * 1.5);
  fill(g, "rgba(24,12,36,.55)");
  g.translate(180, 196);
  g.scale(k, k);
  g.rotate(-0.02);
  if (t.photo) {
    box(g, -122, -166, 244, 326, 6);
    done(g, "#fffaf0", 3);
    portrait(g, t, -110, -154, 220, 290);
    words(g, t.name, 0, 153, 16, C.ink, 0);
  } else if (t.paper) {
    const h = 74 + t.paper.length * 34;
    box(g, -146, -h / 2, 292, h, 6);
    done(g, "#fffaf0", 3);
    t.paper.forEach((s, i) => {
      const big = i ? 20 : 23;
      g.font = `800 ${big}px 'Baloo 2'`;
      words(
        g,
        s,
        0,
        -h / 2 + 48 + i * 34,
        Math.min(big, (big * 262) / g.measureText(s).width),
        i ? C.ink : "#c2354f",
        0,
      );
    });
  }
  g.restore();
};

/* ---------- where they go ---------- */
export const rain = (g: G, time: number, n = 60, c = "rgba(214,238,255,.75)") => {
  g.beginPath();
  for (let i = 0; i < n; i++) {
    const x = spot(i, 1) * (W + 60),
      y = ((spot(i, 2) + time * (1.1 + spot(i, 3) * 0.5)) % 1) * (H + 40) - 20;
    g.moveTo(x, y);
    g.lineTo(x - 5, y + 18);
  }
  g.strokeStyle = c;
  g.lineWidth = 2.4;
  g.lineCap = "round";
  g.stroke();
};
const crowd = (g: G, c = "#2b1d3a") => {
  for (let i = 0; i < 9; i++) {
    oval(g, 20 + i * 41, 440 + spot(i, 1) * 8, 24, 26);
    done(g, c, 0);
  }
};
const curtain = (g: G) => {
  for (const s of [0, 1])
    for (let i = 0; i < 3; i++) {
      box(g, s ? W - 18 - i * 17 : i * 17, -6, 18, H + 10, 4);
      done(g, i % 2 ? "#b8243a" : "#d13a4c", 2.4);
    }
  for (let i = 0; i < 6; i++) {
    curve(g, "M0 0H62C62 30 0 30 0 0Z", i * 60, -4, i % 2 ? "#b8243a" : "#d13a4c", 2.4);
  }
};
const bunting = (g: G, y: number) => {
  g.beginPath();
  g.moveTo(0, y);
  g.quadraticCurveTo(180, y + 46, 360, y);
  g.strokeStyle = C.ink;
  g.lineWidth = 2.6;
  g.stroke();
  for (let i = 0; i < 9; i++) {
    const u = (i + 0.5) / 9,
      q = y + 46 * 2 * u * (1 - u);
    poly(g, [u * 360 - 11, q, u * 360 + 11, q, u * 360, q + 24]);
    done(g, ["#ffc928", "#e85d75", "#58c4ea", "#7ccf6a"][i % 4], 2.2);
  }
};
export const place = (g: G, w: Place, time: number) => {
  switch (w) {
    case "home":
      fill(g, "#f0cf9c");
      for (let x = 0; x < W; x += 30) for (let y = 14; y < 300; y += 36) flake(g, x + ((y / 36) % 2) * 15, y, 3);
      box(g, 22, 40, 74, 92, 4);
      done(g, "#9fdcf5", 4);
      line(g, [59, 42, 59, 130], "#fff", 4);
      box(g, 272, 48, 62, 50, 4);
      done(g, "#7ccf9a", 4);
      box(g, -6, 326, W + 12, 120, 0);
      done(g, "#b8623f", 3);
      break;
    case "snow":
      fill(g, ["#8fb4d8", "#dfeaf5"]);
      house(g, 14, 170, 78, 110, "#d98a5a", true);
      house(g, 268, 150, 84, 130, "#7f9ac0", true);
      curve(g, "M-10 280Q90 250 180 276T370 268V450H-10Z", 0, 0, "#fff", 3);
      break;
    case "party":
      fill(g, ["#4a2c6a", "#8a3f6e"]);
      for (let i = 0; i < 14; i++) {
        g.globalAlpha = 0.5 + 0.5 * Math.sin(time * 3 + i);
        oval(g, spot(i, 1) * W, 60 + spot(i, 2) * 200, 5);
        done(g, "#ffe28a", 0);
      }
      g.globalAlpha = 1;
      bunting(g, 14);
      box(g, -6, 372, W + 12, 80, 0);
      done(g, "#e9e2f5", 3);
      break;
    case "pool":
      fill(g, ["#48c4e8", "#1c7fb8"]);
      for (const x of [58, 302])
        for (let i = 0; i < 12; i++) {
          oval(g, x + Math.sin(time * 2 + i) * 3, 12 + i * 38, 9, 13);
          done(g, i % 2 ? "#fff" : "#e2483d", 2);
        }
      break;
    case "church":
      fill(g, ["#f7ead0", "#e3c99a"]);
      for (const x of [38, 256]) {
        curve(g, "M0 130V44C0 -12 66 -12 66 44V130Z", x, 60, "#8fd0ea", 4);
        line(g, [x + 33, 64, x + 33, 188], C.ink, 3);
        line(g, [x, 120, x + 66, 120], C.ink, 3);
        oval(g, x + 33, 92, 12);
        done(g, "#ffd23d", 2.6);
      }
      for (let i = 0; i < 12; i++)
        curve(g, "M0 3C-6 -4 6 -4 0 3Z", spot(i, 4) * W, ((spot(i, 5) + time * 0.12) % 1) * H, "#ff9db0", 5, "#ff9db0");
      break;
    case "office":
      fill(g, "#dfe5ee");
      box(g, 60, 16, 240, 300, 4);
      done(g, "#fff", 4);
      box(g, 14, 34, 36, 48, 3);
      done(g, "#ffe9a8", 2.6);
      box(g, -6, 392, W + 12, 60, 0);
      done(g, "#8a97b0", 3);
      break;
    case "school":
      fill(g, "#e9d9b0");
      box(g, 26, 26, 308, 170, 6);
      done(g, "#2f6b4f", 5);
      words(g, "2 + 2 = 5?", 84, 66, 22, "#e6f5ea", 0);
      words(g, "7 x 8", 292, 66, 22, "#e6f5ea", 0);
      box(g, -6, 392, W + 12, 60, 0);
      done(g, C.wood, 3);
      break;
    case "lighthouse":
      fill(g, ["#3b3f7a", "#f08a5a"]);
      curve(
        g,
        "M-10 330Q30 318 70 330T150 330T230 330T310 330T390 330V450H-10Z",
        0,
        Math.sin(time * 2) * 3,
        "#2f5f8f",
        3,
      );
      for (let i = 0; i < 6; i++) {
        const x = ((spot(i, 1) + time * 0.9) % 1.3) * 460 - 60,
          y = 40 + i * 48;
        line(g, [x, y, x + 34, y + 3], "rgba(255,255,255,.6)", 3);
      }
      curve(g, "M0 0H52L44 16H8Z", 280, 312 + Math.sin(time * 2) * 3, "#f4f1ea", 2.6);
      poly(g, [306, 308 + Math.sin(time * 2) * 3, 306, 280, 326, 304]);
      done(g, "#fff", 2.4);
      rod(g, [-4, 404, 364, 404], "#e2483d", 6);
      for (let x = 20; x < 360; x += 40) rod(g, [x, 404, x, 444], "#e2483d", 4);
      break;
    case "sun":
      fill(g, ["#8fdcf5", "#ffe9a8"]);
      oval(g, 86, 70, 30);
      done(g, "#ffd23d", 3);
      curve(g, "M30 330Q180 262 340 330V450H20Z", 0, 0, "#7ccf6a", 3);
      house(g, 236, 200, 62, 80, "#e8b27a");
      curtain(g);
      break;
    case "rain":
      fill(g, ["#3a4664", "#6b7894"]);
      curve(g, "M30 330Q180 262 340 330V450H20Z", 0, 0, "#4f7a5a", 3);
      house(g, 236, 200, 62, 80, "#8a7a74", true);
      curtain(g);
      break;
    case "stage":
      fill(g, ["#5a3f8a", "#c98a6a"]);
      box(g, -6, 350, W + 12, 100, 0);
      done(g, "#a86a3c", 3);
      curve(g, "M66 120V70H84V88H104V70H122V88H142V70H160V120Z", 76, 60, "#8f86a8", 3);
      curtain(g);
      break;
    case "kitchen":
      fill(g, "#dff0ea");
      for (let x = 0; x < W; x += 40)
        for (let y = 0; y < 330; y += 40) if ((x + y) % 80) fill(g, "#cbe5dc", x, y, 40, 40);
      box(g, 20, 70, 320, 8, 2);
      done(g, C.wood, 2.6);
      for (const [i, c] of ["#c2354f", "#e8b23c", "#4aa3c9"].entries()) {
        box(g, 32 + i * 32, 44, 24, 26, 3);
        done(g, c, 2.6);
      }
      break;
    case "fountain":
      fill(g, ["#8fd4f2", "#e8f7ee"]);
      for (const [i, c] of ["#f0c77a", "#e8937a", "#a9c4e0"].entries()) house(g, 6 + i * 122, 200, 100, 120, c);
      box(g, -6, 372, W + 12, 80, 0);
      done(g, "#4aa8d8", 3);
      break;
    case "feast":
      fill(g, ["#7f93ad", "#b8c6d2"]);
      house(g, 4, 190, 92, 130, "#e8937a", true);
      house(g, 262, 180, 96, 140, "#f0c77a", true);
      box(g, -6, 340, W + 12, 110, 0);
      done(g, "#8a8f9c", 3);
      bunting(g, 14);
      break;
  }
};
/** What is in front of them there. */
export const before = (g: G, w: Place, time: number, wet: boolean) => {
  if (w === "snow")
    for (let i = 0; i < 46; i++)
      flake(
        g,
        (spot(i, 1) * W + Math.sin(time + i) * 10 + W) % W,
        ((spot(i, 2) + time * (0.08 + spot(i, 3) * 0.06)) % 1) * H,
        1.8 + spot(i, 4) * 2.4,
      );
  if (w === "pool") {
    fill(g, "rgba(40,150,210,.24)");
    for (let i = 0; i < 16; i++) {
      oval(g, spot(i, 1) * W, H - ((spot(i, 2) + time * (0.16 + spot(i, 3) * 0.2)) % 1) * (H + 30), 3 + spot(i, 4) * 6);
      g.strokeStyle = "rgba(255,255,255,.85)";
      g.lineWidth = 2;
      g.stroke();
    }
  }
  if (w === "home") {
    box(g, 60, 400, 240, 50, 4);
    done(g, "#f3efe4", 3);
    line(g, [180, 402, 180, 446], "#b9b3a4", 2.4);
    for (let i = 0; i < 4; i++)
      for (const x of [76, 196]) line(g, [x, 412 + i * 9, x + 88, 412 + i * 9], "#a7a2ae", 2.4);
  }
  if (w === "kitchen") {
    curve(g, "M90 362H270C264 412 230 424 180 424C130 424 96 412 90 362Z", 0, 0, "#f4f1ea", 3);
    oval(g, 180, 362, 90, 15);
    done(g, "#8fbf4a", 3);
    for (const x of [150, 206]) {
      oval(g, x, 362, 5);
      done(g, "#5f9a3a", 2);
    }
  }
  if (w === "sun" || w === "stage") crowd(g);
  if (w === "rain") {
    rain(g, time, 90);
    crowd(g);
  }
  if (w === "fountain" || w === "feast")
    rain(g, time, w === "feast" ? 70 : 54, w === "feast" ? undefined : "rgba(120,200,240,.9)");
  if (wet && w === "fountain")
    for (const x of [30, 330]) curve(g, "M0 0C-6 -60 -26 -60 -30 -6", x + (x > 180 ? 30 : 0), 400, null, 5, "#bfe8fa");
};
