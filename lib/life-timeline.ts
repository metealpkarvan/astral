import * as A from 'astronomy-engine';
import { DateTime } from 'luxon';
import { anglesAt, calculateChart, mod, zodiac, type Chart, type Profile } from './astrology';

const DAY = 86400000;
const YEAR = 365.25 * DAY;
export const zone = 'Europe/Istanbul';
export const lords = ['Ketu', 'Venüs', 'Güneş', 'Ay', 'Mars', 'Rahu', 'Jüpiter', 'Satürn', 'Merkür'];
const lengths = [7, 20, 6, 10, 7, 18, 16, 19, 17];
export const stars =
  'Ashwini Bharani Krittika Rohini Mrigashira Ardra Punarvasu Pushya Ashlesha Magha Purva-Phalguni Uttara-Phalguni Hasta Chitra Swati Vishakha Anuradha Jyeshtha Mula Purva-Ashadha Uttara-Ashadha Shravana Dhanishta Shatabhisha Purva-Bhadrapada Uttara-Bhadrapada Revati'.split(
    ' ',
  );

// Mean Lahiri offset near J2000 and general precession in longitude.
export function ayanamsha(time: number) {
  const centuries = (time - Date.UTC(2000, 0, 1, 12)) / (36525 * DAY);
  return 23.85709 + (5028.796195 * centuries + 1.1054348 * centuries ** 2) / 3600;
}
export function vedicChart(chart: Chart) {
  const time = Date.parse(chart.utc);
  const offset = ayanamsha(time);
  const t = (time - Date.UTC(2000, 0, 1, 12)) / (36525 * DAY);
  const node = mod(125.0445479 - 1934.1362891 * t + 0.0020754 * t * t);
  const asc = chart.ascendant === null ? null : mod(chart.ascendant - offset);
  const points = [
    ...chart.positions.slice(0, 7),
    { name: 'Rahu', glyph: '☊', longitude: node, retrograde: true },
    { name: 'Ketu', glyph: '☋', longitude: node + 180, retrograde: true },
  ].map((p) => {
    const longitude = mod(p.longitude - offset);
    const sign = zodiac(longitude).sign;
    return {
      ...p,
      longitude,
      degree: longitude % 30,
      sign,
      house: asc === null ? null : ((sign - zodiac(asc).sign + 12) % 12) + 1,
    };
  });
  return { asc, points, offset, star: Math.floor((points[1].longitude * 27) / 360) };
}

export const topics = [
  [
    'Kendin',
    'Kendi kararlarını daha rahat savunabildiğin bir alan açılıyor. Başkalarından beklediğin onayı sorgulayabilirsin.',
    'Bir fikri kendi adınla ortaya koymak',
  ],
  [
    'Para',
    'Emeğine biçtiğin değer gündemde. Gelirindeki değişimler kadar neye para ayırdığın da önem kazanabilir.',
    'Bütçende önceliklerini belirlemek',
  ],
  [
    'Eğitim',
    'Uzun zamandır merak ettiğin bir konuda deneme yapma isteğin artabilir. Öğrendiklerini birine anlatmak bilgini pekiştirebilir.',
    'Uygulamalı bir kursa başlamak',
  ],
  [
    'Ev',
    'Yaşadığın yeri kendi ihtiyaçlarına göre düzenlemek isteyebilirsin. Aileyle kurduğun düzeni de gözden geçirebilirsin.',
    'Günlük hayatını kolaylaştıran bir değişiklik yapmak',
  ],
  [
    'Aşk',
    'Birlikte gülmek ve aynı şeylerden keyif almak daha çok anlam taşıyabilir. Bir yakınlığın nasıl geliştiğini fark edebilirsin.',
    'Keyif aldığın ortamlarda yeni insanlarla tanışmak',
  ],
  [
    'İş düzeni',
    'Günlük işlerinin sırası değişebilir. Uzun süredir zaman alan bir işi kolaylaştırmanın yolunu bulabilirsin.',
    'İş yükünü yeniden düzenlemek',
  ],
  [
    'Evlilik',
    'Birlikte nasıl bir hayat istediğin daha belirgin hâle gelebilir. Ortak bir kararın günlük düzenine etkisi önem kazanabilir.',
    'Ortak planlarda sorumlulukları netleştirmek',
  ],
  [
    'Ortak kaynaklar',
    'Başkalarıyla paylaştığın zaman ve imkânlar gündeme gelebilir. Ortak bir yükün sana düşen payını yeniden değerlendirebilirsin.',
    'Ortak harcamaları gözden geçirmek',
  ],
  [
    'Uzaklar',
    'Başka bir şehirle, yabancı bir dille veya farklı bir kültürle bağın güçlenebilir. Uzakta yaşayan biri sana yeni bir yol gösterebilir.',
    'Bir yolculuğun veya yurt dışı eğitiminin koşullarını araştırmak',
  ],
  [
    'Kariyer',
    'İşinde daha görünür olabileceğin bir dönem. Bir projede üstlendiğin rol, bundan sonra hangi alanda ilerlemek istediğini netleştirebilir.',
    'Tamamladığın bir çalışmayı görünür kılmak',
  ],
  [
    'Arkadaşlar',
    'Aynı amaç etrafında bir araya geldiğin kişilerle yakınlaşabilirsin. Bir arkadaşının daveti seni yeni bir çevreyle tanıştırabilir.',
    'Birlikte üretmek istediğin bir gruba katılmak',
  ],
  [
    'Dinlenme',
    'Yoğun bir dönemin ardından kendi başına kalmak iyi gelebilir. Yarım kalan işleri bitirdikçe geleceğe daha rahat odaklanabilirsin.',
    'Kendine kesintisiz zaman ayırmak',
  ],
  [
    'Çocuklar',
    'Çocuklarla ilgili beklentilerin ve bakım sorumlulukların üzerine düşünmek için bir dönem. Bu başlık aile planlarına dair bir düşünme alanı sunar.',
    'Bakım için ihtiyaç duyacağın desteği değerlendirmek',
  ],
] as const;
export const themes = [
  ['Sadeleşme', 'Bir süredir isteksizce sürdürdüğün bir uğraşı bırakmak sana iyi gelebilir.'],
  ['Yakınlık', 'Sevildiğini en çok hangi küçük anlarda hissettiğini fark edebilirsin.'],
  ['Görünürlük', 'Geri planda kaldığın bir konuda kendi sözünü söylemek isteyebilirsin.'],
  ['Aidiyet', 'Kendini rahat hissettiğin insanlara ve yerlere daha çok zaman ayırmak isteyebilirsin.'],
  ['Girişim', 'Uzun zamandır düşündüğün bir fikri denemek için sabırsızlanabilirsin.'],
  [
    'Yeni çevreler',
    'Tanımadığın bir ortama girmek, kendinde daha önce fark etmediğin bir yönü ortaya çıkarabilir.',
  ],
  ['Gelişim', 'Birinden öğrendiğin bir yöntem, daha önce zorlandığın bir işi kolaylaştırabilir.'],
  ['Sorumluluk', 'İlerlemenin yavaş göründüğü bir işte, düzenli çabanın farkını görmeye başlayabilirsin.'],
  ['Merak', 'Yeni bir beceri edinmek ya da bir bağlantını yeniden kurmak için uygun bir dönem olabilir.'],
] as const;
export type Span = { start: number; end: number; major: number; minor: number };
export function dasha(birth: number, moon: number, until: number) {
  const segment = (mod(moon) * 27) / 360;
  let major = Math.floor(segment) % 9;
  let start = birth - (segment % 1) * lengths[major] * YEAR;
  const periods: Span[] = [];
  while (start < until) {
    const span = lengths[major] * YEAR;
    let elapsed = 0;
    for (let step = 0; step < 9; step++) {
      const minor = (major + step) % 9;
      const from = start + (span * elapsed) / 120;
      elapsed += lengths[minor];
      const end = start + (span * elapsed) / 120;
      if (end > birth && from < until)
        periods.push({ start: Math.max(birth, Math.round(from)), end: Math.round(end), major, minor });
    }
    start += span;
    major = (major + 1) % 9;
  }
  return periods;
}
export function nearBoundary(profile: Profile, chart: Chart, offset = 0) {
  if (chart.ascendant === null) return null;
  for (let minute = 1; minute <= 30; minute++) {
    for (const direction of [-1, 1]) {
      const shifted = new Date(Date.parse(chart.utc) + direction * minute * 60000);
      const alternate = anglesAt(shifted, profile.latitude, profile.longitude).ascendant - offset;
      if (zodiac(alternate).sign !== zodiac(chart.ascendant - offset).sign)
        return {
          minute,
          direction,
          alternate,
          original: chart.ascendant - offset,
          system: offset ? 'Vedik' : 'Batı',
        };
    }
  }
  return null;
}
export const dateLabel = (time: number) =>
  DateTime.fromMillis(time, { zone }).setLocale('tr').toFormat('LLL yyyy');
export const range = (p: { start: number; end: number }) =>
  dateLabel(p.start) === dateLabel(p.end - 1)
    ? dateLabel(p.start)
    : dateLabel(p.start) + ' – ' + dateLabel(p.end - 1);
export const ageAt = (p: Profile, time: number) =>
  Math.max(
    0,
    Math.floor(
      DateTime.fromMillis(time, { zone: p.timezone }).diff(
        DateTime.fromISO(p.birthDate, { zone: p.timezone }),
        'years',
      ).years,
    ),
  );
export type Window = {
  start: number;
  end: number;
  topic: number;
  source: string;
  kind: 'açılım' | 'emek' | 'dönüş';
  text: string;
};
const saturnThemes = [
  'Önceliklerini yeniden tartarken kendi sınırlarını tanımak önem kazanabilir.',
  'Gelir ve giderlerini dengede tutmak için daha kalıcı bir düzene ihtiyaç duyabilirsin.',
  'Sabırla çalıştığın bir konuda ilk sonuçları görmeye başlayabilirsin.',
  'Evde üstlendiğin görevler artabilir. Nerede kök salmak istediğini yeniden düşünebilirsin.',
  'Yakınlıkta güvenin zamanla oluştuğunu daha çok hissedebilirsin.',
  'Günlük düzeninde yaptığın küçük iyileştirmeler birikerek işini kolaylaştırabilir.',
  'Uzun vadeli bir bağda verilen sözlerin karşılığını görmek önem kazanabilir.',
  'Ortak bir sorumluluğun sınırlarını belirlemek gündeme gelebilir.',
  'Bir seyahatin ya da eğitimin hazırlığı beklediğinden uzun sürebilir.',
  'Artan sorumlulukla birlikte işinde hangi rolü gerçekten istediğini sorgulayabilirsin.',
  'Emek verdiğin bir toplulukta daha kalıcı bir yer edinebilirsin.',
  'Bir dönemi kapatırken biriken işleri bitirmek için daha fazla zamana ihtiyaç duyabilirsin.',
];
const jointThemes: Record<number, string> = {
  1: 'Gelirini daha düzenli hâle getirme ihtiyacı belirginleşebilir. Arada yaptığın bir işin sürdürülebilir olup olmadığını tartabilirsin.',
  3: 'Bir süredir düşündüğün ev değişikliğinin koşulları netleşebilir. Yeni bir yerde nasıl bir düzen kuracağın önem kazanabilir.',
  4: 'İlk heyecanın ardından bir bağın gündelik hayatta sana nasıl hissettirdiği öne çıkabilir. Birlikte zaman yaratmak kolaylaşabilir.',
  6: 'Ortak gelecek planları somutlaşabilir. Birlikte yaşama, taşınma ya da sorumluluk paylaşımı gündeme gelebilir.',
  8: 'Uzakta bir eğitim veya başka bir ülkede çalışma fikri daha somut bir plana dönüşebilir. Hazırlıkların zaman alması doğal.',
  9: 'Bir süredir üstlendiğin işler yeni bir rolün kapısını aralayabilir. Sorumluluğunla birlikte karar yetkin de gündeme gelebilir.',
};
function transitWindows(birth: number, until: number, vedic: ReturnType<typeof vedicChart>, known: boolean) {
  const windows: Window[] = [];
  const active = new Map<string, Window>();
  const moon = vedic.points[1].sign;
  const base = vedic.asc === null ? vedic.points[0].sign : zodiac(vedic.asc).sign;
  const reference = known ? 'yükselen' : 'Güneş';
  const start = DateTime.fromMillis(birth, { zone }).startOf('month');
  // Sample the same point in each calendar month and combine contiguous runs.
  for (let cursor = start; cursor.toMillis() < until; cursor = cursor.plus({ months: 1 })) {
    const time = Math.max(birth, cursor.plus({ days: 14 }).toMillis());
    const from = Math.max(birth, cursor.toMillis()),
      end = cursor.plus({ months: 1 }).toMillis();
    function add(topic: number, source: string, kind: Window['kind'], text: string) {
      const key = source + topic;
      const last = active.get(key);
      if (last && last.end === from) {
        last.end = end;
        return;
      }
      const event = { start: from, end, topic, source, kind, text };
      windows.push(event);
      active.set(key, event);
    }
    const longitude = (body: A.Body) =>
      mod(A.Ecliptic(A.GeoVector(body, new Date(time), true)).elon - ayanamsha(time));
    const jupiter = (zodiac(longitude(A.Body.Jupiter)).sign - base + 12) % 12;
    const saturn = longitude(A.Body.Saturn);
    const work = (zodiac(saturn).sign - (known ? moon : base) + 12) % 12;
    add(jupiter, `Jüpiter · ${reference} burcundan ${jupiter + 1}. burç`, 'açılım', topics[jupiter][1]);
    // Joint whole-sign aspects, indexed from zero. Keep only shared activations.
    if (known) {
      const saturnHouse = (zodiac(saturn).sign - base + 12) % 12;
      for (const distance of [0, 4, 6, 8]) {
        const target = (jupiter + distance) % 12;
        if (![0, 2, 6, 9].includes((target - saturnHouse + 12) % 12)) continue;
        const source = 'Jüpiter ve Satürn · ' + (target + 1) + '. ev';
        if (target === 4) add(12, source, 'açılım', topics[12][1]);
        if ([1, 3, 4, 6, 8, 9].includes(target) && target !== jupiter) {
          add(target, source, 'açılım', jointThemes[target]);
        }
      }
    }
    if ([11, 0, 1, 3, 6, 9, 2, 5, 10].includes(work)) {
      const topic = [11, 0, 1].includes(work) ? 0 : work;
      const source =
        known && [11, 0, 1].includes(work)
          ? 'Sade Sati · ' + ([11, 0, 1].indexOf(work) + 1) + '. evre'
          : `Satürn · ${known ? 'Ay' : 'Güneş'} burcundan ${work + 1}. burç`;
      add(topic, source, [2, 5, 10].includes(work) ? 'açılım' : 'emek', saturnThemes[work]);
    }
    if (time - birth > 25 * YEAR && Math.abs(mod(saturn - vedic.points[6].longitude + 180) - 180) <= 3)
      add(
        0,
        'Satürn dönüşü · 3°',
        'dönüş',
        'Uzun zamandır sürdürdüğün bir seçimin hâlâ sana uyup uymadığını sorgulayabilirsin. İş ve özel hayatında kalıcı kararlar öne çıkabilir.',
      );
  }
  return windows;
}

export function lifeTimeline(profile: Profile, now: number) {
  const chart = calculateChart(profile);
  const vedic = vedicChart(chart);
  const birth = Date.parse(chart.utc);
  const until = DateTime.fromMillis(now, { zone }).startOf('year').plus({ years: 19 }).toMillis();
  const periods = chart.unknownTime ? [] : dasha(birth, vedic.points[1].longitude, until);
  const windows = transitWindows(birth, until, vedic, !chart.unknownTime);
  const current = periods.find((p) => p.start <= now && p.end > now);
  const boundaries = [nearBoundary(profile, chart), nearBoundary(profile, chart, vedic.offset)].filter(
    (b) => b !== null,
  );
  return {
    chart,
    vedic,
    periods,
    windows: windows.map((w) => personalWindow(profile, w, now, periods)),
    current,
    boundaries,
    birth,
    now,
    until,
  };
}
export type Reading = ReturnType<typeof lifeTimeline>;
const firstYears = [
  'İlk alışkanlıkların ve seni sakinleştiren tanıdık sesler.',
  'Evin düzeni, yanında olan kişiler ve bakım biçimleri.',
  'Çevreni keşfetmeye başladığın anlar ve öğrendiğin ilk kelimeler.',
  'Oyunlar, sevdiğin eşyalar ve kendini güvende hissettiğin alanlar.',
];
const schoolYears = [
  'Kendi başına bir şey başarmak senin için daha önemli hâle gelmiş olabilir.',
  'Paylaşmak ve sahip olduklarını korumak arasında bir denge aramış olabilirsin.',
  'Bir ders ya da öğretmen merakını uyandırmış olabilir.',
  'Evdeki bir değişikliğin günlük düzenini etkilediği bir dönem olabilir.',
  'Bir arkadaşlık ya da sevdiğin bir uğraş okul günlerini renklendirmiş olabilir.',
  'Derslerin ve boş zamanın arasındaki dengeyi kurmak zorlaşmış olabilir.',
  'Birlikte zaman geçirdiğin bir arkadaşınla bağın derinleşmiş olabilir.',
  'Ailendeki sorumlulukları daha çok fark etmiş olabilirsin.',
  'Bir yolculuk veya başka bir yerde büyüyen biri ufkunu genişletmiş olabilir.',
  'Bir becerinin öğretmenin ya da çevrendeki yetişkinler tarafından fark edildiği bir dönem olabilir.',
  'Yeni bir arkadaş çevresinde kendine yer açmış olabilirsin.',
  'Kendine ait bir köşe ve kendi başına geçirdiğin zaman değer kazanmış olabilir.',
];
const memories = [
  'Kendi kararını verdiğin bir an, başkalarının seni nasıl gördüğünden daha önemli hâle gelmiş olabilir.',
  'Kazandığın parayı nasıl kullanacağını ya da emeğinin karşılığını yeniden düşünmüş olabilirsin.',
  'Yeni öğrendiğin bir beceri günlük hayatının parçası olmuş olabilir.',
  'Evini, yaşadığın yeri veya aile içindeki sorumluluklarını yeniden düzenlemiş olabilirsin.',
  'Bir yakınlık sana nelerden keyif aldığını hatırlatmış olabilir.',
  'Bir işin temposuna ayak uydurmak için alışkanlıklarını değiştirmiş olabilirsin.',
  'Uzun vadeli bir ilişkiyle ilgili beklentilerini gözden geçirmiş olabilirsin.',
  'Bir başkasıyla paylaştığın sorumlulukları yeniden düzenlemiş olabilirsin.',
  'Bir seyahat, eğitim veya başka bir ülkeden biri bakış açını değiştirmiş olabilir.',
  'İşinde yeni bir görev almış veya yönünü değiştirmeyi düşünmüş olabilirsin.',
  'Bir topluluğa girmiş ya da sana daha yakın hissettiren arkadaşlıklar kurmuş olabilirsin.',
  'Bir dönemi kapatıp dinlenmek için daha çok zaman ayırmış olabilirsin.',
];
const periodMemory = [
  'Daha önce vazgeçilmez görünen bir ilginin zamanla önemini kaybettiğini hatırlıyor olabilirsin.',
  'Sanat, müzik veya yakın bir bağ günlük hayatında daha fazla yer bulmuş olabilir.',
  'Çabanın görülmesi ve takdir edilmek senin için önem kazanmış olabilir.',
  'Evin ve güvendiğin insanlar sana alıştığından daha yakın gelmiş olabilir.',
  'Uzun süre beklediğin bir şey için kendi başına harekete geçmiş olabilirsin.',
  'Daha önce tanımadığın bir çevrede kendini yeniden keşfetmiş olabilirsin.',
  'Birinin sana gösterdiği yeni bir yol, önündeki seçenekleri çoğaltmış olabilir.',
  'Sonucunu hemen alamadığın bir işte sabrın sınanmış olabilir.',
  'Kısa sürede birçok şey öğrenmiş ya da aynı anda birkaç uğraşa yönelmiş olabilirsin.',
];
export function periodText(profile: Profile, s: Span, now: number) {
  if (ageAt(profile, s.start) < 5 && s.end <= now) return firstYears[s.minor % 4];
  return s.end <= now ? periodMemory[s.minor] : themes[s.minor][1];
}
function personalWindow(profile: Profile, w: Window, now: number, periods: Span[]): Window {
  const age = ageAt(profile, w.start);
  const period = periods.find((s) => s.start <= w.start && s.end > w.start);
  const source = w.source + (period ? ' · Başlangıçta ' + lords[period.minor] + ' alt dönemi' : '');
  if (age < 18) {
    const topic = [6, 12].includes(w.topic) ? 10 : w.topic === 9 ? 2 : w.topic;
    const text =
      age < 5
        ? firstYears[w.topic % 4]
        : w.end <= now
          ? schoolYears[w.topic]
          : [
              'Okul ve oyun arasında yeni bir düzen kurmak iyi gelebilir.',
              'Bir hobide ilerlediğini görmek kendine güvenini artırabilir.',
              'Bir arkadaşınla ortak bir ilgi alanı keşfedebilirsin.',
              'Merak ettiğin bir konuda deneyerek öğrenmek kolaylaşabilir.',
            ][w.topic % 4];
    return { ...w, topic, text, source };
  }
  if (w.end > now) return { ...w, source };
  const text =
    w.kind === 'dönüş'
      ? 'Uzun zamandır izlediğin bir yolun hâlâ sana uygun olup olmadığını tartmış olabilirsin.'
      : (memories[w.topic] ?? w.text);
  return { ...w, source, text };
}
