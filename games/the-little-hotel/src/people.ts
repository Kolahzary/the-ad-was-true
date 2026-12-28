// Everybody in the house. Drawn standing on 0,0, about 60 high.
import { C, box, curve, done, line, oval, poly, type G } from "./brush";
import type { Item, Need, Who } from "./rules";

const SKIN = ["#ffd9b8", "#e8a878", "#b87848", "#8a5230", "#f5c49c", "#6b3f26"],
  HAIR = ["#4a2c20", "#1f1822", "#a8622c", "#d9a441", "#6e6a78", "#7c2f28"];
export type Mood = "calm" | "glad" | "cross" | "sleep" | "shock";
export interface Look {
  mood: Mood;
  /** -1 looks left, 1 right. */
  face: number;
  /** Walking: how far, for the legs. Not walking: 0. */
  step: number;
  time: number;
  /** Which skin and hair. */
  id: number;
}
const face = (g: G, y: number, r: number, l: Look, skin: string, blink: boolean) => {
  oval(g, 0, y, r, r * 0.96);
  done(g, skin);
  const x = l.face * r * 0.22,
    e = r * 0.36;
  g.fillStyle = "rgba(230,90,80,.3)";
  for (const s of [-1, 1]) {
    oval(g, x + s * r * 0.56, y + r * 0.3, r * 0.17, r * 0.12);
    g.fill();
  }
  if (l.mood === "sleep" || blink || l.mood === "glad")
    for (const s of [-1, 1]) {
      g.beginPath();
      const up = l.mood === "glad" ? 1 : -1;
      g.arc(x + s * e, y + up * 1.2, 2.3, up > 0 ? Math.PI : 0, up > 0 ? 0 : Math.PI);
      g.strokeStyle = C.ink;
      g.lineWidth = 1.7;
      g.stroke();
    }
  else
    for (const s of [-1, 1]) {
      oval(g, x + s * e, y, l.mood === "shock" ? 2.7 : 1.9, l.mood === "shock" ? 3.4 : 2.5);
      g.fillStyle = C.ink;
      g.fill();
      if (l.mood === "cross") line(g, [x + s * e * 0.4, y - 3.2, x + s * e * 1.7, y - 5.4], C.ink, 1.9);
    }
  const my = y + r * 0.5;
  g.beginPath();
  if (l.mood === "cross") g.arc(x, my + 3, 3.4, Math.PI * 1.15, Math.PI * 1.85);
  else if (l.mood === "shock") g.ellipse(x, my + 1, 2.2, 3, 0, 0, 7);
  else if (l.mood === "sleep") g.ellipse(x, my, 1.5, 1.3, 0, 0, 7);
  else g.arc(x, my - 2.6, l.mood === "glad" ? 4.2 : 3.2, 0.25, Math.PI - 0.25);
  g.strokeStyle = C.ink;
  g.lineWidth = 1.8;
  g.lineCap = "round";
  if (l.mood === "shock") {
    g.fillStyle = "#7a2333";
    g.fill();
  }
  g.stroke();
};
const legs = (g: G, l: Look, c: string, shoe: string, y = -13) => {
  const s = l.step ? Math.sin(l.step) : 0;
  for (const k of [-1, 1]) {
    const x = k * 4.4 + (l.step ? s * k * 5 * (l.face || 1) : 0),
      up = l.step ? Math.max(0, Math.cos(l.step) * k) * 3.4 : 0;
    line(g, [k * 3.6, y, x, -2 - up], C.ink, 8.6);
    line(g, [k * 3.6, y, x, -2.6 - up], c, 5);
    oval(g, x + l.face * 1.6, -1.6 - up, 4.4, 2.6);
    done(g, shoe, 1.7);
  }
};
const torso = (g: G, c: string, w = 11, top = -33, low = -10) => {
  g.beginPath();
  g.moveTo(-w * 0.72, top + 3);
  g.quadraticCurveTo(0, top - 3, w * 0.72, top + 3);
  g.lineTo(w, low);
  g.quadraticCurveTo(0, low + 3, -w, low);
  g.closePath();
  done(g, c);
};
const arm = (g: G, x0: number, y0: number, x1: number, y1: number, c: string, skin: string) => {
  line(g, [x0, y0, x1, y1], C.ink, 7.6);
  line(g, [x0, y0, x1, y1], c, 4.4);
  oval(g, x1, y1, 2.9);
  done(g, skin, 1.6);
};
export const skinOf = (id: number) => SKIN[id % 6];

/* ---------- things to carry ---------- */
/** In the middle of 0,0, about 20 big. */
export const thing = (g: G, i: Item | Need, k = 1) => {
  g.save();
  g.scale(k, k);
  if (i === "towel" || i === "sheets") {
    const c = i === "towel" ? [C.towel, "#8fd8f2", C.towel] : ["#fff", "#e8ecff", "#fff"];
    for (let n = 0; n < 3; n++) {
      box(g, -9.5, 3.4 - n * 5.6, 19, 5.6, 2.6);
      done(g, c[n], 1.7);
    }
    if (i === "towel") for (let n = 0; n < 3; n++) line(g, [5, 4.8 - n * 5.6, 5, 7.6 - n * 5.6], "#fff", 1.6);
    else {
      line(g, [-2, -8, -2, 9], "#ff9fc0", 2.2);
      line(g, [2, -8, 2, 9], "#ff9fc0", 2.2);
    }
  } else if (i === "dirty") {
    curve(g, "M-10 8C-13 0 -8 -3 -6 -5C-4 -10 2 -9 4 -6C10 -7 12 0 10 8Z", 0, 0, "#d8d2c4", 1.8);
    curve(g, "M-5 3Q-2 -2 2 1M3 5Q6 1 8 3", 0, 0, null, 1.4, "#9a917f");
    oval(g, -4, 5, 1.6);
    g.fillStyle = "#b08a5a";
    g.fill();
  } else if (i === "tea" || i === "milk") {
    if (i === "tea") {
      curve(g, "M7 -4C14 -5 14 5 6 4", 0, 0, null, 3.4);
      curve(g, "M-8 -6H8V2C8 8 4 9 0 9S-8 8 -8 2Z", 0, 0, "#fff", 1.8);
      oval(g, 0, -6, 8, 2.6);
      done(g, C.tea, 1.8);
    } else {
      curve(g, "M-6 -4H6V7Q6 9 4 9H-4Q-6 9 -6 7Z", 0, 0, "#fff", 1.8);
      line(g, [-3, 1, 0, 1], "#8fb3e8", 1.4);
      line(g, [-3, 5, 0, 5], "#8fb3e8", 1.4);
      box(g, -6.6, -7, 13.2, 3.6, 1.4);
      done(g, "#ff9fc0", 1.7);
      curve(g, "M-3 -7Q-2 -13 0 -13T3 -7Z", 0, 0, "#ffd9b0", 1.7);
    }
  } else if (i === "mop" || i === "flood") {
    if (i === "flood") {
      curve(g, "M0 -10C7 -1 8 3 6 6C4 10 -4 10 -6 6C-8 3 -7 -1 0 -10Z", 0, 0, C.water, 1.9);
      curve(g, "M-3 4Q-2 7 1 7", 0, 0, null, 1.8, "#fff");
    } else {
      line(g, [5, -12, -2, 4], C.ink, 4.4);
      line(g, [5, -12, -2, 4], C.woodL, 2);
      curve(g, "M-6 2L2 5L3 11Q-4 13 -11 9Z", 0, 0, "#e8ecff", 1.8);
      line(g, [-5, 6, -7, 9], "#9aa5cf", 1.3);
      line(g, [-1, 7, -2, 10.5], "#9aa5cf", 1.3);
    }
  } else if (i === "case") {
    curve(g, "M-4 -6V-10H4V-6", 0, 0, null, 2.6);
    box(g, -10, -6, 20, 14, 3);
    done(g, "#c9553a", 1.8);
    line(g, [-5, -5, -5, 7], "#7a2f22", 1.8);
    line(g, [5, -5, 5, 7], "#7a2f22", 1.8);
    oval(g, 0, 1, 2.4);
    done(g, C.gold, 1.2);
  } else {
    /* noise */
    line(g, [-4, 6, -4, -7, 7, -10, 7, 3], C.ink, 2.6);
    line(g, [-4, -6, 7, -9], C.ink, 4);
    oval(g, -7, 6, 4, 3);
    done(g, C.ink, 0);
    oval(g, 4, 3, 4, 3);
    done(g, C.ink, 0);
  }
  g.restore();
};

/* ---------- the porter ---------- */
export const porter = (g: G, l: Look, hold: Item[], does: string, up: number) => {
  const skin = SKIN[1],
    bob = l.step ? Math.abs(Math.sin(l.step)) * 1.6 : 0,
    f = l.face || 1;
  oval(g, 0, 0, 13, 3);
  g.fillStyle = "rgba(30,15,50,.3)";
  g.fill();
  legs(g, l, "#3a2a5c", "#1f1430");
  g.save();
  g.translate(0, -bob);
  torso(g, C.red);
  line(g, [0, -31, 0, -11], C.gold, 2);
  for (const y of [-28, -22, -16]) {
    oval(g, -3.4, y, 1.2);
    g.fillStyle = C.gold;
    g.fill();
    oval(g, 3.4, y, 1.2);
    g.fill();
  }
  for (const s of [-1, 1]) line(g, [s * 6, -31, s * 10, -29], C.gold, 3);
  face(g, -42, 11.6, l, skin, l.time % 3.4 < 0.12);
  curve(g, "M-10 -46Q-12 -53 -6 -54H6Q12 -53 10 -46Q0 -50 -10 -46Z", 0, 0, HAIR[0], 1.9);
  box(g, -8, -62, 16, 10, [3, 3, 1, 1]);
  done(g, C.red);
  line(g, [-7.5, -54, 7.5, -54], C.gold, 2.4);
  /* the hands: both in front when full, one waves the mop */
  const n = hold.length,
    work = up > 0 ? Math.sin(l.time * 16) * 4 : 0;
  if (!n && !up) {
    arm(g, -9, -28, -12 - (l.step ? Math.sin(l.step) * 4 : 0), -16, C.red, skin);
    arm(g, 9, -28, 12 + (l.step ? Math.sin(l.step) * 4 : 0), -16, C.red, skin);
  } else if (up && (does === "mop" || does === "bed" || does === "hush" || does === "fuse" || does === "cook")) {
    if (does === "mop") {
      g.save();
      g.translate(f * 12 + work, -12);
      g.scale(f, 1);
      line(g, [0, -22, 4, 8], C.ink, 4.6);
      line(g, [0, -22, 4, 8], C.woodL, 2.2);
      curve(g, "M-3 6L11 6L14 13H-6Z", 0, 0, "#e8ecff", 2);
      g.restore();
    }
    arm(g, -9, -28, f * 6 + work, does === "hush" ? -36 : -22, C.red, skin);
    arm(g, 9, -28, f * 14 + work, does === "hush" ? -44 : -24, C.red, skin);
  } else {
    let y = -14;
    const x = f * 3;
    hold.forEach((i, k) => {
      const one = i === "case" || i === "mop";
      if (one) {
        /* hangs from the hand, or over the shoulder */
        g.save();
        if (i === "mop") {
          g.translate(-f * 13, -30);
          g.scale(-f, 1);
          line(g, [6, 26, -2, -14], C.ink, 4.6);
          line(g, [6, 26, -2, -14], C.woodL, 2.2);
          curve(g, "M-9 -14H5L8 -23Q-2 -28 -12 -22Z", 0, 0, "#e8ecff", 2);
        } else {
          g.translate(k ? 17 : -17, -8);
          thing(g, i, 1.05);
        }
        g.restore();
        return;
      }
      g.save();
      g.translate(x, y);
      thing(g, i, 0.95);
      g.restore();
      y -= i === "tea" || i === "milk" ? 15 : 13;
    });
    const low = hold.some((i) => i !== "case" && i !== "mop");
    arm(g, -9, -28, low ? x - 10 : -13, low ? -9 : -17, C.red, skin);
    arm(g, 9, -28, low ? x + 10 : 13, low ? -9 : -17, C.red, skin);
  }
  g.restore();
};

/* ---------- the guests ---------- */
const one = (g: G, who: Who, l: Look, second = false) => {
  const skin = SKIN[(l.id * 5 + (second ? 2 : 0) + who.length) % 6],
    hair = HAIR[(l.id * 3 + who.length + (second ? 1 : 0)) % 6],
    bob = l.step ? Math.abs(Math.sin(l.step)) * 1.5 : Math.sin(l.time * 2 + l.id) * 0.5,
    f = l.face || 1,
    blink = (l.time + l.id * 1.3) % 3.8 < 0.12;
  oval(g, 0, 0, 13, 3);
  g.fillStyle = "rgba(30,15,50,.3)";
  g.fill();
  const suit = {
    tourist: ["#4aa66a", "#5a6db0"],
    hurry: ["#3f4a7a", "#3f4a7a"],
    quiet: ["#7d7894", "#5b5670"],
    music: ["#f2efe4", "#26344f"],
    family: ["#ef8f5a", "#3f6b8f"],
    granny: ["#9a6bc4", "#9a6bc4"],
    star: ["#d23a78", "#d23a78"],
    couple: second ? ["#f0b428", "#7a4a2c"] : ["#3f9fb5", "#3b3560"],
  }[who];
  const gown = who === "granny" || who === "star";
  legs(g, l, suit[1], who === "star" ? C.gold : "#3a2436");
  g.save();
  g.translate(0, -bob);
  /* what hangs behind */
  if (who === "tourist") {
    box(g, -f * 17 - 6, -36, 14, 24, 5);
    done(g, "#d9713a");
    box(g, -f * 17 - 5, -43, 12, 8, 4);
    done(g, "#7fb8d9");
  }
  if (gown) {
    g.beginPath();
    g.moveTo(-8, -31);
    g.quadraticCurveTo(0, -36, 8, -31);
    g.lineTo(14, -5);
    g.quadraticCurveTo(0, 0, -14, -5);
    g.closePath();
    done(g, suit[0]);
  } else torso(g, suit[0]);
  if (who === "hurry") {
    poly(g, [-4, -33, 4, -33, 0, -24]);
    done(g, "#fff", 1.4);
    poly(g, [-1.6, -32, 1.6, -32, 2.4, -22, 0, -19, -2.4, -22]);
    done(g, C.red, 1.2);
  }
  if (who === "music")
    for (const y of [-28, -22, -16]) line(g, [-8.5 - (y + 28) * 0.1, y, 8.5 + (y + 28) * 0.1, y], "#3f5fa8", 2.6);
  if (who === "quiet") {
    line(g, [0, -30, 0, -11], C.ink, 1.6);
    box(g, -7, -34, 14, 5, 2.5);
    done(g, "#b5534a", 1.6);
  }
  if (who === "granny") {
    curve(g, "M-10 -31Q0 -36 10 -31L13 -19Q0 -12 -13 -19Z", 0, 0, "#f0d9b8", 1.9);
    for (const x of [-8, -3, 3, 8]) line(g, [x, -16.5, x, -13], "#f0d9b8", 1.8);
  }
  /* hair behind the head */
  if (who === "star") curve(g, "M-12 -44C-18 -30 -14 -24 -8 -26H8C14 -24 18 -30 12 -44Z", 0, 0, "#f2c23c", 2);
  if (who === "family" || (who === "couple" && second))
    curve(g, "M-12 -44C-15 -32 -12 -27 -7 -28H7C12 -27 15 -32 12 -44Z", 0, 0, hair, 2);
  face(g, -42, 11.6, l, skin, blink);
  const cap = (c: string) =>
    curve(g, "M-11.500 -43C-13 -55 -5 -56 0 -56S13 -55 11.500 -43C7 -50 -7 -50 -11.500 -43Z", 0, 0, c, 2);
  if (who === "tourist") {
    cap("#e85a4a");
    curve(g, `M${f * 4} -50Q${f * 16} -52 ${f * 19} -46Q${f * 10} -47 ${f * 4} -46Z`, 0, 0, "#c73f33", 2);
  } else if (who === "hurry") {
    curve(g, "M-11 -44C-13 -56 0 -58 6 -54C13 -54 12 -47 11 -44C6 -50 -5 -51 -11 -44Z", 0, 0, hair, 2);
  } else if (who === "quiet") {
    curve(g, "M-9 -50C-9 -62 9 -62 9 -50Z", 0, 0, "#4a4660", 2);
    line(g, [-14, -49.5, 14, -49.5], C.ink, 5);
    line(g, [-13, -49.5, 13, -49.5], "#5f5a7c", 2.2);
    curve(
      g,
      `M${f * 2.4} -38Q${f * 2.4 - 6} -40 ${f * 2.4 - 8} -35Q${f * 2.4 - 3} -34 ${f * 2.4} -36Q${f * 2.4 + 3} -34 ${f * 2.4 + 8} -35Q${f * 2.4 + 6} -40 ${f * 2.4} -38Z`,
      0,
      0,
      "#8a8698",
      1.3,
    );
  } else if (who === "music") {
    cap(hair);
    curve(g, "M-13 -50C-14 -59 10 -62 14 -52C10 -47 -8 -47 -13 -50Z", 0, 0, "#c2405c", 2);
    line(g, [0, -59, 1, -62], C.ink, 2.4);
  } else if (who === "granny") {
    cap("#dcd8ea");
    oval(g, 0, -57, 5.6, 5);
    done(g, "#dcd8ea");
    for (const s of [-1, 1]) {
      oval(g, f * 2.5 + s * 4.6, -42, 3.8, 3.6);
      g.strokeStyle = "#7a5a2c";
      g.lineWidth = 1.5;
      g.stroke();
    }
  } else if (who === "star") {
    cap("#f2c23c");
    curve(g, "M-20 -48Q0 -56 20 -48Q12 -52 9 -60Q0 -64 -9 -60Q-12 -52 -20 -48Z", 0, 0, "#7a2f8a", 2);
    line(g, [-9, -53.5, 9, -53.5], C.gold, 2);
    if (l.mood !== "sleep")
      for (const s of [-1, 1]) {
        box(g, f * 2.5 + s * 4.8 - 4, -45, 8, 6, 2.6);
        done(g, "#241638", 1.2);
      }
  } else cap(hair);
  if (who === "family") {
    /* the baby in front */
    const cry = l.mood === "cross" || l.mood === "shock";
    curve(g, "M-8 -27H8V-16Q0 -9 -8 -16Z", 0, 0, "#8fd0c0", 1.8);
    oval(g, 0, -26, 6);
    done(g, skin, 1.8);
    line(g, [0, -32, 1, -34.5], hair, 1.8);
    if (cry) {
      oval(g, 0, -24, 2.2, 2.6);
      done(g, "#7a2333", 1);
      line(g, [-3.5, -28, -1.5, -27], C.ink, 1.2);
      line(g, [3.5, -28, 1.5, -27], C.ink, 1.2);
    } else {
      for (const s of [-1, 1]) line(g, [s * 2.6 - 1, -26, s * 2.6 + 1, -26], C.ink, 1.3);
      oval(g, 0, -23.2, 1.3, 1);
      done(g, "#ff9fc0", 1);
    }
    arm(g, -9, -29, -7, -16, suit[0], skin);
    arm(g, 9, -29, 7, -16, suit[0], skin);
  } else {
    const sw = l.step ? Math.sin(l.step) * 4 : 0,
      up = l.mood === "cross" ? 1 : 0,
      tap = up ? Math.sin(l.time * 9) * 2 : 0;
    if (who === "music") {
      arm(g, -f * 9, -28, f * 7, -30, suit[0], skin);
      g.save();
      g.translate(f * 10, -33);
      g.scale(f, 1);
      line(g, [-3, 0, 13, 0], C.ink, 6);
      line(g, [-3, 0, 13, 0], C.gold, 3);
      poly(g, [12, -2, 20, -6.5, 20, 6.5, 12, 2]);
      done(g, C.gold, 1.8);
      box(g, 2, -1, 7, 6, 2.5);
      g.strokeStyle = C.goldD;
      g.lineWidth = 2;
      g.stroke();
      g.restore();
      arm(g, f * 9, -28, f * 13, -28, suit[0], skin);
    } else {
      const c = who === "granny" ? "#f0d9b8" : suit[0];
      arm(g, -9, -28, up ? -14 : -12 - sw, up ? -21 : -16, c, skin);
      arm(g, 9, -28, up ? 13 : 12 + sw, up ? -34 + tap : -16, c, skin);
      if (who === "granny") {
        line(g, [f * 13, -17, f * 15, 0], C.ink, 4.4);
        line(g, [f * 13, -17, f * 15, 0], C.woodL, 2);
      }
      if (who === "hurry") {
        oval(g, up ? 13 : 12 + sw, up ? -36 + tap : -18, 3);
        done(g, C.gold, 1.4);
      }
    }
  }
  g.restore();
};
export const guest = (g: G, who: Who, l: Look) => {
  if (who !== "couple") return one(g, who, l);
  g.save();
  g.translate(-7, 0);
  one(g, who, l, true);
  g.translate(14, 0.5);
  one(g, who, { ...l, id: l.id + 1 });
  g.restore();
};
/** Only the head on the pillow. */
export const sleeper = (g: G, who: Who, l: Look) => {
  g.save();
  g.beginPath();
  g.rect(-40, -80, 80, 47);
  g.clip();
  guest(g, who, { ...l, mood: "sleep", step: 0 });
  g.restore();
};
