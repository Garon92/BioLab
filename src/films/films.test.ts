import { describe, expect, it } from 'vitest';
import { slugify } from '@/components/sectionNav';
import { CHAPTERS, NUMBERED, getChapter } from '@/content/chapters';
import data from './filmy.json';
import { FILMS, hasFilm } from './index';
import { LINKS } from './scenes';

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

const WANTED = [getChapter('prehled'), ...NUMBERED];

it('film má mapa dědičnosti i každá číslovaná kapitola', () => {
  expect(CHAPTERS.filter(({ id }) => hasFilm(id)).map(({ id }) => id)).toEqual(WANTED.map(({ id }) => id));
});

it('úvodní stránka slibuje správnou délku', () => {
  const minutes = Math.round(NUMBERED.reduce((sum, { id }) => sum + FILMS[id]!.seconds, 0) / 60);
  expect(getChapter('uvod').lead).toContain(`${NUMBERED.length} krátkých filmech`);
  expect(getChapter('uvod').lead).toContain(`${minutes} minut`);
  // tlačítko „Dědičnost za minutu“
  expect(Math.abs(FILMS.prehled!.seconds - 60)).toBeLessThan(10);
});

describe.each(WANTED)('film $id', ({ id }) => {
  const film = FILMS[id]!;

  it('má 5 až 9 obrazů jdoucích po sobě a vejde se do minuty', () => {
    expect(film.scenes.map((s) => s.id)).toEqual(Object.keys(LINKS[id]!.scenes));
    expect(film.scenes.length).toBeGreaterThanOrEqual(5);
    expect(film.scenes.length).toBeLessThanOrEqual(9);
    const times = [...film.scenes.map(({ at }) => at), film.seconds];
    expect(times[0]).toBe(0);
    // u kratšího obrazu než vteřina by oko nestihlo pochytit, co se děje
    expect(times.slice(1).filter((t, k) => t - times[k] < 1)).toEqual([]);
    expect(film.seconds).toBeLessThan(id === 'prehled' ? 70 : 60);
  });

  it('má v titulcích celé krátké věty napsané, jak se píší', () => {
    const lines = film.scenes.flatMap(({ say }) => say);
    expect(lines.filter((line) => line.split(/\s+/).length > 18)).toEqual([]);
    expect(lines.filter((line) => !/^[\p{Lu}\d].*[.?]$/u.test(line))).toEqual([]);
    // hlas čte „iks“ a „á, té“, v titulcích patří X a A, T
    expect(lines.filter((line) => /(^|[\s„])(iks|ypsilon|er há|[áé]|[bctg]é)(?=[\s,.])/iu.test(line.replace('podle té druhé', '')))).toEqual([]);
  });

  it('ukazuje každý bod shrnutí kapitoly', () => {
    if (id === 'prehled') return;
    const wanted = Array.from({ length: points(id) }, (_, k) => k + 1);
    expect(wanted.length).toBeGreaterThan(3);
    expect([...new Set(film.scenes.flatMap(({ covers }) => covers))].sort()).toEqual(wanted);
  });

  it('vede do oddílů, které existují', () => {
    const sections = new Set([...source(id).matchAll(/\btitle="([^"]+)"/g)].map(([, title]) => slugify(title)));
    expect([film.demo, ...film.scenes.map(({ see }) => see)].filter((see) => !sections.has(see))).toEqual([]);
  });
});

it('každé natočené video patří ke kapitole', () => {
  expect(Object.keys(data).filter((id) => !(id in LINKS))).toEqual([]);
});
