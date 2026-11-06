import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as Astronomy from 'astronomy-engine';
import {anglesAt,calculateChart,mod,positionsAt,skyFor} from '../lib/astrology.ts';
import {personalTransits} from '../lib/transits.ts';
import {portraitReadings} from '../lib/portrait.ts';

const reference=JSON.parse(readFileSync(new URL('./fixtures/ephemeris-reference.json',import.meta.url),'utf8'));
const distance=(a,b)=>Math.abs(mod(a-b+180)-180);
test('tropical apparent geocentric longitudes agree with independent Swiss Ephemeris within one arcminute',()=>{
 for(const c of reference.positions){
  const actual=positionsAt(new Date(c.date));
  actual.forEach((p,i)=>assert.ok(distance(p.longitude,c.longitudes[i])<1/60,`${c.date} ${p.name}`));
 }
});
test('station-day motion follows the instant, including Mercury direct and retrograde transitions',()=>{
 for(const c of reference.positions){
  positionsAt(new Date(c.date)).forEach((p,i)=>assert.equal(p.retrograde,c.speeds[i]<0,`${c.date} ${p.name}, reference speed ${c.speeds[i]} deg/day`));
 }
});
test('ASC, MC and whole-sign houses match independent northern, southern and polar references',()=>{
 for(const c of reference.angles){
  const date=new Date(c.date),actual=anglesAt(date,c.latitude,c.longitude);
  assert.ok(distance(actual.ascendant,c.ascendant)<1/60,`ASC ${c.date} ${c.latitude}`);
  assert.ok(distance(actual.midheaven,c.midheaven)<1/60,`MC ${c.date} ${c.latitude}`);
  const base=Math.floor(actual.ascendant/30)*30;
  assert.deepEqual(Array.from({length:12},(_,i)=>mod(base+i*30)),c.houses);
  // Also check the selected intersection's geometry, not only reference numbers.
  const ecliptic=Astronomy.VectorFromSphere(new Astronomy.Spherical(0,actual.ascendant,1),date);
  const equatorial=Astronomy.EquatorFromVector(Astronomy.RotateVector(Astronomy.Rotation_ECT_EQD(date),ecliptic));
  const horizon=Astronomy.Horizon(date,new Astronomy.Observer(c.latitude,c.longitude,0),equatorial.ra,equatorial.dec);
  assert.ok(Math.abs(horizon.altitude)<.001);
  assert.ok(horizon.azimuth<180,`western ASC at ${c.date} ${c.latitude}`);
 }
});
test('an unknown birth time excludes the hypothetical Moon from natal aspects, elements and transit details',()=>{
 const input={firstName:'Örnek',lastName:'Kişi',birthDate:'1985-01-15',birthTime:null,place:'İstanbul',latitude:41.0082,longitude:28.9784,timezone:'Europe/Istanbul',gender:'unspecified',relationship:'unspecified',consent:true};
 const unknown=calculateChart(input),known=calculateChart({...input,birthTime:'12:00'});
 assert.ok(known.aspects.some(a=>a.a==='Ay'||a.b==='Ay'),'reference chart must contain lunar aspects');
 assert.ok(unknown.aspects.every(a=>a.a!=='Ay'&&a.b!=='Ay'));
 assert.equal(Object.values(unknown.elements).reduce((a,b)=>a+b),6);
 assert.equal(Object.values(known.elements).reduce((a,b)=>a+b),7);
 // A transit sample that deliberately contains the exact hypothetical lunar longitude.
 const sky=skyFor('daily',new Date('2026-10-24T09:00:00Z'));
 const aligned={...sky,positions:[{...sky.positions[0],longitude:unknown.positions[1].longitude}]};
 assert.ok(personalTransits(known,aligned).some(t=>t.natal==='Ay'));
 assert.ok(personalTransits(unknown,aligned).every(t=>t.natal!=='Ay'));
 assert.match(portraitReadings(unknown).find(p=>p.id==='Ay').title,/yaklaşık/);
});
