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
  const id = ++routing;
  // the page you leave starts folding up at once, while the next page is fetched: that is the wait between pages
  const reading = (r) => r?.view === 'manual';
  const lifted = current && current.hash !== next.hash && !reading(next) && !reading(current) && !turning ? liftPage(current, next) : null;
  try {
    const [scene] = await Promise.all([
      view === 'manual' ? manualScene() : to === 'home' ? spreadScene() : to === 'postcards' ? journalScene(arg) : recipeScene(view, arg),
      lifted?.folded,
    ]);
    if (id !== routing) return lifted?.drop(); // another page was asked for meanwhile
    $('#add').hidden = !((to === 'postcards' && arg !== 'manual') || (view === 'recipes' && arg && arg !== 'manual'));
    await swap(current, next, scene, lifted);
    place(main);
    fx.scan();
    navNotes(next);
    fitPages();
    if (sub === 'find') main.querySelector('.find input')?.focus();
    if (closing && to === 'home') closeDiary();
  } catch (err) {
    lifted?.drop();
    fail(err.message);
  }
}
let routing = 0;
let turning = false; // a page is still turning: a new route waits for nothing and just swaps
let closing = false; // on the way back to the first page to close the diary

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

async function swap(from, next, scene, lifted) {
  const reading = (r) => r?.view === 'manual';
  const sword = reading(from) ? main.querySelector('.sword-read') : null; // looking up from the sword: keep it to shrink back
  if (sword) document.body.append(sword);
  lifted?.before(scene.html);
  main.innerHTML = scene.html;
  window.scrollTo(0, 0);
  current = next;
  const el = main.firstElementChild;
  if (next.to === 'home' && !reading(next) && firstOpen) openCover();
  firstOpen = false;
  const reveal = lifted?.after() ?? 0; // ms until the new page lies open
  scene.mount?.(from, reveal);
  if (sword) lookUp(sword);
  if (next.to === 'postcards' && from?.to !== 'postcards') {
    el.querySelectorAll('.entry').forEach((e, i) => play(e, [{ opacity: 0, transform: 'translateY(14px) rotate(-1deg)' }, { opacity: 1, transform: 'none' }], { duration: 500, delay: reveal + 120 + i * 70, fill: 'backwards' }));
  } else if (!lifted && !from) {
    play(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 300 });
  }
}

// Which book a page is in: the diary (first page, postcards, the kitchen spread) or one of the recipe books,
// each a book of its own with one page showing.
const wide = () => matchMedia('(min-width: 900px)').matches;
const bookOf = (root) => (root.querySelector('.recipe-book') ? `rb:${root.querySelector('[data-cat]')?.dataset.cat ?? ''}` : 'diary');
const onePage = (root) => !!root.querySelector('.rb-page') || (!!root.querySelector('.book.journal .page') && !wide());

// How long each step takes: a page folds up one length at a time, rests a moment, then turns over (or the book is
// put away). The rest is the buffer between pages: the next page is fetched while this one folds.
const T = { fold: 560, rest: 220, glide: 480, turn: 1000, heavy: 1150, riffle: 850, out: 750, in: 700 };
const EASE = 'cubic-bezier(.45,.05,.25,1)';

// The page you were on, lifted off the book, in three steps:
// 1. now: a copy lies over the page; a longer page folds back up one length at a time (`folded` resolves when done,
//    plus a short rest). Under the lifted lengths there is only the desk: the taped-on paper is not part of the book.
// 2. before(html): just before the next page is drawn, see whether it is in this book or another one.
// 3. after(): the next page lies underneath. The folded page settles onto it and turns over (forward to the left,
//    back to the right; in a one-page book going back, the page before comes back over from the left), or, going to
//    another book, this book is put aside and the other slides in. Returns the ms until the new page is uncovered.
function liftPage(from, next) {
  if (calm.matches) return null;
  const scene = main.firstElementChild;
  const pages = [...main.querySelectorAll('.book .page, .rb-page')];
  const bookEl = main.querySelector('.recipe-book, .book');
  if (!scene || !pages.length || !bookEl) return null;
  const a = pos(from), b = pos(next);
  const forward = b >= a;
  const heavy = (a < 0 && b >= 10) || (a >= 10 && b < 0); // kitchen <-> postcards: the other end of the book
  const oldBook = bookOf(main), oldOne = onePage(main);
  const page = forward ? pages.at(-1) : pages[0];
  const pr = page.getBoundingClientRect(), s = scene.getBoundingClientRect();
  const half = page.matches('.book.journal .page') && wide(); // drawn as a spread: only one half turns over the gutter
  const strip = (node) => {
    const c = node.cloneNode(true);
    c.querySelectorAll('[id]').forEach((x) => x.removeAttribute('id'));
    c.querySelectorAll('.desk-props, .props, .flags, .ingredients, .sword-read, .ribbon').forEach((x) => x.remove());
    return c;
  };
  const copy = strip(scene);
  const base = pageLength();
  const el = (cls, css = '') => Object.assign(document.createElement('div'), { className: cls, style: css });
  const r = { left: pr.left, right: pr.right, top: pr.top, width: pr.width };
  const faces = (node, top) => { // front: the page, back: plain paper
    const f = el('face front'), bk = el('face back paper');
    f.innerHTML = bk.innerHTML = '<span class="shade"></span>';
    if (node) { const c = node.cloneNode(true); c.className += ' copy'; c.style.cssText = `position:absolute;margin:0;left:${s.left - r.left}px;top:${s.top - top}px;width:${s.width}px;height:${s.height}px`; f.prepend(c); }
    else f.classList.add('paper');
    return [f, bk];
  };
  // the creases: one page length apart from the top of the page; segment k runs from cut[k] to cut[k + 1]
  const n = page.matches('.rb-page, .book.journal .page') ? Math.max(1, Math.round(pr.height / base)) : 1;
  const cut = [pr.top, ...Array.from({ length: n - 1 }, (_, k) => pr.top + (k + 1) * base), pr.bottom];
  const box = el('turn');
  const leaf = el('leaf', `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${cut[1] - r.top}px;z-index:20`);
  leaf.append(...faces(copy, r.top));
  box.append(leaf);
  let parent = leaf;
  const flaps = cut.slice(1, -1).map((c, k) => { // the folded-out lengths hang from the page, each from the one above
    const f = el('flap', `top:${c - cut[k]}px;height:${cut[k + 2] - c}px`);
    f.append(...faces(copy, c));
    parent.append(f);
    parent = f;
    return { f, c };
  });
  document.body.append(box);
  if (n > 1) page.style.clipPath = `inset(0 0 ${pr.height - base}px 0)`; // the real page below its first length is lifted
  turning = true;
  let t = 0;
  for (const { f, c } of flaps.reverse()) { // fold up from the bottom; lengths below the screen fold out of sight at once
    const seen = c < innerHeight;
    const opts = { duration: seen ? T.fold : 1, delay: t, easing: EASE, fill: 'both' };
    f.animate([{ transform: 'translateZ(1px) rotateX(0deg)' }, { transform: 'translateZ(1px) rotateX(180deg)' }], opts);
    f.firstElementChild.animate([{ opacity: 1 }, { opacity: 1, offset: 0.97 }, { opacity: 0 }], opts);
    if (seen) {
      f.querySelectorAll(':scope > .face > .shade').forEach((sh) => sh.animate([{ opacity: 0 }, { opacity: 1, offset: 0.5 }, { opacity: 0 }], { ...opts, fill: 'none' }));
      setTimeout(sfx.card, t);
      t += T.fold + 80;
    }
  }
  const folded = new Promise((done) => setTimeout(done, t + T.rest));
  let swapBooks = false, backIn = false, notepad = false, old = null;
  const drop = () => { box.remove(); page.style.clipPath = ''; main.style.opacity = ''; turning = false; };

  return {
    folded, drop,
    before(html) {
      const t = document.createElement('template');
      t.innerHTML = html;
      swapBooks = bookOf(t.content) !== oldBook;
      notepad = !swapBooks && oldBook.startsWith('rb:'); // a recipe notepad: its pages flip up over the spiral
      backIn = !swapBooks && !notepad && !forward && oldOne && !!t.content.querySelector('.book.journal') && !wide();
      // the rest of this book (cover, the other page), as it was: it goes away with the page, or stays until the
      // page has turned when the next page has another shape
      const br = bookEl.getBoundingClientRect();
      old = strip(bookEl);
      old.querySelectorAll('.page, .rb-page').forEach((p) => (p.style.clipPath = n > 1 ? `inset(0 0 ${pr.height - base}px 0)` : ''));
      old.style.cssText = `position:fixed;margin:0;left:${br.left}px;top:${br.top}px;width:${br.width}px;height:${br.height}px;z-index:10`;
      if (swapBooks) box.prepend(old);
    },
    after() {
      const np = main.querySelector('.rb-page, .book .page');
      const q = np?.getBoundingClientRect() ?? pr;
      let at = 120; // a breath before the turn starts
      // a page of another shape (the two-page kitchen to the one-page journal): the old book stays as it was, with
      // blank paper under the turning page, and the new page only shows once the turn is over
      const hold = !swapBooks && !backIn && !notepad && (Math.abs(q.left - pr.left) > 8 || Math.abs(q.width - pr.width) > 8);
      if (hold) {
        const sheet = el('paper', `position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${cut[1] - r.top}px;z-index:15;border-radius:3px`);
        if (half) { const mid = (pr.left + pr.right) / 2; sheet.style.left = `${forward ? mid : pr.left}px`; sheet.style.width = `${pr.width / 2}px`; }
        box.prepend(old, sheet);
        main.style.opacity = '0';
      }
      const dy = swapBooks || hold ? 0 : q.top - pr.top;
      if (Math.abs(dy) > 6) { // the folded page settles where the new page lies
        box.animate([{ transform: 'none' }, { transform: `translateY(${dy}px)` }], { duration: T.glide, delay: at, easing: EASE, fill: 'both' });
        at += T.glide;
      }
      let runs, reveal;
      if (swapBooks) { // put this book aside; the other one slides in
        const away = forward ? -1 : 1;
        setTimeout(sfx.card, at);
        runs = [box.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${away * 70}vw, 6vh) rotate(${away * 7}deg)`, opacity: 0 }], { duration: T.out, delay: at, easing: 'cubic-bezier(.5,0,.75,.4)', fill: 'both' }).finished];
        const nb = main.querySelector('.recipe-book, .book');
        play(nb, [{ opacity: 0, transform: `translate(${-away * 60}px, 10px) rotate(${-away * 1.5}deg)` }, { opacity: 1, transform: 'none' }], { duration: T.in, delay: at + T.out * 0.5, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'backwards' });
        reveal = at + T.out * 0.5 + T.in;
      } else if (backIn || (notepad && !forward)) { // the page before comes back over the old one: from the left, or down over a notepad's spiral
        const l = el(`leaf ${notepad ? 'hinge-top' : 'hinge-left'}`, `left:${q.left}px;top:${q.top - dy}px;width:${q.width}px;height:${Math.min(q.height, base)}px;z-index:25;opacity:0`);
        const ns = main.firstElementChild.getBoundingClientRect();
        const f = el('face front'), bk = el('face back paper');
        f.innerHTML = bk.innerHTML = '<span class="shade"></span>';
        const now = strip(main.firstElementChild);
        now.style.cssText = `position:absolute;margin:0;left:${ns.left - q.left}px;top:${ns.top - q.top}px;width:${ns.width}px;height:${ns.height}px`;
        f.prepend(now);
        l.append(f, bk);
        box.append(l);
        setTimeout(() => { l.style.opacity = ''; sfx.page(); }, at); // lying face down out of sight until it turns
        if (notepad) box.style.perspectiveOrigin = `50% ${q.top - dy}px`;
        l.querySelectorAll('.shade').forEach((sh) => sh.animate([{ opacity: 0 }, { opacity: 1, offset: 0.5 }, { opacity: 0 }], { duration: T.turn, delay: at, fill: 'both' }));
        const from = notepad ? 'rotateX(180deg)' : 'rotateY(-180deg)', to = notepad ? 'rotateX(0deg)' : 'rotateY(0deg)';
        runs = [l.animate([{ transform: from }, { transform: to }], { duration: T.turn, delay: at, easing: EASE, fill: 'both' }).finished];
        reveal = at + T.turn;
      } else { // turn the page over; a spread turns only the half by the gutter
        if (half) {
          const mid = (pr.left + pr.right) / 2;
          const nl = forward ? mid : pr.left;
          box.querySelectorAll('.copy').forEach((c) => (c.style.left = `${parseFloat(c.style.left) + r.left - nl}px`));
          leaf.style.left = `${nl}px`;
          leaf.style.width = `${pr.width / 2}px`;
          r.left = nl; r.right = nl + pr.width / 2;
        }
        leaf.classList.add(notepad ? 'hinge-top' : forward ? 'hinge-left' : 'hinge-right');
        box.style.perspectiveOrigin = notepad ? `50% ${r.top}px` : `${forward ? r.left : r.right}px 50%`;
        const riffle = heavy ? [1, 2, 3, 4, 5].map((i) => {
          const l = el(`leaf ${forward ? 'hinge-left' : 'hinge-right'}`, `left:${leaf.style.left};top:${r.top}px;width:${leaf.style.width};height:${cut[1] - r.top}px;z-index:${20 - i}`);
          l.append(...faces(null, r.top));
          box.append(l);
          return l;
        }) : [];
        const end = notepad ? 'rotateX(180deg)' : `rotateY(${forward ? -180 : 180}deg)`;
        setTimeout(heavy ? sfx.riffle : sfx.page, at);
        runs = [leaf, ...riffle].map((l, i) => {
          const duration = heavy ? (i ? T.riffle : T.heavy) : T.turn;
          const delay = at + (i ? 300 + i * 140 : 0);
          l.querySelectorAll(':scope > .face > .shade').forEach((sh) => sh.animate([{ opacity: 0 }, { opacity: 1, offset: 0.5 }, { opacity: 0 }], { duration, delay, fill: 'both' }));
          return l.animate([{ transform: notepad ? 'rotateX(0deg)' : 'rotateY(0deg)' }, { transform: end, opacity: 1, offset: 0.88 }, { transform: end, opacity: 0 }], { duration, delay, easing: EASE, fill: 'both' }).finished;
        });
        reveal = hold ? at + (heavy ? 300 + 5 * 140 + T.riffle : T.turn) : at + T.turn * 0.5;
      }
      if (hold) { // the turn is over: the old book gives way to the new page
        setTimeout(() => {
          main.style.opacity = '';
          play(main, [{ opacity: 0 }, { opacity: 1 }], { duration: 380, easing: 'ease-out' });
          box.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 380, fill: 'forwards' });
        }, reveal);
        reveal += 200;
      }
      Promise.all(runs).catch(() => {}).finally(() => (hold ? setTimeout(drop, 420) : drop()));
      return reveal;
    },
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
    const n = Math.max(1, Math.ceil((need - 2) / base));
    page.style.minHeight = `${n * base}px`;
    page.classList.toggle('folded', n > 1);
  });
}

// Page flags stuck to the book's edge: whatever is attached to the book does something, whatever lies around it is
// decoration. See-through flags go somewhere (back, home, the other section, the other tables); the wooden clips
// further down do something with this page (print, search, the manual), and the red ribbon closes the diary.
// They read across, stuck on the page's edge: the kitchen books' right edge; on the postcards the left edge, as
// the right one belongs to the names (the "Names" note on top, the name tabs below).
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
  if (r.to === 'home') return;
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
    ...(TABLE_NAMES[cat] ? TABLES.filter((k) => k !== cat).map((k) => flag(`#/recipes/${k}`, `table ${k}`, k, `Go to the ${TABLE_NAMES[k]}`)) : []),
  ];
  const clips = r.arg === 'manual' ? [] : [
    r.view === 'recipe' && '<button class="clip print" type="button" aria-label="Print this recipe or save it as a PDF"><span>print</span></button>',
    r.to === 'postcards'
      ? clip('#/postcards/people/find', 'search', 'search', 'Search the people you write to')
      : clip(TABLE_NAMES[cat] ? `#/recipes/${cat}/find` : '#/recipes/all/find', 'search', 'search', TABLE_NAMES[cat] ? `Search the ${TABLE_NAMES[cat]}` : 'Search all recipes'),
    r.to === 'postcards' ? clip('#/postcards/manual', 'manual', 'manual', 'How the postcards work') : clip('#/recipes/manual', 'manual', 'manual', 'How the recipes work'),
  ];
  // on a phone everything goes down one edge (the right), with the postcards' names at the top and bottom of it
  const one = r.to !== 'postcards' || !wide();
  const names = r.to === 'postcards' ? `<a class="names-note" href="#/postcards/people" aria-label="Everyone you write to"${r.arg === 'people' ? ' aria-current="page"' : ''}>Names</a>` : '';
  book.classList.toggle('one-side', one);
  book.insertAdjacentHTML('beforeend', `<nav class="flags ${one ? 'right' : 'left'}" aria-label="Page flags">${one ? names : ''}${flags.filter(Boolean).join('')}${
    clips.length ? `<span class="clips">${clips.filter(Boolean).join('')}</span>` : ''}<button class="flag close" type="button" aria-label="Close the diary">close</button></nav>`);
  if (r.to !== 'postcards') return;
  if (!one) book.insertAdjacentHTML('beforeend', `<nav class="flags right names" aria-label="Names">${names}</nav>`);
  const tabs = book.querySelector('.index-tabs');
  if (tabs) book.querySelector(one ? '.flags' : '.flags.names').append(tabs);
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
    await play(login, [{ opacity: 1 }, { opacity: 0, transform: 'scale(.97)' }], { duration: 300, fill: 'forwards' });
    firstOpen = true;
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

// The closed book lies with its cover over the right page, so it sits half a page to the right. The cover swings open
// and lies down on the left while the book slides to the middle.
async function openCover() {
  const book = $('.book.spread'), left = $('.page.left');
  if (calm.matches || !book) return;
  const cover = document.createElement('div');
  cover.className = 'cover';
  cover.innerHTML = coverArt();
  book.classList.add('shut');
  const opening = turnLeaf($('.page.right'), { from: 0, to: -180, front: cover, back: left, keep: true, duration: 1600 });
  left.style.visibility = 'hidden'; // the cover's inside, until the cover lies down on it
  play(book, [{ transform: 'translateX(25%)' }, { transform: 'translateX(25%)', offset: 0.25 }, { transform: 'none' }], { duration: 1900, easing: 'cubic-bezier(.45,.05,.3,1)' });
  setTimeout(sfx.thud, 1500);
  await opening;
  left.style.visibility = '';
  book.classList.remove('shut');
}

// The red ribbon on any other page: turn back to the first page first, and close it there.
document.addEventListener('click', (e) => {
  if (!e.target.closest('.flag.close')) return;
  closing = true;
  location.hash = '#/';
});

async function closeDiary() {
  closing = false;
  const cover = document.createElement('div');
  cover.className = 'cover';
  cover.innerHTML = coverArt();
  const book = $('.book.spread');
  play(book, [{ transform: 'none' }, { transform: 'none', offset: 0.35 }, { transform: 'translateX(25%)' }], { duration: 1500, easing: 'cubic-bezier(.45,.05,.3,1)', fill: 'forwards' });
  const shutting = turnLeaf($('.page.right'), { from: -180, to: 0, front: cover, back: $('.page.left'), keep: true, duration: 1200 });
  $('.page.left').style.visibility = 'hidden';
  book.classList.add('shut');
  await shutting;
  sfx.thud();
  await wait(300);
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

function mountJournal(from, reveal = 0) {
  mountFind(main);
  main.querySelectorAll('.entry button.open').forEach((b) => (b.onclick = () => openForm(cards.find((c) => c.id === b.dataset.id))));
  // the cards land on their piles one by one, and the tabs slide out from between the pages
  main.querySelectorAll('.pile, .snap-stack').forEach((pl, i) => [...pl.children].forEach((c, k) => play(c, [
    { opacity: 0, transform: 'translate(-26px, -46px) rotate(-18deg) scale(1.08)' }, { opacity: 1, transform: 'none' },
  ], { duration: 420, delay: reveal + 250 + Math.min(i, 8) * 140 + k * 160, fill: 'backwards', easing: 'cubic-bezier(.3,1.3,.5,1)' })));
  // a soft paper drop for the first few piles landing (more would just be noise)
  if (!calm.matches) for (let i = 0; i < Math.min(main.querySelectorAll('.pile, .snap-stack').length, 4); i++) setTimeout(sfx.card, reveal + 500 + i * 140);
  main.querySelectorAll('.itab').forEach((t, i) => play(t, [{ transform: 'translateX(-26px)' }, { transform: 'none' }], { duration: 450, delay: reveal + 200 + i * 70, fill: 'backwards' }));
}

// ---------- the manuals: how to find your way round the diary, the postcards and (in recipes.js) the kitchen ----------

// The first page's manual is engraved on the sword: tap the sword and you lean in to read the blade.
const HOME_MANUAL = [
  ['This diary', 'The left page leads to the recipes, the right page to the postcards. Tap either stamp. The red ribbon at the bottom closes the diary.'],
  ['What you can tap', 'Whatever is stuck to the edge of a page does something. See-through flags take you somewhere: back, home, the other section. Wooden clips under them do something with the page: search, print, or explain it. The red wax seal in the corner writes something new.'],
  ['What lies around', 'Mugs, pencils, spoons and stickers are only for looks. Drag them about and they stay where you leave them.'],
  ['Turning pages', 'Each page turns over to the next. A page folded out longer folds back up first. Between the recipes and the postcards a whole stack of pages flips by, as they sit at opposite ends of the diary. Each kind of dish has a little book of its own, so going to another one puts this book aside.'],
  ['Little extras', 'Tilt your phone and things on the page shift a little. The brass button in the corner turns the sounds on and off. Drag the closed diary to turn it round.'],
];

// The blade up close: its sun, its seven stars and its moon, and the words between them.
function manualScene() {
  const spread = spreadScene();
  return {
    html: `${spread.html}
      <div class="sword-read" role="dialog" aria-modal="true" aria-labelledby="sword-title">
        <a class="sword-back" href="#/">${icon.back}back to the page</a>
        <div class="blade-up">
          <div class="hilt">${art.swordHilt}</div>
          <div class="steel">
            ${art.bladeSun}
            <h1 id="sword-title" class="rune-title">How this diary works</h1>
            ${HOME_MANUAL.map(([h, p]) => `<section class="rune"><h2>${h}</h2><p>${p}</p></section>`).join(art.bladeStar)}
            ${art.bladeMoon}
          </div>
          <div class="tip"></div>
        </div>
      </div>`,
    mount(from) {
      spread.mount();
      leanIn(main.querySelector('.sword-read'), from);
    },
  };
}

// Zoom in on the hanging sword: the book swells behind and the blade grows out of the sword until you can read it.
function leanIn(read, from) {
  const mark = main.querySelector('.sword-mark');
  read.onclick = (e) => { if (e.target === read) location.hash = '#/'; };
  read.onkeydown = (e) => { if (e.key === 'Escape') location.hash = '#/'; };
  read.querySelector('.sword-back').focus({ preventScroll: true });
  if (calm.matches || !mark) return;
  const m = mark.getBoundingClientRect();
  const origin = `${m.left + m.width / 2}px ${m.top + m.height * 0.3}px`;
  const book = main.querySelector('.book.spread');
  book.style.transformOrigin = origin;
  if (from) play(book, [{ transform: 'none', opacity: 1 }, { transform: 'scale(1.35)', opacity: .55 }], { duration: 900, easing: 'cubic-bezier(.5,0,.2,1)', fill: 'forwards' });
  else play(book, [{ transform: 'scale(1.35)', opacity: .55 }], { duration: 1, fill: 'forwards' });
  read.style.transformOrigin = origin;
  sfx.clink(1.6);
  play(read, [{ opacity: 0, transform: 'scale(.18)' }, { opacity: 1, transform: 'none' }], { duration: from ? 900 : 400, easing: 'cubic-bezier(.5,0,.2,1)' });
}

// Looking up again: the blade shrinks back into the sword and the page comes back into focus.
function lookUp(read) {
  const mark = main.querySelector('.sword-mark');
  const book = main.querySelector('.book.spread');
  if (calm.matches || !mark || !book) return read.remove();
  const m = mark.getBoundingClientRect();
  const origin = `${m.left + m.width / 2}px ${m.top + m.height * 0.3}px`;
  read.style.transformOrigin = book.style.transformOrigin = origin;
  play(book, [{ transform: 'scale(1.35)', opacity: .55 }, { transform: 'none', opacity: 1 }], { duration: 850, easing: 'cubic-bezier(.5,0,.2,1)' });
  play(read, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.18)' }], { duration: 750, easing: 'cubic-bezier(.5,0,.2,1)', fill: 'forwards' }).then(() => read.remove());
}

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
