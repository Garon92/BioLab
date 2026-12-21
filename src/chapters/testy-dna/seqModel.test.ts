import { describe, expect, it } from 'vitest';
import { DOWN_RISK_BY_MATERNAL_AGE } from '@/content/facts';
import {
  CAPTURE_TARGETS,
  DELETION,
  DEPTH,
  LUPA_CONTEXT,
  LUPA_HALF,
  MAX_LANES,
  NEXT_STUDY,
  NIPT_MODEL,
  PROBES,
  SCREEN_PERF,
  SPAN,
  VARIANTS,
  chr21Ratio,
  coverage,
  depthAt,
  detectionRate,
  detects,
  expectedZ,
  lossBeforeBirth,
  niptOutcome,
  niptSample,
  normCdf,
  probesWithin,
  riskAtWeek,
  screenOutcome,
  simulateReads,
  snijdersRelative,
  variantById,
  type SeqTest,
} from './seqModel';

const mean = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

describe('čip, exom, genom – co který test najde', () => {
  it('matice nálezů odpovídá výkladu', () => {
    const table = (t: SeqTest) => VARIANTS.map((v) => detects(t, v));
    // 1 běžný SNP mimo geny, 2 změna v zesilovači, 3 vzácná mutace v exonu, 4 delece s exonem 3
    expect(table('cip')).toEqual(['ano', 'ne', 'ne', 'ne']);
    expect(table('exom')).toEqual(['ne', 'ne', 'ano', 'nekdy']);
    expect(table('genom')).toEqual(['ano', 'ano', 'ano', 'ano']);
  });

  it('varianty jsou tam, kde o nich mluvíme', () => {
    const snp = variantById('snp');
    const exon = variantById('exon');
    expect(snp.kind === 'snv' && PROBES.includes(snp.pos)).toBe(true);
    expect(exon.kind === 'snv' && CAPTURE_TARGETS.some((t) => exon.pos >= t.start && exon.pos <= t.end)).toBe(true);
    // v deleci není žádná sonda čipu, zato celý exon 3
    expect(probesWithin(DELETION.start, DELETION.end)).toBe(0);
    expect(CAPTURE_TARGETS.some((t) => t.start >= DELETION.start && t.end <= DELETION.end)).toBe(true);
    // čísla jdou zleva doprava
    const centers = VARIANTS.map((v) => (v.kind === 'snv' ? v.pos : v.start));
    expect([...centers].sort((a, b) => a - b)).toEqual(centers);
  });

  it('lupa: uprostřed ukázkové sekvence je referenční báze varianty', () => {
    for (const v of VARIANTS) {
      if (v.kind !== 'snv') continue;
      const ctx = LUPA_CONTEXT[v.id as keyof typeof LUPA_CONTEXT];
      expect(ctx).toHaveLength(2 * LUPA_HALF + 1);
      expect(ctx[LUPA_HALF]).toBe(v.ref);
      expect(ctx).toMatch(/^[ACGT]+$/);
    }
  });
});

describe('simulace čtení', () => {
  const genome = simulateReads('genom', 7);
  const exome = simulateReads('exom', 7);

  it('je opakovatelná se stejným semínkem', () => {
    expect(simulateReads('genom', 7)).toEqual(genome);
    expect(simulateReads('genom', 8)).not.toEqual(genome);
  });

  it('celý genom: asi 30× mimo deleci a asi poloviční hloubka v deleci', () => {
    const cov = coverage(genome.reads);
    const outside = cov.filter((p) => p.x < DELETION.start - 40 || p.x > DELETION.end + 40).map((p) => p.depth);
    const inside = cov.filter((p) => p.x > DELETION.start + 40 && p.x < DELETION.end - 40).map((p) => p.depth);
    expect(mean(outside)).toBeGreaterThan(DEPTH.genom * 0.85);
    expect(mean(outside)).toBeLessThan(DEPTH.genom * 1.15);
    expect(mean(inside)).toBeGreaterThan(DEPTH.genom * 0.35);
    expect(mean(inside)).toBeLessThan(DEPTH.genom * 0.65);
  });

  it('exom: asi 100× uprostřed exonů, mimo ně nic; exon 3 v deleci jen asi poloviční', () => {
    const mid = (a: number, b: number) => Math.round((a + b) / 2);
    const e1 = depthAt(exome.reads, mid(282, 336));
    const e2 = depthAt(exome.reads, mid(482, 542));
    const e3 = depthAt(exome.reads, mid(706, 774));
    expect(e1).toBeGreaterThan(DEPTH.exom * 0.75);
    expect(e2).toBeGreaterThan(DEPTH.exom * 0.75);
    expect(e3).toBeLessThan(DEPTH.exom * 0.7);
    expect(e3).toBeGreaterThan(DEPTH.exom * 0.3);
    for (const id of ['snp', 'zes'] as const) {
      const v = variantById(id);
      expect(v.kind === 'snv' && depthAt(exome.reads, v.pos)).toBe(0);
    }
    expect(depthAt(exome.reads, 930)).toBe(0);
  });

  it('kopie s delecí do chybějícího úseku žádné čtení nedá', () => {
    for (const set of [genome, exome]) {
      const bad = set.reads.filter((r) => r.hap === DELETION.hap && r.start < DELETION.end && r.end > DELETION.start);
      expect(bad).toHaveLength(0);
    }
  });

  it('změněnou bázi nesou jen čtení z kopie se změnou – zhruba polovina čtení přes dané místo', () => {
    for (const v of VARIANTS) {
      if (v.kind !== 'snv') continue;
      const over = genome.reads.filter((r) => r.start <= v.pos && v.pos < r.end);
      const withAlt = over.filter((r) => r.alts.some((a) => a.pos === v.pos));
      expect(withAlt.every((r) => r.hap === v.hap)).toBe(true);
      expect(withAlt.every((r) => r.alts.find((a) => a.pos === v.pos)?.base === v.alt)).toBe(true);
      const share = withAlt.length / over.length;
      expect(share).toBeGreaterThan(0.25);
      expect(share).toBeLessThan(0.75);
    }
  });

  it('kreslená čtení: u každé změny je změněných zhruba polovina (pro různá semínka)', () => {
    for (let seed = 1; seed <= 40; seed++) {
      for (const test of ['genom', 'exom'] as const) {
        const set = simulateReads(test, seed);
        for (const v of VARIANTS) {
          if (v.kind !== 'snv' || (test === 'exom' && v.id !== 'exon')) continue;
          const drawn = set.reads.filter((r) => r.lane >= 0 && r.start <= v.pos && v.pos < r.end);
          const alt = drawn.filter((r) => r.alts.some((a) => a.pos === v.pos)).length;
          expect(drawn.length).toBeGreaterThanOrEqual(4);
          expect(alt).toBeGreaterThanOrEqual(1);
          expect(alt).toBeLessThan(drawn.length);
        }
      }
    }
  });

  it('kreslená čtení se v řádku nepřekrývají a řádků je nejvýš MAX_LANES', () => {
    for (const set of [genome, exome]) {
      expect(set.lanes).toBeLessThanOrEqual(MAX_LANES);
      const drawn = set.reads.filter((r) => r.lane >= 0);
      expect(drawn.length).toBeGreaterThan(20);
      for (let lane = 0; lane < set.lanes; lane++) {
        const row = drawn.filter((r) => r.lane === lane).sort((a, b) => a.start - b.start);
        for (let i = 1; i < row.length; i++) expect(row[i].start).toBeGreaterThanOrEqual(row[i - 1].end);
      }
    }
  });

  it('pokrytí pokrývá celý úsek', () => {
    const cov = coverage(genome.reads, 10);
    expect(cov[0].x).toBe(0);
    expect(cov[cov.length - 1].x).toBe(SPAN);
  });
});

describe('NIPT – počítání úlomků', () => {
  it('trisomie v placentě zvýší podíl chr21 o polovinu podílu placenty', () => {
    expect(chr21Ratio(0.1, true)).toBeCloseTo(1.05, 10);
    expect(chr21Ratio(0.1, false)).toBe(1);
    expect(chr21Ratio(0.04, true)).toBeCloseTo(1.02, 10);
  });

  it('z-skóre a záchyt rostou s podílem placenty', () => {
    expect(expectedZ(0.1, true)).toBeCloseTo(0.05 / NIPT_MODEL.cv, 6);
    expect(detectionRate(0.1)).toBeGreaterThan(0.999);
    expect(detectionRate(0.04)).toBeGreaterThan(0.95);
    expect(detectionRate(0.02)).toBeLessThan(0.5);
    expect(detectionRate(0.01)).toBeLessThan(0.1);
    for (let ff = 0.01; ff < 0.2; ff += 0.01) expect(detectionRate(ff + 0.01)).toBeGreaterThanOrEqual(detectionRate(ff));
  });

  it('normCdf je přesná', () => {
    expect(normCdf(0)).toBeCloseTo(0.5, 6);
    expect(normCdf(1.959964)).toBeCloseTo(0.975, 5);
    expect(normCdf(-3)).toBeCloseTo(0.0013499, 6);
    expect(normCdf(3) + normCdf(-3)).toBeCloseTo(1, 9);
  });

  it('vzorek: verdikt a výsledek', () => {
    const pos = niptSample(0.1, 't21', 0);
    expect(pos.verdict).toBe('vysoke');
    expect(pos.outcome).toBe('spravne');
    expect(pos.expectedReads).toBe(130_000);
    expect(pos.chr21Reads).toBe(Math.round(130_000 * 1.05));

    const neg = niptSample(0.1, 'zdravy', 0.5);
    expect(neg.verdict).toBe('nizke');
    expect(neg.outcome).toBe('spravne');

    // trisomie jen v placentě: test ukáže vysoké riziko, ale plod je zdravý
    expect(niptSample(0.1, 'placenta', 0).outcome).toBe('falesne-pozitivni');
    // málo DNA z placenty: bez výsledku
    expect(niptSample(0.03, 't21', 0).verdict).toBe('bez-vysledku');
    expect(niptOutcome('nizke', 't21')).toBe('falesne-negativni');
  });
});

describe('pozitivní výsledek a riziko', () => {
  it('Snijders 1999: v 12. týdnu asi o 43 % víc než při porodu, v 16. asi o 27 %', () => {
    const rel = (w: number) => snijdersRelative(w) / snijdersRelative(40);
    expect(rel(12)).toBeCloseTo(1.43, 2);
    expect(rel(16)).toBeCloseTo(1.27, 2);
    expect(rel(10)).toBeGreaterThan(1.5);
    expect(rel(10)).toBeLessThan(1.6);
  });

  it('prediktivní hodnota NIPT roste s věkem matky a je vyšší než u kombinovaného testu', () => {
    const ppv = (oneIn: number, t: 'nipt' | 'kombinovany') => screenOutcome(riskAtWeek(oneIn), SCREEN_PERF[t]).ppv;
    const nipt = DOWN_RISK_BY_MATERNAL_AGE.map((d) => ppv(d.oneIn, 'nipt'));
    for (let i = 1; i < nipt.length; i++) expect(nipt[i]).toBeGreaterThanOrEqual(nipt[i - 1]);
    // 25 let: asi 3 ze 4 pozitivních výsledků pravdivé, 40 let: skoro všechny
    expect(ppv(1350, 'nipt')).toBeGreaterThan(0.7);
    expect(ppv(1350, 'nipt')).toBeLessThan(0.78);
    expect(ppv(85, 'nipt')).toBeGreaterThan(0.97);
    // kombinovaný test: u 25leté jen pár procent
    expect(ppv(1350, 'kombinovany')).toBeLessThan(0.05);
    for (const d of DOWN_RISK_BY_MATERNAL_AGE) expect(ppv(d.oneIn, 'nipt')).toBeGreaterThan(ppv(d.oneIn, 'kombinovany'));
  });

  it('z 10. týdne do porodu skončí potratem asi třetina těhotenství s trisomií 21', () => {
    expect(lossBeforeBirth(10)).toBeGreaterThan(0.3);
    expect(lossBeforeBirth(10)).toBeLessThan(0.4);
    expect(lossBeforeBirth(40)).toBeCloseTo(0, 6);
  });

  it('model sedí se studií NEXT (průměrně 31 let): NIPT kolem 81 %, běžný screening jen pár procent', () => {
    const at30 = riskAtWeek(DOWN_RISK_BY_MATERNAL_AGE.find((d) => d.age === 30)!.oneIn);
    expect(Math.abs(screenOutcome(at30, SCREEN_PERF.nipt).ppv - NEXT_STUDY.ppvNipt)).toBeLessThan(0.05);
    const comb = screenOutcome(at30, SCREEN_PERF.kombinovany).ppv;
    expect(comb).toBeGreaterThan(NEXT_STUDY.ppvStandard * 0.5);
    expect(comb).toBeLessThan(NEXT_STUDY.ppvStandard * 2);
  });

  it('přirozené četnosti sedí dohromady', () => {
    const o = screenOutcome(1 / 500, SCREEN_PERF.nipt, 100_000);
    expect(o.affected).toBeCloseTo(200, 6);
    expect(o.truePos + o.falseNeg).toBeCloseTo(o.affected, 6);
    expect(o.truePos + o.falsePos + o.falseNeg + o.trueNeg).toBeCloseTo(100_000, 6);
    expect(o.falsePos).toBeCloseTo(99_800 * 0.0004, 6);
  });
});
