import test from 'node:test';
import assert from 'node:assert/strict';
import {scoreMoods} from '../lib/mood-score.ts';
import {personalGuide,generalMood} from '../lib/personal-guide.ts';
import {calculateChart,skyFor} from '../lib/astrology.ts';
const signal=(polarity,strength=1)=>({transit:'Venüs',natal:'Ay',aspect:polarity<0?'Kare':polarity>0?'Üçgen':'Kavuşum',orb:0,date:'2026-10-10',strength,polarity,vector:[1,3,1,2,1,1],houses:[],source:'natal'});
const values=days=>scoreMoods(days).map(s=>s.value);

test('no directional evidence, activation, and equally mixed aspects stay neutral',()=>{
 for(const days of [[],[[]],[[signal(0,100)]],[[signal(1),signal(-1)]]])assert.ok(values(days).every(v=>v===50));
 assert.ok(scoreMoods([[signal(0,100)]]).every(s=>s.intensity>0&&s.tone==='neutral'));
});
test('more pressure cannot improve a score and more support cannot reduce it',()=>{
 const support=values([[signal(1)]]),mixed=values([[signal(1),signal(-1)]]),pressure=values([[signal(-1)]]);
 assert.ok(support.every((v,i)=>v>mixed[i]&&mixed[i]>pressure[i]));
 for(const strength of [.1,.5,1,3,100]){
  assert.ok(values([[signal(1),signal(-1,strength)]]).every((v,i)=>v<=support[i]));
  assert.ok(values([[signal(-1),signal(1,strength)]]).every((v,i)=>v>=pressure[i]));
 }
});
test('period indices are daily averages and do not increase with repeated dates',()=>{
 const days=[[signal(1)],[signal(-1,2)],[signal(0)]];
 assert.deepEqual(values(days),values([...days,...days]));
 const mean=days.map(d=>values([d])).reduce((a,d)=>a.map((v,i)=>v+d[i]/days.length),[0,0,0,0]);
 assert.ok(values(days).every((v,i)=>Math.abs(v-mean[i])<=1));
});
test('explanations expose pressure as well as support and all scores stay within bounds',()=>{
 const scores=scoreMoods([[signal(1,10),signal(-1,.2),{...signal(1,2),transit:'Jüpiter'}]]);
 for(const score of scores){assert.ok(score.factors.some(f=>f.polarity<0));assert.ok(score.factors.some(f=>f.polarity>0));assert.ok(score.value>=5&&score.value<=95);}
});
const profile={firstName:'Test',lastName:'Kullanıcı',birthDate:'2002-09-26',birthTime:'10:15',place:'Edirne',latitude:41.6771,longitude:26.5557,timezone:'Europe/Istanbul',gender:'unspecified',relationship:'unspecified',consent:true};
const chart=calculateChart(profile),sky=skyFor('weekly',new Date('2026-10-10T10:00:00Z'));

test('reordering planet payloads cannot change personal or general scores',()=>{
 const reversed={...sky,samples:sky.samples.map(s=>({...s,positions:[...s.positions].reverse()}))};
 assert.deepEqual(personalGuide(sky,chart).scores.map(s=>s.value),personalGuide(reversed,chart).scores.map(s=>s.value));
 for(const sign of [null,0,6])assert.deepEqual(generalMood(sky,sign),generalMood(reversed,sign));
});
test('outer-to-outer aspects contribute less than transits to personal planets',()=>{
 const make=natal=>{
  const c={...chart,unknownTime:true,ascendant:null,midheaven:null,positions:chart.positions.slice(0,2).concat([{...chart.positions[2],name:natal,longitude:0}])};
  const s={...sky,samples:[{...sky.samples[0],positions:[{name:'Jüpiter',longitude:60,sign:2}]}]};
  return personalGuide(s,c).scores;
 };
 const personal=make('Venüs'),generational=make('Uranüs');
 assert.ok(personal.reduce((s,v)=>s+v.support,0)>generational.reduce((s,v)=>s+v.support,0));
});
