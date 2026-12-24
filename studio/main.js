import { Engine } from './engine.js';

/**
 * Studio: /studio/?film=prehled&size=1280x720 – window.studio.frame(t, vzorky) vykreslí snímek v čase t.
 * Bez parametru nahraj se film přehrává živě v hrubé kvalitě.
 */
const q = new URLSearchParams(location.search);
const [w, h] = (q.get('size') ?? '1280x720').split('x').map(Number);
const canvas = document.getElementById('platno');
Object.assign(canvas, { width: w, height: h });
const engine = new Engine(canvas, w, h);
const film = await (await import(`./films/${q.get('film') ?? 'zkouska'}.js`)).default({ aspect: w / h, query: q });

const wait = () => engine.renderer.getContext().finish();
window.studio = {
  film,
  engine,
  frame(t, samples = 32) { engine.frame(film, t, samples); wait(); },
  async picture(t, samples = 32, type = 'image/png', quality = 0.97) {
    this.frame(t, samples);
    const blob = await new Promise((r) => canvas.toBlob(r, type, quality));
    const bytes = new Uint8Array(await blob.arrayBuffer());
    let s = '';
    for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 32768));
    return btoa(s);
  },
};
document.title = `studio ${q.get('film')}`;
if (!q.has('nahraj')) {
  const t0 = performance.now();
  const loop = () => { engine.frame(film, ((performance.now() - t0) / 1000) % film.duration, 3); requestAnimationFrame(loop); };
  loop();
}
