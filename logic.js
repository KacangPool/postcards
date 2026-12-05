// Pure date/status logic, shared by the app and logic.test.js. Dates are 'YYYY-MM-DD' strings.
export const LOST_AFTER_DAYS = 60;

export const today = () => new Date().toLocaleDateString('en-CA'); // en-CA formats as YYYY-MM-DD in local time

export function daysBetween(from, to) {
  return Math.round((Date.parse(to) - Date.parse(from)) / 86400000);
}

// 'arrived' | 'draft' (written, not sent) | 'lost' | 'onway'
export function statusOf(card, now = today()) {
  if (card.received_on) return 'arrived';
  if (!card.sent_on) return 'draft';
  return daysBetween(card.sent_on, now) > LOST_AFTER_DAYS ? 'lost' : 'onway';
}

export function transitDays(card) {
  return card.sent_on && card.received_on ? daysBetween(card.sent_on, card.received_on) : null;
}

// Layout of the "tabular recipe" grid (like the brownie card): one row per ingredient, one column
// per step; a step's cell spans every ingredient added up to and including that step.
// Leading steps without ingredients ("Preheat oven") become full-width rows above the grid.
// steps: [{ action, ingredients: [string] }] -> { prep: [string], cols, rows: [[cell]] }
export function recipeTable(steps) {
  const first = steps.findIndex((s) => s.ingredients.length);
  if (first === -1) return { prep: steps.map((s) => s.action), cols: 0, rows: [] };
  const cols = steps.slice(first);
  let end = 0;
  const ends = cols.map((s) => (end += s.ingredients.length));
  const rows = [];
  cols.forEach((s, g) => s.ingredients.forEach((text, i) => {
    const cells = [{ kind: 'ing', text, rowspan: 1, colspan: 1 }];
    // Columns of earlier steps are already closed for this group's rows: fill them with one blank.
    if (i === 0 && g > 0) cells.push({ kind: 'blank', text: '', rowspan: s.ingredients.length, colspan: g });
    if (!rows.length) cols.forEach((c, j) => cells.push({ kind: 'action', text: c.action, rowspan: ends[j], colspan: 1 }));
    rows.push(cells);
  }));
  return { prep: steps.slice(0, first).map((s) => s.action), cols: cols.length, rows };
}

export function stats(cards) {
  const days = cards.map(transitDays).filter((d) => d !== null);
  if (!days.length) return null;
  return {
    count: days.length,
    avg: Math.round(days.reduce((a, b) => a + b, 0) / days.length),
    min: Math.min(...days),
    max: Math.max(...days),
  };
}
