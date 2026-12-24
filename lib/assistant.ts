import * as A from 'astronomy-engine';
import {eventRange,eventTime,isMajor} from './sky-events';
import { DateTime } from 'luxon';
import { z } from 'zod';
import { aspectsFor, planets, positionsAt, signs, skyFor, zodiac, type Chart, type Sky } from './astrology';
import { personalTransits } from './transits';

const zone = 'Europe/Istanbul';
const signIndex = z.number().int().min(0).max(11);
const body = z
  .number()
  .int()
  .min(0)
  .max(planets.length - 1);
const degree = z.number().int().min(0).max(29);
const aspect = z.enum(['kavuşum', 'altmışlık', 'kare', 'üçgen', 'karşıt']);

export const assistantTopicKind = z.enum([
  'life',
  'event',
  'tarot',
  'compatibility',
  'home',
  'sign',
  'transits',
  'astrocartography',
  'chart',
]);
export const assistantTopic = z
  .object({
    kind: assistantTopicKind,
    title: z.string().trim().min(1).max(120),
    summary: z.string().trim().min(1).max(2500),
  })
  .strict();
export type AssistantTopic = z.infer<typeof assistantTopic>;

const snapshot = z
  .object({
    positions: z
      .array(z.tuple([body, signIndex, z.number().int().min(1).max(12).nullable(), degree, z.boolean()]))
      .max(planets.length),
    rising: signIndex.nullable(),
    risingDegree: degree.nullable().optional(),
    mc: signIndex.nullable().optional(),
    transits: z.array(z.tuple([body, body, aspect, z.number().min(0).max(6)])).max(8),
    aspects: z.array(z.tuple([body, body, aspect, z.number().min(0).max(8)])).max(8),
  })
  .strict();

export const assistantRequest = z
  .object({
    adult: z.literal(true),
    question: z.string().trim().min(1).max(800),
    history: z.array(z.object({ q: z.string().max(800), a: z.string().max(2200) }).strict()).max(6),
    chart: snapshot.nullable(),
    topic: assistantTopic.nullable().optional(),
  })
  .strict();
export type AssistantRequest = z.infer<typeof assistantRequest>;

const quarterNames = ['Yeni Ay', 'İlk dördün', 'Dolunay', 'Son dördün'];

function roundOrb(value: number) {
  return Math.round(value * 10) / 10;
}

export function chartSummary(chart: Chart, sky: Sky) {
  const id = (name: string) => planets.findIndex((x) => x.name === name);
  return snapshot.parse({
    positions: chart.positions
      .filter((p) => !chart.unknownTime || p.name !== 'Ay')
      .map((p) => [
        id(p.name),
        p.sign,
        chart.unknownTime ? null : p.house,
        Math.floor(p.degree),
        p.retrograde,
      ]),
    rising: chart.unknownTime || chart.ascendant === null ? null : zodiac(chart.ascendant).sign,
    risingDegree:
      chart.unknownTime || chart.ascendant === null ? null : Math.floor(zodiac(chart.ascendant).degree),
    mc: chart.unknownTime || chart.midheaven === null ? null : zodiac(chart.midheaven).sign,
    transits: personalTransits(chart, sky)
      .filter((t) => !chart.unknownTime || t.natal !== 'Ay')
      .slice(0, 8)
      .map((t) => [id(t.transit), id(t.natal), t.aspect, Math.min(6, roundOrb(t.orb))]),
    aspects: chart.aspects
      .filter((a) => !chart.unknownTime || (a.a !== 'Ay' && a.b !== 'Ay'))
      .filter((a) => aspect.safeParse(a.name.toLocaleLowerCase('tr')).success)
      .slice(0, 8)
      .map((a) => [id(a.a), id(a.b), a.name.toLocaleLowerCase('tr'), Math.min(8, roundOrb(a.orb))]),
  });
}

function upcomingQuarters(now: Date) {
  const q1 = A.SearchMoonQuarter(now);
  const q2 = A.NextMoonQuarter(q1);
  return [q1, q2].map((q) => {
    const moonAtQuarter = positionsAt(q.time.date)[1];
    return [
      quarterNames[q.quarter],
      DateTime.fromJSDate(q.time.date, { zone }).toISODate()!,
      signs[moonAtQuarter.sign].name,
    ] as [string, string, string];
  });
}

function elementBalance(chart: AssistantRequest['chart']) {
  if (!chart) return null;
  const totals: Record<string, number> = { Ateş: 0, Toprak: 0, Hava: 0, Su: 0 };
  for (const [planetId, signId] of chart.positions) {
    if (planetId <= 6) totals[signs[signId].element]++;
  }
  return totals;
}

export function skyContext(
  sky: Sky,
  chart: AssistantRequest['chart'],
  now?: Date,
  topic: AssistantTopic | null = null,
) {
  const effectiveNow = now ?? new Date(sky.sampleDate);
  const live = positionsAt(effectiveNow);
  const liveAspects = aspectsFor(live, 8);
  const describe = ([a, b, angle, orb]: [number, number, string, number]) => [
    planets[a].name,
    planets[b].name,
    angle,
    `${orb.toFixed(1)}°`,
  ];
  const transitHouse = (signId: number) =>
    chart?.rising == null ? null : ((signId - chart.rising + 12) % 12) + 1;
  return {
    tarih: sky.start.slice(0, 10),
    saat: DateTime.fromJSDate(effectiveNow, { zone }).toFormat('HH:mm'),
    saatDilimi: zone,
    suAnkiGezegenler: live.map((p) => [
      p.name,
      signs[p.sign].name,
      `${Math.floor(p.degree)}°`,
      p.retrograde ? 'geri' : 'ileri',
      transitHouse(p.sign),
    ]),
    retrolar: live.filter((p) => p.retrograde).map((p) => [p.name, signs[p.sign].name]),
    ay: {
      evre: sky.moon.name,
      burc: signs[sky.moon.sign].name,
      derece: `${Math.floor(live[1].degree)}°`,
      aydinlanmaYuzde: Math.round(sky.moon.illumination * 100),
      transitEv: transitHouse(sky.moon.sign),
    },
    yaklasanAyEvreleri: upcomingQuarters(effectiveNow),
    onemliOlaylar: eventRange(effectiveNow.getTime()).filter(e=>isMajor(e)&&e.at>=effectiveNow.getTime()-7*86400000).slice(0,9).map(e=>[eventTime(e.at).toFormat('yyyy-MM-dd HH:mm'),e.title,signs[e.sign].name,transitHouse(e.sign)]),
    gokyuzuAcilari: liveAspects.map((a) => [a.a, a.b, a.name, `${a.orb.toFixed(1)}°`]),
    harita: chart
      ? {
          yukselen: chart.rising == null ? null : signs[chart.rising].name,
          yukselenDerece: chart.risingDegree == null ? null : `${chart.risingDegree}°`,
          tepeNoktasiMC: chart.mc == null ? null : signs[chart.mc].name,
          dogumSaatiBilinmiyor: chart.rising == null,
          yerlesimler: chart.positions.map(([i, s, h, deg, retro]) => [
            planets[i].name,
            signs[s].name,
            `${deg}°`,
            h,
            retro ? 'R' : 'ileri',
          ]),
          elementDengesi: elementBalance(chart),
          dogumAcilari: chart.aspects.map(describe),
          bugunTransitVeDogum: chart.transits.map(describe),
        }
      : null,
    tartismaBaglami: topic
      ? {
          bolum: topic.kind,
          baslik: topic.title,
          veri: topic.summary,
        }
      : null,
  };
}

const themes = [
  'Bugün hangi konuda ilk adımı atmak kolay olabilir?',
  'Bugün güven ihtiyacım kararlarımı nasıl etkileyebilir?',
  'Bugün zihnimi meşgul eden konuları nasıl ayırabilirim?',
  'Bugün neden kendime daha fazla alan ayırmak isteyebilirim?',
  'Yaratıcılığımı bugün nerede kullanabilirim?',
  'Günlük düzenimde bugün neyi sadeleştirebilirim?',
  'Bugün bir ilişkide dengeyi nerede aramalıyım?',
  'Bugün duygularımı neden daha yoğun yaşayabilirim?',
  'Bugün yeni bir şey öğrenmek bana nasıl gelebilir?',
  'Bugün işimde hangi sorumluluğa odaklanabilirim?',
  'Bugün arkadaşlıklarımda hangi tema öne çıkıyor?',
  'Bugün sezgilerimle kaygılarımı nasıl ayırt edebilirim?',
];

export function prompts(sky: Sky, chart: Chart | null, page: number) {
  const moon = sky.moon,
    name = signs[moon.sign].name;
  const quarter = DateTime.fromISO(moon.nextQuarter.date, { zone }).setLocale('tr').toFormat('d MMMM');
  const transit = chart ? personalTransits(chart, sky)[0] : undefined;
  const weekday = DateTime.fromISO(sky.start, { zone }).weekday;
  const areas = [
    'ilişkilerimde',
    'iş hayatımda',
    'sosyal çevremde',
    'yaratıcılığımda',
    'günlük düzenimde',
    'özel hayatımda',
    'aile ilişkilerimde',
  ];
  const list = [
    'Ay şu an ' + name + ' burcunda. Bu beni nasıl etkileyebilir?',
    transit
      ? 'Bugün ' +
        transit.transit +
        ' ile doğum haritamdaki ' +
        transit.natal +
        ' arasında nasıl bir etki var?'
      : themes[moon.sign],
    'Bugün ' + areas[weekday - 1] + ' ne öne çıkıyor?',
    quarter + ' · ' + moon.nextQuarter.name + ' için nasıl hazırlanabilirim?',
    chart
      ? 'Haritama göre ilişkilerde nasıl yakınlık kuruyorum?'
      : 'Bugünün gökyüzü ilişkiler açısından nasıl?',
    'Bugün hangi konularda acele etmemek iyi olabilir?',
  ];
  return list.slice((page % 2) * 3, (page % 2) * 3 + 3);
}

const byTopic: Record<AssistantTopic['kind'], string[]> = {
  event: [
    'Bu olay haritamda hangi konuyu öne çıkarıyor?',
    'Bu dönemin ilişkilerime nasıl bir yansıması olabilir?',
    'Bu gökyüzü olayını günlük hayatımda nasıl değerlendirebilirim?',
  ],
  life: [
    'Bu dönemi günlük hayatımda nasıl değerlendirebilirim?',
    'Önümdeki geçişlerde en çok neye dikkat etmeliyim?',
    'Bu yorumun güçlü ve zorlayıcı yanlarını özetler misin?',
  ],
  tarot: [
    'Bu kartların birbiriyle bağlantısını derinleştirir misin?',
    'Bu açılımda gözden kaçırmamam gereken mesaj ne?',
    'Ters veya zorlayıcı görünen kartı nasıl yapıcı okuyabilirim?',
  ],
  compatibility: [
    'En akıcı alanımızla en dikkat isteyen alanımızı nasıl dengeleyebiliriz?',
    'Bu uyum özetine göre iletişimde nelere dikkat etmeliyim?',
    'Zorlayıcı açıları ilişkide nasıl fırsata çevirebiliriz?',
  ],
  home: [
    'Bu özetin ana temasını bugün somut olarak nasıl uygulayabilirim?',
    'Bu dönemde hangi konuyu önceliklendirmem iyi olur?',
    'Gökyüzündeki açılar bu özeti nasıl şekillendiriyor?',
  ],
  sign: [
    'Bu yorumu günlük kararlarıma nasıl uyarlayabilirim?',
    'İlişki ve iş dengesinde bugün hangi adım öne çıkıyor?',
    'Bu burç yorumunun gökyüzü dayanağı nedir?',
  ],
  transits: [
    'Bugünkü en güçlü transit beni pratikte nasıl etkiler?',
    'Zorlayıcı geçişlerde nasıl daha dengeli hareket edebilirim?',
    'Bu transitleri hafta içine nasıl yayabilirim?',
  ],
  astrocartography: [
    'Bu şehirdeki gezegen hatları günlük yaşamımı nasıl etkileyebilir?',
    'Bu yerde ilişkiler mi yoksa kariyer teması mı öne çıkıyor?',
    'Relokasyon yükseleni bana nasıl bir yaklaşım kazandırır?',
  ],
  chart: [
    'Haritamdaki en belirgin güçlü yön ve kör nokta hangisi?',
    'Güneş, Ay ve yükselenim birbirini nasıl destekliyor?',
    'Element dengem karar alma tarzımı nasıl etkiliyor?',
  ],
};

export function topicPrompts(topic: AssistantTopic | null) {
  return topic ? byTopic[topic.kind] : [];
}

export function currentSky(time: Date) {
  return skyFor('daily', time);
}

export function dateStamp(time: Date) {
  return DateTime.fromJSDate(time, { zone }).toFormat('yyyy-MM-dd HH:mm');
}
