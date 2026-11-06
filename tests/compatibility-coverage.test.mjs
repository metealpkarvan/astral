import test from 'node:test';
import assert from 'node:assert/strict';
import {compareCharts,comparePoints,energyAverage} from '../lib/synastry.ts';
import {friendUpdates} from '../lib/friend-updates.ts';
import {manualAnalysis} from '../lib/manual-compatibility.ts';
import {skyFor} from '../lib/astrology.ts';
const chart=points=>({positions:Object.entries(points).map(([name,longitude])=>({name,longitude})),ascendant:null,unknownTime:false});

test('no matching aspects and missing placements do not fabricate a 50 percent total',()=>{
 const noAspect=compareCharts(chart({Güneş:0}),chart({Güneş:27}));
 assert.equal(noAspect.coverage,1);assert.equal(noAspect.scoredCoverage,0);assert.equal(noAspect.energy,null);
 assert.equal(noAspect.themes[0].score,null);assert.equal(noAspect.themes[0].scoreReason,'no-aspects');
 const missing=compareCharts(chart({Güneş:0}),chart({Ay:120}));assert.equal(missing.energy,null);assert.equal(missing.themes[0].scoreReason,'unknown-placement');
 assert.equal(energyAverage([]),null);
});
test('an observed neutral connection still has a score; absence is different from balance',()=>{
 const neutral=compareCharts(chart({Güneş:0}),chart({Güneş:180}));
 assert.equal(neutral.energy,50);assert.equal(neutral.scoredCoverage,1);assert.ok(neutral.themes[0].signalCount>0);
 assert.equal(neutral.themes[0].scoreReason,undefined);
});
test('unscored areas cannot dilute supported areas or improve challenging areas',()=>{
 const supported=[{key:'identity',score:78},{key:'emotions',score:81}];
 const empty=[{key:'communication',score:null},{key:'responsibility',score:null},{key:'approach',score:null}];
 assert.equal(energyAverage([...supported,...empty]),energyAverage(supported));
 const difficult=[{key:'identity',score:23},{key:'emotions',score:19}];assert.equal(energyAverage([...difficult,...empty]),energyAverage(difficult));
});
test('known degree with no natal aspect remains available for descriptions, not a generic percentage',()=>{
 const own=chart({Güneş:0}),input={signs:{Güneş:0},degrees:{Güneş:27}},sky=skyFor('daily',new Date('2026-10-13T09:00:00Z'));
 const manual=manualAnalysis(own,input,sky);assert.equal(manual.comparison.coverage,1);assert.equal(manual.comparison.scoredCoverage,0);assert.equal(manual.comparison.energy,null);
 assert.equal(manual.comparison.themes[0].basis,'aspects');assert.equal(manual.dailyCoverage,1);assert.equal(manual.updates.energy,null);assert.equal(manual.updates.baseline,null);
 assert.equal(manual.updates.date,'2026-10-13');
 const friend=friendUpdates(own,chart({Güneş:27}),compareCharts(own,chart({Güneş:27})),sky);assert.equal(friend.energy,null);assert.equal(friend.baseline,null);
});
test('full chart totals are reciprocal and based only on scored categories',()=>{
 const names=['Güneş','Ay','Merkür','Venüs','Mars','Jüpiter','Satürn','Yükselen'];
 const a=[54,191,44,332,155,88,277,5].map((longitude,i)=>({name:names[i],longitude})),b=[174,11,115,213,38,88,17,319].map((longitude,i)=>({name:names[i],longitude}));
 const forward=comparePoints(a,b),reverse=comparePoints(b,a);
 assert.equal(forward.energy,reverse.energy);assert.equal(forward.coverage,8);assert.equal(forward.scoredCoverage,forward.themes.filter(t=>t.score!==null).length);
 assert.equal(forward.energy,energyAverage(forward.themes.filter(t=>t.score!==null)));
 for(const t of forward.themes)if(t.signalCount===0)assert.equal(t.score,null);
});
