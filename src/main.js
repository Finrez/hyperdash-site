import { Feed, candles, contexts, drawField, fieldY, market, model, num, pct } from './engine.js';

const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)], calm = matchMedia('(prefers-reduced-motion: reduce)').matches, root = document.documentElement;
const day = {}, px = {};
const change = (el, m) => { const p = day[m], d = p ? (px[m] / p - 1) * 100 : null; el.textContent = d === null ? '' : `${pct(d)} today`; };

/* A canvas that stays sharp, and rests when nobody can see it */
function stage(cv, draw) {
  const c = cv.getContext('2d'); let w = 0, h = 0, seen = false, last = 0;
  const paint = (now) => { const k = Math.min(2, devicePixelRatio || 1); c.setTransform(k, 0, 0, k, 0, 0); if (w && h) draw(c, w, h, calm ? 4 : now / 1000); };
  new ResizeObserver(([e]) => { w = Math.round(e.contentRect.width); h = Math.round(e.contentRect.height); const k = Math.min(2, devicePixelRatio || 1); cv.width = w * k; cv.height = h * k; paint(performance.now()); }).observe(cv);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; }).observe(cv);
  const loop = (now) => { requestAnimationFrame(loop); if (seen && !document.hidden && now - last > (calm ? 900 : 32)) { last = now; paint(now); } }; requestAnimationFrame(loop);
}

/* The field */
const box = $('#field'), plot = $('.plot', box), tip = $('[data-tip]', box), rest = tip.textContent; let shown = 'SP500', got = null, made = null, rowsFor = 0, born = 0, ptr = null, said = '';
async function show(m) {
  shown = m; $$('[data-m]', box).forEach((b) => b.setAttribute('aria-pressed', b.dataset.m === m)); $$('.pile', box).forEach((p) => { p.hidden = true; });
  const d = await candles(market(m), '4h', 180); if (shown !== m) return;
  got = d; made = null; born = 0; px[m] ??= d.rows.at(-1).c; label(); feed.watch(m);
  $('[data-src]', box).textContent = d.live ? 'Estimated from volume on Hyperliquid over the last 30 days.' : 'Sample prices, because Hyperliquid can’t be reached right now.';
}
const label = () => { $('[data-px]', box).textContent = num(px[shown], market(shown).dp); change($('[data-day]', box), shown); };
const feed = new Feed({ onPx: (up) => { Object.assign(px, up); if (got) label(); quote(); }, onBook() {}, onState() {} });
stage($('canvas', plot), (c, w, h, t) => {
  if (!got) return; const mk = market(shown), rows = Math.round(h / 7), ahead = w < 700 ? .36 : .24;
  if (!made || rowsFor !== rows) { made = model(got.rows, mk.lev, rows); rowsFor = rows; piles(w, h, ahead); }
  born ||= t; const x = calm ? 1 : Math.min(1, (t - born) / 1.7), e = 1 - (1 - x) ** 3, live = { ...got.rows.at(-1), c: px[shown] };
  drawField(c, w, h, { ...made, px: px[shown], k: [...got.rows.slice(0, -1), live] }, { t, reveal: e, amp: e, ahead, ptr, line: w < 700 ? 1.75 : 2.25 });
  if (ptr) { const p = made.lo + (h - 14 - ptr.y) / (h - 48) * (made.hi - made.lo), heat = made.heat(p); c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 1; c.beginPath(); c.moveTo(0, ptr.y); c.lineTo(w, ptr.y); c.stroke(); const s = `At ${num(p, mk.dp)}, ${pct((p / px[shown] - 1) * 100, 1)} from here: ${heat > .75 ? 'a lot of leverage would be liquidated.' : heat > .3 ? 'some leverage would be liquidated.' : 'very little would be liquidated.'}`; if (s !== said) tip.textContent = said = s; }
});
function piles(w, h, ahead) {
  const ys = { above: made.above && fieldY(made, h, made.above.price), below: made.below && fieldY(made, h, made.below.price) }, now = fieldY(made, h, px[shown]);
  for (const el of $$('.pile', box)) { const p = made[el.dataset.pile]; if (!p) { el.hidden = true; continue; } const up = el.dataset.pile === 'above', y = up ? Math.min(ys.above - 8, now - 34) : Math.max(ys.below + 30, now + 58); el.style.top = `${Math.min(h - 8, Math.max(60, y))}px`; $('span', el).textContent = `${num(p.price, market(shown).dp)}, ${pct(p.away * 100, 1)}`; el.hidden = false; el.style.left = `${Math.min(w * (1 - ahead) + 22, w - el.offsetWidth - (w < 560 ? -8 : 8))}px`; }
}
plot.addEventListener('pointermove', (e) => { const b = plot.getBoundingClientRect(); ptr = { x: e.clientX - b.left, y: e.clientY - b.top }; }); plot.addEventListener('pointerleave', () => { ptr = null; tip.textContent = rest; said = ''; });
$$('[data-m]', box).forEach((b) => b.addEventListener('click', () => show(b.dataset.m)));

/* The markets */
let on = 'SP500'; const q = (k) => $(`[data-q=${k}]`);
const quote = () => { const m = market(on); q('name').textContent = m.name; q('px').textContent = num(px[on] ?? m.px, m.dp); change(q('day'), on); q('lev').textContent = `Up to ${m.lev}× leverage`; };
const words = $$('.words a'); const light = (id) => { on = id; words.forEach((a) => { a.dataset.on = a.dataset.m === id; }); quote(); };
words.forEach((a) => { a.addEventListener('pointerenter', () => light(a.dataset.m)); a.addEventListener('focus', () => light(a.dataset.m)); }); light(on);
$$('.tabs button').forEach((b) => b.addEventListener('click', () => { $$('.tabs button').forEach((x) => x.setAttribute('aria-pressed', x === b)); let first; $$('.words li').forEach((l) => { const ok = b.dataset.c === 'Everything' || l.dataset.c === b.dataset.c; l.dataset.out = !ok; $('a', l).tabIndex = ok ? 0 : -1; if (ok) first ??= $('a', l).dataset.m; }); light(first); }));

/* The price of data */
let bill = 'month'; const need = $('#need'), p = (k) => $(`[data-p=${k}]`);
function price() {
  const [name, a, save, cred, req, more, rps, , hist, logs] = PLANS[+need.value], ask = !a; need.style.setProperty('--p', `${need.value * 25}%`); need.setAttribute('aria-valuetext', name);
  p('cost').textContent = ask ? 'Ask' : `$${(bill === 'month' ? a : a * 12 - save).toLocaleString('en-US')}`; p('cost').dataset.n = p('cost').textContent.length; p('per').textContent = ask ? 'us about Enterprise' : `a ${bill} on ${name}`;
  Object.entries({ req: `${req[0].toUpperCase() + req.slice(1)} order book requests`, cred, more, rps, hist, logs }).forEach(([k, v]) => { p(k).textContent = v; }); p('cta').textContent = ask ? 'Contact us' : 'Get an API key'; p('cta').href = ask ? 'https://hyperdash.com/contact' : 'https://console.hyperdash.com';
}
need.addEventListener('input', price); $$('[data-bill]').forEach((b) => b.addEventListener('click', () => { bill = b.dataset.bill; $$('[data-bill]').forEach((x) => x.setAttribute('aria-pressed', x === b)); price(); })); price();

/* The last thirty days as candles, under the closing words. The newest one keeps moving. */
stage($('.end canvas'), (c, w, h) => {
  c.clearRect(0, 0, w, h); if (!got) return; const n = Math.min(got.rows.length, Math.floor(w / 11)), k = got.rows.slice(-n).map((x) => ({ ...x })), z = k.at(-1); z.c = px[shown]; z.h = Math.max(z.h, z.c); z.l = Math.min(z.l, z.c);
  const lo = Math.min(...k.map((x) => x.l)), hi = Math.max(...k.map((x) => x.h)), Y = (p) => 24 + (hi - p) / (hi - lo) * (h - 60), bw = (w - 40) / n;
  k.forEach((x, i) => { const X = i * bw + bw / 2, up = x.c >= x.o, a = .16 + .5 * (i / n) ** 2, y0 = Y(Math.max(x.o, x.c)), y1 = Y(Math.min(x.o, x.c)), b = bw * .6; c.strokeStyle = c.fillStyle = 'rgba(255,255,255,' + (up ? a : a * .75) + ')'; c.lineWidth = 1; c.beginPath(); c.moveTo(X, Y(x.h)); c.lineTo(X, y0); c.moveTo(X, y1); c.lineTo(X, Y(x.l)); c.stroke(); up ? c.fillRect(X - b / 2, y0, b, Math.max(1, y1 - y0)) : c.strokeRect(X - b / 2, y0, b, Math.max(1, y1 - y0)); });
  c.setLineDash([2, 5]); c.strokeStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.moveTo(0, Y(z.c)); c.lineTo(w, Y(z.c)); c.stroke(); c.setLineDash([]);
});

/* The menu */
const burger = $('.burger'), menu = $('#menu'), toggle = (open, back) => { burger.setAttribute('aria-expanded', open); menu.dataset.open = open; if (open) $('a', menu).focus(); else if (back) burger.focus(); };
burger.addEventListener('click', () => toggle(burger.getAttribute('aria-expanded') !== 'true', true)); menu.addEventListener('click', (e) => e.target.closest('a') && toggle(false)); addEventListener('keydown', (e) => e.key === 'Escape' && menu.dataset.open === 'true' && toggle(false, true));
$('[data-year]').textContent = new Date().getFullYear();

/* Sections arrive once, a beat apart. Anything passed on the way down is simply there. */
const parts = $$('.sec .head>*, .words, .tabs, .quote, .lean li, .slab .in>*, .algos section, .price>*, .rows>*, .faq>h2, .faq details, .end>div>*'), tabs = $$('.tabbar a:not(.btn)'); let busy = false;
if (!calm) { root.classList.add('motion'); }
function look() {
  busy = false; const H = innerHeight; let n = 0;
  for (let i = parts.length - 1; i >= 0; i--) { const r = parts[i].getBoundingClientRect(); if (r.top < H * .88) { if (r.bottom > 0) parts[i].style.setProperty('--d', `${Math.min(6, parts.slice(0, i).filter((x) => { const y = x.getBoundingClientRect(); return y.top < H * .88 && !x.classList.contains('here'); }).length) * 70}ms`); n = i; parts[i].classList.add('go'); } }
  parts.filter((x) => x.classList.contains('go')).forEach((x) => x.classList.add('here'));
  for (let i = parts.length - 1; i >= 0; i--) if (parts[i].classList.contains('here')) parts.splice(i, 1);
  let cur = ''; for (const s of $$('main section[id]')) if (s.getBoundingClientRect().top < H * .4) cur = s.id;
  tabs.forEach((a) => { const hit = a.hash === `#${cur}`; a.classList.toggle('on', hit); hit ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current'); });
}
const ask = () => { if (!busy) { busy = true; requestAnimationFrame(look); } }; addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); look();
const ready = () => root.classList.add('ready'); Promise.all([document.fonts.ready, new Promise((r) => document.readyState === 'complete' ? r() : addEventListener('load', r))]).then(() => setTimeout(ready, 120)); setTimeout(ready, 4000);
feed.start(); show('SP500'); contexts().then((all) => { for (const [m, c] of Object.entries(all)) { day[m] = c.prev; px[m] = c.px; } label(); quote(); }).catch(() => {});
