// Nowruz at home, scenes 11 to 15: cleaning, the goldfish, the table, the moment itself, and the first visit.
import { box, C, curve, done, line, oval, poly, rod } from "../../spell-your-way-out/src/art.ts";
import type { Body, G } from "../../spell-your-way-out/src/art.ts";
import { thing } from "../../spell-your-way-out/src/figures.ts";
import { creep, lamp, off, open, other, through } from "../../spell-your-way-out/src/moves.ts";
import type { Do, Scene } from "../../spell-your-way-out/src/moves.ts";
import * as P from "../../spell-your-way-out/src/places.ts";
import {
  add,
  arc,
  both,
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
import { THINGS as ALL } from "../../spell-your-way-out/src/things.ts";
import { carpet, gives, lands, lane, morning, sunny } from "./home.ts";
/* what only a scene brings in: nobody can spell it */
const bowl = (g: G, t: number) => {
  oval(g, 0, 0, 15, 13);
  done(g, "rgba(200,236,255,.75)");
  curve(g, "M-13 -3C-8 -1 8 -5 13 -3C14 12 -14 12 -13 -3Z", 0, 0, "#8fd0f5", 0);
  const x = Math.sin(t * 2) * 4;
  poly(g, [x - 5, 2, x - 11, -2, x - 11, 6]);
  done(g, C.red, 1.2);
  oval(g, x, 2, 6, 3.6);
  done(g, C.red, 1.4);
  oval(g, 0, -12, 9, 2.6);
  done(g, "#dff1fa", 1.8);
};
ALL.bowl = { kind: "look", say: "تنگ ماهی.", draw: bowl };
const home = (g: G) => P.room(g, "#e9c79a", "#e2bd8c", "#b98a5c", "#d0a274");
/** Somebody says it, and it sounds like it. */
function* talk(S: Stage, who: Body, text: string, sec: number): Script {
  S.cue("talk", who.x, who.y - 70);
  S.say(text);
  yield* wait(sec);
}

/* ---------- 11 spring cleaning ---------- */
const dust: Scene = {
  id: "fa-dust",
  name: "خونه‌تکونی",
  letters: "پردهس",
  intro: "خونه‌تکونی! مامان هر کی رو ببینه، یه کار بهش می‌ده. یواش برو.",
  won: "قسر در رفت!",
  start: (S) => {
    S.hero.x = 74;
    S.others.mum = other("aunt", 244, { pose: "folded" });
  },
  rest: (S) => {
    Object.assign(S.others.mum, { x: 244, face: -1, hold: undefined });
    mood(S.others.mum, "fine", "folded");
    S.v.mud = 0;
  },
  back: (g, S) => {
    home(g);
    morning(g, 64, 112, 66, 54);
    P.door(g, 318, S.v.door ?? 0, "wood", 250, 122, "#bfe6fb");
    /* the ladder, the bucket and the carpet that waits for the roof */
    rod(g, [136, 249, 150, 120], C.woodL, 4);
    rod(g, [172, 249, 158, 120], C.woodL, 4);
    for (let i = 0; i < 5; i++) line(g, [139 + i * 2.4, 228 - i * 23, 169 - i * 2.4, 228 - i * 23], C.wood, 3.4);
    box(g, 14, 232, 46, 17, 8);
    done(g, "#a8323c");
    oval(g, 60, 240.5, 5, 8.5);
    done(g, "#d8616a", 2);
    oval(g, 60, 240.5, 2, 4);
    done(g, "#a8323c", 0);
    curve(g, "M-12 -20H12L9 0H-9Z", 196, 250, C.blue);
    for (const [x, r] of [
      [-6, 5],
      [2, 6],
      [8, 4],
    ]) {
      oval(g, 196 + x, 229, r);
      done(g, "#fff", 1.6);
    }
    for (let i = 0; i < 6; i++)
      if ((S.v.mud ?? 0) > i) {
        oval(g, 78 + i * 24, i % 2 ? 262 : 267, 7, 3.4);
        done(g, "#6b4128", 0);
      }
  },
  words: {
    *پدر(S) {
      const m = S.others.mum;
      yield* guest(S, "baba", 132, -50);
      const b = S.others.guest;
      mood(b, "happy", "carry");
      S.say("پدر! با زیرشلواری. با خیال راحت. تا همین الان.");
      yield* wait(1.9);
      m.face = -1;
      mood(m, "happy", "up");
      yield* talk(S, m, "«چه خوب شد اومدی! کمد رو بکش اون‌ور!»", 0.8);
      mood(b, "wow", "shrug");
      yield* both(walk(m, 166, 90), wait(1));
      mood(m, "happy", "reach");
      mood(b, "sad", "kneel");
      S.cue("dig", 140, 230);
      yield* creep(S, 268);
      S.cue("creak");
      yield* open(S);
      yield* through(S, 318);
    },
    *در(S) {
      const m = S.others.mum;
      yield* creep(S, 196);
      m.face = -1;
      mood(m, "wow", "up");
      mood(S.hero, "wow", "up");
      yield* talk(S, m, "«داری می‌ری دم در؟ پس دستگیره‌ش رو هم برق بنداز!»", 2.3);
      mood(S.hero, "sad", "shrug");
      yield* wait(0.5);
    },
    *پر(S) {
      const m = S.others.mum;
      yield* take(S, "پر", 0.5);
      for (let i = 0; i < 4; i++) {
        S.cue("itch", S.hero.x + 20, 200);
        S.hero.pose = i % 2 ? "carry" : "reach";
        yield* wait(0.18);
      }
      mood(m, "happy", "up");
      yield* talk(S, m, "«آفرین! گردگیر هم که داری. اول بالای کمدها!»", 2.1);
    },
    *پرده(S) {
      const h = S.hero,
        m = S.others.mum,
        p = add(S, "پرده", h.x, 60, { s: 1.9 });
      yield* to(p, { y: 214 }, 0.5, drop);
      S.cue("whoosh", h.x, 200);
      h.hide = true;
      S.say("پشت پرده قایم شد. ولی کی گولش رو می‌خوره؟");
      yield* wait(1.3);
      yield* walk(m, 120, 130);
      mood(m, "sly", "reach");
      yield* talk(S, m, "«حالا که اون پشتی، بازش کن بشورم!»", 1.5);
      h.hide = false;
      mood(h, "sad", "shrug");
      gone(S, p);
      yield* wait(0.7);
      yield* walk(m, 244, 150);
    },
    *پسر(S) {
      const m = S.others.mum;
      const b = (S.others.guest = other("lad", -40, { face: 1, mood: "happy" }));
      S.say("پسر همسایه! با کفش گلی، دنبال توپش.");
      yield* both(walk(b, 210, 190), to(S.v, { mud: 6 }, 1.3, even));
      yield* walk(b, -40, 260);
      S.others.guest.hide = true;
      mood(m, "angry", "up");
      mood(S.hero, "wow", "up");
      yield* talk(S, m, "«این جای پای کیه؟!» حالا بیا و ثابت کن کار اون نبوده.", 1.9);
      S.v.mud = 0;
      delete S.others.guest;
    },
    *سپر(S) {
      const m = S.others.mum;
      yield* take(S, "سپر", 0.4);
      mood(S.hero, "sly", "carry");
      S.cue("clank", S.hero.x + 20, 200);
      S.say("سپر گرفت جلوش. حالا هر چی می‌خواد بگه!");
      yield* wait(1.5);
      mood(m, "love", "up");
      yield* talk(S, m, "«عه، سینی! پیداش کردی؟ برقش بنداز!»", 1.9);
    },
    *دسر(S) {
      const m = S.others.mum;
      yield* take(S, "دسر", 0.5);
      mood(S.hero, "love", "carry");
      yield* wait(0.5);
      yield* walk(m, 122, 170);
      m.hold = S.hero.hold;
      S.hero.hold = undefined;
      mood(m, "sly", "carry");
      mood(S.hero, "sad", "shrug");
      yield* talk(S, m, "«دسر؟ به‌به! باشه بعد از شیشه‌ها، فرش‌ها و زیرزمین.»", 2.3);
      m.hold = undefined;
      yield* walk(m, 244, 170);
    },
    *سد(S) {
      const m = S.others.mum,
        p = add(S, "سد", 158, -40, { back: true });
      yield* to(p, { y: 250 }, 0.5, drop);
      S.shake = 9;
      S.cue("thud", 158, 250);
      mood(S.hero, "happy", "up");
      yield* wait(0.5);
      mood(m, "angry", "reach");
      yield* talk(S, m, "یه سد بین خودش و کار. «این طرفش هم لک داره!»", 2.2);
      gone(S, p);
    },
  },
  stuck: () => ["مامان یکی دیگه رو لازم داره. همون که اون اتاق داره چایی می‌خوره.", "پدر"],
  ways: [["پدر"]],
};

/* ---------- 12 the cat and the goldfish ---------- */
const CAT = 196;
const cat: Scene = {
  id: "fa-cat",
  name: "ماهی قرمز",
  letters: "گربه",
  intro: "ماهی قرمزِ سفره‌ی عید! یکی از صبح جلوش نشسته و پلک نمی‌زنه.",
  won: "ماهی سالمه!",
  start: (S) => {
    S.hero.x = 74;
    S.v.cat = CAT;
    S.v.look = 1;
    S.v.fish = 1;
  },
  rest: (S) => Object.assign(S.v, { cat: CAT, look: 1, hop: 0, fish: 1 }),
  back: (g, S, t) => {
    home(g);
    morning(g, 64, 112, 66, 54);
    P.door(g, 322, S.v.door ?? 0, "wood", 250, 122, "#ffe9a8");
    carpet(g, 40, 200);
    for (const q of [-13, 13]) rod(g, [246 + q, 222, 246 + q * 1.1, 249], C.wood, 4);
    box(g, 226, 216, 40, 7, 2);
    done(g, C.wood);
    if (S.v.fish) {
      g.save();
      g.translate(246, 203);
      bowl(g, t);
      g.restore();
    }
    thing(g, "CAT", S.v.cat, 250 - (S.v.hop ? Math.abs(Math.sin(t * 11)) * 14 : 0), t, 1, 0, S.v.look < 0);
  },
  words: {
    *گره(S) {
      const h = S.hero;
      yield* take(S, "گره", 0.5);
      const p = let_go(S);
      yield* arc(p, 162, 240, 30, 0.45);
      S.v.look = -1;
      S.cue("huh", CAT, 210);
      S.say("یه گلوله کاموا، سرش یه گره. یه گوش تکون خورد.");
      for (let i = 0; i < 4; i++) yield* to(p, { x: i % 2 ? 164 : 148 }, 0.24);
      S.v.hop = 1;
      S.cue("beast", CAT, 220);
      yield* wait(0.3);
      S.say("گربه‌ست دیگه. ماهی پاک یادش رفت.");
      yield* both(to(p, { x: -70 }, 1.7, even), to(S.v, { cat: -50 }, 1.8, even));
      gone(S, p, false);
      yield* walk(h, 222, 130);
      S.v.fish = 0;
      h.hold = "bowl";
      mood(h, "love", "carry");
      S.cue("get", 246, 200);
      S.say("حالا بدو سر سفره. یواش! نریزه!");
      yield* wait(1);
      S.cue("creak");
      yield* open(S);
      h.pose = "carry";
      yield* walk(h, 322, 110);
      S.cue("shut");
      h.hide = true;
      S.out = true;
    },
    *گربه(S) {
      const p = add(S, "گربه", 400, 250, { flip: true });
      yield* to(p, { x: 286 }, 0.9, even);
      S.cue("beast", 286, 230);
      S.say("یه گربه‌ی دیگه. حالا دوتایی نگاه می‌کنن.");
      mood(S.hero, "wow", "shrug");
      yield* wait(2.2);
      yield* to(p, { x: 410 }, 0.8, even);
      gone(S, p, false);
    },
    *برگ(S) {
      const p = add(S, "برگ", 110, 40);
      for (let i = 0; i < 5; i++) yield* to(p, { x: i % 2 ? 108 : 142, y: 78 + i * 40, rot: i % 2 ? 0.5 : -0.5 }, 0.32);
      S.v.look = -1;
      S.say("یه برگ افتاد. گربه نگاهش کرد.");
      yield* wait(1.2);
      S.v.look = 1;
      S.say("یه ثانیه. بعد باز ماهی.");
      yield* wait(1.3);
      gone(S, p);
    },
    *بره(S) {
      const p = add(S, "بره", -40, 250);
      yield* to(p, { x: 148 }, 1.3, even);
      S.cue("beast", 148, 230);
      S.say("بره اومد، تکیه داد به گربه، خوابش برد.");
      yield* to(p, { rot: 0.14 }, 0.3);
      S.cue("snore", 148, 220);
      yield* wait(1.5);
      S.say("گربه از جاش تکون نخورد. ماهی هم.");
      yield* wait(1.3);
      yield* to(p, { rot: 0 }, 0.2);
      p.flip = true;
      yield* to(p, { x: -50 }, 0.9, even);
      gone(S, p, false);
    },
    *رگ(S) {
      const h = S.hero;
      yield* walk(h, 138, 130);
      mood(h, "angry", "up");
      h.tint = "#ff8a70";
      S.shake = 5;
      S.cue("talk", h.x, 170);
      S.say("رگ گردنش زد بیرون: «برو اون‌ور ببینم!»");
      yield* wait(1.7);
      S.v.look = -1;
      S.say("گربه یه خمیازه کشید. ماهی هم.");
      yield* wait(1.4);
      h.tint = undefined;
    },
    *رب(S) {
      yield* take(S, "رب", 0.4);
      yield* walk(S.hero, 146, 120);
      const p = let_go(S);
      yield* arc(p, 168, 236, 8, 0.25);
      S.v.look = -1;
      S.cue("itch", 176, 230);
      yield* wait(0.5);
      S.v.look = 1;
      S.say("گربه رب رو بو کرد، بعد ماهی رو نگاه کرد. انگار یه غذایی یادش اومد.");
      mood(S.hero, "wow", "up");
      yield* wait(2.3);
      gone(S, p);
    },
  },
  stuck: () => ["هیچ گربه‌ای جلوی کاموا طاقت نمیاره. سر نخش چی می‌زنن که باز نشه؟", "گره"],
  ways: [["گره"]],
};

/* ---------- 13 two things are missing ---------- */
const SIN = ["سکه", "سرکه", "سرمه"];
const FREE = [214, 262];
const has = (S: Stage) => SIN.filter((w) => S.did[w]);
/** He brings one of them. The first lies down, with the second all seven are there. */
const sin = (w: string, first: string, again: string, last: string): Do =>
  function* (S) {
    const m = S.others.mum,
      h = S.hero;
    yield* take(S, w, 0.5);
    if (S.did[w]) {
      mood(m, "fine", "shrug");
      yield* talk(S, m, again, 2);
      return;
    }
    const at = FREE[has(S).length];
    yield* walk(h, 150, 130);
    const p = let_go(S, { s: 0.62 });
    yield* arc(p, at, 263, 40, 0.5);
    gone(S, p, false);
    S.did[w] = true;
    /* in which order they lie there */
    S.v[w] = at;
    S.cue("pop", at, 260);
    mood(m, "happy", "up");
    if (has(S).length < 2) {
      yield* talk(S, m, first, 2);
      return;
    }
    yield* talk(S, m, last, 1.6);
    for (const b of [m, h, S.others.kid]) mood(b, "happy", "up");
    S.cue("yay", 200, 200);
    yield* wait(1.3);
    S.out = true;
  };
const seven: Scene = {
  id: "fa-seven",
  name: "هفت‌سین",
  letters: "سرکهم",
  intro: "سفره‌ی هفت‌سین! مامان شمرد: پنج تا. یه بار دیگه شمرد: پنج تا.",
  won: "هفت تا شد!",
  start: (S) => {
    S.hero.x = 52;
    S.others.mum = other("aunt", 326, { pose: "folded" });
    S.others.kid = other("lad", 284, { pose: "sit" });
  },
  rest: (S) => {
    Object.assign(S.others.mum, { x: 326, face: -1, hold: undefined });
    mood(S.others.mum, "fine", "folded");
    mood(S.others.kid, "fine", "sit");
    S.v.fog = 0;
  },
  back: (g) => {
    home(g);
    P.window_(g, 64, 112, 66, 54);
    lamp(g, 226, 70);
  },
  front: (g, S, t) => {
    poly(g, [98, 252, 306, 252, 330, 286, 74, 286]);
    done(g, C.cream);
    line(g, [98, 256, 306, 256], C.red, 2.4);
    line(g, [80, 282, 324, 282], C.red, 2.4);
    /* greens, apple, a brown sweet, little fruits and a dark spice */
    const dish = (x: number, y: number, c: string, top: string) => {
      oval(g, x, y, 13, 5);
      done(g, "#fff", 2);
      curve(g, top, x, y - 1, c, 1.8);
    };
    dish(118, 264, C.green, "M-9 0L-10 -11L-6 -6L-4 -14L-1 -7L2 -14L4 -6L8 -12L9 0Z");
    dish(150, 274, C.red, "M0 -11C10 -15 11 1 0 1C-11 1 -10 -15 0 -11Z");
    dish(182, 263, "#8a5a3c", "M-9 0C-8 -6 8 -6 9 0Z");
    dish(238, 276, "#b8643c", "M-8 0C-8 -5 -2 -8 0 -4C3 -9 9 -4 8 0Z");
    dish(292, 274, "#7a2f3f", "M-9 0C-4 -7 4 -7 9 0Z");
    FREE.forEach((x, i) => {
      if (has(S).length > i) return;
      g.setLineDash([4, 4]);
      oval(g, x, 265, 14, 5.5);
      g.strokeStyle = "rgba(35,18,59,.5)";
      g.lineWidth = 2;
      g.stroke();
      g.setLineDash([]);
    });
    for (const w of has(S)) thing(g, w, S.v[w] ?? FREE[0], 259, t, 0.62);
    if (S.v.fog)
      for (let i = 0; i < 9; i++) {
        oval(g, ((i * 53 + t * 12) % 440) - 40, 190 + (i % 3) * 36, 64, 28);
        done(g, `rgba(232,238,246,${0.85 * S.v.fog})`, 0);
      }
  },
  words: {
    سکه: sin(
      "سکه",
      "«سکه! شد شیش تا. یکی دیگه!»",
      "«اون که هست! یه چیز دیگه بیار!»",
      "«سکه هم اومد! شیش… هفت! هفت تا!»",
    ),
    سرکه: sin(
      "سرکه",
      "«سرکه! به‌به، چه بویی. یکی مونده!»",
      "«دو تا بذاریم، همسایه‌ها هم بو می‌برن!»",
      "«با سرکه شد هفت تا! کسی دست نزنه!»",
    ),
    سرمه: sin(
      "سرمه",
      "«سرمه! مال مادربزرگمه! شد شیش تا.»",
      "«یه سرمه بسه. سفره که چشم نداره!»",
      "«سرمه هم سین داره! هفت تا! بشینین، الان سال تحویل می‌شه!»",
    ),
    *کره(S) {
      yield* take(S, "کره", 0.4);
      yield* walk(S.hero, 96, 120);
      mood(S.others.mum, "sly", "folded");
      yield* talk(S, S.others.mum, "«کره؟ گفتم هفت‌سین، نه هفت‌کاف!»", 2);
    },
    *مس(S) {
      yield* take(S, "مس", 0.4);
      mood(S.hero, "sly", "carry");
      S.say("مس! سین داره!");
      yield* wait(1.2);
      mood(S.others.mum, "angry", "shrug");
      yield* talk(S, S.others.mum, "«سینش ته کلمه‌ست! برعکس آوردی!»", 1.8);
    },
    *سرم(S) {
      yield* take(S, "سرم", 0.4);
      mood(S.hero, "happy", "carry");
      S.say("سرم! با سین شروع می‌شه! جدی می‌گه.");
      mood(S.others.kid, "happy", "sit");
      yield* wait(1.5);
      mood(S.others.mum, "sly", "folded");
      yield* talk(S, S.others.mum, "«مگه سفره مریضه؟»", 1.6);
    },
    *کرم(S) {
      const p = add(S, "کرم", 150, 262, { s: 0.2 });
      yield* to(p, { y: 250, s: 0.8 }, 0.5);
      S.cue("pop", 150, 250);
      mood(S.others.mum, "wow", "up");
      S.say("یه کرم سرش رو از سیب سفره آورد بیرون: «اشغاله!»");
      yield* wait(2.4);
      yield* to(p, { y: 264, s: 0.2 }, 0.3);
      gone(S, p, false);
    },
    *مه(S) {
      yield* to(S.v, { fog: 1 }, 0.7);
      S.say("مه نشست رو سفره. یه صدای خرچ‌خرچ اومد.");
      for (let i = 0; i < 3; i++) {
        S.cue("bite", 284, 230);
        yield* wait(0.35);
      }
      mood(S.others.kid, "sly", "sit");
      yield* to(S.v, { fog: 0 }, 0.6);
      S.say("مه رفت. شیرینی‌ها هم. پسره به سقف نگاه می‌کنه.");
      yield* wait(1.6);
    },
  },
  stuck: (S) =>
    !S.did.سکه
      ? ["باید با سین شروع بشه. مثلاً اون گردِ براق که می‌ره تو قلک.", "سکه"]
      : ["یه سین دیگه. ترشه، و بوش تا دم در می‌ره.", "سرکه"],
  ways: SIN.flatMap((a) => SIN.filter((b) => b !== a).map((b) => [a, b])),
};

/* ---------- 14 when is it? ---------- */
const FAMILY = ["mum", "dad", "kid"];
const moment: Scene = {
  id: "fa-moment",
  name: "سال تحویل",
  letters: "تلفن",
  intro: "یه دقیقه مونده به سال نو، تلویزیون خاموش شد! حالا از کجا بفهمن کِی شد؟",
  won: "سال نو مبارک!",
  start: (S) => {
    S.hero.x = 52;
    S.others.mum = other("aunt", 128, { face: 1, pose: "sit" });
    S.others.dad = other("baba", 186, { face: 1, pose: "sit" });
    S.others.kid = other("lad", 236, { face: 1, pose: "sit" });
  },
  rest: (S) => {
    for (const [k, x] of [
      ["mum", 128],
      ["dad", 186],
      ["kid", 236],
    ] as [string, number][]) {
      Object.assign(S.others[k], { x, face: 1, hold: undefined });
      mood(S.others[k], "fine", "sit");
    }
    S.v.lit = S.v.tv = 0;
  },
  back: (g, S, t) => {
    home(g);
    P.window_(g, 64, 112, 66, 54);
    lamp(g, 186, 70);
    /* an old clock that shows something else every year */
    oval(g, 250, 104, 19);
    done(g, C.cream);
    line(g, [250, 104, 250, 91], C.ink, 2.6);
    line(g, [250, 104, 242, 109], C.ink, 3.2);
    /* the television */
    for (const q of [-18, 18]) rod(g, [318 + q, 226, 318 + q, 249], C.woodD, 4);
    box(g, 290, 218, 56, 9, 2);
    done(g, C.wood);
    g.save();
    g.translate(318, 218);
    g.rotate(S.v.tv ? Math.sin(t * 30) * 0.05 : 0);
    box(g, -26, -44, 52, 44, 5);
    done(g, "#5a4a78");
    box(g, -21, -39, 36, 33, 6);
    done(g, "#23203a", 2);
    line(g, [-16, -30, -6, -36], "#6d6a92", 2);
    for (const y of [-32, -22]) (oval(g, 20.5, y, 2.4), done(g, C.cream, 1.2));
    line(g, [-4, -44, -14, -60], C.ink, 2.2);
    line(g, [4, -44, 12, -58], C.ink, 2.2);
    g.restore();
    if (S.v.lit) {
      g.fillStyle = "rgba(255,216,110,.28)";
      oval(g, 92, 226, 62, 50);
      g.fill();
      curve(g, "M-7 0C-10 -12 -7 -20 -5 -24H5C7 -20 10 -12 7 0Z", 92, 244, "#ffe9a8", 2);
      box(g, 83, 243, 18, 7, 2);
      done(g, C.gold, 2);
      curve(g, "M0 -16C5 -9 4 -4 0 -4C-4 -4 -5 -9 0 -16Z", 92, 244, C.red, 0);
    }
  },
  front: (g, S, t) => {
    poly(g, [96, 254, 262, 254, 284, 284, 74, 284]);
    done(g, C.cream);
    line(g, [96, 258, 262, 258], C.red, 2.4);
    line(g, [80, 280, 278, 280], C.red, 2.4);
    for (const [x, c] of [
      [108, C.green],
      [136, C.red],
      [218, "#8a5a3c"],
      [246, C.gold],
    ] as [number, string][]) {
      oval(g, x, 269, 11, 4.4);
      done(g, "#fff", 2);
      oval(g, x, 266, 6, 4);
      done(g, c, 1.4);
    }
    g.save();
    g.translate(177, 262);
    g.scale(0.9, 0.9);
    bowl(g, t);
    g.restore();
    void S;
  },
  words: {
    *تلفن(S) {
      const h = S.hero;
      S.cue("bell", h.x, 200);
      yield* take(S, "تلفن", 0.4);
      mood(h, "wow", "carry");
      for (let i = 0; i < 2; i++) {
        S.cue("bell", h.x + 20, 200);
        S.shake = 3;
        yield* wait(0.45);
      }
      S.say("تلفن! خاله‌ست، از شیراز. اونجا تلویزیون روشنه.");
      for (const k of FAMILY) S.others[k].face = -1;
      yield* wait(1.9);
      mood(h, "happy", "up");
      h.hold = undefined;
      yield* talk(S, h, "«عیدتون مبارک! پنج دقیقه‌ست سال نو شده!»", 1.2);
      S.cue("yay", 180, 190);
      for (const k of FAMILY) mood(S.others[k], "happy", "up");
      yield* wait(1.9);
      S.out = true;
    },
    *نفت(S) {
      yield* take(S, "نفت", 0.6);
      S.hero.hold = undefined;
      mood(S.hero, "happy", "up");
      S.v.lit = 1;
      S.cue("lit", 92, 230);
      S.say("نفت ریخت تو چراغ. چراغ روشن شد. تلویزیون نه.");
      yield* wait(2.4);
    },
    *تن(S) {
      yield* take(S, "تن", 0.5);
      for (const k of FAMILY) mood(S.others[k], "wow", "sit");
      S.say("تن ماهی، سر سفره‌ی عید. ماهی قرمز روش رو کرد اون‌ور.");
      yield* wait(2.6);
    },
    *نت(S) {
      const p = add(S, "نت", S.hero.x + 18, 180);
      mood(S.hero, "sing", "up");
      S.cue("sing", S.hero.x, 180);
      S.say("یه نت زد. بقیه‌ی آهنگ عید یاد هیچ‌کس نیست.");
      yield* to(p, { x: 150, y: 120 }, 1.3);
      mood(S.others.dad, "sing", "sit");
      yield* wait(1);
      gone(S, p);
    },
    *تل(S) {
      yield* gives(S, "تل", 92, S.others.mum, "«تل؟ مال منه؟» مامان سال‌هاست دنبالشه.", 2.1);
    },
    *لنت(S) {
      const d = S.others.dad;
      yield* take(S, "لنت", 0.4);
      d.face = -1;
      mood(d, "sly", "sit");
      yield* talk(S, d, "«لنت؟ همین امسال عوضش می‌کنم.» ده ثانیه وقت داره.", 2.5);
    },
    *فن(S) {
      const h = S.hero;
      yield* walk(h, 276, 200);
      mood(h, "angry", "reach");
      S.v.tv = 1;
      S.cue("thud", 318, 210);
      S.shake = 8;
      yield* wait(0.5);
      mood(h, "dizzy", "fall");
      yield* to(h, { rot: -1.2 }, 0.3);
      S.cue("thud", h.x, 240);
      S.v.tv = 0;
      S.say("یه فن کشتی به تلویزیون زد. تلویزیون برد.");
      yield* wait(2.1);
      yield* to(h, { rot: 0 }, 0.2);
    },
  },
  stuck: () => ["خاله هر سال اولین نفره که تبریک می‌گه. از اون سر ایران.", "تلفن"],
  ways: [["تلفن"]],
};

/* ---------- 15 nobody at home ---------- */
const DOOR = 244;
const visit: Scene = {
  id: "fa-visit",
  name: "عید دیدنی",
  letters: "خانهم",
  intro: "عید دیدنی خونه‌ی عمو. زنگ زد، در زد، صدا زد. هیچی.",
  won: "حساب شد!",
  start: (S) => {
    S.hero.x = 116;
  },
  rest: (S) => {
    S.v.moon = S.v.fog = 0;
  },
  back: (g, S, t) => {
    sunny(g, t);
    lane(g, 118);
    if (S.v.moon) {
      g.fillStyle = `rgba(29,38,96,${0.55 * S.v.moon})`;
      g.fillRect(0, -420, 360, 670);
      thing(g, "MOON", 90, 150 - 62 * S.v.moon, t, 1.1);
    }
    P.ground(g, "#c9b79c", "#dccbb0");
    P.door(g, DOOR, 0, "iron", 250, 106);
    /* the bell, and flowers that somebody has just watered */
    box(g, 192, 176, 12, 17, 2);
    done(g, C.cream, 2);
    oval(g, 198, 184, 3);
    done(g, C.red, 1.4);
    for (const x of [314, 340]) {
      for (const [a, b, c] of [
        [-7, -26, C.pink],
        [6, -30, C.red],
        [0, -20, C.pink],
      ] as [number, number, string][]) {
        line(g, [x, 236, x + a, 250 + b], C.greenD, 2.4);
        oval(g, x + a, 250 + b, 5.5);
        done(g, c, 1.8);
      }
      curve(g, "M-10 -15H10L7 0H-7Z", x, 250, "#c8693a");
    }
    for (let i = 0; i < 3; i++) {
      oval(g, 300 + i * 13, 258 + (i % 2) * 4, 9, 2.4);
      done(g, "#8fc7e6", 0);
    }
  },
  front: (g, S, t) => {
    if (!S.v.fog) return;
    for (let i = 0; i < 9; i++) {
      oval(g, ((i * 53 + t * 12) % 440) - 40, 140 + (i % 4) * 34, 64, 30);
      done(g, `rgba(232,238,246,${0.8 * S.v.fog})`, 0);
    }
  },
  words: {
    *خانم(S) {
      const again = S.did.lady;
      yield* guest(S, "woman", 172);
      const b = S.others.guest;
      b.face = -1;
      mood(b, "happy", "reach");
      if (again) {
        yield* talk(S, b, "«گفتم که! خونه‌ی خودتونن! چایی هم خوردن!»", 2.2);
      } else {
        S.did.lady = true;
        yield* talk(S, b, "خانم همسایه: «عموت اینا؟ همین الان رفتن خونه‌ی شما!»", 2.6);
        mood(S.hero, "wow", "shrug");
        S.say("همه رفتن دیدن همدیگه. هیشکی خونه نیست.");
        yield* wait(1.7);
      }
      yield* leave(S);
    },
    *نامه(S) {
      const h = S.hero;
      yield* take(S, "نامه", 0.5);
      yield* walk(h, 204, 120);
      const p = let_go(S, { s: 0.8 });
      if (!S.did.lady) {
        yield* arc(p, DOOR - 6, 246, 10, 0.4);
        S.say("یه نامه انداخت زیر در. ولی اگه خواب باشن چی؟");
        mood(h, "fine", "shrug");
        yield* wait(1.9);
        S.say("برش داشت. اول باید بدونه کجان.");
        yield* arc(p, h.x + 20, 210, 10, 0.3);
        gone(S, p);
        yield* wait(1.3);
        return;
      }
      S.say("«ما اومدیم، نبودین!» امضا. زیرش هم دو بار خط کشید.");
      yield* wait(1.7);
      yield* arc(p, DOOR - 6, 246, 10, 0.4);
      yield* to(p, { s: 0.1 }, 0.25);
      gone(S, p, false);
      S.cue("pop", DOOR, 246);
      mood(h, "happy", "up");
      S.say("عید دیدنی انجام شد. حالا نوبت بازدیدِ عموئه!");
      yield* wait(1.5);
      yield* off(S);
    },
    خانه: (S) => lands(S, "خانه", 52, "یه خونه‌ی دیگه. زنگ اون رو هم زد. اون‌ها هم رفتن عید دیدنی.", 2.5),
    *خان(S) {
      yield* guest(S, "khan", 172);
      const b = S.others.guest;
      b.face = 1;
      mood(b, "fine", "reach");
      S.cue("knock", 214, 200);
      S.say("خان اومده دیدن عمو. با خدم و حشم. یعنی یه جعبه شیرینی.");
      yield* wait(2.4);
      mood(b, "sad", "shrug");
      S.say("حالا دو نفر پشت درن.");
      yield* wait(1.2);
      yield* leave(S);
    },
    *ماه(S) {
      yield* to(S.v, { moon: 1 }, 1);
      mood(S.hero, "asleep", "sit");
      S.say("شب شد، ماه دراومد. از عمو خبری نیست.");
      yield* wait(2);
      yield* to(S.v, { moon: 0 }, 0.8);
      S.say("صبح شد. از عمو باز هم خبری نیست.");
      yield* wait(1.4);
    },
    *نخ(S) {
      yield* take(S, "نخ", 0.5);
      mood(S.hero, "love", "carry");
      S.say("به زنگ در یه نخ داد. زنگ تحویل نگرفت.");
      yield* wait(2.2);
    },
    *خامه(S) {
      yield* take(S, "خامه", 0.4);
      S.say("خامه واسه عمو آورده بود. واسه عمو… بود.");
      for (let i = 0; i < 4; i++) {
        S.cue("bite", S.hero.x + 14, 198);
        mood(S.hero, i % 2 ? "happy" : "love");
        yield* wait(0.36);
      }
      S.hero.hold = undefined;
      yield* wait(0.9);
    },
    *مه(S) {
      yield* to(S.v, { fog: 1 }, 0.8);
      mood(S.hero, "wow", "reach");
      S.say("مه اومد. در گم شد. کوچه گم شد. خودش هم گم شد.");
      yield* wait(1.9);
      yield* to(S.v, { fog: 0 }, 0.7);
      S.say("مه رفت. در سر جاشه. بسته.");
      yield* wait(1.3);
    },
  },
  stuck: (S) =>
    S.did.lady
      ? ["حالا یه چیزی بنویسه که بدونن اومده بود. امضا یادش نره.", "نامه"]
      : ["تو هر کوچه یکی هست که از همه‌چی خبر داره. از پشت پنجره.", "خانم"],
  ways: [["خانم", "نامه"]],
};
export const eid: Scene[] = [dust, cat, seven, moment, visit];
