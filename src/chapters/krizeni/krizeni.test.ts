import { describe, expect, it } from 'vitest';
import { createRng } from '@/lib/random';
import { TRAITS, cross } from '@/lib/genetics/inheritance';
import {
  binom,
  dihybridClasses,
  drawGamete,
  exactRatioProbability,
  fallacy,
  familyStats,
  gameteProbs,
  genoText,
  keyPhenotype,
  makeFamily,
  phenoShort,
} from './logic';

describe('popisky', () => {
  it('genotyp s horními indexy', () => {
    expect(genoText(TRAITS.colorblind, ['N', 'd'], 'F')).toBe('XᴺXᵈ');
    expect(genoText(TRAITS.colorblind, ['d'], 'M')).toBe('XᵈY');
    expect(genoText(TRAITS.abo, ['O', 'A'], null)).toBe('A0');
    expect(genoText(TRAITS.hemophilia, ['h'], 'M')).toBe('XʰY');
  });
  it('krátké fenotypy podle pohlaví', () => {
    expect(phenoShort('colorblind', 'cb', 'M')).toBe('barvoslepý');
    expect(phenoShort('colorblind', 'cb', 'F')).toBe('barvoslepá');
    expect(phenoShort('cf', 'carrier', null)).toBe('přenašeč');
    // u genů na X bez určeného pohlaví neutrální tvar (rodina se syny i dcerami)
    expect(phenoShort('colorblind', 'cb', null)).toBe('barvoslepé');
    expect(phenoShort('hemophilia', 'hemo', 'F')).toBe('hemofilie');
  });
});

describe('rodiny', () => {
  it('binomické rozdělení se sčítá na 1', () => {
    const s = [0, 1, 2, 3, 4].reduce((a, k) => a + binom(4, k, 0.25), 0);
    expect(s).toBeCloseTo(1);
    expect(binom(4, 1, 0.25)).toBeCloseTo(0.421875);
  });

  it('přesná shoda s poměrem 1 : 2 : 1 je jen v 18,75 % rodin', () => {
    const res = cross(TRAITS.cf, ['N', 'c'], ['N', 'c']);
    expect(exactRatioProbability(res, 4)).toBeCloseTo(0.1875);
    const abo = cross(TRAITS.abo, ['A', 'O'], ['B', 'O']);
    expect(exactRatioProbability(abo, 4)).toBeCloseTo(24 / 256);
  });

  it('u genů na X rozlišuje přesná shoda syny a dcery (4 políčka po 25 %)', () => {
    const res = cross(TRAITS.colorblind, ['N', 'd'], ['N']);
    expect(exactRatioProbability(res, 4)).toBeCloseTo(24 / 256);
    const kid = (sex: 'F' | 'M', g: string[]) => ({ sex, genotype: g, phenotype: TRAITS.colorblind.phenotype(g, sex), egg: g[0], sperm: sex === 'M' ? 'Y' : g[1] });
    const square = [kid('F', ['N', 'N']), kid('F', ['N', 'd']), kid('M', ['N']), kid('M', ['d'])];
    expect(familyStats(square, res, 'cb')).toEqual({ hits: 1, matches: true });
    // stejné fenotypy, ale dvě zdravé dcery místo zdravého syna – čtverci to neodpovídá
    const skewed = [kid('F', ['N', 'N']), kid('F', ['N', 'N']), kid('F', ['N', 'd']), kid('M', ['d'])];
    expect(familyStats(skewed, res, 'cb').matches).toBe(false);
  });

  it('klíčový fenotyp a statistika rodiny', () => {
    const res = cross(TRAITS.cf, ['N', 'c'], ['N', 'c']);
    expect(keyPhenotype(res).phenotype.id).toBe('cf');
    const rng = createRng(5);
    let matches = 0;
    const N = 4000;
    for (let i = 0; i < N; i++) if (familyStats(makeFamily(rng, TRAITS.cf, ['N', 'c'], ['N', 'c']), res, 'cf').matches) matches++;
    expect(matches / N).toBeGreaterThan(0.16);
    expect(matches / N).toBeLessThan(0.215);
  });

  it('hráčský omyl: čtvrté dítě má zase asi 25 %', () => {
    const r = fallacy(createRng(9), 20000, 'none');
    expect(r.selected / r.families).toBeGreaterThan(0.39);
    expect(r.selected / r.families).toBeLessThan(0.45);
    expect(r.fourthHit / r.selected).toBeGreaterThan(0.23);
    expect(r.fourthHit / r.selected).toBeLessThan(0.27);
  });
});

describe('dva geny', () => {
  it('nezávislé geny dávají 9 : 3 : 3 : 1', () => {
    const c = dihybridClasses(0.5);
    expect(c.AB).toBeCloseTo(9 / 16);
    expect(c.Ab).toBeCloseTo(3 / 16);
    expect(c.aB).toBeCloseTo(3 / 16);
    expect(c.ab).toBeCloseTo(1 / 16);
  });

  it('úplná vazba dává 3 : 1', () => {
    const c = dihybridClasses(0);
    expect(c.AB).toBeCloseTo(0.75);
    expect(c.ab).toBeCloseTo(0.25);
    expect(c.Ab).toBeCloseTo(0);
  });

  it('simulovaná meióza dává rekombinantní gamety s podílem r', () => {
    const rng = createRng(3);
    for (const r of [0.05, 0.2, 0.4]) {
      let rec = 0;
      const N = 20000;
      for (let i = 0; i < N; i++) if (drawGamete(rng, i, true, r, 0.3, 0.6).recombinant) rec++;
      expect(rec / N).toBeGreaterThan(r - 0.015);
      expect(rec / N).toBeLessThan(r + 0.015);
    }
    let rec = 0;
    for (let i = 0; i < 20000; i++) if (drawGamete(rng, i, false, 0.5, 0, 0).recombinant) rec++;
    expect(rec / 20000).toBeGreaterThan(0.48);
    expect(rec / 20000).toBeLessThan(0.52);
    const p = gameteProbs(0.1);
    expect(p.AB + p.ab + p.Ab + p.aB).toBeCloseTo(1);
  });
});
