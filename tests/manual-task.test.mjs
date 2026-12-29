import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzePerson } from '../app/manual-task.ts';
import { calculateChart } from '../lib/astrology.ts';
import { manualAnalysis } from '../lib/manual-compatibility.ts';

const location = { latitude: 41.677, longitude: 26.556, timezone: 'Europe/Istanbul', name: 'Edirne' };
const input = { location, birthDate: '1996-01-12', dayPart: 1 };
const chart = calculateChart({ ...location, birthDate: '1994-02-20', birthTime: '09:30' });
function useWorker(t, Worker) {
  const previous = globalThis.Worker;
  globalThis.Worker = Worker;
  t.after(() => {
    if (previous) globalThis.Worker = previous;
    else delete globalThis.Worker;
  });
}

test('a cancelled day scan terminates its worker and ignores stale results', async t => {
  let stopped = 0;
  useWorker(t, class {
    postMessage() {}
    terminate() { stopped++; }
  });
  const task = new AbortController();
  const pending = analyzePerson(chart, input, task.signal);
  task.abort();
  await assert.rejects(pending, { name: 'AbortError' });
  assert.equal(stopped, 1);
});

test('cheap comparisons skip the worker and blocked workers retain local results', async t => {
  let attempts = 0;
  useWorker(t, class { constructor() { attempts++; throw new Error('blocked'); } });
  const { signal } = new AbortController();
  const exact = { ...input, birthTime: '07:15' };
  assert.deepEqual(await analyzePerson(chart, exact, signal), manualAnalysis(chart, exact));
  assert.equal(attempts, 0);
  assert.deepEqual(await analyzePerson(chart, input, signal), manualAnalysis(chart, input));
  assert.equal(attempts, 1);
});

test('worker validation errors reach the form and release the worker', async t => {
  let stopped = false;
  useWorker(t, class {
    postMessage() { this.onmessage({ data: { error: 'Geçersiz tarih' } }); }
    terminate() { stopped = true; }
  });
  await assert.rejects(analyzePerson(chart, input, new AbortController().signal), /Geçersiz tarih/);
  assert.equal(stopped, true);
});
