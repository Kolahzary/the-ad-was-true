// Everything the bot says, in Turkish. The same sentences in the same order as in en.ts.
import type { Words } from "./en.ts";
export const tr: Words = {
  /* ---------- buttons ---------- */
  play: "Oyna",
  playGame: "Bir oyun oyna",
  playHere: "Burada oyna",
  allGames: "Tüm oyunlar",
  pick: "Oyun seç",
  wish: "Dilek tut",
  isBroken: "Bir sorun mu var?",
  moreLevels: "Daha fazla bölüm istiyorum",
  levelsForGame: "Bir oyuna yeni bölüm iste",
  share: "Paylaş",
  back: "Geri",
  surprise: "Şaşırt beni",
  source: (month) => `Kaynak, ${month}`,
  settings: "Ayarları aç",
  newest: "En yeni uygulamayı indir",
  yes: "Evet, lütfen!",
  no: "Hayır",
  allWell: "Sorun yok, her şey yolunda",
  noNeed: "Gerek yok",
  writeAgain: "Bana yine yaz",
  somethingElse: "Bu başka bir şey",
  otherGame: "Başka bir oyunu kastettim: not al",
  thatsIt: "Evet, doğru",
  notQuite: "Tam değil",
  anAd: "Oynamak istediğim bir reklam",
  aGame: "Oynamak istediğim bir oyun",
  broken: "Bir sorun var",
  neither: "Hiçbiri",
  stop: "Mesajları durdur",
  noNews: "Artık haber verme",
  newsOff: "Kapat",
  newsOn: "Yeniden aç",

  /* ---------- kinds of games ---------- */
  kinds: { puzzles: "Bulmaca", action: "Aksiyon", survive: "Hayatta kalma", jobs: "Meslekler" },

  /* ---------- the beginning, and finding a game ---------- */
  start:
    "Hepsini aşağıdan açabilirsin.\n\nReklamını görüp de oynamak istediğin bir oyun mu var? Bana gönder: resmini, videosunu ya da adını.",
  whatLike: "Canın ne istiyor?",
  kindHas: (kind, some, more) => `${kind}: ${some}${more ? ` ve ${more} oyun daha` : ""}`,
  pickOne: "Bir oyun seç, hemen burada açılır.",
  stillEnglish: "EN yazan oyunlar şimdilik İngilizce.",
  ads: "Reklamını gördüğün oyunun adını yaz, örneğin Homescapes ya da Gold and Goblins. Ben de bizim oyunlarımız arasında gerçekten öyle oynanan birini arayayım.",
  seenLike: (name, several) =>
    several
      ? `${name} reklamlarında bunlara benzeyen oyunlar görüldü.\n\nBunlar bizim kendi oyunlarımız. ${name} oyununu yapanlarla bir ilgisi yok.`
      : `${name} reklamlarında buna benzeyen bir oyun görüldü.\n\nBu bizim kendi oyunumuz. ${name} oyununu yapanlarla bir ilgisi yok.`,

  /* ---------- wishes ---------- */
  showAd: "Reklamı göster bana! Resmini, videosunu ya da adını gönder, istersen birkaç kelimeyle anlat.",
  wouldLike: "Bunu oynamak ister misin?",
  haveIt: "O oyun bizde zaten var!",
  whichMore: "Hangi oyuna yeni bölümler gelsin?",
  whichKind: "Hangi tür oyuna yeni bölümler gelsin?",
  noted: "Not aldım!",
  notedMore: (game) => `Not aldım: ${game} için yeni bölümler!`,
  whenGame: "Oyun hazır olunca sana yazarım.",
  whenLevels: "Bölümler hazır olunca sana yazarım.",
  enoughWishes: "Bugünlük üç dilek tamam. Yarın yenileriyle gel!",

  /* ---------- something is broken ---------- */
  wentWrong: (game) =>
    `${game ? `${game} oyununda ne oldu?` : "Ne oldu?"} Ekran görüntüsü ya da sesli mesaj gönder, istersen birkaç kelimeyle anlat.`,
  thanks: "Teşekkürler!",
  whenRepaired: "Düzelince sana yazarım.",
  whichGame: "Hangi oyundu? Birkaç kelime daha yazarsan işime yarar.",
  added: "Teşekkürler, bunu da ekledim.",
  good: "Buna sevindim!",
  enoughReports: "Bugünlük on tane oldu, teşekkürler! Başka bir şey varsa yarın yine yaz.",

  /* ---------- what somebody sent ---------- */
  heard: (words) => `Şunu duydum: “${words}”`,
  whatIsIt: "Bu ne?",
  whatIsThis: "Bu ne?",
  dontKnow: "Bunu tanımıyorum. Nedir bu?",
  dontKnowYet: "Bunu henüz tanımıyorum. Ne yapmak istersin?",
  listen: "O zaman mesajını kendimiz dinleriz. İstersen birkaç kelimeyle de yazabilirsin.",
  forgotten: "Tamam, unuttum bile.",
  understand: "Yazıdan, resimden, videodan ve sesli mesajdan anlarım.",
  tooLarge: "Bu bana fazla büyük. Daha kısasını ya da bir ekran görüntüsü gönder.",
  tooLong: "Bu biraz uzunmuş! Bir dakikada ya da birkaç kelimeyle anlatır mısın?",
  tooManyWords: (most) => `En fazla ${most} karakter okuyabilirim ve içinde kelime olmalı. Bir daha dener misin?`,
  tooMuch: "Bir gün için bu kadarı yeter! Yarın yine gel.",

  /* ---------- messages from the bot ---------- */
  wontWrite: "Sana yazmamamı istemiştin, o yüzden yazmayacağım.",
  hushed: "Tamam, bunun için sana yazmam. Dileğin yine de bende kayıtlı.",
  stopped: "Artık sana kendiliğimden yazmam. Sen bana istediğin zaman yazabilirsin.",
  awake: "Güzel, dileğin hazır olunca sana yine yazarım.",
  askNews:
    "Yeni bir şey çıkınca sana yazayım mı? Oynadığın oyunlardaki yeni bölümleri ve yeni oyunları haber veririm. En fazla haftada bir.",
  newsIsOn: "Güzel! Yeni bir şey çıkınca sana yazarım.",
  newsIsOff: "Tamam, haber göndermem.",
  somethingNew: "Yeni bir şeyler var!",
  newGame: (game) => `${game}: yeni oyun`,
  newIn: (game, more, changed) =>
    `${game}: ${[more && `${more} yeni bölüm`, changed && `${changed} bölüm değişti`].filter(Boolean).join(", ")}`,
  hadFinished: (game, more) => `${game} bitmişti, şimdi seni bekleyen ${more} yeni bölüm var!`,
  andMore: (games) => `Ve ${games} oyun daha`,

  /* ---------- when something doesn't work ---------- */
  down: "Şu anda not alamıyorum. Lütfen daha sonra yeniden dene.",
  lost: "O artık bende yok. Bir daha gönderir misin?",
  full: "Bugün o kadar çok mesaj geldi ki defterim doldu. Yarın yine dene.",
  listDown: "Oyun listesine şu anda ulaşamıyorum. Lütfen daha sonra yeniden dene.",
  listDownAll: "Listeye şu anda ulaşamıyorum. Bütün oyunlar burada:",
  gone: "O oyun artık yok.",
  notNow: "Bu şu anda olmuyor. Lütfen daha sonra yeniden dene.",

  /* ---------- progress and the app ---------- */
  isCode: "Bu senin kodun. Onu mesajdan kullanamam: düğmeye dokun ve oraya yapıştır.",
  progress: `Uygulamada, web sitesinde ve burada aynı yıldızlar. Bir kez bağla, gerisi kendiliğinden olur.

Uygulamanın Ayarlar'ında "Cihazlarımı bağla" yok mu? O zaman uygulaman eski: en yenisini aşağıdan indirip eskisinin üzerine kur. İlerlemen kaybolmaz. Eski uygulamayı silme, silersen ilerlemen de silinir.

1. Uygulamada ya da web sitesinde Ayarlar'ı aç ve "Cihazlarımı bağla"ya dokun. Çıkan kodu kopyala.
2. Buraya dön ve aşağıdaki "Ayarları aç" düğmesine dokun. Kodu yapıştır ve "Bu cihazı bağla"ya dokun.`,
  app: `Uygulama Android 8 ve üstü için. Reklam yok, internetsiz de çalışır.

1. Düğmeye dokun ve sonu .apk ile biten dosyayı indir.
2. Dosyayı aç. Android sorarsa tarayıcının uygulama yüklemesine izin ver.
3. Yükle ya da Güncelle'ye dokun.

Uygulama sende zaten var mı? Yenisini üzerine kur, ilerlemen kaybolmaz. Önce eskisini silme, silersen ilerlemen de silinir.

iPhone için uygulama yok ama bütün oyunlar burada açılır.`,

  /* ---------- what Telegram shows around the chat ---------- */
  about:
    "O reklamları bilirsin. Bunlar o reklamlardaki oyunlar, hem de gerçekten.\n\nOynamak istediğin bir reklamı bana gönder: resmini, videosunu ya da adını. Mesajını saklarım ki oyun hazır olunca sana yazabileyim.",
  short: "Reklamlardaki oyunlar, bu sefer gerçekten.",
  menu: {
    games: "Oyun seç",
    ads: "Bir reklam mı gördün? Ona benzeyen oyunu bul",
    wish: "Oynamak istediğin reklamı göster ya da yeni bölüm iste",
    bug: "Bir sorun mu var? Bana yaz",
    progress: "Yıldızlarını uygulamadan ya da web sitesinden taşı",
    app: "Android uygulaması",
    start: "Bu nedir?",
  },
};
