// Run: node --test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { daysBetween, statusOf, transitDays, stats, recipeTable, splitReady } from './logic.js';

test('splitReady takes the get-ready steps off the front only', () => {
  const r = splitReady([
    { action: 'Preheat oven', ingredients: [] },
    { action: 'Panaskan minyak', ingredients: [''] },
    { action: 'goreng', ingredients: ['ayam'] },
    { action: 'rest 10 min', ingredients: [] },
  ]);
  assert.deepEqual(r.ready, ['Preheat oven', 'Panaskan minyak']);
  assert.deepEqual(r.steps.map((s) => s.action), ['goreng', 'rest 10 min']);
  assert.deepEqual(splitReady([{ action: '', ingredients: [] }]), { ready: [], steps: [{ action: '', ingredients: [] }] });
  assert.deepEqual(splitReady([]).ready, []);
});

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

test('ingredients get the right drawing, first rule wins', async () => {
  const { ingredientKind } = await import('./logic.js');
  const cases = {
    '400 ml coconut milk': 'coconut', 'chicken stock': 'broth', 'whole chicken': 'chicken',
    '2 tbsp soy sauce': 'soy', 'chili sauce': 'sauce', 'blended chili': 'chili', '1 tsp chilli powder': 'spiceRed',
    'rice flour': 'flour', '2 cups rice': 'rice', '3 cloves garlic': 'garlic', 'bawang putih': 'garlic',
    'spring onion': 'springOnion', '5 shallots': 'onion', 'lemongrass': 'lemongrass', 'lemon juice': 'lemon',
    '2 eggs': 'egg', 'eggplant': 'jar', '125 g butter': 'butter', 'peanut butter': 'nuts', '60 g cocoa': 'chocolate',
    'pinch of salt': 'salt', 'ice cubes': 'ice', 'rice vinegar': 'rice', 'something else': 'jar',
  };
  for (const [text, kind] of Object.entries(cases)) assert.equal(ingredientKind(text), kind, text);
});

test('pick is stable and in range', async () => {
  const { pick } = await import('./logic.js');
  assert.equal(pick('abc', 5), pick('abc', 5));
  for (const id of ['a', 'b', 'c1', 'uuid-1234']) assert.ok(pick(id, 4) >= 0 && pick(id, 4) < 4);
});

test('piles: one per person, newest arrival first, at most 3 cards shown', async () => {
  const { piles } = await import('./logic.js');
  const c = (id, to, home) => ({ id, recipient_id: to, sent_on: '2026-01-01', received_on: home });
  const got = piles([
    c(1, 'mama', '2026-02-01'), c(2, 'mama', '2026-05-01'), c(3, 'mama', '2026-03-01'), c(4, 'mama', '2026-04-01'),
    c(5, 'abah', '2026-06-01'), { id: 6, recipient_id: 'abah', sent_on: '2026-06-01' },
  ]);
  assert.deepEqual(got.map((p) => [p.id, p.count, p.top.map((x) => x.id)]), [['abah', 1, [5]], ['mama', 4, [2, 4, 3]]]);
  assert.deepEqual(piles([]), []);
});

test('dishIngredients: cutting board and steps merged, notes in brackets ignored, mixes made earlier left out', async () => {
  const { dishIngredients } = await import('./logic.js');
  const got = dishIngredients([{
    prep: [{ item: 'Ayam ( kunyit, garam )', cut: 'Goreng' }, { item: 'Serai', cut: 'Hiris' }],
    steps: [{ action: 'Tumis', ingredients: ['Serai'] }, { action: 'Tumis', ingredients: ['Blend mix'] }, { action: 'Tambah', ingredients: ['ayam', 'Garam'] }],
  }]);
  assert.deepEqual(got.map((x) => x.text), ['Ayam', 'Serai', 'Garam']);
});
