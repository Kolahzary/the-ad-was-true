// Everybody under the tree. Feet on 0, 0. What the tests ask for has to be seen at once: hands, shoes, size, hat, hair and pockets.
import { C, box, curve, done, line, oval, poly, type G } from "./brush.ts";
import type { Traits } from "./village.ts";

const SKIN = ["#ffdcc4", "#f0c09a", "#c98f62", "#8f5b3c"],
  HAIR: Record<string, string> = { dark: "#3b2830", red: "#dd5a2c", white: "#f4f1ea" },
  HANDS: Record<string, string> = { flour: "#ffffff", soot: "#2a2430" };
interface Look {
  skin: number;
  coat: string;
  legs: string;
  hat: string;
  /** short, long, bun, beard, plaits, wild */
  cut: string;
  apron?: string;
  skirt?: boolean;
}
export const LOOKS: Record<string, Look> = {
  bruno: { skin: 1, coat: "#7fb4e0", legs: "#5a6a90", hat: "chef", cut: "moustache", apron: "#fff8e6" },
  mira: { skin: 0, coat: "#f0b13c", legs: "#a8622a", hat: "", cut: "plaits", skirt: true },
  otto: { skin: 2, coat: "#a34a3c", legs: "#4a4658", hat: "", cut: "beard", apron: "#7a5638" },
  fina: { skin: 1, coat: "#3f9aa8", legs: "#2f6a7a", hat: "rain", cut: "long" },
  zeno: { skin: 0, coat: "#8fbf62", legs: "#6a5a3a", hat: "", cut: "beard" },
  tilda: { skin: 3, coat: "#4a4666", legs: "#33304a", hat: "top", cut: "short" },
  pip: { skin: 2, coat: "#4f7fd0", legs: "#2f4a86", hat: "cap", cut: "short" },
  greta: { skin: 0, coat: "#c78ad0", legs: "#8a559a", hat: "", cut: "bun", skirt: true, apron: "#fff8e6" },
  hugo: { skin: 1, coat: "#ffffff", legs: "#2f4a7a", hat: "", cut: "curls" },
  lena: { skin: 3, coat: "#f28a6a", legs: "#7a4a9a", hat: "beret", cut: "long", skirt: true },
  you: { skin: 1, coat: "#6a4bb0", legs: "#4a3488", hat: "judge", cut: "long", skirt: true },
};
export type Mood = "calm" | "worried" | "glad" | "caught" | "sleepy";
export interface Pose {
  mood: Mood;
  time: number;
  /** What can't be seen under a long coat. */
  cover?: boolean;
  /** Something under the clothes. */
  belly?: boolean;
}
/** How tall somebody is on the picture. */
export const TALL = 74;
export const heightOf = (t: Traits) => (t.size === "tall" ? 1 : 0.78) * TALL;

const hatOf = (g: G, k: string) => {
  switch (k) {
    case "chef":
      curve(g, "M-9 -6V-13C-16 -15 -13 -25 -6 -22C-3 -28 5 -28 7 -22C14 -24 16 -15 9 -13V-6Z", 0, 0, "#fff", 2);
      break;
    case "rain":
      curve(
        g,
        "M-16 -4C-12 -8 -10 -9 -9 -11C-7 -19 7 -19 9 -11C10 -9 12 -8 16 -4C10 -2 -10 -2 -16 -4Z",
        0,
        0,
        "#ffd23f",
        2,
      );
      break;
    case "top":
      curve(g, "M-9 -7V-24H9V-7Z", 0, 0, "#2b2750", 2);
      curve(g, "M-15 -8H15V-4.500H-15Z", 0, 0, "#2b2750", 2);
      line(g, [-8, -10.5, 8, -10.5], "#e5484d", 3);
      break;
    case "cap":
      curve(g, "M-11 -5C-12 -18 12 -18 11 -5Z", 0, 0, "#e5484d", 2);
      line(g, [0, -5, 15, -4], C.ink, 5.4);
      line(g, [1, -5, 15, -4], "#b52f36", 2.6);
      break;
    case "beret":
      curve(g, "M-13 -7C-16 -17 12 -20 13 -9C12 -5 -10 -4 -13 -7Z", 0, 0, "#e5484d", 2);
      line(g, [0, -16, 1, -20], C.ink, 3);
      break;
    case "judge":
      curve(g, "M-10 -6L-8 -17H8L10 -6Z", 0, 0, "#2b2750", 2);
      poly(g, [-17, -17, 0, -23, 17, -17, 0, -12]);
      done(g, "#2b2750", 2);
      line(g, [15, -17, 16, -7], "#ffc928", 2.4);
      break;
  }
};
export const person = (g: G, id: string, t: Traits, o: Pose) => {
  const l = LOOKS[id],
    s = t.size === "tall" ? 1 : 0.78,
    skin = SKIN[l.skin],
    hair = HAIR[t.hair] ?? HAIR.dark,
    hand = HANDS[t.hands] ?? skin,
    big = t.shoes === "big",
    m = o.mood,
    hop = m === "glad" ? -Math.abs(Math.sin(o.time * 6 + l.skin)) * 5 : 0,
    shake = m === "caught" ? Math.sin(o.time * 30) * 1.2 : 0;
  g.save();
  g.translate(shake, hop);
  /* the shadow, legs and shoes keep their size: small people can have big shoes */
  oval(g, 0, 1, 19, 4.5);
  g.fillStyle = "rgba(30,40,20,.22)";
  g.fill();
  for (const q of [-1, 1]) {
    line(g, [q * 5, -22 * s, q * 5.4, -4], C.ink, 9);
    line(g, [q * 5, -22 * s, q * 5.4, -4], l.legs, 5.4);
    if (o.cover) continue;
    if (big) curve(g, "M-5 -7C-5 -10 3 -10 4 -7C12 -7 14 -3 13 1H-6Z", q > 0 ? 4 : -4, 0, "#8a4f2c", 2, C.ink);
    else {
      oval(g, q * 6.4, -2, 5, 3.2);
      done(g, "#d9534a", 2);
    }
  }
  g.save();
  g.scale(s, s);
  const y = -22;
  /* hair behind */
  if (l.cut === "long" || l.cut === "plaits") {
    if (l.cut === "long") curve(g, "M-11 -56C-15 -36 -13 -32 -9 -33H9C13 -32 15 -36 11 -56Z", 0, 0, hair, 2);
    else
      for (const q of [-1, 1])
        (line(g, [q * 11, -54, q * 15, -38], C.ink, 8), line(g, [q * 11, -54, q * 15, -38], hair, 5));
  }
  /* the body */
  const wide = l.skirt ? 15 : 12,
    low = o.cover ? 21 : l.skirt ? 8 : 0;
  curve(
    g,
    `M-9 ${y - 24}C-12 ${y - 12} -12 ${y - 4} -${wide} ${y + low}H${wide}C12 ${y - 4} 12 ${y - 12} 9 ${y - 24}Z`,
    0,
    0,
    o.cover ? "#8a7550" : l.coat,
    2.4,
  );
  if (o.belly) {
    oval(g, 0, y - 6, 13, 10);
    done(g, o.cover ? "#8a7550" : l.coat, 2);
  }
  if (id === "hugo" && !o.cover) for (const k of [-19, -13, -7]) line(g, [-10, y + k, 10, y + k], "#3f73c0", 2.6);
  if (l.apron && !o.cover) curve(g, `M-6 ${y - 18}H6L9 ${y + (l.skirt ? 5 : -1)}H-9Z`, 0, 0, l.apron, 1.8);
  if (o.cover) {
    line(g, [0, y - 22, 0, y + 20], C.ink, 1.6);
    for (const k of [-14, -5, 4]) (oval(g, 3.4, y + k, 1.5), done(g, "#ffc928", 1));
  }
  /* the pocket: a fish or a piece of cheese looks out of it */
  if (t.smell === "fish") {
    curve(g, "M-3 0C-6 -6 -5 -11 -1 -14L-6 -20L0 -18L6 -20L2 -14C5 -10 5 -5 2 0Z", 7, y - 3, "#7fc4d8", 1.8);
  } else if (t.smell === "cheese") {
    curve(g, "M-7 0L-5 -10L8 -5V0Z", 5, y - 3, "#ffd23f", 1.8);
    for (const [a, b] of [
      [2, -3],
      [-1, -6],
    ])
      (oval(g, 5 + a, y - 3 + b, 1.3), done(g, "#e0a020", 0));
  }
  if (t.smell !== "nothing") {
    box(g, 1, y - 5, 11, 7, 2);
    done(g, o.cover ? "#74613e" : l.coat, 1.8);
  }
  /* arms and hands */
  for (const q of [-1, 1]) {
    const up = m === "glad",
      hx = q * (up ? 18 : m === "worried" ? 6 : 16.5),
      hy = up ? y - 32 : m === "worried" ? y - 14 : y - 2;
    line(g, [q * 9, y - 20, q * 15, up ? y - 25 : y - 12, hx, hy], C.ink, 8.4);
    line(g, [q * 9, y - 20, q * 15, up ? y - 25 : y - 12, hx, hy], o.cover ? "#8a7550" : l.coat, 4.8);
    oval(g, hx, hy + 1, 5);
    done(g, hand, 2);
    if (t.hands === "flour")
      for (const [a, b] of [
        [-7, 3],
        [6, 5],
        [2, 9],
      ])
        (oval(g, hx + a, hy + b, 1), done(g, "#fff", 0));
  }
  /* the head */
  g.save();
  g.translate(0, y - 34);
  oval(g, 0, 0, 12, 11.6);
  done(g, skin, 2.4);
  if (t.hands === "soot")
    for (const [a, b, r] of [
      [-7, 4, 2.4],
      [6, -3, 1.8],
    ])
      (oval(g, a, b, r, r * 0.8), done(g, "rgba(42,36,48,.55)", 0));
  const blink = Math.sin(o.time * 1.1 + l.skin * 2 + id.length * 3) > 0.985 || m === "sleepy";
  for (const q of [-1, 1]) {
    if (blink) line(g, [q * 4.4 - 2, 0, q * 4.4 + 2, 0], C.ink, 1.8);
    else {
      oval(g, q * 4.4 + (m === "caught" ? 1.4 : 0), 0, 1.8, 2.3);
      done(g, C.ink, 0);
    }
    if (m === "worried" || m === "caught") line(g, [q * 2.4, -5.4, q * 7, -3.8], C.ink, 1.6);
  }
  if (l.cut === "beard") curve(g, "M-11.500 3C-11 19 11 19 11.500 3C8 9 4 8 0 8C-4 8 -8 9 -11.500 3Z", 0, 0, hair, 2);
  g.beginPath();
  if (m === "caught" || m === "worried") g.arc(0, l.cut === "beard" ? 12.5 : 8, 2.8, Math.PI * 1.1, Math.PI * 1.9);
  else g.arc(0, (m === "glad" ? 3.2 : 4) + (l.cut === "beard" ? 5 : 0), m === "glad" ? 4 : 2.8, 0.2, Math.PI - 0.2);
  g.strokeStyle = l.cut === "beard" && t.hair === "dark" ? "#f3b9a0" : C.ink;
  g.lineWidth = 1.8;
  g.stroke();
  if (l.cut === "moustache")
    curve(g, "M0 3C3 1 8 2 9 6C6 6 3 6 0 4.500C-3 6 -6 6 -9 6C-8 2 -3 1 0 3Z", 0, 0, hair, 1.2);
  if (l.cut === "curls")
    for (const [a, b] of [
      [-10, -3],
      [-8, -9],
      [-2, -12],
      [5, -11],
      [10, -5],
    ])
      (oval(g, a, b, 4.6), done(g, hair, 1.8));
  else curve(g, "M-12 0C-13 -16 13 -16 12 0C9 -6 3 -8 -2 -7C-6 -6 -9 -4 -12 0Z", 0, 0, hair, 2);
  if (l.cut === "bun") (oval(g, 0, -14, 5.4, 4.6), done(g, hair, 2));
  if (t.hat === "hat") hatOf(g, l.hat);
  g.restore();
  g.restore();
  g.restore();
};
