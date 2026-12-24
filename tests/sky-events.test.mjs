import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculateChart } from '../lib/astrology.ts';
import { eventRange, eventTime, eventsInMonth, highlightedEvent } from '../lib/sky-events.ts';
import { eventReading } from '../lib/event-reading.ts';
import { rollingCalendar } from '../lib/event-calendar.ts';

const december = eventsInMonth('2026-12');
const full = december.find((e) => e.kind === 'full');
const london = {
  birthDate: '1996-03-14',
  birthTime: '08:30',
  latitude: 51.51,
  longitude: -0.12,
  timezone: 'Europe/London',
};
test('December full moon matches USNO to two minutes and falls in tropical Cancer', () => {
  assert.ok(Math.abs(full.at - Date.parse('2026-12-24T01:28:00Z')) < 120000);
  assert.equal(eventTime(full.at).toFormat('dd HH:mm'), '24 04:28');
  assert.equal(full.sign, 3);
  assert.equal(december.find((e) => e.kind === 'season').sign, 9);
  assert.equal(december.find((e) => e.kind === 'retro').body, 'Jüpiter');
});
test('the featured event advances across Istanbul midnight without a manually assigned date', () => {
  const list = eventRange(full.at);
  const feature = (t) => highlightedEvent(list, Date.parse(t));
  assert.equal(feature('2026-12-24T21:10Z').id, full.id);
  assert.equal(feature('2026-12-25T20:59Z').id, full.id);
  assert.equal(feature('2026-12-25T21:00Z').kind, 'last');
  assert.equal(eventTime(feature('2026-12-31T23:00Z').at).year, 2027);
});
test('eclipses replace the corresponding new/full moon and use the local date of global maximum', () => {
  const feb = eventsInMonth('2027-02');
  assert.equal(feb.filter((x) => ['new', 'full'].includes(x.kind)).length, 0);
  assert.equal(eventTime(feb.find((x) => x.kind === 'solar').at).day, 6);
  assert.equal(eventTime(feb.find((x) => x.kind === 'lunar').at).day, 21);
  assert.equal(feb.find((x) => x.kind === 'lunar').body, 'Ay');
  assert.equal(feb.find((x) => x.kind === 'solar').body, 'Güneş');
});
test('calendar generates future years, no duplicate times, four season changes and both directions', () => {
  const events = eventRange(Date.parse('2029-01-04'), 0, 11);
  assert.equal(events.filter((e) => e.kind === 'season').length, 4);
  assert.equal(events.filter((e) => e.kind === 'ingress').length, 8);
  assert.ok(events.some((e) => e.kind === 'direct' && e.body === 'Merkür'));
  assert.ok(events.some((e) => e.kind === 'retro' && e.body === 'Merkür'));
  assert.ok(events.every((e, i) => !i || e.at > events[i - 1].at));
  assert.equal(new Set(events.map((e) => e.id)).size, events.length);
});
test('birth time and chart change the reading, unknown time excludes houses and lunar contacts', () => {
  const a = eventReading(full, calculateChart(london)),
    b = eventReading(full, calculateChart({ ...london, birthTime: '18:45' }));
  assert.notEqual(a.house, b.house);
  assert.notEqual(a.personal, b.personal);
  const partial = calculateChart({ ...london, birthTime: null });
  for (const e of december) {
    const r = eventReading(e, partial);
    assert.equal(r.house, null);
    assert.ok(!['Ay', 'Yükselen'].includes(r.aspect?.name));
    assert.ok(r.personal && !r.personal.includes('undefined'));
  }
  assert.equal(eventReading(full, null).personal, '');
});
test('public subscription has stable ids, UTF-8 line folding, UTC instants and deep links', () => {
  const file = rollingCalendar(full.at);
  assert.ok(file.split('\r\n').every((s) => Buffer.byteLength(s) <= 75));
  const raw = file.replaceAll('\r\n ', '');
  assert.match(raw, /DTSTART:20261224T0128\d\dZ/);
  assert.ok(raw.includes('https://astral-inky.vercel.app/?olay=full-ay-20261224#discover'));
  assert.ok(raw.includes('UID:full-ay-20261224@astral-inky.vercel.app'));
  assert.ok(!raw.includes('Yükselen'));
  assert.ok(raw.includes('202712'));
});
