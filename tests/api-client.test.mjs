import test from 'node:test';
import assert from 'node:assert/strict';
import {api} from '../lib/api-client.ts';

test('API requests preserve JSON, session cookies and uncached reads',async t=>{
 const calls=[];t.mock.method(globalThis,'fetch',async(url,options)=>{calls.push({url,options});return Response.json({ok:true});});
 assert.deepEqual(await api('profile','PUT',{firstName:'Örnek'}),{ok:true});
 assert.equal(calls[0].url,'/api/profile');assert.equal(calls[0].options.credentials,'same-origin');assert.equal(calls[0].options.cache,'no-store');assert.equal(calls[0].options.headers['Content-Type'],'application/json');assert.equal(calls[0].options.body,'{"firstName":"Örnek"}');
});
test('server errors stay readable and HTML error pages never leak parser errors',async t=>{
 const responses=[Response.json({error:'Bu kayıt sana ait değil.'},{status:403}),new Response('<html>Bad Gateway</html>',{status:502}),new Response('<html>unexpected</html>',{status:200})];
 t.mock.method(globalThis,'fetch',async()=>responses.shift());
 await assert.rejects(api('profile'),/Bu kayıt sana ait değil/);
 await assert.rejects(api('profile'),/Sunucuya şu anda ulaşılamıyor/);
 await assert.rejects(api('profile'),/Sunucudan beklenen yanıt alınamadı/);
});
test('offline and stalled requests provide recovery guidance without automatic mutation retries',async t=>{
 t.mock.method(globalThis,'fetch',async()=>{throw new TypeError('Failed to fetch');});
 await assert.rejects(api('profile'),/İnternet bağlantını kontrol/);
 t.mock.restoreAll();t.mock.timers.enable({apis:['setTimeout']});
 let attempts=0;t.mock.method(globalThis,'fetch',(_url,{signal})=>{attempts++;return new Promise((resolve,reject)=>signal.addEventListener('abort',()=>reject(new DOMException('Aborted','AbortError')),{once:true}));});
 const pending=api('profile','PUT',{});t.mock.timers.tick(30_000);
 await assert.rejects(pending,/tekrar göndermeden önce kaydını kontrol/);assert.equal(attempts,1);
});
test('leaving an account cancels its pending request without retrying or converting it to a timeout',async t=>{
 t.mock.timers.enable({apis:['setTimeout']});
 let attempts=0,requestSignal;
 t.mock.method(globalThis,'fetch',(_url,{signal})=>{
  attempts++;requestSignal=signal;
  return new Promise((resolve,reject)=>{
   const cancel=()=>reject(signal.reason);
   if(signal.aborted)cancel();else signal.addEventListener('abort',cancel,{once:true});
  });
 });
 const controller=new AbortController();
 const pending=api('me','GET',undefined,controller.signal);
 controller.abort(new DOMException('Account changed','AbortError'));
 await assert.rejects(pending,{name:'AbortError',message:'Account changed'});
 assert.equal(requestSignal.aborted,true);
 t.mock.timers.tick(30_000);
 assert.equal(attempts,1);
});
