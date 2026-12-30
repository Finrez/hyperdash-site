import { Feed, big, candles, contexts, liquidation, market, model, num, pct } from './engine.js';
import { drawChart } from './chart.js';

const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)], calm = matchMedia('(prefers-reduced-motion: reduce)').matches, root = document.documentElement;
const day = {}, px = {};
const moved = (m) => day[m] ? (px[m] / day[m] - 1) * 100 : null;
/* A price tints for a moment when it moves, then settles. The number itself is never held back. */
const seen = new WeakMap(); const tint = (el, id, p) => { const w = seen.get(el), now = performance.now(), d = p - (w?.p ?? p); if (!w || w.id !== id) return seen.set(el, { id, p, at: 0 }); w.p = p; if (!d || calm || document.hidden || now - w.at < 900) return; w.at = now; const color = `var(--${d > 0 ? 'up' : 'down'})`; el.animate([{ color }, { color, offset: .3 }, {}], { duration: 800, easing: 'ease-out' }); };
const change = (el, m, after = ' today') => { const d = moved(m); el.textContent = d === null ? '' : pct(d) + after; el.dataset.up = d === null ? '' : d >= 0; };

/* A canvas that stays sharp, and rests when nobody can see it */
function stage(cv, draw) {
  const c = cv.getContext('2d'); let w = 0, h = 0, seen = false, last = 0;
  const paint = (now) => { const k = Math.min(2, devicePixelRatio || 1); c.setTransform(k, 0, 0, k, 0, 0); if (w && h) draw(c, w, h, calm ? 4 : now / 1000); };
  new ResizeObserver(([e]) => { w = Math.round(e.contentRect.width); h = Math.round(e.contentRect.height); const k = Math.min(2, devicePixelRatio || 1); cv.width = w * k; cv.height = h * k; paint(performance.now()); }).observe(cv);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; }).observe(cv);
  const loop = (now) => { requestAnimationFrame(loop); if (seen && !document.hidden && now - last > (calm ? 900 : 32)) { last = now; paint(now); } }; requestAnimationFrame(loop);
}

/* The terminal at the top */
const box = $('#term'), T = (k) => $(`[data-t=${k}]`, box), tabsM = $$('[data-m]', box), tk = $('.tk', box), ctx = {}; let shown = 'SP500', got = null, made = null, ptr = null, long = true, legend = '';
const lev = () => +T('range').value, liq = () => liquidation(px[shown], lev(), long, market(shown).lev);
async function show(m) {
  const mk = market(m); shown = m; tabsM.forEach((b) => b.setAttribute('aria-pressed', b.dataset.m === m)); got = null; T('id').textContent = m; T('name').textContent = mk.name; T('lev').textContent = `${mk.lev}×`; T('go').href = `https://hyperdash-app.vercel.app/#trade/${m}`; T('asks').textContent = T('bids').textContent = '';
  T('range').max = mk.lev; feed.watch(m); label(); const d = await candles(mk, '4h', 180); if (shown !== m) return; if (!got && !calm) $('canvas', box).animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, easing: 'ease-out' }); got = d; made = model(d.rows, mk.lev, 72); px[m] ??= d.rows.at(-1).c; label();
}
function label() {
  const m = market(shown), p = px[shown] ?? m.px, x = ctx[shown], x1 = lev(), size = +T('size').value.replace(/[^\d.]/g, '') || 0, none = long && x1 === 1;
  tabsM.forEach((b) => { const k = market(b.dataset.m); const e = $('[data-px]', b), v = px[k.id] ?? k.px; e.textContent = num(v, k.dp); tint(e, k.id, v); change($('[data-day]', b), k.id, ''); });
  T('px').textContent = T('mid').textContent = num(p, m.dp); tint(T('px'), shown, p); change(T('day'), shown, ''); if (x) { T('vol').textContent = big(x.vol); T('oi').textContent = big(x.oi); T('fund').textContent = pct(x.fund * 100, 4); }
  px[shown] ??= p; T('x').textContent = `${x1}×`; T('range').style.setProperty('--p', `${(x1 - 1) / (m.lev - 1) * 100}%`); T('liq').textContent = none ? 'None' : num(liq(), m.dp); T('away').textContent = none ? '–' : `${(Math.abs(liq() / p - 1) * 100).toFixed(1)}% ${long ? 'below' : 'above'}`; T('cost').textContent = `$${num(size / x1, 0)}`;
}
function book({ bids, asks }) {
  const m = market(shown), n = 7, side = (r) => { let t = 0; return r.slice(0, n).map(([p, s]) => [p, s * p, t += s * p]); }, a = side(asks), b = side(bids), top = Math.max(a.at(-1)?.[2] || 1, b.at(-1)?.[2] || 1), row = ([p, s, t]) => `<tr style="--f:${(t / top * 100).toFixed(1)}%"><td>${num(p, m.dp)}</td><td>${big(s).slice(1)}</td><td>${big(t).slice(1)}</td></tr>`;
  T('asks').innerHTML = a.map(row).reverse().join(''); T('bids').innerHTML = b.map(row).join(''); T('spread').textContent = a[0] && b[0] ? `Spread ${num(Math.max(0, a[0][0] - b[0][0]), m.dp)}` : '';
}
const feed = new Feed({ onPx: (up) => { Object.assign(px, up); label(); quote(); }, onBook: book, onState: (s) => { T('live').textContent = s === 'live' ? 'Live from Hyperliquid' : 'Sample prices, because Hyperliquid can’t be reached right now'; T('live').dataset.on = s === 'live'; } });
stage($('canvas', box), (c, w, h) => {
  if (!got) return c.clearRect(0, 0, w, h); const m = market(shown); const k = drawChart(c, w, h, { rows: got.rows, g: made, px: px[shown], dp: m.dp, ptr, marks: lev() === 1 && long ? [] : [{ price: liq(), text: `You’d be liquidated at ${num(liq(), m.dp)}`, warn: true }], volume: h < 340 ? 28 : 44 });
  const say = `O ${num(k.o, m.dp)}  H ${num(k.h, m.dp)}  L ${num(k.l, m.dp)}  C ${num(k.c, m.dp)}`; if (say !== legend) T('tip').textContent = legend = say;
});
const plot = $('.plot', box); plot.addEventListener('pointermove', (e) => { const b = plot.getBoundingClientRect(); ptr = { x: e.clientX - b.left, y: e.clientY - b.top }; }); plot.addEventListener('pointerleave', () => { ptr = null; });
tabsM.forEach((b) => b.addEventListener('click', () => show(b.dataset.m))); T('range').addEventListener('input', label); T('size').addEventListener('input', label);
$$('[data-side]', box).forEach((b) => b.addEventListener('click', () => { long = b.dataset.side === 'long'; tk.dataset.long = long; $$('[data-side]', box).forEach((x) => x.setAttribute('aria-pressed', x === b)); label(); }));

/* The markets */
let on = 'SP500'; const q = (k) => $(`[data-q=${k}]`);
const quote = () => { const m = market(on); q('name').textContent = m.name; q('px').textContent = num(px[on] ?? m.px, m.dp); change(q('day'), on); q('lev').textContent = `Up to ${m.lev}× leverage`; };
const words = $$('.words a'); const light = (id) => { on = id; words.forEach((a) => { a.dataset.on = a.dataset.m === id; }); quote(); };
words.forEach((a) => { a.addEventListener('pointerenter', () => light(a.dataset.m)); a.addEventListener('focus', () => light(a.dataset.m)); }); light(on);
$$('.tabs button').forEach((b) => b.addEventListener('click', () => { $$('.tabs button').forEach((x) => x.setAttribute('aria-pressed', x === b)); let first; $$('.words li').forEach((l) => { const ok = b.dataset.c === 'Everything' || l.dataset.c === b.dataset.c; l.dataset.out = !ok; $('a', l).tabIndex = ok ? 0 : -1; if (ok) first ??= $('a', l).dataset.m; }); light(first); }));

/* The price of data */
let bill = 'month', rate = null; const need = $('#need'), p = (k) => $(`[data-p=${k}]`);
function price() {
  const [name, a, save, cred, req, more, rps, , hist, logs] = PLANS[+need.value], ask = !a; need.style.setProperty('--p', `${need.value * 25}%`); need.setAttribute('aria-valuetext', name);
  const now = ask ? 'Ask' : `$${(bill === 'month' ? a : a * 12 - save).toLocaleString('en-US')}`, amount = ask ? 1e9 : bill === 'month' ? a : a * 12 - save; if (rate !== null && now !== p('cost').textContent && !calm) p('cost').animate([{ opacity: 0, translate: `0 ${amount > rate ? 14 : -14}%` }, { opacity: 1, translate: '0 0' }], { duration: 420, easing: 'cubic-bezier(.2,.7,.2,1)' }); rate = amount;
  p('cost').textContent = now; p('cost').dataset.n = p('cost').textContent.length; p('per').textContent = ask ? 'us about Enterprise' : `a ${bill} on ${name}`;
  Object.entries({ req: `${req[0].toUpperCase() + req.slice(1)} order book requests`, cred, more, rps, hist, logs }).forEach(([k, v]) => { p(k).textContent = v; }); p('cta').textContent = ask ? 'Contact us' : 'Get an API key'; p('cta').href = ask ? 'https://hyperdash.com/contact' : 'https://console.hyperdash.com';
}
need.addEventListener('input', price); $$('[data-bill]').forEach((b) => b.addEventListener('click', () => { bill = b.dataset.bill; $$('[data-bill]').forEach((x) => x.setAttribute('aria-pressed', x === b)); price(); })); price();

/* The last thirty days as candles, under the closing words. The newest one keeps moving. */
stage($('.end canvas'), (c, w, h) => {
  c.clearRect(0, 0, w, h); if (!got) return; const n = Math.min(got.rows.length, Math.floor(w / 11)), k = got.rows.slice(-n).map((x) => ({ ...x })), z = k.at(-1); z.c = px[shown]; z.h = Math.max(z.h, z.c); z.l = Math.min(z.l, z.c);
  const lo = Math.min(...k.map((x) => x.l)), hi = Math.max(...k.map((x) => x.h)), Y = (p) => 24 + (hi - p) / (hi - lo) * (h - 60), bw = (w - 40) / n;
  k.forEach((x, i) => { const X = i * bw + bw / 2, up = x.c >= x.o, a = .16 + .5 * (i / n) ** 2, y0 = Y(Math.max(x.o, x.c)), y1 = Y(Math.min(x.o, x.c)), b = bw * .6; c.strokeStyle = c.fillStyle = (up ? 'rgba(46,212,127,' : 'rgba(255,92,108,') + a + ')'; c.lineWidth = 1; c.beginPath(); c.moveTo(X, Y(x.h)); c.lineTo(X, y0); c.moveTo(X, y1); c.lineTo(X, Y(x.l)); c.stroke(); c.fillRect(X - b / 2, y0, b, Math.max(1, y1 - y0)); });
  c.setLineDash([2, 5]); c.strokeStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.moveTo(0, Y(z.c)); c.lineTo(w, Y(z.c)); c.stroke(); c.setLineDash([]);
});

/* Glass buttons catch the light under the pointer */
if (matchMedia('(hover: hover)').matches) addEventListener('pointermove', (e) => { const b = e.target.closest?.('.btn'); if (!b) return; const r = b.getBoundingClientRect(); b.style.setProperty('--mx', `${e.clientX - r.left}px`); b.style.setProperty('--my', `${e.clientY - r.top}px`); }, { passive: true });

/* The menu */
const burger = $('.burger'), menu = $('#menu'), toggle = (open, back) => { burger.setAttribute('aria-expanded', open); menu.dataset.open = open; if (open) $('a', menu).focus(); else if (back) burger.focus(); };
burger.addEventListener('click', () => toggle(burger.getAttribute('aria-expanded') !== 'true', true)); menu.addEventListener('click', (e) => e.target.closest('a') && toggle(false)); addEventListener('keydown', (e) => e.key === 'Escape' && menu.dataset.open === 'true' && toggle(false, true));
$('[data-year]').textContent = new Date().getFullYear();

/* Sections arrive once, a beat apart. Anything passed on the way down is simply there. */
const glass = document.createElement('i'); glass.className = 'glide'; glass.hidden = true; $('.tabbar').prepend(glass);
const parts = $$('.sec .head>*, .words, .tabs, .quote, .lean li, .slab .in>*, .algos section, .price>*, .rows>*, .faq>h2, .faq details, .end>div>*'), tabs = $$('.tabbar a:not(.btn)'); let busy = false;
if (!calm) { root.classList.add('motion'); }
function look() {
  busy = false; const H = innerHeight; let n = 0;
  for (let i = parts.length - 1; i >= 0; i--) { const r = parts[i].getBoundingClientRect(); if (r.top < H * .88) { if (r.bottom > 0) parts[i].style.setProperty('--d', `${Math.min(6, parts.slice(0, i).filter((x) => { const y = x.getBoundingClientRect(); return y.top < H * .88 && !x.classList.contains('here'); }).length) * 70}ms`); n = i; parts[i].classList.add('go'); } }
  parts.filter((x) => x.classList.contains('go')).forEach((x) => x.classList.add('here'));
  for (let i = parts.length - 1; i >= 0; i--) if (parts[i].classList.contains('here')) parts.splice(i, 1);
  let cur = ''; for (const s of $$('main section[id]')) if (s.getBoundingClientRect().top < H * .4) cur = s.id;
  const at = tabs.find((a) => a.hash === `#${cur}`); if (at && at.offsetWidth) { const l = at.offsetLeft, was = glass.hidden ? null : glass.offsetLeft; glass.dataset.go = was === null ? 'set' : l > was ? 'right' : 'left'; glass.hidden = false; glass.style.left = `${l}px`; glass.style.right = `${glass.parentElement.clientWidth - l - at.offsetWidth}px`; } else glass.hidden = true;
  tabs.forEach((a) => { const hit = a.hash === `#${cur}`; a.classList.toggle('on', hit); hit ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current'); });
}
const ask = () => { if (!busy) { busy = true; requestAnimationFrame(look); } }; addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); look();
const ready = () => root.classList.add('ready'); Promise.all([document.fonts.ready, new Promise((r) => document.readyState === 'complete' ? r() : addEventListener('load', r))]).then(() => setTimeout(ready, 120)); setTimeout(ready, 4000);
feed.start(); show('SP500'); contexts().then((all) => { for (const [m, c] of Object.entries(all)) { day[m] = c.prev; px[m] = c.px; ctx[m] = c; } label(); quote(); }).catch(() => {});
