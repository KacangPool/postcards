// Run: node --test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { daysBetween, statusOf, transitDays, stats } from './logic.js';

test('daysBetween crosses months and DST', () => {
  assert.equal(daysBetween('2026-10-20', '2026-11-19'), 30);
  assert.equal(daysBetween('2026-03-01', '2026-04-01'), 31);
});

test('statusOf', () => {
  const now = '2026-12-05';
  assert.equal(statusOf({ sent_on: '2026-11-01', received_on: '2026-11-30' }, now), 'arrived');
  assert.equal(statusOf({ written_on: '2026-12-01' }, now), 'draft');
  assert.equal(statusOf({ sent_on: '2026-11-01' }, now), 'onway');
  assert.equal(statusOf({ sent_on: '2026-09-01' }, now), 'lost');
});

test('stats ignores cards without both dates', () => {
  const s = stats([
    { sent_on: '2026-01-01', received_on: '2026-01-29' }, // 28
    { sent_on: '2026-02-01', received_on: '2026-03-07' }, // 34
    { sent_on: '2026-03-01' },
  ]);
  assert.deepEqual(s, { count: 2, avg: 31, min: 28, max: 34 });
  assert.equal(stats([{ sent_on: '2026-03-01' }]), null);
  assert.equal(transitDays({ received_on: '2026-03-01' }), null);
});
