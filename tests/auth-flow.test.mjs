import test,{mock} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {database} from '../lib/db.ts';
import {browserCookie,loginCookie,tokenHash} from '../lib/browser-auth.ts';

// HTTP handlers + real Postgres. Clerk identity is a fixture; no real user is impersonated.
test('shared old identity is blocked; fresh login gets a private persistent browser cookie',async()=>{
  const id=randomUUID(),oldId=`fixture_old_${id}`,ownId=`fixture_own_${id}`;
  let providerSession={userId:oldId,sessionId:`old_${id}`};
  let providerMetadata={id:providerSession.sessionId,userId:oldId,status:'active',createdAt:Date.now()-60000,expireAt:Date.now()+3600000};
  let verified=true;
  const values=new Map(),tokens=[];
  mock.module('@clerk/nextjs/server',{namedExports:{
    auth:async()=>providerSession,
    currentUser:async()=>({id:providerSession.userId,primaryEmailAddressId:'email',emailAddresses:[{id:'email',emailAddress:'fixture@example.invalid',verification:{status:verified?'verified':'unverified'}}],firstName:'Fixture',lastName:'User'}),
    clerkClient:async()=>({sessions:{getSession:async()=>providerMetadata}}),
  }});
  mock.module('next/headers',{namedExports:{cookies:async()=>({get:name=>values.has(name)?{value:values.get(name)}:undefined})}});
  const {getAppUser}=await import('../app/auth.ts');
  const {loadAccount}=await import('../lib/account-snapshot.ts');
  const {matchesSession}=await import('../lib/account.ts');
  const route=await import('../app/api/auth/[action]/route.ts');
  const accountRoute=await import('../app/api/[...path]/route.ts');
  const call=action=>route.POST(new Request(`https://astral.example/api/auth/${action}`,{method:'POST',headers:{origin:'https://astral.example','content-type':'application/json'},body:'{}'}),{params:Promise.resolve({action})});
  try{
    assert.equal(await getAppUser(),null);
    assert.equal(await loadAccount(),null);
    assert.equal((await accountRoute.GET(new Request('https://astral.example/api/me'))).status,401);
    assert.equal((await (await route.GET()).json()).ready,false);
    const start=await call('start');
    assert.equal(start.status,200);
    const attempt=start.cookies.get(loginCookie);tokens.push(attempt.value);values.set(loginCookie,attempt.value);
    assert.equal(attempt.httpOnly,true);assert.equal(attempt.secure,true);assert.equal(attempt.sameSite,'lax');
    assert.equal((await call('complete')).status,403);
    // User now completes the provider's own sign-in, creating a new session.
    providerSession={userId:ownId,sessionId:`own_${id}`};
    providerMetadata={...providerMetadata,id:providerSession.sessionId,userId:ownId,createdAt:Date.now()};
    const complete=await call('complete');assert.equal(complete.status,200);
    const grant=complete.cookies.get(browserCookie);tokens.push(grant.value);values.set(browserCookie,grant.value);values.delete(loginCookie);
    assert.equal(grant.httpOnly,true);assert.equal(grant.secure,true);assert.equal(grant.sameSite,'lax');assert.ok(grant.maxAge>3500);
    assert.equal((await getAppUser()).userId,ownId);
    assert.equal((await (await route.GET()).json()).ready,true);
    assert.equal((await getAppUser()).userId,ownId);
    const snapshot=await loadAccount();
    assert.ok(matchesSession(snapshot,ownId,providerSession.sessionId));
    assert.ok(!matchesSession(snapshot,oldId,providerSession.sessionId));
    assert.ok(!matchesSession(snapshot,ownId,'another-session'));
    assert.deepEqual(snapshot,await (await accountRoute.GET(new Request('https://astral.example/api/me'))).json());
    verified=false;
    assert.equal(await getAppUser(),null);
    assert.equal(await loadAccount(),null);
    assert.equal((await accountRoute.GET(new Request('https://astral.example/api/me'))).status,401);
    verified=true;
    // Importing the old identity through a shared provider link cannot replace this account.
    providerSession={userId:oldId,sessionId:`old_${id}`};
    assert.equal(await getAppUser(),null);
    assert.equal(await loadAccount(),null);
    assert.equal((await accountRoute.GET(new Request('https://astral.example/api/me'))).status,401);
    assert.equal((await (await route.GET()).json()).ready,false);
    // Foreign origins cannot initiate or finish a login on this browser.
    assert.equal((await route.POST(new Request('https://astral.example/api/auth/start',{method:'POST',headers:{origin:'https://other.example','content-type':'application/json'},body:'{}'}),{params:Promise.resolve({action:'start'})})).status,403);
  }finally{
    for(const token of tokens)await database().batch([database().prepare('DELETE FROM auth_login_attempts WHERE token_hash=?').bind(tokenHash(token)),database().prepare('DELETE FROM auth_browser_sessions WHERE token_hash=?').bind(tokenHash(token))]);
    mock.restoreAll();
  }
});
