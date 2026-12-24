import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  assistantRequest,
  chartSummary,
  currentSky,
  skyContext,
  prompts,
  topicPrompts,
} from '../lib/assistant.ts';
import {
  astroCityTopic,
  compatibilityTopic,
  homeSummaryTopic,
  lifeAreaTopic,
  lifePeriodTopic,
  lifeSummaryTopic,
  lifeSystemsTopic,
  natalChartTopic,
  signDetailTopic,
  tarotTopic,
  transitsTopic,
} from '../lib/assistant-bridge.ts';
import { calculateChart, signReading } from '../lib/astrology.ts';
import { astroLines, relocatedAngles } from '../lib/astrocartography.ts';
import { dailyGuide } from '../lib/daily-guide.ts';
import { areaGuide } from '../lib/life-guide.ts';
import { systems } from '../lib/life-systems.ts';
import { lifeTimeline, range, topics } from '../lib/life-timeline.ts';
import { compareCharts } from '../lib/synastry.ts';
import { readableTarot } from '../lib/tarot-reading.ts';

const profile = {
  firstName: 'TestAd',
  lastName: 'TestSoyad',
  birthDate: '1996-03-14',
  birthTime: '08:30',
  latitude: 51.51,
  longitude: -0.12,
  timezone: 'Europe/London',
};
const partnerProfile = {
  firstName: 'GizliPartnerAd',
  lastName: 'GizliPartnerSoyad',
  birthDate: '1994-11-02',
  birthTime: '14:15',
  latitude: 41.01,
  longitude: 28.97,
  timezone: 'Europe/Istanbul',
};
const nowDate = new Date('2026-12-23T21:01:00Z');
const sky = currentSky(nowDate);
const chart = calculateChart(profile);
const partnerChart = calculateChart(partnerProfile);
const summary = chartSummary(chart, sky);
const input = { adult: true, question: 'Bugün nasıl?', history: [], chart: summary };

test('assistant shares only placements, degrees, retrogrades, orbs and aspects, without personal data', () => {
  const payload = assistantRequest.parse(input);
  const details = skyContext(sky, payload.chart, nowDate);
  assert.equal(details.tarih, '2026-12-24');
  assert.equal(details.saat, '00:01');
  assert.equal(details.harita.yukselen, 'Boğa');
  assert.ok(details.harita.yukselenDerece.endsWith('°'));
  assert.ok(details.harita.tepeNoktasiMC);
  assert.equal(details.harita.dogumSaatiBilinmiyor, false);
  assert.ok(details.harita.yerlesimler.some(([p, s, d, h, r]) => p === 'Güneş' && s === 'Balık' && d.endsWith('°') && Number.isInteger(h) && (r === 'R' || r === 'ileri')));
  assert.ok(details.harita.elementDengesi);
  assert.equal(Object.values(details.harita.elementDengesi).reduce((a, b) => a + b, 0), 7);
  assert.ok(details.harita.dogumAcilari.length);
  assert.ok(details.harita.bugunTransitVeDogum.length);
  assert.equal(details.yaklasanAyEvreleri.length, 2);
  assert.ok(details.suAnkiGezegenler.length >= 10);
  assert.ok(Array.isArray(details.retrolar));
  assert.ok(Array.isArray(details.gokyuzuAcilari));
  assert.equal(details.ay.aydinlanmaYuzde >= 0 && details.ay.aydinlanmaYuzde <= 100, true);
  assert.ok(details.ay.transitEv >= 1 && details.ay.transitEv <= 12);
  assert.equal(details.tartismaBaglami, null);
  for (const unsafe of Object.values(profile))
    assert.ok(!JSON.stringify(details.harita).includes(String(unsafe)));
  assert.equal(skyContext(sky, null, nowDate).harita, null);
});

test('missing time excludes ascendant, mc, moon, houses and transit houses from shared data', () => {
  const unknown = chartSummary(calculateChart({ ...profile, birthTime: null }), sky);
  const details = skyContext(sky, unknown, nowDate);
  const data = details.harita;
  assert.equal(data.yukselen, null);
  assert.equal(data.yukselenDerece, null);
  assert.equal(data.tepeNoktasiMC, null);
  assert.equal(data.dogumSaatiBilinmiyor, true);
  assert.ok(data.yerlesimler.every(([p, , , h]) => p !== 'Ay' && h === null));
  assert.ok(data.bugunTransitVeDogum.every(([, p]) => p !== 'Ay'));
  assert.ok(data.dogumAcilari.every(([a, b]) => a !== 'Ay' && b !== 'Ay'));
  assert.equal(details.ay.transitEv, null);
  assert.ok(details.suAnkiGezegenler.every(([, , , , h]) => h === null));
});

test('suggestions change with date, chart, refresh button and active topic', () => {
  const suggestions = prompts(sky, chart, 0);
  assert.equal(suggestions.length, 3);
  assert.notDeepEqual(suggestions, prompts(sky, null, 0));
  assert.notDeepEqual(suggestions, prompts(currentSky(new Date('2026-12-24T21:01:00Z')), chart, 0));
  assert.equal(new Set([...suggestions, ...prompts(sky, chart, 1)]).size, 6);
  for (const kind of ['life', 'tarot', 'compatibility', 'home', 'sign', 'transits', 'astrocartography', 'chart']) {
    assert.equal(topicPrompts({ kind, title: 'T', summary: 'S' }).length, 3);
  }
});

test('requires age confirmation, bounded questions, history, topic and numeric chart fields', () => {
  const validTopic = { kind: 'life', title: 'Yaşam Rehberi', summary: 'Özet' };
  assert.equal(assistantRequest.safeParse({ ...input, topic: validTopic }).success, true);
  assert.equal(
    assistantRequest.safeParse({ ...input, history: Array(6).fill({ q: 'a', a: 'b' }) }).success,
    true,
  );
  assert.equal(
    skyContext(sky, null, nowDate, validTopic).tartismaBaglami?.baslik,
    'Yaşam Rehberi',
  );
  for (const invalid of [
    { adult: false },
    { question: ' ' },
    { question: 'x'.repeat(801) },
    { history: Array(7).fill({ q: 'a', a: 'b' }) },
    { chart: { ...summary, rising: 20 } },
    { chart: { ...summary, birthDate: '2000-01-01' } },
    { topic: { kind: 'unknown', title: 'T', summary: 'S' } },
    { topic: { kind: 'life', title: 'T', summary: 'x'.repeat(2501) } },
  ]) {
    assert.equal(assistantRequest.safeParse({ ...input, ...invalid }).success, false);
  }
});

test('context bridge builders stay bounded and exclude personal and partner identifying fields', () => {
  const reading = lifeTimeline(profile, nowDate.getTime());
  const visible = [0, 1, 2, 3, 4, 5, 7, 8, 9, 10, 11];
  const lifeT = lifeSummaryTopic(reading, visible, { focus: 'İş değişimi', localAnswer: 'Test yanıt' });
  const firstWindow = reading.windows[0];
  const periodT = lifePeriodTopic(topics[firstWindow.topic][0], range(firstWindow), firstWindow.source, firstWindow.text, reading, visible);
  const areaT = lifeAreaTopic(topics[9][0], areaGuide(reading, 9));
  const sysT = lifeSystemsTopic(systems(profile, reading));
  const draws = [{ id: 0, reversed: false }, { id: 1, reversed: true }, { id: 2, reversed: false }];
  const tarotT = tarotTopic(draws, 'love', readableTarot(draws, 'love'), 'İlişkimde denge');
  const compT = compatibilityTopic(compareCharts(chart, partnerChart));
  const homeT = homeSummaryTopic('daily', sky, dailyGuide(sky, chart));
  const signT = signDetailTopic(0, 'daily', sky, signReading(0, sky));
  const transT = transitsTopic(chart, sky);
  const natalT = natalChartTopic(chart);
  const city = { name: 'Paris', country: 'Fransa', latitude: 48.85, longitude: 2.35 };
  const cityT = astroCityTopic(city.name, city.country, [{ line: astroLines(chart)[0], distance: 120 }], 300, relocatedAngles(chart, city));

  for (const built of [lifeT, periodT, areaT, sysT, tarotT, compT, homeT, signT, transT, natalT, cityT]) {
    assert.ok(built.title.length > 0 && built.title.length <= 120);
    assert.ok(built.summary.length > 0 && built.summary.length <= 2400);
    assert.equal(assistantRequest.safeParse({ ...input, topic: built }).success, true);
    const serialized = JSON.stringify(built);
    for (const secret of [
      profile.firstName,
      profile.lastName,
      profile.birthDate,
      profile.birthTime,
      partnerProfile.firstName,
      partnerProfile.lastName,
      partnerProfile.birthDate,
      partnerProfile.birthTime,
    ]) {
      assert.ok(!serialized.includes(secret), `Found unsafe value ${secret} in ${built.title}`);
    }
  }
});
