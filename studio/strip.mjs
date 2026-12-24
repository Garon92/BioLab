/**
 * Pás snímků na kontrolu filmu: node studio/strip.mjs <film> <časy|záběry:počet|*:počet> <sloupce> výstup.jpg [vzorky] [velikost] [hlas=film]
 */
import { execFileSync } from 'node:child_process'; import { writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { chromium } from 'playwright-core';
const [film, what, cols, out, samples = '12', size = '640x360', extra = ''] = process.argv.slice(2);
const b = await chromium.launch({ channel: 'chrome', headless: true }); const p = await b.newPage(); const err = [];
p.on('pageerror', (e) => err.push(e.message)); p.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !m.text().includes('404')) err.push(m.text().slice(0, 700)); });
await p.goto(`http://localhost:5188/studio/index.html?film=${film}&size=${size}&nahraj&${extra}`);
try { await p.waitForFunction(() => window.studio, null, { timeout: 30000 }); } catch { console.log('NENAČTENO', [...new Set(err)].slice(0, 4).join('\n')); await b.close(); process.exit(1); }
const info = await p.evaluate(() => ({ d: window.studio.film.duration, s: window.studio.film.shots.map((x) => [x.id, x.from, x.to]) }));
let times; if (/^[a-z*]/.test(what)) { const [ids, n = '6'] = what.split(':'); times = (ids === '*' ? info.s.map((x) => x[0]) : ids.split(',')).flatMap((id) => { const [, a, z] = info.s.find((x) => x[0] === id); return Array.from({ length: +n }, (_, i) => a + ((i + 0.5) / +n) * (z - a)); }); } else times = what.split(',').map(Number);
const dir = `${out}.d`; mkdirSync(dir, { recursive: true }); const files = []; let ms = 0;
for (const [i, t] of times.entries()) { const t0 = Date.now(); let png; try { png = await p.evaluate(([t, s]) => window.studio.picture(t, s), [t, +samples]); } catch (e) { console.log('CHYBA v', t.toFixed(2), String(e).slice(0, 400)); break; } ms = Date.now() - t0; const f = `${dir}/${String(i).padStart(3, '0')}.png`; writeFileSync(f, Buffer.from(png, 'base64')); files.push(f); }
await b.close(); if (files.length) execFileSync('magick', ['montage', ...files, '-tile', `${cols}x`, '-geometry', '+3+3', '-quality', '90', out]); rmSync(dir, { recursive: true });
console.log(info.d.toFixed(1), 's film; poslední snímek', ms, 'ms;', times.map((t) => t.toFixed(1)).join(' ')); if (err.length) console.log([...new Set(err)].slice(0, 5).join('\n'));
