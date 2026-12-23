#!/usr/bin/env node
/** Navigace v čistém profilu prohlížeče. Vyžaduje npm run dev nebo BIOLAB_URL. */
import assert from 'node:assert/strict';
import { base, launch, numbered, pageUrl, textUrl } from './lib/browser.mjs';

const browser = await launch();
try {
  const page = await browser.newPage({ reducedMotion: 'reduce', colorScheme: 'light' });
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const button = (name) => page.getByRole('button', { name, exact: true });
  const nav = page.getByRole('navigation', { name: 'Hlavní navigace' });
  const menu = button('Otevřít menu');
  const drawer = page.getByRole('dialog', { name: 'Menu' });
  const topics = drawer.getByRole('navigation', { name: 'Kapitoly podle témat' });
  const bookmarks = page.locator('main .bl-bookmark');
  const progress = page.getByRole('progressbar', { name: 'Hotové kapitoly' });
  const search = page.getByRole('combobox', { name: 'Hledat kapitoly a pojmy' });
  // Rozbalená kapitola se pod čtenářem ještě chvíli natahuje, proto se End opakuje.
  const scrollToEnd = async () => {
    for (let k = 0; k < 60; k++) {
      await page.keyboard.press('End');
      await page.waitForTimeout(100);
      if (await page.evaluate(() => window.scrollY + innerHeight >= document.documentElement.scrollHeight - 1)) return;
    }
    throw new Error(`Konec stránky ${page.url()} nejde dosáhnout`);
  };
  /** Právě ukázaný obraz filmu: „Obraz 3 z 7“ */
  const picture = () => page.locator('.bl-film__bars [aria-current]').getAttribute('aria-label');
  const showing = (label) => page.locator('.bl-film__bars').getByRole('button', { name: label }).and(page.locator('[aria-current]')).waitFor();
  const chapter = async (id, text = false) => {
    await page.waitForURL(text ? textUrl(id) : pageUrl(id));
    await page.locator(`article #${id}-title`).waitFor();
    await page.getByRole('dialog').waitFor({ state: 'hidden' });
  };

  await page.goto(`${base}/`);
  await bookmarks.first().waitFor();
  assert.equal(await bookmarks.count(), numbered);
  await page.getByLabel('Filtrovat podle tématu').selectOption('dna');
  assert.equal(await bookmarks.count(), 3);
  await page.locator('main a[href$="/chromozomy/"]').click();
  await chapter('chromozomy');
  // Karta film rovnou pustí. Rozkoukaný film ani první oddíl textu kapitolu za hotovou neoznačí.
  await button('Pauza').click();
  await showing(/^Obraz 1 /);
  await button('Další obraz').click();
  await showing(/^Obraz 2 /);
  const link = await page.getByRole('link', { name: 'Chci vědět víc' }).getAttribute('href');
  await page.getByRole('link', { name: 'Chci vědět víc' }).click();
  await page.waitForURL(new URL(link, page.url()).href);
  await page.locator('section[data-section]:visible').waitFor();
  await scrollToEnd();
  // Zpět i odkaz „Film“ vrátí na stejný obraz
  await page.goBack();
  await showing(/^Obraz 2 /);
  await page.goForward();
  await page.locator('.bl-outline__film').click();
  await showing(/^Obraz 2 /);
  await nav.getByRole('link', { name: 'Kapitoly', exact: true }).click();
  await page.getByLabel('Filtrovat podle tématu').selectOption('dna');
  await bookmarks.first().waitFor();
  assert.equal(await bookmarks.count(), 3);
  assert.equal(await progress.getAttribute('value'), '0');
  for (const name of ['Seznam', 'Mřížka']) {
    await button(name).click();
    assert.equal(await button(name).getAttribute('aria-pressed'), 'true');
  }
  await bookmarks.first().click();
  await button('Vzhled').click();
  await button('Tmavý').click();
  await nav.getByRole('link', { name: /Uložené 1/ }).click();
  await page.waitForURL(pageUrl('ulozene'));
  await page.reload();
  await bookmarks.first().waitFor();
  assert.equal(await bookmarks.count(), 1);
  assert.equal(await page.locator('html').getAttribute('data-theme'), 'dark');
  await page.locator('main a[href$="/meritko/"]').click();
  await chapter('meritko');
  // celý text dočtený do konce se počítá stejně jako dokoukaný film
  await page.goto(textUrl('meritko'));
  await chapter('meritko', true);
  const whole = page.getByRole('switch', { name: 'Celá kapitola' });
  assert.equal(await whole.isChecked(), false);
  await whole.check();
  await page.getByRole('navigation', { name: 'Předchozí a další kapitola' }).waitFor();
  await scrollToEnd();
  await nav.getByRole('link', { name: 'Kapitoly', exact: true }).click();
  assert.equal(await progress.getAttribute('value'), '1');
  await page.reload();
  assert.equal(await progress.getAttribute('value'), '1');
  await page.locator('main header').getByRole('link', { name: 'Pustit 2. film' }).click();
  await chapter('dvousroubovice');
  await button('Pauza').click();
  // klepnutí na obraz jde dál, šipky oběma směry, na konci čeká další film
  await page.locator('.bl-film__stage').click();
  await showing(/^Obraz 2 /);
  await page.keyboard.press('ArrowRight');
  await showing(/^Obraz 3 /);
  await page.keyboard.press('ArrowLeft');
  await showing(/^Obraz 2 /);
  const total = Number((await picture()).split(' ').pop());
  for (let i = 2; i <= total; i++) await page.keyboard.press('ArrowRight');
  await page.locator('.bl-film__next').click();
  await chapter('chromozomy');
  await nav.getByRole('link', { name: 'Kapitoly', exact: true }).click();
  assert.equal(await progress.getAttribute('value'), '2');
  console.log('ok  Přehled, filtr, zobrazení, záložka, vzhled, film, text a pokrok po obnovení');

  await page.keyboard.press('ControlOrMeta+k');
  await search.fill('rodokmen');
  await search.press('Enter');
  await chapter('rodokmen');
  await button('Hledat kapitoly a pojmy').click();
  await search.fill('dvousroubovice');
  await page.getByRole('group', { name: 'Kapitoly' }).getByRole('option', { name: /Dvoušroubovice/ }).click();
  await chapter('dvousroubovice');
  console.log('ok  Vyhledávání klávesnicí i myší bez diakritiky');

  await nav.getByRole('link', { name: 'Koloběh dědičnosti' }).click();
  await chapter('prehled');
  await page.setViewportSize({ width: 390, height: 844 });
  await menu.click();
  await drawer.locator('button:focus').waitFor();
  assert.equal(await nav.getByRole('link', { name: 'Koloběh dědičnosti' }).getAttribute('aria-current'), 'page');
  await page.keyboard.press('Escape');
  await menu.and(page.locator(':focus')).waitFor();
  await menu.click();
  await topics.getByText('Co je DNA', { exact: true }).click();
  await topics.getByRole('link', { name: /Od člověka k DNA/ }).click();
  await chapter('meritko');
  await menu.and(page.locator('[aria-expanded="false"]')).waitFor();
  await menu.click();
  await topics.locator('details[open] [href$="/meritko/"][aria-current="page"]').waitFor();
  await button('Zavřít menu').click();
  await drawer.waitFor({ state: 'hidden' });
  assert.deepEqual(errors, []);
  console.log('ok  Mapa dědičnosti a mobilní nabídka');

  // Staré odkazy s # dostanou novou adresu, i s překlepem ve velikosti písmen.
  await page.goto(`${base}/#CRISPR`);
  await chapter('crispr');
  assert.equal(await page.title(), 'Úpravy genů a CRISPR · BioLab');
  await page.evaluate(() => {
    window.sameDocument = true;
    location.hash = 'rodokmen';
  });
  await chapter('rodokmen');
  await page.goBack();
  await chapter('crispr');
  await page.goForward();
  await chapter('rodokmen');
  // Odkaz mezi kapitolami stránku nenačítá znovu, obnovení stránky ano.
  await page.locator('.bl-brand').click();
  await page.waitForURL(pageUrl('uvod'));
  assert.equal(await page.evaluate(() => window.sameDocument), true);
  assert.equal(await page.title(), 'BioLab – jak se dědí DNA');
  await page.goBack();
  await chapter('rodokmen');
  await page.reload();
  await chapter('rodokmen');
  assert.equal(await page.evaluate(() => window.sameDocument), undefined);
  // Text kapitoly má vlastní adresu a přežije obnovení stránky.
  await page.goto(`${pageUrl('meioza')}?text=tovarna-na-gamety`);
  await page.locator('section[data-section="meioza--tovarna-na-gamety"]:visible').waitFor();
  await page.reload();
  await page.locator('section[data-section="meioza--tovarna-na-gamety"]:visible').waitFor();
  await page.goto(`${base}/#neznama`);
  await page.waitForURL(pageUrl('uvod'));
  await bookmarks.first().waitFor();
  assert.deepEqual(errors, []);
  console.log('ok  Adresy kapitol, staré odkazy, Zpět, Vpřed a obnovení');

  // Přehrávání: hodiny stránky jdou rychleji, takže film doběhne hned.
  const player = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: 390, height: 664 } });
  player.setDefaultTimeout(10000);
  await player.clock.install();
  const press = (name) => player.getByRole('button', { name, exact: true }).click();
  const opened = async (id) => {
    await player.waitForURL(pageUrl(id));
    await player.locator('.bl-film__stage').waitFor();
  };
  const at = () => player.evaluate(() => document.querySelector('.bl-film__bars [aria-current]')?.getAttribute('aria-label') ?? 'závěr');
  const run = async (until) => {
    for (let k = 0; k < 60 && !(await until()); k++) await player.clock.runFor(1500);
  };
  const left = (id) => async () => player.url() !== pageUrl(id);
  await player.goto(`${base}/`);
  await player.getByRole('link', { name: 'Všechny za sebou' }).click();
  await opened('meritko');
  // pauza ani odskok do textu řadu filmů nezruší
  await press('Pauza');
  const still = await at();
  await player.clock.runFor(20000);
  assert.equal(await at(), still);
  await player.getByRole('link', { name: 'Chci vědět víc' }).click();
  await player.locator('.bl-outline__film').click();
  await opened('meritko');
  assert.equal(await at(), still);
  await press('Přehrát');
  await run(left('meritko'));
  await opened('dvousroubovice');
  await player.getByRole('button', { name: 'Pauza', exact: true }).waitFor();
  // film, který si čtenář pustí sám, na konci počká na klepnutí a další se zase rozjede
  await player.goto(`${base}/`);
  await player.locator('main a[href$="/meioza/"]').click();
  await opened('meioza');
  await run(async () => (await at()) === 'závěr');
  await player.clock.runFor(20000);
  await player.getByRole('button', { name: 'Znovu', exact: true }).waitFor();
  await player.locator('.bl-film__next').click();
  await opened('gamety');
  // klepnutí na pojem film zastaví, ať je čas bublinu přečíst
  await player.getByRole('button', { name: 'Pauza', exact: true }).waitFor();
  await player.locator('.bl-film__terms .bl-term').first().click();
  await player.getByRole('button', { name: 'Přehrát', exact: true }).waitFor();
  console.log('ok  Filmy se přehrají jeden za druhým a počkají, když si čtenář něco čte');
} finally {
  await browser.close();
}
