#!/usr/bin/env node
/**
 * Vykreslí obrázky kapitol ze scén v scene.js: světlou kartu (612 × 247) do src/assets/chapters
 * a tmavý pruh do záhlaví kapitoly (614 × 242) do src/assets/lessons.
 * Potřebuje běžící npm run dev a Chrome. Použití: node scripts/covers/render.mjs
 */
import { writeFileSync } from 'node:fs';
import { base, launch } from '../lib/browser.mjs';

const CHAPTERS = ['geny-a-prostredi', 'testy-dna'];
const KINDS = [
  { motiv: 'svetly', folder: 'chapters', w: 612, h: 247 },
  { motiv: 'tmavy', folder: 'lessons', w: 614, h: 242 },
];

const browser = await launch();
const page = await browser.newPage();
page.on('pageerror', (e) => console.error(e.message));
for (const id of CHAPTERS) {
  for (const { motiv, folder, w, h } of KINDS) {
    await page.goto(`${base}/scripts/covers/scene.html?kapitola=${id}&motiv=${motiv}&w=${w}&h=${h}`);
    await page.waitForFunction(() => typeof window.picture === 'function', null, { timeout: 60000 });
    const file = Buffer.from((await page.evaluate(() => window.picture())).split(',')[1], 'base64');
    writeFileSync(new URL(`../../src/assets/${folder}/${id}.webp`, import.meta.url), file);
    console.log(`src/assets/${folder}/${id}.webp ${(file.length / 1024).toFixed(0)} kB`);
  }
}
await browser.close();
