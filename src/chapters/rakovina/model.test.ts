import { describe, expect, it } from 'vitest';
import { createRng } from '@/lib/random';
import { expectedTumors, simulateEye, tumorCount } from './model';

const OPTS = { cells: 400, steps: 60, mu: 1.25e-4 };

describe('dvouzásahová hypotéza', () => {
  it('při zděděné kopii vznikají nádory běžně, bez ní vzácně', () => {
    const rng = createRng(1);
    let inh = 0;
    let spor = 0;
    const eyes = 400;
    for (let i = 0; i < eyes; i++) {
      inh += tumorCount(simulateEye(rng, { ...OPTS, inherited: true }));
      spor += tumorCount(simulateEye(rng, { ...OPTS, inherited: false }));
    }
    expect(inh / eyes).toBeGreaterThan(2);
    expect(inh / eyes).toBeLessThan(4.2);
    expect(spor / eyes).toBeLessThan(0.08);
    expect(inh).toBeGreaterThan(spor * 20);
  });

  it('průměr simulace odpovídá očekávání', () => {
    const rng = createRng(2);
    let sum = 0;
    const eyes = 300;
    for (let i = 0; i < eyes; i++) sum += tumorCount(simulateEye(rng, { ...OPTS, inherited: true }));
    const exp = expectedTumors({ ...OPTS, inherited: true });
    expect(Math.abs(sum / eyes - exp)).toBeLessThan(0.5);
    expect(expectedTumors({ ...OPTS, inherited: false })).toBeLessThan(0.05);
  });

  it('zásahy jen přibývají a nádor vznikne přesně při druhém zásahu', () => {
    const rng = createRng(3);
    const eye = simulateEye(rng, { cells: 50, steps: 30, mu: 0.05, inherited: false });
    for (let t = 1; t < eye.hitsByStep.length; t++)
      for (let c = 0; c < 50; c++) expect(eye.hitsByStep[t][c]).toBeGreaterThanOrEqual(eye.hitsByStep[t - 1][c]);
    for (let c = 0; c < 50; c++) {
      const at = eye.tumorAt[c];
      if (at >= 0) {
        expect(eye.hitsByStep[at][c]).toBe(2);
        expect(eye.hitsByStep[at - 1][c]).toBeLessThan(2);
      }
    }
  });
});
