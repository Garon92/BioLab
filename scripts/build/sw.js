/**
 * BioLab bez internetu (service worker). Seznam souborů a verzi doplní při buildu scripts/build/finish.mjs.
 *
 * - Stránky bere nejdřív ze sítě, takže novou verzi čtenář uvidí hned po nasazení. Uloženou kopii dostane,
 *   jen když síť neodpoví.
 * - Soubory v assets/ mají v názvu otisk obsahu a nikdy se nemění, proto je bere rovnou z uložené kopie.
 */
const VERSION = '__VERSION__';
const FILES = __FILES__;

// na stejné doméně můžou běžet i jiné projekty, cizí úložiště se proto pozná podle předpony
const PREFIX = 'biolab-';
const CACHE = PREFIX + VERSION;
const ROOT = self.registration.scope;
const ASSETS = `${ROOT}assets/`;
/** jak dlouho čekat na síť, než se ukáže uložená stránka (slabý signál ve vlaku) */
const PATIENCE_MS = 4000;

/** Uloží celou aplikaci. Co je už v některé starší verzi, znovu nestahuje; přerušené stahování naváže. */
async function store() {
  const cache = await caches.open(CACHE);
  const queue = [...FILES];
  const worker = async () => {
    for (let file = queue.shift(); file !== undefined; file = queue.shift()) {
      const url = new URL(file, ROOT).href;
      const asset = url.startsWith(ASSETS);
      let response = asset ? await caches.match(url) : undefined;
      if (!response) {
        // stránky mimo assets/ mají stálý název: mezipaměť prohlížeče by mohla vrátit starou
        response = await fetch(url, { cache: asset ? 'default' : 'reload' });
        if (!response.ok) throw new Error(`${file}: ${response.status}`);
      }
      await cache.put(url, response);
    }
  };
  // jen tři najednou, ať stahování nezdržuje kapitolu, kterou si čtenář právě otevírá
  await Promise.all([worker(), worker(), worker()]);
}

/** Předchozí verzi ještě nechá (může být otevřená v jiné záložce), ale jen to, co nová nemá. Starší smaže. */
async function tidy() {
  const old = (await caches.keys()).filter((name) => name.startsWith(PREFIX) && name !== CACHE);
  const previous = old.pop();
  await Promise.all(old.map((name) => caches.delete(name)));
  if (!previous) return;
  const [now, before] = await Promise.all([caches.open(CACHE), caches.open(previous)]);
  const current = new Set((await now.keys()).map((r) => r.url));
  for (const request of await before.keys()) if (current.has(request.url)) await before.delete(request);
}

self.addEventListener('install', (event) => {
  event.waitUntil(store().then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(tidy().then(() => self.clients.claim()));
});

const saved = (url) => caches.match(url, { ignoreSearch: true });

async function page(request) {
  // GitHub Pages dovolí prohlížeči držet stránku 10 minut; no-cache ji pokaždé ověří, a novou verzi tak ukáže hned
  const network = fetch(request, { cache: 'no-cache' });
  // když se mezitím ukáže uložená kopie, pozdní chyba sítě už nikoho nezajímá
  network.catch(() => {});
  try {
    const slow = new Promise((_, reject) => setTimeout(() => reject(new Error('síť neodpovídá')), PATIENCE_MS));
    return await Promise.race([network, slow]);
  } catch {
    const { origin, pathname } = new URL(request.url);
    const url = origin + pathname;
    const hit = await saved(url);
    if (hit) return hit;
    // adresa bez lomítka na konci nebo neznámá stránka: přesměruje stejně jako web
    for (const other of [`${url}/`, ROOT]) if (await saved(other)) return Response.redirect(other);
    return network;
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || !request.url.startsWith(ROOT)) return;
  // videa v offline kopii nejsou a prohlížeč si je stahuje po kouskách: ať si je řídí sám
  if (request.url.startsWith(`${ROOT}filmy/`)) return;
  if (request.mode === 'navigate') event.respondWith(page(request));
  else if (request.url.startsWith(ASSETS)) event.respondWith(saved(request.url).then((hit) => hit ?? fetch(request)));
  else event.respondWith(fetch(request).catch(async () => (await saved(request.url)) ?? Response.error()));
});
