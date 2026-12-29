import test,{after} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {Pool} from 'pg';
import {getPool} from '../lib/db.ts';
import {socialApi} from '../lib/social-api.ts';

// Run the real service against isolated tables; never fall back to public.
assert.ok(process.env.DATABASE_URL_UNPOOLED,'Load .env.local to run the Postgres integration test.');
const schema=`fixture_friends_${randomUUID().replaceAll('-','')}`;
const admin=new Pool({connectionString:process.env.DATABASE_URL_UNPOOLED,max:1});
await admin.query(`CREATE SCHEMA "${schema}"`);
for(const table of ['profiles','social_profiles','friendships'])await admin.query(`CREATE TABLE "${schema}".${table} (LIKE public.${table} INCLUDING ALL)`);
const url=new URL(process.env.DATABASE_URL_UNPOOLED);
url.searchParams.set('options',`-c search_path=${schema}`);
process.env.DATABASE_URL=url.href;
after(async()=>{try{await getPool().end();}finally{try{await admin.query(`DROP SCHEMA "${schema}" CASCADE`);}finally{await admin.end();}}});
const profile={firstName:'Özel isim',lastName:'Özel soyisim',birthDate:'2002-09-26',birthTime:'10:15',place:'Edirne',latitude:41.6771,longitude:26.5557,timezone:'Europe/Istanbul',gender:'male',relationship:'platonic',consent:true};
async function seed(handle,overrides={},discoverable=true){
 const uid=randomUUID(),now=new Date().toISOString();
 await getPool().query('INSERT INTO profiles(user_id,email,name,data,updated_at) VALUES($1,$2,$3,$4,$5)',[uid,`${uid}@example.test`,'Private account name',JSON.stringify({...profile,...overrides}),now]);
 await getPool().query('INSERT INTO social_profiles(user_id,handle,display_name,bio,discoverable,share_chart,updated_at) VALUES($1,$2,$3,$4,$5,0,$6)',[uid,handle,'Görünen ad','',discoverable?1:0,now]);
 return uid;
}
async function call(uid,path,method='GET',body,status=200){
 const response=await socialApi({req:new Request(`http://localhost/api/${path}`,{method,body:body===undefined?undefined:JSON.stringify(body)}),path:path.split('?')[0],method,user:uid?{userId:uid,email:`${uid}@example.test`}:null,isAdmin:false});
 assert.equal(response.status,status,`${method} ${path}`);
 assert.equal(response.headers.get('Cache-Control'),'private, no-store');
 return response.json();
}
const inspectPrivacy=m=>{
 assert.deepEqual(Object.keys(m.chart).sort(),['positions','ascendant','midheaven','houses','aspects','elements','unknownTime','warning'].sort());
 for(const key of ['birthDate','birthTime','place','latitude','gender','relationship','email','user_id','utc','local','timezone','firstName','lastName'])assert.ok(!(key in m)&&!(key in m.chart),`Private key ${key}`);
 // Celestial longitude is public chart geometry, not birth place longitude.
 for(const value of ['Özel isim','Özel soyisim','Private account name','example.test','Edirne','2002-09-26','Europe/Istanbul'])assert.ok(!JSON.stringify(m).includes(value),`Private value ${value}`);
 assert.equal(m.chart.positions.length,10);assert.ok(m.compatibility.placements.length===3);
 assert.equal(m.compatibility.themes.length,8);assert.ok(m.compatibility.themes.every(t=>t.text===t.summary));assert.ok(m.compatibility.energy>=5&&m.compatibility.energy<=95);
 assert.ok(m.updates.date&&m.updates.themes.length===8);assert.equal(m.updates.baseline,m.compatibility.energy);
};

test('accepted friends share charts in both directions, including false legacy flags; outsiders and pending requests cannot',async()=>{
 const a=await seed('test_a'),b=await seed('test_b',{birthDate:'1999-04-14',birthTime:'17:30'}),c=await seed('test_c');
 await call(null,'friends','GET',undefined,401);
 assert.equal((await call(c,'friends/members/test_b')).chart,null);
 assert.equal((await call(c,'friends/search?q=test_b'))[0].bigThree,null);
 await call(a,'friends/requests','POST',{handle:'test_b'});
 await call(a,'friends/requests','POST',{handle:'test_b'});
 const incoming=(await call(b,'friends')).incoming;
 assert.equal(incoming.length,1);const id=incoming[0].id;
 const pending=await call(a,'friends/members/test_b');
 assert.equal(pending.chart,null);assert.equal(pending.bigThree,null);assert.equal(pending.compatibility,null);assert.equal(pending.updates,null);
 await call(a,`friends/requests/${id}`,'PATCH',{action:'accept'},403);
 await call(c,`friends/requests/${id}`,'PATCH',{action:'accept'},404);
 await call(b,`friends/requests/${id}`,'PATCH',{action:'accept'});
 for(const [uid,handle] of [[a,'test_b'],[b,'test_a']]){
  const member=await call(uid,`friends/members/${handle}`);
  assert.equal(member.connection,'accepted');assert.equal(member.chartShared,true);assert.ok(member.bigThree);inspectPrivacy(member);
  assert.ok((await call(uid,'friends')).friends[0].bigThree);
  assert.equal((await call(uid,'social/me')).shareChart,false);
 }
 assert.ok((await call(a,'friends/search?q=test_b'))[0].bigThree);
 assert.equal((await call(c,'friends/members/test_b')).chart,null);
 assert.equal((await call(c,'friends/members/test_b')).compatibility,null);
 const before=await call(a,'friends/members/test_b');
 await getPool().query('UPDATE profiles SET data=$1 WHERE user_id=$2',[JSON.stringify({...profile,birthDate:'1999-04-14',birthTime:'23:30'}),b]);
 const afterUpdate=await call(a,'friends/members/test_b');
 assert.notDeepEqual(afterUpdate.chart,before.chart);assert.notDeepEqual(afterUpdate.compatibility,before.compatibility);
 await getPool().query('UPDATE profiles SET data=$1 WHERE user_id=$2',[JSON.stringify({...profile,birthDate:'1999-04-14',birthTime:null}),b]);
 const unknown=await call(a,'friends/members/test_b');
 assert.equal(unknown.bigThree.moon,null);assert.equal(unknown.bigThree.ascendant,null);
 assert.equal(unknown.compatibility.limited,true);
 assert.ok(unknown.compatibility.aspects.every(p=>!['Ay','Yükselen'].includes(p.theirs)));
 await call(a,`friends/requests/${id}`,'PATCH',{action:'remove'});
 const removed=await call(a,'friends/members/test_b');assert.equal(removed.chart,null);assert.equal(removed.bigThree,null);assert.equal(removed.compatibility,null);assert.equal(removed.updates,null);
 assert.equal((await call(b,'friends')).friends.length,0);
});

test('already accepted hidden friends need no migration; public summary setting does not revoke friendship sharing',async()=>{
 const a=await seed('legacy_a'),b=await seed('legacy_b',{},false),stranger=await seed('legacy_c');
 const id=randomUUID(),now=new Date().toISOString();
 await getPool().query("INSERT INTO friendships(id,requester_id,addressee_id,pair_key,status,created_at,updated_at) VALUES($1,$2,$3,$4,'accepted',$5,$5)",[id,a,b,JSON.stringify([a,b].sort()),now]);
 assert.ok((await call(a,'friends/members/legacy_b')).compatibility);
 assert.ok((await call(b,'friends/members/legacy_a')).compatibility);
 await call(stranger,'friends/members/legacy_b','GET',undefined,404);
 assert.deepEqual(await call(stranger,'friends/search?q=legacy_b'),[]);
 await call(b,'social/me','PUT',{handle:'legacy_b',displayName:'Görünen ad',bio:'',discoverable:true,shareChart:true});
 assert.ok((await call(stranger,'friends/search?q=legacy_b'))[0].bigThree);
 assert.equal((await call(stranger,'friends/members/legacy_b')).chart,null);
 await call(b,'social/me','PUT',{handle:'legacy_b',displayName:'Görünen ad',bio:'',discoverable:false,shareChart:false});
 assert.ok((await call(a,'friends/members/legacy_b')).chart);
 await call(b,`friends/requests/${id}`,'PATCH',{action:'remove'});
 await call(a,'friends/members/legacy_b','GET',undefined,404);
 assert.ok((await call(b,'friends/members/legacy_b')).chart); // Own chart is always available.
});

test('presence is private, opt-out persists, and a removed friend loses access',async()=>{
 const {readFile}=await import('node:fs/promises');
 const sql=await readFile(new URL('../drizzle/postgres/0007_friend_presence.sql',import.meta.url),'utf8');
 await getPool().query(sql.replace('"public"."social_profiles"', '"social_profiles"'));
 const a=await seed('pulse_a'), b=await seed('pulse_b'), c=await seed('pulse_c');
 const path='social/presence';
 const pulse=uid=>call(uid,path,'POST',{watch:true});
 await call(null,path,'POST',{watch:true},401);
 await call(a,path,'POST',{watch:true,userId:b},400);
 await call(a,path,'PUT',{visible:false,userId:b},400);
 await call(a,'friends/requests','POST',{handle:'pulse_b'});
 const [{id}]=(await call(b,'friends')).incoming;
 assert.deepEqual((await pulse(a)).friends,[]);
 await call(b,'friends/requests/'+id,'PATCH',{action:'accept'});
 // No status is disclosed before the friend's first visit, even for accepted friends.
 assert.deepEqual((await pulse(a)).friends,[]);
 assert.equal((await call(a,'friends')).friends[0].requestId,id);
 await call(b,path,'POST',{watch:false});
 assert.deepEqual((await pulse(a)).friends.map(f=>[f.id,f.online]),[[id,true]]);
 assert.equal((await pulse(b)).friends[0].online,true);
 assert.deepEqual((await pulse(c)).friends,[]);
 assert.deepEqual((await call(a,path,'POST',{watch:false})).friends,[]);
 await getPool().query("UPDATE friend_presence SET last_seen_at=now()-interval '2 minutes' WHERE user_id=$1",[b]);
 const stale=await pulse(a);
 assert.equal(stale.friends[0].online,false);
 assert.ok(stale.friends[0].lastSeen<stale.now-100000);
 assert.equal(stale.friends[0].lastSeen%60000,0);
 assert.deepEqual(Object.keys(stale.friends[0]).sort(),['id','lastSeen','online']);
 await call(b,path,'PUT',{visible:false});
 assert.equal((await pulse(b)).visible,false);
 assert.deepEqual((await pulse(a)).friends,[]);
 assert.equal((await getPool().query('SELECT last_seen_at FROM friend_presence WHERE user_id=$1',[b])).rows[0].last_seen_at,null);
 await call(b,path,'PUT',{visible:true});
 assert.equal((await pulse(a)).friends[0].online,true);
 await call(a,'friends/requests/'+id,'PATCH',{action:'remove'});
 assert.deepEqual((await pulse(a)).friends,[]);
 assert.deepEqual((await pulse(b)).friends,[]);
 await getPool().query('DELETE FROM social_profiles WHERE user_id=$1',[b]);
 assert.equal((await getPool().query('SELECT * FROM friend_presence WHERE user_id=$1',[b])).rowCount,0);
});
