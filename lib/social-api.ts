import { NextResponse } from 'next/server';
import { z } from 'zod';
import { presencePulse, savePresenceVisibility } from './presence-service';
import { database } from './db';
import { calculateChart,signs,zodiac,skyFor,type Profile } from './astrology';
import type { Member,SharedChart } from './social';
import { compareCharts } from './synastry';
import { friendUpdates } from './friend-updates';
const settingsSchema=z.object({handle:z.string().trim().toLowerCase().regex(/^[a-z0-9_]{3,24}$/,'Kullanıcı adı 3–24 karakter; küçük harf, rakam veya alt çizgi olmalı.'),displayName:z.string().trim().min(2).max(60),bio:z.string().trim().max(240),discoverable:z.boolean(),shareChart:z.boolean()}).strict();
const toggleSchema=z.object({active:z.boolean()}).strict();
const reply=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
const fail=(error:string,status=400)=>reply({error},status);
async function read(req:Request){const raw=await req.text();if(raw.length>30000)throw new Error('Gönderilen içerik çok büyük.');try{return JSON.parse(raw)}catch{throw new Error('Geçersiz istek.')}}
type Row={user_id:string;handle:string;display_name:string;bio:string;discoverable:number;share_chart:number;data:string;friend_id?:string;requester_id?:string;addressee_id?:string;status?:string;created_at?:string};
const pair=(a:string,b:string)=>JSON.stringify([a,b]);
function member(row:Row,viewer:string):Member{
 const chart=calculateChart(JSON.parse(row.data) as Profile);
 return {handle:row.handle,displayName:row.display_name,bio:row.bio,bigThree:(row.share_chart||row.status==='accepted'||row.user_id===viewer)?{sun:signs[chart.positions[0].sign].name,moon:chart.unknownTime?null:signs[chart.positions[1].sign].name,ascendant:chart.ascendant===null?null:signs[zodiac(chart.ascendant).sign].name}:null,connection:row.user_id===viewer?'self':!row.friend_id?'none':row.status==='accepted'?'accepted':row.requester_id===viewer?'outgoing':'incoming',requestId:row.friend_id||null};
}
const sharedChart=(profile:Profile):SharedChart=>{const c=calculateChart(profile);return {positions:c.positions,ascendant:c.ascendant,midheaven:c.midheaven,houses:c.houses,aspects:c.aspects,elements:c.elements,unknownTime:c.unknownTime,warning:c.warning};};
const columns='s.user_id,s.handle,s.display_name,s.bio,s.discoverable,s.share_chart,p.data';
const postSql=`SELECT a.id,a.title,a.body,a.category,a.sign,a.period,a.created_at,p.display_name,p.id AS expert_id,
(SELECT COUNT(*) FROM article_likes l WHERE l.article_id=a.id) AS likes,
(SELECT COUNT(*) FROM article_comments c WHERE c.article_id=a.id) AS comments,
EXISTS(SELECT 1 FROM article_likes l WHERE l.article_id=a.id AND l.user_id=?) AS liked,
EXISTS(SELECT 1 FROM article_bookmarks b WHERE b.article_id=a.id AND b.user_id=?) AS saved
FROM articles a JOIN applications p ON a.user_id=p.user_id WHERE p.status='approved'`;
function posts(rows:Record<string,unknown>[]){return rows.map(r=>({...r,liked:!!r.liked,saved:!!r.saved}));}
export async function socialApi({req,path,method,user,isAdmin}:{req:Request;path:string;method:string;user:{userId:string;email:string}|null;isAdmin:boolean}){
 if(!/^(social|friends|community)(\/|$)/.test(path))return null;
 const db=database(),url=new URL(req.url),uid=user?.userId||'';
 const approvedArticle=(id:string)=>db.prepare("SELECT a.user_id FROM articles a JOIN applications p ON a.user_id=p.user_id WHERE a.id=? AND p.status='approved'").bind(id).first<{user_id:string}>();
 if(path==='community'&&method==='GET'){
  const [r,f]=await Promise.all([db.prepare(postSql+' ORDER BY a.created_at DESC LIMIT 50').bind(uid,uid).all(),user?db.prepare("SELECT f.expert_id FROM creator_follows f JOIN applications p ON f.expert_id=p.id WHERE f.user_id=? AND p.status='approved'").bind(uid).all():Promise.resolve({results:[]})]);
  return reply({posts:posts(r.results),following:f.results.map(r=>(r as {expert_id:string}).expert_id)});
 }
 const commentMatch=path.match(/^community\/articles\/([^/]+)\/comments$/);
 if(commentMatch&&method==='GET'){
  const a=await approvedArticle(commentMatch[1]);if(!a)return fail('İçerik bulunamadı.',404);
  const r=await db.prepare('SELECT c.id,c.body,c.created_at,c.user_id,s.handle,s.display_name FROM article_comments c JOIN social_profiles s ON c.user_id=s.user_id WHERE c.article_id=? ORDER BY c.created_at DESC LIMIT 100').bind(commentMatch[1]).all();
  return reply(r.results.map(r=>({id:r.id,body:r.body,createdAt:r.created_at,handle:r.handle,displayName:r.display_name,canDelete:!!user&&(r.user_id===uid||a.user_id===uid||isAdmin)})));
 }
 if(!user)return fail('Bu işlem için hesabına giriş yap.',401);
 if(path==='social/presence' && (method==='POST'||method==='PUT')){
  const input=await read(req);
  if(method==='PUT'){
   const choice=z.object({visible:z.boolean()}).strict().safeParse(input);
   if(!choice.success)return fail('Geçersiz görünürlük ayarı.');
   const saved=await savePresenceVisibility(uid,choice.data.visible);
   return saved?reply(saved):fail('Önce sosyal profilini oluştur.',404);
  }
  const pulse=z.object({watch:z.boolean()}).strict().safeParse(input);
  if(!pulse.success)return fail('Geçersiz durum isteği.');
  const snapshot=await presencePulse(uid,pulse.data.watch);
  return snapshot?reply(snapshot):fail('Önce sosyal profilini oluştur.',404);
 }
 if(path==='social/me'&&method==='GET'){const s=await db.prepare('SELECT handle,display_name,bio,discoverable,share_chart FROM social_profiles WHERE user_id=?').bind(uid).first();return reply(s?{handle:s.handle,displayName:s.display_name,bio:s.bio,discoverable:!!s.discoverable,shareChart:!!s.share_chart}:null);}
 if(path==='social/me'&&method==='PUT'){
  const s=settingsSchema.parse(await read(req));if(['admin','astral','support','destek','system'].includes(s.handle)||(s.handle==='metealp'&&!isAdmin))return fail('Bu kullanıcı adı yönetim için ayrılmış.');
  if(!await db.prepare('SELECT user_id FROM profiles WHERE user_id=?').bind(uid).first())return fail('Önce doğum profilini kaydet.');
  const taken=await db.prepare('SELECT user_id FROM social_profiles WHERE handle=? AND user_id<>?').bind(s.handle,uid).first();if(taken)return fail('Bu kullanıcı adı alınmış.',409);
  try{await db.prepare('INSERT INTO social_profiles(user_id,handle,display_name,bio,discoverable,share_chart,updated_at) VALUES(?,?,?,?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET handle=excluded.handle,display_name=excluded.display_name,bio=excluded.bio,discoverable=excluded.discoverable,share_chart=excluded.share_chart,updated_at=excluded.updated_at').bind(uid,s.handle,s.displayName,s.bio,s.discoverable?1:0,s.shareChart?1:0,new Date().toISOString()).run();}catch(e){if((e as {code?:string}).code==='23505')return fail('Bu kullanıcı adı alınmış.',409);throw e}return reply(s);
 }
 if(path==='friends/search'&&method==='GET'){
  const q=(url.searchParams.get('q')||'').trim().replace(/^@/,'').toLowerCase();if(q.length<2||q.length>60)return reply([]);
  const r=await db.prepare(`SELECT ${columns},f.id AS friend_id,f.requester_id,f.status FROM social_profiles s JOIN profiles p ON p.user_id=s.user_id LEFT JOIN friendships f ON (f.requester_id=? AND f.addressee_id=s.user_id) OR (f.addressee_id=? AND f.requester_id=s.user_id) WHERE s.discoverable=1 AND s.user_id<>? AND (strpos(s.handle,?)>0 OR strpos(lower(s.display_name),?)>0) ORDER BY s.handle LIMIT 20`).bind(uid,uid,uid,q,q).all<Row>();return reply(r.results.map(r=>member(r,uid)));
 }
 if(path==='friends'&&method==='GET'){
  const r=await db.prepare(`SELECT ${columns},f.id AS friend_id,f.requester_id,f.addressee_id,f.status,f.created_at FROM friendships f JOIN social_profiles s ON s.user_id=CASE WHEN f.requester_id=? THEN f.addressee_id ELSE f.requester_id END JOIN profiles p ON p.user_id=s.user_id WHERE f.requester_id=? OR f.addressee_id=? ORDER BY f.updated_at DESC`).bind(uid,uid,uid).all<Row>();
  return reply({friends:r.results.filter(r=>r.status==='accepted').map(r=>member(r,uid)),incoming:r.results.filter(r=>r.status==='pending'&&r.addressee_id===uid).map(r=>({id:r.friend_id,member:member(r,uid),createdAt:r.created_at})),outgoing:r.results.filter(r=>r.status==='pending'&&r.requester_id===uid).map(r=>({id:r.friend_id,member:member(r,uid),createdAt:r.created_at}))});
 }
 const memberMatch=path.match(/^friends\/members\/([a-z0-9_]{3,24})$/);
 if(memberMatch&&method==='GET'){
  const row=await db.prepare(`SELECT ${columns},f.id AS friend_id,f.requester_id,f.status FROM social_profiles s JOIN profiles p ON s.user_id=p.user_id LEFT JOIN friendships f ON (f.requester_id=? AND f.addressee_id=s.user_id) OR (f.addressee_id=? AND f.requester_id=s.user_id) WHERE s.handle=?`).bind(uid,uid,memberMatch[1]).first<Row>();if(!row)return fail('Profil bulunamadı.',404);
  if(!row.discoverable&&!row.friend_id&&row.user_id!==uid)return fail('Profil bulunamadı.',404);
  const m=member(row,uid),canSee=m.connection==='accepted'||m.connection==='self';
  const chart=canSee?sharedChart(JSON.parse(row.data)):null;
  const viewerProfile=m.connection==='accepted'?await db.prepare('SELECT data FROM profiles WHERE user_id=?').bind(uid).first<{data:string}>():null;
  const ownChart=viewerProfile?sharedChart(JSON.parse(viewerProfile.data)):null;
  const compatibility=chart&&ownChart?compareCharts(ownChart,chart):null;
  const updates=chart&&ownChart&&compatibility?friendUpdates(ownChart,chart,compatibility,skyFor('daily')):null;
  return reply({...m,chart,chartShared:canSee,compatibility,updates});
 }
 if(path==='friends/requests'&&method==='POST'){
  const p=z.object({handle:z.string().regex(/^[a-z0-9_]{3,24}$/)}).strict().parse(await read(req));
  if(!await db.prepare('SELECT user_id FROM social_profiles WHERE user_id=?').bind(uid).first())return fail('Arkadaş eklemek için önce kullanıcı adını oluştur.');
  const target=await db.prepare('SELECT user_id FROM social_profiles WHERE handle=? AND discoverable=1').bind(p.handle).first<{user_id:string}>();if(!target)return fail('Profil bulunamadı.',404);if(target.user_id===uid)return fail('Kendine arkadaşlık isteği gönderemezsin.');
  const key=pair(...[uid,target.user_id].sort() as [string,string]),id=crypto.randomUUID(),now=new Date().toISOString();
  await db.prepare("INSERT INTO friendships(id,requester_id,addressee_id,pair_key,status,created_at,updated_at) VALUES(?,?,?,?,'pending',?,?) ON CONFLICT(pair_key) DO NOTHING").bind(id,uid,target.user_id,key,now,now).run();return reply({sent:true});
 }
 const requestMatch=path.match(/^friends\/requests\/([^/]+)$/);
 if(requestMatch&&method==='PATCH'){
  const p=z.object({action:z.enum(['accept','decline','cancel','remove'])}).strict().parse(await read(req));
  const row=await db.prepare('SELECT requester_id,addressee_id,status FROM friendships WHERE id=? AND (requester_id=? OR addressee_id=?)').bind(requestMatch[1],uid,uid).first<{requester_id:string;addressee_id:string;status:string}>();if(!row)return fail('İstek bulunamadı.',404);
  if(p.action==='accept'||p.action==='decline'){if(row.addressee_id!==uid||row.status!=='pending')return fail('Bu isteği yalnızca alıcısı yanıtlayabilir.',403);}
  else if(p.action==='cancel'){if(row.requester_id!==uid||row.status!=='pending')return fail('Yalnızca gönderdiğin bekleyen isteği geri çekebilirsin.',403);}
  else if(row.status!=='accepted')return fail('Arkadaşlık bulunamadı.',404);
  if(p.action==='accept')await db.prepare("UPDATE friendships SET status='accepted',updated_at=? WHERE id=? AND addressee_id=? AND status='pending'").bind(new Date().toISOString(),requestMatch[1],uid).run();
  else await db.prepare('DELETE FROM friendships WHERE id=?').bind(requestMatch[1]).run();return reply({saved:true});
 }
 if(path==='community/bookmarks'&&method==='GET'){const r=await db.prepare(postSql+' AND EXISTS(SELECT 1 FROM article_bookmarks b WHERE b.article_id=a.id AND b.user_id=?) ORDER BY a.created_at DESC LIMIT 100').bind(uid,uid,uid).all();return reply(posts(r.results));}
 const toggleMatch=path.match(/^community\/articles\/([^/]+)\/(like|bookmark)$/);
 if(toggleMatch&&method==='PUT'){
  if(!await approvedArticle(toggleMatch[1]))return fail('İçerik bulunamadı.',404);const p=toggleSchema.parse(await read(req)),table=toggleMatch[2]==='like'?'article_likes':'article_bookmarks',key=pair(uid,toggleMatch[1]);
  if(p.active){const cols=table==='article_bookmarks'?',created_at':'',marks=table==='article_bookmarks'?',?':'';await db.prepare(`INSERT INTO ${table}(id,user_id,article_id,pair_key${cols}) VALUES(?,?,?,?${marks}) ON CONFLICT(pair_key) DO NOTHING`).bind(crypto.randomUUID(),uid,toggleMatch[1],key,...(cols?[new Date().toISOString()]:[])).run();}
  else await db.prepare(`DELETE FROM ${table} WHERE user_id=? AND article_id=?`).bind(uid,toggleMatch[1]).run();return reply({saved:true});
 }
 const followMatch=path.match(/^community\/follow\/([^/]+)$/);
 if(followMatch&&method==='PUT'){
  const p=toggleSchema.parse(await read(req));if(p.active&&!await db.prepare("SELECT id FROM applications WHERE id=? AND status='approved'").bind(followMatch[1]).first())return fail('Üretici bulunamadı.',404);
  if(p.active)await db.prepare('INSERT INTO creator_follows(id,user_id,expert_id,pair_key) VALUES(?,?,?,?) ON CONFLICT(pair_key) DO NOTHING').bind(crypto.randomUUID(),uid,followMatch[1],pair(uid,followMatch[1])).run();
  else await db.prepare('DELETE FROM creator_follows WHERE user_id=? AND expert_id=?').bind(uid,followMatch[1]).run();return reply({saved:true});
 }
 if(commentMatch&&method==='POST'){
  if(!await approvedArticle(commentMatch[1]))return fail('İçerik bulunamadı.',404);if(!await db.prepare('SELECT user_id FROM social_profiles WHERE user_id=?').bind(uid).first())return fail('Yorum yazmak için önce kullanıcı adını oluştur.');
  const p=z.object({body:z.string().trim().min(2).max(1200)}).strict().parse(await read(req)),id=crypto.randomUUID();await db.prepare('INSERT INTO article_comments(id,user_id,article_id,body,created_at) VALUES(?,?,?,?,?)').bind(id,uid,commentMatch[1],p.body,new Date().toISOString()).run();return reply({id},201);
 }
 const deleteComment=path.match(/^community\/comments\/([^/]+)$/);
 if(deleteComment&&method==='DELETE'){
  const c=await db.prepare('SELECT c.user_id,a.user_id AS author_id FROM article_comments c JOIN articles a ON a.id=c.article_id WHERE c.id=?').bind(deleteComment[1]).first<{user_id:string;author_id:string}>();if(!c)return fail('Yorum bulunamadı.',404);if(c.user_id!==uid&&c.author_id!==uid&&!isAdmin)return fail('Bu yorumu kaldırma yetkin yok.',403);
  await db.prepare('DELETE FROM article_comments WHERE id=?').bind(deleteComment[1]).run();return reply({deleted:true});
 }
 return fail('Bu işlem bulunamadı.',404);
}
