import { describe, expect, it } from 'vitest';
import { createRng } from '@/lib/random';
import { countCrossovers, fertilize, makeGamete } from '@/lib/genetics/meiosis';
import {
  FATHER,
  MOTHER,
  NO_MATCH,
  grandparentShares,
  makeGameteScaled,
  nuclearDnaFromParents,
  sharedSegments,
  simulateFamily,
  summarize,
  wholeFrom,
} from './sim';

describe('oplození – simulace', () => {
  it('autozomy jsou přesně napůl od matky a od otce', () => {
    const rng = createRng(3);
    for (let i = 0; i < 50; i++) {
      const child = fertilize(makeGamete(rng, MOTHER), makeGamete(rng, FATHER));
      const s = grandparentShares(child);
      expect(s.mgm + s.mgf).toBeCloseTo(0.5, 9);
      expect(s.pgm + s.pgf).toBeCloseTo(0.5, 9);
    }
  });

  it('dcera má otcovský X celý od babičky z otcovy strany, syn má Y celý od dědy', () => {
    const rng = createRng(11);
    let daughters = 0;
    let sons = 0;
    for (let i = 0; i < 200; i++) {
      const child = fertilize(makeGamete(rng, MOTHER), makeGamete(rng, FATHER));
      if (child.sex === 'F') {
        daughters++;
        expect(child.fromFather.kind).toBe('X');
        expect(wholeFrom(child.fromFather.chromatid, 'pgm')).toBe(true);
      } else {
        sons++;
        expect(child.fromFather.kind).toBe('Y');
        expect(wholeFrom(child.fromFather.chromatid, 'pgf')).toBe(true);
      }
    }
    expect(daughters).toBeGreaterThan(70);
    expect(sons).toBeGreaterThan(70);
  });

  it('skutečná mapa: ~25 % od babičky, sourozenci ~50 %, rozptyl v rozumných mezích', () => {
    const rng = createRng(2024);
    const mgm: number[] = [];
    const sib: number[] = [];
    for (let i = 0; i < 1000; i++) {
      const r = simulateFamily(rng, 1);
      mgm.push(r.mgm);
      sib.push(r.sib);
    }
    const a = summarize(mgm);
    const b = summarize(sib);
    expect(a.mean).toBeGreaterThan(0.24);
    expect(a.mean).toBeLessThan(0.26);
    expect(b.mean).toBeGreaterThan(0.49);
    expect(b.mean).toBeLessThan(0.51);
    expect(a.lo95).toBeGreaterThan(0.15);
    expect(a.hi95).toBeLessThan(0.35);
    expect(b.lo95).toBeGreaterThan(0.38);
    expect(b.hi95).toBeLessThan(0.62);
  }, 30000);

  it('bez crossing-overů je rozptyl větší, s 10× víc menší', () => {
    const rng = createRng(5);
    const run = (factor: 0 | 1 | 10) => {
      const v: number[] = [];
      for (let i = 0; i < 600; i++) v.push(simulateFamily(rng, factor).mgm);
      const s = summarize(v);
      return s.hi95 - s.lo95;
    };
    const w0 = run(0);
    const w1 = run(1);
    const w10 = run(10);
    expect(w0).toBeGreaterThan(w1);
    expect(w1).toBeGreaterThan(w10);
    // 10× víc crossing-overů je pomalé (~2 ms na rodinu); při zatíženém stroji by výchozích 5 s nestačilo
  }, 30000);

  it('počty crossing-overů ve škálovaných gametách', () => {
    const rng = createRng(9);
    let e0 = 0;
    let e10 = 0;
    for (let i = 0; i < 100; i++) {
      e0 += countCrossovers(makeGameteScaled(rng, MOTHER, 0));
      e10 += countCrossovers(makeGameteScaled(rng, MOTHER, 10));
    }
    expect(e0).toBe(0);
    expect(e10 / 100).toBeGreaterThan(300);
  });

  it('porovnání úseků', () => {
    const a = [
      { start: 0, end: 0.4, origin: 'mgm' },
      { start: 0.4, end: 1, origin: 'mgf' },
    ];
    const b = [
      { start: 0, end: 0.7, origin: 'mgm' },
      { start: 0.7, end: 1, origin: 'mgf' },
    ];
    const s = sharedSegments(a, b);
    expect(s).toEqual([
      { start: 0, end: 0.4, origin: 'mgm' },
      { start: 0.4, end: 0.7, origin: NO_MATCH },
      { start: 0.7, end: 1, origin: 'mgf' },
    ]);
  });

  it('syn má od matky o něco víc jaderné DNA', () => {
    expect(nuclearDnaFromParents('F').momShare).toBeCloseTo(0.5, 9);
    const son = nuclearDnaFromParents('M');
    expect(son.momShare).toBeGreaterThan(0.505);
    expect(son.momShare).toBeLessThan(0.512);
  });
});
