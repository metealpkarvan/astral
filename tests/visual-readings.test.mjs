import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { calculateChart, skyFor } from '../lib/astrology.ts';
import { interpretTarot } from '../lib/tarot-reading.ts';
import { tarotDeck } from '../lib/tarot.ts';
import { TarotSpread } from '../app/tarot-spread.tsx';
import { ElementChart } from '../app/element-chart.tsx';
import { AspectTable, MoonCalendar } from '../app/sky-tables.tsx';
import { EnergyScore } from '../app/friend-compatibility.tsx';

const render = (component, props) => renderToStaticMarkup(createElement(component, props));

test('all 78 cards have a face, direction, and an accessible interpretation', () => {
  const art = new Set();
  for (const { id, name } of tarotDeck) {
    const draws = [{ id, reversed: id % 2 === 0 }];
    const reading = interpretTarot(draws, 'general');
    const html = render(TarotSpread, { draws, reading });
    const svg = html.match(/<svg.*?<\/svg>/s)[0];
    art.add(svg);
    assert.equal(svg.includes('rotate(180 56 90)'), draws[0].reversed);
    assert.ok(html.includes(name));
    assert.ok(html.includes(reading.cards[0].meaning.slice(0, 12).split("'")[0]));
    assert.doesNotMatch(svg, /undefined|NaN/);
  }
  assert.equal(art.size, 78);
});

test('element counts respect missing birth times and equal the chart totals', () => {
  for (const birthTime of [null, '16:22']) {
    const chart = calculateChart({
      birthDate: '1997-05-12',
      birthTime,
      timezone: 'Europe/Istanbul',
      longitude: 29,
      latitude: 41,
    });
    const html = render(ElementChart, { chart });
    assert.deepEqual(
      [...html.matchAll(/<b>(\d+)<\/b>/g)].map((m) => Number(m[1])),
      Object.values(chart.elements),
    );
    assert.equal(html.includes('Ay hesaba katılmadı'), !birthTime);
    assert.equal((html.match(/stroke-dasharray/g) || []).length, birthTime ? 7 : 6);
  }
});

test('lunar calendar includes the whole period and one selected day, including leap years', () => {
  for (const [period, count] of [
    ['weekly', 7],
    ['monthly', 29],
  ]) {
    const sky = skyFor(period, new Date('2028-02-29T12:00:00Z'));
    const html = render(MoonCalendar, { sky });
    assert.equal((html.match(/<button/g) || []).length, count);
    assert.equal((html.match(/aria-pressed="true"/g) || []).length, 1);
    assert.ok(html.includes('29 Şubat'));
    assert.doesNotMatch(html, /undefined|NaN/);
    const table = render(AspectTable, { items: sky.aspects });
    for (const a of sky.aspects) assert.ok(table.includes(a.orb.toFixed(2) + '°'));
  }
});

test('unscored and uncertain energy never become precise scores', () => {
  const html = render(EnergyScore, { value: null, summary: 'Eksik bilgi' });
  assert.doesNotMatch(html, /<svg|%0|%50/);
  const range = render(EnergyScore, {
    value: null,
    summary: 'Örnek',
    range: { min: 41, max: 68, scoredSamples: 9, totalSamples: 12 },
  });
  assert.match(range, /~%41–68/);
  assert.match(range, /12 olası saatten 9/);
});
