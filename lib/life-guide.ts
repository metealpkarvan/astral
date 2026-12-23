import * as A from 'astronomy-engine';
import { DateTime } from 'luxon';
import { mod, signs, zodiac, type Chart } from './astrology';
import { coreReading } from './natal-details';
import { dateLabel, range, themes, topics, zone, type Reading } from './life-timeline';

export const houseLabels = [
  'Kimlik',
  'Gelir',
  'Öğrenme',
  'Ev',
  'Yaratıcılık',
  'Günlük düzen',
  'Ortaklık',
  'Paylaşım',
  'Yolculuk',
  'Meslek',
  'Sosyal çevre',
  'İç dünya',
];
const styles = [
  'Hızlı karar verebildiğin ve ilk adımı atabildiğin yerlerde daha rahatsın.',
  'Bir şeyin zamanla geliştiğini görmek, ona bağlanmanı kolaylaştırıyor.',
  'Fikir alışverişi ve farklı seçenekler ilgini canlı tutuyor.',
  'Kendini evinde hissettiğinde nasıl ilerleyeceğini daha kolay görüyorsun.',
  'Kendi imzanı taşıyan bir şey ortaya koyduğunda daha istekli oluyorsun.',
  'Neyin işe yaradığını küçük denemelerle anlamak sana iyi geliyor.',
  'Karşılıklı özen ve adil bir paylaşım senin için belirleyici.',
  'Yüzeyde kalmak seni tatmin etmiyor. Güven duyduğunda uzun süre emek verebiliyorsun.',
  'Yeni deneyimler ve hareket özgürlüğü seni besliyor.',
  'Sınırları ve hedefi belli bir planla daha rahat ilerliyorsun.',
  'Kendi yöntemini bulmak için biraz özgürlük istiyorsun.',
  'Hayal gücünü kullanabildiğin, duygularına yer açan ortamlar sana iyi geliyor.',
];
// Each row is a life area. Columns follow the fire, earth, air and water signs.
const areaVoices = [
  [
    'Kalabalıkta ilk adımı atan tarafın öne çıkıyor.',
    'İnsanlar seni en çok verdiğin sözü tuttuğunda tanıyor.',
    'Bir fikri anlattıkça kendi duruşun belirginleşiyor.',
    'Bir ortama girdiğinde önce insanların ruh hâlini sezme eğilimindesin.',
  ],
  [
    'Yeni bir hedef, para biriktirme isteğini artırabilir.',
    'Maddi rahatlık senin için düzenli ve öngörülebilir bir gelirle başlıyor.',
    'Gelirini farklı becerilerinle çeşitlendirmek sana çekici gelebilir.',
    'Kenarda birikimin olması planlarını daha rahat kurmana yardım edebilir.',
  ],
  [
    'Bir konuda ilk denemeyi yapmak merakını besliyor.',
    'Öğrendiğini hemen uygulayabildiğinde ayrıntılar aklında kalıyor.',
    'Öğrendiğin bir şeyi başkasına anlatırken bağlantıları daha iyi kuruyorsun.',
    'Hikâyesini bildiğin ayrıntılar hafızanda daha uzun kalabiliyor.',
  ],
  [
    'Yaşadığın yerde kendi kararlarını verebilmek sana iyi geliyor.',
    'Tanıdık eşyalar ve yerleşmiş alışkanlıklar sana ev hissi veriyor.',
    'Evde hem sohbete hem de kendi uğraşlarına yer olduğunda daha rahat ediyorsun.',
    'Bir mekâna bağlanmanda orada biriken anıların payı büyük.',
  ],
  [
    'Hoşlandığını belli etmek ve ilk adımı atmak sana doğal gelebilir.',
    'İlginin küçük ve tutarlı davranışlarla gösterilmesi seni etkiliyor.',
    'Birine duyduğun merak çoğu zaman iyi bir sohbetle başlıyor.',
    'Güven oluştuğunda birine açılman kolaylaşıyor. Yarım kalan yakınlıklar aklında uzun süre yer tutabiliyor.',
  ],
  [
    'Kısa ve yoğun çalışma aralıklarında hızını daha kolay buluyorsun.',
    'Güne aynı sırayla başlamak zihnini asıl işe ayırmanı kolaylaştırıyor.',
    'Farklı türden işler arasında geçiş yapmak dikkatini tazeleyebilir.',
    'Ortamın havası çalışma temponu düşündüğünden çok etkileyebilir.',
  ],
  [
    'Uzun süreli bir bağda birlikte yeni hedefler kurmak seni canlı tutuyor.',
    'Ortak hayatın gündelik ayrıntılarında güven arıyorsun.',
    'Birlikte düşünmek ve birbirine alan bırakmak bağlılığını güçlendirebilir.',
    'Yuva hissi, uzun vadeli bir ilişkiyi nasıl hayal ettiğini etkiliyor.',
  ],
  [
    'Ortak bir işte belirsizlik uzadığında sorumluluğu üstlenmeye yatkınsın.',
    'Kimin neyi üstleneceğini baştan bilmek seni rahatlatıyor.',
    'Paylaşımın koşullarını gerektiğinde yeniden ele alabilmek senin için önemli.',
    'Ortak bir yükü üstlenirken aradaki güvene özellikle dikkat ediyorsun.',
  ],
  [
    'Bilmediğin bir yerde yolunu kendin bulmak sana heyecan verebilir.',
    'Yeni bir şehirde gündelik hayatın nasıl akacağını bilmek seni rahatlatıyor.',
    'Yolculuklarda farklı diller ve yeni tanışmalar özellikle ilgini çekebilir.',
    'Bir yere yeniden gitmek istemende orada kurduğun bağlar etkili olabilir.',
  ],
  [
    'Bir projeyi başlatabildiğin ve yön verebildiğin rollerde öne çıkıyorsun.',
    'İşinin somut sonucunu görmek, uzun vadeli hedeflerine bağlı kalmanı kolaylaştırıyor.',
    'Farklı ekipler arasında bağlantı kurduğun, fikirleri bir projeye dönüştürdüğün işlerde öne çıkabilirsin.',
    'Yaptığın işin kimin hayatına dokunduğunu görmek seni motive ediyor.',
  ],
  [
    'Arkadaş grubunda yeni bir planı ilk ortaya atan kişi olabilirsin.',
    'Dostluğun senin için en güçlü işareti zor zamanda yanında olan biri.',
    'Farklı çevrelerden insanları bir araya getirmekten keyif alabilirsin.',
    'Kalabalık bir grupta bile birkaç kişiyle kurduğun yakın bağ sana yetebiliyor.',
  ],
  [
    'Kendi başına hareket etmek zihnini toparlamana yardımcı olabilir.',
    'Sessiz ve tanıdık bir yerde kendi düzenine dönmek seni dinlendiriyor.',
    'Yalnız kaldığında düşüncelerini yazıya dökmek zihnini ferahlatabilir.',
    'Duygularını ayırt edebilmek için bazen sessizliğe ihtiyaç duyuyorsun.',
  ],
  [
    'Çocuklarla birlikte yeni bir oyun keşfetmek sana keyif verebilir.',
    'Küçüklerin hayatında düzenli ve güvenilir bir yer edinmek sana anlamlı gelebilir.',
    'Çocukların sorularına birlikte cevap aramak sana keyif verebilir.',
    'Bir çocuğun ne hissettiğini sezmek aranızda yakınlık kurmanı kolaylaştırabilir.',
  ],
];
const prompts = [
  'Kendimi nasıl daha iyi ifade ederim?',
  'Para konusunda neye dikkat ediyorum?',
  'Nasıl daha iyi öğrenirim?',
  'Nerede kendimi evimde hissederim?',
  'Sevgimi nasıl gösteririm?',
  'Nasıl bir çalışma düzeni bana uyar?',
  'Uzun süreli bir ilişkide ne arıyorum?',
  'Ortak kararlarda beni ne rahatlatır?',
  'Yurt dışında yaşamak bana uyar mı?',
  'Ne zaman iş değiştirmeyi düşünebilirim?',
  'Arkadaş grubunda nasıl bir rolüm var?',
  'Neden bazen yalnız kalmak istiyorum?',
  'Çocuklarla ilgili hangi temalar öne çıkıyor?',
];
const keywords = [
  /kendi|kişili|karakter|ben kim|kimim|identity/,
  /para|gelir|bütçe|zengin|money|finans/,
  /öğren|eğitim|okul|sınav|ders|stud/,
  /evim|taşın|aile|yuva|konut|home/,
  /aşk|sevgi|ilişki|flört|romanti|love|eski sevgili|partner/,
  /çalışma|rutin|mesai|verim/,
  /evli|evlen|nikah|marriage/,
  /ortak|paylaş|borç/,
  /seyahat|yolculuk|yurt dış|yurtdış|taşınmak|abroad/,
  /meslek|kariyer|terfi|\biş\b|işim|işten|work|career|job|girişim/,
  /arkadaş|dost|çevre|sosyal|friend/,
  /yalnız|dinlen|uyku|düşün|kaygı|iç dünya/,
  /çocuk|ebeveyn|bebek/,
];
export function areaGuide(r: Reading, topic: number) {
  const planet = r.chart.positions[[0, 3, 2, 1, 3, 2, 3, 4, 5, 6, 5, 1, 5][topic]];
  const anchor = planet.name === 'Ay' && r.chart.unknownTime ? r.chart.positions[0] : planet;
  const entries = r.windows.filter((w) => w.topic === topic);
  const past = entries.filter((w) => w.end <= r.now).at(-1);
  const current = entries.find((w) => w.start <= r.now && w.end > r.now);
  const next = entries.find((w) => w.start > r.now);
  const intro = areaVoices[topic][anchor.sign % 4];
  return {
    past,
    current,
    next,
    intro,
    planet: anchor.name + ' · ' + signs[anchor.sign].name,
    question: prompts[topic],
  };
}
export function questions(r: Reading, visible: number[]) {
  const sun = coreReading('sun', r.chart.positions[0].longitude, r.chart);
  const venus = r.chart.positions[3],
    mercury = r.chart.positions[2],
    mars = r.chart.positions[4];
  const turn =
    r.windows.find((w) => w.kind === 'dönüş' && w.end > r.now) ?? r.windows.find((w) => w.kind === 'dönüş');
  const current = r.current;
  return [
    [
      'Şu sıralar hangi konu öne çıkıyor?',
      current
        ? themes[current.minor][1] + ' Bu alt dönem ' + dateLabel(current.end) + ' civarında tamamlanıyor.'
        : r.windows.find((w) => w.start <= r.now && w.end > r.now)?.text || sun.text,
    ],
    [
      'Satürn dönüşüm ne zaman?',
      turn
        ? range(turn) + ' · ' + turn.text
        : 'İncelenen yıllarda 3° sınırına giren bir Satürn dönüşü yok. İlk dönüş genellikle 29–30 yaş civarında olur.',
    ],
    [
      'İlk izlenimim nasıl?',
      r.chart.ascendant === null
        ? 'Yükselen burcunu belirlemek için doğum saatini ekleyebilirsin.'
        : coreReading('asc', r.chart.ascendant, r.chart).text,
    ],
    ['En güçlü yanım ne?', sun.text],
    [
      'Karar verirken neye takılıyorum?',
      styles[mercury.sign] +
        ' ' +
        [
          'Aceleyle bir ayrıntıyı atlayabilirsin.',
          'Alıştığın yöntemi değiştirmek zor gelebilir.',
          'Her seçeneğe bir şans daha vermek kararı geciktirebilir.',
          'Başkalarının tepkilerini kendi isteğinin önüne koyabilirsin.',
        ][mercury.sign % 4],
    ],
    [
      'Bir adım atmamı ne kolaylaştırır?',
      styles[mars.sign] + ' Mars’ın ' + signs[mars.sign].name + ' burcunda olması bu eğilimi vurguluyor.',
    ],
    [
      'Biriyle nasıl yakınlaşırım?',
      styles[venus.sign] +
        ' ' +
        [
          'Birlikte yeni bir şey denemek yakınlığı hızlandırabilir.',
          'Tutarlı davranışlar gözünde büyük jestlerden daha değerli olabilir.',
          'Bir sohbetin kendiliğinden uzaması senin için güçlü bir işaret.',
          'Paylaştığın bir duygunun hatırlanması sana iyi gelebilir.',
        ][venus.sign % 4],
    ],
    [
      'Eski bir ilişkiye döner miyim?',
      'Birinin geri dönüp dönmeyeceğini harita gösteremez. ' + areaGuide(r, 4).intro,
    ],
    ...visible.map((i) => {
      const a = areaGuide(r, i);
      return [
        a.question,
        a.intro +
          ' ' +
          (a.current || a.next
            ? range((a.current ?? a.next)!) + ' · ' + (a.current ?? a.next)!.text
            : topics[i][2] + ' sana uygun bir başlangıç olabilir.'),
      ];
    }),
  ];
}
export function answerReading(r: Reading, question: string, visible: number[]) {
  const q = question.toLocaleLowerCase('tr').replaceAll('ı', 'i');
  const topic =
    visible.find((i) => q.endsWith(topics[i][0].toLocaleLowerCase('tr').replaceAll('ı', 'i'))) ??
    visible.find((i) => keywords[i].test(question.toLocaleLowerCase('tr')) || keywords[i].test(q));
  const year = Number(q.match(/\b(?:19|20|21)\d{2}\b/)?.[0]);
  if (year) {
    const start = DateTime.fromObject({ year }, { zone }).toMillis();
    const end = DateTime.fromObject({ year: year + 1 }, { zone }).toMillis();
    if (end <= r.birth || start >= r.until) return 'Bu yıl doğumdan başlayan çizelgenin dışında kalıyor.';
    const spans = r.windows.filter(
      (w) =>
        w.start < end &&
        w.end > start &&
        visible.includes(w.topic) &&
        (topic === undefined || topic === w.topic),
    );
    const lines = spans.slice(0, 3).map((w) => range(w) + ' · ' + topics[w.topic][0] + ' — ' + w.text);
    return lines.length ? lines.join('\n\n') : 'Bu yıl için seçilen alanda belirgin bir dönem görünmüyor.';
  }
  const answers = questions(r, visible);
  const exact = answers.find((a) => a[0].toLocaleLowerCase('tr') === question.toLocaleLowerCase('tr'));
  if (exact) return exact[1];
  if (/satürn|30 yaş/.test(q)) return answers[1][1];
  if (/yükselen|izlenim/.test(q)) return answers[2][1];
  if (/karar|fazla düşün/.test(q)) return answers[4][1];
  if (/eski sevgili|geri dön/.test(q)) return answers[7][1];
  if (topic !== undefined) return answers[8 + visible.indexOf(topic)][1];
  if (/bugün|şimdi|dönem|şu an/.test(q)) return answers[0][1];
  return 'Bunu haritandaki bir konuyla eşleştiremedim. Bir yıl veya konu yazabilirsin. Örneğin “2030’da kariyerim nasıl görünüyor?”';
}

export function letter(chart: Chart, now: number, frequency: 'week' | 'month') {
  const start = DateTime.fromMillis(now, { zone })
    .startOf(frequency)
    .plus({ [frequency]: 1 })
    .setLocale('tr');
  const end = start.plus({ [frequency]: 1 });
  const base = chart.ascendant ?? chart.positions[0].longitude;
  const easy: string[] = [],
    slow: string[] = [],
    events: { time: number; label: string }[] = [];
  let previous = -1;
  for (let date = start; date < end; date = date.plus({ days: 1 })) {
    const instant = date.plus({ hours: 12 }).toJSDate();
    const sun = A.SunPosition(instant).elon;
    const moon = A.EclipticGeoMoon(instant).lon;
    const house = (zodiac(sun).sign - zodiac(base).sign + 12) % 12;
    if (house !== previous)
      events.push({
        time: date.toMillis(),
        label: date.toFormat('d MMMM') + ' · ' + topics[house][0] + ' — ' + topics[house][1],
      });
    previous = house;
    const separation = Math.abs(mod(moon - chart.positions[0].longitude + 180) - 180);
    if ([60, 120].some((a) => Math.abs(a - separation) < 7)) easy.push(date.toFormat('d MMM'));
    if ([90, 180].some((a) => Math.abs(a - separation) < 7)) slow.push(date.toFormat('d MMM'));
  }
  let quarter = A.SearchMoonQuarter(start.toJSDate());
  while (quarter.time.date.getTime() < end.toMillis()) {
    events.push({
      time: quarter.time.date.getTime(),
      label:
        DateTime.fromJSDate(quarter.time.date, { zone }).setLocale('tr').toFormat('d MMMM') +
        ' · ' +
        ['Yeni ay', 'İlk dördün', 'Dolunay', 'Son dördün'][quarter.quarter] +
        ' — ' +
        [
          'Bir niyet belirle.',
          'İlk adımını gözden geçir.',
          'Ne kadar yol aldığını fark et.',
          'İşini kolaylaştıracak bir ayrıntıyı sadeleştir.',
        ][quarter.quarter],
    });
    quarter = A.NextMoonQuarter(quarter);
  }
  return [
    start.toFormat('d MMMM') + ' – ' + end.minus({ days: 1 }).toFormat('d MMMM yyyy'),
    ...events.sort((a, b) => a.time - b.time).map((e) => e.label),
    ...(easy.length ? ['Akıcı günler · ' + easy.join(', ')] : []),
    ...(slow.length ? ['Daha sakin bir tempo · ' + slow.join(', ')] : []),
  ];
}
