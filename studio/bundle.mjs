#!/usr/bin/env node
/**
 * Zmrazená kopie studia pro jeden film na vlastním malém serveru, takže se dá točit, i když se vedle upravují další filmy.
 *   node studio/bundle.mjs prehled   (schválený film: zmrazí ho do studio/out/_web/prehled/, odkud se pak natočí)
 */
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { build } from 'vite';

const studio = new URL('.', import.meta.url).pathname, TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.mp4': 'video/mp4', '.vtt': 'text/vtt' };

export const freeze = async (film, web = `${studio}out/_web/${film}/`) => {
  await build({ configFile: false, root: studio, base: './', logLevel: 'error', publicDir: false, build: { outDir: web, emptyOutDir: true, target: 'esnext', minify: false, chunkSizeWarningLimit: 9000, rollupOptions: { input: `${studio}index.html` } }, plugins: [{ name: 'jeden-film', enforce: 'pre', transform: (code, id) => (id.endsWith('/studio/main.js') ? code.replace(/import\(`\.\/films\/[^`]*`\)/, `import('./films/${film}.js')`) : undefined) }] });
  return web;
};

export async function serveFilm(film) {
  const ready = `${studio}out/_web/${film}/`, web = existsSync(`${ready}index.html`) ? ready : await freeze(film);
  const server = createServer((req, res) => {
    const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)), file = path.startsWith('/studio/out/') ? join(studio, path.slice(8)) : join(web, path);
    if (path.includes('..') || !existsSync(file) || !statSync(file).isFile()) { res.writeHead(404).end(); return; }
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }); createReadStream(file).pipe(res);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  return { url: `http://127.0.0.1:${server.address().port}/index.html?film=${film}`, close: () => server.close() };
}

if (process.argv[1] === new URL(import.meta.url).pathname) for (const film of process.argv.slice(2)) console.log('zmrazeno', await freeze(film));
