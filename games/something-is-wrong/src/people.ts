// Heads for the people in the rooms.
import { C, box, curve, done, line, oval, spot, type G } from "./brush.ts";

export type Hat =
  | ""
  | "cook"
  | "cap"
  | "straw"
  | "scarf"
  | "hood"
  | "sailor"
  | "captain"
  | "top"
  | "beret"
  | "bun"
  | "band"
  | "post"
  | "night";
export interface Look {
  skin: number;
  hair: string;
  /** 0 bald, 1 short, 2 long, 3 curls, 4 plaits, 5 a ring of hair */
  cut: number;
  hat: Hat;
  coat: string;
  /** Apron, scarf or collar. */
  over?: string;
  beard?: 1 | 2;
  glasses?: boolean;
  small?: boolean;
  lashes?: boolean;
}
export const SKIN = ["#ffdcc0", "#f0bd92", "#c98a5b", "#8a5636", "#5f3a27"];
const W = "#e6e2ea",
  K = "#2a1c1c",
  B = "#6b3d22",
  R = "#c9702e",
  Y = "#e9c25a";
/** In the order of the people in towns.ts. */
export const LOOKS: Look[] = [
  { skin: 0, hair: B, cut: 1, hat: "cook", coat: "#d9e4f2", over: "#fff", beard: 1 },
  { skin: 2, hair: K, cut: 1, hat: "", coat: "#7a4b34", over: "#4b3a3a", beard: 2 },
  { skin: 0, hair: W, cut: 1, hat: "cap", coat: "#cfc6b2", over: "#fff" },
  { skin: 1, hair: W, cut: 2, hat: "scarf", coat: "#7d5a9c", glasses: true, lashes: true },
  { skin: 3, hair: K, cut: 1, hat: "straw", coat: "#4f9a57", over: "#8a6a3c" },
  { skin: 1, hair: R, cut: 1, hat: "cap", coat: "#d08a3c", over: "#8a5636", beard: 2 },
  { skin: 0, hair: Y, cut: 4, hat: "", coat: "#3d8fa8", over: "#e8f2f0", lashes: true },
  { skin: 1, hair: B, cut: 1, hat: "cap", coat: "#c94f4f", small: true },
  { skin: 0, hair: R, cut: 3, hat: "", coat: "#a24f8c", over: "#f0b6d0", glasses: true, lashes: true },
  { skin: 1, hair: K, cut: 5, hat: "", coat: "#a8324a", over: "#fff", beard: 1 },
  { skin: 0, hair: B, cut: 5, hat: "", coat: "#75543a", over: "#5b3f2b" },
  { skin: 4, hair: K, cut: 2, hat: "band", coat: "#4a7fc0", over: "#fff", lashes: true },
  { skin: 2, hair: K, cut: 1, hat: "sailor", coat: "#f4f6fa", over: "#2f5fa8", beard: 1 },
  { skin: 0, hair: B, cut: 1, hat: "", coat: "#9a9aa6", over: "#d8c8a8", beard: 1 },
  { skin: 3, hair: K, cut: 4, hat: "", coat: "#ffb63d", small: true, lashes: true },
  { skin: 1, hair: K, cut: 2, hat: "beret", coat: "#3f7d6a", over: "#e85d75" },
  { skin: 1, hair: W, cut: 1, hat: "hood", coat: "#8d9a6a", beard: 2 },
  { skin: 0, hair: K, cut: 1, hat: "", coat: "#5468b8", over: "#ffd24a", glasses: true },
  { skin: 2, hair: W, cut: 1, hat: "captain", coat: "#394060", over: "#c9a24a", beard: 1 },
  { skin: 4, hair: K, cut: 3, hat: "", coat: "#8a3f5c", over: "#f4e2b8", glasses: true, lashes: true },
  { skin: 1, hair: W, cut: 4, hat: "scarf", coat: "#5f8a4a", over: "#c8d8a0", lashes: true },
  { skin: 0, hair: R, cut: 1, hat: "post", coat: "#e0a02c", over: "#3a4f8a" },
  { skin: 3, hair: K, cut: 1, hat: "cook", coat: "#f0f0f0", over: "#e2483d" },
  { skin: 0, hair: B, cut: 2, hat: "beret", coat: "#e8dcc4", over: "#e07a3c", lashes: true },
  { skin: 1, hair: Y, cut: 3, hat: "night", coat: "#7a6ab0" },
  { skin: 0, hair: W, cut: 1, hat: "captain", coat: "#2c4a80", over: "#ffc928", beard: 2 },
  { skin: 0, hair: K, cut: 2, hat: "hood", coat: "#3a3448", lashes: true },
  { skin: 2, hair: W, cut: 5, hat: "top", coat: "#6a4a7c", over: "#ffc928", glasses: true },
];
export type Mood = "sad" | "ill" | "glad" | "shock" | "ah" | "sleep" | "down" | "calm";
export interface Shown {
  /** Signs that were seen, place by place: 0 nothing or not looked at. */
  signs: number[];
  mood: Mood;
  time: number;
  /** Somebody who had none has a long beard now. */
  beard?: boolean;
}
const NONE = [0, 0, 0, 0, 0, 0];
/** Both colours as #rrggbb, so that a mix can be mixed again. */
export const blend = (a: string, b: string, t: number) =>
  `#${[1, 3, 5]
    .map((i) =>
      Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
const hatOf = (g: G, l: Look) => {
  const c = l.coat;
  switch (l.hat) {
    case "cook":
      curve(g, "M-30 -26C-52 -44 -36 -74 -16 -62C-10 -82 20 -80 20 -62C42 -70 50 -40 30 -26Z", 0, 0, "#fff", 3);
      box(g, -31, -33, 62, 14, 4);
      done(g, "#fff", 3);
      break;
    case "cap":
      curve(g, "M-36 -20C-38 -58 38 -58 36 -20Z", 0, 0, blend(c, "#1f1630", 0.25), 3);
      curve(g, "M-40 -22Q0 -34 40 -22Q0 -10 -40 -22Z", 0, 0, blend(c, "#1f1630", 0.4), 3);
      break;
    case "straw":
      curve(g, "M-26 -28C-26 -60 26 -60 26 -28Z", 0, 0, "#f2d27a", 3);
      curve(g, "M-58 -26Q0 -40 58 -26Q0 -10 -58 -26Z", 0, 0, "#f2d27a", 3);
      line(g, [-25, -33, 25, -33], "#c94f4f", 5);
      break;
    case "scarf":
      curve(
        g,
        "M-40 8C-52 -62 52 -62 40 8C36 -16 22 -28 0 -28C-22 -28 -36 -16 -40 8Z",
        0,
        0,
        blend(c, "#ffffff", 0.45),
        3,
      );
      for (const [x, y] of [
        [-28, -22],
        [-12, -38],
        [10, -40],
        [28, -24],
      ]) {
        oval(g, x, y, 3);
        done(g, "#fff", 0);
      }
      break;
    case "hood":
      curve(
        g,
        "M-44 34C-60 -70 60 -70 44 34C40 -12 26 -26 0 -26C-26 -26 -40 -12 -44 34Z",
        0,
        0,
        blend(c, "#1f1630", 0.18),
        3,
      );
      break;
    case "sailor":
      curve(g, "M-30 -26C-34 -50 34 -50 30 -26Z", 0, 0, "#fff", 3);
      box(g, -34, -32, 68, 11, 5);
      done(g, "#fff", 3);
      line(g, [-31, -23, 31, -23], "#2f5fa8", 4);
      break;
    case "captain":
    case "post":
      curve(g, "M-40 -36C-36 -60 36 -60 40 -36L32 -24H-32Z", 0, 0, l.hat === "post" ? "#3a4f8a" : "#2b3152", 3);
      curve(g, "M-32 -26Q0 -36 32 -26Q0 -8 -32 -26Z", 0, 0, "#15121f", 3);
      oval(g, 0, -40, 6);
      done(g, C.gold, 2.4);
      break;
    case "top":
      box(g, -24, -76, 48, 50, [6, 6, 0, 0]);
      done(g, "#3a3148", 3);
      line(g, [-23, -34, 23, -34], "#c94f4f", 8);
      curve(g, "M-42 -26Q0 -36 42 -26Q0 -14 -42 -26Z", 0, 0, "#3a3148", 3);
      break;
    case "beret":
      curve(g, "M-40 -22C-52 -52 30 -62 40 -34C44 -22 10 -30 -40 -22Z", 0, 0, l.over ?? c, 3);
      line(g, [2, -50, 5, -57], C.ink, 4);
      break;
    case "band":
      curve(g, "M-36 -14C-34 -44 34 -44 36 -14C20 -28 -20 -28 -36 -14Z", 0, 0, "#ffd24a", 3);
      break;
    case "night":
      curve(g, "M-36 -18C-38 -52 0 -74 48 -52L54 -20L46 -22C40 -44 34 -40 36 -18Z", 0, 0, "#9ad0e8", 3);
      box(g, -39, -26, 78, 12, 6);
      done(g, "#fff", 3);
      oval(g, 52, -16, 7);
      done(g, "#fff", 2.6);
      break;
  }
};
const hairBack = (g: G, l: Look) => {
  if (l.cut === 2) curve(g, "M-38 -8C-46 -56 46 -56 38 -8L42 40Q30 50 22 38H-22Q-30 50 -42 40Z", 0, 0, l.hair, 3);
  if (l.cut === 3)
    for (let i = 0; i < 11; i++) {
      const a = Math.PI * (0.92 + (i / 10) * 1.16);
      oval(g, Math.cos(a) * 38, Math.sin(a) * 38 - 2, 13);
      done(g, l.hair, 3);
    }
  if (l.cut === 4)
    for (const s of [-1, 1])
      for (let i = 0; i < 4; i++) {
        oval(g, s * (38 + i * 1.5), 14 + i * 13, 8, 8.5);
        done(g, i === 3 ? "#e85d75" : l.hair, 2.6);
      }
};
const hairFront = (g: G, l: Look) => {
  if (l.cut === 1) curve(g, "M-35 -2C-42 -50 42 -50 35 -2C32 -16 24 -24 8 -24C-6 -20 -26 -26 -35 -2Z", 0, 0, l.hair, 3);
  if (l.cut === 2 || l.cut === 4)
    curve(g, "M-36 0C-42 -52 42 -52 36 0C32 -20 14 -28 2 -32C-10 -26 -30 -20 -36 0Z", 0, 0, l.hair, 3);
  if (l.cut === 3) curve(g, "M-34 -8C-34 -46 34 -46 34 -8C26 -26 -26 -26 -34 -8Z", 0, 0, l.hair, 3);
  if (l.cut === 5)
    for (const s of [-1, 1])
      curve(
        g,
        `M${s * 34} 6C${s * 46} -4 ${s * 44} -24 ${s * 30} -24C${s * 34} -12 ${s * 32} -4 ${s * 34} 6Z`,
        0,
        0,
        l.hair,
        3,
      );
};
/** The head around 0,0. */
export const head = (g: G, who: number, { signs, mood, time, beard }: Shown) => {
  const l: Look = beard ? { ...LOOKS[who], beard: 2 } : LOOKS[who],
    base = SKIN[l.skin],
    skin = signs[0] === 1 ? blend(base, "#ff6a4a", 0.34) : signs[0] === 2 ? blend(base, "#8fc6ff", 0.42) : base,
    blink = mood !== "sleep" && (time * 0.3 + who * 0.37) % 1 > 0.965;
  hairBack(g, l);
  for (const s of [-1, 1]) {
    oval(g, s * 35, 4, 7, 9);
    done(g, skin, 3);
  }
  oval(g, 0, 0, 35, 40);
  done(g, skin, 3);
  if (signs[0] === 1)
    for (const s of [-1, 1]) {
      oval(g, s * 22, 13, 8, 5.5);
      done(g, "#ff5a48", 0);
    }
  /* the eyes */
  for (const s of [-1, 1]) {
    const x = s * 13.5;
    if (blink || mood === "sleep" || (mood === "glad" && !signs[1]))
      curve(g, mood === "glad" ? "M-7 3Q0 -7 7 3" : "M-7 -1Q0 5 7 -1", x, 0, null, 3);
    else {
      oval(g, x, 0, 7.4, mood === "shock" ? 10 : 8);
      done(g, signs[1] === 1 ? "#ff9a94" : signs[1] === 2 ? "#ffe23d" : "#fff", 2.4);
      if (signs[1] === 1)
        for (const a of [0.5, 2.4, 4])
          line(g, [x + Math.cos(a) * 3.4, Math.sin(a) * 3.4, x + Math.cos(a) * 6.4, Math.sin(a) * 6.8], "#c9252d", 1.5);
      const low = mood === "down" ? 2.8 : 0.6;
      oval(g, x, low, 3.5, 4.2);
      done(g, C.ink, 0);
      oval(g, x + 1.2, low - 1.6, 1.3);
      done(g, "#fff", 0);
      if (mood === "down") {
        /* the lids, for somebody who reads */
        curve(g, `M${x - 8.5} 0Q${x} -7 ${x + 8.5} 0L${x + 8} -10H${x - 8}Z`, 0, 0, skin, 0);
        curve(g, `M${x - 8.5} 0Q${x} -7 ${x + 8.5} 0`, 0, 0, null, 2.6);
      }
      if (mood === "ill" || mood === "sad") {
        curve(g, `M${x - 8} -1Q${x} -10 ${x + 8} -1L${x + 8} -9H${x - 8}Z`, 0, 0, skin, 0);
        line(g, [x - 8, -3 + s * -1, x + 8, -3 + s], C.ink, 2.6);
      }
      if (mood === "ill") curve(g, "M-6 0Q0 4 6 0", x, 11, null, 2, "rgba(60,30,70,.45)");
    }
    if (l.lashes) line(g, [x + s * 6.5, -4, x + s * 11, -8], C.ink, 2.4);
    /* the inner ends of the brows are up, never down: nobody here is angry */
    const a = mood === "glad" || mood === "down" || mood === "calm" ? 1.4 : 2.4,
      up = mood === "glad" || mood === "calm" ? -17.5 : mood === "shock" ? -20 : -15;
    line(g, [x - 7, up - s * a, x + 7, up + s * a], l.cut ? blend(l.hair, "#1f1630", 0.3) : C.ink, 3.6);
  }
  if (l.beard) {
    const long = l.beard === 2;
    curve(
      g,
      `M-34 8C-36 ${long ? 62 : 46} 36 ${long ? 62 : 46} 34 8C28 18 16 14 0 14C-16 14 -28 18 -34 8Z`,
      0,
      0,
      l.hair,
      3,
    );
  }
  /* nose and mouth */
  curve(g, "M-4 0C-6 9 6 9 4 0", 0, 6, blend(skin, "#1f1630", 0.12), 2.2);
  if (signs[2]) {
    oval(g, 0, 23, 10, 6.5);
    done(g, "#7c1f36", 2.6);
    curve(g, "M-7 0C-8 17 8 17 7 0Q0 -3 -7 0Z", 0, 23, signs[2] === 1 ? "#6fc24e" : "#f6f6f0", 2.4);
    line(g, [0, 25, 0, 32], signs[2] === 1 ? "#3f8a2c" : "#b8b8b0", 2);
  } else if (mood === "ah") {
    oval(g, 0, 25, 8, 9);
    done(g, "#7c1f36", 2.6);
  } else if (mood === "glad") {
    curve(g, "M-12 -3H12Q9 12 0 12Q-9 12 -12 -3Z", 0, 22, "#7c1f36", 2.6);
    line(g, [-9, 21, 9, 21], "#fff", 3.4);
  } else if (mood === "shock") {
    oval(g, 0, 25, 6, 8);
    done(g, "#7c1f36", 2.6);
  } else if (mood === "down" || mood === "calm") curve(g, "M-7 -1Q0 5 7 -1", 0, 25, null, 3);
  else curve(g, mood === "sleep" ? "M-6 0H6" : "M-9 3Q0 -5 9 3", 0, 25, null, 3);
  if (l.glasses) {
    for (const s of [-1, 1]) {
      oval(g, s * 13.5, 0, 11.5);
      g.strokeStyle = C.ink;
      g.lineWidth = 2.6;
      g.stroke();
    }
    line(g, [-2, -1, 2, -1], C.ink, 2.6);
  }
  hairFront(g, l);
  hatOf(g, l);
  if (signs[0] === 1)
    for (let i = 0; i < 3; i++) {
      const u = (time * 0.6 + i / 3) % 1;
      curve(g, "M0 -5C4 0 4 4 0 4C-4 4 -4 0 0 -5Z", [-30, 27, -20][i], -14 + u * 34, "#9fdcff", 1.8);
    }
  if (signs[0] === 2)
    for (const x of [-20, -8, 5, 17])
      curve(g, `M${x - 4} 38L${x} ${50 + spot(x, 1) * 6}L${x + 4} 38Z`, 0, -1, "#d8f1ff", 2);
};
