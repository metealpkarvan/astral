import { minorMeanings } from './minor-meanings';
export type TarotCard={id:number;name:string;arcana:string;keyword:string;upright:string;reversed:string;question:string;symbol:string};
const major=[
 [
  "Deli",
  "Yeni başlangıç",
  "Yeni bir şey denemek istiyorsan küçük bir adımla başla. Hazırlığını yap, sonra ilerlerken öğrenmeye devam et.",
  "Heyecanla karar vermeden önce planını kontrol et. Henüz hazır değilsen başlamak için kendini zorlama.",
  "Neyi ilk kez denemek istiyorum?",
  "✧"
 ],
 [
  "Büyücü",
  "Becerilerini kullanma",
  "Bir işi başlatmak için gereken bilgi veya beceri elinde olabilir. Yapabildiğin bir şeyi seç ve kullanmaya başla.",
  "Ne yapmak istediğinle yaptıkların uyuşmuyor olabilir. Önce hedefini netleştir, sonra elindeki imkânları değerlendir.",
  "Hangi becerimi kullanabilirim?",
  "∞"
 ],
 [
  "Başrahibe",
  "Sezgiler",
  "Karar vermeden önce ne hissettiğini anlamaya çalış. Cevap henüz net değilse düşünmek için kendine zaman ver.",
  "Kendi duygularını görmezden geliyor olabilirsin. Başkalarının ne istediğinden önce senin ne istediğine bak.",
  "Şu anda ne hissediyorum?",
  "☽"
 ],
 [
  "İmparatoriçe",
  "İlgi ve üretkenlik",
  "Önem verdiğin bir işin veya ilişkinin gelişmesi zaman ister. Ona düzenli ilgi göster; kendi ihtiyaçlarını da ihmal etme.",
  "Başkalarıyla ilgilenirken kendini unutmuş olabilirsin. Dinlenmeye ve sevdiğin şeylere zaman ayır.",
  "Neye daha fazla ilgi göstermek istiyorum?",
  "♀"
 ],
 [
  "İmparator",
  "Düzen ve sınırlar",
  "Açık bir plan işini kolaylaştırabilir. Sorumluluklarını belirle ve nerede sınır koyman gerektiğini düşün.",
  "Her şeyi kontrol etmeye çalışmak seni yorabilir. Planını korurken gerektiğinde değiştirmeyi de kabul et.",
  "Hangi konuda sınır koymalıyım?",
  "♈"
 ],
 [
  "Aziz",
  "Öğrenme ve değerler",
  "Deneyimli birinden fikir almak yardımcı olabilir. Söylenenleri kendi koşulların ve değerlerinle birlikte değerlendir.",
  "Sırf alışılmış olduğu için bir kurala uyuyor olabilirsin. Bu kuralın hâlâ sana uygun olup olmadığını düşün.",
  "Hangi tavsiye benim için yararlı?",
  "✦"
 ],
 [
  "Âşıklar",
  "İlişkiler ve seçim",
  "Bir karar verirken neye önem verdiğini hatırla. İlişkinde ne istediğini açıkça söyle ve karşı tarafı dinle.",
  "İsteklerinle değerlerin arasında kalmış olabilirsin. Bir karar vermeden önce senin için neyin önemli olduğunu belirle.",
  "Hangi seçim benim için doğru?",
  "♡"
 ],
 [
  "Savaş Arabası",
  "Kararlılık",
  "Çabanı tek bir hedefe yönelt. İlerlemek için her şeyi aynı anda yapmak yerine bir sonraki adımı belirle.",
  "Hızlı ilerlemek, doğru yönde ilerlediğin anlamına gelmez. Durup hedefini ve planını gözden geçir.",
  "Öncelikli hedefim ne?",
  "◇"
 ],
 [
  "Güç",
  "Sabır ve cesaret",
  "Zorlandığında kendine sert davranmak yerine sabırlı ol. Duygularını anlamaya çalışmak ve yardım istemek de güç gerektirir.",
  "Yorulmuş olman başarısız olduğun anlamına gelmez. Dinlen ve ihtiyacın varsa destek iste.",
  "Kendime nasıl daha iyi davranabilirim?",
  "∞"
 ],
 [
  "Ermiş",
  "Kendini dinleme",
  "Bir konuda kendi fikrini anlamak için biraz yalnız kalmak iyi gelebilir. Düşüncelerini sakin bir anda gözden geçir.",
  "Yalnız kalmak seni rahatlatmak yerine uzaklaştırıyorsa güvendiğin biriyle konuş. Her şeyi tek başına çözmek zorunda değilsin.",
  "Sakin bir anda neyi daha iyi anlıyorum?",
  "✧"
 ],
 [
  "Kader Çarkı",
  "Değişen koşullar",
  "Her şey senin kontrolünde olmayabilir. Koşullar değiştiğinde yapabileceğin şeylere odaklan ve planını güncelle.",
  "Eski planında ısrar etmek işini zorlaştırıyor olabilir. Neyi değiştirebileceğini, neyi kabul etmen gerektiğini ayır.",
  "Şu anda neyi değiştirebilirim?",
  "☸"
 ],
 [
  "Adalet",
  "Adil karar",
  "Karar vermeden önce bildiklerini ve eksik bilgileri gözden geçir. Hem kendi sorumluluğunu hem diğer tarafın durumunu düşün.",
  "Bir konuda haksızlık hissediyorsan önce ne olduğunu netleştir. Eksik bilgiyle kesin bir yargıya varma.",
  "Karar vermek için yeterli bilgim var mı?",
  "⚖"
 ],
 [
  "Asılan Adam",
  "Farklı bakış açısı",
  "Bir iş ilerlemiyorsa aynı yöntemde ısrar etme. Kısa bir ara verip başka bir yol denemeyi düşün.",
  "Beklemek artık sana yardımcı olmuyorsa atabileceğin bir adım seç. Kararı sürekli erteleyip ertelemediğine bak.",
  "Bu duruma başka nasıl bakabilirim?",
  "▽"
 ],
 [
  "Ölüm",
  "Bitiş ve değişim",
  "Artık işe yaramayan bir alışkanlığı veya düzeni bırakmayı düşün. Bu kart gerçek bir ölümden söz etmez; bir dönemin bitişini simgeler.",
  "Değişime hazır olsan da eski düzene tutunuyor olabilirsin. Büyük bir değişiklik yerine küçük bir alışkanlığı değiştirerek başla.",
  "Hangi alışkanlığı bırakmak istiyorum?",
  "✦"
 ],
 [
  "Denge",
  "Ölçülü davranma",
  "İş, dinlenme ve ilişkilerin arasında kendine uygun bir denge kur. Düzenini bir anda değiştirmek yerine küçük düzeltmeler yap.",
  "Yoğun bir tempo veya düzensizlik seni yoruyor olabilir. Neye fazla zaman ayırdığını, neyi ihmal ettiğini kontrol et.",
  "Neye daha az, neye daha çok zaman ayırmalıyım?",
  "◇"
 ],
 [
  "Şeytan",
  "Sınırlayan alışkanlıklar",
  "Bir alışkanlığın veya ilişkinin seni nasıl etkilediğine bak. Sana iyi gelmeyen bir durumda seçeneklerini ve sınırlarını hatırla.",
  "Sana zarar veren bir alışkanlığı fark etmeye başlamış olabilirsin. Kendini suçlamak yerine değiştirebileceğin bir davranış seç.",
  "Hangi alışkanlık bana iyi gelmiyor?",
  "♑"
 ],
 [
  "Kule",
  "Düzeni yeniden kurma",
  "Bir beklentin değiştiğinde bütün planının bozulduğunu düşünme. İşe yarayanları koru, işlemeyen kısımları değiştir.",
  "Sorunları görmezden gelmek çözümü geciktirebilir. Rahatsız olduğun bir konuyu küçük bir değişiklikle ele al.",
  "Planımın hangi kısmını değiştirmeliyim?",
  "ϟ"
 ],
 [
  "Yıldız",
  "Umut ve toparlanma",
  "İyi hissetmek için büyük bir başarı bekleme. Seni rahatlatan bir uğraşa veya güvendiğin birine zaman ayır.",
  "İlerleme yavaş olduğunda yaptıklarını küçümsüyor olabilirsin. Son zamanlarda başardığın küçük şeyleri hatırla.",
  "Bana ne iyi geliyor?",
  "☆"
 ],
 [
  "Ay",
  "Belirsizlik",
  "Bir konuda hislerinle bildiklerin birbirine karışabilir. Karar vermeden önce hangi bilginin doğrulandığını kontrol et.",
  "Bir konuyu daha iyi anlamaya başlamış olabilirsin. Yine de acele sonuç çıkarma; gördüklerini ve duyduklarını kontrol et.",
  "Neyi biliyorum, neyi tahmin ediyorum?",
  "☽"
 ],
 [
  "Güneş",
  "Sevinç ve açıklık",
  "Sevdiğin bir şeyi yapmak veya güzel bir anı paylaşmak iyi gelebilir. Düşündüklerini ve hislerini açıkça ifade et.",
  "Her şey tamamlanmadan mutlu olamayacağını düşünüyor olabilirsin. Bugün keyif alabileceğin küçük bir şey seç.",
  "Bugün ne yapmak bana keyif verir?",
  "☉"
 ],
 [
  "Mahkeme",
  "Geçmişi değerlendirme",
  "Geçmişte yaşadıklarından ne öğrendiğine bak. Kendini suçlamak yerine bugün farklı yapabileceğin bir şey seç.",
  "Kendine sert davranmak durumu anlamanı zorlaştırabilir. Bir hatayı değerlendirirken öğrendiklerini de hesaba kat.",
  "Bu deneyimden ne öğrendim?",
  "✧"
 ],
 [
  "Dünya",
  "Tamamlama",
  "Bitirdiğin bir işin veya geride bıraktığın bir dönemin değerini fark et. Yeni bir işe başlamadan önce eksik kalanları tamamla.",
  "Bir işi bitirmeyi kusursuz olana kadar erteliyor olabilirsin. Yeterince iyi olduğunda tamamlamayı dene.",
  "Hangi işi tamamlayabilirim?",
  "◎"
 ]
];
const suits=[{name:'Değnek',symbol:'ϟ',theme:'motivasyon, yaratıcılık ve eylem'},{name:'Kupa',symbol:'♡',theme:'duygular, yakınlık ve ilişkiler'},{name:'Kılıç',symbol:'◇',theme:'düşünceler, iletişim ve kararlar'},{name:'Tılsım',symbol:'✦',theme:'gündelik kaynaklar, emek ve istikrar'}];
const ranks=[['Ası','Başlangıç','Yeni bir niyet için küçük bir başlangıç yap.'],['İkilisi','Seçim','İki ihtimalin sana ne sunduğunu karşılaştır.'],['Üçlüsü','Gelişim','İş birliğine ve sürecin ilerleyişine alan aç.'],['Dörtlüsü','Duraklama','Elindekini korurken değişime de yer bırak.'],['Beşlisi','Gerilim','Zorlanmayı anlamak için ihtiyaçlarını ayırt et.'],['Altılısı','Paylaşım','Verme ve alma dengesini yeniden düşün.'],['Yedilisi','Değerlendirme','Bir adım geri çekilerek seçeneklerine bak.'],['Sekizlisi','Hareket','Düzenli bir çabayla somut bir adım at.'],['Dokuzlusu','Olgunlaşma','Deneyimlerinin kazandırdığı farkındalığı hatırla.'],['Onlusu','Tamamlanma','Bir döngünün yükünü ve kazancını birlikte değerlendir.'],['Prensi','Merak','Yeni bir öğrenme fırsatına açık ol.'],['Şövalyesi','Girişim','Niyetini harekete geçirirken hızını ayarla.'],['Kraliçesi','İç ustalık','Kendi ihtiyaçlarınla başkalarınınkini dengede tut.'],['Kralı','Sorumluluk','Deneyimini tutarlı ve özenli bir karara dönüştür.']];
export const tarotDeck:TarotCard[]=[...major.map((c,i)=>({id:i,name:c[0],arcana:'Büyük Arkana',keyword:c[1],upright:c[2],reversed:c[3],question:c[4],symbol:c[5]})),...suits.flatMap((s,si)=>ranks.map((r,ri)=>({id:22+si*14+ri,name:`${s.name} ${r[0]}`,arcana:'Küçük Arkana',keyword:minorMeanings[si][ri][0],upright:minorMeanings[si][ri][1],reversed:minorMeanings[si][ri][2],question:`${s.theme.charAt(0).toLocaleUpperCase('tr')+s.theme.slice(1)} konusunda ne yapmak istiyorum?`,symbol:s.symbol})))];
export type Draw={id:number;reversed:boolean};
export function shuffledDeck(){const values=tarotDeck.map(x=>x.id);for(let i=values.length-1;i>0;i--){const limit=Math.floor(4294967296/(i+1))*(i+1);let n;do{n=crypto.getRandomValues(new Uint32Array(1))[0]}while(n>=limit);const j=n%(i+1);[values[i],values[j]]=[values[j],values[i]];}return values;}
