// Turkish words that are no things: he reacts to them, and they don't count. A line has the word, one of the MOVES in reactions.ts, and what is said.
import { answers, AGAIN } from "../../spell-your-way-out/src/reactions.ts";
import { THINGS } from "../../spell-your-way-out/src/things.ts";
import "./things.ts";
const last = (w: string, n: number) => w.slice(0, -n);
/** KEKLER, ATLAR: one is enough. */
const many = (w: string) => (/(LAR|LER)$/.test(w) && THINGS[last(w, 3)] ? last(w, 3) : "");
const NEVER = [
  (w: string) => `“${w}”? Burada geçmiyor.`,
  (w: string) => `“${w}”. Sözlüğe baktı, orada da bekletiyorlar.`,
  (w: string) => `“${w}”? Kelimeyi eksiz dene, yalın hâliyle.`,
  (w: string) => `“${w}”. Teyze bilir belki. O bilmiyor.`,
];
/** Rude ones aren't repeated. */
const HUSH = ["AM", "EM"];
answers(
  {
    does: `
KAŞI ouch Kaşıdı. Kaşıdıkça kaşındı.
ŞAKI sing Bülbül gibi şakıdı. Bülbül itiraz etti.
BIK sad Bıktı. İki dakikaya geçer.
ETMEK think Ne etmek lazım? Düşündü. Hâlâ düşünüyor.
ETME shake Etme, eyleme!
EKME shake Ekme oraya. Beton o.
EK down Bir tohum ekti. Gelsin bakalım yaz.
SAT bow Satılık! Az kullanılmış bir çift çorap.
AS reach Astı. Kuruyunca toplar.
ARAN look Arandı. Kimse onu aramıyormuş.
AYA down Avucunun içine baktı. Çay bardağının izi duruyor.
ATLA hop Atladı! Yere kadar.
YALA hot Külahtan damlıyor, çabuk yala!
TAK reach Taktı takıştırdı. Görünmüyor ama.
BAN down Ekmeğini bandı. Sosu bitmiş.
BAT down Battı balık yan gider.
CAY shake Caymak yok. Buraya kadar geldi.
ANT nod Ant içti. Çay üstüne iyi gitti.`,
    feels: `
ŞAK bang Şak! Alkış sandı, selam verdi.
AK cheer Alnı ak. Gömleği eh işte.
ALIK look Alık alık baktı. Bir dakika sürdü.
TEK sad Tek başına. Çorabı gibi.
TAM nod Tam. Ne eksik, ne fazla.
TÜM nod Tüm gücüyle… durdu.
ASİ angry Asi! Yatağını bile toplamaz.
AİT grab Ona ait. Ne olduğu sonra belli olur.
AZ shrug Az. “Az mı koydum?” derdi Teyze.
LAYT shrug Layt. Yarısı hava, öbür yarısı da.
KAN ouch Kan yok. Yine de oturdu biraz.
TEN look Teni biraz solgun. Kapı ışığındandır.
AKNE sad Sivilce. Tam da bugün.
NET look Gözlük takınca her şey net.
AR sad Arından yere bakıyor.
HAYA still Biraz haya! Gözlerini kapattı.`,
    where: `
AKIŞ lean Kendini akışa bıraktı. Akış bekliyormuş.
TEKKE bow Tekke. Sessiz, sakin. İyi gelir.
SİT still Sit alanı! Bir çivi bile çakamazsın.
SÜİT love Süit oda. Denizi görüyor, o görmüyor.
ÜS still Gizli üs. Herkes biliyor.
KENT look Koca kent, bir tanıdık yok.
BENT lean Bendin arkası su dolu. Kulağını dayadı.
BANKET late Banket. Park etme, çekerler.
TAN up Tan ağarıyor. O da biraz.
AN still Bir an. Geçti bile.
TA up Ta nerelerde… Parmak ucuna kalktı.
ALT down Altına baktı. Terliğin teki.`,
    little: `
ÇOK grab Çok! Çok koydun teyze, yeter!
YA look Ya? Ya, öyle işte.
ME sing Meee. Bir koyun cevap verdi.
NE listen Ne? Ne ne?
NA reach Na, işte burada! Değilmiş.
Mİ think Öyle mi? Mi notası mı?
Sİ sing Si. Bir ton fazla ince.
LA sing La. Komşu duvara vurdu.
HA nod Ha! Şimdi anladı. Anlamadı.
AH sad Ah, ah. Nerede o eski bayramlar.
AHA reach Aha! …Yok bir şey.
HAY angry Hay aksi!
HAL shrug Bu ne hal? Her zamanki hali.
BE angry Be kardeşim!
EN up En! En ne? Yalnızca en.`,
    people: `
ATA bow Atalarına selam verdi. Epey kalabalıklar.
HAYTA run “Hayta!” dedi biri. Haklı olabilir.
AST bow Ast selam verdi. Komutan çaydaymış.
BEK run Sol bek. Mahallede kimse onu geçemezdi.
İT shake Köpek desen daha kibar.`,
    talk: `
KEM knock Kem göz! Tahtaya vurdu, üç kere.
KET trip Bir ket, bir tökezleme.
SİMA think Bu sima tanıdık. Nereden acaba?
İMA think Bir şey ima ediyor. Ne, o da bilmiyor.
MİT think Mit. Yani anlatıla anlatıla büyümüş.
MİAT late Miadı dolmuş. Yoğurdun da.
ARZ reach Arz var, talep yok.
ZAN think Zan altında. Börek yine eksik.
HATA trip Hata bende. Biri de yerde.
HAYAT think Hayat iki kapılı bir han. Cereyan yapıyor.
HAT listen Alo? Hat düştü.
HALT shrug Yine bir halt etti. Hangisi, karışık.
TANE think Tane tane anlattı. Kendi de dinledi.
BETA shrug Beta sürümü. Daha tam çalışmıyor.
EBAT lean Ebat: bir adama bir koltuk.`,
  },
  {
    does: [
      "“Q”, bir daha. Elini alıştırıyor.",
      "“Q”. Bu sefer daha iyi oldu.",
      "“Q”, görmeyenler için tekrar.",
      "“Q”. Artık gözü kapalı yapar.",
    ],
    feels: ["“Q”. Hâlâ öyle.", "Yine “Q”. Biraz azaldı gibi.", "“Q”. Gelir, geçer.", "“Q”. Yüzünden de belli."],
    where: [
      "“Q”. Bir daha baktı, yine yok.",
      "“Q”? Yaklaşmamış.",
      "“Q”. Oradan kart atar.",
      "“Q”. Dolmuş geçmiyor oraya.",
    ],
    little: [
      "“Q”… Eee, sonra?",
      "“Q”. Cümlenin gerisi yolda.",
      "“Q”, “Q”, “Q”. Küçük ama iş görür.",
      "“Q”. O bekliyor, sen bekliyorsun.",
    ],
    people: ["“Q”? Yine kimse yok.", "“Q”! Biraz daha yüksek sesle.", "“Q”? Çaya çıkmıştır.", "“Q”. Selamı var."],
    talk: [
      "“Q”. Çok bilirmiş gibi başını salladı.",
      "“Q”, yine. Söylemesi güzel.",
      "“Q”. Bunu saatlerce anlatır.",
      "“Q”. Elle tutulmaz, ama dursun.",
    ],
  },
  NEVER.map(
    (say) => (w: string) =>
      HUSH.includes(w) ? "Ayıp! Teyze duymasın." : many(w) ? `“${w}” mı? Ona bir tane yeter: “${many(w)}”.` : say(w),
  ),
);
export { AGAIN, NEVER };
