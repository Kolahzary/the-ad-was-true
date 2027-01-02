// The Persian words that are something, in the shape of the English ones.
// The rule: words as they stand in a dictionary, singular, two letters are enough. No endings, no verb forms, no names, nothing with a
// half-space. What he can have, be or do on the stage is a thing and counts. Every other word is in words.ts.
// One way to write each letter: ی and ک, never the Arabic ones. آ and ا are two letters.
import { C, critter, curve, done, line, oval, poly, rod, box, words } from "../../spell-your-way-out/src/art.ts";
import type { G } from "../../spell-your-way-out/src/art.ts";
import { like, speak, THINGS as ALL } from "../../spell-your-way-out/src/things.ts";
import type { Kind, Thing } from "../../spell-your-way-out/src/things.ts";
type Draw = Thing["draw"];
/** One of ours. Behind it stands the English word for a thing that behaves, sits on his head and fits into its small picture in the same way. */
const T = (kind: Kind, say: string, draw: Draw, as?: string): Thing => ({ kind, say, draw, like: as });
const who = (look: string, say: string): Thing => ({ kind: "guest", say, who: look, draw: () => {} });

/* ---------- drawings that more than one thing uses ---------- */
const flower = (g: G, x: number, y: number, r: number, c: string, n = 6, turn = 0) => {
  for (let i = 0; i < n; i++) {
    const a = turn + (i / n) * Math.PI * 2;
    oval(g, x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.75, r * 0.5, a);
    done(g, c, 1.4);
  }
};
/** Bread from the stones: long, with holes and burnt spots. */
export const bread = (g: G, s = 1) => {
  curve(
    g,
    `M${-30 * s} 6C${-34 * s} -8 ${-14 * s} -12 0 -10C${16 * s} -12 ${36 * s} -10 ${30 * s} 4C${20 * s} 12 ${-20 * s} 13 ${-30 * s} 6Z`,
    0,
    0,
    "#e0a860",
  );
  for (let i = 0; i < 9; i++) {
    oval(g, (-22 + i * 5.6) * s, (i % 3) * 5 - 5, 2.2, 1.6);
    done(g, i % 2 ? "#a86a30" : "#f4d196", 0);
  }
};
const pile = (g: G, c: string, dots: string) => {
  curve(g, "M-26 14C-18 4 -10 -14 0 -14C10 -14 18 4 26 14Z", 0, 0, c);
  for (let i = 0; i < 9; i++) {
    oval(g, -14 + i * 3.6, 10 - (i % 3) * 6, 1.3);
    done(g, dots, 0);
  }
};
export const salt = (g: G) => {
  curve(g, "M-11 18L-8 -6H8L11 18Z", 0, 0, "#dff1fa");
  curve(g, "M-9.500 8L-10.500 17H10.500L9.500 8Z", 0, 0, "#fff", 0);
  curve(g, "M-9 -6C-9 -18 9 -18 9 -6Z", 0, 0, C.ironL);
  for (const x of [-4, 0, 4]) (oval(g, x, -10, 1), done(g, C.ink, 0));
};

const star = (g: G, x: number, y: number, r: number, c: string) => {
  poly(
    g,
    Array.from({ length: 10 }, (_, i) => {
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2,
        q = i % 2 ? r * 0.45 : r;
      return [x + Math.cos(a) * q, y + Math.sin(a) * q];
    }).flat(),
  );
  done(g, c, 1.6);
};
/** A goose. With up it flaps its wings, from 0 to 1. */
export const goose = (g: G, t: number, up = 0) => {
  const s = Math.sin(t * 9) * 3;
  for (const q of [-4, 5]) line(g, [q, -9, q + s * (q > 0 ? 1 : -1), 0], "#e8902c", 3.4);
  curve(
    g,
    "M-24 -22C-16 -12 -8 -30 6 -26C10 -34 8 -42 12 -48C16 -54 25 -51 24 -44C22 -38 18 -34 19 -24C18 -8 -12 -4 -24 -22Z",
    0,
    0,
    "#fdfbf5",
  );
  poly(g, [23, -47, 34, -43, 23, -41]);
  done(g, "#e8902c", 1.8);
  oval(g, 18, -47, 1.7);
  done(g, C.ink, 0);
  g.save();
  g.translate(2, -22);
  g.rotate(up * (0.9 + Math.sin(t * 26) * 0.9));
  curve(g, "M4 0C-4 -9 -18 -8 -22 2C-12 7 -2 8 4 0Z", 0, 0, "#e6e0d2", 2);
  g.restore();
};
export const THINGS: Record<string, Thing> = {
  /* ---------- home: ز ن گ ر ---------- */
  زنگ: T("noise", "زنگ زد. کی بود؟", (g, t) => {
    /* an old telephone */
    const s = Math.sin(t * 30) * 1.4;
    curve(g, "M-18 14C-18 0 -10 -4 -8 -8H8C10 -4 18 0 18 14Z", 0, 0, C.redD);
    oval(g, 0, 5, 7);
    done(g, C.cream, 2);
    oval(g, 0, 5, 2.4);
    done(g, C.ink, 0);
    curve(g, "M-23 -6C-24 -20 24 -20 23 -6H13C13 -11 -13 -11 -13 -6Z", s, s - 2, C.redD);
  }),
  زن: who("woman", "خانم همسایه. یه کاسه‌ی خالی هم دستشه."),
  رنگ: T("look", "رنگ. دیوار هم خوشحال شد.", (g) => {
    box(g, -15, -8, 30, 26, 3);
    done(g, C.ironL);
    curve(g, "M-15 -8C-14 2 -8 8 -6 2C-4 -2 2 12 4 2C6 -2 12 0 15 -8Z", 0, 0, C.blue, 2);
    oval(g, 0, -8, 15, 4);
    done(g, C.blue, 2);
    curve(g, "M-15 -6C-14 -26 14 -26 15 -6", 0, 0, null, 2);
  }),
  رز: T("look", "یه شاخه رز. خار هم داره.", (g) => {
    line(g, [0, 20, 0, -4], C.greenD, 3.6);
    oval(g, 7, 8, 7, 3, -0.5);
    done(g, C.green, 1.6);
    oval(g, 0, -11, 10, 9);
    done(g, C.red);
    curve(g, "M-5 -12C-4 -18 5 -18 5 -12C4 -7 -2 -7 -2 -11C-1 -14 3 -13 2 -11", 0, 0, null, 1.8);
  }),
  زر: T("look", "زر. همون طلاست، فقط شاعرونه‌تر.", (g) => {
    for (const [x, y] of [
      [-11, 12],
      [11, 12],
      [0, -1],
    ]) {
      poly(g, [x - 13, y + 7, x - 8, y - 5, x + 8, y - 5, x + 13, y + 7]);
      done(g, C.gold);
      line(g, [x - 5, y - 1, x + 3, y - 1], "#fff3b0", 2);
    }
  }),
  گز: T("food", "گز. فقط یکی. خب، دو تا.", (g) => {
    oval(g, 0, 5, 18, 10);
    done(g, "#f7efe0");
    oval(g, 0, 1, 18, 10);
    done(g, "#fffaf0");
    for (const [x, y] of [
      [-9, 0],
      [-2, -4],
      [5, 2],
      [10, -2],
      [-3, 5],
    ])
      (oval(g, x, y, 2.8, 2, x), done(g, C.green, 1.2));
  }),
  گرز: T("drop", "گرز رستم! کمرش گرفت.", (g) => {
    g.rotate(0.5);
    rod(g, [0, 24, 0, -4], C.woodD, 5);
    oval(g, 0, -12, 13);
    done(g, "#6d6a92");
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      poly(g, [
        Math.cos(a - 0.25) * 12,
        -12 + Math.sin(a - 0.25) * 12,
        Math.cos(a) * 20,
        -12 + Math.sin(a) * 20,
        Math.cos(a + 0.25) * 12,
        -12 + Math.sin(a + 0.25) * 12,
      ]);
      done(g, C.ironL, 1.8);
    }
  }),
  رگ: T("look", "این رگ خوابه. همه یکی دارن.", (g, t) => {
    const k = 3.4 + Math.sin(t * 6) * 0.7;
    rod(g, [-22, 10, -10, 2, 0, 4, 12, -6, 22, -8], C.red, k);
    rod(g, [0, 4, 6, 14], C.red, k * 0.7);
    rod(g, [-10, 2, -12, -12], C.red, k * 0.7);
  }),
  /* ---------- the landing: ک ف ش ا ---------- */
  کفش: like("SHOE", "یه کفش. جفتش کو؟"),
  کفاش: who("father", "آقای کفاش. کفش‌ها رو به اسم می‌شناسه."),
  شکاف: T("look", "یه شکاف. هر چی گم شده، اون توئه.", (g) => {
    curve(g, "M-26 -3L-12 2L-4 -4L6 3L14 -3L27 2L14 6L4 11L-4 4L-13 9Z", 0, 4, C.ink, 2);
  }),
  اشک: T(
    "act",
    "یه قطره اشک. فقط یکی.",
    (g) => {
      curve(g, "M0 -18C4 -6 12 0 12 8C12 22 -12 22 -12 8C-12 0 -4 -6 0 -18Z", 0, 0, C.blue);
      oval(g, -4, 9, 2.6, 4);
      done(g, "#d8f0ff", 0);
    },
    "TEAR",
  ),
  کف: T("act", "کف! همه‌جا کف!", (g, t) => {
    for (const [x, y, r] of [
      [-13, 7, 9],
      [12, 8, 9],
      [0, 4, 12],
      [-6, -7, 8],
      [8, -6, 7],
      [1, -16, 5],
    ]) {
      oval(g, x, y + Math.sin(t * 3 + x) * 1.2, r);
      done(g, "#f2fbff", 1.8);
      oval(g, x - r * 0.3, y - r * 0.3, r * 0.22);
      done(g, "#a9dcf5", 0);
    }
  }),
  فک: like("SEAL", "فک. هم حیوونه، هم همونی که باهاش می‌جویم."),
  کش: T("look", "کش. هی میاد، هی میاد…", (g) => {
    oval(g, 0, 0, 17, 9, -0.3);
    g.strokeStyle = C.ink;
    g.lineWidth = 6.4;
    g.stroke();
    g.strokeStyle = C.red;
    g.lineWidth = 3.2;
    g.stroke();
  }),
  /* ---------- the neighbour's yard: س ف ر ه د ---------- */
  سفره: T("look", "سفره پهنه. غذا کو؟", (g) => {
    poly(g, [-28, 12, -19, -8, 19, -8, 28, 12]);
    done(g, C.cream);
    line(g, [-23, 8, 23, 8], C.red, 2.6);
    line(g, [-17, -4, 17, -4], C.red, 2.6);
    for (const x of [-10, 0, 10]) flower(g, x, 2, 2.6, C.pink, 5);
  }),
  سفر: T("look", "چمدونش همیشه آماده‌ست.", (g) => {
    curve(g, "M-7 -12V-19H7V-12", 0, 0, null, 3.4);
    box(g, -21, -12, 42, 29, 5);
    done(g, "#b5703c");
    for (const x of [-12, 12]) line(g, [x, -11, x, 16], "#7c4722", 4);
    box(g, -6, -3, 12, 9, 2);
    done(g, C.gold, 1.6);
  }),
  سرفه: T("act", "اُهو! اُهو!", (g) => {
    for (const [x, y, r] of [
      [-9, 2, 8],
      [5, -5, 10],
      [12, 8, 6],
    ])
      (oval(g, x, y, r), done(g, "#d5ecc2", 1.8));
    for (const [x, y] of [
      [-20, -10],
      [20, -14],
      [-16, 15],
    ])
      line(g, [x, y, x * 1.3, y * 1.2], C.ink, 2.4);
  }),
  فر: T(
    "wear",
    "موی فر! اون یکی فر کیک می‌پزه.",
    (g) => {
      for (const [x, y] of [
        [-14, 4],
        [14, 4],
        [-12, -5],
        [12, -5],
        [-6, -11],
        [6, -11],
        [0, -3],
      ]) {
        oval(g, x, y, 7);
        done(g, "#4a2c1a", 1.8);
        curve(g, `M${x - 2} ${y}C${x - 2} ${y - 4} ${x + 4} ${y - 4} ${x + 3} ${y + 1}`, 0, 0, null, 1.4, "#a06a40");
      }
    },
    "NEST",
  ),
  دسر: T("food", "ژله. بیشتر می‌لرزه تا این‌که سیر کنه.", (g, t) => {
    g.save();
    g.transform(1, 0, Math.sin(t * 12) * 0.08, 1, 0, 0);
    curve(g, "M-15 12C-16 0 -12 -14 -9 -14H9C12 -14 16 0 15 12Z", 0, 0, "#ff6a7c");
    for (const x of [-6, 0, 6]) line(g, [x, -12, x * 1.5, 10], "#ffb0ba", 2);
    g.restore();
    oval(g, 0, 14, 22, 4);
    done(g, "#fff", 2);
  }),
  دف: T("noise", "دف زد. شونه‌هاش خودشون رقصیدن.", (g) => {
    oval(g, 0, 0, 19);
    done(g, C.wood);
    oval(g, 0, 0, 15);
    done(g, C.cream, 1.8);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.2;
      oval(g, Math.cos(a) * 17, Math.sin(a) * 17, 2.2);
      done(g, C.gold, 1.2);
    }
  }),
  سد: T("big", "یه سد. پشتش کلی آبه.", (g) => {
    poly(g, [-34, 0, -24, -62, 24, -62, 34, 0]);
    done(g, "#a9a6b8");
    for (const y of [-46, -30, -14]) line(g, [-30, y, 30, y], "#8a8799", 2);
    box(g, -28, -70, 56, 10, 2);
    done(g, "#c4c1d0");
    for (const x of [-12, 12]) {
      box(g, x - 4, -34, 8, 10, 4);
      done(g, C.ink, 0);
      curve(
        g,
        `M${x - 3} -26C${x - 5} -14 ${x - 5} -6 ${x - 6} 0H${x + 6}C${x + 5} -6 ${x + 5} -14 ${x + 3} -26Z`,
        0,
        0,
        C.water,
        1.6,
      );
    }
  }),
  هدف: T("look", "هدف. حالا فقط باید بدونه چی می‌خواد.", (g) => {
    for (const [r, c] of [
      [19, C.red],
      [13.5, "#fff"],
      [8, C.red],
      [3, "#fff"],
    ] as [number, string][])
      (oval(g, 0, 0, r), done(g, c, r > 18 ? 2.6 : 0));
  }),
  در: T("big", "یه در. بدون دیوار.", (g) => {
    box(g, -24, -84, 48, 84, [4, 4, 0, 0]);
    done(g, C.wood, 3);
    for (const y of [-76, -38]) (box(g, -16, y, 32, 30, 3), done(g, C.woodL, 2));
    oval(g, 17, -42, 3.4);
    done(g, C.gold, 1.6);
  }),
  /* ---------- at the gate: ک ل ا ه ب آ ---------- */
  کلاه: like("HAT", "کلاه. مال خودش نیست، ولی بهش میاد."),
  کاه: T("look", "کاه. بعضی‌ها ازش کوه می‌سازن.", (g) => {
    for (let i = 0; i < 9; i++) rod(g, [-12 + i * 3, 18, -18 + i * 4.6, -16 + (i % 3) * 4], "#f0cf62", 1.8);
    line(g, [-10, 5, 12, 5], C.redD, 4);
  }),
  لاک: T("act", "رفت تو لاک خودش.", (g) => {
    curve(g, "M-22 10C-22 -20 22 -20 22 10Z", 0, 0, C.green);
    poly(g, [-7, -7, 7, -7, 11, 3, 0, 9, -11, 3]);
    done(g, C.greenD, 2);
    for (const s of [-1, 1]) line(g, [s * 11, 3, s * 20, 6], C.ink, 2);
    line(g, [-7, -7, -10, -12], C.ink, 2);
    line(g, [7, -7, 10, -12], C.ink, 2);
    box(g, -24, 8, 48, 6, 3);
    done(g, "#d8c070", 2);
  }),
  بال: T("act", "بال داره. پرواز بلد نیست.", (g, t) => {
    const f = Math.sin(t * 10) * 4;
    for (const s of [-1, 1]) {
      curve(
        g,
        `M${s * 2} 8C${s * 6} -12 ${s * 18} ${-18 + f} ${s * 28} ${-16 + f}C${s * 27} ${-6 + f} ${s * 24} 0 ${s * 20} 2C${s * 18} 8 ${s * 10} 12 ${s * 2} 8Z`,
        0,
        0,
        "#fff",
      );
      line(g, [s * 9, 3, s * 20, -7 + f], C.ironL, 2);
    }
  }),
  کلبه: T(
    "big",
    "یه کلبه. اجاره‌ش بالاست.",
    (g) => {
      box(g, -25, -36, 50, 36, 2);
      done(g, C.wood);
      for (const y of [-27, -18, -9]) line(g, [-24, y, 24, y], C.woodD, 2);
      poly(g, [-33, -34, 0, -64, 33, -34]);
      done(g, C.redD);
      box(g, -8, -24, 16, 24, [6, 6, 0, 0]);
      done(g, C.woodD);
      oval(g, 4, -11, 1.6);
      done(g, C.gold, 0);
    },
    "GATE",
  ),
  باله: T("act", "باله! همه ساکت شدن.", (g) => {
    /* the shoes for it */
    for (const s of [-1, 1]) {
      g.save();
      g.translate(s * 8, 0);
      g.rotate(s * 0.25);
      curve(g, "M-6 -8C-7 4 -5 18 0 20C5 18 7 4 6 -8C3 -3 -3 -3 -6 -8Z", 0, 0, C.pink);
      curve(g, "M-6 -8C2 -12 -6 -18 4 -22M6 -8C-2 -12 6 -18 -4 -22", 0, 0, null, 2, "#d86a9a");
      g.restore();
    }
  }),
  هل: T("food", "هل! دهنش بوی مهمونی گرفت.", (g) => {
    for (const [x, y, r] of [
      [-9, 4, -0.5],
      [8, 7, 0.4],
      [2, -8, 0.1],
    ]) {
      oval(g, x, y, 10, 5.4, r);
      done(g, "#b7cf7a", 2);
      line(g, [x - Math.cos(r) * 7, y - Math.sin(r) * 7, x + Math.cos(r) * 7, y + Math.sin(r) * 7], "#7f9c45", 1.6);
    }
  }),
  کله: T("look", "کله‌ش پره. از چی، معلوم نیست.", (g) => {
    /* sheep's head, for breakfast */
    oval(g, 0, 11, 24, 8);
    done(g, "#fff");
    for (const s of [-1, 1]) (oval(g, s * 14, -6, 7, 4, s * 0.5), done(g, "#e8d8c4", 2));
    curve(g, "M-10 -10C-10 -20 10 -20 10 -10C10 0 7 10 0 10C-7 10 -10 0 -10 -10Z", 0, 0, "#f3e6d4");
    for (const s of [-1, 1]) line(g, [s * 5 - 2, -7, s * 5, -5.6, s * 5 + 2, -7], C.ink, 1.8);
    line(g, [-3, 4, 0, 6, 3, 4], C.ink, 1.8);
  }),
  لب: like("LIP", "یه لب. لبخندش گم شده."),
  آب: T("look", "یه کاسه آب. خنک.", (g) => {
    curve(g, "M-20 -6C-18 14 -8 16 0 16C8 16 18 14 20 -6Z", 0, 0, "#4fb0c8");
    oval(g, 0, -6, 20, 6);
    done(g, "#bfe8ff", 2.4);
    for (const x of [-9, 0, 9]) (oval(g, x, 5, 2), done(g, "#fff", 0));
  }),
  /* ---------- the lane: ت و پ ر ه ---------- */
  توپ: T("look", "توپ! دولایه‌ست، باد می‌بردش.", (g) => {
    /* the striped plastic ball of every lane */
    oval(g, 0, 0, 14);
    done(g, "#fff");
    g.save();
    oval(g, 0, 0, 12.8);
    g.clip();
    for (const x of [-11, 0, 11]) line(g, [x, -15, x * 1.25, 0, x, 15], "#c9342f", 4.6);
    g.restore();
  }),
  پتو: like("BLANKET", "پتو. پلنگ هم روش هست.", { kind: "look" }),
  تور: like("NET", "تور. ماهی‌ها سلام رسوندن."),
  پر: like("FEATHER", "یه پر. غلغلکش اومد."),
  تره: T("food", "تره. دهنش بوی ناهار گرفت.", (g) => {
    for (let i = 0; i < 7; i++)
      line(g, [-6 + i * 2, 18, -15 + i * 5, -18 + (i % 2) * 5], i % 2 ? C.green : C.greenD, 4);
    line(g, [-8, 8, 8, 8], C.redD, 4);
  }),
  پوره: T("food", "پوره. لازم نیست بجوه.", (g) => {
    curve(g, "M-16 2C-16 -12 -6 -8 -4 -14C0 -20 6 -14 6 -10C14 -12 17 -4 16 2Z", 0, 0, "#f7dc86");
    curve(g, "M-22 0H22C20 14 10 17 0 17C-10 17 -20 14 -22 0Z", 0, 0, C.blue);
  }),
  پرتو: T("look", "یه پرتو نور. مستقیم تو چشمش.", (g, t) => {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + t * 0.4;
      line(g, [Math.cos(a) * 12, Math.sin(a) * 12, Math.cos(a) * 20, Math.sin(a) * 20], C.gold, 3.6);
    }
    oval(g, 0, 0, 9);
    done(g, "#ffe27a");
  }),
  تپه: T(
    "big",
    "یه تپه. الان اینجا نبود.",
    (g) => {
      curve(g, "M-48 0C-34 -6 -20 -44 0 -44C22 -44 32 -8 48 0Z", 0, 0, C.green);
      for (const [x, y] of [
        [-16, -14],
        [8, -28],
        [18, -10],
      ])
        curve(g, "M0 0L-3 -7M2 0L3 -8", x, y, null, 2, C.greenD);
    },
    "WHALE",
  ),
  هپروت: T("act", "رفت تو هپروت. اونجا خلوته.", (g, t) => {
    for (const [x, y, r] of [
      [-12, 4, 9],
      [0, -3, 12],
      [13, 4, 9],
    ])
      (oval(g, x, y + Math.sin(t * 1.5) * 2, r), done(g, "#e6dcff", 2));
    oval(g, 0, 4 + Math.sin(t * 1.5) * 2, 16, 6);
    done(g, "#e6dcff", 0);
    for (const x of [-7, 0, 7]) (oval(g, x, 1 + Math.sin(t * 1.5) * 2, 1.8), done(g, C.ink, 0));
  }),
  /* ---------- the traffic jam: ت ا ک س ی ---------- */
  تاکسی: T(
    "big",
    "تاکسی! «دربست؟»",
    (g) => {
      curve(g, "M-34 -6V-18C-30 -22 -22 -22 -18 -24L-10 -36H12L20 -24C30 -23 34 -20 34 -6Z", 0, 0, C.gold);
      poly(g, [-13, -24, -7, -32, 0, -32, 0, -24]);
      done(g, "#cdeaf7", 2);
      poly(g, [4, -24, 4, -32, 10, -32, 15, -24]);
      done(g, "#cdeaf7", 2);
      box(g, -8, -43, 17, 7, 2);
      done(g, "#fff", 2);
      for (const x of [-20, 19]) {
        oval(g, x, -6, 7.5);
        done(g, C.ink, 0);
        oval(g, x, -6, 3);
        done(g, C.ironL, 0);
      }
    },
    "CAR",
  ),
  کاست: T("noise", "کاست! با خودکار برگردوندش اول.", (g, t) => {
    box(g, -22, -14, 44, 28, 4);
    done(g, "#3b3553");
    box(g, -17, -10, 34, 15, 2);
    done(g, C.cream, 1.8);
    for (const x of [-8, 8]) {
      oval(g, x, -1, 4.6);
      done(g, "#fff", 1.8);
      for (let i = 0; i < 3; i++) {
        const a = t * 3 + i * 2.1;
        line(g, [x, -1, x + Math.cos(a) * 3.4, -1 + Math.sin(a) * 3.4], C.ink, 1.3);
      }
    }
    poly(g, [-12, 14, -9, 8, 9, 8, 12, 14]);
    done(g, C.iron, 1.8);
  }),
  اسکیت: like("SKATE", "اسکیت. لنگه‌ی اون یکی کجاست؟"),
  اسکی: like("SKI", "اسکی. ولی برف نیست."),
  ساک: T("look", "ساک. از باشگاه اومده، یا داره می‌ره؟", (g) => {
    curve(g, "M-12 -6C-12 -20 12 -20 12 -6", 0, 0, null, 3.2);
    box(g, -24, -8, 48, 24, 11);
    done(g, C.blue);
    line(g, [-20, -2, 20, -2], C.cream, 2.6);
    box(g, 4, 3, 13, 8, 2);
    done(g, "#3f7fc4", 1.8);
  }),
  تاس: T("look", "تاس. جفت شیش، بدون تخته‌نرد.", (g) => {
    for (const [x, y, r] of [
      [-10, 4, -0.2],
      [11, -3, 0.3],
    ]) {
      g.save();
      g.translate(x, y);
      g.rotate(r);
      box(g, -9, -9, 18, 18, 4);
      done(g, "#fff");
      for (const a of [-4, 4]) for (const b of [-5, 0, 5]) (oval(g, a, b, 1.5), done(g, C.ink, 0));
      g.restore();
    }
  }),
  یاس: T("look", "یاس. کل کوچه بوش رو می‌ده.", (g) => {
    curve(g, "M-18 16C-6 8 4 4 16 -14", 0, 0, null, 3, C.greenD);
    for (const [x, y] of [
      [-10, 14],
      [4, 8],
    ])
      (oval(g, x, y, 7, 3, 0.5), done(g, C.green, 1.4));
    for (const [x, y] of [
      [-8, 2],
      [5, -5],
      [15, -14],
      [-16, 9],
    ]) {
      flower(g, x, y, 4, "#fff", 5, x);
      oval(g, x, y, 1.8);
      done(g, C.gold, 0);
    }
  }),
  کت: like("COAT", "کت. تو جیبش یه بلیت قدیمیه."),
  ایست: T("look", "ایست! بیشتر از این هم بلد نیست بایسته.", (g) => {
    rod(g, [0, 4, 0, 24], C.ironL, 3);
    const p: number[] = [];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      p.push(Math.cos(a) * 19, -6 + Math.sin(a) * 19);
    }
    poly(g, p);
    done(g, C.red, 3);
    words(g, "ایست", 0, -1, 14, "#fff", 0);
  }),
  استیک: like("STEAK", "استیک. آخر برج هم هست."),
  /* ---------- the bakery: س ن گ ک ر ---------- */
  سنگک: T("food", "سنگک داغ! انگشتش سوخت، ولی ارزشش رو داشت.", (g) => bread(g)),
  سنگ: like("STONE", "آخ! سنگ."),
  سگ: T(
    "beast",
    "واق! واق!",
    (g, t) =>
      critter(
        g,
        { c: "#a9744c", w: 17, h: 11, ear: "point", tail: "M0 0C-6 -4 -8 -10 -6 -14", nose: "#e2b48a", legs: 8 },
        t,
      ),
    "CAT",
  ),
  سرنگ: T("look", "سرنگ! خودش هم ترسید.", (g) => {
    g.rotate(0.5);
    line(g, [0, 26, 0, 12], C.ink, 2);
    box(g, -8, -12, 16, 25, 2);
    done(g, "#e4f6ff");
    box(g, -6, 0, 12, 11, 1);
    done(g, "#8fd06a", 0);
    for (const y of [-7, -2, 3]) line(g, [2, y, 7, y], C.ink, 1.4);
    rod(g, [0, -12, 0, -22], C.ironL, 3);
    line(g, [-8, -23, 8, -23], C.ink, 4);
  }),
  سنگر: T(
    "big",
    "یه سنگر. کسی هم که حمله نکرده.",
    (g) => {
      for (const [y, n] of [
        [-7, 4],
        [-20, 3],
        [-33, 2],
      ])
        for (let i = 0; i < n; i++) {
          oval(g, (i - (n - 1) / 2) * 23, y, 13, 7.5);
          done(g, "#cdb27c");
          line(g, [(i - (n - 1) / 2) * 23 - 5, y - 1, (i - (n - 1) / 2) * 23 + 5, y - 1], "#a58a55", 1.8);
        }
    },
    "CAR",
  ),
  کرگس: T(
    "beast",
    "کرگس. صبرش خیلی زیاده.",
    (g, t) => {
      const s = Math.sin(t * 2) * 1.5;
      for (const q of [-4, 5]) line(g, [q, -6, q, 0], "#d98a0b", 3);
      curve(g, "M-20 -4C-22 -26 -8 -38 6 -32C16 -28 16 -10 6 -5C-4 -1 -12 -2 -20 -4Z", 0, 0, "#4b4058");
      curve(g, "M4 -30C10 -28 14 -34 12 -40", 0, 0, null, 8, C.ink);
      curve(g, "M4 -30C10 -28 14 -34 12 -40", 0, 0, null, 5, C.pink);
      oval(g, 2, -30, 9, 4);
      done(g, "#f4efe6", 1.8);
      oval(g, 13, -43 + s, 6.5);
      done(g, C.pink, 2);
      curve(g, "M18 -45C26 -45 26 -38 23 -35C22 -38 20 -40 18 -40Z", 0, s, C.gold, 1.6);
      oval(g, 14.5, -44 + s, 1.5);
      done(g, C.ink, 0);
    },
    "OWL",
  ),
  نرگس: T("look", "گل نرگس. بوی زمستون می‌ده.", (g) => {
    for (const [x, y] of [
      [-9, -6],
      [9, -10],
      [0, 0],
    ]) {
      line(g, [x * 0.4, 20, x, y], C.greenD, 3);
      flower(g, x, y, 5, "#fff", 6);
      oval(g, x, y, 3.2);
      done(g, C.gold, 1.4);
    }
  }),
  کنگر: T("food", "کنگر. با ماست خوبه. ماست کو؟", (g) => {
    for (const a of [-0.7, -0.25, 0.25, 0.7]) {
      g.save();
      g.translate(0, 16);
      g.rotate(a);
      rod(g, [0, 0, 0, -28], "#cfe39a", 3);
      for (const y of [-12, -19, -26]) for (const s of [-1, 1]) line(g, [0, y, s * 7, y - 5], C.greenD, 2.6);
      g.restore();
    }
  }),
  /* ---------- the man with the list: ش ی ر ی ن ی ---------- */
  شیرینی: T("food", "یه نون‌خامه‌ای. بعد یه دونه دیگه.", (g) => {
    poly(g, [-26, 16, -22, -2, 22, -2, 26, 16]);
    done(g, "#fff");
    for (const [x, y, c] of [
      [-13, -5, "#f0b860"],
      [0, -7, C.pink],
      [13, -5, "#f0b860"],
    ] as [number, number, string][]) {
      oval(g, x, y, 8, 6.5);
      done(g, c, 2);
      oval(g, x, y - 5, 3.4, 2.4);
      done(g, "#fff", 1.4);
    }
    line(g, [-23, 7, 23, 7], C.redD, 3);
  }),
  شیر: T("food", "شیر. کدوم شیر؟", (g) => {
    /* milk: the one on the card. The tap and the lion are drawn by the scene */
    poly(g, [-12, -8, 0, -20, 12, -8]);
    done(g, "#cfe8f7");
    box(g, -12, -9, 24, 29, 2);
    done(g, "#fff");
    box(g, -12, 1, 24, 10, 0);
    done(g, C.blue, 2);
    words(g, "شیر", 0, 10, 11, "#fff", 0);
  }),
  ریش: like("BEARD", "ریش. حالا همه صداش می‌کنن استاد."),
  نیش: like("WASP", "آخ! نیش زد!"),
  نی: T("noise", "نی زد. خودش گریه‌ش گرفت.", (g) => {
    g.rotate(-0.6);
    rod(g, [0, -26, 0, 24], "#dcb765", 5);
    for (const y of [-14, 0, 14]) line(g, [-3, y, 3, y], C.woodD, 2);
    for (const y of [-7, 4, 8]) (oval(g, 0, y, 1.3), done(g, C.ink, 0));
  }),
  شن: T("look", "یه مشت شن. دریا رو نیاورد.", (g) => pile(g, "#e8cf8a", "#b9974e"), "SAND"),
  /* ---------- the broken lift: ب ا د ک ن ک ---------- */
  بادکنک: T("look", "بادکنک! تولد کیه؟", (g, t) => {
    const s = Math.sin(t * 2) * 2;
    curve(g, `M0 6C${s} 12 ${-s} 18 0 26`, 0, 0, null, 1.8);
    oval(g, 0, -10, 14, 17);
    done(g, C.red);
    poly(g, [-3, 9, 0, 5, 3, 9]);
    done(g, C.red, 1.8);
    oval(g, -5, -16, 3, 5, 0.5);
    done(g, "#ffb3a8", 0);
  }),
  باد: T("act", "هوو! چه بادی!", (g) => {
    for (const [y, w] of [
      [-10, 16],
      [0, 24],
      [10, 12],
    ])
      curve(g, `M-22 ${y}H${w - 8}C${w + 2} ${y} ${w + 2} ${y - 9} ${w - 5} ${y - 8}`, 0, 0, null, 3.4, "#8fc4ea");
  }),
  بانک: T(
    "big",
    "بانک. شماره‌ی نوبتش ۴۱۷ شد.",
    (g) => {
      box(g, -34, -8, 68, 8, 1);
      done(g, "#d8d4e4");
      for (const x of [-26, -9, 9, 26]) (box(g, x - 4, -38, 8, 30, 1), done(g, "#fff", 2));
      poly(g, [-38, -38, 0, -58, 38, -38]);
      done(g, "#d8d4e4");
      words(g, "بانک", 0, -41, 11, C.ink, 0);
    },
    "CAR",
  ),
  بند: T("look", "یه بند محکم. به درد یه چیزی می‌خوره.", (g) => {
    curve(g, "M-20 10C-24 -14 0 -18 0 0C0 14 -16 10 -10 0C-4 -12 18 -14 16 2C15 10 20 14 24 12", 0, 0, null, 6);
    curve(
      g,
      "M-20 10C-24 -14 0 -18 0 0C0 14 -16 10 -10 0C-4 -12 18 -14 16 2C15 10 20 14 24 12",
      0,
      0,
      null,
      2.8,
      "#8fd06a",
    );
  }),
  باند: T(
    "wear",
    "باندپیچی کرد. واسه وقتی که بیفته.",
    (g) => {
      /* around the head */
      curve(g, "M-14 -6C-6 -10 8 -10 14 -6V3C8 -1 -6 -1 -14 3Z", 0, 0, "#fff");
      line(g, [-12, -2, 12, -3], C.ironL, 1.6);
      oval(g, 7, -3, 2.6);
      done(g, C.red, 0);
      poly(g, [-14, -3, -22, -8, -20, 3]);
      done(g, "#fff", 2);
    },
    "CAP",
  ),
  کبک: T(
    "beast",
    "قوقولی‌قو؟! کبکش خروس می‌خونه.",
    (g, t) => {
      const s = Math.sin(t * 14) * 3;
      line(g, [-3, -6, -3 + s, 0], C.red, 3);
      line(g, [4, -6, 4 - s, 0], C.red, 3);
      curve(g, "M-18 -18C-12 -28 4 -28 12 -18C14 -8 4 -4 -6 -5C-14 -6 -20 -10 -18 -18Z", 0, 0, "#9aa2b8");
      for (const x of [-9, -4, 1]) line(g, [x, -20, x + 2, -10], C.ink, 2);
      oval(g, 11, -25, 6.5);
      done(g, "#9aa2b8", 2);
      line(g, [7, -27, 15, -25, 12, -18], C.ink, 2.2);
      poly(g, [16, -27, 23, -24, 16, -22]);
      done(g, C.red, 1.6);
    },
    "HEN",
  ),
  کک: T(
    "act",
    "کک افتاد به تنبونش!",
    (g, t) => {
      const y = -Math.abs(Math.sin(t * 6)) * 12;
      oval(g, 0, 8 + y, 7, 6);
      done(g, C.brown, 2);
      oval(g, 6, 5 + y, 3.4);
      done(g, C.brown, 1.8);
      line(g, [-3, 13 + y, -8, 18 + y * 0.4], C.ink, 2);
      line(g, [2, 13 + y, 6, 18 + y * 0.4], C.ink, 2);
      oval(g, 7, 4 + y, 1);
      done(g, C.ink, 0);
    },
    "LICE",
  ),
  دکان: T(
    "big",
    "یه دکان. «نسیه؟ فردا بیا.»",
    (g) => {
      box(g, -32, -46, 64, 46, 2);
      done(g, "#d9a566");
      box(g, -26, -28, 52, 16, 1);
      done(g, "#5b3a2a", 2);
      for (const [x, c] of [
        [-17, C.red],
        [-4, C.gold],
        [9, C.green],
        [20, C.red],
      ] as [number, string][])
        (oval(g, x, -15, 5), done(g, c, 1.6));
      for (let i = 0; i < 6; i++) {
        box(g, -36 + i * 12, -54, 12, 14, [0, 0, 6, 6]);
        done(g, i % 2 ? "#fff" : C.red, 2);
      }
    },
    "CAR",
  ),
  دنبک: T("noise", "دنبک! دام دام تک، دام تک.", (g) => {
    curve(g, "M-17 -18H17C17 -4 7 -2 6 4C6 10 10 14 11 20H-11C-10 14 -6 10 -6 4C-7 -2 -17 -4 -17 -18Z", 0, 0, C.wood);
    oval(g, 0, -18, 17, 5);
    done(g, C.cream);
    for (const x of [-7, 0, 7]) (oval(g, x, -8, 1.8), done(g, C.gold, 1));
  }),
  /* ---------- at the table: ن م ک د ا ن ---------- */
  نان: T("food", "نون! خود خودش!", (g) => bread(g)),
  نمک: T("look", "نمک. الان بانمک‌تر شد.", (g) => pile(g, "#fff", "#c6ccdf")),
  نمکدان: T("look", "نمک خورد و نمکدون رو نشکست. آفرین.", salt),
  /* not for his head, so no "wear": the thought about what is missing would send people the wrong way */
  دامن: T(
    "look",
    "دامن چین‌دار. می‌چرخه هم!",
    (g) => {
      poly(g, [-9, -14, 9, -14, 22, 14, -22, 14]);
      done(g, C.pink);
      for (const x of [-10, -3, 4, 11]) line(g, [x * 0.5, -12, x * 1.2, 12], "#c95a8a", 1.8);
      box(g, -10, -18, 20, 6, 2);
      done(g, C.redD, 2);
    },
    "APRON",
  ),
  دام: like("TRAP", "یه دام. خودش گذاشت، خودش رفت توش."),
  کمد: T("big", "یه کمد. جا واسه یه نفر داره.", (g) => {
    box(g, -26, -86, 52, 82, 3);
    done(g, C.wood, 3);
    line(g, [0, -84, 0, -6], C.ink, 2.4);
    for (const x of [-4, 4]) (oval(g, x, -44, 2.4), done(g, C.gold, 1.4));
    for (const x of [-20, 16]) (box(g, x, -5, 6, 5, 1), done(g, C.woodD, 2));
  }),
  کمان: T("look", "کمان. آرش هم همین‌جوری شروع کرد.", (g) => {
    line(g, [-8, -24, -8, 24], "#fff", 1.6);
    curve(g, "M-8 -24C14 -14 14 14 -8 24", 0, 0, null, 6.4);
    curve(g, "M-8 -24C14 -14 14 14 -8 24", 0, 0, null, 3, C.woodL);
    rod(g, [-14, 0, 20, 0], C.cream, 1.8);
    poly(g, [18, -5, 27, 0, 18, 5]);
    done(g, C.ironL, 1.8);
  }),
  کمند: T("look", "کمند. اسب کو؟", (g) => {
    oval(g, 2, -6, 18, 8, -0.2);
    g.strokeStyle = C.ink;
    g.lineWidth = 6;
    g.stroke();
    g.strokeStyle = C.woodL;
    g.lineWidth = 3;
    g.stroke();
    rod(g, [-12, 0, -16, 12, -8, 20], C.woodL, 3);
  }),
  مانکن: T("big", "یه مانکن. از خودش خوش‌تیپ‌تره.", (g) => {
    rod(g, [0, 0, 0, -22], C.iron, 3.4);
    line(g, [-11, 0, 11, 0], C.ink, 5);
    box(g, -7, -46, 14, 26, 6);
    done(g, "#ff9d3c");
    for (const y of [-41, -33, -25]) line(g, [-5, y, 5, y], C.cream, 3.4);
    oval(g, 0, -57, 11, 12);
    done(g, "#e6cfae");
  }),
  نمد: T("look", "یه تیکه نمد. ازش کلاه درمیاد.", (g) => {
    poly(g, [-24, 10, -18, -10, 20, -12, 25, 8]);
    done(g, "#b8a68c");
    for (const [x, y] of [
      [-10, -2],
      [2, 2],
      [13, -3],
    ])
      flower(g, x, y, 2.6, C.redD, 4);
  }),
  /* ---------- spring cleaning: پ ر د ه س ---------- */
  پرده: like("CURTAIN", "پرده. پشتش هم باز پرده‌ست."),
  پدر: who("baba", "پدر خونه. فقط اومده بود چایی بخوره."),
  پسر: who("lad", "یه پسر. کفش‌هاش همیشه لنگه‌به‌لنگه‌ست."),
  سپر: T("look", "سپر. جلوی مامان فایده نداره.", (g) => {
    oval(g, 0, 0, 21);
    done(g, C.gold);
    oval(g, 0, 0, 14);
    done(g, C.redD, 2);
    oval(g, 0, 0, 5);
    done(g, C.gold, 2);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      oval(g, Math.cos(a) * 17.5, Math.sin(a) * 17.5, 1.5);
      done(g, C.ink, 0);
    }
  }),
  /* ---------- the cat and the goldfish: گ ر ب ه ---------- */
  گربه: like("CAT", "یه گربه. فقط اومده نگاه کنه. خودش که این رو می‌گه."),
  گره: T("look", "گره کور. با دندون هم باز نمی‌شه.", (g) => {
    curve(g, "M-26 6C-16 -2 -10 12 0 2C10 -8 -6 -14 -4 -4C-2 8 14 8 26 -4", 0, 0, null, 9);
    curve(g, "M-26 6C-16 -2 -10 12 0 2C10 -8 -6 -14 -4 -4C-2 8 14 8 26 -4", 0, 0, null, 4.6, C.red);
  }),
  برگ: T("look", "یه برگ. از بهار فقط همین رسیده.", (g) => {
    g.rotate(-0.5);
    curve(g, "M-20 4C-12 -16 12 -16 22 0C12 14 -10 16 -20 4Z", 0, 0, C.green);
    line(g, [-26, 7, -14, 2, 16, 0], C.greenD, 2.4);
    for (const x of [-6, 4]) line(g, [x + 5, -8, x, 1, x + 5, 8], C.greenD, 1.8);
  }),
  بره: like("LAMB", "یه بره. بع‌بع هم بلده، بیشتر نه."),
  رب: T("food", "رب. نصف یخچال همینه.", (g) => {
    box(g, -13, -14, 26, 32, 3);
    done(g, C.redD);
    box(g, -13, -7, 26, 17, 0);
    done(g, C.cream, 1.6);
    oval(g, 0, 2, 7, 6);
    done(g, C.red, 1.6);
    poly(g, [-4, -4, 0, -1, 4, -4, 2, -7, -2, -7]);
    done(g, C.green, 1);
    oval(g, 0, -14, 13, 4);
    done(g, "#b3261e", 2);
  }),
  /* ---------- what is missing on the table: س ر ک ه م ---------- */
  سرکه: T("food", "سرکه. بوش زودتر از خودش رسید.", (g) => {
    curve(g, "M-10 20C-13 4 -10 -4 -4 -8V-18H4V-8C10 -4 13 4 10 20Z", 0, 0, "#e6c9a0");
    curve(g, "M-10.5 19C-12 8 -11 2 -9 -1H9C11 2 12 8 10.5 19Z", 0, 0, "#a8432f", 0);
    box(g, -5, -24, 10, 7, 2);
    done(g, C.woodL, 2);
    box(g, -8, 5, 16, 9, 1);
    done(g, C.cream, 1.4);
  }),
  سکه: like("COIN", "یه سکه. شیر یا خط؟ خط. باز هم خط."),
  سرمه: T("look", "سرمه. چشمش سه برابر شد.", (g) => {
    curve(g, "M-9 18C-15 6 -10 -6 -5 -9H5C10 -6 15 6 9 18Z", 0, 0, "#3a6ea8");
    for (const y of [1, 9]) line(g, [-10.5, y, 10.5, y], C.gold, 2.2);
    box(g, -5, -14, 10, 6, 2);
    done(g, C.gold, 2);
    rod(g, [4, -12, 18, -24], C.gold, 2.6);
    oval(g, 0, 5, 2.6);
    done(g, C.cream, 1);
  }),
  کره: T("food", "کره. روی نون داغ… آخ، نون.", (g) => {
    oval(g, 0, 11, 25, 7);
    done(g, "#dff1fa");
    poly(g, [-16, 9, -16, -5, -8, -12, 18, -12, 18, 2, 10, 9]);
    done(g, "#ffe27a");
    line(g, [-16, -5, 10, -5, 10, 9], C.ink, 2);
    line(g, [10, -5, 18, -12], C.ink, 2);
  }),
  مس: T("look", "یه کاسه‌ی مسی. برق بندازی، طلاست.", (g) => {
    curve(g, "M-22 -8H22C22 8 12 16 0 16C-12 16 -22 8 -22 -8Z", 0, 0, "#c8693a");
    oval(g, 0, -8, 22, 5.5);
    done(g, "#e59a68");
    curve(g, "M-15 2C-13 8 -9 11 -4 12", 0, 0, null, 2.4, "#f0b890");
    for (const q of [-1, 1]) curve(g, `M${q * 22} -5C${q * 30} -6 ${q * 30} 4 ${q * 20} 4`, 0, 0, null, 2.6);
  }),
  سرم: T("look", "یه سرم. چکه… چکه… چکه…", (g, t) => {
    rod(g, [14, 21, 14, -22], C.iron, 2.6);
    line(g, [14, -22, -4, -22], C.iron, 3);
    line(g, [6, 21, 22, 21], C.ink, 3);
    box(g, -12, -18, 16, 20, 4);
    done(g, "#dff1fa");
    box(g, -12, -8, 16, 10, 3);
    done(g, "#8fd0f5", 0);
    curve(g, "M-4 2C-4 14 -18 8 -18 20", 0, 0, null, 2);
    oval(g, -4, 4 + ((t * 9) % 7), 1.5, 2);
    done(g, C.water, 0);
  }),
  کرم: T("beast", "یه کرم. از سیب راضیه.", (g, t) => {
    const s = Math.sin(t * 6) * 3;
    curve(g, `M-26 -4C-18 ${-16 - s} -12 ${-16 - s} -6 -5C0 ${3 + s} 8 -2 12 -14`, 0, 0, null, 13);
    curve(g, `M-26 -4C-18 ${-16 - s} -12 ${-16 - s} -6 -5C0 ${3 + s} 8 -2 12 -14`, 0, 0, null, 8.5, "#a7cf6a");
    oval(g, 14, -18, 8.5);
    done(g, "#a7cf6a");
    for (const x of [11, 17]) (oval(g, x + 1, -20, 1.6), done(g, C.ink, 0));
    curve(g, "M11 -15C13 -13 16 -13 18 -15", 0, 0, null, 1.6);
  }),
  /* ---------- the moment of the new year: ت ل ف ن ---------- */
  تلفن: T("noise", "تلفن. یکی اون‌ور خط می‌گه: «الو؟ الو؟»", (g) => {
    box(g, -10, -20, 20, 40, 4);
    done(g, "#3b3553");
    box(g, -7, -15, 14, 25, 1);
    done(g, "#8fd0f5", 1.4);
    oval(g, 0, 15, 2.4);
    done(g, C.cream, 0);
    for (const q of [1, 2])
      curve(g, `M${9 + q * 5} -12C${13 + q * 6} -6 ${13 + q * 6} 2 ${9 + q * 5} 8`, 0, 0, null, 2.2);
  }),
  نفت: T("look", "یه پیت نفت. مال وقتیه که برق می‌ره.", (g) => {
    box(g, -14, -12, 28, 31, 3);
    done(g, C.blue);
    line(g, [-10, -7, 10, 14], "#3d78b8", 2.4);
    line(g, [10, -7, -10, 14], "#3d78b8", 2.4);
    curve(g, "M-8 -12C-8 -22 6 -22 6 -12", 0, 0, null, 3);
    box(g, 7, -18, 6, 7, 1);
    done(g, C.gold, 1.8);
  }),
  تن: like("TUNA", "یه تن ماهی. دربازکن کجاست؟"),
  نت: T("look", "یه نت. لا؟ سی؟ یه چیزی همون دوروبر.", (g) => {
    line(g, [-7, 12, -7, -16, 14, -20, 14, 8], C.ink, 3.4);
    line(g, [-7, -11, 14, -15], C.ink, 4);
    for (const [x, y] of [
      [-12, 13],
      [9, 9],
    ]) {
      oval(g, x, y, 7, 5, -0.4);
      done(g, C.ink, 0);
    }
  }),
  تل: T("look", "یه تل سر. با پاپیون. به باباش نمیاد.", (g) => {
    curve(g, "M-17 16C-24 -22 24 -22 17 16", 0, 0, null, 8);
    curve(g, "M-17 16C-24 -22 24 -22 17 16", 0, 0, null, 4, C.pink);
    for (const q of [-1, 1]) {
      poly(g, [6, -13, 6 + q * 12, -20, 6 + q * 12, -6]);
      done(g, C.redD, 1.8);
    }
    oval(g, 6, -13, 3);
    done(g, C.gold, 1.6);
  }),
  لنت: T("look", "لنت ترمز. جیغ می‌زد، عوضش کردن.", (g) => {
    for (const q of [-1, 1]) {
      curve(
        g,
        `M${q * 5} -18C${q * 22} -14 ${q * 22} 14 ${q * 5} 18L${q * 3} 10C${q * 11} 7 ${q * 11} -7 ${q * 3} -10Z`,
        0,
        0,
        C.iron,
      );
      curve(g, `M${q * 11} -10C${q * 15} -5 ${q * 15} 5 ${q * 11} 10`, 0, 0, null, 2.4, C.ironL);
    }
  }),
  فن: T("act", "یه فن زد. زیر یه خم خودش رو گرفت.", () => {}, "ACTION"),
  /* ---------- nobody at home: خ ا ن ه م ---------- */
  خانه: T("big", "یه خانه. اجاره‌ش رو نپرس.", (g) => {
    box(g, -24, -32, 48, 32, 1);
    done(g, "#e9c79a");
    poly(g, [-31, -30, 0, -54, 31, -30]);
    done(g, C.redD);
    box(g, -7, -20, 14, 20, 1);
    done(g, C.wood, 2);
    for (const x of [-20, 11]) {
      box(g, x, -24, 9, 9, 1);
      done(g, "#8fd0f5", 1.8);
    }
  }),
  خانم: who("woman", "خانم طبقه‌ی بالا. همه‌چی رو دیده."),
  خان: who("khan", "خان اومد. البته این رو خودش می‌گه."),
  نامه: T("look", "یه نامه. تمبرش از خودش قدیمی‌تره.", (g) => {
    box(g, -21, -14, 42, 28, 2);
    done(g, C.cream);
    line(g, [-21, -13, 0, 4, 21, -13], C.ink, 2.2);
    box(g, 10, 3, 7, 7, 0);
    done(g, C.redD, 1.4);
  }),
  ماه: like("MOON", "ماه. امشب هم سر کارشه."),
  نخ: T("look", "یه قرقره نخ. سرش همیشه گم می‌شه.", (g) => {
    box(g, -12, -11, 24, 22, 1);
    done(g, C.blue);
    for (const y of [-6, -1, 4, 9]) line(g, [-12, y, 12, y - 2], "#3d78b8", 1.8);
    for (const y of [-16, 11]) {
      box(g, -16, y, 32, 6, 2);
      done(g, C.woodL, 2);
    }
    curve(g, "M12 6C24 8 18 18 27 18", 0, 0, null, 2, "#3d78b8");
  }),
  خامه: T("food", "خامه. سبیل سفید هم مجانی.", (g) => {
    curve(g, "M-18 -2H18C17 12 10 18 0 18C-10 18 -17 12 -18 -2Z", 0, 0, C.blue);
    curve(g, "M-18 -2C-20 -12 -8 -10 -6 -14C-4 -22 6 -22 6 -14C14 -14 20 -10 18 -2Z", 0, 0, "#fffdf6");
    curve(g, "M-8 -6C-2 -10 4 -8 8 -5", 0, 0, null, 1.8, "#d8cfc0");
  }),
  مه: T("act", "مه. یه قدمی‌ش رو هم نمی‌بینه.", (g) => {
    for (const [x, y, r] of [
      [-10, 2, 11],
      [2, -6, 12],
      [12, 4, 10],
    ]) {
      oval(g, x, y, r + 5, r * 0.8);
      done(g, "#dfe6f0", 1.6);
    }
    for (const y of [13, 18]) line(g, [-16, y, 14, y], "#aab6c8", 2.4);
  }),
  /* ---------- the road north: ش م ا ل ن ---------- */
  شمال: T("look", "شمال اون‌وره. همه هم همین رو می‌دونن.", (g) => {
    oval(g, 0, 0, 20);
    done(g, C.cream);
    poly(g, [-5, 0, 0, -16, 5, 0]);
    done(g, C.red, 1.8);
    poly(g, [-5, 0, 0, 16, 5, 0]);
    done(g, C.ironL, 1.8);
    for (const [x, y] of [
      [-15, 0],
      [15, 0],
    ])
      (oval(g, x, y, 1.6), done(g, C.ink, 0));
  }),
  شام: like("MEAL", "شام. با ته‌دیگ. کی اول برمی‌داره؟"),
  شال: T("look", "یه شال. هنوز بوی کمد می‌ده.", (g) => {
    poly(g, [-10, -18, 9, -18, 12, 14, -12, 14]);
    done(g, C.blue);
    for (const y of [-10, -1, 8]) line(g, [-10.5, y, 10.5, y], C.cream, 2.6);
    for (const x of [-10, -5, 0, 5, 10]) line(g, [x, 14, x, 20], "#3d78b8", 2.4);
  }),
  ماش: T("food", "ماش. یکی‌یکی می‌شمره. به صد نرسیده.", (g) => pile(g, "#6f8f45", "#3f5a2c")),
  /* ---------- no room on the grass: د ر خ ت ---------- */
  درخت: like("TREE", "یه درخت. قبل از همه اینجا بوده."),
  رخت: T("look", "رخت. هنوز خیسه.", (g) => {
    line(g, [-27, -14, 27, -14], C.ink, 2.2);
    poly(g, [-22, -14, -2, -14, 0, -6, -5, -5, -5, 12, -19, 12, -19, -5, -24, -6]);
    done(g, C.pink);
    poly(g, [5, -14, 21, -14, 22, 16, 15, 16, 13, -2, 11, 16, 4, 16]);
    done(g, C.blue);
  }),
  دختر: who("girl", "یه دختر. تو طناب‌بازی، نوبت‌ها رو اون می‌گه."),
  خر: T("beast", "یه خر. گوش می‌ده، ولی قبول نمی‌کنه.", (g, t) =>
    critter(
      g,
      { c: "#9a93a6", w: 20, h: 12, ear: "long", nose: "#e6e0ea", legs: 14, tail: "M0 0C-8 2 -8 10 -7 14" },
      t,
    ),
  ),
  رخ: T("look", "رخ. فقط صاف می‌ره، مثل دایی‌ش.", (g) => {
    poly(
      g,
      [
        -13, 20, -9, 10, -8, -6, -13, -10, -13, -20, -6, -20, -6, -15, -3, -15, -3, -20, 3, -20, 3, -15, 6, -15, 6, -20,
        13, -20, 13, -10, 8, -6, 9, 10, 13, 20,
      ],
    );
    done(g, C.cream);
    line(g, [-8, 10, 8, 10], C.ink, 2);
    line(g, [-8, -6, 8, -6], C.ink, 2);
  }),
  /* ---------- no fire for the kebab: ز غ ا ل ---------- */
  زغال: T("look", "زغال. دستش هم سیاه شد، دماغش هم.", (g) => {
    for (const [x, y, r] of [
      [-11, 9, 0.2],
      [10, 10, -0.3],
      [0, -3, 0.6],
    ]) {
      g.save();
      g.translate(x, y);
      g.rotate(r);
      poly(g, [-11, 4, -8, -7, 5, -9, 12, -1, 7, 8, -5, 9]);
      done(g, "#3b3553");
      line(g, [-5, -3, 3, -5], "#6d6a92", 2);
      g.restore();
    }
  }),
  زاغ: like("CROW", "یه زاغ. پنیر دوست داره. قصه‌ش معروفه."),
  غاز: T("beast", "یه غاز. اعصاب نداره.", (g, t) => goose(g, t)),
  غزال: T("beast", "یه غزال. رفت. عکس هم نشد بگیره.", (g, t) => {
    critter(g, { c: "#d9a05c", w: 15, h: 9, ear: "round", nose: "#fff6df", legs: 17 }, t);
    for (const x of [9, 15]) curve(g, `M${x} -38C${x - 4} -46 ${x + 3} -50 ${x - 2} -57`, 0, 0, null, 2.8);
  }),
  غزل: T("look", "یه غزل. آخرش باز هم یار نیومد.", (g) => {
    box(g, -17, -19, 34, 38, 2);
    done(g, C.cream);
    for (let i = 0; i < 4; i++) {
      line(g, [-12, -11 + i * 7, -2, -11 + i * 7], C.ink, 1.8);
      line(g, [3, -11 + i * 7, 12, -11 + i * 7], C.ink, 1.8);
    }
    flower(g, 0, 15, 2.6, C.redD, 5);
  }),
  /* ---------- after you: پ ل ن گ ---------- */
  پلنگ: T(
    "beast",
    "یه پلنگ! خال‌هاش رو بشمر، ولی از دور.",
    (g, t) => {
      critter(
        g,
        { c: "#f0b04a", w: 25, h: 13, ear: "round", nose: "#fff6df", legs: 13, tail: "M0 0C-12 -4 -8 -16 -17 -19" },
        t,
      );
      for (const [x, y] of [
        [-17, -24],
        [-10, -30],
        [-7, -20],
        [1, -26],
        [4, -18],
        [9, -32],
        [-1, -33],
        [-14, -17],
      ])
        (oval(g, x, y, 2.6, 2), done(g, "#7a4a2e", 0));
    },
    "PUMA",
  ),
  پل: like("BRIDGE", "یه پل. این‌ورش خشکیه، اون‌ورش هم."),
  لنگ: T("look", "لنگ حموم. قرمز، راه‌راه، اصل.", (g) => {
    curve(g, "M-22 -12C-8 -18 8 -6 22 -12L24 12C8 18 -8 6 -23 13Z", 0, 0, C.redD);
    for (const y of [-6, 1, 8]) curve(g, `M-22 ${y}C-8 ${y - 6} 8 ${y + 6} 23 ${y}`, 0, 0, null, 2, C.cream);
  }),
  گل: like("FLOWER", "یه گل. تقدیم به… هنوز نمی‌دونه کی."),
  لگن: T("look", "لگن. یه ذره ترک خورده. یه ذره.", (g) => {
    curve(g, "M-26 -8H26L17 14H-17Z", 0, 0, C.red);
    oval(g, 0, -8, 26, 6);
    done(g, "#b3261e");
    line(g, [8, -1, 5, 5, 9, 10], C.ink, 1.8);
  }),
  /* ---------- the lie of the thirteenth: د ر و غ ---------- */
  دروغ: T("look", "یه دروغ. دماغش یه سانت بلند شد.", (g) => {
    oval(g, -5, 0, 15);
    done(g, "#fff");
    oval(g, -7, -5, 2);
    done(g, C.ink, 0);
    oval(g, 2, -5, 2);
    done(g, C.ink, 0);
    rod(g, [6, 1, 27, -2], C.woodL, 5);
    curve(g, "M-10 7C-6 10 0 10 4 7", 0, 0, null, 2);
  }),
  دوغ: T("food", "دوغ. با نعنا. بعدش خواب.", (g) => {
    curve(g, "M-11 20L-14 -12H14L11 20Z", 0, 0, "#dff1fa");
    curve(g, "M-10.5 18L-13 -6H13L10.5 18Z", 0, 0, "#fff", 0);
    for (const [x, y] of [
      [-5, -2],
      [4, 1],
      [-1, 6],
      [6, -4],
    ])
      (oval(g, x, y, 1.8, 1.1, x), done(g, C.green, 0));
    line(g, [5, -6, 11, -24], C.red, 3.4);
  }),
  رود: T("big", "یه رود. عجله داره.", (g, t) => {
    curve(g, "M-44 0C-30 -14 -14 -4 0 -12C14 -18 30 -8 44 -14V0Z", 0, 0, C.water);
    for (const x of [-26, -2, 22])
      line(g, [x + Math.sin(t * 4) * 3, -5, x + 9 + Math.sin(t * 4) * 3, -6], "#dff1fa", 2.2);
  }),
  ورد: T("noise", "یه ورد خوند. یه قورباغه گفت: «بله؟»", (g, t) => {
    rod(g, [-18, 18, 8, -8], C.woodD, 4);
    star(g, 13, -13, 10 + Math.sin(t * 6), C.gold);
    for (const [x, y] of [
      [-10, -14],
      [20, 8],
      [-2, -22],
    ])
      star(g, x, y, 4, C.pink);
  }),
};
/* how big ones fit on the card: how tall and how wide they are. They stand on their feet */
for (const [w, [tall, wide]] of Object.entries({
  سد: [74, 70],
  در: [86, 50],
  کلبه: [66, 68],
  تپه: [46, 98],
  تاکسی: [45, 72],
  سنگر: [42, 96],
  بانک: [60, 80],
  دکان: [56, 76],
  کمد: [88, 54],
  مانکن: [70, 26],
  کرگس: [50, 50],
  کبک: [32, 44],
  خانه: [56, 64],
  درخت: [66, 54],
  خر: [58, 60],
  غزال: [60, 40],
  غاز: [56, 62],
  پلنگ: [46, 88],
  رود: [18, 96],
})) {
  const s = Math.min(0.86, 40 / tall, 48 / wide);
  THINGS[w].small = { s, y: (tall * s) / 2 - 1 };
}
/* and these are held in the middle */
for (const w of ["نان", "سنگک"]) THINGS[w].small = { s: 0.72, y: 0 };
THINGS.گرز.small = { s: 0.72, y: 1 };
THINGS.کک.small = { s: 1.3, y: -8 };
for (const w of ["گره", "مس", "دروغ"]) THINGS[w].small = { s: 0.78, y: 0 };
THINGS.اسکی.small = { s: 0.78, y: 0 };
THINGS.بادکنک.small = { s: 0.78, y: 0 };
THINGS.کمان.small = { s: 0.78, y: 0 };
THINGS.ایست.small = { s: 0.78, y: -1 };
THINGS.سرمه.small = { s: 0.8, y: 2 };
THINGS.ورد.small = { s: 0.78, y: 1 };
THINGS.کرم.small = { s: 0.76, y: 8 };
THINGS.فن.small = { s: 0.56, y: 17 };
speak(THINGS);
/* what only a scene brings in: nobody can spell these */
Object.assign(ALL, {
  arrow: T("look", "تیر.", (g) => {
    rod(g, [-22, 0, 20, 0], C.cream, 2);
    poly(g, [18, -5, 28, 0, 18, 5]);
    done(g, C.ironL, 1.8);
    for (const y of [-1, 1]) line(g, [-22, 0, -28, y * 6], C.red, 2.4);
  }),
  "old hat": T("look", "کلاه بابابزرگ.", (g) => {
    /* as he wears it */
    box(g, -10, -8, 20, 12, [5, 5, 0, 0]);
    done(g, "#7a6a5a", 2);
    line(g, [-10, 1, 10, 1], C.redD, 2);
    box(g, -17, 2.5, 34, 4.5, 2);
    done(g, "#7a6a5a", 2);
  }),
});
