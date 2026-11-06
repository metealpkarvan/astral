import test,{mock,after} from 'node:test';
import {readFile} from 'node:fs/promises';
import {Pool} from 'pg';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {getPool} from '../lib/db.ts';
import {startTarot,revealTarot,tarotStatus} from '../lib/tarot-service.ts';

// Exercise the migration and account flows in isolated tables on real Postgres.
// Production's old daily index remains intact until the new deployment is ready.
const fixtureSchema=`fixture_tarot_${randomUUID().replaceAll('-','')}`;
const adminPool=new Pool({connectionString:process.env.DATABASE_URL_UNPOOLED,max:1});
const setup=await adminPool.connect();
const migrationUser=`fixture_migration_${randomUUID()}`,migrationReading=randomUUID();
try{
 await setup.query(`CREATE SCHEMA "${fixtureSchema}"`);
 await setup.query(`SET search_path TO "${fixtureSchema}", public`);
 await setup.query('CREATE TABLE tarot_sessions (LIKE public.tarot_sessions INCLUDING DEFAULTS INCLUDING CONSTRAINTS)');
 await setup.query('CREATE TABLE readings (LIKE public.readings INCLUDING DEFAULTS INCLUDING CONSTRAINTS)');
 await setup.query('CREATE UNIQUE INDEX idx_tarot_daily_user ON tarot_sessions(user_id,day_key)');
 await setup.query('INSERT INTO readings(id,user_id,data,created_at) VALUES($1,$2,$3,$4)',[migrationReading,migrationUser,JSON.stringify({draws:[{id:0,reversed:false}],topic:'general',intention:''}),'2026-10-10T10:00:00.000Z']);
 await setup.query("INSERT INTO tarot_sessions(id,user_id,day_key,deck,count,topic,intention,reading_id,created_at) VALUES($1,$2,'2026-10-10','[]',3,'general','',$3,$4)",[randomUUID(),migrationUser,migrationReading,'2026-10-10T10:00:00.000Z']);
 await setup.query(await readFile(new URL('../drizzle/postgres/0003_known_otto_octavius.sql',import.meta.url),'utf8'));
}finally{setup.release();}
const fixtureUrl=new URL(process.env.DATABASE_URL_UNPOOLED);
fixtureUrl.searchParams.set('options',`-c search_path=${fixtureSchema},public`);
process.env.DATABASE_URL=fixtureUrl.href;
after(async()=>{await getPool().end();await adminPool.query(`DROP SCHEMA "${fixtureSchema}" CASCADE`);await adminPool.end();});

test('migration assigns completed legacy sessions to the actual card count',async()=>{
 const status=await tarotStatus(migrationUser,new Date('2026-10-10T10:00:00Z'));
 assert.equal(status.spreads[1].remaining,0);assert.equal(status.spreads[1].reading.id,migrationReading);
 assert.equal(status.spreads[1].session.count,1);assert.equal(status.spreads[3].remaining,1);assert.equal(status.totalRemaining,1);
});

test('sealed decks, daily limits, races, retries, archived readings and account isolation on real Postgres',async()=>{
 const uid=`fixture_tarot_${randomUUID()}`,other=`fixture_tarot_${randomUUID()}`,legacy=`fixture_tarot_${randomUUID()}`;
 const now=new Date('2026-10-10T10:00:00Z'),next=new Date('2026-10-10T21:00:00Z');
 const config={count:3,topic:'love',intention:'Test niyeti'};
 try{
  assert.equal((await tarotStatus(uid,now)).status,'idle');assert.equal((await tarotStatus(uid,now)).totalRemaining,2);
  const starts=await Promise.all(Array.from({length:4},()=>startTarot(uid,config,now)));
  assert.equal(new Set(starts.map(s=>s.session.id)).size,1);
  const started=starts[0];assert.equal(started.remaining,1);assert.equal(started.reading,null);
  assert.equal('deck' in started.session,false);assert.equal('draws' in started.session,false);
  const stored=await getPool().query('SELECT deck FROM tarot_sessions WHERE id=$1',[started.session.id]);
  const deck=JSON.parse(stored.rows[0].deck);assert.equal(deck.length,78);assert.equal(new Set(deck.map(c=>c.id)).size,78);
  const resumed=await startTarot(uid,{count:3,topic:'career',intention:'Değiştir'},now);
  assert.deepEqual(resumed,started); // Reload/changed options cannot reshuffle a sealed deck.
  await assert.rejects(()=>revealTarot(other,{sessionId:started.session.id,slots:[0,1,2]},now));
  await assert.rejects(()=>revealTarot(uid,{sessionId:started.session.id,slots:[0,0,1]},now));
  await assert.rejects(()=>revealTarot(uid,{sessionId:started.session.id,slots:[0,1]},now));
  await assert.rejects(()=>revealTarot(uid,{sessionId:started.session.id,slots:[0,1,78]},now));
  const results=await Promise.all([[0,1,2],[5,6,7],[10,11,12]].map(slots=>revealTarot(uid,{sessionId:started.session.id,slots},now)));
  assert.equal(new Set(results.map(r=>r.reading.id)).size,1);assert.ok(results.every(r=>r.remaining===0&&r.status==='complete'));
  const result=results[0];assert.ok([[0,1,2],[5,6,7],[10,11,12]].some(slots=>JSON.stringify(slots.map(i=>deck[i]))===JSON.stringify(result.reading.draws)));
  assert.equal(result.reading.interpretation.cards.length,3);
  assert.deepEqual(await tarotStatus(uid,now),result);
  assert.deepEqual(await startTarot(uid,config,now),result);
  assert.equal((await getPool().query('SELECT count(*) FROM readings WHERE user_id=$1',[uid])).rows[0].count,'1');
  assert.equal((await tarotStatus(other,now)).remaining,1);
  const pairedStarts=await Promise.all([1,3,1,3].map(count=>startTarot(other,{...config,count},now)));
  assert.equal(new Set(pairedStarts.map(s=>s.session.id)).size,2);
  const pairedResults=await Promise.all(pairedStarts.map(s=>revealTarot(other,{sessionId:s.session.id,slots:s.session.count===1?[9]:[10,11,12]},now)));
  assert.equal(new Set(pairedResults.map(s=>s.reading.id)).size,2);
  assert.equal((await tarotStatus(other,now)).totalRemaining,0);
  assert.equal((await getPool().query('SELECT count(*) FROM readings WHERE user_id=$1',[other])).rows[0].count,'2');
  const singleStarts=await Promise.all(Array.from({length:4},()=>startTarot(uid,{count:1,topic:'career',intention:'Ayrı açılım'},now)));
  assert.equal(new Set(singleStarts.map(s=>s.session.id)).size,1);assert.notEqual(singleStarts[0].session.id,started.session.id);
  assert.equal(singleStarts[0].spreads[3].remaining,0);assert.equal(singleStarts[0].remaining,1);assert.equal(singleStarts[0].totalRemaining,1);
  const singleResults=await Promise.all([3,8,20].map(slot=>revealTarot(uid,{sessionId:singleStarts[0].session.id,slots:[slot]},now)));
  assert.equal(new Set(singleResults.map(s=>s.reading.id)).size,1);
  assert.equal(singleResults[0].reading.draws.length,1);assert.equal(singleResults[0].totalRemaining,0);
  assert.ok(Object.values(singleResults[0].spreads).every(s=>s.remaining===0));
  assert.equal((await getPool().query('SELECT count(*) FROM readings WHERE user_id=$1',[uid])).rows[0].count,'2');
  const replay=await startTarot(uid,{count:1,topic:'love',intention:'Tekrar'},now);
  assert.equal(replay.reading.id,singleResults[0].reading.id);assert.equal(replay.totalRemaining,0);
  const refreshed=await tarotStatus(uid,now);assert.equal(refreshed.spreads[1].reading.id,singleResults[0].reading.id);assert.equal(refreshed.spreads[3].reading.id,result.reading.id);
  const tomorrow=await startTarot(uid,{count:1,topic:'general',intention:''},next);
  assert.notEqual(tomorrow.session.id,started.session.id);assert.equal(tomorrow.remaining,1);assert.equal(tomorrow.totalRemaining,2);assert.equal(tomorrow.spreads[3].status,'idle');
  await assert.rejects(()=>revealTarot(uid,{sessionId:started.session.id,slots:[0,1,2]},next));
  const single=await revealTarot(uid,{sessionId:tomorrow.session.id,slots:[77]},next);
  assert.equal(single.reading.draws.length,1);assert.equal(single.reading.interpretation.cards[0].position,'Günün mesajı');
  assert.equal((await tarotStatus(uid,now)).reading.id,result.reading.id);
  const priorId=randomUUID();await getPool().query('INSERT INTO readings(id,user_id,data,created_at) VALUES($1,$2,$3,$4)',[priorId,legacy,JSON.stringify({draws:[{id:0,reversed:false}],topic:'general',intention:''}),now.toISOString()]);
  const legacyState=await tarotStatus(legacy,now);assert.equal(legacyState.spreads[1].remaining,0);assert.equal(legacyState.spreads[3].remaining,1);assert.equal(legacyState.totalRemaining,1);assert.equal((await startTarot(legacy,{...config,count:1},now)).reading.id,priorId);assert.equal((await startTarot(legacy,config,now)).status,'selecting');
 }finally{await getPool().query('DELETE FROM tarot_sessions WHERE user_id=ANY($1::text[])',[[uid,other,legacy]]);await getPool().query('DELETE FROM readings WHERE user_id=ANY($1::text[])',[[uid,other,legacy]]);}
});

test('HTTP routes require own verified account and prohibit client-provided cards',async()=>{
 const userId=`fixture_tarot_http_${randomUUID()}`;let user=null;
 mock.module(new URL('../app/auth.ts',import.meta.url).href,{namedExports:{getAppUser:async()=>user,isAdministrator:()=>false}});
 const route=await import('../app/api/[...path]/route.ts');
 const call=(path,body,origin='https://astral.example')=>route.POST(new Request(`https://astral.example/api/${path}`,{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(body)}));
 try{
  assert.equal((await call('tarot/start',{count:3,topic:'general',intention:''})).status,401);
  user={userId,sessionId:'fixture_session',email:'fixture@example.invalid'};
  assert.equal((await call('tarot/start',{count:3,topic:'general',intention:''},'https://evil.example')).status,403);
  assert.equal((await call('readings',{draws:[{id:0,reversed:false}],topic:'general',intention:''})).status,405);
  assert.equal((await call('tarot/start',{count:2,topic:'general',intention:''})).status,400);
  const start=await (await call('tarot/start',{count:1,topic:'general',intention:''})).json();
  assert.equal(start.status,'selecting');assert.equal(start.session.deck,undefined);
  assert.equal((await call('tarot/reveal',{sessionId:start.session.id,slots:[1],draws:[{id:19,reversed:false}]})).status,400);
  const result=await (await call('tarot/reveal',{sessionId:start.session.id,slots:[1]})).json();
  assert.equal(result.remaining,0);
  const archive=await (await route.GET(new Request('https://astral.example/api/readings'))).json();
  assert.equal(archive.length,1);assert.equal(archive[0].id,result.reading.id);assert.deepEqual(archive[0].interpretation,result.reading.interpretation);
  user={...user,userId:`another_${userId}`};assert.deepEqual(await (await route.GET(new Request('https://astral.example/api/readings'))).json(),[]);
  user={...user,userId};
  const removed=await route.DELETE(new Request('https://astral.example/api/profile',{method:'DELETE',headers:{origin:'https://astral.example','content-type':'application/json'},body:'{}'}));assert.equal(removed.status,200);
  const afterRemoval=await (await route.GET(new Request('https://astral.example/api/tarot'))).json();
  assert.equal(afterRemoval.spreads[1].remaining,0);assert.equal(afterRemoval.spreads[1].status,'complete');assert.equal(afterRemoval.spreads[1].reading,null);assert.equal(afterRemoval.spreads[3].remaining,1);assert.equal(afterRemoval.totalRemaining,1);
  assert.equal((await call('tarot/start',{count:1,topic:'general',intention:''})).status,200);
  const marker=(await getPool().query('SELECT deck,intention FROM tarot_sessions WHERE user_id=$1',[userId])).rows[0];assert.equal(marker.deck,'[]');assert.equal(marker.intention,'');
  const threeStart=await (await call('tarot/start',{count:3,topic:'love',intention:'Diğer hak'})).json();
  const threeResult=await (await call('tarot/reveal',{sessionId:threeStart.session.id,slots:[0,1,2]})).json();
  assert.equal(threeResult.reading.draws.length,3);assert.equal(threeResult.totalRemaining,0);
  const removeAgain=await route.DELETE(new Request('https://astral.example/api/profile',{method:'DELETE',headers:{origin:'https://astral.example','content-type':'application/json'},body:'{}'}));assert.equal(removeAgain.status,200);
  const bothDeleted=await (await route.GET(new Request('https://astral.example/api/tarot'))).json();
  assert.equal(bothDeleted.totalRemaining,0);assert.ok(Object.values(bothDeleted.spreads).every(s=>s.status==='complete'&&s.reading===null));
  assert.equal((await getPool().query('SELECT count(*) FROM readings WHERE user_id=$1',[userId])).rows[0].count,'0');
 }finally{await getPool().query('DELETE FROM tarot_sessions WHERE user_id=$1',[userId]);await getPool().query('DELETE FROM readings WHERE user_id=$1',[userId]);mock.restoreAll();}
});
