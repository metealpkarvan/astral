import test from 'node:test';
import assert from 'node:assert/strict';
import { lastSeenLabel, onlineWindowMs, pulseIntervalMs } from '../lib/presence.ts';

test('last seen uses Istanbul civil days even when the UTC date does not change', () => {
  const now = Date.parse('2027-01-01T21:03:00Z');
  assert.equal(lastSeenLabel(now - 60000, now), 'Son görülme bugün 00:02');
  assert.equal(lastSeenLabel(Date.parse('2027-01-01T20:59:00Z'), now), 'Son görülme dün 23:59');
  assert.equal(lastSeenLabel(Date.parse('2026-12-31T08:34:00Z'), now), 'Son görülme 31 Aralık 2026 11:34');
  assert.ok(onlineWindowMs > pulseIntervalMs * 2);
});
