import test from 'node:test';
import assert from 'node:assert/strict';
import {calculateChart,skyFor,positionsAt} from '../lib/astrology.ts';
import {compareCharts} from '../lib/synastry.ts';
import {friendUpdates} from '../lib/friend-updates.ts';
import {buildManualPerson,manualAnalysis,manualDailyUpdates} from '../lib/manual-compatibility.ts';
const profile={firstName:'Örnek',lastName:'Kişi',birthDate:'2002-09-26',birthTime:'10:15',place:'Edirne',latitude:41.6771,longitude:26.5557,timezone:'Europe/Istanbul',gender:'unspecified',relationship:'unspecified',consent:true};
const location={name:profile.place,latitude:profile.latitude,longitude:profile.longitude,timezone:profile.timezone};
const yours=calculateChart(profile),today=skyFor('daily',new Date('2026-10-13T10:00:00Z'));

test('known Sun, Moon and rising work without any date, location, time or degree',()=>{
 const result=manualAnalysis(yours,{signs:{Güneş:9,Ay:4,Yükselen:9}},today);
 assert.equal(result.comparison.coverage,3);assert.equal(result.comparison.themes.find(t=>t.planet==='Ay').theirs,'Aslan');
 assert.equal(result.comparison.themes.find(t=>t.planet==='Yükselen').theirs,'Oğlak');
 assert.equal(result.comparison.basis,'signs');assert.equal(result.comparison.aspects.length,0);
 assert.equal(result.person.exactChart,null);assert.equal(result.updates,null);
 assert.ok(result.person.placements.every(p=>p.longitude===null));
 assert.equal(result.comparison.energy,null);assert.equal(result.comparison.scoredCoverage,0);
});

test('the requested date + place + three known signs keeps Moon and rising even with no birth time',()=>{
 const result=manualAnalysis(yours,{birthDate:'1999-01-08',location,signs:{Güneş:9,Ay:4,Yükselen:9}},today);
 assert.equal(result.person.placements.find(p=>p.name==='Ay').sign,4);assert.equal(result.person.placements.find(p=>p.name==='Yükselen').sign,9);
 assert.equal(result.comparison.themes.find(t=>t.planet==='Ay').basis,'signs');assert.equal(result.comparison.themes.find(t=>t.planet==='Yükselen').basis,'signs');
 assert.ok(result.comparison.coverage>=3);assert.equal(result.comparison.aspects.length,0);
 assert.equal(result.person.placements.find(p=>p.name==='Ay').source,'entered');
 assert.ok(result.person.notes.some(n=>n.includes('Doğum saati')));
});

test('a single Aries input is sufficient; empty and invalid fields do not fabricate a chart',()=>{
 const result=manualAnalysis(yours,{signs:{Güneş:0}});
 assert.equal(result.person.placements[0].sign,0);assert.equal(result.comparison.coverage,1);
 assert.equal(result.comparison.themes[0].theirs,'Koç');
 assert.throws(()=>manualAnalysis(yours,{}),/En az bir/);
 for(const invalid of [{signs:{Güneş:12}},{degrees:{Ay:30}},{birthDate:'2002-02-30'},{birthDate:'2100-01-01'},{birthTime:'25:00',signs:{Güneş:0}}])assert.throws(()=>manualAnalysis(yours,invalid));
});

test('unknown location covers the whole civil-time interval and retains only unchanged signs',()=>{
 const result=buildManualPerson({birthDate:'2002-09-26'});
 const start=new Date('2002-09-26T10:00:00Z'),end=new Date('2002-09-28T11:59:59Z');
 for(const p of result.placements){
  assert.equal(p.longitude,null);assert.equal(p.source,'date-range');
  for(let time=start.getTime();time<=end.getTime();time+=30*60000)assert.equal(positionsAt(new Date(time)).find(v=>v.name===p.name).sign,p.sign);
 }
 assert.ok(!result.placements.some(p=>p.name==='Yükselen'));
});

test('complete inputs produce exactly the same energy, aspects and daily results as friends',()=>{
 const other=calculateChart({...profile,birthDate:'1999-01-08',birthTime:'17:30'});
 const result=manualAnalysis(yours,{birthDate:'1999-01-08',birthTime:'17:30',location},today);
 const expected=compareCharts(yours,other);
 assert.equal(result.comparison.energy,expected.energy);assert.deepEqual(result.comparison.aspects,expected.aspects);
 assert.deepEqual(result.comparison.themes.map(t=>t.score),expected.themes.map(t=>t.score));
 assert.equal(result.dailyCoverage,8);assert.deepEqual(result.updates,friendUpdates(yours,other,expected,today));
 assert.ok(result.person.exactChart);assert.ok(!('utc' in result.person.exactChart));
});

test('entered zero-degree Moon and rising work with no birth time and yield real geometry',()=>{
 const input={signs:{Güneş:0,Ay:4,Yükselen:9},degrees:{Güneş:0,Ay:0,Yükselen:0}};
 const result=manualAnalysis(yours,input,today);
 assert.equal(result.person.placements.find(p=>p.name==='Güneş').longitude,0);
 assert.equal(result.dailyCoverage,3);assert.ok(result.updates);
 for(const f of result.comparison.aspects){
  const a=f.yours==='Yükselen'?yours.ascendant:yours.positions.find(p=>p.name===f.yours).longitude;
  const b=result.person.placements.find(p=>p.name===f.theirs).longitude;
  const angle=Math.abs(((a-b+540)%360)-180);
  assert.ok(Math.abs(Math.abs(angle-f.angle)-f.orb)<=.0051);
 }
});

test('conflicting supplied signs replace calculated signs without inventing degrees or keeping a contradictory wheel',()=>{
 const result=manualAnalysis(yours,{birthDate:profile.birthDate,birthTime:profile.birthTime,location,signs:{Güneş:0}});
 assert.equal(result.person.placements.find(p=>p.name==='Güneş').sign,0);
 assert.equal(result.person.placements.find(p=>p.name==='Güneş').longitude,null);
 assert.equal(result.person.exactChart,null);assert.equal(result.comparison.themes[0].basis,'signs');
 assert.ok(result.person.notes.some(n=>n.includes('Terazi')&&n.includes('Koç')));
 assert.equal(result.comparison.basis,'mixed');
});

test('adding manual degrees improves coverage; daily effects refresh without recalculating birth information',()=>{
 const result=manualAnalysis(yours,{signs:{Güneş:0,Ay:4,Yükselen:9},degrees:{Güneş:0}},today);
 assert.equal(result.comparison.basis,'mixed');assert.equal(result.dailyCoverage,1);
 assert.equal(result.updates.themes.find(t=>t.key==='emotions').score,null);
 const next=manualDailyUpdates(yours,result.person,result.comparison,skyFor('daily',new Date('2026-10-14T10:00:00Z')));
 assert.equal(next.updates.date,'2026-10-14');assert.equal(next.dailyCoverage,1);
 assert.equal(result.comparison.coverage,3);
});

test('a supplied rising sign determines Whole Sign houses without inventing degrees or a birth time',()=>{
 const result=buildManualPerson({signs:{Güneş:6,Ay:4,Yükselen:9}});
 assert.equal(result.placements.find(p=>p.name==='Güneş').house,10);
 assert.equal(result.placements.find(p=>p.name==='Ay').house,8);
 assert.equal(result.placements.find(p=>p.name==='Yükselen').house,1);
 assert.ok(result.placements.every(p=>p.longitude===null));assert.equal(result.exactChart,null);
});
