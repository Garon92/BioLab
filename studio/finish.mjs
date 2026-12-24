#!/usr/bin/env node
/**
 * Sestříhá natočené kousky, přidá zvuk a uloží hotové MP4 (H.264 + AAC, přehraje ho každý telefon),
 * vedle něj titulky .vtt a úvodní obrázek .jpg.
 *   node studio/finish.mjs prehled --size 1920x1080 --sirka 1280 --crf 21 --obrazek 2.2 --kam cesta.mp4
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { captions } from './titulky.mjs';

const film = process.argv[2];
const opt = (name, fallback) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? fallback : process.argv[i + 1]; };
const ffmpeg = process.env.FFMPEG ?? 'ffmpeg', size = opt('size', '1280x720');
const dir = new URL(`./out/${film}/`, import.meta.url).pathname, parts = `${dir}${size}/`;
const { count, duration, fps } = JSON.parse(readFileSync(`${parts}info.json`, 'utf8'));
const files = Array.from({ length: count }, (_, i) => `${parts}${String(i).padStart(3, '0')}.mp4`), missing = files.filter((f) => !existsSync(f));
if (missing.length) { console.error(`Chybí ${missing.length} z ${count} kousků`); process.exit(1); }
writeFileSync(`${parts}seznam.txt`, files.map((f) => `file '${f}'`).join('\n'));
const width = Number(opt('sirka', size.split('x')[0])), out = opt('kam', `${dir}${film}.mp4`), run = (...args) => execFileSync(ffmpeg, ['-y', '-loglevel', 'error', ...args], { stdio: 'inherit' });
run('-f', 'concat', '-safe', '0', '-i', `${parts}seznam.txt`, '-i', `${dir}${opt('zvuk', 'zvuk.wav')}`, '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-preset', opt('preset', 'medium'), '-crf', opt('crf', '21'), '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-vf', `scale=${width}:-2:flags=lanczos,setparams=colorspace=bt709:color_primaries=bt709:color_trc=bt709`, '-r', String(fps), '-g', String(fps * 2), '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:a', 'aac', '-b:a', '128k', '-ss', opt('od', '0'), '-t', String(Number(opt('do', duration)) - Number(opt('od', 0))), '-movflags', '+faststart', out);
const posters = JSON.parse(readFileSync(new URL('./films/plakaty.json', import.meta.url), 'utf8'));
run('-ss', opt('obrazek', String(posters[film] ?? 2.2)), '-i', out, '-frames:v', '1', '-q:v', '3', '-vf', 'scale=in_color_matrix=bt709:in_range=tv:out_color_matrix=bt601:out_range=full', out.replace(/\.mp4$/, '.jpg'));

writeFileSync(out.replace(/\.mp4$/, '.vtt'), captions(film));
console.log(`${out} · ${duration.toFixed(1)} s · ${(statSync(out).size / 1e6).toFixed(1)} MB`);
