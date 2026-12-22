/** Registr kapitol a další obsah z src/ pro skripty, které běží mimo prohlížeč. */
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

/** Načte moduly z src/content/ (TypeScript, zkratka @/) stejně, jako je čte aplikace. */
export async function loadContent(...names) {
  const vite = await createServer({
    root: fileURLToPath(new URL('../../', import.meta.url)),
    mode: 'production',
    logLevel: 'error',
    appType: 'custom',
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  });
  try {
    return await Promise.all(names.map((name) => vite.ssrLoadModule(`/src/content/${name}.ts`)));
  } finally {
    await vite.close();
  }
}
