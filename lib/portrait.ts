import { degreeLabel,signs,zodiac } from './astrology.ts';
import { coreReading,houseTopics } from './natal-details.ts';
import type { SharedChart } from './social.ts';
const challenges=[
 'Başladığım işi sürdürmek için ne yapabilirim?',
 'Hangi alışkanlığım bana hâlâ iyi geliyor?',
 'Birçok seçenek arasında önceliğim ne?',
 'İlişkilerimde hangi sınırı açıkça söylemeliyim?',
 'Değerimi başkalarının beğenisine göre mi ölçüyorum?',
 'Kusursuz olmaya çalışmak beni yavaşlatıyor mu?',
 'Ortak karar verirken kendi isteğimi söylüyor muyum?',
 'Güvenmek için her şeyi kontrol etmeye mi çalışıyorum?',
 'Öğrenmek istediğim bir konuda ilk adımım ne olabilir?',
 'Çalışırken dinlenmeye yeterince zaman ayırıyor muyum?',
 'Yalnız kalmak istediğimi yakınlarıma nasıl anlatabilirim?',
 'Hissettiğim şey benim duygum mu, çevremdekilerin etkisi mi?'
];
const voices:Record<string,string[]>={
 Merkür:['doğrudan, hızlı ve girişken bir iletişim','somut örnekler, düşünerek konuşma ve öğrendiklerini düşünme','merak, kelimelerle oyun ve farklı fikirleri bağlama','duygusal bağlam, anılar ve dikkatli dinleme','yaratıcı anlatım, sıcaklık ve fikrini sahiplenme','ayrıntı, çözümleme ve işe yarayan açıklamalar','farklı görüşleri tartma, diyalog ve ortak dil','derin sorular, araştırma ve söylenmeyeni fark etme','büyük resmi arama, anlam ve açık sözlülük','planlı düşünme, netlik ve uygulanabilir kararlar','özgün fikirler, bağımsız düşünme ve sistemleri sorgulama','hayal gücü, benzetmeler ve sezgiler'],
 Venüs:['ilişkilerde canlılık, dürüst yaklaşım ve kişisel alan','istikrar, birlikte rahat hissetme ve birlikte güven kurma','zihinsel merak, sohbet ve birlikte yeni şeyler öğrenme','karşılıklı ilgi, aile ve tanıdık ilişkiler','sıcaklık, yaratıcı paylaşım ve takdir edilme','günlük işlere dikkat etme, pratik destek ve ayrıntıları hatırlama','karşılıklılık, adalet ve birlikte uyum kurma','dürüst yakınlık, kişisel sınırlar ve derin güven','ortak keşif, açıklık ve özgür hareket alanı','uzun vadeli güven, tutarlılık ve emeğe değer verme','arkadaşlık, özgünlük ve farklı görüşleri kabul etme','empati, hayal gücü ve şefkatli bağlar'],
 Mars:['ilk adımı atmak, hızlı eylem ve rekabet','kararlı ilerlemek, somut sonuç ve dayanıklılık','farklı yollar denemek, tartışmak ve zihinsel hareket','korumak, duygusal motivasyon ve yakınlarına emek','yaratıcı cesaret, kendini gösterme ve kendini ortaya koymak','bir işi iyileştirmek, ayrıntılara emek ve yöntem','müzakere, birlikte harekete geçmek ve denge aramak','odaklanmak, güçlü bir istek ve zor konulara dayanmak','keşfetmek, bir fikrin peşinden gitmek ve hareket alanı','planlı çaba, sorumluluk ve zamana yayılan hedef','yeni yöntemler, bağımsız hareket ve toplumsal fikirler','hayal gücüyle üretmek, esneklik ve başkalarına duyarlılık'],
 Jüpiter:['yeni başlangıçlar ve kendi deneyiminden öğrenme','kaynaklarını geliştirme ve somut bilgi biriktirme','merak, farklı bakışlar ve iletişimle öğrenme','aidiyet, bakım ve güvenli bağlar içinde gelişme','yaratıcılık, ifade ve kendine inanma','ustalaşma, faydalı bilgi ve günlük işlere dikkat etme','iş birliği, adalet ve ilişki içinde öğrenme','derin araştırma, güven ve dönüşümü anlama','uzak ufuklar, yüksek öğrenim ve anlam arayışı','yapı kurma, sorumluluk ve uzun vadeli gelişim','yenilik, topluluk ve farklı ihtimallere açıklık','empati, hayal gücü ve sezgisel anlamlandırma'],
 Satürn:['cesaret ve kişisel inisiyatif konusunda sabırlı öğrenme','güven, sahip oldukların ve istikrar konusunda yapı kurma','bilgiyi düzenleme ve kendi sesine güvenmeyi öğrenme','duygusal güven ve aidiyet konusunda sınırlar kurma','yaratıcı ifade ve kendini gösterme konusunda kendine zaman ayırma','düzen, özen ve yeterlilik beklentisini dengeleme','karşılıklı sorumluluk ve adil ilişkiler kurma','kişisel sınırlar, paylaşım ve güven konusunda dayanıklılık','inançlarını sınama ve bilgiyi deneyimle derinleştirme','hedefler, sorumluluk ve sürdürebileceğin bir düzen','bağımsızlıkla topluluk içindeki sorumluluğu dengeleme','duyarlılığı koruyan sınırlar ve hayallerini uygulanabilir bir plana çevirme'],
 Uranüs:['başlangıçlarda bağımsızlık ve farklı yöntemler','güven ve kaynaklarla ilgili alışılmış yolları sorgulama','iletişimde yenilik ve farklı fikirler','aidiyet ve ev düzeninde özgün yollar','yaratıcı ifadede özgürlük ve deney','gündelik düzen ve yöntemleri yenileme','ilişkilerde bağımsızlık ve yeni dengeler','kişisel sınırlar ve paylaşılan kaynaklarda değişim','inançlar ve keşifte alışılmadık bakışlar','yapılar ve sorumluluklara farklı yaklaşımlar','topluluk, teknoloji ve yenilikçi fikirler','hayal gücü ve sezgide özgün bağlantılar'],
 Neptün:['cesaret ve başlangıçlarla ilgili idealler','güven, güzellik ve kaynaklarla ilgili hayaller','kelimeler, imgeler ve iletişimde çağrışımlar','aidiyet ve yakınlıkla ilgili güçlü idealler','yaratıcı ifade ve kendini göstermele ilgili hayal gücü','faydalı olmak ve özenle ilgili idealler','uyum ve ilişkilerde ideal arayışı','derin bağlar ve kişisel sınırlarle ilgili hayaller','anlam ve keşif konusunda geniş idealler','başarı ve sorumlulukla ilgili beklentiler','topluluk ve gelecek hakkında hayal gücü','empati, sezgi ve yaratıcı duyarlılık'],
 Plüton:['kişisel irade ve başlangıçlarda derinleşme','değerler ve kaynaklar konusunda dönüşüm','bilgi ve iletişimin etkisini sorgulama','aidiyet ve köklerle ilgili derin süreçler','yaratıcılık ve kişisel ifadenin gücü','gündelik düzen ve emek konusunda köklü değişim','ilişkilerde karşılıklılık ve güç dengeleri','güven, kişisel sınırlar ve dönüşüm','inançlar ve anlam arayışında derinleşme','yapılar, hedefler ve sorumlulukta dönüşüm','topluluk ve geleceğin yapısını sorgulama','duyarlılık ve henüz anlamadığın durumları araştırma']
};
const intros:Record<string,string>={
 "Merkür": "Astrolojide Merkür, düşünme, öğrenme ve konuşma biçimini anlatır.",
 "Venüs": "Astrolojide Venüs, ilişkilerinde neye önem verdiğini ve nelerden keyif aldığını anlatır.",
 "Mars": "Astrolojide Mars, nasıl harekete geçtiğini, mücadele ettiğini ve sınır koyduğunu anlatır.",
 "Jüpiter": "Astrolojide Jüpiter, öğrenme isteğini ve yeni deneyimlere yaklaşımını anlatır.",
 "Satürn": "Astrolojide Satürn, sorumlulukları, sınırları ve sabır gerektiren işleri anlatır.",
 "Uranüs": "Astrolojide Uranüs, değişim ve bağımsızlık isteğini anlatır. Aynı dönemde doğan birçok kişinin Uranüs burcu aynıdır; ev konumu kişisel yorumu farklılaştırır.",
 "Neptün": "Astrolojide Neptün, hayal gücü, beklentiler ve belirsizlikle ilgilidir. Aynı dönemde doğan birçok kişinin Neptün burcu aynıdır; ev konumu kişisel yorumu farklılaştırır.",
 "Plüton": "Astrolojide Plüton, büyük değişiklikler ve güç ilişkileriyle ilgilidir. Aynı dönemde doğan birçok kişinin Plüton burcu aynıdır; ev konumu kişisel yorumu farklılaştırır."
};
export function portraitReadings(chart:SharedChart){
 const readings=chart.positions.map(p=>{
  const core=p.name==='Güneş'?coreReading('sun',p.longitude,chart):p.name==='Ay'?coreReading('moon',p.longitude,chart):null;
  const text=core?core.text:`${intros[p.name]} ${signs[p.sign].name} burcundaki bu yerleşimde öne çıkan konular: ${voices[p.name]?.[p.sign]||signs[p.sign].traits.toLowerCase()}.`;
  return {id:p.name,title:`${p.name} ${signs[p.sign].name} burcunda${chart.unknownTime&&p.name==='Ay'?' (yaklaşık)':''}`,glyph:p.glyph,degree:degreeLabel(p.longitude),text,house:p.house,houseText:p.house?`${p.house}. evdeki bu yerleşim şu konularla ilişkilendirilir: ${houseTopics[p.house-1]}.`:null,question:challenges[p.sign],retrograde:p.retrograde,aspects:chart.aspects.filter(a=>a.a===p.name||a.b===p.name).slice(0,2)};
 });
 if(chart.ascendant!==null){const a=coreReading('asc',chart.ascendant,chart);readings.splice(2,0,{id:'ASC',title:`Yükselen ${a.sign.name}`,glyph:'↑',degree:a.degree,text:`Yükselen burç, yeni ortamlara yaklaşımını ve ilk izlenimini anlatır. ${a.text} Yönetici gezegen${a.rulers.length>1?'ler':''}: ${a.rulers.map(p=>`${p.name} ${signs[p.sign].name} burcunda${p.house?`, ${p.house}. evde`:''}`).join(' / ')}.`,house:null,houseText:null,question:challenges[zodiac(chart.ascendant).sign],retrograde:false,aspects:[]});}
 return readings;
}
export function signGroups(chart:SharedChart){const start=chart.ascendant===null?0:zodiac(chart.ascendant).sign;return Array.from({length:12},(_,i)=>(start+i)%12).map(sign=>({sign,placements:[...(chart.ascendant!==null&&zodiac(chart.ascendant).sign===sign?[{name:'Yükselen',glyph:'↑',longitude:chart.ascendant,house:1,retrograde:false}]:[]),...chart.positions.filter(p=>p.sign===sign)]})).filter(g=>g.placements.length);}
