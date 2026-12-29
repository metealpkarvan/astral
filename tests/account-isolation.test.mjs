import test,{mock} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';

// Opt-in integration test: real profile storage, fixture identities at the auth boundary.
// Run: node --env-file=.env.local --import tsx --experimental-test-module-mocks --test tests/account-isolation.test.mjs
test('profiles stay private across account switches, reloads and sign-out',async()=>{
  const fixture=randomUUID();
  const users=['one','two'].map(suffix=>({userId:`astral_test_${fixture}_${suffix}`,sessionId:`session_${suffix}`,email:`${suffix}@example.invalid`,fullName:`Fixture ${suffix}`,displayName:`Fixture ${suffix}`}));
  let active=null;
  mock.module(new URL('../app/auth.ts',import.meta.url).href,{namedExports:{getAppUser:async()=>active,isAdministrator:()=>false}});
  const route=await import('../app/api/[...path]/route.ts');
  const call=(path,method='GET',data)=>route[method](new Request(`http://localhost/api/${path}`,{method,headers:method==='GET'?{}:{origin:'http://localhost','content-type':'application/json'},body:data===undefined?undefined:JSON.stringify(data)}));
  const profile={firstName:'Fixture',lastName:'One',birthDate:'2002-09-26',birthTime:'10:15',place:'Edirne',latitude:41.6771,longitude:26.5557,timezone:'Europe/Istanbul',gender:'unspecified',relationship:'single',consent:true};
  try{
    assert.equal((await call('me')).status,401);
    active=users[0];
    assert.equal((await call('profile','PUT',profile)).status,200);
    const handle='test_'+fixture.replaceAll('-','').slice(0,14);
    const settings={handle,displayName:'Test User',bio:'Test',discoverable:false,shareChart:true};
    assert.equal((await call('social/me','PUT',settings)).status,200);
    const first=await (await call('me')).json();
    assert.deepEqual(first.social,settings);
    assert.equal(first.user.id,users[0].userId);
    assert.equal(first.user.sessionId,users[0].sessionId);
    assert.equal(first.profile.lastName,'One');
    active=users[1];
    const second=await (await call('me')).json();
    assert.equal(second.profile,null);assert.equal(second.social,null);
    assert.equal((await call('profile','PUT',{...profile,lastName:'Two',relationship:'platonic'})).status,200);
    assert.equal((await (await call('me')).json()).profile.lastName,'Two');
    // Reloading/returning to the first account restores that account's persisted profile.
    active={...users[0],sessionId:'session_one_new'};
    const returning=await (await call('me')).json();
    assert.equal(returning.profile.lastName,'One');
    assert.equal(returning.user.sessionId,'session_one_new');
    assert.equal((await call('admin/applications')).status,403);
    active=null;
    const signedOut=await call('me');
    assert.equal(signedOut.status,401);
    assert.match(signedOut.headers.get('cache-control'),/no-store/);
  }finally{
    for(const user of users){active=user;await call('profile','DELETE');}
    active=null;
    mock.restoreAll();
  }
});
