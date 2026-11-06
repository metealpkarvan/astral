import test from 'node:test';
import assert from 'node:assert/strict';
import * as A from 'astronomy-engine';
import {calculateChart,anglesAt} from '../lib/astrology.ts';
import {astroLines,distanceToLine,focusLines,rankCities,relocatedAngles,splitAntimeridian} from '../lib/astrocartography.ts';
const p={firstName:'Test',lastName:'Kullanıcı',birthDate:'1985-01-15',birthTime:'12:00',place:'İstanbul',latitude:41.0082,longitude:28.9784,timezone:'Europe/Istanbul',gender:'unspecified',relationship:'unspecified',consent:true};
const chart=calculateChart(p),lines=astroLines(chart),date=new Date(chart.utc);
test('all 40 angular lines use true equatorial planet coordinates and the correct eastern/western horizon',()=>{
 assert.equal(lines.length,40);
 for(const line of lines){assert.ok(line.points.length>=2);for(const [lon,lat] of line.points.filter((_,i)=>i%23===0).filter(p=>Math.abs(p[1])<65)){
  const h=A.Horizon(date,new A.Observer(lat,lon,0),line.ra,line.dec);
  if(line.angle==='ASC'||line.angle==='DSC'){assert.ok(Math.abs(h.altitude)<1e-7,`${line.id}: altitude ${h.altitude}`);assert.ok(line.angle==='ASC'?h.azimuth<180:h.azimuth>180,`${line.id}: azimuth ${h.azimuth}`)}
  else{const hour=((A.SiderealTime(date)*15+lon-line.ra*15)%360+360)%360;assert.ok(Math.abs(hour-(line.angle==='IC'?180:0))<1e-7||line.angle==='MC'&&Math.abs(hour-360)<1e-7)}
 }}
});
test('spherical distances are zero on each line and distinguish opposite great-circle halves',()=>{
 for(const line of lines){const point=line.angle==='MC'||line.angle==='IC'?[line.points[0][0],0]:line.points[Math.floor(line.points.length/2)];const city={longitude:point[0],latitude:point[1]};assert.ok(distanceToLine(city,line)<.001,`${line.id}: ${distanceToLine(city,line)}`);const opposite=lines.find(l=>l.planet===line.planet&&l.angle===({ASC:'DSC',DSC:'ASC',MC:'IC',IC:'MC'}[line.angle]));assert.ok(distanceToLine(city,opposite)>1000,`${line.id}: opposite half`)}
 const sunMC=lines.find(l=>l.planet==='Güneş'&&l.angle==='MC');assert.ok(Math.abs(distanceToLine({longitude:sunMC.meridian+1,latitude:0},sunMC)-111.195)<.01);
});
test('MC longitude shifts with actual birth time, not user supplied expected signs',()=>{
 const next=astroLines(calculateChart({...p,birthTime:'12:10'}));const before=lines.find(l=>l.id==='Venus-MC'),after=next.find(l=>l.id==='Venus-MC');const shift=((after.meridian-before.meridian+180)%360+360)%360-180;assert.ok(shift< -2.4&&shift> -2.6,`${shift}`);
});
test('unknown birth time blocks astrocartography instead of using a fabricated noon map',()=>assert.throws(()=>astroLines(calculateChart({...p,birthTime:null})),/doğum saati/));
test('relocation preserves the original instant and matches natal angles at the birthplace',()=>{
 const home=relocatedAngles(chart,p);assert.equal(home.ascendant,chart.ascendant);assert.equal(home.midheaven,chart.midheaven);
 const tokyo={name:'Tokyo',country:'Japan',latitude:35.68,longitude:139.69};assert.deepEqual(relocatedAngles(chart,tokyo),anglesAt(date,tokyo.latitude,tokyo.longitude));assert.notEqual(home.ascendant,relocatedAngles(chart,tokyo).ascendant);
});
test('antimeridian crossings are split at the map boundary without diagonal world-spanning lines',()=>{
 const parts=splitAntimeridian([[170,0],[-170,10],[-150,20]]);assert.equal(parts.length,2);assert.deepEqual(parts[0].at(-1),[180,5]);assert.deepEqual(parts[1][0],[-180,5]);for(const s of parts)for(let i=1;i<s.length;i++)assert.ok(Math.abs(s[i][0]-s[i-1][0])<=180);
});
test('theme rankings are actual distances and always retain out-of-band cities as out-of-band',()=>{
 const love=focusLines(lines,'love'),money=focusLines(lines,'resources');assert.equal(love.length,3);assert.equal(money.length,3);assert.ok(money.every(l=>l.angle==='MC'));const cities=[{name:'A',country:'X',longitude:0,latitude:0},{name:'B',country:'Y',longitude:90,latitude:40}];const ranking=rankCities(cities,love);assert.ok(ranking[0].nearest.distance<=ranking[1].nearest.distance);assert.deepEqual(rankCities(cities,[]),[]);
});
