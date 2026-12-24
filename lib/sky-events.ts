import * as A from 'astronomy-engine';
import { DateTime } from 'luxon';
import { mod, signs, zodiac } from './astrology';

export const eventZone = 'Europe/Istanbul';
export const eventTime = (ms: number) => DateTime.fromMillis(ms, { zone: eventZone, locale: 'tr' });
const day = 86400000;
export type EventKind =
  | 'new'
  | 'full'
  | 'first'
  | 'last'
  | 'solar'
  | 'lunar'
  | 'season'
  | 'ingress'
  | 'retro'
  | 'direct';
export type SkyEvent = {
  id: string;
  kind: EventKind;
  at: number;
  longitude: number;
  sign: number;
  title: string;
  body: string;
};
const planets = [
  [A.Body.Mercury, 'Merkür'],
  [A.Body.Venus, 'Venüs'],
  [A.Body.Mars, 'Mars'],
  [A.Body.Jupiter, 'Jüpiter'],
  [A.Body.Saturn, 'Satürn'],
] as const;
const months = new Map<string, SkyEvent[]>();
const longitude = (body: A.Body, at: number) => A.Ecliptic(A.GeoVector(body, new Date(at), true)).elon;
const motion = (body: A.Body, at: number) =>
  mod(longitude(body, at + 1800000) - longitude(body, at - 1800000) + 180) - 180;
const eclipseLabels = { total: 'Tam', annular: 'Halkalı', partial: 'Parçalı', penumbral: 'Yarı gölgeli' };

// Civil month boundaries always use Istanbul. No dates are hard-coded.
export function eventsInMonth(month: string) {
  const cached = months.get(month);
  if (cached) return cached;
  const start = DateTime.fromISO(month + '-01', { zone: eventZone });
  if (!start.isValid) throw new RangeError('Geçersiz ay');
  const from = start.toMillis(),
    until = start.plus({ months: 1 }).toMillis();
  const out: SkyEvent[] = [];
  function add(kind: EventKind, at: number, lon: number, body: string, title: string) {
    if (at < from || at >= until) return;
    out.push({
      kind,
      at,
      longitude: lon,
      body,
      title,
      sign: zodiac(lon).sign,
      id:
        kind +
        '-' +
        body
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .toLowerCase() +
        '-' +
        eventTime(at).toFormat('yyyyMMdd'),
    });
  }
  // Collapse eclipses and their coincident phases into a single event at global maximum.
  const cursor = new Date(from - day);
  const sunEclipse = A.SearchGlobalSolarEclipse(cursor);
  const moonEclipse = A.SearchLunarEclipse(cursor);
  const eclipses = [sunEclipse, moonEclipse];
  if (sunEclipse.peak.date.getTime() < from + 4 * day)
    eclipses.push(A.NextGlobalSolarEclipse(sunEclipse.peak));
  if (moonEclipse.peak.date.getTime() < from + 4 * day) eclipses.push(A.NextLunarEclipse(moonEclipse.peak));
  for (let i = 0; i < eclipses.length; i++) {
    const eclipse = eclipses[i],
      at = eclipse.peak.date.getTime();
    const solarEvent = 'distance' in eclipse;
    const body = solarEvent ? 'Güneş' : 'Ay';
    add(
      solarEvent ? 'solar' : 'lunar',
      at,
      longitude(solarEvent ? A.Body.Sun : A.Body.Moon, at),
      body,
      eclipseLabels[eclipse.kind] + ' ' + body + ' tutulması',
    );
  }
  for (let q = A.SearchMoonQuarter(cursor); q.time.date.getTime() < until; q = A.NextMoonQuarter(q)) {
    const at = q.time.date.getTime();
    if (eclipses.some((e) => Math.abs(e.peak.date.getTime() - at) < day / 2)) continue;
    const lon = longitude(A.Body.Moon, at);
    const kind = (['new', 'first', 'full', 'last'] as const)[q.quarter];
    const name = signs[zodiac(lon).sign].name;
    add(
      kind,
      at,
      lon,
      'Ay',
      name + ' burcunda ' + ['yeni ay', 'ilk dördün', 'dolunay', 'son dördün'][q.quarter],
    );
  }
  const solarSign = (start.month + 9) % 12;
  const solar = A.SearchSunLongitude(30 * solarSign, start.toJSDate(), 33);
  if (solar) {
    const season: Record<number, string> = {
      0: 'İlkbahar ekinoksu',
      3: 'Yaz gündönümü',
      6: 'Sonbahar ekinoksu',
      9: 'Kış gündönümü',
    };
    add(
      season[solarSign] ? 'season' : 'ingress',
      solar.date.getTime(),
      solarSign * 30,
      'Güneş',
      season[solarSign] || 'Güneş ' + signs[solarSign].name + ' burcuna geçiyor',
    );
  }
  // Station = a sign change in apparent geocentric longitude speed.
  // A two-day bracket is much shorter than even Mercury's retrograde.
  for (const [body, name] of planets) {
    let left = from,
      before = motion(body, left) < 0;
    while (left < until) {
      const right = Math.min(until, left + day * 2);
      const after = motion(body, right) < 0;
      if (before !== after) {
        let lo = left,
          hi = right;
        while (hi - lo > 1000) {
          const mid = Math.floor((lo + hi) / 2);
          if (motion(body, mid) < 0 === before) lo = mid;
          else hi = mid;
        }
        add(
          after ? 'retro' : 'direct',
          hi,
          longitude(body, hi),
          name,
          name + (after ? ' retrosu başlıyor' : ' retrosu bitiyor'),
        );
      }
      left = right;
      before = after;
    }
  }
  if (months.size >= 36) months.delete(months.keys().next().value!);
  months.set(
    month,
    out.sort((a, b) => a.at - b.at),
  );
  return out;
}

export function eventRange(now: number, first = -1, last = 1) {
  const month = eventTime(now).startOf('month');
  return Array.from({ length: last - first + 1 }, (_, i) =>
    eventsInMonth(month.plus({ months: first + i }).toFormat('yyyy-MM')),
  ).flat();
}
export function isMajor(e: SkyEvent) {
  return !['first', 'last', 'ingress'].includes(e.kind);
}
export function highlightedEvent(events: SkyEvent[], now: number) {
  const today = eventTime(now).startOf('day');
  const distance = (e: SkyEvent) => eventTime(e.at).startOf('day').diff(today, 'days').days;
  const weight = (e: SkyEvent) =>
    ['solar', 'lunar'].includes(e.kind) ? 3 : ['new', 'full'].includes(e.kind) ? 2 : isMajor(e) ? 1 : 0;
  const near = events.filter((e) => distance(e) === 0 || (weight(e) > 0 && Math.abs(distance(e)) <= 1));
  return (
    near.sort(
      (a, b) =>
        Number(distance(b) === 0) - Number(distance(a) === 0) ||
        weight(b) - weight(a) ||
        Math.abs(a.at - now) - Math.abs(b.at - now),
    )[0] ??
    events.find((e) => e.at >= now) ??
    events.at(-1)!
  );
}
