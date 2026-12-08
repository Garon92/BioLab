import { describe, expect, it } from 'vitest';
import { nbsp } from '@/lib/format';
import { AUTOSOMES, CHROMOSOMES, chromosome } from '@/lib/genetics/chromosomes';
import { CHROMOSOME_IDS, bornCount, copiesZoom, outcome } from './aneuploidy';

describe('aneuploidie – výsledky', () => {
  it('pokrývá všech 24 chromozomů', () => {
    expect(CHROMOSOME_IDS).toHaveLength(24);
    for (const mode of ['tri', 'mono'] as const) {
      for (const id of CHROMOSOME_IDS) {
        const o = outcome(mode, id);
        expect(o.title.length).toBeGreaterThan(3);
        expect(o.text.length).toBeGreaterThan(40);
        expect(o.copies).toHaveLength(mode === 'tri' ? 3 : 2);
      }
    }
  });

  it('trisomie: narodí se 21, X, Y; vzácně 13 a 18; ostatní zaniknou', () => {
    expect(bornCount('tri')).toEqual({ born: 3, rare: 2, lost: 19 });
    expect(outcome('tri', '21').viability).toBe('born');
    expect(outcome('tri', '13').viability).toBe('rare');
    expect(outcome('tri', '18').viability).toBe('rare');
    expect(outcome('tri', '16').viability).toBe('lost');
  });

  it('monosomie: přežije jen 45,X', () => {
    expect(bornCount('mono')).toEqual({ born: 2, rare: 0, lost: 22 });
    expect(outcome('mono', 'X').karyotype).toBe('45,X');
    expect(outcome('mono', 'Y').karyotype).toBe('45,X');
  });

  it('trisomie, se kterými se dá narodit, jsou tři autozomy s nejmenším počtem genů', () => {
    const fewest = [...AUTOSOMES].sort((a, b) => a.genesApprox - b.genesApprox).slice(0, 3).map((c) => c.id);
    expect(new Set(fewest)).toEqual(new Set(['13', '18', '21']));
  });

  it('trisomie 8, 9 a 22: skoro vždy potrat, ale zmínka o vzácně narozených dětech s mozaikou', () => {
    for (const id of ['8', '9', '22']) {
      const o = outcome('tri', id);
      expect(o.viability).toBe('lost');
      expect(o.text).toContain('skoro vždy');
      expect(o.text).toContain('mozaik');
    }
    // ostatní „ztracené“ trisomie bez výjimky
    expect(outcome('tri', '1').text).not.toContain('mozaik');
  });

  it('texty projdou typografií aplikace: tisíce ani číslo se slovem se nezalomí', () => {
    // pevné mezery doplňuje aplikace (src/lib/typography.ts), texty jsou obyčejné řetězce
    expect(outcome('tri', 'X').text).toContain('1 000');
    expect(nbsp(outcome('tri', 'X').text)).toContain('1\u00a0000');
    expect(nbsp(outcome('tri', '21').text)).not.toMatch(/\d [a-zá-ž]/);
  });

  it('karta: malé chromozomy se zvětší celým násobkem, velké ne; X : Y zůstane v poměru', () => {
    const longest = Math.max(...CHROMOSOMES.map((c) => c.lengthMb));
    const px = (id: string) => 96 * (chromosome(id).lengthMb / longest);
    const zoomOf = (mode: 'tri' | 'mono', id: string) => copiesZoom(Math.max(...outcome(mode, id).copies.map((c) => px(c ?? id))));
    expect(zoomOf('tri', '21')).toBe(5);
    expect(zoomOf('tri', '13')).toBe(2);
    expect(zoomOf('tri', '1')).toBe(1);
    expect(zoomOf('tri', 'Y')).toBe(1); // XYY: nejdelší je X
    for (const mode of ['tri', 'mono'] as const) {
      for (const id of CHROMOSOME_IDS) {
        const z = zoomOf(mode, id);
        const drawn = Math.max(...outcome(mode, id).copies.map((c) => px(c ?? id))) * z;
        expect(Number.isInteger(z)).toBe(true);
        expect(drawn).toBeGreaterThanOrEqual(48);
        expect(drawn).toBeLessThanOrEqual(96);
      }
    }
  });
});
