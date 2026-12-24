import { Bakery } from './scene.js';
import { FLAVOURS, PACKS } from './data.js';
import { en, ar } from './i18n.js';
import { createCart } from './cart.js';

const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
const root = document.documentElement, still = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

/* ---------- language ---------- */
const english = {};
$$('[data-t]').forEach((e) => (english[e.dataset.t] = e.textContent));
$$('[data-t-label]').forEach((e) => (english[e.dataset.tLabel] = e.getAttribute('aria-label')));
$$('[data-t-alt]').forEach((e) => (english[e.dataset.tAlt] = e.alt));
english.title = document.title;
let lang = 'en', flavour = 'classic', count = 4, filling = 'mixed';
const words = () => (lang === 'ar' ? ar : { ...english, ...en });

function setLanguage(next) {
  lang = next; const w = words();
  root.lang = lang; root.dir = lang === 'ar' ? 'rtl' : 'ltr'; document.title = w.title;
  $$('[data-t]').forEach((e) => (e.textContent = w[e.dataset.t]));
  $$('[data-t-label]').forEach((e) => e.setAttribute('aria-label', w[e.dataset.tLabel]));
  $$('[data-t-alt]').forEach((e) => (e.alt = w[e.dataset.tAlt]));
  $$('[data-price]').forEach((e) => (e.textContent = w.money(+e.dataset.price)));
  $$('[data-num]').forEach((e) => (e.textContent = w.num(+e.dataset.num)));
  $$('[data-store]').forEach((e) => (e.href = `https://cinnabon.store/${lang}/`));
  const b = $('#lang'); b.textContent = lang === 'ar' ? 'English' : 'عربي'; b.lang = lang === 'ar' ? 'en' : 'ar';
  writeFlavour(); writeBox(); cart.draw();
  if (bakery) { bakery.rtl = lang === 'ar'; measure(); }
}
const writeFlavour = () => { $('#flavourNote').textContent = words()[`${flavour}D`]; $('#flavourPrice').textContent = words().money(FLAVOURS[flavour].price); };
const writeBox = () => { const [p, was] = PACKS[filling][count], w = words(); $('#total').textContent = w.money(p); $('#saving').textContent = w.save(w.money(was - p), w.money(was)); };

/* ---------- the scroll story: one state per moment, blended between moments ---------- */
const TEAL = '#65cbc9', NAVY = '#051d49', EMBER = '#4a1405', CREAM = '#ffe9c4';
const rest = { S: 1, bake: 1, frost: 1, cover: 1, rain: 0, stand: 1, yaw: -0.5, size: 1, rx: 0, rz: 0, ty: 0.4, idle: 1, oven: 0, pour: 0, steam: 0, sizes: 0, cups: 0, box: 0, cx: 0, pitch: 0.7, dist: 7, sx: 0, sy: 0, near: 0.9, low: 0.02, ground: TEAL };
const raw = { ...rest, bake: 0, frost: 0, stand: 0, idle: 0 };
// near and low only count on a phone: distance in its smaller window, and how far below the middle the object sits
const TIMELINE = [
  ['hero', 0, { dist: 5.7, pitch: 0.72, sx: 0.2, sy: 0.0, steam: 1 }],
  ['hero', 1, { dist: 5.8, pitch: 0.72, sx: 0.2, sy: 0.0, steam: 0.4 }],
  // the finished roll undoes itself on the way in
  ['make', -0.09, { ...raw, stand: 1, dist: 6.4, pitch: 0.6, sx: 0.08, S: 1 }],
  ['make', -0.045, { ...raw, dist: 7.6, pitch: 0.4, sx: 0, sy: -0.08, cover: 0 }],
  ['make', 0.02, { ...raw, S: 0, cover: 0, dist: 6.4, pitch: 0.62, sx: 0, sy: -0.1 }],
  ['make', 0.1, { ...raw, S: 0, cover: 0, dist: 6.4, pitch: 0.62, yaw: -0.42, sx: 0, sy: -0.1 }],
  ['make', 0.16, { ...raw, S: 0, cover: 0.12, rain: 1, dist: 6.2, pitch: 0.56, yaw: -0.4, sy: -0.2 }],
  ['make', 0.3, { ...raw, S: 0, cover: 1, rain: 1, dist: 6.2, pitch: 0.56, yaw: -0.34, sy: -0.2 }],
  ['make', 0.34, { ...raw, S: 0, cover: 1, rain: 0, dist: 6.6, pitch: 0.42, yaw: -0.34, sy: -0.2 }],
  ['make', 0.54, { ...raw, S: 1, dist: 7.2, pitch: 0.24, yaw: -0.5, ty: 0.7, sx: 0.12, sy: -0.05 }],
  ['make', 0.6, { ...raw, S: 1, stand: 1, dist: 6.6, pitch: 0.42, sx: 0.14, sy: -0.02, idle: 0.3 }],
  ['make', 0.65, { ...raw, S: 1, stand: 1, dist: 7, pitch: 0.36, sx: 0.22, oven: 1, ground: EMBER, idle: 1 }],
  ['make', 0.78, { ...raw, S: 1, bake: 1, stand: 1, dist: 6.9, pitch: 0.42, sx: 0.22, oven: 1, steam: 0.5, ground: EMBER, idle: 1 }],
  ['make', 0.83, { ...raw, S: 1, bake: 1, stand: 1, dist: 6.2, pitch: 0.56, sx: 0.225, pour: 1, steam: 0.9, ground: NAVY, idle: 0.6 }],
  ['make', 0.98, { frost: 1, stand: 1, dist: 6.2, pitch: 0.62, sx: 0.225, pour: 1, steam: 1, ground: NAVY, idle: 0.6 }],
  ['make', 1, { dist: 6.2, pitch: 0.62, sx: 0.225, pour: 1, steam: 1, ground: NAVY }],
  ['flavours', 0, { dist: 6.3, pitch: 0.78, sx: -0.22, steam: 0.4, ground: 'flavour' }],
  ['flavours', 1, { dist: 6.3, pitch: 0.7, sx: -0.22, steam: 0.4, ground: 'flavour' }],
  ['sizes', 0, { near: 0.98, rx: -1.95, sizes: 1, dist: 10.7, pitch: 0.52, sy: 0.02, ground: CREAM }],
  ['sizes', 1, { near: 0.98, rx: -1.95, sizes: 1, dist: 10.7, pitch: 0.46, sy: 0.02, ground: CREAM }],
  ['drinks', 0, { near: 0.9, low: 0.07, rx: -1.35, rz: -0.5, size: 0.8, cups: 1, cx: 0, ty: 1, dist: 9.8, pitch: 0.36, sx: -0.235, steam: 0, ground: NAVY }],
  ['drinks', 1, { near: 0.9, low: 0.07, rx: -1.35, rz: -0.5, size: 0.8, cups: 1, cx: 0, ty: 1, dist: 9.8, pitch: 0.32, sx: -0.235, ground: NAVY }],
  ['box', 0, { near: 1.16, low: 0.1, rx: -9, size: 0.8, box: 1, dist: 10, pitch: 0.68, ty: 0.55, sx: 0.215, ground: TEAL }],
  ['box', 1, { near: 1.16, low: 0.1, rx: -9, size: 0.8, box: 1, dist: 10, pitch: 0.74, ty: 0.55, sx: 0.215, ground: TEAL }],
].map(([el, at, s]) => ({ el, at, s: { ...rest, ...s } }));
const STEPS = [0.06, 0.24, 0.44, 0.73, 0.94], EDGES = [0.135, 0.325, 0.585, 0.8];

// while the cart is open the stage shows the visitor's own box
const CART = { ...rest, near: 1.4, low: -0.05, rx: -9, size: 0.8, box: 1, dist: 11, pitch: 0.7, ty: 0.45, sx: -0.2, sizes: 0 };
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const lum = (c) => (0.2126 * (c[0] / 255) ** 2.2 + 0.7152 * (c[1] / 255) ** 2.2 + 0.0722 * (c[2] / 255) ** 2.2);
const photos = $('#photos'), foot = $('.foot');
let marks = [], flavourGround = rgb(TEAL), bakery = null, scenes = {};

const small = matchMedia('(max-width: 52rem), (max-aspect-ratio: 9/10), (max-height: 30rem)'), sideways = matchMedia('(max-height: 30rem) and (min-aspect-ratio: 1/1)');
/*
  Wide screens: every section is pinned over a full-screen stage.
  Phones: the stage is a window across the top, the text scrolls below it and slips under its edge.
  A scene there starts when its heading reaches the window and blends into the next one as that one comes up.
*/
function measurePhone() {
  const edge = sideways.matches ? $('.nav').offsetHeight : $('#stage').offsetTop + $('#stage').offsetHeight, screen = $('.hero').offsetHeight, blend = (screen - edge) * 0.45;
  for (const [id, s] of Object.entries(scenes)) {
    const at = s.el.offsetTop, h = s.el.offsetHeight;
    if (id === 'hero') { s.run = screen * 0.3; s.stop = 0; continue; }
    if (id === 'make') { s.run = h - screen; s.stop = at; continue; }
    s.top = at - edge; s.run = Math.max(40, h - blend); s.stop = id === 'drinks' && !photos.hidden ? at : s.top;
    if (id === 'sizes' && !photos.hidden) s.run = photos.offsetTop - 64 - s.top;
  }
}
function measure() {
  const vh = window.innerHeight;
  scenes = Object.fromEntries($$('[data-scene]').map((e) => [e.dataset.scene, { top: e.offsetTop, run: Math.max(1, e.offsetHeight - vh), el: e }]));
  if (bakery && small.matches) measurePhone();
  marks = TIMELINE.map((k) => ({ y: scenes[k.el].top + k.at * scenes[k.el].run, s: k.s }));
  bakery?.kick();
}
const NUM = Object.keys(rest).filter((k) => k !== 'ground');
const out = {};
function stateAt(y) {
  let i = 0; while (i < marks.length - 2 && y > marks[i + 1].y) i++;
  const a = marks[i], b = marks[i + 1]; let t = clamp((y - a.y) / Math.max(1, b.y - a.y));
  if (still.matches) t = t < 0.5 ? 0 : 1; else t = t * t * (3 - 2 * t);
  for (const k of NUM) out[k] = a.s[k] + (b.s[k] - a.s[k]) * t;
  const ga = a.s.ground === 'flavour' ? flavourGround : rgb(a.s.ground), gb = b.s.ground === 'flavour' ? flavourGround : rgb(b.s.ground);
  out.g = ga.map((v, j) => v + (gb[j] - v) * t);
  return out;
}

/* ---------- drawing ---------- */
let shown = window.scrollY, last = 0, wasDark = null, step = -1, slow = 0, frames = 0;
const themeMeta = $('meta[name=theme-color]');
function paint(s) {
  const c = `rgb(${s.g.map(Math.round).join(' ')})`; if (paint.c !== c) { root.style.setProperty('--ground', c); paint.c = c; }
  const dark = lum(s.g) < 0.2; if (dark !== wasDark) { root.classList.toggle('on-dark', dark); wasDark = dark; themeMeta.content = c; }
  bakery.shadowMat.opacity = dark ? 0.5 : 0.3;
}
function labels(s) {
  if (s.sizes < 0.02 || small.matches) return;
  $$('#sizeList li').forEach((li, i) => { const [x, z] = bakery.spots[i], [px, py] = bakery.project(x, 0.35, z); li.style.setProperty('--x', `${px.toFixed(1)}px`); li.style.setProperty('--y', `${py.toFixed(1)}px`); });
}
function tick(now) {
  requestAnimationFrame(tick);
  if (document.hidden) { last = now; return; }
  const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
  const y = window.scrollY; shown = still.matches ? y : shown + (y - shown) * (1 - Math.exp(-9 * dt)); if (Math.abs(y - shown) < 0.4) shown = y;
  const target = rgb(FLAVOURS[flavour].ground); let moving = tick.y !== y; tick.y = y;
  flavourGround = flavourGround.map((v, i) => { const n = still.matches ? target[i] : v + (target[i] - v) * (1 - Math.exp(-5 * dt)); if (Math.abs(n - target[i]) > 0.5) moving = true; return n; });
  const ph = photos.getBoundingClientRect(); root.classList.toggle('on-photos', !cart.open && ph.top < 40 && ph.bottom > 40);
  root.classList.toggle('past', !cart.open && (small.matches ? foot.getBoundingClientRect().top < 40 : y > scenes.box.top + scenes.box.run + innerHeight * 0.06));
  // the footer covers the stage; nothing to draw under it
  if (!cart.open && !cartMix && (small.matches ? foot.getBoundingClientRect().top < 0 : y > scenes.box.top + scenes.box.run + window.innerHeight * 0.98)) return;
  bakery.awake -= dt; if (still.matches && !moving && bakery.awake < 0) return;
  render(dt);
  // step the resolution down if the device cannot keep up
  if (++frames > 40 && !tick.done) { slow = slow * 0.95 + dt * 0.05; if (frames % 45 === 0 && slow > 0.027 && bakery.dpr > 0.8) { bakery.dpr = Math.max(0.8, bakery.dpr * 0.8); bakery.resize(); slow = 0.016; } }
}
let cartMix = 0;
function render(dt) {
  const s = stateAt(shown), f = scenes.flavours, vh = window.innerHeight;
  bakery.flavour = shown > f.top - vh * 0.6 && shown < f.top + f.run + vh * 0.45 ? flavour : 'classic';
  cartMix = still.matches ? +cart.open : cartMix + ((cart.open ? 1 : 0) - cartMix) * (1 - Math.exp(-6 * dt)); if (cartMix < 0.002) cartMix = 0;
  if (cartMix) { const g = rgb(CART.ground); for (const k of NUM) s[k] += (CART[k] - s[k]) * cartMix; s.g = s.g.map((v, i) => v + (g[i] - v) * cartMix); }
  paint(s);
  bakery.frame(s, dt, still.matches); labels(s);
  const m = scenes.make, p = (shown - m.top) / m.run, n = p < EDGES[0] ? 0 : p < EDGES[1] ? 1 : p < EDGES[2] ? 2 : p < EDGES[3] ? 3 : 4;
  if (n !== step) { step = n; $$('.step').forEach((e, i) => { e.classList.toggle('on', i === n); }); $$('#stepnav button').forEach((e, i) => (i === n ? e.setAttribute('aria-current', 'step') : e.removeAttribute('aria-current'))); }
}

/* ---------- controls ---------- */
const jump = (y) => window.scrollTo({ top: y, behavior: still.matches ? 'auto' : 'smooth' });
$('#stepnav').addEventListener('click', (e) => { const b = e.target.closest('[data-go]'); if (b) jump(scenes.make.top + STEPS[+b.dataset.go] * scenes.make.run); });
$$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
  const id = a.getAttribute('href').slice(1), t = document.getElementById(id); if (!t || !bakery) return; e.preventDefault();
  const s = scenes[t.dataset.scene]; jump(id === 'top' ? 0 : id === 'make' ? s.top + STEPS[0] * s.run : small.matches ? s.stop : s.top + s.run * 0.5);
  if (a.classList.contains('skip')) $('input', t)?.focus({ preventScroll: true });
}));
$('#flavourList').addEventListener('change', (e) => { flavour = e.target.value; writeFlavour(); bakery?.kick(); });
$('#drinks').addEventListener('change', (e) => bakery?.drink(e.target.value, still.matches));
$('#box').addEventListener('change', (e) => { if (e.target.name === 'count') count = +e.target.value; else filling = e.target.value; writeBox(); bakery?.setBox(count, filling, still.matches); });
$('#lang').addEventListener('click', () => { const n = lang === 'ar' ? 'en' : 'ar'; setLanguage(n); const u = new URL(location.href); if (n === 'ar') u.searchParams.set('lang', 'ar'); else u.searchParams.delete('lang'); history.replaceState(null, '', u); });

/* ---------- cart ---------- */
const restoreBox = () => { if (!bakery) return; bakery.lidTo = 1; bakery.setBox(count, filling, still.matches); };
const cart = createCart({
  words, still, lang: () => lang,
  onOpen: () => bakery?.kick(),
  onClose: () => { restoreBox(); bakery?.kick(); },
  onChange: (list) => { if (bakery && cart.open) bakery.setBox(list.length <= 2 && list.length ? 2 : list.length <= 4 ? 4 : 6, list.slice(0, 6), still.matches); },
  onPacked: (label) => { if (bakery) { bakery.setLabel(label); bakery.lidTo = 0; } },
  onReset: () => { if (bakery) bakery.lidTo = 1; },
});
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-add]'); if (!b) return; const what = b.dataset.add;
  const id = what === 'flavour' ? `roll:${flavour}` : what === 'box' ? `box:${count}:${filling}` : what === 'hot' || what === 'cold' ? `drink:${$(`[name=${what}]:checked`).value}` : what;
  cart.add(id, b); if (bakery && what === 'flavour') { bakery.spinV = 5; bakery.kick(); }
});
// the pictures load from cinnabon.store; try the smaller file, then close up the place of one that cannot load
$$('.photos img').forEach((i) => {
  const gone = () => { if (i.dataset.small) { i.src = i.dataset.small; delete i.dataset.small; return; } i.closest('figure').hidden = true; photos.hidden = !$$('.photos figure:not([hidden])').length; measure(); };
  i.onerror = gone; if (i.complete && !i.naturalWidth && i.currentSrc) gone();
});

// drag anywhere that is not a control to turn the roll
let grab = null;
addEventListener('pointerdown', (e) => { if (!bakery || e.button || e.target.closest('a,button,input,label,p,h1,h2,h3,.foot,.photos,dialog,.nav')) return; grab = { x: e.clientX, t: performance.now() }; root.classList.add('grabbing'); });
addEventListener('pointermove', (e) => { if (!grab) return; const d = e.clientX - grab.x, now = performance.now(), dt = Math.max(8, now - grab.t) / 1000; bakery.spin += d * 0.008; bakery.spinV = clamp((d * 0.008) / dt, -7, 7); grab = { x: e.clientX, t: now }; bakery.kick(); });
const drop = () => { grab = null; root.classList.remove('grabbing'); };
addEventListener('pointerup', drop); addEventListener('pointercancel', drop);

/* ---------- start ---------- */
const want = new URLSearchParams(location.search).get('lang') === 'ar' ? 'ar' : 'en';
try {
  root.classList.add('live'); // the stage needs its size before it is set up
  bakery = new Bakery($('#stage'), { lite: matchMedia('(pointer: coarse)').matches || window.innerWidth < 760 });
  bakery.renderer.domElement.addEventListener('webglcontextlost', () => root.classList.remove('live'));
} catch (err) { bakery = null; root.classList.remove('live'); console.warn('3D is not available here, showing the still page.', err); }
if (bakery) {
  let w = innerWidth; small.addEventListener('change', () => { bakery.resize(); measure(); }); addEventListener('resize', () => { if (matchMedia('(pointer: coarse)').matches && innerWidth === w) return; w = innerWidth; bakery.resize(); measure(); });
  measure(); document.fonts?.ready.then(measure);
  if (want === 'ar') setLanguage('ar');
  shown = scrollY; render(0.016); requestAnimationFrame(tick);
  if (import.meta.env.DEV) window.lab = { bakery, at: (y, dt = 0.016) => { tick.done = true; scrollTo(0, y); shown = y; for (let i = 0; i < 2; i++) render(dt); }, scenes: () => scenes, cart };
} else if (want === 'ar') setLanguage('ar');
