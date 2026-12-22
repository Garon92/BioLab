// Obrázky pro náhled odkazu (og:image, 1200 × 630), jeden pro každou kapitolu → public/og/<id>.jpg.
// Potřebuje jen Chrome. Po změně názvu nebo obrázku kapitoly ho spusť znovu.
// Použití: node scripts/og/render.mjs [id kapitoly …]   (bez id vyrobí všechny)
import { mkdirSync, readFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { loadContent } from '../lib/registry.mjs';

const root = new URL('../../', import.meta.url);
const [{ CHAPTERS, PARTS, NUMBERED }] = await loadContent('chapters');
const picked = process.argv.slice(2);
const chapters = CHAPTERS.filter((c) => c.id !== 'ulozene' && (!picked.length || picked.includes(c.id)));

const inline = (path, type) => `data:${type};base64,${readFileSync(new URL(path, root)).toString('base64')}`;
const logo = readFileSync(new URL('src/assets/logo.svg', root), 'utf8').replaceAll('#12b89e', '#65f2cf').replaceAll('#0d726e', '#19b59c');
const font = (subset) => inline(`node_modules/@fontsource-variable/inter/files/inter-${subset}-wght-normal.woff2`, 'font/woff2');
/** mapa a slovníček vlastní obrázek nemají, půjčují si ho stejně jako v aplikaci (src/content/covers.ts) */
const COVER = { slovnicek: 'dvousroubovice', prehled: 'mitoza-meioza' };

const style = `
  @font-face { font-family: Inter; src: url(${font('latin-ext')}); font-weight: 100 900; unicode-range: U+0100-02BA, U+1E00-1E9F; }
  @font-face { font-family: Inter; src: url(${font('latin')}); font-weight: 100 900; unicode-range: U+0000-00FF, U+2000-206F; }
  * { box-sizing: border-box; margin: 0; }
  body { position: relative; width: 1200px; height: 630px; overflow: hidden; background: #001f28; color: #fff; font-family: Inter, sans-serif; }
  img { position: absolute; inset: 0 0 auto; width: 1200px; height: 484px; object-fit: cover; }
  body::after { content: ''; position: absolute; inset: 0; background: linear-gradient(#001f2800 34%, #001f28d9 62%, #001f28 76%); }
  .home img { height: 630px; object-position: 62% 50%; }
  .home::after { background: linear-gradient(90deg, #001f28 12%, #001f28cc 42%, #001f2800 72%); }
  .text { position: absolute; z-index: 1; left: 64px; right: 64px; bottom: 54px; }
  .label { color: #65f2cf; font-size: 30px; font-weight: 650; letter-spacing: -0.01em; }
  h1 { margin-top: 12px; font-size: 84px; font-weight: 760; line-height: 1.04; letter-spacing: -0.045em; text-wrap: balance; }
  h1.long { font-size: 72px; }
  h1 b { color: #65f2cf; font-weight: inherit; }
  p { margin-top: 24px; max-width: 17em; font-size: 34px; line-height: 1.4; color: #d3e6e9; }
  .brand { position: absolute; z-index: 1; top: 40px; left: 48px; display: flex; align-items: center; gap: 12px; padding: 10px 24px 10px 14px; border-radius: 999px;
    background: #001f28e0; font-size: 36px; font-weight: 760; letter-spacing: -0.04em; }
  .brand svg { width: 48px; height: 48px; }
  .home .brand { position: static; width: fit-content; padding: 0; margin-bottom: 60px; background: none; font-size: 44px; }
  .home .brand svg { width: 60px; height: 60px; }
  .home h1 { font-size: 104px; }
`;
const brand = `<div class="brand">${logo}<span>Bio<b style="color:#65f2cf;font-weight:inherit">Lab</b></span></div>`;

function card(c) {
  if (c.id === 'uvod') {
    return `<body class="home"><img src="${inline('src/assets/dna.webp', 'image/webp')}" alt="" />
      <div class="text">${brand}<h1>Jak se dědí <b>DNA</b></h1><p>Dědičnost ve ${NUMBERED.length} kapitolách s&nbsp;animacemi a&nbsp;pokusy</p></div></body>`;
  }
  const label = c.number === null ? '' : `Kapitola ${c.number} · ${PARTS.find((p) => p.id === c.part).title}`;
  return `<body><img src="${inline(`src/assets/chapters/${COVER[c.id] ?? c.id}.webp`, 'image/webp')}" alt="" />${brand}
    <div class="text"><div class="label">${label || 'Jak se dědí DNA'}</div><h1${c.title.length > 24 ? ' class="long"' : ''}>${c.title}</h1></div></body>`;
}

mkdirSync(new URL('public/og/', root), { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
for (const c of chapters) {
  await page.setContent(`<!doctype html><html lang="cs"><style>${style}</style>${card(c)}</html>`);
  await page.evaluate(async () => {
    await Promise.all([...document.images].map((img) => img.decode()));
    await document.fonts.ready;
  });
  await page.screenshot({ path: new URL(`public/og/${c.id}.jpg`, root).pathname, type: 'jpeg', quality: 84 });
}
await browser.close();
console.log(`public/og/: ${chapters.length} obrázků`);
