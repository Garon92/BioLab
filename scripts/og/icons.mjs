// Ikony pro plochu telefonu a počítače z loga (src/assets/logo.svg) → public/.
// Potřebuje jen Chrome. Použití: node scripts/og/icons.mjs
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright-core';

const root = new URL('../../', import.meta.url);
// na tmavém podkladu (stejný jako záhlaví úvodní stránky) musí být obě vlákna světlejší než v liště
const logo = readFileSync(new URL('src/assets/logo.svg', root), 'utf8').replaceAll('#12b89e', '#65f2cf').replaceAll('#0d726e', '#19b59c');

/** strana v px, podíl loga na šířce, zaoblení rohů v % (0 = plný čtverec, zaoblí ho systém) */
const ICONS = [
  ['icon-192.png', 192, 0.72, 22],
  ['icon-512.png', 512, 0.72, 22],
  // systém Android z téhle ikony vyřízne vlastní tvar, zaručený je jen vnitřní kruh s průměrem 80 %
  ['icon-maskable-512.png', 512, 0.58, 0],
  ['apple-touch-icon.png', 180, 0.7, 0],
];

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage();
for (const [file, size, share, radius] of ICONS) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<style>
    html, body { margin: 0; background: transparent; }
    div { width: ${size}px; height: ${size}px; display: grid; place-items: center; border-radius: ${radius}%;
      background: radial-gradient(circle at 30% 20%, #0b4a52, #001f28 75%); }
    svg { width: ${share * 100}%; height: ${share * 100}%; overflow: visible; }
  </style><div>${logo}</div>`);
  await page.screenshot({ path: new URL(`public/${file}`, root).pathname, omitBackground: radius > 0 });
}
await browser.close();
console.log('Ikony jsou v public/');
