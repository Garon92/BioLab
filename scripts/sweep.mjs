#!/usr/bin/env node
/**
 * Projde všechny kapitoly (nebo jen vybrané) na počítači, tabletu, mobilu a v tmavém režimu,
 * doscrolluje každou stránku až dolů a nahlásí chyby z konzole a vodorovné přetečení.
 * Aplikace musí běžet na http://localhost:5188 (npm run dev) nebo na adrese v BIOLAB_URL.
 *
 * Použití:
 *   node scripts/sweep.mjs                      všechny kapitoly, všechny režimy
 *   node scripts/sweep.mjs meioza gamety        jen vybrané kapitoly
 *   node scripts/sweep.mjs --modes desktop,mobile
 *   node scripts/sweep.mjs --shots .shots/sweep  uloží i snímek horní části každé stránky
 *   BIOLAB_BROWSER=webkit node scripts/sweep.mjs   v jádru Safari
 * Výstup: řádek na každý běh a na konci JSON se souhrnem; při problému skončí kódem 1.
 */
import { mkdirSync } from 'node:fs';
import { base, collectErrors, jobs, launch, pickPages, pool, wholeChapter } from './lib/browser.mjs';

const phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
const MODES = {
  desktop: { viewport: { width: 1440, height: 1000 }, colorScheme: 'light' },
  tablet: { viewport: { width: 768, height: 1024 }, colorScheme: 'light' },
  mobile: { ...phone, colorScheme: 'light' },
  dark: { ...phone, colorScheme: 'dark' },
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
const runs = pickPages(picked).flatMap((id) => modes.map((mode) => ({ id, mode })));
if (shots) mkdirSync(shots, { recursive: true });

const browser = await launch();
const problems = [];

async function visit({ id, mode }) {
  const context = await browser.newContext({ ...MODES[mode], deviceScaleFactor: 1 });
  await context.addInitScript(wholeChapter);
  const page = await context.newPage();
  const errors = collectErrors(page);
  await page.goto(`${base}/#${id}`, { waitUntil: 'load', timeout: 30000 });
  await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(500);
  await page.evaluate(async () => {
    const h = () => document.documentElement.scrollHeight;
    for (let y = 0; y < h(); y += 600) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 80));
    }
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(400);
  // na telefonu se při přetečení rozšíří i innerWidth, proto porovnání se šířkou displeje
  const over = (await page.evaluate(() => document.documentElement.scrollWidth)) - MODES[mode].viewport.width;
  if (shots) await page.screenshot({ path: `${shots}/${id}-${mode}.png` });
  await context.close();
  return { id, mode, overflow: over > 1 ? over : 0, errors };
}

try {
  await pool(runs, jobs, async (run) => {
    let result = await visit(run);
    // napoprvé mohlo jen dojít spojení nebo čas; chyba v aplikaci se ukáže i podruhé
    if (result.errors.length || result.overflow) result = await visit(run);
    const { id, mode, overflow, errors } = result;
    const ok = !errors.length && !overflow;
    if (!ok) problems.push(result);
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${id} ${mode}${overflow ? ` přetečení ${overflow}px` : ''}${errors.length ? ` ${errors.length} chyb` : ''}`);
  });
} finally {
  await browser.close();
}
console.log(JSON.stringify({ runs: runs.length, problems }, null, 1));
process.exit(problems.length ? 1 : 0);
