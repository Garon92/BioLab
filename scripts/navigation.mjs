#!/usr/bin/env node
/** Navigace v čistém profilu Chrome. Vyžaduje npm run dev nebo BIOLAB_URL. */
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const base = (process.env.BIOLAB_URL ?? 'http://localhost:5188').replace(/\/$/, '');
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const page = await browser.newPage({ reducedMotion: 'reduce', colorScheme: 'light' });
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const button = (name) => page.getByRole('button', { name, exact: true });
  const sidebar = page.locator('#bl-sidebar');
  const menu = button('Otevřít seznam kapitol');
  const bookmarks = page.locator('main .bl-bookmark');
  const search = page.getByRole('combobox', { name: 'Hledat kapitoly a pojmy' });
  const chapter = async (id) => {
    await page.waitForURL(`**/#${id}`);
    await page.locator(`article #${id}-title`).waitFor();
    await page.getByRole('dialog').waitFor({ state: 'hidden' });
  };

  await page.goto(`${base}/`);
  await bookmarks.first().waitFor();
  assert.equal(await bookmarks.count(), 20);
  await page.getByLabel('Filtrovat podle tématu').selectOption('dna');
  assert.equal(await bookmarks.count(), 3);
  await page.locator('main a[href="#chromozomy"]').click();
  await chapter('chromozomy');
  await page.goBack();
  await bookmarks.first().waitFor();
  assert.equal(await bookmarks.count(), 3);
  for (const name of ['Seznam', 'Mřížka']) {
    await button(name).click();
    assert.equal(await button(name).getAttribute('aria-pressed'), 'true');
  }
  await bookmarks.first().click();
  await button('Vzhled').click();
  await button('Tmavý').click();
  await sidebar.locator('[href="#ulozene"]').click();
  await page.waitForURL('**/#ulozene');
  await page.reload();
  await bookmarks.first().waitFor();
  assert.equal(await bookmarks.count(), 1);
  assert.equal(await page.locator('html').getAttribute('data-theme'), 'dark');
  await page.locator('main a[href="#meritko"]').click();
  await chapter('meritko');
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await sidebar.locator('progress[value="1"]').waitFor();
  await page.goto(`${base}/#uvod`);
  await page.reload();
  await sidebar.locator('progress[value="1"]').waitFor();
  await page.locator('main header a[href="#dvousroubovice"]').waitFor();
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

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${base}/#prehled`);
  await chapter('prehled');
  await menu.click();
  await sidebar.locator('a[href="#prehled"]:focus').waitFor();
  await page.keyboard.press('Escape');
  await page.locator('button[aria-controls="bl-sidebar"]:focus').waitFor();
  await menu.click();
  await sidebar.locator('a[href="#meritko"]').click();
  await chapter('meritko');
  assert.equal(await menu.getAttribute('aria-expanded'), 'false');
  assert.deepEqual(errors, []);
  console.log('ok  Mapa dědičnosti a mobilní nabídka');
} finally {
  await browser.close();
}
