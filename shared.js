// Supabase connection and helpers used by both the postcards (app.js) and recipes (recipes.js) sections.
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';
import { sfx } from './sound.js';

export const configured = SUPABASE_URL.startsWith('https://');
export const db = configured ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;
export const session = { user: null };

export const $ = (s) => document.querySelector(s);
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const fmt = (d) => (d ? new Date(d + 'T00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '');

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

export async function upload(file) {
  const path = `${session.user.id}/${crypto.randomUUID()}.jpg`;
  const { error } = await db.storage.from('photos').upload(path, await compress(file), { contentType: 'image/jpeg' });
  if (error) throw error;
  return path;
}

export const removeFiles = (paths) => paths.length && db.storage.from('photos').remove(paths);

// storage paths -> { path: signed URL } valid for an hour
export async function signedUrls(paths) {
  if (!paths.length) return {};
  const { data, error } = await db.storage.from('photos').createSignedUrls(paths, 3600);
  if (error) throw error;
  return Object.fromEntries(data.filter((x) => x.signedUrl).map((x) => [x.path, x.signedUrl]));
}

// Line icons (24px grid, 1.75 stroke) used instead of emoji so they render the same on every phone.
const svg = (d) => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
export const icon = {
  mail: svg('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 6 8.5 7 8.5-7"/>'),
  plate: svg('<circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="3"/><path d="M2.5 4v16M21.5 4c-1.3.8-1.8 2.6-1.8 4.5s.7 2.2 1.8 2.2V20"/>'),
  close: svg('<path d="M6 6l12 12M18 6 6 18"/>'),
  back: svg('<path d="M15 5l-7 7 7 7"/>'),
  camera: svg('<path d="M4 8h3l1.5-2h7L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>'),
  plus: svg('<path d="M12 5v14M5 12h14"/>'),
};

// ---------- motion ----------
// Phones set to reduce motion get every scene instantly, with nothing moving.
export const calm = matchMedia('(prefers-reduced-motion: reduce)');
export const wait = (ms) => new Promise((r) => setTimeout(r, calm.matches ? 0 : ms));
export function play(el, keyframes, opts = {}) {
  if (calm.matches || !el) return Promise.resolve();
  return el.animate(keyframes, { duration: 600, easing: 'cubic-bezier(.2,.7,.2,1)', ...opts }).finished.catch(() => {});
}

// A page of the book turning over its gutter. A leaf (front and back faces, each a copy of a page or
// blank paper) swings from `from` to `to` degrees, negative = towards the left. The real page hides
// while its copy turns, unless `keep` (the cover opening over a page that stays put).
export async function turnLeaf(page, { from, to, front, back, keep = false, duration = 800 }) {
  if (page) sfx.page();
  if (calm.matches || !page) return;
  const book = page.offsetParent;
  const leaf = document.createElement('div');
  leaf.className = `leaf ${page.classList.contains('left') ? 'hinge-right' : 'hinge-left'}`;
  leaf.style.cssText = `left:${page.offsetLeft}px;top:${page.offsetTop}px;width:${page.offsetWidth}px;height:${page.offsetHeight}px`;
  const face = (el, side) => {
    const f = el ? el.cloneNode(true) : document.createElement('div');
    f.removeAttribute('id');
    f.querySelectorAll('[id]').forEach((x) => x.removeAttribute('id'));
    f.classList.add('face', side);
    if (!el) f.classList.add('paper');
    return f;
  };
  leaf.append(face(front ?? page, 'front'), face(back, 'back'));
  if (!keep) page.style.visibility = 'hidden';
  book.append(leaf);
  await play(leaf, [{ transform: `rotateY(${from}deg)` }, { transform: `rotateY(${to}deg)` }], { duration, easing: 'cubic-bezier(.5,.05,.25,1)', fill: 'forwards' });
  page.style.visibility = '';
  leaf.remove();
}

// ---------- search on a list page ----------
// A search box; rows carry data-find (the words to match) and groups data-group (hidden when nothing in them matches).
export const findBox = (what) => `<label class="find"><span class="find-icon" aria-hidden="true"></span><input type="search" placeholder="search ${what}…" aria-label="Search ${what}" autocomplete="off" enterkeyhint="search"></label>`;
const plain = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export function mountFind(root) {
  const input = root.querySelector('.find input');
  if (!input) return;
  input.oninput = () => {
    const q = plain(input.value.trim());
    root.querySelectorAll('[data-find]').forEach((row) => (row.hidden = !!q && !plain(row.dataset.find).includes(q)));
    root.querySelectorAll('[data-group]').forEach((g) => (g.hidden = !g.querySelector('[data-find]:not([hidden])')));
    const none = root.querySelector('.find-none');
    if (none) none.hidden = !q || !!root.querySelector('[data-find]:not([hidden])');
  };
  // Enter opens the first match
  input.onkeydown = (e) => { if (e.key === 'Enter') root.querySelector('[data-find]:not([hidden]) a')?.click(); };
}
