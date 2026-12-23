#!/usr/bin/env node
/**
 * BioLab bez internetu: jednou načte úvodní stránku, vypne server a projde filmy i texty všech kapitol, které
 * předtím nikdo neotevřel. Vyžaduje hotový build (dist/), server si spouští vlastní.
 */
import assert from 'node:assert/strict';
import { preview } from 'vite';
import { allPages, collectErrors, filmPages, launch, pageUrl, textUrl, wholeChapter } from './lib/browser.mjs';

const server = await preview({ logLevel: 'error', preview: { port: 0, strictPort: false } });
const base = `http://localhost:${server.httpServer.address().port}`;
const browser = await launch();
try {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', serviceWorkers: 'allow' });
  await context.addInitScript(wholeChapter);
  const page = await context.newPage();
  page.setDefaultTimeout(20000);
  await page.goto(`${base}/`);
  await page.getByRole('heading', { name: 'BioLab i bez internetu' }).waitFor({ timeout: 60000 });

  await new Promise((done) => {
    server.httpServer.close(done);
    server.httpServer.closeAllConnections();
  });
  await assert.rejects(fetch(base), 'Server měl být vypnutý');

  const errors = collectErrors(page);
  page.on('requestfailed', (request) => {
    const reason = request.failure()?.errorText ?? '';
    // přechod na další stránku smí přerušit obrázky, které se ještě načítaly
    if (!/abort|cancel/i.test(reason)) errors.push(`nestaženo: ${request.url().replace(base, '')} (${reason})`);
  });
  for (const id of filmPages) {
    await page.goto(pageUrl(id, base));
    await page.locator('.bl-film__stage').waitFor();
  }
  for (const id of allPages) {
    await page.goto(textUrl(id, base));
    await page.locator(`main [data-chapter-title]`).waitFor();
    await page.locator('.bl-chapter--loading').waitFor({ state: 'detached' });
    assert.equal(await page.getByText('Kapitolu se nepodařilo stáhnout').count(), 0, id);
  }
  // obrázky a česká písma jsou uložené taky
  await page.goto(pageUrl('uvod', base));
  await page.locator('main li img').first().waitFor();
  // karty mimo obrazovku by se jinak načetly až po doscrollování
  await page.evaluate(() => document.querySelectorAll('main img').forEach((img) => (img.loading = 'eager')));
  await page.waitForFunction(() => [...document.querySelectorAll('main img')].every((img) => img.complete && img.naturalWidth > 0));
  assert.ok(await page.evaluate(async () => (await document.fonts.load('16px "Inter Variable"', 'ěščřž')).length > 0), 'Chybí písmo');
  assert.deepEqual(errors, []);
  console.log(`ok  ${filmPages.length} filmů a ${allPages.length} stránek se otevřelo s vypnutým serverem`);
} finally {
  await browser.close();
}
process.exit(0);
