import { DateTime } from 'luxon';
import { z } from 'zod';
import { planets, signs, skyFor, zodiac, type Chart, type Sky } from './astrology';
import { personalTransits } from './transits';

const zone = 'Europe/Istanbul';
const signIndex = z.number().int().min(0).max(11);
const body = z
  .number()
  .int()
  .min(0)
  .max(planets.length - 1);
const aspect = z.enum(['kavuşum', 'altmışlık', 'kare', 'üçgen', 'karşıt']);
const snapshot = z
  .object({
    positions: z
      .array(z.tuple([body, signIndex, z.number().int().min(1).max(12).nullable()]))
      .max(planets.length),
    rising: signIndex.nullable(),
    transits: z.array(z.tuple([body, body, aspect])).max(6),
    aspects: z.array(z.tuple([body, body, aspect])).max(5),
  })
  .strict();

export const assistantRequest = z
  .object({
    adult: z.literal(true),
    question: z.string().trim().min(1).max(600),
    history: z.array(z.object({ q: z.string().max(600), a: z.string().max(1200) }).strict()).max(3),
    chart: snapshot.nullable(),
  })
  .strict();
export type AssistantRequest = z.infer<typeof assistantRequest>;
export function chartSummary(chart: Chart, sky: Sky) {
  const id = (name: string) => planets.findIndex((x) => x.name === name);
  return snapshot.parse({
    positions: chart.positions
      .filter((p) => !chart.unknownTime || p.name !== 'Ay')
      .map((p) => [id(p.name), p.sign, p.house]),
    rising: chart.ascendant === null ? null : zodiac(chart.ascendant).sign,
    transits: personalTransits(chart, sky).map((t) => [id(t.transit), id(t.natal), t.aspect]),
    aspects: chart.aspects
      .filter((a) => aspect.safeParse(a.name.toLocaleLowerCase('tr')).success)
      .slice(0, 5)
      .map((a) => [id(a.a), id(a.b), a.name.toLocaleLowerCase('tr')]),
  });
}
export function skyContext(sky: Sky, chart: AssistantRequest['chart']) {
  const describe = ([a, b, angle]: [number, number, string]) => [planets[a].name, planets[b].name, angle];
  return {
    tarih: sky.start.slice(0, 10),
    saatDilimi: zone,
    gunOrtasi: sky.positions.map((p) => [p.name, signs[p.sign].name, p.retrograde ? 'geri' : 'ileri']),
    ay: [sky.moon.name, signs[sky.moon.sign].name],
    sonrakiEvre: [
      sky.moon.nextQuarter.name,
      DateTime.fromISO(sky.moon.nextQuarter.date, { zone }).toISODate(),
    ],
    acilar: sky.aspects.map((a) => [a.a, a.b, a.name]),
    harita: chart
      ? {
          yukselen: chart.rising == null ? null : signs[chart.rising].name,
          yerlesimler: chart.positions.map(([i, s, h]) => [planets[i].name, signs[s].name, h]),
          dogumAcilari: chart.aspects.map(describe),
          bugunTransitVeDogum: chart.transits.map(describe),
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
export function currentSky(time: Date) {
  return skyFor('daily', time);
}
export function dateStamp(time: Date) {
  return DateTime.fromJSDate(time, { zone }).toFormat('yyyy-MM-dd HH:mm');
}
