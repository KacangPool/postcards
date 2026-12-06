import { db, $, esc, upload, removeFiles, signedUrls, icon, play, calm } from './shared.js';
import { recipeTable, ingredientKind, pick, splitReady } from './logic.js';
import * as art from './art.js';
import { sfx } from './sound.js';
import { puff } from './fx.js';

// Main dishes and appetizers cook on the stove (left page); desserts and drinks sit on the table (right page).
// Each one leads to its own kitchen table; origin is where that table zooms out of.
const CATEGORIES = {
  main: { label: 'main dish', plural: 'Main dishes', ware: art.bigPot, origin: '22% 38%' },
  dessert: { label: 'dessert', plural: 'Desserts', pieces: { mess: art.sweets.mess, bowl: art.sweets.bowl, mixer: art.sweets.mixer }, origin: '72% 38%' },
  drinks: { label: 'drink', plural: 'Drinks', pieces: { mess: art.sips.mess, jar: art.sips.jar, dispenser: art.sips.dispenser, cups: art.sips.cups }, origin: '78% 72%' },
  appetizer: { label: 'appetizer', plural: 'Appetizers', ware: art.oilPan, origin: '36% 70%' },
};
const PROPS = {
  main: ['board', 'knife'],
  dessert: ['pin', 'whisk'],
  drinks: ['coaster', 'lemonSlice', 'coaster'],
  appetizer: ['bananaLeaf', 'sambal'],
};
const main = $('#main');
const dialog = $('#recipe-dialog');
const form = $('#recipe-form');
const partsBox = $('#parts');
const preview = $('#recipe-photo');

let recipes = [];
let urls = {};
let draft = null; // recipe open in the editor
let currentCat = 'main';

const partName = (c, r) => c.name || r.name;

// Suggestions in the editor (anything else can be typed): what it's cooked in, how, and how things are cut.
const TOOLS = ['Kuali', 'Periuk', 'Kuali leper (pan)', 'Periuk nasi', 'Pengukus', 'Oven', 'Air fryer', 'Pemanggang', 'Loyang', 'Blender', 'Lesung batu', 'Mangkuk', 'Jag'];
const METHODS = ['Rebus', 'Goreng', 'Goreng celup', 'Tumis', 'Kukus', 'Bakar', 'Panggang', 'Celur', 'Masak lemak', 'Gulai', 'Perap', 'Gaul', 'Kacau', 'Bancuh', 'Kisar'];
const CUTS = ['Dadu', 'Hiris', 'Hiris nipis', 'Cincang', 'Potong', 'Potong kecil', 'Belah dua', 'Mayang', 'Parut', 'Tumbuk', 'Kisar / blend', 'Ketuk', 'Kopek', 'Siat', 'Rendam', 'Basuh'];
const list = (id, items) => `<datalist id="${id}">${items.map((x) => `<option value="${esc(x)}">`).join('')}</datalist>`;
form.insertAdjacentHTML('beforeend', list('tools', TOOLS) + list('methods', METHODS) + list('cuts', CUTS));
const count = (n) => `${n} recipe${n === 1 ? '' : 's'}`;

// view: 'recipes' (the stove, or a category's table) or 'recipe' (one dish on its table)
export async function recipeScene(view, arg) {
  const { data, error } = await db.from('recipes').select().order('name');
  if (error) throw error;
  recipes = data;
  urls = await signedUrls(recipes.map((r) => r.photo_path).filter(Boolean));
  if (view === 'recipe') {
    const r = recipes.find((x) => x.id === arg);
    if (r) return tableScene(r.category, r);
  }
  if (CATEGORIES[arg]) return tableScene(arg, null);
  return stoveScene();
}

// ---------- the stove: four hot plates, one per category ----------

// Pots, tray and cups are set down on the plates one by one, as if someone is laying out the kitchen.
// what each place on the stove and table sounds like when you go to it
const VOICE = { main: () => sfx.boil(), appetizer: () => sfx.sizzle(), dessert: () => sfx.whisk(), drinks: () => sfx.pour() };
const SET_DOWN = { main: [-90, -70, -16], dessert: [90, -80, 12], drinks: [-95, 70, 10], appetizer: [95, 75, -14] };

const tag = (k) => `<span class="tag">${CATEGORIES[k].plural}<small>${count(recipes.filter((r) => r.category === k).length)}</small></span>`;
const burner = (k) => `<a class="burner ${k}" href="#/recipes/${k}"><span class="ware">${CATEGORIES[k].ware}</span>${tag(k)}</a>`;
const station = (k) => `<a class="station ${k}" href="#/recipes/${k}">${Object.entries(CATEGORIES[k].pieces).map(([n, svg]) => `<span class="piece ${n}${n === 'mess' ? '' : ' item'}">${svg}</span>`).join('')}${tag(k)}</a>`;
const sticker = (art, cls) => `<span class="sticker ${cls}" aria-hidden="true">${art}</span>`;

function stoveScene() {
  return {
    html: `
    <section class="scene kitchen counter">
      <a class="to-diary" href="#/">${icon.back}back to the diary</a>
      <div class="desk-props counter-props" aria-hidden="true">
        <span class="napkin"></span>
        <span class="dp sauce s1">${art.sauce}</span>
        <span class="dp spoon sp1">${art.spoon}</span><span class="dp spoon sp2">${art.spoon}</span><span class="dp spoon sp3">${art.spoon}</span>
      </div>
      <div class="desk-props over" aria-hidden="true">
        <span class="dp flour f1">${art.flour}</span><span class="dp flour f2">${art.flour}</span><span class="dp sauce s2">${art.sauce}</span>
      </div>
      <div class="book spread cook-book">
        <span class="bookmark" aria-hidden="true"></span>
        <div class="page left paper">
          <h1 class="kitchen-title">What's cooking?</h1>
          ${sticker(art.ingredientArt('chili'), 's-chili')}
          <div class="hob-wrap">${art.stoveBody}${art.hob}${burner('main')}${burner('appetizer')}</div>
          <p class="kitchen-note n-left"><span class="tape t2"></span>taste as you go!</p>
        </div>
        <div class="page right paper">
          <p class="kitchen-note n-right"><span class="tape t0"></span>sweets &amp; sips</p>
          ${sticker(art.props.lemonSlice, 's-lemon')}
          <div class="sweet-table">${station('dessert')}${station('drinks')}</div>
        </div>
      </div>
    </section>`,
    mount(from) {
      main.querySelectorAll('.burner, .station').forEach((a) => a.addEventListener('click', () => VOICE[a.classList[1]]()));
      setTimeout(() => main.querySelectorAll('.desk-props .flour').forEach((f) => puff(f, 30)), 400);
      if (from?.to === 'kitchen') return play(main.firstElementChild, [{ opacity: 0, transform: 'scale(1.12)' }, { opacity: 1, transform: 'none' }], { duration: 500 });
      main.querySelectorAll('.burner').forEach((b, i) => {
        const [x, y, r] = SET_DOWN[b.classList[1]];
        const delay = 300 + i * 280;
        play(b.querySelector('.ware'), [
          { opacity: 0, transform: `translate(${x}%, ${y}%) rotate(${r}deg) scale(1.3)`, filter: 'drop-shadow(0 40px 18px #00000026)' },
          { opacity: 1, offset: 0.3 },
          { transform: 'translate(0, -4%) scale(1.06)', filter: 'drop-shadow(0 18px 10px #00000040)', offset: 0.78 },
          { transform: 'scale(.97)', offset: 0.9 },
          { opacity: 1, transform: 'none', filter: 'drop-shadow(0 3px 2px #00000033)' },
        ], { duration: 760, delay, fill: 'backwards', easing: 'cubic-bezier(.35,.6,.3,1)' });
        if (!calm.matches) setTimeout(() => sfx.clink(i ? 1.25 : 0.85), delay + 600);
        play(b.querySelector('.tag'), [{ opacity: 0, transform: 'translateY(8px) rotate(-6deg)' }, { opacity: 1, transform: 'none' }], { duration: 320, delay: delay + 650, fill: 'backwards' });
      });
      main.querySelectorAll('.station').forEach((st, s) => {
        st.querySelectorAll('.item').forEach((g, i) => play(g, [
          { opacity: 0, transform: `translate(${s ? 30 : -30}px, -40px) rotate(${i % 2 ? 14 : -14}deg) scale(1.25)` },
          { opacity: 1, transform: 'translateY(-4px) scale(1.04)', offset: 0.8 },
          { opacity: 1, transform: 'none' },
        ], { duration: 650, delay: 500 + s * 700 + i * 220, fill: 'backwards', easing: 'cubic-bezier(.35,.6,.3,1)' }));
        play(st.querySelector('.mess'), [{ opacity: 0 }, { opacity: 1 }], { duration: 500, delay: 900 + s * 700, fill: 'backwards' });
        if (!s) setTimeout(() => puff(st.querySelector('.bowl'), 50), 1500); // the whisk sends up a little flour
        play(st.querySelector('.tag'), [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 320, delay: 1300 + s * 700, fill: 'backwards' });
      });
      main.querySelectorAll('.sticker, .kitchen-note').forEach((el, i) => play(el, [
        { opacity: 0, transform: 'scale(1.4) rotate(-12deg)' }, { opacity: 1, transform: 'none' },
      ], { duration: 450, delay: 1400 + i * 120, fill: 'backwards', easing: 'cubic-bezier(.3,1.3,.5,1)' }));
    },
  };
}

// ---------- a kitchen table: the recipe book in the middle, the dish's ingredients around it ----------
const side = (items, at) => items.length ? `<ul class="ingredients ${at}" aria-label="Ingredients on the table">${items.map((x) => `
  <li style="--r:${(pick(x.text, 13) - 6) * 1.5}deg"><button class="ing" type="button" data-i="${x.i}" aria-pressed="false">${art.ingredientArt(x.kind)}<span>${esc(x.text)}</span></button></li>`).join('')}</ul>` : '';

// Every distinct ingredient line of a dish, once, with the drawing it gets.
function gather(r) {
  const seen = new Map();
  for (const c of r.components) for (const s of c.steps) for (const t of s.ingredients) {
    const key = t.trim().toLowerCase();
    if (key && !seen.has(key)) seen.set(key, { text: t.trim(), kind: ingredientKind(t), i: seen.size });
  }
  return seen;
}

function tableHtml(steps, found) {
  const t = recipeTable(steps);
  const span = (c) => (c.rowspan > 1 ? ` rowspan="${c.rowspan}"` : '') + (c.colspan > 1 ? ` colspan="${c.colspan}"` : '');
  const ref = (c) => (c.kind === 'ing' ? ` data-i="${found.get(c.text.trim().toLowerCase())?.i}"` : '');
  return `<div class="scroll"><table class="rtable">
    ${t.prep.map((p) => `<tr><td class="prep" colspan="${t.cols + 1}">${esc(p)}</td></tr>`).join('')}
    ${t.rows.map((row) => `<tr>${row.map((c) => `<td class="${c.kind}"${span(c)}${ref(c)}>${esc(c.text)}</td>`).join('')}</tr>`).join('')}
  </table></div>`;
}

// What the part is cooked in and how, as two labels: "in the kuali · goreng".
function howHtml(c) {
  if (!c.tool && !c.method) return '';
  return `<p class="how">${c.tool ? `<span class="tool-tag"><small>in the</small> ${esc(c.tool)}</span>` : ''}${c.method ? `<span class="method-tag">${esc(c.method)}</span>` : ''}</p>`;
}

// Preparation on a cutting board, before any cooking: what to cut and how.
function prepHtml(c) {
  const items = (c.prep ?? []).filter((p) => p.item?.trim());
  if (!items.length) return '';
  return `<div class="prep-board"><h3>Preparation</h3><ul>${items.map((p) => `<li><span>${esc(p.item)}</span><span class="dots"></span>${p.cut ? `<b class="cut">${esc(p.cut)}</b>` : ''}</li>`).join('')}</ul></div>`;
}

function indexPage(cat) {
  const c = CATEGORIES[cat];
  const list = recipes.filter((r) => r.category === cat);
  return `
    <h1 class="rb-title">${c.plural}</h1>
    ${list.length ? `<ol class="toc">${list.map((r) => `
      <li><a href="#/recipe/${r.id}">
        ${urls[r.photo_path] ? `<img src="${esc(urls[r.photo_path])}" alt="" loading="lazy">` : ''}
        <span class="name">${esc(r.name)}</span><span class="dots"></span>
        <span class="parts">${r.components.length > 1 ? `${r.components.length} parts` : ''}</span>
      </a></li>`).join('')}</ol>`
    : `<p class="empty-note">Nothing on this table yet.</p><p class="pencil">Tap the red seal to write the first ${c.label}.</p>`}`;
}

function recipePage(r, found) {
  const many = r.components.length > 1; // a simple dish is a trunk without branches
  const chain = (c) => `<small>${c.steps.map((s) => esc(s.action)).filter(Boolean).join(' → ')}</small>`;
  return `
    <a class="back-link" href="#/recipes/${r.category}">${icon.back}all ${CATEGORIES[r.category].plural.toLowerCase()}</a>
    ${urls[r.photo_path] ? `<figure class="dish-photo"><span class="tape t${pick(r.id, 5)}"></span><img src="${esc(urls[r.photo_path])}" alt="${esc(r.name)}"></figure>` : ''}
    <h1 class="rb-title">${esc(r.name)}</h1>
    <ul class="tree"><li><span class="node root">${esc(r.name)}</span>
      ${many
        ? `<ul>${r.components.map((c, i) => `<li><button class="node" data-jump="${i}">${esc(partName(c, r))}</button>${chain(c)}</li>`).join('')}</ul>`
        : r.components.map(chain).join('')}
    </li></ul>
    ${r.components.map((c, i) => `<section id="part-${i}">${many ? `<h2>${esc(partName(c, r))}</h2>` : ''}${howHtml(c)}${prepHtml(c)}${tableHtml(c.steps, found)}</section>`).join('')}
    ${r.notes ? `<section class="notes"><h2>Notes</h2><p>${esc(r.notes)}</p></section>` : ''}
    <button class="pencil-btn" id="edit-recipe" type="button">edit this recipe</button>`;
}

function tableScene(cat, r) {
  currentCat = cat;
  const c = CATEGORIES[cat];
  const found = r ? gather(r) : new Map();
  const items = [...found.values()];
  return {
    html: `
    <section class="scene kitchen table ${cat}">
      <div class="props" aria-hidden="true">${PROPS[cat].map((p, i) => `<span class="prop p${i}">${art.props[p]}</span>`).join('')}</div>
      <nav class="kitchen-nav">
        <a href="#/recipes">${icon.back}stove</a>
      </nav>
      <div class="table-layout${r ? ' cooking' : ''}">
        ${side(items.slice(0, Math.ceil(items.length / 2)), 'left')}
        <article class="recipe-book"><span class="bookmark" aria-hidden="true"></span><div class="rb-page paper">${r ? recipePage(r, found) : indexPage(cat)}</div></article>
        ${side(items.slice(Math.ceil(items.length / 2)), 'right')}
      </div>
    </section>`,
    mount(from) {
      const scene = main.firstElementChild;
      const page = $('.rb-page');
      if (r) mountRecipe(r);
      if (from?.to !== 'kitchen') return; // arriving from the diary: the magic reveal plays instead
      if (from.view === 'recipes' && !from.arg) {
        play(scene, [{ opacity: 0, transform: 'scale(.35)', transformOrigin: c.origin }, { opacity: 1, transform: 'none', transformOrigin: c.origin }], { duration: 650 });
      } else {
        const back = !r; // index after a recipe: the page turns back
        play(page, [{ transform: `rotateY(${back ? 70 : -70}deg)`, opacity: 0.3 }, { transform: 'none', opacity: 1 }], { duration: 550, easing: 'cubic-bezier(.3,.6,.3,1)' });
      }
      scene.querySelectorAll('.ing').forEach((b, i) => play(b, [{ opacity: 0, transform: 'translateY(-18px) scale(.6)' }, { opacity: 1, transform: 'none' }], { duration: 450, delay: 150 + i * 45, fill: 'backwards', easing: 'cubic-bezier(.3,1.5,.5,1)' }));
    },
  };
}

// Tap an ingredient on the table and its rows light up in the book, and the other way round.
function mountRecipe(r) {
  const light = (i) => {
    main.querySelectorAll('.lit').forEach((el) => el.classList.remove('lit'));
    main.querySelectorAll('.ing[aria-pressed="true"]').forEach((b) => b.setAttribute('aria-pressed', 'false'));
    if (i == null) return;
    main.querySelectorAll(`[data-i="${i}"]`).forEach((el) => el.classList.add('lit'));
    main.querySelector(`.ing[data-i="${i}"]`)?.setAttribute('aria-pressed', 'true');
  };
  main.querySelectorAll('.ing').forEach((b) => (b.onclick = () => {
    const on = b.getAttribute('aria-pressed') === 'true';
    sfx.pop();
    light(on ? null : b.dataset.i);
    if (!on) main.querySelector(`td.lit`)?.scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth', block: 'center', inline: 'nearest' });
  }));
  main.querySelectorAll('td.ing').forEach((td) => (td.onclick = () => {
    sfx.pop();
    light(td.dataset.i);
    play(main.querySelector(`.ing[data-i="${td.dataset.i}"]`), [{ transform: 'none' }, { transform: 'translateY(-8px) rotate(-6deg)' }, { transform: 'none' }], { duration: 400 });
  }));
  main.querySelectorAll('[data-jump]').forEach((b) => (b.onclick = () => $(`#part-${b.dataset.jump}`).scrollIntoView({ behavior: 'smooth' })));
  $('#edit-recipe').onclick = () => openEditor(r);
}

// ---------- editor ----------

export const newRecipe = () => openEditor({ category: currentCat });

function openEditor(r) {
  draft = structuredClone(r);
  if (!draft.components?.length) draft.components = [{ name: '', steps: [] }];
  for (const c of draft.components) { // the get-ready steps go in their own box while editing
    Object.assign(c, splitReady(c.steps));
    c.prep ??= [];
    if (!c.steps.length) c.steps.push({ action: '', ingredients: [] });
  }
  form.title.value = draft.name ?? '';
  form.category.value = draft.category;
  form.notes.value = draft.notes ?? '';
  form.photo.value = '';
  preview.hidden = !urls[draft.photo_path];
  if (urls[draft.photo_path]) preview.src = urls[draft.photo_path]; else preview.removeAttribute('src');
  $('#recipe-form-title').textContent = draft.id ? `Editing ${draft.name}` : `New ${CATEGORIES[draft.category].label}`;
  $('#recipe-delete').hidden = !draft.id;
  renderParts();
  dialog.showModal();
}

function renderParts() {
  const many = draft.components.length > 1;
  partsBox.innerHTML = draft.components.map((c, ci) => `
    <fieldset class="part">
      <div class="part-head">
        <input data-c="${ci}" data-f="name" value="${esc(c.name)}" placeholder="${many ? 'Part name, e.g. Chili sauce' : 'Part name (optional)'}" aria-label="Part name">
        ${many ? `<button type="button" data-del-part="${ci}" class="icon-btn" aria-label="Remove this part">${icon.close}</button>` : ''}
      </div>
      <div class="how-row">
        <input data-c="${ci}" data-f="tool" list="tools" value="${esc(c.tool ?? '')}" placeholder="Cooked in: kuali, periuk…" aria-label="What it's cooked in">
        <input data-c="${ci}" data-f="method" list="methods" value="${esc(c.method ?? '')}" placeholder="How: rebus, goreng…" aria-label="How it's cooked">
      </div>
      <p class="sub">Get ready</p>
      <textarea data-c="${ci}" data-f="ready" rows="2" placeholder="One per line, e.g. Preheat oven 180°C, Panaskan minyak" aria-label="Get ready, one per line">${esc(c.ready.join('\n'))}</textarea>
      <p class="sub">Preparation</p>
      <datalist id="ings-${ci}">${[...new Set(c.steps.flatMap((s) => s.ingredients).map((x) => x.trim()).filter(Boolean))].map((x) => `<option value="${esc(x)}">`).join('')}</datalist>
      ${c.prep.map((p, pi) => `
        <div class="prep-row">
          <input data-c="${ci}" data-p="${pi}" data-f="item" list="ings-${ci}" value="${esc(p.item)}" placeholder="Ingredient" aria-label="Ingredient to prepare">
          <input data-c="${ci}" data-p="${pi}" data-f="cut" list="cuts" value="${esc(p.cut)}" placeholder="dadu, hiris…" aria-label="How to cut it">
          <button type="button" data-del-prep="${ci}/${pi}" class="icon-btn" aria-label="Remove this preparation">${icon.close}</button>
        </div>`).join('')}
      <button type="button" class="add-step" data-add-prep="${ci}">${icon.plus}Preparation</button>
      <p class="sub">Steps</p>
      ${c.steps.map((s, si) => `
        <div class="step">
          <span class="num">${si + 1}</span>
          <div>
            <input data-c="${ci}" data-s="${si}" data-f="action" value="${esc(s.action)}" placeholder="Action: melt, mix, bake 30 min" aria-label="Step ${si + 1} action">
            <textarea data-c="${ci}" data-s="${si}" data-f="ingredients" rows="3" placeholder="Ingredients, one per line" aria-label="Step ${si + 1} ingredients">${esc(s.ingredients.join('\n'))}</textarea>
          </div>
          <button type="button" data-del-step="${ci}/${si}" class="icon-btn" aria-label="Remove step ${si + 1}">${icon.close}</button>
        </div>`).join('')}
      <button type="button" class="add-step" data-add-step="${ci}">${icon.plus}Step</button>
    </fieldset>`).join('');
}

partsBox.oninput = (e) => {
  const { c, s, f } = e.target.dataset;
  const { p } = e.target.dataset;
  if (f === 'tool' || f === 'method') draft.components[c][f] = e.target.value;
  else if (f === 'ready') draft.components[c].ready = e.target.value.split('\n');
  else if (f === 'item' || f === 'cut') draft.components[c].prep[p][f] = e.target.value;
  else if (f === 'name') draft.components[c].name = e.target.value;
  else if (f === 'action') draft.components[c].steps[s].action = e.target.value;
  else if (f === 'ingredients') draft.components[c].steps[s].ingredients = e.target.value.split('\n');
};

partsBox.onclick = (e) => {
  const d = e.target.closest('button')?.dataset ?? {}; // the tap may land on the icon inside
  if (d.addStep !== undefined) draft.components[d.addStep].steps.push({ action: '', ingredients: [] });
  else if (d.addPrep !== undefined) draft.components[d.addPrep].prep.push({ item: '', cut: '' });
  else if (d.delPrep) {
    const [ci, pi] = d.delPrep.split('/');
    draft.components[ci].prep.splice(pi, 1);
  }
  else if (d.delStep) {
    const [ci, si] = d.delStep.split('/');
    draft.components[ci].steps.splice(si, 1);
  } else if (d.delPart !== undefined) {
    if (!confirm(`Remove the part "${draft.components[d.delPart].name || 'unnamed'}" and its steps?`)) return;
    draft.components.splice(d.delPart, 1);
  } else return;
  renderParts();
};

$('#add-part').onclick = () => {
  draft.components.push({ name: '', ready: [], prep: [], steps: [{ action: '', ingredients: [] }] });
  renderParts();
  partsBox.lastElementChild.querySelector('input').focus();
};

form.photo.onchange = () => {
  const file = form.photo.files[0];
  if (file) { preview.src = URL.createObjectURL(file); preview.hidden = false; }
};
preview.onclick = (e) => { e.preventDefault(); window.open(preview.src, '_blank'); };

form.onsubmit = async (e) => {
  e.preventDefault();
  const save = $('#recipe-save');
  save.disabled = true;
  save.textContent = 'Saving…';
  const components = draft.components
    .map((c) => ({
      name: c.name.trim(),
      tool: c.tool?.trim() || undefined,
      method: c.method?.trim() || undefined,
      prep: c.prep.map((p) => ({ item: p.item.trim(), cut: p.cut.trim() })).filter((p) => p.item),
      steps: [...c.ready.map((a) => ({ action: a, ingredients: [] })), ...c.steps]
        .map((s) => ({ action: s.action.trim(), ingredients: s.ingredients.map((x) => x.trim()).filter(Boolean) }))
        .filter((s) => s.action || s.ingredients.length),
    }))
    .filter((c) => c.name || c.steps.length || c.prep.length);
  const row = { name: form.title.value.trim(), category: form.category.value, notes: form.notes.value.trim() || null, components };
  let added = null;
  try {
    const file = form.photo.files[0];
    if (file) row.photo_path = added = await upload(file);
    const { data, error } = draft.id
      ? await db.from('recipes').update(row).eq('id', draft.id).select().single()
      : await db.from('recipes').insert(row).select().single();
    if (error) throw error;
    sfx.scribble();
    if (added && draft.photo_path) await removeFiles([draft.photo_path]);
    dialog.close();
    const target = `#/recipe/${data.id}`;
    if (location.hash === target) window.onhashchange();
    else location.hash = target;
  } catch (err) {
    if (added) await removeFiles([added]); // the editor stays open with everything filled in
    alert(`Not saved: ${err.message}`);
  } finally {
    save.disabled = false;
    save.textContent = 'Save recipe';
  }
};

$('#recipe-cancel').onclick = () => dialog.close();

$('#recipe-delete').onclick = async () => {
  if (!confirm(`Tear "${draft.name}" out of the recipe book? Its photo goes too. This can't be undone.`)) return;
  sfx.tear();
  const { error } = await db.from('recipes').delete().eq('id', draft.id);
  if (error) return alert(error.message);
  if (draft.photo_path) await removeFiles([draft.photo_path]);
  dialog.close();
  location.hash = `#/recipes/${draft.category}`;
};
