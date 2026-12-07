// Things you can feel: the page tilts with the phone (or follows the mouse), stickers and desk things can be
// dragged and stay where you leave them, postcard piles can be pushed and spring back, the closed book turns.
// All off under reduced motion.
import { calm } from './shared.js';
import { sfx } from './sound.js';

const main = document.querySelector('#main');
const clamp = (v, m = 1) => Math.max(-m, Math.min(m, v));

// ---------- tilt parallax: --tx/--ty (-1..1) on #main, CSS moves each layer by its own depth ----------
let tx = 0, ty = 0, gx = 0, gy = 0, base = null, ticking = false;
const LAYERS = '.sticker, .desk-props > *, .bookmark, .burner .ware, .station .item'; // the parallax layers in style.css
function aim(x, y) {
  const nx = Math.round(clamp(x) * 25) / 25, ny = Math.round(clamp(y) * 25) / 25; // ignore hand tremble: steps of .04
  if (nx === gx && ny === gy) return;
  gx = nx; gy = ny;
  if (!ticking && !calm.matches) { ticking = true; requestAnimationFrame(step); }
}
function step() {
  tx += (gx - tx) * 0.12; ty += (gy - ty) * 0.12;
  if (document.querySelector('.turn')) return (ticking = false); // hold still while a page turns
  // set on the moving things themselves, not on #main: then only they get restyled, not the whole page
  for (const el of main.querySelectorAll(LAYERS)) { el.style.setProperty('--tx', tx.toFixed(2)); el.style.setProperty('--ty', ty.toFixed(2)); }
  ticking = Math.abs(gx - tx) + Math.abs(gy - ty) > 0.01;
  if (ticking) requestAnimationFrame(step);
}
addEventListener('deviceorientation', (e) => {
  if (e.gamma == null) return;
  base = base == null ? e.beta : base + (e.beta - base) * 0.02; // the "level" slowly follows how you hold the phone
  aim(-e.gamma / 22, -(e.beta - base) / 22);
});
addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') aim(-(e.clientX / innerWidth * 2 - 1), -(e.clientY / innerHeight * 2 - 1)); });
// iPhones only share the tilt after asking, and only from a tap
addEventListener('pointerdown', () => window.DeviceOrientationEvent?.requestPermission?.().catch(() => {}), { once: true });

// ---------- draggable stickers and desk things, remembered on this device ----------
const DRAG = '.sticker, .desk-props:not(.over) > *';
const KEY = 'diary-places';
const places = JSON.parse(localStorage.getItem(KEY) || '{}');
const keyOf = (el) => el.className.replace(/\s*held\b/, '');

// put every draggable thing in this scene where it was left
export function place(root) {
  root.querySelectorAll(DRAG).forEach((el) => {
    const p = places[keyOf(el)];
    if (p) { el.style.setProperty('--dx', `${p[0]}px`); el.style.setProperty('--dy', `${p[1]}px`); }
  });
}

document.addEventListener('pointerdown', (e) => {
  const el = e.target.closest(DRAG);
  if (!el || e.button > 0) return;
  e.preventDefault();
  el.setPointerCapture(e.pointerId);
  const k = keyOf(el);
  const [dx, dy] = places[k] || [0, 0];
  const sx = e.clientX, sy = e.clientY;
  el.classList.add('held');
  const move = (m) => {
    places[k] = [Math.round(dx + m.clientX - sx), Math.round(dy + m.clientY - sy)];
    el.style.setProperty('--dx', `${places[k][0]}px`);
    el.style.setProperty('--dy', `${places[k][1]}px`);
  };
  const drop = () => {
    el.classList.remove('held');
    el.removeEventListener('pointermove', move);
    localStorage.setItem(KEY, JSON.stringify(places));
    sfx.card();
  };
  el.addEventListener('pointermove', move);
  el.addEventListener('pointerup', drop, { once: true });
  el.addEventListener('pointercancel', drop, { once: true });
});

// ---------- postcard piles: push the top card and it springs back onto the pile ----------
document.addEventListener('pointerdown', (e) => {
  const open = e.target.closest('.pile-entry .open');
  if (!open || e.button > 0 || calm.matches) return;
  const card = open.parentElement.querySelector('.snap');
  const sx = e.clientX, sy = e.clientY;
  let px = 0, py = 0, vx = 0, vy = 0, dragging = false, lx = sx, ly = sy;
  if (e.pointerType === 'mouse') e.preventDefault(); // no native link dragging
  const draw = () => { card.style.transform = `translate(${px}px, ${py}px) rotate(${clamp(px * 0.08 + vx * 0.5, 25)}deg)`; };
  const move = (m) => {
    if (!dragging && Math.hypot(m.clientX - sx, m.clientY - sy) < 8) return;
    if (!dragging) { dragging = true; open.setPointerCapture(m.pointerId); card.classList.add('held'); }
    vx = clamp(m.clientX - lx, 20); vy = clamp(m.clientY - ly, 20); lx = m.clientX; ly = m.clientY;
    px = m.clientX - sx; py = m.clientY - sy;
    draw();
  };
  const spring = () => { // a damped spring pulls the card home; it overshoots and wobbles a little
    vx = (vx - px * 0.07) * 0.84; vy = (vy - py * 0.07) * 0.84;
    px += vx; py += vy;
    draw();
    if (Math.abs(px) + Math.abs(py) + Math.abs(vx) + Math.abs(vy) > 0.4) requestAnimationFrame(spring);
    else { card.style.transform = ''; card.classList.remove('held'); }
  };
  const up = () => {
    open.removeEventListener('pointermove', move);
    if (!dragging) return;
    // the drag was a push, not a tap: don't follow the link
    const block = (c) => c.preventDefault();
    open.addEventListener('click', block, { capture: true });
    setTimeout(() => open.removeEventListener('click', block, { capture: true }), 0); // the click comes right after the release, or not at all
    sfx.card();
    requestAnimationFrame(spring);
  };
  open.addEventListener('pointermove', move);
  open.addEventListener('pointerup', up, { once: true });
  open.addEventListener('pointercancel', up, { once: true });
});

// ---------- the closed book: drag it to turn it round in 3D; let go and it turns back ----------
export function turnable(book) {
  if (calm.matches) return;
  let rx = 0, ry = 0;
  const set = () => { book.style.setProperty('--rx', `${rx}deg`); book.style.setProperty('--ry', `${ry}deg`); };
  book.addEventListener('pointerdown', (e) => {
    if (e.target.closest('input, button, label') || e.button > 0) return;
    e.preventDefault();
    book.setPointerCapture(e.pointerId);
    const sx = e.clientX, sy = e.clientY, r0 = ry, x0 = rx;
    book.classList.add('turning');
    const move = (m) => { ry = r0 + (m.clientX - sx) * 0.6; rx = clamp(x0 - (m.clientY - sy) * 0.3, 35); set(); };
    const back = () => { // ease home along the shortest way round
      ry = ((ry % 360) + 540) % 360 - 180;
      book.removeEventListener('pointermove', move);
      const ease = () => {
        ry *= 0.88; rx *= 0.88; set();
        if (Math.abs(ry) + Math.abs(rx) > 0.2) requestAnimationFrame(ease);
        else { rx = ry = 0; set(); book.classList.remove('turning'); }
      };
      requestAnimationFrame(ease);
    };
    book.addEventListener('pointermove', move);
    book.addEventListener('pointerup', back, { once: true });
    book.addEventListener('pointercancel', back, { once: true });
  });
}
