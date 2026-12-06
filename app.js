import { configured, db, session, $, esc, fmt, upload, removeFiles, signedUrls, icon, play, wait, turnLeaf, calm } from './shared.js';
import { today, daysBetween, statusOf, transitDays, stats, pick, piles } from './logic.js';
import { recipeScene, newRecipe } from './recipes.js';
import * as art from './art.js';
import { sfx, sound } from './sound.js';
import { place, turnable } from './tactile.js';
import * as fx from './fx.js';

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
let filter = ''; // the person whose page is open; new postcards default to them
let editing = null;
let current = null; // the scene on screen: { to: 'home' | 'postcards' | 'kitchen', view, arg }
let firstOpen = false; // play the cover opening once per launch

function fail(message) {
  main.innerHTML = `<section class="scene desk"><p class="msg error">${esc(message)}</p></section>`;
}

// ---------- navigation: #/ (spread), #/postcards, #/postcards/people, #/postcards/<person>, #/recipes, #/recipes/<category>, #/recipe/<id> ----------

async function route() {
  if (!session.user) return showLogin();
  const [view = '', arg] = location.hash.slice(2).split('/');
  const to = view === 'postcards' ? 'postcards' : view === 'recipes' || view === 'recipe' ? 'kitchen' : 'home';
  $('#add').hidden = !(to === 'postcards' || (view === 'recipes' && arg));
  try {
    const scene = to === 'home' ? spreadScene() : to === 'postcards' ? await journalScene(arg) : await recipeScene(view, arg);
    await swap(current, { to, view, arg }, scene);
    place(main);
    fx.scan();
    navNotes(to);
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
  if (was === 'postcards' && now === 'postcards' && depth(next.arg) > depth(from.arg)) await turnLeaf($('.journal .page'), { from: 0, to: -180, duration: 650 });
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
  } else if (now === 'kitchen' && was !== 'kitchen' && next.arg) { // the stove sets its own table
    play(el, [{ clipPath: 'circle(0% at 50% 50%)' }, { clipPath: 'circle(120% at 50% 50%)' }], { duration: 800, easing: 'cubic-bezier(.6,0,.3,1)' });
  } else if (now === 'postcards' && was !== 'postcards') {
    el.querySelectorAll('.entry').forEach((e, i) => play(e, [{ opacity: 0, transform: 'translateY(14px) rotate(-1deg)' }, { opacity: 1, transform: 'none' }], { duration: 500, delay: 120 + i * 70, fill: 'backwards' }));
  } else if (now !== 'kitchen') {
    play(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 300 });
  }
}

// Page flags stuck to the book's edge, like the name tabs: whatever is attached to the book does something,
// whatever lies around it is decoration. Back goes one page up (where the page's own back link points), home to
// the first page. Postcards flag the left edge (the name tabs own the right), the kitchen the right edge.
function navNotes(to) {
  if (to === 'home') return;
  const book = main.querySelector('.book.journal, .cook-book, .recipe-book');
  const up = main.querySelector('.back-link') || main.querySelector('.to-diary, .kitchen-nav a');
  if (!book) return;
  const back = up && up.getAttribute('href') !== '#/'
    ? `<a class="flag back" href="${up.getAttribute('href')}" aria-label="Back to ${esc(up.textContent.trim())}">&larr; back</a>` : '';
  book.insertAdjacentHTML('beforeend', `<nav class="flags ${to === 'postcards' ? 'left' : 'right'}" aria-label="Go back">${back}<a class="flag home" href="#/" aria-label="Home: the first page">home</a></nav>`);
}

const depth = (arg) => (!arg ? 0 : arg === 'people' ? 1 : 2); // postcards → everyone → one person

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
        <span class="b3 back-cover" aria-hidden="true">${coverArt().replace('my diary', 'if found, please<br>return to me ♡')}</span>
        <span class="b3 spine" aria-hidden="true"></span><span class="b3 edge right" aria-hidden="true"></span>
        <span class="b3 edge top" aria-hidden="true"></span><span class="b3 edge bottom" aria-hidden="true"></span>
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
  turnable(login);
  login.onsubmit = async (e) => {
    e.preventDefault();
    const btn = $('.lock-btn');
    btn.disabled = true;
    $('#login-error').textContent = '';
    const f = new FormData(login);
    const { data, error } = await db.auth.signInWithPassword({ email: f.get('email'), password: f.get('password') });
    btn.disabled = false;
    if (error) {
      sfx.locked();
      $('#login-error').textContent = `That doesn't open it. Check the name and code. (${error.message})`;
      return play(btn, [{ transform: 'none' }, { transform: 'translateX(-6px) rotate(-6deg)' }, { transform: 'translateX(6px) rotate(6deg)' }, { transform: 'translateX(-3px)' }, { transform: 'none' }], { duration: 450 });
    }
    session.user = data.user;
    sfx.unlock();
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
      <div class="desk-props" aria-hidden="true">
        <span class="dp mug">${art.mug}</span><span class="dp pencil-prop">${art.pencil}</span>
        <span class="loose-paper p3"></span><span class="sticky-note n4">write to mama!</span>
      </div>
      <div class="book spread">
        ${BOOKMARK}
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
  setTimeout(sfx.thud, 1000);
}

async function closeDiary() {
  const cover = document.createElement('div');
  cover.className = 'cover';
  cover.innerHTML = coverArt();
  await turnLeaf($('.page.right'), { from: -180, to: 0, front: cover, back: $('.page.left'), keep: true, duration: 900 });
  sfx.thud();
  await db.auth.signOut();
  session.user = null;
  history.replaceState(null, '', '#/');
  showLogin();
}

// ---------- postcards: a journal, one collage entry per card ----------

async function journalScene(arg) {
  const [r, c] = await Promise.all([
    db.from('recipients').select().order('name'),
    db.from('postcards').select().order('sent_on', { ascending: false, nullsFirst: true }),
  ]);
  if (r.error || c.error) throw r.error || c.error;
  recipients = r.data;
  cards = c.data;
  urls = await signedUrls(cards.flatMap((x) => PHOTOS.map((k) => x[`${k}_path`])).filter(Boolean));
  filter = recipients.some((x) => x.id === arg) ? arg : '';
  return { html: journalHtml(arg), mount: mountJournal };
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

// How a photo is stuck in: a paper clip, one of five washi tapes, or four photo corners.
function fixing(id, v) {
  if (v === 1) return `<span class="clip-on">${art.clip}</span>`;
  const t = pick(`${id}t`, 6);
  return t === 5 ? '<span class="corners"></span>' : `<span class="tape t${t}"></span>`;
}

// Things written and sketched in the margins: after every entry, alternating a pencil note and a sketch.
const SIDE_NOTES = ['i miss home ♡', "miss mama's cooking", 'wish you were here', 'more soon…', "don't forget stamps!", 'home soon?', 'write back, ok?', 'next one: something sunny'];
function sideNote(n) {
  const side = n % 4 < 2 ? 'r' : 'l';
  return n % 2
    ? `<span class="side-sketch ${side}" aria-hidden="true">${art.sketches[(n >> 1) % art.sketches.length]}</span>`
    : `<p class="side-note ${side}" aria-hidden="true">${SIDE_NOTES[(n >> 1) % SIDE_NOTES.length]}</p>`;
}

// What lies on the desk around the journal (wide screens): ink, a quill, sticky notes, loose paper.
const JOURNAL_DESK = `
  <div class="desk-props" aria-hidden="true">
    <span class="loose-paper p1"></span><span class="loose-paper p2"></span>
    <span class="dp ink-spill">${art.inkSpill}</span><span class="dp ink-bottle">${art.inkBottle}</span><span class="dp quill">${art.quill}</span>
    <span class="sticky-note n1">call mama on sunday ♡</span><span class="sticky-note n2">buy stamps ✉</span><span class="sticky-note n3">post office<br>opens 9:00</span>
  </div>`;
const BOOKMARK = '<span class="bookmark" aria-hidden="true"></span>';

// Four collage layouts, washi tape or a paper clip, and the odd doodle, chosen from the card's id so
// an entry looks the same every visit while the page as a whole never repeats.
function entry(c, status, i) {
  const v = pick(c.id, 4);
  const name = nameOf(c.recipient_id);
  const front = urls[c.front_path];
  const home = urls[c.received_path];
  const photo = front ? `<img src="${esc(front)}" alt="Front of the postcard to ${esc(name)}" loading="lazy">` : art.blankCard;
  const fix = fixing(c.id, v);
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

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const SHELF = 4; // piles on the main page; everyone else lives behind the index tabs

// People with at least one postcard, A to Z.
const people = () => recipients.filter((r) => cards.some((c) => c.recipient_id === r.id));

// Up to three cards lying on top of each other, newest on top.
const pile = (list) => `<span class="pile">${list.slice(0, 3).map((c, k) => `<span class="pc" style="--k:${k}">${
  urls[c.front_path] ? `<img src="${esc(urls[c.front_path])}" alt="" loading="lazy">` : art.blankCard}</span>`).reverse().join('')}</span>`;

function stickyNote(list) {
  const s = stats(list);
  return `<p class="sticky">${s ? `<b>${s.avg}</b> days on the road, on average<br><small>fastest ${s.min} · slowest ${s.max} · ${s.count} arrived</small>` : 'No postcard has arrived yet.<br><small>The day count starts when one does.</small>'}</p>`;
}

const head = (href, back, title, extra = '') => `
  <header class="journal-head">
    <a class="back-link" href="${href}">${icon.back}${back}</a>
    <h1>${esc(title)}</h1>
    <span class="head-sprig">${art.sprig}</span>
    <span class="head-sketch" aria-hidden="true">${art.sketches[3]}</span>
    ${extra}
  </header>`;

function chapters(list, keys) {
  let n = 0;
  return GROUPS.filter(([key]) => keys.includes(key)).map(([key, label]) => {
    const group = list.filter((c) => statusOf(c) === key);
    if (!group.length) return '';
    return `<h2 class="chapter">${label} <small>${group.length}</small></h2>${group.map((c) => entry(c, key, n) + sideNote(n++)).join('')}`;
  }).join('');
}

// Name tabs sticking out of the book's right edge, one per person kept in it. Any tab opens the list of everyone.
function indexTabs() {
  const all = people();
  if (!all.length) return '';
  const extra = all.length > 5 ? `<span class="itab more">+${all.length - 5}</span>` : '';
  return `<a class="index-tabs" href="#/postcards/people" aria-label="Everyone you've written to (${all.length})">${
    all.slice(0, 5).map((p, i) => `<span class="itab w${i % 4}">${esc(p.name)}</span>`).join('')}${extra}</a>`;
}

// One person's arrived postcards as a journal entry whose photo is a pile of up to three cards.
function pileEntry(s, i) {
  const c = s.top[0];
  const v = pick(s.id, 4);
  const name = nameOf(s.id);
  const avg = stats(cards.filter((x) => x.recipient_id === s.id))?.avg;
  const photo = (x) => (urls[x.front_path] ? `<img src="${esc(urls[x.front_path])}" alt="" loading="lazy">` : art.blankCard);
  const under = s.top.slice(1).map((x, k) => `<span class="under" style="--k:${k + 1}">${photo(x)}</span>`).reverse().join('');
  const doodle = i % 2 === 1 ? `<span class="margin-doodle">${art.doodle(pick(`${s.id}d`, 6))}</span>` : '';
  return `<article class="entry pile-entry v${v} arrived" style="--tilt:${[-3, 2.5, -1.5, 3.5][v]}deg">
      <div class="snap-stack">${under}<figure class="snap">${fixing(s.id, v)}${photo(c)}</figure></div>
      <div class="words">
        <p class="to">to <b>${esc(name)}</b></p>
        ${c.note ? `<p class="note">${esc(c.note)}</p>` : ''}
        <p class="when">${plural(s.count, 'postcard')} home · latest ${fmt(c.received_on)}</p>
        <span class="mark arrived"><small>on average</small><b>${avg ?? '?'} days</b></span>
      </div>
      ${doodle}
      <a class="open" href="#/postcards/${s.id}" aria-label="All postcards to ${esc(name)} (${s.count} home)"></a>
    </article>`;
}

function homePage() {
  const shelf = piles(cards);
  const home = shelf.length ? `
    <section class="home-shelf">
      <h2 class="chapter">safely home <small>${cards.filter((c) => c.received_on).length}</small></h2>
      ${shelf.slice(0, SHELF).map((s, i) => pileEntry(s, i) + sideNote(i + 1)).join('')}
      ${shelf.length > SHELF ? `<a class="pencil more-people" href="#/postcards/people">and ${shelf.length - SHELF} more people in the tabs →</a>` : ''}
    </section>` : '';
  const now = chapters(cards, ['onway', 'draft', 'lost']);
  return head('#/', 'first page', 'Postcards home', stickyNote(cards))
    + (now || home ? now + home : `<div class="empty"><span class="tape t1"></span>${art.blankCard}<p>The first postcard goes here.</p><p class="pencil">Tap the red seal to write it in.</p></div>`);
}

function peoplePage() {
  const all = people();
  return head('#/postcards', 'postcards', 'Everyone I write to')
    + (all.length ? `<ul class="people">${all.map((p) => {
      const mine = cards.filter((c) => c.recipient_id === p.id);
      return `<li><a href="#/postcards/${p.id}">${pile(mine)}<span class="name">${esc(p.name)}</span><span class="dots"></span><small>${plural(mine.length, 'postcard')}</small></a></li>`;
    }).join('')}</ul>` : '<p class="pencil">Nobody yet. Tap the red seal to write the first postcard.</p>');
}

function personPage(id) {
  const mine = cards.filter((c) => c.recipient_id === id);
  return head('#/postcards/people', 'everyone', `Postcards to ${nameOf(id)}`, stickyNote(mine))
    + (chapters(mine, GROUPS.map(([k]) => k)) || `<p class="pencil">Nothing for ${esc(nameOf(id))} yet. Tap the red seal to write one.</p>`);
}

function journalHtml(arg) {
  const inner = arg === 'people' ? peoplePage() : filter ? personPage(filter) : homePage();
  return `
    <section class="scene desk">
      ${JOURNAL_DESK}
      <div class="book journal">
        ${BOOKMARK}
        ${indexTabs()}
        <div class="page right paper"><div class="flow">${inner}</div></div>
      </div>
    </section>`;
}

function mountJournal() {
  main.querySelectorAll('.entry button.open').forEach((b) => (b.onclick = () => openForm(cards.find((c) => c.id === b.dataset.id))));
  // the cards land on their piles one by one, and the tabs slide out from between the pages
  main.querySelectorAll('.pile, .snap-stack').forEach((pl, i) => [...pl.children].forEach((c, k) => play(c, [
    { opacity: 0, transform: 'translate(-26px, -46px) rotate(-18deg) scale(1.08)' }, { opacity: 1, transform: 'none' },
  ], { duration: 420, delay: 250 + Math.min(i, 8) * 140 + k * 160, fill: 'backwards', easing: 'cubic-bezier(.3,1.3,.5,1)' })));
  // a soft paper drop for the first few piles landing (more would just be noise)
  if (!calm.matches) for (let i = 0; i < Math.min(main.querySelectorAll('.pile, .snap-stack').length, 4); i++) setTimeout(sfx.card, 500 + i * 140);
  main.querySelectorAll('.itab').forEach((t, i) => play(t, [{ transform: 'translateX(-26px)' }, { transform: 'none' }], { duration: 450, delay: 200 + i * 70, fill: 'backwards' }));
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
    sfx.scribble();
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
  sfx.tear();
  const { error } = await db.from('postcards').delete().eq('id', editing.id);
  if (error) return alert(error.message);
  await removeFiles(PHOTOS.map((k) => editing[`${k}_path`]).filter(Boolean));
  dialog.close();
  route();
};

const soundBtn = $('#sound');
soundBtn.setAttribute('aria-pressed', sound.on);
soundBtn.onclick = () => {
  sound.on = !sound.on;
  soundBtn.setAttribute('aria-pressed', sound.on);
  sfx.tap();
};

$('#add').onclick = () => (sfx.stamp(), location.hash.startsWith('#/recipes') ? newRecipe() : openForm(null));

start().catch((err) => fail(err.message));
