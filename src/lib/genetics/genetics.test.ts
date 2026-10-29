import { describe, expect, it } from 'vitest';
import { createRng } from '../random';
import {
  GENETIC_CODE,
  analyzeMutation,
  complement,
  dnaToRna,
  reverseComplement,
  translate,
  codonsFor,
  substitute,
  deleteRange,
  insertAt,
} from './dna';
import { HBB_CDS, HBB_PRESETS, HBB_PROTEIN_MATURE, HBB_EXONS } from './genes';
import { AUTOSOMES, CHROMOSOMES, expectedCrossovers } from './chromosomes';
import {
  makeBivalent,
  originAt,
  solid,
  simulateMeiosis,
  founderGenome,
  makeGamete,
  fertilize,
  originShares,
  siblingSharedFraction,
  sameOriginFraction,
  countCrossovers,
  normalize,
} from './meiosis';
import { TRAITS, cross, randomChild, haplotypeGametes, genotypeText, possibleGenotypes, gametesOf } from './inheritance';

describe('DNA a genetický kód', () => {
  it('párování bází', () => {
    expect(complement('ATGC')).toBe('TACG');
    expect(reverseComplement('ATGC')).toBe('GCAT');
    expect(dnaToRna('ATGT')).toBe('AUGU');
  });

  it('genetický kód má 64 kodonů, 3 stopy a 20 aminokyselin', () => {
    const codes = Object.values(GENETIC_CODE);
    expect(codes.length).toBe(64);
    expect(codes.filter((c) => c === '*').length).toBe(3);
    expect(new Set(codes.filter((c) => c !== '*')).size).toBe(20);
    expect(GENETIC_CODE.AUG).toBe('M');
    expect(GENETIC_CODE.UGG).toBe('W');
    expect(GENETIC_CODE.UGA).toBe('*');
    expect(codonsFor('L').length).toBe(6);
    expect(codonsFor('S').length).toBe(6);
    expect(codonsFor('R').length).toBe(6);
    expect(codonsFor('M').length).toBe(1);
  });

  it('HBB se přeloží na skutečný β-globin', () => {
    expect(HBB_CDS.length).toBe(444);
    const t = translate(HBB_CDS);
    expect(t.protein.length).toBe(147);
    expect(t.protein.slice(1)).toBe(HBB_PROTEIN_MATURE);
    expect(t.stopIndex).toBe(147);
    expect(HBB_EXONS[HBB_EXONS.length - 1].to).toBe(444);
  });

  it('přednastavené mutace HBB mají správný typ', () => {
    const byId = Object.fromEntries(HBB_PRESETS.map((p) => [p.id, analyzeMutation(HBB_CDS, p.apply(HBB_CDS))]));
    expect(byId.hbs.kind).toBe('missense');
    expect(byId.hbs.changedPositions).toEqual([7]);
    expect(byId.hbs.altProtein[6]).toBe('V');
    expect(byId.hbc.kind).toBe('missense');
    expect(byId.hbc.altProtein[6]).toBe('K');
    expect(byId.cd39.kind).toBe('nonsense');
    expect(byId.cd39.altProtein.length).toBe(39);
    expect(byId.fs4142.kind).toBe('frameshift');
    expect(byId.silent.kind).toBe('silent');
  });

  it('ostatní typy mutací', () => {
    expect(analyzeMutation(HBB_CDS, HBB_CDS).kind).toBe('none');
    expect(analyzeMutation(HBB_CDS, substitute(HBB_CDS, 1, 'C')).kind).toBe('start-loss');
    expect(analyzeMutation(HBB_CDS, deleteRange(HBB_CDS, 30, 3)).kind).toBe('inframe-indel');
    expect(analyzeMutation(HBB_CDS, insertAt(HBB_CDS, 30, 'A')).kind).toBe('frameshift');
    // stop TAA → CAA (glutamin) = ztráta stopu
    expect(analyzeMutation(HBB_CDS, substitute(HBB_CDS, 441, 'C')).kind).toBe('stop-loss');
  });
});

describe('Chromozomy', () => {
  it('24 různých chromozomů, ~20 000 genů, ~3 100 Mb', () => {
    expect(CHROMOSOMES.length).toBe(24);
    const genes = CHROMOSOMES.reduce((a, c) => a + c.genesApprox, 0);
    expect(genes).toBeGreaterThan(19000);
    expect(genes).toBeLessThan(21000);
    const mb = CHROMOSOMES.filter((c) => c.id !== 'Y').reduce((a, c) => a + c.lengthMb, 0);
    expect(mb).toBeGreaterThan(3000);
    expect(mb).toBeLessThan(3150);
  });

  it('počet crossing-overů na gametu: ženy ~42, muži ~26', () => {
    const f = AUTOSOMES.reduce((a, c) => a + expectedCrossovers(c.id, 'F'), 0);
    const m = AUTOSOMES.reduce((a, c) => a + expectedCrossovers(c.id, 'M'), 0);
    expect(f).toBeGreaterThan(41);
    expect(f).toBeLessThan(43);
    expect(m).toBeGreaterThan(25);
    expect(m).toBeLessThan(27);
  });
});

describe('Meióza', () => {
  it('crossing-over zachová na každé pozici 2 chromatidy od každého homologu', () => {
    const rng = createRng(1);
    for (let t = 0; t < 200; t++) {
      const cen = 0.2 + rng.next() * 0.6;
      const biv = makeBivalent(solid('A'), solid('B'), cen, [
        { pos: 0.05 + rng.next() * 0.9, a: rng.int(0, 1) as 0 | 1, b: rng.int(2, 3) as 2 | 3 },
        { pos: 0.05 + rng.next() * 0.9, a: rng.int(0, 1) as 0 | 1, b: rng.int(2, 3) as 2 | 3 },
        { pos: 0.05 + rng.next() * 0.9, a: rng.int(0, 1) as 0 | 1, b: rng.int(2, 3) as 2 | 3 },
      ]);
      for (let x = 0.01; x < 1; x += 0.02) {
        const origins = biv.chromatids.map((c) => originAt(c, x));
        expect(origins.filter((o) => o === 'A').length).toBe(2);
      }
      // centromera zůstává svému homologu
      expect(originAt(biv.chromatids[0], cen)).toBe('A');
      expect(originAt(biv.chromatids[1], cen)).toBe('A');
      expect(originAt(biv.chromatids[2], cen)).toBe('B');
      expect(originAt(biv.chromatids[3], cen)).toBe('B');
      for (const c of biv.chromatids) {
        expect(c[0].start).toBe(0);
        expect(c[c.length - 1].end).toBe(1);
      }
    }
  });

  it('jedno chiasma na dlouhém raménku vymění konce', () => {
    const biv = makeBivalent(solid('A'), solid('B'), 0.4, [{ pos: 0.7, a: 1, b: 2 }]);
    expect(biv.chromatids[0]).toEqual([{ start: 0, end: 1, origin: 'A' }]);
    expect(biv.chromatids[1]).toEqual(normalize([{ start: 0, end: 0.7, origin: 'A' }, { start: 0.7, end: 1, origin: 'B' }]));
    expect(biv.chromatids[2]).toEqual(normalize([{ start: 0, end: 0.7, origin: 'B' }, { start: 0.7, end: 1, origin: 'A' }]));
  });

  it('chiasma na krátkém raménku vymění konec p, centromera zůstane', () => {
    const biv = makeBivalent(solid('A'), solid('B'), 0.5, [{ pos: 0.2, a: 0, b: 3 }]);
    expect(biv.chromatids[0]).toEqual([{ start: 0, end: 0.2, origin: 'B' }, { start: 0.2, end: 1, origin: 'A' }]);
    expect(biv.chromatids[3]).toEqual([{ start: 0, end: 0.2, origin: 'A' }, { start: 0.2, end: 1, origin: 'B' }]);
  });

  it('meióza dá 4 gamety a každá má jeden chromozom z každého páru', () => {
    const rng = createRng(7);
    const trace = simulateMeiosis(rng, [
      { id: '1', homologA: solid('mom'), homologB: solid('dad'), centromere: 0.45 },
      { id: '2', homologA: solid('mom'), homologB: solid('dad'), centromere: 0.3 },
    ]);
    expect(trace.gametes.length).toBe(4);
    for (const g of trace.gametes) expect(g.length).toBe(2);
    // všechny 4 stopy každého páru skončí v nějaké gametě právě jednou
    for (let i = 0; i < 2; i++) {
      expect(new Set(trace.gametes.map((g) => g[i])).size).toBe(4);
    }
  });

  it('dítě má v průměru 25 % DNA od každého prarodiče, sourozenci sdílí ~50 %', () => {
    const rng = createRng(42);
    const mother = founderGenome('F', 'mgm', 'mgf');
    const father = founderGenome('M', 'pgm', 'pgf');
    const shares: number[] = [];
    const sib: number[] = [];
    let crossoversEgg = 0;
    let crossoversSperm = 0;
    const N = 400;
    for (let i = 0; i < N; i++) {
      const egg = makeGamete(rng, mother);
      const sperm = makeGamete(rng, father);
      crossoversEgg += countCrossovers(egg);
      crossoversSperm += countCrossovers(sperm);
      const a = fertilize(egg, sperm);
      const b = fertilize(makeGamete(rng, mother), makeGamete(rng, father));
      shares.push(originShares(a).mgm ?? 0);
      sib.push(siblingSharedFraction(a, b));
    }
    const mean = (xs: number[]) => xs.reduce((s, x) => s + x, 0) / xs.length;
    expect(mean(shares)).toBeGreaterThan(0.235);
    expect(mean(shares)).toBeLessThan(0.265);
    expect(mean(sib)).toBeGreaterThan(0.47);
    expect(mean(sib)).toBeLessThan(0.53);
    expect(Math.min(...sib)).toBeGreaterThan(0.3);
    expect(Math.max(...sib)).toBeLessThan(0.7);
    // simulované gamety mají stejný průměr jako FACTS (i s povinným chiasmatem)
    expect(crossoversEgg / N).toBeGreaterThan(41);
    expect(crossoversEgg / N).toBeLessThan(43.2);
    expect(crossoversSperm / N).toBeGreaterThan(25);
    expect(crossoversSperm / N).toBeLessThan(27.2);
  });

  it('shoda původu dvou chromatid', () => {
    const a = normalize([{ start: 0, end: 0.5, origin: 'x' }, { start: 0.5, end: 1, origin: 'y' }]);
    const b = normalize([{ start: 0, end: 0.25, origin: 'x' }, { start: 0.25, end: 1, origin: 'y' }]);
    expect(sameOriginFraction(a, b)).toBeCloseTo(0.75);
  });
});

describe('Dědičnost', () => {
  it('AB0: A0 × B0 → každá skupina 25 %', () => {
    const r = cross(TRAITS.abo, ['A', 'O'], ['B', 'O']);
    const p = Object.fromEntries(r.phenotypes.map((x) => [x.phenotype.id, x.p]));
    expect(p).toEqual({ AB: 0.25, A: 0.25, B: 0.25, O: 0.25 });
  });

  it('cystická fibróza: přenašeči → 25 % nemoc, 50 % přenašeč', () => {
    const r = cross(TRAITS.cf, ['N', 'c'], ['N', 'c']);
    const p = Object.fromEntries(r.phenotypes.map((x) => [x.phenotype.id, x.p]));
    expect(p.cf).toBe(0.25);
    expect(p.carrier).toBe(0.5);
    expect(p.healthy).toBe(0.25);
  });

  it('barvoslepost: přenašečka × zdravý → 50 % synů barvoslepých, žádná dcera', () => {
    const r = cross(TRAITS.colorblind, ['N', 'd'], ['N']);
    const cb = r.phenotypes.find((x) => x.phenotype.id === 'cb');
    expect(cb?.bySex).toEqual({ F: 0, M: 0.5 });
    const carrier = r.phenotypes.find((x) => x.phenotype.id === 'carrier');
    expect(carrier?.bySex?.F).toBe(0.5);
    expect(genotypeText(TRAITS.colorblind, ['d'], 'M')).toBe('X^d Y');
    expect(possibleGenotypes(TRAITS.colorblind, 'M').length).toBe(2);
    expect(possibleGenotypes(TRAITS.abo, 'F').length).toBe(6);
    expect(gametesOf(TRAITS.colorblind, ['N'], 'M')).toEqual([
      { allele: 'N', p: 0.5 },
      { allele: 'Y', p: 0.5 },
    ]);
  });

  it('simulace dětí se blíží očekávání', () => {
    const rng = createRng(3);
    let affected = 0;
    const N = 4000;
    for (let i = 0; i < N; i++) {
      if (randomChild(rng, TRAITS.cf, ['N', 'c'], ['N', 'c']).phenotype.status === 'affected') affected++;
    }
    expect(affected / N).toBeGreaterThan(0.22);
    expect(affected / N).toBeLessThan(0.28);
  });

  it('vazba genů', () => {
    const free = haplotypeGametes({ a: 'A', b: 'B' }, { a: 'a', b: 'b' }, 0.5);
    expect(free.map((g) => g.p)).toEqual([0.25, 0.25, 0.25, 0.25]);
    const tight = haplotypeGametes({ a: 'A', b: 'B' }, { a: 'a', b: 'b' }, 0.1);
    expect(tight.filter((g) => g.recombinant).reduce((s, g) => s + g.p, 0)).toBeCloseTo(0.1);
  });
});
