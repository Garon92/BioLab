#!/usr/bin/env node
/**
 * Projde filmy kapitol na telefonu (i malém a naležato) a na počítači.
 * Hlásí chyby z konzole, video, které se nestáhne nebo má jinou délku, obraz, na který nejde přeskočit, titulky,
 * které nesedí s textem, film, který se s ovládáním nevejde na obrazovku, ovládání, které mezi obrazy uskočí,
 * závěrečnou kartu, která přeteče, a „Chci vědět víc“ nebo „Zkus si to“, které neotevřou správné místo.
 * Aplikace musí běžet na http://localhost:5188 (npm run dev) nebo na adrese v BIOLAB_URL.
 *
 * Použití:
 *   node scripts/films.mjs                 všechny filmy, všechny velikosti
 *   node scripts/films.mjs meioza gamety   jen vybrané
 *   node scripts/films.mjs --modes telefon
 *   BIOLAB_BROWSER=webkit node scripts/films.mjs   v jádru Safari
 */
import { collectErrors, filmPages, films, jobs, launch, pageUrl, pickPages, pool } from './lib/browser.mjs';

const phone = { isMobile: true, hasTouch: true, reducedMotion: 'reduce' };
const MODES = {
  // tolik místa zbývá pod lištami Safari na běžném a na nejmenším iPhonu, který se ještě prodává použitý
  telefon: { ...phone, viewport: { width: 390, height: 664 } },
  'maly-telefon': { ...phone, viewport: { width: 320, height: 553 }, colorScheme: 'dark' },
  nalezato: { ...phone, viewport: { width: 844, height: 340 } },
  pocitac: { viewport: { width: 1280, height: 720 }, reducedMotion: 'reduce' },
};
const args = process.argv.slice(2);
const at = args.indexOf('--modes');
const modes = at < 0 ? Object.keys(MODES) : args.splice(at, 2)[1].split(',');
const ids = args.length ? pickPages(args).filter((id) => filmPages.includes(id)) : filmPages;

/** Běží v prohlížeči: přeskáče film od začátku do konce a vrátí, co je špatně, a kam vede „Chci vědět víc“ u obrazů. */
async function walk({ seconds, scenes }) {
  const $ = (selector) => document.querySelector(selector);
  const video = $('.bl-film__video');
  const next = $('[aria-label="Další obraz"]');
  const more = $('.bl-film__more > :last-child');
  const bars = [...document.querySelectorAll('.bl-film__bars button')];
  const problems = new Set();
  const frame = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r)));
  const until = async (ok, ms) => {
    for (const end = performance.now() + ms; !ok() && performance.now() < end;) await frame();
    return ok();
  };
  if (Math.abs(video.duration - seconds) > 0.4) problems.add(`video trvá ${video.duration.toFixed(1)} s, web čeká ${seconds} s`);
  if (video.videoWidth !== 1920) problems.add(`video je široké ${video.videoWidth} px`);

  const places = () => [...document.querySelectorAll('.bl-film__screen, .bl-film__sound > *, .bl-film__controls > *, .bl-film__more > *')]
    .map((e) => e.getBoundingClientRect()).map((r) => `${Math.round(r.left)}/${Math.round(r.top)}`).join(' ');
  const start = places();
  const steady = (name) => {
    const now = places();
    if (now !== start) problems.add(`${name}: ovládání uskočilo\n         ${start}\n         ${now}`);
  };
  const over = Math.round($('.bl-film__bar').getBoundingClientRect().bottom + scrollY - innerHeight);
  if (over > 0) problems.add(`ovládání je ${over} px pod okrajem obrazovky`);
  const wide = document.documentElement.scrollWidth - document.documentElement.clientWidth;
  if (wide > 1) problems.add(`stránka přetéká o ${wide} px do strany`);
  // obsah karty nebo tlačítka přes jeho okraj (dotyková plocha tlačítek přesahuje schválně)
  const spills = (e) => {
    const box = e.getBoundingClientRect();
    return [...e.querySelectorAll('*')].filter((c) => c.parentElement.getBoundingClientRect().width > 1).map((c) => c.getBoundingClientRect()).some((r) => r.width > 1 && (r.left < box.left - 1 || r.right > box.right + 1 || r.top < box.top - 1 || r.bottom > box.bottom + 1));
  };
  for (const b of document.querySelectorAll('.bl-film__bar .bl-btn')) if (spills(b)) problems.add(`tlačítko „${b.ariaLabel || b.textContent}“ přetéká`);

  // titulky: jedna věta = jeden titulek a žádné dva najednou; poslední přibude, až když soubor dorazí celý (readyState 2)
  $('[aria-label="Titulky"]').click();
  const track = video.textTracks[0];
  if (await until(() => $('.bl-film__video track').readyState > 1, 8000) && track.cues?.length) {
    const cues = [...track.cues];
    const said = scenes.flatMap((s) => s.say).join('|');
    if (cues.map((c) => c.text).join('|') !== said) problems.add('titulky se liší od textu filmu');
    cues.forEach((c, k) => { if (k && c.startTime < cues[k - 1].endTime - 0.35) problems.add(`titulek „${c.text}“ začíná, než skončí předchozí`); });
  } else problems.add('titulky se nenačetly');
  if (track.mode !== 'showing') problems.add('titulky se po zapnutí neukázaly');
  $('[aria-label="Titulky"]').click();

  const links = [more.href];
  for (let i = 1; i < bars.length; i++) {
    next.click();
    if (!(await until(() => bars[i].hasAttribute('aria-current'), 3000))) problems.add(`obraz ${i + 1} se neukázal`);
    if (Math.abs(video.currentTime - scenes[i].at) > 0.2) problems.add(`obraz ${i + 1} skočil na ${video.currentTime.toFixed(1)} s místo ${scenes[i].at} s`);
    steady(`obraz ${i + 1}`);
    links.push(more.href);
  }
  if (!(await until(() => !video.seeking && video.readyState >= 2, 12000))) problems.add('video se po přeskočení nenačetlo');
  next.click();
  await until(() => $('.bl-film__end'), 3000);
  steady('závěr');
  const screen = $('.bl-film__screen').getBoundingClientRect();
  for (const tile of document.querySelectorAll('.bl-film__tile')) {
    const r = tile.getBoundingClientRect();
    if (r.top < screen.top || r.bottom > screen.bottom || r.left < screen.left || r.right > screen.right || spills(tile)) problems.add(`karta „${tile.innerText.trim()}“ se do obrazu nevejde`);
  }
  $('[aria-label="Předchozí obraz"]').click();
  await frame();
  return { problems: [...problems], links };
}

const browser = await launch();

async function watch(id, mode) {
  const context = await browser.newContext(MODES[mode]);
  const page = await context.newPage();
  page.setDefaultTimeout(30000);
  const errors = collectErrors(page);
  await page.goto(pageUrl(id));
  const video = page.locator('.bl-film__video');
  await video.waitFor();
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() => { const v = document.querySelector('.bl-film__video'); return v.readyState >= 1 || v.error; });
  const broken = await video.evaluate((v) => v.error && `video se nestáhlo: ${v.error.message}`);
  if (broken) {
    await context.close();
    return [broken];
  }
  // velké tlačítko film rozjede, klepnutí do obrazu ho zastaví
  await page.getByRole('button', { name: 'Přehrát film' }).click();
  await page.waitForFunction(() => document.querySelector('.bl-film__video').currentTime > 0.4);
  await page.locator('.bl-film__host').click({ position: { x: 20, y: 20 } });
  await page.waitForFunction(() => document.querySelector('.bl-film__video').paused);
  await page.getByRole('button', { name: 'Obraz 1 ' }).click();
  const { problems, links } = await page.evaluate(walk, films[id]);

  const sections = links.map((href) => `${id}--${new URL(href).searchParams.get('text')}`);
  const target = sections[sections.length - 1];
  await page.getByRole('link', { name: 'Chci vědět víc' }).click();
  await page.locator('.bl-section').first().waitFor({ state: 'attached' });
  for (const s of new Set(sections)) if (!(await page.locator(`[id="${s}"]`).count())) problems.push(`„Chci vědět víc“ vede na oddíl ${s}, který v kapitole není`);
  await page.waitForFunction((s) => {
    const top = document.getElementById(s)?.getBoundingClientRect().top;
    return top > 0 && top < Math.max(200, innerHeight / 3);
  }, target, { timeout: 8000 }).catch(() => problems.push(`oddíl ${target} není po „Chci vědět víc“ nahoře na obrazovce`));
  // z lišty s obsahem zpátky na stejné místo filmu (mapa dědičnosti obsah nemá)
  if (id === 'prehled') await page.goBack();
  else await page.locator('.bl-outline__film').click();
  const last = page.getByRole('button', { name: `Obraz ${links.length} z ${links.length}` });
  await last.waitFor();
  if (!(await last.getAttribute('aria-current'))) problems.push('návrat z textu nevede na místo, kde čtenář film opustil');
  // „Zkus si to“ otevře rovnou zvětšenou ukázku, ne odstavce
  await page.getByRole('link', { name: 'Zkus si to' }).first().click();
  await page.locator('dialog.bl-viewer[open] .bl-figure').waitFor({ timeout: 8000 }).catch(() => problems.push('„Zkus si to“ neotevřelo ukázku'));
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
