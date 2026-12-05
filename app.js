import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';
import { today, daysBetween, statusOf, transitDays, stats } from './logic.js';

const $ = (s) => document.querySelector(s);
const main = $('#main');
const dialog = $('#edit');
const form = $('#form');
const PHOTOS = ['front', 'back', 'received'];
const GROUPS = [
  ['onway', 'On the way'],
  ['draft', 'Written, not sent yet'],
  ['lost', 'Lost?'],
  ['arrived', 'Arrived'],
];

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const fmt = (d) => (d ? new Date(d + 'T00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '');

let db, user;
let recipients = [];
let cards = [];
let urls = {}; // storage path -> signed URL
let filter = '';
let editing = null;

function fail(message) {
  main.innerHTML = `<p class="msg error">${esc(message)}</p>`;
}

async function start() {
  if (!SUPABASE_URL.startsWith('https://')) return fail('Fill in config.js first (see README).');
  db = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  const { data } = await db.auth.getSession();
  user = data.session?.user;
  user ? load() : showLogin();
}

function showLogin() {
  $('#signout').hidden = $('#add').hidden = true;
  main.innerHTML = `
    <form id="login" class="login">
      <label>Email <input type="email" name="email" required autocomplete="username"></label>
      <label>Password <input type="password" name="password" required autocomplete="current-password"></label>
      <button class="primary">Sign in</button>
      <p class="msg error" id="login-error"></p>
    </form>`;
  $('#login').onsubmit = async (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    const { data, error } = await db.auth.signInWithPassword({ email: f.get('email'), password: f.get('password') });
    if (error) return ($('#login-error').textContent = error.message);
    user = data.user;
    load();
  };
}

async function load() {
  $('#signout').hidden = $('#add').hidden = false;
  const [r, c] = await Promise.all([
    db.from('recipients').select().order('name'),
    db.from('postcards').select().order('sent_on', { ascending: false, nullsFirst: true }),
  ]);
  if (r.error || c.error) return fail((r.error || c.error).message);
  recipients = r.data;
  cards = c.data;

  const paths = cards.flatMap((x) => PHOTOS.map((k) => x[`${k}_path`])).filter(Boolean);
  urls = {};
  if (paths.length) {
    const { data, error } = await db.storage.from('photos').createSignedUrls(paths, 3600);
    if (error) return fail(error.message);
    for (const x of data) if (x.signedUrl) urls[x.path] = x.signedUrl;
  }
  render();
}

function badge(card, status) {
  if (status === 'arrived') return `${transitDays(card) ?? '?'} days`;
  if (status === 'draft') return card.written_on ? `Written ${fmt(card.written_on)}` : 'Not sent';
  const days = daysBetween(card.sent_on, today());
  return status === 'lost' ? `Day ${days} · lost?` : `Day ${days}`;
}

function render() {
  const shown = filter ? cards.filter((c) => c.recipient_id === filter) : cards;
  const s = stats(shown);
  const nameOf = (id) => recipients.find((r) => r.id === id)?.name ?? '?';

  const groups = GROUPS.map(([key, label]) => {
    const list = shown.filter((c) => statusOf(c) === key);
    if (!list.length) return '';
    return `<section><h2>${label} <small>${list.length}</small></h2>${list.map((c) => {
      const thumb = urls[c.front_path];
      return `<button class="card ${key}" data-id="${c.id}">
        ${thumb ? `<img src="${esc(thumb)}" alt="">` : '<div class="nothumb">✉</div>'}
        <div class="info">
          <b>${esc(nameOf(c.recipient_id))}</b>
          <span>${c.sent_on ? `Sent ${fmt(c.sent_on)}` : ''}${c.received_on ? ` → ${fmt(c.received_on)}` : ''}</span>
          ${c.note ? `<span class="note">${esc(c.note)}</span>` : ''}
        </div>
        <span class="badge">${badge(c, key)}</span>
      </button>`;
    }).join('')}</section>`;
  }).join('');

  main.innerHTML = `
    <div class="toolbar">
      <select id="filter" aria-label="Show postcards for">
        <option value="">Everyone</option>
        ${recipients.map((r) => `<option value="${r.id}" ${r.id === filter ? 'selected' : ''}>${esc(r.name)}</option>`).join('')}
      </select>
      <p class="stats">${s ? `Avg <b>${s.avg}</b> days · fastest ${s.min} · slowest ${s.max} <small>(${s.count} arrived)</small>` : 'No arrivals yet'}</p>
    </div>
    ${groups || '<p class="msg">No postcards yet. Tap + to add one.</p>'}`;

  $('#filter').onchange = (e) => { filter = e.target.value; render(); };
  main.querySelectorAll('.card').forEach((b) => (b.onclick = () => openForm(cards.find((c) => c.id === b.dataset.id))));
}

function fillRecipients(selected) {
  form.recipient_id.innerHTML = `<option value="" disabled ${selected ? '' : 'selected'}>Choose…</option>`
    + recipients.map((r) => `<option value="${r.id}" ${r.id === selected ? 'selected' : ''}>${esc(r.name)}</option>`).join('')
    + '<option value="__new">+ New person…</option>';
}

function openForm(card) {
  editing = card ?? null;
  const c = card ?? { sent_on: today(), written_on: today(), recipient_id: filter || '' };
  $('#form-title').textContent = card ? 'Postcard' : 'New postcard';
  fillRecipients(c.recipient_id);
  for (const k of ['written_on', 'sent_on', 'received_on', 'note']) form[k].value = c[k] ?? '';
  for (const k of PHOTOS) {
    form[k].value = '';
    const img = form.querySelector(`img[data-for="${k}"]`);
    const src = urls[c[`${k}_path`]];
    img.hidden = !src;
    if (src) img.src = src; else img.removeAttribute('src');
  }
  $('#delete').hidden = !card;
  dialog.showModal();
}

// Phone photos are 3-5 MB; shrink to max 1600px JPEG (~300 KB) to stay inside the 1 GB free storage.
async function compress(file) {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext('2d').drawImage(bmp, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.8));
}

async function upload(file) {
  const path = `${user.id}/${crypto.randomUUID()}.jpg`;
  const { error } = await db.storage.from('photos').upload(path, await compress(file), { contentType: 'image/jpeg' });
  if (error) throw error;
  return path;
}

const removeFiles = (paths) => paths.length && db.storage.from('photos').remove(paths);

form.recipient_id.onchange = async (e) => {
  if (e.target.value !== '__new') return;
  const name = prompt('Name (e.g. Mama, Abah, Aisyah)')?.trim();
  if (!name) return fillRecipients('');
  const { data, error } = await db.from('recipients').insert({ name }).select().single();
  if (error) { alert(error.message); return fillRecipients(''); }
  recipients = [...recipients, data].sort((a, b) => a.name.localeCompare(b.name));
  fillRecipients(data.id);
};

// Show the chosen photo right away.
for (const k of PHOTOS) {
  form[k].onchange = () => {
    const img = form.querySelector(`img[data-for="${k}"]`);
    const file = form[k].files[0];
    if (file) { img.src = URL.createObjectURL(file); img.hidden = false; }
  };
}

// Tapping an existing photo opens it full size instead of the file picker.
form.querySelectorAll('.photo img').forEach((img) => (img.onclick = (e) => { e.preventDefault(); window.open(img.src, '_blank'); }));

form.onsubmit = async (e) => {
  e.preventDefault();
  if (!form.recipient_id.value || form.recipient_id.value === '__new') return alert('Choose who the postcard is for.');
  const save = $('#save');
  save.disabled = true;
  save.textContent = 'Saving…';
  const row = {
    recipient_id: form.recipient_id.value,
    written_on: form.written_on.value || null,
    sent_on: form.sent_on.value || null,
    received_on: form.received_on.value || null,
    note: form.note.value.trim() || null,
  };
  const added = [];
  const replaced = [];
  try {
    for (const k of PHOTOS) {
      const file = form[k].files[0];
      if (!file) continue;
      row[`${k}_path`] = await upload(file);
      added.push(row[`${k}_path`]);
      if (editing?.[`${k}_path`]) replaced.push(editing[`${k}_path`]);
    }
    const { error } = editing
      ? await db.from('postcards').update(row).eq('id', editing.id)
      : await db.from('postcards').insert(row);
    if (error) throw error;
    await removeFiles(replaced);
    dialog.close();
    load();
  } catch (err) {
    await removeFiles(added); // the form stays open with everything filled in, so nothing typed is lost
    alert(`Not saved: ${err.message}`);
  } finally {
    save.disabled = false;
    save.textContent = 'Save';
  }
};

$('#cancel').onclick = () => dialog.close();

$('#delete').onclick = async () => {
  if (!confirm('Delete this postcard and its photos? This cannot be undone.')) return;
  const { error } = await db.from('postcards').delete().eq('id', editing.id);
  if (error) return alert(error.message);
  await removeFiles(PHOTOS.map((k) => editing[`${k}_path`]).filter(Boolean));
  dialog.close();
  load();
};

$('#add').onclick = () => openForm(null);
$('#signout').onclick = async () => { await db.auth.signOut(); user = null; showLogin(); };

start().catch((err) => fail(err.message));
