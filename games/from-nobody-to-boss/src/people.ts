// Everybody on the hill, and everything they carry. Feet on 0, 0, a grown-up is about 46 high.
import { C, box, curve, done, line, oval, poly, type G } from "./brush.ts";
import type { Thing } from "./rules.ts";

const TAU = Math.PI * 2;
export interface Look {
  skin?: string;
  hair?: string;
  /** How the hair lies: short, a bun, long, none, a cap. */
  cut?: "short" | "bun" | "long" | "bald" | "cap" | "hat" | "top" | "wild";
  shirt?: string;
  legs?: string;
  feet?: string;
  /** Turned away, looking, or waving. */
  mood?: "away" | "look" | "wave" | "sad" | "glad";
  /** Walking: steps so far. */
  step?: number;
  flip?: boolean;
  patches?: boolean;
  coat?: string;
  dirt?: boolean;
  tie?: boolean;
  beard?: boolean;
  small?: boolean;
}
export const person = (g: G, x: number, y: number, o: Look, time = 0) => {
  const m = o.mood ?? "look",
    go = o.step === undefined ? 0 : Math.sin(o.step * TAU),
    skin = o.skin ?? "#f2bf94",
    hair = o.hair ?? "#5b3a29",
    hop = o.step === undefined ? (m === "glad" ? -Math.abs(Math.sin(time * 6)) * 5 : 0) : -Math.abs(go) * 2;
  g.save();
  g.translate(x, y + hop);
  g.scale((o.flip ? -1 : 1) * (o.small ? 0.72 : 1), o.small ? 0.72 : 1);
  /* legs and shoes */
  for (const s of [-1, 1]) {
    const q = go * s * 4;
    line(g, [s * 3.4, -13, s * 3.6 + q, -3], C.ink, 7);
    line(g, [s * 3.4, -13, s * 3.6 + q, -3], o.legs ?? "#4a5a86", 4);
    oval(g, s * 4 + q + 1.4, -1.6, 4.4, 2.6);
    done(g, o.feet ?? "#7a4a2a", 1.8);
  }
  /* the arm behind */
  const wave = m === "wave" || m === "glad",
    arm = (s: number) => {
      const up = (wave && s > 0) || m === "glad",
        hx = s * (up ? 13 : 10 - Math.abs(go)),
        hy = up ? -33 + Math.sin(time * 9 + s) * 2 : -14 + go * s * 2;
      line(g, [s * 7, -23, hx, hy], C.ink, 6.6);
      line(g, [s * 7, -23, hx, hy], o.coat ?? o.shirt ?? "#7fc48a", 3.6);
      oval(g, hx, hy, 2.8);
      done(g, skin, 1.6);
    };
  arm(-1);
  /* the body */
  const long = o.coat ? -8 : -12;
  curve(g, `M-7 -26C-9 -20 -9.500 -16 -9 ${long}H9C9.500 -16 9 -20 7 -26Z`, 0, 0, o.coat ?? o.shirt ?? "#7fc48a", 2.2);
  if (o.coat) {
    curve(g, `M-3 -26L0 -15L3 -26Z`, 0, 0, "#fff8e6", 1.2);
    line(g, [0, -15, 0, long + 1], C.ink, 1.2);
    for (const k of [-13, -10]) (oval(g, 2.6, k, 0.9), done(g, "#ffc928", 0));
  }
  if (o.tie) curve(g, "M-1.500 -25H1.500L2 -18L0 -15L-2 -18Z", 0, 0, "#e5484d", 1);
  if (o.patches) {
    box(g, -6, -19, 5, 5, 1);
    done(g, "#c98a4a", 1);
    box(g, 2, -23, 4, 4, 1);
    done(g, "#8794a8", 1);
  }
  if (o.dirt)
    for (const [a, b, r] of [
      [-4, -13, 2.6],
      [3, -19, 2.2],
      [6, -11, 1.8],
      [-6, -21, 1.5],
    ]) {
      oval(g, a, b, r, r * 0.8);
      done(g, "#4a3526", 0);
    }
  arm(1);
  /* the head */
  g.save();
  g.translate(0, -35);
  const away = m === "away";
  if (o.cut === "long") {
    curve(g, "M-10 -2C-13 14 -9 14 -6 12H6C9 14 13 14 10 -2Z", 0, 0, hair, 2);
  }
  oval(g, 0, 0, 9.6, 9.4);
  done(g, away ? (o.cut === "bald" ? skin : hair) : skin, 2.2);
  if (!away) {
    const b = Math.sin(time * 1.3 + x) > 0.985 ? 0.2 : 1;
    for (const s of [-1, 1]) {
      oval(g, s * 3.4 + 1.2, 0.4, 1.5, 1.9 * b);
      done(g, C.ink, 0);
    }
    g.beginPath();
    if (m === "sad") g.arc(1.2, 7, 2.6, Math.PI * 1.15, Math.PI * 1.85);
    else g.arc(1.2, m === "look" ? 2.6 : 2.2, m === "look" ? 2.2 : 3.4, 0.25, Math.PI - 0.25);
    g.strokeStyle = C.ink;
    g.lineWidth = 1.6;
    g.stroke();
    if (o.beard) curve(g, "M-8 2C-8 13 8 13 9 2C5 6 -3 6 -8 2Z", 0, 0, hair, 1.6);
    if (o.dirt) {
      oval(g, -4.5, 4, 1.8, 1.3);
      done(g, "#4a3526", 0);
    }
  }
  if (o.cut === "cap") {
    curve(g, "M-10 -2C-10 -13 10 -13 10 -2Z", 0, 0, o.hair ?? "#3f86e0", 2);
    if (!away) line(g, [2, -2.4, 13, -2], C.ink, 4);
  } else if (o.cut === "hat") {
    curve(
      g,
      "M-14 -4H14C12 -1 -12 -1 -14 -4ZM-8 -4C-9 -15 -2 -14 0 -12C2 -14 9 -15 8 -4Z",
      0,
      0,
      o.hair ?? "#8a5fb8",
      2,
    );
  } else if (o.cut === "top") {
    curve(g, "M-13 -5H13V-2H-13ZM-8 -5L-9 -20H9L8 -5Z", 0, 0, "#2b2750", 2);
    line(g, [-7.6, -8, 7.6, -8], "#e5484d", 2.6);
  } else if (o.cut !== "bald") {
    curve(g, "M-10 0C-11 -13 11 -14 10 0C7 -5 2 -6 -2 -5C-5 -5 -8 -4 -10 0Z", 0, 0, hair, 1.8);
    if (o.cut === "bun") {
      oval(g, 0, -11, 4.6, 4);
      done(g, hair, 1.8);
    }
    if (o.cut === "wild") (poly(g, [-8, -7, -10, -14, -4, -10, -1, -16, 2, -10, 8, -14, 8, -6]), done(g, hair, 1.8));
  }
  g.restore();
  g.restore();
};
/** The one you are: rags at first, and more to look at with every level. */
export const hero = (
  g: G,
  x: number,
  y: number,
  s: { level: number; shoes: boolean; coat: "" | "clean" | "dirty" },
  o: Pick<Look, "mood" | "step" | "flip">,
  time: number,
) =>
  person(
    g,
    x,
    y,
    {
      ...o,
      hair: "#a8492a",
      cut: s.level >= 6 ? "top" : s.level >= 3 ? "short" : "wild",
      shirt: s.level >= 4 ? "#3f86e0" : s.level >= 2 ? "#6fb7a0" : "#a89878",
      patches: s.level < 2,
      tie: s.level >= 4 && !s.coat,
      legs: s.level >= 5 ? "#2b2750" : s.level >= 2 ? "#4a5a86" : "#8a7a62",
      feet: s.shoes ? "#e5484d" : s.level >= 5 ? "#2b2750" : "#f2bf94",
      coat: s.coat ? "#c8963c" : undefined,
      dirt: s.coat === "dirty",
    },
    time,
  );
/** What the others who have a name look like. */
export const RIVAL: Look = {
  hair: "#2b2750",
  cut: "short",
  coat: "#5b3f8f",
  legs: "#2b2750",
  feet: "#1f1630",
  skin: "#e2a878",
};
export const FRIEND: Look = { hair: "#2f7d57", cut: "cap", shirt: "#ff9d5c", skin: "#a86b45", legs: "#2f5a7d" };

/** A thing to carry, about 24 across, the middle at 0, 0. */
export const thing = (
  g: G,
  k: Thing | "coin" | "level" | "coat" | "shoes" | "heart" | "friend" | "rival" | "water" | "hand" | "moon",
) => {
  switch (k) {
    case "letter":
      box(g, -11, -8, 22, 16, 2);
      done(g, "#fff8e6", 2);
      line(g, [-10, -7, 0, 2, 10, -7], C.ink, 1.8);
      oval(g, 0, 2, 2.6);
      done(g, "#e5484d", 1);
      break;
    case "bread":
      curve(g, "M-12 4C-14 -8 14 -8 12 4C12 9 -12 9 -12 4Z", 0, 0, "#dd9a4a", 2);
      for (const i of [-5, 0, 5]) line(g, [i - 1, -3, i + 2, 3], "#fff3d6", 1.8);
      break;
    case "flowers":
      for (const [a, b] of [
        [-6, -5],
        [6, -5],
        [0, -9],
      ]) {
        line(g, [0, 10, a, b], "#3e8a4e", 2);
        oval(g, a, b, 4.6);
        done(g, a < 0 ? "#f28aa0" : a > 0 ? "#ffc928" : "#e5484d", 1.6);
        oval(g, a, b, 1.5);
        done(g, "#fff3d6", 0);
      }
      poly(g, [-6, 2, 6, 2, 2, 11, -2, 11]);
      done(g, "#8fd0ee", 1.8);
      break;
    case "hat":
      curve(g, "M-12 6H12V9H-12ZM-7 6L-8 -9H8L7 6Z", 0, 0, "#2b2750", 1.8);
      line(g, [-6.5, 3, 6.5, 3], "#e5484d", 2.6);
      break;
    case "drum":
      curve(g, "M-10 -5V6C-10 11 10 11 10 6V-5Z", 0, 0, "#e5484d", 2);
      oval(g, 0, -5, 10, 4);
      done(g, "#fff3d6", 2);
      line(g, [-10, 5, -4, 0, 1, 8, 6, 0, 10, 5], "#ffc928", 1.6);
      break;
    case "coin":
      oval(g, 0, 0, 8.4);
      done(g, "#ffc928", 2);
      oval(g, 0, 0, 5);
      g.strokeStyle = "#d98a0b";
      g.lineWidth = 1.6;
      g.stroke();
      break;
    case "level":
      curve(g, "M0 -10L10 1H4.500V9H-4.500V1H-10Z", 0, 0, "#7fd06a", 2);
      break;
    case "coat":
      curve(g, "M-5 -10L-11 -5L-9 3L-7 1V10H7V1L9 3L11 -5L5 -10L0 -5Z", 0, 0, "#c8963c", 2);
      line(g, [0, -4, 0, 9], C.ink, 1.3);
      break;
    case "shoes":
      for (const [a, b] of [
        [-3, -4],
        [2, 4],
      ])
        curve(g, "M-7 -4H0C1 0 8 -1 8 4H-7Z", a, b, "#e5484d", 1.8);
      break;
    case "heart":
      curve(g, "M0 9C-16 -2 -7 -12 0 -5C7 -12 16 -2 0 9Z", 0, 0, "#f0567a", 2);
      break;
    case "friend":
    case "rival":
      g.save();
      g.translate(0, 12);
      g.scale(0.52, 0.52);
      person(g, 0, 0, k === "rival" ? RIVAL : FRIEND);
      g.restore();
      break;
    case "water":
      curve(g, "M0 -10C7 -1 8 2 7 5C5 11 -5 11 -7 5C-8 2 -7 -1 0 -10Z", 0, 0, "#59b7ee", 2);
      break;
    case "moon":
      curve(g, "M4 -10A10.500 10.500 0 1 0 10 5A8.500 8.500 0 0 1 4 -10Z", 0, 0, "#ffe07a", 2);
      break;
    case "hand":
      curve(
        g,
        "M-7 9V-2C-7 -5 -4 -5 -4 -2V-7C-4 -10 -1 -10 -1 -7V-8C-1 -11 2 -11 2 -8V-6C2 -9 5 -9 5 -6V0C6 -3 10 -3 9 0L6 9Z",
        0,
        0,
        "#f2bf94",
        1.8,
      );
      break;
  }
};
