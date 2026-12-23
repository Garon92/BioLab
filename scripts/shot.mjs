#!/usr/bin/env node
/**
 * Snímek obrazovky běžící aplikace v headless Chrome (playwright-core + nainstalovaný Google Chrome).
 * Vývojový server musí běžet na http://localhost:5188 (npm run dev).
 *
 * Použití:
 *   node scripts/shot.mjs --hash meioza --text --out x.png
 *   node scripts/shot.mjs --hash meioza --text --out x.png --dark --mobile --full
 *   node scripts/shot.mjs --hash meioza --text --out x.png --click "Další krok" --click "Další krok" --wait 600
 *   node scripts/shot.mjs --hash meioza --text --out x.png --within "figure >> nth=1" --nth 1 --click "Zamíchat"
 *   node scripts/shot.mjs --hash meioza --text --out x.png --fill "Věk otce=45" --selector "figure >> nth=2"
 *   node scripts/shot.mjs --hash meioza --text --out x.png --eval "window.scrollTo(0, 1200)"
 *
 * Volby (akce se provádějí v pořadí, v jakém jsou zadané):
 *   --hash <id>          kapitola (bez #); otevře se její film
 *   --text               místo filmu celý text kapitoly s ukázkami
 *   --out <cesta>        kam uložit PNG (povinné)
 *   --width/--height     velikost okna (výchozí 1440×1000)
 *   --mobile             390×844
 *   --dark               tmavý motiv (prefers-color-scheme: dark)
 *   --reduced            prefers-reduced-motion: reduce
 *   --full               celá stránka
 *   --within <selektor>  další akce hledají jen uvnitř tohoto prvku (např. "figure >> nth=1"); --within page = zpět na celou stránku
 *   --nth <n>            další --click/--hover vezme n-tou shodu (od 0), jinak první
 *   --click <název>      klikne na prvek s tímto přístupným názvem (button, link, radio, switch, checkbox, tab, option)
 *   --click-text <text>  klikne na první prvek obsahující text
 *   --hover <název>      najede myší na prvek s tímto přístupným názvem
 *   --fill <popisek=hodnota>  nastaví pole s tímto popiskem (i posuvník type=range)
 *   --press <klávesa>    stiskne klávesu (např. ArrowRight)
 *   --eval <js>          spustí JavaScript ve stránce
 *   --selector <sel>     vyfotí jen tento prvek (playwright selektor)
 *   --scroll <px>        posune stránku před snímkem
 *   --wait <ms>          čekání po načtení a po každé akci (výchozí 700)
 *   --dpr <n>            hustota pixelů (výchozí 1; 2 = ostřejší detail)
 *   --no-webgl           vypne WebGL (ověření záložního 2D zobrazení)
 * U snímku prvku (--selector) se na mobilu skryje lepivá horní lišta, aby prvek nepřekrývala.
 * Výstup: JSON s cestou, chybami z konzole a informací o vodorovném přetečení stránky.
 * Chyby načítání webových fontů (síť) se nehlásí – nesouvisí s kódem.
 */
import { chromium } from 'playwright-core';

const args = process.argv.slice(2);
const opts = { actions: [], width: 1440, height: 1000, wait: 700 };
let within = null;
let nth = 0;
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  const next = () => args[++i];
  if (a === '--hash') opts.hash = next();
  else if (a === '--text') opts.text = true;
  else if (a === '--out') opts.out = next();
  else if (a === '--width') opts.width = Number(next());
  else if (a === '--height') opts.height = Number(next());
  else if (a === '--mobile') {
    opts.width = 390;
    opts.height = 844;
  } else if (a === '--dark') opts.dark = true;
  else if (a === '--reduced') opts.reduced = true;
  else if (a === '--full') opts.full = true;
  else if (a === '--within') {
    const v = next();
    within = v === 'page' ? null : v;
  } else if (a === '--nth') nth = Number(next());
  else if (a === '--click') {
    opts.actions.push({ kind: 'click', name: next(), within, nth });
    nth = 0;
  } else if (a === '--click-text') opts.actions.push({ kind: 'clickText', text: next(), within });
  else if (a === '--hover') {
    opts.actions.push({ kind: 'hover', name: next(), within, nth });
    nth = 0;
  } else if (a === '--fill') opts.actions.push({ kind: 'fill', spec: next(), within });
  else if (a === '--press') opts.actions.push({ kind: 'press', key: next() });
  else if (a === '--eval') opts.actions.push({ kind: 'eval', code: next() });
  else if (a === '--selector') opts.selector = next();
  else if (a === '--scroll') opts.scroll = Number(next());
  else if (a === '--wait') opts.wait = Number(next());
  else if (a === '--base') opts.base = next();
  else if (a === '--dpr') opts.dpr = Number(next());
  else if (a === '--no-webgl') opts.noWebgl = true;
}
if (!opts.out) {
  console.error('Chybí --out <cesta.png>');
  process.exit(2);
}
const base = opts.base ?? process.env.BIOLAB_URL ?? 'http://localhost:5188';
// starý tvar s # umí aplikace pořád a funguje i u ukázky komponent (#komponenty)
const url = `${base}/${opts.text ? `${opts.hash}/?text` : opts.hash ? `#${opts.hash}` : ''}`;
const ROLES = ['button', 'link', 'radio', 'switch', 'checkbox', 'tab', 'option', 'menuitem'];
const isFontUrl = (u) => /fonts\.(googleapis|gstatic)\.com/.test(u ?? '');

const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: opts.noWebgl ? ['--disable-webgl', '--disable-webgl2', '--disable-3d-apis'] : [],
});
const errors = [];
try {
  const context = await browser.newContext({
    viewport: { width: opts.width, height: opts.height },
    colorScheme: opts.dark ? 'dark' : 'light',
    deviceScaleFactor: opts.dpr || 1,
    reducedMotion: opts.reduced ? 'reduce' : 'no-preference',
  });
  const page = await context.newPage();
  page.on('console', (m) => {
    if (m.type() !== 'error' && m.type() !== 'warning') return;
    if (isFontUrl(m.location()?.url)) return;
    if (/You have Reduced Motion enabled/.test(m.text())) return;
    errors.push(`[${m.type()}] ${m.text()}`.slice(0, 500));
  });
  page.on('pageerror', (e) => errors.push(`[pageerror] ${e.message}`.slice(0, 800)));
  try {
    await page.goto(url, { waitUntil: 'load', timeout: 30000 });
  } catch (e) {
    console.log(JSON.stringify({ ok: false, error: `Nepodařilo se načíst ${url} – běží vývojový server? (${e.message})` }));
    process.exit(1);
  }
  await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {});
  await page.evaluate(() => document.fonts?.ready).catch(() => {});
  await page.waitForTimeout(opts.wait);

  const scopeOf = (sel) => (sel ? page.locator(sel).first() : page);
  const byName = (scope, name) => ROLES.map((r) => scope.getByRole(r, { name })).reduce((acc, l) => acc.or(l));

  for (const act of opts.actions) {
    try {
      const scope = scopeOf(act.within);
      if (act.kind === 'click') await byName(scope, act.name).nth(act.nth).click({ timeout: 4000 });
      else if (act.kind === 'hover') await byName(scope, act.name).nth(act.nth).hover({ timeout: 4000 });
      else if (act.kind === 'clickText') await scope.getByText(act.text).first().click({ timeout: 4000 });
      else if (act.kind === 'press') await page.keyboard.press(act.key);
      else if (act.kind === 'eval') await page.evaluate(act.code);
      else if (act.kind === 'fill') {
        const eq = act.spec.lastIndexOf('=');
        const label = act.spec.slice(0, eq);
        const value = act.spec.slice(eq + 1);
        const field = scope.getByLabel(label).first();
        const type = await field.getAttribute('type', { timeout: 4000 });
        if (type === 'range' || type === 'number') {
          await field.evaluate((el, v) => {
            const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
            setter.call(el, v);
            el.dispatchEvent(new Event('input', { bubbles: true }));
            el.dispatchEvent(new Event('change', { bubbles: true }));
          }, value);
        } else {
          await field.fill(value, { timeout: 4000 });
        }
      }
    } catch (e) {
      errors.push(`[${act.kind}] ${act.name ?? act.text ?? act.spec ?? act.key ?? ''}: ${e.message.split('\n')[0]}`);
    }
    await page.waitForTimeout(opts.wait);
  }
  if (opts.scroll) {
    await page.evaluate((y) => window.scrollTo(0, y), opts.scroll);
    await page.waitForTimeout(300);
  }
  const overflow = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  if (opts.selector) {
    await page.addStyleTag({ content: '.bl-topbar{visibility:hidden!important}.bl-skip{display:none!important}' }).catch(() => {});
    await page.locator(opts.selector).first().screenshot({ path: opts.out, timeout: 20000 });
  } else {
    await page.screenshot({ path: opts.out, fullPage: !!opts.full });
  }
  console.log(
    JSON.stringify({
      ok: true,
      out: opts.out,
      url,
      horizontalOverflow: overflow.scrollWidth > overflow.innerWidth + 1 ? overflow : false,
      errors,
    }),
  );
} finally {
  await browser.close();
}
