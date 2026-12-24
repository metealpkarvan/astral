import { test } from 'node:test';
import assert from 'node:assert/strict';
import { assistantRequest, chartSummary, currentSky, skyContext, prompts } from '../lib/assistant.ts';
import { calculateChart } from '../lib/astrology.ts';

const profile = {
  firstName: 'TestAd',
  lastName: 'TestSoyad',
  birthDate: '1996-03-14',
  birthTime: '08:30',
  latitude: 51.51,
  longitude: -0.12,
  timezone: 'Europe/London',
};
const sky = currentSky(new Date('2026-12-23T21:01:00Z'));
const chart = calculateChart(profile);
const summary = chartSummary(chart, sky);
const input = { adult: true, question: 'Bugün nasıl?', history: [], chart: summary };

test('assistant shares only placements and aspects, without personal or precise birth data', () => {
  const payload = assistantRequest.parse(input);
  const details = skyContext(sky, payload.chart);
  assert.equal(details.tarih, '2026-12-24');
  assert.equal(details.harita.yukselen, 'Boğa');
  assert.ok(details.harita.yerlesimler.some(([p, s]) => p === 'Güneş' && s === 'Balık'));
  assert.ok(details.harita.dogumAcilari.length);
  assert.ok(details.harita.bugunTransitVeDogum.length);
  for (const unsafe of Object.values(profile))
    assert.ok(!JSON.stringify(details.harita).includes(String(unsafe)));
  assert.equal(skyContext(sky, null).harita, null);
});
test('missing time excludes ascendant, moon and all house numbers from shared data', () => {
  const data = skyContext(sky, chartSummary(calculateChart({ ...profile, birthTime: null }), sky)).harita;
  assert.equal(data.yukselen, null);
  assert.ok(data.yerlesimler.every(([p, , h]) => p !== 'Ay' && h === null));
  assert.ok(data.bugunTransitVeDogum.every(([, p]) => p !== 'Ay'));
  assert.ok(data.dogumAcilari.every(([a, b]) => a !== 'Ay' && b !== 'Ay'));
});
test('suggestions change with date, chart and refresh button', () => {
  const suggestions = prompts(sky, chart, 0);
  assert.equal(suggestions.length, 3);
  assert.notDeepEqual(suggestions, prompts(sky, null, 0));
  assert.notDeepEqual(suggestions, prompts(currentSky(new Date('2026-12-24T21:01:00Z')), chart, 0));
  assert.equal(new Set([...suggestions, ...prompts(sky, chart, 1)]).size, 6);
});
test('requires age confirmation, bounded questions, history and numeric chart fields', () => {
  for (const invalid of [
    { adult: false },
    { question: ' ' },
    { question: 'x'.repeat(601) },
    { history: Array(4).fill({ q: 'a', a: 'b' }) },
    { chart: { ...summary, rising: 20 } },
    { chart: { ...summary, birthDate: '2000-01-01' } },
  ]) {
    assert.equal(assistantRequest.safeParse({ ...input, ...invalid }).success, false);
  }
});
