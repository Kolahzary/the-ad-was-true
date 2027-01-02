// Turkish: every word that is something, and what is said about it when a scene has no better idea. Words stand here as in a dictionary:
// nouns without endings, verbs as a command (KAÇ, AL). Words that are no things are in words.ts.
import { box, C, critter, curve, done, line, oval, poly, rod, words } from "../../spell-your-way-out/src/art.ts";
import type { G } from "../../spell-your-way-out/src/art.ts";
import { like, speak, THINGS } from "../../spell-your-way-out/src/things.ts";
import type { Kind, Thing } from "../../spell-your-way-out/src/things.ts";
type Draw = Thing["draw"];
const T = (kind: Kind, say: string, draw: Draw, more: Partial<Thing> = {}): Thing => ({ kind, say, draw, ...more });
const nobody: Draw = () => {};
const guest = (who: string, say: string): Thing => T("guest", say, nobody, { who });
/* ---------- drawings ---------- */
const spoon: Draw = (g) => {
  rod(g, [-20, 0, 6, 0], C.ironL, 3);
  oval(g, 13, 0, 9, 6);
  done(g, C.ironL);
};
/** A glass of tea with its saucer: k is how full it is. */
export const tea = (g: G, x: number, y: number, k = 1, s = 1) => {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  oval(g, 0, 15, 14, 3.6);
  done(g, "#fff", 2);
  const glass = "M-9 -15C-9 -6 -4.500 -4 -5 2C-5.500 7 -7 9 -6 14H6C7 9 5.500 7 5 2C4.500 -4 9 -6 9 -15Z";
  curve(g, glass, 0, 0, "rgba(255,255,255,.55)", 0);
  if (k > 0) {
    g.save();
    g.beginPath();
    g.rect(-12, 14 - 25 * k, 24, 25 * k);
    g.clip();
    curve(g, glass, 0, 0, "#c8401f", 0);
    g.restore();
  }
  curve(g, glass, 0, 0, null, 2);
  g.restore();
};
/** A horse that stands on 0, 0. */
const horse = (g: G, t: number, c: string, mane: string) => {
  const m = Math.sin(t * 12) * 3;
  for (const q of [-15, -9, 9, 15]) line(g, [q, -16, q + (q % 2 ? m : -m), 0], C.ink, 4.4);
  curve(g, "M-20 -27C-30 -26 -30 -14 -27 -8", 0, 0, null, 5, mane);
  oval(g, 0, -23, 21, 11);
  done(g, c);
  curve(g, "M9 -26C12 -38 15 -47 23 -50L37 -39C38 -34 33 -32 29 -35L24 -37C23 -30 22 -24 18 -18Z", 0, 0, c);
  curve(g, "M11 -28C11 -40 15 -48 22 -51", 0, 0, null, 5, mane);
  poly(g, [20, -49, 21, -58, 26, -50]);
  done(g, c, 2);
  oval(g, 27, -43, 1.8);
  done(g, C.ink, 0);
};
const goat: Draw = (g, t) => {
  critter(g, { c: "#f4efe6", w: 18, h: 11, legs: 11, tail: "M0 0C-4 -2 -6 -7 -4 -10" }, t);
  curve(g, "M11 -33C7 -42 1 -44 -4 -42", 0, 0, null, 4, "#8a7a5e");
  curve(g, "M18 -18C18 -12 20 -9 22 -7C23 -11 23 -15 22 -18Z", 0, 0, "#d9cdb6", 1.8);
};
const bed = (g: G, y: number, c: string) => {
  box(g, -34, y, 68, 9, 3);
  done(g, c);
  box(g, -32, y - 7, 18, 8, 3);
  done(g, "#fff", 2);
};
const king: Draw = (g) => {
  curve(g, "M-11 18C-9 8 -5 4 -6 -6H6C5 4 9 8 11 18Z", 0, 0, "#3a3152");
  box(g, -9, -11, 18, 6, 2);
  done(g, "#3a3152");
  rod(g, [0, -13, 0, -22], "#3a3152", 3);
  rod(g, [-4, -18, 4, -18], "#3a3152", 3);
};
const bottle = (g: G, c: string, cap: string, label: string) => {
  box(g, -9, -8, 18, 27, 4);
  done(g, c);
  box(g, -4, -18, 8, 11, 2);
  done(g, cap);
  box(g, -9, 0, 18, 10, 0);
  done(g, label, 1.6);
};
/** A suitcase that stands on its side. */
const suitcase: Draw = (g) => {
  curve(g, "M-7 -13C-7 -22 7 -22 7 -13", 0, 0, null, 3.4);
  box(g, -22, -14, 44, 31, 5);
  done(g, "#3aa79f");
  for (const x of [-13, 13]) line(g, [x, -12, x, 15], "#1f6f69", 3);
  box(g, -4, -3, 8, 7, 2);
  done(g, C.gold, 1.8);
};
/* ---------- the words ---------- */
const OWN: Record<string, Thing> = {
  /* 1 tea at auntie's */
  KAŞIK: T("look", "Çay kaşığı. Şıngır şıngır.", spoon),
  AŞIK: like("LOVE", "“Âşık mı oldun? Kimmiş o? Annesi ne iş yapıyor?”"),
  AŞK: like("HEART", "“Aşk” başladı. 214. bölüm, üç saatçik."),
  KAŞ: T("act", "Kaşını kaldırdı: “Yok, sağ ol.” Anlayan yok.", (g) => {
    curve(g, "M-20 4C-12 -10 8 -12 20 0C8 -4 -8 -2 -20 4Z", 0, 0, C.ink);
  }),
  KIŞ: like("SNOW", "Kış geldi. Hırka nerede?"),
  ŞIK: T(
    "wear",
    "Pek şık oldu. Gidecek yeri yok.",
    (g) => {
      poly(g, [0, 0, -16, -10, -16, 10]);
      done(g, C.redD);
      poly(g, [0, 0, 16, -10, 16, 10]);
      done(g, C.redD);
      oval(g, 0, 0, 4.5);
      done(g, C.red);
    },
    { like: "TIE" },
  ),
  AŞ: like("SOUP", "“Aş!” dedi, önüne bir tabak daha geldi."),
  AŞI: T("look", "Aşı oldu. “Acımadı” diyor, gözü yaşlı.", (g) => {
    g.rotate(-0.5);
    box(g, -12, -5, 24, 10, 2);
    done(g, "#dff2ff");
    box(g, -2, -4, 13, 8, 1);
    done(g, "#8fd06a", 1.4);
    line(g, [12, 0, 24, 0], C.ink, 2);
    rod(g, [-13, 0, -21, 0], C.ironL, 2.4);
    line(g, [-22, -6, -22, 6], C.ink, 3.4);
  }),
  /* 2 at the door */
  OCAK: T("big", "Ocak. Altını kıstı, ne olur ne olmaz.", (g, t) => {
    box(g, -25, -44, 50, 44, 4);
    done(g, "#f4f1fa");
    box(g, -17, -30, 34, 22, 3);
    done(g, "#3b3553");
    for (const x of [-14, 0, 14]) (oval(g, x, -38, 2.6), done(g, C.redD, 1.4));
    for (const x of [-13, 13]) {
      curve(g, `M-5 0C-6 -6 0 -8 ${Math.sin(t * 9 + x) * 2} -13C4 -8 6 -5 5 0Z`, x, -45, "#5aa0e8", 1.6);
    }
  }),
  KOCA: guest("koca", "“Kalkıyor musun? Maç yeni başladı, otur!”"),
  KOÇ: like("RAM", "Koç. Bayramdan beri saklanıyormuş, kimseye söyleme."),
  KAÇ: T("act", "Kaçtı. İki adım.", nobody, { like: "LEAP" }),
  AÇ: T("act", "Acıktı. Karnı da bunu herkese duyurdu.", nobody, { like: "EAT" }),
  ÇAK: T("act", "“Çak!” Havaya çaktı.", nobody, { like: "DANCE" }),
  OK: T("look", "Ok. Nereyi gösterdiğini kendi de bilmiyor.", (g) => {
    poly(g, [-20, -6, 3, -6, 3, -15, 21, 0, 3, 15, 3, 6, -20, 6]);
    done(g, C.green);
  }),
  /* 3 the cat in the shoe */
  BALIK: like("CARP", "Balık. Kim varsa kokusunu aldı.", { kind: "look" }),
  BAL: T("food", "Bal. Parmağı da gitti içine.", (g) => {
    box(g, -13, -9, 26, 27, 6);
    done(g, "#f2a02c");
    box(g, -11, -17, 22, 9, 2);
    done(g, C.cream);
    box(g, -13, -1, 26, 11, 0);
    done(g, C.cream, 1.6);
    words(g, "BAL", 0, 8, 10, C.ink, 0);
  }),
  AKIL: T("look", "Bir fikir! Uçtu gitti.", (g) => {
    for (const a of [-2.7, -2.1, -1.57, -1, -0.4])
      line(g, [Math.cos(a) * 18, -4 + Math.sin(a) * 18, Math.cos(a) * 24, -4 + Math.sin(a) * 24], C.gold, 2.6);
    oval(g, 0, -4, 13);
    done(g, "#ffe98a");
    box(g, -6, 8, 12, 10, 2);
    done(g, C.ironL);
  }),
  KIL: T("look", "Bir kıl. Onunki değilmiş.", (g) => curve(g, "M-16 12C-8 -18 2 16 16 -12", 0, 0, null, 2.6)),
  KAL: T("act", "Kaldı. Zaten bir yere gittiği yoktu.", nobody, { like: "SIT" }),
  BAK: T("act", "“Bak!” Baktı. Bir şey yok.", nobody, { like: "LISTEN" }),
  AL: T("act", "“Al!” Aldı. Neydi bu?", nobody, { like: "SIP" }),
  /* 4 the hole in the road */
  EKMEK: T("food", "Sıcak ekmek. Ucu eve varmadan biter.", (g) => {
    curve(g, "M-26 6C-26 -10 -14 -14 0 -14C14 -14 26 -10 26 6C14 13 -14 13 -26 6Z", 0, 0, "#dc9a4c");
    for (const x of [-12, 0, 12]) line(g, [x - 4, -6, x + 3, 3], "#a8662c", 2.6);
  }),
  KEK: T("food", "Kek. Ortası hep biraz çiğ.", (g) => {
    curve(g, "M-20 14L-16 -6C-12 -16 12 -16 16 -6L20 14Z", 0, 0, "#c98d52");
    curve(g, "M-16 -4C-14 -17 14 -17 16 -4C10 0 6 -5 0 -1C-6 -5 -10 0 -16 -4Z", 0, 0, C.cream, 2);
  }),
  ET: like("STEAK", "Et. Kasaba selam söyledi."),
  ETEK: T("look", "Etek. Ona göre değil, rüzgâra göre.", (g) => {
    box(g, -10, -16, 20, 7, 2);
    done(g, C.redD);
    curve(g, "M-10 -9L-22 14C-12 19 12 19 22 14L10 -9Z", 0, 0, C.pink);
    for (const x of [-6, 0, 6]) line(g, [x * 0.8, -5, x * 1.8, 13], "#c95f8c", 2);
  }),
  TEKE: T("beast", "Teke. Sakalıyla dalga geçilmez.", goat),
  TEKME: T("act", "Tekme attı. Hava kazandı.", nobody, { like: "ACTION" }),
  EMEK: like("DIG", "Bir saat emek verdi. Çukur biraz daha büyüdü."),
  KETE: T("food", "Kars'tan kete geldi. Kimseye haber vermedi.", (g) => {
    oval(g, 0, 2, 20, 12);
    done(g, "#e0a558");
    for (const a of [-10, 0, 10]) curve(g, "M-4 -7C2 -3 2 5 -3 9", a, 1, null, 2, "#a8662c");
  }),
  /* 5 the minibus */
  MÜSAİT: T("act", "“Müsait misin?” Her zaman.", (g) => {
    rod(g, [0, 0, 0, 20], C.iron, 3);
    oval(g, 0, -5, 16);
    done(g, C.blue);
    words(g, "D", 0, 2, 20, "#fff", 0);
  }),
  ÜST: T("look", "Paranın üstü. Saydı, bir daha saydı.", (g) => {
    for (const [x, y] of [
      [-8, 8],
      [8, 10],
      [0, -2],
    ]) {
      oval(g, x, y, 10, 8);
      done(g, x ? C.gold : C.ironL);
      oval(g, x, y, 5, 4);
      done(g, x ? "#ffe08a" : "#fff", 1.4);
    }
  }),
  SÜT: T("food", "Bir bardak süt. Bıyığı da yanında.", (g) => {
    poly(g, [-11, -6, 0, -18, 11, -6]);
    done(g, "#fff");
    box(g, -11, -6, 22, 25, 2);
    done(g, "#fff");
    box(g, -11, 2, 22, 11, 0);
    done(g, C.blue, 1.6);
    words(g, "SÜT", 0, 11, 9.5, "#fff", 0);
  }),
  TAS: T("noise", "DANNN! Hamam tası. Hamam nerede?", (g) => {
    curve(g, "M-21 -6C-18 14 18 14 21 -6Z", 0, 0, "#e8b23a");
    oval(g, 0, -6, 21, 5);
    done(g, "#b97f22");
    oval(g, 0, -6, 5, 1.6);
    done(g, "#e8b23a", 1.4);
  }),
  ASİT: T("look", "Asit. Önce kapağı deldi, sonra masayı.", (g, t) => {
    curve(g, "M-5 -18V-5L-17 15C-18 19 18 19 17 15L5 -5V-18Z", 0, 0, "#dff2ff");
    curve(g, "M-11 5L-16 14C-16 17 16 17 16 14L11 5Z", 0, 0, "#a6e04a", 0);
    for (let i = 0; i < 3; i++) (oval(g, -6 + i * 6, 11 - ((t * 9 + i * 4) % 14), 2), done(g, "#d9ff8a", 1.2));
  }),
  ÜMİT: T("act", "Ümit etti. Bedava, hem de dumanı yok.", (g) => {
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      line(g, [Math.cos(a) * 15, Math.sin(a) * 15, Math.cos(a) * 21, Math.sin(a) * 21], C.gold, 3);
    }
    oval(g, 0, 0, 11);
    done(g, C.gold);
  }),
  MİS: T("look", "Mis gibi! Limon kolonyası, seksen derece.", (g) => bottle(g, "#f4ee8a", C.greenD, "#fff")),
  SİM: T("act", "Sim. Bir kere dökülür, on yıl çıkmaz.", (g, t) => {
    for (let i = 0; i < 9; i++) {
      const x = ((i * 17) % 38) - 19,
        y = ((i * 23) % 34) - 17,
        r = 3 + Math.sin(t * 5 + i) * 1.4;
      poly(g, [x, y - r - 2, x + 2, y, x, y + r + 2, x - 2, y]);
      done(g, i % 2 ? C.gold : C.pink, 1.2);
    }
  }),
  TİM: guest("agent", "Özel tim geldi. Özel bir şey bulamadı."),
  AT: T("beast", "At. Trafik onu hiç ilgilendirmiyor.", (g, t) => horse(g, t, "#b5713d", "#5b341c")),
  İS: like("INK", "İs. Tam da banyodan çıkmıştı."),
  MAT: T("look", "“Şah ve mat!” Karşısında kimse yok.", king),
  /* 6 the ferry */
  SİMİT: T("food", "Simit. Susamın yarısı üstünde kaldı.", (g) => {
    oval(g, 0, 0, 18);
    done(g, "#b8692a");
    oval(g, 0, 0, 7.5);
    done(g, "#f3e2c0", 2.4);
    for (let i = 0; i < 16; i++) {
      const a = i * 2.4,
        r = 10.5 + (i % 3) * 2.2;
      oval(g, Math.cos(a) * r, Math.sin(a) * r, 1.8, 1, a);
      done(g, C.cream, 0);
    }
  }),
  İSTİM: T("act", "İstim. Arkadan gelsin, acelesi yok.", (g, t) => {
    for (const [x, y, r] of [
      [-10, 6, 9],
      [8, 7, 10],
      [-2, -6, 11],
      [10, -10, 7],
    ]) {
      oval(g, x + Math.sin(t * 2 + y) * 1.5, y, r);
      done(g, "#fff", 2);
    }
  }),
  İSİM: T("look", "İsim yazdı. Kimin, daha belli değil.", (g) => {
    box(g, -22, -13, 44, 28, 4);
    done(g, "#fff");
    box(g, -22, -13, 44, 9, [4, 4, 0, 0]);
    done(g, C.redD);
    line(g, [-14, 5, 14, 5], C.ink, 2.4);
  }),
  /* 7 backgammon */
  NAZAR: T("look", "Nazar boncuğu. O bakar, sen rahat et.", (g) => {
    for (const [r, c] of [
      [18, "#2456b8"],
      [11.5, "#fff"],
      [8, "#6fc3f0"],
      [4, C.ink],
    ] as const)
      (oval(g, 0, 0, r), done(g, c, r === 18 ? 2.4 : 0));
    oval(g, 0, -20, 2.6);
    done(g, C.gold, 1.4);
  }),
  ZAR: T("look", "Zar attı. Hep yek.", (g) => {
    for (const [x, y, a, pips] of [
      [-10, 3, -0.2, [0]],
      [10, -2, 0.25, [-4, 0, 4]],
    ] as [number, number, number, number[]][]) {
      g.save();
      g.translate(x, y);
      g.rotate(a);
      box(g, -9, -9, 18, 18, 4);
      done(g, "#fff");
      for (const q of pips) (oval(g, q, q, 2), done(g, C.ink, 0));
      g.restore();
    }
  }),
  NAR: T("food", "Nar. Gömlek beyazdı, artık değil.", (g) => {
    oval(g, 0, 2, 16, 15);
    done(g, C.redD);
    poly(g, [-6, -11, -7, -20, -2, -15, 1, -21, 4, -15, 8, -19, 7, -11]);
    done(g, C.redD, 2);
    curve(g, "M3 -6C14 -4 14 9 5 13C-1 7 -1 -1 3 -6Z", 0, 0, "#ffd9c9", 1.6);
    for (const [x, y] of [
      [5, -1],
      [9, 3],
      [5, 6],
    ])
      (oval(g, x, y, 2.3), done(g, C.red, 1));
  }),
  NAZ: T("act", "Nazlandı. Kimse ısrar etmedi.", nobody, { like: "GRIN" }),
  RANZA: T("big", "Ranza. Askerde üst kat hep onundu.", (g) => {
    for (const x of [-35, 35]) rod(g, [x, 0, x, -78], C.iron, 4);
    bed(g, -22, C.blue);
    bed(g, -60, C.greenD);
    for (const y of [-14, -28, -42, -56]) line(g, [22, y, 35, y], C.ink, 2.6);
  }),
  ANA: guest("ana", "“Üşüyeceksin! Atletini giydin mi?”"),
  NARA: T("act", "“Heeeeyt!” Martılar havalandı.", nobody, { like: "SING" }),
  AZAR: T("act", "Azar işitti. Kimden, tam anlamadı.", nobody, { like: "TEAR" }),
  ARA: T("look", "On dakika ara! Gazoz, buz gibi gazoz!", (g) => bottle(g, "#bfe8c4", C.redD, "#fff6df")),
  /* 8 the wedding */
  HALAY: T("act", "Tek başına halay çekti. Mendil yok.", nobody, { like: "DANCE" }),
  HAYAL: T("act", "Hayal kurdu. Koltuk, terlik, sessizlik.", (g) => {
    curve(g, "M-22 10C-32 4 -26 -12 -14 -10C-10 -22 10 -22 13 -11C26 -12 30 4 20 10Z", 0, -2, "#e6f4ff");
    for (const [x, y, r] of [
      [-10, 14, 3],
      [-15, 19, 2],
    ])
      (oval(g, x, y, r), done(g, "#e6f4ff", 1.6));
  }),
  HALA: guest("hala", "Halası yanağını sıktı: “Bu ne zayıflık böyle!”"),
  HALAT: like("ROPE", "Halat. Çeken çok, tutan yok."),
  TAY: T("beast", "Tay. Dört ayağı da başka yere gidiyor.", (g, t) => {
    g.scale(0.66, 0.66);
    horse(g, t, "#e0b080", "#9c6535");
  }),
  YAT: T("big", "Yat. Deniz ayrıca satılıyor.", (g) => {
    curve(g, "M-44 -18H46C42 -6 36 0 28 0H-32C-40 -4 -44 -10 -44 -18Z", 0, 0, "#fff");
    curve(g, "M-26 -18L-18 -32H16L26 -18Z", 0, 0, "#fff");
    box(g, -13, -28, 9, 7, 2);
    done(g, C.blue, 1.8);
    box(g, 0, -28, 11, 7, 2);
    done(g, C.blue, 1.8);
    line(g, [-38, -11, 40, -11], C.redD, 3);
  }),
  AY: T("look", "Ay. Uzanınca tutacak gibi oluyor insan.", (g) =>
    curve(g, "M6 -18C-22 -18 -22 18 6 18C-7 12 -7 -12 6 -18Z", 2, 0, "#ffe9a0"),
  ),
  ALAY: T("act", "Alay ettiler. Sonra hep beraber güldüler.", nobody, { like: "GRIN" }),
  AHLAT: like("PEAR", "Ahlatın iyisini ayılar yermiş. Bunu o yedi."),
  /* 9 who is it? */
  BEN: T("act", "“Ben!” dedi. Kimse sormamıştı.", nobody, { like: "YES" }),
  KAT: T("look", "Üçüncü kat. Asansör bozuk.", (g) => {
    box(g, -22, -14, 44, 30, 4);
    done(g, C.blue);
    words(g, "3. KAT", 0, 6, 13.5, "#fff", 0);
  }),
  ANKET: like("LIST", "“İki dakikanızı alacağım.” Kimse kalmadı."),
  BANK: T("big", "Bankta iki dakika oturdu. Emekli gibi.", (g) => {
    for (const x of [-26, 26]) rod(g, [x, 0, x, -30], C.iron, 4);
    for (const y of [-34, -25]) (box(g, -36, y, 72, 6, 2), done(g, C.wood));
    box(g, -38, -16, 76, 7, 2);
    done(g, C.wood);
  }),
  BANT: like("TAPE", "Bant. Ucunu bulana aşk olsun."),
  KANT: T("food", "Kant: sıcak su, şeker, limon. Filozof değil.", (g, t) => {
    box(g, -11, -10, 20, 28, [2, 2, 6, 6]);
    done(g, "#ffeaa0");
    curve(g, "M9 -4C20 -4 20 11 9 11", 0, 0, null, 3);
    oval(g, -9, -11, 7);
    done(g, "#ffe14a", 2);
    line(g, [-9, -17, -9, -5], "#fff", 1.6);
    curve(g, `M0 -18C${3 + Math.sin(t * 3) * 2} -22 -3 -24 0 -28`, 3, 0, null, 2, "rgba(255,255,255,.8)");
  }),
  TANK: like("TANK", "Tank geldi. Park yeri hemen açıldı."),
  /* 10 at home */
  ÇAY: T("food", "Çay. Tavşan kanı.", (g) => tea(g, 0, 0, 1, 1.15)),
  ÇAYCI: guest("cayci", "Çaycı geldi. Askıda on iki bardak."),
  AYI: like("BEAR", "Ayı. Armudun iyisini soruyor."),
  ACI: T("food", "Acı biber! Gözünden dumanlar çıktı.", (g) => {
    curve(g, "M-15 -11C-3 -15 7 -5 18 15C1 13 -15 5 -15 -11Z", 0, 0, C.red);
    curve(g, "M-14 -11C-17 -14 -18 -18 -16 -21", 0, 0, null, 4, C.greenD);
  }),
  AÇI: T("look", "Doksan derecelik açı. Dik dik bakıyor.", (g) => {
    curve(g, "M-22 12C-22 -18 22 -18 22 12Z", 0, 0, "#bfe8ff");
    curve(g, "M-9 12C-9 -2 9 -2 9 12Z", 0, 0, "#fff", 1.8);
    for (let a = 1; a < 8; a++) {
      const q = (a * Math.PI) / 8;
      line(g, [Math.cos(q) * 17, 11 - Math.sin(q) * 18, Math.cos(q) * 20, 11 - Math.sin(q) * 21], C.ink, 1.6);
    }
  }),
  /* 11 the guests who stay */
  UYKU: T("act", "Uykusu geldi. Gözünden akıyor.", (g, t) => {
    for (const [x, y, n] of [
      [-12, 14, 13],
      [0, 2, 17],
      [14, -9, 22],
    ])
      words(g, "Z", x + Math.sin(t * 2 + x) * 2, y, n, "#bfe0ff", 4);
  }),
  KUYU: T("big", "Kuyu. Dipten biri “Su yok!” diye bağırdı.", (g) => {
    for (const x of [-22, 22]) rod(g, [x, -20, x, -58], C.wood, 4);
    poly(g, [-32, -54, 0, -72, 32, -54]);
    done(g, C.redD);
    rod(g, [-22, -44, 22, -44], C.woodD, 3.4);
    line(g, [0, -44, 0, -24], C.ink, 2);
    box(g, -27, -24, 54, 24, 4);
    done(g, C.ironL);
    for (const [x, y] of [
      [-14, -12],
      [6, -16],
      [16, -7],
    ])
      line(g, [x - 5, y, x + 5, y], "rgba(35,18,59,.35)", 2);
  }),
  KUM: like("SAND", "Kum. Ayakkabıdan kışa kadar çıkar."),
  UYU: T("act", "Uyudu. Beş dakika, yalnızca beş dakika.", nobody, { like: "NAP" }),
  YUM: T("act", "Gözünü yumdu. Dünya yerinde duruyor.", nobody, { like: "GRIN" }),
  KUYUM: T("look", "Kuyum. Gram fiyatını sordu, teşekkür etti.", (g) => {
    for (const [x, y] of [
      [-9, 4],
      [9, 4],
      [0, -6],
    ]) {
      g.beginPath();
      g.ellipse(x, y, 11, 10, 0, 0, 7);
      g.strokeStyle = C.ink;
      g.lineWidth = 7;
      g.stroke();
      g.strokeStyle = C.gold;
      g.lineWidth = 3.4;
      g.stroke();
    }
  }),
  UYUM: T("act", "Uyum içinde sallandı. Müzik yok.", nobody, { like: "DANCE" }),
  /* 12 the suitcase */
  VALİZ: T("look", "Valiz. Kapanırsa tatil başlıyor.", suitcase),
  VALİ: guest("vali", "“Hayırlı olsun!” dedi vali. Ne için, söylemedi."),
  ZİL: like("BELL", "Ziiir! Karşı komşu da kapıya baktı."),
  İZ: T("look", "Ayak izi. Kırk beş numara, onunki değil.", (g) => {
    for (const [x, y, a] of [
      [-9, 7, 0.15],
      [10, -7, 0.15],
    ]) {
      oval(g, x, y, 6, 10, a);
      done(g, "#c9a15e", 2);
      for (let i = 0; i < 4; i++)
        (oval(g, x - 5 + i * 3.6, y - 13 + Math.abs(i - 1) * 1.4, 1.9), done(g, "#c9a15e", 1.4));
    }
  }),
  LAV: T("look", "Lav. Terlikle basılmaz.", (g, t) => {
    curve(g, "M-26 18L-9 -10H9L26 18Z", 0, 0, "#6a4a52");
    curve(g, "M-9 -10C-4 -6 4 -6 9 -10L13 2C9 0 8 9 4 5C1 2 -2 12 -6 6C-9 3 -11 2 -13 -2Z", 0, 0, "#ff7a2c");
    for (let i = 0; i < 3; i++) {
      const q = (t * 0.9 + i / 3) % 1;
      oval(g, (i - 1) * 13 * q, -11 - Math.sin(q * Math.PI) * 13, 3);
      done(g, "#ffb13c", 1.6);
    }
  }),
  AV: T("act", "Ava çıktı. Bir sivrisinek bile vuramadı.", nobody, { like: "SILENT" }),
  /* 13 the lift */
  KAPICI: guest("kapici", "“Çöp var mı?” Kapıcı Rıza Efendi, her sabah yedide."),
  KAPI: T("big", "Kapı. Açtı, öbür tarafta yine o oda.", (g) => {
    box(g, -22, -76, 44, 76, 3);
    done(g, C.wood);
    for (const y of [-69, -35]) (box(g, -15, y, 30, 27, 2), done(g, C.woodL, 2));
    oval(g, 15, -37, 3.4);
    done(g, C.gold, 2);
  }),
  KAP: like("POT", "Kap. Kapağı her zaman başka bir kapta.", { kind: "look" }),
  AKICI: T("act", "Akıcı konuştu. Nereye aktığı belli değil.", nobody, { like: "SING" }),
  PAK: T("look", "Tertemiz, pak. Beş dakika sürer.", (g, t) => {
    box(g, -20, -5, 40, 20, 8);
    done(g, "#a6e0c8");
    words(g, "PAK", 0, 10, 13, "#fff", 3);
    for (const [x, y, r] of [
      [-12, -11, 5],
      [1, -15, 7],
      [13, -10, 4],
    ]) {
      oval(g, x, y + Math.sin(t * 2 + x) * 1.5, r);
      done(g, "#eafaff", 2);
    }
  }),
  /* 14 the child behind him */
  ÇOCUK: guest("cocuk", "“Vardık mı? Vardık mı? Vardık mı?”"),
  OKU: T("act", "Okudu. Sonunu biliyor ama söylemiyor.", nobody, { like: "READ" }),
  UÇ: T("act", "Uçtu! Yarım metre, ama uçtu.", nobody, { like: "LEAP" }),
  OKÇU: guest("okcu", "Okçu nişan aldı. Elma kaçtı."),
  /* 15 the rest stop */
  LOKMA: T("food", "Lokma. Şerbeti dirseğine kadar indi.", (g) => {
    curve(g, "M-24 4C-20 20 20 20 24 4Z", 0, 0, "#fff");
    for (const [x, y] of [
      [-13, 0],
      [0, 2],
      [13, 0],
      [-7, -9],
      [7, -9],
    ]) {
      oval(g, x, y, 7.5);
      done(g, "#d98f35", 2);
      oval(g, x - 2, y - 3, 2);
      done(g, "#ffe3a8", 0);
    }
  }),
  MOLA: T("act", "Mola. On dakika, tuvalet dâhil.", nobody, { like: "SIT" }),
  KOLA: T("food", "Kola. Yolda çalkalanmış, belli.", (g) => bottle(g, "#5b2a22", C.redD, C.red)),
  KOL: like("ARM", "Bir kol. Saati beş dakika ileri."),
  ALO: T("act", "“Alo? Ses geliyor mu?” Gelmiyor.", nobody, { like: "LISTEN" }),
  MOKA: like("TEA", "Moka. Fincanı küçük, hesabı büyük."),
  /* 16 the flock */
  KOYUN: like("LAMB", "Koyun. Biri nereye, hepsi oraya."),
  KOY: T("look", "Koy. Küçük, mavi, haritada yok.", (g, t) => {
    oval(g, 0, 0, 23, 17);
    done(g, "#8fc25a");
    curve(g, "M-15 -4C-10 -14 12 -14 15 -3C18 8 8 13 0 12C-10 12 -18 6 -15 -4Z", 0, 0, "#5ab4f0");
    for (const y of [-3, 4]) curve(g, "M-7 0C-4 -3 -2 -3 0 0C2 3 4 3 7 0", Math.sin(t * 2 + y) * 2, y, null, 2, "#fff");
  }),
  UN: T("look", "Un. Hapşırmasın, yeter.", (g) => {
    curve(g, "M-15 18C-20 4 -17 -8 -10 -12H10C17 -8 20 4 15 18Z", 0, 0, "#f6efdc");
    curve(g, "M-11 -12C-8 -18 -3 -14 0 -18C3 -14 8 -18 11 -12Z", 0, 0, "#fff");
    words(g, "UN", 0, 9, 14, C.redD, 0);
  }),
  OYUN: like("GAME", "Oyuna daldı. Bir el daha, son bir el daha."),
  OY: T("look", "Oy verdi. Bir kişi, bir oy, üç aday.", (g) => {
    box(g, -18, -2, 36, 20, 3);
    done(g, C.blue);
    line(g, [-9, -2, 9, -2], C.ink, 4);
    g.save();
    g.rotate(-0.12);
    box(g, -9, -21, 19, 17, 1);
    done(g, "#fff");
    line(g, [-4, -14, 0, -10, 7, -18], C.redD, 2.6);
    g.restore();
  }),
  OYUK: like("HOLE", "Oyuk. İçinde iki göz parladı."),
  ON: T("look", "On lira. Eskiden neler alınırdı.", (g) => {
    box(g, -23, -12, 46, 25, 3);
    done(g, "#e58a7a");
    box(g, -19, -8, 38, 17, 2);
    done(g, "#f6c9b8", 1.4);
    words(g, "10", 0, 6, 15, C.ink, 0);
  }),
  /* 17 the dog at the gate */
  KÖPEK: like("DOG", "Köpek. Kuyruğu kendinden önce geldi."),
  KEP: T(
    "wear",
    "Kep. Atmazsan mezun sayılmıyorsun.",
    (g) => {
      curve(g, "M-12 -2V8C-6 13 6 13 12 8V-2Z", 0, 0, "#2b2440");
      poly(g, [0, -13, 24, -4, 0, 5, -24, -4]);
      done(g, "#3b3553");
      line(g, [0, -4, 17, 0, 18, 11], C.gold, 2.4);
    },
    { like: "CAP" },
  ),
  KÖK: T("look", "Kök. Öbür ucu komşunun bahçesinde.", (g) => {
    for (const d of ["M0 -14C2 -2 -6 4 -16 17", "M0 -14C0 0 2 8 -1 20", "M0 -14C0 -2 8 4 17 14"])
      (curve(g, d, 0, 0, null, 7), curve(g, d, 0, 0, null, 3.4, C.wood));
    oval(g, 0, -14, 7, 5);
    done(g, C.wood);
  }),
  ÖP: T("act", "Öptü. Bayram harçlığı çıkmadı.", nobody, { like: "LOVE" }),
  /* 18 the mosquito */
  YATAK: like("BED", "Yatak. Sabah alarmına beş dakika var."),
  AYAK: T("look", "Ayak. Çorabın başparmağı delik.", (g) => {
    curve(g, "M-9 -18H5V0C10 4 22 4 22 12C22 17 16 17 8 17H-9Z", 0, 0, C.skin);
    curve(g, "M-9 -18H5V-4H-9Z", 0, 0, C.redD);
    for (const x of [13, 17]) line(g, [x, 7, x, 11], C.ink, 1.6);
  }),
  KAYA: like("STONE", "Kaya. Yerinden memnundu."),
  YAK: like("LAMP", "Işığı açtı. Keşke açmasaydı, oda dağınık.", { kind: "act" }),
  YAKA: T("look", "Gömleğin yakası. Ütüsü anneden.", (g) => {
    curve(g, "M-20 16C-20 0 -14 -6 -9 -9H9C14 -6 20 0 20 16Z", 0, 0, C.blue);
    poly(g, [-9, -12, 0, 2, -12, 7, -17, -5]);
    done(g, "#fff");
    poly(g, [9, -12, 0, 2, 12, 7, 17, -5]);
    done(g, "#fff");
    oval(g, 0, 9, 2);
    done(g, "#fff", 1.4);
  }),
  KAY: T("act", "Kaydı. Muz bile yoktu.", nobody, { like: "SPIN" }),
  ATAK: T("act", "Atak! Karşı takım çayda.", nobody, { like: "ACTION" }),
  /* 19 the shade */
  GÖLGE: T("look", "Gölge. Bütün gün peşinden ayrılmadı.", (g) => {
    g.save();
    g.scale(1, 0.55);
    oval(g, 0, 12, 24, 15);
    g.fillStyle = "rgba(35,18,59,.45)";
    g.fill();
    g.restore();
    rod(g, [0, 8, 0, -14], C.wood, 3);
    curve(g, "M-19 -8C-16 -25 16 -25 19 -8Z", 0, 0, C.redD);
  }),
  GÖL: T("look", "Göl. Öbür kıyıda da biri ona bakıyor.", (g, t) => {
    oval(g, 0, 3, 24, 12);
    done(g, "#5ab4f0");
    for (const [x, y] of [
      [-8, 1],
      [7, 6],
    ])
      curve(g, "M-6 0C-3 -3 -2 -3 0 0C2 3 3 3 6 0", x + Math.sin(t * 2) * 2, y, null, 2, "#fff");
    for (const x of [-19, -15, 18]) line(g, [x, -4, x + 1, -17], C.greenD, 3);
  }),
  GEL: T("act", "“Gel!” Kimse üstüne alınmadı.", nobody, { like: "YES" }),
  EL: T("look", "El. Falda uzun bir yol görünüyor.", (g) => {
    for (const [x, y] of [
      [-9, -12],
      [-3, -16],
      [3, -15],
      [9, -11],
    ])
      (line(g, [x, 2, x, y], C.ink, 8), line(g, [x, 2, x, y], C.skin, 4.4));
    (line(g, [-9, 8, -18, 0], C.ink, 8), line(g, [-9, 8, -18, 0], C.skin, 4.4));
    box(g, -13, -2, 26, 19, 7);
    done(g, C.skin);
    curve(g, "M-7 8C-2 3 4 3 8 6", 0, 0, null, 1.6);
  }),
  ÖL: T("act", "Öldü! Gülmekten. Fıkra yarımdı.", nobody, { like: "NAP" }),
  /* 20 the sea */
  DENİZ: like("SEA", "Deniz! Tuzlu, serin ve bedava."),
  DİZ: T("look", "Diz. Yağmuru bir gün önceden bilir.", (g) => {
    curve(g, "M-18 -16L2 -12C12 -10 14 0 8 6L-2 19H-15L-6 2L-22 -3Z", 0, 0, C.skin);
    g.save();
    g.translate(6, -4);
    g.rotate(0.6);
    box(g, -8, -4, 16, 8, 3);
    done(g, "#e8b27c", 1.8);
    g.restore();
  }),
  DİZE: like("NOTE", "Bir dize yazdı. Kafiyesi yolda."),
  İN: T("act", "“İn!” İndi. Bir basamakmış.", nobody, { like: "LEAP" }),
  EZ: T("act", "Ezdi. Neyi, bakmaya cesareti yok.", (g) => {
    curve(g, "M-24 15C-20 8 -12 12 -8 7C0 11 8 6 12 10C20 8 24 12 23 16Z", 0, 0, "#8fc25a");
    curve(g, "M-11 -19H4V-4C10 -1 19 0 19 6C19 9 14 9 7 9H-11Z", 0, 0, C.redD);
    line(g, [-11, 5, 18, 5], "#fff", 2.4);
  }),
  ZEN: T("act", "Zen. İçi sakin, karnı gürültülü.", nobody, { like: "SIT" }),
  ZİNDE: T("act", "Zinde! İlk üç hareket boyunca.", nobody, { like: "BIG" }),
};
/* how big ones fit into the small picture: how far they go up, down and to the sides */
for (const [w, [up, down, side]] of Object.entries({
  OCAK: [59, 1, 26],
  AKIL: [30, 19, 23],
  TEKE: [45, 2, 26],
  AT: [59, 2, 38],
  RANZA: [82, 4, 39],
  YAT: [33, 1, 47],
  BANK: [35, 4, 39],
  KANT: [29, 19, 19],
  TANK: [39, 1, 46],
})) {
  const s = Math.min(0.86, 42 / (up + down), 24 / side);
  OWN[w].small = { s, y: ((up - down) * s) / 2 };
}
/* and people with their arms or a leg in the air */
for (const w of ["KAÇ", "ÇAK", "HALAY"]) OWN[w].small = { s: 0.56, y: 23 };
OWN.TEKME.small = { s: 0.56, y: 18 };
for (const w of ["AKICI", "ZİNDE"]) OWN[w].small = { s: 0.53, y: 20 };
for (const w of ["KAY", "ATAK"]) OWN[w].small = { s: 0.56, y: 17 };
OWN.UYUM.small = { s: 0.56, y: 23 };
OWN.LAV.small = { s: 0.8, y: 3 };
OWN.NARA.small = { s: 0.52, y: 19.5 };
for (const w of ["UÇ", "İN"]) OWN[w].small = { s: 0.56, y: 23 };
for (const [w, [up, down, side]] of Object.entries({ KUYU: [74, 1, 33], KAPI: [78, 1, 24] })) {
  const s = Math.min(0.86, 42 / (up + down), 24 / side);
  OWN[w].small = { s, y: ((up - down) * s) / 2 };
}
speak(OWN);
/** Things on the stage that nobody spells. Their names are small, so the letters can't make them. */
Object.assign(THINGS, {
  /** A cat that sleeps curled up. */
  kedi: T("look", "", (g, t) => {
    const s = Math.sin(t * 2) * 0.8;
    oval(g, 0, -9, 19, 10 + s);
    done(g, "#f0a04a");
    for (const x of [-6, 0, 6]) line(g, [x, -18 - s, x - 2, -12], "#b9692a", 2.4);
    curve(g, "M-17 -5C-14 4 4 3 11 -1", 0, 0, null, 6, C.ink);
    curve(g, "M-17 -5C-14 4 4 3 11 -1", 0, 0, null, 3, "#f0a04a");
    oval(g, 13, -9, 9, 8);
    done(g, "#f0a04a");
    poly(g, [7, -14, 8, -21, 13, -16]);
    done(g, "#f0a04a", 2);
    poly(g, [14, -16, 19, -20, 19, -13]);
    done(g, "#f0a04a", 2);
    line(g, [10, -9, 12, -8, 14, -9], C.ink, 1.6);
    line(g, [16, -9, 18, -8, 20, -9], C.ink, 1.6);
  }),
  marti: T("look", "", (g, t) => {
    const f = Math.sin(t * 9) * 9;
    curve(g, `M-4 -2C-10 ${-14 - f} -22 ${-14 - f} -30 ${-6 - f}C-20 -4 -12 2 -4 4Z`, 0, 0, "#e8eaf2");
    curve(g, `M4 -2C10 ${-14 - f} 22 ${-14 - f} 30 ${-6 - f}C20 -4 12 2 4 4Z`, 0, 0, "#e8eaf2");
    oval(g, 0, 2, 13, 7);
    done(g, "#fff");
    oval(g, 12, -4, 6);
    done(g, "#fff");
    poly(g, [17, -5, 26, -2, 17, 0]);
    done(g, C.gold, 1.6);
    oval(g, 13, -5, 1.4);
    done(g, C.ink, 0);
  }),
  poset: T("look", "", (g) => {
    curve(g, "M-8 -10C-8 -22 8 -22 8 -10", 0, 0, null, 3);
    curve(g, "M-14 -11H14L17 16C6 20 -6 20 -17 16Z", 0, 0, "#9cc4f0");
    oval(g, 0, 4, 6);
    done(g, C.cream, 1.6);
  }),
  kutu: T("look", "", (g) => {
    box(g, -17, -8, 34, 22, 4);
    done(g, "#dff2ff");
    box(g, -19, -13, 38, 7, 3);
    done(g, C.redD);
  }),
  sepet: T("look", "", (g) => {
    curve(g, "M-15 -3C-15 -26 15 -26 15 -3", 0, 0, null, 3);
    curve(g, "M-19 -4H19L14 15H-14Z", 0, 0, C.woodL);
    for (const y of [2, 9]) line(g, [-16, y, 16, y], C.woodD, 2);
  }),
  /** A book of tales. */
  kitap: T("look", "", (g) => {
    curve(
      g,
      "M0 -11C-7 -16 -16 -16 -22 -13V13C-16 10 -7 10 0 15C7 10 16 10 22 13V-13C16 -16 7 -16 0 -11Z",
      0,
      0,
      "#fff",
    );
    line(g, [0, -11, 0, 15], C.ink, 2.4);
    for (const y of [-7, -1, 5]) for (const x of [-17, 6]) line(g, [x, y, x + 11, y], "#8d88a8", 2);
  }),
  telefon: T("look", "", (g) => {
    box(g, -9, -16, 18, 32, 4);
    done(g, "#3b3553");
    box(g, -6, -11, 12, 21, 1);
    done(g, "#9fe0ff", 1.4);
  }),
  /** An hourglass. */
  saat: T("look", "", (g) => {
    poly(g, [-9, -13, 9, -13, 1, 0, 9, 13, -9, 13, -1, 0]);
    done(g, "#e6f4ff", 2);
    poly(g, [-7, 12, 7, 12, 0, 4]);
    done(g, "#e8b23a", 0);
    for (const y of [-14, 14]) rod(g, [-11, y, 11, y], C.wood, 3);
  }),
  traktor: T("look", "", (g, t) => {
    const b = Math.sin(t * 24) * 0.8;
    box(g, -4, -40 + b, 40, 20, 4);
    done(g, C.redD);
    box(g, -32, -64 + b, 30, 44, 4);
    done(g, C.redD);
    box(g, -27, -59 + b, 20, 18, 2);
    done(g, "#9fdcff", 2);
    rod(g, [24, -40, 24, -56], C.iron, 3);
    for (const [x, r] of [
      [-18, 19],
      [26, 12],
    ]) {
      oval(g, x, -r, r);
      done(g, C.ink);
      oval(g, x, -r, r * 0.45);
      done(g, C.gold, 2);
    }
  }),
  /** A sandcastle that stands on 0, 0. */
  kale: T("look", "", (g) => {
    box(g, -22, -18, 44, 18, 2);
    done(g, "#e0b768");
    for (const x of [-18, 0, 18]) {
      box(g, x - 7, -32, 14, 20, 2);
      done(g, "#e9c57c");
    }
    line(g, [0, -32, 0, -44], C.ink, 2);
    poly(g, [0, -44, 11, -40, 0, -36]);
    done(g, C.redD, 1.6);
  }),
  ucak: T("look", "", (g) => {
    poly(g, [-18, -6, 20, 0, -12, 9, -7, 1]);
    done(g, "#fff", 2);
    line(g, [-7, 1, 19, 0], C.ink, 1.6);
  }),
  mendil: T("look", "", (g, t) =>
    curve(g, `M0 0C8 -8 14 ${4 + Math.sin(t * 8) * 5} 24 -4L21 12C12 16 8 6 2 12Z`, 0, 0, "#fff"),
  ),
});
