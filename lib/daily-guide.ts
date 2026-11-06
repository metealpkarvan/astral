import { signs,type Chart,type Sky } from './astrology.ts';
import { personalGuide } from './personal-guide';
const guides=[
 {
  "title": "Başlamak için her şeyi bilmen gerekmiyor.",
  "body": "Ne yapmak istediğini belirle ve küçük bir adımla başla. İlk denemede her şeyi doğru yapmak zorunda değilsin.",
  "do": [
   "Küçük bir adım atmak",
   "İsteğini açıkça söylemek",
   "Kısa bir yürüyüş"
  ],
  "dont": [
   "Acele söz vermek",
   "Gereksiz rekabet",
   "Her işe aynı anda başlamak"
  ]
 },
 {
  "title": "Sana iyi gelen alışkanlıkları koru.",
  "body": "Gününü daha rahat geçirmeni sağlayan küçük şeyleri fark et. Düzenini korurken gerektiğinde değişiklik yapmaya da açık ol.",
  "do": [
   "Sakin bir kahvaltı",
   "Bir işi tamamlamak",
   "Dinlenmeye zaman ayırmak"
  ],
  "dont": [
   "Alışkanlıklarda ısrar etmek",
   "Gereğinden fazla almak",
   "Değişikliği ertelemek"
  ]
 },
 {
  "title": "Anlamak için önce sor ve dinle.",
  "body": "Merak ettiğin bir konuda soru sor. Karşındakinin söyledikleriyle senin tahminlerini birbirinden ayır.",
  "do": [
   "Soru sormak",
   "Not almak",
   "Farklı bir görüşü dinlemek"
  ],
  "dont": [
   "Başkalarının ne düşündüğünü tahmin etmek",
   "Yarım dinlemek",
   "Dikkatini dağıtmak"
  ]
 },
 {
  "title": "Kendi ihtiyaçlarını da önemse.",
  "body": "Başkalarına yardımcı olurken kendini ihmal etme. Neye ihtiyacın olduğunu açıkça söyle ve gerektiğinde sınır koy.",
  "do": [
   "Mola vermek",
   "İhtiyacını anlatmak",
   "Güvendiğin biriyle konuşmak"
  ],
  "dont": [
   "Her sorumluluğu üstlenmek",
   "Kırgınlığını saklamak",
   "Sınırlarından vazgeçmek"
  ]
 },
 {
  "title": "Kendini ifade etmek için izin bekleme.",
  "body": "Sevdiğin bir uğraşa zaman ayır veya yaptığın bir şeyi paylaş. Değerini yalnızca başkalarının beğenisine göre ölçme.",
  "do": [
   "Yeni bir şey üretmek",
   "Teşekkür etmek",
   "Bir başarıyı kutlamak"
  ],
  "dont": [
   "Sürekli kıyaslamak",
   "Onay beklemek",
   "Her sözü kişisel almak"
  ]
 },
 {
  "title": "Bir şeyi düzenlemek zihnini rahatlatabilir.",
  "body": "Bugün bütün işlerini bitirmek zorunda değilsin. Bir öncelik seç ve onu daha düzenli hâle getirmeye çalış.",
  "do": [
   "Bir öncelik seçmek",
   "Kısa bir liste yapmak",
   "Kendine sabırlı davranmak"
  ],
  "dont": [
   "Kusursuzluğu beklemek",
   "Gereksiz eleştiri",
   "Her ayrıntıya yetişmek"
  ]
 },
 {
  "title": "Anlaşmak için kendi isteğinden vazgeçme.",
  "body": "Birbirinizi anlamak için aynı şeyi istemeniz gerekmiyor. Karşındakini dinlerken kendi tercihini de açıkça söyle.",
  "do": [
   "Açık konuşmak",
   "İki tarafı da dinlemek",
   "Kendi tercihini söylemek"
  ],
  "dont": [
   "İma etmek",
   "Herkesi memnun etmeye çalışmak",
   "Kararı ertelemek"
  ]
 },
 {
  "title": "Zor bir konuyu düşünürken kendine yüklenme.",
  "body": "Hemen cevap bulmak yerine ne hissettiğini anlamaya çalış. Neyin seni rahatsız ettiğini ve neyi paylaşmak istediğini belirle.",
  "do": [
   "Düşüncelerini yazmak",
   "Sınır koymak",
   "Dikkatle dinlemek"
  ],
  "dont": [
   "Karşındakini sınamak",
   "Aynı düşünceye takılmak",
   "Tahmini gerçek sanmak"
  ]
 },
 {
  "title": "Yeni bir şey öğrenmeye zaman ayır.",
  "body": "Merak ettiğin bir konuyu araştır veya alıştığın bir fikri sorgula. Öğrendiklerini kullanabileceğin küçük bir adım seç.",
  "do": [
   "Yeni bir konu öğrenmek",
   "Farklı bir yol denemek",
   "Soru sormak"
  ],
  "dont": [
   "Büyük sözler vermek",
   "Ayrıntıları atlamak",
   "Her yere yetişmek"
  ]
 },
 {
  "title": "Daha az işe odaklanarak ilerleyebilirsin.",
  "body": "Sorumluluklarını gözden geçir ve önceliklerini belirle. Dinlenmeyi de planına ekle; her işi tek başına yapmak zorunda değilsin.",
  "do": [
   "Gerçekçi bir plan yapmak",
   "Bir işi bitirmek",
   "Dinlenmeyi planlamak"
  ],
  "dont": [
   "Kendini fazla zorlamak",
   "Her işi üstlenmek",
   "Hemen sonuç beklemek"
  ]
 },
 {
  "title": "Kendi fikrini söyle, farklı görüşleri de dinle.",
  "body": "Bir konuya farklı yaklaşabilirsin. Fikrini paylaşırken başkalarıyla anlaşabileceğin noktaları da ara.",
  "do": [
   "Yeni bir yöntem denemek",
   "Birlikte düşünmek",
   "Kendine zaman ayırmak"
  ],
  "dont": [
   "Konuşmadan uzaklaşmak",
   "Sırf farklı olmak için karşı çıkmak",
   "İsteğini saklamak"
  ]
 },
 {
  "title": "Her duyguyu hemen açıklamak zorunda değilsin.",
  "body": "Ne hissettiğini anlamak için kendine zaman ver. Sevdiğin bir uğraş ve düzenli bir mola düşüncelerini toparlamana yardımcı olabilir.",
  "do": [
   "Sessiz bir mola",
   "Sevdiğin bir uğraş",
   "Nazikçe sınır koymak"
  ],
  "dont": [
   "Belirsiz sözler vermek",
   "Kendini ihmal etmek",
   "Başkalarının sorunlarını üstlenmek"
  ]
 }
];
export function dailyGuide(sky:Sky,chart:Chart|null){
 if(chart)return personalGuide(sky,chart);
 const moon=sky.positions[1],g=guides[moon.sign];
 const body=sky.period==='daily'?g.body:g.body.replaceAll('Bugün',sky.period==='weekly'?'Bu hafta':'Bu ay').replaceAll('bugün',sky.period==='weekly'?'bu hafta':'bu ay');
 return {...g,body,personal:'',moonSign:signs[moon.sign].name,evidence:[],scores:null,sampleCount:sky.samples.length};
}
