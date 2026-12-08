import { describe, expect, it } from 'vitest';
import { createRng } from '@/lib/random';
import { afterSelection, binomial, carriersFromIncidence, hardyWeinberg, selectionCurve, simulateDrift } from './model';

describe('populační genetika', () => {
  it('Hardyho–Weinbergovy podíly dají dohromady 1', () => {
    for (const q of [0, 0.02, 0.3, 0.5, 1]) {
      const g = hardyWeinberg(q);
      expect(g.AA + g.Aa + g.aa).toBeCloseTo(1, 10);
    }
  });

  it('z výskytu 1 : 2 500 vyjde přenašečem asi každý 25.', () => {
    const { q, carriers } = carriersFromIncidence(1 / 2500);
    expect(q).toBeCloseTo(0.02, 10);
    expect(1 / carriers).toBeGreaterThan(25);
    expect(1 / carriers).toBeLessThan(26);
  });

  it('výhodná alela přibývá, bez výhody se nemění; recesivní výhoda začíná pomaleji', () => {
    expect(afterSelection(0.3, 0, 0.5)).toBeCloseTo(0.3, 12);
    expect(afterSelection(0.3, 0.05, 0.5)).toBeGreaterThan(0.3);
    const dom = selectionCurve(0.01, 0.05, 1, 200);
    const rec = selectionCurve(0.01, 0.05, 0, 200);
    expect(dom[200]).toBeGreaterThan(0.7);
    expect(rec[200]).toBeLessThan(dom[200]);
    for (let i = 1; i < dom.length; i++) expect(dom[i]).toBeGreaterThanOrEqual(dom[i - 1]);
  });

  it('binomické losování má správný průměr', () => {
    const rng = createRng(7);
    let sum = 0;
    for (let i = 0; i < 2000; i++) sum += binomial(rng, 100, 0.3);
    expect(sum / 2000).toBeGreaterThan(29);
    expect(sum / 2000).toBeLessThan(31);
  });

  it('drift: malá populace alelu rychle ztratí nebo zafixuje, velká ji drží poblíž výchozí četnosti', () => {
    const rng = createRng(11);
    const small = Array.from({ length: 200 }, () => simulateDrift(rng, { n: 10, p0: 0.5, generations: 100 }));
    const fixedOrLost = small.filter((r) => r[100] === 0 || r[100] === 1).length;
    expect(fixedOrLost / 200).toBeGreaterThan(0.85);
    // teorie: rozptyl po t generacích ≈ p0·q0·(1 − e^(−t/2N)) → SD ≈ 0,11 pro N = 1 000, t = 100
    const big = Array.from({ length: 80 }, () => simulateDrift(rng, { n: 1000, p0: 0.5, generations: 100 })[100]);
    const mean = big.reduce((a, b) => a + b, 0) / big.length;
    const sd = Math.sqrt(big.reduce((a, b) => a + (b - mean) ** 2, 0) / big.length);
    expect(sd).toBeGreaterThan(0.06);
    expect(sd).toBeLessThan(0.17);
    expect(big.every((v) => v > 0 && v < 1)).toBe(true);
  });

  it('neutrální alela se zafixuje zhruba s pravděpodobností rovnou výchozí četnosti', () => {
    const rng = createRng(3);
    const runs = 600;
    let fixed = 0;
    for (let i = 0; i < runs; i++) {
      const r = simulateDrift(rng, { n: 10, p0: 0.2, generations: 400 });
      if (r[r.length - 1] === 1) fixed++;
    }
    expect(fixed / runs).toBeGreaterThan(0.14);
    expect(fixed / runs).toBeLessThan(0.26);
  });

  it('po fixaci nebo ztrátě se četnost už nemění', () => {
    const rng = createRng(5);
    const r = simulateDrift(rng, { n: 5, p0: 0.5, generations: 300 });
    const end = r.findIndex((p) => p === 0 || p === 1);
    expect(end).toBeGreaterThan(0);
    for (let i = end; i < r.length; i++) expect(r[i]).toBe(r[end]);
  });
});
