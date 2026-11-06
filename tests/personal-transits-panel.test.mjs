import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {calculateChart,skyFor} from '../lib/astrology.ts';
import {PersonalTransits} from '../app/personal-transits.tsx';

const chart=calculateChart({firstName:'Örnek',lastName:'Kişi',birthDate:'1985-01-15',birthTime:'12:00',place:'İstanbul',latitude:41.0082,longitude:28.9784,timezone:'Europe/Istanbul',gender:'unspecified',relationship:'unspecified',consent:true});
test('the today panel withholds inherited weekly or monthly positions until a daily response arrives',()=>{
 for(const period of ['weekly','monthly']){
  const initialSky=skyFor(period,new Date('2026-10-24T09:00:00Z'));
  const html=renderToStaticMarkup(React.createElement(PersonalTransits,{chart,initialSky}));
  assert.match(html,/Bugünün gezegen konumları hesaplanıyor/);
  assert.doesNotMatch(html,/Doğum Güneş|Doğum Ay|İstanbul saatiyle 12:00 konumları/);
 }
 const daily=renderToStaticMarkup(React.createElement(PersonalTransits,{chart,initialSky:skyFor('daily',new Date('2026-10-24T09:00:00Z'))}));
 assert.match(daily,/24 Ekim/);assert.match(daily,/İstanbul saatiyle 12:00 konumları/);
});
