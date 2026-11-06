import test from 'node:test';
import assert from 'node:assert/strict';
import { interpretTarot, readableTarot } from '../lib/tarot-reading.ts';

test('older saved wording upgrades without changing the cards, order, orientation or stored snapshot', () => {
  for (const topic of ['general', 'love', 'career']) {
    for (const draws of [[{id:2,reversed:false}], [{id:4,reversed:true},{id:18,reversed:false},{id:55,reversed:true}]]) {
      const saved = {...interpretTarot(draws, topic),version:1,summary:'Eski yorum',action:'Eski öneri'};
      const before = structuredClone(saved), originalDraws = structuredClone(draws);
      const result = readableTarot(draws, topic, saved);
      assert.equal(result.version, 2);
      assert.deepEqual(result.cards.map(c=>({name:c.name,position:c.position,reversed:c.reversed})),
        saved.cards.map(c=>({name:c.name,position:c.position,reversed:c.reversed})));
      assert.notEqual(result.summary, saved.summary);
      assert.deepEqual(saved, before);
      assert.deepEqual(draws, originalDraws);
    }
  }
});

test('current saved interpretations stay unchanged when displayed again', () => {
  const draws = [{id:18,reversed:false}];
  const saved = interpretTarot(draws,'love');
  assert.equal(readableTarot(draws,'love',saved), saved);
});
