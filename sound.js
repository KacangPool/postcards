// Sound effects, synthesized with the Web Audio API so no audio files ship: paper, ink, metal and kitchen noises.
// Off when the user mutes them (remembered on this device). Browsers only allow audio after a first tap.

const KEY = 'diary-sound';
let ctx = null;
let out = null;
let last = 0; // when the last sound started, so a generic tap doesn't double up on a specific one
let noiseBuf = null;

export const sound = {
  get on() { return localStorage.getItem(KEY) !== 'off'; },
  set on(v) { localStorage.setItem(KEY, v ? 'on' : 'off'); },
};

function ac() {
  if (!sound.on) return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    out = ctx.createGain();
    out.gain.value = 0.55;
    out.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended') ctx.resume();
  last = performance.now();
  return ctx;
}
// the first tap anywhere wakes the audio engine (needed on phones)
addEventListener('pointerdown', () => { if (sound.on && !ctx) ac(); }, { once: true, capture: true });

// ---------- building blocks ----------
function gainEnv(c, t, attack, peak, decay) {
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  return g;
}
function noise(c, t, dur, filters, env) {
  const src = c.createBufferSource();
  src.buffer = noiseBuf;
  src.loop = true;
  let node = src;
  for (const f of filters) { node.connect(f); node = f; }
  node.connect(env).connect(out);
  src.start(t, Math.random());
  src.stop(t + dur + 0.05);
}
function filter(c, type, freq, q = 1) {
  const f = c.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  return f;
}
function tone(c, t, freq, dur, peak, type = 'sine', to = null) {
  const o = c.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  o.connect(gainEnv(c, t, 0.005, peak, dur)).connect(out);
  o.start(t);
  o.stop(t + dur + 0.05);
}
const rnd = (a, b) => a + Math.random() * (b - a);

// ---------- the sounds ----------
export const sfx = {
  // a soft tap of a finger on paper: any button or link
  tap() {
    const c = ac(); if (!c) return;
    noise(c, c.currentTime, 0.06, [filter(c, 'lowpass', 1600)], gainEnv(c, c.currentTime, 0.003, 0.35, 0.05));
  },
  // a page turning: a swoosh of paper that rises and settles
  page() {
    const c = ac(); if (!c) return;
    const t = c.currentTime;
    const bp = filter(c, 'bandpass', 700, 0.7);
    bp.frequency.setValueAtTime(700, t);
    bp.frequency.exponentialRampToValueAtTime(3200, t + 0.25);
    bp.frequency.exponentialRampToValueAtTime(1100, t + 0.55);
    noise(c, t, 0.6, [bp], gainEnv(c, t, 0.12, 0.6, 0.45));
    noise(c, t + 0.5, 0.12, [filter(c, 'lowpass', 500)], gainEnv(c, t + 0.5, 0.005, 0.4, 0.1));
  },
  // the brass lock: two small metal clicks
  unlock() {
    const c = ac(); if (!c) return;
    const t = c.currentTime;
    [0, 0.09].forEach((d, i) => {
      noise(c, t + d, 0.03, [filter(c, 'highpass', 2500), filter(c, 'peaking', 4200, 4)], gainEnv(c, t + d, 0.001, 0.7, 0.03));
      tone(c, t + d, i ? 2600 : 1900, 0.06, 0.12, 'triangle');
    });
  },
  // a wrong code: the lock rattles but holds
  locked() {
    const c = ac(); if (!c) return;
    const t = c.currentTime;
    [0, 0.07, 0.14].forEach((d) => noise(c, t + d, 0.03, [filter(c, 'bandpass', 1400, 3)], gainEnv(c, t + d, 0.001, 0.5, 0.03)));
  },
  // the heavy cover landing on the desk
  thud() {
    const c = ac(); if (!c) return;
    const t = c.currentTime;
    tone(c, t, 110, 0.3, 0.6, 'sine', 45);
    noise(c, t, 0.15, [filter(c, 'lowpass', 380)], gainEnv(c, t, 0.004, 0.5, 0.14));
  },
  // the wax seal pressed down
  stamp() {
    const c = ac(); if (!c) return;
    const t = c.currentTime;
    tone(c, t, 160, 0.16, 0.45, 'sine', 70);
    noise(c, t, 0.05, [filter(c, 'lowpass', 900)], gainEnv(c, t, 0.002, 0.5, 0.05));
  },
  // a pot or cup set down on the stove or table: a dull knock and a ring of metal
  clink(pitch = 1) {
    const c = ac(); if (!c) return;
    const t = c.currentTime;
    noise(c, t, 0.05, [filter(c, 'lowpass', 700)], gainEnv(c, t, 0.002, 0.35, 0.05));
    [1150, 2730, 4050].forEach((f, i) => tone(c, t, f * pitch, 0.4 - i * 0.1, 0.07 / (i + 1)));
  },
  // a postcard dropping onto a pile
  card() {
    const c = ac(); if (!c) return;
    noise(c, c.currentTime, 0.08, [filter(c, 'bandpass', 1200, 0.8)], gainEnv(c, c.currentTime, 0.004, 0.18, 0.07));
  },
  // Main dishes: the big pot bubbling away
  boil(dur = 1.6) {
    const c = ac(); if (!c) return;
    const t = c.currentTime;
    noise(c, t, dur, [filter(c, 'lowpass', 260)], gainEnv(c, t, 0.2, 0.25, dur - 0.2));
    for (let i = 0; i < dur * 14; i++) {
      const at = t + rnd(0, dur - 0.1);
      const f = rnd(180, 420);
      tone(c, at, f, rnd(0.05, 0.1), rnd(0.08, 0.2), 'sine', f * rnd(1.6, 2.4));
    }
  },
  // Appetizers: oil sizzling in the pan
  sizzle(dur = 1.5) {
    const c = ac(); if (!c) return;
    const t = c.currentTime;
    noise(c, t, dur, [filter(c, 'highpass', 3500), filter(c, 'lowpass', 9000)], gainEnv(c, t, 0.05, 0.22, dur - 0.05));
    for (let i = 0; i < dur * 40; i++) {
      const at = t + rnd(0, dur - 0.05);
      noise(c, at, 0.012, [filter(c, 'bandpass', rnd(3000, 7000), 2)], gainEnv(c, at, 0.001, rnd(0.15, 0.45), 0.012));
    }
  },
  // Desserts: a whisk beating batter against the bowl
  whisk() {
    const c = ac(); if (!c) return;
    const t = c.currentTime;
    for (let i = 0; i < 6; i++) {
      const at = t + i * 0.15;
      const bp = filter(c, 'bandpass', 1800, 1.5);
      bp.frequency.setValueAtTime(1400, at);
      bp.frequency.linearRampToValueAtTime(3000, at + 0.1);
      noise(c, at, 0.12, [bp], gainEnv(c, at, 0.02, 0.35, 0.1));
      if (i % 2) tone(c, at + 0.09, 3100, 0.08, 0.03);
    }
  },
  // Drinks: pouring over ice, a few clinks and bubbles
  pour() {
    const c = ac(); if (!c) return;
    const t = c.currentTime;
    noise(c, t, 1, [filter(c, 'bandpass', 950, 1.2)], gainEnv(c, t, 0.08, 0.3, 0.9));
    for (let i = 0; i < 10; i++) {
      const at = t + rnd(0.1, 1);
      const f = rnd(500, 1100);
      tone(c, at, f, 0.05, 0.08, 'sine', f * 1.8);
    }
    [0.25, 0.6].forEach((d) => [2400, 3650].forEach((f) => tone(c, t + d, f, 0.25, 0.06)));
  },
  // a far jump: a thumb riffling through a stack of pages, then the book settles
  riffle() {
    const c = ac(); if (!c) return;
    const t = c.currentTime;
    for (let i = 0; i < 9; i++) {
      const at = t + i * 0.07 + rnd(0, 0.02);
      noise(c, at, 0.08, [filter(c, 'bandpass', rnd(1800, 3200), 1.2)], gainEnv(c, at, 0.005, 0.32, 0.07));
    }
    noise(c, t + 0.75, 0.12, [filter(c, 'lowpass', 450)], gainEnv(c, t + 0.75, 0.005, 0.45, 0.11));
  },
  // an ingredient picked up
  pop() {
    const c = ac(); if (!c) return;
    tone(c, c.currentTime, 520, 0.09, 0.2, 'sine', 900);
  },
  // the pen writing: saving a postcard or recipe
  scribble() {
    const c = ac(); if (!c) return;
    const t = c.currentTime;
    for (let i = 0; i < 7; i++) {
      const at = t + i * 0.08 + rnd(0, 0.03);
      noise(c, at, 0.07, [filter(c, 'bandpass', rnd(2500, 4200), 3)], gainEnv(c, at, 0.01, 0.3, 0.06));
    }
  },
  // a page torn out: deleting
  tear() {
    const c = ac(); if (!c) return;
    const t = c.currentTime;
    const bp = filter(c, 'bandpass', 1500, 1);
    bp.frequency.setValueAtTime(1500, t);
    bp.frequency.exponentialRampToValueAtTime(4500, t + 0.45);
    noise(c, t, 0.5, [bp], gainEnv(c, t, 0.03, 0.5, 0.45));
    for (let i = 0; i < 18; i++) {
      const at = t + rnd(0, 0.45);
      noise(c, at, 0.01, [filter(c, 'highpass', 2000)], gainEnv(c, at, 0.001, 0.4, 0.01));
    }
  },
};

// Any button or link tap that didn't make its own sound gets the paper tap.
document.addEventListener('click', (e) => {
  if (!e.target.closest('a, button, select, summary')) return;
  setTimeout(() => { if (performance.now() - last > 60) sfx.tap(); }, 0);
});
