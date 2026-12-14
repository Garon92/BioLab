#!/usr/bin/env node
/**
 * Klikací test: v každé kapitole postupně klikne na tlačítka, přepínače a volby v obsahu stránky
 * a posuvníky nastaví na krajní hodnoty. Hlásí chyby a varování z konzole, které při tom vzniknou.
 * Vývojový server musí běžet na http://localhost:5188 (npm run dev).
 *
 * Použití:
 *   node scripts/fuzz.mjs                  všechny kapitoly
 *   node scripts/fuzz.mjs meioza gamety    jen vybrané
 *   node scripts/fuzz.mjs --mobile         na šířce telefonu
 * Na konci vypíše JSON se souhrnem; při chybě skončí kódem 1.
 */
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright-core';

const args = process.argv.slice(2);
const mobile = args.includes('--mobile');
const picked = args.filter((a) => !a.startsWith('--')).flatMap((a) => a.split(',').filter(Boolean));
const base = process.env.BIOLAB_URL ?? 'http://localhost:5188';
const registry = readFileSync(new URL('../src/content/chapters.ts', import.meta.url), 'utf8');
const all = [...registry.matchAll(/^\s+id: '([a-z-]+)',$/gm)].map((m) => m[1]);
const chapters = picked.length ? picked : all;
const unknown = chapters.filter((id) => !all.includes(id));
if (unknown.length) {
  console.error(`Neznámé kapitoly: ${unknown.join(', ')}`);
  process.exit(2);
}
const MAX_CLICKS = 160;
const ignore = (text, url) => /fonts\.(googleapis|gstatic)\.com/.test(url ?? '') || /You have Reduced Motion enabled/.test(text);

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const problems = [];
try {
  for (const id of chapters) {
    const context = await browser.newContext({ viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 1000 } });
    // Projeď celou kapitolu včetně oddílů, které jsou při čtení po částech skryté.
    await context.addInitScript(() => localStorage.setItem('biolab.paged', 'false'));
    const page = await context.newPage();
    const errors = [];
    page.on('console', (m) => {
      if ((m.type() === 'error' || m.type() === 'warning') && !ignore(m.text(), m.location()?.url)) errors.push(`[${m.type()}] ${m.text()}`.slice(0, 300));
    });
    page.on('pageerror', (e) => errors.push(`[pageerror] ${e.message}`.slice(0, 300)));
    await page.goto(`${base}/#${id}`, { waitUntil: 'load', timeout: 30000 });
    await page.waitForTimeout(800);
    // ovládací prvky jen v obsahu kapitoly (ne v postranním panelu ani v pageru), bez odkazů
    const targets = page.locator(
      'main article .bl-chapter__body :is(button:not([disabled], .bl-figure__expand), [role="button"], [role="radio"], [role="switch"], [role="tab"], input[type="checkbox"])',
    );
    const count = Math.min(await targets.count(), MAX_CLICKS);
    let clicked = 0;
    for (let i = 0; i < count; i++) {
      const el = targets.nth(i);
      try {
        if (!(await el.isVisible())) continue;
        await el.scrollIntoViewIfNeeded({ timeout: 1000 });
        await el.click({ timeout: 1000, force: false });
        clicked++;
        await page.waitForTimeout(60);
      } catch {
        /* prvek mezitím zmizel nebo je zakrytý – pokračuj */
      }
    }
    // posuvníky na minimum a maximum
    const ranges = page.locator('main article input[type="range"]');
    const nRanges = await ranges.count();
    for (let i = 0; i < nRanges; i++) {
      const r = ranges.nth(i);
      try {
        await r.evaluate((el) => {
          const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
          for (const v of [el.min, el.max, String((Number(el.min) + Number(el.max)) / 2)]) {
            set.call(el, v);
            el.dispatchEvent(new Event('input', { bubbles: true }));
            el.dispatchEvent(new Event('change', { bubbles: true }));
          }
        });
        await page.waitForTimeout(80);
      } catch {
        /* ignoruj */
      }
    }
    await page.waitForTimeout(1500);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    const ok = errors.length === 0 && overflow <= 1;
    if (!ok) problems.push({ id, overflow: overflow > 1 ? overflow : 0, errors: [...new Set(errors)].slice(0, 8) });
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${id}: ${clicked} kliknutí, ${nRanges} posuvníků${errors.length ? `, ${errors.length} chyb` : ''}${overflow > 1 ? `, přetečení ${overflow}px` : ''}`);
    await context.close();
  }
} finally {
  await browser.close();
}
console.log(JSON.stringify({ problems }, null, 1));
process.exit(problems.length ? 1 : 0);
