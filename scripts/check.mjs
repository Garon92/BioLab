#!/usr/bin/env node
/**
 * Všechny kontroly v prohlížeči jedním příkazem. Pustí je nad hotovým buildem (složka dist/, předtím npm run build)
 * na vlastním volném portu, takže nepotřebují běžící npm run dev. Tohle běží i na GitHubu před každým nasazením.
 *
 * Použití:
 *   node scripts/check.mjs                         všechny kontroly v Chromu
 *   node scripts/check.mjs --browser webkit        v jádru Safari
 *   node scripts/check.mjs navigace poskakovani    jen vybrané
 *   node scripts/check.mjs poskakovani:1/3         první díl ze tří, ať může běžet víc dílů najednou
 * Co neprojde, zopakuje se ještě jednou: pomalý počítač nemá shodit nasazení, chyba v aplikaci ano. Filmy, průchod
 * a poskakování si opakují samy jen tu kapitolu, která neprošla.
 */
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { preview } from 'vite';

const CHECKS = {
  navigace: ['scripts/navigation.mjs'],
  lekce: ['scripts/lessons.mjs'],
  filmy: ['scripts/films.mjs'],
  offline: ['scripts/offline.mjs'],
  pruchod: ['scripts/sweep.mjs'],
  poskakovani: ['scripts/jumps.mjs'],
  'poskakovani-pocitac': ['scripts/jumps.mjs', '--width', '1280'],
  'poskakovani-okno': ['scripts/jumps.mjs', '--zoom'],
};

const args = process.argv.slice(2);
let browser = process.env.BIOLAB_BROWSER ?? 'chrome';
const picked = [];
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--browser') browser = args[++i];
  else picked.push(...args[i].split(',').filter(Boolean));
}
const REPEAT = ['navigace', 'lekce', 'offline'];
const kind = (name) => name.split(':')[0];
const unknown = picked.filter((name) => !(kind(name) in CHECKS));
if (unknown.length) {
  console.error(`Neznámé kontroly: ${unknown.join(', ')}. Umím: ${Object.keys(CHECKS).join(', ')}`);
  process.exit(2);
}
if (!existsSync('dist/index.html')) {
  console.error('Chybí složka dist/. Nejdřív spusť npm run build.');
  process.exit(2);
}

const server = await preview({ logLevel: 'error', preview: { port: 0, strictPort: false } });
const url = `http://localhost:${server.httpServer.address().port}`;

/** Pustí jednu kontrolu a vrátí její výstup, až skončí. Výpisy kontrol se tak nemíchají. */
function run(name) {
  const started = Date.now();
  return new Promise((done) => {
    const part = name.split(':')[1];
    const child = spawn(process.execPath, [...CHECKS[kind(name)], ...(part ? ['--part', part] : [])], { env: { ...process.env, BIOLAB_URL: url, BIOLAB_BROWSER: browser } });
    let output = '';
    child.stdout.on('data', (d) => (output += d));
    child.stderr.on('data', (d) => (output += d));
    child.on('close', (code) => done({ name, ok: code === 0, output, seconds: Math.round((Date.now() - started) / 1000) }));
  });
}

const failed = [];
for (const name of picked.length ? picked : Object.keys(CHECKS)) {
  let result = await run(name);
  let note = '';
  if (!result.ok && REPEAT.includes(name)) {
    console.log(`…     ${name} neprošla napoprvé, zkouším ji znovu\n${result.output.trimEnd()}`);
    result = await run(name);
    note = result.ok ? ' – až na druhý pokus' : ' – ani na druhý pokus';
  }
  console.log(`${result.ok ? 'OK   ' : 'CHYBA'} ${name} (${browser}, ${result.seconds} s)${note}`);
  if (!result.ok) {
    failed.push(name);
    console.log(result.output.trimEnd());
  }
}
await server.close();
if (failed.length) console.error(`\nNeprošlo: ${failed.join(', ')}`);
process.exit(failed.length ? 1 : 0);
