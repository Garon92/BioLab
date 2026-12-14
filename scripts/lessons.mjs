#!/usr/bin/env node
/** Průchod kapitolou a slovníčkem v Chrome. Vyžaduje npm run dev nebo BIOLAB_URL. */
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const base = (process.env.BIOLAB_URL ?? 'http://localhost:5188').replace(/\/$/, '');
const button = (root, name) => root.getByRole('button', { name, exact: true });

async function focused(page, target) {
  await target.and(page.locator(':focus')).waitFor();
  const box = await target.boundingBox();
  assert.ok(box && box.y >= 0 && box.y < page.viewportSize().height, 'Začátek cíle je mimo obrazovku');
}

async function examples(page, shortcuts) {
  const menu = button(shortcuts, 'Ukázky');
  const list = shortcuts.getByRole('list');
  await menu.click();
  await list.waitFor();
  assert.equal(await list.getByRole('button').count(), await page.getByRole('figure').count());
  await page.keyboard.press('Tab');
  await page.keyboard.press('Escape');
  await list.waitFor({ state: 'hidden' });
  await focused(page, menu);

  await menu.click();
  await list.getByRole('button', { name: /Postav druhé vlákno/ }).click();
  await focused(page, page.getByRole('figure', { name: 'Postav druhé vlákno' }));
  assert.equal(await menu.getAttribute('aria-expanded'), 'false');

  // Název prvního panelu se liší podle dostupnosti WebGL.
  await menu.click();
  await list.getByRole('button', { name: /Dvoušroubovice/ }).click();
  const panel = page.getByRole('figure', { name: /Dvoušroubovice/ });
  await focused(page, panel);
  const slider = panel.getByRole('slider', { name: 'Rozplést' });
  const expand = button(panel, 'Zvětšit ukázku');
  await slider.fill('35');
  await expand.click();
  const viewer = page.getByRole('dialog', { name: /Dvoušroubovice/ });
  await focused(page, button(viewer, 'Zavřít zvětšenou ukázku'));
  assert.ok(await viewer.evaluate((el) => el.scrollWidth <= el.clientWidth), 'Ukázka přetéká do strany');
  const expandedSlider = viewer.getByRole('slider', { name: 'Rozplést' });
  assert.equal(await expandedSlider.inputValue(), '35');
  await expandedSlider.fill('65');
  await page.keyboard.press('Escape');
  await viewer.waitFor({ state: 'hidden' });
  await focused(page, expand);
  assert.equal(await slider.inputValue(), '65');
}

async function selfCheck(page, shortcuts) {
  await button(shortcuts, 'Shrnutí').click();
  await focused(page, page.getByRole('heading', { name: 'Shrnutí', exact: true }));
  await button(shortcuts, 'Kvíz').click();
  await focused(page, page.getByRole('heading', { name: 'Ověř si', exact: true }));

  const quiz = page.getByRole('region', { name: 'Kvíz' });
  const next = button(quiz, 'Další otázka');
  const feedback = quiz.getByRole('status');
  // Odpovědi se míchají, vybíráme je podle textu.
  const wrong = quiz.getByRole('button', { name: /Guanin/ });
  await wrong.press('ArrowDown');
  assert.equal(await wrong.evaluate((el) => el.matches(':focus')), false);
  assert.ok(await next.isDisabled());
  await page.keyboard.press('ArrowUp');
  await focused(page, wrong);
  await page.keyboard.press('Enter');
  await feedback.getByText('Ne tak docela.').waitFor();
  await next.click();
  await quiz.getByRole('button', { name: /Vlákna se doplňují/ }).click();
  await feedback.getByText('Správně!').waitFor();
  await button(quiz, 'Zpět').click();
  assert.equal(await wrong.getAttribute('aria-pressed'), 'true');
  await next.click();
  await quiz.getByRole('button', { name: /Leží vedle sebe/ }).click();
  await feedback.getByText('Správné odpovědi 2 ze 3').waitFor();
  await button(quiz, 'Opravit chyby').click();
  await button(quiz, 'Thymin (T)').click();
  await feedback.getByText('Vše správně! 3 ze 3').waitFor();
  await button(quiz, 'Zkusit znovu').click();
  assert.ok(await next.isDisabled());
  assert.equal(await quiz.getByRole('button', { name: /bez odpovědi/ }).count(), 3);
}

async function glossary(page) {
  await page.goto(`${base}/#slovnicek`);
  await page.getByRole('searchbox', { name: 'Hledat v pojmech' }).fill('dvousroubovice');
  const definition = page.locator('#gl-def-dvousroubovice');
  await definition.waitFor();
  await button(page, 'Skrýt definice').click();
  await definition.waitFor({ state: 'hidden' });
  const term = button(page, 'Dvoušroubovice');
  await term.click();
  await definition.waitFor();
  assert.equal(await term.getAttribute('aria-expanded'), 'true');
  await term.click();
  await definition.waitFor({ state: 'hidden' });
  await button(page, 'Ukázat definice').click();
  await definition.waitFor();
}

const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    const mobile = viewport.width < 600;
    const page = await browser.newPage({
      viewport, hasTouch: mobile, isMobile: mobile, reducedMotion: 'reduce', colorScheme: mobile ? 'dark' : 'light',
    });
    page.setDefaultTimeout(15000);
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(`${base}/#dvousroubovice`);
    const shortcuts = page.getByRole('navigation', { name: 'Rychlé odkazy v kapitole' });
    await examples(page, shortcuts);
    await selfCheck(page, shortcuts);
    if (mobile) {
      const contents = page.getByRole('button', { name: /Obsah kapitoly/ });
      await contents.click();
      await button(page, 'Začátek kapitoly').click();
      await focused(page, page.locator('#dvousroubovice-title'));
      await contents.click();
      await button(page.getByRole('list', { name: 'Obsah kapitoly' }), /Z čeho je vlákno/).click();
      await focused(page, page.getByRole('heading', { name: 'Z čeho je vlákno' }));
    }
    await glossary(page);
    assert.deepEqual(errors, []);
    console.log(`ok  ${viewport.width} px – ukázky, zvětšení, shrnutí, kvíz, oprava chyb a slovníček`);
    await page.close();
  }
} finally {
  await browser.close();
}
