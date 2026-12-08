import { describe, expect, it } from 'vitest';
import { chapterIdFromHash } from './route';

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
