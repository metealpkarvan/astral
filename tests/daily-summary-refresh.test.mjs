import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {calculateChart,skyFor,mod} from '../lib/astrology.ts';
import {personalGuide} from '../lib/personal-guide.ts';
import {Home} from '../app/home.tsx';
import {isSkyCurrent} from '../lib/sky-refresh.ts';

const input={firstName:'Örnek',lastName:'Kişi',birthDate:'2002-09-26',birthTime:'10:15',place:'Edirne',latitude:41.6771,longitude:26.5557,timezone:'Europe/Istanbul',gender:'unspecified',relationship:'unspecified',consent:true};
const chart=calculateChart(input);
const sky=day=>skyFor('daily',new Date(`2026-10-${day}T09:00:00Z`));
const guide=day=>personalGuide(sky(day),chart);

test('consecutive days formerly sharing the same broad headline now explain their actual daily contacts',()=>{
 const guides=['18','19','20'].map(guide);
 assert.equal(new Set(guides.map(g=>g.title)).size,3);
 assert.equal(new Set(guides.map(g=>g.body)).size,3);
 assert.equal(new Set(guides.map(g=>JSON.stringify(g.do))).size,3);
 for(const g of guides){
  assert.doesNotMatch(g.body,/Anlaşmaya çalışırken kendi tercihini de söyle/);
  assert.doesNotMatch(g.body,/Hislerini konuşmak veya yazmak iyi gelebilir/);
  assert.doesNotMatch(g.body,/orb|üçgen|kare açı|kavuşum|karşıt açı|\d+\. ev|doğum haritandaki/iu);
  assert.ok(g.evidence[0].transit&&g.evidence[0].natal);
 }
});
test('daily selection surfaces a sampled peak or a short-lived lunar contact, with matching geometry',()=>{
 const peak=guide('25'),lunar=guide('24');
 assert.equal(peak.evidence[0].transit,'Mars');assert.equal(peak.evidence[0].natal,'Plüton');
 assert.equal(lunar.evidence[0].transit,'Ay');
 const e=peak.evidence[0],natal=chart.positions.find(p=>p.name===e.natal),angle=120;
 const orbs=['24','25','26'].map(day=>Math.abs(Math.abs(mod(sky(day).positions.find(p=>p.name===e.transit).longitude-natal.longitude+180)-180)-angle));
 assert.ok(orbs[1]<orbs[0]&&orbs[1]<orbs[2]);
 assert.doesNotMatch(peak.body,/Plüton|üçgen|orb|hayal gücü/iu);
});
test('no eligible daily aspect uses the actual Moon house and retains slower aspects in details',()=>{
 const g=personalGuide(skyFor('daily',new Date('2026-02-21T09:00:00Z')),chart);
 assert.equal(g.house,6);assert.doesNotMatch(g.body,/6\. ev|Ay bugün haritanda/);
 assert.doesNotMatch(g.body,/Satürn/);assert.ok(g.evidence.some(e=>e.transit==='Satürn'));
});
test('daily copy selection does not change the existing score model',()=>{
 assert.deepEqual(guide('23').scores.map(s=>s.value),[54,52,54,56]);
 assert.deepEqual(guide('25').scores.map(s=>s.value),[47,53,56,53]);
});
test('unknown birth time does not invent houses or include a guessed natal Moon in the new daily copy',()=>{
 const unknown=calculateChart({...input,birthTime:null}),a=personalGuide(sky('25'),unknown);
 const changed=structuredClone(unknown);changed.positions[1].longitude=210;changed.positions[1].sign=7;
 const b=personalGuide(sky('25'),changed);
 assert.equal(a.house,null);assert.doesNotMatch(a.body,/Ay bugün haritanda \d+\. evde/);
 assert.match(a.personal,/yaklaşık/);
 assert.equal(a.title,b.title);assert.equal(a.body,b.body);assert.deepEqual(a.scores,b.scores);
 assert.ok(a.evidence.every(e=>e.natal!=='Ay'));
});
test('the visible personal summary changes at the Istanbul date boundary and stale copy is withheld',()=>{
 const before=Date.parse('2026-10-24T20:59:59Z'),after=Date.parse('2026-10-24T21:00:01Z');
 const yesterday=skyFor('daily',new Date(before)),today=skyFor('daily',new Date(after));
 const render=(s,now,extra={})=>renderToStaticMarkup(React.createElement(Home,{sky:s,profile:input,period:'daily',onPeriod(){},onNavigate(){},busy:false,error:'',current:isSkyCurrent(s,'daily',now),...extra}));
 const a=render(yesterday,before),stale=render(yesterday,after),b=render(today,after);
 assert.match(a,/data-guide-date="2026-10-24"/);assert.match(b,/data-guide-date="2026-10-25"/);
 assert.match(a,/data-guide-current="true"/);assert.match(b,/data-guide-current="true"/);
 assert.match(a,/Hızlı bir fikir/);assert.match(b,/Yüzeyde kalan bir konuda/);
 assert.match(stale,/data-guide-current="false"/);assert.match(stale,/Yorum yenileniyor/);
 assert.doesNotMatch(stale,/Hızlı bir fikir/);
 const offline=render(yesterday,after,{error:'Bağlantı kesildi.'});
 assert.match(offline,/Güncel yorum yüklenemedi/);assert.doesNotMatch(offline,/Hızlı bir fikir/);
});
