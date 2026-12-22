#!/usr/bin/env node
/**
 * Dokončí build ve složce dist/: podle hotových souborů vyrobí sw.js, díky kterému BioLab funguje i bez internetu.
 * Pouští ho npm run build hned po vite build.
 */
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';

const dist = new URL('../../dist/', import.meta.url);
const read = (file) => readFileSync(new URL(file, dist));

/** Písma, která čeština (a řecká písmena u globinů) nepotřebuje. */
const FOREIGN = /-(cyrillic|cyrillic-ext|greek-ext|vietnamese)-.*\.woff2$/;
/** Ikony si systém uloží sám a obrázky pro náhled odkazu čte jen cizí web. */
const keep = (file) => /^assets\/|\.html$|\.webmanifest$/.test(file) && !FOREIGN.test(file);

const files = readdirSync(dist, { recursive: true })
  .map((file) => file.replaceAll('\\', '/'))
  .filter((file) => statSync(new URL(file, dist)).isFile() && keep(file))
  .sort();

const hash = createHash('sha256').update(readFileSync(new URL('sw.js', import.meta.url)));
for (const file of files) hash.update(file).update(read(file));
const version = hash.digest('hex').slice(0, 12);

// stránka se ukládá pod adresou, na které ji čtenář otevírá: index.html → ./, crispr/index.html → crispr/
const urls = files.map((file) => file.replace(/(^|\/)index\.html$/, '$1') || './');
const template = readFileSync(new URL('sw.js', import.meta.url), 'utf8');
writeFileSync(new URL('sw.js', dist), template.replace('__VERSION__', version).replace('__FILES__', JSON.stringify(urls)));

const size = files.reduce((sum, file) => sum + read(file).length, 0);
console.log(`Offline kopie: ${files.length} souborů, ${(size / 1e6).toFixed(1)} MB, verze ${version}`);
