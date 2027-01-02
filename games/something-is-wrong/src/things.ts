// The things in a room. Each knows how it is when it is right, how it can be wrong, and how to see the difference.
import { C, box, curve, done, line, mix, oval, poly, rod, spot, words, type G } from "./brush.ts";
import { AGING } from "./aging.ts";
import { LOOKS, SKIN, head } from "./people.ts";
import { figures, t } from "../../../shared/texts.ts";

export type Box = [number, number, number, number];
export type Rng = () => number;
/** What is the same in the whole house. */
export interface House {
  night: boolean;
  weather: "clear" | "rain" | "snow";
  winter: boolean;
  /** Minutes since twelve. */
  time: number;
  month: number;
  day: number;
}
export interface Thing {
  k: string;
  x: number;
  y: number;
  s: number;
  st: any;
}
export interface Room {
  kind: string;
  name: string;
  /** "In the kitchen." */
  inside: string;
  /** Where the light stands: shadows fall away from it. */
  light: number;
  paint: number;
  house: House;
  things: Thing[];
}
export interface Wrong {
  /** One short line, said after it was found. */
  why: string;
  /** 1 easy to 3 hard. */
  hard: number;
  /** Makes it wrong. False if it can't be here. */
  spoil: (st: any, r: Rng, room: Room, me: Thing) => void | false;
  /** Where to tap, if that is less than the whole thing. */
  area?: (st: any) => Box;
}
export interface Kind {
  name: string;
  box: (st: any) => Box;
  make: (r: Rng, room: Room, me: Thing) => any;
  draw: (g: G, st: any, room: Room, t: number, me: Thing) => void;
  wrongs: Record<string, Wrong>;
  /** Looks only at what can be seen. */
  check: (st: any, room: Room, me: Thing) => string[];
}
const pick = <T>(r: Rng, a: readonly T[]): T => a[Math.floor(r() * a.length)];
const PAINT = ["#d9573f", "#3f7fb8", "#8a5fb0", "#e0982f", "#4f9a62", "#cf5f86"];
/** The name, how many days, and how it stands on a calendar. */
export const MONTHS: [name: string, days: number, short: string][] = [
  [t("January"), 31, t("JAN")],
  [t("February"), 28, t("FEB")],
  [t("March"), 31, t("MAR")],
  [t("April"), 30, t("APR")],
  [t("May"), 31, t("MAY")],
  [t("June"), 30, t("JUN")],
  [t("July"), 31, t("JUL")],
  [t("August"), 31, t("AUG")],
  [t("September"), 30, t("SEPT")],
  [t("October"), 31, t("OCT")],
  [t("November"), 30, t("NOV")],
  [t("December"), 31, t("DEC")],
];
/** 1: shadows fall to the right. */
export const away = (room: Room, x: number) => (x >= room.light ? 1 : -1);
const floorShade = (g: G, w: number, dir: number, long = 58) => {
  g.save();
  g.fillStyle = C.shade;
  g.beginPath();
  g.ellipse(0, 0, w, 7, 0, 0, 7);
  g.fill();
  curve(
    g,
    `M${-w * 0.7 * dir} 4L${dir * long} 13C${dir * (long + 15)} 12 ${dir * (long + 15)} -9 ${dir * long} -10L${w * 0.7 * dir} -6Z`,
    0,
    0,
    C.shade,
    0,
  );
  g.restore();
};

/* ---------- pieces used more than once ---------- */
const flame = (g: G, x: number, y: number, t: number, lean = 0, k = 1) => {
  g.save();
  g.translate(x, y);
  g.rotate(lean + (lean ? 0 : Math.sin(t * 9 + x) * 0.04));
  g.scale(k, k);
  g.fillStyle = "rgba(255,210,90,.28)";
  oval(g, 0, -10, 17);
  g.fill();
  curve(g, "M0 -24C5 -13 8 -9 7 -4C6 2 -6 2 -7 -4C-8 -9 -4 -12 0 -24Z", 0, 0, "#ffb52e", 2.2);
  curve(g, "M0 -13C3 -7 4 -5 3 -2C2 0 -2 0 -3 -2C-4 -5 -2 -7 0 -13Z", 0, 0, "#fff3b0", 0);
  g.restore();
};
const flowers = (g: G, c: string, lost = 0) => {
  for (const [x, y, a] of [
    [-13, -28, -0.4],
    [0, -36, 0],
    [13, -27, 0.4],
  ]) {
    line(g, [0, 0, x * 0.5, y * 0.55, x, y], "#3f8a4c", 3.4);
    curve(g, "M0 0C-8 -2 -9 -9 -3 -11C-1 -8 0 -5 0 0Z", x * 0.5, y * 0.5, "#5fb06a", 1.6);
    for (let i = 0; i < 6; i++) {
      /* petals fall: first half of them, then all */
      if (lost > 1 || (lost && i % 2)) continue;
      const b = i * 1.047 + a;
      oval(g, x + Math.cos(b) * 6, y + Math.sin(b) * 6, 4.6);
      done(g, c, 1.6);
    }
    oval(g, x, y, 4);
    done(g, "#ffd95e", 1.6);
  }
};
const vaseBody = (g: G, c: string) => {
  curve(g, "M-8 -34H8C7 -26 17 -20 15 -9C14 -2 10 0 0 0C-10 0 -14 -2 -15 -9C-17 -20 -7 -26 -8 -34Z", 0, 0, c, 2.6);
  curve(g, "M-10 -9C-11 -16 -7 -19 -5 -23", 0, 0, null, 2.8, "rgba(255,255,255,.6)");
};
/** What can stand on a shelf or in front of a mirror. Bottom in the middle, at most 40 high. In the mirror one sees its back. */
const small = (g: G, what: string, c: string, lit: boolean, t: number, back = false) => {
  if (what === "vase") vaseBody(g, c);
  else if (what === "candle") {
    oval(g, 0, -2, 14, 4.5);
    done(g, C.gold, 2.4);
    box(g, -5, -26, 10, 24, 2);
    done(g, "#fff6ea", 2.4);
    line(g, [0, -26, 0, -30], C.ink, 2.4);
    if (lit) flame(g, 0, -28, t, 0, 0.8);
  } else if (what === "bottle") {
    curve(g, "M-4 -38H4V-27C11 -23 11 -18 11 0H-11C-11 -18 -11 -23 -4 -27Z", 0, 0, "#5fb08a", 2.6);
    box(g, -8, -16, 16, 10, 1);
    done(g, C.cream, 1.8);
  } else if (what === "books")
    [
      ["#d9573f", 30],
      ["#ffc928", 26],
      ["#3f7fb8", 32],
    ].forEach(([q, h], i) => {
      box(g, -16 + i * 11, -(h as number), 10, h as number, 1);
      done(g, q as string, 2.4);
      line(g, [-13 + i * 11, -(h as number) + 7, -9 + i * 11, -(h as number) + 7], C.cream, 2.4);
    });
  else if (what === "ball") {
    oval(g, 0, -14, 14);
    done(g, c, 2.6);
    curve(g, "M-13 -17Q0 -8 13 -17", 0, 0, null, 3, C.cream);
  } else if (what === "jar") {
    box(g, -13, -28, 26, 28, 5);
    done(g, "#e8f4f8", 2.6);
    box(g, -11, -16, 22, 14, 3);
    done(g, c, 0);
    box(g, -11, -34, 22, 8, 2);
    done(g, "#d9573f", 2.4);
  } else if (what === "bear") {
    for (const s of [-1, 1]) (oval(g, s * 9, -33, 5), done(g, "#b9783f", 2.4));
    oval(g, 0, -10, 13, 11);
    done(g, "#b9783f", 2.6);
    oval(g, 0, -25, 12, 11);
    done(g, back ? "#b9783f" : "#c98a4f", 2.6);
    if (back) {
      oval(g, 0, -6, 4.5, 4);
      done(g, "#c98a4f", 2);
      return;
    }
    for (const s of [-1, 1]) (oval(g, s * 4, -27, 1.6), done(g, C.ink, 0));
    oval(g, 0, -22, 3, 2);
    done(g, C.ink, 0);
  }
};
const SMALL = ["vase", "candle", "bottle", "books", "ball", "jar", "bear"];
/** A cat, black for a shadow. */
const catShape = (g: G, pose: string, c: string, tails: number, t: number, flat = false) => {
  const d = flat ? 0 : 2.6,
    dark = flat ? c : "#4a4560";
  const tail = (a: number) => {
    g.save();
    g.translate((pose === "sit" ? 18 : 34) * (a && pose === "sit" ? -1 : 1), -7);
    if (a && pose === "sit") g.scale(-1, 1);
    else g.rotate(a + (flat ? 0 : Math.sin(t * 1.4) * 0.06));
    const p = "M0 0C22 4 30 -10 22 -26";
    if (!flat) curve(g, p, 0, 0, null, 13, C.ink);
    curve(g, p, 0, 0, null, flat ? 11 : 8, c);
    g.restore();
  };
  for (let i = 0; i < tails; i++) tail(i ? -1.05 : 0);
  if (pose === "sit") {
    curve(g, "M-19 0C-24 -22 -14 -46 0 -46C15 -46 25 -20 21 0Z", 0, 0, c, d);
    g.translate(-2, -56);
  } else {
    curve(g, "M-38 0C-44 -20 -20 -28 6 -26C32 -26 42 -12 38 0Z", 0, 0, c, d);
    g.translate(-32, -22);
  }
  curve(g, "M-17 -3L-19 -21L-9 -14H9L19 -21L17 -3C16 14 -16 14 -17 -3Z", 0, 0, c, d);
  if (flat) return;
  for (const s of [-1, 1])
    if (pose === "sit") {
      oval(g, s * 7, -3, 3.6, 4.6);
      done(g, "#ffe05a", 1.6);
      oval(g, s * 7, -3, 1.3, 3.6);
      done(g, C.ink, 0);
    } else curve(g, "M-4 -2Q0 2 4 -2", s * 7, 0, null, 2);
  curve(g, "M-2 3H2L0 6Z", 0, 0, "#ff9db0", 1);
  for (const s of [-1, 1]) line(g, [s * 10, 5, s * 21, 3], dark, 1.6);
};
/** Who can stand at the mirror (no hats: from behind one sees the hair), and who sleeps. */
export const WASH = [1, 6, 8, 13, 14, 17, 19],
  SLEEP = [...WASH, 9, 10, 24];
const CATS = ["#9b97b3", "#d98a3c", "#51496b", "#d9c9b0"];

/* ---------- all kinds ---------- */
export const KINDS: Record<string, Kind> = {
  window: {
    name: t("the window"),
    box: () => [-58, -70, 116, 140],
    make: (r, room) => ({
      night: room.house.night,
      weather: room.house.weather,
      winter: room.house.winter,
      star: false,
      /* an open window, and a curtain that blows: together they are right */
      ...(r() < 0.3 && room.house.weather === "clear" ? { open: true, blow: true } : { open: false, blow: false }),
      sun: r() < 0.5,
      c: pick(r, PAINT),
      fixed: true,
    }),
    draw: (g, st, _room, t) => {
      const blow = st.blow ? 1 : 0;
      box(g, -46, -58, 92, 112, 3);
      done(g, "#fff6ea", 2.8);
      g.save();
      box(g, -39, -51, 78, 98, 1);
      g.clip();
      const sky = g.createLinearGradient(0, -51, 0, 47);
      sky.addColorStop(0, st.night ? "#151b45" : st.weather === "clear" ? "#6fb4ee" : "#8fa0b8");
      sky.addColorStop(1, st.night ? "#3a3f7a" : st.weather === "clear" ? "#cfeaff" : "#c9d2de");
      g.fillStyle = sky;
      g.fillRect(-39, -51, 78, 98);
      if (st.weather === "clear") {
        if (st.night) {
          for (const [x, y] of [
            [-30, -40],
            [-8, -44],
            [-26, -12],
            [30, -44],
            [4, -20],
          ])
            line(g, [x, y, x, y + 0.1], "#fff", 2.6);
          /* the moon: a thin one, the dark part is there too */
          oval(g, 16, -26, 16);
          g.fillStyle = "#222a5c";
          g.fill();
          if (st.full) (oval(g, 16, -26, 16), done(g, "#fff2b8", 0));
          else curve(g, "M16 -42A16 16 0 1 1 5 -14.500A17 17 0 0 0 16 -42Z", 0, 0, "#fff2b8", 0);
          if (st.star)
            curve(
              g,
              "M0 -8.5L2.5 -2.5L8.5 -2.5L3.5 1.5L6 7.5L0 3.5L-6 7.5L-3.5 1.5L-8.5 -2.5L-2.5 -2.5Z",
              10,
              -28,
              "#fff",
              0,
            );
        } else {
          oval(g, 18, -30, 12);
          done(g, "#ffe05a", 2.2);
          curve(g, "M-32 -26C-32 -34 -22 -36 -18 -31C-12 -36 -2 -32 -4 -26Z", 0, 0, "#fff", 0);
        }
      }
      curve(
        g,
        "M-45 22C-25 8 0 12 45 20V60H-45Z",
        0,
        0,
        st.winter ? (st.night ? "#aebbe0" : "#f2f8ff") : st.night ? "#27506a" : "#7fc46a",
        2.2,
      );
      /* a tree */
      line(g, [-20, 24, -20, 2], C.ink, 7);
      line(g, [-20, 24, -20, 2], "#7a5236", 3.6);
      if (st.winter) {
        for (const p of [
          [-20, 6, -31, -7],
          [-20, 9, -10, -5],
          [-20, 2, -20, -12],
        ])
          (line(g, p, C.ink, 4.4),
            line(
              g,
              p.map((v, i) => (i % 2 ? v - 2 : v)),
              "#fff",
              1.6,
            ));
      } else {
        oval(g, -20, -4, 15, 14);
        done(g, st.night ? "#2f6b52" : "#4fa85a", 2.2);
      }
      if (st.winter && !st.flower) {
        oval(g, 18, 26, 10);
        done(g, "#fff", 2);
        oval(g, 18, 12, 7);
        done(g, "#fff", 2);
        box(g, 13, 0, 10, 7, 1);
        done(g, C.ink, 0);
        curve(g, "M0 0L8 1L0 3Z", 18, 12, "#ff8a2e", 1);
      }
      if (st.flower) {
        line(g, [16, 40, 16, 4], "#3f8a4c", 4.4);
        curve(g, "M0 0C10 -10 18 -4 16 0C10 6 4 4 0 0Z", 16, 26, "#4fa85a", 1.8);
        for (let i = 0; i < 11; i++) {
          const a = i * 0.571;
          oval(g, 16 + Math.cos(a) * 12, 0 + Math.sin(a) * 12, 6, 4, a);
          done(g, "#ffc928", 1.6);
        }
        oval(g, 16, 0, 8.5);
        done(g, "#7a4b2a", 2);
      }
      if (st.weather !== "clear")
        for (let i = 0; i < 20; i++) {
          const x = -42 + spot(i, 1) * 88,
            y = -56 + ((spot(i, 2) * 3 + t * (st.weather === "rain" ? 1.5 : 0.25)) % 1) * 106;
          if (st.weather === "rain") line(g, [x, y, x - 3, y + 11], "rgba(220,235,255,.85)", 2);
          else line(g, [x, y, x, y + 0.1], "#fff", 5);
        }
      g.restore();
      if (st.open) {
        curve(g, "M58 -66H34C36 -30 42 10 40 64H58Z", 0, 0, st.c, 2.6);
        poly(g, [39, -51, 58, -62, 58, 56, 39, 47]);
        done(g, "rgba(210,235,250,.5)", 4.4);
      } else {
        line(g, [0, -51, 0, 47], C.ink, 7);
        line(g, [0, -51, 0, 47], "#fff6ea", 3);
        line(g, [-39, -6, 39, -6], C.ink, 7);
        line(g, [-39, -6, 39, -6], "#fff6ea", 3);
        box(g, -4, -3, 8, 13, 2);
        done(g, C.gold, 2);
      }
      box(g, -52, 52, 104, 9, 2);
      done(g, "#fff6ea", 2.6);
      /* the curtains */
      const w = Math.sin(t * 2.4) * 4 * blow;
      curve(
        g,
        blow
          ? `M-58 -66H-26C-26 -40 ${-4 + w} -20 ${20 + w} ${4 + w}C${2 + w} 12 ${-12 + w} 30 ${-18 + w} 44C-34 10 -50 0 -58 -14Z`
          : "M-58 -66H-28C-30 -30 -36 10 -34 64H-58Z",
        0,
        0,
        st.c,
        2.6,
      );
      if (!st.open) curve(g, "M58 -66H28C30 -30 36 10 34 64H58Z", 0, 0, st.c, 2.6);
      line(g, [-62, -67, 62, -67], C.ink, 9);
      line(g, [-62, -67, 62, -67], C.woodL, 4.6);
    },
    wrongs: {
      star: {
        why: t("A star shines in front of the dark part of the moon. But the moon is still there, all of it."),
        hard: 3,
        spoil: (st) => (st.night && st.weather === "clear" ? void (st.star = true) : false),
        area: () => [-14, -54, 54, 50],
      },
      blow: {
        why: t("The curtain blows into the room, and the window is shut."),
        hard: 1,
        spoil: (st) => {
          st.open = false;
          st.blow = true;
        },
      },
      flower: {
        why: t("It is snowing out there, and a sunflower is in bloom."),
        hard: 1,
        spoil: (st) => (st.winter ? void (st.flower = true) : false),
        area: () => [-8, -20, 50, 66],
      },
    },
    check: (st) => [
      ...(st.star && st.night && st.weather === "clear" ? ["star"] : []),
      ...(st.blow && !st.open ? ["blow"] : []),
      ...(st.flower && st.winter ? ["flower"] : []),
    ],
  },
  clock: {
    name: t("the clock"),
    box: () => [-34, -34, 68, 68],
    make: (r, room) => ({ time: room.house.time, back: false, c: pick(r, PAINT) }),
    draw: (g, st) => {
      oval(g, 0, 0, 33);
      done(g, st.c, 2.8);
      oval(g, 0, 0, 26);
      done(g, "#fffaf0", 2.4);
      const o = st.back ? ["12", "9", "6", "3"] : ["12", "3", "6", "9"];
      o.forEach((n, i) => {
        const a = (i * Math.PI) / 2;
        words(g, figures(n), Math.sin(a) * 18.5, -Math.cos(a) * 17.5 + 5, 14, C.ink, 0);
      });
      hands(g, st.time, 1);
    },
    wrongs: {
      back: {
        why: t("The three and the nine have changed places. This clock runs backwards."),
        hard: 2,
        spoil: (st) => void (st.back = true),
      },
    },
    check: (st) => (st.back ? ["back"] : []),
  },
  pendulum: {
    name: t("the big clock"),
    box: () => [-28, -58, 56, 122],
    make: (_r, room) => ({ time: room.house.time, up: false }),
    draw: (g, st, _room, t) => {
      const a = Math.sin(t * 2.6) * 0.2;
      g.save();
      g.rotate(st.up ? Math.PI + a : a);
      line(g, [0, 0, 0, 52], C.ink, 6);
      line(g, [0, 0, 0, 52], C.gold, 2.6);
      oval(g, 0, 53, 10);
      done(g, C.gold, 2.6);
      g.restore();
      box(g, -25, -26, 50, 54, [22, 22, 5, 5]);
      done(g, C.woodD, 2.8);
      oval(g, 0, -1, 20);
      done(g, "#fffaf0", 2.4);
      for (let i = 0; i < 12; i++) {
        const q = (i * Math.PI) / 6;
        line(
          g,
          [Math.sin(q) * 15, -1 - Math.cos(q) * 15, Math.sin(q) * 17.5, -1 - Math.cos(q) * 17.5],
          C.ink,
          i % 3 ? 1.6 : 3,
        );
      }
      g.translate(0, -1);
      hands(g, st.time, 0.78);
    },
    wrongs: {
      up: {
        why: t("The pendulum swings above the clock. Pendulums hang."),
        hard: 1,
        spoil: (st) => void (st.up = true),
      },
    },
    check: (st) => (st.up ? ["up"] : []),
  },
  alarm: {
    name: t("the alarm clock"),
    box: () => [-24, -50, 48, 50],
    make: (r, room) => ({ time: room.house.time, c: pick(r, PAINT) }),
    draw: (g, st) => {
      for (const s of [-1, 1]) {
        line(g, [s * 10, -8, s * 15, 0], C.ink, 5);
        oval(g, s * 11, -42, 8, 6, s * 0.6);
        done(g, C.gold, 2.4);
      }
      oval(g, 0, -23, 21);
      done(g, st.c, 2.6);
      oval(g, 0, -23, 16);
      done(g, "#fffaf0", 2.2);
      for (let i = 0; i < 4; i++) {
        const q = (i * Math.PI) / 2;
        line(g, [Math.sin(q) * 11.5, -23 - Math.cos(q) * 11.5, Math.sin(q) * 14, -23 - Math.cos(q) * 14], C.ink, 2.6);
      }
      g.translate(0, -23);
      hands(g, st.time, 0.6);
    },
    wrongs: {},
    check: () => [],
  },
  hanging: {
    name: t("the lamp"),
    box: (st) => (st.lean ? [-10, 0, 112, 120] : [-44, 0, 88, 118]),
    make: (r) => ({ lean: 0, c: pick(r, PAINT) }),
    draw: (g, st) => {
      g.rotate(-st.lean);
      line(g, [0, -4, 0, 70], C.ink, 3.4);
      const l = g.createRadialGradient(0, 104, 8, 0, 104, 90);
      l.addColorStop(0, "rgba(255,226,130,.5)");
      l.addColorStop(1, "rgba(255,226,130,0)");
      g.fillStyle = l;
      oval(g, 0, 104, 90);
      g.fill();
      oval(g, 0, 102, 11);
      done(g, "#fff6c0", 2.4);
      curve(g, "M-40 102C-38 76 -20 66 0 66C20 66 38 76 40 102Q0 92 -40 102Z", 0, 0, st.c, 2.8);
    },
    wrongs: {
      lean: {
        why: t("The lamp hangs to the side, and nothing holds it there."),
        hard: 1,
        spoil: (st) => void (st.lean = 0.62),
      },
    },
    check: (st) => (Math.abs(st.lean) > 0.05 ? ["lean"] : []),
  },
  lamp: {
    name: t("the lamp"),
    box: () => [-32, -168, 92, 204],
    make: (r) => ({ on: true, plug: true, c: pick(r, ["#ffcf5a", "#f29a6a", "#ffe9b8"]) }),
    draw: (g, st, room, _t, me) => {
      const d = me.x < 180 ? 1 : -1;
      oval(g, 0, 0, 22, 6);
      done(g, C.woodD, 2.6);
      rod(g, [0, -2, 0, -120], C.gold, 4);
      if (st.on) {
        const l = g.createRadialGradient(0, -130, 10, 0, -130, 130);
        l.addColorStop(0, "rgba(255,226,130,.55)");
        l.addColorStop(1, "rgba(255,226,130,0)");
        g.fillStyle = l;
        oval(g, 0, -130, 130);
        g.fill();
      }
      poly(g, [-18, -164, 18, -164, 31, -116, -31, -116]);
      done(g, st.on ? st.c : "#8f8798", 2.8);
      /* the wire, the socket and the plug */
      box(g, d * 44 - 10, -52, 20, 22, 4);
      done(g, "#fff6ea", 2.4);
      if (st.plug) {
        curve(g, `M${d * 20} 0C${d * 46} 12 ${d * 60} -10 ${d * 44} -36`, 0, 0, null, 3.4);
        box(g, d * 44 - 6, -47, 12, 13, 3);
        done(g, C.ink, 0);
      } else {
        for (const x of [-4, 4]) (oval(g, d * 44 + x, -41, 2), done(g, C.ink, 0));
        curve(g, `M${d * 18} 0C${d * 26} 6 ${d * 12} 26 ${d * 24} 25`, 0, 0, null, 3.4);
        box(g, d * 30 - 7, 19, 14, 12, 3);
        done(g, "#4a4060", 2.4);
        for (const y of [22, 28]) line(g, [d * 37, y, d * 44, y], C.gold, 2.6);
      }
      void room;
    },
    wrongs: {
      plug: {
        why: t("The lamp is on, and its plug lies on the floor."),
        hard: 2,
        spoil: (st) => {
          st.on = true;
          st.plug = false;
        },
        area: () => [-32, -168, 84, 204],
      },
    },
    check: (st) => (st.on && !st.plug ? ["plug"] : []),
  },
  cat: {
    name: t("the cat"),
    box: () => [-46, -80, 112, 86],
    make: (r) => {
      const pose = pick(r, ["sit", "lie"]);
      return { pose, shadow: pose, tails: 1, c: pick(r, CATS) };
    },
    draw: (g, st, room, t, me) => {
      const d = away(room, me.x);
      g.save();
      g.translate(d * 26, -13);
      g.scale(1.12, 1.12);
      catShape(g, st.shadow, "rgba(35,18,56,.42)", 1, 0, true);
      g.restore();
      g.save();
      catShape(g, st.pose, st.c, st.tails, t);
      g.restore();
    },
    wrongs: {
      shadow: {
        why: "", // depends on how it sits, see reason()
        hard: 2,
        spoil: (st) => void (st.shadow = st.pose === "sit" ? "lie" : "sit"),
      },
      tails: { why: t("The cat has two tails. That is one too many."), hard: 2, spoil: (st) => void (st.tails = 2) },
    },
    check: (st) => [...(st.shadow !== st.pose ? ["shadow"] : []), ...(st.tails !== 1 ? ["tails"] : [])],
  },
  dresser: {
    name: t("the mirror"),
    box: () => [-66, -190, 132, 190],
    make: (r) => {
      const all = ["vase", "bottle", "bear", "jar"],
        a = all.splice(Math.floor(r() * all.length), 1)[0],
        b = all.splice(Math.floor(r() * all.length), 1)[0],
        items = r() < 0.5 ? [a, "candle", b] : [a, b, "candle"],
        lit = r() < 0.4;
      return { items, mirror: [...items], lit, litM: lit, c: pick(r, PAINT) };
    },
    draw: (g, st, _room, t) => {
      box(g, -56, -188, 112, 112, [50, 50, 6, 6]);
      done(g, C.woodL, 2.8);
      g.save();
      box(g, -48, -180, 96, 100, [44, 44, 3, 3]);
      g.fillStyle = "#b9d8e8";
      g.fill();
      g.strokeStyle = C.ink;
      g.lineWidth = 2.4;
      g.stroke();
      g.clip();
      line(g, [-40, -84, 0, -190], "rgba(255,255,255,.5)", 9);
      g.fillStyle = "#9cc0d4";
      g.fillRect(-60, -98, 120, 30);
      line(g, [-60, -98, 60, -98], "rgba(30,20,50,.4)", 2);
      st.mirror.forEach((q: string, i: number) => {
        if (!q) return;
        g.save();
        g.translate((i - 1) * 31, -97);
        g.scale(0.86, 0.86);
        g.globalAlpha = 0.86;
        small(g, q, st.c, st.litM, t, true);
        g.restore();
      });
      g.restore();
      box(g, -66, -78, 132, 11, 3);
      done(g, C.woodL, 2.8);
      box(g, -60, -67, 120, 60, 3);
      done(g, C.wood, 2.8);
      line(g, [0, -66, 0, -8], C.ink, 2.4);
      for (const s of [-1, 1])
        (oval(g, s * 12, -38, 4), done(g, C.gold, 2.2), line(g, [s * 50, -6, s * 50, 0], C.ink, 8));
      st.items.forEach((q: string, i: number) => {
        g.save();
        g.translate((i - 1) * 39, -77);
        g.scale(1.02, 1.02);
        small(g, q, st.c, st.lit, t);
        g.restore();
      });
    },
    wrongs: {
      gone: {
        why: "", // names the thing, see reason()
        hard: 2,
        spoil: (st, r) => void (st.mirror[Math.floor(r() * 3)] = ""),
      },
      lit: {
        why: "", // which candle burns, see reason()
        hard: 2,
        spoil: (st) => void (st.litM = !st.lit),
      },
      swap: {
        why: "", // names the things, see reason()
        hard: 3,
        spoil: (st, r) => {
          const a = r() < 0.5 ? 0 : 1;
          [st.mirror[a], st.mirror[a + 1]] = [st.mirror[a + 1], st.mirror[a]];
        },
      },
    },
    check: (st) => [
      ...(st.mirror.includes("") ? ["gone"] : st.mirror.join() !== st.items.join() ? ["swap"] : []),
      ...(st.lit !== st.litM && st.items.includes("candle") && st.mirror.includes("candle") ? ["lit"] : []),
    ],
  },
  washer: {
    name: t("the mirror"),
    box: () => [-78, -236, 156, 236],
    make: (r) => {
      const arm = r() < 0.5 ? 1 : -1;
      return { arm, armM: arm, there: true, who: pick(r, WASH), c: pick(r, PAINT) };
    },
    draw: (g, st, _room, t) => {
      const l = LOOKS[st.who],
        skin = SKIN[l.skin],
        brush = Math.sin(t * 13) * 2.4;
      const arm = (d: number, back: boolean) => {
        /* the arm that brushes, from the shoulder to the mouth */
        const p = [d * 36, 26, d * 58, 4 + brush, d * (back ? 34 : 20), -14 + brush];
        line(g, p, C.ink, 21);
        line(g, p, l.coat, 15);
        oval(g, p[4], p[5], 10);
        done(g, skin, 2.6);
        if (!back)
          (line(g, [p[4], p[5] - 2, 3 * d, p[5] - 2], C.ink, 7),
            line(g, [p[4], p[5] - 2, 3 * d, p[5] - 2], "#5fd0e0", 3.4));
      };
      /* the mirror */
      box(g, -70, -232, 140, 124, 14);
      done(g, "#fff6ea", 3);
      g.save();
      box(g, -61, -223, 122, 106, 8);
      g.fillStyle = "#bfe0ee";
      g.fill();
      g.strokeStyle = C.ink;
      g.lineWidth = 2.4;
      g.stroke();
      g.clip();
      line(g, [-56, -130, -14, -236], "rgba(255,255,255,.55)", 12);
      line(g, [-34, -120, 4, -236], "rgba(255,255,255,.35)", 5);
      if (st.there) {
        g.save();
        g.translate(0, -160);
        g.scale(0.88, 0.88);
        curve(g, "M-46 70C-46 30 -20 28 0 28C20 28 46 30 46 70Z", 0, 0, l.coat, 2.8);
        head(g, st.who, { signs: [0, 0, 0, 0, 0, 0], mood: "calm", time: t });
        g.translate(0, 32);
        arm(st.armM, false);
        g.restore();
      }
      g.restore();
      /* the basin, and somebody seen from behind */
      for (const x of [-17, 17]) {
        line(g, [x, -8, x, 34], C.ink, 27);
        line(g, [x, -8, x, 34], "#4a4668", 21);
        curve(g, "M-14 8C-15 -8 15 -8 14 8Z", x, 38, "#5a3420", 2.6);
      }
      box(g, -58, -84, 116, 22, [4, 4, 16, 16]);
      done(g, "#fff", 2.8);
      box(g, -14, -62, 28, 62, 3);
      done(g, "#e8eef4", 2.8);
      g.save();
      g.translate(0, -62);
      curve(g, "M-44 62C-52 10 -34 -8 0 -8C34 -8 52 10 44 62Z", 0, 0, l.coat, 2.8);
      box(g, -9, -18, 18, 14, 3);
      done(g, skin, 2.6);
      g.translate(0, -44);
      for (const s of [-1, 1]) (oval(g, s * 30, 2, 6, 8), done(g, skin, 2.6));
      if (l.cut === 4)
        for (const s of [-1, 1])
          for (let i = 0; i < 3; i++) (oval(g, s * 30, 18 + i * 11, 7, 7.5), done(g, l.hair, 2.4));
      if (l.cut === 3)
        for (let i = 0; i < 12; i++) {
          const a = i * 0.524;
          oval(g, Math.cos(a) * 32, Math.sin(a) * 28 - 8, 13);
          done(g, l.hair, 2.6);
        }
      curve(g, "M-31 6C-38 -44 38 -44 31 6C28 32 -28 32 -31 6Z", 0, 0, l.hair, l.cut === 3 ? 0 : 2.8);
      g.translate(0, 34);
      arm(st.arm, true);
      g.restore();
    },
    wrongs: {
      arm: {
        why: "", // which arm, see reason()
        hard: 2,
        spoil: (st) => void (st.armM = -st.arm),
      },
      none: {
        why: t("Somebody stands right in front of the mirror, and there is nobody in it."),
        hard: 1,
        spoil: (st) => void (st.there = false),
      },
    },
    check: (st) => [...(!st.there ? ["none"] : st.armM !== st.arm ? ["arm"] : [])],
  },
  sea: {
    name: t("the painting"),
    box: () => [-52, -42, 104, 84],
    make: (r) => ({ tilt: 0, wind: r() < 0.5 ? 1 : -1, smoke: 0, day: r() < 0.6 }),
    draw: (g, st) => {
      const smoke = st.smoke || st.wind;
      box(g, -52, -42, 104, 84, 3);
      done(g, C.gold, 2.8);
      g.save();
      box(g, -44, -34, 88, 68, 1);
      g.fillStyle = st.day ? "#cdeaf5" : "#ffc9a0";
      g.fill();
      g.strokeStyle = C.ink;
      g.lineWidth = 2.2;
      g.stroke();
      g.clip();
      /* the ship: a chimney with smoke and a flag at the back */
      g.save();
      g.translate(st.ship ?? 0, 12);
      const w = st.wind;
      for (let i = 0; i < 4; i++) {
        oval(g, 3 + smoke * i * 9, -32 - i * 3, 4 + i * 1.7);
        g.fillStyle = "#8d8798";
        g.fill();
      }
      box(g, -3, -28, 11, 18, 1);
      done(g, "#d9573f", 2.2);
      line(g, [-20, -8, -20, -30], C.ink, 2.6);
      poly(g, [-20, -30, -20 + w * 17, -25, -20, -20]);
      done(g, "#4f9a62", 2);
      box(g, -14, -14, 30, 8, 1);
      done(g, "#fff", 2.2);
      curve(g, "M-30 -7H30L22 10H-22Z", 0, 0, "#3a4a7a", 2.4);
      g.restore();
      g.save();
      g.rotate(st.tilt);
      curve(g, "M-80 15Q-70 10 -60 15T-40 15T-20 15T0 15T20 15T40 15T60 15T80 15V80H-80Z", 0, 0, "#3f8fc0", 2.4);
      line(g, [-24, 26, -10, 26], "#cdeaf5", 2.6);
      line(g, [8, 24, 24, 24], "#cdeaf5", 2.6);
      g.restore();
      g.restore();
    },
    wrongs: {
      tilt: {
        why: t("The painting hangs straight, but the sea in it is a slope. Water lies level."),
        hard: 1,
        spoil: (st, r) => void (st.tilt = r() < 0.5 ? 0.27 : -0.27),
      },
      wind: {
        why: t("The flag blows one way and the smoke the other. There is only one wind."),
        hard: 3,
        spoil: (st) => void (st.smoke = -st.wind),
      },
    },
    check: (st) => [
      ...(Math.abs(st.tilt) > 0.03 ? ["tilt"] : []),
      ...(st.smoke && st.smoke !== st.wind ? ["wind"] : []),
    ],
  },
  family: {
    name: t("the photo"),
    box: () => [-50, -44, 100, 88],
    make: (r) => {
      const a = [3, 9, 13, 18, 19, 25][Math.floor(r() * 6)],
        b = [6, 7, 14, 23, 17, 24][Math.floor(r() * 6)];
      return { a, b, hand: false };
    },
    draw: (g, st) => {
      box(g, -50, -44, 100, 88, 3);
      done(g, C.woodD, 2.8);
      g.save();
      box(g, -42, -36, 84, 72, 1);
      g.fillStyle = "#e6d3b0";
      g.fill();
      g.strokeStyle = C.ink;
      g.lineWidth = 2.2;
      g.stroke();
      g.clip();
      [st.a, st.b].forEach((w: number, i) => {
        const x = i ? 19 : -19;
        curve(g, "M-19 0C-19 -20 -9 -22 0 -22C9 -22 19 -20 19 0Z", x, 38, LOOKS[w].coat, 2.4);
        g.save();
        g.translate(x, -2);
        g.scale(0.47, 0.47);
        head(g, w, { signs: [0, 0, 0, 0, 0, 0], mood: "glad", time: 0.4 });
        g.restore();
      });
      if (st.hand) {
        /* fingers that come from behind, from nobody */
        g.save();
        g.translate(35, 20);
        for (let i = 0; i < 4; i++) {
          line(g, [i * 4.4 - 6, -4, i * 4.4 - 7, 9 - Math.abs(i - 1.5)], C.ink, 7);
          line(g, [i * 4.4 - 6, -4, i * 4.4 - 7, 9 - Math.abs(i - 1.5)], "#cfe0d0", 3.6);
        }
        oval(g, 1, -6, 10, 6);
        done(g, "#cfe0d0", 2.2);
        line(g, [9, -8, 24, -14], C.ink, 12);
        line(g, [9, -8, 24, -14], "#3a3448", 8);
        g.restore();
      }
      g.restore();
    },
    wrongs: {
      hand: {
        why: t("Two people in the photo, and a hand on the shoulder that belongs to neither of them."),
        hard: 2,
        spoil: (st) => void (st.hand = true),
      },
    },
    check: (st) => (st.hand ? ["hand"] : []),
  },
  person: {
    name: t("the armchair"),
    box: () => [-58, -162, 116, 176],
    make: (r) => {
      const knit = r() < 0.5;
      return {
        who: Math.floor(r() * LOOKS.length),
        knit,
        flip: false,
        hands: 2,
        wave: false,
        wool: pick(r, PAINT),
        scarf: "",
        c: pick(r, PAINT),
      };
    },
    draw: (g, st, room, t, me) => {
      const l = LOOKS[st.who],
        skin = SKIN[l.skin],
        d = away(room, me.x),
        wool = st.wool;
      /* the shadow on the wall */
      g.save();
      g.translate(d * 34, -12);
      g.fillStyle = "rgba(35,18,56,.3)";
      box(g, -56, -138, 112, 140, [40, 40, 0, 0]);
      g.fill();
      oval(g, 0, -146, 30, 34);
      g.fill();
      if (st.wave) {
        curve(g, `M${d * 30} -90L${d * 66} -140L${d * 60} -172`, 0, 0, null, 17, "rgba(35,18,56,.42)");
        for (const a of [-0.5, 0, 0.5])
          line(g, [d * 60, -174, d * 60 + Math.sin(a) * 20, -174 - Math.cos(a) * 20], "rgba(35,18,56,.42)", 7);
      }
      g.restore();
      /* the chair, the person */
      curve(g, "M-50 -20C-56 -110 -40 -134 0 -134C40 -134 56 -110 50 -20Z", 0, 0, st.c, 3);
      curve(g, "M-32 -8C-36 -70 -24 -86 0 -86C24 -86 36 -70 32 -8Z", 0, 0, l.coat, 2.8);
      g.save();
      g.translate(0, -112);
      g.scale(0.84, 0.84);
      head(g, st.who, { signs: [0, 0, 0, 0, 0, 0], mood: "down", time: t, beard: st.beard });
      g.restore();
      for (const s of [-1, 1]) {
        curve(g, `M${s * 30} -72C${s * 48} -62 ${s * 46} -44 ${s * 26} -38`, 0, 0, null, 18);
        curve(g, `M${s * 30} -72C${s * 48} -62 ${s * 46} -44 ${s * 26} -38`, 0, 0, null, 12.5, l.coat);
      }
      if (st.knit) {
        /* a scarf that grows, and the ball it comes from */
        const c = st.scarf || wool;
        curve(g, "M-19 -44H19L22 2H-15Z", 0, 0, c, 2.6);
        for (let y = -34; y < 0; y += 10) line(g, [-14, y, 17, y], "rgba(255,255,255,.55)", 2.4);
        line(g, [-28, -58, 16, -40], C.ink, 5);
        line(g, [28, -58, -16, -40], C.ink, 5);
        line(g, [-28, -58, 16, -40], C.gold, 2);
        line(g, [28, -58, -16, -40], C.gold, 2);
      } else {
        g.save();
        g.translate(0, -48);
        poly(g, [-29, -20, 0, -15, 29, -20, 29, 17, 0, 22, -29, 17]);
        done(g, "#c9483f", 2.8);
        line(g, [0, -15, 0, 22], C.ink, 2.4);
        /* a house with a tree on the cover */
        g.save();
        if (st.flip) (g.translate(0, 2), g.rotate(Math.PI));
        poly(g, [5, -2, 14.5, -11, 24, -2]);
        done(g, "#fff", 1.8);
        box(g, 8, -2, 13, 12, 0);
        done(g, "#ffe05a", 1.8);
        line(g, [-15, 11, -15, 0], "#fff", 3.4);
        oval(g, -15, -4, 7.5);
        done(g, "#8edc8a", 1.8);
        g.restore();
        g.restore();
      }
      for (const s of [-1, 1]) (oval(g, s * 27, -42, 9, 8), done(g, skin, 2.6));
      for (const s of [-1, 1]) {
        box(g, s * 50 - 15, -66, 30, 62, [13, 13, 5, 5]);
        done(g, st.c, 3);
      }
      box(g, -40, -12, 80, 12, 3);
      done(g, st.c, 3);
      for (const x of [-15, 15]) {
        line(g, [x, -10, x, 3], C.ink, 19);
        line(g, [x, -10, x, 3], "#4a4668", 13.5);
        curve(g, "M-11 9C-12 -4 12 -4 11 9Z", x, 5, "#5a3420", 2.6);
      }
      if (st.knit) {
        curve(g, "M6 0C10 12 26 14 34 2", 0, 0, null, 3.4, st.scarf || wool);
        oval(g, 40, -8, 14);
        done(g, wool, 2.8);
        for (const a of [-0.5, 0.2, 0.9]) curve(g, "M-12 0Q0 -8 12 0", 40, -8 + a * 7, null, 2, "rgba(255,255,255,.6)");
      }
      if (st.hands > 2) {
        /* one hand more, with a cup */
        line(g, [50, -92, 60, -104], C.ink, 17);
        line(g, [50, -92, 60, -104], l.coat, 11.5);
        oval(g, 60, -110, 9);
        done(g, skin, 2.6);
        box(g, 50, -132, 20, 18, 3);
        done(g, "#fff", 2.4);
      }
    },
    wrongs: {
      flip: {
        why: t("The book is upside down. Nobody can read it like that."),
        hard: 1,
        spoil: (st) => {
          st.knit = false;
          st.flip = true;
        },
      },
      hands: {
        why: t("Two hands are busy, and a third one holds a cup."),
        hard: 1,
        spoil: (st) => void (st.hands = 3),
      },
      wave: {
        why: t("The shadow on the wall is waving. The person in the chair isn't."),
        hard: 1,
        spoil: (st) => void (st.wave = true),
        area: () => [-100, -204, 200, 210],
      },
      wool: {
        why: t("The ball of wool has one colour, and the scarf that comes out of it another."),
        hard: 2,
        spoil: (st, r) => {
          st.knit = true;
          st.scarf = pick(
            r,
            PAINT.filter((c) => c !== st.wool),
          );
        },
        area: () => [-30, -62, 90, 70],
      },
    },
    check: (st) => [
      ...(!st.knit && st.flip ? ["flip"] : []),
      ...(st.hands !== 2 ? ["hands"] : []),
      ...(st.wave ? ["wave"] : []),
      ...(st.knit && st.scarf && st.scarf !== st.wool ? ["wool"] : []),
    ],
  },
  chair: {
    name: t("the chair"),
    box: () => [-32, -100, 64, 106],
    make: (r, room, me) => ({ leg: 0, shade: away(room, me.x), c: pick(r, PAINT) }),
    draw: (g, st) => {
      floorShade(g, 26, st.shade, 50);
      for (const x of [-15, 15]) line(g, [x, -42, x, -9], C.ink, 6);
      rod(g, [-22, -46, -22, -94], C.wood, 5);
      rod(g, [22, -46, 22, -94], C.wood, 5);
      box(g, -26, -99, 52, 19, 6);
      done(g, C.woodL, 2.8);
      rod(g, [-20, -66, 20, -66], C.wood, 4);
      for (const s of [-1, 1]) if (st.leg !== s) rod(g, [s * 23, -42, s * 25, -2], C.wood, 6);
      box(g, -30, -52, 60, 13, 5);
      done(g, st.c, 2.8);
    },
    wrongs: {
      leg: {
        why: t("One of the front legs is missing, and the chair stands as if nothing had happened."),
        hard: 2,
        spoil: (st, r) => void (st.leg = r() < 0.5 ? -1 : 1),
      },
    },
    check: (st) => (st.leg ? ["leg"] : []),
  },
  plant: {
    name: t("the plant"),
    box: () => [-34, -104, 68, 110],
    make: (r, room, me) => ({ shade: away(room, me.x), c: pick(r, PAINT), n: Math.floor(r() * 2) }),
    draw: (g, st, _room, t) => {
      floorShade(g, 20, st.shade, 56);
      const w = Math.sin(t * 0.9) * 0.02;
      for (let i = 0; i < 7; i++) {
        g.save();
        g.translate(0, -36);
        g.rotate((i - 3) * 0.33 + w);
        if (st.size) g.scale(st.size, st.size);
        if (st.n) curve(g, "M0 0C-12 -16 -12 -42 0 -64C12 -42 12 -16 0 0Z", 0, 0, i % 2 ? "#4fa85a" : "#3f8f52", 2.4);
        else
          (line(g, [0, 0, 0, -48], "#3f8a4c", 4), oval(g, 0, -54, 11, 13), done(g, i % 2 ? "#5fb86a" : "#46a05a", 2.4));
        g.restore();
      }
      poly(g, [-21, -38, 21, -38, 15, 0, -15, 0]);
      done(g, st.c, 2.8);
      box(g, -24, -43, 48, 10, 3);
      done(g, st.c, 2.8);
    },
    wrongs: {},
    check: () => [],
  },
  stool: {
    name: t("the stool"),
    box: () => [-28, -56, 56, 62],
    make: (r, room, me) => ({ shade: away(room, me.x), c: pick(r, PAINT) }),
    draw: (g, st) => {
      floorShade(g, 22, st.shade, 48);
      for (const s of [-1, 1]) rod(g, [s * 13, -42, s * 21, -2], C.wood, 6);
      rod(g, [0, -42, 0, -8], C.woodD, 5);
      rod(g, [-15, -18, 15, -18], C.wood, 4);
      box(g, -26, -54, 52, 15, 7);
      done(g, st.c, 2.8);
    },
    wrongs: {},
    check: () => [],
  },
  table: {
    name: t("the table"),
    box: (st) => [-st.w / 2, -84, st.w, 88],
    make: () => ({ w: 150, leg: 0 }),
    draw: (g, st) => {
      const w = st.w / 2;
      g.fillStyle = C.shade;
      oval(g, 0, 1, w * 0.9, 9);
      g.fill();
      for (const s of [-1, 1]) line(g, [s * (w - 32), -72, s * (w - 32), -14], C.ink, 9);
      for (const s of [-1, 1]) if (st.leg !== s) rod(g, [s * (w - 14), -70, s * (w - 14), -3], C.wood, 10);
      box(g, -w + 7, -74, st.w - 14, 12, 2);
      done(g, C.wood, 2.8);
      box(g, -w, -84, st.w, 13, 5);
      done(g, C.woodL, 2.8);
    },
    wrongs: {
      leg: {
        why: t("The table has no leg on this side, and it doesn't tip over."),
        hard: 2,
        spoil: (st, r) => void (st.leg = r() < 0.5 ? -1 : 1),
        area: (st) => [st.leg < 0 ? -st.w / 2 - 6 : st.w / 2 - 50, -74, 56, 80],
      },
    },
    check: (st) => (st.leg ? ["leg"] : []),
  },
  cup: {
    name: t("the cup"),
    box: () => [-25, -58, 50, 62],
    make: (r) => ({ down: false, c: pick(r, PAINT) }),
    draw: (g, st, _room, t) => {
      oval(g, 0, -1, 23, 5);
      done(g, "#fff", 2.4);
      oval(g, 16, -14, 7);
      g.strokeStyle = C.ink;
      g.lineWidth = 6.5;
      g.stroke();
      g.strokeStyle = st.c;
      g.lineWidth = 2.6;
      g.stroke();
      curve(g, "M-15 -25H15C15 -8 11 -3 0 -3C-11 -3 -15 -8 -15 -25Z", 0, 0, st.c, 2.6);
      oval(g, 0, -25, 15, 4);
      done(g, "#6a3f25", 2.4);
      for (const s of [-1, 0, 1]) {
        const w = Math.sin(t * 2 + s) * 2;
        if (st.down) {
          curve(g, `M0 0C${-5 + w} 9 ${6 + w} 17 0 28`, -24 + s * 7, -20, null, 6, C.ink);
          curve(g, `M0 0C${-5 + w} 9 ${6 + w} 17 0 28`, -24 + s * 7, -20, null, 3.4, "#fff");
        } else {
          curve(g, `M0 0C${-5 + w} -8 ${6 + w} -15 0 -25`, s * 8, -31, null, 6, "rgba(36,26,46,.5)");
          curve(g, `M0 0C${-5 + w} -8 ${6 + w} -15 0 -25`, s * 8, -31, null, 3.4, "#fff");
        }
      }
    },
    wrongs: {
      down: {
        why: t("The steam runs down over the edge of the cup. Steam rises."),
        hard: 2,
        spoil: (st) => void (st.down = true),
        area: () => [-40, -36, 62, 54],
      },
    },
    check: (st) => (st.down ? ["down"] : []),
  },
  teapot: {
    name: t("the teapot"),
    box: () => [-38, -52, 76, 54],
    make: (r) => ({ spouts: 1, c: pick(r, PAINT) }),
    draw: (g, st) => {
      const spout = "M16 -24C27 -22 25 -40 36 -42L39 -35C32 -32 34 -12 16 -12Z";
      curve(g, spout, 0, 0, st.c, 2.6);
      if (st.spouts > 1) {
        g.save();
        g.scale(-1, 1);
        curve(g, spout, 0, 0, st.c, 2.6);
        g.restore();
      } else {
        curve(g, "M-18 -30C-38 -40 -38 -8 -18 -12", 0, 0, null, 10);
        curve(g, "M-18 -30C-38 -40 -38 -8 -18 -12", 0, 0, null, 4.6, st.c);
      }
      curve(g, "M-22 -20C-22 -44 22 -44 22 -20C22 -2 14 0 0 0C-14 0 -22 -2 -22 -20Z", 0, 0, st.c, 2.8);
      curve(g, "M-13 -36Q0 -47 13 -36Z", 0, 0, st.c, 2.6);
      oval(g, 0, -45, 4.5);
      done(g, C.gold, 2.2);
      for (const x of [-10, 0, 10]) (oval(g, x, -18, 3), done(g, C.cream, 0));
    },
    wrongs: {
      spouts: {
        why: t("The teapot has two spouts and nothing to hold it by."),
        hard: 2,
        spoil: (st) => void (st.spouts = 2),
      },
    },
    check: (st) => (st.spouts > 1 ? ["spouts"] : []),
  },
  candles: {
    name: t("the candles"),
    box: () => [-38, -92, 76, 94],
    make: () => ({ lean: 0 }),
    draw: (g, st, _room, t) => {
      oval(g, 0, -2, 19, 5);
      done(g, C.gold, 2.6);
      rod(g, [0, -4, 0, -44], C.gold, 5);
      curve(g, "M-27 -46C-27 -22 27 -22 27 -46", 0, 0, null, 9);
      curve(g, "M-27 -46C-27 -22 27 -22 27 -46", 0, 0, null, 4.4, C.gold);
      [-27, 0, 27].forEach((x, i) => {
        const y = i === 1 ? -46 : -46;
        oval(g, x, y, 9, 3.4);
        done(g, C.gold, 2.4);
        /* how much of it is left, and whether it burns */
        const h = 21 * (st.h ?? 1);
        box(g, x - 4.5, y - 1 - h, 9, h, 2);
        done(g, "#fff6ea", 2.4);
        if (st.out) line(g, [x, y - 1 - h, x + 1, y - 6 - h], C.ink, 2.4);
        else flame(g, x, y - 2 - h, t, st.lean === i + 1 ? 1.75 : 0, 0.92);
      });
    },
    wrongs: {
      lean: {
        why: t("Two flames stand up straight, and one lies on its side. There is no wind for only one candle."),
        hard: 1,
        spoil: (st, r) => void (st.lean = 1 + Math.floor(r() * 3)),
      },
    },
    check: (st) => (st.lean ? ["lean"] : []),
  },
  vase: {
    name: t("the vase"),
    box: () => [-26, -84, 52, 86],
    make: (r) => ({ flip: false, c: pick(r, PAINT), f: pick(r, ["#ff8fa6", "#fff", "#c9a4ff", "#ffb347"]) }),
    draw: (g, st) => {
      g.save();
      g.translate(0, -34);
      if (st.flip) {
        /* the stems up, the heads in the neck of the vase */
        g.translate(0, -36);
        g.scale(1, -1);
        flowers(g, st.f);
      } else flowers(g, st.f, st.lost);
      g.restore();
      vaseBody(g, st.c);
      for (let i = 0; i < (st.lost ?? 0) * 3; i++) {
        oval(g, [-22, 20, -15, 24, 16, -25][i], [0, 1, 3, 4, -2, 5][i], 5, 3, i);
        done(g, st.f, 1.6);
      }
    },
    wrongs: {
      flip: {
        why: t("The flowers stand on their heads, with the stems in the air."),
        hard: 1,
        spoil: (st) => void (st.flip = true),
      },
    },
    check: (st) => (st.flip ? ["flip"] : []),
  },
  aquarium: {
    name: t("the aquarium"),
    box: () => [-50, -72, 100, 74],
    make: () => ({ tilt: 0, bird: false }),
    draw: (g, st, _room, t) => {
      g.save();
      box(g, -48, -68, 96, 66, 5);
      g.fillStyle = "rgba(225,244,250,.75)";
      g.fill();
      g.clip();
      g.save();
      g.translate(0, -52);
      g.rotate(st.tilt);
      g.fillStyle = "#4fb0d8";
      g.fillRect(-80, 0, 160, 100);
      line(g, [-80, 0, 80, 0], "#e8faff", 4);
      g.restore();
      g.fillStyle = "#e8c98a";
      g.fillRect(-50, -12, 100, 12);
      for (const x of [-34, -26, 36])
        curve(g, `M0 0C-7 -10 7 -18 ${Math.sin(t + x) * 3} -30`, x, -10, null, 4.4, "#3f9a5a");
      const swim = Math.sin(t * 0.7) * 11;
      if (st.bird) bird(g, 4, -20, 0.92, "#ffcf3a", t);
      else fish(g, swim, -30, 1, "#ff8a2e", Math.cos(t * 0.7) < 0);
      fish(g, -swim * 1.2 + 6, -17 + (st.bird ? 200 : 0), 0.72, "#ffe05a", Math.cos(t * 0.7) > 0);
      g.restore();
      box(g, -48, -68, 96, 66, 5);
      g.strokeStyle = C.ink;
      g.lineWidth = 3;
      g.stroke();
    },
    wrongs: {
      tilt: {
        why: t("The glass stands straight, but the water in it is a slope."),
        hard: 1,
        spoil: (st, r) => void (st.tilt = r() < 0.5 ? 0.24 : -0.24),
      },
      bird: {
        why: t("A bird sits at the bottom of the aquarium, under water."),
        hard: 1,
        spoil: (st) => void (st.bird = true),
      },
    },
    check: (st) => [...(Math.abs(st.tilt) > 0.03 ? ["tilt"] : []), ...(st.bird ? ["bird"] : [])],
  },
  cage: {
    name: t("the cage"),
    box: () => [-36, -46, 72, 98],
    make: (r) => ({ fish: false, cut: false, c: pick(r, ["#ffcf3a", "#5fc0e0", "#8edc6a"]) }),
    draw: (g, st, _room, t, me) => {
      /* the chain goes to the ceiling */
      const top = -me.y / me.s;
      if (st.cut) (line(g, [0, -46, 0, -56, 5, -62], C.ink, 3.4), line(g, [0, top, 0, top + 14], C.ink, 3.4));
      else line(g, [0, -46, 0, top], C.ink, 3.4);
      oval(g, 0, -44, 5);
      done(g, C.gold, 2.4);
      curve(g, "M-32 44V-6C-32 -52 32 -52 32 -6V44Z", 0, 0, "rgba(255,246,220,.55)", 3);
      line(g, [-22, 18, 22, 18], C.woodD, 5);
      if (st.fish) fish(g, Math.sin(t * 0.8) * 5, 2, 0.95, "#ff8a2e", false);
      else bird(g, 0, 16, 0.92, st.c, t);
      for (const x of [-20, -8, 8, 20]) line(g, [x, 44, x, -34 + Math.abs(x) * 0.6], C.gold, 2.2);
      box(g, -35, 42, 70, 9, 3);
      done(g, C.gold, 2.6);
    },
    wrongs: {
      fish: { why: t("A fish swims through the air in the bird cage."), hard: 1, spoil: (st) => void (st.fish = true) },
      cut: {
        why: t("The chain of the cage is broken, and the cage still hangs there."),
        hard: 2,
        spoil: (st) => void (st.cut = true),
        area: () => [-36, -84, 72, 136],
      },
    },
    check: (st) => [...(st.fish ? ["fish"] : []), ...(st.cut ? ["cut"] : [])],
  },
  shelf: {
    name: t("the shelf"),
    box: () => [-62, -58, 124, 74],
    make: (r) => {
      const all = [...SMALL.filter((q) => q !== "candle")],
        items = [0, 1, 2].map(() => all.splice(Math.floor(r() * all.length), 1)[0]);
      return { items, up: 0, tilt: 0, c: pick(r, PAINT) };
    },
    draw: (g, st, _room, t) => {
      g.save();
      g.rotate(st.tilt);
      box(g, -60, 0, 120, 10, 2);
      done(g, C.woodL, 2.8);
      for (const x of [-40, 40]) curve(g, `M${x} 10V22Q${x} 14 ${x + (x < 0 ? 12 : -12)} 10`, 0, 0, C.woodD, 2.4);
      st.items.forEach((q: string, i: number) => {
        g.save();
        g.translate((i - 1) * 38, st.up === i + 1 ? -17 + Math.sin(t * 1.6) * 1.5 : 0);
        if (st.up === i + 1) {
          oval(g, 0, 16, 11, 2.6);
          g.fillStyle = "rgba(36,26,46,.4)";
          g.fill();
        }
        small(g, q, st.c, false, t);
        g.restore();
      });
      g.restore();
    },
    wrongs: {
      up: {
        why: "", // names the thing, see reason()
        hard: 2,
        spoil: (st, r) => void (st.up = 1 + Math.floor(r() * 3)),
      },
      tilt: {
        why: t("The shelf is as steep as a slide, and the ball doesn't roll."),
        hard: 1,
        spoil: (st, r) => {
          const i = Math.floor(r() * 3);
          if (!st.items.includes("ball")) st.items[i] = "ball";
          st.tilt = r() < 0.5 ? 0.25 : -0.25;
        },
      },
    },
    check: (st) => [
      ...(st.up ? ["up"] : []),
      ...(Math.abs(st.tilt) > 0.03 && st.items.includes("ball") ? ["tilt"] : []),
    ],
  },
  hook: {
    name: t("the hook"),
    box: () => [-32, -72, 64, 144],
    make: (r) => ({ what: pick(r, ["coat", "towel", "sock"]), up: false, off: 0, c: pick(r, PAINT) }),
    draw: (g, st) => {
      const y = -4;
      box(g, -11, y - 10, 22, 12, 4);
      done(g, C.woodL, 2.6);
      line(g, [0, y - 4, 0, y + 6, 6, y + 4], C.ink, 5);
      line(g, [0, y - 4, 0, y + 6, 6, y + 4], C.gold, 2.2);
      g.translate(0, y + 2 + st.off);
      if (st.up) g.scale(1, -1);
      const h = st.what;
      if (h === "coat") {
        curve(g, "M-8 0C-26 6 -30 20 -31 62L-20 64L-18 40V66H18V40L20 64L31 62C30 20 26 6 8 0Z", 0, 0, st.c, 2.8);
        line(g, [0, 2, 0, 64], C.ink, 2.4);
        for (const q of [18, 34, 50]) (oval(g, 5, q, 2.4), done(g, C.gold, 1.6));
      } else if (h === "towel") {
        curve(g, "M0 -2C-14 4 -20 12 -22 62H22C20 12 14 4 0 -2Z", 0, 0, st.c, 2.8);
        line(g, [-20, 50, 20, 50], "#fff", 5);
        line(g, [-8, 14, -10, 42], "rgba(36,26,46,.35)", 2.4);
        line(g, [8, 14, 10, 42], "rgba(36,26,46,.35)", 2.4);
      } else {
        curve(g, "M-12 0H12V34C12 42 34 42 34 54C34 64 16 64 2 62C-10 60 -12 52 -12 40Z", -4, 0, st.c, 2.8);
        box(g, -20, -3, 32, 13, 4);
        done(g, "#fff", 2.6);
      }
    },
    wrongs: {
      up: {
        why: "", // names the thing, see reason()
        hard: 1,
        spoil: (st) => void (st.up = true),
      },
      off: {
        why: "", // names the thing, see reason()
        hard: 2,
        spoil: (st) => void (st.off = 30),
        area: () => [-32, -20, 68, 122],
      },
    },
    check: (st) => [...(st.up ? ["up"] : []), ...(Math.abs(st.off) > 10 ? ["off"] : [])],
  },
  calendar: {
    name: t("the calendar"),
    box: () => [-36, -40, 72, 80],
    make: (_r, room) => ({ month: room.house.month, day: room.house.day }),
    draw: (g, st) => {
      box(g, -35, -38, 70, 76, 5);
      done(g, "#fffaf0", 2.8);
      box(g, -35, -38, 70, 25, [5, 5, 0, 0]);
      done(g, "#d9573f", 2.8);
      words(g, MONTHS[st.month][2], 0, -19.5, 19, "#fff", 0);
      words(g, figures(st.day), 0, 26, 42, C.ink, 0);
      for (const x of [-18, 18]) line(g, [x, -44, x, -33], C.ink, 5);
    },
    wrongs: {
      day: {
        why: "", // names the month, see reason()
        hard: 2,
        spoil: (st) => {
          /* only the days that nobody doubts */
          if (st.month === 1) st.day = 30;
          else if (MONTHS[st.month][1] === 30) st.day = 31;
          else st.day = 32;
        },
      },
    },
    check: (st) => (st.day > MONTHS[st.month][1] + (st.month === 1 ? 1 : 0) ? ["day"] : []),
  },
  scales: {
    name: t("the scales"),
    box: () => [-50, -88, 100, 90],
    make: (r) => {
      const [a, b] = pick(r, [
        [1, 5],
        [2, 9],
        [1, 8],
        [3, 9],
      ]);
      return { left: r() < 0.5 ? a : b, right: 0, a, b, low: 0 };
    },
    draw: (g, st) => {
      const right = st.right || (st.left === st.a ? st.b : st.a),
        low = st.low || (st.left > right ? -1 : 1);
      oval(g, 0, -3, 24, 6);
      done(g, C.gold, 2.6);
      rod(g, [0, -6, 0, -70], C.gold, 6);
      const y = (s: number) => -68 + s * low * 11;
      rod(g, [-38, y(-1), 38, y(1)], C.gold, 5);
      oval(g, 0, -69, 6);
      done(g, C.gold, 2.6);
      for (const s of [-1, 1]) {
        const n = s < 0 ? st.left : right,
          q = 9 + n * 0.75;
        line(g, [s * 38, y(s), s * 38 - 15, y(s) + 40], C.ink, 2);
        line(g, [s * 38, y(s), s * 38 + 15, y(s) + 40], C.ink, 2);
        curve(g, "M-19 0H19Q14 10 0 10Q-14 10 -19 0Z", s * 38, y(s) + 39, C.gold, 2.6);
        box(g, s * 38 - q, y(s) + 39 - q * 1.55, q * 2, q * 1.55, 3);
        done(g, "#6a6478", 2.4);
        words(g, figures(n), s * 38, y(s) + 39 - q * 0.77 + 5.5, 16, "#fff", 0);
      }
    },
    wrongs: {
      up: {
        why: "", // names the weights, see reason()
        hard: 2,
        spoil: (st) => {
          const right = st.left === st.a ? st.b : st.a;
          st.low = st.left > right ? 1 : -1;
        },
      },
    },
    check: (st) => {
      const right = st.left === st.a ? st.b : st.a;
      return st.low && st.low !== (st.left > right ? -1 : 1) ? ["up"] : [];
    },
  },
  tap: {
    name: t("the tap"),
    box: () => [-52, -84, 104, 88],
    make: () => ({ side: 0 }),
    draw: (g, st, _room, t) => {
      curve(g, "M-44 -16H44L38 0H-38Z", 0, 0, "#dfe8f0", 2.8);
      box(g, -50, -22, 100, 9, 3);
      done(g, "#fff", 2.8);
      curve(g, "M-26 -22V-56C-26 -78 6 -78 6 -58V-52", 0, 0, null, 15);
      curve(g, "M-26 -22V-56C-26 -78 6 -78 6 -58V-52", 0, 0, null, 9, "#b8c4d4");
      rod(g, [-36, -50, -18, -50], "#d9573f", 5);
      const w = Math.sin(t * 20) * 0.6;
      if (st.side) {
        curve(g, `M6 -48C10 -34 24 -30 46 ${-30 + w}`, 0, 0, null, 11, C.ink);
        curve(g, `M6 -48C10 -34 24 -30 46 ${-30 + w}`, 0, 0, null, 6.5, "#6fc8f0");
        for (const [x, y] of [
          [52, -34],
          [54, -25],
        ])
          (oval(g, x, y, 3.4), done(g, "#6fc8f0", 1.8));
      } else {
        line(g, [6 + w, -48, 6, -22], C.ink, 11);
        line(g, [6 + w, -49, 6, -21], "#6fc8f0", 6.5);
      }
    },
    wrongs: {
      side: {
        why: t("The water leaves the tap and flies off to the side. Water falls down."),
        hard: 1,
        spoil: (st) => void (st.side = 1),
      },
    },
    check: (st) => (st.side ? ["side"] : []),
  },
  door: {
    name: t("the door"),
    box: () => [-46, -184, 92, 188],
    make: (r) => {
      const hinge = r() < 0.5 ? 1 : -1;
      return { hinge, handle: -hinge, c: pick(r, PAINT) };
    },
    draw: (g, st) => {
      box(g, -45, -182, 90, 184, 3);
      done(g, "#fff6ea", 3);
      box(g, -36, -173, 72, 173, 2);
      done(g, st.c, 2.8);
      for (const y of [-158, -80]) {
        box(g, -24, y, 48, 60, 3);
        done(g, "rgba(255,255,255,.22)", 2.4);
      }
      for (const y of [-152, -90, -28]) {
        box(g, st.hinge * 37 - 6, y, 12, 21, 2);
        done(g, C.gold, 2.4);
      }
      oval(g, st.handle * 27, -88, 6);
      done(g, C.gold, 2.4);
      rod(g, [st.handle * 27, -88, st.handle * 11, -88], C.gold, 4.4);
    },
    wrongs: {
      handle: {
        why: t("The handle is on the same side as the hinges. This door can't be opened."),
        hard: 3,
        spoil: (st) => void (st.handle = st.hinge),
      },
    },
    check: (st) => (st.handle === st.hinge ? ["handle"] : []),
  },
  prints: {
    name: t("the floor"),
    box: () => [-18, -62, 200, 80],
    make: () => ({ wall: false }),
    /* 0,0 is in front of the door; the wall begins 40 above */
    draw: (g, st) => {
      const at = st.wall
        ? [
            [4, 8, 1.2],
            [32, 6, 1.35],
            [60, 4, 1.4],
            [88, -4, 0.9],
            [104, -20, 0.35],
            [106, -40, 0],
          ]
        : [
            [4, 8, 1.2],
            [32, 6, 1.35],
            [60, 6, 1.4],
            [88, 8, 1.5],
          ];
      at.forEach(([x, y, a], i) => {
        g.save();
        g.translate(x, y + (i % 2 ? 8 : -4) * Math.sin(a) + 0);
        g.translate((i % 2 ? 7 : -7) * Math.cos(a), 0);
        g.rotate(a);
        g.fillStyle = "#7fb8dc";
        /* the last one is cut off by the wall */
        if (st.wall && i === 5) (g.beginPath(), g.rect(-20, 0, 40, 30), g.clip());
        oval(g, 0, -4, 6.5, 9);
        g.fill();
        oval(g, 0, 9, 5, 5);
        g.fill();
        g.restore();
      });
      if (!st.wall)
        for (const x of [116, 138]) {
          curve(g, "M-9 6C-10 -10 -6 -18 0 -18C6 -18 10 -10 9 6Z", x, 8, "#4a4060", 2.6);
          oval(g, x, 0, 5, 6);
          done(g, "#7a6f92", 0);
        }
    },
    wrongs: {
      wall: {
        why: t("Wet footprints go from the door straight into the wall. And they don't come back."),
        hard: 2,
        spoil: (st) => void (st.wall = true),
        area: () => [58, -62, 66, 82],
      },
    },
    check: (st) => (st.wall ? ["wall"] : []),
  },
  ghost: {
    name: t("the wall"),
    box: () => [-36, -128, 72, 130],
    make: () => ({ on: false, hat: false }),
    draw: (g, st) => {
      if (!st.on) return;
      g.fillStyle = "rgba(35,18,56,.4)";
      const p = new Path2D(
        "M-32 0C-36 -50 -30 -78 -12 -82C-24 -92 -22 -112 -14 -116H-28V-122H-15L-12 -140H12L15 -122H28V-116H14C22 -112 24 -92 12 -82C30 -78 36 -50 32 0Z",
      );
      g.fill(p);
    },
    wrongs: {
      on: {
        why: t("There is a shadow with a hat on the wall, and nobody in the room who could cast it."),
        hard: 1,
        spoil: (st) => void (st.on = true),
      },
    },
    check: (st) => (st.on ? ["on"] : []),
  },
  bed: {
    name: t("the bed"),
    box: () => [-106, -128, 212, 132],
    make: (r) => ({
      who: pick(r, SLEEP),
      feet: 2,
      c: pick(r, PAINT),
      d: pick(r, [C.wood, "#7a8fb8", "#b86f7a"]),
    }),
    draw: (g, st, _room, t) => {
      const b = Math.sin(t * 1.3) * 1.6;
      for (const x of [-94, 96]) rod(g, [x, -20, x, 0], C.woodD, 9);
      box(g, -106, -126, 16, 112, 6);
      done(g, st.d, 2.8);
      box(g, -92, -44, 188, 28, 4);
      done(g, "#f4ece0", 2.8);
      curve(g, "M-90 -46C-92 -72 -40 -74 -38 -46Z", 0, 0, "#fff", 2.8);
      g.save();
      g.translate(-56, -72);
      g.rotate(-0.5);
      g.scale(0.72, 0.72);
      head(g, st.who, { signs: [0, 0, 0, 0, 0, 0], mood: "sleep", time: t });
      g.restore();
      /* the feet stick out at the end */
      for (let i = 0; i < st.feet; i++) {
        const x = 70 + i * 13.5 - (st.feet - 2) * 13;
        curve(g, "M-6 14V-8C-6 -17 7 -17 7 -8V14Z", x, -58, SKIN[LOOKS[st.who].skin], 2.6);
        line(g, [x - 2, -72, x - 2, -67], C.ink, 1.8);
        line(g, [x + 3, -72, x + 3, -67], C.ink, 1.8);
      }
      curve(g, `M-36 -30C-40 ${-74 - b} 10 ${-78 - b} 40 -58C54 -50 90 -56 92 -46V-22H-36Z`, 0, 0, st.c, 2.8);
      for (const [x, y] of [
        [-14, -46],
        [12, -36],
        [36, -44],
        [62, -34],
      ])
        (oval(g, x, y, 4.4), done(g, C.cream, 0));
      box(g, 92, -86, 13, 72, 5);
      done(g, st.d, 2.8);
    },
    wrongs: {
      feet: {
        why: t("One person in the bed, and three feet at the end of it."),
        hard: 2,
        spoil: (st) => void (st.feet = 3),
        area: () => [40, -92, 66, 60],
      },
    },
    check: (st) => (st.feet !== 2 ? ["feet"] : []),
  },
  slippers: {
    name: t("the slippers"),
    box: () => [-36, -28, 72, 56],
    make: (r) => ({ same: 0, c: pick(r, PAINT) }),
    draw: (g, st) => {
      for (const s of [-1, 1]) {
        const d = st.same || s;
        g.save();
        g.translate(s * 17, 0);
        g.scale(-d, 1);
        g.fillStyle = C.shade;
        oval(g, 2, 24, 13, 4);
        g.fill();
        /* the big toe is on the inner side */
        curve(
          g,
          "M-8 22C-12 10 -13 0 -13 -8C-13 -22 -2 -28 8 -26C16 -24 14 -10 11 0C9 8 10 14 7 22C4 27 -5 27 -8 22Z",
          0,
          0,
          "#f4dcc0",
          2.6,
        );
        curve(g, "M-13 -6C-13 -22 -2 -28 8 -26C16 -24 14 -12 11 -2C3 4 -7 2 -13 -6Z", 0, 0, st.c, 2.6);
        oval(g, 2, -13, 4);
        done(g, "#fff", 1.8);
        g.restore();
      }
    },
    wrongs: {
      same: {
        why: "", // left or right, see reason()
        hard: 3,
        spoil: (st, r) => void (st.same = r() < 0.5 ? 1 : -1),
      },
    },
    check: (st) => (st.same ? ["same"] : []),
  },
  /* only furniture: nothing is ever wrong with it */
  counter: {
    name: t("the kitchen"),
    box: () => [0, 0, 0, 0],
    make: (r) => ({ c: pick(r, ["#e8a05a", "#7fb0a0", "#d98f9a"]) }),
    draw: (g, st) => {
      box(g, -190, 0, 380, 96, 0);
      done(g, st.c, 2.8);
      for (let i = 0; i < 4; i++) {
        box(g, -172 + i * 88, 20, 78, 66, 4);
        done(g, "rgba(255,255,255,.25)", 2.4);
        oval(g, -133 + i * 88 + (i % 2 ? -28 : 28), 34, 4);
        done(g, C.gold, 2);
      }
      box(g, -195, -4, 390, 14, 3);
      done(g, "#f4ece0", 2.8);
    },
    wrongs: {},
    check: () => [],
  },
  night: {
    name: t("the bedside table"),
    box: () => [0, 0, 0, 0],
    make: () => ({}),
    draw: (g) => {
      for (const s of [-1, 1]) rod(g, [s * 24, -14, s * 24, 0], C.woodD, 6);
      box(g, -33, -62, 66, 50, 3);
      done(g, C.wood, 2.8);
      box(g, -25, -48, 50, 24, 3);
      done(g, C.woodL, 2.4);
      oval(g, 0, -36, 4);
      done(g, C.gold, 2.2);
      box(g, -38, -70, 76, 11, 3);
      done(g, C.woodL, 2.8);
    },
    wrongs: {},
    check: () => [],
  },
  tub: {
    name: t("the bath"),
    box: () => [0, 0, 0, 0],
    make: (r) => ({ c: pick(r, PAINT) }),
    draw: (g, st, _room, t) => {
      for (const s of [-1, 1]) (oval(g, s * 58, -3, 9, 7), done(g, C.gold, 2.6));
      for (let i = 0; i < 9; i++) (oval(g, -66 + i * 17, -76 - spot(i, 1) * 9, 13), done(g, "#fff", 2.2));
      g.save();
      g.translate(20, -84 + Math.sin(t * 1.7) * 1.5);
      curve(
        g,
        "M-20 0C-22 -14 -8 -10 0 -12C10 -12 20 -18 22 -10C22 4 10 8 0 8C-10 8 -18 6 -20 0Z",
        0,
        0,
        "#ffd23a",
        2.4,
      );
      oval(g, -11, -17, 10);
      done(g, "#ffd23a", 2.4);
      curve(g, "M0 0L-10 2L0 5Z", -20, -17, "#ff8a2e", 1.8);
      oval(g, -13, -19, 1.8);
      done(g, C.ink, 0);
      g.restore();
      curve(g, "M-84 -66H84C82 -20 66 -6 40 -6H-40C-66 -6 -82 -20 -84 -66Z", 0, 0, st.c, 3);
      box(g, -90, -74, 180, 12, 6);
      done(g, "#fff", 2.8);
    },
    wrongs: {},
    check: () => [],
  },
  /* what only goes one way, for the pictures with some time between them */
  ...AGING,
};
const hands = (g: G, time: number, k: number) => {
  const m = ((time % 60) / 60) * Math.PI * 2,
    h = (time / 720) * Math.PI * 2;
  line(g, [0, 0, Math.sin(h) * 11 * k, -Math.cos(h) * 11 * k], C.ink, 4.6 * Math.max(0.8, k));
  line(g, [0, 0, Math.sin(m) * 20 * k, -Math.cos(m) * 20 * k], "#d9573f", 3);
  oval(g, 0, 0, 2.8);
  done(g, C.ink, 0);
};
const fish = (g: G, x: number, y: number, k: number, c: string, left: boolean) => {
  g.save();
  g.translate(x, y);
  g.scale(left ? -k : k, k);
  poly(g, [-11, 0, -21, -9, -21, 9]);
  done(g, c, 2.2);
  oval(g, 0, 0, 14, 9.5);
  done(g, c, 2.4);
  line(g, [1, -8, 1, 8], "#fff", 3);
  oval(g, 8, -2, 1.9);
  done(g, C.ink, 0);
  g.restore();
};
const bird = (g: G, x: number, y: number, k: number, c: string, t: number) => {
  g.save();
  g.translate(x, y + Math.max(0, Math.sin(t * 3)) * -1.5);
  g.scale(k, k);
  line(g, [-3, 0, -3, -6], C.ink, 2.2);
  line(g, [4, 0, 4, -6], C.ink, 2.2);
  curve(g, "M-12 -12L-25 -4L-13 -5Z", 0, 0, c, 2.2);
  oval(g, 0, -14, 14, 11);
  done(g, c, 2.4);
  oval(g, 9, -26, 8.5);
  done(g, c, 2.4);
  curve(g, "M-9 -14Q-1 -4 7 -14", 0, 0, null, 2.4);
  curve(g, "M0 -3L8 0L0 3Z", 17, -25, "#ff8a2e", 1.8);
  oval(g, 11, -28, 1.8);
  done(g, C.ink, 0);
  g.restore();
};
export { mix };
