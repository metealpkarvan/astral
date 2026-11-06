import test,{mock} from 'node:test';
import assert from 'node:assert/strict';
import {AsyncLocalStorage} from 'node:async_hooks';
// Next normally installs this global before loading its request helpers.
globalThis.AsyncLocalStorage=AsyncLocalStorage;
const {NextRequest}=await import('next/server.js');
const {unstable_doesMiddlewareMatch}=await import('next/experimental/testing/server.js');

test('same-origin auth scripts and API requests reach Clerk while ordinary assets skip authentication',async()=>{
 const calls=[];let options;
 mock.module('@clerk/nextjs/server',{namedExports:{clerkMiddleware:configuration=>{
  options=configuration;
  return async request=>{calls.push(request.url);return new Response(null,{status:204});};
 }}});
 try{
  const {default:proxy,config}=await import('../proxy.ts');
  for(const path of ['/__clerk/npm/@clerk/clerk-js@6/dist/clerk.browser.js','/__clerk/npm/@clerk/ui@1/dist/ui.browser.js','/__clerk/v1/environment','/__clerk/v1/client','/api/me']){
   assert.equal(unstable_doesMiddlewareMatch({config,url:`https://astral-inky.vercel.app${path}`}),true,path);
   assert.equal((await proxy(new NextRequest(`https://astral-inky.vercel.app${path}`),{})).status,204);
  }
  for(const path of ['/_next/static/app.js','/icons/astral-180.png','/manifest.webmanifest']){
   assert.equal(unstable_doesMiddlewareMatch({config,url:`https://astral-inky.vercel.app${path}`}),false,path);
  }
  assert.equal(options.frontendApiProxy.enabled,true);
  assert.equal(calls.length,5);
  const redirect=await proxy(new NextRequest('https://astral-metealp.vercel.app/sign-in?next=tarot&__session=private&__clerk_ticket=private',{headers:{host:'astral-metealp.vercel.app'}}),{});
  assert.equal(redirect.status,308);
  assert.equal(redirect.headers.get('location'),'https://astral-inky.vercel.app/sign-in?next=tarot');
  assert.equal(calls.length,5);
 }finally{mock.restoreAll();}
});
