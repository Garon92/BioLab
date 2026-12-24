#!/usr/bin/env node
/**
 * Přenese hotové filmy na web: z out/_hotovo/ do public/filmy/ (mp4, titulky vtt, úvodní obrázek jpg)
 * a do src/films/filmy.json zapíše jejich délku a kdy který obraz začíná.
 *   node studio/na-web.mjs            všechny hotové filmy
 *   node studio/na-web.mjs gamety     jen vybrané, ostatní na webu zůstanou, jak jsou
 */
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';

const at = (path) => new URL(path, import.meta.url), json = (path) => JSON.parse(readFileSync(at(path), 'utf8'));
const DONE = './out/_hotovo/', WEB = '../public/filmy/', LIST = '../src/films/filmy.json';
const ready = readdirSync(at(DONE)).filter((f) => /^[a-z].*\.mp4$/.test(f)).map((f) => f.slice(0, -4)), picked = process.argv.slice(2);
const unknown = picked.filter((id) => !ready.includes(id));
if (unknown.length) { console.error(`Ještě není hotovo: ${unknown.join(', ')}`); process.exit(1); }

const written = json('./films/titulky.json'), asWritten = (line) => written.reduce((l, [said, print]) => l.replaceAll(said, print), line);
const round = (x) => Math.round(x * 100) / 100, films = existsSync(at(LIST)) ? json(LIST) : {};
mkdirSync(at(WEB), { recursive: true });
let bytes = 0;
for (const id of picked.length ? picked : ready) {
  const hash = createHash('sha256');
  for (const type of ['mp4', 'vtt', 'jpg']) { copyFileSync(at(`${DONE}${id}.${type}`), at(`${WEB}${id}.${type}`)); hash.update(readFileSync(at(`${WEB}${id}.${type}`))); }
  const { scenes, total } = json(`./out/${id}/casy.json`), text = json(`./films/${id}.text.json`);
  // střih přijde o 0,32 s dřív než první slovo obrazu (viz film.js)
  films[id] = { v: hash.digest('hex').slice(0, 8), seconds: round(total), scenes: scenes.map((s, i) => ({ id: s.id, at: i ? round(s.start - 0.32) : 0, say: text.find((x) => x.id === s.id).say.map(asWritten) })) };
  bytes += statSync(at(`${WEB}${id}.mp4`)).size;
}
writeFileSync(at(LIST), `{\n${Object.keys(films).sort().map((id) => `${JSON.stringify(id)}: ${JSON.stringify(films[id])}`).join(',\n')}\n}\n`);
console.log(`${picked.length || ready.length} filmů, ${(bytes / 1e6).toFixed(0)} MB; na webu je ${Object.keys(films).length}, dohromady ${(Object.values(films).reduce((s, f) => s + f.seconds, 0) / 60).toFixed(1)} min`);
