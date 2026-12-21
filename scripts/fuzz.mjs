#!/usr/bin/env node
/**
 * Klikací test: v každé kapitole postupně klikne na tlačítka, přepínače a volby v obsahu stránky
 * a posuvníky nastaví na krajní hodnoty. Hlásí chyby a varování z konzole, které při tom vzniknou.
 * Aplikace musí běžet na http://localhost:5188 (npm run dev) nebo na adrese v BIOLAB_URL.
 *
 * Použití:
 *   node scripts/fuzz.mjs                  všechny kapitoly
 *   node scripts/fuzz.mjs meioza gamety    jen vybrané
 *   node scripts/fuzz.mjs --mobile         na šířce telefonu
 * Na konci vypíše JSON se souhrnem; při chybě skončí kódem 1.
 */
import { base, collectErrors, jobs, launch, pickPages, pool, wholeChapter } from './lib/browser.mjs';

const args = process.argv.slice(2);
const mobile = args.includes('--mobile');
const chapters = pickPages(args.filter((a) => !a.startsWith('--')).flatMap((a) => a.split(',').filter(Boolean)));
const MAX_CLICKS = 160;

const browser = await launch();
const problems = [];
try {
  await pool(chapters, jobs, async (id) => {
    const context = await browser.newContext(mobile ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : { viewport: { width: 1440, height: 1000 } });
    await context.addInitScript(wholeChapter);
    const page = await context.newPage();
    const errors = collectErrors(page);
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
    const overflow = (await page.evaluate(() => document.documentElement.scrollWidth)) - page.viewportSize().width;
    const ok = errors.length === 0 && overflow <= 1;
    if (!ok) problems.push({ id, overflow: overflow > 1 ? overflow : 0, errors: [...new Set(errors)].slice(0, 8) });
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${id}: ${clicked} kliknutí, ${nRanges} posuvníků${errors.length ? `, ${errors.length} chyb` : ''}${overflow > 1 ? `, přetečení ${overflow}px` : ''}`);
    await context.close();
  });
} finally {
  await browser.close();
}
console.log(JSON.stringify({ problems }, null, 1));
process.exit(problems.length ? 1 : 0);
