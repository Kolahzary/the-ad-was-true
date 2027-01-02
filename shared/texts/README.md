# The games in other languages

English is written in the code. Every other language has one file for each game, next to it: `games/<game>/texts/tr.json`, `fa.json`.
Texts that all games share are here, those of the start page and Settings in `site/texts/`.

```json
{ "Try again": "Tekrar dene", "{n} of {all} stars": "{n} / {all} yıldız" }
```

Left the English sentence, exactly as in the code. Right the same in the other language.

## Translating

- Write it as somebody would say it to a friend: short, "sen" in Turkish, simple spoken Persian. Not word for word.
- `{n}` and other words in braces are places for numbers and names. Keep all of them, put them where they belong in your language.
- `<1>...</1>` is a link or something bold. Keep both ends.
- Ask first what the sentence does where it stands: a button, a name, a joke, a reason why it went wrong. Then write what a game in your language would
  say there. A joke that only works in English gets another one. See "Traps" below.
- Persian: write figures as ۱۲۳, ی and ک as in Persian, `ه‌ی` and not `هٔ`, and a half-space in می‌شه and بازی‌ها.
- The name of a level stands in a bar of 144 pixels, that is about 14 letters. `pnpm browser` says which one is too long.
- The same English sentence is the same in every file of a language. Common words are below. One that means two things, like "The stream", stands in
  `TWO_THINGS` in `shared/texts.test.mjs`.
- A sentence that is missing shows in English, and the build says how many there are.

`node tools/texts.mjs` lists what is missing and what nobody needs any more, `node tools/texts.mjs fill <game>` puts the missing sentences into
the files, empty. `shared/texts.test.mjs` checks what a machine can check.

## A game that speaks other languages

- Every sentence a player reads goes through `t()` from `shared/texts.ts`: `t("The duck has {n} drops.", { n })`. Always the whole sentence,
  never pieces that are put together: the words stand in another order elsewhere. Two sentences for one and for many.
- A choice is fine, a sentence from a variable is not: `t(last ? "The end" : "Well done")`. The build has to find it.
- What stands in `page.html` is found and translated by itself.
- Names and tips of levels stay plain strings in their file. `"texts": { "levels.ts": ["name", "tip"] }` in the `package.json` of the game says
  which ones they are, and the page shows them with `t(level.name)`.
- `figures(n)` for a number that stands alone, also on a canvas.
- Persian runs from right to left. In styles: `inset-inline-start` instead of `left`, `margin-inline-end` instead of `margin-right`, `text-align:
  start`. The playing field stays as it is.
- On a canvas draw a word at once, never letter by letter. No `letter-spacing`, no `toUpperCase()` and no `text-transform`: Persian letters are
  joined, and Turkish has İ and ı.
- A canvas that is not in the page is told its language by `shared/between.js`. Make it with `document.createElement("canvas")`, never with
  `new OffscreenCanvas()`, or Persian gets Arabic figures.
- Then `node tools/texts.mjs fill <game>`, translate, and add the game to `GAMES` in `tools/spoken.mjs`.
- Its visit looks at 360x640. Some games have bigger letters on a tall phone, and there 412x915 is the tighter page. Such a game goes into `TALL` in
  `tools/spoken.mjs`, too, and is then visited at both sizes.

## A game that is made in one language

Spell your way out can't be translated, so it is made anew for a language, as a game of its own. Its `package.json` says `"only": "tr"` and
`"from": "spell-your-way-out"`. Then it always speaks Turkish, whatever somebody has chosen, and has the page of the game it comes from. Scenes, things
and words stand straight in its code, and what the page itself says ("Next scene") comes from its `texts/tr.json`, like everywhere.

- `src/main.ts` has two lines: first its own version (`be()`, `speak()` and `answers()`), then `../../spell-your-way-out/src/game`.
- `like("PILLOW", "...")` is a thing that looks and plays like the English one. A word that means something else in English (TON, TAR) is no problem:
  in shared code `en("TAR")` is always the English thing.
- Its tile on the start page has `lang="tr"`. Whoever plays in Turkish finds it among the others, everybody else at the end, under "In other languages".

## Who sees which language

`LIVE` at the top of the language part in `shared/between.js` says which languages people get by themselves: the first one of their phone that is
in it, in Telegram the one of Telegram. Anybody else sees English. What somebody chooses in Settings goes before all of that, and so does a link with
`?language=tr`, `?language=fa` or `?language=en` behind the address of any page. A new language goes there when somebody who speaks it says yes
to it. Until then only the link opens it.

## Words that come up everywhere

| English | Türkçe | فارسی |
| --- | --- | --- |
| level, levels | bölüm, Bölümler | مرحله، مرحله‌ها |
| star | yıldız | ستاره |
| hint | ipucu | راهنمایی |
| game, play | oyun, oyna | بازی، بازی کن |
| All games | Tüm oyunlar | همه‌ی بازی‌ها |
| Your turn | Sıra sende | نوبت توئه |
| Go on, Carry on | Devam et | ادامه بده |
| Try again, Again | Tekrar dene, Tekrar | دوباره امتحان کن، دوباره |
| Start over | Baştan başla | از اول |
| Next level | Sonraki bölüm | مرحله‌ی بعد |
| Paused | Mola | توقف |
| Skip ad | Reklamı geç | رد کردن تبلیغ |
| Updated | Yenilendi | تازه شده |
| new | yeni | جدید |
| Play it for real | Gerçeğini oyna | واقعیش رو بازی کن |
| Something is broken? | Bir sorun mu var? | یه چیزی خرابه؟ |
| boss, in a fight | boss | غول |
| horde | düşman sürüsü | لشکر |
| load, paste, update | yükle, yapıştır, güncelle | بارگذاری، پیست کن، آپدیت |
| list | liste | لیست |
| Surprise me | Şaşırt beni | سورپرایزم کن |
| progress | ilerleme | پیشرفت |
| Settings | Ayarlar | تنظیمات |
| lava | lav | گدازه |
| door | kapı | دریچه |

## Traps

Sentences that were put over word by word and had to be written again. They come back in every new game.

- **"The door opens for 20"** means: with so many people. `{n} kişiyle açılır`, `با {n} نفر باز می‌شه`, not `{n} kişiye` or `برای {n} نفر`.
- **"Not yet", "still":** `henüz` needs a verb that says no: `henüz açılmadı`. For "still in English": `şimdilik`, `hâlâ`.
- **Who is spoken to:** one player, `sen`, also when many soldiers are meant: `Askerin kadar`, `12 kişiyle başlıyorsun`. Never `siz`.
- **A boss** in a fight is a `boss` and a `غول`. `Patron` and `رئیس` are people who pay somebody, and right only where the game means that.
- **"Takes", "costs":** a saw that takes soldiers: `asker götürür`, `کم می‌کنه`. `می‌گیره` sounds as if they were arrested.
- **Things don't act by themselves:** not "what you dig up buys a digger" but `Çıkardıklarınla ... alırsın`. The same for devices and codes, and no `onlar`, `اون‌ها` for things.
- **"Before"** of a place is not "before" of a time: `samanlara varmadan dur`, not `samanlardan önce`.
- **"New"** is `جدید`. `تازه` is fresh bread, and with a colon it means "besides".
- **A word under a number** has room for three or four letters. Freezing town's "out" and "in" are `dış` and `iç`, `کار` and `تو`: the full `dışarıda` and `بیرون` are cut off there.
- **Words that only books and dubbed films use** in Persian: `بچسبون` is for glue, a code gets `پیست کن`. `فهرست` is in a book, `لیست` on a phone. `غافلگیرم کن` is from a film.
- **In the way** is `Yol tıkalı`, `راه بسته‌ست`. `Yolun üstünde` is "on the way there".
- **Persian without its short vowels:** `بکش` is swipe and draw, and also "kill": `انگشت بکش`, `خط بکش`. `بار` is a bar, a load, "times", and `بارها` is "often": a place to
  drink is a `کافه`. `فاصله` is a distance, the key is `اسپیس`. `ول کن` is "leave it alone", and no way to let something out.
- **Turkish `boş yere`** is "for nothing": an empty place to draw is `boş alan`. An ad is seen and not played: `reklamını gördüğün oyun`.
- **Two meanings:** a wrench is `İngiliz anahtarı`, a tank with water `su tankı`, a swimming fin `palet` and `باله‌ی شنا`. `deve` is a camel, and also "to a giant".
  `ağla` at the beginning says "cry!". Read the sentence once as somebody who doesn't know the English one.
- **Light** is `ışık yandı`: `yandı` alone says that something burned down, or that somebody lost. Three homes that are lit: `üç evin ışığı yanınca`.
- **"Only 1% can ..."** needs to say one percent of whom: `oyuncuların sadece %1'i`. `sadece %1'i` alone is one percent of nothing.
- **A name behind a colon** (`Burada oturan: {who}.`) looks like a form. Mostly the sentence can be turned so that the name does something and needs no ending:
  `{who} burada oturuyor`.
- **"Right"** is `doğru söylüyor` and `راست می‌گه` for who tells the truth. `haklı` is who wins a quarrel. Who lies for fun is a `şakacı` and a `دروغگو`: `شوخ` is somebody funny.
- **"Look twice"**, "the left side is yours" and other sayings: find what people say there, `Gözünü dört aç`, `حواست جمع باشه`.
- **"He", "him", "it"** are one word in both languages, `o` and `اون`. Where a flower, a wall or a second person stands in the same sentence, name who is meant:
  `köpeğe yöneldiler`, `اومدن سراغ سگ`. Else the bees leave the flower alone and not the dog.
- **With keys** is `با صفحه‌کلید` at the beginning of a sentence. `با کلیدها` could open a door.
- **Steep, fast, slow:** `تند` is both steep and fast, and `آروم` is slow, quiet and calm. Say `شیب تند`, `سریع`, `سرعتت کم`. The same for `پست`: post, a job and a low person, so
  letters are `نامه‌ها`.
- **One word alone** in Persian is often another word: `سیر` is garlic before it is full, `بار` a load. `سیر شدم`, `سوشی‌بار` say it.
- **Weekdays:** a week that a game makes up begins with the first day there. In Persian `Monday` is `شنبه` and `Sunday` is `جمعه`, the day off, also in "see you on Sunday". Only where the
  game shows the real day of today, like From nobody to boss, `Sunday` stays `یکشنبه`.
- **"It can work out"** is not `می‌شه` alone: `از این‌جا هنوز راه داره`, `Buradan hâlâ çözülür`.
