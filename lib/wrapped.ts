import { wrappedSong } from './wrapped-song';
import { type Chart, signs, zodiac } from './astrology';
import { eventReading } from './event-reading';
import { eventRange, eventTime, isMajor, type SkyEvent } from './sky-events';

// One closest natal contact per event, using the same limits as the daily calendar.
function match(event: SkyEvent, chart: Chart) {
  const { aspect, focus, house, personal } = eventReading(event, chart);
  const time = eventTime(event.at);
  const area = house !== null ? house - 1 : (12 + event.sign - chart.positions[0].sign) % 12;
  return {
    event,
    aspect,
    focus,
    personal,
    area,
    month: time.month - 1,
    date: time.toFormat('d MMMM'),
    rank: (aspect ? 10 - aspect.orb : 0) + (['solar', 'lunar'].includes(event.kind) ? 1 : 0),
  };
}
type Match = ReturnType<typeof match>;
const strongest = (a: Match, b: Match) => b.rank - a.rank || a.event.at - b.event.at;

function rankedGroups<K>(items: Match[], key: (m: Match) => K) {
  const groups = new Map<K, Match[]>();
  for (const item of items) {
    const id = key(item);
    if (!groups.has(id)) groups.set(id, []);
    groups.get(id)!.push(item);
  }
  // Items are already ranked, so a tie goes to the group with the strongest date.
  return [...groups.values()].sort((a, b) => b.length - a.length);
}

const voices: Record<string, [string, string]> = {
  Güneş: [
    'Kendi sahnen',
    'Bu yıl bir işi iyi yapmak kadar, o işin altında kendi imzanı görmek de önemliydi. En çok hangi karar “bu benim” dedirtti?',
  ],
  Ay: [
    'İç sesin',
    'Kimin yanında gardını indirebildiğin bu yıl daha kolay fark edilmiş olabilir. Ev gibi hissettiren şey belki de bir yerden çok biriydi.',
  ],
  Merkür: [
    'Doğru kelime',
    'Yılın dönüm noktası küçük bir cümle olabilir. Uzun süre aklında çevirdiğin bir fikri ilk kez sesli söylediğin anı düşün.',
  ],
  Venüs: [
    'Kalbinin seçimi',
    'Birini ya da bir şeyi beğenmekle ona zaman ayırmak arasındaki fark bu yıl öne çıktı. Takviminde kime kendiliğinden yer açtın?',
  ],
  Mars: [
    'İlk hamle',
    'Henüz hazır hissetmeden attığın küçük bir adım, uzun uzun yaptığın planlardan daha çok şeyi değiştirmiş olabilir.',
  ],
  Jüpiter: [
    'Daha geniş bir dünya',
    'Merakının peşinden gittiğin bir yol, sana bambaşka bir seçenek göstermiş olabilir. Ocakta uzak görünen ne şimdi mümkün geliyor?',
  ],
  Satürn: [
    'Kalıcı izler',
    'Kimse görmezken de sürdürdüğün küçük bir alışkanlık bu yılın asıl kazanımı olabilir. Artık daha kolay yaptığın bir şeyi düşün.',
  ],
  Yükselen: [
    'Yeni bir yüz',
    'Bu yıl kendini tanıtırken seçtiğin kelimeler değişmiş olabilir. Artık sana uymayan bir rolü geride bırakmak için yer açıldı.',
  ],
};

// Each life area has a yearly arc, a turning point, and a concrete date reminder.
const arcs = [
  [
    'Kendi çizgin',
    'İlk adımı başkasından beklediğin bir konuda bu kez yönü sen belirleyebilirsin.',
    'Kendi adına aldığın bir karar daha görünür hâle gelmiş olabilir.',
    'İlk izlenim uğruna sana uymayan bir rolü üstlenme.',
  ],
  [
    'Emeğinin karşılığı',
    'Zamanına ne kadar değer biçtiğin, hangi işleri kabul edeceğini belirleyebilir.',
    'Verdiğin emekle karşılığında aldıklarını tartmış olabilirsin.',
    'Bir teklifin ücretinin yanı sıra senden isteyeceği zamanı da hesaba kat.',
  ],
  [
    'Fikrin ses buluyor',
    'Kısa bir not olarak başlayan fikir, düzenli bir yazıya ya da öğrenme planına dönüşebilir.',
    'Bir haber, uzun süredir aklında olan bir fikri yeniden gündeme getirmiş olabilir.',
    'Bir mesajı göndermeden önce özellikle tarihleri ve isimleri gözden geçir.',
  ],
  [
    'Yuva hissi',
    'Yaşadığın yerde küçük bir değişiklik, yalnız kalma ihtiyacınla aile hayatını dengeleyebilir.',
    'Evde kendine ait bir alanın ne kadar önemli olduğunu fark etmiş olabilirsin.',
    'Aile planlarına kendi dinlenme zamanını da dahil et.',
  ],
  [
    'Keyif için',
    'Sırf hoşuna gittiği için başladığın bir uğraş, sana yeni bir çevre ve belki bir flört getirebilir.',
    'Birine ya da bir uğraşa duyduğun heyecanı yeniden keşfetmiş olabilirsin.',
    'Sevdiğin bir uğraşı hemen bir başarı hedefine dönüştürme.',
  ],
  [
    'Günün ritmi',
    'Takvimini sadeleştirdikçe ertelediğin bir alışkanlığa düzenli vakit bulabilirsin.',
    'Her gün tekrarladığın bir işin seni ne kadar yorduğunu görmüş olabilirsin.',
    'Aynı güne iki büyük teslim sıkıştırmamaya çalış.',
  ],
  [
    'İki kişilik kararlar',
    'Bir ilişki ya da ortaklıkta kimin neye hazır olduğu netleştikçe birlikte plan yapmak kolaylaşabilir.',
    'Bir ilişkide nasıl bir karşılık beklediğini daha iyi anlamış olabilirsin.',
    'Ortak bir planı kesinleştirmeden önce iki tarafın da payı net olsun.',
  ],
  [
    'Güven meselesi',
    'Birlikte üstlendiğiniz bir sorumluluk, neyi paylaşmaya hazır olduğunu gösterebilir.',
    'Paylaştığın bir yükün ne kadarını tek başına taşıdığını fark etmiş olabilirsin.',
    'Ortak bir harcamada kimin neyi karşılayacağını baştan belirle.',
  ],
  [
    'Yeni ufuklar',
    'Bir eğitim ya da yolculuk, kendin için düşündüğün rotayı değiştirebilir.',
    'Uzakta bir yer ya da yeni öğrendiğin bir konu, geleceğe bakışını değiştirmiş olabilir.',
    'Yolculuk veya başvuru öncesi son tarihleri iki kez kontrol et.',
  ],
  [
    'Görünür emek',
    'Üzerinde sessizce çalıştığın bir iş daha geniş bir kitleye ulaşabilir. Hangi yönünle tanınmak istediğin önem kazanıyor.',
    'Emek verdiğin bir işte fark edilmek ya da yön değiştirmek aklına gelmiş olabilir.',
    'Yeni bir sorumluluk alırken hangi kararların sana ait olacağını netleştir.',
  ],
  [
    'Kendi çevren',
    'Aynı heyecanı paylaştığın insanlarla tanışmak, tek başına beklettiğin bir projeyi canlandırabilir.',
    'Bir grubun içinde gerçekten kendin gibi hissedip hissetmediğini tartmış olabilirsin.',
    'Bir grup planında bütün organizasyonu tek başına üstlenme.',
  ],
  [
    'Sessiz bir sayfa',
    'Bir süre kendine sakladığın bir fikir yavaş yavaş biçim alabilir. Onu ne zaman paylaşacağını seçmek sana iyi gelebilir.',
    'Biraz geri çekildiğinde hangi konuyu artık taşımak istemediğini görmüş olabilirsin.',
    'Yoğun programında kimseye söz vermediğin bir akşam bırak.',
  ],
];
function year(chart: Chart, year: number) {
  return eventRange(Date.UTC(year, 0, 15), 0, 11)
    .filter(isMajor)
    .map((e) => match(e, chart))
    .sort(strongest);
}
function highlights(all: Match[]) {
  const picks: Match[] = [];
  // Prefer distinct themes and dates at least a month apart. First exhaust actual contacts.
  for (const pool of [all.filter((m) => m.aspect), all]) {
    for (const unique of [true, false]) {
      for (const m of pool) {
        if (picks.length === 3) break;
        if (
          picks.every(
            (p) => (!unique || p.area !== m.area) && Math.abs(m.event.at - p.event.at) >= 31 * 86400000,
          )
        )
          picks.push(m);
      }
    }
  }
  return picks.sort((a, b) => a.event.at - b.event.at).map((m) => ({ ...m, tip: arcs[m.area][3] }));
}

export function buildWrapped(chart: Chart) {
  const all = year(chart, 2026);
  const hits = all.filter((m) => m.aspect);
  const groups = rankedGroups(hits, (m) => m.aspect!.name);
  const group = groups[0];
  const rankings = groups.map((items) => {
    const point = items[0].aspect!.name;
    const sign =
      point === 'Yükselen' && chart.ascendant !== null
        ? zodiac(chart.ascendant).sign
        : chart.positions.find((p) => p.name === point)!.sign;
    return { point, sign: signs[sign].name, theme: voices[point][0], count: items.length, dates: items };
  });
  const areas = (items: Match[]) =>
    rankedGroups(items, (m) => m.area).map((group) => ({
      title: arcs[group[0].area][0],
      focus: group[0].focus,
      count: group.length,
      peak: group[0].date,
      reflection: arcs[group[0].area][2],
      outlook: arcs[group[0].area][1],
    }));
  const planet = group?.[0].aspect?.name;
  const months = Array.from({ length: 12 }, (_, i) => hits.filter((m) => m.month === i).length);
  const peak = rankedGroups(hits.length ? hits : all, (m) => m.month)[0][0];
  const memory = hits[0] ?? all[0];
  const next = year(chart, 2027);
  const nextHits = next.filter((m) => m.aspect);
  const futureAreas = areas(nextHits.length ? nextHits : next);
  const [headline, story] = planet ? voices[planet] : [arcs[memory.area][0], arcs[memory.area][2]];
  const peakMonths = [
    ...new Set(
      hits
        .filter((m) => months[m.month] === months[peak.month])
        .sort((a, b) => a.month - b.month)
        .map((m) => eventTime(m.event.at).toFormat('MMMM')),
    ),
  ];
  const sky = [['Güneş', signs[chart.positions[0].sign].name]];
  if (!chart.unknownTime) {
    sky.push(['Ay', signs[chart.positions[1].sign].name]);
    if (chart.ascendant !== null) sky.push(['Yükselen', signs[zodiac(chart.ascendant).sign].name]);
  }
  return {
    sky,
    song: wrappedSong(chart.positions[0].sign, planet),
    rankings,
    areas: areas(hits),
    unknown: chart.unknownTime,
    planet,
    headline,
    story,
    count: group?.length ?? 0,
    months,
    peakMonths,
    peakCount: months[peak.month],
    peakIndex: peak.month,
    total: hits.length,
    scanned: all.length,
    memory: { ...memory, reflection: arcs[memory.area][2] },
    future: {
      areas: futureAreas,
      title: futureAreas[0].title,
      summary: futureAreas[0].outlook,
      dates: highlights(next),
    },
  };
}
export type WrappedReport = ReturnType<typeof buildWrapped>;
