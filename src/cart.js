import { FLAVOURS, PACKS, MIXED, DRINKS, MINI, BITES, DELIVERY, AREAS, photo } from './data.js';

/*
  The cart and a demo checkout. Lines are kept in localStorage under their id:
    roll:<flavour>  mini:<flavour>  bites:<flavour>  drink:<id>  box:<count>:<filling>
  Delivery details live in memory only and are never stored or sent.
*/
const KEY = 'cinnabon-concept-cart', MAX = 20;
const AR = '٠١٢٣٤٥٦٧٨٩';
const plainDigits = (s) => s.replace(/[٠-٩]/g, (d) => AR.indexOf(d)).replace(/[^\d+]/g, '').replace(/^(\+?20|0020)(?=1)/, '0');

export function price(id) {
  const [k, a, b] = id.split(':');
  return k === 'roll' ? FLAVOURS[a]?.price : k === 'mini' ? MINI[a] : k === 'bites' ? BITES[a] : k === 'drink' ? DRINKS[a]?.price : k === 'box' ? PACKS[b]?.[a]?.[0] : undefined;
}
const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) { if (v == null || v === false) continue; if (k === 'class') e.className = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k in e && typeof v !== 'string') e[k] = v; else e.setAttribute(k, v === true ? '' : v); } e.append(...kids.filter((x) => x != null)); return e; };

export function createCart({ words, still, lang, onOpen, onClose, onChange, onPacked, onReset }) {
  const dialog = document.getElementById('cart'), body = document.getElementById('cartBody'), badge = document.getElementById('cartCount'), opener = document.getElementById('cartOpen'), say = document.getElementById('say');
  let lines = {}, view = 'cart', tried = false;
  const who = { name: '', phone: '', area: '', address: '', notes: '', pay: 'cash' };
  try { for (const [k, n] of Object.entries(JSON.parse(localStorage.getItem(KEY)) || {})) if (price(k) && n > 0) lines[k] = Math.min(MAX, Math.floor(n)); } catch { /* private mode or an old cart */ }

  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(lines)); } catch { /* the cart still works for this visit */ } };
  const count = () => Object.values(lines).reduce((a, n) => a + n, 0);
  const sum = () => Object.entries(lines).reduce((a, [k, n]) => a + price(k) * n, 0);
  const label = (id) => { const w = words(), [k, a, b] = id.split(':'); return k === 'drink' ? w[a] : k === 'box' ? w.pack(w.num(+a), w[b]) : w[k](w[a]); };
  const thumb = (id) => { const [k, a, b] = id.split(':'); return `./thumbs/${k === 'mini' ? 'roll-classic' : k === 'box' ? `box-${b}` : `${k}-${a}`}.webp`; };
  const rolls = () => Object.entries(lines).flatMap(([id, n]) => { const [k, a, b] = id.split(':'); const one = k === 'box' ? (b === 'mixed' ? MIXED[a] : Array(+a).fill(b)) : k === 'drink' ? [] : [a]; return Array(n).fill(one).flat(); });

  function badgeUp() { badge.textContent = words().num(count()); opener.classList.toggle('has', count() > 0); }
  function set(id, n) { if (n < 1) delete lines[id]; else lines[id] = Math.min(MAX, n); save(); badgeUp(); onChange(rolls()); }

  function fly(id, from) {
    if (still.matches || !from) return;
    const a = from.getBoundingClientRect(), b = opener.getBoundingClientRect();
    const i = el('img', { class: 'fly', src: thumb(id), alt: '' }); i.style.left = `${a.left + a.width / 2 - 44}px`; i.style.top = `${a.top - 60}px`; document.body.append(i);
    const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top - 16);
    i.animate([{ transform: 'translate(0,20px) scale(.5)', opacity: 0 }, { transform: 'translate(0,-24px) scale(1.1)', opacity: 1, offset: 0.3 }, { transform: `translate(${dx * 0.55}px,${dy * 0.8}px) scale(.8) rotate(160deg)`, opacity: 1, offset: 0.7 }, { transform: `translate(${dx}px,${dy}px) scale(.15) rotate(300deg)`, opacity: 0.6 }], { duration: 820, easing: 'cubic-bezier(.45,.05,.3,1)' }).onfinish = () => { i.remove(); badge.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.35)' }, { transform: 'scale(1)' }], { duration: 260, easing: 'ease-out' }); };
  }

  /* ---------- views ---------- */
  const money = (n) => words().money(n);
  const btn = (text, cls, onclick, type = 'button') => el('button', { type, class: `btn ${cls}`, onclick }, text);
  const head = (title, step) => {
    const w = words();
    return el('header', { class: 'cart-head' },
      el('div', { class: 'cart-bar' }, step ? el('ol', { class: 'crumbs' }, ...[w.st1, w.st2, w.st3].map((t, i) => el('li', { 'aria-current': i === step - 1 ? 'step' : null }, t))) : el('span'), el('button', { type: 'button', class: 'x', onclick: close }, w.close)),
      el('h2', { id: 'cartTitle', tabindex: '-1' }, title));
  };
  const totals = (withFee) => { const w = words(); return el('dl', { class: 'sums' }, ...(withFee ? [el('div', {}, el('dt', {}, w.subtotal), el('dd', {}, money(sum()))), el('div', {}, el('dt', {}, w.fee), el('dd', {}, money(DELIVERY)))] : []), el('div', { class: 'big' }, el('dt', {}, withFee ? w.total : w.subtotal), el('dd', {}, money(sum() + (withFee ? DELIVERY : 0))))); };

  const views = {
    cart() {
      const w = words(), ids = Object.keys(lines);
      if (!ids.length) return [head(w.cartH), el('p', {}, w.empty), btn(w.browse, 'primary', () => { close(); document.querySelector('a[href="#flavours"]').click(); })];
      return [head(w.cartH, 1),
        el('ul', { class: 'lines' }, ...ids.map((id) => el('li', {},
          el('img', { src: photo(id), alt: '', width: '72', height: '72', onerror: (e) => { if (!e.target.dataset.own) { e.target.dataset.own = '1'; e.target.src = thumb(id); } } }),
          el('div', { class: 'what' }, el('b', {}, label(id)), el('span', { class: 'price' }, money(price(id) * lines[id]))),
          el('div', { class: 'qty' },
            el('button', { type: 'button', 'data-k': `${id}-`, 'aria-label': `${lines[id] > 1 ? w.less : w.remove}: ${label(id)}`, onclick: () => step(id, -1) }, lines[id] > 1 ? '−' : '×'),
            el('output', {}, w.num(lines[id])),
            el('button', { type: 'button', 'data-k': `${id}+`, 'aria-label': `${w.more}: ${label(id)}`, disabled: lines[id] >= MAX, onclick: () => step(id, 1) }, '+'))))),
        el('div', { class: 'cart-foot' }, totals(false), btn(w.toDetails, 'primary', () => go('details')))];
    },
    details() {
      const w = words();
      const field = (key, input) => el('div', { class: 'field' }, el('label', { for: `f-${key}` }, w[key]), input, el('p', { class: 'err', id: `e-${key}` }));
      const attrs = (key, more) => ({ id: `f-${key}`, name: key, 'aria-describedby': `e-${key}`, oninput: (e) => { who[key] = e.target.value; if (tried) check(key); }, ...more });
      const form = el('form', { novalidate: true, onsubmit: (e) => { e.preventDefault(); tried = true; const bad = ['name', 'phone', 'area', 'address'].filter((k) => !check(k)); if (bad.length) document.getElementById(`f-${bad[0]}`).focus(); else go('review'); } },
        el('p', { class: 'demo' }, w.demo),
        field('name', el('input', attrs('name', { type: 'text', autocomplete: 'given-name', dir: 'auto', 'aria-required': 'true', maxlength: '24' }))),
        field('phone', el('input', attrs('phone', { type: 'tel', inputmode: 'tel', autocomplete: 'tel-national', dir: 'ltr', 'aria-required': 'true' }))),
        field('area', el('select', attrs('area', { 'aria-required': 'true' }), el('option', { value: '' }, w.pick), ...AREAS.map((a) => el('option', { value: a }, w.areas[a])))),
        field('address', el('input', attrs('address', { type: 'text', autocomplete: 'street-address', dir: 'auto', 'aria-required': 'true' }))),
        field('notes', el('input', attrs('notes', { type: 'text', dir: 'auto' }))),
        el('fieldset', { class: 'pay' }, el('legend', {}, w.pay), ...['cash', 'card'].map((p) => el('label', {}, el('input', { type: 'radio', name: 'pay', value: p, checked: who.pay === p, onchange: () => { who.pay = p; note.hidden = p !== 'card'; } }), el('span', {}, w[p])))),
        el('p', { class: 'card-note', hidden: who.pay !== 'card' }, w.cardNote),
        el('div', { class: 'cart-foot' }, totals(true), el('div', { class: 'pair' }, btn(w.back, 'ghost', () => go('cart')), btn(w.toReview, 'primary', null, 'submit'))));
      const note = form.querySelector('.card-note');
      for (const k of ['name', 'phone', 'area', 'address', 'notes']) form.elements[k].value = who[k];
      return [head(w.detailsH, 2), form];
    },
    review() {
      const w = words();
      return [head(w.reviewH, 3),
        el('ul', { class: 'plain' }, ...Object.entries(lines).map(([id, n]) => el('li', {}, el('span', {}, `${w.num(n)} × ${label(id)}`), el('span', { class: 'price' }, money(price(id) * n))))),
        el('address', {}, el('b', {}, who.name.trim()), el('span', { dir: 'ltr' }, plainDigits(who.phone)), el('span', { dir: 'auto' }, who.address.trim()), el('span', {}, w.areas[who.area]), who.notes.trim() ? el('span', {}, who.notes.trim()) : null, el('span', {}, w[who.pay])),
        el('p', {}, w.when),
        el('div', { class: 'cart-foot' }, totals(true), el('div', { class: 'pair' }, btn(w.edit, 'ghost', () => go('details')), btn(w.place, 'primary', place)))];
    },
    done() {
      const w = words();
      return [head(w.doneH(who.name.trim())), el('p', {}, w.doneP),
        el('a', { class: 'btn primary', href: `https://cinnabon.store/${lang()}/` }, w.real), btn(w.again, 'ghost', () => { onReset(); close(); })];
    },
  };

  function check(k) {
    const w = words(), v = who[k].trim();
    const ok = k === 'phone' ? /^01[0125]\d{8}$/.test(plainDigits(v)) : k === 'address' ? v.length > 4 : v.length > 0;
    const f = document.getElementById(`f-${k}`); if (ok) f.removeAttribute('aria-invalid'); else f.setAttribute('aria-invalid', 'true');
    document.getElementById(`e-${k}`).textContent = ok ? '' : w[`e${k[0].toUpperCase()}${k.slice(1)}`]; return ok;
  }
  function step(id, d) { const key = `${id}${d < 0 ? '-' : '+'}`; set(id, lines[id] + d); draw(); const b = [...body.querySelectorAll('[data-k]')].find((x) => x.dataset.k === key && !x.disabled) || body.querySelector('#cartTitle'); b.focus(); }
  function place() { onPacked(words().label(who.name.trim())); lines = {}; save(); badgeUp(); view = 'done'; draw(); focusTitle(); }
  const focusTitle = () => { body.scrollTop = dialog.scrollTop = 0; body.querySelector('#cartTitle').focus({ preventScroll: true }); };
  function go(v) { view = v; draw(); focusTitle(); }
  function draw() { badgeUp(); dialog.dataset.view = view; if (dialog.open) body.replaceChildren(...views[view]()); }

  function open() { view = 'cart'; onReset(); dialog.showModal(); document.documentElement.classList.add('shopping'); onOpen(); onChange(rolls()); go('cart'); }
  function close() { dialog.close(); }
  dialog.addEventListener('close', () => { document.documentElement.classList.remove('shopping'); if (view === 'done') Object.assign(who, { name: '', phone: '', area: '', address: '', notes: '', pay: 'cash' }); tried = false; onClose(); });
  dialog.addEventListener('click', (e) => { if (e.target === dialog) close(); });
  opener.addEventListener('click', open);
  badgeUp();

  return { get open() { return dialog.open; }, draw, add(id, from) { set(id, (lines[id] || 0) + 1); fly(id, from); say.textContent = words().added(label(id)); } };
}
