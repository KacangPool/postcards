// Hand-drawn illustrations as inline SVG. Every drawing is a watercolour wash layer (.w) under an
// ink layer (.k); the #wash and #ink filters in index.html give both their hand-made edges.
const svg = (vb, body, cls = '') => `<svg class="art ${cls}" viewBox="${vb}" aria-hidden="true" focusable="false">${body}</svg>`;
const w = (body) => `<g class="w">${body}</g>`;
const k = (body) => `<g class="k">${body}</g>`;

// ---------- colours (watercolour pans) ----------
const C = {
  peach: '#f2a582', apricot: '#f5c38c', rose: '#e78f8f', red: '#d34c3f', sage: '#a3c492', leaf: '#5f9a5a',
  sky: '#9fcbe3', butter: '#f4d77b', brown: '#a8714a', cocoa: '#5e3b29', cream: '#fbf4e4', steel: '#c4cdd2',
  iron: '#56595d', copper: '#c8834e', white: '#fffdf7',
};

// ---------- stamps for the opening spread ----------
export const potStamp = svg('0 0 120 140', `
  ${w(`<rect x="0" y="0" width="120" height="140" fill="#f8ead6"/>
    <ellipse cx="60" cy="112" rx="44" ry="9" fill="${C.sage}" opacity=".5"/>
    <path d="M22 64h76v30c0 12-10 20-22 20H44c-12 0-22-8-22-20z" fill="${C.red}"/>
    <path d="M22 64h76v8H22z" fill="#b13a30"/>
    <ellipse cx="60" cy="62" rx="40" ry="7" fill="${C.iron}"/>
    <path d="M44 54c0-6 7-9 16-9s16 3 16 9" fill="${C.iron}"/>
    <circle cx="60" cy="44" r="4" fill="${C.copper}"/>
    <path d="M14 70h8v8h-8zM98 70h8v8h-8z" fill="${C.iron}"/>`)}
  ${k(`<path d="M22 64h76v30c0 12-10 20-22 20H44c-12 0-22-8-22-20z"/>
    <ellipse cx="60" cy="62" rx="40" ry="7"/><path d="M44 55c0-6 7-9 16-9s16 3 16 9"/><circle cx="60" cy="43" r="4"/>
    <path d="M22 70h-8v8h8M98 70h8v8h-8"/><path d="M34 84c6 3 12 3 18 0M64 92c6 3 12 3 18 0" opacity=".6"/>`)}
  <g class="steam">${k(`<path d="M44 36c-6-6 6-10 0-18s4-12 0-16"/><path d="M60 32c-6-6 6-10 0-18"/><path d="M76 36c-6-6 6-10 0-18s4-12 0-16"/>`)}</g>`, 'pot-stamp');

export const postStamp = svg('0 0 120 140', `
  ${w(`<rect x="0" y="0" width="120" height="140" fill="#eaf3f7"/>
    <path d="M60 72 92 30" stroke="${C.leaf}" stroke-width="3" fill="none"/>
    <path d="M84 36c8-8 16-4 14 2-8 4-12 2-14-2z" fill="${C.leaf}"/>
    ${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="60" cy="52" rx="14" ry="20" fill="#e8665a" transform="rotate(${a} 60 72)"/>`).join('')}
    <circle cx="60" cy="72" r="9" fill="#a9302a"/>`)}
  ${k(`${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="60" cy="52" rx="14" ry="20" transform="rotate(${a} 60 72)"/><path d="M60 64v-18" opacity=".45" transform="rotate(${a} 60 72)"/>`).join('')}
    <path d="M60 72 92 30M84 36c8-8 16-4 14 2-8 4-12 2-14-2z"/><path d="M60 72c6-10 10-18 10-26"/>`)}
  ${w(`<circle cx="70" cy="45" r="2.5" fill="${C.butter}"/><circle cx="66" cy="44" r="2" fill="${C.butter}"/><circle cx="71" cy="49" r="2" fill="${C.butter}"/>`)}
  <text x="60" y="124" text-anchor="middle" class="stamp-text">AIR MAIL · DE → MY</text>
  <text x="12" y="20" class="stamp-text big">2026</text>`, 'post-stamp');

// round postmark that overlaps the postcard stamp
export const postmark = (line1, line2) => svg('0 0 120 120', `
  ${k(`<circle cx="60" cy="60" r="44"/><circle cx="60" cy="60" r="34"/>
    <path d="M0 52c10-6 20 6 30 0M0 64c10-6 20 6 30 0M0 76c10-6 20 6 30 0" transform="translate(-2 0)"/>`)}
  <text x="60" y="56" text-anchor="middle" class="stamp-text ink">${line1}</text>
  <text x="60" y="72" text-anchor="middle" class="stamp-text ink">${line2}</text>`, 'postmark');

// hand-drawn arrows from the user's sketch: out of the stamp, a step, then off the page edge
export const arrowLeft = svg('0 0 200 200', `${k(`<path class="draw" pathLength="1" d="M152 20c-28 3-56-1-82 2-3 40 3 86-2 128-20 3-40-1-58 2"/><path class="draw" pathLength="1" d="M26 136 10 152l16 15"/>`)}`, 'arrow');
export const arrowRight = svg('0 0 200 200', `${k(`<path class="draw" pathLength="1" d="M48 180c28-3 56 1 82-2 3-40-3-86 2-128 20-3 40 1 58-2"/><path class="draw" pathLength="1" d="M174 64l16-16-16-15"/>`)}`, 'arrow');

// ---------- collage bits ----------
export const clip = svg('0 0 24 60', k(`<path d="M8 50V12a4 4 0 0 1 8 0v34a7 7 0 0 1-14 0V8a6 6 0 0 1 12 0"/>`), 'clip');

export const sprig = svg('0 0 160 40', `
  ${w(`<ellipse cx="34" cy="16" rx="10" ry="5" fill="${C.sage}" transform="rotate(-25 34 16)"/>
    <ellipse cx="62" cy="26" rx="10" ry="5" fill="${C.sage}" transform="rotate(25 62 26)"/>
    <ellipse cx="98" cy="14" rx="10" ry="5" fill="${C.sage}" transform="rotate(-20 98 14)"/>
    <circle cx="80" cy="22" r="9" fill="${C.apricot}"/><circle cx="122" cy="24" r="10" fill="${C.peach}"/><circle cx="16" cy="24" r="8" fill="${C.apricot}"/>`)}
  ${k(`<path d="M2 26c40-10 90-12 156-4"/><ellipse cx="34" cy="16" rx="10" ry="5" transform="rotate(-25 34 16)"/>
    <ellipse cx="62" cy="26" rx="10" ry="5" transform="rotate(25 62 26)"/><ellipse cx="98" cy="14" rx="10" ry="5" transform="rotate(-20 98 14)"/>
    <circle cx="80" cy="22" r="9"/><circle cx="122" cy="24" r="10"/><circle cx="16" cy="24" r="8"/>`)}`, 'sprig');

const doodles = {
  plane: svg('0 0 80 50', `${w(`<path d="M10 30l52-20-18 30-8-10z" fill="${C.sky}"/>`)}${k(`<path d="M10 30l52-20-18 30-8-10zM36 30l26-20"/><path d="M8 40c-6 2-10 6-6 8" stroke-dasharray="3 4"/>`)}`, 'doodle'),
  flower: svg('0 0 50 50', `${w(`<circle cx="25" cy="16" r="8" fill="${C.rose}"/><circle cx="34" cy="25" r="8" fill="${C.rose}"/><circle cx="25" cy="34" r="8" fill="${C.rose}"/><circle cx="16" cy="25" r="8" fill="${C.rose}"/><circle cx="25" cy="25" r="5" fill="${C.butter}"/>`)}${k(`<circle cx="25" cy="16" r="8"/><circle cx="34" cy="25" r="8"/><circle cx="25" cy="34" r="8"/><circle cx="16" cy="25" r="8"/><circle cx="25" cy="25" r="4"/>`)}`, 'doodle'),
  lemon: svg('0 0 70 50', `${w(`<ellipse cx="34" cy="28" rx="20" ry="14" fill="${C.butter}"/><path d="M40 12c8-8 18-6 22-2-8 6-16 6-22 2z" fill="${C.sage}"/>`)}${k(`<path d="M14 28c0-10 10-16 20-16s22 6 22 16-10 14-22 14-20-4-20-14z"/><path d="M12 28h-4M56 28h4M40 12c8-8 18-6 22-2-8 6-16 6-22 2z"/>`)}`, 'doodle'),
  heart: svg('0 0 40 36', `${w(`<path d="M20 32C6 22 2 14 6 8s12-4 14 2c2-6 10-8 14-2s0 14-14 24z" fill="${C.peach}"/>`)}${k(`<path d="M20 32C6 22 2 14 6 8s12-4 14 2c2-6 10-8 14-2s0 14-14 24z"/>`)}`, 'doodle'),
  stars: svg('0 0 60 40', k(`<path d="M14 8v12M8 14h12M44 18v10M39 23h10M30 30v6M27 33h6"/>`), 'doodle'),
  leaf: svg('0 0 60 40', `${w(`<path d="M6 34C10 12 34 4 54 6 50 26 30 38 6 34z" fill="${C.sage}"/>`)}${k(`<path d="M6 34C10 12 34 4 54 6 50 26 30 38 6 34zM6 34 46 12"/>`)}`, 'doodle'),
};
export const doodle = (n) => Object.values(doodles)[n % Object.keys(doodles).length];
export const plane = doodles.plane;

// ---------- pencil sketches for the journal margins (ink only, drawn in pencil grey) ----------
const P = (vb, body) => svg(vb, k(body), 'sketch');
export const sketches = [
  // a little house with smoke
  P('0 0 80 70', `<path d="M10 34L40 10l30 24M16 30v34h48V30"/><path d="M34 64V46h12v18M22 40h8v8h-8zM52 18v-8h8v14"/><path d="M58 8c-4-4 4-6 0-10" opacity=".6"/>`),
  // an envelope with a heart
  P('0 0 80 56', `<rect x="6" y="8" width="68" height="42" rx="3"/><path d="M6 10l34 24 34-24"/><path d="M40 30c-6-5-9-9-6-12s6-1 6 2c0-3 3-5 6-2s0 7-6 12z"/>`),
  // a cup of tea, steaming
  P('0 0 70 70', `<path d="M14 30h36v16c0 10-8 16-18 16s-18-6-18-16z"/><path d="M50 36c10 0 10 12 0 12"/><path d="M8 64h50"/><path d="M24 22c-4-4 4-6 0-12M34 22c-4-4 4-6 0-12" opacity=".6"/>`),
  // a plane with a looping dotted trail
  P('0 0 120 60', `<path d="M4 48c20-2 30-30 50-22s4 26-8 16 20-28 44-26" stroke-dasharray="3 5"/><path d="M92 16l22-8-8 20-4-8z"/>`),
  // a mailbox
  P('0 0 60 80', `<path d="M10 30c0-12 8-20 20-20s20 8 20 20v16H10z"/><path d="M30 46v30M22 76h16M44 20v-12h10v6h-10"/>`),
  // a sun and a palm tree, for home
  P('0 0 90 70', `<circle cx="70" cy="18" r="9"/><path d="M70 2v4M70 30v4M54 18h4M82 18h4M59 7l3 3M78 26l3 3"/><path d="M30 66c2-16 4-28 2-40"/><path d="M32 26c-8-8-18-8-24-2M32 26c4-10 14-14 22-10M32 26c-2-10-10-16-18-14M32 26c10-4 18 0 20 8"/><path d="M8 66h60" opacity=".6"/>`),
  // a heart with a little arrow
  P('0 0 70 50', `<path d="M30 44C12 32 6 22 10 14s14-6 20 2c6-8 16-10 20-2s-2 18-20 30z"/><path d="M48 6l18-2-2 18M66 4L44 26" opacity=".7"/>`),
  // a stamp outline
  P('0 0 60 70', `<path d="M8 8h44v54H8z" stroke-dasharray="4 3"/><path d="M14 14h32v42H14z"/><path d="M18 46l8-10 6 6 8-12 6 16" opacity=".7"/>`),
];

// ---------- things lying around the diary (desktop backgrounds) ----------
export const quill = svg('0 0 80 300', `
  ${w(`<path d="M44 6c22 30 30 90 16 160-6 30-12 50-18 66-10-40-20-90-16-150C30 50 34 20 44 6z" fill="#f4efe6"/><path d="M42 232l-4 50 4 10 4-10z" fill="#3a2e28"/>`)}
  ${k(`<path d="M44 6c22 30 30 90 16 160-6 30-12 50-18 66-10-40-20-90-16-150C30 50 34 20 44 6z"/><path d="M44 14c0 70-2 150-2 218"/>
    ${[40, 60, 80, 100, 120, 140, 160, 180].map((y, i) => `<path d="M44 ${y}l${i % 2 ? 14 : -12} ${-10}"/>`).join('')}<path d="M42 232l-4 50 4 10 4-10z"/>`)}`, 'prop');
export const inkBottle = svg('0 0 110 130', `
  ${w(`<path d="M18 52c0-10 8-16 18-16h38c10 0 18 6 18 16v58c0 8-6 14-14 14H32c-8 0-14-6-14-14z" fill="#2c3548"/><rect x="36" y="12" width="38" height="26" rx="5" fill="#1b2130"/><rect x="28" y="66" width="54" height="34" rx="3" fill="#f4ecd8"/>`)}
  ${k(`<path d="M18 52c0-10 8-16 18-16h38c10 0 18 6 18 16v58c0 8-6 14-14 14H32c-8 0-14-6-14-14z"/><rect x="36" y="12" width="38" height="26" rx="5"/><rect x="28" y="66" width="54" height="34" rx="3"/><path d="M26 50c2-4 6-6 10-6" opacity=".5"/>`)}
  <text x="55" y="89" text-anchor="middle" font-family="Special Elite, monospace" font-size="15" fill="#3a2e28">INK</text>`, 'prop');
export const inkSpill = svg('0 0 200 140', w(`
  <path d="M20 60c10-20 40-26 56-12 14 12 34 4 44 16s-6 30-26 30c-20 0-24 14-44 10S10 80 20 60z" fill="#1d2536" opacity=".85"/>
  <path d="M110 76c20 4 40 14 52 30 4 6 0 10-4 6-14-14-30-22-48-26z" fill="#1d2536" opacity=".8"/>
  ${[[166, 112, 6], [178, 124, 4], [186, 132, 3], [60, 110, 5], [140, 40, 3.5], [30, 30, 2.5]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#1d2536" opacity=".85"/>`).join('')}`), 'prop');
export const mug = svg('0 0 130 110', `
  ${w(`<circle cx="56" cy="56" r="44" fill="#f2e6d0"/><circle cx="56" cy="56" r="34" fill="#c08a5b"/><path d="M98 44c22 0 22 26 0 26" fill="none" stroke="#f2e6d0" stroke-width="10"/>`)}
  ${k(`<circle cx="56" cy="56" r="44"/><circle cx="56" cy="56" r="34"/><path d="M98 40c28 0 28 34 0 34M98 50c12 0 12 14 0 14"/><path d="M40 50c8-6 20-6 28 2" opacity=".5"/>`)}
  <g class="steam">${k(`<path d="M44 44c-8-8 8-14 0-24"/><path d="M62 40c-8-8 8-14 0-24"/>`)}</g>`, 'prop');
export const pencil = svg('0 0 220 30', `
  ${w(`<path d="M10 15l26-11h160v22H36z" fill="#f4c94f"/><path d="M10 15l26-11v22z" fill="#f1dcb0"/><path d="M196 4h18v22h-18z" fill="#e78f8f"/>`)}
  ${k(`<path d="M10 15l26-11h160v22H36zM36 4v22M196 4v22M36 11h160M36 19h160"/><path d="M10 15l8-3v6z"/>`)}`, 'prop');
export const spoon = svg('0 0 60 200', `
  ${w(`<ellipse cx="30" cy="34" rx="22" ry="28" fill="#cfd6da"/><ellipse cx="30" cy="36" rx="15" ry="19" fill="#b6442f" opacity=".85"/><path d="M26 60h8l-2 130h-4z" fill="#cfd6da"/>`)}
  ${k(`<ellipse cx="30" cy="34" rx="22" ry="28"/><ellipse cx="30" cy="36" rx="15" ry="19" opacity=".6"/><path d="M26 60h8l-2 130h-4z"/>`)}`, 'prop');
export const flour = svg('0 0 220 180', w(`
  <path d="M30 70c10-34 70-50 110-34 40 14 64 50 44 84-16 28-60 40-104 30S20 104 30 70z" fill="#fffdf8" opacity=".9"/>
  <path d="M150 20c10-6 24 0 22 10s-18 10-24 4 0-12 2-14z" fill="#fffdf8" opacity=".8"/>
  ${[[20, 140], [200, 150], [190, 40], [14, 40], [110, 168], [60, 20]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${3 + (i % 3)}" fill="#fffdf8" opacity=".85"/>`).join('')}`), 'prop flour');
export const sauce = svg('0 0 200 90', w(`
  <path d="M10 50c20-22 60-30 100-20s70 4 80 18c6 10-20 16-50 14s-50 14-90 10S0 60 10 50z" fill="#a8432c" opacity=".7"/>
  <circle cx="186" cy="70" r="6" fill="#a8432c" opacity=".7"/><circle cx="174" cy="80" r="3" fill="#a8432c" opacity=".7"/>`), 'prop sauce');

// a postcard drawn when there's no photo yet
export const blankCard = svg('0 0 160 104', `
  ${w(`<rect x="4" y="4" width="152" height="96" fill="${C.cream}"/><rect x="118" y="12" width="28" height="32" fill="${C.sky}"/>`)}
  ${k(`<rect x="4" y="4" width="152" height="96" rx="2"/><path d="M84 14v76"/><rect x="118" y="12" width="28" height="32"/>
    <path d="M14 30h60M14 44h56M14 58h60M14 72h40M92 60h56M92 74h56M92 88h40"/>`)}`, 'blank-card');

// ---------- closed book ----------
export const corner = svg('0 0 60 60', `${w(`<path d="M0 0h60L0 60z" fill="#c9a45c"/>`)}${k(`<path d="M0 0h60L0 60zM8 8h34L8 42z"/>`)}`, 'corner');
export const lock = svg('0 0 70 90', `
  <g class="shackle">${k(`<path d="M20 44V26a15 15 0 0 1 30 0v18" style="stroke-width:5px"/>`)}</g>
  ${w(`<rect x="8" y="40" width="54" height="44" rx="8" fill="#c9a45c"/>`)}
  ${k(`<rect x="8" y="40" width="54" height="44" rx="8"/><circle cx="35" cy="58" r="5"/><path d="M35 63v10"/><path d="M14 46h42" opacity=".5"/>`)}`, 'lock');

// ---------- stove and cookware (top view) ----------
export const stoveBody = svg('0 0 300 330', `
  ${w(`<rect x="6" y="6" width="288" height="318" rx="22" fill="#ece6dc"/>
    ${[[80, 92], [220, 92], [80, 222], [220, 222]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="56" fill="#3f3b39"/><circle class="glow" cx="${x}" cy="${y}" r="46" fill="#e2683c"/>`).join('')}
    <rect x="6" y="292" width="288" height="32" rx="12" fill="#d9d1c3"/>`)}
  ${k(`<rect x="6" y="6" width="288" height="318" rx="22"/><path d="M6 292h288"/>
    ${[[80, 92], [220, 92], [80, 222], [220, 222]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="56"/><circle cx="${x}" cy="${y}" r="40"/><circle cx="${x}" cy="${y}" r="24"/>`).join('')}
    ${[60, 120, 180, 240].map((x, i) => `<circle cx="${x}" cy="308" r="9"/><path d="M${x} 308l${[4, -4, 6, -2][i]} -8"/>`).join('')}`)}`, 'stove-body');

// Half a stove (two plates in a column), sketched onto a diary page; one per page of the kitchen spread.
export const hob = svg('0 0 150 330', `
  ${w(`<rect x="8" y="8" width="134" height="314" rx="18" fill="#efe6d6"/>
    ${[92, 222].map((y) => `<circle cx="75" cy="${y}" r="56" fill="#8a807a" opacity=".55"/><circle class="glow" cx="75" cy="${y}" r="44" fill="#e2683c" opacity=".5"/>`).join('')}`)}
  ${k(`<rect x="8" y="8" width="134" height="314" rx="18"/><path d="M8 292h134"/>
    <path d="M14 30l10-10M14 50l26-26M128 300l8-8M118 312l18-18M14 270l12-12" opacity=".35"/>
    ${[92, 222].map((y) => `<circle cx="75" cy="${y}" r="56"/><circle cx="75" cy="${y}" r="40" stroke-dasharray="7 5"/><circle cx="75" cy="${y}" r="22"/>`).join('')}
    ${[50, 100].map((x, i) => `<circle cx="${x}" cy="308" r="9"/><path d="M${x} 308l${[4, -5][i]} -8"/>`).join('')}`)}`, 'hob');

// ---------- the sweet table, seen from above (right page of the kitchen) ----------
// Drawn in one 200x240 frame; each piece gets its own viewBox so the page can lay them out per screen size.
const piece = (vb, body, ratio = 'xMidYMid meet') => `<svg class="art piece-art" viewBox="${vb}" preserveAspectRatio="${ratio}" aria-hidden="true" focusable="false">${body}</svg>`;
const D_MESS = `<g class="mess">${w(`<path d="M18 40c20-22 70-30 110-14 30 12 44 40 30 64-10 18-4 36-26 46-30 14-86 8-108-14-20-20-26-58-6-82z" fill="#fbf8f0" opacity=".9"/>
    <path d="M14 168c10-8 30-6 36 4 4 8-10 14-22 12s-20-8-14-16z" fill="#fbf8f0" opacity=".85"/>
    <circle cx="150" cy="40" r="7" fill="#f1dcb0"/><circle cx="160" cy="54" r="4" fill="#f1dcb0"/><path d="M40 150c6 4 10 12 4 16-4 2-8-6-4-16z" fill="#f1dcb0"/>
    ${[[30, 120], [44, 132], [150, 110], [176, 86], [24, 206], [60, 222], [118, 150]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.4" fill="${C.cocoa}"/>`).join('')}
    ${[[52, 30, 20], [170, 130, -30], [100, 160, 60], [34, 96, -50], [140, 20, 10]].map(([x, y, r], i) => `<rect x="${x}" y="${y}" width="9" height="3" rx="1.5" transform="rotate(${r} ${x} ${y})" fill="${[C.rose, C.sky, C.butter, C.sage, C.peach][i]}"/>`).join('')}`)}
    ${k(`<path d="M20 196c4-10 18-12 22-2-6 6-16 8-22 2zM30 210c6-6 18-4 20 4-8 4-16 2-20-4z"/>`)}</g>`;
const D_BOWL = `<g class="item bowl">${w(`<circle cx="84" cy="88" r="62" fill="${C.steel}"/><circle cx="84" cy="88" r="52" fill="#f1dcb0"/><path d="M52 78c10-14 34-18 52-6s16 30 0 34-30-4-26-16" fill="#e8c890"/>`)}
    ${k(`<circle cx="84" cy="88" r="62"/><circle cx="84" cy="88" r="52"/><path d="M52 78c10-14 34-18 52-6s16 30 0 34-30-4-26-16" opacity=".6"/>`)}</g>`;
const D_WHISK = `<g class="item whisk">${w(`<path d="M104 70l74-52 6 8-74 52z" fill="${C.brown}"/>`)}
    ${k(`<path d="M104 70l74-52 6 8-74 52z"/>${[0, 1, 2, 3].map((i) => `<ellipse cx="88" cy="88" rx="${30 - i * 5}" ry="${8 + i * 3}" transform="rotate(-36 88 88)"/>`).join('')}`)}</g>`;
const D_MIXER = `<g class="item mixer">${w(`<rect x="116" y="150" width="70" height="80" rx="16" fill="#a9d3c4"/><circle cx="151" cy="200" r="24" fill="${C.steel}"/><rect x="134" y="152" width="34" height="58" rx="14" fill="#8cc0ae"/>`)}
    ${k(`<rect x="116" y="150" width="70" height="80" rx="16"/><circle cx="151" cy="200" r="24"/><rect x="134" y="152" width="34" height="58" rx="14"/><circle cx="151" cy="168" r="5"/><path d="M178 160l6-4" />`)}</g>`;
const K_MESS = `<g class="mess">${w(`<circle cx="166" cy="40" r="16" fill="${C.sky}" opacity=".35"/><circle cx="26" cy="200" r="12" fill="${C.peach}" opacity=".3"/>`)}</g>`;
const K_JAR = `<g class="item jar">${w(`<circle cx="78" cy="96" r="66" fill="#dceff3"/><circle cx="78" cy="96" r="56" fill="${C.peach}"/>
    ${[[56, 74], [94, 66], [60, 116], [100, 112]].map(([x, y]) => `<rect x="${x}" y="${y}" width="16" height="16" rx="4" fill="#ffffffb3"/>`).join('')}
    ${[[78, 92], [42, 96]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="10" fill="${C.butter}"/>`).join('')}
    <path d="M104 132c6-8 16-8 20-4-6 6-14 8-20 4z" fill="${C.leaf}"/>`)}
    ${k(`<circle cx="78" cy="96" r="66"/><circle cx="78" cy="96" r="56"/>${[[56, 74], [94, 66], [60, 116], [100, 112]].map(([x, y]) => `<rect x="${x}" y="${y}" width="16" height="16" rx="4"/>`).join('')}
      ${[[78, 92], [42, 96]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="10"/><path d="M${x - 10} ${y}h20M${x} ${y - 10}v20"/>`).join('')}`)}
    <g class="bubbles">${w([[66, 100], [88, 120], [50, 84], [110, 90]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6" fill="#fff"/>`).join(''))}</g></g>`;
const K_LADLE = `<g class="item ladle">${w(`<path d="M112 60l66-44 5 7-66 44z" fill="${C.steel}"/><circle cx="104" cy="70" r="14" fill="${C.steel}"/>`)}${k(`<path d="M112 60l66-44 5 7-66 44z"/><circle cx="104" cy="70" r="14"/>`)}</g>`;
const K_DISPENSER = `<g class="item dispenser">${w(`<rect x="110" y="146" width="82" height="88" rx="12" fill="#d8574a"/><circle cx="132" cy="170" r="15" fill="${C.apricot}"/><circle cx="170" cy="170" r="15" fill="${C.sky}"/><rect x="118" y="200" width="66" height="26" rx="5" fill="#b5463b"/>`)}
    ${k(`<rect x="110" y="146" width="82" height="88" rx="12"/><circle cx="132" cy="170" r="15"/><circle cx="170" cy="170" r="15"/><rect x="118" y="200" width="66" height="26" rx="5"/><path d="M124 206h54M124 213h54M124 220h54" opacity=".6"/>`)}</g>`;
const K_CUPS = `<g class="item cups">${w(`<circle cx="36" cy="196" r="18" fill="${C.white}"/><circle cx="36" cy="196" r="13" fill="${C.apricot}"/><circle cx="76" cy="214" r="15" fill="${C.white}"/><circle cx="76" cy="214" r="10" fill="${C.sky}"/>`)}
    ${k(`<circle cx="36" cy="196" r="18"/><circle cx="36" cy="196" r="13"/><circle cx="76" cy="214" r="15"/><circle cx="76" cy="214" r="10"/><path d="M46 180l10-18"/>`)}</g>`;
export const sweets = {
  mess: piece('0 0 200 240', D_MESS, 'none'),
  bowl: piece('16 18 176 136', D_BOWL + D_WHISK),
  mixer: piece('112 146 78 88', D_MIXER),
};
export const sips = {
  mess: piece('0 0 200 240', K_MESS, 'none'),
  jar: piece('8 14 180 152', K_JAR + K_LADLE),
  dispenser: piece('106 142 90 96', K_DISPENSER),
  cups: piece('14 176 82 56', K_CUPS),
};

export const bigPot = svg('0 0 140 140', `
  ${w(`<circle cx="70" cy="70" r="54" fill="${C.steel}"/><rect x="2" y="62" width="18" height="16" rx="4" fill="${C.iron}"/><rect x="120" y="62" width="18" height="16" rx="4" fill="${C.iron}"/>
    <circle cx="70" cy="70" r="45" fill="#c9502f"/>
    ${[[54, 56], [84, 60], [66, 84], [92, 86], [46, 82]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="#a33a22"/>`).join('')}
    ${[[62, 66], [78, 76], [52, 70], [86, 52]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="${C.leaf}"/>`).join('')}`)}
  ${k(`<circle cx="70" cy="70" r="54"/><circle cx="70" cy="70" r="45"/><path d="M16 62H4v16h12M124 62h12v16h-12"/>
    ${[[54, 56], [84, 60], [66, 84], [92, 86], [46, 82]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9"/>`).join('')}`)}
  <g class="steam">${k(`<path d="M50 60c-8-8 8-14 0-24"/><path d="M72 54c-8-8 8-14 0-24"/><path d="M92 62c-8-8 8-14 0-24"/>`)}</g>`, 'cookware');

export const oilPan = svg('0 0 150 120', `
  ${w(`<rect x="98" y="54" width="50" height="12" rx="6" fill="#7a5034"/><circle cx="60" cy="60" r="50" fill="${C.iron}"/><circle cx="60" cy="60" r="42" fill="#e2b14c"/>
    ${[[42, 46, -20], [72, 48, 30], [56, 76, 10]].map(([x, y, r]) => `<path d="M${x - 14} ${y}a14 14 0 0 1 28 0z" fill="#d9954a" transform="rotate(${r} ${x} ${y})"/>`).join('')}`)}
  ${k(`<circle cx="60" cy="60" r="50"/><circle cx="60" cy="60" r="42"/><rect x="98" y="54" width="50" height="12" rx="6"/>
    ${[[42, 46, -20], [72, 48, 30], [56, 76, 10]].map(([x, y, r]) => `<path d="M${x - 14} ${y}a14 14 0 0 1 28 0zM${x - 10} ${y - 3}l3 3 3-4 3 4 3-4 3 4 3-3" transform="rotate(${r} ${x} ${y})"/>`).join('')}`)}
  <g class="bubbles">${k(`<circle cx="30" cy="66" r="3"/><circle cx="84" cy="74" r="2.5"/><circle cx="46" cy="86" r="2"/><circle cx="88" cy="40" r="2"/><circle cx="32" cy="38" r="2.5"/>`)}</g>`, 'cookware');

// ---------- kitchen props ----------
export const props = {
  board: svg('0 0 200 140', `${w(`<rect x="10" y="10" width="160" height="120" rx="16" fill="#d9a86b"/><circle cx="180" cy="70" r="14" fill="#d9a86b"/>`)}${k(`<rect x="10" y="10" width="160" height="120" rx="16"/><circle cx="180" cy="70" r="14"/><circle cx="182" cy="70" r="5"/><path d="M30 40c40-4 80 4 120 0M30 90c40 4 80-4 120 0" opacity=".45"/>`)}`, 'prop'),
  knife: svg('0 0 200 40', `${w(`<path d="M10 20c40-14 90-14 120-6v12C100 30 50 30 10 20z" fill="#dfe5e8"/><rect x="130" y="12" width="60" height="16" rx="6" fill="#3b2a22"/>`)}${k(`<path d="M10 20c40-14 90-14 120-6v12C100 30 50 30 10 20z"/><rect x="130" y="12" width="60" height="16" rx="6"/><circle cx="150" cy="20" r="2"/><circle cx="170" cy="20" r="2"/>`)}`, 'prop'),
  pin: svg('0 0 220 50', `${w(`<rect x="40" y="10" width="140" height="30" rx="14" fill="#e2b984"/><rect x="4" y="18" width="40" height="14" rx="7" fill="#c99560"/><rect x="176" y="18" width="40" height="14" rx="7" fill="#c99560"/>`)}${k(`<rect x="40" y="10" width="140" height="30" rx="14"/><rect x="4" y="18" width="40" height="14" rx="7"/><rect x="176" y="18" width="40" height="14" rx="7"/>`)}`, 'prop'),
  whisk: svg('0 0 200 70', `${w(`<rect x="120" y="29" width="76" height="12" rx="6" fill="#e3e8ea"/>`)}${k(`<rect x="120" y="29" width="76" height="12" rx="6"/><path d="M120 35C80 0 20 10 10 35s70 35 110 0M120 35C86 14 34 20 26 35s60 22 94 0M120 35c-30-8-60-6-72 0s42 10 72 0"/>`)}`, 'prop'),
  coaster: svg('0 0 80 80', `${w(`<circle cx="40" cy="40" r="34" fill="#e8c59a"/>`)}${k(`<circle cx="40" cy="40" r="34"/><circle cx="40" cy="40" r="26" stroke-dasharray="4 5"/>`)}`, 'prop'),
  lemonSlice: svg('0 0 60 60', `${w(`<circle cx="30" cy="30" r="24" fill="${C.butter}"/><circle cx="30" cy="30" r="19" fill="#fbeaa9"/>`)}${k(`<circle cx="30" cy="30" r="24"/><circle cx="30" cy="30" r="19"/>${[0, 45, 90, 135].map((a) => `<path d="M30 12v36" transform="rotate(${a} 30 30)"/>`).join('')}`)}`, 'prop'),
  bananaLeaf: svg('0 0 300 160', `${w(`<path d="M6 80C60 10 220 0 294 70 230 150 70 160 6 80z" fill="#5f9a5a"/>`)}${k(`<path d="M6 80C60 10 220 0 294 70 230 150 70 160 6 80zM6 80c90-8 200-10 288-10"/>${[40, 80, 120, 160, 200, 240].map((x) => `<path d="M${x} 78c10-20 20-34 30-44M${x} 78c10 20 22 34 34 44" opacity=".5"/>`).join('')}`)}`, 'prop'),
  sambal: svg('0 0 80 80', `${w(`<circle cx="40" cy="40" r="30" fill="#f4eee4"/><circle cx="40" cy="40" r="20" fill="#b83a26"/>`)}${k(`<circle cx="40" cy="40" r="30"/><circle cx="40" cy="40" r="20"/><path d="M32 36c4 2 8 0 10 4M44 46c-4 0-6 2-8 0" opacity=".6"/>`)}`, 'prop'),
};

// ---------- ingredients (flat lay, 64 x 64) ----------
const I = (body) => svg('0 0 64 64', body, 'ing-art');
const bowl = (fill, inner = '') => I(`${w(`<circle cx="32" cy="32" r="24" fill="#d8c6ad"/><circle cx="32" cy="32" r="18" fill="${fill}"/>`)}${k(`<circle cx="32" cy="32" r="24"/><circle cx="32" cy="32" r="18"/>${inner}`)}`);
const bottle = (fill, cap) => I(`${w(`<path d="M26 8h12v10c6 4 8 8 8 14v22c0 3-2 5-5 5H23c-3 0-5-2-5-5V32c0-6 2-10 8-14z" fill="${fill}"/><rect x="25" y="4" width="14" height="8" rx="2" fill="${cap}"/><rect x="18" y="34" width="28" height="12" fill="#f6efe2"/>`)}${k(`<path d="M26 10v8c-6 4-8 8-8 14v22c0 3 2 5 5 5h18c3 0 5-2 5-5V32c0-6-2-10-8-14v-8"/><rect x="25" y="4" width="14" height="8" rx="2"/><path d="M18 34h28M18 46h28"/>`)}`);

const INGREDIENT_ART = {
  chicken: I(`${w(`<path d="M12 36C6 24 16 8 32 10c14 2 20 16 12 26-4 6-12 8-18 10z" fill="#d99a5b"/><path d="M28 42l18 12" stroke="#f6efe3" stroke-width="7" stroke-linecap="round"/><circle cx="47" cy="57" r="4" fill="#f6efe3"/><circle cx="51" cy="52" r="4" fill="#f6efe3"/>`)}${k(`<path d="M12 36C6 24 16 8 32 10c14 2 20 16 12 26-4 6-12 8-18 10z"/><path d="M28 39l16 11M25 45l16 11"/><circle cx="47" cy="57" r="4"/><circle cx="51" cy="52" r="4"/><path d="M20 22c4-4 10-4 14-2" opacity=".5"/>`)}`),
  meat: I(`${w(`<path d="M10 30c0-14 18-20 32-16s14 22 4 32-34 8-36-16z" fill="#c4554d"/><path d="M10 30c2 12 16 22 32 18" stroke="#f3e5d6" stroke-width="6" fill="none"/>`)}${k(`<path d="M10 30c0-14 18-20 32-16s14 22 4 32-34 8-36-16z"/><path d="M22 24c6 4 10 0 16 4M24 34c4-2 8 2 12 0" opacity=".6"/>`)}`),
  fish: I(`${w(`<path d="M6 32c10-14 30-16 42-4l10-8v24l-10-8C36 48 16 46 6 32z" fill="#9fb4c4"/>`)}${k(`<path d="M6 32c10-14 30-16 42-4l10-8v24l-10-8C36 48 16 46 6 32z"/><circle cx="16" cy="30" r="2"/><path d="M24 26c4 4 4 8 0 12M32 26c4 4 4 8 0 12" opacity=".6"/>`)}`),
  anchovy: I(`${w(`${[18, 32, 46].map((y) => `<path d="M8 ${y}c10-5 30-5 42 0l6-4v8l-6-4c-12 5-32 5-42 0z" fill="#c9d3d9"/>`).join('')}`)}${k(`${[18, 32, 46].map((y) => `<path d="M8 ${y}c10-5 30-5 42 0l6-4v8l-6-4c-12 5-32 5-42 0z"/><circle cx="13" cy="${y - 1}" r="1"/>`).join('')}`)}`),
  prawn: I(`${w(`<path d="M44 14c-20-4-34 10-30 26s22 18 30 8c-10 2-18-2-18-10s8-14 18-12z" fill="#f09a74"/>`)}${k(`<path d="M44 14c-20-4-34 10-30 26s22 18 30 8c-10 2-18-2-18-10s8-14 18-12z"/><path d="M44 14l12-6M44 14l14 2M20 26l6 4M18 36l7 1M24 44l4-5" opacity=".7"/>`)}`),
  egg: I(`${w(`<ellipse cx="32" cy="34" rx="16" ry="21" fill="#f1d9b8"/>`)}${k(`<ellipse cx="32" cy="34" rx="16" ry="21"/><path d="M26 24c2-4 6-6 8-6" opacity=".5"/><circle cx="38" cy="40" r=".8"/><circle cx="28" cy="44" r=".8"/>`)}`),
  butter: I(`${w(`<rect x="6" y="18" width="52" height="30" rx="2" fill="#fff"/><rect x="12" y="22" width="40" height="22" rx="3" fill="#f7df86"/><path d="M6 24h52" stroke="${C.sky}" stroke-width="3"/>`)}${k(`<rect x="6" y="18" width="52" height="30" rx="2"/><rect x="12" y="22" width="40" height="22" rx="3"/>`)}`),
  cheese: I(`${w(`<path d="M8 46L54 18v28z" fill="#f5cf55"/>`)}${k(`<path d="M8 46L54 18v28zM8 46h46"/><circle cx="40" cy="36" r="3"/><circle cx="48" cy="28" r="2"/><circle cx="30" cy="42" r="2"/>`)}`),
  milk: bottle('#fdfdf8', '#7fb3d5'),
  oil: bottle('#ecc760', '#a8714a'),
  soy: bottle('#3b2a22', '#c0392b'),
  sauce: bottle('#c8442f', '#5f9a5a'),
  can: I(`${w(`<circle cx="32" cy="32" r="24" fill="#cfd8dc"/><circle cx="32" cy="32" r="18" fill="#e9eef0"/>`)}${k(`<circle cx="32" cy="32" r="24"/><circle cx="32" cy="32" r="18"/><path d="M32 18c6 0 8 4 4 6s-8 0-4-6z"/>`)}`),
  honey: I(`${w(`<path d="M16 24h32v26c0 4-4 8-8 8H24c-4 0-8-4-8-8z" fill="#e8a93a"/><rect x="14" y="14" width="36" height="10" rx="3" fill="#c98b4a"/>`)}${k(`<path d="M16 24h32v26c0 4-4 8-8 8H24c-4 0-8-4-8-8z"/><rect x="14" y="14" width="36" height="10" rx="3"/><path d="M22 24v8c0 2 2 2 2 0v-4" />`)}`),
  sugar: bowl(C.white, '<path d="M24 28h4v4h-4zM34 24h4v4h-4zM32 34h4v4h-4zM26 38h3v3h-3z"/>'),
  salt: bowl(C.white, '<circle cx="28" cy="30" r=".8"/><circle cx="36" cy="28" r=".8"/><circle cx="32" cy="36" r=".8"/><circle cx="38" cy="36" r=".8"/>'),
  powder: bowl('#f7f3ea', '<path d="M24 34c4-6 12-6 16 0" opacity=".5"/>'),
  spiceRed: bowl('#c8432e', '<path d="M24 34c4-6 12-6 16 0" opacity=".5"/>'),
  spiceYellow: bowl('#e6a821', '<path d="M24 34c4-6 12-6 16 0" opacity=".5"/>'),
  spiceBrown: bowl('#a36a3c', '<path d="M24 34c4-6 12-6 16 0" opacity=".5"/>'),
  pepper: bowl('#4a4442', '<circle cx="28" cy="30" r="1.5"/><circle cx="36" cy="28" r="1.5"/><circle cx="32" cy="36" r="1.5"/>'),
  flour: I(`${w(`<path d="M16 18c0-6 32-6 32 0l4 32c0 6-40 6-40 0z" fill="#efe3cf"/><ellipse cx="32" cy="56" rx="22" ry="4" fill="#fff"/>`)}${k(`<path d="M16 18c0-6 32-6 32 0l4 32c0 6-40 6-40 0z"/><path d="M18 18c6 4 22 4 28 0M28 30h8M26 36h12" opacity=".6"/>`)}`),
  rice: bowl('#fffdf6', '<path d="M26 28l3 1M34 26l2 2M30 34l3 0M38 32l1 3M25 36l2 2M34 38l3-1" />'),
  broth: bowl('#e7c27d', '<path d="M26 30h4M34 36h4M30 40h3" stroke="#5f9a5a"/>'),
  noodles: bowl('#f3d98c', '<path d="M18 28c4-4 8 4 12 0s8 4 12 0 8 4 4 0M18 36c4-4 8 4 12 0s8 4 12 0" />'),
  bread: I(`${w(`<path d="M12 50V28c0-14 40-14 40 0v22z" fill="#e3b26d"/><path d="M18 50V30c0-8 28-8 28 0v20z" fill="#f6e3c0"/>`)}${k(`<path d="M12 50V28c0-14 40-14 40 0v22zM18 50V30c0-8 28-8 28 0v20"/>`)}`),
  coconut: I(`${w(`<circle cx="32" cy="32" r="24" fill="#8b5a3c"/><circle cx="32" cy="32" r="17" fill="#fffaf0"/>`)}${k(`<circle cx="32" cy="32" r="24"/><circle cx="32" cy="32" r="17"/><path d="M12 22l4 2M10 34l5 0M14 46l4-2M50 20l-4 3M54 36l-5-1" opacity=".6"/>`)}`),
  chocolate: I(`${w(`<rect x="10" y="12" width="44" height="40" rx="2" fill="#5e3b29"/><path d="M38 12h16v14z" fill="#d9dcde"/>`)}${k(`<rect x="10" y="12" width="44" height="40" rx="2"/><path d="M24 12v40M38 12v40M10 26h44M10 40h44"/>`)}`),
  vanilla: I(`${w(`<path d="M10 52C24 34 38 20 54 10l2 2C42 24 28 40 14 56z" fill="#4a2e20"/>`)}${k(`<path d="M10 52C24 34 38 20 54 10l2 2C42 24 28 40 14 56z"/>`)}`),
  cinnamon: I(`${w(`<rect x="8" y="20" width="48" height="10" rx="5" fill="#a0612f" transform="rotate(-12 32 25)"/><rect x="8" y="34" width="48" height="10" rx="5" fill="#b8723a" transform="rotate(-12 32 39)"/>`)}${k(`<rect x="8" y="20" width="48" height="10" rx="5" transform="rotate(-12 32 25)"/><rect x="8" y="34" width="48" height="10" rx="5" transform="rotate(-12 32 39)"/>`)}`),
  nuts: I(`${w(`${[[22, 26, 20], [40, 22, -30], [32, 42, 60]].map(([x, y, r]) => `<path d="M${x - 10} ${y}c0-6 6-6 10-3 4-3 10-3 10 3s-6 6-10 3c-4 3-10 3-10-3z" fill="#d9b07a" transform="rotate(${r} ${x} ${y})"/>`).join('')}`)}${k(`${[[22, 26, 20], [40, 22, -30], [32, 42, 60]].map(([x, y, r]) => `<path d="M${x - 10} ${y}c0-6 6-6 10-3 4-3 10-3 10 3s-6 6-10 3c-4 3-10 3-10-3z" transform="rotate(${r} ${x} ${y})"/>`).join('')}`)}`),
  garlic: I(`${w(`<path d="M32 10c-6 10-18 14-16 30 2 10 30 10 32 0 2-16-10-20-16-30z" fill="#f6f0e4"/>`)}${k(`<path d="M32 10c-6 10-18 14-16 30 2 10 30 10 32 0 2-16-10-20-16-30z"/><path d="M32 14c-4 10-6 20-4 32M32 14c4 10 6 20 4 32" opacity=".6"/><path d="M26 50l-2 6M32 50v6M38 50l2 6"/>`)}`),
  onion: I(`${w(`<path d="M32 10c-4 8-20 14-20 28s10 18 20 18 20-4 20-18-16-20-20-28z" fill="#c97b8f"/>`)}${k(`<path d="M32 10c-4 8-20 14-20 28s10 18 20 18 20-4 20-18-16-20-20-28z"/><path d="M32 14c-6 12-8 28-2 40M32 14c6 12 8 28 2 40" opacity=".55"/>`)}`),
  ginger: I(`${w(`<path d="M8 36c0-8 8-10 12-6 2-8 10-10 12-2 4-6 14-4 12 4 8 0 10 10 2 12-8 6-32 4-38-8z" fill="#dcb57e"/>`)}${k(`<path d="M8 36c0-8 8-10 12-6 2-8 10-10 12-2 4-6 14-4 12 4 8 0 10 10 2 12-8 6-32 4-38-8z"/><path d="M18 38h4M30 34h4M40 40h3" opacity=".6"/>`)}`),
  chili: I(`${w(`<path d="M10 52C18 34 36 20 52 14c-2 6-12 20-36 40z" fill="#d9443a"/><path d="M50 16c4-4 8-4 8-10" stroke="${C.leaf}" stroke-width="3" fill="none"/>`)}${k(`<path d="M10 52C18 34 36 20 52 14c-2 6-12 20-36 40zM50 16c4-4 8-4 8-10"/>`)}`),
  tomato: I(`${w(`<circle cx="32" cy="34" r="21" fill="#e2553f"/><path d="M32 16l4 6 7-3-4 6 6 3-8 1-5 5-1-7-8-2 7-3z" fill="${C.leaf}"/>`)}${k(`<circle cx="32" cy="34" r="21"/><path d="M32 16l4 6 7-3-4 6 6 3-8 1-5 5-1-7-8-2 7-3z"/>`)}`),
  lime: I(`${w(`<circle cx="32" cy="32" r="22" fill="#8fbf4d"/><circle cx="32" cy="32" r="17" fill="#d7ebb0"/>`)}${k(`<circle cx="32" cy="32" r="22"/><circle cx="32" cy="32" r="17"/>${[0, 45, 90, 135].map((a) => `<path d="M32 15v34" transform="rotate(${a} 32 32)"/>`).join('')}`)}`),
  lemon: I(`${w(`<ellipse cx="32" cy="34" rx="22" ry="16" fill="${C.butter}"/>`)}${k(`<ellipse cx="32" cy="34" rx="22" ry="16"/><path d="M10 34H6M54 34h4"/><path d="M38 20c6-8 14-8 16-6-6 6-12 8-16 6z"/>`)}`),
  cucumber: I(`${w(`${[[22, 26], [42, 30], [30, 46]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="13" fill="#4f8a43"/><circle cx="${x}" cy="${y}" r="10" fill="#d6edb6"/>`).join('')}`)}${k(`${[[22, 26], [42, 30], [30, 46]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="13"/><circle cx="${x}" cy="${y}" r="4" opacity=".6"/>`).join('')}`)}`),
  carrot: I(`${w(`<path d="M14 50L46 16c6 4 6 10 2 14z" fill="#ef8a3b"/><path d="M46 16c2-8 8-10 12-8-2 6-6 8-12 8zM46 16c-2-6 0-10 4-12" fill="${C.leaf}"/>`)}${k(`<path d="M14 50L46 16c6 4 6 10 2 14zM46 16c2-8 8-10 12-8-2 6-6 8-12 8zM24 40l4 2M32 32l4 2"/>`)}`),
  potato: I(`${w(`<ellipse cx="32" cy="34" rx="22" ry="16" fill="#d6b27c" transform="rotate(-12 32 34)"/>`)}${k(`<ellipse cx="32" cy="34" rx="22" ry="16" transform="rotate(-12 32 34)"/><circle cx="24" cy="30" r="1.2"/><circle cx="38" cy="36" r="1.2"/><circle cx="34" cy="26" r="1.2"/>`)}`),
  springOnion: I(`${w(`${[0, 6, 12].map((d) => `<path d="M${10 + d} 54L${44 + d} 8" stroke="${C.leaf}" stroke-width="4"/><path d="M${10 + d} 54l8-10" stroke="#f3f1e6" stroke-width="5"/>`).join('')}`)}${k(`${[0, 6, 12].map((d) => `<path d="M${10 + d} 54L${44 + d} 8"/>`).join('')}<path d="M10 56l-4 4M16 56l-2 5"/>`)}`),
  lemongrass: I(`${w(`<path d="M12 54L50 8l4 4-38 44z" fill="#cfd98f"/>`)}${k(`<path d="M12 54L50 8l4 4-38 44zM30 32l6 6" opacity=".7"/>`)}`),
  pandan: I(`${w(`<path d="M8 56C20 36 36 18 56 6c-6 14-20 32-44 52z" fill="#4f9a5b"/><path d="M16 58C24 40 34 26 46 14" stroke="#3c7d47" stroke-width="5" fill="none"/>`)}${k(`<path d="M8 56C20 36 36 18 56 6c-6 14-20 32-44 52zM12 54C26 38 40 22 54 10"/>`)}`),
  herbs: I(`${w(`${[[20, 20, -30], [36, 16, 20], [26, 34, -10], [42, 32, 30], [32, 46, 0]].map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="8" ry="5" fill="${C.leaf}" transform="rotate(${r} ${x} ${y})"/>`).join('')}`)}${k(`<path d="M32 58C30 40 28 26 24 12"/>${[[20, 20, -30], [36, 16, 20], [26, 34, -10], [42, 32, 30], [32, 46, 0]].map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="8" ry="5" transform="rotate(${r} ${x} ${y})"/>`).join('')}`)}`),
  berry: I(`${w(`<path d="M32 56C14 44 12 26 22 20s20-4 20-4 12 2 12 14-8 18-22 26z" fill="#d9443a"/><path d="M24 18l8-8 8 8-8 2z" fill="${C.leaf}"/>`)}${k(`<path d="M32 56C14 44 12 26 22 20s20-4 20-4 12 2 12 14-8 18-22 26zM24 18l8-8 8 8"/><circle cx="26" cy="30" r=".9"/><circle cx="36" cy="28" r=".9"/><circle cx="32" cy="40" r=".9"/><circle cx="40" cy="38" r=".9"/>`)}`),
  banana: I(`${w(`<path d="M10 22c4 22 24 34 46 26-18-2-32-12-38-28z" fill="#f2cf52"/>`)}${k(`<path d="M10 22c4 22 24 34 46 26-18-2-32-12-38-28zM10 22l-2-6"/>`)}`),
  tofu: I(`${w(`<rect x="10" y="18" width="20" height="20" rx="2" fill="#f7f3e4"/><rect x="34" y="24" width="20" height="20" rx="2" fill="#f7f3e4"/><rect x="20" y="40" width="20" height="18" rx="2" fill="#f7f3e4"/>`)}${k(`<rect x="10" y="18" width="20" height="20" rx="2"/><rect x="34" y="24" width="20" height="20" rx="2"/><rect x="20" y="40" width="20" height="18" rx="2"/>`)}`),
  ice: I(`${w(`<rect x="10" y="14" width="20" height="20" rx="4" fill="#d7eef8" transform="rotate(-8 20 24)"/><rect x="34" y="20" width="20" height="20" rx="4" fill="#d7eef8" transform="rotate(10 44 30)"/><rect x="20" y="38" width="20" height="20" rx="4" fill="#d7eef8"/>`)}${k(`<rect x="10" y="14" width="20" height="20" rx="4" transform="rotate(-8 20 24)"/><rect x="34" y="20" width="20" height="20" rx="4" transform="rotate(10 44 30)"/><rect x="20" y="38" width="20" height="20" rx="4"/>`)}`),
  tea: I(`${w(`<rect x="14" y="20" width="26" height="30" rx="2" fill="#e9d8b5"/><rect x="42" y="8" width="12" height="10" fill="${C.rose}"/>`)}${k(`<rect x="14" y="20" width="26" height="30" rx="2"/><path d="M27 20C30 10 40 8 48 18"/><rect x="42" y="8" width="12" height="10"/>`)}`),
  coffee: I(`${w(`${[[22, 24, 20], [40, 28, -20], [30, 44, 50]].map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="9" ry="12" fill="#6b4430" transform="rotate(${r} ${x} ${y})"/>`).join('')}`)}${k(`${[[22, 24, 20], [40, 28, -20], [30, 44, 50]].map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="9" ry="12" transform="rotate(${r} ${x} ${y})"/><path d="M${x} ${y - 10}c-3 6 3 14 0 20" transform="rotate(${r} ${x} ${y})"/>`).join('')}`)}`),
  water: I(`${w(`<path d="M32 8C24 22 16 30 16 40a16 16 0 0 0 32 0c0-10-8-18-16-32z" fill="${C.sky}"/>`)}${k(`<path d="M32 8C24 22 16 30 16 40a16 16 0 0 0 32 0c0-10-8-18-16-32z"/><path d="M24 40c0 4 2 8 6 9" opacity=".6"/>`)}`),
  jar: I(`${w(`<rect x="16" y="18" width="32" height="38" rx="6" fill="#efe3c8"/><rect x="18" y="10" width="28" height="8" rx="2" fill="${C.sage}"/><rect x="20" y="30" width="24" height="12" fill="#d9b98a"/>`)}${k(`<rect x="16" y="18" width="32" height="38" rx="6"/><rect x="18" y="10" width="28" height="8" rx="2"/><rect x="20" y="30" width="24" height="12"/>`)}`),
};
export const ingredientArt = (kind) => INGREDIENT_ART[kind] ?? INGREDIENT_ART.jar;

// The bookmark on the first page: a long silver sword after Tolkien's Andúril, with seven stars between a crescent moon
// and a rayed sun on the blade, an upswept guard and a teardrop pommel. Its chain runs up off the top of the book, so
// it hangs from something you don't see.
const STARS = [0, 1, 2, 3, 4, 5, 6].map((i) => `<circle cx="${30 + (i % 2 ? 1.6 : -1.6)}" cy="${262 + i * 10}" r="1.3"/>`).join('');
const SWORD = `
  ${w(`<path d="M25 224h10l-1 380-4 30-4-30z" fill="${C.steel}"/>
    <path d="M4 206c6 6 14 10 26 10s20-4 26-10c-2 8-10 16-26 16S6 214 4 206z" fill="#8d969c"/>
    <rect x="26" y="140" width="8" height="70" rx="3" fill="#3d3029"/>
    <path d="M30 104c6 7 9 15 9 22a9 9 0 0 1-18 0c0-7 3-15 9-22z" fill="#8d969c"/>
    <circle cx="30" cy="244" r="3.2" fill="${C.butter}"/><g fill="${C.iron}">${STARS}</g>`)}
  ${k(`${[0, 16, 32, 48, 64, 80].map((y, i) => `<ellipse cx="30" cy="${y + 7}" rx="${i % 2 ? 2.4 : 4.2}" ry="7"/>`).join('')}
    <path d="M30 94v10"/><path d="M30 104c6 7 9 15 9 22a9 9 0 0 1-18 0c0-7 3-15 9-22z"/>
    <rect x="26" y="140" width="8" height="70" rx="3"/>${[150, 162, 174, 186, 198].map((y) => `<path d="M26 ${y}l8 6"/>`).join('')}
    <path d="M4 206c6 6 14 10 26 10s20-4 26-10c-2 8-10 16-26 16S6 214 4 206z"/>
    <path d="M25 224l1 380 4 30 4-30 1-380"/><path d="M30 350v250" opacity=".45"/>
    <circle cx="30" cy="244" r="3.2"/><path d="M30 237v-3M30 251v3M23 244h-3M37 244h3M25 239l-2-2M35 239l2-2M25 249l-2 2M35 249l2 2"/>
    <path d="M33 333a5 5 0 1 1 0-8a4 4 0 1 0 0 8z"/>`)}`;
export const sword = svg('0 0 60 640', SWORD, 'sword');
// The hilt up close, reading the blade: the upswept guard runs off both sides of the screen, the grip above it.
// The blade below is 50 of its 300 units wide, so drawn 6 blades wide it meets the steel exactly.
export const swordHilt = svg('0 0 300 60', `
  <rect x="133" y="-6" width="34" height="38" rx="4" fill="#3d3029"/>
  <path d="M133 0l34 9M133 11l34 9M133 22l34 9" stroke="#2a201b" stroke-width="2" fill="none"/>
  <path d="M0 20C50 38 110 42 150 42S250 38 300 20C290 38 240 54 150 54S10 38 0 20z" fill="#9aa3a9" stroke="#4a5257" stroke-width="1.2"/>
  <path d="M24 30C70 44 115 47 150 47S230 44 276 30" fill="none" stroke="#eef2f3" stroke-width="1.6" opacity=".8"/>
  <path d="M125 54h50v6h-50z" fill="#cbd3d7"/>`, 'hilt-art');
// What is engraved on the blade, drawn large: the rayed sun by the hilt, a star between the lines, the moon at the end.
export const bladeSun = svg('0 0 40 40', k(`<circle cx="20" cy="20" r="7"/><path d="M20 4v6M20 30v6M4 20h6M30 20h6M9 9l4 4M27 27l4 4M31 9l-4 4M13 27l-4 4"/>`), 'blade-sign');
export const bladeStar = svg('0 0 40 24', k(`<path d="M20 4l2.4 5.6 6 .6-4.6 4 1.4 6-5.2-3.2-5.2 3.2 1.4-6-4.6-4 6-.6z"/>`), 'blade-sign star');
export const bladeMoon = svg('0 0 40 40', k(`<path d="M25 8a13 13 0 1 0 0 24a10 10 0 1 1 0-24z"/>`), 'blade-sign');

// A pencilled arrow, drawn right to left, ending in a head pointing left.
export const arrowToSword = svg('0 0 90 46', k(`<path d="M86 40C64 44 36 36 14 14"/><path d="M14 14l3 11M14 14l11 2"/>`), 'arrow-to');
