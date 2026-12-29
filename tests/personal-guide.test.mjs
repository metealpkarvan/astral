import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateChart, positionsAt, skyFor, mod } from '../lib/astrology.ts';
import { dailyGuide } from '../lib/daily-guide.ts';
import { personalGuide, generalMood } from '../lib/personal-guide.ts';

const profile={firstName:'Test',lastName:'Kullanıcı',birthDate:'2002-09-26',birthTime:'10:15',place:'Edirne',latitude:41.6771,longitude:26.5557,timezone:'Europe/Istanbul',gender:'unspecified',relationship:'unspecified',consent:true};
const date=new Date('2026-10-10T10:00:00Z');
const chart=calculateChart(profile);
const skies=Object.fromEntries(['daily','weekly','monthly'].map(p=>[p,skyFor(p,date)]));

test('the same Sun sign does not imply the same personal guidance',()=>{
 const other=calculateChart({...profile,birthDate:'2002-10-11'});
 assert.equal(chart.positions[0].sign,other.positions[0].sign);
 assert.notEqual(chart.positions[1].sign,other.positions[1].sign);
 const a=dailyGuide(skies.daily,chart),b=dailyGuide(skies.daily,other);
 assert.notEqual(a.title,b.title);assert.notEqual(a.body,b.body);
 assert.notDeepEqual(a.do,b.do);assert.notDeepEqual(a.scores,b.scores);
});
test('birth time changes personal houses, rising advice, and scores with the same Sun and Moon signs',()=>{
 const later=calculateChart({...profile,birthTime:'18:15'});
 assert.equal(chart.positions[0].sign,later.positions[0].sign);
 assert.equal(chart.positions[1].sign,later.positions[1].sign);
 assert.notEqual(Math.floor(chart.ascendant/30),Math.floor(later.ascendant/30));
 const a=personalGuide(skies.daily,chart),b=personalGuide(skies.daily,later);
 assert.notEqual(a.house,b.house);assert.notDeepEqual(a.do,b.do);
 assert.notDeepEqual(a.scores,b.scores);assert.notDeepEqual(a.evidence,b.evidence);
});
test('weekly and monthly summaries aggregate all daily positions rather than the midpoint',()=>{
 for(const [period,length] of [['weekly',7],['monthly',31]]){
  const sky=skies[period],guide=personalGuide(sky,chart);
  assert.equal(guide.sampleCount,length);
  const original={...guide};delete original.moonSign;
  const withAnotherMidpoint={...personalGuide({...sky,positions:skies.daily.positions},chart)};delete withAnotherMidpoint.moonSign;
  assert.deepEqual(original,withAnotherMidpoint);
  // Change one day's observed geometry while preserving the midpoint and calendar.
  const changed={...sky,samples:sky.samples.map((sample,i)=>i===0?{...sample,positions:positionsAt(new Date('2025-04-01T09:00:00Z'))}:sample)};
  assert.notDeepEqual(guide.scores,personalGuide(changed,chart).scores);
  assert.notDeepEqual(guide.scores,personalGuide(skies.daily,chart).scores);
 }
});
test('evidence reports real natal geometry, sampled dates, and actual occurrence counts',()=>{
 for(const sky of Object.values(skies))for(const evidence of personalGuide(sky,chart).evidence){
  const target=evidence.natal==='Yükselen'?chart.ascendant:evidence.natal==='MC'?chart.midheaven:chart.positions.find(p=>p.name===evidence.natal).longitude;
  const angle={Kavuşum:0,Altmışlık:60,Kare:90,Üçgen:120,Karşıt:180}[evidence.aspect];
  const limit=['Güneş','Ay','Yükselen','MC'].includes(evidence.natal)?6:4;
  const observations=sky.samples.map(day=>({date:day.date,orb:Math.abs(Math.abs(mod(day.positions.find(p=>p.name===evidence.transit).longitude-target+180)-180)-angle)}));
  const closest=observations.reduce((a,b)=>a.orb<b.orb?a:b);
  assert.equal(evidence.days,observations.filter(x=>x.orb<=limit).length);
  assert.equal(evidence.orb,Math.round(closest.orb*100)/100);
  assert.equal(evidence.date,closest.date);
 }
});
test('unknown birth time cannot contribute guessed lunar aspects, rising, or houses',()=>{
 const unknown=calculateChart({...profile,birthTime:null}),a=personalGuide(skies.monthly,unknown);
 assert.equal(a.house,null);assert.doesNotMatch(a.body,/orb|\d+\. ev|kare açısı|üçgen açısı/iu);
 assert.match(a.personal,/Ay Boğa \(yaklaşık\)/);
 assert.ok(a.evidence.every(e=>!['Ay','Yükselen','MC'].includes(e.natal)));
 const changed=structuredClone(unknown);changed.positions[1].longitude=210;changed.positions[1].sign=7;
 const b=personalGuide(skies.monthly,changed);
 assert.deepEqual(a.scores,b.scores);assert.equal(a.title,b.title);
 assert.deepEqual(a.evidence,b.evidence);
});
test('refreshes are deterministic and scores never depend on names or account identity',()=>{
 const other=calculateChart({...profile,firstName:'Başka',lastName:'İsim',gender:'female',relationship:'platonic'});
 for(const sky of Object.values(skies)){
  const a=personalGuide(sky,chart);
  assert.deepEqual(a,personalGuide(sky,other));assert.deepEqual(a,personalGuide(sky,chart));
  assert.equal(new Set(a.do).size,3);assert.equal(new Set(a.dont).size,3);
  for(const rating of a.scores)assert.ok(Number.isInteger(rating.value)&&rating.value>=0&&rating.value<=100);
 }
});
test('guest summaries remain general and general scores follow geometry rather than a calendar hash',()=>{
 assert.equal(dailyGuide(skies.daily,null).personal,'');assert.equal(dailyGuide(skies.daily,null).scores,null);
 const sameGeometry={...skies.daily,start:'2026-10-11T00:00:00+03:00'};
 assert.deepEqual(generalMood(skies.daily,6),generalMood(sameGeometry,6));
 assert.notDeepEqual(generalMood(skies.daily,6),generalMood(skies.daily,0));
});

test('weekly and monthly text and actions remain distinct even with the same dominant topic',()=>{
 for(const when of ['2026-12-29','2028-02-29','2027-02-18']){
  const day=new Date(when+'T10:00:00Z');
  const [week,month]=['weekly','monthly'].map(period=>{
   const sky=skyFor(period,day),guide=dailyGuide(sky,chart);
   const dates=sky.samples.map(s=>s.date);
   for(const e of guide.evidence)assert.ok(dates.includes(e.date));
   const dateLabel=new Date(guide.evidence[0].date).toLocaleDateString('tr-TR',{month:'long',day:'numeric',timeZone:'UTC'});
   assert.ok(guide.body.includes(dateLabel));
   assert.doesNotMatch(guide.body,/orb|üçgen açısı|kare açısı/iu);
   assert.deepEqual(guide,dailyGuide(skyFor(period,new Date(sky.start)),chart));
   assert.notEqual(guide.body,dailyGuide(sky,calculateChart({...profile,birthDate:'1994-06-08'})).body);
   return guide;
  });
  assert.equal(week.sampleCount,7);
  assert.equal(month.sampleCount,when==='2026-12-29'?31:when==='2028-02-29'?29:28);
  assert.notEqual(week.title,month.title);
  assert.notEqual(week.body.replace('Bu hafta',''),month.body.replace('Bu ay',''));
  assert.notDeepEqual(week.do,month.do);
  assert.notDeepEqual(week.dont,month.dont);
 }
});
