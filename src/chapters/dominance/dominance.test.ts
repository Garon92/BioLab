import { describe, expect, it } from 'vitest';
import { createRng } from '@/lib/random';
import { possibleGenotypes } from '@/lib/genetics/inheritance';
import { SCENARIOS, SCENARIO_ORDER, fhLdlFold } from './scenarios';
import { QUIZ_TRAITS, explain, explainVariants, makeQuestion, questionKey, quizTrait } from './quiz';

const total = (segs: { value: number }[]) => segs.reduce((s, x) => s + x.value, 0);

describe('buněčná továrna', () => {
  it('cystická fibróza: NN zdravý, Nc přenašeč, cc nemoc', () => {
    const sc = SCENARIOS.cf;
    expect(sc.evaluate('N', 'N').phenotype.status).toBe('healthy');
    expect(sc.evaluate('N', 'c').phenotype.status).toBe('carrier');
    expect(sc.evaluate('c', 'N').phenotype.status).toBe('carrier');
    expect(sc.evaluate('c', 'c').phenotype.status).toBe('affected');
    expect(total(sc.evaluate('N', 'c').meters[0].segments)).toBeCloseTo(0.5);
    expect(sc.evaluate('c', 'N').meters[0].segments[0].origin).toBe('dad');
    expect(sc.evaluate('N', 'N').zygosity).toBe('homozygot');
    expect(sc.evaluate('N', 'c').zygosity).toBe('heterozygot');
  });

  it('AB0: A0 je skupina A, AB skupina AB, 00 skupina 0', () => {
    const sc = SCENARIOS.abo;
    expect(sc.evaluate('A', 'O').phenotype.id).toBe('A');
    expect(sc.evaluate('A', 'B').phenotype.id).toBe('AB');
    expect(sc.evaluate('O', 'O').phenotype.id).toBe('O');
    expect(sc.evaluate('A', 'B').chips?.every((c) => c.on)).toBe(true);
    expect(sc.evaluate('O', 'B').chips?.find((c) => c.id === 'A')?.on).toBe(false);
  });

  it('Huntington: stačí jedna kopie H', () => {
    const sc = SCENARIOS.hd;
    expect(sc.evaluate('h', 'h').phenotype.status).toBe('healthy');
    expect(sc.evaluate('h', 'H').phenotype.status).toBe('affected');
    expect(sc.evaluate('H', 'H').phenotype.status).toBe('affected');
    const r = sc.evaluate('h', 'H');
    expect(total(r.meters[0].segments)).toBeCloseTo(0.5);
    expect(total(r.meters[1].segments)).toBeCloseTo(0.5);
  });

  it('FH: heterozygot je mezi homozygoty', () => {
    const sc = SCENARIOS.fh;
    expect(sc.evaluate('N', 'N').phenotype.status).toBe('healthy');
    expect(sc.evaluate('N', 'f').phenotype.id).toBe('hefh');
    expect(sc.evaluate('f', 'f').phenotype.id).toBe('hofh');
    expect(fhLdlFold(2)).toBeLessThan(fhLdlFold(1));
    expect(fhLdlFold(1)).toBeLessThan(fhLdlFold(0));
  });

  it('srpkovitá anémie: nosič má oba hemoglobiny, nemoc jen SS', () => {
    const sc = SCENARIOS.sickle;
    const as = sc.evaluate('A', 'S');
    expect(as.phenotype.status).toBe('carrier');
    expect(total(as.meters[0].segments)).toBeCloseTo(0.6);
    expect(total(as.meters[1].segments)).toBeCloseTo(0.4);
    expect(sc.evaluate('S', 'S').phenotype.status).toBe('affected');
    expect(total(sc.evaluate('S', 'S').meters[1].segments)).toBeCloseTo(1);
  });

  it('každý scénář má vysvětlení pro všechny kombinace alel', () => {
    for (const id of SCENARIO_ORDER) {
      const sc = SCENARIOS[id];
      for (const a of sc.alleles) {
        for (const b of sc.alleles) {
          const r = sc.evaluate(a.id, b.id);
          expect(r.explanation.length).toBeGreaterThan(20);
          for (const m of r.meters) expect(total(m.segments)).toBeLessThanOrEqual(1.0001);
        }
      }
      expect(sc.alleles.map((a) => a.id)).toContain(sc.defaults[0]);
      expect(sc.alleles.map((a) => a.id)).toContain(sc.defaults[1]);
    }
  });
});

describe('kvíz', () => {
  it('otázky jsou konzistentní a mají vysvětlení', () => {
    const rng = createRng(11);
    for (const id of QUIZ_TRAITS) {
      let prev: string | undefined;
      for (let i = 0; i < 40; i++) {
        const q = makeQuestion(rng, id, prev);
        prev = questionKey(q);
        const trait = quizTrait(id);
        expect(q.options.map((o) => o.id)).toContain(q.phenotype.id);
        expect(q.zygosityOptions).toContain(q.zygosity);
        if (trait.mode === 'x-linked' && q.sex === 'M') {
          expect(q.dad).toBe('Y');
          expect(q.zygosity).toBe('hemi');
        } else {
          expect([q.mom, q.dad].sort()).toEqual([...q.genotype].sort());
        }
        expect(explain(id, q.genotype, q.sex).length).toBeGreaterThan(10);
      }
    }
  });

  it('vysvětlení existuje pro každý možný genotyp', () => {
    for (const id of QUIZ_TRAITS) {
      const trait = quizTrait(id);
      for (const sex of ['F', 'M'] as const) {
        for (const g of possibleGenotypes(trait, sex)) expect(explain(id, g, sex)).not.toBe('');
      }
    }
  });
});

describe('polygenní model', () => {
  it('rozdělení je normované a s víc geny má víc tříd, ale stejný rozptyl', async () => {
    const { heightDistribution } = await import('./polygenicModel');
    for (const genes of [1, 2, 10, 30]) {
      const bars = heightDistribution(genes, false);
      const sum = bars.reduce((a, b) => a + b.p, 0);
      expect(sum).toBeGreaterThan(0.999);
      const mean = bars.reduce((a, b) => a + b.p * (b.x0 + b.x1) / 2, 0) / sum;
      const sd = Math.sqrt(bars.reduce((a, b) => a + b.p * ((b.x0 + b.x1) / 2 - mean) ** 2, 0) / sum);
      expect(mean).toBeCloseTo(175, 1);
      expect(sd).toBeGreaterThan(6.8);
      expect(sd).toBeLessThan(7.2);
    }
    expect(heightDistribution(1, false).length).toBe(3);
    const env = heightDistribution(5, true);
    expect(env.reduce((a, b) => a + b.p, 0)).toBeGreaterThan(0.99);
  });
});

describe('Urči fenotyp: vyhrazené místo pro vysvětlení', () => {
  it('explainVariants obsahuje vysvětlení každé otázky, kterou kvíz může dát', () => {
    const rng = createRng(11);
    for (const t of QUIZ_TRAITS) {
      const all = explainVariants(t);
      for (let i = 0; i < 60; i++) {
        const q = makeQuestion(rng, t);
        expect(all).toContain(explain(t, q.genotype, q.sex));
      }
    }
  });
});
