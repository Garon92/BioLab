#!/usr/bin/env node
/**
 * Projde všechny kapitoly (nebo jen vybrané) v headless Chrome na počítači, tabletu, mobilu a v tmavém režimu,
 * doscrolluje každou stránku až dolů a nahlásí chyby z konzole a vodorovné přetečení.
 * Vývojový server musí běžet na http://localhost:5188 (npm run dev).
 *
 * Použití:
 *   node scripts/sweep.mjs                      všechny kapitoly, všechny režimy
 *   node scripts/sweep.mjs meioza gamety        jen vybrané kapitoly
 *   node scripts/sweep.mjs --modes desktop,mobile
 *   node scripts/sweep.mjs --shots .shots/sweep  uloží i snímek horní části každé stránky
 * Výstup: řádek na každý běh a na konci JSON se souhrnem; při problému skončí kódem 1.
 */
import { readFileSync, mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';

const MODES = {
  desktop: { viewport: { width: 1440, height: 1000 }, colorScheme: 'light' },
  tablet: { viewport: { width: 768, height: 1024 }, colorScheme: 'light' },
  mobile: { viewport: { width: 390, height: 844 }, colorScheme: 'light' },
  dark: { viewport: { width: 390, height: 844 }, colorScheme: 'dark' },
};

const args = process.argv.slice(2);
let modes = Object.keys(MODES);
let shots = null;
const picked = [];
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--modes') modes = args[++i].split(',');
  else if (args[i] === '--shots') shots = args[++i];
  else picked.push(...args[i].split(',').filter(Boolean));
}
const base = process.env.BIOLAB_URL ?? 'http://localhost:5188';
const registry = readFileSync(new URL('../src/content/chapters.ts', import.meta.url), 'utf8');
const all = [...registry.matchAll(/^\s+id: '([a-z-]+)',$/gm)].map((m) => m[1]);
const chapters = picked.length ? picked : all;
const unknown = chapters.filter((id) => !all.includes(id));
if (unknown.length) {
  console.error(`Neznámé kapitoly: ${unknown.join(', ')}`);
  process.exit(2);
}
if (shots) mkdirSync(shots, { recursive: true });

const ignore = (text, url) => /fonts\.(googleapis|gstatic)\.com/.test(url ?? '') || /You have Reduced Motion enabled/.test(text);
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const problems = [];
let runs = 0;
try {
  for (const id of chapters) {
    for (const mode of modes) {
      const context = await browser.newContext({ ...MODES[mode], deviceScaleFactor: 1 });
      // Projeď celou kapitolu včetně oddílů, které jsou při čtení po částech skryté.
      await context.addInitScript(() => localStorage.setItem('biolab.paged', 'false'));
      const page = await context.newPage();
      const errors = [];
      page.on('console', (m) => {
        if ((m.type() === 'error' || m.type() === 'warning') && !ignore(m.text(), m.location()?.url)) errors.push(`[${m.type()}] ${m.text()}`.slice(0, 300));
      });
      page.on('pageerror', (e) => errors.push(`[pageerror] ${e.message}`.slice(0, 300)));
      await page.goto(`${base}/#${id}`, { waitUntil: 'load', timeout: 30000 });
      await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {});
      await page.waitForTimeout(500);
      await page.evaluate(async () => {
        const h = () => document.documentElement.scrollHeight;
        for (let y = 0; y < h(); y += 500) {
          window.scrollTo(0, y);
          await new Promise((r) => setTimeout(r, 150));
        }
        window.scrollTo(0, 0);
      });
      await page.waitForTimeout(400);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      if (shots) await page.screenshot({ path: `${shots}/${id}-${mode}.png` });
      runs++;
      const ok = errors.length === 0 && overflow <= 1;
      if (!ok) problems.push({ id, mode, overflow: overflow > 1 ? overflow : 0, errors });
      console.log(`${ok ? 'ok  ' : 'FAIL'} ${id} ${mode}${overflow > 1 ? ` overflow ${overflow}px` : ''}${errors.length ? ` ${errors.length} errors` : ''}`);
      await context.close();
    }
  }
} finally {
  await browser.close();
}
console.log(JSON.stringify({ runs, problems }, null, 1));
process.exit(problems.length ? 1 : 0);
