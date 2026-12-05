// Run: node --test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { daysBetween, statusOf, transitDays, stats, recipeTable } from './logic.js';

test('recipeTable reproduces the brownie card', () => {
  const t = recipeTable([
    { action: 'Butter and flour an 8x8-in pan', ingredients: [] },
    { action: 'Preheat oven to 350°F', ingredients: [] },
    { action: 'melt', ingredients: ['butter'] },
    { action: 'mix', ingredients: ['sugar', 'vanilla', 'espresso'] },
    { action: 'mix', ingredients: ['eggs'] },
    { action: 'fold in', ingredients: ['flour', 'cocoa', 'baking soda', 'salt'] },
    { action: 'bake 30-40 min', ingredients: [] },
  ]);
  assert.deepEqual(t.prep, ['Butter and flour an 8x8-in pan', 'Preheat oven to 350°F']);
  assert.equal(t.cols, 5);
  assert.equal(t.rows.length, 9);
  assert.deepEqual(t.rows[0].filter((c) => c.kind === 'action').map((c) => c.rowspan), [1, 4, 5, 9, 9]);
  const blanks = t.rows.flat().filter((c) => c.kind === 'blank').map((c) => [c.rowspan, c.colspan]);
  assert.deepEqual(blanks, [[3, 1], [1, 2], [4, 3]]);

  // Every row must fill exactly 1 + cols grid columns, counting cells spanning down from rows above.
  const busy = Array.from({ length: t.rows.length }, () => 0);
  t.rows.forEach((row, r) => row.forEach((c) => {
    for (let k = r; k < r + c.rowspan; k++) busy[k] += c.colspan;
  }));
  assert.ok(busy.every((n) => n === 1 + t.cols), `column counts: ${busy}`);
});

test('recipeTable handles a dish with only prep steps or nothing', () => {
  assert.deepEqual(recipeTable([{ action: 'Serve cold', ingredients: [] }]), { prep: ['Serve cold'], cols: 0, rows: [] });
  assert.deepEqual(recipeTable([]), { prep: [], cols: 0, rows: [] });
});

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
