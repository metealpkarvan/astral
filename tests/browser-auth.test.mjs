import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {database} from '../lib/db.ts';
import {browserMatches,startBrowserLogin,completeBrowserLogin,tokenHash} from '../lib/browser-auth.ts';

// Real database, disposable metadata only; no real Clerk account/session is modified.
test('a browser accepts only a fresh own login and retains it across reloads',async()=>{
  const id=randomUUID(),user={userId:`browser_fixture_${id}`,sessionId:`fresh_${id}`};
  const tokens=[];
  const session={...user,id:user.sessionId,status:'active',createdAt:Date.now(),expireAt:Date.now()+3600000};
  try{
    assert.equal(await browserMatches(undefined,user),false);
    const attempt=await startBrowserLogin(`old_${id}`);tokens.push(attempt);
    await assert.rejects(completeBrowserLogin(attempt,user,{...session,createdAt:Date.now()-60000}),/Eski oturum/);
    await assert.rejects(completeBrowserLogin(attempt,{...user,sessionId:`old_${id}`},{...session,id:`old_${id}`,sessionId:`old_${id}`}),/Eski oturum/);
    await assert.rejects(completeBrowserLogin(attempt,user,{...session,userId:'another-user'}),/Eski oturum/);
    const grant=await completeBrowserLogin(attempt,user,session);tokens.push(grant.token);
    assert.ok(grant.maxAge>3500);
    assert.equal(await browserMatches(grant.token,user),true);
    // Independent requests (reload/reopen) reuse the same provider session and browser cookie.
    assert.equal(await browserMatches(grant.token,{...user}),true);
    assert.equal(await browserMatches(grant.token,{...user,userId:'metealp-from-shared-link'}),false);
    assert.equal(await browserMatches(grant.token,{...user,sessionId:'shared-session'}),false);
    await assert.rejects(completeBrowserLogin(attempt,user,session),/Giriş sayfasından|daha önce|Giriş süresi/);
    await database().prepare('UPDATE auth_browser_sessions SET expires_at=? WHERE token_hash=?').bind(new Date(Date.now()-1000).toISOString(),tokenHash(grant.token)).run();
    assert.equal(await browserMatches(grant.token,user),false);
    const expired=await startBrowserLogin(null);tokens.push(expired);
    await database().prepare('UPDATE auth_login_attempts SET expires_at=? WHERE token_hash=?').bind(new Date(Date.now()-1000).toISOString(),tokenHash(expired)).run();
    await assert.rejects(completeBrowserLogin(expired,user,session),/Giriş süresi/);
  }finally{
    const db=database();
    for(const token of tokens)await db.batch([db.prepare('DELETE FROM auth_login_attempts WHERE token_hash=?').bind(tokenHash(token)),db.prepare('DELETE FROM auth_browser_sessions WHERE token_hash=?').bind(tokenHash(token))]);
  }
});
