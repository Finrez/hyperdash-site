// The terminal's chart, drawn the way the product draws it. Used by the hero and the share video.
import { num } from './engine.js';
export const UP = '#2ed47f', DOWN = '#ff5c6c', WARN = '#ffb224';
/** rows: candles, newest last. g: the liquidation model. marks: [{ price, text, warn }] */
export function drawChart(c, w, h, { rows, g, px, dp, ptr = null, marks = [], show = 1, axis = 66, volume = 44 }) {
  c.clearRect(0, 0, w, h); const W = w - axis, small = W < 500, n = Math.min(rows.length, small ? 56 : 110), k = rows.slice(-n).map((x) => ({ ...x })), z = k.at(-1); z.c = px; z.h = Math.max(z.h, px); z.l = Math.min(z.l, px);
  let lo = Math.min(...k.map((x) => x.l)), hi = Math.max(...k.map((x) => x.h)); for (const m of marks) if (m.price && Math.abs(m.price / px - 1) < .07) { lo = Math.min(lo, m.price); hi = Math.max(hi, m.price); }
  const pad = (hi - lo) * .08; lo -= pad; hi += pad; const H = h - 26, top = 30, bot = H - volume - 12, Y = (p) => top + (hi - p) / (hi - lo) * (bot - top), P = (y) => hi - (y - top) / (bot - top) * (hi - lo), gap = Math.max(3, Math.round(n * .05)), bw = W / (n + gap), mono = "'Geist Mono', monospace";
  const raw = (hi - lo) / 7, mag = 10 ** Math.floor(Math.log10(raw)), st = [1, 2, 5, 10].map((x) => x * mag).find((x) => x >= raw); c.font = `12px ${mono}`; c.lineWidth = 1; c.textAlign = 'left';
  for (let p = Math.ceil(lo / st) * st; p < hi; p += st) { const y = Y(p); if (y < 14 || y > h - 32) continue; c.strokeStyle = 'rgba(255,255,255,.055)'; c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); if (Math.abs(y - Y(px)) > 16) { c.fillStyle = '#a3a3a8'; c.fillText(num(p, st < 1 ? dp : Math.min(dp, 1)), W + 8, y + 4); } }
  for (let r = 0; r < g.rows; r++) { const v = g.now[r], y = Y(g.lo + r * g.step); if (v < .06 || y < 4 || y > bot + 6) continue; const q = Math.min(1, Math.max(0, (v - .4) / .45)), len = v * Math.min(170, W * .2) * show, bh = Math.max(2, Math.min(7, g.step / (hi - lo) * (bot - top) * .6)); c.fillStyle = `rgba(255,${Math.round(255 - q * 77)},${Math.round(255 - q * 219)},${.16 + q * .5})`; c.fillRect(W - len, y - bh / 2, len, bh); }
  const every = Math.ceil(n / (small ? 3 : 7)), vol = Math.max(...k.map((x) => x.v)); c.textAlign = 'center';
  k.forEach((x, i) => { const X = i * bw + bw / 2; if (i % every === Math.floor(every / 2)) { c.strokeStyle = 'rgba(255,255,255,.04)'; c.beginPath(); c.moveTo(X, 0); c.lineTo(X, H); c.stroke(); c.fillStyle = '#a3a3a8'; c.fillText(new Date(x.t).toLocaleString('en-US', { month: 'short', day: 'numeric' }), X, h - 7); } if (i / n > show) return;
    const b = Math.max(1, bw * .64), y0 = Y(Math.max(x.o, x.c)), y1 = Y(Math.min(x.o, x.c)), vh = x.v / vol * volume; c.strokeStyle = c.fillStyle = x.c >= x.o ? UP : DOWN; c.beginPath(); c.moveTo(X, Y(x.h)); c.lineTo(X, Y(x.l)); c.stroke(); c.fillRect(X - b / 2, y0, b, Math.max(1, y1 - y0)); c.globalAlpha = .3; c.fillRect(X - b / 2, H - vh, b, vh); c.globalAlpha = 1; });
  c.setLineDash([2, 5]); c.strokeStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.moveTo(0, Y(px)); c.lineTo(W, Y(px)); c.stroke(); c.setLineDash([]);
  const label = (y, t, bg, fg) => { c.font = `500 12px ${mono}`; c.textAlign = 'left'; c.fillStyle = bg; c.beginPath(); c.roundRect(W + 2, y - 10, axis - 3, 20, 5); c.fill(); c.fillStyle = fg; c.fillText(t, W + 7, y + 4); };
  for (const m of marks) { const y = Y(m.price); if (!m.price || y < 6 || y > h - 30) continue; c.setLineDash([5, 4]); c.strokeStyle = m.warn ? WARN : 'rgba(255,255,255,.55)'; c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); c.setLineDash([]); c.font = '500 12px Figtree, sans-serif'; c.textAlign = 'left'; const tw = c.measureText(m.text).width + 14; c.fillStyle = m.warn ? WARN : '#2a2a2d'; c.beginPath(); c.roundRect(10, y - 10, tw, 20, 5); c.fill(); c.fillStyle = m.warn ? '#1a1000' : '#ededee'; c.fillText(m.text, 17, y + 4.5); }
  label(Y(px), num(px, dp), z.c >= z.o ? UP : DOWN, '#0a0a0b');
  if (!ptr || ptr.x > W) return z;
  c.setLineDash([3, 3]); c.strokeStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.moveTo(0, ptr.y); c.lineTo(W, ptr.y); c.moveTo(ptr.x, 0); c.lineTo(ptr.x, H); c.stroke(); c.setLineDash([]); label(ptr.y, num(P(ptr.y), dp), '#3a3a3e', '#fff');
  return k[Math.min(n - 1, Math.floor(ptr.x / bw))];
}
