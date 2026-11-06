import test from 'node:test';
import assert from 'node:assert/strict';
import {navigationFromHash} from '../lib/navigation.ts';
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
