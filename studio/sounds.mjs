#!/usr/bin/env node
/** Vypíše, kdy ve filmu co cinkne: node studio/sounds.mjs prehled → studio/out/<film>/zvuky.json */
import { mkdirSync, writeFileSync } from 'node:fs';
import { base, launch } from '../scripts/lib/browser.mjs';

const film = process.argv[2];
const browser = await launch();
const page = await browser.newPage();
await page.goto(`${base}/studio/index.html?film=${film}&size=64x36&nahraj&hlas=${film}`);
await page.waitForFunction(() => window.studio, null, { timeout: 60000 });
const data = await page.evaluate(() => ({ duration: window.studio.film.duration, sounds: window.studio.film.sounds() }));
mkdirSync(new URL(`./out/${film}/`, import.meta.url), { recursive: true });
writeFileSync(new URL(`./out/${film}/zvuky.json`, import.meta.url), JSON.stringify(data, null, 1));
console.log(`${data.sounds.length} zvuků, film ${data.duration.toFixed(1)} s`);
await browser.close();
