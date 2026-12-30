import { ALGOS, COHORTS, LOGO, MARKETS } from './engine.js';

const APP = 'https://hyperdash-app.vercel.app', HD = 'https://hyperdash.com', URL_ = process.env.SITE_URL || 'https://hyperdash-site.vercel.app';
const TITLE = 'Hyperdash | Trade equities, commodities, FX and crypto', DESC = 'See where leverage breaks before you trade. Live positions, order flow and liquidations across 600+ markets, open 24/7. A redesign concept by Finrez.';
const arrow = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg>';
const logo = (h, id = '') => `<svg class="hd" viewBox="0 0 145 16" height="${h}" width="${(h * 145 / 16).toFixed(1)}" role="img" aria-label="Hyperdash${id}"><path fill="currentColor" fill-rule="evenodd" d="${LOGO}"/><path class="block" d="M133 0h12v16h-12z"/></svg>`;

export const FAQ = [
  ['What is Hyperdash?', 'A platform to trade and research global markets. Hyperdash Trade offers 600+ markets across equities, commodities, FX and crypto. Hyperdash Data provides live and historical market data through an API and MCP server.'],
  ['Are the markets really open 24/7?', 'Yes. Every market on Hyperdash trades continuously, weekends and holidays included.'],
  ['What does it cost to get started?', 'Creating an account is free. Fees are shown on every order before you place it.'],
  ['How do I fund my account?', 'Deposit by bank transfer, card, Apple Pay, Google Pay or PayPal in 34 currencies. You can also transfer crypto from any major chain or exchange.'],
  ['Can I use leverage?', 'Yes. Every market can be traded long or short with leverage, and you set it for each position.'],
  ['Do the algorithms cost extra?', 'No. Every account includes them, and the same algorithms run on every market.'],
  ['What is stealth routing?', 'It sends orders through Hyperdash instead of posting them from your address, so other traders can’t tie the order to your wallet while it works.'],
  ['Where does the data come from?', 'Hyperliquid nodes that Hyperdash operates. They record every fill, position and orderbook level by wallet.'],
  ['What is a cohort?', 'A group of traders sorted by realized profit or by account value. Hyperdash tracks which way each group is positioned.'],
];
/** name, a month, saved by paying yearly, credits a month, order book requests, $ per 1M credits, requests a second, new wallets a day, history, logs */
export const PLANS = [
  ['Hobby', 20, 40, '500K', '100,000', '$40', '10', '100', '90 days', '7 days'], ['Starter', 99, 198, '4M', '800,000', '$24.75', '25', '500', '90 days', '7 days'],
  ['Growth', 499, 998, '30M', '6 million', '$16.63', '100', '3,000', '180 days', '30 days'], ['Scale', 1999, 3998, '150M', '30 million', '$13.33', '200', '10,000', '365 days', '90 days'], ['Enterprise', 0, 0, 'As many as you commit to', 'more than 30 million', 'Volume pricing', 'From 200', 'Custom', 'All of it', 'Custom'],
];
// How each algorithm works through an order: [where, how big]. A fourth of the way in is .25. These are illustrations, not fills.
const run = (n, a = .02, b = .97, s = .5) => Array.from({ length: n }, (_, i) => [a + (b - a) * i / (n - 1), s]), wob = (n, f) => run(n).map(([x], i) => [x, f(i, x)]);
const TICKS = {
  Market: [[.02, 1]], Limit: [[.62, 1]], Scale: [[.2, .45], [.38, .5], [.56, .55], [.74, .6], [.92, .65]], Chase: [[.03, .3], [.06, .5], [.1, .4], [.13, .6]], TWAP: run(24, .02, .97, .42), Swarm: run(26, .02, .11, .5),
  'Stop Market': [[.7, 1, 1]], 'Stop Limit': [[.7, .25, 1], [.75, 1]], 'Take Profit': [[.84, 1, 1]], 'Stop Loss': [[.46, 1, 1]], 'Trailing Stop': [[.9, 1, 1]],
  'Chase TWAP': run(12).flatMap(([x]) => [[x - .008, .22], [x, .42]]), VWAP: wob(24, (i, x) => .2 + .8 * Math.abs(2 * x - 1) ** 1.6), POV: wob(24, (i) => .22 + .6 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * .6))), Iceberg: run(10, .3, .75, .3),
};
const strip = (n) => `<svg viewBox="0 0 1000 40" preserveAspectRatio="none" aria-hidden="true">${TICKS[n].map(([x, s, red], i) => `<path style="--i:${i}"${red ? ' class="wait"' : ''} d="M${(x * 1000).toFixed(0)} ${(20 - s * 17).toFixed(1)}V${(20 + s * 17).toFixed(1)}"/>`).join('')}</svg>`;
const GROUPS = [['Limit', 'At your price'], ['Market', 'At the market'], ['Conditional', 'When something happens'], ['Advanced', 'By a schedule or a share']];
const CLASSES = ['Everything', 'Equities', 'Commodities', 'FX', 'Crypto'];

const ld = { '@context': 'https://schema.org', '@graph': [
  { '@type': 'WebSite', '@id': `${URL_}/#site`, url: URL_, name: 'Hyperdash redesign concept', publisher: { '@type': 'Organization', name: 'Finrez', url: 'https://finrez.xyz' } },
  { '@type': 'WebPage', '@id': `${URL_}/#page`, url: URL_, name: TITLE, description: DESC, isPartOf: { '@id': `${URL_}/#site` }, about: { '@type': 'Organization', name: 'Hyperdash', url: HD, email: 'support@hyperdash.com' }, primaryImageOfPage: { '@type': 'ImageObject', url: `${URL_}/og/og-image.jpg`, width: 1200, height: 630 }, video: { '@type': 'VideoObject', name: 'Hyperdash redesign concept', description: 'A live-style trading chart with liquidation levels.', thumbnailUrl: `${URL_}/og/og-image.jpg`, contentUrl: `${URL_}/og/og-video.mp4`, uploadDate: '2026-12-29', duration: 'PT8S', width: 1200, height: 630 } },
  { '@type': 'FAQPage', mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
] };

export default ({ css, js }) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${TITLE}</title>
<meta name="description" content="${DESC}">
<!-- A concept that carries someone else's name stays out of search. At launch: index, follow, max-image-preview:large, max-video-preview:-1, max-snippet:-1 -->
<meta name="robots" content="noindex, max-image-preview:large">
<link rel="canonical" href="${URL_}/"><meta name="theme-color" content="#0a0a0b">
<meta property="og:type" content="website"><meta property="og:locale" content="en_US"><meta property="og:site_name" content="Hyperdash redesign concept by Finrez"><meta property="og:url" content="${URL_}/"><meta property="og:title" content="${TITLE}"><meta property="og:description" content="${DESC}">
<meta property="og:image" content="${URL_}/og/og-image.jpg"><meta property="og:image:secure_url" content="${URL_}/og/og-image.jpg"><meta property="og:image:type" content="image/jpeg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="A green and red candle chart with amber bars where leverage would be liquidated">
<meta property="og:video" content="${URL_}/og/og-video.mp4"><meta property="og:video:url" content="${URL_}/og/og-video.mp4"><meta property="og:video:secure_url" content="${URL_}/og/og-video.mp4"><meta property="og:video:type" content="video/mp4"><meta property="og:video:width" content="1200"><meta property="og:video:height" content="630">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${TITLE}"><meta name="twitter:description" content="${DESC}"><meta name="twitter:image" content="${URL_}/og/og-image.jpg"><meta name="twitter:image:alt" content="A green and red candle chart with amber bars where leverage would be liquidated">
<link rel="icon" href="favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="apple-touch-icon.png"><link rel="manifest" href="site.webmanifest">
<link rel="preload" href="fonts/figtree-var.woff2" as="font" type="font/woff2" crossorigin>
<script type="application/ld+json">${JSON.stringify(ld)}</script>
<style>${css}</style><script>document.documentElement.className='js'</script>
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<aside class="strip" aria-label="About this page">Redesign concept by <a href="https://finrez.xyz">Finrez</a>. The live site is <a href="${HD}">hyperdash.com</a>.</aside>
<header class="nav"><div class="in">
  <a class="brand" href="#main" aria-label="Hyperdash, top of page">${logo(15)}</a>
  <button class="burger" aria-expanded="false" aria-controls="menu"><span class="sr">Menu</span><i aria-hidden="true"></i></button>
  <nav id="menu" aria-label="Main"><a href="#markets">Markets</a><a href="#cohorts">Cohorts</a><a href="#execution">Execution</a><a href="#data">Data</a><a href="#questions">Questions</a><a href="https://docs.hyperdash.com/data-api/overview">Docs</a></nav>
  <a class="btn quiet" href="${HD}/contact">Contact us</a><a class="btn solid" href="${APP}/#trade/SP500">Open the terminal</a>
</div></header>
<main id="main" tabindex="-1">
  <section class="hero in">
    <div class="intro"><h1><span><span>See what moves the market.</span></span> <span><span>Then trade it.</span></span></h1>
      <div><p>Live positions, order flow and liquidations for 600+ markets. Equities, commodities, FX and crypto trade from one account, 24/7.</p><p class="ctas"><a class="btn solid big" href="${APP}/#trade/SP500">Open the terminal${arrow}</a><a class="btn big" href="#data">Get the data</a></p></div></div>
    <div class="term" id="term" role="group" aria-label="A working piece of the terminal">
      <div class="strip-m" role="group" aria-label="Market">${['SP500', 'BTC', 'GOLD', 'NVDA', 'EUR', 'HYPE'].map((id, i) => { const m = MARKETS.find((x) => x.id === id); return `<button data-m="${id}" aria-pressed="${!i}"><b>${id}</b><span data-px>${m.px.toLocaleString('en-US', { minimumFractionDigits: m.dp })}</span><small>${m.name}</small><em data-day></em></button>`; }).join('')}</div>
      <div class="mk"><p class="mk-n"><b data-t="id">SP500</b><span data-t="name">S&amp;P 500</span><i data-t="lev">50×</i></p><p class="mk-p"><b data-t="px">7,388.4</b><em data-t="day"></em></p><dl><div><dt>24h volume</dt><dd data-t="vol">–</dd></div><div><dt>Open interest</dt><dd data-t="oi">–</dd></div><div><dt>Funding</dt><dd data-t="fund">–</dd></div></dl></div>
      <div class="plot"><p class="tip" data-t="tip" aria-hidden="true"></p><canvas role="img" aria-label="Candle chart with bars along the price scale where leverage would be liquidated"></canvas></div>
      <div class="bk"><p class="bk-h"><b>Order book</b><span data-t="spread"></span></p><table aria-label="Order book"><thead><tr><th>Price</th><th>Size, $</th><th>Total, $</th></tr></thead><tbody data-t="asks"></tbody><tbody class="mid"><tr><td data-t="mid">7,388.4</td><td colspan="2"></td></tr></tbody><tbody data-t="bids"></tbody></table></div>
      <div class="tk" data-long="true"><div class="sides" role="group" aria-label="Direction"><button data-side="long" aria-pressed="true">Long</button><button data-side="short" aria-pressed="false">Short</button></div>
        <label class="fld"><span>Size</span><i>$</i><input data-t="size" inputmode="decimal" value="5000"></label>
        <label class="lv"><span>Leverage <b data-t="x">20×</b></span><input data-t="range" type="range" min="1" max="50" value="20"></label>
        <dl><div class="liq"><dt>Liquidation</dt><dd data-t="liq">–</dd></div><div><dt>Distance</dt><dd data-t="away">–</dd></div><div><dt>Uses</dt><dd data-t="cost">$250</dd></div></dl>
        <a class="btn go big" data-t="go" href="${APP}/#trade/SP500">Trade it on paper</a></div>
      <p class="src"><span data-t="live">Connecting to Hyperliquid</span><span>Amber bars show where leverage would be liquidated, estimated from volume.</span></p>
    </div>
  </section>

  <section class="sec in" id="markets"><div class="head"><h2>One account. Every market.</h2><p>They all trade around the clock, so Sunday night counts too.</p></div>
    <div class="tabs" role="group" aria-label="Kind of market">${CLASSES.map((c, i) => `<button data-c="${c}" aria-pressed="${!i}">${c}</button>`).join('')}</div>
    <ul class="words">${MARKETS.map((m, i) => `<li data-c="${m.cls}" style="--i:${i}"><a href="${APP}/#trade/${m.id}" data-m="${m.id}"><span>${m.name}</span></a></li>`).join('')}</ul>
    <p class="quote" aria-live="off"><b data-q="name">S&amp;P 500</b><span data-q="px">7,388.4</span><span data-q="day"></span><span data-q="lev">Up to 50× leverage</span></p>
    <p class="fine">${MARKETS.length} of 600+ markets.</p></section>

  <section class="sec in" id="cohorts"><div class="head"><h2>See which way the winners lean.</h2><p>Every wallet, grouped by what it has made or lost. On December 29, the two most profitable groups had more money short. Everyone else was long.</p></div>
    <div class="lean"><p class="lean-h" aria-hidden="true"><span>Short</span><b>Even</b><span>Long</span></p><ul>${COHORTS.pnl.map(([n, w, c, l, s], i) => { const e = (l / (l + s) - .5) * 200, L = e >= 0; return `<li style="--i:${i}"><div><h3>${n}</h3><p>${c.toLocaleString('en-US')} wallets, ${w[0].toLowerCase() + w.slice(1)}</p></div><i aria-hidden="true"><em data-long="${L}" style="${L ? 'left' : 'right'}:50%;width:${Math.abs(e).toFixed(1)}%"></em></i><b>${(50 + Math.abs(e) / 2).toFixed(0)}% ${L ? 'long' : 'short'}</b></li>`; }).join('')}</ul></div>
    <p class="fine">Totals from Hyperdash’s cohorts page, December 29, 2026. <a href="${APP}/#cohorts">See them in the terminal</a>.</p></section>

  <section class="slab" id="terminal"><div class="in"><h2>A terminal that warns you first.</h2>
    <p>Chart, order book, trades and positions on one screen, with 15 order types. Green and red show direction. Amber means one thing: a position is close to being liquidated, and the fix is one press away.</p>
    <p class="ctas"><a class="btn dark big" href="${APP}/#trade/BTC">Try it with a paper account${arrow}</a></p>
    <a class="shot" href="${APP}/#trade/BTC" tabindex="-1" aria-hidden="true"><picture><source media="(max-width:560px)" srcset="img/iphone.webp" width="900" height="1840"><img src="img/desk-1200.webp" srcset="img/desk-1200.webp 1200w, img/desk-2400.webp 2400w" sizes="(max-width:1360px) 94vw, 1280px" width="2400" height="1500" alt="" loading="lazy" decoding="async"></picture></a></div></section>

  <section class="sec in" id="execution"><div class="head wide"><h2>Big orders, broken into small ones.</h2><p>Hyperdash algorithms have executed tens of billions of dollars in volume for hundreds of thousands of traders. They come with every account, at no extra cost.</p></div>
    <div class="algos"><p class="algos-h" aria-hidden="true"><span></span><span>You place it</span><span>It’s done</span></p>${GROUPS.map(([g, t]) => `<section><h3>${t}</h3><ul>${ALGOS.filter((a) => a[2] === g).map(([n, d]) => `<li><div><b>${n}</b><span>${d}</span></div>${strip(n)}</li>`).join('')}</ul></section>`).join('')}</div>
    <p class="fine">Each mark is part of the order reaching the market. Dashed marks wait for a price you set. Illustrations, not real fills.</p></section>

  <section class="sec in" id="data"><div class="head"><h2>Every wallet, fill and tick, through one API.</h2><p>Live and historical Hyperliquid data over REST, WebSocket or MCP, so your own AI agent can read it too.</p></div>
    <div class="price"><p class="cost"><b data-p="cost">$20</b><span data-p="per">a month on Hobby</span></p>
      <div class="plan"><div class="pick" role="group" aria-label="Billing"><button data-bill="month" aria-pressed="true">Monthly</button><button data-bill="year" aria-pressed="false">Yearly, 17% off</button></div>
        <label for="need">How much will you ask for?</label><input id="need" type="range" min="0" max="4" step="1" value="0"><p class="ends" aria-hidden="true"><span>Side project</span><span>Trading firm</span></p>
        <dl aria-live="polite">${[['About', 'req'], ['Credits a month', 'cred'], ['Extra credits, per 1M', 'more'], ['Requests a second', 'rps'], ['History', 'hist'], ['Request logs', 'logs']].map(([t, k], i) => `<div><dt>${t}</dt><dd data-p="${k}">${['100,000 order book requests', '500K', '$40', '10', '90 days', '7 days'][i]}</dd></div>`).join('')}</dl>
        <p class="ctas"><a class="btn solid big" data-p="cta" href="https://console.hyperdash.com">Get an API key</a><a class="btn big" href="https://docs.hyperdash.com/data-api/overview">Read the docs</a></p></div></div>
    <div class="rows"><a href="${HD}/products/data/hyperliquid-peering"><h3>Hyperliquid Peering</h3><p>A reserved, whitelisted peer for your own node, with the full mempool and 99.99% uptime. Live the same day.</p><b>$500 a month<span>7-day trial first</span></b></a><a href="${HD}/products/data/enterprise-solutions"><h3>Enterprise Solutions</h3><p>Custom data, dedicated infrastructure and contractual support.</p><b>By contract<span>Talk to the team</span></b></a></div></section>

  <section class="sec in faq" id="questions"><h2>Questions</h2><div>${FAQ.map(([q, a], i) => `<details${i ? '' : ' open'}><summary>${q}</summary><p>${a}</p></details>`).join('')}</div></section>

  <section class="end"><canvas aria-hidden="true"></canvas><div class="in"><h2>Start with one market.</h2><p class="ctas"><a class="btn solid big" href="${APP}/#trade/SP500">Open the terminal${arrow}</a><a class="btn big" href="${HD}/contact">Contact us</a></p><p class="mail"><a href="mailto:sales@hyperdash.com">sales@hyperdash.com</a><a href="mailto:support@hyperdash.com">support@hyperdash.com</a></p></div></section>
</main>
<footer class="foot"><div class="in">${logo(13, ' logo')}
  <nav aria-label="Footer"><div><h2>Trade</h2><a href="${HD}/products/trade/advanced-execution">Advanced Execution</a><a href="${HD}/products/trade/custom-layouts">Custom Layouts</a><a href="${HD}/products/trade/global-markets">Global Markets</a><a href="${HD}/products/trade/api">Trading API</a></div><div><h2>Explore</h2><a href="${HD}/products/explore/market-intelligence">Market Intelligence</a><a href="${HD}/products/explore/trader-positioning">Trader Positioning</a><a href="${HD}/products/explore/leaderboard">Leaderboard</a></div><div><h2>Data</h2><a href="${HD}/products/data/api">API</a><a href="${HD}/pricing">Pricing</a><a href="https://docs.hyperdash.com/data-api/overview">Docs</a></div><div><h2>Company</h2><a href="${HD}/learn">Blog</a><a href="${HD}/faq">FAQs</a><a href="${HD}/privacy">Privacy</a><a href="${HD}/terms">Terms</a></div></nav>
  <p>Leverage makes losses bigger as well as gains, and a position can lose all the money behind it.</p><p>© <span data-year>2026</span> Hyperdash. Redesign concept by <a href="https://finrez.xyz">Finrez</a>, not affiliated with Hyperdash.</p></div></footer>
<nav class="tabbar" aria-label="Quick links">${[['markets', 'Markets', 'M3 17l6-7 4 4 8-9'], ['cohorts', 'Cohorts', 'M12 3v18M12 7H5M12 12h8M12 17h4'], ['data', 'Data', 'M4 6h16M4 12h16M4 18h10']].map(([id, t, d]) => `<a href="#${id}"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg><span>${t}</span></a>`).join('')}<a class="btn solid" href="${APP}/#trade/SP500">Terminal</a></nav>
<script type="module">${js}</script>
</body></html>
`;
