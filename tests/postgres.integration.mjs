import assert from 'node:assert/strict';
import {database,getPool,postgresParameters} from '../lib/db.ts';
import {socialApi} from '../lib/social-api.ts';
const db=database(),tag=crypto.randomUUID().slice(0,8),ids=[`qa_pg_a_${tag}`,`qa_pg_b_${tag}`,`qa_pg_c_${tag}`],handles=ids.map((_,i)=>`qa_${i}_${tag}`),producer=crypto.randomUUID(),article=crypto.randomUUID();
const profile={firstName:'Veritabanı',lastName:'Sınaması',birthDate:'1985-01-15',birthTime:'12:00',place:'İstanbul',latitude:41.0082,longitude:28.9784,timezone:'Europe/Istanbul',gender:'unspecified',relationship:'platonic',consent:true};
const user=i=>({userId:ids[i],email:`qa_${i}@example.test`});
async function req(path,method='GET',value,index=0){const result=await socialApi({req:new Request(`http://localhost/api/${path}`,{method,headers:{'Content-Type':'application/json'},body:method==='GET'?undefined:JSON.stringify(value||{})}),path:path.split('?')[0],method,user:index===null?null:user(index),isAdmin:false});return {status:result.status,data:await result.json()};}
const settings=i=>({handle:handles[i],displayName:'Veritabanı Sınaması',bio:'Geçici doğrulama kaydı',discoverable:i!==2,shareChart:i!==2});
try {
 assert.equal(postgresParameters("SELECT '?' AS literal, ? AS bound, 'it''s?' AS quoted"),"SELECT '?' AS literal, $1 AS bound, 'it''s?' AS quoted");
 for(const [i,id] of ids.entries())await db.prepare('INSERT INTO profiles(user_id,email,name,data,updated_at) VALUES(?,?,?,?,?)').bind(id,user(i).email,'Sınama',JSON.stringify(profile),new Date().toISOString()).run();
 assert.equal((await req('friends/search?q=qa','GET',undefined,null)).status,401);
 for(let i=0;i<3;i++)assert.equal((await req('social/me','PUT',settings(i),i)).status,200);
 assert.equal((await req('social/me','PUT',settings(0),2)).status,409);
 assert.equal((await req(`friends/search?q=${handles[2]}`)).data.length,0);
 assert.equal((await req(`friends/search?q=${handles[1]}`)).data[0].connection,'none');
 assert.equal((await req('friends/requests','POST',{handle:handles[1]})).status,200);
 const incoming=(await req('friends','GET',undefined,1)).data.incoming;assert.equal(incoming.length,1);
 const requestId=incoming[0].id;
 assert.equal((await req(`friends/members/${handles[1]}`)).data.chart,null);
 assert.equal((await req(`friends/requests/${requestId}`,'PATCH',{action:'accept'})).status,403);
 assert.equal((await req(`friends/requests/${requestId}`,'PATCH',{action:'accept'},1)).status,200);
 const shared=(await req(`friends/members/${handles[1]}`)).data;assert.equal(shared.chart.positions.length,10);
 for(const key of ['utc','local','birthDate','birthTime','place','latitude','longitude','email'])assert.ok(!(key in shared.chart));
 await db.prepare("INSERT INTO applications(id,user_id,display_name,specialty,bio,experience,status,created_at) VALUES(?,?,?,'Astroloji',?,?,'approved',?)").bind(producer,ids[0],'Geçici Sınama','Geçici üretici kaydı','Sınama',new Date().toISOString()).run();
 await db.prepare("INSERT INTO articles(id,user_id,title,body,category,period,created_at) VALUES(?,?,?,?,'Astroloji','guide',?)").bind(article,ids[0],'Geçici sınama','Geçici veritabanı doğrulaması',new Date().toISOString()).run();
 for(let count=0;count<2;count++)for(const action of ['like','bookmark'])assert.equal((await req(`community/articles/${article}/${action}`,'PUT',{active:true},1)).status,200);
 assert.equal((await req(`community/follow/${producer}`,'PUT',{active:true},1)).status,200);
 const feed=(await req('community','GET',undefined,1)).data,post=feed.posts.find(x=>x.id===article);assert.equal(post.likes,1);assert.equal(post.liked,true);assert.equal(post.saved,true);assert.ok(feed.following.includes(producer));
 const publicPost=(await req('community','GET',undefined,null)).data.posts.find(x=>x.id===article);assert.equal(publicPost.liked,false);assert.ok(!('user_id' in publicPost));
 assert.ok((await req('community/bookmarks','GET',undefined,1)).data.some(x=>x.id===article));
 assert.ok(!(await req('community/bookmarks','GET',undefined,2)).data.some(x=>x.id===article));
 const comment=(await req(`community/articles/${article}/comments`,'POST',{body:'Geçici yorum'},1)).data.id;
 assert.equal((await req(`community/comments/${comment}`,'DELETE',{},2)).status,403);
 assert.equal((await req(`community/comments/${comment}`,'DELETE',{},0)).status,200);
 await assert.rejects(db.batch([db.prepare('UPDATE profiles SET name=? WHERE user_id=?').bind('Should roll back',ids[0]),db.prepare('INSERT INTO profiles(user_id) VALUES(?)').bind(ids[0])]));
 assert.equal((await db.prepare('SELECT name FROM profiles WHERE user_id=?').bind(ids[0]).first()).name,'Sınama');
 console.log('PASS Postgres persistence, parameter binding, rollback, private friendships, Unicode search, likes, bookmarks, follows and comment ownership.');
} finally {
 await db.batch([
  ...['article_likes','article_bookmarks','article_comments'].map(table=>db.prepare(`DELETE FROM ${table} WHERE article_id=?`).bind(article)),
  db.prepare('DELETE FROM creator_follows WHERE expert_id=?').bind(producer),
  db.prepare('DELETE FROM articles WHERE id=?').bind(article),db.prepare('DELETE FROM applications WHERE id=?').bind(producer),
  ...ids.flatMap(id=>[db.prepare('DELETE FROM friendships WHERE requester_id=? OR addressee_id=?').bind(id,id),db.prepare('DELETE FROM social_profiles WHERE user_id=?').bind(id),db.prepare('DELETE FROM profiles WHERE user_id=?').bind(id)])]);
 await getPool().end();
}
