import test from 'node:test';
import assert from 'node:assert/strict';
import {authDestination,navigationFromHash,viewFromHash} from '../lib/navigation.ts';
test('returning to the original empty hash restores the homepage',()=>{
 assert.equal(navigationFromHash('#tarot').view,'tarot');
 assert.equal(navigationFromHash('').view,'discover');
 assert.equal(navigationFromHash('#').view,'discover');
});
test('settings and legacy links resolve consistently after reload',()=>{
 assert.deepEqual(navigationFromHash('#profile'),{view:'you',youTab:'settings'});
 assert.deepEqual(navigationFromHash('#you'),{view:'you',youTab:'chart'});
 assert.equal(navigationFromHash('#experts').view,'community');
 assert.equal(navigationFromHash('#unknown').view,'discover');
});

test('guest entry recognizes section links while keeping the bare URL as the welcome screen',()=>{
 assert.equal(viewFromHash('#tarot'),'tarot');
 assert.equal(viewFromHash('#friends'),'friends');
 assert.equal(viewFromHash(''),null);
 assert.equal(viewFromHash('#main-content'),null);
});

test('authentication returns to a known section and rejects external or malformed destinations',()=>{
 for (const view of ['tarot','friends','community','profile','producer']) assert.equal(authDestination(`/#${view}`),view);
 for (const invalid of [undefined, ['/#tarot'], '//example.com/#tarot', '/#tarot?redirect=1', '/#unknown']) {
  assert.equal(authDestination(invalid),'profile');
 }
});
