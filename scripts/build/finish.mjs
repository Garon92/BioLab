#!/usr/bin/env node
/**
 * Dokončí build ve složce dist/. Pouští ho npm run build hned po vite build.
 *
 * 1. Stránky kapitol: dist/crispr/index.html atd. Je to stejná aplikace, liší se titulkem, popisem a náhledem
 *    odkazu, protože ty čtou sociální sítě a vyhledávače přímo z HTML.
 * 2. sitemap.xml pro vyhledávače a 404.html pro překlepy v adrese.
 * 3. sw.js, díky kterému BioLab funguje i bez internetu.
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { loadContent } from '../lib/registry.mjs';

const dist = new URL('../../dist/', import.meta.url);
const read = (file) => readFileSync(new URL(file, dist));
const write = (file, text) => {
  mkdirSync(new URL('./', new URL(file, dist)), { recursive: true });
  writeFileSync(new URL(file, dist), text);
};

const [{ CHAPTERS }, { SITE_URL, pagePath, pageTitle }, { GLOSSARY }] = await loadContent('chapters', 'pages', 'glossary');

// ───────── stránky ─────────

const escape = (text) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
/** Osobní stránka se záložkami vyhledávačům nic neřekne. */
const PRIVATE = ['ulozene'];

/** Nahradí právě jeden výskyt. Když se šablona změní tak, že nesedí, build radši skončí chybou. */
function swap(html, pattern, text) {
  const found = html.match(new RegExp(pattern, 'g'))?.length ?? 0;
  if (found !== 1) throw new Error(`V index.html čekám jednou ${pattern}, našel jsem ${found}×`);
  return html.replace(pattern, () => text);
}
const meta = (html, key, value) => swap(html, new RegExp(`<meta\\s+(name|property)="${key}"\\s+content="[^"]*"\\s*/?>`), `<meta ${key.includes(':') && !key.startsWith('twitter') ? 'property' : 'name'}="${key}" content="${escape(value)}" />`);

/** Text pro čtenáře a vyhledávače, kterým aplikace nepoběží: o čem kapitola je, její pojmy a odkazy na ostatní. */
function withoutScript(chapter) {
  const up = chapter.id === 'uvod' ? './' : '../';
  const terms = GLOSSARY.filter((g) => g.chapter === chapter.id);
  return `<noscript>
      <main style="max-width: 60ch; margin: 0 auto; padding: 24px; font: 1rem/1.6 system-ui, sans-serif">
        <h1>${escape(chapter.id === 'uvod' ? pageTitle('uvod') : chapter.title)}</h1>
        <p>${escape(chapter.lead)}</p>
        <p>BioLab je interaktivní výklad a bez JavaScriptu nefunguje. Zapni ho v nastavení prohlížeče a načti stránku znovu.</p>
        ${terms.length ? `<h2>Pojmy z kapitoly</h2>\n        <dl>${terms.map((g) => `<dt><strong>${escape(g.term)}</strong></dt><dd>${escape(g.short)}</dd>`).join('')}</dl>` : ''}
        <h2>Všechny kapitoly</h2>
        <ul>${CHAPTERS.filter((c) => !PRIVATE.includes(c.id)).map((c) => `<li><a href="${up}${pagePath(c.id)}">${escape(c.id === 'uvod' ? 'BioLab' : c.title)}</a></li>`).join('')}</ul>
      </main>
    </noscript>`;
}

const template = read('index.html').toString();
for (const chapter of CHAPTERS) {
  const { id, title, lead } = chapter;
  const url = SITE_URL + pagePath(id);
  const home = id === 'uvod';
  let html = swap(template, /<title>[^<]*<\/title>/, `<title>${escape(pageTitle(id))}</title>`);
  html = swap(html, /<noscript>\s*<p[\s\S]*?<\/noscript>/, withoutScript(chapter));
  html = html.replace('</title>', `</title>\n    <link rel="canonical" href="${url}" />${PRIVATE.includes(id) ? '\n    <meta name="robots" content="noindex" />' : ''}`);
  html = meta(html, 'og:url', url);
  if (!home) {
    html = meta(html, 'description', lead);
    html = meta(html, 'og:title', title);
    html = meta(html, 'og:description', lead);
    // soubory leží o složku výš
    html = html.replaceAll(/(href|src)="\.\//g, '$1="../');
  }
  const card = `og/${id}.jpg`;
  if (existsSync(new URL(card, dist))) {
    html = meta(html, 'og:image', SITE_URL + card);
    html = meta(html, 'og:image:alt', home ? 'BioLab – jak se dědí DNA' : `${title} – kapitola BioLabu`);
  } else if (!PRIVATE.includes(id)) throw new Error(`Chybí náhled odkazu public/${card}. Vyrobí ho node scripts/og/render.mjs ${id}`);
  write(`${pagePath(id)}index.html`, html);
}

const pages = CHAPTERS.filter((c) => !PRIVATE.includes(c.id)).map((c) => SITE_URL + pagePath(c.id));
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.map((url) => `  <url><loc>${url}</loc></url>`).join('\n')}
</urlset>
`);

// GitHub Pages ji ukáže u neznámé adresy (velká písmena, překlep). Aplikace si z části za # kapitolu dohledá,
// a když žádná nesedí, otevře přehled. Kořen webu je první složka adresy: /BioLab/ na GitHub Pages, /biolab/ na garon.cz.
write('404.html', `<!doctype html>
<html lang="cs">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="robots" content="noindex" />
    <title>Stránka nenalezena · BioLab</title>
    <script>
      const [, web, ...page] = location.pathname.split('/');
      location.replace('/' + web + '/#' + page.join('/'));
    </script>
  </head>
  <body>
    <p>Tahle stránka v BioLabu není. <a href="${SITE_URL}">Otevřít přehled kapitol</a></p>
  </body>
</html>
`);

// ───────── filmy ─────────

// adresa filmu obsahuje otisk souborů: kdyby neseděl, čtenářům by zůstala uložená stará verze
for (const [id, { v }] of Object.entries(JSON.parse(readFileSync(new URL('../../src/films/filmy.json', import.meta.url), 'utf8')))) {
  const hash = createHash('sha256');
  for (const type of ['mp4', 'vtt', 'jpg']) hash.update(read(`filmy/${id}.${type}`));
  if (hash.digest('hex').slice(0, 8) !== v) throw new Error(`Film ${id} v public/filmy/ neodpovídá src/films/filmy.json. Srovná to node studio/na-web.mjs ${id}`);
}

// ───────── offline kopie ─────────

/** Písma, která čeština (a řecká písmena u globinů) nepotřebuje. */
const FOREIGN = /-(cyrillic|cyrillic-ext|greek-ext|vietnamese)-.*\.woff2$/;
/** Ikony si systém uloží sám a obrázky pro náhled odkazu čte jen cizí web. */
const keep = (file) => /^assets\/|(^|\/)index\.html$|\.webmanifest$/.test(file) && !FOREIGN.test(file);

const files = readdirSync(dist, { recursive: true })
  .map((file) => file.replaceAll('\\', '/'))
  .filter((file) => statSync(new URL(file, dist)).isFile() && keep(file))
  .sort();

const worker = readFileSync(new URL('sw.js', import.meta.url), 'utf8');
const hash = createHash('sha256').update(worker);
for (const file of files) hash.update(file).update(read(file));
const version = hash.digest('hex').slice(0, 12);

// stránka se ukládá pod adresou, na které ji čtenář otevírá: index.html → ./, crispr/index.html → crispr/
const urls = files.map((file) => file.replace(/(^|\/)index\.html$/, '$1') || './');
write('sw.js', worker.replace('__VERSION__', version).replace('__FILES__', JSON.stringify(urls)));

const size = files.reduce((sum, file) => sum + read(file).length, 0);
console.log(`Stránky: ${CHAPTERS.length}. Offline kopie: ${files.length} souborů, ${(size / 1e6).toFixed(1)} MB, verze ${version}`);
