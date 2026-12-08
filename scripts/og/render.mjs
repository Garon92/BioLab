// Obrázek pro náhled odkazu (og:image, 1200 × 630) → public/og.png.
// Vyfotí mapu koloběhu z úvodní stránky a vloží ji do karty scripts/og/card.html.
// Potřebuje běžící dev server (npm run dev -- --port 5188) a Chrome.
// Použití: node scripts/og/render.mjs [http://localhost:5188]
import { chromium } from 'playwright-core';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const base = process.argv[2] ?? 'http://localhost:5188';
const browser = await chromium.launch({ channel: 'chrome', headless: true });

// 1) mapa koloběhu (největší SVG na úvodní stránce) ve světlém motivu, dvojnásobné rozlišení
const app = await browser.newPage({ viewport: { width: 1280, height: 1000 }, deviceScaleFactor: 2, colorScheme: 'light', reducedMotion: 'reduce' });
await app.goto(`${base}/#prehled`, { waitUntil: 'load' });
await app.waitForTimeout(1500);
const idx = await app.evaluate(() => {
  let best = 0;
  let area = 0;
  document.querySelectorAll('main svg').forEach((s, i) => {
    const r = s.getBoundingClientRect();
    if (r.width * r.height > area) [area, best] = [r.width * r.height, i];
  });
  return best;
});
const map = app.locator('main svg').nth(idx);
await map.scrollIntoViewIfNeeded();
await app.waitForTimeout(500);
await map.screenshot({ path: join(here, 'cycle.png') });

// 2) karta s textem a mapou
const card = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
await card.goto(`file://${join(here, 'card.html')}`, { waitUntil: 'networkidle' });
await card.evaluate(() => document.fonts.ready);
await card.waitForTimeout(400);
await card.screenshot({ path: join(here, '..', '..', 'public', 'og.png') });
await browser.close();
console.log('public/og.png hotovo');
