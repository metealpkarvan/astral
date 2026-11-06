import test from 'node:test';
import assert from 'node:assert/strict';
import {tarotDeck} from '../lib/tarot.ts';
import {interpretTarot} from '../lib/tarot-reading.ts';
import {tarotDay} from '../lib/tarot-service.ts';

test('all 78 unique cards have distinct upright and reversed readings',()=>{
 assert.equal(tarotDeck.length,78);assert.equal(new Set(tarotDeck.map(c=>c.id)).size,78);
 for(const card of tarotDeck){
  const upright=interpretTarot([{id:card.id,reversed:false}],'general');
  const reversed=interpretTarot([{id:card.id,reversed:true}],'general');
  assert.equal(upright.cards[0].meaning,card.upright);assert.equal(reversed.cards[0].meaning,card.reversed);
  assert.notEqual(upright.cards[0].meaning,reversed.cards[0].meaning);
 }
});
test('position, topic, orientation and repeated suits change the whole spread',()=>{
 const draws=[{id:36,reversed:false},{id:37,reversed:true},{id:19,reversed:false}];
 const love=interpretTarot(draws,'love'),career=interpretTarot(draws,'career');
 assert.deepEqual(love.cards.map(c=>c.position),['Geçmiş','Şimdi','Olasılıklar']);
 assert.notDeepEqual(love.cards.map(c=>c.context),career.cards.map(c=>c.context));
 assert.notEqual(love.summary,interpretTarot([draws[1],draws[0],draws[2]],'love').summary);
 assert.ok(love.connections.some(c=>c.includes('Kupa')));assert.ok(love.connections.some(c=>/ters/iu.test(c)));
 assert.notEqual(love.cards[1].meaning,interpretTarot(draws.map(d=>({...d,reversed:false})),'love').cards[1].meaning);
 assert.throws(()=>interpretTarot([draws[0],draws[0],draws[2]],'general'));
});
test('daily allowance changes at Istanbul midnight, independently of UTC or device timezone',()=>{
 assert.equal(tarotDay(new Date('2026-10-10T20:59:59Z')).day,'2026-10-10');
 assert.equal(tarotDay(new Date('2026-10-10T21:00:00Z')).day,'2026-10-11');
 assert.equal(tarotDay(new Date('2026-10-10T10:00:00Z')).end,'2026-10-10T21:00:00.000Z');
});
