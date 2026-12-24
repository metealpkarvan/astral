import { mod, zodiac, type Chart } from './astrology';
import type { EventKind, SkyEvent } from './sky-events';

const themes = [
  'Kendini ifade etme',
  'Para ve özdeğer',
  'Öğrenme ve iletişim',
  'Ev ve aile',
  'Aşk ve yaratıcılık',
  'Günlük hayat',
  'İkili ilişkiler',
  'Güven ve paylaşım',
  'Eğitim ve yolculuklar',
  'Kariyer ve yön',
  'Arkadaşlıklar',
  'Dinlenme ve iç dünya',
];
const starts = [
  'Kendini başkalarının seni tanıdığı hâlden biraz farklı göstermek isteyebilirsin. İlk değişiklik, bir ortamda söz alma biçimin olabilir.',
  'Emeğinin değerini yeniden belirleme fikri güçlenebilir. Özellikle çok vakit alan ama karşılığı az kalan bir iş dikkatini çekebilir.',
  'Uzun zamandır merak ettiğin bir konu için ilk ders, ilk taslak ya da kısa bir yolculuk gündeme gelebilir.',
  'Evinde sana ait bir köşe yaratmak isteyebilirsin. Küçük bir yer değişikliği bile günlük hayatında fark yaratabilir.',
  'Birine duyduğun ilgi ya da yarım bıraktığın yaratıcı bir uğraş yeniden heyecan verebilir.',
  'Gün içinde sana zaman kazandıracak yeni bir alışkanlık denemek cazip gelebilir. Özellikle sabah saatlerini farklı değerlendirebilirsin.',
  'Yakın olduğun biriyle aranızda yeni bir düzen kurma isteği doğabilir. Birlikte alınacak küçük bir karar bu değişimin başlangıcı olabilir.',
  'Ortak bir sorumluluğu paylaşmanın daha rahat bir yolunu bulabilirsin. Her ayrıntıyı tek başına takip etme ihtiyacın azalabilir.',
  'Başka bir şehirde yaşama veya yeni bir alanda eğitim alma fikri merakını uyandırabilir. Daha önce uzak görünen bir seçenek yeniden gündeme gelebilir.',
  'İşinde kendi kararlarını daha çok verebileceğin bir rol ilgini çekebilir. Bir fikri ilk kez görünür kılmak isteyebilirsin.',
  'Ortak bir merak seni yeni insanlarla bir araya getirebilir. Bir arkadaşının daveti bu yüzden her zamankinden daha çekici gelebilir.',
  'Kimseye yetişmek zorunda olmadığın saatlere özlem duyabilirsin. Bir akşamı plansız bırakmak yeni fikirler için yer açabilir.',
];
const endings = [
  'Bir süredir üstlendiğin rolün sana ne kadar uyduğunu daha net görebilirsin. Kendi tercihinle senden beklenen şey arasındaki fark belirginleşebilir.',
  'Verdiğin emekle karşılığında aldıklarını tartabilirsin. Daha önce önemsiz görünen bir masrafın ardındaki alışkanlığı fark edebilirsin.',
  'Bir süredir beklediğin cevabın senin için neden bu kadar önemli olduğu belirginleşebilir. Yarım kalan bir yazı ya da başvuru yeniden dikkatini çekebilir.',
  'Evdeki sorumluluklardan hangilerinin sana ağır geldiğini fark edebilirsin. Ailene ayırdığın vakitle yalnız kalma ihtiyacın arasındaki denge öne çıkıyor.',
  'Seni gerçekten heyecanlandıran şeyle yalnızca ilgi gördüğün için sürdürdüğün şey arasındaki fark belirginleşebilir.',
  'Günün en çok hangi kısmında yorulduğunu daha kolay fark edebilirsin. Üst üste aldığın küçük görevler düşündüğünden fazla yer kaplıyor olabilir.',
  'Yakın bir ilişkide ne kadar karşılık gördüğün daha görünür olabilir. Özellikle planları hep kimin yaptığı dikkatini çekebilir.',
  'Birine destek olurken kendi sınırını nerede aştığını görebilirsin. Ortak bir masraf ya da üstlendiğin bir sorumluluk bu hissi açıklayabilir.',
  'Bir eğitim, seyahat ya da taşınma fikrinin arkasındaki asıl isteğin netleşebilir. Aklındaki yer kadar, orada nasıl bir hayat kuracağını da düşünebilirsin.',
  'Emek verdiğin bir işin seni istediğin yere götürüp götürmediğini daha net görebilirsin. Başkalarının takdiri kadar kendi tatminin de önem kazanabilir.',
  'Kalabalık içinde en çok kimin yanında kendin gibi davrandığını fark edebilirsin. Uzun süredir sürdürdüğün bir arkadaşlığa bakışın değişebilir.',
  'Gün içinde ertelediğin bir duygu sessiz bir anda kendini hatırlatabilir. Bir süre geri çekilme isteğinin kaynağı daha anlaşılır hâle gelebilir.',
];
const revisions = [
  'Başkalarının ilk izlenimini önemserken kendindeki hangi yönü geri planda bıraktığını fark edebilirsin.',
  'Bir alışkanlığın bütçene ve zamanına gerçek maliyeti daha görünür olabilir.',
  'Eski notlar veya yarım kalmış bir yazışma, gözden kaçan bir ayrıntıyı hatırlatabilir.',
  'Evde zaten alışılmış olan bir iş bölümünün sana uyup uymadığını yeniden tartabilirsin.',
  'Bir flörtte ya da yaratıcı bir projede ilk heyecanın nerede kaybolduğunu merak edebilirsin.',
  'Aynı işi iki kez yapmana yol açan küçük aksaklıkları bulmak kolaylaşabilir.',
  'Yakın bir ilişkide daha önce kendiliğinden kabul ettiğin bir beklentiyi sorgulayabilirsin.',
  'Paylaşılan bir yükte kendi payının nerede bittiği yeniden önem kazanabilir.',
  'Eski bir başvuru veya ertelenen seyahatin hâlâ ilgini çekip çekmediğini tartabilirsin.',
  'Bir zamanlar istediğin bir unvanın bugün sana aynı heyecanı verip vermediğini sorgulayabilirsin.',
  'Düzenli katıldığın bir grupta sana iyi gelen şeyin insanlar mı yoksa ortak amaç mı olduğunu fark edebilirsin.',
  'Bir türlü zihninden çıkmayan bir konuyu geride bırakmak için neye ihtiyaç duyduğunu görebilirsin.',
];
const signNotes = [
  'İlk adımı kimin attığı önem kazanıyor.',
  'Güven veren alışkanlıklar öne çıkıyor.',
  'Aynı konuyu iki farklı açıdan görmek kolaylaşabilir.',
  'Bir yere veya birine ait olma ihtiyacı güçlenebilir.',
  'Yaptıklarının fark edilmesi daha anlamlı gelebilir.',
  'Küçük ayrıntıların günlük hayata etkisi belirginleşebilir.',
  'Kararlarda iki tarafın da payı olması önem kazanabilir.',
  'Yakınlık ve güven arasındaki bağ öne çıkıyor.',
  'Tanıdık çevrenin dışına çıkma isteği artabilir.',
  'Uzun vadede neyi sürdürebileceğini daha net görebilirsin.',
  'Kendi yolunu seçme isteği güçlenebilir.',
  'Duygularını kelimelerden çok hayallerle ifade etmek kolay gelebilir.',
];
const station: Record<string, [string, string]> = {
  Merkür: [
    'Eski kararları hangi bilgiye dayanarak aldığını yeniden düşünme zamanı.',
    'Beklettiğin bir yazışmayı veya kararı toparlamak kolaylaşabilir.',
  ],
  Venüs: [
    'İlişkilerde ve harcamalarında neye değer verdiğini yeniden tartabilirsin.',
    'Sevdiğin şeylere ne kadar zaman ayırmak istediğin netleşebilir.',
  ],
  Mars: [
    'Bir hedefe ulaşmak için harcadığın çabayla aldığın sonucu karşılaştırabilirsin.',
    'Enerjini dağıtan işleri ayırıp tek bir hedefe dönmek kolaylaşabilir.',
  ],
  Jüpiter: [
    'Büyütmek istediğin bir planın sana ne kazandıracağını yeniden tartabilirsin.',
    'Ufukta duran bir fırsat için ilk adım daha belirgin olabilir.',
  ],
  Satürn: [
    'Uzun süredir üstlendiğin bir sorumluluğun koşulları yeniden önem kazanabilir.',
    'Ertelediğin bir taahhüdü yerine getirmek için daha sağlam bir düzen kurabilirsin.',
  ],
};
const general: Partial<Record<EventKind, string>> = {
  full: 'Dolunay, bir süredir gelişen konuların görünür hâle gelmesiyle ilişkilendirilir.',
  new: 'Yeni ay, henüz şekillenmemiş bir isteğe yön verme zamanı olarak yorumlanır.',
  lunar: 'Ay tutulması, duygusal açıdan önemini yitiren bir bağı fark etmekle ilişkilendirilir.',
  solar: 'Güneş tutulması, yeni bir yöne bakma ve öncelikleri değiştirme teması taşır.',
  first: 'İlk dördünde bir fikri denemek ve ilk engeli aşmak öne çıkar.',
  last: 'Son dördün, bitmemiş işlerden hangilerini geride bırakacağını seçme zamanıdır.',
  season: 'Mevsim değişirken günlük ritmini yeniden kurma isteğin artabilir.',
  ingress: 'Güneş’in burç değiştirmesiyle önümüzdeki haftaların odağı da değişiyor.',
};
const needs: Record<string, string[]> = {
  Güneş: [
    'Kendi kararını sahiplenmek kolaylaşabilir.',
    'Kendi isteğinle başkalarının senden beklediği şey çatışabilir.',
    'Kendi önceliklerin her zamankinden belirgin olabilir.',
  ],
  Ay: [
    'İçinden geçeni saklamadan ifade etmek kolaylaşabilir.',
    'Rahat hissetme ihtiyacınla değişim isteğin aynı anda güçlenebilir.',
    'Alıştığın düzeni koruma isteğin artabilir.',
  ],
  Merkür: [
    'Zihnindeki parçaları bir araya getirmek kolaylaşabilir.',
    'Birden fazla olasılığı aynı anda düşünmek kararını geciktirebilir.',
    'Aklındaki bir fikri söze dökme isteğin artabilir.',
  ],
  Venüs: [
    'Sana iyi gelen yakınlığı fark etmek kolaylaşabilir.',
    'Birine uyum sağlarken kendi zevklerinden ne kadar ödün verdiğin dikkatini çekebilir.',
    'Sevilme ve değer görme ihtiyacın belirginleşebilir.',
  ],
  Mars: [
    'Beklettiğin bir adım için gereken cesareti bulabilirsin.',
    'Çabuk sonuç alma isteğin sabrını zorlayabilir.',
    'Kendini ortaya koyma isteğin güçlenebilir.',
  ],
  Jüpiter: [
    'Denemediğin bir seçenek sana daha erişilebilir görünebilir.',
    'Aynı anda çok fazla şeye söz verme eğilimin artabilir.',
    'Daha büyük bir hedefe yönelmek isteyebilirsin.',
  ],
  Satürn: [
    'İşleri bir sıraya koymak seni rahatlatabilir.',
    'Kendine koyduğun yüksek ölçüler yorucu gelebilir.',
    'Sorumluluklarının sınırlarını daha çok önemseyebilirsin.',
  ],
  Yükselen: [
    'Yeni bir ortama ayak uydurmak kolaylaşabilir.',
    'Dışarıya yansıttığın hâlinle hissettiklerin farklılaşabilir.',
    'İnsanların seni nasıl gördüğü önem kazanabilir.',
  ],
};
export function eventReading(e: SkyEvent, chart: Chart | null) {
  const generalText =
    (general[e.kind] ?? station[e.body][e.kind === 'retro' ? 0 : 1]) + ' ' + signNotes[e.sign];
  if (!chart) return { generalText, personal: '', house: null, focus: '', aspect: null };
  const asc = chart.unknownTime ? null : chart.ascendant;
  const house = asc === null ? null : ((e.sign - zodiac(asc).sign + 12) % 12) + 1;
  const sun = chart.positions[0].sign;
  const index = house === null ? (e.sign - sun + 12) % 12 : house - 1;
  const points = chart.positions
    .slice(0, 7)
    .filter((p) => !(chart.unknownTime && p.name === 'Ay'))
    .map(({ name, longitude }) => ({ name, longitude }));
  if (asc !== null) points.push({ name: 'Yükselen', longitude: asc });
  const contacts = points
    .flatMap((p) => {
      const distance = Math.abs(mod(p.longitude - e.longitude + 180) - 180);
      return [0, 60, 90, 120, 180].map((angle, i) => ({
        name: p.name,
        angle,
        orb: Math.abs(distance - angle),
        relation: ['kavuşum', 'altmışlık', 'kare', 'üçgen', 'karşıt'][i],
      }));
    })
    .filter((a) => a.orb <= 3)
    .sort((a, b) => a.orb - b.orb);
  const aspect = contacts[0] ?? null;
  const readings = ['full', 'lunar'].includes(e.kind)
    ? endings
    : ['retro', 'last'].includes(e.kind)
      ? revisions
      : starts;
  const supplement = aspect
    ? needs[aspect.name][aspect.angle === 0 ? 2 : aspect.angle === 60 || aspect.angle === 120 ? 0 : 1]
    : '';
  const stationNote = station[e.body]?.[e.kind === 'retro' ? 0 : 1];
  const lead =
    stationNote ??
    (['season', 'solar', 'lunar', 'first', 'last', 'ingress'].includes(e.kind) ? general[e.kind] : '');
  const personal = [lead, readings[index], supplement || (!lead ? signNotes[e.sign] : '')]
    .filter(Boolean)
    .join(' ');
  return { generalText, personal, house, focus: themes[index], aspect };
}
