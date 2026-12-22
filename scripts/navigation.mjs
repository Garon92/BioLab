#!/usr/bin/env node
/** Navigace v čistém profilu prohlížeče. Vyžaduje npm run dev nebo BIOLAB_URL. */
import assert from 'node:assert/strict';
import { base, launch, numbered, pageUrl } from './lib/browser.mjs';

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
  const progress = page.getByRole('progressbar', { name: 'Přečtené kapitoly' });
  const search = page.getByRole('combobox', { name: 'Hledat kapitoly a pojmy' });
  const scrollToEnd = async () => {
    await page.keyboard.press('End');
    await page.waitForFunction(() => window.scrollY + innerHeight >= document.documentElement.scrollHeight - 1);
  };
  const chapter = async (id) => {
    await page.waitForURL(pageUrl(id));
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
  // Dočíst první oddíl nestačí k označení celé kapitoly.
  await scrollToEnd();
  await page.goBack();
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
  const whole = page.getByRole('switch', { name: 'Celá kapitola' });
  assert.equal(await whole.isChecked(), false);
  await whole.check();
  await page.getByRole('navigation', { name: 'Předchozí a další kapitola' }).waitFor();
  await scrollToEnd();
  await nav.getByRole('link', { name: 'Kapitoly', exact: true }).click();
  assert.equal(await progress.getAttribute('value'), '1');
  await page.reload();
  assert.equal(await progress.getAttribute('value'), '1');
  await page.locator('main header a[href$="/dvousroubovice/"]').waitFor();
  console.log('ok  Přehled, filtr, zobrazení, záložka, vzhled a pokrok po obnovení');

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
  assert.equal(await menu.getAttribute('aria-expanded'), 'false');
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
  await page.goto(`${base}/#neznama`);
  await page.waitForURL(pageUrl('uvod'));
  await bookmarks.first().waitFor();
  assert.deepEqual(errors, []);
  console.log('ok  Adresy kapitol, staré odkazy, Zpět, Vpřed a obnovení');
} finally {
  await browser.close();
}
