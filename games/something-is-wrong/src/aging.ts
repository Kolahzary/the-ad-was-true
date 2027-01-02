// Things that only go one way: a cake gets smaller, a jug breaks, a chick hatches. For the rooms that are seen twice.
// `n` is always how far a thing has got: 0 at first, and it can only grow.
import { C, box, curve, done, line, oval, poly, rod, type G } from "./brush.ts";
import { LOOKS, SKIN, blend, head } from "./people.ts";
import { t } from "../../../shared/texts.ts";
import type { Box, Kind } from "./things.ts";

const shade = (g: G, x: number, y: number, w: number, h = 7) => {
  oval(g, x, y, w, h);
  g.fillStyle = C.shade;
  g.fill();
};
const calm = { signs: [0, 0, 0, 0, 0, 0], mood: "calm" as const };
const thing = (
  name: string,
  box: Box | ((st: any) => Box),
  draw: Kind["draw"],
  make: Kind["make"] = () => ({ n: 0 }),
): Kind => ({
  name,
  box: typeof box === "function" ? box : () => box,
  make,
  draw,
  wrongs: {},
  check: () => [],
});
const pick = <T>(r: () => number, a: readonly T[]): T => a[Math.floor(r() * a.length)];
const BRIGHT = ["#d9573f", "#3f7fb8", "#8a5fb0", "#e0982f", "#4f9a62", "#cf5f86"];

export const AGING: Record<string, Kind> = {
  /* ---------- on a table ---------- */
  cake: thing(
    t("the cake"),
    [-46, -56, 92, 60],
    (g, st) => {
      oval(g, 0, -4, 45, 13);
      done(g, "#fff", 2.6);
      oval(g, 0, -5, 35, 9);
      done(g, "#e6eef4", 0);
      /* six slices, the ones at the back first */
      const all = [0, 1, 2, 3, 4, 5]
        .filter((i) => i >= st.n)
        .map((i) => ({ a: 0.35 + i * 1.047, i }))
        .sort((p, q) => Math.sin(p.a + 0.52) - Math.sin(q.a + 0.52));
      for (const { a } of all) {
        const m = a + 0.5,
          x = Math.cos(m) * 3,
          y = -28 + Math.sin(m) * 1.4,
          arc = [0, 0.25, 0.5, 0.75, 1].map((u) => [x + Math.cos(a + u) * 34, y + Math.sin(a + u) * 13]);
        /* the two cuts and the outside, down to the plate, the ones at the back first */
        const walls = [[[x, y], arc[0]], [arc.at(-1)!, [x, y]], arc]
          .map((w) => ({ w, deep: w.reduce((n, q) => n + q[1], 0) / w.length }))
          .sort((p, q) => p.deep - q.deep);
        for (const { w } of walls) {
          poly(g, [...w.flat(), ...w.toReversed().flatMap(([p, q]) => [p, q + 20])]);
          done(g, "#f3d08c", 2.4);
          line(
            g,
            w.flatMap(([p, q]) => [p, q + 10]),
            "#d9573f",
            3,
          );
        }
        poly(g, [x, y, ...arc.flat()]);
        done(g, "#fff0f4", 2.4);
        const [p, q] = [x + Math.cos(m) * 23, y + Math.sin(m) * 9];
        oval(g, p, q - 4, 5);
        done(g, "#d8263f", 2);
      }
    },
    () => ({ n: 0 }),
  ),
  jug: thing(
    t("the jug"),
    [-34, -62, 68, 66],
    (g, st) => {
      if (!st.n) {
        curve(g, "M14 -42C36 -46 36 -10 14 -14", 0, 0, null, 10);
        curve(g, "M14 -42C36 -46 36 -10 14 -14", 0, 0, null, 4.6, st.c);
        curve(
          g,
          "M-15 -56L-23 -53L-15 -44C-17 -36 -22 -28 -21 -17C-20 -4 -12 0 0 0C12 0 20 -4 21 -17C22 -28 15 -38 14 -56Z",
          0,
          0,
          st.c,
          2.8,
        );
        oval(g, 0, -56, 14.5, 4);
        done(g, "#fff", 2.4);
        for (const x of [-12, 0, 12]) (oval(g, x, -20, 3.4), done(g, C.cream, 0));
        return;
      }
      /* in pieces, in what was in it */
      curve(g, "M-32 0C-36 -9 -18 -9 -8 -8C6 -11 34 -10 32 0C30 7 8 5 0 6C-14 7 -28 7 -32 0Z", 0, 0, "#fff", 2.2);
      curve(g, "M-21 -2L-24 -20L-15 -13L-9 -23L-4 -11L4 -18L4 -1Z", 0, 0, st.c, 2.6);
      curve(g, "M9 1L13 -13L22 -9L27 1Z", 0, 0, st.c, 2.6);
      curve(g, "M-4 5L2 -4L10 3Z", 0, 0, st.c, 2.4);
      curve(g, "M17 -14C30 -22 34 -8 25 -5", 0, 0, null, 8);
      curve(g, "M17 -14C30 -22 34 -8 25 -5", 0, 0, null, 3.6, st.c);
      oval(g, -13, -7, 3);
      done(g, C.cream, 0);
    },
    (r) => ({ n: 0, c: pick(r, ["#3f7fb8", "#d9573f", "#4f9a62", "#8a5fb0"]) }),
  ),
  apple: thing(t("the apple"), [-26, -48, 52, 52], (g, st) => {
    shade(g, 0, -1, 17, 4);
    line(g, [0, -34, 4, -44], C.ink, 6);
    line(g, [0, -34, 4, -44], C.woodD, 2.6);
    if (st.n < 2) {
      curve(g, "M4 -40C10 -50 20 -48 22 -44C16 -38 8 -38 4 -40Z", 0, 0, "#5fb06a", 2);
      curve(
        g,
        "M0 -34C-10 -42 -23 -34 -21 -18C-20 -6 -11 1 0 -2C11 1 20 -6 21 -18C23 -34 10 -42 0 -34Z",
        0,
        0,
        "#e2483d",
        2.8,
      );
      curve(g, "M-14 -18C-15 -26 -11 -29 -8 -30", 0, 0, null, 3, "rgba(255,255,255,.65)");
      if (st.n) {
        curve(g, "M25 -33C14 -33 13 -27 14 -24C7 -23 8 -16 13 -15C10 -10 15 -5 23 -7Z", 0, 0, "#fff3d0", 2.4);
      }
    } else {
      /* only the core is left */
      curve(
        g,
        "M-13 -36C-4 -32 4 -32 13 -36C12 -28 5 -26 5 -18C5 -10 12 -8 13 -1C4 -4 -4 -4 -13 -1C-12 -8 -5 -10 -5 -18C-5 -26 -12 -28 -13 -36Z",
        0,
        0,
        "#fff0c4",
        2.6,
      );
      curve(g, "M-13 -36C-4 -32 4 -32 13 -36L11 -31C4 -28 -4 -28 -11 -31Z", 0, 0, "#e2483d", 2);
      curve(g, "M-13 -1C-4 -4 4 -4 13 -1L11 -6C4 -8 -4 -8 -11 -6Z", 0, 0, "#e2483d", 2);
      for (const y of [-21, -15]) (oval(g, 0, y, 1.6, 2.4), done(g, "#6b3d22", 0));
    }
  }),
  letter: thing(t("the letter"), [-32, -56, 64, 60], (g, st) => {
    if (st.n) {
      box(g, -21, -56, 42, 34, 2);
      done(g, "#fffaf0", 2.4);
      for (const y of [-49, -42, -35]) line(g, [-14, y, y === -35 ? 4 : 14, y], "#8d87a8", 2.4);
    }
    box(g, -28, -36, 56, 36, 2);
    done(g, "#f3dcae", 2.6);
    line(g, [-27, -1, -4, -19], C.ink, 2);
    line(g, [27, -1, 4, -19], C.ink, 2);
    if (!st.n) {
      poly(g, [-28, -36, 28, -36, 0, -13]);
      done(g, "#f8e6c0", 2.6);
      oval(g, 0, -15, 8.5);
      done(g, "#c9252d", 2.4);
      curve(g, "M0 4C-7 -1 -4 -6 0 -3C4 -6 7 -1 0 4Z", 0, -15, "#ff8f86", 0);
    } else {
      line(g, [-27, -35, 0, -14, 27, -35], C.ink, 2);
      /* the seal is in two */
      curve(g, "M0 -8A8 8 0 0 0 -3 7L1 2L-2 -2Z", -5, -11, "#c9252d", 2.2);
      curve(g, "M0 -8A8 8 0 0 1 3 7L-1 2L2 -2Z", 8, -7, "#c9252d", 2.2);
    }
  }),
  /* ---------- in the yard ---------- */
  tree: thing(
    t("the tree"),
    (st) => (st.n ? [-34, -46, 98, 54] : [-62 * st.size, -216 * st.size, 124 * st.size, 216 * st.size + 6]),
    (g, st, _room, t) => {
      if (st.n) {
        shade(g, 6, 0, 40);
        curve(g, "M-26 2C-18 -4 -17 -16 -17 -34H17C17 -16 18 -4 28 3C10 8 -10 8 -26 2Z", 0, 0, C.wood, 2.8);
        oval(g, 0, -34, 17, 6.5);
        done(g, "#f0cf96", 2.6);
        oval(g, 0, -34, 10, 3.6);
        g.strokeStyle = "#b9783f";
        g.lineWidth = 2;
        g.stroke();
        /* the logs next to it */
        for (const [x, y] of [
          [34, -7],
          [52, -7],
          [43, -21],
        ]) {
          oval(g, x, y, 9.5);
          done(g, "#e6bd80", 2.6);
          oval(g, x, y, 4.4);
          g.strokeStyle = "#b9783f";
          g.stroke();
        }
        return;
      }
      const k = st.size ?? 1;
      shade(g, 6, 0, 12 + 34 * k);
      g.scale(k, k);
      const d = 2.8 / k ** 0.6;
      curve(g, "M-19 2C-11 -6 -10 -50 -8 -100H8C10 -50 11 -6 20 3C8 7 -8 7 -19 2Z", 0, 0, C.wood, d);
      curve(g, "M0 -74L26 -112", 0, 0, null, 11);
      curve(g, "M0 -74L26 -112", 0, 0, null, 6, C.wood);
      const w = Math.sin(t * 0.8) * 1.5;
      for (const [x, y, q] of [
        [-30, -122, 28],
        [31, -126, 28],
        [0, -112, 30],
        [-18, -160, 29],
        [20, -164, 28],
        [0, -186, 25],
      ])
        (oval(g, x + (w * -y) / 180, y, q), done(g, "#4fa85a", d));
      for (const [x, y, q] of [
        [-24, -126, 24],
        [22, -130, 25],
        [0, -150, 30],
        [2, -180, 17],
      ]) {
        oval(g, x + (w * -y) / 180, y, q);
        g.fillStyle = "#5fba69";
        g.fill();
      }
    },
    () => ({ n: 0, size: 1 }),
  ),
  nest: thing(t("the nest"), [-36, -132, 72, 136], (g, st, _room, t) => {
    shade(g, 2, 0, 16, 5);
    rod(g, [0, -2, 0, -84], C.wood, 11);
    if (st.n < 2) {
      curve(
        g,
        "M0 -17C10 -17 14 -5 14 3C14 13 7 18 0 18C-7 18 -14 13 -14 3C-14 -5 -10 -17 0 -17Z",
        0,
        -104,
        "#e6f4ff",
        2.6,
      );
      for (const [x, y] of [
        [-6, -100],
        [5, -112],
        [7, -97],
      ])
        (oval(g, x, y, 1.8), done(g, "#8fb0c8", 0));
      if (st.n) {
        line(g, [-14, -103, -8, -109, -3, -101, 3, -109, 8, -102, 13, -108], C.ink, 2.8);
        curve(g, "M0 -3L7 0L0 3Z", 1, -104, "#ff8a2e", 1.6);
      }
    } else {
      const y = Math.max(0, Math.sin(t * 3)) * -2;
      oval(g, 0, -103 + y, 15, 14);
      done(g, "#ffd84a", 2.6);
      oval(g, 0, -119 + y, 10.5);
      done(g, "#ffd84a", 2.6);
      for (const s of [-1, 1]) (oval(g, s * 4, -121 + y, 1.8), done(g, C.ink, 0));
      curve(g, "M-4 0L0 5L4 0Z", 0, -118 + y, "#ff8a2e", 1.8);
      /* half a shell on the edge */
      curve(g, "M-9 0L-5 -6L0 -1L4 -7L9 0C8 9 -8 9 -9 0Z", 21, -99, "#e6f4ff", 2.2);
    }
    curve(g, "M-32 -98C-30 -74 30 -74 32 -98C16 -90 -16 -90 -32 -98Z", 0, 0, "#b98a4a", 2.8);
    for (const x of [-20, -8, 5, 17]) line(g, [x - 6, -90 + Math.abs(x) * -0.1, x + 7, -83], C.woodD, 2.2);
  }),
  snowman: thing(
    t("the snowman"),
    (st) =>
      [
        [-44, -142, 88, 148],
        [-44, -88, 88, 94],
        [-44, -44, 88, 56],
        [0, 0, 0, 0],
      ][st.n] as Box,
    (g, st) => {
      const n = st.n;
      if (n > 2) return;
      shade(g, 0, 2, 44, 9);
      oval(g, 0, 0, n > 1 ? 42 : 36 + n * 5, n > 1 ? 11 : 8);
      done(g, n > 1 ? "#a9d6ee" : "#eef6fc", 2.4);
      const scarf = (y: number, k: number) => {
        curve(g, "M-19 -5Q0 5 19 -5L19 3Q0 13 -19 3Z", 0, y, "#d9573f", 2.4);
        box(g, 6, y + 4, 9, 20 * k, 2);
        done(g, "#d9573f", 2.4);
      };
      const hat = (x: number, y: number, a: number) => {
        g.save();
        g.translate(x, y);
        g.rotate(a);
        box(g, -14, -25, 28, 24, 2);
        done(g, "#3a3448", 2.6);
        box(g, -21, -4, 42, 7, 3);
        done(g, "#3a3448", 2.6);
        g.restore();
      };
      const face = (y: number, k: number) => {
        for (const s of [-1, 1]) (oval(g, s * 6 * k, y - 3, 2.4), done(g, C.ink, 0));
        curve(g, "M0 -3L18 2L0 4Z", 0, y + 2, "#ff8a2e", 2);
      };
      if (n === 0) {
        oval(g, 0, -28, 33, 31);
        done(g, "#fff", 2.8);
        oval(g, 0, -72, 25, 23);
        done(g, "#fff", 2.8);
        for (const y of [-40, -26, -12]) (oval(g, 0, y, 2.8), done(g, C.ink, 0));
        for (const s of [-1, 1]) line(g, [s * 22, -76, s * 40, -92], C.woodD, 4);
        oval(g, 0, -106, 18);
        done(g, "#fff", 2.8);
        scarf(-88, 1);
        face(-108, 1);
        hat(0, -120, 0);
      } else if (n === 1) {
        curve(g, "M-33 2C-36 -24 -24 -36 0 -36C24 -36 36 -24 33 2Z", 0, 0, "#fff", 2.8);
        curve(g, "M-19 -30C-21 -50 -12 -62 1 -62C14 -62 21 -50 18 -30Z", 0, 0, "#fff", 2.8);
        scarf(-34, 0.9);
        face(-47, 0.9);
        hat(3, -59, 0.28);
        line(g, [-26, -20, -42, -10], C.woodD, 4);
      } else {
        hat(-6, -8, -0.2);
        curve(g, "M-19 -5Q0 5 19 -5L19 3Q0 13 -19 3Z", 14, 2, "#d9573f", 2.4);
        curve(g, "M0 -3L18 2L0 4Z", 18, -8, "#ff8a2e", 2);
      }
    },
  ),
  puff: thing(t("the dandelion"), [-30, -92, 60, 98], (g, st, _room, t) => {
    curve(g, "M0 0C8 -14 24 -18 29 -10C22 -8 20 -2 12 1Z", 0, 0, "#4fa85a", 2.2);
    curve(g, "M0 0C-8 -14 -24 -18 -29 -10C-22 -8 -20 -2 -12 1Z", 0, 0, "#4fa85a", 2.2);
    const w = Math.sin(t * 1.1) * 2;
    curve(g, `M0 0Q-4 -30 ${w} -62`, 0, 0, null, 7);
    curve(g, `M0 0Q-4 -30 ${w} -62`, 0, 0, null, 3.4, "#7fc46a");
    g.translate(w, -64);
    if (!st.n) {
      oval(g, 0, 0, 23);
      done(g, "rgba(255,255,255,.75)", 2.2);
    }
    for (let i = 0; i < 18; i++) {
      const a = i * 0.349;
      if (st.n > 1 || (st.n && i > 7)) continue;
      line(g, [0, 0, Math.cos(a) * 18, Math.sin(a) * 18], "rgba(70,60,90,.7)", 1.4);
      oval(g, Math.cos(a) * 20, Math.sin(a) * 20, 4.6);
      done(g, "#fff", 1.6);
    }
    oval(g, 0, 0, 6.5);
    done(g, "#c9b06a", 2.2);
  }),
  snail: thing(
    t("the snail"),
    [-32, -40, 64, 48],
    (g, st, _room, t) => {
      shade(g, 0, 3, 28, 5);
      const w = Math.sin(t * 1.6) * 1.5;
      curve(
        g,
        `M-28 4C-30 -2 -18 -6 -8 -5C8 -5 12 -10 15 -20C18 -29 30 -26 28 -16C27 -4 ${24 + w} 4 14 4Z`,
        0,
        0,
        "#e8c79a",
        2.6,
      );
      for (const x of [19, 26]) {
        line(g, [x, -22, x + 2, -33], C.ink, 3.2);
        oval(g, x + 2, -34, 2.6);
        done(g, C.ink, 0);
      }
      oval(g, -5, -17, 17, 16);
      done(g, st.c, 2.8);
      curve(g, "M-16 -10C-20 -26 4 -32 6 -18C7 -8 -8 -8 -8 -16C-8 -21 -1 -21 -1 -17", 0, 0, null, 2.6);
    },
    (r) => ({ n: 0, c: pick(r, ["#d98a3c", "#cf5f86", "#8a5fb0"]) }),
  ),
  cottage: thing(
    t("the house"),
    [-70, -190, 140, 194],
    (g, st) => {
      box(g, 26, -186, 18, 40, 2);
      done(g, "#b0604a", 2.6);
      box(g, -58, -108, 116, 108, 2);
      done(g, st.c, 2.8);
      poly(g, [-70, -104, 0, -172, 70, -104]);
      done(g, st.roof, 2.8);
      box(g, -44, -62, 32, 62, 2);
      done(g, "#7a4b34", 2.6);
      oval(g, -18, -30, 2.8);
      done(g, C.gold, 0);
      box(g, 6, -80, 40, 36, 2);
      done(g, "#bfe4f4", 2.8);
      line(g, [26, -80, 26, -44], C.ink, 2.4);
      line(g, [6, -62, 46, -62], C.ink, 2.4);
      oval(g, 0, -128, 11);
      done(g, "#bfe4f4", 2.6);
    },
    (r) => ({ n: 0, c: pick(r, ["#f0d8a0", "#e8b8a0", "#b8d0e0"]), roof: pick(r, ["#c9483f", "#6a5a94"]) }),
  ),
  kid: thing(
    t("the child"),
    (st) => (st.n ? [-34, -158, 68, 164] : [-32, -96, 64, 102]),
    (g, st, _room, t) => {
      const l = LOOKS[st.who],
        skin = SKIN[l.skin],
        big = st.n > 0,
        leg = big ? 52 : 20,
        body = big ? 56 : 34,
        w = big ? 25 : 18;
      shade(g, 0, 1, w + 6, 6);
      for (const s of [-1, 1]) {
        line(g, [s * w * 0.42, -leg, s * w * 0.42, -6], C.ink, big ? 17 : 14);
        line(g, [s * w * 0.42, -leg, s * w * 0.42, -6], "#4a4668", big ? 12 : 9.5);
        curve(g, "M-9 5C-10 -5 10 -5 9 5Z", s * w * 0.46, -2, "#5a3420", 2.4);
      }
      /* the arms: one of them may wave */
      const top = -leg - body + 9;
      for (const s of [-1, 1]) {
        const up = s > 0 && st.wave,
          p = up
            ? [s * (w - 4), top, s * (w + 11), top - 12 - Math.sin(t * 5) * 2, s * (w + 9), top - 28]
            : [s * (w - 4), top, s * (w + 4), top + body * 0.45, s * (w + 1), top + body * 0.8];
        line(g, p, C.ink, 13);
        line(g, p, l.coat, 8.5);
        oval(g, p[4], p[5], 5.5);
        done(g, skin, 2.2);
      }
      curve(
        g,
        `M${-w} 0C${-w - 2} ${-body * 0.8} ${-w * 0.6} ${-body} 0 ${-body}C${w * 0.6} ${-body} ${w + 2} ${-body * 0.8} ${w} 0Z`,
        0,
        -leg + 4,
        l.coat,
        2.8,
      );
      g.translate(0, -leg - body - (big ? 15 : 14));
      g.scale(big ? 0.6 : 0.58, big ? 0.6 : 0.58);
      head(g, st.who, { ...calm, mood: "glad", time: t });
    },
    () => ({ n: 0, who: 14, wave: false }),
  ),
  /* ---------- on the beach ---------- */
  castle: thing(
    t("the sandcastle"),
    (st) =>
      [
        [-52, -92, 104, 98],
        [-52, -70, 104, 76],
        [-52, -42, 104, 50],
      ][st.n] as Box,
    (g, st) => {
      const sand = "#f2cf86",
        dark = "#d9ae62";
      shade(g, 0, 2, 50, 8);
      if (!st.n) {
        for (const [x, w, h] of [
          [-32, 22, 48],
          [32, 22, 48],
          [0, 30, 62],
        ]) {
          const p = [x - w / 2, 0, x - w / 2, -h];
          for (let i = 0; i < 3; i++) {
            const q = x - w / 2 + (i * w) / 3;
            p.push(q, -h - 8, q + w / 6 + 1, -h - 8, q + w / 6 + 1, -h, q + w / 3, -h);
          }
          poly(g, [...p, x + w / 2, 0]);
          done(g, sand, 2.6);
        }
        box(g, -44, -26, 88, 28, 2);
        done(g, sand, 2.6);
        curve(g, "M-9 2V-10C-9 -20 9 -20 9 -10V2Z", 0, 0, "#8a5530", 2.4);
        line(g, [0, -68, 0, -90], C.ink, 3);
        poly(g, [0, -90, 19, -84, 0, -77]);
        done(g, "#d9573f", 2.2);
      } else if (st.n === 1) {
        curve(
          g,
          "M-50 2C-46 -14 -40 -30 -26 -30C-16 -30 -16 -22 -12 -24L-10 -46H10L12 -18C22 -24 36 -14 48 2Z",
          0,
          0,
          sand,
          2.8,
        );
        line(g, [-30, -12, -14, -10], dark, 3);
        line(g, [14, -8, 32, -6], dark, 3);
        line(g, [2, -46, 15, -64], C.ink, 3);
        poly(g, [15, -64, 33, -52, 13, -50]);
        done(g, "#d9573f", 2.2);
      } else {
        curve(g, "M-50 3C-40 -7 -24 -9 -8 -8C10 -13 34 -8 50 3Z", 0, 0, dark, 2.6);
        line(g, [14, -5, 38, -14], C.ink, 3);
        poly(g, [38, -14, 26, -24, 22, -8]);
        done(g, "#d9573f", 2.2);
      }
    },
  ),
  ice: thing(t("the ice cream"), [-30, -92, 60, 96], (g, st) => {
    shade(g, 0, 0, 20, 5);
    const balls = [
      ["#ff9db0", -12, 0],
      ["#fff0c4", 12, 0],
      ["#8a5530", 0, -17],
    ] as [string, number, number][];
    if (!st.n) {
      for (const [c, x, y] of balls) (oval(g, x, -55 + y, 14), done(g, c, 2.6));
      oval(g, 0, -87, 5);
      done(g, "#d8263f", 2.2);
    } else if (st.n === 1) {
      curve(g, "M-26 -44C-26 -62 -8 -66 0 -66C10 -66 26 -60 26 -44Z", 0, 0, "#ff9db0", 2.6);
      curve(g, "M4 -44C4 -56 14 -60 22 -54L26 -44Z", 0, 0, "#fff0c4", 0);
      curve(g, "M-14 -58C-8 -70 8 -70 14 -60C6 -54 -6 -52 -14 -58Z", 0, 0, "#8a5530", 2.2);
      oval(g, 4, -69, 5);
      done(g, "#d8263f", 2.2);
    }
    /* the glass, and what has run down into it */
    curve(g, "M-27 -46H27C27 -22 12 -16 5 -14V-6H-5V-14C-12 -16 -27 -22 -27 -46Z", 0, 0, "#e8f7fb", 2.8);
    if (st.n) {
      const y = st.n > 1 ? -34 : -28,
        w = st.n > 1 ? 23 : 20;
      curve(g, `M${-w} ${y}H${w}C${w - 4} -22 10 -18 0 -17C-10 -18 ${4 - w} -22 ${-w} ${y}Z`, 0, 0, "#e8a69a", 0);
      if (st.n > 1) (oval(g, 7, -34, 5), done(g, "#d8263f", 2.2));
      curve(g, "M27 -44C31 -34 24 -30 25 -24", 0, 0, null, 4, "#ff9db0");
    }
    box(g, -17, -7, 34, 7, 3);
    done(g, "#e8f7fb", 2.6);
  }),
  sunny: thing(
    t("the deck chair"),
    [-52, -156, 104, 162],
    (g, st, _room, t) => {
      const l = LOOKS[st.who],
        skin = st.n ? "#f0644e" : SKIN[l.skin];
      shade(g, 0, 2, 50, 9);
      for (const s of [-1, 1]) {
        rod(g, [s * 40, -146, s * 46, 0], C.wood, 6);
      }
      curve(g, "M-37 -142H37L40 -34Q0 -16 -40 -34Z", 0, 0, "#fff6ea", 2.8);
      for (const x of [-24, 0, 24])
        curve(g, `M${x - 6} -141H${x + 6}L${x * 1.08 + 6} -26H${x * 1.08 - 6}Z`, 0, 0, st.c, 0);
      rod(g, [-42, -144, 42, -144], C.wood, 6);
      /* arms, body, legs */
      for (const s of [-1, 1]) {
        line(g, [s * 19, -72, s * 36, -52, s * 24, -36], C.ink, 14);
        line(g, [s * 19, -72, s * 36, -52, s * 24, -36], skin, 9);
        line(g, [s * 11, -34, s * 13, -4], C.ink, 16);
        line(g, [s * 11, -34, s * 13, -4], skin, 11);
        curve(g, "M-8 5C-10 -6 10 -6 8 5Z", s * 14, -1, skin, 2.4);
      }
      curve(g, "M-23 -36C-26 -70 -18 -80 0 -80C18 -80 26 -70 23 -36Q0 -24 -23 -36Z", 0, 0, l.coat, 2.8);
      g.translate(0, -104);
      g.scale(0.72, 0.72);
      head(g, st.who, { signs: [st.n ? 1 : 0, 0, 0, 0, 0, 0], mood: "sleep", time: t });
    },
    (r) => ({ n: 0, who: pick(r, [10, 17, 23]), c: pick(r, BRIGHT) }),
  ),
  crab: thing(t("the crab"), [-34, -34, 68, 40], (g, _st, _room, t) => {
    shade(g, 0, 2, 26, 5);
    for (const s of [-1, 1]) {
      for (const i of [0, 1, 2])
        line(g, [s * 14, -8, s * (24 + i * 3), -12 + i * 5, s * (27 + i * 2), -2 + i * 2], C.ink, 3);
      const y = -22 + Math.sin(t * 2 + s) * 2;
      line(g, [s * 16, -12, s * 25, y + 4], C.ink, 6);
      oval(g, s * 27, y, 7.5);
      done(g, "#e8583f", 2.4);
      poly(g, [s * 27, y, s * 24, y - 10, s * 31, y - 9]);
      done(g, blend("#e8583f", "#1f1630", 0.35), 0);
      line(g, [s * 5, -18, s * 6, -26], C.ink, 2.6);
      oval(g, s * 6, -27, 3);
      done(g, "#fff", 1.8);
    }
    oval(g, 0, -10, 20, 12);
    done(g, "#e8583f", 2.6);
  }),
  sail: thing(
    t("the ship"),
    [-30, -52, 60, 58],
    (g, st, _room, t) => {
      g.rotate(Math.sin(t * 1.2) * 0.04);
      line(g, [0, -4, 0, -48], C.ink, 3.4);
      curve(g, "M3 -46C20 -34 24 -18 24 -10H3Z", 0, 0, st.c, 2.4);
      curve(g, "M-3 -40C-14 -30 -18 -18 -18 -10H-3Z", 0, 0, "#fff", 2.4);
      curve(g, "M-26 -6H28L20 5H-19Z", 0, 0, C.wood, 2.6);
    },
    (r) => ({ n: 0, c: pick(r, BRIGHT) }),
  ),
  parasol: thing(
    t("the parasol"),
    [-60, -168, 120, 172],
    (g, st) => {
      shade(g, 0, 0, 12, 4);
      rod(g, [0, 0, 0, -160], "#fff6ea", 5);
      if (st.shut) {
        curve(g, "M0 -164C-12 -120 -12 -90 -7 -74H7C12 -90 12 -120 0 -164Z", 0, 0, st.c, 2.8);
        line(g, [-10, -96, 10, -96], C.ink, 3);
        return;
      }
      curve(
        g,
        "M-58 -112C-52 -166 52 -166 58 -112Q48 -122 39 -112Q29 -122 19 -112Q9 -122 0 -112Q-10 -122 -19 -112Q-29 -122 -39 -112Q-48 -122 -58 -112Z",
        0,
        0,
        st.c,
        2.8,
      );
      curve(
        g,
        "M-19 -112C-18 -140 -8 -152 0 -153C8 -152 18 -140 19 -112Q9 -122 0 -112Q-10 -122 -19 -112Z",
        0,
        0,
        "#fff",
        2.2,
      );
    },
    (r) => ({ n: 0, shut: r() < 0.4, c: pick(r, BRIGHT) }),
  ),
  sun: thing(t("the sky"), [0, 0, 0, 0], (g, _st, room, t) => {
    if (room.house.weather !== "clear") return;
    for (let i = 0; i < 10; i++) {
      const a = i * 0.628 + t * 0.05;
      line(g, [Math.cos(a) * 27, Math.sin(a) * 27, Math.cos(a) * 35, Math.sin(a) * 35], "#ffd23a", 5);
    }
    oval(g, 0, 0, 21);
    done(g, "#ffe05a", 2.6);
  }),
};
