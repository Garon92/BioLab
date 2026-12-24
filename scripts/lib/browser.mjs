/**
 * Společný základ kontrol v prohlížeči: který prohlížeč spustit, kde aplikace běží, které kapitoly projít
 * a jak pustit víc stránek najednou.
 *
 *   BIOLAB_URL      adresa aplikace (výchozí http://localhost:5188, tedy npm run dev)
 *   BIOLAB_BROWSER  chrome (výchozí, nainstalovaný Google Chrome) nebo webkit (jádro Safari)
 *   BIOLAB_JOBS     kolik stránek smí běžet najednou (výchozí podle počtu jader, nejvýš 8)
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { join } from 'node:path';
import { chromium, webkit } from 'playwright-core';

export const base = (process.env.BIOLAB_URL ?? 'http://localhost:5188').replace(/\/$/, '');
export const engine = process.env.BIOLAB_BROWSER ?? 'chrome';
export const jobs = Number(process.env.BIOLAB_JOBS ?? Math.min(8, Math.max(2, availableParallelism() - 2)));

const registry = readFileSync(new URL('../../src/content/chapters.ts', import.meta.url), 'utf8');
/** Všechny stránky v registru, i ty bez čísla (úvod, uložené, mapa, slovníček). */
export const allPages = [...registry.matchAll(/^\s+id: '([a-z-]+)',$/gm)].map((m) => m[1]);

/** Adresa stránky kapitoly, stejná jako na webu: úvod leží v kořeni. */
export const pageUrl = (id, root = base) => (id === 'uvod' ? `${root}/` : `${root}/${id}/`);

/** Stránky, které se otevřou filmem: mapa dědičnosti a číslované kapitoly. */
export const films = JSON.parse(readFileSync(new URL('../../src/films/filmy.json', import.meta.url), 'utf8'));
export const filmPages = allPages.filter((id) => id in films);

/** Celý text kapitoly s ukázkami. Stránky bez filmu jinou podobu nemají. */
export const textUrl = (id, root = base) => pageUrl(id, root) + (filmPages.includes(id) ? '?text' : '');

/** Počet číslovaných kapitol, tedy karet na úvodní stránce. */
export const numbered = [...registry.matchAll(/^\s+number: \d+,$/gm)].length;

/** Vybrané stránky z příkazové řádky, nebo všechny. Překlep skončí hned, ne po minutě. */
export function pickPages(names) {
  const unknown = names.filter((id) => !allPages.includes(id));
  if (unknown.length) {
    console.error(`Neznámé kapitoly: ${unknown.join(', ')}`);
    process.exit(2);
  }
  return names.length ? names : allPages;
}

/** Playwright chce přesnou verzi WebKitu. Když v počítači není, stačí pro místní kontrolu i nejnovější starší. */
function webkitPath() {
  const wanted = webkit.executablePath();
  if (existsSync(wanted)) return undefined;
  const cache = join(wanted, '../..');
  const found = (existsSync(cache) ? readdirSync(cache) : [])
    .filter((d) => /^webkit-\d+$/.test(d))
    .sort((a, b) => Number(b.slice(7)) - Number(a.slice(7)))
    .map((d) => join(cache, d, 'pw_run.sh'))
    .find((p) => existsSync(p));
  if (!found) throw new Error('Chybí WebKit. Nainstaluješ ho příkazem: npx playwright-core install webkit');
  return found;
}

/**
 * Spustí prohlížeč. Offline kopii (service worker) stránky ve výchozím stavu neukládají: každá kontrola začíná
 * v čistém profilu a stahovala by celou aplikaci znovu. Zapne ji volba { serviceWorkers: 'allow' }.
 */
export async function launch() {
  if (engine !== 'webkit' && engine !== 'chrome') throw new Error(`Neznámý prohlížeč ${engine}, umím chrome a webkit.`);
  const browser = await (engine === 'webkit'
    ? webkit.launch({ headless: true, executablePath: webkitPath() })
    : chromium.launch({ channel: 'chrome', headless: true }));
  for (const open of ['newContext', 'newPage']) {
    const original = browser[open].bind(browser);
    browser[open] = (options) => original({ serviceWorkers: 'block', ...options });
  }
  return browser;
}

/** Zpracuje položky souběžně, nejvýš `limit` najednou. Výsledky vrátí v původním pořadí. */
export async function pool(items, limit, run) {
  const results = new Array(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;
      results[i] = await run(items[i], i);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}

/** Sbírá chyby a varování z konzole i pády skriptů. Soubor, u kterého je nestažení v pořádku, pozná `mayFail(adresa)`. */
export function collectErrors(page, mayFail = () => false) {
  const errors = [];
  page.on('console', (m) => {
    if (m.type() !== 'error' && m.type() !== 'warning') return;
    if (/You have Reduced Motion enabled/.test(m.text())) return;
    const missing = /^Failed to load resource/.test(m.text()) ? m.location().url : '';
    if (missing && mayFail(missing)) return;
    // Playwright takhle hlásí, že offline kopii zakázal (viz launch)
    if (/Service Worker registration blocked by Playwright/.test(m.text())) return;
    // stroj bez grafické karty (GitHub) u 3D scén hlásí poznámku ovladače o výkonu – s aplikací nesouvisí
    if (/GL Driver Message .*GPU stall due to ReadPixels/.test(m.text())) return;
    errors.push(`[${m.type()}] ${m.text()} ${missing}`.trim().slice(0, 300));
  });
  page.on('pageerror', (e) => errors.push(`[pageerror] ${e.message}`.slice(0, 300)));
  return errors;
}

/** Celá kapitola najednou: kontroly musí projít i oddíly, které jsou při čtení po částech skryté. */
export const wholeChapter = () => localStorage.setItem('biolab.paged', 'false');
