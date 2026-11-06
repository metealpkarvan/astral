import test from 'node:test';
import assert from 'node:assert/strict';
import {calculateChart,skyFor} from '../lib/astrology.ts';
import {compareCharts,energyIndex,aspectPolarity} from '../lib/synastry.ts';
import {friendUpdates} from '../lib/friend-updates.ts';
const profile={firstName:'Örnek',lastName:'Kişi',birthDate:'1989-10-02',birthTime:'10:15',place:'İstanbul',latitude:41.0082,longitude:28.9784,timezone:'Europe/Istanbul',gender:'unspecified',relationship:'unspecified',consent:true};
const a=calculateChart(profile),b=calculateChart({...profile,birthDate:'1999-01-08',birthTime:'17:30'});
const compare=compareCharts(a,b);
const fixture=(points,unknownTime=false)=>({positions:Object.entries(points).map(([name,longitude])=>({name,longitude})),ascendant:null,unknownTime});

test('energy has a neutral baseline, pressure cannot increase it, support cannot reduce it',()=>{
 assert.equal(energyIndex([]),50);assert.equal(energyIndex([{weight:10,polarity:0}]),50);
 assert.equal(energyIndex([{weight:1,polarity:1},{weight:1,polarity:-1}]),50);
 const base=[{weight:1,polarity:.7}];
 for(const weight of [.1,.5,1,4,50]){
  assert.ok(energyIndex([...base,{weight,polarity:-1}])<=energyIndex(base));
  assert.ok(energyIndex([...base,{weight,polarity:1}])>=energyIndex(base));
 }
 assert.ok(aspectPolarity('Venüs','Mars',180)>aspectPolarity('Merkür','Satürn',180));
 assert.ok(aspectPolarity('Ay','Satürn',0)<0);assert.ok(aspectPolarity('Güneş','Ay',0)>0);
});

test('all eight categories are placement-specific, brief, reciprocal, and free of generic communication advice',()=>{
 assert.equal(compare.themes.length,8);assert.equal(compare.coverage,8);
 const reverse=compareCharts(b,a);
 assert.equal(compare.energy,reverse.energy);
 for(const theme of compare.themes){
  const other=reverse.themes.find(t=>t.key===theme.key);
  assert.equal(theme.score,other.score);assert.equal(theme.yours,other.theirs);
  assert.ok(theme.score>=5&&theme.score<=95);
  assert.ok(theme.summary.split(/\s+/).length<=65);
  assert.ok(theme.detail.includes(theme.yours)&&theme.detail.includes(theme.theirs));
  assert.doesNotMatch(theme.summary+theme.detail,/konuşun|birbirinize sorun|anlatın|dinleyin/i);
 }
 const changed=compareCharts(a,calculateChart({...profile,birthDate:'1999-04-14',birthTime:'17:30'}));
 assert.notDeepEqual(compare.themes.map(t=>t.detail),changed.themes.map(t=>t.detail));
 assert.notEqual(compare.energy,changed.energy);
 const reorder=compareCharts({...a,positions:[...a.positions].reverse()},{...b,positions:[...b.positions].reverse()});
 assert.equal(compare.energy,reorder.energy);assert.deepEqual(compare.themes,reorder.themes);
});

test('missing Moon and rising do not dilute the total or create fabricated compatibility',()=>{
 const unknown=compareCharts({...a,unknownTime:true,ascendant:null},b);
 assert.equal(unknown.coverage,6);assert.equal(unknown.themes.find(t=>t.key==='emotions').score,null);assert.equal(unknown.themes.find(t=>t.key==='approach').score,null);
 assert.equal(compareCharts(fixture({Güneş:0}),fixture({Güneş:27})).energy,null);
 assert.equal(compareCharts(fixture({Güneş:0}),fixture({Güneş:120})).themes[0].tone,'supportive');
 assert.equal(compareCharts(fixture({Güneş:0}),fixture({Güneş:90})).themes[0].tone,'challenging');
 // Same cohort's Jupiter cannot alone dominate personal relationship categories.
 const cohort=compareCharts(fixture({Jüpiter:0,Satürn:0}),fixture({Jüpiter:0,Satürn:0}));
 assert.ok(cohort.energy>=45&&cohort.energy<=55);
});

test('daily updates use actual dated sky samples, stay bounded, and preserve natal compatibility',()=>{
 const before=JSON.stringify(compare),date=new Date('2026-10-13T10:00:00Z'),sky=skyFor('daily',date);
 const updates=friendUpdates(a,b,compare,sky),reverse=friendUpdates(b,a,compareCharts(b,a),sky);
 assert.equal(updates.date,'2026-10-13');assert.equal(updates.energy,reverse.energy);assert.equal(updates.baseline,compare.energy);
 assert.deepEqual(updates.yours,reverse.theirs);assert.deepEqual(updates.theirs,reverse.yours);
 for(const theme of updates.themes){assert.ok(Math.abs(theme.delta)<=22);assert.ok(theme.score>=5&&theme.score<=95);}
 for(const card of [...updates.yours,...updates.theirs]){
  assert.ok(card.text.split(/\s+/).length<=90);assert.doesNotMatch(card.text,/konuşun|birbirinize sorun|anlatın|dinleyin/i);
  for(const factor of card.factors){
   const transit=sky.samples[0].positions.find(p=>p.name===factor.transit),natal=a.positions.find(p=>p.name===factor.natal);assert.ok(transit&&natal);
   assert.ok(factor.orb<=3);assert.ok(factor.weight>0);
  }
 }
 assert.equal(JSON.stringify(compare),before);
 const next=friendUpdates(a,b,compare,skyFor('daily',new Date('2026-10-14T10:00:00Z')));
 assert.equal(next.date,'2026-10-14');assert.notDeepEqual(updates.yours,next.yours);
});

test('day effects verify sky-to-natal geometry and unknown-time exclusion for each owner',()=>{
 const sky=skyFor('daily',new Date('2026-10-13T10:00:00Z')),updates=friendUpdates(a,b,compare,sky);
 for(const [cards,chart] of [[updates.yours,a],[updates.theirs,b]])for(const card of cards)for(const f of card.factors){
  const n=chart.positions.find(p=>p.name===f.natal)?.longitude??chart.ascendant,t=sky.samples[0].positions.find(p=>p.name===f.transit).longitude;
  const d=Math.abs(((t-n+540)%360)-180),orb=Math.abs(d-f.angle);
  assert.ok(Math.abs(orb-f.orb)<=.0051);
 }
 const uncertain={...a,unknownTime:true,ascendant:null};const u=friendUpdates(uncertain,b,compareCharts(uncertain,b),sky);
 assert.ok(u.yours.every(c=>c.factors.every(f=>!['Ay','Yükselen'].includes(f.natal))));
 assert.equal(u.themes.find(t=>t.key==='emotions').score,null);
});
