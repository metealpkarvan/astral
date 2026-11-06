import { DateTime } from 'luxon';
import { mod, positionsAt, signs, type Chart, type Position } from './astrology';

export type GuideEvidence = {transit:string;natal:string;aspect:string;orb:number;date:string;days:number;strength:number;polarity:number};
type Point = Pick<Position,'name'|'longitude'|'house'>;
type Sample = {date:string;positions:Pick<Position,'name'|'longitude'|'sign'>[]};
type Copy = {title:string;body:string;do:string;dont:string};
type Tones = {support:Copy;challenge:Copy;active:Copy};
const copy = (title:string,body:string,doThis:string,avoid:string):Copy => ({title,body,do:doThis,dont:avoid});

// Original editorial interpretations. These describe the selected geometry;
// they are not validated predictions or date-based rotations of random text.
const natalCopy:Record<string,Tones> = {
 Güneş:{
  support:copy('Kendi isteğine yer açmak daha kolay.','Bugün ne istediğini daha açık görebilir, bir kararının arkasında daha rahat durabilirsin. Başkalarının onayını beklemeden kendi seçimine yer aç.','İstediğin bir şeye başlamak','Kendi tercihini geri plana atmak'),
  challenge:copy('İsteğinle beklentiler aynı yönde olmayabilir.','Bugün senden beklenenlerle senin istediğin şeyler örtüşmeyebilir. Herkese yetişmeye çalışırken kendi önceliğini kaybetmemeye dikkat et.','Önceliğini netleştirmek','Her beklentiyi üstlenmek'),
  active:copy('Bugün ne istediğin daha belirgin.','Bugün kendi isteğini görmezden gelmek zor gelebilir. Hemen bir sonuca varmak yerine hangi seçimin sana ait olduğunu anlamaya zaman ayır.','Kişisel bir hedef seçmek','Ani bir kararı kesinleştirmek'),
 },
 Ay:{
  support:copy('Yakınlık ve rahatlama için daha yumuşak bir alan var.','Bugün kendini daha rahat anlatabilir, güvendiğin insanlarla yakınlık kurmaktan keyif alabilirsin. Sana iyi gelen bir alışkanlığa dönmek de içini rahatlatabilir.','Sana iyi gelen bir bağa zaman ayırmak','Kendi ihtiyacını önemsememek'),
  challenge:copy('Küçük şeyler bugün daha güçlü hissedilebilir.','Bugün küçük bir mesafe ya da düşünülmeden söylenmiş bir söz seni normalden fazla etkileyebilir. İlk tepkinin altında hangi ihtiyacının olduğunu fark etmeye çalış.','Tepki vermeden önce durmak','Geçici bir duygudan kesin sonuç çıkarmak'),
  active:copy('Duygusal ihtiyaçların daha görünür.','Bugün neye ihtiyaç duyduğunu daha güçlü hissedebilirsin. Biraz yakınlık, tanıdık bir ortam ya da kendine ayırdığın sakin bir zaman iyi gelebilir.','Rahatlayacağın bir alan oluşturmak','Her duyguyu hemen açıklamaya çalışmak'),
 },
 Merkür:{
  support:copy('Dağınık fikirler arasında bir bağlantı bulabilirsin.','Bugün dağınık duran fikirleri bir araya getirmek daha kolay gelebilir. Bir şey öğrenmek, yazmak veya beklettiğin bir fikri geliştirmek için iyi bir alan açabilirsin.','Bir fikri somutlaştırmak','Ayrıntılar arasında asıl konuyu kaybetmek'),
  challenge:copy('Hızlı bir fikir, net bir karar olmayabilir.','Bugün aynı konuyu fazla düşünmek ya da küçük bir ayrıntıya takılmak kolay olabilir. Bir karar vermeden önce elindeki bilgiyle kendi varsayımını ayır.','Bilgiyi kontrol etmek','İlk yorumu gerçek kabul etmek'),
  active:copy('Zihnin bugün aynı konuya yeniden dönebilir.','Zihnin bugün aynı soruya yeniden dönebilir. Düşüncelerini yazıya dökmek, henüz netleşmeyen bir konuyu daha anlaşılır hâle getirebilir.','Düşüncelerini not etmek','Her fikrin peşinden aynı anda gitmek'),
 },
 Venüs:{
  support:copy('İlgi göstermek ve keyif almak daha doğal gelebilir.','Bugün küçük jestler, ortak zevkler ve birlikte geçirilen zaman daha çok keyif verebilir. Hoşuna giden bir şeye zaman ayırmak kendini iyi hissettirebilir.','Keyif aldığın bir şeye zaman ayırmak','Her yakınlığı büyük bir beklentiye çevirmek'),
  challenge:copy('İstediğin yakınlıkla hissettiğin karşılık farklı olabilir.','Bugün beklediğin ilgiyle gördüğün karşılık arasında bir fark hissedebilirsin. Tek bir davranıştan büyük bir sonuç çıkarmadan önce neyin seni rahatsız ettiğini anlamaya çalış.','Neyi önemsediğini fark etmek','Tek bir davranıştan ilişkinin sonucunu çıkarmak'),
  active:copy('Neye değer verdiğin bugün daha belirgin.','Bugün birine, bir şeye ya da yeni bir isteğe daha fazla çekilebilirsin. İlk hevesin yanında, bunun sana gerçekten iyi gelip gelmediğini de düşün.','Seçimini kendi değerlerine göre yapmak','Anlık hevesle harcamak'),
 },
 Mars:{
  support:copy('Harekete geçmek için daha akıcı bir tempo var.','Bugün bir işi başlatmak veya bekleyen bir işi ilerletmek daha kolay gelebilir. Enerjini tek bir yere yönelttiğinde yaptığın şeyden daha çok tatmin duyabilirsin.','Enerjini bir işe yöneltmek','Gereksiz rekabete girmek'),
  challenge:copy('İlerlemeden önce hızını ayarlamak gerekebilir.','Bugün hızlanmak isterken karşına çıkan küçük engeller sabrını zorlayabilir. Bir şeye tepki vermeden önce hızını biraz düşürmek işini kolaylaştırabilir.','İşin temposunu ayarlamak','Bir engeli kişisel saldırı saymak'),
  active:copy('İsteğin güçlü; yönünü seçmek sana kalıyor.','Bugün beklemektense bir şey yapmak isteyebilirsin. Bu isteği seni yoran bir tartışmaya taşımak yerine, sonuç almak istediğin bir işe yönelt.','Bir işi tamamlamak','Düşünmeden tepki vermek'),
 },
 Jüpiter:{
  support:copy('Yeni bir ihtimali değerlendirmek daha kolay.','Bugün alıştığın seçeneklerin dışında bir ihtimal ilgini çekebilir. Merak ettiğin bir konuyu araştırmak veya yeni bir deneyime yer açmak sana iyi gelebilir.','Yeni bir bilgiye yer açmak','Bir ihtimali garanti sonuç saymak'),
  challenge:copy('Büyük beklentilerin ayrıntılara da ihtiyacı var.','Bugün bir fikir çok çekici gelebilir, ama gerektirdiği zaman ve emek ilk anda görünmeyebilir. Büyük bir söz vermeden önce ayrıntılara da bak.','Beklentini somut koşullarla karşılaştırmak','Yapabileceğinden fazlasını vaat etmek'),
  active:copy('Daha fazlasını istemenin yönü önem kazanıyor.','Bugün daha fazlasını öğrenmek, görmek veya denemek isteyebilirsin. Her seçeneğe aynı anda yetişmek yerine seni en çok ilgilendireni seç.','Bir ihtimali araştırmak','Her seçeneği aynı anda büyütmek'),
 },
 Satürn:{
  support:copy('Küçük bir düzenleme kalıcı bir rahatlık sağlayabilir.','Bugün küçük ama düzenli bir adım, büyük bir hamleden daha işe yarar gelebilir. Sürdürebileceğin bir düzen kurmak üzerindeki yükü hafifletebilir.','Sürdürebileceğin bir düzen kurmak','Her şeyi bir günde bitirmeye çalışmak'),
  challenge:copy('Sorumlulukların bugün daha ağır görünebilir.','Bugün görevlerin gözünde büyüyebilir, ilerlemen yavaşmış gibi gelebilir. Bir gecikmeyi kendi yeterliliğinin ölçüsü yapmadan, üstlenebileceğin yükü belirle.','Üstlenebileceğin yükü belirlemek','Kendini yalnızca sonuçla değerlendirmek'),
  active:copy('Neyi sürdürebileceğin belirginleşiyor.','Bugün neyi sürdürmek istediğini ve neyin seni yalnızca yorduğunu daha belirgin görebilirsin. Bir sorumluluğu üstlenmeden önce ona gerçekten yerin olup olmadığına bak.','Bir sınırı netleştirmek','Her yükü otomatik üstlenmek'),
 },
 Yükselen:{
  support:copy('Kendini ortaya koymak daha doğal gelebilir.','Bugün yeni bir ortama katılmak veya ilk adımı atmak daha doğal gelebilir. Nasıl göründüğünü fazla kontrol etmeden kendi tarzınla yer alabilirsin.','Bir ortama kendi tarzınla katılmak','İlk izlenimi fazla kontrol etmek'),
  challenge:copy('Dışarıya yansıttığın tavır daha keskin olabilir.','Bugün başkalarının senden beklediği tavır sana uzak gelebilir. Kendini korumak isterken gereğinden sertleşmeden kendi hızında ilerlemeye çalış.','Kendi hızında ilerlemek','Her tepkiyi kişisel almak'),
  active:copy('Yaklaşımın bugün daha çok dikkat çekebilir.','Bugün insanlar seni daha kolay fark edebilir, sen de kendini ortaya koymak isteyebilirsin. Bunu büyük bir gösteriye çevirmeden küçük bir girişimle başlayabilirsin.','Küçük bir girişimde bulunmak','Bir izlenimden kesin hüküm çıkarmak'),
 },
 MC:{
  support:copy('Bir hedefi somut bir adıma çevirmek daha kolay.','Bugün bir hedefini somut bir adıma çevirmek daha kolay gelebilir. Üzerinde çalıştığın bir şeyi tamamlamak veya paylaşmak emeğini daha görünür kılabilir.','Bir işi görünür hâle getirmek','Kendi emeğini küçümsemek'),
  challenge:copy('Hedeflerinle günün talepleri aynı olmayabilir.','Bugün yetişmen gereken işlerle kendi hedefin arasında sıkışmış hissedebilirsin. Her talebi acil saymadan, gerçekten ilerletmek istediğin işe yer aç.','Bir öncelik belirlemek','Sonuç için kendini aşırı zorlamak'),
  active:copy('Nereye ilerlemek istediğin daha görünür.','Bugün nereye ilerlemek istediğini daha fazla düşünebilirsin. Başkalarının gözündeki başarıyla senin gerçekten istediğin hayatı birbirinden ayır.','Bir hedefi gözden geçirmek','Her beklentiyi kendi hedefin saymak'),
 },
};
const outerCopy:Record<string,Tones> = {
 Uranüs:{
  support:copy('Alışılmış bir konuya farklı bir yerden bakabilirsin.','Bugün alıştığın bir işe farklı bir yoldan yaklaşmak iyi gelebilir. Küçük bir deneme, daha önce görmediğin bir seçeneği fark etmeni sağlayabilir.','Yeni bir yaklaşımı denemek','İlk seçeneği tek yol saymak'),
  challenge:copy('Değişiklik isteğinle alıştığın düzen çatışabilir.','Bugün alıştığın düzen dar gelebilir, bir şeyi hemen değiştirmek isteyebilirsin. Büyük bir kopuş yerine küçük bir değişikliğin sana nasıl geldiğine bak.','Küçük bir değişikliği denemek','Sırf değişiklik olsun diye karar almak'),
  active:copy('Alıştığın yolun dışına çıkmak isteyebilirsin.','Bugün kendi yolunu seçme isteğin daha güçlü olabilir. Farklı bir seçeneği denemek için bütün düzenini bir anda değiştirmen gerekmiyor.','Farklı bir ihtimali değerlendirmek','Bir anlık tepkiyle düzeni bozmak'),
 },
 Neptün:{
  support:copy('Hayal gücüne somut bir alan açabilirsin.','Bugün hissettiklerini kelimelere, bir resme veya müziğe dökmek daha kolay gelebilir. Sonucunu ölçmeden yaratıcı bir uğraşa zaman ayırmak iyi gelebilir.','Yaratıcı bir uğraşı denemek','Bir hissi kanıt saymak'),
  challenge:copy('Bir beklentiyi gerçeklerden ayırmak önemli.','Bugün bir beklentin, elindeki bilgilerden daha güçlü gelebilir. Bir şeye çok inanmakla onun gerçekten netleşmiş olması arasındaki farkı gözet.','Somut bilgiyi kontrol etmek','Belirsiz bir sözü garanti saymak'),
  active:copy('İzlenimlerin güçlü; anlamları henüz net olmayabilir.','Bugün bir söz, bir görüntü veya bir ortam sende daha güçlü bir iz bırakabilir. Ne hissettiğini fark etmek için hemen bir anlam bulmak zorunda değilsin.','İzlenimlerini not etmek','Her izlenime hemen anlam yüklemek'),
 },
 Plüton:{
  support:copy('Yüzeyde kalan bir konuda derinleşebilirsin.','Bugün bir konunun özüne inmek ve yarım kalan bir işi ilerletmek daha kolay gelebilir. Dikkatini tek bir yere verdiğinde, seni uzun süredir oyalayan bir ayrıntıyı fark edebilirsin.','Bir konuyu derinlemesine incelemek','Gücünü gereksiz bir mücadeleye harcamak'),
  challenge:copy('Kontrol etme isteğin daha belirgin olabilir.','Bugün bir konuyu kontrol altında tutma isteğin yorucu hâle gelebilir. Her ayrıntıyı yönetmeye çalışmak yerine, gerçekten değiştirebildiğin küçük adıma odaklan.','Kontrolündeki somut adıma odaklanmak','Her ayrıntıyı yönetmeye çalışmak'),
  active:copy('Bir konunun altında ne olduğunu merak edebilirsin.','Bugün yüzeyde kalan bir cevap seni tatmin etmeyebilir. Bir alışkanlığının nedenini anlamak isteyebilirsin; düşünürken kendine yüklenmemeye dikkat et.','Bir alışkanlığını incelemek','Aynı düşünceye takılı kalmak'),
 },
};
// Whole Sign house topics, used only when an actual ascendant is known.
const lunarHouses = [
 copy('Kendi ihtiyaçlarına yer aç.','Kendi ihtiyaçlarına zaman ayırmak ve nasıl bir başlangıç yapmak istediğine karar vermek sana iyi gelebilir.','Kendin için küçük bir adım atmak','Her beklentiye göre şekil almak'),
 copy('Zamanının ve emeğinin değerine bak.','Zamanını, emeğini ve paranı neye ayırdığını gözden geçirmek, kendini daha güvende hissetmene yardımcı olabilir.','Bütçeni gözden geçirmek','Rahatlamak için gereksiz harcamak'),
 copy('Merakını bir konuya yönelt.','Yeni bir şey öğrenmek veya aklındaki bir fikri yazıya dökmek, dağınık düşüncelerini toparlamana yardımcı olabilir.','Merak ettiğin bir şeyi öğrenmek','Her bildirime yetişmek'),
 copy('Sana ait bir alan iyi gelebilir.','Kendini rahat hissettiğin bir ortamda zaman geçirmek ve yakınlarına yer ayırmak, günün yükünü hafifletebilir.','Yaşadığın alanı rahatlatmak','Kendine ait zamanı ertelemek'),
 copy('Keyif aldığın şeye de zaman ayır.','Sırf hoşuna gittiği için yaptığın bir uğraş bugün sana iyi gelebilir. Her şeyin işe yarar bir sonucu olmak zorunda değil.','Yaratıcı bir uğraşa zaman ayırmak','Her uğraştan verim beklemek'),
 copy('Gününü kolaylaştıran küçük şeylere dön.','Günlük işlerini biraz sadeleştirmek, kendine daha fazla zaman ayırmanı kolaylaştırabilir.','Günlük bir işi kolaylaştırmak','Küçük işleri biriktirmek'),
 copy('Kendi alanınla yakınlık arasında yer aç.','Birine yakın olmak isterken kendi ihtiyacını da önemse. Birlikte geçirdiğin zaman kadar sana ait alan da değerli.','Ortak bir plana zaman ayırmak','Kendi ihtiyacından tamamen vazgeçmek'),
 copy('Neyi paylaşmak istediğin önem kazanıyor.','Bir şeyi paylaşmadan önce ne kadarını paylaşırken rahat hissettiğine bak. Güvenmek için bütün sınırlarından vazgeçmen gerekmiyor.','Paylaşılan bir işi netleştirmek','Kontrol edemediğin ayrıntıya takılmak'),
 copy('Alıştığın çerçevenin dışına bak.','Farklı bir kaynak okumak veya alıştığın bir fikri sorgulamak sana yeni bir bakış kazandırabilir.','Farklı bir kaynak okumak','Bir görüşü tek doğru saymak'),
 copy('Bir hedef için somut bir adım seç.','Gerçekten ilerletmek istediğin bir işe yer aç. Küçük bir işi tamamlamak, her şeye yetişmeye çalışmaktan daha tatmin edici olabilir.','Önemli bir işi ilerletmek','Her işi acil saymak'),
 copy('Birlikte düşündüğün insanlara yer aç.','Kendini yakın hissettiğin insanlarla zaman geçirmek ve ortak bir plan yapmak, aidiyet duygunu güçlendirebilir.','Bir arkadaşına zaman ayırmak','Kendini sürekli başkalarıyla karşılaştırmak'),
 copy('Günün içinde sessiz bir alan bırak.','Biraz yalnız kalmak veya uyaranları azaltmak iyi gelebilir. Dinlenmek için önce bütün işlerini bitirmen gerekmiyor.','Uyaranları azaltmak','Dinlenmeyi hak etmen gerektiğini düşünmek'),
];
const angleByName:Record<string,number>={Kavuşum:0,Altmışlık:60,Kare:90,Üçgen:120,Karşıt:180};
const orbAt=(longitude:number,target:number,angle:number)=>Math.abs(Math.abs(mod(longitude-target+180)-180)-angle);
const key=(e:GuideEvidence)=>`${e.transit}:${e.natal}:${e.aspect}`;

export function dailyPersonalSummary(chart:Chart,sample:Sample,evidence:GuideEvidence[],targets:Point[]){
 const moon=sample.positions.find(p=>p.name==='Ay');
 if(!moon)return null;
 const noon=DateTime.fromISO(sample.date,{zone:'Europe/Istanbul'}).startOf('day').plus({hours:12}).toJSDate();
 const neighbors=[positionsAt(new Date(+noon-86400000)),positionsAt(new Date(+noon+86400000))];
 const ranked=[...evidence].filter(e=>e.orb<=3&&e.strength>=.04).sort((a,b)=>b.strength-a.strength||key(a).localeCompare(key(b)));
 // First show a non-lunar contact whose sampled orb is closest today rather
 // than yesterday/tomorrow. Persistent slow contacts stay in the background.
 const event=ranked.find(e=>{
  if(e.transit==='Ay')return false;
  const target=targets.find(p=>p.name===e.natal);if(!target)return false;
  const orbs=neighbors.map(ps=>orbAt(ps.find(p=>p.name===e.transit)!.longitude,target.longitude,angleByName[e.aspect]));
  return e.orb<orbs[0]-1e-7&&e.orb<=orbs[1]+1e-7;
 })??ranked.find(e=>e.transit==='Ay');
 const house=chart.ascendant===null?null:Math.floor(mod(moon.longitude-Math.floor(chart.ascendant/30)*30)/30)+1;
 const lunar=house===null?copy('Günün ritmini kendi ihtiyacına göre kur.',`Bugün ${signs[moon.sign].theme} senin için daha önemli olabilir. Neye zaman ayırmak istediğini belirlemek, gününü daha rahat geçirmeni sağlayabilir.`, 'Günlük bir öncelik seçmek','Her işi aynı anda üstlenmek'):lunarHouses[house-1];
 const selected=event?(natalCopy[event.natal]??outerCopy[event.natal])[event.polarity>0?'support':event.polarity<0?'challenge':'active']:lunar;
 return {title:selected.title,body:[selected.body,event&&house!==null?lunar.body:''].filter(Boolean).join(' '),
  do:[...new Set([selected.do,lunar.do])],dont:[...new Set([selected.dont,lunar.dont])],house,
  source:event?'transit' as const:house===null?'moon-sign' as const:'moon-house' as const,
  event:event??null,date:sample.date};
}
