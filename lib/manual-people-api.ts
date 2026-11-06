import {NextResponse} from 'next/server';
import {z} from 'zod';
import {database} from './db';
import {manualPersonSchema,buildManualPerson} from './manual-compatibility';
import type {SavedManualPerson} from './manual-people';
const reply=(value:unknown,status=200)=>NextResponse.json(value,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
type Row={id:string;data:string;created_at:string;updated_at:string};
const record=(row:Row):SavedManualPerson=>({id:row.id,input:JSON.parse(row.data),createdAt:row.created_at,updatedAt:row.updated_at});
export async function manualPeopleApi({req,path,method,userId}:{req:Request;path:string;method:string;userId:string|null}){
 if(path!=='manual-people'&&!path.startsWith('manual-people/'))return null;
 if(!userId)return reply({error:'Kaydetmek için hesabına giriş yap.'},401);
 const db=database();
 if(path==='manual-people'&&method==='GET'){
  const rows=await db.prepare('SELECT id,data,created_at,updated_at FROM manual_people WHERE user_id=? ORDER BY updated_at DESC,id').bind(userId).all<Row>();
  return reply(rows.results.map(record));
 }
 const id=path.slice('manual-people/'.length);
 if(!z.string().uuid().safeParse(id).success)return reply({error:'Kayıt bulunamadı.'},404);
 if(method==='PUT'){
  const text=await req.text();if(text.length>10000)return reply({error:'Gönderilen içerik çok büyük.'},413);
  let raw:unknown;try{raw=JSON.parse(text);}catch{return reply({error:'Geçersiz istek.'},400);}
  const parsed=manualPersonSchema.safeParse(raw);if(!parsed.success)return reply({error:'Girdiğin tarih, saat veya burçları kontrol et. Boş alanlar zorunlu değil.'},400);
  try{buildManualPerson(parsed.data);}catch(e){return reply({error:e instanceof Error?e.message:'Bilgileri kontrol et.'},400);}
  const now=new Date().toISOString();
  // The UUID makes retried writes idempotent. Ownership never comes from the body.
  const row=await db.prepare('INSERT INTO manual_people(id,user_id,data,created_at,updated_at) VALUES(?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data,updated_at=excluded.updated_at WHERE manual_people.user_id=excluded.user_id RETURNING id,data,created_at,updated_at').bind(id,userId,JSON.stringify(parsed.data),now,now).first<Row>();
  return row?reply(record(row)):reply({error:'Kayıt bulunamadı.'},404);
 }
 if(method==='DELETE'){
  const removed=await db.prepare('DELETE FROM manual_people WHERE id=? AND user_id=?').bind(id,userId).run();
  return removed.meta.changes?reply({deleted:true}):reply({error:'Kayıt bulunamadı.'},404);
 }
 return reply({error:'Bu işlem desteklenmiyor.'},405);
}
