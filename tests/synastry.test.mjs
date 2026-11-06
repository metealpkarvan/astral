import test from 'node:test';
import assert from 'node:assert/strict';
import {compareCharts} from '../lib/synastry.ts';
import {calculateChart} from '../lib/astrology.ts';

const chart=(points,options={})=>({positions:Object.entries(points).map(([name,longitude])=>({name,longitude})),ascendant:null,unknownTime:false,...options});
const angle=(a,b,first='Güneş',second='Ay')=>compareCharts(chart({[first]:a}),chart({[second]:b})).aspects;

test('cross-chart angles wrap through 0°, use exact orbs and exclude pairs beyond the limit',()=>{
 assert.deepEqual(angle(359,1),[{yours:'Güneş',theirs:'Ay',name:'Kavuşum',angle:0,orb:2,tone:'neutral'}]);
 for(const [degrees,name,tone] of [[60,'Altmışlık','supportive'],[90,'Kare','challenging'],[120,'Üçgen','supportive'],[180,'Karşıt','neutral']]){
  assert.equal(angle(0,degrees)[0].name,name);assert.equal(angle(0,degrees)[0].tone,tone);
  assert.equal(angle(0,degrees+5.99)[0].orb,5.99);
  assert.equal(angle(0,degrees+6.01).length,0);
 }
 assert.equal(angle(0,6)[0].orb,6);assert.equal(angle(0,6.01).length,0);
 assert.equal(angle(0,64,'Venüs','Mars')[0].orb,4);
 assert.equal(angle(0,64.01,'Venüs','Mars').length,0);
});

test('the same signs are compared without inventing a relationship probability',()=>{
 const same=compareCharts(chart({Güneş:5,Ay:100},{ascendant:240}),chart({Güneş:25,Ay:111},{ascendant:245}));
 assert.equal(same.placements[0].yours,'Koç');assert.equal(same.placements[0].relation,'Aynı burç');
 const shared=compareCharts(chart({Güneş:5}),chart({Güneş:125}));
 assert.equal(shared.placements[0].relation,'Aynı element');
 assert.equal(compareCharts(chart({Güneş:5}),chart({Güneş:65})).placements[0].relation,'Tamamlayıcı yaklaşım');
 assert.equal(compareCharts(chart({Güneş:5}),chart({Güneş:35})).placements[0].relation,'Farklı yaklaşım');
 assert.equal('score' in same,false);assert.equal('percentage' in same,false);
});

test('unknown time excludes only that person’s Moon and ascendant, in either direction',()=>{
 const uncertain=chart({Güneş:0,Ay:0,Merkür:0,Venüs:0,Mars:0},{ascendant:0,unknownTime:true});
 const known=chart({Güneş:0,Ay:0},{ascendant:0});
 for(const [a,b] of [[uncertain,known],[known,uncertain]]){
  const result=compareCharts(a,b),side=a.unknownTime?'yours':'theirs';
  assert.equal(result.limited,true);
  assert.ok(result.aspects.every(p=>!['Ay','Yükselen'].includes(p[side])));
  assert.ok(result.aspects.some(p=>p[side]==='Güneş'));
  assert.equal(result.placements[1][side],null);assert.equal(result.placements[2][side],null);
 }
});

test('theme evidence retains both supportive and challenging aspects and treats conjunctions neutrally',()=>{
 const result=compareCharts(chart({Merkür:0,Venüs:0,Ay:0,Güneş:0}),chart({Güneş:60,Ay:90,Merkür:120,Venüs:120,Mars:90}));
 for(const theme of result.themes.filter(t=>['emotions','communication','attraction'].includes(t.key))){
  assert.equal(theme.tone,theme.score>=58?'supportive':theme.score<=42?'challenging':'neutral');
  assert.ok(theme.aspects.some(a=>a.tone==='supportive'));
  assert.ok(theme.aspects.some(a=>a.tone==='challenging'));
  assert.ok(theme.aspects.length<=3);
 }
 const conjunction=compareCharts(chart({Merkür:0}),chart({Merkür:0})).themes.find(t=>t.key==='communication');
 assert.ok(conjunction.aspects.every(a=>a.tone==='neutral'));
 assert.ok(conjunction.score>50);
 assert.match(conjunction.summary,/Düşünme ve anlatım/);
});

test('real birth charts give reciprocal geometry, retain inputs and respond to birth time',()=>{
 const profile={firstName:'Test',lastName:'Kişisi',birthDate:'2002-09-26',birthTime:'10:15',place:'Edirne',latitude:41.6771,longitude:26.5557,timezone:'Europe/Istanbul',gender:'unspecified',relationship:'unspecified',consent:true};
 const a=calculateChart(profile),b=calculateChart({...profile,birthDate:'1999-04-14',birthTime:'17:30'});
 const before=JSON.stringify([a,b]),forward=compareCharts(a,b),backward=compareCharts(b,a);
 const canonical=list=>list.map(p=>JSON.stringify([p.yours,p.theirs,p.angle,p.orb])).sort();
 assert.deepEqual(canonical(forward.aspects),canonical(backward.aspects.map(p=>({...p,yours:p.theirs,theirs:p.yours}))));
 assert.equal(JSON.stringify([a,b]),before);
 assert.ok(forward.aspects.length>0);
 assert.notDeepEqual(compareCharts(a,b),compareCharts(calculateChart({...profile,birthTime:'23:15'}),b));
});
