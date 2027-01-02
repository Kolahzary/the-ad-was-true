// Deniz: the last hills, a night, and the sea. Scenes 16 to 20, and who is there already.
import { box, C, curve, done, line, oval, poly, rod, spot, words as text } from "../../spell-your-way-out/src/art.ts";
import type { G } from "../../spell-your-way-out/src/art.ts";
import { thing } from "../../spell-your-way-out/src/figures.ts";
import { open, other, through } from "../../spell-your-way-out/src/moves.ts";
import type { Scene } from "../../spell-your-way-out/src/moves.ts";
import * as P from "../../spell-your-way-out/src/places.ts";
import {
  add,
  arc,
  both,
  drop,
  even,
  gone,
  let_go,
  mood,
  take,
  to,
  wait,
  walk,
} from "../../spell-your-way-out/src/stage.ts";
import type { Script, Stage } from "../../spell-your-way-out/src/stage.ts";
import { talk } from "./visit.ts";
import { shows } from "./trip.ts";
import "./looks.ts";
/* ---------- 16 the flock ---------- */
const FLOCK = [172, 204, 236, 268, 300];
const flock = (S: Stage) => S.props.filter((p) => p.keep);
/** They stand on the road, or around him when he looks like one of them. */
const graze = (S: Stage) => {
  flock(S).forEach((p, i) =>
    Object.assign(p, { x: S.did.white ? 128 + i * 31 : FLOCK[i], y: 250, flip: true, rot: 0 }),
  );
  S.hero.tint = S.did.white ? "#ffffff" : undefined;
};
const koyun: Scene = {
  id: "tr-suru",
  name: "Köy yolu",
  letters: "KOYUN",
  intro: "Pansiyona iki kilometre. Yolun ortasında kalabalık bir sürü.",
  won: "Yol açıldı!",
  start: (S) => {
    S.hero.x = 76;
    for (const x of FLOCK) add(S, "KOYUN", x, 250, { keep: true, flip: true });
  },
  rest: graze,
  back: (g, _S, t) => {
    P.sky(g, "#6fb6ea", "#ffe9c0");
    P.clouds(g, t, 76, "rgba(255,255,255,.85)", 6);
    curve(g, "M-10 250C60 150 150 160 230 214C280 240 330 246 370 250Z", 0, 0, "#9fc06a", 0);
    /* down there on the right it is blue */
    curve(g, "M262 222C290 206 330 204 372 210V250H230C240 238 250 230 262 222Z", 0, 0, "#5ab4f0", 2.4);
    curve(g, "M-10 250C30 214 80 210 130 232C150 242 170 248 190 250Z", 0, 0, "#86ad55", 0);
    for (const [x, y] of [
      [30, 196],
      [62, 184],
      [112, 180],
    ]) {
      rod(g, [x, y, x, y - 12], C.wood, 4);
      oval(g, x, y - 20, 13, 11);
      done(g, "#7f9a4c");
    }
    P.ground(g, "#d9b98a", "#e9cfa4");
    for (let i = 0; i < 14; i++) {
      oval(g, spot(i, 2) * 360, 268 + spot(i, 5) * 60, 4, 2.4);
      done(g, "#b9966a", 0);
    }
  },
  words: {
    *UN(S) {
      const h = S.hero;
      yield* take(S, "UN", 0.5);
      const p = let_go(S);
      yield* arc(p, h.x, 176, 26, 0.35, 2.6);
      S.cue("puff", h.x, 190);
      S.cue("puff", h.x, 220);
      gone(S, p);
      const again = S.did.white;
      S.did.white = true;
      h.tint = "#ffffff";
      mood(h, "dizzy", "hop");
      if (again) {
        yield* talk(S, "Bir kat daha! Kuzular “anne” demeye başladı.", 2);
        return;
      }
      S.say("Çuval patladı. Tepeden tırnağa bembeyaz.");
      yield* wait(1.3);
      for (const q of flock(S)) S.cue("beast", q.x, 220);
      yield* both(...flock(S).map((q, i) => to(q, { x: 128 + i * 31 }, 0.9, even)));
      mood(h, "wow", "stand");
      yield* talk(S, "“Meee?” Sürü onu kendinden sandı.", 1.5);
    },
    *KOY(S) {
      const h = S.hero;
      if (!S.did.white) {
        mood(h, "love", "reach");
        S.say("Aşağıda masmavi bir koy! Ama yol yünle kaplı.");
        yield* wait(1.4);
        yield* walk(h, 136, 110);
        S.cue("beast", 172, 220);
        mood(h, "sad", "shrug");
        yield* wait(0.9);
        return;
      }
      mood(h, "happy", "up");
      S.say("“Meee!” dedi, koya doğru yürüdü. Hepsi peşinde.");
      yield* wait(0.9);
      for (const q of flock(S)) q.flip = false;
      yield* both(
        walk(h, 420, 120),
        ...flock(S).map((q, i) =>
          (function* (): Script {
            yield* wait(0.5 + (4 - i) * 0.1);
            yield* to(q, { x: q.x + 300 }, 2.5, even);
          })(),
        ),
      );
      h.hide = true;
      S.out = true;
    },
    *KOYUN(S) {
      const p = add(S, "KOYUN", 420, 250, { flip: true });
      yield* to(p, { x: 334 }, 0.7, even);
      S.cue("beast", 334, 220);
      mood(S.hero, "sad", "shrug");
      S.say("Bir koyun daha. Kalabalığı görünce o da durdu.");
      yield* wait(2.1);
      p.flip = false;
      yield* to(p, { x: 420 }, 0.7, even);
      gone(S, p, false);
    },
    *OYUN(S) {
      S.hero.face = -1;
      mood(S.hero, "asleep", "up");
      S.say("Saklambaç oynadılar. Yüze kadar saydı, döndü.");
      yield* wait(1.8);
      S.hero.face = 1;
      mood(S.hero, "wow", "stand");
      S.say("Kimse saklanmamış.");
      yield* wait(1.5);
    },
    *OY(S) {
      yield* take(S, "OY");
      S.cue("beast", 236, 220);
      S.say("Oyladılar: “Yol açılsın mı?” Bir evet, kırk hayır.");
      yield* wait(2.3);
    },
    *ON(S) {
      yield* take(S, "ON");
      yield* walk(S.hero, 136, 120);
      S.hero.pose = "reach";
      S.say("On lira uzattı. En öndeki aldı, çiğnedi, yuttu.");
      yield* wait(0.5);
      S.hero.hold = undefined;
      S.cue("bite", 168, 220);
      mood(S.hero, "wow");
      yield* wait(1.8);
    },
    *OYUK(S) {
      const p = add(S, "OYUK", 76, 250, { back: true, s: 1.2 });
      S.cue("dig", 76, 250);
      yield* to(S.hero, { y: 282 }, 0.4);
      S.say("Oyuğa saklandı. Hepsi eğilip ona baktı.");
      mood(S.hero, "sly");
      yield* wait(2.1);
      yield* to(S.hero, { y: 250 }, 0.3);
      gone(S, p);
    },
    *OKU(S) {
      const h = S.hero;
      h.pose = "reach";
      S.say("Kulak küpelerini okudu: otuz dört, otuz beş, otuz altı…");
      for (const q of flock(S)) {
        yield* to(q, { y: 236 }, 0.14);
        yield* to(q, { y: 250 }, 0.14);
      }
      mood(h, "asleep", "sleep");
      S.cue("snore", h.x, 210);
      S.say("Otuz yedide uyuyakaldı.");
      yield* wait(1.6);
    },
  },
  stuck: (S) =>
    S.did.white
      ? ["Bembeyaz oldu, sürü peşinden gelir. Denizin karaya sokulduğu küçük yere ne denir?", "KOY"]
      : ["Sürü kendine benzeyenin peşinden gider. Mutfakta her yanı bembeyaz yapan ne var?", "UN"],
  ways: [["UN", "KOY"]],
};
/* ---------- 17 the dog at the gate ---------- */
const GATE = 232;
const guards = (S: Stage) => {
  S.dogs.dog = { x: GATE, y: 250, face: -1, pose: "sit", t: 0 };
  S.v.door = 0;
};
const barks = function* (S: Stage, sec = 0.9): Script {
  S.dogs.dog.pose = "bark";
  S.cue("bark", GATE, 210);
  S.shake = 3;
  yield* wait(sec);
  S.dogs.dog.pose = "sit";
};
const kopek: Scene = {
  id: "tr-pansiyon",
  name: "Karabaş",
  letters: "KÖPEK",
  intro: "Pansiyon burası! Bahçe kapısının önünde de Karabaş oturuyor.",
  won: "İçeri girdi!",
  start: (S) => {
    S.hero.x = 84;
    guards(S);
  },
  rest: guards,
  back: (g, S, t) => {
    P.sky(g, "#f7a46a", "#ffe3b0");
    P.clouds(g, t, 70, "rgba(255,255,255,.7)", 5);
    box(g, 236, 96, 140, 154, 3);
    done(g, "#fff6e6");
    poly(g, [226, 96, 306, 52, 390, 96]);
    done(g, C.redD);
    for (const x of [254, 332]) {
      box(g, x, 112, 26, 28, 2);
      done(g, "#5aa0e8");
    }
    text(g, "PANSİYON", 306, 88, 13, "#fff", 3);
    /* a garden wall with flowers on it */
    box(g, -10, 190, 380, 60, 2);
    done(g, "#f4f1fa");
    for (let i = 0; i < 26; i++) {
      oval(g, spot(i, 3) * 200, 184 + spot(i, 6) * 20, 6);
      done(g, i % 3 ? "#e05a9c" : C.greenD, 1.4);
    }
    P.door(g, 290, S.v.door ?? 0, "gate", 250, 96, "#9fc06a");
    P.ground(g, "#c9a878", "#e0c397");
  },
  words: {
    *KEK(S) {
      const h = S.hero,
        again = S.did.friend;
      yield* take(S, "KEK");
      const p = let_go(S);
      yield* arc(p, GATE - 22, 242, 44, 0.5, 3);
      S.dogs.dog.pose = "eat";
      for (let i = 0; i < 3; i++) {
        S.cue("bite", GATE - 16, 236);
        yield* to(p, { s: 1 - (i + 1) * 0.3 }, 0.25);
      }
      gone(S, p, false);
      S.did.friend = true;
      S.dogs.dog.pose = "sit";
      S.cue("love", GATE, 190);
      mood(h, "happy", "stand");
      yield* talk(
        S,
        again ? "Onu da yedi. Göz göze geldiler: kek bitti." : "Ham! Kuyruk döndü de döndü. Ama yerinden kalkmadı.",
        2,
      );
    },
    *ÖP(S) {
      const h = S.hero,
        d = S.dogs.dog;
      if (!S.did.friend) {
        yield* walk(h, 160, 100);
        mood(h, "love", "kneel");
        yield* wait(0.5);
        S.say("Öpmeye eğildi. “Hırrr!” Daha tanışmadılar bile.");
        yield* barks(S);
        mood(h, "wow", "hop");
        yield* wait(1.1);
        return;
      }
      yield* walk(h, 190, 100);
      mood(h, "love", "kneel");
      S.cue("love", 210, 190);
      S.say("Alnından öptü. Karabaş eridi, yana devrildi.");
      yield* wait(1.3);
      S.cue("thud", 150, 250);
      d.pose = "run";
      d.face = -1;
      yield* to(d, { x: 132 }, 0.6);
      d.pose = "sleep";
      yield* wait(0.6);
      mood(h, "happy", "up");
      yield* wait(0.4);
      yield* open(S, 0.4);
      yield* through(S, 290);
    },
    *KÖPEK(S) {
      S.dogs.two = { x: -40, y: 250, face: 1, pose: "run", t: 0 };
      yield* to(S.dogs.two, { x: 176 }, 1, even);
      S.dogs.two.pose = "bark";
      S.cue("bark", 176, 210);
      S.say("Bir köpek daha geldi. Mahalleyi konuştular.");
      mood(S.hero, "sad", "folded");
      yield* wait(0.9);
      yield* barks(S, 0.9);
      S.dogs.two.pose = "run";
      S.dogs.two.face = -1;
      yield* to(S.dogs.two, { x: -50 }, 0.9, even);
      delete S.dogs.two;
    },
    *KEP(S) {
      const h = S.hero;
      h.wear = "KEP";
      mood(h, "happy", "stand");
      S.cue("pop", h.x, 180);
      yield* wait(0.5);
      yield* walk(h, 138, 110);
      S.say("Kep taktı. Karabaş diplomayı da görmek istedi.");
      yield* barks(S);
      mood(h, "wow");
      yield* walk(h, 30, 240);
      yield* wait(0.9);
      h.wear = undefined;
    },
    *KÖK(S) {
      const h = S.hero;
      for (let i = 0; i < 4; i++) {
        mood(h, "angry", i % 2 ? "kneel" : "reach");
        S.cue("dig", h.x + 18, 250);
        yield* wait(0.22);
      }
      h.hold = "KÖK";
      mood(h, "wow", "carry");
      S.cue("get", h.x, 200);
      S.say("Bir kök söktü. Karabaş kokladı: kemik değilmiş.");
      yield* wait(2.1);
    },
  },
  stuck: (S) =>
    S.did.friend
      ? ["Dost oldular ama yerinden kalkmıyor. Bayramda büyüklerin elini ne yaparsın?", "ÖP"]
      : ["Karabaş tatlıya dayanamaz. Fırında kabaran, dilim dilim yenen şey ne?", "KEK"],
  ways: [["KEK", "ÖP"]],
};
/* ---------- 18 the mosquito ---------- */
const fly = (g: G, x: number, y: number, t: number) => {
  const f = Math.sin(t * 60) * 3;
  for (const q of [-1, 1]) {
    oval(g, x - 2, y - 5 + f * q * 0.4, 6, 2.6, 0.7 * q - 0.5);
    done(g, "rgba(255,255,255,.8)", 1.2);
  }
  oval(g, x, y, 6, 2.6, 0.25);
  done(g, C.ink, 0);
  oval(g, x + 6, y + 1, 2.6);
  done(g, C.ink, 0);
  line(g, [x + 8, y + 2, x + 13, y + 6], C.ink, 1.4);
  for (const q of [-3, 1, 4]) line(g, [x + q, y + 1, x + q - 2, y + 8], C.ink, 1.2);
};
/** It comes close, and one hears it. */
function* buzz(S: Stage, sec = 0.9): Script {
  S.cue("beast", S.hero.x, 190);
  yield* to(S.v, { near: 1 }, sec * 0.6);
  yield* wait(sec * 0.4);
}
const yatak: Scene = {
  id: "tr-sinek",
  name: "Vızzz",
  letters: "YATAK",
  intro: "Pansiyonda ilk gece. Odada bir sivrisinek var. Yalnızca bir tane.",
  won: "Uyudu!",
  start: (S) => {
    S.hero.x = 176;
  },
  rest: (S) => {
    S.v.near = 0;
    S.v.dark = 0;
  },
  back: (g, S, t) => {
    g.fillStyle = "#59639c";
    g.fillRect(0, P.TOP, 360, 670);
    for (let i = 0; i < 12; i++) line(g, [i * 32, P.TOP, i * 32, 238], "rgba(255,255,255,.06)", 8);
    /* the balcony */
    box(g, 236, 96, 104, 154, 3);
    done(g, "#f4f1fa");
    g.fillStyle = "#1d2660";
    g.fillRect(243, 103, 90, 147);
    for (let i = 0; i < 9; i++) {
      oval(g, 248 + spot(i, 1) * 80, 108 + spot(i, 2) * 60, 1.4);
      done(g, "#fff", 0);
    }
    oval(g, 262, 126, 10);
    done(g, "#fff3cf", 0);
    for (let i = 0; i < 6; i++) rod(g, [248 + i * 16, 250, 248 + i * 16, 214], C.iron, 2.4);
    rod(g, [243, 213, 333, 213], C.iron, 3.4);
    if (S.did.lamp) {
      oval(g, 310, 152, 34);
      g.fillStyle = "rgba(255,224,122,.3)";
      g.fill();
    }
    line(g, [310, 103, 310, 142], C.ink, 2.4);
    oval(g, 310, 152, 9);
    done(g, S.did.lamp ? "#ffe98a" : "#8d88a8");
    /* the bed */
    for (const x of [28, 142]) rod(g, [x, 250, x, 206], C.wood, 5);
    box(g, 26, 222, 118, 16, 4);
    done(g, "#fff");
    box(g, 30, 211, 34, 14, 6);
    done(g, "#e6e4ef");
    P.ground(g, "#3c3a66", "#4b4880");
    line(g, [236, 250, 340, 250], C.ink, 3);
  },
  front: (g, S, t) => {
    if (S.v.cover) {
      box(g, 62, 204, 82, 32, 9);
      done(g, "#5aa0e8");
      for (const x of [80, 102, 124]) line(g, [x, 207, x, 233], "#3f7fc4", 3);
    }
    const k = S.v.near ?? 0,
      a = S.did.lamp
        ? [310 + Math.cos(t * 4) * 20, 150 + Math.sin(t * 5) * 14]
        : [160 + Math.cos(t * 1.9) * 54, 138 + Math.sin(t * 2.7) * 24],
      b = [(S.v.cover ? 62 : S.hero.x + 14) + Math.cos(t * 9) * 5, (S.v.cover ? 196 : 178) + Math.sin(t * 7) * 4];
    fly(g, a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, t);
  },
  words: {
    *YAK(S) {
      const h = S.hero;
      yield* walk(h, 226, 110);
      h.pose = "reach";
      S.cue("tick", 310, 150);
      const again = S.did.lamp;
      S.did.lamp = true;
      if (again) {
        yield* wait(0.3);
        mood(h, "sly", "stand");
        yield* talk(S, "O zaten yanıyor. Sinek sofrayı kurmuş bile.", 2);
        return;
      }
      mood(h, "sly", "stand");
      S.say("Balkonun ışığını yaktı. Vızzz… dışarı!");
      yield* wait(1.4);
      S.say("Lambanın çevresinde dönüyor. Oda sessiz.");
      yield* wait(1.5);
    },
    *YATAK(S) {
      const h = S.hero;
      yield* walk(h, 150, 110);
      yield* arc(h, 132, 226, 18, 0.35);
      /* with his head on the pillow */
      h.face = 1;
      mood(h, "asleep", "flat");
      S.v.cover = 1;
      if (!S.did.lamp) {
        S.say("Yatağa girdi, gözünü kapattı…");
        yield* wait(1);
        yield* buzz(S, 1);
        mood(h, "wow", "flat");
        S.say("Vızzzzz! Tam kulağının dibinde.");
        S.shake = 4;
        yield* wait(1.5);
        S.v.cover = 0;
        yield* arc(h, 176, 250, 18, 0.35);
        mood(h, "angry", "up");
        yield* wait(0.6);
        return;
      }
      S.say("Yatağa girdi. Ses yok. Ses yok. Hâlâ yok!");
      S.cue("snore", 48, 196);
      yield* wait(2.4);
      S.out = true;
    },
    *AYAK(S) {
      const h = S.hero;
      yield* walk(h, 150, 120);
      mood(h, "sly", "sit");
      const p = add(S, "AYAK", 176, 236);
      S.say("Ayağını yem diye uzattı…");
      yield* wait(1.3);
      yield* to(S.v, { near: 1 }, 0.4);
      S.cue("ouch", 176, 226);
      mood(h, "dizzy", "hop");
      S.say("Yem işe yaradı. Plan orada bitiyordu.");
      yield* wait(1.9);
      gone(S, p, false);
    },
    *KAYA(S) {
      const p = add(S, "KAYA", 196, -30, { s: 1.3 });
      mood(S.hero, "wow", "up");
      yield* to(p, { y: 236 }, 0.5, drop);
      S.shake = 12;
      S.cue("thud", 196, 250);
      S.say("Koca bir kaya! Yan oda uyandı. Sinek keyifli.");
      yield* wait(2.1);
      gone(S, p);
    },
    *YAKA(S) {
      yield* take(S, "YAKA", 0.5);
      S.hero.hold = undefined;
      mood(S.hero, "happy", "folded");
      S.say("Yakasını burnuna kadar çekti. Alnı açıkta.");
      yield* wait(1);
      yield* buzz(S);
      S.cue("ouch", S.hero.x, 180);
      mood(S.hero, "dizzy", "hop");
      yield* wait(0.9);
    },
    *KAY(S) {
      const h = S.hero;
      S.cue("whoosh", h.x, 240);
      yield* walk(h, 206, 220);
      mood(h, "wow", "fall");
      yield* arc(h, 220, 250, 20, 0.35);
      mood(h, "dizzy", "flat");
      S.cue("thud", 220, 250);
      S.shake = 7;
      S.say("Terliğe bastı, kaydı. Yukarıdan alkış gibi bir vızıltı.");
      yield* wait(2);
    },
    *ATAK(S) {
      const h = S.hero;
      S.say("Atağa geçti: terlik, gazete, yastık!");
      for (let i = 0; i < 4; i++) {
        mood(h, "angry", i % 2 ? "up" : "reach");
        S.cue("whoosh", h.x, 160);
        yield* walk(h, i % 2 ? 176 : 204, 200);
      }
      mood(h, "sad", "shrug");
      S.say("Maç sonucu: sinek üç, misafir sıfır.");
      yield* wait(1.8);
    },
    *AY(S) {
      yield* walk(S.hero, 222, 120);
      mood(S.hero, "love", "reach");
      S.say("Ay ışığında sineği gördü. Sinek de onu gördü.");
      yield* wait(1.2);
      yield* buzz(S);
    },
    *AT(S) {
      const p = add(S, "AT", 420, 250, { flip: true });
      yield* to(p, { x: 262 }, 0.9, even);
      S.say("At geldi, sinek kovmayı gösterdi. Kuyruk gerekiyormuş.");
      mood(S.hero, "sad", "stand");
      yield* wait(2.3);
      p.flip = false;
      yield* to(p, { x: 420 }, 0.9, even);
      gone(S, p, false);
    },
    *KAT(S) {
      yield* shows(S, "KAT", "Üst kata taşınmak istedi. Pansiyon tek katlı.");
    },
    *YAT(S) {
      yield* shows(S, "YAT", "“Yat!” dedi kendine. Tekne olanı geldi.");
    },
  },
  stuck: (S) =>
    S.did.lamp
      ? ["Sinek balkonda, oda sessiz. Uyumak için nereye uzanmalı?", "YATAK"]
      : ["Sivrisinek ışığa gider. Balkondaki lamba sönük. Lambayı ne yapmalı?", "YAK"],
  ways: [["YAK", "YATAK"]],
};
/* ---------- 19 the shade ---------- */
const beach = (g: G, t: number) => {
  P.sky(g, "#4aa8ea", "#d8f2ff");
  P.clouds(g, t, 60, "rgba(255,255,255,.8)", 4);
};
const sun = (g: G, x: number, y: number, t: number) => {
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6 + t * 0.15;
    line(g, [x + Math.cos(a) * 31, y + Math.sin(a) * 31, x + Math.cos(a) * 41, y + Math.sin(a) * 41], C.gold, 4);
  }
  oval(g, x, y, 25);
  done(g, C.gold);
};
const bed_ = (g: G, x: number, c: string) => {
  poly(g, [x - 30, 222, x + 14, 222, x + 32, 200, x + 37, 203, x + 19, 228, x - 30, 228]);
  done(g, "#fff");
  for (const q of [-24, 12]) rod(g, [x + q, 228, x + q, 240], C.ironL, 2.4);
  poly(g, [x - 24, 218, x + 12, 218, x + 27, 199, x + 31, 202, x + 15, 224, x - 24, 224]);
  done(g, c, 2);
};
const golge: Scene = {
  id: "tr-plaj",
  name: "Plaj",
  letters: "GÖLGE",
  intro: "Plajda kimse yok ama yer de yok: her şezlongda bir havlu yatıyor.",
  won: "Serinledi!",
  start: (S) => {
    S.hero.x = 112;
    S.hero.tint = "#f0906a";
  },
  rest: (S) => {
    S.hero.tint = "#f0906a";
    if (S.did.here) S.others.hasan = other("hasan", 196, { mood: "happy", size: 1.5 });
  },
  back: (g, S, t) => {
    beach(g, t);
    sun(g, 300, 64, t);
    P.water(g, 190, t, "#3f9fd8", false);
    P.ground(g, "#f2d596", "#fbe6b4", 214);
    for (const [x, c] of [
      [44, "#e4574f"],
      [134, "#8f5fa8"],
      [224, "#3aa79f"],
      [314, "#e8b23a"],
    ] as const)
      bed_(g, x, c);
    if (S.did.here) {
      g.fillStyle = "rgba(35,18,59,.3)";
      oval(g, 124, 254, 62, 11);
      g.fill();
    }
  },
  words: {
    *GEL(S) {
      const h = S.hero;
      mood(h, "happy", "up");
      if (S.did.here) {
        yield* talk(S, "“Gel!” Hasan Amca: “Geldim ya evladım!”", 1.9);
        return;
      }
      yield* talk(S, "“Hasan Amca! Gel, gel!”", 0.9);
      const b = (S.others.hasan = other("hasan", 440, { mood: "happy", size: 1.5 }));
      S.cue("step", 340, 250);
      yield* walk(b, 196, 130);
      S.did.here = true;
      S.cue("thud", 196, 250);
      S.shake = 4;
      yield* talk(S, "Hasan Amca geldi, tam güneşin önünde durdu.", 1.9);
    },
    *GÖLGE(S) {
      const h = S.hero;
      if (!S.did.here) {
        for (let i = 0; i < 4; i++) {
          mood(h, "wow", "sit");
          yield* wait(0.25);
          yield* walk(h, i % 2 ? 112 : 142, 160);
        }
        mood(h, "sad", "shrug");
        yield* talk(S, "Kendi gölgesine oturmak istedi. Hep bir adım önde.", 1.9);
        return;
      }
      mood(h, "love", "stand");
      yield* walk(h, 130, 90);
      h.tint = undefined;
      mood(h, "happy", "sit");
      S.say("Hasan Amca'nın gölgesi: serin, geniş, iki kişilik.");
      S.cue("yay", 130, 190);
      yield* wait(2.3);
      S.out = true;
    },
    *GÖL(S) {
      const p = add(S, "GÖL", S.hero.x, 252, { back: true, s: 0.2 });
      mood(S.hero, "dizzy", "stand");
      for (let i = 0; i < 4; i++) {
        S.cue("drip", S.hero.x + 8, 190);
        yield* to(p, { s: 0.5 + i * 0.35 }, 0.28);
      }
      S.say("O kadar terledi ki ayağının dibinde göl oldu.");
      yield* wait(1.9);
      gone(S, p);
    },
    *EL(S) {
      mood(S.hero, "fine", "up");
      const p = add(S, "EL", S.hero.x + 6, 160, { s: 0.9 });
      S.say("Elini alnına siper etti. Beş parmaklık serinlik.");
      yield* wait(2.1);
      gone(S, p);
    },
    *ÖL(S) {
      mood(S.hero, "dizzy", "fall");
      yield* wait(0.3);
      S.cue("thud", S.hero.x, 250);
      mood(S.hero, "asleep", "flat");
      S.say("“Öldüm sıcaktan!” Havlulardan hiçbiri kıpırdamadı.");
      yield* wait(2.2);
    },
  },
  stuck: (S) =>
    S.did.here
      ? ["Hasan Amca güneşi kapattı. Arkasına düşen o serin, karanlık şey ne?", "GÖLGE"]
      : ["Şemsiye de yok. Uzakta Hasan Amca var, iri adam. Ona ne diye seslenmeli?", "GEL"],
  ways: [["GEL", "GÖLGE"]],
};
/* ---------- 20 the sea ---------- */
const SHORE = 262;
const STEPS = [98, 128, 158, 188, 218, 246];
const deniz: Scene = {
  id: "tr-deniz",
  name: "Son tepe",
  letters: "DENİZ",
  intro: "İşte orada! Ama kum öğle güneşinde fırına dönmüş, ayağı da çıplak.",
  won: "Oh be!",
  done: "Sessizlik dört dakika sürdü. Beşinci bardak en güzeliydi.",
  start: (S) => {
    S.hero.x = 62;
  },
  back: (g, S, t) => {
    beach(g, t);
    sun(g, 64, 62, t);
    for (const [x, k] of [
      [210, 0.5],
      [330, 0.8],
    ]) {
      poly(g, [x, 186, x, 186 - 26 * k, x + 18 * k, 186]);
      done(g, "#fff", 2);
      poly(g, [x - 14 * k, 188, x + 20 * k, 188, x + 13 * k, 194, x - 8 * k, 194]);
      done(g, C.redD, 2);
    }
    P.ground(g, "#f2d596", "#fbe6b4");
    /* the air trembles over the sand */
    for (let i = 0; i < 5; i++)
      curve(
        g,
        "M0 0C3 -5 -3 -9 0 -14C3 -19 -3 -23 0 -28",
        96 + i * 36 + Math.sin(t * 3 + i) * 2,
        246,
        null,
        2,
        "rgba(255,120,60,.5)",
      );
    if (S.did.steps)
      for (const [i, x] of STEPS.entries()) {
        oval(g, x, 259 + (i % 2) * 7, 9, 4.5);
        done(g, "#b98a4a", 2);
      }
  },
  front: (g, S, t) => {
    g.save();
    g.beginPath();
    g.moveTo(SHORE, 250);
    for (let y = 250; y <= P.LOW; y += 10) g.lineTo(SHORE - (y - 250) * 0.35 + Math.sin(y * 0.09 + t * 2) * 4, y);
    g.lineTo(372, P.LOW);
    g.lineTo(372, 236);
    for (let x = 372; x >= SHORE; x -= 10) g.lineTo(x, 240 + ((372 - x) / 110) * 10 + Math.sin(x * 0.08 + t * 2) * 2);
    g.closePath();
    g.fillStyle = "rgba(74,168,234,.88)";
    g.fill();
    g.strokeStyle = "#fff";
    g.lineWidth = 3;
    g.stroke();
    g.restore();
    if (S.v.tray) thing(g, "ÇAY", 286, 222, t, 0.9);
  },
  words: {
    *İZ(S) {
      const h = S.hero;
      if (S.did.steps) {
        mood(h, "sly", "kneel");
        yield* talk(S, "Ayağını ize koydu. Terlik numarası tanıdık geldi.", 2);
        return;
      }
      mood(h, "wow", "kneel");
      yield* wait(0.5);
      S.did.steps = true;
      for (const x of STEPS) {
        S.cue("step", x, 258);
        yield* wait(0.12);
      }
      S.say("Kumda derin izler var! İçleri serin, suya kadar gidiyor.");
      mood(h, "happy", "up");
      yield* wait(2.2);
    },
    *DENİZ(S) {
      const h = S.hero;
      if (!S.did.steps) {
        mood(h, "happy");
        S.say("Denize koştu!");
        yield* walk(h, 142, 190);
        S.cue("ouch", 142, 240);
        S.say("Yandı, yandı, yandı! Geri, geri, geri!");
        for (let i = 0; i < 4; i++) {
          mood(h, "dizzy", i % 2 ? "hop" : "up");
          yield* arc(h, h.x - 20, 250, 16, 0.2);
        }
        h.face = 1;
        mood(h, "sad", "shrug");
        yield* wait(1);
        return;
      }
      mood(h, "happy", "up");
      S.say("Hop, hop, hop! Serin, serin, serin!");
      for (const x of STEPS) {
        S.cue("hop", x, 250);
        yield* arc(h, x, 250, 16, 0.24);
      }
      yield* arc(h, 318, 262, 46, 0.5);
      S.cue("splash", 318, 250);
      mood(h, "happy", "stand");
      yield* wait(0.5);
      S.say("Deniz. Sessizlik. Başka hiçbir şey.");
      mood(h, "asleep", "stand");
      yield* wait(2);
      S.cue("splash", 268, 250);
      const a = (S.others.aunt = other("aunt", 268, { face: 1, y: 300, mood: "happy" }));
      yield* to(a, { y: 262 }, 0.5);
      a.pose = "reach";
      S.v.tray = 1;
      S.cue("clank", 286, 222);
      mood(h, "wow", "up");
      yield* talk(S, "“Üşümüşsündür sen. Çay koydum!”", 2);
      mood(h, "happy", "stand");
      h.face = -1;
      S.cue("yay", 292, 180);
      yield* wait(0.7);
      S.out = true;
    },
    *DİZ(S) {
      yield* shows(S, "DİZ", "Su ne kadar derin? Uzaktan baktı: diz boyu.");
    },
    *DİZE(S) {
      yield* shows(S, "DİZE", "Bir dize yazdı: “Ey mavi! Ayağım yanıyor.”");
    },
    *İN(S) {
      const h = S.hero;
      S.say("“İn bakalım!” Tepeden indi. Tepe de onunla indi.");
      mood(h, "wow", "sit");
      S.cue("whoosh", h.x, 250);
      yield* to(h, { x: 96 }, 0.6);
      S.cue("puff", 96, 246);
      mood(h, "dizzy", "hop");
      yield* wait(1.6);
    },
    *EZ(S) {
      const p = add(S, "kale", 88, 250);
      S.cue("pop", 88, 236);
      yield* wait(0.5);
      yield* arc(S.hero, 88, 250, 20, 0.3);
      S.cue("squish", 88, 250);
      yield* to(p, { s: 0.3 }, 0.1);
      mood(S.hero, "wow", "stand");
      const b = (S.others.guest = other("cocuk", -40, { face: 1, mood: "angry" }));
      yield* walk(b, 48, 200);
      b.pose = "up";
      yield* talk(S, "Kumdan kaleyi ezdi. Kralı yedi yaşında ve kızgın.", 2.1);
      gone(S, p);
      yield* walk(b, -40, 200);
    },
    *ZEN(S) {
      const h = S.hero;
      mood(h, "asleep", "sit");
      S.say("Zen. Kum sıcak değil. Kum sıcak değil…");
      yield* wait(1.9);
      S.cue("ouch", h.x, 250);
      mood(h, "dizzy", "hop");
      S.say("Kum sıcak.");
      yield* wait(1.2);
    },
    *ZİNDE(S) {
      const h = S.hero;
      S.say("Zinde! Bir şınav, iki şınav…");
      for (let i = 0; i < 2; i++) {
        mood(h, "angry", "flat");
        yield* wait(0.4);
        h.pose = "kneel";
        yield* wait(0.3);
      }
      S.cue("ouch", h.x, 250);
      mood(h, "dizzy", "up");
      S.say("Şimdi elleri de yandı.");
      yield* wait(1.4);
    },
  },
  stuck: (S) =>
    S.did.steps
      ? ["Artık basacak serin yerler var. Bunca yolu ne için geldi? Mavi, tuzlu…", "DENİZ"]
      : ["Buradan biri yürüyüp suya girmiş. Kumda yürüyen, arkasında ne bırakır?", "İZ"],
  ways: [["İZ", "DENİZ"]],
};
export const shore = {
  title: "Sahil",
  blurb: "Az kaldı. Hep az kaldı.",
  levels: [koyun, kopek, yatak, golge, deniz],
};
