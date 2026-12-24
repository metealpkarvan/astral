import { eventRange, isMajor, type SkyEvent } from './sky-events';
import { signs } from './astrology';
const utc = (t: number) =>
  new Date(t)
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}Z$/, 'Z');
function escape(value: string) {
  return value.replace(/([\\,;])/g, '\\$1').replace(/\n/g, '\\n');
}
function fold(line: string) {
  let result = '',
    size = 0;
  const encoder = new TextEncoder();
  for (const c of line) {
    const length = encoder.encode(c).length;
    if (size + length > 75) {
      result += '\r\n ';
      size = 1;
    }
    result += c;
    size += length;
  }
  return result;
}
export function calendarFile(events: SkyEvent[], now: number) {
  const rows = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Astral//Gokyuzu//TR',
    'CALSCALE:GREGORIAN',
    'X-WR-CALNAME:Astral · Gökyüzü',
    'X-WR-TIMEZONE:Europe/Istanbul',
    'REFRESH-INTERVAL;VALUE=DURATION:P1D',
    'X-PUBLISHED-TTL:P1D',
  ];
  for (const e of events) {
    const link = 'https://astral-inky.vercel.app/?olay=' + encodeURIComponent(e.id) + '#discover';
    const detail = ['solar', 'lunar'].includes(e.kind)
      ? 'Dünya genelinde tutulmanın en güçlü anı. Bulunduğun yerden görünmeyebilir. '
      : '';
    rows.push(
      'BEGIN:VEVENT',
      'UID:' + e.id + '@astral-inky.vercel.app',
      'DTSTAMP:' + utc(now),
      'DTSTART:' + utc(e.at),
      'DTEND:' + utc(e.at + 900000),
      'TRANSP:TRANSPARENT',
      'SUMMARY:' + escape(e.title),
      'DESCRIPTION:' +
        escape(detail + e.body + ' · ' + signs[e.sign].name + '\nKişisel yorumunu Astral’da aç\n' + link),
      'URL:' + link,
      'END:VEVENT',
    );
  }
  return [...rows, 'END:VCALENDAR', ''].map(fold).join('\r\n');
}
export function rollingCalendar(now: number) {
  return calendarFile(eventRange(now, -1, 12).filter(isMajor), now);
}
