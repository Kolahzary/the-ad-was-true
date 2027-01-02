// Tatil yolu: on the way to the sea, scenes 11 to 15. The guests from scene 10 are still there.
import { box, C, curve, done, line, oval, poly, rod, words as text } from "../../spell-your-way-out/src/art.ts";
import type { G } from "../../spell-your-way-out/src/art.ts";
import { thing } from "../../spell-your-way-out/src/figures.ts";
import { lamp, open, other, through } from "../../spell-your-way-out/src/moves.ts";
import type { Scene } from "../../spell-your-way-out/src/moves.ts";
import * as P from "../../spell-your-way-out/src/places.ts";
import { add, arc, both, even, gone, let_go, mood, take, to, wait, walk } from "../../spell-your-way-out/src/stage.ts";
import type { Script, Stage } from "../../spell-your-way-out/src/stage.ts";
import { tea } from "./things.ts";
import { drops_by, flat, sofa, table, talk } from "./visit.ts";
import "./looks.ts";
/** He holds it, and something is said about it. */
export function* shows(S: Stage, what: string, line: string, sec = 2): Script {
  yield* take(S, what);
  S.say(line);
  yield* wait(sec);
}
/* ---------- 11 the guests who stay ---------- */
const GUESTS = ["aunt", "koca", "hasan", "komsu"];
const all = (S: Stage) => GUESTS.map((k) => S.others[k]);
const uyku: Scene = {
  id: "tr-uyku",
  name: "Kalkan yok",
  letters: "UYKUM",
  intro: "Saat gece yarısı. “Biz kalkalım” diyeli iki saat oldu.",
  won: "Gittiler!",
  start: (S) => {
    S.hero.x = 88;
    GUESTS.forEach((k, i) => (S.others[k] = other(k, 178 + i * 42, { mood: "happy" })));
  },
  rest: (S) =>
    all(S).forEach((b, i) =>
      Object.assign(b, { x: 178 + i * 42, y: 250, face: -1, mood: "happy", pose: "stand", rot: 0 }),
    ),
  back: (g, S, t) => {
    flat(g, "#aebcd8", "#9dacca", "#75628a");
    P.window_(g, 196, 116, 62, 52);
    lamp(g, 100, 92);
    sofa(g, 44, "#4f8f9f");
    table(g, 130, 54);
    for (const x of [110, 123, 137, 150]) tea(g, x, 201, 1, 0.72);
    /* midnight */
    oval(g, 286, 112, 21);
    done(g, "#fff");
    line(g, [286, 112, 286, 98], C.ink, 3);
    line(g, [286, 112, 287, 102], C.ink, 4);
    if (S.v.blanket) {
      curve(g, "M-26 0C-24 -30 20 -34 26 0Z", S.hero.x, 250, "#d86a9a");
      for (const x of [-12, 2, 14]) line(g, [S.hero.x + x, 247, S.hero.x + x, 232], "#fff", 2);
    }
    void t;
  },
  words: {
    *UYKU(S) {
      const yawn = function* (b: Stage["hero"]): Script {
        mood(b, "sing", "up");
        S.cue("whoosh", b.x, 190);
        yield* wait(0.75);
        mood(b, "asleep", "stand");
      };
      S.say("Uykusu geldi. Öyle bir esnedi ki…");
      yield* yawn(S.hero);
      yield* wait(0.5);
      S.say("Önce teyze esnedi, sonra enişte, sonra herkes.");
      for (const b of all(S)) yield* yawn(b);
      yield* wait(0.4);
      S.others.aunt.mood = "fine";
      yield* talk(S, "“E hadi, bize yol göründü.”", 1.3);
      yield* both(
        ...all(S).map((b, i) =>
          (function* (): Script {
            yield* wait(0.25 * (3 - i));
            yield* walk(b, 420, 130);
            b.hide = true;
          })(),
        ),
      );
      mood(S.hero, "happy", "up");
      S.cue("yay", S.hero.x, 180);
      yield* wait(0.5);
      S.out = true;
    },
    *UYU(S) {
      mood(S.hero, "asleep", "sit");
      S.cue("snore", S.hero.x, 200);
      const a = S.others.aunt;
      yield* wait(0.5);
      yield* walk(a, 122, 120);
      S.v.blanket = 1;
      S.say("Uyudu. Teyze üstünü örttü, sohbet fısıltıyla sürdü.");
      yield* wait(2.2);
      S.v.blanket = 0;
      mood(S.hero, "wow", "up");
      S.say("Uyandı. Hepsi yerli yerinde.");
      yield* walk(a, 178, 130);
      yield* wait(0.9);
    },
    *YUM(S) {
      mood(S.hero, "asleep", "stand");
      S.say("Gözlerini yumdu. Açınca gitmiş olurlar belki.");
      yield* wait(1.7);
      const b = (S.others.guest = other("sofor", 400, { mood: "happy" }));
      yield* walk(b, 146, 260);
      mood(S.hero, "wow", "up");
      S.say("Açtı. Bir kişi daha gelmiş.");
      yield* wait(1.6);
      yield* walk(b, 420, 260);
    },
    *KUYU(S) {
      const h = S.others.hasan;
      mood(h, "sing", "up");
      yield* talk(S, "“Askerde bir kuyu kazdık, tam kırk metre!”", 1.8);
      mood(S.hero, "sad", "folded");
      h.pose = "reach";
      yield* talk(S, "“Şimdi, birinci metrede…”", 1.6);
    },
    *KUM(S) {
      const p = add(S, "saat", 104, 212);
      S.cue("tick", 104, 200);
      mood(S.hero, "sly", "reach");
      S.say("Masaya kum saati koydu. Kum bitti, sohbet bitmedi.");
      for (let i = 0; i < 4; i++) {
        yield* wait(0.5);
        S.cue("tick", 104, 200);
      }
      mood(S.hero, "sad", "shrug");
      yield* to(p, { rot: Math.PI }, 0.4);
      yield* wait(0.3);
      gone(S, p);
    },
    *KUYUM(S) {
      const [a, , , k] = all(S);
      a.hold = "KUYUM";
      a.pose = "carry";
      mood(k, "love", "reach");
      yield* talk(S, "“Kuyumcuda gram kaç para olmuş, duydun mu?”", 1.7);
      mood(S.hero, "dizzy", "shrug");
      yield* talk(S, "Yarım saat daha.", 1);
      a.hold = undefined;
    },
    *UYUM(S) {
      S.say("Dört kaşık, aynı anda: şıngır, şıngır. Tam uyum.");
      for (let i = 0; i < 6; i++) {
        for (const b of all(S)) b.rot = i % 2 ? 0.1 : -0.1;
        S.cue("tick", 200, 200);
        mood(S.hero, "dizzy", i % 2 ? "stand" : "shrug");
        yield* wait(0.34);
      }
    },
  },
  stuck: () => ["Bir kişi esnedi mi, herkes esner. Geç olunca insanın gözünden ne akar?", "UYKU"],
  ways: [["UYKU"]],
};
/* ---------- 12 the suitcase ---------- */
const HEAP = 196;
const heap = (g: G, k: number) => {
  if (k <= 0) return;
  g.save();
  g.translate(HEAP, 250);
  g.scale(1, k);
  curve(g, "M-62 0C-58 -26 -44 -30 -34 -46C-20 -66 6 -70 18 -54C34 -48 50 -26 60 0Z", 0, 0, "#8fb3dc");
  curve(g, "M-60 0C-50 -20 -26 -22 -8 -6L-4 0Z", 0, 0, "#e4574f");
  curve(g, "M4 0C10 -24 40 -24 58 0Z", 0, 0, "#8fd06a");
  curve(g, "M-30 -40C-16 -30 8 -28 22 -46C10 -60 -18 -62 -30 -40Z", 0, 0, C.cream);
  for (const x of [-14, -3, 8]) line(g, [x, -55, x + 2, -36], C.redD, 2.4);
  curve(g, "M34 -34L48 -44L60 -30L48 -24Z", 0, 0, C.gold);
  g.restore();
};
const valiz: Scene = {
  id: "tr-valiz",
  name: "Hazırlık",
  letters: "VALİZ",
  intro: "Denize gidiyor! Bilet telefonda, telefon da bu yığının içinde.",
  won: "Yola çıktı!",
  start: (S) => {
    S.hero.x = 92;
    S.v.heap = 1;
  },
  rest: (S) => {
    S.v.heap = 1;
    S.v.door = 0;
  },
  back: (g, S) => {
    flat(g, "#cfdcee", "#bccbe2", "#7f6a8c");
    /* the next morning */
    box(g, 79, 88, 74, 64, 3);
    done(g, "#8d88a8");
    box(g, 85, 94, 62, 52, 1);
    done(g, "#9fdcff", 1.6);
    oval(g, 130, 110, 8);
    done(g, C.gold, 1.6);
    line(g, [116, 94, 116, 146], "#8d88a8", 4);
    sofa(g, 44, "#4f8f9f");
    P.door(g, 312, S.v.door ?? 0, "wood", 250, 118, "#ffe9a8");
    if (S.v.lava) {
      curve(g, "M0 250C40 244 70 256 120 250C170 244 210 257 260 250C300 245 330 255 360 250V620H0Z", 0, 0, "#ff7a2c");
      for (const x of [40, 150, 246, 330]) (oval(g, x, 268, 11, 4), done(g, "#ffb13c", 0));
    }
  },
  front: (g, S) => heap(g, S.v.heap ?? 1),
  words: {
    *ZİL(S) {
      const h = S.hero;
      if (S.did.phone) {
        h.hold = "telefon";
        mood(h, "wow", "carry");
        S.cue("bell", h.x, 200);
        yield* talk(S, "Bu sefer ses cebinden geldi. Annesi: “Vardın mı?”", 2);
        return;
      }
      mood(h, "sly", "stand");
      for (let i = 0; i < 3; i++) {
        S.cue("bell", HEAP, 220);
        yield* to(S.v, { heap: 1.07 }, 0.12);
        yield* to(S.v, { heap: 1 }, 0.14);
        yield* wait(0.14);
      }
      S.say("Zırrr! Ses yığının dibinden geliyor.");
      yield* walk(h, 128, 130);
      for (let i = 0; i < 4; i++) {
        mood(h, "angry", i % 2 ? "kneel" : "reach");
        S.cue("dig", 146, 236);
        yield* wait(0.25);
      }
      S.did.phone = true;
      h.hold = "telefon";
      mood(h, "happy", "carry");
      S.cue("get", h.x, 200);
      yield* talk(S, "Telefon burada! Bilet de içinde.", 1.6);
    },
    *VALİZ(S) {
      const h = S.hero,
        found = S.did.phone;
      yield* take(S, "VALİZ", 0.4);
      const p = let_go(S, { s: 1.5 });
      yield* arc(p, 136, 226, 20, 0.35);
      mood(h, "fine", "reach");
      yield* to(S.v, { heap: 0 }, 0.9);
      S.cue("squish", p.x, p.y);
      yield* arc(h, p.x, 222, 50, 0.45);
      h.pose = "sit";
      S.cue("thud", p.x, p.y);
      S.shake = 6;
      if (!found) {
        mood(h, "happy");
        S.say("Kapandı! Her şey valizde.");
        yield* wait(1.5);
        mood(h, "wow", "up");
        S.say("Her şey. Telefon da. Bilet de. Hepsini geri çıkardı.");
        yield* arc(h, 92, 250, 20, 0.35);
        yield* to(S.v, { heap: 1 }, 0.6);
        mood(h, "sad", "shrug");
        yield* wait(1.3);
        return;
      }
      mood(h, "angry", "sit");
      S.say("Oturdu, zıpladı, fermuarı çekti. Valiz kapandı!");
      for (let i = 0; i < 2; i++) yield* arc(h, p.x, 222, 16, 0.3);
      S.cue("clank", p.x, p.y);
      yield* wait(0.9);
      yield* arc(h, p.x + 30, 250, 16, 0.3);
      gone(S, p, false);
      h.hold = "VALİZ";
      yield* open(S, 0.4);
      yield* through(S, 314);
    },
    *VALİ(S) {
      yield* drops_by(S, "vali", "Vali geldi: “Bu yığının açılışını yapalım.”", 272, 420);
    },
    *İZ(S) {
      mood(S.hero, "sly", "kneel");
      const p = add(S, "İZ", S.hero.x + 26, 240, { s: 0.8 });
      S.say("Yerde bir ayak izi. Hasan Amca yine terlik giymemiş.");
      yield* wait(2.3);
      gone(S, p);
    },
    *LAV(S) {
      S.v.lava = 1;
      S.cue("squish", S.hero.x, 250);
      mood(S.hero, "wow", "up");
      S.say("Yer lav! Basan yanar!");
      yield* arc(S.hero, 46, 220, 50, 0.5);
      mood(S.hero, "happy", "up");
      yield* wait(1.5);
      S.v.lava = 0;
      mood(S.hero, "sad", "shrug");
      S.say("Otuz dört yaşında. Yığın hâlâ orada.");
      yield* arc(S.hero, 92, 250, 20, 0.35);
      yield* wait(1.2);
    },
    *AV(S) {
      const h = S.hero;
      S.say("Ava çıktı. Yığına sessizce yaklaştı…");
      mood(h, "sly");
      yield* walk(h, 124, 50, "sneak");
      h.pose = "reach";
      S.cue("whoosh", 146, 220);
      yield* wait(0.4);
      mood(h, "happy", "up");
      yield* talk(S, "Bir çorap yakaladı. Eşi kaçtı.", 1.7);
    },
    *AL(S) {
      const h = S.hero;
      yield* walk(h, 124, 120);
      h.pose = "reach";
      yield* to(S.v, { heap: 1.14 }, 0.5);
      S.cue("squish", HEAP, 220);
      mood(h, "sad", "shrug");
      yield* talk(S, "Bir kazak aldı, yerine iki kazak geldi.", 1.8);
      yield* to(S.v, { heap: 1 }, 0.3);
    },
  },
  stuck: (S) =>
    S.did.phone
      ? ["Telefon cebinde. Bu kadar eşya tatile neyin içinde gider?", "VALİZ"]
      : ["Telefon yığının içinde, sesi açık. Kapıda da olur, okulda da: ne çalar?", "ZİL"],
  ways: [["ZİL", "VALİZ"]],
};
/* ---------- 13 the lift ---------- */
const kapici: Scene = {
  id: "tr-asansor",
  name: "Üç buçuk",
  letters: "KAPICI",
  intro: "Taksi aşağıda bekliyor. Asansör iki katın arasında durdu.",
  won: "Çıktı, merdivenden indi!",
  start: (S) => {
    S.hero.x = 104;
  },
  rest: (S) => {
    S.v.door = 0;
  },
  back: (g, S, t) => {
    const y = S.v.shift ?? 0;
    P.bricks(g, "#8d6a62", "#80605a", 0, P.TOP, 360, 262 - P.TOP);
    g.save();
    g.translate(0, y);
    /* ropes, and the cabin */
    for (const x of [170, 182]) line(g, [x, P.TOP, x, 84], C.ink, 3);
    box(g, 34, 84, 292, 172, 6);
    done(g, "#b9b4cf", 3.4);
    box(g, 44, 94, 272, 152, 3);
    done(g, "#e6dcc4");
    for (const x of [98, 152, 206]) line(g, [x, 96, x, 246], "rgba(35,18,59,.14)", 2);
    /* the mirror, and the list of buttons */
    box(g, 62, 116, 44, 74, 3);
    done(g, S.v.clean ? "#eaffff" : "#b7d6e6");
    line(g, [72, 176, 94, 132], "#fff", S.v.clean ? 5 : 2.4);
    box(g, 150, 128, 32, 66, 4);
    done(g, "#8d88a8");
    for (let i = 0; i < 8; i++) {
      oval(g, 159 + (i % 2) * 14, 137 + Math.floor(i / 2) * 11, 3.8);
      done(g, i === 6 && Math.sin(t * 6) > 0 ? C.red : "#fff", 1.6);
    }
    box(g, 220, 98, 50, 20, 3);
    done(g, "#2b2440");
    text(g, S.did.level ? "3" : "3½", 245, 113, 15, "#ff7a5c", 0);
    P.door(g, 245, S.v.door ?? 0, "iron", 250, 118, S.did.level ? "#ffe9a8" : "#a8564a");
    if (!S.did.level && (S.v.door ?? 0) > 0.5) {
      for (const q of [-98, -76, -54, -32, -10]) line(g, [226, 250 + q, 275, 250 + q], "#7c3a33", 2.4);
      text(g, "BEN DE", 251, 184, 11, "#fff", 0);
      text(g, "KALDIM", 251, 197, 11, "#fff", 0);
    }
    g.restore();
    P.ground(g, "#4c4664", "#5d567a", 256);
  },
  words: {
    *KAPI(S) {
      yield* walk(S.hero, S.did.level ? 190 : 196);
      S.hero.pose = "reach";
      S.cue("clank", 236, 200);
      yield* open(S, 0.5);
      if (S.did.level) {
        S.say("Kapı açıldı: üçüncü kat! Merdiven de varmış.");
        mood(S.hero, "happy", "up");
        yield* wait(1);
        yield* through(S, 246);
        return;
      }
      mood(S.hero, "wow", "stand");
      S.say("Kapıyı açtı: duvar. Ondan önce kalan biri yazı yazmış.");
      yield* wait(2.3);
      yield* to(S.v, { door: 0 }, 0.3);
      S.cue("shut", 246, 200);
    },
    *KAPICI(S) {
      mood(S.hero, "wow", "up");
      if (S.did.level) {
        yield* talk(S, "“İnsene artık!” diye seslendi kapıcı yukarıdan.", 2);
        return;
      }
      S.say("“Rıza Efendiii!” Kapıcı yukarıdan: “Geldim, geldim!”");
      yield* wait(1.9);
      S.say("Kolu elle çevirdi: gıcır, gıcır, gıcır…");
      S.hero.pose = "stand";
      for (let i = 0; i < 5; i++) {
        S.cue("clank", 176, 90);
        S.shake = 4;
        mood(S.hero, i % 2 ? "wow" : "dizzy");
        yield* wait(0.3);
      }
      S.did.level = true;
      S.cue("bell", 245, 110);
      mood(S.hero, "happy", "up");
      yield* talk(S, "Ding! Tam katın hizasında.", 1.3);
    },
    *KAP(S) {
      yield* take(S, "KAP");
      S.say("Teyzenin yolluğu: bir kap sarma. Beklemek kolaylaştı.");
      for (let i = 0; i < 3; i++) {
        S.cue("bite", S.hero.x + 14, 198);
        mood(S.hero, i % 2 ? "happy" : "wow");
        yield* wait(0.5);
      }
      yield* wait(0.8);
    },
    *ACI(S) {
      yield* take(S, "ACI");
      S.cue("bite", S.hero.x + 14, 198);
      yield* wait(0.3);
      S.hero.hold = undefined;
      S.hero.tint = "#ff5c49";
      mood(S.hero, "dizzy", "hop");
      S.say("Acı biber yedi. Asansörde su yok. Hava da yok.");
      yield* wait(2.1);
    },
    *AKICI(S) {
      yield* walk(S.hero, 134);
      mood(S.hero, "sing", "reach");
      S.cue("talk", 160, 180);
      S.say("Alarm düğmesine derdini akıcı akıcı anlattı. Düğme dinledi.");
      yield* wait(2.3);
    },
    *PAK(S) {
      S.hero.face = -1;
      yield* take(S, "PAK", 0.4);
      for (let i = 0; i < 4; i++) {
        S.hero.pose = i % 2 ? "reach" : "up";
        S.cue("squish", 84, 160);
        yield* wait(0.25);
      }
      S.v.clean = 1;
      mood(S.hero, "happy", "stand");
      S.say("Aynayı sildi, pırıl pırıl. Artık iki kişiler.");
      yield* wait(2);
      S.v.clean = 0;
    },
  },
  stuck: (S) =>
    S.did.level
      ? ["Asansör artık katın hizasında. Çıkmak için neyi açması lazım?", "KAPI"]
      : ["Bu binada bozulan her şeye bakan biri var: çöpü de o alır, kaloriferi de o yakar.", "KAPICI"],
  ways: [["KAPICI", "KAPI"]],
};
/* ---------- 14 the child behind him ---------- */
const seat = (g: G, x: number, c: string) => {
  box(g, x - 27, 176, 15, 66, 6);
  done(g, c);
  box(g, x - 28, 170, 17, 20, 5);
  done(g, "#fff", 2);
  box(g, x - 20, 228, 38, 14, 5);
  done(g, c);
  for (const q of [-12, 10]) rod(g, [x + q, 242, x + q, 250], C.iron, 3);
};
/** The foot behind him goes on. */
function* kicks(S: Stage, n = 2): Script {
  const { x } = S.hero;
  for (let i = 0; i < n; i++) {
    S.others.child.rot = -0.18;
    S.cue("thud", x - 20, 220);
    S.shake = 3;
    yield* to(S.hero, { x: x + 7 }, 0.08);
    S.others.child.rot = 0;
    yield* to(S.hero, { x }, 0.16);
  }
}
const sits = (S: Stage) => {
  mood(S.hero, "sad", "sit");
  Object.assign(S.others.child, { x: 132, pose: "sit", mood: "happy", rot: 0, face: 1, hold: undefined });
  Object.assign(S.others.sleeper, { pose: "sit", mood: "asleep", rot: 0 });
  Object.assign(S.others.lady, { pose: "sit", mood: "fine", rot: 0, face: 1 });
};
const cocuk: Scene = {
  id: "tr-otobus",
  name: "Arka koltuk",
  letters: "ÇOCUK",
  intro: "Yol on iki saat. Arkadaki daha ilk dakikada tekmeye başladı.",
  won: "Yol sessiz!",
  start: (S) => {
    S.hero.x = 190;
    S.others.child = other("cocuk", 132);
    S.others.lady = other("komsu", 66);
    S.others.sleeper = other("yolcu", 258);
    for (const b of [S.hero, ...Object.values(S.others)]) b.face = 1;
    sits(S);
  },
  rest: sits,
  back: (g, S, t) => {
    g.fillStyle = "#e9e4f2";
    g.fillRect(0, P.TOP, 360, 670);
    box(g, -10, 44, 380, 16, 0);
    done(g, "#c9c2dc");
    /* the land goes by */
    for (let i = 0; i < 4; i++) {
      const x = 8 + i * 90;
      g.save();
      box(g, x, 84, 76, 66, 8);
      done(g, "#9fdcff");
      g.clip();
      for (let k = 0; k < 7; k++) {
        const q = ((((k * 74 - t * 90) % 518) + 518) % 518) - 70;
        curve(g, "M-50 0C-30 -34 30 -34 50 0Z", q, 152, k % 2 ? "#8fc25a" : "#c9b45e", 2);
      }
      g.restore();
      box(g, x, 84, 76, 66, 8);
      g.strokeStyle = C.ink;
      g.lineWidth = 3;
      g.stroke();
    }
    for (const [x, c] of [
      [66, "#3f6f9c"],
      [132, "#3f6f9c"],
      [194, "#3f6f9c"],
      [258, "#3f6f9c"],
    ] as const)
      seat(g, x, c);
    P.ground(g, "#5b5480", "#4a4370");
    void S;
  },
  words: {
    *OKU(S) {
      const h = S.hero,
        { child, lady, sleeper } = S.others;
      h.face = -1;
      h.hold = "kitap";
      mood(h, "fine", "sit");
      S.say("“Bir varmış, bir yokmuş…” diye okudu.");
      yield* wait(1.2);
      yield* kicks(S, 1);
      mood(child, "wow");
      yield* wait(0.9);
      S.say("Tekme durdu. Dev tam kapıya gelmişken…");
      mood(lady, "wow");
      mood(sleeper, "wow");
      sleeper.face = -1;
      yield* wait(1.9);
      S.say("Bütün otobüs dinledi. Şoför radyoyu kıstı.");
      yield* wait(1.9);
      mood(child, "asleep");
      S.cue("snore", child.x, 200);
      S.say("Kitap bitti, çocuk daldı. Şoför: “Eee, sonra?”");
      mood(h, "happy");
      yield* wait(2.1);
      S.out = true;
    },
    *UÇ(S) {
      const c = S.others.child,
        p = add(S, "ucak", 204, 196);
      S.cue("whoosh", 204, 196);
      S.say("Kâğıttan uçak yaptı. Uçtu!");
      yield* arc(p, 330, 190, 46, 0.9);
      gone(S, p, false);
      mood(c, "happy", "up");
      S.say("“Bir daha! Bir daha! Bir daha!”");
      yield* wait(0.6);
      c.pose = "sit";
      yield* kicks(S, 4);
      yield* wait(0.5);
    },
    *OKÇU(S) {
      const b = (S.others.guest = other("okcu", 400, { mood: "sly" }));
      yield* walk(b, 300, 130);
      mood(b, "sly", "reach");
      S.others.child.mood = "love";
      yield* talk(S, "Okçu bindi: “Kafasında elma tutacak biri lazım.”", 2);
      mood(S.hero, "wow", "sit");
      yield* walk(b, 420, 150);
    },
    *OK(S) {
      const p = add(S, "OK", 226, 158);
      S.cue("pop", 226, 158);
      S.say("Ok çıkışı gösteriyor. Saatte doksanla gidiyorlar.");
      yield* to(p, { rot: Math.PI }, 0.4);
      yield* wait(1);
      yield* kicks(S);
      yield* wait(0.6);
      gone(S, p);
    },
    *KOÇ(S) {
      const p = add(S, "KOÇ", 420, 250, { flip: true });
      yield* to(p, { x: 312 }, 0.8, even);
      S.cue("beast", 312, 220);
      mood(S.hero, "wow", "sit");
      S.say("Koç bindi. Onun da bileti varmış, cam kenarı.");
      yield* wait(2.1);
      p.flip = false;
      yield* to(p, { x: 430 }, 0.7, even);
      gone(S, p, false);
    },
    *ÇOCUK(S) {
      const b = (S.others.guest = other("cocuk", -40, { face: 1, mood: "happy" }));
      yield* walk(b, 98, 170);
      S.say("Bir çocuk daha! Artık ritim tutuyorlar.");
      b.pose = "hop";
      yield* kicks(S, 5);
      yield* wait(0.6);
      yield* walk(b, -40, 190);
    },
  },
  stuck: () => ["Arkadakinin canı sıkılıyor. Çantada bir masal kitabı var. Kitapla ne yapılır?", "OKU"],
  ways: [["OKU"]],
};
/* ---------- 15 the rest stop ---------- */
const BUS = 262;
const bus = (g: G, x: number, k: number) => {
  for (const q of [-54, 50]) {
    oval(g, x + q, 240, 14);
    done(g, C.ink);
    oval(g, x + q, 240, 6);
    done(g, C.ironL, 2);
  }
  box(g, x - 92, 128, 196, 106, [16, 12, 6, 6]);
  done(g, "#fff");
  box(g, x - 92, 196, 196, 16, 0);
  done(g, C.redD, 2);
  for (const q of [-40, -3, 34, 70]) {
    box(g, x + q, 142, 31, 32, 4);
    done(g, "#9fdcff");
  }
  /* the door is in front, where he stands */
  box(g, x - 82, 142, 32, 90, 3);
  done(g, "#4c4664");
  box(g, x - 82, 142, 32 * (1 - k * 0.8), 90, 3);
  done(g, "#9fdcff");
  text(g, "DENİZ TUR", x + 14, 192, 13, C.redD, 0);
};
const PEOPLE = ["komsu", "yolcu", "davetli", "cocuk"];
const mola: Scene = {
  id: "tr-tesis",
  name: "On dakika",
  letters: "LOKMA",
  intro: "On dakika demişlerdi. Dokuzuncuda otobüs kapısını kapattı.",
  won: "Yetişti!",
  start: (S) => {
    S.hero.x = 112;
  },
  rest: (S) => {
    S.v.bus = 0;
    S.v.door = 0;
  },
  back: (g, S, t) => {
    P.sky(g, "#6fb6ea", "#ffe9c0");
    P.clouds(g, t, 80, "rgba(255,255,255,.85)", 7);
    curve(g, "M-20 250C40 170 120 190 190 214C260 180 330 190 390 250Z", 0, 0, "#9fc06a", 0);
    /* the place where one eats */
    box(g, -14, 132, 92, 118, 3);
    done(g, "#f0d9b0");
    poly(g, [-16, 132, 86, 132, 74, 112, -16, 112]);
    done(g, C.redD);
    text(g, "TESİS", 34, 128, 13, "#fff", 3);
    box(g, 10, 156, 44, 34, 3);
    done(g, "#9fdcff");
    P.ground(g, "#8d88a8", "#a9a4c4");
    for (let i = 0; i < 4; i++) {
      box(g, 14 + i * 100, 300, 56, 8, 1);
      done(g, "#fff", 0);
    }
    const shake = S.v.bus ? 0 : Math.sin(t * 30) * 0.7;
    bus(g, BUS + (S.v.bus ?? 0), S.v.door ?? 0);
    if (!S.v.door) {
      oval(g, BUS + 112 + Math.sin(t * 5) * 3, 234 + shake, 6);
      done(g, "rgba(90,80,110,.4)", 0);
    }
    if (S.v.stand) {
      box(g, 24, 214, 50, 36, 3);
      done(g, C.woodL);
      thing(g, "LOKMA", 49, 200, t, 1.1);
    }
  },
  words: {
    *LOKMA(S) {
      S.v.stand = 1;
      S.cue("pop", 49, 200);
      mood(S.hero, "sing", "up");
      yield* talk(S, "“Hayrına lokma dağıtıyorlar! Bedava!”", 1.5);
      S.cue("brake", BUS, 230);
      S.v.door = 1;
      mood(S.hero, "sly", "stand");
      S.say("Otobüs bir anda boşaldı. Şoför de kuyrukta.");
      yield* both(
        ...PEOPLE.concat("sofor").map((k, i) =>
          (function* (): Script {
            yield* wait(i * 0.28);
            const b = (S.others[k] = other(k, BUS - 66, { mood: "happy" }));
            yield* walk(b, 92 - i * 24 + (i > 3 ? 120 : 0), 200);
          })(),
        ),
      );
      yield* wait(0.6);
      S.say("O da bindi. En ön koltuk, cam kenarı!");
      yield* through(S, BUS - 66);
    },
    *MOLA(S) {
      const b = (S.others.guest = other("muavin", BUS - 66, { mood: "fine" }));
      S.v.door = 1;
      b.pose = "reach";
      yield* talk(S, "“Mola bitti abi!” dedi muavin, perdeyi de çekti.", 2);
      delete S.others.guest;
      S.v.door = 0;
      S.cue("shut", BUS - 66, 200);
      mood(S.hero, "sad", "shrug");
      yield* wait(0.6);
    },
    *ALO(S) {
      S.hero.hold = "telefon";
      mood(S.hero, "wow", "carry");
      yield* talk(S, "“Abi, otobüste misin?” “Hayır!” “Tamam, eksik yok.”", 2.6);
      mood(S.hero, "sad");
      S.cue("horn", BUS, 200);
      yield* wait(0.6);
    },
    *KOL(S) {
      mood(S.hero, "happy", "reach");
      const p = add(S, "traktor", -60, 250);
      S.say("Kolunu kaldırdı. Bir traktör durdu.");
      yield* to(p, { x: 58 }, 1.1, even);
      S.cue("brake", 58, 230);
      yield* wait(0.7);
      S.say("Saatte on beş kilometre. Ama sohbeti güzelmiş.");
      yield* wait(1.9);
      yield* to(p, { x: -70 }, 0.9, even);
      gone(S, p, false);
    },
    *KOLA(S) {
      yield* take(S, "KOLA", 0.5);
      for (let i = 0; i < 4; i++) {
        S.hero.pose = i % 2 ? "carry" : "up";
        yield* wait(0.12);
      }
      S.hero.pose = "carry";
      S.cue("splash", S.hero.x + 20, 190);
      S.hero.tint = "#a8664a";
      mood(S.hero, "dizzy");
      S.say("Kapağı açtı. Fışşş! Otobüsün camları da içti.");
      yield* wait(0.3);
      S.cue("splash", 190, 170);
      yield* wait(1.9);
    },
    *MOKA(S) {
      yield* take(S, "MOKA");
      mood(S.hero, "happy");
      yield* wait(0.5);
      mood(S.hero, "wow");
      S.say("Moka söyledi. Hesabı görünce otobüsü unuttu.");
      yield* wait(2.1);
    },
    *KAL(S) {
      yield* drops_by(S, "garson", "“Kal abi,” dedi garson. “Akşama mantı var.”", 76, -40);
    },
  },
  stuck: () => ["Yolcu inerse otobüs gidemez. Bedava dağıtılınca kuyruk olur: yuvarlak, şerbetli…", "LOKMA"],
  ways: [["LOKMA"]],
};
export const trip = {
  title: "Tatil yolu",
  blurb: "Bir gün. Deniz, sessizlik, başka hiçbir şey.",
  levels: [uyku, valiz, kapici, cocuk, mola],
};
