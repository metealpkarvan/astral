import test from 'node:test';
import assert from 'node:assert/strict';
import { dasha, lifeTimeline, range } from '../lib/life-timeline.ts';
import { systems } from '../lib/life-systems.ts';
import { answerReading, letter, areaGuide } from '../lib/life-guide.ts';
import { authDestination } from '../lib/navigation.ts';

const profile = {
  firstName: 'Demo',
  birthDate: '1996-03-14',
  birthTime: '08:30',
  latitude: 51.51,
  longitude: -0.12,
  timezone: 'Europe/London',
};
const now = Date.parse('2026-12-24T12:00Z');
const r = lifeTimeline(profile, now);
test('birth report has the expected seven calendar signatures and six upcoming years', () => {
  const data = systems(profile, r);
  assert.deepEqual(
    data.list.map((x) => x.title),
    [
      'Güneş Balık · Ay Oğlak · Yükselen Boğa',
      'Güneş Balık · Ay Yay · Yükselen Boğa',
      'Yang Metal · Fare yılı',
      '4. yıldız · Yeşil Ağaç',
      'Yaşam yolu 6 · Doğum günü 5',
      '1 Ix · Jaguar',
      'Fare · Batı',
    ],
  );
  assert.equal(data.years.length, 6);
  assert.equal(data.years[0].year, 2027);
  assert.equal(data.years[0].votes.length, 5);
  assert.equal(authDestination('/#reading'), 'reading');
  assert.equal(r.boundaries.find((b) => b.system === 'Vedik').direction, -1);
  assert.equal(r.boundaries.find((b) => b.system === 'Batı').direction, 1);
  assert.ok(!r.windows.filter((w) => w.start < Date.parse('2001')).some((w) => w.text.includes('İşinde')));
});
test('dasha subperiods partition the full sequence and preserve the partial first period', () => {
  const year = 365.25 * 86400000;
  const periods = dasha(0, 0, 120 * year);
  assert.equal(periods.length, 81);
  assert.equal(periods.at(-1).end, 120 * year);
  assert.equal(periods[0].end, (7 * 7 * year) / 120);
  assert.equal(dasha(0, 360 / 54, 8 * year).find((s) => s.major === 1).start, 3.5 * year);
  for (let i = 1; i < r.periods.length; i++)
    assert.ok(Math.abs(r.periods[i].start - r.periods[i - 1].end) < 1);
  assert.ok(r.current.start <= now && r.current.end > now);
  assert.ok(r.windows.some((w) => w.kind === 'dönüş'));
  assert.ok(r.windows.every((w) => w.end > w.start && w.start >= r.birth && range(w)));
});
test('no birth time keeps time-dependent predictions out of both systems and timelines', () => {
  const p = { ...profile, birthTime: null };
  const reading = lifeTimeline(p, now);
  assert.equal(reading.periods.length, 0);
  assert.equal(reading.vedic.asc, null);
  assert.ok(reading.windows.every((w) => !w.source.includes('Sade Sati')));
  assert.equal(systems(p, reading).years[0].votes.length, 4);
  assert.ok(!systems(p, reading).list[0].title.includes('Ay '));
});
test('year boundaries in dated questions and letters', () => {
  assert.match(answerReading(r, '1990 nasıl geçti?', [0, 1]), /dışında/);
  assert.match(
    answerReading(
      r,
      '2030 yılında ne var?',
      Array.from({ length: 13 }, (_, i) => i),
    ),
    /20(29|30|31)/,
  );
  assert.match(letter(r.chart, now, 'week')[0], /28 Aralık – 3 Ocak 2027/);
  assert.match(letter(r.chart, now, 'month')[0], /1 Ocak – 31 Ocak 2027/);
});

test('Myanmar Wednesday without a time keeps both possibilities out of the shared themes', () => {
  const p = { ...profile, birthDate: '1996-03-13', birthTime: null };
  const data = systems(p, lifeTimeline(p, now));
  assert.match(data.list[6].title, /İki olası/);
  assert.ok(!data.groups.some((g) => g.members.includes('Myanmar')));
});

test('every life area has its own interpretation even when placements overlap', () => {
  for (let sign = 0; sign < 12; sign++) {
    const shared = { ...r, chart: { ...r.chart, positions: r.chart.positions.map((p) => ({ ...p, sign })) } };
    const summaries = Array.from({ length: 13 }, (_, i) => areaGuide(shared, i).intro);
    assert.equal(new Set(summaries).size, 13);
    assert.ok(summaries.every(Boolean));
  }
});
