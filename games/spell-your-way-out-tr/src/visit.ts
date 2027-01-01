// Misafirlik: the visit, scenes 1 to 5. Auntie doesn't let a guest go before he has eaten, drunk, and taken something with him.
import { box, C, curve, done, line, oval, poly, rod, spot, words as text } from "../../spell-your-way-out/src/art.ts";
import type { G } from "../../spell-your-way-out/src/art.ts";
import { thing } from "../../spell-your-way-out/src/figures.ts";
import { off, open, other, through } from "../../spell-your-way-out/src/moves.ts";
import type { Scene } from "../../spell-your-way-out/src/moves.ts";
import * as P from "../../spell-your-way-out/src/places.ts";
import {
  add,
  arc,
  both,
  drop,
  even,
  FLOOR,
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
import { THINGS } from "../../spell-your-way-out/src/things.ts";
import { tea } from "./things.ts";
import "./looks.ts";
/** Somebody else says something, and he listens. */
export function* talk(S: Stage, line: string, sec = 1.9): Script {
  S.say(line);
  S.cue("talk");
  yield* wait(sec);
}
/** A guest comes, says what he always says, and goes. */
export function* drops_by(S: Stage, who: string, line: string, at = S.hero.x + 52, from = 400): Script {
  yield* guest(S, who, at, from);
  mood(S.others.guest, "happy", "reach");
  yield* talk(S, line);
  S.others.guest.pose = "stand";
  yield* leave(S, from);
}
/** A flat where somebody lives: wallpaper, carpet, a lamp. */
export const flat = (g: G, wall: string, dots: string, floor: string) => {
  g.fillStyle = wall;
  g.fillRect(0, P.TOP, 360, 250 - P.TOP);
  g.fillStyle = dots;
  for (let y = 226; y > P.TOP; y -= 26)
    for (let i = 0; i < 13; i++) {
      oval(g, i * 30 + (y % 52 ? 15 : 0), y, 3);
      g.fill();
    }
  g.fillStyle = "rgba(35,18,59,.12)";
  g.fillRect(0, 238, 360, 12);
  P.ground(g, floor, "#c9795a");
};
export const sofa = (g: G, x: number, c: string) => {
  box(g, x - 44, 190, 88, 46, 10);
  done(g, c);
  box(g, x - 52, 208, 20, 40, 7);
  done(g, c);
  box(g, x + 32, 208, 20, 40, 7);
  done(g, c);
  box(g, x - 34, 219, 68, 18, 5);
  done(g, c);
  curve(g, "M-26 0H26L18 15L9 8L0 17L-9 8L-18 15Z", x, 190, "#fff", 1.8);
};
export const table = (g: G, x: number, w = 46) => {
  for (const q of [-w / 2 + 5, w / 2 - 5]) rod(g, [x + q, 222, x + q, 249], C.wood, 3);
  box(g, x - w / 2, 216, w, 7, 2);
  done(g, C.wood);
  curve(g, "M-14 0H14L8 9L0 4L-8 9Z", x, 217, "#fff", 1.6);
};
const frame = (g: G, x: number, y: number, c: string) => {
  box(g, x, y, 34, 40, 2);
  done(g, C.gold, 2.6);
  box(g, x + 5, y + 5, 24, 30, 1);
  done(g, c, 1.8);
  oval(g, x + 17, y + 17, 6);
  done(g, C.skin, 1.6);
  curve(g, "M-10 0C-10 -12 10 -12 10 0Z", x + 17, y + 35, C.ink, 0);
};
/* ---------- 1 the fifth tea ---------- */
/** Auntie fills the glass up again, whatever he says. */
function* pours(S: Stage): Script {
  const a = S.others.aunt;
  a.face = -1;
  yield* walk(a, 176, 130);
  a.pose = "reach";
  S.cue("drip", 142, 200);
  yield* to(S.v, { tea: 1 }, 0.5);
  yield* walk(a, 226, 130);
  a.face = -1;
}
const cay: Scene = {
  id: "tr-cay",
  name: "Beşinci çay",
  letters: "KAŞIK",
  intro: "Nermin Teyze boş bardak görmeye dayanamaz. Bu beşinci çay.",
  won: "Kalktı!",
  start: (S) => {
    S.hero.x = 88;
    S.v.tea = 1;
    S.others.aunt = other("aunt", 226, { mood: "happy" });
  },
  rest: (S) => {
    Object.assign(S.others.aunt, { x: 226, face: -1, mood: "happy", pose: "stand", hold: undefined });
    S.v.tea = 1;
  },
  back: (g, S, t) => {
    flat(g, "#f3d9b8", "#e8c79d", "#a9583f");
    frame(g, 90, 92, "#bfe8ff");
    frame(g, 136, 84, "#ffd0c0");
    box(g, 190, 96, 58, 44, 4);
    done(g, "#3b3553");
    box(g, 195, 101, 48, 34, 2);
    done(g, S.v.tv ? "#f59ac0" : "#5b6a9c", 1.6);
    if (S.v.tv) thing(g, "AŞK", 219, 118, t, 0.7 + Math.sin(t * 5) * 0.08);
    sofa(g, 52, "#8f5fa8");
    table(g, 136);
    tea(g, 136, 200, S.v.tea ?? 1);
    if (S.v.spoon) thing(g, "KAŞIK", 136, 184, t, 0.85);
    P.door(g, 318, S.v.door ?? 0, "wood");
    if (S.v.snow)
      for (let i = 0; i < 60; i++) {
        const y = ((spot(i, 3) * 260 + t * 40) % 260) - 10;
        oval(g, (spot(i, 4) * 380 + Math.sin(t + i) * 8) % 360, y, 2.4);
        done(g, "#fff", 0);
      }
  },
  words: {
    *KAŞIK(S) {
      const a = S.others.aunt;
      yield* take(S, "KAŞIK");
      yield* walk(S.hero, 108);
      S.hero.pose = "reach";
      yield* wait(0.3);
      S.hero.hold = undefined;
      S.v.spoon = 1;
      S.cue("clank", 136, 186);
      mood(a, "wow", "stand");
      S.say("Kaşık bardağın üstünde: bu, “yeter” demek.");
      yield* wait(1.8);
      mood(a, "sad", "shrug");
      yield* talk(S, "“E hadi bakalım, yolcu yolunda gerek.”", 1.5);
      a.mood = "happy";
      yield* open(S, 0.4);
      yield* through(S, 322);
    },
    *AŞIK(S) {
      mood(S.hero, "love", "stand");
      S.cue("love", S.hero.x, 170);
      yield* wait(0.7);
      const a = S.others.aunt;
      mood(a, "wow", "up");
      yield* walk(a, 150, 170);
      mood(a, "happy", "reach");
      yield* talk(S, THINGS.AŞIK.say, 2.3);
      yield* walk(a, 226, 130);
    },
    *AŞK(S) {
      S.v.tv = 1;
      S.cue("sing", 219, 110);
      const a = S.others.aunt;
      a.face = -1;
      mood(a, "love", "stand");
      mood(S.hero, "sad", "shrug");
      S.say(THINGS.AŞK.say);
      yield* wait(2.2);
      S.v.tv = 0;
    },
    *KAŞ(S) {
      mood(S.hero, "wow", "stand");
      const p = add(S, "KAŞ", S.hero.x + 3, 176, { s: 0.6 });
      S.cue("pop", p.x, p.y);
      yield* to(p, { y: 164 }, 0.25);
      S.say("Kaşını kaldırdı: “Yok, sağ ol.” Teyze onu da doldurdu.");
      yield* pours(S);
      yield* wait(0.5);
      gone(S, p, false);
    },
    *KIŞ(S) {
      S.v.snow = 1;
      S.cue("whoosh");
      mood(S.hero, "sad", "folded");
      yield* wait(0.6);
      mood(S.others.aunt, "happy", "up");
      yield* talk(S, "“Bu havada seni bir yere bırakmam!”", 2);
      S.v.snow = 0;
    },
    *ŞIK(S) {
      S.hero.wear = "ŞIK";
      mood(S.hero, "happy", "stand");
      S.cue("pop", S.hero.x, 200);
      yield* wait(0.5);
      mood(S.others.aunt, "love", "reach");
      S.cue("tick", 200, 200);
      S.shake = 2;
      yield* talk(S, "“Pek şık olmuşsun!” Fotoğraf üç aile grubunda.", 2.1);
    },
    *AŞ(S) {
      const a = S.others.aunt;
      a.hold = "AŞ";
      yield* walk(a, 128, 150);
      a.pose = "reach";
      yield* talk(S, "“Aş!” dedi, önüne bir tabak daha geldi.", 1.1);
      a.hold = undefined;
      S.hero.hold = "AŞ";
      mood(S.hero, "dizzy", "carry");
      for (let i = 0; i < 3; i++) {
        S.cue("bite", S.hero.x + 14, 198);
        yield* wait(0.3);
      }
      yield* walk(a, 226, 150);
    },
    *AŞI(S) {
      yield* take(S, "AŞI", 0.5);
      const p = let_go(S);
      yield* to(p, { x: S.hero.x + 12, y: 216 }, 0.3, drop);
      S.cue("ouch");
      mood(S.hero, "wow", "hop");
      yield* wait(0.5);
      gone(S, p);
      mood(S.hero, "sad", "stand");
      S.say(THINGS.AŞI.say);
      S.cue("drip", S.hero.x + 10, 200);
      yield* wait(1.7);
    },
  },
  stuck: () => ["Bardağın ağzını bir şeyle kapatsa… Çayı ne karıştırır?", "KAŞIK"],
  ways: [["KAŞIK"]],
};
/* ---------- 2 at the door ---------- */
const here = (S: Stage) => (S.did.stove ? undefined : S.others.aunt);
const kapi: Scene = {
  id: "tr-kapi",
  name: "Kapı önü",
  letters: "KOCAÇ",
  intro: "Ayağa kalktı! Şimdi kapı önü sohbeti başlar. Bir saat sürer.",
  won: "Kapıdan çıktı!",
  start: (S) => {
    S.hero.x = 142;
    S.v.door = 1;
    S.others.aunt = other("aunt", 212, { mood: "happy", pose: "reach" });
  },
  rest: (S) =>
    Object.assign(S.others.aunt, {
      x: 212,
      face: -1,
      mood: "happy",
      pose: "reach",
      hold: undefined,
      hide: !!S.did.stove,
    }),
  back: (g, S, t) => {
    flat(g, "#d9e6c3", "#c6d6aa", "#8a6a52");
    /* the kitchen is on the left */
    box(g, -10, 126, 74, 124, 3);
    done(g, "#ffe9b8", 3);
    thing(g, "OCAK", 26, 250, t, 0.9);
    for (let i = 0; i < 3 && S.v.smoke; i++) {
      const q = (t * 0.6 + i / 3) % 1;
      oval(g, 28 + Math.sin(t * 2 + i) * 6, 196 - q * 60, 6 + q * 9);
      g.fillStyle = `rgba(90,80,110,${0.6 * (1 - q)})`;
      g.fill();
    }
    line(g, [84, 146, 122, 146], C.ink, 4);
    for (const [x, c] of [
      [90, C.blue],
      [104, C.redD],
      [117, "#4c4a68"],
    ] as const)
      curve(g, "M-6 0H6L9 34H-9Z", x, 148, c);
    P.door(g, 308, S.v.door ?? 1, "wood", 250, 118, "#8d88a8");
  },
  words: {
    *OCAK(S) {
      const a = S.others.aunt;
      if (S.did.stove) {
        S.v.smoke = 1;
        mood(S.hero, "sly", "stand");
        yield* talk(S, "Mutfaktan ses: “Ocakta bir şey yokmuş ki!” Çabuk!");
        S.v.smoke = 0;
        return;
      }
      S.hero.face = -1;
      S.v.smoke = 1;
      mood(S.hero, "sly", "reach");
      yield* talk(S, "“Teyze, ocakta bir şey mi vardı?”", 1.5);
      mood(a, "wow", "up");
      yield* talk(S, "“Ay! Sarmam!”", 0.7);
      a.mood = "wow";
      yield* walk(a, 24, 230);
      a.hide = true;
      S.did.stove = true;
      S.v.smoke = 0;
      mood(S.hero, "happy", "up");
      yield* wait(0.5);
    },
    *KAÇ(S) {
      const a = here(S);
      if (!a) {
        S.say("Kaçtı! Arkadan bir ses: “Poşetini unuttuuun!”");
        mood(S.hero, "happy");
        S.cue("steps");
        yield* walk(S.hero, 300, 190);
        yield* through(S, 312);
        return;
      }
      mood(S.hero, "wow");
      yield* walk(S.hero, 188, 210);
      a.pose = "reach";
      S.cue("brake");
      yield* talk(S, "“Dur, nereye? Şu poşeti de al!”", 1.1);
      const p = add(S, "poset", 190, 206);
      S.hero.face = 1;
      mood(S.hero, "sad", "shrug");
      yield* wait(1);
      gone(S, p);
    },
    *KOCA(S) {
      yield* drops_by(S, "koca", THINGS.KOCA.say, 92, -40);
    },
    *KOÇ(S) {
      const p = add(S, "KOÇ", -40, 250);
      S.cue("beast", 20, 220);
      yield* to(p, { x: 96 }, 0.9, even);
      S.hero.face = -1;
      mood(S.hero, "wow", "stand");
      S.say(THINGS.KOÇ.say);
      yield* wait(1.9);
      p.flip = true;
      yield* to(p, { x: -50 }, 0.9, even);
      gone(S, p, false);
    },
    *AÇ(S) {
      const a = here(S);
      mood(S.hero, "sad", "folded");
      S.cue("squish");
      if (!a) {
        S.say("Acıktı. Mutfağa bakmadı bile. Bakarsa biter.");
        yield* wait(1.9);
        return;
      }
      yield* wait(0.6);
      mood(a, "love", "up");
      a.hold = "AŞ";
      yield* talk(S, "“Aç mısın?!” Eyvah. Dolma, sarma, börek geliyor.", 2.2);
      a.hold = undefined;
    },
    *ÇAK(S) {
      const a = here(S);
      yield* walk(S.hero, a ? 186 : 168, 120);
      mood(S.hero, "happy", "up");
      if (a) mood(a, "happy", "up");
      yield* wait(0.3);
      S.cue("clank", 200, 176);
      S.shake = 5;
      S.say(a ? "“Çak!” Teyze de çaktı. Eli ağırmış." : "“Çak!” Çakacak kimse yok. Askıdaki mont çaktı.");
      mood(S.hero, a ? "dizzy" : "happy", a ? "hop" : "up");
      yield* wait(1.6);
    },
    *OK(S) {
      yield* take(S, "OK");
      S.say(here(S) ? "Ok kapıyı gösteriyor. Teyze mutfağı gösteriyor." : "Ok kapıyı gösteriyor. Daha ne desin?");
      yield* wait(1.9);
    },
  },
  stuck: (S) =>
    S.did.stove
      ? ["Teyze mutfakta! Şimdi ne yapmalı? Hem de hemen!", "KAÇ"]
      : ["Teyze bir an mutfağa koşsa… Yemek neyin üstünde pişer?", "OCAK"],
  ways: [["OCAK", "KAÇ"]],
};
/* ---------- 3 the cat in the shoe ---------- */
const shoe = (g: G, x: number, y: number) => {
  curve(g, "M-20 0V-15C-14 -12 -8 -13 -4 -16C2 -8 14 -9 21 -3V0Z", x, y, "#6b4128");
  line(g, [x - 20, y, x + 21, y], C.ink, 4);
  line(g, [x - 1, y - 12, x + 4, y - 9], C.cream, 2);
};
const ayakkabi: Scene = {
  id: "tr-ayakkabi",
  name: "Ayakkabı",
  letters: "BALIK",
  intro: "Ayakkabısı kapının önünde. İçinde de bir kedi uyuyor.",
  won: "Aşağı indi!",
  start: (S) => {
    S.hero.x = 108;
  },
  back: (g, S, t) => {
    P.room(g, "#c9c3dc", "#bdb6d3", "#77708f", "#8d86a6");
    P.door(g, 44, S.v.door ?? 0, "wood", 250, 118, "#ffe9a8");
    box(g, 30, 146, 28, 13, 2);
    done(g, C.gold, 1.8);
    text(g, "5", 44, 156.5, 11, C.ink, 0);
    /* stairs down */
    g.fillStyle = "#4d4668";
    g.fillRect(292, 250, 68, 200);
    for (let i = 0; i < 5; i++) {
      box(g, 292 + i * 16, 250 + i * 12, 90, 13, 0);
      done(g, "#9d97b6");
    }
    rod(g, [286, 249, 286, 200, 372, 262], C.iron, 4);
    if (!S.v.shod) (shoe(g, 190, 249), shoe(g, 214, 249));
    if (!S.v.cat) thing(g, "kedi", 203, 238 + Math.sin(t * 2) * 0.5, t, 1);
  },
  words: {
    *BALIK(S) {
      yield* take(S, "BALIK");
      const p = let_go(S);
      S.cue("whoosh");
      yield* arc(p, 258, 242, 50, 0.7, 6.3);
      S.cue("squish", 258, 244);
      yield* wait(0.5);
      S.v.cat = 1;
      const c = add(S, "kedi", 203, 238);
      S.cue("huh", 203, 214);
      yield* wait(0.3);
      yield* arc(c, 250, 250, 20, 0.5);
      S.cue("bite", 258, 240);
      yield* wait(0.3);
      S.say("Kedi kalktı. Ayakkabı biraz tüylü, ama ılık.");
      yield* both(arc(p, 410, 236, 20, 0.8), arc(c, 400, 250, 24, 0.9));
      gone(S, p, false);
      gone(S, c, false);
      yield* walk(S.hero, 200);
      mood(S.hero, "happy", "kneel");
      yield* wait(0.5);
      S.v.shod = 1;
      S.cue("pop", 202, 240);
      yield* walk(S.hero, 290);
      S.cue("steps");
      S.hero.pose = "walk";
      yield* to(S.hero, { x: 380, y: 318 }, 1, even);
      S.hero.hide = true;
      S.out = true;
    },
    *BAL(S) {
      yield* take(S, "BAL");
      yield* walk(S.hero, 156);
      mood(S.hero, "love", "reach");
      S.say("Tatlı dil yılanı çıkarır. Kediyi ayakkabıdan çıkarmıyor.");
      yield* wait(2.3);
    },
    *AKIL(S) {
      const p = add(S, "AKIL", S.hero.x, 138);
      S.cue("lit", p.x, p.y);
      mood(S.hero, "happy", "up");
      S.say("Akıl akıldan üstündür. Kedininki en üstün.");
      yield* wait(2);
      gone(S, p);
    },
    *KIL(S) {
      yield* take(S, "KIL");
      yield* walk(S.hero, 172);
      mood(S.hero, "sly", "reach");
      for (let i = 0; i < 4; i++) {
        S.cue("itch", 214, 230);
        yield* wait(0.18);
      }
      S.cue("sneeze", 214, 230);
      S.shake = 6;
      mood(S.hero, "wow", "hop");
      S.say("Kedi hapşırdı, döndü, öbür ayakkabıya da yayıldı.");
      yield* wait(1.8);
    },
    *KAL(S) {
      yield* auntie(S, "“Kal bu gece! Yatağını yaptım bile.”");
    },
    *AL(S) {
      yield* auntie(S, "“Al, yolda yersin!” Üçüncü poşet oldu.", "poset");
    },
    *BAK(S) {
      yield* walk(S.hero, 160);
      mood(S.hero, "wow", "kneel");
      S.say("Bakıştılar. Kedi gözünü bile açmadan kazandı.");
      yield* wait(2.2);
    },
  },
  stuck: () => ["Uyuyan kedi kaldırılmaz. Ama burnuna bir koku gelse, kendi kalkar.", "BALIK"],
  ways: [["BALIK"]],
};
/** The door behind him opens once more. */
function* auntie(S: Stage, line: string, gift = ""): Script {
  S.cue("creak");
  S.hero.face = -1;
  yield* open(S, 0.3);
  const b = other("aunt", 48, { face: 1, mood: "happy", pose: "reach" });
  S.others.guest = b;
  if (gift) b.hold = gift;
  mood(S.hero, "wow", "stand");
  yield* talk(S, line, 1.9);
  if (gift) {
    b.hold = undefined;
    S.hero.hold = gift;
    mood(S.hero, "sad", "carry");
    yield* wait(0.5);
  }
  delete S.others.guest;
  yield* to(S.v, { door: 0 }, 0.3);
  S.cue("shut");
}
/* ---------- 4 the hole in the road ---------- */
const HOLE = [146, 268];
const cukur: Scene = {
  id: "tr-cukur",
  name: "Çukur",
  letters: "EKMEKT",
  intro: "“Dikkat, çalışma var!” Üç aydır var. Karşıya geçmesi lazım.",
  won: "Karşıya geçti!",
  start: (S) => {
    S.hero.x = 62;
    S.v.by = 186;
    S.v.bx = 122;
    S.others.up = other("komsu", 122, { y: 74, mood: "happy", pose: "reach" });
  },
  rest: (S) => Object.assign(S.others.up, { mood: "happy", pose: "reach" }),
  back: (g, S, t) => {
    P.sky(g, "#8fd0f5", "#fdf0d0");
    P.clouds(g, t, 20, "rgba(255,255,255,.8)", 5);
    P.bricks(g, "#e9b48a", "#e0a67a", 0, P.TOP, 232, 250 - P.TOP);
    line(g, [232, P.TOP, 232, 250], C.ink, 3);
    for (const x of [26, 190]) {
      box(g, x - 16, 74, 36, 48, 2);
      done(g, "#9cc4f0");
      line(g, [x + 2, 74, x + 2, 122], C.ink, 2.4);
    }
    box(g, 94, -2, 58, 72, 2);
    done(g, "#4b6a8c");
    box(g, 252, 148, 120, 102, 2);
    done(g, "#f4e6c8");
    poly(g, [246, 150, 372, 150, 372, 132, 258, 132]);
    done(g, C.redD);
    text(g, "BAKKAL", 316, 146, 12, "#fff", 0);
    P.ground(g, "#7d7a8f", "#a5a2b5");
    g.fillStyle = "#6b4a34";
    g.fillRect(HOLE[0], 247, HOLE[1] - HOLE[0], 300);
    for (let i = 0; i < 9; i++)
      (oval(g, HOLE[0] + 8 + spot(i, 5) * 104, 268 + spot(i, 6) * 30, 4, 3), done(g, "#8a6348", 0));
    line(g, [HOLE[0], 250, HOLE[0], 420], C.ink, 3);
    line(g, [HOLE[1], 250, HOLE[1], 420], C.ink, 3);
    /* the sign that has been there for three months */
    g.save();
    g.translate(140, 249);
    g.rotate(S.v.sign ?? 0);
    rod(g, [0, 0, 0, -24], C.iron, 3);
    poly(g, [-15, -22, 15, -22, 0, -48]);
    done(g, C.gold);
    text(g, "!", 0, -26, 17, C.ink, 0);
    g.restore();
  },
  front: (g, S, t) => {
    /* the sill, so that the neighbour stands behind it, and her basket */
    box(g, 88, 62, 70, 9, 2);
    done(g, "#f4e6c8");
    for (const x of [100, 146]) (oval(g, x, 58, 8, 6), done(g, C.green, 2), oval(g, x, 53, 4), done(g, C.red, 1.6));
    const [x, y] = [S.v.bx + Math.sin(t * 1.6) * 2, S.v.by];
    line(g, [124, 62, x, y - 20], C.ink, 2);
    thing(g, "sepet", x, y, t, 0.95);
    if (S.v.bread) thing(g, "EKMEK", x, y - 8, t, 0.7);
  },
  words: {
    *EKMEK(S) {
      yield* take(S, "EKMEK");
      yield* walk(S.hero, 100);
      S.hero.hold = undefined;
      S.v.bread = 1;
      S.cue("pop", 122, 180);
      mood(S.others.up, "happy", "up");
      yield* talk(S, "“Eline sağlık evladım! Tut sepeti, bırakma!”", 1.6);
      mood(S.hero, "wow", "climb");
      S.cue("creak");
      yield* both(to(S.hero, { x: 120, y: 214 }, 0.8), to(S.v, { by: 140 }, 0.8));
      S.say("Yetmiş yaşında. Kolu vinç gibi.");
      S.cue("whoosh");
      yield* both(to(S.hero, { x: 92, y: 206 }, 0.5), to(S.v, { bx: 92, by: 132 }, 0.5));
      yield* both(to(S.hero, { x: 244, y: 190 }, 0.6), to(S.v, { bx: 244, by: 116 }, 0.6));
      S.hero.pose = "fall";
      yield* both(arc(S.hero, 306, 250, 26, 0.6), to(S.v, { bx: 122, by: 110 }, 0.9));
      S.cue("land", 306, 250);
      S.hero.pose = "kneel";
      yield* wait(0.4);
      yield* off(S);
    },
    *KEK(S) {
      yield* basket(S, "KEK", "Yukarıdan: “Kabartma tozu az olmuş.” Hepsini yedi.");
    },
    *ET(S) {
      yield* basket(S, "ET", "“Et mi? Evladım, sana piyango mu çıktı?”");
    },
    *ETEK(S) {
      yield* take(S, "ETEK");
      S.hero.hold = undefined;
      const p = add(S, "ETEK", S.hero.x, 226, { s: 1.15 });
      S.cue("whoosh");
      mood(S.hero, "happy", "up");
      yield* both(to(S.hero, { y: 232 }, 0.4), to(p, { y: 208 }, 0.4));
      S.say("Etek paraşüt olur sandı. On santim uçtu.");
      yield* wait(0.9);
      yield* both(to(S.hero, { y: 250 }, 0.2, drop), to(p, { y: 226 }, 0.2, drop));
      S.cue("land", S.hero.x, 250);
      yield* wait(0.9);
      gone(S, p);
    },
    *TEKE(S) {
      yield* take(S, "TEKE", 0.3);
      const p = let_go(S);
      yield* arc(p, 112, 250, 14, 0.4);
      S.cue("beast", 112, 220);
      yield* wait(0.3);
      S.cue("hop");
      yield* arc(p, 300, 250, 80, 0.9);
      S.cue("land", 300, 250);
      S.say("Teke karşıda. Nasıl yaptığını da anlatmıyor.");
      mood(S.hero, "sad", "shrug");
      yield* wait(0.8);
      yield* to(p, { x: 410 }, 0.7, even);
      gone(S, p, false);
      yield* wait(0.5);
    },
    *TEKME(S) {
      /* the basket gets out of the way */
      yield* both(walk(S.hero, 116), to(S.v, { by: 130 }, 0.5));
      mood(S.hero, "angry", "hop");
      yield* wait(0.3);
      S.cue("clank", 138, 226);
      S.shake = 6;
      yield* to(S.v, { sign: 0.35 }, 0.12);
      yield* to(S.v, { sign: 0 }, 0.5);
      mood(S.hero, "dizzy", "hop");
      S.cue("ouch", 120, 190);
      S.say("Tabelaya tekme attı. Tabela duruyor, ayak gitti.");
      yield* wait(1.7);
      yield* to(S.v, { by: 186 }, 0.3);
    },
    *EMEK(S) {
      for (let i = 0; i < 5; i++) {
        mood(S.hero, "angry", i % 2 ? "kneel" : "reach");
        S.cue("dig", S.hero.x + 22, 250);
        yield* wait(0.25);
      }
      S.say(THINGS.EMEK.say);
      mood(S.hero, "sad", "shrug");
      yield* wait(1.7);
    },
  },
  stuck: () => ["O sepet boş iniyor, dolu çıkmak istiyor. Bakkaldan her gün ne alınır?", "EKMEK"],
  ways: [["EKMEK"]],
};
/** Into the basket, up, and an opinion comes down. */
function* basket(S: Stage, what: string, line: string): Script {
  yield* take(S, what);
  yield* walk(S.hero, 100);
  const p = let_go(S, { s: 0.8 });
  yield* to(p, { x: 122, y: 178 }, 0.2);
  S.cue("creak");
  yield* both(to(p, { y: 92 }, 0.9), to(S.v, { by: 100 }, 0.9));
  gone(S, p, false);
  S.cue("bite", 122, 50);
  yield* talk(S, line, 2);
  yield* to(S.v, { by: 186 }, 0.7);
}
/* ---------- 5 the minibus ---------- */
/** How far the minibus has come, and when that was looked at last. Only the picture needs it. */
let road = 0,
  seen = 0;
const minibus: Scene = {
  id: "tr-minibus",
  name: "Minibüs",
  letters: "MÜSAİT",
  intro: "Şoföre yüz lira uzattı. Artanı gelmedi, ineceği yer geldi.",
  won: "İndi!",
  start: (S) => {
    S.hero.x = 66;
    S.v.go = 1;
    S.others.a = other("yolcu", 176, { face: 1 });
    S.others.b = other("hala", 222, { face: 1 });
    S.others.sofor = other("sofor", 306, { face: 1, pose: "sit" });
  },
  rest: (S) => {
    Object.assign(S.others.a, { x: 176, y: FLOOR, face: 1, mood: "fine", pose: "stand", hold: undefined });
    Object.assign(S.others.b, { x: 222, y: FLOOR, face: 1, mood: "fine", pose: "stand", hold: undefined });
    Object.assign(S.others.sofor, { face: 1, mood: "fine", pose: "sit" });
    S.v.go = 1;
  },
  back: (g, S, t) => {
    /* the town goes by. It only moves while the minibus does */
    road += Math.max(0, Math.min(0.1, t - seen)) * 90 * (S.v.go ?? 1);
    seen = t;
    P.sky(g, "#9fd6f7", "#ffeccb");
    for (let i = 0; i < 9; i++) {
      const x = ((((i * 62 - road) % 558) + 558) % 558) - 90,
        h = 46 + spot(i, 3) * 60;
      box(g, x, 226 - h, 52, h + 40, 2);
      done(g, ["#e9b48a", "#b9cfe0", "#e8d28a"][i % 3], 2);
      for (let k = 0; k < 4; k++)
        (box(g, x + 9 + (k % 2) * 20, 236 - h + (k > 1 ? 22 : 0), 11, 13, 1), done(g, "#5b6a9c", 1.4));
    }
    /* the inside: everything but the windows */
    g.fillStyle = "#e6e0ee";
    g.fillRect(0, P.TOP, 360, 118 - P.TOP);
    g.fillRect(0, 192, 360, 58);
    for (const x of [-20, 104, 150, 236, 346]) g.fillRect(x, 110, 20, 90);
    for (const [x, w] of [
      [0, 104],
      [170, 66],
      [256, 90],
    ])
      (box(g, x, 118, w, 74, 8), g.stroke());
    /* the door */
    const k = S.v.door ?? 0;
    box(g, 110, 112, 54, 138, 4);
    done(g, k > 0.5 ? "#a5d9f5" : "#c93a35");
    if (k > 0.5) {
      g.fillStyle = "#7d7a8f";
      g.fillRect(112, 238, 50, 11);
    } else {
      box(g, 117, 120, 40, 58, 5);
      done(g, "#bfe8ff");
    }
    rod(g, [0, 86, 360, 86], C.gold, 3);
    for (const x of [30, 92, 190, 238]) {
      line(g, [x, 88, x + Math.sin(t * 3 + x) * 3, 108], C.ink, 3);
      oval(g, x + Math.sin(t * 3 + x) * 3, 114, 6);
      g.stroke();
    }
    thing(g, "NAZAR", 334, 130 + Math.sin(t * 3), t, 0.5, Math.sin(t * 4) * 0.25);
    for (const [x, c] of [
      [296, "#6d5a8c"],
      [18, "#4b62b4"],
    ] as const) {
      box(g, x - 12, 190, 11, 50, 5);
      done(g, c);
      box(g, x - 12, 232, 38, 11, 4);
      done(g, c);
    }
    oval(g, 340, 212, 4, 17, 0.35);
    done(g, C.ink);
    P.ground(g, "#4c4a68", "#6d6a92");
  },
  words: {
    *ÜST(S) {
      const { a, b, sofor } = S.others;
      if (S.did.change) {
        yield* take(S, "ÜST");
        S.say("Bir daha saydı. On lira hâlâ eksik.");
        yield* wait(1.9);
        return;
      }
      S.say("“Yüz liranın üstü vardı!” Elden ele geliyor…");
      for (const q of [sofor, b, a]) {
        q.face = -1;
        q.hold = "ÜST";
        mood(q, "happy", q === sofor ? "sit" : "carry");
        S.cue("clank", q.x, 210);
        yield* wait(0.55);
        q.hold = undefined;
        q.pose = q === sofor ? "sit" : "reach";
      }
      S.hero.hold = "ÜST";
      mood(S.hero, "happy", "carry");
      S.did.change = true;
      S.say("Para üstü elden ele geldi. On lirası yolda inmiş.");
      yield* wait(1.9);
    },
    *MÜSAİT(S) {
      mood(S.hero, "sing", "up");
      yield* talk(S, "“Müsait bir yerde!”", 0.9);
      S.cue("brake");
      S.shake = 10;
      S.v.go = 0;
      const all = [S.hero, S.others.a, S.others.b];
      yield* both(...all.map((q) => to(q, { rot: 0.3 }, 0.15)));
      yield* both(...all.map((q) => to(q, { rot: 0 }, 0.3)));
      S.v.door = 1;
      if (!S.did.change) {
        mood(S.hero, "wow", "shrug");
        S.say("Kapı açıldı. Ama yüz liranın artanı daha önde!");
        yield* wait(1.9);
        S.v.door = 0;
        S.v.go = 1;
        S.cue("engine");
        yield* wait(0.5);
        return;
      }
      S.say("Hiç müsait olmayan bir yerde durdu: kavşağın ortasında.");
      yield* wait(0.7);
      yield* through(S, 137);
      S.cue("horn");
    },
    *SÜT(S) {
      yield* take(S, "SÜT", 0.4);
      for (let i = 0; i < 5; i++) {
        S.shake = 5;
        S.cue("hop");
        yield* arc(S.hero, S.hero.x, 250, 7, 0.2);
      }
      S.hero.pose = "carry";
      S.say("Bu yolda süt, sallana sallana tereyağı oldu.");
      yield* wait(1.9);
    },
    *TAS(S) {
      yield* take(S, "TAS", 0.4);
      S.cue("bell");
      for (const q of [S.others.a, S.others.b]) (mood(q, "wow"), (q.face = -1));
      S.say("Hamam tası. Herkes inip inmeyeceğini düşündü.");
      yield* wait(2);
    },
    *ASİT(S) {
      yield* take(S, "ASİT");
      const p = let_go(S);
      yield* to(p, { y: 246 }, 0.3, drop);
      S.cue("splash", p.x, 246);
      gone(S, p);
      S.v.leak = 1;
      mood(S.hero, "wow", "hop");
      yield* talk(S, "Tabanda bir delik. Şoför: “O klima, abi.”", 2.2);
      S.v.leak = 0;
    },
    *ÜMİT(S) {
      mood(S.hero, "love", "stand");
      S.cue("lit", S.hero.x, 160);
      S.say("Bir koltuk boşalır diye ümit etti. Arka sıra güldü.");
      yield* wait(2.3);
    },
    *MİS(S) {
      yield* take(S, "MİS", 0.5);
      S.cue("splash", S.hero.x + 20, 200);
      for (const q of [S.others.a, S.others.b]) ((q.face = -1), mood(q, "happy", "reach"));
      S.say("Kolonya ikram etti. Minibüs mis gibi, gözler yaşlı.");
      yield* wait(2.2);
    },
    *SİM(S) {
      S.cue("gift", S.hero.x, 180);
      S.hero.tint = C.gold;
      mood(S.hero, "wow", "shrug");
      S.say(THINGS.SİM.say);
      yield* wait(2);
    },
    *TİM(S) {
      yield* boards(S, "agent", "Özel tim bindi. Onlar da ayakta kaldı.");
    },
    *AT(S) {
      S.v.door = 1;
      S.v.go = 0;
      S.cue("beast", 137, 200);
      const p = add(S, "AT", 137, 250, { s: 0.9, back: true, flip: true });
      mood(S.hero, "wow", "stand");
      yield* wait(0.3);
      S.v.door = 0;
      S.v.go = 1;
      yield* talk(S, "At da bindi. “Arkalara ilerleyelim beyler!”", 2.2);
      gone(S, p);
    },
    *İS(S) {
      S.cue("whoosh");
      S.hero.tint = "#4c4a5c";
      mood(S.hero, "dizzy", "shrug");
      S.say("“Camı açalım, hava gelsin.” Hava değil, is geldi.");
      yield* wait(2.1);
    },
    *MAT(S) {
      yield* take(S, "MAT", 0.5);
      S.say("“Şah mat!” Arka sıra üç duraktır oynuyormuş.");
      S.cue("yay");
      yield* wait(2);
    },
  },
  front: (g, S) => {
    if (S.v.leak) (oval(g, S.hero.x + 22, 251, 15, 5), done(g, "#9fd6f7"));
  },
  stuck: (S) =>
    S.did.change
      ? ["Minibüsten inmenin sihirli sözü var: “… bir yerde!”", "MÜSAİT"]
      : ["Parasının artanı önde kaldı. Ona ne derler? “Paranın …”", "ÜST"],
  ways: [["ÜST", "MÜSAİT"]],
};
/** One more gets in, where there is no room. */
function* boards(S: Stage, who: string, line: string): Script {
  S.v.go = 0;
  S.v.door = 1;
  S.cue("brake");
  S.others.guest = other(who, 137, { size: 0.9 });
  yield* to(S.others.guest, { size: 1, x: 122 }, 0.3);
  S.v.door = 0;
  S.v.go = 1;
  yield* talk(S, line, 2.1);
  delete S.others.guest;
  S.cue("puff", 122, 210);
}
export const visit = {
  title: "Misafirlik",
  blurb: "Hangi kelimeyi yazarsan, eline o geçer.",
  levels: [cay, kapi, ayakkabi, cukur, minibus],
};
