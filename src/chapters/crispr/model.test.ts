import { describe, expect, it } from 'vitest';
import { HBB_CDS } from '@/lib/genetics/genes';
import { createRng } from '@/lib/random';
import { CUT, SICKLE_CDS, SICKLE_INDEX, TARGET, guideUnderTop, pamOnBottom, repairHdr, repairNhej } from './model';

describe('CRISPR na genu HBB', () => {
  it('srpkovitá alela se liší jen bází c.20 (GAG → GTG)', () => {
    expect(SICKLE_CDS.length).toBe(HBB_CDS.length);
    expect(HBB_CDS.slice(18, 21)).toBe('GAG');
    expect(SICKLE_CDS.slice(18, 21)).toBe('GTG');
    expect([...SICKLE_CDS].filter((b, i) => b !== HBB_CDS[i]).length).toBe(1);
  });

  it('PAM je NGG na spodním vlákně, vodicí RNA má 20 písmen a střih leží u mutace', () => {
    expect(pamOnBottom(SICKLE_CDS)).toMatch(/^[ACGT]GG$/);
    expect(guideUnderTop(SICKLE_CDS)).toHaveLength(20);
    expect(TARGET[1] - TARGET[0] + 1).toBe(20);
    // střih 3 báze od PAM (na straně PAM je začátek cíle)
    expect(CUT - TARGET[0]).toBe(3);
    expect(Math.abs(CUT - SICKLE_INDEX)).toBeLessThanOrEqual(2);
  });

  it('oprava podle předlohy vrátí přesně zdravý gen', () => {
    const r = repairHdr();
    expect(r.seq).toBe(HBB_CDS);
    expect(r.analysis.kind).toBe('none');
  });

  it('slepení konců změní délku genu a většinou posune čtecí rámec', () => {
    const rng = createRng(4);
    let frameshift = 0;
    for (let i = 0; i < 200; i++) {
      const r = repairNhej(rng);
      expect(r.seq.length).not.toBe(SICKLE_CDS.length);
      if (r.analysis.kind === 'frameshift') frameshift++;
    }
    expect(frameshift / 200).toBeGreaterThan(0.55);
  });
});
