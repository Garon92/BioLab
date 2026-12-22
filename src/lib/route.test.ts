import { describe, expect, it } from 'vitest';
import { CHAPTERS } from '@/content/chapters';
import { pagePath, pageTitle } from '@/content/pages';
import { chapterHref, chapterIdFromHash, siteRoot } from './route';

describe('chapterIdFromHash', () => {
  it('vrátí id kapitoly z běžné adresy', () => {
    expect(chapterIdFromHash('#meioza')).toBe('meioza');
    expect(chapterIdFromHash('meioza')).toBe('meioza');
  });
  it('snese odchylky ze sdílených odkazů', () => {
    expect(chapterIdFromHash('#MEIOZA')).toBe('meioza');
    expect(chapterIdFromHash('#/meioza')).toBe('meioza');
    expect(chapterIdFromHash('#meioza/')).toBe('meioza');
    expect(chapterIdFromHash('#meioza?utm_source=x')).toBe('meioza');
    expect(chapterIdFromHash('#krevni-skupiny&fbclid=1')).toBe('krevni-skupiny');
    expect(chapterIdFromHash('#%20crispr%20')).toBe('crispr');
  });
  it('prázdná nebo rozbitá adresa dá prázdný řetězec', () => {
    expect(chapterIdFromHash('')).toBe('');
    expect(chapterIdFromHash('#')).toBe('');
    expect(chapterIdFromHash('#%E0%A4%A')).toBe('');
  });
});

describe('adresy stránek', () => {
  it('pozná kořen webu na každé jeho stránce', () => {
    for (const root of ['/', '/BioLab/', '/a/b/']) {
      for (const page of ['', 'index.html', 'crispr', 'crispr/', 'crispr/index.html', 'krevni-skupiny/', 'CRISPR/']) {
        expect(siteRoot(root + page)).toBe(root);
      }
    }
  });
  it('každá kapitola má vlastní adresu a titulek, úvod leží v kořeni', () => {
    const hrefs = CHAPTERS.map((c) => chapterHref(c.id));
    expect(new Set(hrefs).size).toBe(CHAPTERS.length);
    expect(new Set(CHAPTERS.map((c) => pageTitle(c.id))).size).toBe(CHAPTERS.length);
    expect(chapterHref('uvod')).toBe('/');
    expect(chapterHref('crispr')).toBe('/crispr/');
    for (const c of CHAPTERS) if (c.id !== 'uvod') expect(chapterIdFromHash(pagePath(c.id))).toBe(c.id);
  });
});
