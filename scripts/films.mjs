#!/usr/bin/env node
/**
 * Projde filmy kapitol obraz po obraze na telefonu (i malém a naležato) a na počítači a zkusí v nich každé tlačítko pokusu.
 * Hlásí chyby z konzole, ovládání, které mezi obrazy uskočí, film, který se i s ovládáním nevejde na obrazovku,
 * popisky mimo obraz nebo přes sebe a „Chci vědět víc“, které neotevře správný oddíl.
 * Aplikace musí běžet na http://localhost:5188 (npm run dev) nebo na adrese v BIOLAB_URL.
 *
 * Použití:
 *   node scripts/films.mjs                 všechny filmy, všechny velikosti
 *   node scripts/films.mjs meioza gamety   jen vybrané
 *   node scripts/films.mjs --modes telefon
 *   BIOLAB_BROWSER=webkit node scripts/films.mjs   v jádru Safari
 */
import { collectErrors, filmPages, jobs, launch, pageUrl, pickPages, pool } from './lib/browser.mjs';

const phone = { isMobile: true, hasTouch: true, reducedMotion: 'reduce' };
const MODES = {
  // tolik místa zbývá pod lištami Safari na běžném a na nejmenším iPhonu, který se ještě prodává použitý
  telefon: { ...phone, viewport: { width: 390, height: 664 } },
  'maly-telefon': { ...phone, viewport: { width: 375, height: 553 }, colorScheme: 'dark' },
  nalezato: { ...phone, viewport: { width: 844, height: 340 } },
  pocitac: { viewport: { width: 1280, height: 720 }, reducedMotion: 'reduce' },
};
const args = process.argv.slice(2);
const at = args.indexOf('--modes');
const modes = at < 0 ? Object.keys(MODES) : args.splice(at, 2)[1].split(',');
const ids = args.length ? pickPages(args).filter((id) => filmPages.includes(id)) : filmPages;

/** Běží v prohlížeči: projde film od začátku do konce a vrátí, co je špatně, a kam vede „Chci vědět víc“ u obrazů. */
async function walk() {
  const $ = (selector) => document.querySelector(selector);
  const stage = $('.bl-film__stage');
  const next = $('[aria-label="Další obraz"]');
  const more = $('.bl-film__more');
  const bars = [...document.querySelectorAll('.bl-film__bars button')];
  const problems = new Set();
  const settle = async () => {
    for (let k = 0; k < 2; k++) await new Promise((r) => requestAnimationFrame(() => setTimeout(r)));
  };

  // popisky, které přečnívají z obrazu nebo leží přes jiný popisek
  const shown = (t) => {
    for (let e = t; e !== stage; e = e.parentElement) if (Number(getComputedStyle(e).opacity) < 0.2) return false;
    return !t.closest('[clip-path]'); // co je oříznuté záměrně (běžící pás písmen), se nepočítá
  };
  const labels = () => {
    const m = stage.getScreenCTM();
    const all = [...stage.querySelectorAll('text')].filter(shown).map((t) => {
      const r = t.getBoundingClientRect();
      return { text: t.textContent, x: (r.left - m.e) / m.a, y: (r.top - m.f) / m.d, r: (r.right - m.e) / m.a, b: (r.bottom - m.f) / m.d };
    });
    const bad = all.filter((l) => l.x < -2 || l.r > 402 || l.y < -1 || l.b > 302).map((l) => `popisek „${l.text}“ přečnívá z obrazu`);
    all.forEach((a, i) => {
      for (const b of all.slice(i + 1)) {
        // písmena bází se smějí dotýkat, celé popisky ne
        if (a.text.length < 2 && b.text.length < 2) continue;
        if (Math.min(a.r, b.r) - Math.max(a.x, b.x) > 2 && Math.min(a.b, b.b) - Math.max(a.y, b.y) > 4) bad.push(`popisky „${a.text}“ a „${b.text}“ leží přes sebe`);
      }
    });
    return bad;
  };

  const places = () => [...document.querySelectorAll('.bl-film__screen, .bl-film__act, .bl-film__controls > *, .bl-film__more')]
    .map((e) => e.getBoundingClientRect()).map((r) => `${Math.round(r.left)}/${Math.round(r.top)}`).join(' ');
  const start = places();
  const inspect = async (name) => {
    await settle();
    for (const label of labels()) problems.add(`${name}: ${label}`);
    const now = places();
    if (now !== start) problems.add(`${name}: ovládání uskočilo\n         ${start}\n         ${now}`);
  };

  const over = Math.round($('.bl-film__bar').getBoundingClientRect().bottom + scrollY - innerHeight);
  if (over > 0) problems.add(`ovládání je ${over} px pod okrajem obrazovky`);
  const wide = document.documentElement.scrollWidth - document.documentElement.clientWidth;
  if (wide > 1) problems.add(`stránka přetéká o ${wide} px do strany`);
  const links = [];
  for (let i = 0; i < bars.length; i++) {
    if (i) next.click();
    await inspect(`obraz ${i + 1}`);
    if (!bars[i].hasAttribute('aria-current')) problems.add(`obraz ${i + 1} se neukázal`);
    links.push(more.href);
    const act = $('.bl-film__act [data-on]');
    for (let tap = 1; act && tap <= 4; tap++) {
      act.click();
      await inspect(`obraz ${i + 1} po ${tap}. klepnutí`);
    }
  }
  next.click();
  await inspect('závěr');
  $('[aria-label="Předchozí obraz"]').click();
  await settle();
  return { problems: [...problems], links };
}

const browser = await launch();

async function watch(id, mode) {
  const context = await browser.newContext(MODES[mode]);
  const page = await context.newPage();
  page.setDefaultTimeout(30000);
  const errors = collectErrors(page);
  await page.goto(pageUrl(id));
  await page.locator('.bl-film__stage').waitFor();
  await page.evaluate(() => document.fonts.ready);
  const { problems, links } = await page.evaluate(walk);

  const sections = links.map((href) => `${id}--${new URL(href).searchParams.get('text')}`);
  const target = sections[sections.length - 1];
  await page.getByRole('link', { name: 'Chci vědět víc' }).click();
  await page.locator('.bl-section').first().waitFor({ state: 'attached' });
  for (const s of new Set(sections)) if (!(await page.locator(`[id="${s}"]`).count())) problems.push(`„Chci vědět víc“ vede na oddíl ${s}, který v kapitole není`);
  await page.waitForFunction((s) => {
    const top = document.getElementById(s)?.getBoundingClientRect().top;
    return top > 0 && top < Math.max(200, innerHeight / 3);
  }, target, { timeout: 8000 }).catch(() => problems.push(`oddíl ${target} není po „Chci vědět víc“ nahoře na obrazovce`));
  // z lišty s obsahem zpátky na stejný obraz (mapa dědičnosti obsah nemá)
  if (id !== 'prehled') {
    await page.locator('.bl-outline__film').click();
    const last = page.getByRole('button', { name: `Obraz ${links.length} z ${links.length}` });
    await last.waitFor();
    if (!(await last.getAttribute('aria-current'))) problems.push('odkaz „Film“ v textu nevede na obraz, kde čtenář skončil');
  }
  await context.close();
  return [...problems, ...new Set(errors)];
}

let failed = 0;
try {
  await pool(modes.flatMap((mode) => ids.map((id) => ({ id, mode }))), jobs, async ({ id, mode }) => {
    let problems = await watch(id, mode).catch((e) => [e.message]);
    // napoprvé mohlo jen dojít spojení nebo čas; chyba v aplikaci se ukáže i podruhé
    if (problems.length) problems = await watch(id, mode).catch((e) => [e.message]);
    if (problems.length) failed++;
    console.log(`${problems.length ? 'FAIL' : 'ok  '} ${id} ${mode}${problems.map((p) => `\n       ${p}`).join('')}`);
  });
} finally {
  await browser.close();
}
console.log(`${ids.length} filmů × ${modes.length} velikostí, ${failed} s chybou`);
process.exit(failed ? 1 : 0);
