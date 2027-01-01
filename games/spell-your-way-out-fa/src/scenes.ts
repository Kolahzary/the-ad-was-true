// The Persian story, scene by scene. Mum says: run and get a bread, we have guests. That takes him a whole day.
// Nothing here is a translation: letters, words and jokes are Persian from the start.
import {
  box,
  C,
  curve,
  done,
  line,
  mix,
  oval,
  poly,
  rod,
  spot,
  words as text,
} from "../../spell-your-way-out/src/art.ts";
import type { Body, G } from "../../spell-your-way-out/src/art.ts";
import * as P from "../../spell-your-way-out/src/places.ts";
import { creep, lamp, off, open, other, through } from "../../spell-your-way-out/src/moves.ts";
import type { Do, Scene } from "../../spell-your-way-out/src/moves.ts";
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
import type { Prop, Script, Stage } from "../../spell-your-way-out/src/stage.ts";
import { bread } from "./things.ts";

/* ---------- what several scenes do ---------- */
/** He holds it, and somebody says something about it. */
const shows = (word: string, line: string, sec = 2, feels: Body["mood"] = "fine"): Do =>
  function* (S) {
    yield* take(S, word, 0.5);
    S.hero.mood = feels;
    S.say(line);
    yield* wait(sec);
    if (S.hero.hold) gone(S, let_go(S));
  };
/** He walks over and gives it away. */
function* gives(S: Stage, word: string, x: number, who: Body, line: string, sec = 2): Script {
  yield* take(S, word, 0.5);
  yield* walk(S.hero, x);
  S.hero.pose = "reach";
  yield* wait(0.3);
  who.hold = S.hero.hold;
  S.hero.hold = undefined;
  mood(who, "happy", "carry");
  S.hero.pose = "stand";
  S.cue("pop", who.x, who.y - 50);
  S.say(line);
  yield* wait(sec);
  who.hold = undefined;
}
/** It falls from above and stands there. */
function* lands(S: Stage, word: string, x: number, line: string, sec = 2, more: Partial<Prop> = {}): Script {
  const p = add(S, word, x, -30, { back: true, ...more });
  mood(S.hero, "wow", "up");
  yield* to(p, { y: S.hero.y }, 0.55, bounce);
  S.shake = 8;
  S.cue("thud", x, S.hero.y);
  mood(S.hero, "fine", "stand");
  S.say(line);
  yield* wait(sec);
  gone(S, p);
}
const sunny = (g: G, t: number) => {
  P.sky(g, "#58b4ee", "#ffe9c4");
  P.clouds(g, t, 96, "rgba(255,255,255,.8)", 6);
};
/** A wall of yellow bricks, as in the old lanes. */
const lane = (g: G, top: number) => {
  P.bricks(g, "#dcb583", "#d2a972", 0, top, 360, 250 - top);
  box(g, -6, top - 6, 372, 10, 2);
  done(g, "#b98a55");
};
/** The window in the morning. */
const morning = (g: G, x: number, y: number, w: number, h: number) => {
  box(g, x - w / 2 - 6, y - h / 2 - 6, w + 12, h + 12, 3);
  done(g, "#8d88a8");
  box(g, x - w / 2, y - h / 2, w, h, 0);
  done(g, "#a9dcf8", 0);
  oval(g, x + w * 0.22, y - h * 0.14, 9);
  done(g, C.gold, 0);
  for (const [a, b] of [
    [-20, 12],
    [-10, 8],
    [0, 13],
  ]) {
    oval(g, x + a, y + b, 9);
    done(g, "#fff", 0);
  }
};
const carpet = (g: G, x: number, w: number) => {
  poly(g, [x, 256, x + w, 256, x + w + 16, 276, x - 16, 276]);
  done(g, "#a8323c");
  poly(g, [x + 6, 259, x + w - 6, 259, x + w + 5, 273, x - 5, 273]);
  done(g, "#a8323c", 0);
  line(g, [x + 4, 260, x + w - 4, 260, x + w + 4, 272, x - 4, 272, x + 4, 260], C.gold, 1.6);
  for (let i = 0; i < 5; i++) {
    const a = x + ((i + 0.5) * w) / 5;
    poly(g, [a - 8, 266, a, 262, a + 8, 266, a, 270]);
    done(g, i % 2 ? C.cream : "#2f5a8c", 0);
  }
};

/* ---------- 1 home ---------- */
const phone = (g: G, x: number, y: number, t: number, rings: number, off: number) => {
  box(g, x - 17, y, 34, 5, 2);
  done(g, C.wood);
  for (const q of [-12, 12]) line(g, [x + q, y + 5, x + q, 249], C.ink, 3.4);
  const s = rings ? Math.sin(t * 40) * 2 : 0;
  curve(g, "M-14 0C-14 -9 -8 -12 -6 -14H6C8 -12 14 -9 14 0Z", x + s, y, C.redD, 2);
  oval(g, x + s, y - 6, 4);
  done(g, C.cream, 1.4);
  if (!off)
    curve(g, "M-18 -13C-18 -23 18 -23 18 -13H10C10 -17 -10 -17 -10 -13Z", x + s, y - (rings ? 2 : 0), C.redD, 2);
};
const home1: Scene = {
  id: "fa-home",
  name: "خونه",
  letters: "زنگر",
  intro: "مامان: «بدو یه نون بگیر، مهمون داریم!» هی یادش میاد چی کمه.",
  won: "در رفت!",
  start: (S) => {
    S.hero.x = 62;
    S.others.mum = other("aunt", 236, { pose: "folded" });
  },
  rest: (S) => {
    Object.assign(S.others.mum, { x: 236, face: -1 });
    mood(S.others.mum, "fine", "folded");
    S.v.ring = S.v.talk = 0;
  },
  back: (g, S, t) => {
    P.room(g, "#e9c79a", "#e2bd8c", "#b98a5c", "#d0a274");
    morning(g, 64, 112, 66, 54);
    /* the picture that hangs a little crooked in every home */
    g.save();
    g.translate(154, 112);
    g.rotate(-0.05);
    box(g, -24, -18, 48, 36, 2);
    done(g, C.gold);
    box(g, -19, -13, 38, 26, 1);
    done(g, "#8fd0f5", 1.6);
    poly(g, [-19, 13, -4, -6, 6, 6, 11, 0, 19, 13]);
    done(g, C.greenD, 1.6);
    g.restore();
    P.door(g, 318, S.v.door ?? 0, "wood", 250, 122, "#bfe6fb");
    carpet(g, 40, 200);
    phone(g, 150, 206, t, S.v.ring ?? 0, S.v.talk ?? 0);
  },
  words: {
    *زنگ(S) {
      const m = S.others.mum;
      S.v.ring = 1;
      S.cue("bell", 150, 180);
      mood(S.hero, "wow");
      S.say("زنگ تلفن!");
      yield* wait(0.6);
      mood(m, "wow", "stand");
      S.cue("bell", 150, 180);
      yield* wait(0.5);
      yield* walk(m, 176, 90);
      m.face = -1;
      S.v.ring = 0;
      S.v.talk = 1;
      mood(m, "happy", "carry");
      S.cue("talk", 176, 160);
      S.say("«الو؟ سلام آبجی!» یعنی حداقل دو ساعت.");
      yield* wait(2);
      yield* creep(S, 262);
      S.cue("creak");
      yield* open(S);
      yield* through(S, 318);
    },
    *زن(S) {
      const m = S.others.mum;
      yield* guest(S, "woman", 118, -50);
      S.others.guest.face = 1;
      mood(m, "happy", "stand");
      S.cue("talk");
      S.say("خانم همسایه: «یه کم نمک دارین؟ و تخم‌مرغ؟ و نردبون؟»");
      yield* wait(2.6);
      yield* leave(S, -60);
    },
    *رنگ(S) {
      yield* take(S, "رنگ", 0.5);
      mood(S.others.mum, "happy", "up");
      S.say("«به‌به! پس سر راهت دیوار رو هم رنگ کن!»");
      S.cue("talk", 236, 160);
      yield* wait(1.2);
      mood(S.hero, "sad");
      yield* wait(1.3);
    },
    رز: (S) => gives(S, "رز", 198, S.others.mum, "«قربونت برم! حالا که مهربونی، ماست هم بگیر.»", 2.4),
    زر: (S) => gives(S, "زر", 198, S.others.mum, "«می‌ذارمش کنار، واسه عروسیت!» باز شروع شد.", 2.4),
    *گز(S) {
      const m = S.others.mum;
      yield* take(S, "گز", 0.4);
      S.hero.mood = "happy";
      yield* walk(m, S.hero.x + 44, 260);
      m.hold = S.hero.hold;
      S.hero.hold = undefined;
      mood(m, "angry", "carry");
      mood(S.hero, "sad", "shrug");
      S.cue("huh", m.x, 170);
      S.say("«دست نزن! اون مال مهمونه!»");
      yield* wait(1.9);
      m.hold = undefined;
      yield* walk(m, 236, 150);
    },
    *گرز(S) {
      yield* take(S, "گرز", 0.6);
      const p = let_go(S);
      mood(S.hero, "wow", "carry");
      yield* to(p, { y: 236, x: S.hero.x + 12 }, 0.26, drop);
      S.shake = 12;
      S.cue("thud", p.x, 248);
      mood(S.hero, "dizzy", "hop");
      mood(S.others.mum, "angry", "shrug");
      S.say("گرز رستم! مامان: «رستم هم خودش می‌رفت نون می‌گرفت.»");
      yield* wait(2.4);
      gone(S, p);
    },
    رگ: shows("رگ", "رگ خواب مامان رو بلده. یه صداست، از روی اون میز.", 2.4, "sly"),
  },
  stuck: () => ["اگه فقط حواسش پرت شه… خاله همیشه همین موقع‌ها تلفن می‌کنه.", "زنگ"],
  ways: [["زنگ"]],
};

/* ---------- 2 the shoes ---------- */
const COLOURS = ["#8a5a3c", "#2b2440", "#c93a35", "#5aa0e8", "#e2ad70", "#6fb85c", "#f59ac0"];
const shoe = (g: G, x: number, y: number, c: string, turn: number) => {
  g.save();
  g.translate(x, y);
  g.rotate(turn);
  curve(g, "M-12 5V-7C-8 -9 -3 -8 -2 -5C2 -1 12 -2 13 5Z", 0, 0, c, 2);
  line(g, [-12, 6, 13, 6], C.ink, 2.6);
  g.restore();
};
const shoes: Scene = {
  id: "fa-shoes",
  name: "جاکفشی",
  letters: "کفشا",
  intro: "مهمون‌ها زودتر رسیدن. کفشش یه جایی اون زیره.",
  won: "پا تو کفش خودش!",
  start: (S) => {
    S.hero.x = 54;
    S.v.heap = 1;
  },
  rest: (S) => {
    S.v.heap = 1;
    S.v.crack = S.v.foam = 0;
  },
  back: (g, S, t) => {
    P.room(g, "#b8c6a4", "#afbd9a", "#8d8a80", "#aaa79b");
    /* the door to all the noise */
    P.door(g, 54, 0, "wood", 250, 122);
    lamp(g, 176, 70);
    /* stairs down, and out */
    for (let i = 0; i < 4; i++) {
      box(g, 306 + i * 16, 250 + i * 8, 70, 60, 0);
      done(g, "#c9c5b8", 2);
    }
    rod(g, [304, 250, 304, 206], C.iron, 3.4);
    rod(g, [304, 206, 360, 232], C.iron, 3.4);
    const c = S.v.crack ?? 0;
    if (c) curve(g, `M${-60 * c} 0L-20 4L0 -3L22 4L${60 * c} 0L24 9L-4 13L-24 9Z`, 186, 255, C.ink, 2);
    const n = Math.round(mix(0, 34, S.v.heap));
    for (let i = 0; i < n; i++) {
      const row = i < 13 ? 0 : i < 23 ? 1 : i < 30 ? 2 : 3,
        from = [0, 13, 23, 30][row],
        many = [13, 10, 7, 4][row];
      shoe(
        g,
        186 + (i - from - (many - 1) / 2) * 13 + spot(i, 2) * 4,
        243 - row * 12,
        COLOURS[i % COLOURS.length],
        (spot(i, 5) - 0.5) * 0.9 * (row + 0.3),
      );
    }
    const f = S.v.foam ?? 0;
    if (f)
      for (let i = 0; i < 24; i++) {
        oval(
          g,
          108 + spot(i, 11) * 156,
          246 - spot(i, 12) * 60 * f + Math.sin(t * 3 + i) * 2,
          (5 + spot(i, 13) * 9) * f,
        );
        done(g, "#f2fbff", 1.6);
      }
  },
  words: {
    *کفاش(S) {
      yield* guest(S, "father", 268);
      const c = S.others.guest;
      S.cue("talk");
      S.say("آقای کفاش. «کفش شما؟ اون که پاشنه‌ش خوابیده؟»");
      yield* wait(1.9);
      c.pose = "kneel";
      const all: Script[] = [];
      for (let i = 0; i < 3; i++) {
        const p = add(S, "کفش", 196, 222);
        S.cue("whoosh");
        yield* arc(p, 130 + i * 60, 90 - i * 10, 20, 0.28, 5);
        all.push(
          (function* () {
            yield* to(p, { y: 250, alpha: 0 }, 0.5, drop);
            gone(S, p, false);
          })(),
        );
      }
      yield* both(...all);
      const own = add(S, "کفش", 190, 220);
      yield* arc(own, S.hero.x + 10, 244, 60, 0.6, 6.28);
      S.cue("land", S.hero.x, 250);
      gone(S, own, false);
      mood(S.hero, "happy", "hop");
      mood(c, "happy", "stand");
      S.say("همینه! خودشه! حتی بوش هم خودشه!");
      yield* wait(1.5);
      yield* leave(S);
      yield* both(off(S), to(S.v, { heap: 0.9 }, 1));
    },
    *کفش(S) {
      yield* take(S, "کفش", 0.4);
      const p = let_go(S);
      yield* arc(p, 186, 196, 50, 0.6, 6);
      S.cue("land", 186, 200);
      S.shake = 4;
      S.say("یه کفش دیگه هم رفت قاطی بقیه. عالی شد.");
      mood(S.hero, "sad", "shrug");
      yield* wait(2);
      gone(S, p, false);
    },
    *شکاف(S) {
      S.cue("creak");
      S.shake = 6;
      mood(S.hero, "wow", "up");
      yield* to(S.v, { crack: 1 }, 0.5);
      S.say("زمین شکاف خورد. فقط کلید خونه افتاد توش.");
      const p = add(S, "KEY", S.hero.x + 30, 190);
      yield* arc(p, 186, 262, 50, 0.7, 6);
      S.cue("far");
      gone(S, p, false);
      mood(S.hero, "sad", "shrug");
      yield* wait(1.5);
      yield* to(S.v, { crack: 0 }, 0.3);
    },
    *اشک(S) {
      yield* walk(S.hero, 92);
      mood(S.hero, "sad", "kneel");
      for (let i = 0; i < 3; i++) {
        S.cue("drip", S.hero.x + 10, 210);
        yield* wait(0.45);
      }
      S.say("اشکش ریخت تو یه کفش. حالا اونم خیس شد.");
      yield* wait(1.9);
    },
    *کف(S) {
      S.cue("splash", 186, 220);
      mood(S.hero, "wow", "up");
      yield* to(S.v, { foam: 1 }, 0.6);
      S.say("کف و صابون! حالا بیست جفت کفش برق می‌زنه.");
      yield* wait(2);
      yield* to(S.v, { foam: 0 }, 0.4);
    },
    *فک(S) {
      const p = add(S, "فک", 400, 250, { flip: true });
      yield* to(p, { x: 286 }, 0.9, even);
      S.cue("beast");
      S.say("یه فُک. کفش لازم نداره. خوش به حالش.");
      mood(S.hero, "love", "stand");
      yield* wait(2);
      p.flip = false;
      yield* to(p, { x: 410 }, 0.9, even);
      gone(S, p, false);
    },
    *کش(S) {
      yield* take(S, "کش", 0.4);
      S.hero.pose = "reach";
      S.say("کش اومد، کش اومد… مثل خداحافظی مهمون‌ها.");
      yield* wait(1.5);
      const p = let_go(S);
      S.cue("boing", p.x, p.y);
      yield* arc(p, 250, 60, 20, 0.3);
      yield* arc(p, S.hero.x + 4, 184, 10, 0.3);
      S.cue("ouch", S.hero.x, 184);
      gone(S, p, false);
      mood(S.hero, "dizzy", "hop");
      yield* wait(0.9);
    },
  },
  stuck: () => ["بیست جفت کفش. یکی رو لازم داره که کفش‌ها رو خوب بشناسه.", "کفاش"],
  ways: [["کفاش"]],
};

/* ---------- 3 the neighbour's lunch ---------- */
/** The wooden bed in the yard that people eat on. */
const takht = (g: G, x: number, more: number) => {
  for (const q of [-52, 52]) rod(g, [x + q, 236, x + q, 250], C.woodD, 4);
  box(g, x - 62, 224, 124, 13, 3);
  done(g, C.wood);
  box(g, x - 58, 219, 116, 7, 3);
  done(g, "#a8323c", 2);
  box(g, x - 34, 215, 78 + more * 12, 5, 2);
  done(g, C.cream, 1.8);
  for (const [a, c] of [
    [-18, "#f4d196"],
    [6, "#e4574f"],
    [30, "#6fb85c"],
  ] as [number, string][]) {
    curve(g, "M-9 0C-8 7 8 7 9 0Z", x + a, 207, "#fff", 1.8);
    oval(g, x + a, 207, 9, 3.4);
    done(g, c, 1.6);
  }
};
const pots = (g: G, x: number, y: number) => {
  curve(g, "M-10 0L-13 -18H13L10 0Z", x, y, "#c9703c", 2.2);
  for (const [a, b] of [
    [-7, -25],
    [0, -31],
    [7, -25],
  ]) {
    line(g, [x, y - 16, x + a, y + b], C.greenD, 2.6);
    oval(g, x + a, y + b, 4.6);
    done(g, C.red, 1.6);
  }
};
const yard: Scene = {
  id: "fa-yard",
  name: "بفرما!",
  letters: "سفرهد",
  intro: "همسایه سر ناهاره: «بفرما! یه لقمه! مگه می‌ذارم گشنه بری؟»",
  won: "خوش بگذره!",
  start: (S) => {
    S.hero.x = 54;
    S.others.host = other("man", 158, { y: 236, pose: "sit" });
  },
  rest: (S) => {
    Object.assign(S.others.host, { x: 158, y: 236, face: -1 });
    mood(S.others.host, "fine", "sit");
    S.v.more = 0;
  },
  back: (g, S, t) => {
    sunny(g, t);
    lane(g, 120);
    P.ground(g, "#c9b9a2", "#ddd0bb");
    P.door(g, 322, S.v.door ?? 0, "iron", 250, 112, "#bfe6fb");
    pots(g, 268, 250);
    pots(g, 22, 250);
    takht(g, 190, S.v.more ?? 0);
  },
  words: {
    *سفر(S) {
      const m = S.others.host;
      yield* take(S, "سفر", 0.6);
      mood(S.hero, "sly");
      S.say("«سفر دارم! قطارم الان می‌ره!» فقط تا سر کوچه‌ست.");
      yield* wait(2.1);
      mood(m, "wow", "up");
      S.cue("talk", m.x, 160);
      S.say("«وای، جا نمونی!»");
      yield* wait(1.7);
      S.cue("creak");
      yield* both(open(S), walk(S.hero, 282, 150));
      yield* through(S, 322);
    },
    *سفره(S) {
      yield* take(S, "سفره", 0.5);
      mood(S.others.host, "happy", "up");
      S.cue("yay", 190, 190);
      yield* to(S.v, { more: 1 }, 0.3);
      S.say("«یه سفره‌ی دیگه هم آوردی؟ پس شام هم می‌مونی!»");
      yield* wait(2.3);
    },
    *سرفه(S) {
      const h = S.hero;
      for (let i = 0; i < 3; i++) {
        mood(h, "dizzy", "kneel");
        S.cue("honk", h.x + 16, 200);
        yield* wait(0.2);
        h.pose = "stand";
        yield* wait(0.14);
      }
      mood(S.others.host, "wow", "up");
      S.say("«سرما خوردی؟ بشین! الان برات شلغم می‌پزم!»");
      S.cue("talk", 158, 160);
      yield* wait(1);
      h.tint = "#a9c97a";
      h.pose = "shrug";
      yield* wait(1.3);
      h.tint = undefined;
    },
    *فر(S) {
      const h = S.hero;
      yield* take(S, "فر", 0.3);
      h.hold = undefined;
      h.wear = "فر";
      S.cue("pop", h.x, 180);
      mood(h, "happy", "stand");
      S.say("موهاش فر شد. «چه ناز شدی! بیا بشین ببینمت!»");
      yield* wait(1.1);
      h.face = -1;
      yield* wait(0.5);
      h.face = 1;
      yield* wait(0.8);
      h.wear = undefined;
    },
    *دسر(S) {
      yield* take(S, "دسر", 0.5);
      mood(S.others.host, "angry", "up");
      S.say("«دسر؟ اول غذا، بعد دسر!» مثل مامان حرف می‌زنه.");
      yield* wait(2.4);
    },
    *دف(S) {
      const h = S.hero;
      yield* take(S, "دف", 0.3);
      S.say("دف زد. همسایه: «نرو! تازه مجلس گرم شد!»");
      for (let i = 0; i < 8; i++) {
        S.cue("clank", h.x + 20, 205);
        h.pose = i % 2 ? "carry" : "up";
        mood(S.others.host, "happy", i % 2 ? "sit" : "up");
        yield* wait(0.27);
      }
    },
    *سد(S) {
      const p = add(S, "سد", 104, -20);
      yield* to(p, { y: 250 }, 0.5, bounce);
      S.shake = 9;
      S.cue("thud", 104, 250);
      mood(S.hero, "sly", "sneak");
      yield* wait(0.5);
      Object.assign(S.others.host, { x: 130, y: 208, pose: "up", mood: "happy" });
      S.cue("huh", 130, 120);
      S.say("پشت سد قایم شد. از اون بالا: «بفرما!»");
      yield* wait(2);
      gone(S, p);
      Object.assign(S.others.host, { x: 158, y: 236, pose: "sit" });
    },
    *هدف(S) {
      yield* take(S, "هدف", 0.5);
      const p = add(S, "MEAT", 176, 190, { s: 0.5 });
      mood(S.others.host, "sly", "reach");
      S.cue("whoosh");
      yield* arc(p, S.hero.x + 6, 188, 60, 0.6, -6);
      S.cue("bite", S.hero.x, 190);
      gone(S, p, false);
      S.hero.hold = undefined;
      mood(S.hero, "wow", "carry");
      S.say("لقمه صاف خورد وسط هدف. هدف، دهنش بود.");
      yield* wait(2.1);
    },
    *در(S) {
      const p = add(S, "در", 104, -20, { back: true });
      yield* to(p, { y: 250 }, 0.5, bounce);
      S.cue("thud", 104, 250);
      yield* walk(S.hero, 78);
      S.hero.pose = "reach";
      S.cue("creak");
      yield* wait(0.5);
      yield* walk(S.others.host, 128, 200);
      S.others.host.y = 250;
      S.others.host.face = -1;
      mood(S.others.host, "happy", "up");
      mood(S.hero, "wow", "stand");
      S.say("در رو باز کرد. پشتش: «به‌به! بفرما تو!»");
      yield* wait(2.1);
      gone(S, p);
    },
  },
  stuck: () => ["«نه» قبول نیست. یه بهونه می‌خواد: الان باید بره یه جای دور.", "سفر"],
  ways: [["سفر"]],
};

/* ---------- 4 at the gate ---------- */
/** The missing letter: an alef that sits on the wall. With a hat it is another letter. */
const tile = (g: G, c: string, x: number, y: number) => {
  oval(g, x, y, 15);
  done(g, C.cream, 3);
  text(g, c, x, y + 7, 19, C.ink, 0);
};
const gate: Scene = {
  id: "fa-gate",
  name: "دم در",
  letters: "کلاهبآ",
  late: "رو چرخ حرف‌ها یه جا خالیه. اون الف رو دیوار چی می‌خواد؟",
  intro: "دم در. یعنی جایی که خداحافظی تازه شروع می‌شه.",
  won: "به سلامت!",
  start: (S) => {
    S.hero.x = 150;
    S.others.wife = other("woman", 66, { face: 1 });
    S.others.host = other("man", 30, { face: 1 });
  },
  rest: (S) => {
    Object.assign(S.others.wife, { x: 66, face: 1, hold: undefined });
    Object.assign(S.others.host, { x: 30, face: 1 });
    mood(S.others.wife, "fine", "stand");
    mood(S.others.host, "fine", "stand");
    S.v.shell = S.v.wings = 0;
  },
  back: (g, S, t) => {
    sunny(g, t);
    lane(g, 132);
    P.ground(g, "#a9a294", "#c4bdae");
    /* their open door */
    P.door(g, 22, 1, "wood", 250, 108, "#7a5a44");
    pots(g, 104, 250);
    for (const x of [214, 300]) {
      box(g, x, 168, 34, 30, 2);
      done(g, "#8fd0f5");
      line(g, [x + 17, 168, x + 17, 198], C.ink, 2);
    }
    if (!S.did.letter && !S.v.fly) {
      const s = Math.sin(t * 22) * 0.8;
      tile(g, "ا", 250 + s, 112);
    }
    const w = S.v.wings ?? 0;
    if (w)
      for (const s of [-1, 1])
        curve(
          g,
          `M0 0C${s * 10} -24 ${s * 26} -28 ${s * 40} ${-20 + Math.sin(t * 16) * 12}C${s * 34} -4 ${s * 22} 8 0 8Z`,
          S.hero.x,
          S.hero.y - 36,
          "#fff",
        );
  },
  front: (g, S) => {
    if (S.v.fly) tile(g, S.v.hat ? "آ" : "ا", S.v.lx, S.v.ly);
    if (S.v.shell) {
      curve(g, "M-26 0C-28 -44 28 -44 26 0Z", S.hero.x, S.hero.y, C.green);
      poly(
        g,
        [-9, -26, 9, -26, 14, -12, 0, -4, -14, -12].map((q, i) => q + (i % 2 ? S.hero.y : S.hero.x)),
      );
      done(g, C.greenD, 2);
      box(g, S.hero.x - 29, S.hero.y - 6, 58, 7, 3);
      done(g, "#d8c070", 2);
    }
  },
  words: {
    *کلاه(S) {
      const h = S.hero;
      yield* take(S, "کلاه", 0.5);
      if (S.did.letter) {
        h.hold = undefined;
        h.wear = "کلاه";
        S.cue("pop", h.x, 180);
        mood(h, "happy", "stand");
        S.say("کلاه سرش کرد. یعنی داره می‌ره. کسی باور نکرد.");
        yield* wait(2.2);
        h.wear = undefined;
        return;
      }
      yield* walk(h, 206);
      const p = let_go(S);
      S.cue("whoosh");
      yield* arc(p, 250, 96, 40, 0.6, 6.28);
      S.cue("pop", 250, 96);
      gone(S, p, false);
      Object.assign(S.v, { fly: 1, hat: 1, lx: 250, ly: 112 });
      S.say("الف باکلاه! سرش گرم شد: آ!");
      mood(h, "happy", "up");
      yield* wait(1.1);
      const o = { x: 250, y: 112 };
      yield* both(
        arc(o, h.x + 8, h.y - 100, 30, 0.7),
        (function* () {
          for (let t = 0; t < 0.7;) {
            t += yield;
            Object.assign(S.v, { lx: o.x, ly: o.y });
          }
        })(),
      );
      S.did.letter = true;
      S.cue("gift", S.v.lx, S.v.ly);
      yield* wait(1);
      S.v.fly = 0;
    },
    *آب(S) {
      const w = S.others.wife;
      yield* take(S, "آب", 0.5);
      yield* walk(S.hero, 104);
      w.hold = "آب";
      S.hero.hold = undefined;
      mood(w, "happy", "carry");
      S.say("یه کاسه آب، پشت سر مسافر. تا زود برگرده.");
      yield* wait(1.9);
      mood(S.hero, "happy");
      S.hero.face = 1;
      yield* walk(S.hero, 190, 120);
      w.pose = "reach";
      w.hold = undefined;
      S.cue("splash", 160, 244);
      S.cue("splash", 184, 240);
      S.say("شلپ! خداحافظی رسماً تموم شد.");
      mood(S.hero, "wow", "hop");
      yield* wait(1.3);
      yield* off(S);
    },
    *کاه(S) {
      yield* take(S, "کاه", 0.5);
      mood(S.others.host, "sing", "up");
      S.say("همسایه از همین کاه، یه کوه قصه ساخت.");
      S.cue("talk", 30, 160);
      yield* wait(1.3);
      mood(S.hero, "asleep");
      yield* wait(1.2);
    },
    *لاک(S) {
      const h = S.hero;
      S.cue("pop", h.x, 210);
      h.hide = true;
      S.v.shell = 1;
      S.say("رفت تو لاک خودش. «خجالت نکش! خونه‌ی خودته!»");
      yield* wait(2.3);
      S.v.shell = 0;
      h.hide = false;
      S.cue("puff", h.x, 220);
    },
    *بال(S) {
      const h = S.hero;
      S.v.wings = 1;
      S.cue("whoosh");
      mood(h, "happy", "up");
      yield* to(h, { y: 206 }, 0.6);
      S.say("بال درآورد از خوشحالی. ولی از همین‌جا بالاتر نمی‌ره.");
      yield* wait(1.4);
      yield* to(h, { y: 250 }, 0.3, drop);
      S.v.wings = 0;
      S.cue("thud", h.x, 250);
      mood(h, "dizzy", "kneel");
      yield* wait(0.6);
    },
    *کلبه(S) {
      mood(S.others.host, "happy", "up");
      yield* lands(S, "کلبه", 250, "«خونه‌ی نو مبارک! کی بیایم؟ امشب خوبه؟»", 2.3);
    },
    *باله(S) {
      const h = S.hero;
      mood(h, "love", "up");
      S.cue("opera");
      S.say("رقص باله، وسط کوچه! «یه بار دیگه! یه بار دیگه!»");
      for (let i = 0; i < 10; i++) {
        h.face = -h.face;
        h.pose = i % 4 < 2 ? "up" : "hop";
        yield* wait(0.2);
      }
      mood(S.others.wife, "happy", "up");
      h.face = 1;
      yield* wait(0.6);
    },
    هل: (S) => gives(S, "هل", 102, S.others.wife, "«هل! پس یه چایی هل‌دار دم کنم، بعد برو!»", 2.4),
    *کله(S) {
      yield* take(S, "کله", 0.5);
      mood(S.others.host, "love", "up");
      S.say("«کله‌پاچه! فردا، پنج صبح، میام دنبالت!»");
      S.cue("talk", 30, 160);
      yield* wait(2.4);
    },
    *لب(S) {
      const w = S.others.host;
      yield* walk(S.hero, 110);
      yield* walk(w, 84, 100);
      /* cheek to cheek, as it is done: three times, and once more round */
      const round = function* (sec: number): Script {
        for (let i = 0; i < 3; i++) {
          S.cue("tick", 97, 176);
          yield* both(
            to(S.hero, { rot: i % 2 ? 0.12 : -0.12 }, sec * 0.45),
            to(w, { rot: i % 2 ? 0.12 : -0.12 }, sec * 0.45),
          );
          yield* wait(sec * 0.55);
        }
        yield* both(to(S.hero, { rot: 0 }, 0.1), to(w, { rot: 0 }, 0.1));
      };
      mood(S.hero, "happy", "stand");
      mood(w, "happy", "stand");
      S.say("روبوسی! سه تا، رسمه.");
      yield* round(0.5);
      yield* wait(0.3);
      S.say("بعد محض احتیاط یه دور دیگه.");
      yield* round(0.5);
      yield* wait(0.5);
    },
  },
  stuck: (S) =>
    S.did.letter
      ? ["خداحافظی یه پایان رسمی می‌خواد. پشت سر مسافر چی می‌ریزن؟", "آب"]
      : ["اون الف رو دیوار داره می‌لرزه. سرش یخ کرده.", "کلاه"],
  ways: [["کلاه", "آب"]],
};

/* ---------- 5 the lane ---------- */
const cannon = (g: G, x: number, y: number, back: number) => {
  g.save();
  g.translate(x - back, y);
  g.save();
  g.rotate(-0.25);
  box(g, -24, -34, 66, 20, [10, 3, 3, 10]);
  done(g, "#4c4a68");
  box(g, 36, -37, 9, 26, 3);
  done(g, "#6d6a92");
  g.restore();
  oval(g, 0, -13, 13);
  done(g, C.wood);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI + back * 0.1;
    line(g, [Math.cos(a) * 11, -13 + Math.sin(a) * 11, -Math.cos(a) * 11, -13 - Math.sin(a) * 11], C.woodD, 2.4);
  }
  g.restore();
};
const kids = (S: Stage, m: Body["mood"], p: Body["pose"]) => {
  for (const k of ["one", "two", "keeper"]) mood(S.others[k], m, p);
};
const KIDS: [string, number][] = [
  ["one", 168],
  ["two", 214],
  ["keeper", 292],
];
const football: Scene = {
  id: "fa-lane",
  name: "گل کوچیک",
  letters: "توپره",
  intro: "«عمو! شوتش کردیم افتاد تو حیاط! تا یکی نیاری رد نمی‌شی!»",
  won: "گل!",
  start: (S) => {
    S.hero.x = 54;
    for (const [k, x] of KIDS) S.others[k] = other("lad", x);
  },
  rest: (S) => {
    for (const [k, x] of KIDS) Object.assign(S.others[k], { x, y: 250, face: -1 });
    kids(S, S.did.ball ? "happy" : "fine", "stand");
    S.v.net = S.v.beam = S.v.cannon = S.v.back = 0;
  },
  back: (g, S, t) => {
    sunny(g, t);
    lane(g, 118);
    P.door(g, 116, 0, "iron", 250, 100);
    P.ground(g, "#8d8a92", "#a6a3ab");
    /* two bricks are a goal */
    for (const x of [262, 326]) {
      box(g, x - 9, 240, 18, 11, 1);
      done(g, "#c9543c");
    }
    if (S.v.net) {
      rod(g, [262, 240, 262, 168, 326, 168, 326, 240], "#fff", 3.4);
      for (let i = 1; i < 8; i++) line(g, [262 + i * 8, 170, 262 + i * 8, 248], "rgba(255,255,255,.7)", 1.2);
      for (let i = 1; i < 9; i++) line(g, [264, 168 + i * 9, 324, 168 + i * 9], "rgba(255,255,255,.7)", 1.2);
    }
    const b = S.v.beam ?? 0;
    if (b) {
      g.globalAlpha = b * 0.6;
      poly(g, [200, -40, 250, -40, 318, 204, 276, 204]);
      done(g, "#fff3a0", 0);
      g.globalAlpha = 1;
    }
    if (S.v.cannon) cannon(g, 92, 250, S.v.back ?? 0);
  },
  words: {
    *توپ(S) {
      const h = S.hero;
      if (!S.did.ball) {
        yield* take(S, "توپ", 0.5);
        const p = let_go(S);
        S.cue("whoosh");
        yield* arc(p, 166, 236, 50, 0.6, 8);
        kids(S, "happy", "up");
        S.cue("yay", 220, 190);
        S.say("«توپ! دمت گرم، عمو!» و بازی از نو شروع شد.");
        yield* wait(1.3);
        S.others.one.pose = "hop";
        yield* arc(p, h.x + 6, 186, 30, 0.5, -9);
        S.cue("thud", h.x, 186);
        mood(h, "dizzy", "hop");
        S.did.ball = true;
        yield* arc(p, 200, 236, 40, 0.5, 6);
        yield* wait(0.9);
        gone(S, p, false);
        return;
      }
      /* the other meaning */
      yield* walk(h, 40);
      h.face = 1;
      S.v.cannon = 1;
      S.cue("thud", 92, 250);
      S.shake = 6;
      kids(S, "wow", "stand");
      S.say("این هم توپه. از اون قدیمی‌ها.");
      mood(h, "sly", "reach");
      yield* wait(1.6);
      S.cue("bang", 132, 200);
      S.cue("roar");
      S.cue("puff", 140, 205);
      S.cue("gift", 150, 200);
      S.shake = 16;
      yield* to(S.v, { back: 14 }, 0.1);
      S.say("بوووم! «مامااان!»");
      kids(S, "wow", "up");
      mood(h, "dizzy", "up");
      yield* wait(0.5);
      yield* both(...KIDS.map(([k]) => walk(S.others[k], 430, 210)));
      for (const [k] of KIDS) S.others[k].hide = true;
      yield* wait(0.3);
      yield* off(S);
    },
    *تور(S) {
      yield* take(S, "تور", 0.4);
      S.hero.hold = undefined;
      S.v.net = 1;
      S.cue("pop", 294, 200);
      kids(S, "love", "up");
      S.say("دروازه توردار شد! حالا تا شب بازی می‌کنن.");
      yield* wait(2.3);
    },
    *پتو(S) {
      yield* take(S, "پتو", 0.5);
      const p = let_go(S);
      yield* arc(p, 292, 214, 50, 0.6);
      p.s = 1.2;
      S.cue("land", 292, 230);
      S.say("پتو انداخت رو دروازه‌بان. «هنوز خوابم نمیاد!»");
      yield* wait(1.9);
      gone(S, p);
    },
    *پر(S) {
      yield* take(S, "پر", 0.5);
      const k = S.others.keeper,
        p = let_go(S);
      S.cue("whoosh");
      yield* arc(p, 282, 198, 70, 1, 6.28);
      mood(k, "dizzy", "up");
      S.say("پر رفت تو دماغ دروازه‌بان. هاپچه! ولی هنوز راه رو بستن.");
      yield* wait(0.7);
      /* out it comes again */
      S.cue("honk", 282, 190);
      S.shake = 5;
      mood(k, "wow", "hop");
      for (const q of ["one", "two"]) mood(S.others[q], "happy", "laugh");
      yield* arc(p, 120, 120, 30, 0.5, -9);
      gone(S, p);
      mood(k, "angry", "stand");
      yield* wait(1.4);
    },
    *تره(S) {
      yield* take(S, "تره", 0.5);
      kids(S, "wow", "hop");
      S.say("سبزی! یه لحظه همه‌شون عقب رفتن.");
      yield* both(...KIDS.map(([k, x]) => to(S.others[k], { x: x + 22 }, 0.4)));
      yield* wait(1.3);
      yield* both(...KIDS.map(([k, x]) => to(S.others[k], { x }, 0.5)));
    },
    *پوره(S) {
      yield* take(S, "پوره", 0.5);
      const p = let_go(S);
      S.others.one.pose = "carry";
      yield* arc(p, 150, 206, 40, 0.5);
      yield* wait(0.3);
      S.others.one.pose = "up";
      yield* arc(p, S.hero.x + 4, 184, 40, 0.5, -7);
      S.cue("squish", S.hero.x, 184);
      gone(S, p, false);
      S.hero.tint = "#f7dc86";
      mood(S.hero, "dizzy", "shrug");
      kids(S, "happy", "laugh");
      S.say("پوره رو داد دست بچه‌ها. اشتباه بزرگی بود.");
      yield* wait(2);
      S.hero.tint = undefined;
    },
    *پرتو(S) {
      S.cue("lit", 294, 160);
      yield* to(S.v, { beam: 1 }, 0.4);
      mood(S.others.keeper, "dizzy", "up");
      S.say("یه پرتو نور، درست تو چشم دروازه‌بان. «قبول نیست!»");
      yield* wait(2.1);
      yield* to(S.v, { beam: 0 }, 0.4);
    },
    *تپه(S) {
      const p = add(S, "تپه", 236, 306, { back: true });
      S.cue("grow");
      S.shake = 6;
      yield* both(
        to(p, { y: 252 }, 0.7),
        to(S.others.one, { y: 230, x: 214 }, 0.7),
        to(S.others.two, { y: 208, x: 238 }, 0.7),
      );
      S.say("یه تپه! «سُر می‌خوریم! سُر می‌خوریم!» هیچ‌کس نرفت.");
      for (const k of ["two", "one"]) {
        mood(S.others[k], "happy", "sit");
        S.cue("slide");
        yield* to(S.others[k], { x: k === "two" ? 292 : 176, y: 250 }, 0.6, drop);
      }
      yield* wait(0.9);
      gone(S, p);
    },
    *هپروت(S) {
      const h = S.hero;
      mood(h, "love", "stand");
      S.cue("dots", h.x, 170);
      yield* to(S.v, { dim: 0.7 }, 0.5);
      S.say("رفت تو هپروت. اونجا نه بچه هست، نه صف نون.");
      yield* to(h, { y: 232 }, 0.8);
      yield* wait(1.2);
      yield* to(S.v, { dim: 0 }, 0.3);
      yield* to(h, { y: 250 }, 0.15, drop);
      S.cue("thud", h.x, 250);
      mood(h, "wow", "up");
      yield* wait(0.5);
    },
  },
  stuck: (S) =>
    S.did.ball
      ? ["همون کلمه، یه معنی دیگه. یکیش گرده، یکیش شلیک می‌کنه.", "توپ"]
      : ["تا اون گرد و راه‌راهه برنگرده، کوچه بسته‌ست.", "توپ"],
  ways: [["توپ", "توپ"]],
};

/* ---------- 6 the traffic jam ---------- */
const car = (g: G, x: number, y: number, c: string, t: number, hop = 0) => {
  const k = y - Math.abs(Math.sin(t * 9 + x)) * (1 + hop * 7);
  curve(g, "M-44 -8V-24C-40 -30 -30 -30 -24 -31L-14 -47H16L28 -31C38 -30 44 -26 44 -8Z", x, k, c);
  poly(g, [x - 18, k - 31, x - 10, k - 42, x - 1, k - 42, x - 1, k - 31]);
  done(g, "#cdeaf7", 2);
  poly(g, [x + 4, k - 31, x + 4, k - 42, x + 13, k - 42, x + 21, k - 31]);
  done(g, "#cdeaf7", 2);
  for (const q of [-25, 25]) {
    oval(g, x + q, y - 8, 9);
    done(g, C.ink, 0);
    oval(g, x + q, y - 8, 4);
    done(g, C.ironL, 0);
  }
  oval(g, x + 42, k - 18, 3);
  done(g, C.gold, 1.4);
};
const jam: Scene = {
  id: "fa-jam",
  name: "ترافیک",
  letters: "تاکسی",
  intro: "ترافیک. ماشین جلویی از صبح همون‌جاست. راننده‌ش ناهار هم خورده.",
  won: "ویژژژ!",
  start: (S) => {
    S.hero.x = 48;
  },
  rest: (S) => {
    S.v.dance = S.v.taxi = S.v.smell = 0;
  },
  back: (g, S, t) => {
    P.sky(g, "#9fb4bd", "#f3e0bd");
    /* a big mountain behind a big city */
    poly(g, [-10, 190, 70, 84, 120, 130, 190, 62, 262, 136, 300, 110, 372, 190]);
    done(g, "#8b93ab", 0);
    poly(g, [166, 84, 190, 62, 214, 87, 200, 92, 190, 82, 180, 93]);
    done(g, "#fff", 0);
    for (let i = 0; i < 9; i++) {
      const h = 46 + spot(i, 9) * 66;
      box(g, i * 42 - 8, 206 - h, 36, h + 10, 1);
      done(g, ["#c9b79c", "#b6a58e", "#d6c8b0"][i % 3], 2);
      for (let k = 0; k < 3; k++)
        for (let j = 0; j < 2; j++) {
          box(g, i * 42 - 1 + j * 14, 212 - h + k * 14, 7, 8, 0);
          done(g, (i * 3 + k + j) % 4 ? "#7d8ba3" : "#ffe9a8", 0);
        }
    }
    P.ground(g, "#6d6a78", "#85828f", 206);
    for (let i = 0; i < 6; i++) (box(g, i * 70 - 10, 262, 38, 5, 1), done(g, "#fff", 0));
    const d = S.v.dance ?? 0;
    for (const [x, c] of [
      [132, "#fff"],
      [236, "#c93a35"],
      [340, "#5aa0e8"],
    ] as [number, string][])
      car(g, x, 236, c, t, d);
    if (S.v.smell)
      for (let i = 0; i < 9; i++) {
        oval(g, 90 + i * 32, 176 + Math.sin(t * 3 + i) * 8, 3.4);
        done(g, "#fff", 1.4);
      }
  },
  words: {
    *اسکیت(S) {
      const h = S.hero,
        y = h.y;
      yield* take(S, "اسکیت", 0.6);
      h.hold = undefined;
      const a = add(S, "اسکیت", h.x - 8, y - 6, { s: 0.7 }),
        b = add(S, "اسکیت", h.x + 10, y - 6, { s: 0.7 });
      h.y = y - 8;
      S.say("یه جفت اسکیت! از بین ماشین‌ها، بدون بوق.");
      mood(h, "happy", "fall");
      S.cue("slide");
      const roll = (x: number, yy: number, sec: number) =>
        both(
          to(h, { x, y: yy - 8 }, sec, even),
          to(a, { x: x - 8, y: yy - 6 }, sec, even),
          to(b, { x: x + 10, y: yy - 6 }, sec, even),
        );
      yield* roll(130, 262, 0.7);
      yield* roll(220, 246, 0.7);
      S.cue("whoosh");
      yield* roll(310, 264, 0.6);
      yield* roll(440, 250, 0.6);
      h.hide = true;
      S.out = true;
    },
    *تاکسی(S) {
      const h = S.hero,
        p = add(S, "تاکسی", -50, 256, { s: 1.15 });
      yield* to(p, { x: 28 }, 0.7);
      S.cue("horn");
      h.hide = true;
      S.cue("shut");
      S.say("سوار تاکسی شد. نیم ساعت گذشت. ده سانت رفت.");
      yield* to(p, { x: 36 }, 2.2, even);
      h.hide = false;
      S.say("«قابلی نداره!» راست می‌گه، اصلاً نداشت.");
      mood(h, "sad", "shrug");
      yield* wait(1.9);
      p.flip = true;
      yield* to(p, { x: -60 }, 0.6);
      gone(S, p, false);
    },
    *کاست(S) {
      yield* take(S, "کاست", 0.5);
      S.say("کاست قدیمی! کل خیابون باهاش خوند.");
      S.cue("sing", 180, 150);
      for (let i = 0; i < 8; i++) {
        S.v.dance = 1;
        mood(S.hero, "sing", i % 2 ? "up" : "carry");
        if (i === 4) S.cue("opera", 240, 150);
        yield* wait(0.28);
      }
      S.v.dance = 0;
    },
    *اسکی(S) {
      const h = S.hero,
        x = h.x;
      yield* take(S, "اسکی", 0.5);
      S.say("اسکی روی آسفالت. جرقه‌ش قشنگ بود.");
      mood(h, "wow", "fall");
      for (let i = 0; i < 4; i++) {
        S.cue("saw", h.x, 250);
        yield* to(h, { x: x + (i + 1) * 6 }, 0.18);
      }
      h.hold = undefined;
      S.cue("thud", h.x, 250);
      mood(h, "dizzy", "kneel");
      yield* wait(1.6);
    },
    ساک: shows("ساک", "ساک سفر. خب، به همسایه گفته بود می‌ره سفر.", 2.4, "sly"),
    *تاس(S) {
      yield* take(S, "تاس", 0.4);
      const p = let_go(S);
      yield* arc(p, 92, 258, 40, 0.5, 12.56);
      S.cue("tick");
      yield* arc(p, 104, 260, 10, 0.2);
      p.rot = 0;
      S.say("جفت شیش! کاش ترافیک هم تخته‌نرد بود.");
      mood(S.hero, "happy", "up");
      yield* wait(2.1);
      gone(S, p);
    },
    *یاس(S) {
      yield* take(S, "یاس", 0.5);
      S.v.smell = 1;
      S.cue("love", 180, 180);
      mood(S.hero, "love");
      S.say("شیشه‌ها همه اومد پایین. «به‌به! یاس! چند می‌دی؟»");
      yield* wait(2.3);
      S.v.smell = 0;
    },
    کت: shows("کت", "با کت، همه فکر می‌کنن مهندسه. «مهندس، خیابون کی باز می‌شه؟»", 2.5),
    *ایست(S) {
      yield* take(S, "ایست", 0.5);
      S.hero.pose = "carry";
      S.say("ایست! همه ایستادن. یعنی… ایستاده بودن.");
      yield* wait(1.2);
      S.cue("horn");
      mood(S.hero, "sad");
      yield* wait(1.1);
    },
    استیک: shows("استیک", "استیک. آخر برجه. فقط نگاهش کرد.", 2.2, "love"),
  },
  stuck: () => ["ماشین‌ها که نمی‌رن. ولی بین‌شون جا هست، واسه یکی که چرخ به پاشه.", "اسکیت"],
  ways: [["اسکیت"]],
};

/* ---------- 7 the bakery ---------- */
const QUEUE: [string, string, number][] = [
  ["a", "father", 128],
  ["b", "woman", 168],
  ["c", "man", 206],
  ["d", "lad", 238],
];
const baker: Scene = {
  id: "fa-bakery",
  name: "نونوایی",
  letters: "سنگکر",
  intro: "نونوایی! و یه صف، که تهش خودشه.",
  won: "نون گرفت!",
  start: (S) => {
    S.hero.x = 48;
    S.others.cook = other("cook", 312, { y: 214, size: 0.9 });
    for (const [k, look, x] of QUEUE) S.others[k] = other(look, x, { face: 1 });
  },
  rest: (S) => {
    for (const [k, , x] of QUEUE) {
      Object.assign(S.others[k], { x, y: 250, face: 1, hide: !!S.did.free });
      mood(S.others[k], "fine", "stand");
    }
    mood(S.others.cook, "fine", "stand");
    S.others.cook.hold = undefined;
  },
  back: (g, _S, t) => {
    sunny(g, t);
    lane(g, 60);
    P.ground(g, "#a9a294", "#c4bdae");
    /* the window, the fire behind it */
    box(g, 268, 112, 88, 90, 3);
    done(g, "#4a2c26", 3);
    oval(g, 344, 176, 16 + Math.sin(t * 7) * 1.5, 20);
    done(g, "#ff8c32", 0);
    oval(g, 346, 182, 9, 12 + Math.sin(t * 9) * 1.5);
    done(g, "#ffe27a", 0);
    box(g, 262, 74, 100, 26, 4);
    done(g, C.redD);
    text(g, "سنگکی", 312, 93, 17, "#fff", 0);
  },
  front: (g) => {
    box(g, 262, 196, 100, 12, 2);
    done(g, C.wood);
    box(g, 268, 208, 92, 42, 0);
    done(g, "#c98f5c");
    for (const x of [286, 318]) {
      g.save();
      g.translate(x, 194);
      bread(g, 0.5);
      g.restore();
    }
  },
  words: {
    *سرنگ(S) {
      const h = S.hero;
      yield* take(S, "سرنگ", 0.6);
      mood(h, "happy");
      if (S.did.free) {
        mood(S.others.cook, "wow", "up");
        S.say("نونوا هم از سرنگ می‌ترسه. ولی نون بی‌نونوا نمی‌شه.");
        yield* wait(2.3);
        return;
      }
      S.say("«نفر بعدی کیه؟»");
      S.cue("huh", 168, 160);
      for (const [k] of QUEUE) (mood(S.others[k], "wow", "up"), (S.others[k].face = -1));
      yield* wait(1.3);
      S.say("یهو همه یادشون اومد یه کاری دارن.");
      S.cue("step");
      yield* both(...QUEUE.map(([k], i) => walk(S.others[k], i < 2 ? -50 : 420, 230)));
      for (const [k] of QUEUE) S.others[k].hide = true;
      S.did.free = true;
      yield* wait(1.1);
    },
    *سنگک(S) {
      const c = S.others.cook,
        h = S.hero;
      c.hold = "سنگک";
      mood(c, "happy", "carry");
      S.cue("get", c.x, 170);
      yield* wait(0.5);
      if (!S.did.free) {
        const p = add(S, "سنگک", 296, 184);
        c.hold = undefined;
        yield* arc(p, 250, 196, 20, 0.4);
        gone(S, p, false);
        S.others.d.hold = "سنگک";
        mood(S.others.d, "happy", "carry");
        S.say("یه سنگک داغ! واسه نفر اول. نه واسه نفر آخر.");
        mood(h, "sad", "shrug");
        yield* wait(2.4);
        S.others.d.hold = undefined;
        return;
      }
      yield* walk(h, 244);
      S.say("«یه دونه سنگک.» «فقط یه دونه؟» «فقط یه دونه.»");
      yield* wait(2);
      c.hold = undefined;
      c.pose = "reach";
      h.hold = "سنگک";
      h.pose = "carry";
      S.cue("gift", h.x + 20, 200);
      S.say("داغه! داغه! داغه! …و عجب بویی.");
      mood(h, "love", "carry");
      yield* wait(1.2);
      S.cue("bite", h.x + 12, 190);
      yield* wait(0.7);
      h.face = -1;
      yield* to(h, { x: 262 }, 0.1);
      mood(h, "happy");
      h.face = 1;
      yield* walk(h, 430, 140);
      h.hide = true;
      S.out = true;
    },
    *سنگ(S) {
      const h = S.hero;
      const p = add(S, "سنگ", 300, 180, { s: 0.45 });
      yield* arc(p, h.x + 12, 204, 90, 0.7, 9);
      S.cue("ouch", h.x + 12, 204);
      mood(h, "dizzy", "hop");
      S.say("سنگ داغ! از زیر یه سنگک در رفته بود.");
      yield* arc(p, h.x + 30, 248, 20, 0.3);
      yield* wait(1.9);
      gone(S, p);
    },
    *سگ(S) {
      const p = add(S, "سگ", -40, 250);
      yield* to(p, { x: 14 }, 0.6, even);
      S.cue("bark", 20, 220);
      S.hero.face = -1;
      mood(S.hero, "love", "stand");
      S.say("یه سگ. رفت ته صف وایساد. باادب.");
      yield* wait(2.1);
      p.flip = true;
      yield* to(p, { x: -50 }, 0.6, even);
      gone(S, p, false);
    },
    *رنگ(S) {
      yield* take(S, "رنگ", 0.5);
      S.hero.pose = "kneel";
      S.say("رو زمین نوشت «اول صف». خودش وایساد روش. نگرفت.");
      S.cue("squish", 66, 250);
      yield* wait(2.5);
    },
    *سنگر(S) {
      const h = S.hero,
        p = add(S, "سنگر", 76, -20);
      yield* to(p, { y: 252 }, 0.5, bounce);
      S.cue("thud", 76, 250);
      mood(h, "sly", "kneel");
      yield* wait(0.5);
      yield* guest(S, "late", 22, -40);
      S.say("تا اون سنگر گرفت، یکی دیگه جاش رو تو صف گرفت.");
      yield* wait(2.1);
      gone(S, p);
      yield* leave(S, -50);
    },
    *کرگس(S) {
      const p = add(S, "کرگس", 420, 40, { flip: true });
      /* on the hat of the man right before him */
      yield* to(p, { x: 124, y: 181 }, 0.9);
      S.cue("beast");
      S.say("کرگس نشست رو کلاه نفر جلویی. یعنی خیلی طول می‌کشه.");
      mood(S.hero, "wow", "stand");
      yield* wait(2.3);
      yield* to(p, { x: -50, y: 0 }, 0.8);
      gone(S, p, false);
    },
    *نرگس(S) {
      if (S.did.free) {
        const c = S.others.cook;
        yield* gives(S, "نرگس", 244, c, "گل نرگس داد به نونوا. بنده خدا عطسه‌ش گرفت.", 1);
        S.cue("honk", c.x, 170);
        S.shake = 5;
        mood(c, "dizzy", "up");
        yield* wait(1.3);
        return;
      }
      yield* gives(S, "نرگس", 96, S.others.a, "گل نرگس! «مرسی پسرم. ولی نوبتم رو نمی‌دم.»", 2.3);
    },
    *کنگر(S) {
      const h = S.hero;
      yield* take(S, "کنگر", 0.4);
      for (let i = 0; i < 2; i++) {
        S.cue("bite", h.x + 12, 196);
        yield* wait(0.3);
      }
      h.hold = undefined;
      const p = add(S, "ANCHOR", h.x + 26, -30);
      yield* to(p, { y: 232 }, 0.4, drop);
      S.shake = 14;
      S.cue("thud", p.x, 250);
      mood(h, "wow", "hop");
      S.say("کنگر خورد، لنگر انداخت. حالا دیگه هیچ‌جا نمی‌ره.");
      yield* wait(2.3);
      gone(S, p);
    },
    *رگ(S) {
      const h = S.hero;
      h.tint = "#ff5c49";
      mood(h, "angry", "up");
      S.cue("huh", h.x, 160);
      S.say("رگ گردنش زد بیرون: «آقا! صف! صف!» کسی برنگشت.");
      yield* wait(2.4);
      h.tint = undefined;
    },
  },
  stuck: (S) =>
    S.did.free
      ? ["صف خالی شد! حالا فقط مونده همون که واسه‌ش اومده بود.", "سنگک"]
      : ["همه‌ی این آدم‌ها از بچگی از یه چیز می‌ترسن. یه سوزن هم داره.", "سرنگ"],
  ways: [["سرنگ", "سنگک"]],
};

/* ---------- 8 the man with the list ---------- */
const lion = (g: G, x: number, y: number, t: number, face: number) => {
  const s = Math.sin(t * 13) * 4;
  g.save();
  g.translate(x, y);
  g.scale(face, 1);
  for (const q of [-24, -16, 14, 22]) line(g, [q, -18, q + s * (q % 4 ? 1 : -1), 0], C.ink, 6);
  curve(g, "M-30 -28C-46 -30 -46 -48 -38 -52", 0, 0, null, 4);
  oval(g, -39, -54, 5);
  done(g, "#a8622c", 2);
  oval(g, -2, -26, 30, 15);
  done(g, "#f0b04a");
  g.translate(28, -44);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    oval(g, Math.cos(a) * 17, Math.sin(a) * 17, 8);
    done(g, "#a8622c", 2);
  }
  oval(g, 0, 0, 17, 16);
  done(g, "#f7c873");
  for (const q of [-4, 8]) {
    oval(g, q, -3, 2);
    done(g, C.ink, 0);
    line(g, [q - 4, q < 0 ? -9 : -6, q + 4, q < 0 ? -6 : -9], C.ink, 2);
  }
  poly(g, [0, 2, 7, 2, 3.5, 6]);
  done(g, C.ink, 0);
  oval(g, 3, 10, 7, 4 + Math.sin(t * 20));
  done(g, "#8f2b3a", 1.8);
  g.restore();
};
const tap = (g: G, x: number, y: number, t: number) => {
  rod(g, [x - 30, y, x, y, x, y + 10], C.ironL, 6);
  rod(g, [x - 8, y - 4, x - 8, y - 13], C.ironL, 3.4);
  rod(g, [x - 16, y - 14, x, y - 14], C.red, 4);
  const k = (t * 1.3) % 1;
  oval(g, x, y + 18 + k * k * 70, 2.6, 4);
  done(g, C.water, 1.4);
};
const fees: Scene = {
  id: "fa-fees",
  name: "مدیر ساختمون",
  letters: "شیرینی",
  intro: "دم در خونه، مدیر ساختمون. با لیست شارژِ عقب‌افتاده.",
  won: "رد شد!",
  start: (S) => {
    S.hero.x = 56;
    S.others.boss = other("bare", 232, { pose: "folded" });
  },
  rest: (S) => {
    Object.assign(S.others.boss, { x: 232, face: -1, hold: undefined });
    mood(S.others.boss, "angry", "folded");
    S.v.lion = 0;
  },
  back: (g, S, t) => {
    P.night(g, 250, "#3a3f7c", "#f0a07a");
    P.bricks(g, "#c9b79c", "#bfac90", 90, 30, 270, 220);
    g.strokeStyle = C.ink;
    g.lineWidth = 3;
    g.strokeRect(90, 30, 280, 220);
    for (let k = 0; k < 2; k++)
      for (let i = 0; i < 4; i++) {
        box(g, 110 + i * 64, 44 + k * 44, 34, 28, 2);
        done(g, (i + k) % 3 ? "#5b6a94" : "#ffe9a8");
      }
    P.ground(g, "#8d8a92", "#a6a3ab");
    P.door(g, 318, S.v.door ?? 0, "iron", 250, 106);
    /* the list */
    box(g, 142, 150, 36, 48, 2);
    done(g, C.cream);
    text(g, "شارژ", 160, 164, 11, C.redD, 0);
    for (let i = 0; i < 4; i++) line(g, [148, 172 + i * 6, 172 - (i % 2) * 8, 172 + i * 6], C.iron, 1.8);
    if (S.did.tap) tap(g, 120, 176, t);
  },
  front: (g, S, t) => {
    if (S.v.lion) lion(g, S.v.lx, 250, t, 1);
  },
  words: {
    *شیرینی(S) {
      const b = S.others.boss;
      yield* take(S, "شیرینی", 0.6);
      yield* walk(S.hero, 194);
      S.hero.pose = "reach";
      mood(b, "love", "carry");
      b.hold = "شیرینی";
      S.hero.hold = undefined;
      S.cue("talk", b.x, 150);
      S.say("«به‌به! به چه مناسبت؟» دهنش پره. دیگه چیزی نمی‌پرسه.");
      for (let i = 0; i < 3; i++) {
        S.cue("bite", b.x - 14, 190);
        yield* wait(0.7);
      }
      yield* creep(S, 272);
      S.cue("creak");
      yield* open(S);
      yield* through(S, 318);
    },
    *شیر(S) {
      const h = S.hero,
        b = S.others.boss;
      if (!S.did.milk) {
        yield* take(S, "شیر", 0.5);
        for (let i = 0; i < 3; i++) {
          S.cue("bite", h.x + 12, 196);
          yield* wait(0.25);
        }
        S.did.milk = true;
        mood(h, "happy");
        S.say("شیر! خورد. ولی شیر که فقط خوردنی نیست…");
        yield* wait(2.2);
        return;
      }
      if (!S.did.tap) {
        S.did.tap = true;
        S.cue("clank", 120, 176);
        mood(h, "wow", "up");
        yield* wait(0.5);
        S.cue("drip", 120, 190);
        mood(b, "angry", "up");
        S.say("این یکی شیر آبه! چکه هم می‌کنه. یه شیر دیگه مونده…");
        yield* wait(2.5);
        return;
      }
      Object.assign(S.v, { lion: 1, lx: -60 });
      S.cue("roar");
      S.shake = 12;
      mood(h, "wow", "up");
      mood(b, "wow", "up");
      yield* to(S.v, { lx: 118 }, 1);
      S.cue("roar");
      S.shake = 10;
      S.say("این دیگه از اون شیرهاست!");
      yield* wait(1);
      S.cue("step");
      yield* both(walk(b, 440, 230), to(S.v, { lx: 430 }, 1.7, even));
      b.hide = true;
      S.v.lion = 0;
      S.say("شارژ این ماه بخشیده شد.");
      mood(h, "happy", "up");
      yield* wait(1.5);
      S.cue("creak");
      yield* open(S);
      yield* through(S, 318);
    },
    *ریش(S) {
      const h = S.hero;
      yield* take(S, "ریش", 0.4);
      h.hold = undefined;
      h.wear = "ریش";
      S.cue("pop", h.x, 184);
      yield* walk(h, 178, 80);
      mood(S.others.boss, "sly", "folded");
      S.say("«شما؟ مهمونید؟ شارژ مهمون جداست.»");
      S.cue("talk", 232, 150);
      yield* wait(2.3);
      h.wear = undefined;
    },
    *نیش(S) {
      const b = S.others.boss,
        p = add(S, "نیش", 20, 120);
      yield* arc(p, b.x, 150, -30, 0.9);
      S.cue("ouch", b.x, 170);
      mood(b, "dizzy", "hop");
      S.say("مدیر نیش خورد. حالا زبونش هم نیش‌دارتر شد.");
      yield* wait(1.9);
      yield* to(p, { x: 400, y: 60 }, 0.7);
      gone(S, p, false);
    },
    *نی(S) {
      const b = S.others.boss;
      yield* take(S, "نی", 0.4);
      mood(S.hero, "sing", "carry");
      S.cue("whistle", S.hero.x + 20, 190);
      S.cue("sing", S.hero.x + 20, 190);
      yield* wait(1);
      mood(b, "sad", "kneel");
      S.cue("drip", b.x - 8, 190);
      S.say("نی زد. مدیر زد زیر گریه. شارژ سر جاش موند.");
      yield* wait(2.3);
    },
    *شن(S) {
      const p = add(S, "شن", 118, -20, { s: 1.5 });
      yield* to(p, { y: 232 }, 0.5, drop);
      S.cue("dig", 118, 245);
      mood(S.others.boss, "angry", "up");
      S.cue("huh", 232, 150);
      S.say("یه بار شن! «بنایی بی‌اجازه؟! اون هم این وقت شب؟!»");
      yield* wait(2.5);
      gone(S, p);
    },
  },
  stuck: (S) =>
    S.did.tap
      ? ["یکی خوردنیه، یکی چکه می‌کنه… معنی سومش یال داره.", "شیر"]
      : S.did.milk
        ? ["یه کلمه، سه تا معنی. این تازه اولیش بود.", "شیر"]
        : ["دست خالی که نمی‌شه. یه چیزی از قنادی که دهنش پر شه.", "شیرینی"],
  ways: [["شیرینی"], ["شیر", "شیر", "شیر"]],
};

/* ---------- 9 the broken lift ---------- */
const lift: Scene = {
  id: "fa-lift",
  name: "آسانسور",
  letters: "بادکنک",
  intro: "طبقه‌ی پنجم. آسانسور خرابه. «موقتاً»، از عید پارسال.",
  won: "طبقه‌ی پنجم!",
  start: (S) => {
    S.hero.x = 70;
  },
  rest: (S) => {
    S.v.wind = S.v.fly = 0;
  },
  back: (g, S, t) => {
    P.room(g, "#a9b7c9", "#9fadc0", "#6f7486", "#8b90a2");
    /* open all the way up */
    box(g, 30, P.TOP, 88, 330 - P.TOP - 88, 0);
    g.fillStyle = "#3a3f7c";
    g.fillRect(34, P.TOP, 80, 74 - P.TOP);
    g.fillStyle = "#fff";
    for (let i = 0; i < 40; i++) g.fillRect(36 + spot(i, 3) * 74, 70 - spot(i, 5) * 440, 2, 2);
    line(g, [34, P.TOP, 34, 74, 114, 74, 114, P.TOP], C.ink, 3);
    /* the lift */
    box(g, 168, 126, 82, 124, 3);
    done(g, "#6d6a92", 3);
    for (const x of [172, 210]) (box(g, x, 132, 36, 118, 0), done(g, "#b9bdd0", 2));
    g.save();
    g.translate(209, 186);
    g.rotate(-0.08);
    box(g, -32, -14, 64, 27, 2);
    done(g, C.cream);
    text(g, "خراب است", 0, 4, 14, C.redD, 0);
    g.restore();
    box(g, 190, 108, 38, 14, 3);
    done(g, C.ink, 0);
    text(g, "۵", 209, 119, 12, C.red, 0);
    /* the stairs: far too many */
    for (let i = 0; i < 9; i++) {
      box(g, 274 + i * 12, 242 - i * 14, 110, 14, 0);
      done(g, i % 2 ? "#d8d4e4" : "#c4c1d0", 2);
    }
    if (S.did.string && !S.v.fly) curve(g, "M0 0C-10 -10 4 -18 12 -8C18 2 30 -6 26 -14", 92, 249, null, 3, "#4c8f45");
    const w = S.v.wind ?? 0;
    if (w)
      for (let i = 0; i < 7; i++) {
        const x = ((spot(i, 3) * 460 + t * 420) % 480) - 80;
        line(g, [x, 110 + i * 19, x + 50, 110 + i * 19], "rgba(255,255,255,.8)", 3);
      }
  },
  words: {
    *بند(S) {
      yield* take(S, "بند", 0.5);
      if (S.did.string) {
        S.say("یه بند دیگه. با دو تا بند هم آسانسور راه نمی‌افته.");
        yield* wait(2.1);
        return;
      }
      S.hero.hold = undefined;
      S.hero.pose = "kneel";
      S.cue("tick");
      yield* wait(0.5);
      S.did.string = true;
      S.say("یه بند محکم. حالا فقط یه چیزی می‌خواد که بره بالا.");
      mood(S.hero, "sly", "stand");
      yield* wait(2.1);
    },
    *بادکنک(S) {
      const h = S.hero;
      yield* take(S, "بادکنک", 0.6);
      if (!S.did.string) {
        const p = let_go(S);
        h.pose = "up";
        mood(h, "wow");
        S.cue("slide");
        S.say("پرید! بند نداشت که نگهش داره.");
        yield* to(p, { x: 84, y: -90 }, 1.6, drop);
        gone(S, p, false);
        mood(h, "sad", "shrug");
        yield* wait(1);
        return;
      }
      h.hold = undefined;
      S.v.fly = 1;
      mood(h, "happy", "up");
      const all = [-16, 0, 16].map((x, i) => add(S, "بادکنک", h.x + x + 6, h.y - 104 - (i % 2) * 14));
      S.cue("pop", h.x, 140);
      S.say("بند رو بست. گرفتش. رفت!");
      yield* wait(1.2);
      S.cue("whistle");
      const up = (y: number, sec: number) =>
        both(to(h, { y: h.y - y }, sec), ...all.map((p) => to(p, { y: p.y - y }, sec)));
      yield* up(40, 0.9);
      S.say("طبقه‌ی دوم… سوم… سلام به همسایه‌ی چهارم…");
      yield* up(290, 2.6);
      h.hide = true;
      S.out = true;
    },
    *باد(S) {
      S.v.wind = 1;
      S.cue("whoosh");
      mood(S.hero, "wow", "fall");
      const p = add(S, "LIST", 20, 120);
      S.say("چه بادی! لیست شارژ رو برد. حیف. واقعاً حیف.");
      yield* both(arc(p, 420, 60, 40, 1.5, 9), to(S.hero, { rot: -0.25 }, 0.4));
      gone(S, p, false);
      S.v.wind = 0;
      yield* to(S.hero, { rot: 0 }, 0.2);
      mood(S.hero, "sly", "stand");
      yield* wait(0.8);
    },
    بانک: (S) => lands(S, "بانک", 142, "«وام آسانسور؟ حتماً! فقط سه تا ضامن بیار.»", 2.4),
    *باند(S) {
      const h = S.hero;
      yield* take(S, "باند", 0.3);
      h.hold = undefined;
      h.wear = "باند";
      S.cue("pop", h.x, 180);
      mood(h, "sad", "stand");
      S.say("باندپیچی کرد. هنوز نیفتاده، ولی پله‌ها رو دیده.");
      yield* wait(2.3);
      h.wear = undefined;
    },
    *کبک(S) {
      yield* take(S, "کبک", 0.4);
      const p = let_go(S);
      yield* arc(p, 122, 250, 14, 0.35);
      S.cue("beast");
      S.say("«قوقولی‌قو!» کبکش خروس می‌خونه. یکی خوشحاله لااقل.");
      yield* wait(2.3);
      yield* to(p, { x: 410 }, 1.3, even);
      gone(S, p, false);
    },
    *کک(S) {
      const h = S.hero;
      S.cue("itch");
      S.say("کک افتاد به جونش! تا طبقه‌ی اول پرید. فقط خود کک.");
      for (let i = 0; i < 9; i++) {
        mood(h, i % 2 ? "dizzy" : "wow", i % 2 ? "up" : "hop");
        yield* wait(0.24);
      }
    },
    دکان: (S) => lands(S, "دکان", 142, "یه دکان. روش نوشته: «نسیه؟ فردا بیا.»", 2.2),
    *دنبک(S) {
      const h = S.hero;
      yield* take(S, "دنبک", 0.3);
      S.say("دنبک زد. طبقه‌ی سوم هم با دسته‌جارو ضرب گرفت.");
      for (let i = 0; i < 9; i++) {
        S.cue(i % 3 === 2 ? "tick" : "thud", h.x + 20, 205);
        h.pose = i % 2 ? "carry" : "reach";
        mood(h, "happy");
        if (i % 3 === 2) S.shake = 4;
        yield* wait(0.26);
      }
    },
  },
  stuck: (S) =>
    S.did.string
      ? ["بند داره. حالا یه چیزی می‌خواد که بره بالا، مال جشن تولد.", "بادکنک"]
      : ["پله نه. باید پرواز کنه. ولی اول یه چیزی واسه بستن می‌خواد.", "بند"],
  ways: [["بند", "بادکنک"]],
};

/* ---------- 10 at the table ---------- */
const table: Scene = {
  id: "fa-table",
  name: "سر سفره",
  letters: "نمکدان",
  intro: "رسید! همه منتظرن. فقط نون رو… تو راه خورد. یه ذره، یه ذره.",
  won: "نون رسید!",
  done: "سی ثانیه بعد. مامان: «کمه! بدو یکی دیگه بگیر!»",
  start: (S) => {
    S.hero.x = 48;
    S.others.mum = other("aunt", 122);
    S.others.dad = other("father", 202, { face: 1, pose: "sit" });
    S.others.kid = other("lad", 262, { face: 1, pose: "sit" });
    S.others.aunt = other("woman", 324, { pose: "sit" });
  },
  rest: (S) => {
    Object.assign(S.others.mum, { x: 122, face: -1, hold: undefined });
    mood(S.others.mum, "fine", "folded");
    for (const k of ["dad", "kid", "aunt"]) mood(S.others[k], "fine", "sit");
    S.v.lasso = S.v.bread = 0;
  },
  back: (g) => {
    P.room(g, "#e9c79a", "#e2bd8c", "#b98a5c", "#d0a274");
    P.window_(g, 64, 112, 66, 54);
    P.door(g, 20, 0, "wood", 250, 122);
    lamp(g, 252, 70);
  },
  front: (g, S) => {
    /* the cloth on the floor, in front of everybody */
    poly(g, [172, 254, 346, 254, 366, 284, 152, 284]);
    done(g, C.cream);
    line(g, [172, 258, 346, 258], C.red, 2.4);
    line(g, [158, 280, 360, 280], C.red, 2.4);
    for (const [x, c] of [
      [188, "#f4d196"],
      [330, "#6fb85c"],
    ] as [number, string][]) {
      oval(g, x, 269, 15, 5.5);
      done(g, "#fff", 2);
      oval(g, x, 267, 10, 3.4);
      done(g, c, 0);
    }
    /* the empty place in the middle */
    if (S.v.bread)
      for (const [x, y] of [
        [232, 268],
        [268, 272],
      ]) {
        g.save();
        g.translate(x, y);
        bread(g, 0.7 * S.v.bread);
        g.restore();
      }
    else {
      g.setLineDash([5, 5]);
      oval(g, 254, 269, 34, 8);
      g.strokeStyle = "rgba(35,18,59,.45)";
      g.lineWidth = 2;
      g.stroke();
      g.setLineDash([]);
    }
  },
  words: {
    *نان(S) {
      const h = S.hero,
        m = S.others.mum;
      yield* take(S, "نان", 0.7);
      mood(h, "wow", "carry");
      S.say("نان. سه تا حرف. از صبح فقط همین رو می‌خواست.");
      S.cue("lit", h.x + 20, 190);
      yield* wait(2.2);
      yield* walk(m, 158, 110);
      m.face = -1;
      const p = let_go(S);
      S.cue("whoosh");
      yield* arc(p, 250, 264, 90, 0.8, 6.28);
      gone(S, p, false);
      S.v.bread = 1;
      S.cue("yay", 250, 230);
      for (const k of ["dad", "kid", "aunt"]) mood(S.others[k], "happy", "up");
      mood(m, "love", "up");
      S.say("«نون اومد! نون اومد!»");
      mood(h, "happy", "up");
      yield* wait(1.7);
      for (const k of ["dad", "kid", "aunt"]) S.others[k].pose = "sit";
      S.cue("bite", 232, 262);
      yield* wait(0.3);
      S.cue("bite", 268, 262);
      yield* to(S.v, { bread: 0.35 }, 0.6);
      yield* wait(0.5);
      S.out = true;
    },
    *نمک(S) {
      const m = S.others.mum;
      yield* take(S, "نمک", 0.5);
      S.hero.mood = "sly";
      yield* wait(0.4);
      mood(m, "angry", "shrug");
      S.cue("talk", m.x, 160);
      S.say("مامان: «خیلی بانمکی! ولی این که نون نمی‌شه.»");
      yield* wait(1.2);
      mood(S.hero, "sad");
      yield* wait(1.1);
    },
    *نمکدان(S) {
      yield* gives(S, "نمکدان", 88, S.others.mum, "«نمکدون که سر سفره‌ست! گفتم نون! نــون!»", 2.3);
    },
    *دامن(S) {
      const h = S.hero;
      yield* take(S, "دامن", 0.3);
      h.hold = undefined;
      h.wear = "دامن";
      S.cue("pop", h.x, 210);
      S.say("دامن! چرخ زد. خاله: «از کجا خریدی؟»");
      for (let i = 0; i < 8; i++) {
        h.face = -h.face;
        mood(h, "happy", "up");
        yield* wait(0.15);
      }
      h.face = 1;
      mood(S.others.aunt, "love", "up");
      yield* wait(1.1);
      h.wear = undefined;
    },
    *دام(S) {
      const h = S.hero;
      yield* take(S, "دام", 0.5);
      const p = let_go(S);
      yield* to(p, { y: 240 }, 0.2, drop);
      yield* wait(0.3);
      S.cue("clank", p.x, 240);
      mood(h, "dizzy", "hop");
      S.say("دام! خودش پهن کرد، خودش افتاد توش.");
      yield* wait(2);
      gone(S, p);
    },
    *کمد(S) {
      const h = S.hero,
        p = add(S, "کمد", 52, -20);
      yield* to(p, { y: 252 }, 0.5, bounce);
      S.cue("thud", 52, 250);
      h.hide = true;
      S.say("تو کمد قایم شد.");
      yield* wait(1.2);
      yield* walk(S.others.mum, 96, 80);
      S.cue("tick");
      mood(S.others.mum, "sly", "reach");
      S.say("مامان: «بیا بیرون. بوی نون می‌دی.»");
      yield* wait(2);
      h.hide = false;
      gone(S, p);
      mood(h, "sad", "shrug");
      yield* walk(S.others.mum, 122, 90);
    },
    *کمان(S) {
      const h = S.hero;
      yield* take(S, "کمان", 0.5);
      const p = add(S, "arrow", h.x + 26, 205);
      S.cue("whoosh");
      S.say("مثل آرش! تیرش تا خود نونوایی رفت. نون نیاورد.");
      yield* arc(p, 430, 70, 50, 0.9);
      gone(S, p, false);
      mood(h, "sad", "shrug");
      h.hold = undefined;
      yield* wait(1.5);
    },
    *کمند(S) {
      const h = S.hero;
      yield* take(S, "کمند", 0.4);
      const p = let_go(S);
      S.cue("whoosh");
      yield* arc(p, 196, 168, 50, 0.6, 9);
      const hat = add(S, "old hat", 202, 170);
      S.others.dad.look = "bald";
      mood(S.others.dad, "angry", "up");
      yield* both(arc(p, h.x + 22, 210, 30, 0.5), arc(hat, h.x + 22, 206, 30, 0.5));
      S.cue("huh", 202, 150);
      S.say("کمند انداخت. کلاه بابابزرگ رو گرفت. نون که سر نداره.");
      yield* wait(2.3);
      gone(S, p);
      yield* arc(hat, 202, 170, 40, 0.5);
      gone(S, hat, false);
      S.others.dad.look = "father";
    },
    *مانکن(S) {
      const h = S.hero,
        p = add(S, "مانکن", h.x, 250);
      S.cue("pop", h.x, 190);
      h.x -= 26;
      mood(h, "sly", "sneak");
      yield* walk(S.others.mum, 96, 80);
      mood(S.others.mum, "angry", "up");
      S.say("مانکن رو گذاشت جای خودش. «چرا جواب نمی‌دی؟ نون کو؟»");
      yield* wait(2.4);
      gone(S, p);
      yield* walk(S.others.mum, 122, 90);
    },
    *نمد(S) {
      yield* take(S, "نمد", 0.5);
      mood(S.others.dad, "happy", "up");
      S.say("بابابزرگ: «از این نمد یه کلاه هم به من می‌رسه؟»");
      S.cue("talk", 202, 180);
      yield* wait(2.3);
    },
    دکان: (S) => lands(S, "دکان", 96, "یه دکان. بسته‌ست. «رفتم نون بگیرم، برمی‌گردم.»", 2.3, { s: 0.9 }),
  },
  stuck: () => ["همون که از صبح دنبالشه. رو کاغذ سه تا حرفه.", "نان"],
  ways: [["نان"]],
};
export const chapters: { title: string; blurb: string; levels: Scene[] }[] = [
  { title: "فقط یه نون", blurb: "هر چی بنویسی، واقعی می‌شه.", levels: [home1, shoes, yard, gate] },
  { title: "راه دراز نونوایی", blurb: "بعضی کلمه‌ها دو تا معنی دارن.", levels: [football, jam, baker] },
  { title: "تا طبقه‌ی پنجم", blurb: "نون داغه. خونه نزدیکه. تقریباً.", levels: [fees, lift, table] },
];
export const levels = chapters.flatMap((c) => c.levels);
