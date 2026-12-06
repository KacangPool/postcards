import { configured, db, session, $, esc, fmt, upload, removeFiles, signedUrls, icon, play, wait, turnLeaf, calm, findBox, mountFind } from './shared.js';
import { today, daysBetween, statusOf, transitDays, stats, pick, piles, LOST_AFTER_DAYS } from './logic.js';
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

// ---------- navigation: #/ (spread), #/manual, #/postcards[/people|/<person>|/manual], #/recipes[/<category>|/all|/manual], #/recipe/<id>
// A third part "find" (#/postcards/people/find, #/recipes/main/find) opens the page with its search box ready.

async function route() {
  if (!session.user) return showLogin();
  const [view = '', arg, sub] = location.hash.slice(2).split('/');
  const to = view === 'postcards' ? 'postcards' : view === 'recipes' || view === 'recipe' ? 'kitchen' : 'home';
  const next = { to, view, arg, sub, hash: location.hash || '#/', prev: current?.hash ?? '' };
  $('#add').hidden = !((to === 'postcards' && arg !== 'manual') || (view === 'recipes' && arg && arg !== 'manual'));
  try {
    const scene = view === 'manual' ? manualScene() : to === 'home' ? spreadScene() : to === 'postcards' ? await journalScene(arg) : await recipeScene(view, arg);
    await swap(current, next, scene);
    place(main);
    fx.scan();
    navNotes(next);
    fitPages();
    if (sub === 'find') main.querySelector('.find input')?.focus();
  } catch (err) {
    fail(err.message);
  }
}

// Where each page lies in the book, front to back: the kitchen before the first page, the postcards after it.
// Inside a section, going deeper turns forward. Leaving for the other section flips through many pages at once.
const TABLES = ['main', 'appetizer', 'dessert', 'drinks'];
function pos(r) {
  if (r.view === 'manual') return 0.5;
  if (r.to === 'home') return 0;
  if (r.to === 'postcards') return { '': 10, people: 11, manual: 13 }[r.arg ?? ''] ?? 12;
  if (r.view === 'recipe') return -40;
  return { '': -60, all: -55, manual: -30 }[r.arg ?? ''] ?? -54 + TABLES.indexOf(r.arg);
}

async function swap(from, next, scene) {
  const turn = from && from.hash !== next.hash ? liftPage(from, next) : null; // a copy of the page you leave, ready to turn over
  main.innerHTML = scene.html;
  window.scrollTo(0, 0);
  current = next;
  scene.mount?.(from);
  const el = main.firstElementChild;
  if (next.to === 'home' && next.view !== 'manual' && firstOpen) openCover();
  firstOpen = false;
  turn?.();
  if (next.to === 'postcards' && from?.to !== 'postcards') {
    el.querySelectorAll('.entry').forEach((e, i) => play(e, [{ opacity: 0, transform: 'translateY(14px) rotate(-1deg)' }, { opacity: 1, transform: 'none' }], { duration: 500, delay: 120 + i * 70, fill: 'backwards' }));
  } else if (!turn && !from) {
    play(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 300 });
  }
}

// The page you were on, lifted off the book: the new page is already lying underneath, and the copy turns over
// to show it (forward: it turns to the left, back: to the right). Far jumps riffle through a stack of pages first.
function liftPage(from, next) {
  if (calm.matches) return null;
  const a = pos(from), b = pos(next);
  const forward = b >= a;
  const heavy = (a < 0 && b >= 10) || (a >= 10 && b < 0); // kitchen <-> postcards: the other end of the book
  const pages = [...main.querySelectorAll('.book .page, .rb-page')];
  const page = forward ? pages.at(-1) : pages[0];
  const scene = main.firstElementChild;
  if (!page || !scene) return null;
  let { left, right, top: t, bottom: pb } = page.getBoundingClientRect();
  if (page.matches('.book.journal .page') && matchMedia('(min-width: 900px)').matches) { // drawn as a spread: turn one half over the gutter
    if (forward) left = (left + right) / 2; else right = (left + right) / 2;
  }
  const r = { left, right, width: right - left, top: t, bottom: pb };
  const top = Math.max(r.top, 0);
  const bottom = Math.min(r.bottom, innerHeight);
  // a folded-out page folds back up first: the part of it you see below its lowest crease on screen
  const base = pageLength();
  let crease = null;
  for (let c = r.top + base; c < bottom - 16; c += base) if (c > top + 120) crease = c;
  const height = (crease ?? bottom) - top;
  if (height < 60) return null;
  const s = scene.getBoundingClientRect();
  const copy = scene.cloneNode(true);
  copy.querySelectorAll('[id]').forEach((x) => x.removeAttribute('id'));
  copy.querySelectorAll('.desk-props, .props, .flags, .names-note, .ingredients').forEach((x) => x.remove());
  copy.style.cssText = `position:absolute;margin:0;left:${s.left - r.left}px;top:${s.top - top}px;width:${s.width}px;height:${s.height}px`;
  const box = document.createElement('div');
  box.className = 'turn';
  box.style.perspectiveOrigin = `${forward ? r.left : r.right}px 50%`;
  const leaf = (front, i) => { // the page you leave on top, the riffled pages under it
    const l = document.createElement('div');
    l.className = `leaf ${forward ? 'hinge-left' : 'hinge-right'}`;
    l.style.cssText = `left:${r.left}px;top:${top}px;width:${r.width}px;height:${height}px;z-index:${20 - i}`;
    l.innerHTML = `<div class="face front ${front ? '' : 'paper'}"><span class="shade"></span></div><div class="face back paper"><span class="shade"></span></div>`;
    if (front) l.firstElementChild.prepend(front);
    box.append(l);
    return l;
  };
  const leaves = [leaf(copy, 0), ...(heavy ? [1, 2, 3, 4, 5] : []).map((i) => leaf(null, i))];
  let flap = null;
  if (crease) { // the strip below the crease hangs from the turning page and folds up over it
    flap = document.createElement('div');
    flap.className = 'flap';
    flap.style.cssText = `top:${height}px;height:${bottom - crease}px`;
    flap.innerHTML = '<div class="face front"><span class="shade"></span></div><div class="face back paper"><span class="shade"></span></div>';
    const under = copy.cloneNode(true);
    under.style.top = `${s.top - crease}px`;
    flap.firstElementChild.prepend(under);
    leaves[0].append(flap);
  }
  document.body.append(box);
  return () => {
    const end = `rotateY(${forward ? -180 : 180}deg)`;
    const easing = 'cubic-bezier(.45,.05,.25,1)';
    const fold = flap ? 450 : 0;
    if (flap) {
      sfx.card();
      flap.animate([{ transform: 'translateZ(1px) rotateX(0deg)' }, { transform: 'translateZ(1px) rotateX(180deg)' }], { duration: fold, easing, fill: 'forwards' });
      flap.firstElementChild.animate([{ opacity: 1 }, { opacity: 1, offset: 0.97 }, { opacity: 0 }], { duration: fold, fill: 'forwards' });
      flap.querySelectorAll('.shade').forEach((sh) => sh.animate([{ opacity: 0 }, { opacity: 1, offset: 0.5 }, { opacity: 0 }], { duration: fold }));
    }
    setTimeout(() => (heavy ? sfx.riffle() : sfx.page()), fold);
    const runs = leaves.map((l, i) => {
      const duration = heavy ? (i ? 620 : 900) : 750;
      const delay = fold + (i ? 260 + i * 95 : 0);
      l.querySelectorAll('.shade').forEach((sh) => sh.animate([{ opacity: 0 }, { opacity: 1, offset: 0.5 }, { opacity: 0 }], { duration, delay, fill: 'both' }));
      return l.animate([{ transform: 'rotateY(0deg)' }, { transform: end, opacity: 1, offset: 0.88 }, { transform: end, opacity: 0 }], { duration, delay, easing, fill: 'both' }).finished;
    });
    Promise.all(runs).catch(() => {}).finally(() => box.remove());
  };
}

// The first page's length (--page-h). Every other page is one, two, three... of these, folded out as needed.
function pageLength() {
  const probe = document.createElement('div');
  probe.style.cssText = 'position:absolute;visibility:hidden;height:var(--page-h)';
  document.body.append(probe);
  const h = probe.offsetHeight;
  probe.remove();
  return h;
}

// Make each page a whole number of page lengths, long enough for its writing and for the flags on its edge.
// A page that grows later (a photo, the font arriving) and stops being a whole number gets fitted again.
const regrow = new ResizeObserver((seen) => {
  const base = pageLength();
  if (seen.some((e) => { const n = e.target.offsetHeight / base; return Math.abs(n - Math.round(n)) * base > 2; })) fitPages();
});
function fitPages() {
  const base = pageLength();
  regrow.disconnect();
  main.querySelectorAll('.book.journal .page, .rb-page').forEach((page) => {
    regrow.observe(page);
    page.style.minHeight = '';
    const flags = page.parentElement.querySelector('.flags');
    const need = Math.max(page.offsetHeight, flags ? flags.getBoundingClientRect().bottom - page.getBoundingClientRect().top + 30 : 0);
    page.style.minHeight = `${Math.ceil((need - 2) / base) * base}px`;
  });
}

// Page flags stuck to the book's edge: whatever is attached to the book does something, whatever lies around it is
// decoration. See-through flags go somewhere (back, home, the other section, the other tables); the wooden clips
// further down do something with this page (print, search, the manual). Postcards flag the left edge (the name
// tabs own the right, with the "Names" note on top), the kitchen the right edge.
const TABLE_NAMES = { main: 'main dishes', appetizer: 'appetizers', dessert: 'desserts', drinks: 'drinks' };
function backOf(r) {
  if (r.to === 'postcards') {
    if (!r.arg) return null;
    if (r.arg === 'people' || r.arg === 'manual' || r.prev === '#/postcards') return ['#/postcards', 'postcards'];
    return ['#/postcards/people', 'everyone']; // a person's page: back to where you came from
  }
  if (r.to !== 'kitchen' || (r.view === 'recipes' && !r.arg)) return null;
  if (r.view === 'recipes') return ['#/recipes', 'the stove'];
  if (r.prev.startsWith('#/recipes/all')) return ['#/recipes/all', 'all recipes'];
  const cat = main.querySelector('[data-cat]')?.dataset.cat;
  return [`#/recipes/${cat}`, TABLE_NAMES[cat]];
}

function navNotes(r) {
  if (r.to === 'home' && r.view !== 'manual') return;
  const book = main.querySelector('.book.journal, .cook-book, .recipe-book');
  if (!book) return;
  const flag = (href, cls, text, label) => `<a class="flag ${cls}" href="${href}" aria-label="${esc(label)}"${location.hash === href ? ' aria-current="page"' : ''}>${text}</a>`;
  const clip = (href, cls, text, label) => `<a class="clip ${cls}" href="${href}" aria-label="${esc(label)}"><span>${text}</span></a>`;
  const back = backOf(r);
  const cat = r.to === 'kitchen' ? main.querySelector('[data-cat]')?.dataset.cat : null;
  const flags = [
    back && flag(back[0], 'back', '&larr; back', `Back to ${back[1]}`),
    flag('#/', 'home', 'home', 'Home: the first page'),
    r.to !== 'kitchen' && flag('#/recipes', 'jump', 'recipes', 'Go to the recipes'),
    r.to !== 'postcards' && flag('#/postcards', 'jump', 'postcards', 'Go to the postcards'),
    ...(TABLE_NAMES[cat] ? TABLES.filter((k) => k !== cat).map((k) => flag(`#/recipes/${k}`, `table ${k}`, TABLE_NAMES[k], `Go to the ${TABLE_NAMES[k]}`)) : []),
  ];
  const clips = r.view === 'manual' || r.arg === 'manual' ? [] : [
    r.view === 'recipe' && '<button class="clip print" type="button" aria-label="Print this recipe or save it as a PDF"><span>print</span></button>',
    r.to === 'postcards'
      ? clip('#/postcards/people/find', 'search', 'search', 'Search the people you write to')
      : clip(TABLE_NAMES[cat] ? `#/recipes/${cat}/find` : '#/recipes/all/find', 'search', 'search', TABLE_NAMES[cat] ? `Search the ${TABLE_NAMES[cat]}` : 'Search all recipes'),
    r.to === 'postcards' ? clip('#/postcards/manual', 'manual', 'manual', 'How the postcards work') : clip('#/recipes/manual', 'manual', 'manual', 'How the recipes work'),
  ];
  book.insertAdjacentHTML('beforeend', `<nav class="flags ${r.to === 'kitchen' ? 'right' : 'left'}" aria-label="Page flags">${flags.filter(Boolean).join('')}${
    clips.length ? `<span class="clips">${clips.filter(Boolean).join('')}</span>` : ''}</nav>`);
  if (r.to === 'postcards') book.insertAdjacentHTML('beforeend', `<a class="names-note" href="#/postcards/people" aria-label="Everyone you write to"${r.arg === 'people' ? ' aria-current="page"' : ''}>Names</a>`);
}

async function start() {
  if (!configured) return fail('Fill in config.js first (see README).');
  const { data } = await db.auth.getSession();
  session.user = data.session?.user ?? null;
  window.onhashchange = route;
  addEventListener('resize', () => requestAnimationFrame(fitPages));
  document.fonts?.ready.then(fitPages);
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
        <span class="b3 shut-sword" aria-hidden="true">${art.sword}</span><span class="b3 shut-ribbon" aria-hidden="true"></span>
        <span class="b3 shut-flag f0" aria-hidden="true"></span><span class="b3 shut-flag f1" aria-hidden="true"></span><span class="b3 shut-flag f2" aria-hidden="true"></span>
        <span class="b3 shut-tab t0" aria-hidden="true"></span><span class="b3 shut-tab t1" aria-hidden="true"></span>
        <span class="b3 shut-clip" aria-hidden="true"></span><span class="b3 shut-clip big" aria-hidden="true"></span>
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
        <a class="sword-mark" href="#/manual" aria-label="How to use this diary">${art.sword}</a>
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
          <p class="blade-note" aria-hidden="true">${art.arrowToSword}The blade shall guide you</p>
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
    + (all.length ? `${findBox('names')}<ul class="people">${all.map((p) => {
      const mine = cards.filter((c) => c.recipient_id === p.id);
      return `<li data-find="${esc(p.name)}"><a href="#/postcards/${p.id}">${pile(mine)}<span class="name">${esc(p.name)}</span><span class="dots"></span><small>${plural(mine.length, 'postcard')}</small></a></li>`;
    }).join('')}</ul><p class="find-none pencil" hidden>Nobody by that name.</p>` : '<p class="pencil">Nobody yet. Tap the red seal to write the first postcard.</p>');
}

function personPage(id) {
  const mine = cards.filter((c) => c.recipient_id === id);
  return head('#/postcards/people', 'everyone', `Postcards to ${nameOf(id)}`, stickyNote(mine))
    + (chapters(mine, GROUPS.map(([k]) => k)) || `<p class="pencil">Nothing for ${esc(nameOf(id))} yet. Tap the red seal to write one.</p>`);
}

function journalHtml(arg) {
  const inner = arg === 'people' ? peoplePage() : arg === 'manual' ? head('#/postcards', 'postcards', 'How the postcards work') + POSTCARD_MANUAL : filter ? personPage(filter) : homePage();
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
  mountFind(main);
  main.querySelectorAll('.entry button.open').forEach((b) => (b.onclick = () => openForm(cards.find((c) => c.id === b.dataset.id))));
  // the cards land on their piles one by one, and the tabs slide out from between the pages
  main.querySelectorAll('.pile, .snap-stack').forEach((pl, i) => [...pl.children].forEach((c, k) => play(c, [
    { opacity: 0, transform: 'translate(-26px, -46px) rotate(-18deg) scale(1.08)' }, { opacity: 1, transform: 'none' },
  ], { duration: 420, delay: 250 + Math.min(i, 8) * 140 + k * 160, fill: 'backwards', easing: 'cubic-bezier(.3,1.3,.5,1)' })));
  // a soft paper drop for the first few piles landing (more would just be noise)
  if (!calm.matches) for (let i = 0; i < Math.min(main.querySelectorAll('.pile, .snap-stack').length, 4); i++) setTimeout(sfx.card, 500 + i * 140);
  main.querySelectorAll('.itab').forEach((t, i) => play(t, [{ transform: 'translateX(-26px)' }, { transform: 'none' }], { duration: 450, delay: 200 + i * 70, fill: 'backwards' }));
}

// ---------- the manuals: how to find your way round the diary, the postcards and (in recipes.js) the kitchen ----------

const HOME_MANUAL = `
  <h1 class="manual-title">How this diary works</h1>
  <section class="manual">
    <h2>The first page</h2>
    <p>The left page leads to the <b>Recipes</b>, the right page to the <b>Postcards</b>. Tap either stamp.</p>
    <p>The sword hanging in the middle is this manual's bookmark. The red ribbon at the bottom closes the diary and signs you out.</p>
    <h2>What you can tap</h2>
    <p>Anything <b>stuck to the book</b> does something:</p>
    <ul>
      <li><b>See-through flags</b> on the edge take you somewhere: back, home, or the other section.</li>
      <li><b>Wooden clips</b> further down do something with the page you're on: search, print, or open its manual.</li>
      <li>The <b>red wax seal</b> in the corner writes something new on the page you're on.</li>
    </ul>
    <p>Things <b>lying around the book</b> (mugs, pencils, stickers, spoons) are just for looks. You can drag them about and they stay where you leave them.</p>
    <h2>Turning pages</h2>
    <p>Each page turns over to the next one. Jumping between the recipes and the postcards flips through a whole stack of pages, because they sit at opposite ends of the book.</p>
    <h2>Little extras</h2>
    <ul>
      <li>Tilt your phone: the things on the page move a little, like they're really lying there.</li>
      <li>The brass button in the bottom left corner turns the sounds on and off.</li>
      <li>On the closed diary, drag the book to turn it round.</li>
    </ul>
  </section>`;

const POSTCARD_MANUAL = `
  <section class="manual">
    <h2>Writing one in</h2>
    <p>Tap the <b>red seal</b>. Choose who it's for, add the front photo, and fill in the dates you know. Tap any entry later to finish it, for example when it arrives.</p>
    <h2>Where each postcard is</h2>
    <ul>
      <li><b>Waiting to be posted</b>: written, with no sent date yet.</li>
      <li><b>Still travelling</b>: sent, with the day count running.</li>
      <li><b>Lost on the way?</b>: still not home after ${LOST_AFTER_DAYS} days.</li>
      <li><b>Safely home</b>: has an arrival date. Each person gets one pile, newest card on top.</li>
    </ul>
    <h2>Finding people</h2>
    <p>The coloured name tabs and the <b>Names</b> note on the right open the list of everyone you write to. The <b>search</b> clip opens that list ready to type a name.</p>
    <p>A person's page goes <b>back</b> to wherever you came from: the postcards page or the list of names.</p>
    <h2>Playing with the piles</h2>
    <p>Push the top card of a pile sideways and it springs back. A normal tap opens that person's page.</p>
  </section>`;

function manualScene() {
  return { html: `
    <section class="scene desk">
      <div class="book journal manual-book">
        ${BOOKMARK}
        <div class="page right paper"><div class="flow">${HOME_MANUAL}</div></div>
      </div>
    </section>` };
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
