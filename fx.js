// Particles on one canvas over the page: steam from the pot, the pan and the mug, oil spitting in the pan,
// and puffs of flour. Nothing runs when no steaming thing is on screen, or under reduced motion.
import { calm } from './shared.js';

const SOURCES = [ // what steams, how much (puffs a second) and whether it spits oil
  ['.burner.main .ware', 9, false],
  ['.burner.appetizer .ware', 5, true],
  ['.desk-props .mug', 3, false],
];
const cv = document.createElement('canvas');
cv.className = 'fx';
cv.setAttribute('aria-hidden', 'true');
document.body.append(cv);
const ctx = cv.getContext('2d');
let emitters = [];
let parts = [];
let running = false;
let last = 0;

// one soft white blob, drawn once and stamped for every puff of steam
const blob = document.createElement('canvas');
blob.width = blob.height = 64;
{
  const b = blob.getContext('2d');
  const g = b.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, '#fffdf8cc');
  g.addColorStop(1, '#fffdf800');
  b.fillStyle = g;
  b.fillRect(0, 0, 64, 64);
}

function size() {
  const d = 1; // steam is soft anyway: a full-resolution canvas only costs
  cv.width = innerWidth * d;
  cv.height = innerHeight * d;
  ctx.setTransform(d, 0, 0, d, 0, 0);
}
addEventListener('resize', size);
size();

// look for steaming things on the page that just opened
export function scan() {
  emitters = calm.matches ? [] : SOURCES.flatMap(([sel, rate, oil]) => [...document.querySelectorAll(sel)].map((el) => ({ el, rate, oil, due: 0 })));
  go();
}

// a puff of flour dust from an element, e.g. when the kitchen opens
export function puff(el, n = 40) {
  if (calm.matches || !el?.offsetParent) return;
  const r = el.getBoundingClientRect();
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = 0.4 + Math.random() * 1.6;
    parts.push({ k: 'flour', x: r.left + r.width / 2 + Math.cos(a) * r.width * 0.2, y: r.top + r.height / 2 + Math.sin(a) * r.height * 0.2,
      vx: Math.cos(a) * s, vy: Math.sin(a) * s - 0.6, r: 1 + Math.random() * 2.2, life: 0, max: 60 + Math.random() * 60 });
  }
  go();
}

function go() {
  if (running || (!emitters.length && !parts.length)) return;
  running = true;
  last = performance.now();
  requestAnimationFrame(frame);
}

function frame(now) {
  if (now - last < 30) return requestAnimationFrame(frame); // about 30 frames a second is plenty for steam
  const dt = Math.min(50, now - last) / 16.7; // in 60fps frames, so a slow phone doesn't jump
  last = now;
  emitters = emitters.filter((m) => m.el.isConnected);
  const busy = document.querySelector('dialog[open], .turn');
  for (const m of emitters) {
    if (busy) break; // no new steam under a dialog or while a page turns
    const r = m.el.getBoundingClientRect();
    if (!m.el.offsetParent || r.bottom < 0 || r.top > innerHeight) continue;
    m.due += (m.rate * dt) / 60;
    for (; m.due >= 1; m.due--) {
      const cx = r.left + r.width / 2 + (Math.random() - 0.5) * r.width * 0.45;
      const cy = r.top + r.height * (0.35 + Math.random() * 0.25);
      parts.push({ k: 'steam', x: cx, y: cy, vx: (Math.random() - 0.5) * 0.3, vy: -0.5 - Math.random() * 0.5, r: r.width * 0.08, life: 0, max: 90 + Math.random() * 60, seed: Math.random() * 6 });
      if (m.oil && Math.random() < 0.6) {
        parts.push({ k: 'oil', x: cx, y: cy, vx: (Math.random() - 0.5) * 3, vy: -1.5 - Math.random() * 2, r: 1 + Math.random(), life: 0, max: 26 });
      }
    }
  }
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  parts = parts.filter((p) => (p.life += dt) < p.max);
  for (const p of parts) {
    const t = p.life / p.max;
    if (p.k === 'steam') {
      p.x += (p.vx + Math.sin(p.life / 18 + p.seed) * 0.35) * dt;
      p.y += p.vy * dt;
      const s = p.r * (1 + t * 2.4);
      ctx.globalAlpha = Math.sin(Math.PI * t) * 0.5;
      ctx.drawImage(blob, p.x - s, p.y - s, s * 2, s * 2);
    } else if (p.k === 'oil') {
      p.vy += 0.18 * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      ctx.globalAlpha = 1 - t;
      ctx.fillStyle = '#ffe9a6';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
    } else { // flour drifts out, slows down and settles
      p.vx *= 0.96; p.vy = p.vy * 0.96 + 0.02;
      p.x += p.vx * dt; p.y += p.vy * dt;
      ctx.globalAlpha = (1 - t) * 0.85;
      ctx.fillStyle = '#fbf7ef';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  if (emitters.length || parts.length) requestAnimationFrame(frame);
  else running = false;
}
