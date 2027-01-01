// Ev yolu: the way home, scenes 6 to 10, and who comes when he makes tea.
import { box, C, curve, done, line, oval, poly, rod, spot, words as text } from "../../spell-your-way-out/src/art.ts";
import { thing } from "../../spell-your-way-out/src/figures.ts";
import { lamp, off, open, other, sea, through } from "../../spell-your-way-out/src/moves.ts";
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
import { drops_by, flat, sofa, table, talk } from "./visit.ts";
import "./looks.ts";
/** He holds it, and something is said about it. */
function* shows(S: Stage, what: string, line = THINGS[what].say, sec = 1.9): Script {
  yield* take(S, what);
  S.say(line);
  yield* wait(sec);
}
/* ---------- 6 the ferry ---------- */
const TOPX = 262,
  TOPY = 104;
const vapur: Scene = {
  id: "tr-vapur",
  name: "Vapur",
  letters: "SİMİT",
  intro: "Vapur kalkmıyor. Bacasının üstünde bir martı oturuyor.",
  won: "Vapur kalktı!",
  start: (S) => {
    S.hero.x = 92;
    S.v.sail = 0;
  },
  back: (g, S, t) => {
    sea(g, t, "#8fd0f5", "#ffe6c4");
    /* the town on the other side, and the landing stage that stays behind */
    const k = S.v.sail ?? 0;
    g.fillStyle = "#8f9cc4";
    for (let i = 0; i < 12; i++) {
      const x = i * 44 - 40 - k * 70,
        h = 14 + spot(i, 3) * 26;
      g.fillRect(x, 214 - h, 38, h);
      if (i % 4 === 1) {
        oval(g, x + 19, 214 - h, 17, 13);
        g.fill();
        g.fillRect(x + 42, 214 - h - 30, 4, 50);
      }
    }
    P.water(g, 214, t * 0.7, "#5ab4f0", false);
    rod(g, [30 - k * 420, 196, 30 - k * 420, 300], C.wood, 7);
    rod(g, [8 - k * 420, 206, 8 - k * 420, 300], C.wood, 7);
    /* the ferry */
    box(g, 142, 168, 196, 82, [8, 8, 0, 0]);
    done(g, "#fff8ea", 3);
    for (let i = 0; i < 5; i++) (oval(g, 166 + i * 36, 206, 10), done(g, "#9cc4f0"));
    box(g, 132, 160, 216, 9, 3);
    done(g, C.wood);
    box(g, TOPX - 22, TOPY, 44, 56, 3);
    done(g, C.gold, 3);
    box(g, TOPX - 22, TOPY + 10, 44, 12, 0);
    done(g, C.ink, 0);
    if (S.v.steam || k)
      for (let i = 0; i < 6; i++) {
        const q = (t * 0.5 + i / 6) % 1;
        oval(g, TOPX - q * (20 + k * 60) + Math.sin(t * 2 + i) * 5, TOPY - 6 - q * 90, 8 + q * 15);
        g.fillStyle = `rgba(255,255,255,${0.9 * (1 - q)})`;
        g.fill();
      }
    if (!S.did.gull) {
      oval(g, TOPX, TOPY - 10, 15, 10);
      done(g, "#fff");
      curve(g, "M-17 -4C-6 -12 4 -8 8 0C0 4 -10 4 -17 -4Z", TOPX, TOPY - 10, "#c9cede", 2);
      oval(g, TOPX - 11, TOPY - 22, 7);
      done(g, "#fff");
      poly(g, [TOPX - 17, TOPY - 23, TOPX - 27, TOPY - 20, TOPX - 17, TOPY - 18]);
      done(g, C.gold, 1.8);
      oval(g, TOPX - 13, TOPY - 23, 1.5);
      done(g, C.ink, 0);
    }
    curve(g, "M0 0H372V16C300 46 80 46 36 40C16 34 4 18 0 0Z", 4, 250, "#f4f1fa", 3);
    line(g, [14, 264, 372, 264], C.redD, 5);
    line(g, [4, 250, 372, 250], C.ink, 3);
  },
  front: (g, _S, t) => {
    P.water(g, 284, t, "#3f93d8");
  },
  words: {
    *SİMİT(S) {
      yield* take(S, "SİMİT");
      if (S.did.gull) {
        S.say("Bu simidi kendi yedi. Arkasına baka baka.");
        for (let i = 0; i < 3; i++) {
          S.cue("bite", S.hero.x + 14, 198);
          yield* wait(0.35);
        }
        S.hero.hold = undefined;
        yield* wait(0.8);
        return;
      }
      const p = let_go(S, { s: 0.8 });
      S.hero.pose = "up";
      S.cue("whoosh");
      const fly = (function* (): Script {
        yield* wait(0.55);
        S.did.gull = true;
        const m = add(S, "marti", TOPX, TOPY - 14, { flip: true });
        S.cue("beast", TOPX, TOPY);
        yield* to(m, { x: 190, y: 74 }, 0.45);
        S.cue("bite", 180, 76);
        gone(S, p, false);
        yield* to(m, { x: -50, y: 30 }, 1.1, even);
        gone(S, m, false);
      })();
      yield* both(arc(p, 178, 78, 40, 1, 8), fly);
      S.say("Simit gitti, martı gitti. Baca boş, kazan soğuk.");
      yield* wait(1.4);
    },
    *İSTİM(S) {
      S.v.steam = 1;
      S.cue("stink", TOPX, TOPY - 10);
      if (!S.did.gull) {
        mood(S.hero, "sad", "shrug");
        S.say("Martı orayı hamam sandı. Artık hiç kalkmaz.");
        yield* wait(2.1);
        S.v.steam = 0;
        return;
      }
      mood(S.hero, "happy", "up");
      S.say("İstim arkadan geldi, vapur önden gitti!");
      S.cue("horn", TOPX, TOPY);
      yield* to(S.v, { sail: 1 }, 2.6);
      S.out = true;
    },
    *İSİM(S) {
      yield* shows(S, "İSİM", "Martıya isim koydu: Rıfat. Rıfat hiç bakmadı.");
    },
    *MİS(S) {
      S.hero.rot = -0.12;
      mood(S.hero, "happy", "up");
      S.cue("whoosh");
      S.say("Mis gibi deniz havası. Azıcık da mazot.");
      yield* wait(1.9);
      S.hero.rot = 0;
    },
    *SİM(S) {
      S.cue("gift", 180, 230);
      mood(S.hero, "love", "reach");
      S.say("Deniz ışıl ışıl. Meğer birisi sim dökmüş.");
      yield* wait(1.9);
    },
    *TİM(S) {
      yield* drops_by(S, "agent", "Kurtarma timi geldi. Martıyla fotoğraf çekip gitti.");
    },
    *İS(S) {
      mood(S.hero, "wow", "up");
      S.cue("stink", S.hero.x, 190);
      yield* wait(0.5);
      S.hero.tint = "#4c4a5c";
      mood(S.hero, "dizzy", "shrug");
      S.say("Bacaya baktı, üstüne is yağdı. Bakmasaydı.");
      yield* wait(1.9);
    },
  },
  stuck: (S) =>
    S.did.gull
      ? ["Baca boş ama kazan soğuk. Eskiler vapurun buharına ne derdi?", "İSTİM"]
      : ["Martı oradan kolay kalkmaz. Havaya susamlı bir şey atılsa belki…", "SİMİT"],
  ways: [["SİMİT", "İSTİM"]],
};
/* ---------- 7 backgammon ---------- */
const tavla: Scene = {
  id: "tr-tavla",
  name: "Tavla",
  letters: "NAZAR",
  intro: "“Beni yenmeden geçemezsin!” diyor Hasan Amca. Kimse yenememiş.",
  won: "Mars!",
  start: (S) => {
    S.hero.x = 122;
    S.others.hasan = other("hasan", 244, { pose: "sit", mood: "sly" });
  },
  rest: (S) => Object.assign(S.others.hasan, { mood: S.did.eye ? "sad" : "sly", pose: "sit", x: 244, face: -1 }),
  back: (g, S) => {
    P.room(g, "#a9c4b0", "#9db8a4", "#6d5a52", "#816c60");
    lamp(g, 188, 84);
    box(g, 24, 104, 78, 58, 3);
    done(g, C.wood);
    for (const y of [122, 150]) {
      line(g, [28, y, 98, y], C.ink, 2.6);
      for (let i = 0; i < 4; i++) tea(g, 40 + i * 16, y - 9, 0, 0.55);
    }
    text(g, "KIRAATHANE", 276, 118, 16, C.cream, 4);
    P.door(g, 322, S.v.door ?? 1, "wood", 250, 112, "#8fd0f5");
    /* table, board, chairs */
    for (const x of [140, 236]) {
      box(g, x - 12, 226, 26, 6, 2);
      done(g, C.woodD);
      for (const q of [-8, 10]) line(g, [x + q, 232, x + q, 249], C.ink, 3.4);
    }
    for (const q of [166, 210]) rod(g, [q, 220, q, 249], C.wood, 4);
    box(g, 156, 213, 64, 8, 2);
    done(g, C.wood);
    poly(g, [162, 213, 168, 201, 208, 201, 214, 213]);
    done(g, "#7c3f2c");
    for (let i = 0; i < 6; i++) {
      poly(g, [168 + i * 7, 212, 175 + i * 7, 212, 172 + i * 6.6, 204]);
      done(g, i % 2 ? C.cream : C.gold, 0);
    }
    if (!S.did.eye) tea(g, 212, 200, 0.8, 0.7);
  },
  words: {
    *NAZAR(S) {
      const h = S.others.hasan;
      yield* take(S, "NAZAR");
      if (S.did.eye) {
        S.say("Bir nazar daha mı? Adamcağızın çayı da kalmadı.");
        yield* wait(1.9);
        return;
      }
      yield* talk(S, "“Maşallah amca, sen hiç yenilmiyorsun!”", 1.5);
      S.cue("huh", 240, 180);
      S.did.eye = true;
      S.cue("clank", 212, 200);
      S.cue("splash", 224, 206);
      S.shake = 6;
      mood(h, "wow", "sit");
      S.say("Nazar değdi! Çayı devrildi, zarı masanın altına kaçtı.");
      yield* wait(2.1);
    },
    *ZAR(S) {
      const h = S.others.hasan;
      yield* take(S, "ZAR");
      const p = let_go(S, { s: 0.7 });
      yield* arc(p, 188, 200, 34, 0.5, 9);
      S.cue("tick", 188, 200);
      yield* wait(0.3);
      if (!S.did.eye) {
        mood(S.hero, "sad", "shrug");
        mood(h, "happy", "sit");
        S.say("Ona hep yek geldi, Hasan Amca'ya düşeş. Yine.");
        S.cue("laugh", 244, 180);
        yield* wait(2);
        gone(S, p);
        return;
      }
      S.say("Düşeş! Bir düşeş daha! Bir daha!");
      mood(S.hero, "happy", "up");
      S.cue("yay", 188, 190);
      yield* wait(1.3);
      mood(h, "angry", "sit");
      yield* talk(S, "“Zar tuttun sen! … Geç bakalım, geç.”", 1.6);
      gone(S, p, false);
      yield* walk(S.hero, 300);
      yield* through(S, 326);
    },
    *NAR(S) {
      yield* take(S, "NAR");
      const p = let_go(S);
      yield* to(p, { y: 242 }, 0.25, drop);
      S.cue("splash", p.x, 242);
      S.shake = 4;
      gone(S, p);
      mood(S.hero, "happy", "up");
      S.say("Yere nar çaldı, bereket gelsin diye. Paspas geldi.");
      yield* wait(2);
    },
    *NAZ(S) {
      S.hero.face = -1;
      mood(S.hero, "sly", "folded");
      S.say("Nazlandı: “Yok, ben oynamam.” Kimse ısrar etmedi.");
      yield* wait(1.5);
      S.hero.face = 1;
      mood(S.hero, "sad", "folded");
      yield* wait(0.6);
    },
    *ANA(S) {
      yield* drops_by(S, "ana", "“Üşüyeceksin! Atletini giydin mi?” Burada da buldu.", 76, -40);
    },
    *NARA(S) {
      mood(S.hero, "sing", "up");
      S.cue("roar");
      S.shake = 10;
      yield* talk(S, "“Heeeeyt!”", 0.9);
      mood(S.others.hasan, "wow", "sit");
      mood(S.hero, "fine", "stand");
      S.say("Kahve sustu. Sonra biri sordu: “Çay mı, oralet mi?”");
      yield* wait(1.9);
    },
    *AZAR(S) {
      S.others.guest = other("garson", 40, { face: 1, hold: "ÇAY" });
      S.hero.face = -1;
      yield* walk(S.others.guest, 78, 120);
      mood(S.others.guest, "angry", "carry");
      mood(S.hero, "sad", "stand");
      yield* talk(S, "Garsondan azar işitti: “Ya oyna ya çay söyle!”", 2);
      yield* walk(S.others.guest, -40, 150);
      delete S.others.guest;
    },
  },
  stuck: (S) =>
    S.did.eye
      ? ["Hasan Amca'nın şansı döndü! Peki tavlada ne atılır?", "ZAR"]
      : ["Bu adama ne zar işler ne akıl. Ona ancak bir göz değer…", "NAZAR"],
  ways: [["NAZAR", "ZAR"]],
};
/* ---------- 8 the wedding ---------- */
const LINE: [string, number][] = [
  ["damat", 130],
  ["gelin", 168],
  ["davetli", 206],
  ["komsu", 244],
  ["yolcu", 282],
];
/** All of them dance, the whole time. */
const dancing = (S: Stage) => {
  for (const [who, x] of LINE) S.others[who] = other(who, x, { pose: "hop", mood: "happy", y: FLOOR });
};
const dugun: Scene = {
  id: "tr-dugun",
  name: "Düğün",
  letters: "HALAYT",
  intro: "Sokakta düğün var. Kol kola girmişler, geçecek yer yok.",
  won: "Öbür uçtan çıktı!",
  start: (S) => {
    S.hero.x = 58;
    dancing(S);
  },
  rest: dancing,
  back: (g, S, t) => {
    P.night(g, 250, "#2b2a6e", "#8a6ab8");
    for (let i = 0; i < 4; i++) {
      const h = 96 + spot(i, 3) * 50;
      box(g, i * 96 - 14, 250 - h, 90, h, 2);
      done(g, ["#6a5a9c", "#7c5a8c", "#5b6a9c", "#75609c"][i]);
      for (let k = 0; k < 6; k++) {
        box(g, i * 96 + (k % 3) * 25, 262 - h + Math.floor(k / 3) * 32, 14, 17, 1);
        done(g, spot(i * 7 + k, 2) > 0.35 ? "#ffe9a8" : "#3b3553", 1.6);
      }
    }
    /* strings of lamps from house to house */
    for (const [y, q] of [
      [92, 0],
      [116, 1.5],
    ]) {
      const p: number[] = [];
      for (let x = -10; x <= 370; x += 20) p.push(x, y + Math.sin((x / 360) * Math.PI) * 26);
      line(g, p, C.ink, 2);
      for (let i = 0; i < p.length; i += 2) {
        oval(g, p[i], p[i + 1] + 5, 4.6);
        done(g, Math.sin(t * 4 + i + q) > 0 ? [C.gold, C.red, "#7fd0ff"][(i / 2) % 3] : "#fff3cf", 1.4);
      }
    }
    P.ground(g, "#4c4a68", "#6d6a92");
    if (S.v.dream) {
      curve(
        g,
        "M-76 40C-100 10 -84 -30 -52 -28C-36 -62 36 -62 52 -28C88 -30 98 12 74 40C40 56 -44 56 -76 40Z",
        132,
        118,
        "#e6f4ff",
      );
      g.save();
      g.translate(132 - 47, 112 - 96);
      g.scale(0.55, 0.55);
      g.translate(85, 0);
      sofa(g, 0, "#8f5fa8");
      g.restore();
    }
  },
  front: (g, S, t) => {
    /* hands, and the handkerchief of the first one */
    const y = (i: number) => FLOOR - 44 - Math.abs(Math.sin(t * 11 + i)) * 7;
    for (let i = 1; i < LINE.length; i++) {
      const [a, b] = [S.others[LINE[i - 1][0]], S.others[LINE[i][0]]];
      if (a && b) line(g, [a.x + 8, y(i), (a.x + b.x) / 2, y(i) + 5, b.x - 8, y(i)], C.ink, 4);
    }
    const last = S.others[LINE[LINE.length - 1][0]];
    if (last) thing(g, "mendil", last.x + 12, FLOOR - 74, t, 0.9);
  },
  words: {
    *HALAY(S) {
      mood(S.hero, "happy");
      yield* walk(S.hero, 92);
      S.hero.pose = "hop";
      S.cue("yay", 92, 180);
      S.say("Halaya bir ucundan girdi…");
      yield* wait(1);
      for (const [, x] of LINE) {
        S.cue("hop", x, 250);
        yield* to(S.hero, { x: x + 19 }, 0.42, even);
      }
      S.say("…öbür ucundan çıktı. Cebinde üç davetiye daha.");
      S.hero.pose = "hop";
      yield* wait(0.9);
      yield* off(S);
    },
    *HAYAL(S) {
      S.v.dream = 1;
      mood(S.hero, "love", "stand");
      S.cue("dots", S.hero.x + 10, 170);
      S.say("Hayal kurdu: kendi koltuğu, terliği, biraz sessizlik.");
      yield* wait(2.2);
      S.v.dream = 0;
    },
    *HALA(S) {
      yield* drops_by(S, "hala", "Hala yanağını sıktı: “Darısı başına!”", 94, -40);
    },
    *HALAT(S) {
      yield* take(S, "HALAT");
      S.hero.pose = "climb";
      for (let i = 0; i < 4; i++) {
        S.cue("creak");
        yield* to(S.hero, { x: S.hero.x + (i % 2 ? 7 : -7) }, 0.25);
      }
      S.say("Halat çekelim dediler. Yedi kişiye karşı bir.");
      mood(S.hero, "dizzy", "kneel");
      yield* wait(1.7);
    },
    *TAY(S) {
      yield* take(S, "TAY", 0.3);
      const p = let_go(S);
      yield* arc(p, 98, 250, 12, 0.3);
      S.say("Tay da oynadı. Ritmi herkesten iyi.");
      for (let i = 0; i < 5; i++) {
        S.cue("hop", p.x, 250);
        yield* arc(p, 98, 250, 16, 0.32);
      }
      p.flip = true;
      yield* to(p, { x: -50 }, 0.9, even);
      gone(S, p, false);
    },
    *YAT(S) {
      const p = add(S, "YAT", 110, -30);
      mood(S.hero, "wow", "up");
      yield* to(p, { y: 250 }, 0.5, drop);
      S.cue("thud", 110, 250);
      S.shake = 9;
      S.say("Damadın yatı varmış. Kız tarafı öyle duymuş.");
      yield* wait(2.1);
      gone(S, p);
    },
    *AT(S) {
      const p = add(S, "AT", -50, 250);
      yield* to(p, { x: 96 }, 1, even);
      S.cue("beast", 96, 200);
      S.say("Gelin atı. Düğünün en sakin davetlisi.");
      yield* wait(1.9);
      p.flip = true;
      yield* to(p, { x: -60 }, 0.9, even);
      gone(S, p, false);
    },
    *AY(S) {
      yield* shows(S, "AY", "Balayına daha var. Ay erken gelmiş.");
    },
    *ALAY(S) {
      for (const [who] of LINE) S.others[who].pose = "laugh";
      S.cue("laugh", 200, 170);
      mood(S.hero, "sad", "shrug");
      yield* wait(0.9);
      mood(S.hero, "happy", "laugh");
      S.say("Adımıyla alay ettiler. Görünce kendi de güldü.");
      yield* wait(1.8);
    },
    *AL(S) {
      mood(S.hero, "happy", "reach");
      S.cue("talk");
      yield* wait(0.3);
      S.hero.hold = "ÜST";
      mood(S.hero, "wow", "carry");
      S.say("“Al, tak bunu!” Takı sırasına girmiş, haberi yok.");
      yield* wait(2);
    },
  },
  stuck: () => ["Aralarından geçilmez ama aralarına girilir! Düğünde kol kola ne çekilir?", "HALAY"],
  ways: [["HALAY"]],
};
/* ---------- 9 who is it? ---------- */
const kimo: Scene = {
  id: "tr-kimo",
  name: "Kim o?",
  letters: "BENKAT",
  intro: "Evine geldi! Anahtarı Teyzede kalmış. Komşunun ziline bastı.",
  won: "Kapı açıldı!",
  start: (S) => {
    S.hero.x = 96;
  },
  back: (g, S) => {
    P.night(g);
    P.bricks(g, "#c98f78", "#bd836c", 118, 0, 260, 250);
    line(g, [118, 0, 118, 250], C.ink, 3);
    line(g, [118, 0, 360, 0], C.ink, 3);
    for (let i = 0; i < 6; i++) {
      const on = !S.v.dark && spot(i, 9) > 0.2;
      box(g, 200 + (i % 3) * 50, 14 + Math.floor(i / 3) * 50, 30, 34, 2);
      done(g, on ? "#ffe9a8" : "#3b3553");
      line(
        g,
        [215 + (i % 3) * 50, 14 + Math.floor(i / 3) * 50, 215 + (i % 3) * 50, 48 + Math.floor(i / 3) * 50],
        C.ink,
        2,
      );
    }
    P.ground(g, "#5b5876", "#8d88a8");
    P.door(g, 284, S.v.door ?? 0, "iron", 250, 112);
    /* the bells */
    box(g, 138, 166, 34, 52, 4);
    done(g, C.ironL);
    for (let i = 0; i < 3; i++) line(g, [144, 172 + i * 4, 166, 172 + i * 4], C.ink, 1.6);
    for (let i = 0; i < 6; i++) {
      oval(g, 148 + (i % 2) * 14, 190 + Math.floor(i / 2) * 9, 3.2);
      done(g, i === 2 ? C.red : "#fff", 1.4);
    }
    if (S.v.tape) {
      box(g, 138, 192, 34, 9, 1);
      done(g, "#ffe9b0", 1.6);
    }
  },
  front: (g, S) => {
    if (S.out || S.v.door || S.v.dark) return;
    const line1 = S.did.me ? "Hangi ben?" : "Kim o?";
    box(g, 126, 116, 94, 28, 12);
    done(g, "#fff");
    poly(g, [150, 142, 166, 142, 155, 158]);
    done(g, "#fff");
    box(g, 130, 130, 86, 13, 6);
    done(g, "#fff", 0);
    text(g, line1, 173, 136, 15, C.ink, 0);
  },
  words: {
    *BEN(S) {
      yield* walk(S.hero, 116);
      mood(S.hero, "happy", "reach");
      if (S.did.me) {
        yield* talk(S, "“Ben işte, ben!” Sesini yükseltti. Yardımı olmadı.");
        return;
      }
      yield* talk(S, "“Ben!”", 0.9);
      S.did.me = true;
      S.cue("talk", 155, 180);
      mood(S.hero, "sad", "shrug");
      S.say("“Hangi ben?” Güzel soru. Yıllardır düşünüyor.");
      yield* wait(2);
    },
    *KAT(S) {
      yield* walk(S.hero, 116);
      S.hero.pose = "reach";
      if (!S.did.me) {
        yield* talk(S, "“Üçüncü kat!” “Katı sormadım evladım, kim o?”", 2.1);
        return;
      }
      yield* talk(S, "“Üçüncü kattaki ben!” “Haa, sen misin! Desene!”", 2);
      S.cue("itch", 284, 190);
      S.cue("lock", 284, 190);
      yield* open(S, 0.5);
      yield* walk(S.hero, 268);
      yield* through(S, 288);
    },
    *ANKET(S) {
      yield* take(S, "ANKET");
      yield* walk(S.hero, 112);
      yield* talk(S, "“İyi akşamlar, kısa bir anket için…”", 1.3);
      S.v.dark = 1;
      S.cue("shut");
      mood(S.hero, "wow", "carry");
      S.say("Bütün apartmanın ışığı söndü.");
      yield* wait(1.9);
      S.v.dark = 0;
    },
    *BANK(S) {
      const p = add(S, "BANK", 60, 250, { back: true });
      S.cue("thud", 60, 250);
      yield* walk(S.hero, 56, 120);
      S.hero.face = 1;
      mood(S.hero, "happy", "sit");
      S.say("Bankta iki dakika oturdu. Hemen memleketi konuştu.");
      yield* wait(2.1);
      gone(S, p);
    },
    *BANT(S) {
      yield* take(S, "BANT");
      yield* walk(S.hero, 114);
      S.hero.hold = undefined;
      S.hero.pose = "reach";
      S.v.tape = 1;
      for (let i = 0; i < 4; i++) {
        S.cue("bell", 155, 180);
        S.shake = 4;
        yield* wait(0.3);
      }
      S.say("Zili bantladı. Herkes uyandı, kapı hâlâ kapalı.");
      mood(S.hero, "wow", "shrug");
      yield* wait(1.9);
      S.v.tape = 0;
    },
    *AT(S) {
      const p = add(S, "AT", -50, 250);
      yield* to(p, { x: 58 }, 0.8, even);
      S.cue("beast", 80, 200);
      S.say("“Kim o?” At kişnedi. “Yanlış kapı,” dediler.");
      yield* wait(2);
      p.flip = true;
      yield* to(p, { x: -60 }, 0.8, even);
      gone(S, p, false);
    },
    *ET(S) {
      yield* shows(S, "ET", "Et almış. Buzdolabı üçüncü katta, kendi aşağıda.");
    },
    *BAK(S) {
      yield* walk(S.hero, 118);
      mood(S.hero, "happy", "reach");
      S.cue("tick", 155, 176);
      S.say("“Kameraya bak.” Baktı. “Başka tarafa bak.” Onu da yaptı.");
      yield* wait(2.3);
    },
  },
  stuck: (S) =>
    S.did.me
      ? ["Apartmanda herkes “ben”. Nerede oturduğunu söylese? Hangi …", "KAT"]
      : ["“Kim o?” diye sorulunca, kim olursa olsun aynı şeyi söyler.", "BEN"],
  ways: [["BEN", "KAT"]],
};
/* ---------- 10 at home ---------- */
/** The smell of tea goes down the stairs, and everybody from the whole day comes up. */
function* all_come(S: Stage): Script {
  S.cue("bell", 300, 180);
  mood(S.hero, "wow", "stand");
  yield* talk(S, "Ding dong! “Çayın kokusunu aldık!”", 1);
  S.v.door = 1;
  const who = ["aunt", "koca", "hasan", "komsu", "sofor"];
  yield* both(
    ...who.map((look, i) =>
      (function* (): Script {
        yield* wait(i * 0.3);
        const b = other(look, 308, { mood: "happy" });
        S.others[look] = b;
        S.cue("step", 308, 250);
        yield* walk(b, 146 + i * 36, 120);
        b.face = -1;
      })(),
    ),
  );
  S.v.glasses = 1;
  S.cue("clank", 120, 200);
  S.others.aunt.pose = "reach";
  yield* talk(S, "Teyze: “Biz fazla oturmayalım, kalkalım.”", 1.8);
  mood(S.hero, "happy", "up");
  yield* talk(S, "“Aaa, daha erken! Oturun!”", 1.5);
  for (const k of who) mood(S.others[k], "happy", "up");
  S.cue("yay", 200, 150);
  yield* wait(0.5);
  S.out = true;
}
const ev: Scene = {
  id: "tr-ev",
  name: "Ev hâli",
  letters: "ÇAYCI",
  intro: "Evinde! Koltuk, terlik, sessizlik. Biraz fazla sessizlik.",
  won: "Hoş geldiniz!",
  done: "O akşam kimse kaşığını bardağın üstüne koymadı.",
  start: (S) => {
    S.hero.x = 84;
  },
  back: (g, S, t) => {
    flat(g, "#cfdcee", "#bccbe2", "#7f6a8c");
    P.window_(g, 172, 122, 62, 52);
    lamp(g, 92, 92);
    sofa(g, 46, "#4f8f9f");
    table(g, 128, 54);
    if (S.v.tea) tea(g, 120, 200, 1, 0.85);
    if (S.v.glasses) for (const x of [108, 134, 147]) tea(g, x, 201, 1, 0.75);
    P.door(g, 308, S.v.door ?? 0, "wood", 250, 118, "#ffe9a8");
    text(g, "…", 232, 190 + Math.sin(t) * 2, 20, "rgba(35,18,59,.25)", 0);
  },
  words: {
    *ÇAY(S) {
      yield* take(S, "ÇAY");
      yield* walk(S.hero, 92);
      S.hero.hold = undefined;
      S.v.tea = 1;
      S.cue("clank", 120, 200);
      mood(S.hero, "fine", "stand");
      S.say("Bir bardak çay. Tek bardak. Tavşan kanı.");
      yield* wait(1.8);
      yield* all_come(S);
    },
    *ÇAYCI(S) {
      S.v.door = 1;
      S.others.cayci = other("cayci", 308, { hold: "ÇAY" });
      yield* walk(S.others.cayci, 156, 130);
      S.others.cayci.pose = "reach";
      yield* talk(S, "“On iki çay, abi.” “Ben tek kişiyim.” “Şimdilik.”", 2);
      S.v.tea = S.v.glasses = 1;
      yield* walk(S.others.cayci, 308, 190);
      delete S.others.cayci;
      S.v.door = 0;
      yield* all_come(S);
    },
    *AYI(S) {
      const p = add(S, "AYI", 410, 250, { flip: true });
      S.v.door = 1;
      yield* to(p, { x: 150 }, 1.2, even);
      S.cue("roar", 150, 210);
      mood(S.hero, "wow", "up");
      S.say("Ayı da uğradı. Armut yokmuş, kalkıp gitti.");
      yield* wait(2);
      p.flip = false;
      yield* to(p, { x: 420 }, 1, even);
      gone(S, p, false);
      S.v.door = 0;
    },
    *ACI(S) {
      yield* take(S, "ACI");
      S.cue("bite", S.hero.x + 14, 198);
      yield* wait(0.5);
      S.hero.hold = undefined;
      S.hero.tint = "#ff5c49";
      mood(S.hero, "dizzy", "hop");
      S.say("“Acı! Su! Su!” Koşup getiren olmadı.");
      yield* wait(2);
    },
    *AÇI(S) {
      yield* shows(S, "AÇI", "Koltuğun açısı tam televizyona göre. Yanı boş.");
    },
    *AY(S) {
      yield* walk(S.hero, 146);
      S.hero.pose = "reach";
      S.say("Ay da tek başına. Ama o alışkın.");
      mood(S.hero, "sad");
      yield* wait(2);
    },
    *AÇ(S) {
      mood(S.hero, "sad", "folded");
      S.cue("squish");
      S.say("Aç. Dolapta yarım limon. Aklına Teyzenin sarması geldi.");
      yield* wait(2.2);
    },
  },
  stuck: () => ["Ev çok sessiz. Bir şey demlese, kokusu her kapıyı çalar…", "ÇAY"],
  ways: [["ÇAY"], ["ÇAYCI"]],
};
export const way = {
  title: "Ev yolu",
  blurb: "Bazen bir kelime yetmez. İkincisi de lazım.",
  levels: [vapur, tavla, dugun, kimo, ev],
};
