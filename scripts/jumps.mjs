#!/usr/bin/env node
/**
 * Stabilita ovládání: v každé kapitole klepne dvakrát (tam a zpátky) na každé tlačítko a přepínač, posune každý
 * posuvník, a změří, jestli prvek zůstal pod prstem. Pravidla jsou v docs/CHAPTER_GUIDE.md.
 * Aplikace musí běžet na http://localhost:5188 (npm run dev) nebo na adrese v BIOLAB_URL.
 *
 * Použití:
 *   node scripts/jumps.mjs                     všechny kapitoly na šířce telefonu (390 px)
 *   node scripts/jumps.mjs krizeni gamety      jen vybrané kapitoly
 *   node scripts/jumps.mjs --width 1280        na jiné šířce
 *   node scripts/jumps.mjs --zoom              místo stránky zvětšené okno každé ukázky
 *   node scripts/jumps.mjs --part 1/3          jen každá třetí stránka (ukázka), ať může běžet víc dílů najednou
 *   BIOLAB_BROWSER=webkit node scripts/jumps.mjs   v jádru Safari
 * Výstup: řádek na každou kapitolu (nebo ukázku) a seznam prvků, které se posunuly; při problému skončí kódem 1.
 * Kapitolu, kde se něco posunulo, projde ještě jednou a hlásí jen to, co se posunulo i podruhé.
 */
import { base, jobs, launch, pickPages, pool, wholeChapter } from './lib/browser.mjs';

const args = process.argv.slice(2);
const zoom = args.includes('--zoom');
let width = 390;
let part = [1, 1];
const picked = [];
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--width') width = Number(args[++i]);
  else if (args[i] === '--part') part = args[++i].split('/').map(Number);
  else if (args[i] !== '--zoom') picked.push(...args[i].split(',').filter(Boolean));
}
const pages = pickPages(picked);
const mine = (list) => list.filter((_, i) => i % part[1] === part[0] - 1);
const phone = width < 600;

/** Běží v prohlížeči: projde ovládací prvky uvnitř `root` a vrátí, co se kam posunulo. */
async function probe({ root, limit, tolerance, explain }) {
  const box = document.querySelector(root);
  if (!box) return { count: 0, jumps: [] };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  /** Kde je prvek na obrazovce (x, y) a kde v obsahu (cx, cy), tedy i s odscrollovanou částí všech rodičů. */
  const place = (el) => {
    const r = el.getBoundingClientRect();
    const at = { x: r.left, y: r.top, cx: r.left + scrollX, cy: r.top + scrollY };
    for (let p = el.parentElement; p && p !== document.documentElement && p !== document.body; p = p.parentElement) {
      at.cx += p.scrollLeft;
      at.cy += p.scrollTop;
    }
    return at;
  };
  // tohle stránku přesouvá schválně: skok na písmeno ve slovníčku, „Zpět“ a „Další otázka“ v kvízu
  const turnsPage = (el) => el.closest('nav') || (el.closest('.bl-check') && !el.matches('.bl-check__opt'));
  const usable = (el) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && !el.disabled && getComputedStyle(el).visibility !== 'hidden' && !el.closest('[inert]');
  };
  /** Počká, až se prvek 3 měření po sobě nehne, nejdéle 0,9 s. */
  const settle = async (el) => {
    let last = place(el);
    let calm = 0;
    await wait(120);
    for (let t = 0; t < 16 && calm < 3; t++) {
      await wait(45);
      const now = place(el);
      calm = Math.abs(now.x - last.x) < 0.5 && Math.abs(now.y - last.y) < 0.5 ? calm + 1 : 0;
      last = now;
    }
    return last;
  };
  const setValue = (el, value) => {
    const proto = el instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  };
  // tlačítka nakreslená v SVG (role="button") metodu click() nemají
  const press = (el) => el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));
  const actions = (el) => {
    if (el instanceof HTMLSelectElement) {
      const values = [...el.options].filter((o) => !o.disabled).map((o) => o.value);
      const start = el.value;
      return [...values.filter((v) => v !== start).slice(0, 3), start].map((v) => () => setValue(el, v));
    }
    if (el.type === 'range') {
      const at = (share) => String(Number(el.min) + (Number(el.max) - Number(el.min)) * share);
      return [at(1), at(0), at(0.5)].map((v) => () => setValue(el, v));
    }
    return [() => press(el), () => press(el)];
  };
  const label = (el) =>
    (el.getAttribute('aria-label') || el.labels?.[0]?.textContent || el.textContent || el.id || el.tagName).trim().replace(/\s+/g, ' ').slice(0, 44);
  const where = (el) => el.closest('.bl-figure')?.querySelector('.bl-figure__title')?.textContent.trim().slice(0, 36) ?? '';

  // Při druhém průchodu se u posunu vypíše i příčina: bloky nad prvkem, které změnily výšku (jen ty nejvnitřnější).
  const heights = () => new Map([...document.querySelectorAll('main *, dialog[open] *')].filter((e) => e instanceof HTMLElement).map((e) => [e, e.getBoundingClientRect().height]));
  const causes = (el, old) => {
    const now = heights();
    const changed = (e) => Math.abs((now.get(e) ?? 0) - (old.get(e) ?? 0)) > 2;
    return [...new Set([...old.keys(), ...now.keys()])]
      .filter((e) => changed(e) && !e.contains(el) && !(e.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_PRECEDING) && ![...e.children].some(changed))
      .slice(0, 4)
      .map((e) => `<${e.tagName.toLowerCase()} class="${e.className}"> ${Math.round(old.get(e) ?? 0)}→${Math.round(now.get(e) ?? 0)} px: ${e.textContent.trim().replace(/\s+/g, ' ').slice(0, 90)}`);
  };

  const SELECTOR =
    ':is(button:not(.bl-figure__expand, .bl-term), [role="button"], [role="radio"], [role="switch"], [role="tab"], input:not([type="hidden"]), select)';
  const seen = new WeakSet();
  const names = new Map();
  let count = 0;
  const jumps = [];
  while (count < limit) {
    const el = [...box.querySelectorAll(SELECTOR)].find((e) => {
      if (seen.has(e) || !usable(e) || turnsPage(e) || e.type === 'text' || e.type === 'search') return false;
      // z dlouhých pásů stejných tlačítek (písmena sekvence) stačí vzorek
      const kind = `${e.className}|${where(e)}`;
      if ((names.get(kind) ?? 0) >= 14) return false;
      return true;
    });
    if (!el) break;
    seen.add(el);
    const kind = `${el.className}|${where(el)}`;
    names.set(kind, (names.get(kind) ?? 0) + 1);
    count++;
    const name = label(el);
    const figure = where(el);
    let step = 0;
    for (const act of actions(el)) {
      step++;
      if (!el.isConnected || !usable(el)) break;
      const y = el.getBoundingClientRect().top;
      if (y < 130 || y > innerHeight - 130) {
        // člověk by sem dojel prstem, a tím by skončilo i dorovnávání po předchozím klepnutí
        document.body.dispatchEvent(new WheelEvent('wheel', { bubbles: true }));
        el.scrollIntoView({ block: 'center', behavior: 'instant' });
      }
      await wait(30);
      const before = place(el);
      const old = explain && heights();
      act();
      const after = await settle(el);
      if (!el.isConnected || !usable(el)) continue;
      // Poskočení = prvek se hnul na obrazovce i v obsahu. Když se hnul jen v obsahu, stránka se dorovnala
      // (useKeepInPlace). Když jen na obrazovce, posunula ji aplikace schválně: vysvětlení v kvízu, pás úrovní.
      const moved = (screen, content) => (Math.abs(after[screen] - before[screen]) > tolerance && Math.abs(after[content] - before[content]) > tolerance ? Math.round(after[screen] - before[screen]) : 0);
      const dx = moved('x', 'cx');
      const dy = moved('y', 'cy');
      if (dx || dy) jumps.push({ figure, name, step, dx, dy, why: old ? causes(el, old) : [] });
    }
  }
  return { count, jumps };
}

const browser = await launch();
const problems = [];
let total = 0;

async function open(id) {
  const context = await browser.newContext({
    viewport: { width, height: phone ? 844 : 900 },
    isMobile: phone,
    hasTouch: phone,
    reducedMotion: 'reduce',
  });
  await context.addInitScript(wholeChapter);
  const page = await context.newPage();
  await page.goto(`${base}/#${id}`, { waitUntil: 'load', timeout: 30000 });
  await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {});
  // Safari při změně výšky nad prvkem polohu stránky samo nedorovná, Chrome ano – ať je vidět i tam
  await page.addStyleTag({ content: '* { overflow-anchor: none !important; }' });
  await page.waitForTimeout(500);
  return { context, page };
}

/** Dvakrát stejný výsledek je chyba, jednou jen zpomalený počítač. */
async function check(name, attempt) {
  let result = await attempt(false);
  if (result.jumps.length) {
    const key = (j) => `${j.figure}|${j.name}|${j.step}`;
    const first = new Set(result.jumps.map(key));
    const again = await attempt(true);
    result = { ...again, jumps: again.jumps.filter((j) => first.has(key(j))) };
  }
  total += result.count;
  console.log(`${result.jumps.length ? 'FAIL' : 'ok  '} ${name}: ${result.count} prvků`);
  for (const j of result.jumps) {
    problems.push({ page: name, ...j });
    console.log(`       ${j.figure ? `„${j.figure}“ → ` : ''}${j.name}: ${j.dx}/${j.dy} px (${j.step}. klepnutí)`);
    for (const w of j.why) console.log(`         změnilo výšku: ${w}`);
  }
}

try {
  if (zoom) {
    const titles = await pool(pages, jobs, async (id) => {
      const { context, page } = await open(id);
      const list = await page
        .locator('main .bl-figure__expand:visible')
        .evaluateAll((all) => all.map((e) => e.closest('.bl-figure').querySelector('.bl-figure__title')?.textContent.trim() ?? ''));
      await context.close();
      return list.map((title, i) => ({ id, i, title }));
    });
    await pool(mine(titles.flat()), jobs, ({ id, i, title }) =>
      check(`${id} › ${title}`, async (explain) => {
        const { context, page } = await open(id);
        await page.locator('main .bl-figure__expand:visible').nth(i).evaluate((e) => e.click());
        await page.locator('dialog[open]').waitFor();
        await page.waitForTimeout(300);
        const result = await page.evaluate(probe, { root: 'dialog[open]', limit: 60, tolerance: 4, explain });
        await context.close();
        return result;
      }),
    );
  } else {
    await pool(mine(pages), jobs, (id) =>
      check(id, async (explain) => {
        const { context, page } = await open(id);
        const result = await page.evaluate(probe, { root: 'main article .bl-chapter__body', limit: 220, tolerance: 4, explain });
        await context.close();
        return result;
      }),
    );
  }
} finally {
  await browser.close();
}
console.log(`${total} prvků, ${problems.length} posunů`);
process.exit(problems.length ? 1 : 0);
