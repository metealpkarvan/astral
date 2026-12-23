import { Solar } from 'lunar-typescript';
import { DateTime } from 'luxon';
import * as A from 'astronomy-engine';
import { mod, signs, zodiac, type Profile } from './astrology';
import { lords, stars, zone, type Reading } from './life-timeline';

const cycle = (value: number, size: number) => ((value % size) + size) % size;
const digit = (value: number) => cycle(value - 1, 9) + 1;
const animals = 'Fare Öküz Kaplan Tavşan Ejderha Yılan At Keçi Maymun Horoz Köpek Domuz'.split(' ');
const branches = '子丑寅卯辰巳午未申酉戌亥';
const elements = ['Ağaç', 'Ateş', 'Toprak', 'Metal', 'Su'];
const houses = '室壁奎婁胃昴畢觜参井鬼柳星張翼軫角亢氐房心尾箕斗女虚危';
const maya =
  'Imix Ik Akbal Kan Chicchan Cimi Manik Lamat Muluk Ok Chuwen Eb Ben Ix Men Kib Kaban Etznab Kawak Ajaw'.split(
    ' ',
  );
const symbols =
  'Timsah Rüzgâr Gece Tohum Yılan Dönüşüm Geyik Yıldız Su Köpek Maymun Yol Kamış Jaguar Kartal Bilgelik Toprak Ayna Fırtına Güneş'.split(
    ' ',
  );
const weekdays = [
  'Garuda · Kuzeydoğu',
  'Kaplan · Doğu',
  'Aslan · Güneydoğu',
  'Dişli fil · Güney',
  'Fare · Batı',
  'Kobay · Kuzey',
  'Ejderha · Güneybatı',
  'Dişsiz fil · Kuzeybatı',
];
const traits = [
  ['Girişim', 'İlk adımı atmak sana enerji veriyor. Belirsiz bir işte yolu deneyerek bulmayı seviyorsun.'],
  [
    'Birliktelik',
    'Birinin neye ihtiyacı olduğunu çabuk fark ediyorsun. Ortaklık kurduğunda daha rahat ilerliyorsun.',
  ],
  [
    'İfade',
    'Yaşadıklarını anlatmak düşüncelerini toplamana yardım ediyor. Yeni bir fikir çoğu zaman sohbet sırasında geliyor.',
  ],
  [
    'Düzen',
    'Bir planın adımlarını görmek seni rahatlatıyor. Başladığın işi sonuna kadar götürmek sana güven veriyor.',
  ],
  [
    'Değişim',
    'Kendine yeni bir yol açtığında merakın canlanıyor. Hareket alanı olan işlerde daha rahat düşünüyorsun.',
  ],
  [
    'Özen',
    'Yakınlarına ayırdığın zaman senin için değerli. Küçük ayrıntılarla bir yeri yuvaya çevirebiliyorsun.',
  ],
  [
    'Derinlik',
    'Kendi başına düşünmeye vakit bulduğunda asıl soruyu yakalıyorsun. İlk açıklamayla yetinmek sana zor gelebiliyor.',
  ],
  ['Kararlılık', 'Somut sonuç görmek seni motive ediyor. Bir hedefi küçük kararlara bölmekte beceriklisin.'],
  [
    'Tamamlama',
    'Bir deneyimin sana kattıklarını başkalarıyla paylaşmayı seviyorsun. Bazen bitmiş bir işi bırakmak zaman alabiliyor.',
  ],
] as const;
const luckyByRuler: Record<string, string[]> = {
  Güneş: ['Pazar', 'Altın sarısı', '1', 'Yakut', 'Haftanın küçük bir başarısını not et.'],
  Ay: ['Pazartesi', 'İnci beyazı', '2', 'Ay taşı', 'Akşamı sevdiğin bir ritüelle kapat.'],
  Jüpiter: ['Perşembe', 'Safran', '3', 'Sitrin', 'Merak ettiğin bir konuda birkaç sayfa oku.'],
  Merkür: ['Çarşamba', 'Adaçayı yeşili', '5', 'Zümrüt', 'Aklındaki fikri üç cümleyle yaz.'],
  Venüs: ['Cuma', 'Krem ve gül kurusu', '6', 'Beyaz topaz', 'Kendine plansız bir akşam ayır.'],
  Satürn: ['Cumartesi', 'Gece mavisi', '8', 'Safir', 'Uzun zamandır bekleyen tek bir işi tamamla.'],
  Mars: ['Salı', 'Kiremit kırmızısı', '9', 'Mercan', 'Güne kısa bir yürüyüşle başla.'],
};
export function systems(p: Profile, r: Reading) {
  const [year, month, day] = p.birthDate.split('-').map(Number);
  const [hour, minute] = (p.birthTime || '12:00').split(':').map(Number);
  const lunar = Solar.fromYmdHms(year, month, day, hour, minute, 0).getLunar();
  const pillars = lunar.getEightChar();
  const stem = '甲乙丙丁戊己庚辛壬癸'.indexOf(pillars.getDayGan());
  const master = Math.floor(stem / 2);
  const animal = branches.indexOf(pillars.getYearZhi());
  const branchesOfBirth = [
    pillars.getMonthZhi(),
    pillars.getDayZhi(),
    ...(p.birthTime ? [pillars.getTimeZhi()] : []),
  ];
  const mix = [
    pillars.getYearWuXing(),
    pillars.getMonthWuXing(),
    pillars.getDayWuXing(),
    ...(p.birthTime ? [pillars.getTimeWuXing()] : []),
  ].join('');
  const star = lunar.getYearNineStar(2).getIndex() + 1;
  const mansion =
    houses[
      (houses.indexOf('室奎胃畢参鬼張角氐心斗虚'[Math.abs(lunar.getMonth()) - 1]) + lunar.getDay() - 1) % 27
    ];
  const days = (Date.UTC(year, month - 1, day) - Date.UTC(2012, 11, 21)) / 86400000;
  const seal = cycle(days + 19, 20);
  const tone = cycle(days + 3, 13) + 1;
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  const burmese = weekday === 3 && hour >= 12 ? 7 : weekday;
  const life = digit(year + month + day);
  const currentYear = DateTime.fromMillis(r.now, { zone }).year;
  const { chart, vedic } = r;
  const rising = vedic.asc === null ? vedic.points[0].sign : zodiac(vedic.asc).sign;
  const signLine = (sun: number, moon: number, asc: number | null) =>
    'Güneş ' +
    signs[sun].name +
    (asc === null ? '' : ' · Ay ' + signs[moon].name + ' · Yükselen ' + signs[zodiac(asc).sign].name);
  const system = (name: string, title: string, detail: string, trait: number) => ({
    name,
    title,
    detail,
    trait,
    copy: trait < 0 ? 'Doğum saatin bilinmediğinden bu sistem ortak temalara katılmadı.' : traits[trait][1],
  });
  const list = [
    system(
      'Batı',
      signLine(chart.positions[0].sign, chart.positions[1].sign, chart.ascendant),
      Object.entries(chart.elements)
        .map(([e, n]) => e + ' ' + n)
        .join(' · '),
      [0, 3, 2, 5][chart.positions[0].sign % 4],
    ),
    system(
      'Vedik',
      signLine(vedic.points[0].sign, vedic.points[1].sign, vedic.asc),
      p.birthTime ? 'Ay konağı · ' + stars[vedic.star] : 'Ay konağı için doğum saati gerekir.',
      [0, 7, 4, 1][rising % 4],
    ),
    system(
      'Çin · Dört Sütun',
      (stem % 2 ? 'Yin ' : 'Yang ') + elements[master] + ' · ' + animals[animal] + ' yılı',
      (p.birthTime ? 'Ay, gün, saat' : 'Ay, gün') +
        ' · ' +
        branchesOfBirth.map((b) => animals[branches.indexOf(b)]).join(', ') +
        '\n' +
        elements.map((e, i) => e + ' ' + (mix.split('木火土金水'[i]).length - 1)).join(' · '),
      [4, 2, 3, 7, 6][master],
    ),
    system(
      'Japon · Dokuz Yıldız',
      star +
        '. yıldız · ' +
        [
          'Beyaz Su',
          'Siyah Toprak',
          'Mavi Ağaç',
          'Yeşil Ağaç',
          'Sarı Toprak',
          'Beyaz Metal',
          'Kırmızı Metal',
          'Beyaz Toprak',
          'Mor Ateş',
        ][star - 1],
      'Shukuyō ay konağı · ' + mansion + '宿',
      [6, 1, 0, 4, 7, 3, 2, 8, 2][star - 1],
    ),
    system(
      'Numeroloji',
      'Yaşam yolu ' + life + ' · Doğum günü ' + digit(day),
      currentYear + ' kişisel yılı · ' + digit(month + day + currentYear),
      life - 1,
    ),
    system(
      'Maya · Tzolk’in',
      tone + ' ' + maya[seal] + ' · ' + symbols[seal],
      '260 günlük döngüde ' + tone + '. ton ve ' + (seal + 1) + '. gün işareti.',
      [5, 2, 6, 3, 0, 8, 1, 2, 5, 1, 4, 4, 3, 6, 7, 8, 3, 6, 0, 7][seal],
    ),
    system(
      'Myanmar',
      weekday === 3 && !p.birthTime ? 'Çarşamba · İki olası simge' : weekdays[burmese],
      weekday === 3 && !p.birthTime
        ? 'Öğleden önce dişli fil, öğleden sonra dişsiz fil.'
        : DateTime.fromISO(p.birthDate).setLocale('tr').toFormat('cccc') + ' doğumlusun.',
      weekday === 3 && !p.birthTime ? -1 : [0, 7, 0, 3, 6, 5, 8, 4][burmese],
    ),
  ];
  const groups = traits
    .map(([name], i) => ({
      name,
      members: list.filter((x) => x.trait === i).map((x) => x.name.split(' ·')[0]),
    }))
    .filter((g) => g.members.length)
    .sort((a, b) => b.members.length - a.members.length);
  const ruler = [
    'Mars',
    'Venüs',
    'Merkür',
    'Ay',
    'Güneş',
    'Merkür',
    'Venüs',
    'Mars',
    'Jüpiter',
    'Satürn',
    'Satürn',
    'Jüpiter',
  ][rising];
  const lucky = [...luckyByRuler[ruler]];
  lucky[2] = [...new Set([lucky[2], String(life), String(digit(day))])].join(', ');
  const years = Array.from({ length: 6 }, (_, i) => {
    const y = currentYear + 1 + i;
    const mid = Date.UTC(y, 6, 1);
    const period = r.periods.find((s) => s.start <= mid && s.end > mid);
    const saturn = r.windows.find((w) => w.start <= mid && w.end > mid && w.source.startsWith('Sade'));
    const jupiter = A.Ecliptic(A.GeoVector(A.Body.Jupiter, new Date(mid), true)).elon;
    const base = chart.ascendant ?? chart.positions[0].longitude;
    const house = mod(zodiac(jupiter).sign * 30 - zodiac(base).sign * 30) / 30;
    const palace = cycle(star - digit(11 - y) + 4, 9);
    const relation = cycle(Math.floor(cycle(y - 4, 10) / 2) - master, 5);
    const n = digit(month + day + y);
    const votes = [
      {
        name: 'Batı · Jüpiter',
        phase: [0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 0, 3][house],
        reason: house + 1 + '. burç',
      },
      {
        name: 'Çin · Yıl elementi',
        phase: cycle(y - 4, 12) === animal ? 3 : [1, 0, 2, 1, 3][relation],
        reason: elements[Math.floor(cycle(y - 4, 10) / 2)] + ' · ' + animals[cycle(y - 4, 12)],
      },
      {
        name: 'Japon · Yıllık konum',
        phase: [3, 1, 0, 0, 2, 1, 0, 2, 0][palace],
        reason: palace + 1 + '. saray',
      },
      { name: 'Numeroloji', phase: [0, 3, 0, 1, 2, 1, 3, 0, 3][n - 1], reason: traits[n - 1][0] },
    ];
    if (period)
      votes.push({
        name: 'Vedik',
        phase: saturn ? 3 : [3, 0, 0, 3, 0, 2, 0, 1, 1][period.minor],
        reason: saturn ? 'Sade Sati' : lords[period.minor],
      });
    const phases = ['Başla', 'Sağlamlaştır', 'Yön değiştir', 'Yavaşla'];
    const counts = phases.map((_, j) => votes.filter((v) => v.phase === j).length);
    const leaders = phases.filter((_, j) => counts[j] === Math.max(...counts));
    return {
      year: y,
      age: y - year,
      title: leaders.join(' / '),
      votes: votes.map((v) => ({ ...v, label: phases[v.phase] })),
    };
  });
  return { list, groups, lucky, ruler, years };
}
