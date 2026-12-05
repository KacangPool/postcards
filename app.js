import { configured, db, session, $, esc, fmt, upload, removeFiles, signedUrls, icon, play, wait, turnLeaf } from './shared.js';
import { today, daysBetween, statusOf, transitDays, stats, pick } from './logic.js';
import { recipeScene, newRecipe } from './recipes.js';
import * as art from './art.js';

const main = $('#main');
const dialog = $('#edit');
const form = $('#form');
const PHOTOS = ['front', 'back', 'received'];
const GROUPS = [
  ['onway', 'still travelling'],
  ['draft', 'waiting to be posted'],
  ['lost', 'lost on the way?'],
  ['arrived', 'safely home'],
];

let recipients = [];
let cards = [];
let urls = {}; // storage path -> signed URL
let filter = '';
let editing = null;
let current = null; // the scene on screen: { to: 'home' | 'postcards' | 'kitchen', view, arg }
let firstOpen = false; // play the cover opening once per launch

function fail(message) {
  main.innerHTML = `<section class="scene desk"><p class="msg error">${esc(message)}</p></section>`;
}

// ---------- navigation: #/ (spread), #/postcards, #/recipes, #/recipes/<category>, #/recipe/<id> ----------

async function route() {
  if (!session.user) return showLogin();
  const [view = '', arg] = location.hash.slice(2).split('/');
  const to = view === 'postcards' ? 'postcards' : view === 'recipes' || view === 'recipe' ? 'kitchen' : 'home';
  $('#add').hidden = !(to === 'postcards' || (view === 'recipes' && arg));
  try {
    const scene = to === 'home' ? spreadScene() : to === 'postcards' ? await journalScene() : await recipeScene(view, arg);
    await swap(current, { to, view, arg }, scene);
  } catch (err) {
    fail(err.message);
  }
}

// Leaving and arriving animations. The spread's pages turn over the gutter towards the side you chose:
// left (Recipes) turns the left page over to the right, right (Postcards) turns the right page to the left.
async function swap(from, next, scene) {
  const was = from?.to;
  const now = next.to;
  if (was === 'home' && now === 'postcards') await turnLeaf($('.page.right'), { from: 0, to: -180, duration: 750 });
  if (was === 'home' && now === 'kitchen') await turnLeaf($('.page.left'), { from: 0, to: 180, duration: 750 });
  main.innerHTML = scene.html;
  window.scrollTo(0, 0);
  current = next;
  scene.mount?.(from);
  const el = main.firstElementChild;
  if (now === 'home' && firstOpen) {
    firstOpen = false;
    openCover();
  } else if (now === 'home' && (was === 'postcards' || was === 'kitchen')) {
    const page = $(was === 'postcards' ? '.page.right' : '.page.left');
    const other = $(was === 'postcards' ? '.page.left' : '.page.right');
    turnLeaf(page, { from: was === 'postcards' ? -180 : 180, to: 0, back: other, duration: 750 });
  } else if (now === 'kitchen' && was !== 'kitchen') {
    play(el, [{ clipPath: 'circle(0% at 50% 50%)' }, { clipPath: 'circle(120% at 50% 50%)' }], { duration: 800, easing: 'cubic-bezier(.6,0,.3,1)' });
  } else if (now === 'postcards' && was !== 'postcards') {
    el.querySelectorAll('.entry').forEach((e, i) => play(e, [{ opacity: 0, transform: 'translateY(14px) rotate(-1deg)' }, { opacity: 1, transform: 'none' }], { duration: 500, delay: 120 + i * 70, fill: 'backwards' }));
  } else if (now !== 'kitchen') {
    play(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 300 });
  }
}

async function start() {
  if (!configured) return fail('Fill in config.js first (see README).');
  const { data } = await db.auth.getSession();
  session.user = data.session?.user ?? null;
  window.onhashchange = route;
  if (!session.user) return showLogin();
  firstOpen = !location.hash.slice(2); // the cover only swings open when you start at the first page
  route();
}

// ---------- the closed diary: write Name and Code, the lock springs, the cover opens ----------

const coverArt = () => `
  <span class="corner tl">${art.corner}</span><span class="corner tr">${art.corner}</span>
  <span class="corner bl">${art.corner}</span><span class="corner br">${art.corner}</span>
  <p class="cover-title">my diary</p>`;

function showLogin() {
  $('#add').hidden = true;
  current = null;
  main.innerHTML = `
    <section class="scene desk login-scene">
      <form id="login" class="closed-book">
        <div class="first-page paper"><p class="dateline">${longDate()}</p></div>
        <div class="cover">
          ${coverArt()}
          <div class="nameplate">
            <label><span>Name</span><input type="email" name="email" required autocomplete="username" autocapitalize="none" spellcheck="false"></label>
            <label><span>Code</span><input type="password" name="password" required autocomplete="current-password"></label>
          </div>
          <p class="login-hint">write your name and code, then turn the lock</p>
          <p class="login-error" id="login-error" role="alert"></p>
        </div>
        <div class="strap"><button class="lock-btn" aria-label="Open the diary">${art.lock}<span>open</span></button></div>
      </form>
    </section>`;
  const login = $('#login');
  login.onsubmit = async (e) => {
    e.preventDefault();
    const btn = $('.lock-btn');
    btn.disabled = true;
    $('#login-error').textContent = '';
    const f = new FormData(login);
    const { data, error } = await db.auth.signInWithPassword({ email: f.get('email'), password: f.get('password') });
    btn.disabled = false;
    if (error) {
      $('#login-error').textContent = `That doesn't open it. Check the name and code. (${error.message})`;
      return play(btn, [{ transform: 'none' }, { transform: 'translateX(-6px) rotate(-6deg)' }, { transform: 'translateX(6px) rotate(6deg)' }, { transform: 'translateX(-3px)' }, { transform: 'none' }], { duration: 450 });
    }
    session.user = data.user;
    login.classList.add('unlocked');
    await wait(500);
    await play($('.closed-book .cover'), [{ transform: 'rotateY(0)' }, { transform: 'rotateY(-165deg)' }], { duration: 950, easing: 'cubic-bezier(.5,.05,.25,1)', fill: 'forwards' });
    await play(login, [{ opacity: 1 }, { opacity: 0, transform: 'scale(.96)' }], { duration: 250, fill: 'forwards' });
    if (location.hash.slice(2)) location.hash = '#/';
    else route();
  };
}

// ---------- the opening spread (the user's sketch): Recipes on the left, Postcards on the right ----------

const longDate = () => new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

function spreadScene() {
  return {
    html: `
    <section class="scene desk">
      <div class="book spread">
        <div class="page left paper">
          <p class="dateline">${longDate()}</p>
          <a class="portal to-recipes" href="#/recipes">
            <span class="arrow">${art.arrowLeft}</span>
            <span class="stamp">${art.potStamp}</span>
            <span class="label">Recipes</span>
          </a>
          <span class="page-lemon">${art.doodle(2)}</span>
          <span class="page-sprig">${art.sprig}</span>
        </div>
        <div class="page right paper">
          <a class="portal to-postcards" href="#/postcards">
            <span class="label">Postcards</span>
            <span class="arrow">${art.arrowRight}</span>
            <span class="stamp">${art.postStamp}</span>
            <span class="pm">${art.postmark('POSTED', 'DE → MY')}</span>
          </a>
          <span class="airmail"></span>
          <span class="page-doodle">${art.doodle(0)}</span>
        </div>
        <button class="ribbon" id="signout" type="button">close the diary</button>
      </div>
    </section>`,
    mount() {
      $('#signout').onclick = closeDiary;
    },
  };
}

// The green cover swings open over the right page, then lies down on the left.
function openCover() {
  const cover = document.createElement('div');
  cover.className = 'cover';
  cover.innerHTML = coverArt();
  turnLeaf($('.page.right'), { from: 0, to: -180, front: cover, back: $('.page.left'), keep: true, duration: 1100 });
}

async function closeDiary() {
  const cover = document.createElement('div');
  cover.className = 'cover';
  cover.innerHTML = coverArt();
  await turnLeaf($('.page.right'), { from: -180, to: 0, front: cover, back: $('.page.left'), keep: true, duration: 900 });
  await db.auth.signOut();
  session.user = null;
  history.replaceState(null, '', '#/');
  showLogin();
}

// ---------- postcards: a journal, one collage entry per card ----------

async function journalScene() {
  const [r, c] = await Promise.all([
    db.from('recipients').select().order('name'),
    db.from('postcards').select().order('sent_on', { ascending: false, nullsFirst: true }),
  ]);
  if (r.error || c.error) throw r.error || c.error;
  recipients = r.data;
  cards = c.data;
  urls = await signedUrls(cards.flatMap((x) => PHOTOS.map((k) => x[`${k}_path`])).filter(Boolean));
  return { html: journalHtml(), mount: mountJournal };
}

const nameOf = (id) => recipients.find((r) => r.id === id)?.name ?? '?';

function mark(card, status) {
  if (status === 'arrived') return `<span class="mark arrived"><small>arrived</small><b>${transitDays(card) ?? '?'} days</b></span>`;
  if (status === 'draft') return '<span class="pencil">not posted yet</span>';
  const days = daysBetween(card.sent_on, today());
  return status === 'lost'
    ? `<span class="mark lost"><b>lost?</b><small>day ${days}</small></span>`
    : `<span class="mark onway"><small>on the way</small><b>day ${days}</b></span>`;
}

function datesLine(c) {
  if (c.received_on) return `sent ${fmt(c.sent_on)} · home ${fmt(c.received_on)}`;
  if (c.sent_on) return `sent ${fmt(c.sent_on)}`;
  return c.written_on ? `written ${fmt(c.written_on)}` : '';
}

// Four collage layouts, washi tape or a paper clip, and the odd doodle, chosen from the card's id so
// an entry looks the same every visit while the page as a whole never repeats.
function entry(c, status, i) {
  const v = pick(c.id, 4);
  const name = nameOf(c.recipient_id);
  const front = urls[c.front_path];
  const home = urls[c.received_path];
  const photo = front ? `<img src="${esc(front)}" alt="Front of the postcard to ${esc(name)}" loading="lazy">` : art.blankCard;
  const fix = v === 1 ? `<span class="clip-on">${art.clip}</span>` : `<span class="tape t${pick(`${c.id}t`, 5)}"></span>`;
  const doodle = i % 2 === 1 ? `<span class="margin-doodle">${art.doodle(pick(`${c.id}d`, 6))}</span>` : '';
  return `<article class="entry v${v} ${status}" style="--tilt:${[-3, 2.5, -1.5, 3.5][v]}deg">
      <figure class="snap">${fix}${photo}${home ? `<img class="second" src="${esc(home)}" alt="The postcard at home" loading="lazy">` : ''}</figure>
      <div class="words">
        <p class="to">to <b>${esc(name)}</b></p>
        ${c.note ? `<p class="note">${esc(c.note)}</p>` : ''}
        <p class="when">${datesLine(c)}</p>
        ${mark(c, status)}
      </div>
      ${doodle}
      <button class="open" data-id="${c.id}" aria-label="Open the postcard to ${esc(name)}${c.sent_on ? `, sent ${fmt(c.sent_on)}` : ''}"></button>
    </article>`;
}

function journalHtml() {
  const shown = filter ? cards.filter((c) => c.recipient_id === filter) : cards;
  const s = stats(shown);
  let n = 0;
  const groups = GROUPS.map(([key, label]) => {
    const list = shown.filter((c) => statusOf(c) === key);
    if (!list.length) return '';
    return `<h2 class="chapter">${label} <small>${list.length}</small></h2>${list.map((c) => entry(c, key, n++)).join('')}`;
  }).join('');
  return `
    <section class="scene desk">
      <div class="book journal">
        <div class="page right paper">
          <div class="flow">
            <header class="journal-head">
              <a class="back-link" href="#/">${icon.back}first page</a>
              <h1>Postcards home</h1>
              <span class="head-sprig">${art.sprig}</span>
              <p class="sticky">${s ? `<b>${s.avg}</b> days on the road, on average<br><small>fastest ${s.min} · slowest ${s.max} · ${s.count} arrived</small>` : 'No postcard has arrived yet.<br><small>The day count starts when one does.</small>'}</p>
              <label class="for-line">for
                <select id="filter">
                  <option value="">everyone</option>
                  ${recipients.map((r) => `<option value="${r.id}" ${r.id === filter ? 'selected' : ''}>${esc(r.name)}</option>`).join('')}
                </select>
              </label>
            </header>
            ${groups || `<div class="empty"><span class="tape t1"></span>${art.blankCard}<p>The first postcard goes here.</p><p class="pencil">Tap the red seal to write it in.</p></div>`}
          </div>
        </div>
      </div>
    </section>`;
}

function mountJournal() {
  $('#filter').onchange = (e) => {
    filter = e.target.value;
    main.innerHTML = journalHtml();
    mountJournal();
  };
  main.querySelectorAll('.entry .open').forEach((b) => (b.onclick = () => openForm(cards.find((c) => c.id === b.dataset.id))));
}

// ---------- the postcard form (the back of a postcard) ----------

function fillRecipients(selected) {
  form.recipient_id.innerHTML = `<option value="" disabled ${selected ? '' : 'selected'}>choose…</option>`
    + recipients.map((r) => `<option value="${r.id}" ${r.id === selected ? 'selected' : ''}>${esc(r.name)}</option>`).join('')
    + '<option value="__new">+ someone new…</option>';
}

function openForm(card) {
  editing = card ?? null;
  const c = card ?? { sent_on: today(), written_on: today(), recipient_id: filter || '' };
  $('#form-title').textContent = card ? `Postcard to ${nameOf(card.recipient_id)}` : 'New postcard';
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

form.recipient_id.onchange = async (e) => {
  if (e.target.value !== '__new') return;
  const name = prompt('Who is it for? (e.g. Mama, Abah, Aisyah)')?.trim();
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
    route();
  } catch (err) {
    await removeFiles(added); // the form stays open with everything filled in, so nothing typed is lost
    alert(`Not saved: ${err.message}`);
  } finally {
    save.disabled = false;
    save.textContent = 'Save to diary';
  }
};

$('#cancel').onclick = () => dialog.close();

$('#delete').onclick = async () => {
  if (!confirm('Tear this postcard out of the diary? Its photos go too. This can\'t be undone.')) return;
  const { error } = await db.from('postcards').delete().eq('id', editing.id);
  if (error) return alert(error.message);
  await removeFiles(PHOTOS.map((k) => editing[`${k}_path`]).filter(Boolean));
  dialog.close();
  route();
};

$('#add').onclick = () => (location.hash.startsWith('#/recipes') ? newRecipe() : openForm(null));

start().catch((err) => fail(err.message));
