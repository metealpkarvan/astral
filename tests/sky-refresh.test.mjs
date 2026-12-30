import test from 'node:test';
import assert from 'node:assert/strict';
import { skyRefreshDelay, skyCacheKey, startSkyRefresh, isSkyCurrent } from '../lib/sky-refresh.ts';
import { skyFor } from '../lib/astrology.ts';

import { publicSky } from '../lib/public-sky.ts';

test('public sky reuse stops at the bucket boundary and Istanbul midnight', () => {
  const before = publicSky('daily', new Date('2026-10-10T20:56:30Z'));
  assert.equal(publicSky('daily', new Date('2026-10-10T20:59:59Z')), before);
  const next = publicSky('daily', new Date('2026-10-10T21:00:00Z'));
  assert.equal(next.samples[0].date, '2026-10-11');
  assert.notEqual(publicSky('daily', new Date('2026-10-10T21:05:00Z')), next);
});

const settle = () => new Promise(resolve => setImmediate(resolve));
function fixture(iso, load) {
  let now = Date.parse(iso), visible = true, id = 0, wake, unsubscribed = false;
  const timers = new Map(), requests = [], values = [], errors = [];
  const stop = startSkyRefresh({
    now: () => now, visible: () => visible,
    schedule(callback, delay) { const key = ++id; timers.set(key, { callback, at: now + delay }); return key; },
    cancel(key) { timers.delete(key); },
    subscribe(callback) { wake = callback; return () => { unsubscribed = true; }; },
    async load(signal) { requests.push({ at: now, signal }); return load(now, signal); },
    onStart() {}, onFinish() {}, onData: value => values.push(value), onError: error => errors.push(error),
  });
  return {
    stop, requests, values, errors, timers,
    get unsubscribed() { return unsubscribed; },
    setVisible(value) { visible = value; wake(); },
    wake() { wake(); },
    jump(iso) { now = Date.parse(iso); },
    async advance(ms) {
      const end = now + ms;
      while (true) {
        const due = [...timers].filter(([, timer]) => timer.at <= end).sort((a, b) => a[1].at - b[1].at)[0];
        if (!due) break;
        now = due[1].at; timers.delete(due[0]); due[1].callback(); await settle();
      }
      now = end;
    },
  };
}

test('Istanbul midnight is scheduled even when the UTC calendar has not changed', () => {
  assert.equal(skyRefreshDelay(Date.parse('2026-10-10T20:59:50Z')), 10_250);
  assert.equal(skyRefreshDelay(Date.parse('2026-10-10T21:00:01Z')), 300_000);
  assert.notEqual(skyCacheKey('daily', Date.parse('2026-10-10T20:59:59Z')), skyCacheKey('daily', Date.parse('2026-10-10T21:00:00Z')));
});

test('an open daily screen receives a new date and new computed positions after midnight', async () => {
  const f = fixture('2026-10-10T20:59:50Z', now => skyFor('daily', new Date(now)));
  await settle();
  assert.equal(f.values[0].samples[0].date, '2026-10-10');
  await f.advance(10_250);
  assert.equal(f.values[1].samples[0].date, '2026-10-11');
  assert.notEqual(f.values[0].positions[1].longitude, f.values[1].positions[1].longitude);
  f.stop();
});

test('weekly and monthly boundaries use the same Istanbul refresh', async () => {
  for (const [period, before, expected] of [
    ['weekly', '2026-10-11T20:59:59Z', '2026-10-12'],
    ['monthly', '2026-10-31T20:59:59Z', '2026-11-01'],
  ]) {
    const f = fixture(before, now => skyFor(period, new Date(now)));
    await settle(); await f.advance(1_250);
    assert.equal(f.values.at(-1).samples[0].date, expected);
    assert.notEqual(f.values[0].start, f.values[1].start);
    f.stop();
  }
});

test('a suspended PWA resumes with fresh data without waiting for background timers', async () => {
  const f = fixture('2026-10-10T10:00:00Z', now => skyFor('daily', new Date(now)));
  await settle(); f.setVisible(false); await f.advance(300_000);
  assert.equal(f.requests.length, 1);
  f.jump('2026-10-12T08:00:00Z'); f.setVisible(true); f.wake();
  await settle();
  assert.equal(f.requests.length, 2); // Focus and visibility events coalesce.
  assert.equal(f.values.at(-1).samples[0].date, '2026-10-12');
  f.stop();
});

test('failed requests retry on reconnection and the next timer', async () => {
  let fail = true;
  const f = fixture('2026-10-10T10:00:00Z', now => { if (fail) throw new Error('offline'); return now; });
  await settle(); assert.equal(f.errors.length, 1);
  await f.advance(300_000); assert.equal(f.errors.length, 2);
  fail = false; f.wake(); await settle();
  assert.equal(f.values.length, 1);
  f.stop();
});

test('a period switch discards an older request and daily revalidates rather than restoring SSR data', async () => {
  let finish;
  const old = fixture('2026-10-10T10:00:00Z', () => new Promise(resolve => { finish = resolve; }));
  old.stop();
  assert.equal(old.requests[0].signal.aborted, true);
  assert.equal(old.timers.size, 0);
  finish('stale weekly result'); await settle();
  assert.deepEqual(old.values, []);
  assert.equal(old.unsubscribed, true); assert.equal(old.timers.size, 0);
  const current = fixture('2026-10-11T10:00:00Z', now => skyFor('daily', new Date(now)));
  await settle(); assert.equal(current.values[0].samples[0].date, '2026-10-11'); current.stop();
});

test('current sky cache expires within five minutes while all three periods remain distinct', () => {
  const now = Date.parse('2026-10-10T10:00:00Z');
  assert.equal(skyCacheKey('daily', now), skyCacheKey('daily', now + 299_999));
  assert.notEqual(skyCacheKey('daily', now), skyCacheKey('daily', now + 300_000));
  assert.equal(new Set(['daily', 'weekly', 'monthly'].map(period => skyCacheKey(period, now))).size, 3);
});

test('a request begun yesterday cannot publish stale data after midnight or a suspended PWA resumes',async()=>{
 for(const resume of ['2026-10-25T21:00:01Z','2026-10-27T09:00:00Z']){
  let finish, calls=0;
  const oldDate='2026-10-25T20:59:59Z';
  const f=fixture(oldDate,now=>++calls===1?new Promise(resolve=>{finish=resolve;}):skyFor('daily',new Date(now)));
  f.jump(resume);f.wake();
  finish(skyFor('daily',new Date(oldDate)));
  await settle();await settle();
  assert.equal(calls,2,'retry immediately instead of waiting another five minutes');
  assert.equal(f.values.length,1,'do not publish the previous day even briefly');
  assert.ok(isSkyCurrent(f.values[0],'daily',Date.parse(resume)));
  f.stop();
 }
});

test('freshness uses the returned period and Istanbul date, not the last network check time',()=>{
 const before=Date.parse('2026-10-24T20:59:59Z'),after=Date.parse('2026-10-24T21:00:01Z');
 const yesterday=skyFor('daily',new Date(before)),today=skyFor('daily',new Date(after));
 assert.equal(isSkyCurrent(yesterday,'daily',before),true);
 assert.equal(isSkyCurrent(yesterday,'daily',after),false);
 assert.equal(isSkyCurrent(today,'daily',after),true);
 assert.equal(isSkyCurrent(today,'weekly',after),false);
 assert.equal(isSkyCurrent({...today,samples:[{...today.samples[0],date:'2026-10-24'}]},'daily',after),false);
 assert.equal(isSkyCurrent({...today,samples:[]},'daily',after),false);
 assert.equal(isSkyCurrent({...today,start:'invalid'},'daily',after),false);
 // Yesterday can still belong to the same week/month. Don't invalidate valid aggregates.
 for(const period of ['weekly','monthly'])assert.equal(isSkyCurrent(skyFor(period,new Date(before)),period,after),true);
});
