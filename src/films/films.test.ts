import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { filmMs } from '@/components/Film';
import { slugify } from '@/components/sectionNav';
import { CHAPTERS, NUMBERED, getChapter } from '@/content/chapters';
import { GLOSSARY } from '@/content/glossary';
import { hasFilm, loadFilm } from './index';

const words = (s: string) => s.trim().split(/\s+/).length;
const glossary = new Set(GLOSSARY.map((entry) => entry.id));

const FILES = import.meta.glob<string>('../chapters/*/*.tsx', { query: '?raw', import: 'default', eager: true });
/** Zdrojový kód všech částí kapitoly dohromady. */
const source = (id: string) => Object.keys(FILES).filter((path) => path.startsWith(`../chapters/${id}/`)).map((path) => FILES[path]).join('\n');

/** Kolik bodů má shrnutí kapitoly. */
function points(id: string): number {
  // shrnutí téhle kapitoly je obrázek se čtyřmi očíslovanými místy
  if (id === 'puvod-mutaci') return FILES[`../chapters/${id}/LifeCycleRecap.tsx`].match(/^ {4}id: \d,$/gm)!.length;
  const code = FILES[`../chapters/${id}/index.tsx`];
  return code.slice(code.indexOf('kind="summary"')).split('</Section>')[0].match(/<li>/g)?.length ?? 0;
}

const FILMS = [getChapter('prehled'), ...NUMBERED];

it('film má mapa dědičnosti i každá číslovaná kapitola', () => {
  expect(CHAPTERS.filter(({ id }) => hasFilm(id)).map(({ id }) => id)).toEqual(FILMS.map(({ id }) => id));
});

it('úvodní stránka slibuje správnou délku', async () => {
  const lengths = await Promise.all(NUMBERED.map(async ({ id }) => filmMs((await loadFilm(id)).scenes)));
  const minutes = Math.round(lengths.reduce((a, b) => a + b, 0) / 60_000);
  expect(getChapter('uvod').lead).toContain(`${NUMBERED.length} krátkých filmech`);
  expect(getChapter('uvod').lead).toContain(`${minutes} minut`);
  // tlačítko „Dědičnost za půl minuty“
  expect(filmMs((await loadFilm('prehled')).scenes) / 1000).toBeCloseTo(30, -1);
});

describe.each(FILMS)('film $id', ({ id }) => {
  it('má 5 až 8 obrazů, krátké věty a něco na vyzkoušení', async () => {
    const { scenes } = await loadFilm(id);
    expect(scenes.length).toBeGreaterThanOrEqual(5);
    expect(scenes.length).toBeLessThanOrEqual(8);
    expect(scenes.filter(({ say }) => words(say) > 14 || say.length > 72).map(({ say }) => say)).toEqual([]);
    expect(scenes.filter(({ say }) => !/[.?]$/.test(say)).map(({ say }) => say)).toEqual([]);
    expect(scenes.some(({ act }) => act)).toBe(true);
    expect(filmMs(scenes)).toBeLessThan(60_000);
  });

  it('ukazuje každý bod shrnutí kapitoly', async () => {
    const { scenes } = await loadFilm(id);
    const shown = new Set(scenes.flatMap(({ covers = [] }) => covers));
    if (id === 'prehled') return;
    const wanted = Array.from({ length: points(id) }, (_, k) => k + 1);
    expect(wanted.length).toBeGreaterThan(3);
    expect([...shown].sort()).toEqual(wanted);
  });

  it('odkazuje na pojmy a oddíly, které existují', async () => {
    const { scenes } = await loadFilm(id);
    const sections = new Set([...source(id).matchAll(/\btitle="([^"]+)"/g)].map(([, title]) => slugify(title)));
    expect(scenes.flatMap(({ terms = [] }) => terms).filter(([term]) => !glossary.has(term))).toEqual([]);
    expect(scenes.filter(({ see }) => !sections.has(see)).map(({ see }) => see)).toEqual([]);
  });

  it('se nakreslí při jakékoli náhodě a po kolika klepnutích chceš', async () => {
    const { scenes, Stage } = await loadFilm(id);
    for (let seed = 1; seed <= 6; seed++) {
      for (let i = 0; i < scenes.length; i++) {
        const taps = scenes.map((scene) => (scene.act ? seed - 1 + (seed > 4 ? 30 : 0) : 0));
        const html = renderToStaticMarkup(createElement('svg', null, createElement(Stage, { i, taps, seed: seed * 7919 })));
        expect(html).not.toMatch(/NaN|undefined|Infinity/);
      }
    }
  });
});
