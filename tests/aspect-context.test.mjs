import test from 'node:test';
import assert from 'node:assert/strict';
import {transitPolarity,synastryImportance} from '../lib/aspect-context.ts';
import {aspectPolarity,compareCharts,aspectStrength} from '../lib/synastry.ts';
import {friendUpdates} from '../lib/friend-updates.ts';
import {personalGuide} from '../lib/personal-guide.ts';
import {calculateChart,skyFor} from '../lib/astrology.ts';
test('oppositions are contextual in synastry and remain different from transit pressure',()=>{
 assert.ok(aspectPolarity('Güneş','Ay',180)>0);assert.ok(aspectPolarity('Ay','Merkür',180)>0);
 assert.ok(aspectPolarity('Ay','Satürn',180)<0);assert.ok(aspectPolarity('Mars','Ay',180)<0);
 assert.equal(aspectPolarity('Güneş','Güneş',180),0);assert.ok(transitPolarity('Güneş','Ay',180)<0);
 for(const a of ['Güneş','Ay','Merkür','Venüs','Mars','Jüpiter','Satürn'])for(const b of ['Güneş','Ay','Merkür','Venüs','Mars','Jüpiter','Satürn'])for(const angle of [0,60,90,120,180])assert.equal(aspectPolarity(a,b,angle),aspectPolarity(b,a,angle));
});
test('outer-planet conjunctions are activation rather than an automatic Venus/Jupiter bonus',()=>{
 for(const outer of ['Uranüs','Neptün'])for(const benefic of ['Venüs','Jüpiter'])assert.equal(transitPolarity(outer,benefic,0),0);
 assert.ok(transitPolarity('Satürn','Venüs',0)<0);assert.ok(transitPolarity('Venüs','Ay',0)>0);
 assert.equal(transitPolarity('Güneş','Güneş',0),0);assert.ok(transitPolarity('Mars','Ay',0)<0);
});
test('aspect importance is independent of interpretation; closeness is monotonic',()=>{
 assert.equal(synastryImportance(0),1.2);assert.equal(synastryImportance(60),.6);
 for(const angle of [0,60,90,120,180]){const factor={yours:'Güneş',theirs:'Ay',angle,orb:0};assert.ok(aspectStrength(factor)>aspectStrength({...factor,orb:3}));assert.equal(aspectStrength({...factor,orb:6}),0);}
});
test('both daily engines use the same transit direction while natal compatibility remains fixed',()=>{
 const p={firstName:'Örnek',lastName:'Kişi',birthDate:'1989-10-02',birthTime:'10:15',place:'İstanbul',latitude:41.0082,longitude:28.9784,timezone:'Europe/Istanbul',gender:'unspecified',relationship:'unspecified',consent:true};
 const a=calculateChart(p),b=calculateChart({...p,birthDate:'1999-01-08',birthTime:'17:30'}),base=compareCharts(a,b),before=JSON.stringify(base),sky=skyFor('daily',new Date('2026-10-13T09:00:00Z'));
 for(const factors of [personalGuide(sky,a).evidence, ...friendUpdates(a,b,base,sky).yours.map(c=>c.factors),...friendUpdates(a,b,base,sky).theirs.map(c=>c.factors)])for(const f of factors){const angle={Kavuşum:0,Altmışlık:60,Kare:90,Üçgen:120,Karşıt:180}[f.aspect];assert.equal(f.polarity,transitPolarity(f.transit,f.natal,angle));}
 assert.equal(JSON.stringify(base),before);
});
