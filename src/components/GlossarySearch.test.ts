import { describe, expect, it } from 'vitest';
import { NUMBERED } from '@/content/chapters';
import { searchLibrary } from './GlossarySearch';

describe('Hledání v kapitolách a pojmech', () => {
  it('nabídne číslované kapitoly v pořadí čtení', () => {
    expect(searchLibrary('').chapters.map((c) => c.id)).toEqual(NUMBERED.map((c) => c.id));
  });

  it('odliší první kapitolu od kapitol 10 až 19', () => {
    for (const q of ['1', '01', 'Kapitola 1.']) {
      expect(searchLibrary(q).chapters.map((c) => c.id)).toEqual(['meritko']);
    }
  });

  it('hledá bez diakritiky a dává přednost shodě na začátku názvu', () => {
    expect(searchLibrary('geny').terms[0].id).toBe('gen');
    const result = searchLibrary('meioza');
    expect(result.chapters.map((c) => c.id)).toEqual(['meioza', 'mitoza-meioza']);
    expect(result.terms[0].id).toBe('meioza');
  });

  it('najde kapitolu i pojem při překlepu a zachová celkový počet výsledků', () => {
    const result = searchLibrary('chromozon');
    expect(result.chapters[0].id).toBe('chromozomy');
    expect(result.terms[0].id).toBe('chromozom');
    expect(result.count).toBeGreaterThan(result.terms.length);
  });

  it('rozumí celé otázce a náhodnému řetězci nepřiřadí výsledky', () => {
    expect(searchLibrary('proč mám modré oči').terms[0].term).toBe('Barva očí');
    expect(searchLibrary('xyzxyzxyz')).toMatchObject({ chapters: [], terms: [], count: 0 });
  });
});
