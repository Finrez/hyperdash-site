# Hyperdash marketing site, redesigned

A redesign concept by [Finrez](https://finrez.xyz) for [hyperdash.com](https://hyperdash.com). It is not the live site and isn't affiliated with Hyperdash. The product that goes with it is `Finrez/hyperdash-app`.

![The share video](og/og-preview.gif)

**Live preview:** https://hyperdash-site.vercel.app

## The idea

Hyperdash's edge is that it can see where leverage breaks, and its homepage leaves that out of the first screen. Here the first screen is a working piece of the terminal on live prices. Pick a market, choose long or short, move the leverage, and your liquidation price moves on the chart. Amber bars show where everyone else's leverage would break.

The design system, tone and motion come from Command Center: black, white and hairlines, Figtree, glass controls, plain two-beat headlines, and one color saved for whatever needs a person. Green and red show direction, as traders expect, so the saved color is amber and it only ever means liquidation.

**Brand read.** Exact, fast, sure of its data. They're proudest of seeing every wallet, fill and position, and of their algorithms. **Positioning:** calm where competitors flash; lead with what only Hyperdash can see. **Right:** real numbers, big quiet type, a real trading screen. **Wrong:** neon, coins, dashboards as decoration.

**Brand tier: keep, moved onto Command Center's system.** The wordmark and its block are unchanged. Geist Mono stays for figures, BDO Grotesk becomes Figtree, and the light warm gray becomes near-black, which is what their product already uses. No brand board: the direction was given.

**Motion.** The terminal and sections arrive once, a beat apart. Controls answer at once, prices tint when they move, and nothing is counted up or held back. Everything stops for people who ask for reduced motion.

**Composition.** Headline and buttons in one row, then the terminal at full width. Others in the category show a picture of a terminal; this one works.

## What the audit found (Dec 29, 2026)

1. **The homepage doesn't show the difference.** "Trade Smarter" over a dashboard could be any exchange. The liquidation and cohort data comes third.
2. **Text is hard to read.** Gray labels are 2.95:1 on the page background and green figures 2.81:1, where 4.5:1 is the minimum. White on the orange button is 4.09:1, and 3.45:1 on the darker page.
3. **The terminal has no color of its own for danger.** The logo and main button are red-orange, next to the red of shorts, losses and sell orders. Nothing is left to say "you're about to be liquidated."
4. **The order ticket doesn't show a liquidation price** until you're signed in, on markets with up to 50× leverage.
5. **Facts disagree.** The FAQ says 13 order types and the Advanced Execution page shows 15.
6. **FAQ answers are hidden from readers.** Only the first in each group is on the page until you click. The rest are only in the structured data.
7. **Every page shares one preview image,** and the search title never mentions what's different.
8. **Motion can't be paused.** The market ticker, order book and tabs all move with no pause control. There's no skip link.
9. **The market ticker repeats 34 markets four times,** as 136 links.
10. **The contact form requires a company and a Telegram handle,** even for support.
11. **No plain note about leverage risk** on the homepage.

## What's in the redesign

- A live terminal at the top: six markets, candles, order book, and a ticket that shows your liquidation price.
- 23 markets as one big list, with live prices.
- Cohorts on one line, short to the left and long to the right.
- All 15 order types drawn as marks on a line, so you can see how each works.
- Data pricing as one question instead of a five-column table. Monthly or yearly.
- The redesigned terminal, shown as it is: chart, book, trades and positions on one screen.
- FAQ answers in the page, a skip link, reduced motion, a real phone menu and a tab bar.

## What's real

Prices and candles come from Hyperliquid's public API in the visitor's browser, with sample prices if it can't be reached. The liquidation bars are an estimate from volume at common leverage; Hyperdash has the real positions. Cohort totals are from their cohorts page on Dec 29, 2026. Plans, features and answers are from their site. Nothing is invented, and there are no stock or generated images: every picture is drawn from data in code.

**Patterns studied:** Rainbow and Trust Wallet for showing the liquidation price beside the leverage control; Gemini, Coinbase and Public for the category's usual hero, a still picture of a terminal.

## Editing

`src/page.mjs` has the copy, `src/style.css` the styles, `src/main.js` the behavior and `src/chart.js` the chart, and `src/engine.js` the data (shared with the product; change both). Then:

```
node src/build.mjs
```

That writes `index.html`, which is all Vercel serves, with `fonts/`, `img/` and `og/`. To redo the share video, serve this folder on port 4400 and run `node og/render.mjs`.

## Checks

Zero axe violations at 1440, 1024, 390 and 360px (WCAG 2.2 AA and best practice). No layout shift while scrolling. Works with reduced motion and without JavaScript.

## Social preview and launch

The page asks search engines not to list it, because it carries someone else's name. At launch:

1. Replace `https://hyperdash-site.vercel.app` with the real domain: `SITE_URL=https://hyperdash.com node src/build.mjs`.
2. Swap the robots tag for the one in the comment beside it in `src/page.mjs`.
3. Remove the concept strip, the footer credit and the credit in the share video.
4. Confirm the order type count, the uptime figure and the risk wording with Hyperdash.
