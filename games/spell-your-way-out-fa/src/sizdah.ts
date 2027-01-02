// The thirteenth day of the year, scenes 16 to 20. Everybody goes out into the green, and nobody is allowed to stay at home.
import { box, C, curve, done, line, oval, poly, rod } from "../../spell-your-way-out/src/art.ts";
import type { Body, G } from "../../spell-your-way-out/src/art.ts";
import { off, other } from "../../spell-your-way-out/src/moves.ts";
import type { Scene } from "../../spell-your-way-out/src/moves.ts";
import * as P from "../../spell-your-way-out/src/places.ts";
import {
  add,
  arc,
  both,
  bounce,
  drop,
  even,
  gone,
  guest,
  leave,
  let_go,
  mood,
  take,
  to,
  wait,
  walk,
} from "../../spell-your-way-out/src/stage.ts";
import type { Script, Stage } from "../../spell-your-way-out/src/stage.ts";
import { bread, goose } from "./things.ts";
const green = (g: G, t: number, a = "#58b4ee", b = "#ffe9c4") => {
  P.sky(g, a, b);
  P.clouds(g, t, 96, "rgba(255,255,255,.8)", 6);
  curve(g, "M-10 250C30 180 110 176 170 214C220 168 320 172 372 250Z", 0, 0, "#8cc474");
  P.ground(g, "#6fb85c", "#8fd06a");
};
function* talk(S: Stage, who: Body, text: string, sec: number): Script {
  S.cue("talk", who.x, who.y - 70);
  S.say(text);
  yield* wait(sec);
}
/** A cloth on the grass with a teapot. */
const cloth = (g: G, x: number, y: number, w: number, c: string) => {
  poly(g, [x - w / 2, y, x + w / 2, y, x + w / 2 + 9, y + 17, x - w / 2 - 9, y + 17]);
  done(g, c);
  line(g, [x - w / 2 + 3, y + 4, x + w / 2 - 3, y + 4], C.cream, 1.8);
  line(g, [x - w / 2 - 3, y + 13, x + w / 2 + 3, y + 13], C.cream, 1.8);
};

/* ---------- 16 the road ---------- */
const DRIVERS: [string, string, number, string][] = [
  ["a", "after", 148, "#5aa0e8"],
  ["b", "woman", 226, "#f7f2e6"],
  ["c", "khan", 304, "#6fb85c"],
];
const car = (g: G, x: number, y: number, c: string, t: number, drives = false) => {
  g.save();
  g.translate(x, y + (drives ? Math.sin(t * 40) * 0.8 : 0));
  curve(g, "M-32 -8C-33 -18 -26 -20 -19 -20L-11 -35H13L22 -20C31 -19 33 -16 32 -8Z", 0, 0, c);
  poly(g, [-14, -20, -8, -31, 0, -31, 0, -20]);
  done(g, "#bfe6fb", 1.8);
  poly(g, [4, -20, 4, -31, 11, -31, 17, -20]);
  done(g, "#bfe6fb", 1.8);
  /* what everybody has on the roof on this day */
  box(g, -12, -42, 24, 7, 3);
  done(g, "#a8323c", 2);
  for (const q of [-18, 18]) {
    oval(g, q, -7, 7.5);
    done(g, C.ink, 0);
    oval(g, q, -7, 3);
    done(g, C.ironL, 0);
  }
  oval(g, 30, -14, 2.6);
  done(g, C.gold, 1.4);
  g.restore();
};
const road: Scene = {
  id: "fa-road",
  name: "سیزده‌به‌در",
  letters: "شمالن",
  intro: "سیزده‌به‌در! نصف شهر تو یه جاده‌ست. سه ساعت گذشته، سه متر رفتن.",
  won: "جاده باز شد!",
  start: (S) => {
    S.hero.x = 74;
    S.v.me = 42;
    for (const [k, look, x] of DRIVERS) S.others[k] = other(look, x, { face: 1, pose: "folded", mood: "angry" });
  },
  rest: (S) => {
    for (const [k, , x] of DRIVERS) {
      Object.assign(S.others[k], { x, y: 250, face: 1 });
      mood(S.others[k], "angry", "folded");
    }
    Object.assign(S.v, { side: 0, meal: 0, shawl: 0, go: 0, me: 42 });
  },
  back: (g, S, t) => {
    green(g, t);
    /* the sea is behind the mountains. Somewhere */
    poly(g, [180, 196, 236, 96, 262, 130, 290, 84, 372, 200]);
    done(g, "#7f92b8");
    poly(g, [226, 114, 236, 96, 247, 111, 237, 117]);
    done(g, "#fff", 0);
    poly(g, [278, 105, 290, 84, 302, 103, 290, 110]);
    done(g, "#fff", 0);
    box(g, -10, 226, 380, 140, 0);
    done(g, "#8d8a92");
    const side = S.v.side ?? 0;
    DRIVERS.forEach(([, , x, c]) => car(g, x + 8, 250 - side * 34, c, t));
    for (let i = 0; i < 5; i++) {
      box(g, i * 84 - 10, 272, 44, 5, 1);
      done(g, "#fff", 0);
    }
  },
  front: (g, S, t) => {
    if (S.v.meal) {
      cloth(g, 232, 246, 120 * S.v.meal, C.redD);
      if (S.v.meal === 1)
        for (const [x, c] of [
          [196, C.gold],
          [232, "#fff"],
          [268, C.green],
        ] as [number, string][]) {
          oval(g, x, 253, 12, 4.4);
          done(g, "#fff", 2);
          oval(g, x, 250, 8, 4);
          done(g, c, 1.6);
        }
    }
    car(g, S.v.me, 270, C.red, t, !!S.v.go);
    if (S.v.shawl) {
      curve(g, "M-14 -6C-4 -12 6 2 16 -6L18 8C6 14 -4 2 -13 9Z", 50, 242, C.blue);
      line(g, [40, 244, 62, 245], C.cream, 2);
    }
  },
  words: {
    *شام(S) {
      const h = S.hero,
        all = DRIVERS.map(([k]) => S.others[k]);
      yield* take(S, "شام", 0.6);
      h.hold = undefined;
      mood(h, "happy", "reach");
      yield* to(S.v, { meal: 1 }, 0.5);
      S.cue("pop", 232, 250);
      S.say("شام! سفره رو همون کنار جاده پهن کرد. با ته‌دیگ.");
      yield* wait(1);
      for (const b of all) mood(b, "love", "up");
      S.cue("horn");
      yield* wait(0.7);
      S.say("یکی زد کنار. بعد یکی دیگه. بعد همه.");
      yield* to(S.v, { side: 1 }, 1);
      yield* both(...all.map((b, i) => walk(b, 184 + i * 48, 80)));
      for (const b of all) mood(b, "happy", "sit");
      S.cue("bite", 232, 230);
      yield* wait(0.8);
      yield* walk(h, 48, 120);
      h.hide = true;
      S.v.go = 1;
      S.cue("beep", 42, 240);
      S.say("و جاده خالی شد.");
      yield* wait(0.5);
      yield* to(S.v, { me: 440 }, 1.9, drop);
      S.out = true;
    },
    *شمال(S) {
      yield* take(S, "شمال", 0.5);
      S.say("شمال اون‌وره. همه بلدن. مشکل همینه.");
      yield* wait(1.2);
      for (const [k] of DRIVERS) mood(S.others[k], "angry", "reach");
      S.cue("horn");
      yield* wait(1.2);
    },
    *شال(S) {
      const p = add(S, "شال", 330, 150);
      S.cue("whoosh", 200, 170);
      yield* arc(p, 50, 236, 40, 1.2, -5);
      gone(S, p, false);
      S.v.shawl = 1;
      mood(S.hero, "wow", "up");
      S.say("یه شال از ماشین جلویی چسبید به شیشه‌ش. هیچی نمی‌بینه. فرقی هم نداره.");
      yield* wait(2.6);
    },
    *ماش(S) {
      yield* take(S, "ماش", 0.5);
      mood(S.hero, "dizzy", "carry");
      for (let i = 0; i < 4; i++) {
        S.cue("tick", S.hero.x + 20, 200);
        yield* wait(0.22);
      }
      S.say("یه کیلو ماش رو دونه‌دونه شمرد. ترافیک یه دونه جلو رفت.");
      yield* wait(2.3);
    },
    *شن(S) {
      const p = add(S, "شن", 112, -20, { s: 1.7 });
      yield* to(p, { y: 238 }, 0.5, drop);
      S.cue("dig", 112, 240);
      mood(S.others.a, "wow", "up");
      S.say("کامیون شن هم تو ترافیکه. یه ذره‌ش ریخت. یه ذره!");
      yield* wait(2.3);
      gone(S, p);
    },
  },
  stuck: () => ["با این سرعت، ناهارشون می‌افته به شب. بوی ته‌دیگ که بلند شه، می‌زنن کنار.", "شام"],
  ways: [["شام"]],
};

/* ---------- 17 no room on the grass ---------- */
const FULL: [string, string, number, string][] = [
  ["mum", "aunt", 128, C.redD],
  ["you", "you", 206, "#3d78b8"],
  ["sis", "woman", 286, "#b8643c"],
];
const TREE = 52;
const grass: Scene = {
  id: "fa-grass",
  name: "یه وجب جا",
  letters: "درخت",
  intro: "چمن؟ پیدا نیست. فقط زیرانداز. یه وجب جا هم نمونده.",
  won: "بهترین جا!",
  start: (S) => {
    S.hero.x = 52;
    for (const [k, look, x] of FULL) S.others[k] = other(look, x, { pose: "sit", mood: "happy" });
  },
  rest: (S) => {
    for (const [k, , x] of FULL) {
      Object.assign(S.others[k], { x, face: -1, hold: undefined });
      mood(S.others[k], "happy", "sit");
    }
    S.v.tree = S.v.wash = 0;
  },
  back: (g, S, t) => {
    green(g, t);
    /* the others, as far as one can see */
    for (let i = 0; i < 9; i++) {
      const x = 12 + i * 42,
        y = 222 + (i % 3) * 7;
      oval(g, x, y, 15, 4.5);
      done(g, [C.redD, "#3d78b8", C.gold][i % 3], 1.8);
      for (const q of [-6, 6]) {
        oval(g, x + q, y - 8, 4);
        done(g, "#fff", 1.6);
      }
    }
    const k = S.v.tree ?? 0;
    if (k) {
      g.save();
      g.translate(TREE, 250);
      g.scale(k, k);
      curve(g, "M-12 0C-6 -30 -8 -80 -6 -112H8C8 -80 8 -30 15 0Z", 0, 0, C.wood);
      for (const [x, y, r] of [
        [-28, -148, 30],
        [30, -152, 32],
        [0, -176, 34],
      ]) {
        oval(g, x, y, r, r * 0.84);
        done(g, C.greenD);
      }
      rod(g, [2, -98, 56, -104], C.wood, 8);
      oval(g, 62, -110, 12, 9);
      done(g, C.green, 2);
      g.restore();
    }
    if (S.v.wash) {
      line(g, [-10, 158, 370, 150], C.ink, 2.2);
      for (let i = 0; i < 5; i++) {
        const x = 30 + i * 72,
          s = Math.sin(t * 4 + i) * 3;
        poly(g, [x - 14, 156, x + 14, 155, x + 13 + s, 190, x - 13 + s, 190]);
        done(g, [C.pink, C.blue, C.cream, C.gold, C.green][i], 2.2);
      }
    }
  },
  front: (g) => {
    for (const [, , x, c] of FULL) {
      cloth(g, x - 6, 252, 54, c);
      curve(g, "M-7 0C-10 -8 -5 -12 0 -12C5 -12 10 -8 7 0Z", x - 22, 262, C.ironL, 2);
      line(g, [x - 15, 255, x - 10, 250], C.ink, 2.4);
    }
  },
  words: {
    *درخت(S) {
      const h = S.hero;
      S.cue("grow", TREE, 200);
      h.face = 1;
      yield* to(S.v, { tree: 1 }, 1, bounce);
      S.shake = 5;
      S.say("یه درخت! روی زمین جا نیست، ولی اون بالا…");
      yield* wait(1.3);
      h.pose = "climb";
      yield* to(h, { y: 166 }, 0.8, even);
      yield* arc(h, 90, 149, 10, 0.4);
      mood(h, "happy", "sit");
      S.cue("land", 90, 146);
      S.say("نسیم داره، منظره داره، همسایه نداره.");
      yield* wait(1.3);
      for (const [k] of FULL) mood(S.others[k], "wow", "up");
      mood(h, "love", "sit");
      S.say("پایین همه نگاه کردن: «چرا به فکر ما نرسید؟»");
      yield* wait(2);
      S.out = true;
    },
    *در(S) {
      const h = S.hero,
        p = add(S, "در", 92, -40, { back: true, s: 0.9 });
      yield* to(p, { y: 250 }, 0.5, drop);
      S.shake = 6;
      S.cue("thud", 92, 250);
      mood(h, "sly", "reach");
      S.say("یه در گذاشت وسط چمن و مؤدبانه در زد.");
      for (let i = 0; i < 3; i++) {
        S.cue("knock", 88, 200);
        yield* wait(0.3);
      }
      yield* wait(0.5);
      yield* talk(S, S.others.mum, "از پشتش: «جا نداریم!»", 1.7);
      gone(S, p);
    },
    *رخت(S) {
      S.v.wash = 1;
      S.cue("whoosh", 180, 160);
      mood(S.hero, "wow", "up");
      for (const [k] of FULL) mood(S.others[k], "angry", "sit");
      S.say("رخت پهن کرد. یکی داد زد: «آقا، آفتاب ما رو گرفتی!»");
      yield* wait(2.5);
    },
    *دختر(S) {
      yield* guest(S, "girl", 96, -40);
      const b = S.others.guest;
      b.face = -1;
      mood(b, "happy", "reach");
      yield* talk(S, b, "دختر کوچولو: «اینجا جای خاله‌مه. اینجا جای کفش خاله‌مه.»", 2.5);
      yield* leave(S);
    },
    *خر(S) {
      const p = add(S, "خر", 400, 250, { flip: true });
      yield* to(p, { x: 96 }, 1.6, even);
      S.cue("beast", 96, 220);
      S.say("خر اومد، یه وجب جای خالی پیدا کرد و روش خوابید.");
      yield* to(p, { rot: -0.12 }, 0.3);
      S.cue("snore", 96, 220);
      mood(S.hero, "sad", "shrug");
      yield* wait(2.1);
      p.rot = 0;
      p.flip = false;
      yield* to(p, { x: 420 }, 1.3, even);
      gone(S, p, false);
    },
    *رخ(S) {
      yield* take(S, "رخ", 0.5);
      const d = S.others.you;
      mood(d, "sly", "sit");
      yield* talk(S, d, "بابابزرگ: «رخ! کیش و مات! حالا بازی بعدی. جا؟ جا نداریم.»", 2.4);
    },
  },
  stuck: () => ["پایین جا نیست. بالا چی؟ یه چیزی که شاخه داره.", "درخت"],
  ways: [["درخت"]],
};

/* ---------- 18 no fire ---------- */
const GRILL = 178;
const coal: Scene = {
  id: "fa-coal",
  name: "کباب",
  letters: "زغال",
  intro: "ظهر شد. گوشت هست، سیخ هست، منقل هست، دوازده تا گشنه هست.",
  won: "کباب حاضره!",
  start: (S) => {
    S.hero.x = 108;
    S.others.dad = other("baba", 252, { pose: "folded" });
    S.others.kid = other("lad", 298);
    S.others.aunt = other("woman", 334, { pose: "folded" });
  },
  rest: (S) => {
    for (const [k, x, p] of [
      ["dad", 252, "folded"],
      ["kid", 298, "stand"],
      ["aunt", 334, "folded"],
    ] as [string, number, "stand" | "folded"][]) {
      Object.assign(S.others[k], { x, face: -1, tint: undefined });
      mood(S.others[k], "fine", p);
    }
    S.v.less = S.v.goose = S.v.flap = 0;
  },
  back: (g, S, t) => {
    green(g, t);
    for (const [x, k] of [
      [24, 0.9],
      [352, 1],
    ]) {
      g.save();
      g.translate(x, 250);
      g.scale(k, k);
      rod(g, [0, 0, 0, -60], C.wood, 9);
      oval(g, 0, -92, 32, 38);
      done(g, C.greenD);
      g.restore();
    }
    /* the grill */
    for (const q of [-24, 24]) rod(g, [GRILL + q, 222, GRILL + q * 1.25, 249], C.iron, 4);
    poly(g, [GRILL - 36, 208, GRILL + 36, 208, GRILL + 31, 225, GRILL - 31, 225]);
    done(g, "#5b5a78");
    const fire = S.v.fire ?? 0;
    if (S.did.coal)
      for (let i = 0; i < 6; i++) {
        oval(g, GRILL - 26 + i * 10.5, 207, 6.5, 5);
        done(g, fire ? (Math.sin(t * 9 + i) > 0 ? "#ff7a2c" : C.red) : "#3b3553", 1.8);
      }
    if (fire)
      for (let i = 0; i < 5; i++) {
        const k = 12 + Math.sin(t * 12 + i * 2) * 4;
        curve(g, `M-5 0C-6 -6 -1 -8 0 -${k}C2 -8 6 -6 5 0Z`, GRILL - 22 + i * 11, 203, "#ffb13c", 1.6);
      }
    for (let i = (S.v.less ?? 0) ? 1 : 0; i < 3; i++) {
      const y = 197 - i * 2.5;
      rod(g, [GRILL - 44 + i * 4, y, GRILL + 40 + i * 4, y], C.ironL, 2.4);
      for (let j = 0; j < 4; j++) {
        box(g, GRILL - 28 + j * 15 + i * 4, y - 4.5, 11, 9, 3);
        done(g, fire ? "#9a5a34" : "#e58a86", 1.6);
      }
    }
    if (S.did.coal && !fire)
      for (let i = 0; i < 5; i++) {
        const k = (t * 0.35 + i / 5) % 1;
        oval(g, GRILL + Math.sin(k * 7 + i) * 9, 196 - k * 92, 7 + k * 11);
        done(g, `rgba(150,146,166,${0.55 * (1 - k)})`, 0);
      }
    if (S.v.goose) {
      g.save();
      g.translate(S.v.goose, 250);
      goose(g, t, S.v.flap ?? 0);
      g.restore();
    }
  },
  words: {
    *زغال(S) {
      const h = S.hero;
      yield* take(S, "زغال", 0.5);
      yield* walk(h, 130, 110);
      const p = let_go(S);
      yield* arc(p, GRILL, 206, 24, 0.4);
      gone(S, p, false);
      S.cue("dig", GRILL, 206);
      if (S.did.coal) {
        mood(h, "dizzy", "shrug");
        S.say("باز هم زغال. باز هم دود. دوازده نفر سرفه کردن.");
        yield* wait(2.2);
        return;
      }
      S.did.coal = true;
      mood(h, "fine", "reach");
      S.cue("lit", GRILL, 206);
      S.say("زغال ریخت و کبریت زد. دود، دود، و بعدش… دود.");
      yield* wait(1.8);
      mood(S.others.dad, "sly", "shrug");
      yield* talk(S, S.others.dad, "«بادبزن رو کی آورده؟» هیشکی.", 1.7);
    },
    *غاز(S) {
      const h = S.hero;
      S.v.goose = -40;
      S.cue("honk", 10, 210);
      yield* both(walk(h, 62, 110), to(S.v, { goose: 126 }, 1.1, even));
      h.face = 1;
      mood(h, "sly", "reach");
      S.cue("honk", 126, 210);
      if (!S.did.coal) {
        S.say("یه غاز بی‌اعصاب. منقل خالی رو دید، محکم بال زد.");
        yield* to(S.v, { flap: 1 }, 0.3);
        S.cue("whoosh", 140, 210);
        yield* wait(1.3);
        for (const k of ["dad", "kid", "aunt"]) Object.assign(S.others[k], { tint: "#b8b2c4", mood: "dizzy" });
        S.say("خاکستر پارسال رفت تو چشم همه.");
        yield* wait(1.7);
        S.v.flap = 0;
        yield* to(S.v, { goose: -50 }, 0.8, even);
        return;
      }
      S.say("غاز عصبانی شد و بال زد. و بال زد. و بال زد.");
      yield* to(S.v, { flap: 1 }, 0.3);
      for (let i = 0; i < 4; i++) {
        S.cue("whoosh", 150, 200);
        yield* wait(0.35);
      }
      S.v.fire = 1;
      S.cue("lit", GRILL, 200);
      S.shake = 5;
      S.say("گل انداخت! بهترین بادبزن دنیا، و غر هم می‌زنه.");
      for (const k of ["dad", "kid", "aunt"]) mood(S.others[k], "love", "up");
      mood(h, "happy", "up");
      yield* wait(2.1);
      S.v.flap = 0;
      S.cue("yay", 260, 190);
      yield* wait(0.8);
      S.out = true;
    },
    *زاغ(S) {
      const p = add(S, "زاغ", 400, 90, { flip: true });
      yield* to(p, { x: GRILL + 8, y: 184 }, 0.8, even);
      S.v.less = 1;
      S.cue("beast", GRILL, 180);
      S.say("زاغ یه سیخ برد. خام. نظرش رو بعداً می‌گه.");
      mood(S.others.dad, "angry", "up");
      yield* to(p, { x: -40, y: 70 }, 1, even);
      gone(S, p, false);
      yield* wait(1.4);
    },
    *غزال(S) {
      const p = add(S, "غزال", -50, 250);
      S.cue("step");
      yield* arc(p, 52, 250, 54, 0.38);
      p.flip = false;
      S.say("یه غزال رد می‌شد. پرسید ناهار چیه.");
      yield* wait(1.5);
      mood(S.hero, "wow", "shrug");
      S.say("کباب! و غزال با سرعت صد و بیست رفت.");
      for (let i = 1; i < 4; i++) yield* arc(p, 52 + i * 124, 250, 70, 0.3);
      gone(S, p, false);
      yield* wait(1.1);
    },
    *غزل(S) {
      yield* take(S, "غزل", 0.5);
      mood(S.hero, "sing", "carry");
      S.cue("sing", S.hero.x, 180);
      for (const k of ["dad", "kid", "aunt"]) mood(S.others[k], "love");
      S.say("یه غزل خوند. همه گفتن به‌به. گوشت هنوز خامه.");
      yield* wait(2.6);
    },
  },
  stuck: (S) =>
    S.did.coal
      ? ["بادبزن جا مونده. ولی یه پرنده‌ی بی‌اعصاب هست که دو تا بال داره.", "غاز"]
      : ["منقل خالیه. یه چیزی می‌خواد که سیاهه، سبکه، و وقتی بگیره قرمز می‌شه.", "زغال"],
  ways: [["زغال", "غاز"]],
};

/* ---------- 19 after you ---------- */
const L = 132,
  R = 272;
const wood = (g: G, c: string, rail: string) => {
  for (const x of [L - 6, R + 6]) rod(g, [x, 250, x, 220], rail, 4);
  curve(g, `M${L - 6} 224C${L + 30} 232 ${R - 30} 232 ${R + 6} 224`, 0, 0, null, 3, rail);
  for (let i = 0; i < 11; i++) {
    box(g, L - 8 + i * 14.2, 249, 13, 8, 1.5);
    done(g, c, 2);
  }
};
const bridge: Scene = {
  id: "fa-bridge",
  name: "اول شما",
  letters: "پلنگ",
  intro: "سفره اون‌ور آبه. «اول شما!» «نه، جون شما!» یه ساعته.",
  won: "رسید اون‌ور!",
  start: (S) => {
    S.hero.x = 58;
    S.others.a = other("after", 168, { face: 1 });
    S.others.b = other("you", 238, { face: -1 });
  },
  rest: (S) => {
    for (const [k, x, f] of [
      ["a", 168, 1],
      ["b", 238, -1],
    ] as [string, number, number][]) {
      if (!S.others[k]) continue;
      Object.assign(S.others[k], { x, y: 250, face: f, hold: undefined, rot: 0 });
      mood(S.others[k], "happy", "stand");
    }
    S.v.second = S.v.tub = 0;
  },
  back: (g, S, t) => {
    green(g, t);
    /* the brook */
    box(g, L, 251, R - L, 390, 0);
    done(g, C.water, 0);
    for (let i = 0; i < 9; i++) {
      const x = L + 12 + ((i * 47 + t * 20) % (R - L - 34));
      line(g, [x, 274 + i * 12, x + 14, 274 + i * 12], "#8fd0f5", 2.4);
    }
    for (const x of [L, R]) line(g, [x, 250, x, 640], C.ink, 2.6);
    cloth(g, 322, 252, 44, C.redD);
    if (S.v.second) {
      g.save();
      g.translate(0, -24);
      wood(g, "#e2ad70", C.woodD);
      g.restore();
    }
    if (!S.did.free) wood(g, C.wood, C.woodD);
    if (S.v.made) wood(g, C.woodL, C.wood);
    if (S.did.free && !S.v.made)
      for (const [x, r] of [
        [L + 18, 0.3],
        [L + 62, -0.2],
        [R - 30, 0.5],
      ]) {
        g.save();
        g.translate(x + Math.sin(t * 2 + x) * 3, 268);
        g.rotate(r);
        box(g, -10, -3, 20, 6, 1);
        done(g, C.wood, 2);
        g.restore();
      }
  },
  words: {
    *لنگ(S) {
      const h = S.hero,
        { a, b } = S.others;
      yield* take(S, "لنگ", 0.5);
      if (S.did.free) {
        mood(h, "fine", "shrug");
        S.say("یه لنگ دیگه؟ دیگه دعوایی نمونده.");
        yield* wait(2);
        return;
      }
      const p = let_go(S);
      S.cue("whoosh", 120, 190);
      yield* arc(p, 203, 238, 60, 0.6, 3);
      for (const q of [a, b]) mood(q, "wow", "up");
      S.say("لنگ انداخت وسط! رسم پهلوون‌هاست: دعوا تموم.");
      yield* wait(1.9);
      for (const q of [a, b]) mood(q, "love", "reach");
      S.cue("talk", 203, 170);
      S.say("«پس با هم!» «با هم!»");
      yield* both(walk(a, 192, 30), walk(b, 214, 30));
      S.cue("creak");
      yield* wait(0.8);
      S.did.free = true;
      S.shake = 10;
      S.cue("clank", 203, 250);
      for (const q of [a, b]) mood(q, "wow", "up");
      gone(S, p, false);
      yield* both(to(a, { y: 330 }, 0.5, drop), to(b, { y: 330 }, 0.5, drop));
      S.cue("splash", 203, 270);
      a.hide = b.hide = true;
      S.say("چوب‌ها اهل تعارف نبودن.");
      yield* wait(1.1);
      a.hide = b.hide = false;
      Object.assign(a, { x: L - 12, y: 250, pose: "up", tint: "#a9d4ee" });
      Object.assign(b, { x: R + 12, y: 250, pose: "up", tint: "#a9d4ee" });
      yield* both(walk(a, -60, 260), walk(b, 420, 240));
      delete S.others.a;
      delete S.others.b;
      yield* wait(0.2);
    },
    *پل(S) {
      const h = S.hero,
        { a, b } = S.others;
      mood(h, "sly", "reach");
      if (!S.did.free) {
        S.v.second = 1;
        S.cue("thud", 200, 240);
        S.shake = 5;
        for (const q of [a, b]) mood(q, "wow", "up");
        S.say("یه پل دیگه ساخت، کنار همون یکی.");
        yield* wait(1.4);
        for (const q of [a, b]) mood(q, "happy", "reach");
        yield* talk(S, b, "«شما از اون بفرمایید!» «نه، اون که نوئه مال شما!»", 2.3);
        return;
      }
      S.cue("grow", 200, 250);
      yield* wait(0.4);
      S.v.made = 1;
      S.shake = 6;
      S.cue("thud", 200, 250);
      S.say("یه پل نو. و هیشکی روش نیست. بدو!");
      yield* wait(1.1);
      yield* off(S);
    },
    *پلنگ(S) {
      const { a, b } = S.others,
        p = add(S, "پلنگ", -60, 250);
      yield* to(p, { x: 98 }, 1, even);
      S.cue("roar", 98, 220);
      S.shake = 6;
      mood(S.hero, "wow", "up");
      if (S.did.free) {
        S.say("پلنگ تا لب آب اومد، پنجه‌ش خیس شد، قهر کرد.");
        yield* wait(2.1);
      } else {
        for (const q of [a, b]) Object.assign(q, { face: -1 });
        S.say("یه پلنگ! بالاخره یکی می‌ره؟");
        yield* wait(1.2);
        for (const q of [a, b]) mood(q, "happy", "reach");
        yield* talk(S, a, "«اول آقا پلنگه!» «بله بله، ایشون!»", 1.9);
      }
      p.flip = true;
      yield* to(p, { x: -70 }, 0.8, even);
      gone(S, p, false);
    },
    *گل(S) {
      const { a, b } = S.others;
      yield* take(S, "گل", 0.5);
      yield* walk(S.hero, 104, 120);
      const p = let_go(S);
      if (S.did.free) {
        yield* arc(p, 164, 264, 30, 0.5);
        S.cue("drip", 164, 264);
        S.say("گل انداخت تو آب. گل رسید اون‌ور. خودش نه.");
        yield* to(p, { x: 262, rot: 2 }, 1.7, even);
        yield* wait(0.5);
      } else {
        yield* arc(p, 203, 216, 30, 0.5);
        for (const q of [a, b]) mood(q, "love", "reach");
        S.cue("talk", 203, 170);
        S.say("یه گل بهشون داد. حالا سر گل تعارف می‌کنن.");
        for (let i = 0; i < 4; i++) yield* to(p, { x: i % 2 ? 214 : 192 }, 0.5);
      }
      gone(S, p);
    },
    *لگن(S) {
      const h = S.hero,
        { b } = S.others;
      yield* take(S, "لگن", 0.5);
      if (!S.did.free) {
        mood(b, "happy", "reach");
        yield* talk(S, b, "«آقا با لگن اومدن! جا باز کنین!» «نه، شما باز کنین!»", 2.4);
        return;
      }
      yield* walk(h, 112, 120);
      const p = let_go(S);
      yield* arc(p, 158, 262, 20, 0.4);
      S.cue("splash", 158, 264);
      yield* arc(h, 158, 262, 40, 0.5);
      h.pose = "sit";
      S.say("نشست تو لگن. لگن هم نشست تو آب.");
      yield* wait(0.9);
      mood(h, "wow", "up");
      yield* both(to(p, { y: 300 }, 0.9, even), to(h, { y: 290 }, 0.9, even));
      S.cue("splash", 158, 280);
      gone(S, p, false);
      yield* wait(0.3);
      h.tint = "#a9d4ee";
      yield* arc(h, 104, 250, 50, 0.5);
      mood(h, "sad", "stand");
      yield* wait(0.8);
    },
  },
  stuck: (S) =>
    S.did.free
      ? ["حالا فقط آب مونده. یه چیزی که از این‌ور برسه به اون‌ور.", "پل"]
      : ["تو زورخونه یه پارچه‌ی قرمز می‌ندازن وسط، و کشتی تمومه.", "لنگ"],
  ways: [["لنگ", "پل"]],
};

/* ---------- 20 the lie of the thirteenth ---------- */
const sprouts = (g: G, x: number, y: number, k: number, t: number) => {
  for (let i = 0; i < 9; i++) {
    const a = x - 12 + i * 3;
    line(g, [a, y - 2, a + Math.sin(t * 3 + i) * 1.6, y - (13 + (i % 3) * 4) * k], i % 2 ? C.green : C.greenD, 2.6);
  }
  box(g, x - 13, y - 6, 26, 4, 1);
  done(g, C.red, 1.4);
  oval(g, x, y, 16, 4.6);
  done(g, "#fff", 2);
};
const lie: Scene = {
  id: "fa-lie",
  name: "غروب سیزده",
  letters: "دروغ",
  intro: "غروب سیزده. سبزه رو باید داد به آب روون. کدوم آب؟",
  won: "نون اومد!",
  done: "مامان: «دیدی؟ حالا بدو یه پنیر بگیر!»",
  start: (S) => {
    S.hero.x = 76;
    S.others.mum = other("aunt", 150, { pose: "folded" });
    S.others.dad = other("baba", 232, { pose: "sit" });
    S.others.kid = other("lad", 284, { pose: "sit" });
    S.v.grow = 1;
  },
  rest: (S) => {
    Object.assign(S.others.mum, { x: 150, face: -1, hold: undefined });
    mood(S.others.mum, "fine", "folded");
    for (const [k, x] of [
      ["dad", 232],
      ["kid", 284],
    ] as [string, number][]) {
      Object.assign(S.others[k], { x, face: -1 });
      mood(S.others[k], "fine", "sit");
    }
    S.v.grow = 1;
    S.v.frog = 0;
  },
  back: (g, S, t) => {
    green(g, t, "#6a63b8", "#ffb27a");
    oval(g, 300, 176, 24);
    done(g, "#ffd24a", 0);
    curve(g, "M-10 250C60 196 150 190 220 220C270 196 330 200 372 250Z", 0, 0, "#7fb56c");
    P.ground(g, "#64a856", "#86c46c");
    void S;
  },
  front: (g, S, t) => {
    cloth(g, 240, 253, 116, C.redD);
    oval(g, 226, 262, 12, 4.4);
    done(g, "#fff", 2);
    for (const x of [262, 276]) {
      poly(g, [x - 4, 252, x + 4, 252, x + 3, 263, x - 3, 263]);
      done(g, "#b8502c", 1.6);
    }
    const k = S.v.river ?? 0;
    if (k) {
      g.globalAlpha = k;
      curve(g, "M-10 284C60 276 120 290 190 283C260 276 310 290 372 282V640H-10Z", 0, 0, C.water);
      for (let i = 0; i < 9; i++) {
        const x = ((i * 61 + t * 60) % 420) - 30;
        line(g, [x, 296 + (i % 4) * 11, x + 20, 295 + (i % 4) * 11], "#8fd0f5", 2.4);
      }
      g.globalAlpha = 1;
    }
    if (!S.did.river) sprouts(g, 186, 264, S.v.grow, t);
    else if (S.v.swim) sprouts(g, S.v.swim, 300 + Math.sin(t * 4) * 2, 1, t);
    if (S.v.frog) {
      g.save();
      g.translate(126, 284 - Math.abs(Math.sin(t * 5)) * 7);
      for (const q of [-11, 11]) {
        oval(g, q, -3, 6, 4);
        done(g, C.greenD, 2);
      }
      oval(g, 0, -8, 13, 9);
      done(g, C.green);
      for (const q of [-6, 6]) {
        oval(g, q, -17, 4.6);
        done(g, C.green, 2);
        oval(g, q, -17, 1.8);
        done(g, C.ink, 0);
      }
      curve(g, "M-6 -7C-3 -4 3 -4 6 -7", 0, 0, null, 1.8);
      g.restore();
    }
    if (S.v.loaf) {
      g.save();
      g.translate(S.v.loaf, 264);
      bread(g, 0.8);
      g.restore();
    }
  },
  words: {
    *رود(S) {
      const m = S.others.mum,
        h = S.hero;
      if (S.did.river) {
        S.cue("splash", 200, 290);
        mood(h, "wow", "hop");
        S.say("یکی داریم. رود دوم بیاد، باید با قایق برگردن.");
        yield* wait(2.3);
        return;
      }
      S.cue("splash", 180, 290);
      yield* to(S.v, { river: 1 }, 0.9);
      S.say("یه رود! درست از جلوی سفره رد می‌شه.");
      for (const k of ["mum", "kid"]) mood(S.others[k], "happy", "up");
      yield* wait(1.5);
      m.face = 1;
      S.did.river = true;
      S.v.swim = 186;
      S.cue("drip", 186, 290);
      S.say("سبزه رفت. نحسی سیزده هم باهاش رفت.");
      yield* to(S.v, { swim: 420 }, 2, drop);
      S.v.swim = 0;
      m.face = -1;
      mood(m, "sly", "reach");
      mood(h, "wow", "up");
      yield* talk(S, m, "«خب! نون هم تموم شده. بدو یه نون بگیر!»", 2.1);
    },
    *دروغ(S) {
      const m = S.others.mum,
        h = S.hero;
      if (!S.did.river) {
        mood(h, "sly", "shrug");
        yield* talk(S, h, "یه دروغ سیزده: «سبزه رو دادم به آب!»", 1.8);
        mood(m, "sly", "reach");
        S.say("سبزه هنوز همون‌جاست. جلوی چشم همه.");
        yield* wait(1.7);
        return;
      }
      mood(h, "sly", "shrug");
      yield* talk(S, h, "«نون؟ نمی‌خواد! خودش داره میاد اینجا!»", 1.8);
      for (const k of ["mum", "dad", "kid"]) mood(S.others[k], "happy", "laugh");
      S.say("دروغ سیزده! همه خندیدن. حتی مامان.");
      yield* wait(1.7);
      S.cue("huh", 340, 190);
      const b = (S.others.guest = other("baker", 410, { mood: "happy", pose: "carry", hold: "سنگک" }));
      yield* to(b, { x: 322 }, 0.9, even);
      for (const k of ["mum", "dad", "kid"]) Object.assign(S.others[k], { face: 1, mood: "wow", pose: "up" });
      yield* talk(S, b, "«نون داغ! نذریه! کی نون می‌خواست؟»", 1.7);
      b.hold = undefined;
      S.v.loaf = 244;
      S.cue("yay", 240, 200);
      mood(h, "wow", "up");
      mood(m, "love", "up");
      S.say("از همه بیشتر خودش تعجب کرد.");
      yield* wait(1.9);
      S.out = true;
    },
    *دوغ(S) {
      const h = S.hero;
      yield* take(S, "دوغ", 0.4);
      for (let i = 0; i < 3; i++) {
        S.cue("bite", h.x + 14, 196);
        yield* wait(0.22);
      }
      h.hold = undefined;
      mood(h, "asleep", "sleep");
      S.cue("snore", h.x, 210);
      S.say("یه لیوان دوغ، و سیزده ثانیه خواب. تقریباً.");
      yield* wait(2.3);
      mood(h, "fine", "stand");
    },
    *در(S) {
      const p = add(S, "در", 110, -40, { back: true, s: 0.9 });
      yield* to(p, { y: 250 }, 0.5, drop);
      S.shake = 6;
      S.cue("thud", 110, 250);
      mood(S.hero, "happy", "reach");
      S.say("یه در! راه فرار! بازش کرد: مامان. بستش.");
      S.cue("creak");
      yield* wait(1.5);
      S.cue("shut");
      mood(S.hero, "sad", "shrug");
      yield* wait(0.9);
      gone(S, p);
    },
    *ورد(S) {
      yield* take(S, "ورد", 0.5);
      S.cue("whoosh", 120, 200);
      if (S.did.river) {
        mood(S.hero, "wow", "carry");
        S.v.frog = 1;
        S.say("یه ورد خوند: «نون، ظاهر شو!» یه قورباغه ظاهر شد.");
        S.cue("beast", 120, 280);
        yield* wait(2.4);
        return;
      }
      yield* to(S.v, { grow: 2.6 }, 0.6);
      S.cue("grow", 186, 250);
      S.say("یه ورد خوند. سبزه یه وجب بلندتر شد. بردنش سخت‌تر شد.");
      mood(S.others.mum, "wow", "up");
      yield* wait(2.4);
    },
  },
  stuck: (S) =>
    S.did.river
      ? ["امروز سیزدهمه. فقط امروز، اگه راستش رو نگی، کسی ناراحت نمی‌شه.", "دروغ"]
      : ["آبی که از کوه میاد و وایسادن بلد نیست. سبزه رو هم می‌بره.", "رود"],
  ways: [["رود", "دروغ"]],
};
export const sizdah: Scene[] = [road, grass, coal, bridge, lie];
