#!/usr/bin/env node
/**
 * Natočí film: vykreslí snímky v Chromu s grafickou kartou a pošle je rovnou do ffmpegu.
 *   node studio/render.mjs prehled --hlas prehled --size 1280x720 --samples 40
 * Točí po kouscích do studio/out/<film>/<velikost>/; hotové kousky přeskočí, takže jde kdykoli přerušit a navázat.
 * Točí ze zmrazené kopie studia, takže se vedle smí dál upravovat. Proměnná FFMPEG = cesta k ffmpegu.
 */
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, renameSync, writeFileSync } from 'node:fs';
import { launch } from '../scripts/lib/browser.mjs';
import { serveFilm } from './bundle.mjs';

const film = process.argv[2];
const opt = (name, fallback) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? fallback : process.argv[i + 1]; };
const size = opt('size', '1280x720'), samples = Number(opt('samples', 40)), step = Number(opt('kus', 3)), voice = opt('hlas', film);
const [worker, workers] = opt('dil', '1/1').split('/').map(Number);
const ffmpeg = process.env.FFMPEG ?? 'ffmpeg';
const out = new URL(`./out/${film}/${size}/`, import.meta.url).pathname;
mkdirSync(out, { recursive: true });

const site = await serveFilm(film), browser = await launch();
const page = await browser.newPage();
page.on('pageerror', (e) => { console.error('CHYBA', e.message); process.exitCode = 1; });
await page.goto(`${site.url}&size=${size}&nahraj&hlas=${voice}`);
await page.waitForFunction(() => window.studio, null, { timeout: 60000 });
const { duration, fps } = await page.evaluate(() => ({ duration: window.studio.film.duration, fps: window.studio.film.fps }));
const frames = Math.round(duration * fps), chunk = Math.round(step * fps), count = Math.ceil(frames / chunk);
if (worker === 1) writeFileSync(`${out}info.json`, JSON.stringify({ duration, fps, frames, count, samples }));

const started = Date.now();
let done = 0;
for (let c = 0; c < count; c++) {
  const file = `${out}${String(c).padStart(3, '0')}.mp4`;
  if (c % workers !== worker - 1 || existsSync(file)) continue;
  const ff = spawn(ffmpeg, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '10', '-pix_fmt', 'yuv420p', '-vf', 'scale=in_color_matrix=bt601:in_range=full:out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-g', '30', `${file}.tmp.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] });
  const closed = new Promise((r) => ff.on('close', r));
  for (let i = c * chunk; i < Math.min(frames, (c + 1) * chunk); i++) {
    const png = Buffer.from(await page.evaluate(([t, s]) => window.studio.picture(t, s, 'image/jpeg', 0.98), [i / fps, samples]), 'base64');
    if (!ff.stdin.write(png)) await new Promise((r) => ff.stdin.once('drain', r));
    done++;
  }
  ff.stdin.end();
  if (await closed) { console.error(`ffmpeg selhal u kusu ${c}`); process.exit(1); }
  renameSync(`${file}.tmp.mp4`, file);
  await page.evaluate((t) => window.studio.film.drop(t), (c * chunk) / fps);
  console.log(`kus ${c + 1}/${count} · ${((Date.now() - started) / done).toFixed(0)} ms na snímek`);
}
await browser.close();
site.close();
