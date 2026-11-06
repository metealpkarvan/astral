import { signs,natalText,degreeLabel,zodiac,type Chart,type Position } from './astrology.ts';
export const houseTopics=["kendini ifade etme ve yeni başlangıçlar", "para, sahip oldukların ve kendine verdiğin değer", "öğrenme, iletişim ve yakın çevren", "ev, aile ve kendini ait hissettiğin yerler", "yaratıcılık, aşk ve keyif aldığın uğraşlar", "günlük işler, çalışma düzeni ve kendine bakım", "ilişkiler ve ortaklıklar", "ortak para, paylaşım, güven ve değişim", "eğitim, yolculuklar ve inançlar", "meslek, hedefler ve sorumluluklar", "arkadaşlıklar ve gelecek planları", "yalnız kalma, dinlenme ve kendini anlama"];
export const modalities=['Öncü','Sabit','Değişken'];
const sunTexts=[
 "Kendi kararlarını vermek ve ilk adımı atmak senin için önemli olabilir. Başladığın işi sürdürmek için sabrını da kullan.",
 "Güven veren bir düzen kurmak ve emek verdiğin şeyleri korumak isteyebilirsin. Gerektiğinde alışkanlıklarını değiştirmeye de açık ol.",
 "Öğrenmek, konuşmak ve farklı fikirleri dinlemek sana iyi gelebilir. Merakını bir konuya yöneltip onu daha ayrıntılı incele.",
 "Ailen, geçmişin ve yakın ilişkilerin senin için önemli olabilir. Sevdiklerini düşünürken kendi ihtiyaçlarını da ihmal etme.",
 "Kendini ifade etmek ve yaptığın şeyin takdir edilmesi hoşuna gidebilir. Değerini yalnızca başkalarının beğenisine göre ölçme.",
 "İşe yarayan çözümler bulmayı ve yaptığın işi geliştirmeyi önemseyebilirsin. Dikkatli olmak, her şeyin kusursuz olması gerektiği anlamına gelmez.",
 "Adil olmak ve insanlarla anlaşmak senin için önemli olabilir. Ortak karar alırken kendi isteğini de açıkça söyle.",
 "Bir konuyu ayrıntısıyla anlamak ve güvendiğin insanlarla yakın olmak isteyebilirsin. Her şeyi kontrol etmek yerine sınırlarını açıkça anlat.",
 "Yeni yerler, bilgiler ve deneyimler ilgini çekebilir. Büyük bir fikri günlük hayatta uygulayabileceğin adımlara böl.",
 "Hedeflerine ulaşmak ve sorumluluklarını yerine getirmek senin için önemli olabilir. Çalışma planında dinlenmeye de yer ver.",
 "Bağımsız düşünmek ve farklı yöntemler denemek hoşuna gidebilir. Kendi fikrini korurken yakın ilişkilerini de önemse.",
 "Hayal gücün ve başkalarının duygularını anlama isteğin öne çıkabilir. Birine destek olurken kendi sınırlarını unutma."
];
const moonTexts=[
 "Duygularını doğrudan anlatmak veya hareket etmek rahatlamana yardımcı olabilir. Tepki vermeden önce ne hissettiğini anlamak için kısa bir süre dur.",
 "Tanıdık bir düzen ve rahat bir ortam kendini güvende hissetmeni sağlayabilir. Sana iyi gelen günlük alışkanlıklarını fark et.",
 "Hislerini konuşmak veya yazmak düşüncelerini toparlamana yardımcı olabilir. Her duyguyu hemen açıklamaya çalışmadan ne hissettiğine de bak.",
 "Yakınlarınla zaman geçirmek ve karşılıklı ilgi görmek sana iyi gelebilir. Neye ihtiyacın olduğunu açıkça söyle.",
 "Anlaşıldığını ve önemsendiğini hissetmek isteyebilirsin. Keyif aldığın veya yaratıcı bir uğraşa zaman ayır.",
 "Bir işi düzenlemek ve işe yarayan bir çözüm bulmak seni rahatlatabilir. Duygularını sürekli düzeltilmesi gereken bir sorun gibi görme.",
 "Bir ilişkide karşılıklı konuşmak ve anlaşmak sana iyi gelebilir. Karşındakinin rahatlığı kadar kendi isteğini de önemse.",
 "Güven ve kişisel sınırlar senin için önemli olabilir. Birine yakınlaşırken neyi paylaşmak istediğini açıkça belirt.",
 "Yeni bir ortam, farklı bir görüş veya kısa bir gezinti seni rahatlatabilir. Zor duygularını da görmezden gelme.",
 "Bir plan yapmak ve sorumluluklarını bilmek seni rahatlatabilir. Yardım istemeyi ve duygusal destek almayı da unutma.",
 "Duygularını anlamak için yalnız kalmaya veya düşünmeye ihtiyaç duyabilirsin. Bu isteğini yakın olduğun insanlara anlat.",
 "Çevrendeki insanların duygularından kolayca etkilenebilirsin. Kendi hislerini başkalarının yaşadıklarından ayırmaya çalış."
];
const ascTexts=[
 "Yeni bir ortamda ilk adımı atmak ve doğrudan konuşmak isteyebilirsin. Harekete geçerken karşındakileri de dinle.",
 "Yeni bir ortamda önce gözlemleyip rahat hissetmek isteyebilirsin. Sabırlı davranırken yeni şeylere de açık ol.",
 "Yeni insanlarla sorular sorarak ve konuşarak tanışmayı tercih edebilirsin. Birçok izlenim arasında seni en çok ilgilendiren konuya odaklan.",
 "Yeni bir ortamda insanların yaklaşımına ve kendini rahat hissedip hissetmediğine dikkat edebilirsin. Kendi sınırlarını koru.",
 "Yeni bir ortamda sıcak ve dikkat çeken bir yaklaşımın olabilir. Kendini anlatırken başkalarına da konuşma fırsatı ver.",
 "Yeni bir ortamda önce ayrıntıları gözlemlemek isteyebilirsin. Katılmak için her şeyin kusursuz olmasını bekleme.",
 "Yeni insanlarla nazikçe konuşmak ve ortak bir nokta bulmak isteyebilirsin. Kendi tercihini de söyle.",
 "Yeni bir ortamda önce insanları gözlemleyip güvenmek için zaman isteyebilirsin. Mesafeni korurken ne istediğini açıkça anlat.",
 "Yeni bir ortama merakla ve tanışma isteğiyle yaklaşabilirsin. Genel izlenimin yanında küçük ayrıntılara da dikkat et.",
 "Yeni bir ortamda ölçülü ve ciddi görünmek isteyebilirsin. Rahat olmana veya yardım istemene engel olma.",
 "Yeni bir ortamda farklı fikirler ve özgün yaklaşımlar ilgini çekebilir. Fikrini başkalarının anlayabileceği şekilde paylaş.",
 "Yeni bir ortamın havasından ve insanların davranışlarından etkilenebilirsin. Uyum sağlarken kendi sınırlarını da koru."
];
export function coreReading(kind:'sun'|'moon'|'asc',longitude:number,chart:Pick<Chart,'positions'>){
 const z=zodiac(longitude),s=signs[z.sign];const p=kind==='sun'?chart.positions[0]:kind==='moon'?chart.positions[1]:null;
 const rulerNames=s.ruler.split(' / '),rulers=rulerNames.map(name=>chart.positions.find(p=>p.name===name)).filter((p):p is Position=>!!p);
 return {sign:s,degree:degreeLabel(longitude),modality:modalities[z.sign%3],text:(kind==='sun'?sunTexts:kind==='moon'?moonTexts:ascTexts)[z.sign],house:p?.house,houseText:p?.house?houseTopics[p.house-1]:null,rulers};
}
export function placementReading(p:Position){return `${natalText(p)}${p.house?` Bu evle ilgili konular: ${houseTopics[p.house-1]}.`:''}`;}
