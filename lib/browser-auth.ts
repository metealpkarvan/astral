import {createHash,randomBytes} from 'node:crypto';
import {database} from './db';

export const browserCookie='astral_browser_auth';
export const loginCookie='astral_login_attempt';
const attemptLifetime=30*60*1000;
export const tokenHash=(token:string)=>createHash('sha256').update(token).digest('hex');
const validToken=(token:string|undefined):token is string=>!!token&&/^[A-Za-z0-9_-]{43}$/.test(token);
type Identity={userId:string;sessionId:string};
type ProviderSession=Identity&{id:string;status:string;createdAt:number;expireAt:number};

export async function browserMatches(token:string|undefined,identity:Identity){
  if(!validToken(token))return false;
  const row=await database().prepare('SELECT user_id,session_id,expires_at FROM auth_browser_sessions WHERE token_hash=?').bind(tokenHash(token)).first<{user_id:string;session_id:string;expires_at:string}>();
  return !!row&&row.user_id===identity.userId&&row.session_id===identity.sessionId&&Date.parse(row.expires_at)>Date.now();
}

export async function startBrowserLogin(previousSessionId:string|null,previousAttempt?:string,previousGrant?:string){
  const db=database(),now=new Date();
  if(validToken(previousAttempt))await db.prepare('DELETE FROM auth_login_attempts WHERE token_hash=?').bind(tokenHash(previousAttempt)).run();
  if(validToken(previousGrant))await db.prepare('DELETE FROM auth_browser_sessions WHERE token_hash=?').bind(tokenHash(previousGrant)).run();
  // Only expired auth metadata is removed; user accounts and profile data are retained.
  await db.batch([db.prepare('DELETE FROM auth_login_attempts WHERE expires_at<=?').bind(now.toISOString()),db.prepare('DELETE FROM auth_browser_sessions WHERE expires_at<=?').bind(now.toISOString())]);
  const token=randomBytes(32).toString('base64url');
  await db.prepare('INSERT INTO auth_login_attempts(token_hash,started_at,previous_session_id,expires_at) VALUES(?,?,?,?)').bind(tokenHash(token),now.toISOString(),previousSessionId,new Date(now.getTime()+attemptLifetime).toISOString()).run();
  return token;
}

export async function completeBrowserLogin(token:string|undefined,identity:Identity,session:ProviderSession){
  if(!validToken(token))throw new Error('Giriş sayfasından kendi hesabınla giriş yap.');
  const db=database(),now=Date.now();
  const attempt=await db.prepare('SELECT started_at,previous_session_id,expires_at FROM auth_login_attempts WHERE token_hash=?').bind(tokenHash(token)).first<{started_at:string;previous_session_id:string|null;expires_at:string}>();
  if(!attempt||Date.parse(attempt.expires_at)<=now)throw new Error('Giriş süresi doldu. Yeniden giriş yap.');
  // An old/shared Clerk session cannot silently become this browser's account.
  if(session.id!==identity.sessionId||session.userId!==identity.userId||session.status!=='active'||session.expireAt<=now||session.id===attempt.previous_session_id||session.createdAt<Date.parse(attempt.started_at)-5000)throw new Error('Eski oturum kabul edilmedi. Kendi hesabınla yeniden giriş yap.');
  const consumed=await db.prepare('DELETE FROM auth_login_attempts WHERE token_hash=? AND expires_at>? RETURNING token_hash').bind(tokenHash(token),new Date(now).toISOString()).first();
  if(!consumed)throw new Error('Bu giriş daha önce tamamlandı. Yeniden giriş yap.');
  const grant=randomBytes(32).toString('base64url');
  await db.prepare('INSERT INTO auth_browser_sessions(token_hash,user_id,session_id,created_at,expires_at) VALUES(?,?,?,?,?)').bind(tokenHash(grant),identity.userId,identity.sessionId,new Date(now).toISOString(),new Date(session.expireAt).toISOString()).run();
  return {token:grant,maxAge:Math.max(1,Math.floor((session.expireAt-now)/1000))};
}
