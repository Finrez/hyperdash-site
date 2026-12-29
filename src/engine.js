// Market data, the liquidation model and the drawings. Plain JavaScript, shared word for word with Finrez/hyperdash-site.

const API = 'https://api.hyperliquid.xyz/info', WS = 'wss://api.hyperliquid.xyz/ws';

/** id, coin on Hyperliquid, name, class, highest leverage, price on Dec 29, 2026 (the offline fallback), decimals */
export const MARKETS = [
  ['SP500', 'xyz:SP500', 'S&P 500', 'Equities', 50, 7388.4, 1], ['XYZ100', 'xyz:XYZ100', 'XYZ100 index', 'Equities', 30, 27731, 0],
  ['NVDA', 'xyz:NVDA', 'Nvidia', 'Equities', 10, 139.92, 2], ['AAPL', 'xyz:AAPL', 'Apple', 'Equities', 20, 343.13, 2], ['TSLA', 'xyz:TSLA', 'Tesla', 'Equities', 20, 383.53, 2],
  ['GOOGL', 'xyz:GOOGL', 'Alphabet', 'Equities', 20, 285.79, 2], ['META', 'xyz:META', 'Meta', 'Equities', 20, 721.64, 2], ['AMZN', 'xyz:AMZN', 'Amazon', 'Equities', 20, 273.58, 2],
  ['MU', 'xyz:MU', 'Micron', 'Equities', 10, 712.47, 2], ['AMD', 'xyz:AMD', 'AMD', 'Equities', 10, 477.29, 2], ['PLTR', 'xyz:PLTR', 'Palantir', 'Equities', 10, 207.36, 2],
  ['COIN', 'xyz:COIN', 'Coinbase', 'Equities', 10, 96.586, 2], ['HOOD', 'xyz:HOOD', 'Robinhood', 'Equities', 10, 72.373, 2], ['NBIS', 'xyz:NBIS', 'Nebius', 'Equities', 10, 90.689, 2],
  ['GOLD', 'xyz:GOLD', 'Gold', 'Commodities', 25, 3544.4, 1], ['SILVER', 'xyz:SILVER', 'Silver', 'Commodities', 25, 41.158, 3], ['CL', 'xyz:CL', 'Crude oil', 'Commodities', 20, 78.805, 2],
  ['BRENTOIL', 'xyz:BRENTOIL', 'Brent oil', 'Commodities', 20, 87.009, 2], ['EUR', 'xyz:EUR', 'Euro', 'FX', 50, 1.0626, 4],
  ['BTC', 'BTC', 'Bitcoin', 'Crypto', 40, 47927.4, 0], ['ETH', 'ETH', 'Ethereum', 'Crypto', 25, 1533.5, 1], ['HYPE', 'HYPE', 'Hyperliquid', 'Crypto', 10, 64.302, 2], ['SOL', 'SOL', 'Solana', 'Crypto', 20, 58.968, 2],
].map(([id, coin, name, cls, lev, px, dp]) => ({ id, coin, name, cls, lev, px, dp }));
export const market = (id) => MARKETS.find((m) => m.id === id);

export const num = (n, dp = 2) => n.toLocaleString('en-US', { minimumFractionDigits: dp, maximumFractionDigits: dp });
export const big = (n) => n >= 1e9 ? `$${(n / 1e9).toFixed(2)}B` : n >= 1e6 ? `$${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `$${(n / 1e3).toFixed(1)}K` : `$${n.toFixed(0)}`;
export const pct = (n, dp = 2) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n).toFixed(dp)}%`;

/** Where an isolated position is liquidated. Hyperliquid's maintenance margin is half the initial margin at the market's highest leverage. */
export const liquidation = (entry, lev, long, max) => { const m = 1 / (2 * max); return long ? entry * (1 - 1 / lev) / (1 - m) : entry * (1 + 1 / lev) / (1 + m); };

const post = async (body) => { const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(7000) }); if (!r.ok) throw new Error(r.status); return r.json(); };
const MS = { '15m': 9e5, '1h': 36e5, '4h': 144e5, '1d': 864e5 };
const rand = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

/** A made-up history that ends at the fallback price, for when Hyperliquid can't be reached. */
export function sample(m, step = '4h', n = 180) {
  const r = rand([...m.id + step].reduce((a, c) => a * 31 + c.charCodeAt(0), 7)), vol = (m.cls === 'Crypto' ? .011 : m.cls === 'FX' ? .0018 : .0055) * Math.sqrt(MS[step] / MS['4h']), out = [], now = Date.now();
  let p = m.px, drift = 0;
  for (let i = n - 1; i >= 0; i--) {
    drift = drift * .82 + (r() - .5) * vol * .6;
    const c = p, o = p * (1 - drift - (r() - .5) * vol * 1.5);
    out[i] = { t: Math.floor(now / MS[step]) * MS[step] - (n - 1 - i) * MS[step], o, c, h: Math.max(o, c) * (1 + r() * vol * .6), l: Math.min(o, c) * (1 - r() * vol * .6), v: (.4 + r() * r() * 3) * 1e6 / m.px };
    p = o;
  }
  return out;
}
export async function candles(m, step = '4h', n = 180) {
  try {
    const now = Date.now(), raw = await post({ type: 'candleSnapshot', req: { coin: m.coin, interval: step, startTime: now - n * MS[step], endTime: now } });
    if (raw.length < 20) throw new Error('short');
    return { live: true, rows: raw.map((k) => ({ t: k.t, o: +k.o, h: +k.h, l: +k.l, c: +k.c, v: +k.v })) };
  } catch { return { live: false, rows: sample(m, step, n) }; }
}

/** Price, day change, volume, open interest and funding for every market in the list. */
export async function contexts() {
  const all = {};
  const [main, xyz] = await Promise.all([post({ type: 'metaAndAssetCtxs' }), post({ type: 'metaAndAssetCtxs', dex: 'xyz' })]);
  for (const [meta, ctx] of [main, xyz]) meta.universe.forEach((u, i) => { const m = MARKETS.find((k) => k.coin === u.name), c = ctx[i]; if (m) all[m.id] = { px: +c.markPx, prev: +c.prevDayPx, vol: +c.dayNtlVlm, oi: +c.openInterest * +c.markPx, fund: +c.funding }; });
  return all;
}

/** A live connection. Calls back with prices and the order book, and falls back to a gentle made-up tape when there's no line. */
export class Feed {
  constructor({ onPx, onBook, onState }) { Object.assign(this, { onPx, onBook, onState }); this.coin = null; this.ok = false; this.tries = 0; this.mids = Object.fromEntries(MARKETS.map((m) => [m.id, m.px])); }
  start() { this.connect(); this.clock = setInterval(() => this.ok || document.hidden || this.fake(), 900); return this; }
  connect() {
    let ws; try { ws = new WebSocket(WS); } catch { return this.lost(); }
    this.ws = ws;
    ws.onopen = () => { this.tries = 0; this.say({ type: 'allMids' }); this.say({ type: 'allMids', dex: 'xyz' }); if (this.coin) this.say({ type: 'l2Book', coin: this.coin }); this.ping = setInterval(() => ws.readyState === 1 && ws.send('{"method":"ping"}'), 40000); };
    ws.onmessage = ({ data }) => {
      const { channel, data: d } = JSON.parse(data);
      if (channel === 'allMids') { if (!this.ok) { this.ok = true; this.onState('live'); } const up = {}; for (const m of MARKETS) if (d.mids[m.coin]) up[m.id] = this.mids[m.id] = +d.mids[m.coin]; this.onPx(up); }
      if (channel === 'l2Book' && d.coin === this.coin) this.onBook({ bids: d.levels[0].map((x) => [+x.px, +x.sz]), asks: d.levels[1].map((x) => [+x.px, +x.sz]) });
    };
    ws.onclose = () => { clearInterval(this.ping); if (!this.dead) this.lost(); };
  }
  lost() { this.ok = false; this.onState('sample'); if (this.tries++ < 6) this.retry = setTimeout(() => this.connect(), 2500 * this.tries); }
  say(subscription, method = 'subscribe') { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify({ method, subscription })); }
  watch(id) { const coin = market(id).coin; if (coin === this.coin) return; if (this.coin) this.say({ type: 'l2Book', coin: this.coin }, 'unsubscribe'); this.coin = coin; this.say({ type: 'l2Book', coin }); if (!this.ok) this.fake(); }
  fake() {
    const up = {}; for (const m of MARKETS) up[m.id] = this.mids[m.id] = this.mids[m.id] * (1 + (Math.random() - .5) * .0002);
    this.onPx(up);
    const m = MARKETS.find((k) => k.coin === this.coin); if (!m) return;
    const tick = 10 ** -m.dp, p = Math.round(up[m.id] / tick) * tick, side = (s) => Array.from({ length: 20 }, (_, i) => [p + s * tick * (i + (s > 0 ? 1 : 0)), (.2 + Math.random() ** 3 * 4) * 60000 / m.px]);
    this.onBook({ bids: side(-1), asks: side(1) });
  }
  stop() { this.dead = true; clearInterval(this.clock); clearInterval(this.ping); clearTimeout(this.retry); this.ws?.close(); }
}

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const WEIGHT = { 5: .5, 10: 1, 20: 1, 25: .9, 40: .7, 50: .6 };

/** Estimates where leverage breaks. Every candle's volume opens longs and shorts at the leverage people commonly use, each
 *  with its own liquidation price. They pile up at those prices until the market trades through and clears them. */
export function model(k, max, rows = 76) {
  const px = k.at(-1).c, lo0 = Math.min(...k.map((c) => c.l)), hi0 = Math.max(...k.map((c) => c.h)), pad = Math.max((hi0 - lo0) * .16, px * .9 / max);
  const lo = Math.min(lo0 - pad * .5, px - pad), hi = Math.max(hi0 + pad * .5, px + pad), step = (hi - lo) / (rows - 1), row = (p) => (p - lo) / step;
  const D = new Float32Array(k.length * rows), live = new Float32Array(rows), levs = Object.keys(WEIGHT).map(Number).filter((l) => l <= max);
  k.forEach((c, i) => {
    const mid = (c.h + c.l + c.c) / 3, v = c.v * mid;
    for (const l of levs) for (const long of [true, false]) { const r = row(liquidation(mid, l, long, max)); for (let q = Math.max(0, Math.floor(r) - 1); q <= Math.min(rows - 1, Math.floor(r) + 2); q++) live[q] += v * WEIGHT[l] * Math.exp(-((q - r) ** 2) / .9); }
    for (let q = Math.max(0, Math.floor(row(c.l))); q <= Math.min(rows - 1, Math.ceil(row(c.h))); q++) live[q] = 0;
    for (let q = 0; q < rows; q++) { live[q] *= .988; D[i * rows + q] = live[q]; }
  });
  const top = [...D].sort((a, b) => a - b)[Math.floor(D.length * .985)] || 1;
  for (let i = 0; i < D.length; i++) D[i] = Math.min(1.15, D[i] / top) ** .75;
  const now = D.slice(-rows), at = row(px), best = (from, to) => { let b = -1; for (let q = Math.max(0, Math.ceil(from)); q <= Math.min(rows - 1, Math.floor(to)); q++) if (b < 0 || now[q] > now[b]) b = q; return b < 0 || now[b] < .12 ? null : { price: lo + b * step, heat: now[b], away: (lo + b * step) / px - 1 }; };
  return { k, D, now, rows, lo, hi, step, px, above: best(at + 1, rows - 1), below: best(0, at - 1), heat: (p) => now[Math.max(0, Math.min(rows - 1, Math.round(row(p))))] };
}

export const fieldY = (g, h, p) => h - 14 - (p - g.lo) / (g.hi - g.lo) * (h - 48);
/** The field: price levels as hairlines. They rise where leverage has piled up, and turn red where the pile is tallest. */
export function drawField(c, w, h, g, { t = 0, reveal = 1, amp = 1, ahead = .22, ptr = null, line = 2 } = {}) {
  const n = g.k.length, now = w * (1 - ahead), A = Math.min(44, h / g.rows * 4.2), pts = Math.min(n, Math.ceil(now / 5)), extra = Math.ceil(w * ahead / 5), N = pts + extra, X = (i) => i < pts ? i / (pts - 1) * now : now + (i - pts + 1) / extra * (w - now);
  c.clearRect(0, 0, w, h); c.save(); c.beginPath(); c.rect(0, 0, w * reveal, h); c.clip();
  c.lineJoin = 'round'; c.lineWidth = .8;
  const y = new Float32Array(N), v = new Float32Array(N), pick = new Int8Array(N);
  for (let r = 0; r < g.rows; r++) {
    const base = fieldY(g, h, g.lo + r * g.step), near = ptr ? Math.exp(-(((ptr.y - base) / 26) ** 2)) : 0, bucket = Array.from({ length: 11 }, () => []);
    for (let i = 0; i < N; i++) {
      const a = i < pts ? i / (pts - 1) * (n - 1) : n - 1, f = Math.floor(a), q = a - f, d = g.D[f * g.rows + r] * (1 - q) + g.D[Math.min(n - 1, f + 1) * g.rows + r] * q;
      v[i] = d * amp; const x = X(i), lean = near * (ptr ? Math.exp(-(((x - ptr.x) / 90) ** 2)) : 0);
      y[i] = base - v[i] * A * (1 + .1 * Math.sin(x * .021 + r * .7 + t * .7)) - Math.sin(x * .013 + r * .33 + t * .35) * .9 * amp - lean * 5;
      pick[i] = Math.round(smooth(.42, 1, v[i]) * 10); if (i) bucket[pick[i]].push(i);
    }
    bucket.forEach((seg, b) => { if (!seg.length) return; const z = b / 10; c.strokeStyle = `rgba(255,${Math.round(255 - z * 191)},${Math.round(255 - z * 229)},${.26 + z * .6})`; c.beginPath(); for (const i of seg) { if (i === 1 || pick[i - 1] !== b) c.moveTo(X(i - 1), y[i - 1]); c.lineTo(X(i), y[i]); } c.stroke(); });
  }
  // The price, on a dark bed so the hairlines never touch it
  const path = () => { c.beginPath(); g.k.forEach((k, i) => { const x = i / (n - 1) * now, q = fieldY(g, h, k.c); i ? c.lineTo(x, q) : c.moveTo(x, q); }); };
  c.lineWidth = line + 6; c.strokeStyle = '#0a0a0b'; path(); c.stroke(); c.lineWidth = line; c.strokeStyle = '#fff'; path(); c.stroke();
  const py = fieldY(g, h, g.px);
  c.setLineDash([2, 5]); c.lineWidth = 1; c.strokeStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.moveTo(now, py); c.lineTo(w, py); c.stroke(); c.setLineDash([]);
  c.fillStyle = '#0a0a0b'; c.beginPath(); c.arc(now, py, 9, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(now, py, 5, 0, 7); c.fill();
  c.restore();
}

const TAU = Math.PI * 2, rise = (p) => .12 + .88 * p ** 1.3 * (1 - p ** 14);
/** Command Center's ring. Each flare is something you hold, and it burns red as it nears liquidation. */
export function drawRing(c, w, h, R, t, flares, arc = 1, amp = 1) {
  const N = w < 480 ? 360 : 540, LINES = 30, spin = t / 80 * TAU, cx = w / 2, cy = h / 2, hot = new Float32Array(N + 1), tint = new Float32Array(N + 1), x = new Float32Array(N + 1), y = new Float32Array(N + 1);
  c.clearRect(0, 0, w, h);
  for (let i = 0; i <= N; i++) for (const f of flares) { let d = Math.abs(i / N * TAU - f.a); if (d > Math.PI) d = TAU - d; hot[i] += f.heat * Math.exp(-((d / .105) ** 2)); tint[i] += f.heat * (f.red || 0) * Math.exp(-((d / .21) ** 2)); }
  c.globalAlpha = amp;
  if (amp > 0) for (let k = 0; k < LINES; k++) {
    const q = k / (LINES - 1), base = R * (.88 + q * .2), depth = smooth(.02, .8, q), bucket = Array.from({ length: 13 }, () => []), pick = new Int8Array(N + 1);
    for (let i = 0; i <= N; i++) {
      const p = i / N, a = p * TAU, s = a - spin, n = Math.sin(3 * s + k * .12 + t * .14) * .4 + Math.sin(11 * s - k * .2 - t * .2 + 1.7) * .35 + Math.sin(37 * s + k * .55 + t * .36) * .3 + Math.sin(83 * s - k * .9 + t * .56) * .25;
      const r = base + n * R * (.002 + .034 * rise(p)) + hot[i] * q * R * .3 * (.6 + .55 * rise(p)) * (.34 + .66 * Math.abs(n));
      x[i] = cx + Math.sin(a) * r; y[i] = cy - Math.cos(a) * r; pick[i] = Math.round(depth * smooth(.04, 1, tint[i]) * 12); if (i) bucket[pick[i]].push(i);
    }
    c.lineWidth = .7; const aw = .52 - q * .36, ar = .35 + q * .5;
    bucket.forEach((seg, b) => { if (!seg.length) return; const z = b / 12; c.strokeStyle = `rgba(255,${Math.round(255 - z * 191)},${Math.round(255 - z * 229)},${aw + (ar - aw) * z})`; c.beginPath(); for (const i of seg) { if (i === 1 || pick[i - 1] !== b) c.moveTo(x[i - 1], y[i - 1]); c.lineTo(x[i], y[i]); } c.stroke(); });
  }
  c.globalAlpha = 1; c.lineWidth = 1; c.strokeStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.arc(cx, cy, R * .865, -Math.PI / 2, -Math.PI / 2 + arc * TAU); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.22)'; c.beginPath();
  for (let i = 0; i < 180 * arc; i++) { const a = i / 180 * TAU, l = i % 15 ? 3 : 8; c.moveTo(cx + Math.sin(a) * R * .8, cy - Math.cos(a) * R * .8); c.lineTo(cx + Math.sin(a) * (R * .8 - l), cy - Math.cos(a) * (R * .8 - l)); }
  c.stroke();
}

/** Wallets grouped by profit and by size, as Hyperdash showed them on Dec 29, 2026. Money in millions of dollars. */
export const COHORTS = {
  pnl: [['Extremely Profitable', 'Up $1M or more', 401, 1739.40, 2542.58], ['Very Profitable', 'Up $100K to $1M', 1432, 530.09, 668.73], ['Profitable', 'Up to $100K ahead', 82510, 459.91, 324.05], ['Unprofitable', 'Up to $100K behind', 191189, 600.56, 312.11], ['Very Unprofitable', 'Down $100K to $1M', 2867, 664.45, 505.15], ['Rekt', 'Down $1M or more', 455, 926.31, 646.84]],
  size: [['Apex', '$5M or more', 189, 2043.63, 2440.49], ['Whale', '$1M to $5M', 712, 1124.93, 1364.98], ['Large', '$100K to $1M', 4996, 1063.27, 828.42], ['Medium', '$10K to $100K', 19682, 500.05, 267.92]],
};
/** Every order type on Hyperdash's Advanced Execution page, in its own words. */
export const ALGOS = [
  ['Limit', 'Trade at your price', 'Limit'], ['Scale', 'Average into a position', 'Limit'], ['Chase', 'Execute quickly as a maker', 'Limit'], ['Market', 'Execute immediately', 'Market'], ['TWAP', 'Spread a large order over time', 'Market'], ['Swarm', 'Execute large size in seconds', 'Market'],
  ['Stop Market', 'Trigger a market order', 'Conditional'], ['Stop Limit', 'Trigger a limit order', 'Conditional'], ['Take Profit', 'Exit at your target', 'Conditional'], ['Stop Loss', 'Limit your loss', 'Conditional'], ['Trailing Stop', 'Lock in gains as price moves', 'Conditional'],
  ['Chase TWAP', 'TWAP with maker execution', 'Advanced'], ['VWAP', "Track the market's average price", 'Advanced'], ['POV', 'Stay a set share of the market', 'Advanced'], ['Iceberg', 'Work large size at one price', 'Advanced'],
];
/** The Hyperdash wordmark, from their site. The block at the end is its own path so it can be colored. */
export const LOGO = 'M9.65437 15.7805V9.04252H2.7365V15.7805H0V0.219479H2.7365V6.6941H9.65437V0.219479H12.3909V15.7805H9.65437ZM28.796 0.219479L22.9508 10.3813V15.7805H20.2143V10.3813L14.3911 0.219479H17.4341L21.6154 7.41838L25.7311 0.219479H28.796ZM38.5384 0.219479C41.3625 0.219479 42.6541 1.47051 42.6541 4.1701V5.96982C42.6541 8.66941 41.3625 9.92044 38.5384 9.92044H33.5033V15.7805H30.7668V0.219479H38.5384ZM33.5033 7.55007H37.7722C39.3703 7.55007 39.9176 7.04527 39.9176 5.55281V4.58711C39.9176 3.09465 39.3703 2.58985 37.7722 2.58985H33.5033V7.55007ZM55.7483 2.58985H47.5826V6.60631H54.8288V8.95473H47.5826V13.4321H55.7483V15.7805H44.8461V0.219479H55.7483V2.58985ZM58.2412 15.7805V0.219479H66.0567C68.8588 0.219479 70.1724 1.47051 70.1724 4.1701V5.86008C70.1724 8.2524 69.1216 9.50343 66.9324 9.74486L71.5078 15.7805H68.2897L63.6267 9.78875H60.9777V15.7805H58.2412ZM60.9777 7.41838H65.2686C66.8886 7.41838 67.4359 6.93553 67.4359 5.44307V4.58711C67.4359 3.09465 66.8886 2.58985 65.2686 2.58985H60.9777V7.41838ZM81.3118 0.219479C84.114 0.219479 85.4275 1.47051 85.4275 4.1701V11.8519C85.4275 14.5295 84.114 15.7805 81.3118 15.7805H73.4964V0.219479H81.3118ZM82.691 4.58711C82.691 3.09465 82.1437 2.58985 80.5237 2.58985H76.2329V13.4321H80.5237C82.1437 13.4321 82.691 12.9273 82.691 11.4348V4.58711ZM86.6688 15.7805L91.9886 0.219479H95.951L101.293 15.7805H98.4686L97.0894 11.6543H90.8502L89.471 15.7805H86.6688ZM91.6602 9.3059H96.3013L93.9808 2.39232L91.6602 9.3059ZM106.596 16C103.772 16 102.459 14.749 102.459 12.0933C102.459 11.9396 102.459 11.9177 102.48 11.8519L105.195 11.5226V11.6763C105.195 13.1468 105.742 13.6516 107.362 13.6516H110.033C111.631 13.6516 112.179 13.1468 112.179 11.6543V11.2812C112.179 10.0741 111.763 9.72291 110.055 9.48148L106.268 8.93279C103.531 8.53772 102.546 7.59396 102.546 5.31139V3.95062C102.546 1.25103 103.86 0 106.662 0H110.712C113.536 0 114.828 1.25103 114.828 3.90672V4.14815L112.091 4.47737V4.32373C112.091 2.87517 111.544 2.37037 109.946 2.37037H107.472C105.852 2.37037 105.283 2.87517 105.283 4.36763V4.631C105.283 5.86008 105.655 6.16735 107.428 6.43073L111.215 6.97942C113.974 7.37449 114.915 8.31824 114.915 10.6228V12.0713C114.915 14.749 113.624 16 110.799 16H106.596ZM127.484 15.7805V9.04252H120.566V15.7805H117.829V0.219479H120.566V6.6941H127.484V0.219479H130.22V15.7805H127.484Z';
