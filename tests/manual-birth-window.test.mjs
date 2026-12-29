import test from 'node:test';
import assert from 'node:assert/strict';
import {DateTime} from 'luxon';
import {calculateChart,zodiac,skyFor} from '../lib/astrology.ts';
import {compareCharts} from '../lib/synastry.ts';
import {manualAnalysis} from '../lib/manual-compatibility.ts';
const p={firstName:'Örnek',lastName:'Kişi',birthDate:'1989-10-02',birthTime:'10:15',place:'Edirne',latitude:41.6771,longitude:26.5557,timezone:'Europe/Istanbul',gender:'unspecified',relationship:'unspecified',consent:true};
const own=calculateChart(p),other={...p,birthDate:'1999-08-12'},target=calculateChart(other);
const location={name:p.place,latitude:p.latitude,longitude:p.longitude,timezone:p.timezone};
const selected={Güneş:target.positions.find(p=>p.name==='Güneş').sign,Ay:target.positions.find(p=>p.name==='Ay').sign,Yükselen:zodiac(target.ascendant).sign};
const input={birthDate:other.birthDate,location,signs:selected};
test('date, location and known signs produce a sampled range rather than a fabricated single percent',()=>{
 const result=manualAnalysis(own,input,skyFor('daily'));
 assert.equal(result.comparison.basis,'window');assert.equal(result.comparison.energy,null);assert.ok(result.comparison.energyRange);
 assert.equal(result.person.exactChart,null);assert.equal(result.updates,null);assert.equal(result.dailyCoverage,0);
 assert.ok(result.person.placements.every(p=>p.longitude===null));assert.equal('birthTime' in input,false);
 const exact=compareCharts(own,target).energy;assert.ok(exact>=result.comparison.energyRange.min&&exact<=result.comparison.energyRange.max);
 assert.ok(result.comparison.themes.every(t=>t.score===null));assert.ok(result.comparison.themes.some(t=>t.scoreRange));
});
test('range and sample counts match an independently calculated time grid with all supplied signs enforced',()=>{
 const result=manualAnalysis(own,input).comparison;
 const start=DateTime.fromISO(other.birthDate,{zone:other.timezone}).startOf('day'),end=start.plus({days:1});const scores=[];
 for(let t=start;t<end;t=t.plus({minutes:5})){
  const c=calculateChart({...other,birthTime:t.toFormat('HH:mm')});
  if(Object.entries(selected).every(([n,s])=>(n==='Yükselen'?zodiac(c.ascendant).sign:c.positions.find(p=>p.name===n).sign)===s))scores.push(compareCharts(own,c).energy);
 }
 const valid=scores.filter(v=>v!==null);assert.equal(result.energyRange.totalSamples,scores.length);assert.equal(result.energyRange.scoredSamples,valid.length);
 assert.equal(result.energyRange.min,Math.min(...valid));assert.equal(result.energyRange.max,Math.max(...valid));
 assert.ok(result.themes.every(t=>!t.scoreRange||t.scoreRange.min<=t.scoreRange.max));
});
test('adding known rising narrows the candidate set, while exact birth times retain the friend algorithm',()=>{
 const without=manualAnalysis(own,{birthDate:other.birthDate,location,signs:{Güneş:selected.Güneş,Ay:selected.Ay}}).comparison;
 const withRising=manualAnalysis(own,input).comparison;
 assert.ok(withRising.energyRange.totalSamples<without.energyRange.totalSamples);
 const exact=manualAnalysis(own,{...input,birthTime:other.birthTime});assert.equal(exact.comparison.basis,'aspects');assert.equal(exact.comparison.energyRange,undefined);
 assert.equal(exact.comparison.energy,compareCharts(own,target).energy);
});
test('conflicting date/sign constraints preserve entered signs with no misleading range or single percent',()=>{
 const result=manualAnalysis(own,{birthDate:'1999-01-08',location,signs:{Güneş:4,Ay:1,Yükselen:5}});
 assert.equal(result.comparison.energy,null);assert.equal(result.comparison.energyRange,undefined);assert.equal(result.person.placements.find(p=>p.name==='Güneş').sign,4);
 assert.ok(result.person.notes.some(n=>n.includes('aynı anda karşılayan')));
});
test('sign-only guidance has no numeric ratings, and explicit degrees still enable actual geometry',()=>{
 const signs=manualAnalysis(own,{signs:{Güneş:4,Ay:1,Yükselen:5}}).comparison;
 assert.equal(signs.energy,null);assert.equal(signs.energyRange,undefined);assert.ok(signs.themes.every(t=>t.score===null));
 assert.ok(signs.themes.filter(t=>t.basis==='signs').every(t=>t.summary&&t.detail&&t.yours&&t.theirs));
 const degrees=manualAnalysis(own,{signs:{Güneş:4},degrees:{Güneş:0}});assert.equal(degrees.comparison.basis,'aspects');assert.equal(degrees.person.placements[0].longitude,120);
});

test('daily ranges reproduce complete charts for every matching 5 minute sample, not a chosen hour',async()=>{
 const {friendUpdates}=await import('../lib/friend-updates.ts');
 const sky=skyFor('daily',new Date('2026-12-24T10:00:00Z'));
 const result=manualAnalysis(own,{...input,dayPart:1},sky);
 const scores=[];
 for(let m=360;m<720;m+=5){
  const clock=[Math.floor(m/60),m%60].map(v=>('0'+v).slice(-2)).join(':');
  const chart=calculateChart({...other,birthTime:clock});
  if(Object.entries(selected).every(([n,s])=>(n==='Yükselen'?zodiac(chart.ascendant).sign:chart.positions.find(p=>p.name===n).sign)===s)){
   scores.push(friendUpdates(own,chart,compareCharts(own,chart),sky).energy);
  }
 }
 assert.ok(scores.length>0);
 const valid=scores.filter(v=>v!==null);
 assert.deepEqual(result.dailyRange.energy,{min:Math.min(...valid),max:Math.max(...valid),totalSamples:scores.length,scoredSamples:valid.length});
 assert.equal(result.person.exactChart,null);
 assert.equal(result.dailyRange.date,'2026-12-24');
 assert.ok(result.dailyRange.themes.every(t=>!t.text||t.range.scoredSamples===scores.length));
});

test('daily results refresh without changing general compatibility, including when no rising sign is given',async()=>{
 const {dailyWindow}=await import('../lib/manual-daily-window.ts');
 const data={birthDate:other.birthDate,location,dayPart:1};
 const a=manualAnalysis(own,data,skyFor('daily',new Date('2026-12-24T12:00:00Z')));
 const before=structuredClone(a.comparison);
 const b=dailyWindow(own,a.comparison,a.samples,skyFor('daily',new Date('2026-12-25T12:00:00Z')));
 assert.equal(b.date,'2026-12-25');
 assert.equal(a.samples.length,72);
 assert.deepEqual(b.times,['06:00–11:55']);
 assert.notDeepEqual(b.themes,a.dailyRange.themes);
 assert.deepEqual(before,a.comparison);
 assert.ok(!b.themes.some(t=>t.key==='approach'));
 assert.throws(()=>manualAnalysis(own,{...data,dayPart:4}));
});

test('unknown time respects local daylight saving transitions, contradictory signs and missing locations',()=>{
 const sky=skyFor('daily');
 const city={...location,latitude:52.52,longitude:13.40,timezone:'Europe/Berlin',name:'Berlin'};
 for(const [birthDate,count] of [['2000-03-26',276],['2000-10-29',300]]){
  const r=manualAnalysis(own,{birthDate,location:city},sky);
  assert.equal(r.samples.length,count);
  assert.equal(r.dailyRange.times.length,2);
 }
 const conflict=manualAnalysis(own,{...input,signs:{Güneş:0}},sky);
 assert.equal(conflict.windowConflict,true);
 assert.equal(conflict.dailyRange,null);
 assert.equal(manualAnalysis(own,{birthDate:other.birthDate},sky).dailyRange,null);
 assert.equal(manualAnalysis(own,{...input,birthTime:'10:15'},sky).dailyRange,null);
});
