import test,{after,mock} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {Pool} from 'pg';
import {getPool} from '../lib/db.ts';
import {calculateChart,skyFor} from '../lib/astrology.ts';
import {manualAnalysis} from '../lib/manual-compatibility.ts';
assert.ok(process.env.DATABASE_URL_UNPOOLED,'Load .env.local for the isolated Postgres test.');
const schema=`fixture_manual_${randomUUID().replaceAll('-','')}`;
const admin=new Pool({connectionString:process.env.DATABASE_URL_UNPOOLED,max:1});
await admin.query(`CREATE SCHEMA "${schema}"`);
for(const t of ['profiles','applications','articles','readings','social_profiles','friendships','article_likes','article_bookmarks','creator_follows','article_comments','tarot_sessions'])await admin.query(`CREATE TABLE "${schema}".${t} (LIKE public.${t} INCLUDING ALL)`);
await admin.query(`SET search_path TO "${schema}"`);
await admin.query(await readFile(new URL('../drizzle/postgres/0004_happy_calypso.sql',import.meta.url),'utf8'));
const url=new URL(process.env.DATABASE_URL_UNPOOLED);url.searchParams.set('options',`-c search_path=${schema}`);process.env.DATABASE_URL=url.href;
after(async()=>{try{await getPool().end();}finally{try{await admin.query(`DROP SCHEMA "${schema}" CASCADE`);}finally{await admin.end();}}});
let active=null;
const users=[0,1].map(()=>({userId:randomUUID(),sessionId:randomUUID(),email:'fixture@example.test',fullName:'Fixture'}));
mock.module(new URL('../app/auth.ts',import.meta.url).href,{namedExports:{getAppUser:async()=>active,isAdministrator:()=>false}});
const route=await import('../app/api/[...path]/route.ts');
async function call(path,method='GET',data,status=200,origin='http://localhost'){
 const response=await route[method](new Request(`http://localhost/api/${path}`,{method,headers:method==='GET'?{}:{origin,'content-type':'application/json'},body:data===undefined?undefined:JSON.stringify(data)}));
 assert.equal(response.status,status,`${method} ${path}`);assert.equal(response.headers.get('Cache-Control'),'private, no-store');return response.json();
}
const input={name:'Deneme kişi',signs:{Güneş:0,Ay:2,Yükselen:7},degrees:{Güneş:0}};
const own=calculateChart({firstName:'Örnek',lastName:'Kişi',birthDate:'2002-09-26',birthTime:'10:15',place:'Edirne',latitude:41.6771,longitude:26.5557,timezone:'Europe/Istanbul',gender:'unspecified',relationship:'unspecified',consent:true});

test('save, retry, reload, edit and delete are private to the authenticated owner',async()=>{
 const id=randomUUID(),path=`manual-people/${id}`;
 await call('manual-people','GET',undefined,401);await call(path,'PUT',input,401);
 active=users[0];await call(path,'PUT',input,403,'https://other.example');
 const first=await call(path,'PUT',input);assert.deepEqual(first.input,input);assert.equal(first.id,id);
 const retried=await call(path,'PUT',input);assert.equal(retried.createdAt,first.createdAt);assert.equal((await call('manual-people')).length,1);
 active=users[1];assert.deepEqual(await call('manual-people'),[]);await call(path,'PUT',{name:'Attack',signs:{Güneş:1}},404);await call(path,'DELETE',undefined,404);
 active={...users[0],sessionId:randomUUID()};const reloaded=(await call('manual-people'))[0];assert.deepEqual(reloaded.input,input);assert.deepEqual(manualAnalysis(own,reloaded.input).comparison,manualAnalysis(own,input).comparison);
 const modified={name:'Yeni ad',signs:{Güneş:6,Ay:2,Yükselen:7}};await call(path,'PUT',modified);assert.equal((await call('manual-people')).length,1);assert.deepEqual((await call('manual-people'))[0].input,modified);
 const baseline=manualAnalysis(own,modified).comparison;const today=manualAnalysis(own,input,skyFor('daily',new Date('2026-10-13T09:00:00Z'))),tomorrow=manualAnalysis(own,input,skyFor('daily',new Date('2026-10-14T09:00:00Z')));assert.deepEqual(today.comparison,tomorrow.comparison);assert.equal(tomorrow.updates.date,'2026-10-14');assert.equal(baseline.energy,null);assert.equal(baseline.basis,'signs');
 const approx={birthDate:'1999-08-12',location:{name:'Edirne',latitude:41.6771,longitude:26.5557,timezone:'Europe/Istanbul'},dayPart:1};
 await call(path,'PUT',approx);
 assert.deepEqual((await call('manual-people'))[0].input,approx);
 await call(path,'DELETE');assert.deepEqual(await call('manual-people'),[]);
});
test('partial fields stay optional, invalid and owner-supplied fields are rejected',async()=>{
 active=users[0];const path=`manual-people/${randomUUID()}`;
 const record=await call(path,'PUT',{signs:{Güneş:0}});assert.equal(record.input.signs.Güneş,0);assert.equal('birthTime' in record.input,false);
 await call(`manual-people/${randomUUID()}`,'PUT',{},400);await call(path,'PUT',{...input,userId:users[1].userId},400);await call(path,'PUT',{birthDate:'2026-02-30',signs:{Güneş:0}},400);await call(path,'PUT',{signs:{Güneş:12}},400);
 assert.deepEqual((await call('manual-people'))[0].input,{signs:{Güneş:0}});
 await call(path,'DELETE');
});
test('deleting Astral data removes saved manual people only for that account',async()=>{
 const ids=users.map(()=>randomUUID());
 for(const [i,user] of users.entries()){active=user;await call(`manual-people/${ids[i]}`,'PUT',input);}
 active=users[0];await call('profile','DELETE');assert.deepEqual(await call('manual-people'),[]);
 active=users[1];assert.equal((await call('manual-people'))[0].id,ids[1]);await call('profile','DELETE');assert.deepEqual(await call('manual-people'),[]);
});
