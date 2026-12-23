#!/usr/bin/env node
/** Průchod kapitolou a slovníčkem na počítači i telefonu. Vyžaduje npm run dev nebo BIOLAB_URL. */
import assert from 'node:assert/strict';
import { launch, pageUrl, textUrl } from './lib/browser.mjs';

const button = (root, name) => root.getByRole('button', { name, exact: true });
const heading = (page, name) => page.getByRole('heading', { name, exact: true });
const trigger = (page) => page.getByRole('button', { name: /Obsah kapitoly/ });
// Safari na Macu Tabem tlačítka přeskakuje, dostane se na ně Option+Tab
const TAB = process.platform === 'darwin' && process.env.BIOLAB_BROWSER === 'webkit' ? 'Alt+Tab' : 'Tab';

async function focused(page, target) {
  await target.and(page.locator(':focus')).waitFor();
  const box = await target.boundingBox();
  assert.ok(box && box.y >= 0 && box.y < page.viewportSize().height, 'Začátek cíle je mimo obrazovku');
}

/**
 * Klepne tam, kde prvek právě je. click() by si lepivou lištu obsahu nejdřív sám doroloval,
 * posunul by tím čtenáře do jiného oddílu a test by selhával podle toho, jak rychle běží.
 */
async function tap(page, target) {
  await target.waitFor();
  const { x, y, width, height } = await target.boundingBox();
  const pointer = page.viewportSize().width < 600 ? page.touchscreen.tap.bind(page.touchscreen) : page.mouse.click.bind(page.mouse);
  await pointer(x + width / 2, y + height / 2);
}

async function outline(page) {
  const panel = page.getByRole('navigation', { name: 'Obsah kapitoly' });
  // Po načtení stránky se nadpis ukáže dřív než obsah (na počítači panel, na telefonu tlačítko).
  await panel.or(trigger(page)).first().waitFor();
  if (!(await panel.isVisible())) await tap(page, trigger(page));
  await panel.waitFor();
  return panel;
}

async function examples(page, mobile) {
  const panel = page.getByRole('figure', { name: /Dvoušroubovice/ });
  await panel.waitFor();
  const menu = await outline(page);
  const list = menu.getByRole('list', { name: 'Ukázky v kapitole' });
  const tab = button(menu, 'Ukázky');
  await tab.click();
  await list.waitFor();
  // Seznam zahrnuje i ukázky ze skrytých oddílů.
  assert.equal(await list.getByRole('button').count(), await page.locator('article .bl-figure').count());
  await button(menu, 'Obsah').click();
  await menu.getByRole('list', { name: 'Oddíly kapitoly' }).waitFor();
  await tab.click();
  if (mobile) {
    await page.keyboard.press(TAB);
    await page.keyboard.press('Escape');
    await menu.waitFor({ state: 'hidden' });
    await focused(page, trigger(page));
    await outline(page);
    await tab.click();
  }

  await button(list, 'Postav druhé vlákno').click();
  await focused(page, page.getByRole('figure', { name: 'Postav druhé vlákno' }));
  assert.equal(await list.isVisible(), false);

  // Název prvního panelu se liší podle dostupnosti WebGL.
  await outline(page);
  await tab.click();
  await button(list, /Dvoušroubovice/).click();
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

async function reader(page) {
  const steps = page.getByRole('navigation', { name: 'Postup kapitolou' });
  const first = heading(page, 'Žebřík stočený do šroubovice');
  const second = heading(page, 'Z čeho je vlákno');
  const slider = page.getByRole('slider', { name: 'Rozplést' });
  const visible = page.locator('section[data-section]:visible');
  assert.equal(await visible.count(), 1);
  const note = visible.locator('details.bl-callout').first();
  await note.locator('summary').press('Enter');
  await note.locator('.bl-callout__text').waitFor();
  await button(steps, 'Z čeho je vlákno').click();
  await focused(page, second);
  assert.equal(await slider.isVisible(), false);
  await button(steps, 'Předchozí část').click();
  await focused(page, first);
  assert.equal(await slider.inputValue(), '65');
  assert.ok(await note.locator('.bl-callout__text').isVisible());

  const menu = await outline(page);
  const whole = menu.getByRole('switch', { name: 'Celá kapitola' });
  const total = await menu.getByRole('listitem').filter({ hasNotText: 'Začátek kapitoly' }).count();
  assert.equal(await page.locator('section[data-section]').count(), total);
  await tap(page, whole);
  await steps.waitFor({ state: 'hidden' });
  assert.equal(await visible.count(), total);
  await outline(page);
  assert.ok(await whole.isChecked());
  await tap(page, whole);
  await steps.waitFor();
  assert.equal(await visible.count(), 1);
  assert.equal(await slider.inputValue(), '65');

  // Návrat z odkazu obnoví oddíl i při výchozím zobrazení po částech.
  await tap(page, button(await outline(page), 'Shrnutí'));
  const summary = heading(page, 'Shrnutí');
  await focused(page, summary);

  // Po rozbalení všech diagramů zůstane i na telefonu stejný oddíl pod horní lištou.
  await outline(page);
  await tap(page, whole);
  await steps.waitFor({ state: 'hidden' });
  await focused(page, summary);
  await page.waitForFunction(() => {
    const top = document.querySelector('.bl-section[data-kind=summary]').getBoundingClientRect().top;
    const bar = document.querySelector('.bl-outline__trigger') ?? document.querySelector('.bl-topbar');
    return Math.abs(top - bar.getBoundingClientRect().bottom - 18) < 3;
  });
  await outline(page);
  await tap(page, whole);
  await steps.waitFor();
  await focused(page, summary);

  const related = page.getByRole('navigation', { name: 'Související kapitoly' });
  await related.getByRole('link', { name: 'Chromozomy, geny a alely' }).click();
  await page.locator('article #chromozomy-title').waitFor();
  await page.goBack();
  await summary.waitFor();
  assert.equal(await visible.count(), 1);
  assert.equal(await button(await outline(page), 'Shrnutí').getAttribute('aria-current'), 'true');
}

async function selfCheck(page) {
  await button(await outline(page), 'Kvíz').click();
  await focused(page, heading(page, 'Ověř si'));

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
  await feedback.getByText('Správné odpovědi: 2 ze 3').waitFor();
  await button(quiz, 'Opravit chyby').click();
  await button(quiz, 'Thymin (T)').click();
  await feedback.getByText('Vše správně! 3 ze 3').waitFor();
  await button(quiz, 'Zkusit znovu').click();
  assert.ok(await next.isDisabled());
  assert.equal(await quiz.getByRole('button', { name: /bez odpovědi/ }).count(), 3);
}

/** Odpovědi zůstanou v prohlížeči a úvodní stránka nabídne chyby k zopakování. */
async function quizMemory(page) {
  const quiz = page.getByRole('region', { name: 'Kvíz' });
  await button(await outline(page), 'Kvíz').click();
  await quiz.getByRole('button', { name: /Guanin/ }).click();
  await page.goto(pageUrl('uvod'));
  const review = page.getByRole('region', { name: 'Zopakuj si, co minule nešlo' });
  await review.getByText('1 otázka: Dvoušroubovice').waitFor();
  await button(review, 'Zopakovat').click();
  await button(review, 'Thymin (T)').click();
  await review.getByText('Vše správně! 1 z 1').waitFor();
  await button(review, 'Hotovo').click();
  await review.waitFor({ state: 'detached' });
  await page.goto(textUrl('dvousroubovice'));
  await page.locator('#dvousroubovice-title').waitFor();
  await button(await outline(page), 'Kvíz').click();
  await quiz.getByText('Vše správně! 3 ze 3').waitFor();
}

async function glossary(page) {
  await page.goto(pageUrl('slovnicek'));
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

const browser = await launch();
try {
  for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    const mobile = viewport.width < 600;
    const page = await browser.newPage({
      viewport, hasTouch: mobile, isMobile: mobile, reducedMotion: 'reduce', colorScheme: mobile ? 'dark' : 'light',
    });
    page.setDefaultTimeout(15000);
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(textUrl('dvousroubovice'));
    await examples(page, mobile);
    await reader(page);
    await selfCheck(page);
    if (mobile) {
      await button(await outline(page), 'Začátek kapitoly').click();
      await focused(page, page.locator('#dvousroubovice-title'));
      await heading(page, 'Žebřík stočený do šroubovice').waitFor();
      await page.waitForFunction(() => window.scrollY === 0);
      await button(await outline(page), /Z čeho je vlákno/).click();
      await focused(page, heading(page, 'Z čeho je vlákno'));
    }
    await quizMemory(page);
    await glossary(page);
    assert.deepEqual(errors, []);
    console.log(`ok  ${viewport.width} px – ukázky, zvětšení, čtení po částech, celá kapitola, návrat, kvíz, jeho paměť a slovníček`);
    await page.close();
  }
} finally {
  await browser.close();
}
