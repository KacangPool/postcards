import { db, $, esc, upload, removeFiles, signedUrls, icon } from './shared.js';
import { recipeTable } from './logic.js';

const CATEGORIES = { main: 'Main', dessert: 'Dessert', drinks: 'Drinks', appetizer: 'Appetizer' };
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
const thumb = (r) => (urls[r.photo_path] ? `<img src="${esc(urls[r.photo_path])}" alt="">` : `<div class="nothumb">${icon.plate}</div>`);

// view: 'recipes' (home or a category) or 'recipe' (one dish); arg: category key or recipe id
export async function showRecipes(view, arg) {
  const { data, error } = await db.from('recipes').select().order('name');
  if (error) throw error;
  recipes = data;
  urls = await signedUrls(recipes.map((r) => r.photo_path).filter(Boolean));
  if (view === 'recipe') {
    const r = recipes.find((x) => x.id === arg);
    if (!r) return (location.hash = '#/recipes');
    currentCat = r.category;
    return renderDetail(r);
  }
  currentCat = CATEGORIES[arg] ? arg : 'main';
  return CATEGORIES[arg] ? renderList(arg) : renderHome();
}

function renderHome() {
  main.innerHTML = `<div class="tiles">${Object.entries(CATEGORIES).map(([k, label]) => {
    const list = recipes.filter((r) => r.category === k);
    const photo = urls[list.find((r) => urls[r.photo_path])?.photo_path];
    return `<a class="tile${photo ? ' has-photo' : ''}" href="#/recipes/${k}">${photo ? `<img src="${esc(photo)}" alt="">` : ''}
      <b>${label}</b><span>${list.length} recipe${list.length === 1 ? '' : 's'}</span></a>`;
  }).join('')}</div>`;
}

function renderList(cat) {
  const list = recipes.filter((r) => r.category === cat);
  main.innerHTML = `
    <a class="back" href="#/recipes">${icon.back}All recipes</a>
    <h2 class="page-title">${CATEGORIES[cat]}</h2>
    ${list.map((r) => `<a class="card" href="#/recipe/${r.id}">${thumb(r)}
      <div class="info"><b>${esc(r.name)}</b><span>${r.components.length > 1 ? r.components.map((c) => esc(c.name)).join(' · ') : ''}</span></div>
    </a>`).join('') || '<p class="msg">No recipes yet. Tap + to add one.</p>'}`;
}

function tableHtml(steps) {
  const t = recipeTable(steps);
  const span = (c) => (c.rowspan > 1 ? ` rowspan="${c.rowspan}"` : '') + (c.colspan > 1 ? ` colspan="${c.colspan}"` : '');
  return `<div class="scroll"><table class="rtable">
    ${t.prep.map((p) => `<tr><td class="prep" colspan="${t.cols + 1}">${esc(p)}</td></tr>`).join('')}
    ${t.rows.map((row) => `<tr>${row.map((c) => `<td class="${c.kind}"${span(c)}>${esc(c.text)}</td>`).join('')}</tr>`).join('')}
  </table></div>`;
}

function renderDetail(r) {
  const many = r.components.length > 1; // a simple dish is a trunk without branches
  const chain = (c) => `<small>${c.steps.map((s) => esc(s.action)).filter(Boolean).join(' → ')}</small>`;
  main.innerHTML = `
    <a class="back" href="#/recipes/${r.category}">${icon.back}${CATEGORIES[r.category]}</a>
    <article class="recipe">
      ${urls[r.photo_path] ? `<img class="hero" src="${esc(urls[r.photo_path])}" alt="${esc(r.name)}">` : ''}
      <h2 class="page-title">${esc(r.name)}</h2>
      <ul class="tree"><li><span class="node root">${esc(r.name)}</span>
        ${many
          ? `<ul>${r.components.map((c, i) => `<li><button class="node" data-jump="${i}">${esc(partName(c, r))}</button>${chain(c)}</li>`).join('')}</ul>`
          : r.components.map(chain).join('')}
      </li></ul>
      ${r.components.map((c, i) => `<section id="part-${i}">${many ? `<h3>${esc(partName(c, r))}</h3>` : ''}${tableHtml(c.steps)}</section>`).join('')}
      ${r.notes ? `<section><h3>Notes</h3><p class="notes">${esc(r.notes)}</p></section>` : ''}
      <button id="edit-recipe">Edit recipe</button>
    </article>`;
  main.querySelectorAll('[data-jump]').forEach((b) => (b.onclick = () => $(`#part-${b.dataset.jump}`).scrollIntoView({ behavior: 'smooth' })));
  $('#edit-recipe').onclick = () => openEditor(r);
}

// ---------- editor ----------

export const newRecipe = () => openEditor({ category: currentCat });

function openEditor(r) {
  draft = structuredClone(r);
  if (!draft.components?.length) draft.components = [{ name: '', steps: [{ action: '', ingredients: [] }] }];
  form.title.value = draft.name ?? '';
  form.category.value = draft.category;
  form.notes.value = draft.notes ?? '';
  form.photo.value = '';
  preview.hidden = !urls[draft.photo_path];
  if (urls[draft.photo_path]) preview.src = urls[draft.photo_path]; else preview.removeAttribute('src');
  $('#recipe-form-title').textContent = draft.id ? 'Edit recipe' : 'New recipe';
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
  if (f === 'name') draft.components[c].name = e.target.value;
  else if (f === 'action') draft.components[c].steps[s].action = e.target.value;
  else if (f === 'ingredients') draft.components[c].steps[s].ingredients = e.target.value.split('\n');
};

partsBox.onclick = (e) => {
  const d = e.target.closest('button')?.dataset ?? {}; // the tap may land on the icon inside
  if (d.addStep !== undefined) draft.components[d.addStep].steps.push({ action: '', ingredients: [] });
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
  draft.components.push({ name: '', steps: [{ action: '', ingredients: [] }] });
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
      steps: c.steps
        .map((s) => ({ action: s.action.trim(), ingredients: s.ingredients.map((x) => x.trim()).filter(Boolean) }))
        .filter((s) => s.action || s.ingredients.length),
    }))
    .filter((c) => c.name || c.steps.length);
  const row = { name: form.title.value.trim(), category: form.category.value, notes: form.notes.value.trim() || null, components };
  let added = null;
  try {
    const file = form.photo.files[0];
    if (file) row.photo_path = added = await upload(file);
    const { data, error } = draft.id
      ? await db.from('recipes').update(row).eq('id', draft.id).select().single()
      : await db.from('recipes').insert(row).select().single();
    if (error) throw error;
    if (added && draft.photo_path) await removeFiles([draft.photo_path]);
    dialog.close();
    const target = `#/recipe/${data.id}`;
    if (location.hash === target) await showRecipes('recipe', data.id);
    else location.hash = target;
  } catch (err) {
    if (added) await removeFiles([added]); // the editor stays open with everything filled in
    alert(`Not saved: ${err.message}`);
  } finally {
    save.disabled = false;
    save.textContent = 'Save';
  }
};

$('#recipe-cancel').onclick = () => dialog.close();

$('#recipe-delete').onclick = async () => {
  if (!confirm(`Delete "${draft.name}" and its photo? This cannot be undone.`)) return;
  const { error } = await db.from('recipes').delete().eq('id', draft.id);
  if (error) return alert(error.message);
  if (draft.photo_path) await removeFiles([draft.photo_path]);
  dialog.close();
  location.hash = `#/recipes/${draft.category}`;
};
