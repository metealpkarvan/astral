import {randomInt,randomUUID} from 'node:crypto';
import {DateTime} from 'luxon';
import {z} from 'zod';
import {getPool} from './db';
import {interpretTarot,type TarotState,type TarotReading,type TarotTopic,type TarotCount,type TarotSpreadState} from './tarot-reading';
import type {Draw} from './tarot';
import type {PoolClient} from 'pg';

export const tarotStartSchema=z.object({count:z.union([z.literal(1),z.literal(3)]),topic:z.enum(['general','love','career']),intention:z.string().trim().max(300)}).strict();
export const tarotRevealSchema=z.object({sessionId:z.string().uuid(),slots:z.array(z.number().int().min(0).max(77)).min(1).max(3).refine(v=>new Set(v).size===v.length,'Aynı kartı iki kez seçemezsin.')}).strict();
export class TarotError extends Error{constructor(message:string,readonly status=409){super(message);}}
type Session={id:string;user_id:string;day_key:string;deck:string;count:number;topic:TarotTopic;intention:string;reading_id:string|null};
export function tarotDay(now=new Date()){
 const start=DateTime.fromJSDate(now,{zone:'Europe/Istanbul'}).startOf('day');
 return {day:start.toISODate()!,start:start.toUTC().toISO()!,end:start.plus({days:1}).toUTC().toISO()!};
}
function deck(){const cards:Draw[]=Array.from({length:78},(_,id)=>({id,reversed:randomInt(2)===1}));for(let i=77;i>0;i--){const j=randomInt(i+1);[cards[i],cards[j]]=[cards[j],cards[i]];}return cards;}
async function reading(client:PoolClient,userId:string,id:string){const {rows}=await client.query('SELECT id,data,created_at FROM readings WHERE id=$1 AND user_id=$2',[id,userId]);if(!rows[0])return null;return {...JSON.parse(rows[0].data),id:rows[0].id,createdAt:rows[0].created_at} as TarotReading;}
async function existingReading(client:PoolClient,userId:string,day:ReturnType<typeof tarotDay>,count:TarotCount){
 // Existing readings consume only the matching spread's daily allowance.
 const {rows}=await client.query("SELECT id FROM readings WHERE user_id=$1 AND created_at >= $2 AND created_at < $3 AND jsonb_array_length(data::jsonb->'draws')=$4 ORDER BY created_at DESC LIMIT 1",[userId,day.start,day.end,count]);return rows[0]?.id as string|undefined;
}
async function state(client:PoolClient,userId:string,day:ReturnType<typeof tarotDay>,selected:TarotCount=3):Promise<TarotState>{
 const {rows}=await client.query('SELECT * FROM tarot_sessions WHERE user_id=$1 AND day_key=$2',[userId,day.day]);
 const spreads={} as Record<TarotCount,TarotSpreadState>;
 for(const count of [1,3] as const){
  const session=rows.find(s=>s.count===count) as Session|undefined;
  const prior=session?.reading_id??await existingReading(client,userId,day,count);
  spreads[count]={status:prior?'complete':session?'selecting':'idle',remaining:prior?0:1,
   session:session?{id:session.id,count:session.count,topic:session.topic,intention:session.intention}:null,
   reading:prior?await reading(client,userId,prior):null};
 }
 return {...spreads[selected],day:day.day,availableAt:day.end,totalRemaining:spreads[1].remaining+spreads[3].remaining,spreads};
}
async function transaction<T>(fn:(client:PoolClient)=>Promise<T>){const client=await getPool().connect();try{await client.query('BEGIN');const result=await fn(client);await client.query('COMMIT');return result;}catch(e){await client.query('ROLLBACK');throw e;}finally{client.release();}}

export async function tarotStatus(userId:string,now=new Date()):Promise<TarotState>{
 return transaction(client=>state(client,userId,tarotDay(now)));
}
export async function startTarot(userId:string,input:unknown,now=new Date()):Promise<TarotState>{
 const config=tarotStartSchema.parse(input);
 return transaction(async client=>{const day=tarotDay(now);
  await client.query('INSERT INTO tarot_sessions(id,user_id,day_key,deck,count,topic,intention,created_at) VALUES($1,$2,$3,$4,$5,$6,$7,$8) ON CONFLICT(user_id,day_key,count) DO NOTHING',[randomUUID(),userId,day.day,JSON.stringify(deck()),config.count,config.topic,config.intention,now.toISOString()]);
  const {rows}=await client.query('SELECT * FROM tarot_sessions WHERE user_id=$1 AND day_key=$2 AND count=$3 FOR UPDATE',[userId,day.day,config.count]);const session=rows[0] as Session;
  const prior=session.reading_id??await existingReading(client,userId,day,config.count);
  if(prior&&!session.reading_id){await client.query('UPDATE tarot_sessions SET reading_id=$1 WHERE id=$2',[prior,session.id]);session.reading_id=prior;}
  return state(client,userId,day,config.count);
 });
}
export async function revealTarot(userId:string,input:unknown,now=new Date()):Promise<TarotState>{
 const selection=tarotRevealSchema.parse(input);
 return transaction(async client=>{const day=tarotDay(now);
  const {rows}=await client.query('SELECT * FROM tarot_sessions WHERE id=$1 AND user_id=$2 AND day_key=$3 FOR UPDATE',[selection.sessionId,userId,day.day]);const session=rows[0] as Session|undefined;
  if(!session)throw new TarotError('Bu açılım bugünkü hesabına ait değil. Tarot sekmesini yenile.');
  if(session.reading_id)return state(client,userId,day,session.count as TarotCount); // Retries and parallel requests replay the same result.
  if(selection.slots.length!==session.count)throw new TarotError(`${session.count} farklı kart seçmelisin.`,400);
  const prior=await existingReading(client,userId,day,session.count as TarotCount);
  if(prior){await client.query('UPDATE tarot_sessions SET reading_id=$1 WHERE id=$2',[prior,session.id]);session.reading_id=prior;return state(client,userId,day,session.count as TarotCount);}
  const sealed=JSON.parse(session.deck) as Draw[],draws=selection.slots.map(slot=>sealed[slot]);
  const result={draws,topic:session.topic,intention:session.intention,interpretation:interpretTarot(draws,session.topic)};
  const id=randomUUID();await client.query('INSERT INTO readings(id,user_id,data,created_at) VALUES($1,$2,$3,$4)',[id,userId,JSON.stringify(result),now.toISOString()]);
  await client.query('UPDATE tarot_sessions SET reading_id=$1 WHERE id=$2',[id,session.id]);session.reading_id=id;
  return state(client,userId,day,session.count as TarotCount);
 });
}
