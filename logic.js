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

// Arrived postcards as one pile per person, the person with the latest arrival first.
// A pile shows at most 3 cards (newest on top); count keeps the real number.
export function piles(cards) {
  const by = new Map();
  for (const c of cards) {
    if (!c.received_on) continue;
    if (!by.has(c.recipient_id)) by.set(c.recipient_id, []);
    by.get(c.recipient_id).push(c);
  }
  return [...by]
    .map(([id, list]) => {
      list.sort((a, b) => b.received_on.localeCompare(a.received_on));
      return { id, count: list.length, top: list.slice(0, 3), latest: list[0].received_on };
    })
    .sort((a, b) => b.latest.localeCompare(a.latest));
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

// The steps at the start that add nothing ("Preheat oven", "Panaskan minyak") are the get-ready list
// shown above the table; the editor keeps them in their own box.
export function splitReady(steps) {
  const n = steps.findIndex((s) => s.ingredients.some((x) => x.trim()) || !s.action.trim());
  const k = n === -1 ? steps.length : n;
  return { ready: steps.slice(0, k).map((s) => s.action), steps: steps.slice(k) };
}

// One ingredient, however it's written: "Ayam ( kunyit, garam )" on the cutting board is the "Ayam" in the table.
export const ingredientKey = (text) => String(text).replace(/\(.*?\)/g, '').trim().toLowerCase().replace(/\s+/g, ' ');
// Something made in an earlier step ("Blend mix", "adunan"), not a thing you buy: it gets no drawing on the table.
// shortcut: guesses from the words; if a real ingredient gets caught, give it another name or add a "made earlier" mark.
export const isMadeEarlier = (text) => /\b(mix|mixture|blend|blended|campuran|adunan|batter|dough|doh)\b/i.test(text);

// Every ingredient a dish needs, once each, in the order you meet them: the cutting board first, then the steps.
// -> [{ key, text }]
export function dishIngredients(components) {
  const seen = new Map();
  const add = (t) => {
    const key = ingredientKey(t);
    if (key && !seen.has(key) && !isMadeEarlier(t)) seen.set(key, { key, text: String(t).replace(/\(.*?\)/g, '').trim() });
  };
  for (const c of components) {
    for (const p of c.prep ?? []) add(p.item ?? '');
    for (const s of c.steps) s.ingredients.forEach(add);
  }
  return [...seen.values()];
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

// Which drawing an ingredient line gets on the kitchen table. Order matters: the first rule that
// matches wins, so "coconut milk" is a coconut and "chicken stock" is a broth, not a chicken.
// English and Malay words, because the recipes are written in both.
const INGREDIENT_RULES = [
  ['broth', /stock|broth|kuah|\bsup\b|soup/],
  ['garlic', /garlic|bawang putih/],
  ['coconut', /coconut|santan|kelapa/],
  ['soy', /soy|kicap|oyster sauce|fish sauce/],
  ['sauce', /sauce|ketchup|\bsos\b|sambal|paste/],
  ['spiceRed', /chill?i powder|paprika|cili kering|cayenne/],
  ['spiceYellow', /turmeric|kunyit/],
  ['spiceBrown', /curry|cumin|jintan|coriander powder|ketumbar|garam masala|spice|rempah|star anise|clove|cardamom|nutmeg|bunga lawang/],
  ['pepper', /pepper|\blada\b/],
  ['flour', /flour|tepung|corn ?starch/],
  ['powder', /baking powder|baking soda|bicarbonate|yeast|gelatin|\bagar/],
  ['salt', /\bsalt|garam/],
  ['sugar', /sugar|\bgula|syrup|sirap/],
  ['can', /condensed|evaporated|susu pekat|carnation/],
  ['nuts', /peanut|\bnuts?\b|kacang|almond|cashew|walnut/],
  ['butter', /butter|mentega|margarine|ghee/],
  ['milk', /milk|susu|cream|krim|yogh?urt/],
  ['cheese', /cheese|keju/],
  ['egg', /\beggs?\b|telur/],
  ['chocolate', /chocolate|cocoa|coklat|koko/],
  ['vanilla', /vanilla/],
  ['cinnamon', /cinnamon|kayu manis/],
  ['honey', /honey|madu/],
  ['oil', /\boil|minyak/],
  ['rice', /rice|beras|\bnasi\b/],
  ['noodles', /noodle|\bmee\b|\bmi\b|pasta|spaghetti|bihun|kuey ?teow/],
  ['bread', /bread|roti|\bbuns?\b/],
  ['chicken', /chicken|\bayam\b/],
  ['meat', /beef|daging|lamb|mutton|kambing|\bmeat|mince/],
  ['prawn', /prawn|shrimp|udang/],
  ['anchovy', /anchov|ikan bilis/],
  ['fish', /fish|\bikan\b|salmon|tuna|mackerel/],
  ['tofu', /tofu|tauhu|tempeh/],
  ['springOnion', /spring onion|scallion|daun bawang|green onion|chives/],
  ['lemongrass', /lemongrass|serai/],
  ['pandan', /pandan/],
  ['herbs', /\bleaf|leaves|\bdaun|mint|basil|coriander|cilantro|parsley|herb|kesum|dill/],
  ['ginger', /ginger|halia|galangal|lengkuas/],
  ['onion', /onion|shallot|bawang/],
  ['chili', /chill?i|\bcili|cabai|cabe/],
  ['tomato', /tomato/],
  ['lime', /\blime|limau|calamansi|kalamansi/],
  ['lemon', /lemon/],
  ['cucumber', /cucumber|timun/],
  ['carrot', /carrot|lobak merah/],
  ['potato', /potato|kentang/],
  ['berry', /strawberr|berry|berries/],
  ['banana', /banana|pisang/],
  ['ice', /\bice\b|\bais\b/],
  ['tea', /\btea\b|\bteh\b/],
  ['coffee', /coffee|kopi|espresso/],
  ['water', /water|\bair\b/],
];

export function ingredientKind(text) {
  const t = String(text).toLowerCase();
  return INGREDIENT_RULES.find(([, re]) => re.test(t))?.[0] ?? 'jar';
}

// Stable small number from an id, so a journal entry keeps the same layout and tape every visit.
export function pick(id, n) {
  let h = 0;
  for (const ch of String(id)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h % n;
}
