import { wrappedSong } from '../lib/wrapped-song.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildWrapped } from '../lib/wrapped.ts';
import { calculateChart } from '../lib/astrology.ts';
import { eventTime, eventRange, isMajor } from '../lib/sky-events.ts';
import { eventReading } from '../lib/event-reading.ts';
import { calendarFile } from '../lib/event-calendar.ts';
import { authDestination, viewFromHash } from '../lib/navigation.ts';

const base = {
  birthDate: '1996-03-14',
  birthTime: '08:30',
  latitude: 51.51,
  longitude: -0.12,
  timezone: 'Europe/London',
};
const chart = calculateChart(base);
const r = buildWrapped(chart);

test('Wrapped uses a single closest contact per major Istanbul event and preserves tied peaks', () => {
  const events = eventRange(Date.UTC(2026, 0, 15), 0, 11).filter(isMajor);
  const hits = events.filter((e) => eventReading(e, chart).aspect);
  assert.equal(r.scanned, events.length);
  assert.equal(r.total, hits.length);
  assert.equal(r.count, hits.filter((e) => eventReading(e, chart).aspect.name === r.planet).length);
  assert.equal(
    r.months.reduce((a, b) => a + b, 0),
    r.total,
  );
  assert.equal(r.peakCount, Math.max(...r.months));
  assert.equal(r.peakMonths.length, r.months.filter((n) => n === r.peakCount).length);
  assert.deepEqual(r, buildWrapped(chart));
});

test('2027 calendar includes three distinct, ordered events and omits private profile fields', () => {
  const { dates } = r.future;
  assert.equal(dates.length, 3);
  dates.forEach(({ event, aspect, tip }, i) => {
    assert.equal(eventTime(event.at).year, 2027);
    assert.ok(aspect && aspect.orb <= 3 && tip);
    if (i) assert.ok(event.at - dates[i - 1].event.at >= 31 * 86400000);
  });
  const ics = calendarFile(
    dates.map((d) => d.event),
    Date.UTC(2026, 11, 25),
  );
  assert.equal(ics.match(/BEGIN:VEVENT/g).length, 3);
  assert.ok(!ics.includes(base.birthDate) && !ics.includes(base.timezone));
});

test('birth profiles change the story, unknown hour ignores the natal Moon, ascendant and houses', () => {
  const other = buildWrapped(calculateChart({ ...base, birthDate: '2001-07-19' }));
  assert.notDeepEqual(r.months, other.months);
  assert.notDeepEqual(
    r.future.dates.map((d) => d.date),
    other.future.dates.map((d) => d.date),
  );
  const unknown = calculateChart({ ...base, birthTime: null });
  const result = buildWrapped(unknown);
  assert.equal(result.sky.length, 1);
  assert.deepEqual(
    result,
    buildWrapped({
      ...unknown,
      ascendant: 78,
      positions: unknown.positions.map((p) => (p.name === 'Ay' ? { ...p, longitude: 170 } : p)),
    }),
  );
  assert.ok(!['Yükselen', 'Ay'].includes(result.planet));
});

test('Wrapped works as a guest deep link and a login return destination', () => {
  assert.equal(viewFromHash('#wrapped'), 'wrapped');
  assert.equal(authDestination('/#wrapped'), 'wrapped');
});

test('the leaderboard accounts for each highlighted event exactly once and agrees with the story', () => {
  const entries = r.rankings.flatMap((row) => row.dates);
  assert.equal(entries.length, r.total);
  assert.equal(new Set(entries.map((m) => m.event.id)).size, r.total);
  assert.equal(r.rankings[0].point, r.planet);
  assert.equal(r.rankings[0].count, r.count);
  assert.equal(
    r.areas.reduce((n, area) => n + area.count, 0),
    r.total,
  );
  for (const [i, row] of r.rankings.entries()) {
    assert.equal(row.count, row.dates.length);
    assert.ok(row.sign && row.theme);
    assert.ok(row.dates.every((m) => m.aspect.name === row.point && m.personal));
    if (i) {
      const prev = r.rankings[i - 1];
      assert.ok(prev.count >= row.count);
      if (prev.count === row.count) assert.ok(prev.dates[0].rank >= row.dates[0].rank);
    }
  }
  assert.equal(r.future.areas[0].outlook, r.future.summary);
});

test('unknown hour never introduces lunar or rising placements in the extended rankings', () => {
  const result = buildWrapped(calculateChart({ ...base, birthTime: null }));
  assert.ok(result.rankings.every((row) => !['Ay', 'Yükselen'].includes(row.point)));
});

test('song recommendation uses the same leading placement as the story without sending profile data', () => {
  assert.deepEqual(r.song, wrappedSong(chart.positions[0].sign, r.planet));
  const url = new URL(r.song.spotify);
  assert.equal(url.origin, 'https://open.spotify.com');
  assert.equal(decodeURIComponent(url.pathname), '/search/' + r.song.artist + ' ' + r.song.title);
  assert.equal(url.search, '');
  assert.equal(url.hash, '');
});

test('all sign and placement combinations produce a short note and matching song', () => {
  const notes = new Set();
  const songs = new Set();
  for (const point of ['Güneş', 'Ay', 'Merkür', 'Venüs', 'Mars', 'Jüpiter', 'Satürn', 'Yükselen']) {
    for (let sign = 0; sign < 12; sign++) {
      const { artist, title, reason, note } = wrappedSong(sign, point);
      assert.ok(artist && title && reason && note.length <= 160 && !note.includes('undefined'));
      notes.add(note);
      songs.add(title);
    }
  }
  assert.equal(notes.size, 96);
  assert.equal(songs.size, 16);
});
