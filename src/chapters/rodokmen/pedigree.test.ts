import { describe, expect, it } from 'vitest';
import {
  GUIDE_PEDIGREES,
  PED_MODES,
  QUIZ_START_SEED,
  affectedOfUnaffected,
  fatherToSon,
  makeQuizCase,
  quizEvidence,
  simulatePedigree,
  skippedGenerations,
  type Pedigree,
} from './pedigree';
import { generationLabels, layoutPedigree } from './layout';

const layoutOf = (ped: Pedigree) =>
  layoutPedigree(
    Object.values(ped.inds).map((p) => ({ id: p.id, sex: p.sex })),
    ped.fams,
    ped.rootId,
  );

describe('simulace rodokmenu', () => {
  it('přidání generace nemění předchozí generace', () => {
    const a = simulatePedigree({ mode: 'ar', father: ['N', 'c'], mother: ['N', 'c'], seed: 42, generations: 3 });
    const b = simulatePedigree({ mode: 'ar', father: ['N', 'c'], mother: ['N', 'c'], seed: 42, generations: 4 });
    for (const [id, p] of Object.entries(a.inds)) {
      if (p.role === 'partner' || p.gen < 2) expect(b.inds[id]).toEqual(p);
    }
    // děti III. generace zůstávají stejné
    for (const p of Object.values(a.inds).filter((x) => x.gen === 2 && x.role === 'child')) expect(b.inds[p.id]?.genotype).toEqual(p.genotype);
  });

  it('změna genotypu zakladatelů nemění tvar rodiny', () => {
    const a = simulatePedigree({ mode: 'ad', father: ['H', 'h'], mother: ['h', 'h'], seed: 7, generations: 4 });
    const b = simulatePedigree({ mode: 'ad', father: ['h', 'h'], mother: ['h', 'h'], seed: 7, generations: 4 });
    expect(Object.keys(a.inds)).toEqual(Object.keys(b.inds));
    expect(Object.values(a.inds).map((p) => p.sex)).toEqual(Object.values(b.inds).map((p) => p.sex));
    expect(Object.values(b.inds).every((p) => p.status !== 'affected')).toBe(true);
  });

  it('respektuje strop dětí v generaci a geny na X', () => {
    for (let seed = 1; seed < 60; seed++) {
      const ped = simulatePedigree({ mode: 'xr', father: ['h'], mother: ['H', 'H'], seed, generations: 4 });
      const byGen = [0, 0, 0, 0];
      for (const p of Object.values(ped.inds)) if (p.role === 'child') byGen[p.gen]++;
      expect(byGen[1]).toBeLessThanOrEqual(4);
      expect(byGen[2]).toBeLessThanOrEqual(8);
      expect(byGen[3]).toBeLessThanOrEqual(11);
      // postižený otec: všechny dcery přenašečky, žádný syn postižený
      for (const c of Object.values(ped.inds).filter((p) => p.gen === 1 && p.role === 'child')) {
        if (c.sex === 'F') expect(c.status).toBe('carrier');
        else expect(c.status).toBe('healthy');
      }
    }
  });
});

describe('ukázkové rodokmeny', () => {
  it('jsou rozhodnutelné a ukazují typické vzorce', () => {
    const ar = GUIDE_PEDIGREES.ar();
    expect(affectedOfUnaffected(ar).length).toBeGreaterThan(0);
    expect(skippedGenerations(ar).length).toBeGreaterThan(0);
    const ad = GUIDE_PEDIGREES.ad();
    expect(affectedOfUnaffected(ad).length).toBe(0);
    expect(fatherToSon(ad).length).toBeGreaterThan(0);
    const xr = GUIDE_PEDIGREES.xr();
    expect(fatherToSon(xr).length).toBe(0);
    for (const m of PED_MODES) expect(quizEvidence(GUIDE_PEDIGREES[m](), m)).not.toBeNull();
  });

  it('dávají správné alely od rodičů', () => {
    const xr = GUIDE_PEDIGREES.xr();
    expect(xr.inds.a1.fromMother).toBe('h');
    expect(xr.inds.a1.fromFather).toBe('Y');
    expect(xr.inds.a.fromFather).toBe('h');
  });
});

describe('kvíz', () => {
  it('vždy najde rozhodnutelný rodokmen', () => {
    const t0 = Date.now();
    const counts = { ar: 0, ad: 0, xr: 0 };
    for (let seed = 1; seed <= 120; seed++) {
      const q = makeQuizCase(seed);
      counts[q.mode]++;
      expect(q.evidence.length).toBeGreaterThan(1);
      // ostatní dva typy musí být vyloučené – nesmí na ně sedět vlastní kritéria
      const other = PED_MODES.filter((m) => m !== q.mode);
      for (const m of other) {
        if (m === 'ad') expect(affectedOfUnaffected(q.ped).length).toBeGreaterThan(0);
      }
    }
    expect(Date.now() - t0).toBeLessThan(4000);
    expect(counts.ar).toBeGreaterThan(10);
    expect(counts.ad).toBeGreaterThan(10);
    expect(counts.xr).toBeGreaterThan(10);
  });

  it('na úzkém displeji dává menší, ale pořád rozhodnutelné rodiny', () => {
    const counts = { ar: 0, ad: 0, xr: 0 };
    let maxW = 0;
    for (let seed = 1; seed <= 150; seed++) {
      const q = makeQuizCase(seed, undefined, { compact: true });
      counts[q.mode]++;
      expect(q.ped.generations).toBe(3);
      expect(q.evidence.length).toBeGreaterThan(1);
      maxW = Math.max(maxW, layoutOf(q.ped).width);
    }
    expect(counts.ar).toBeGreaterThan(10);
    expect(counts.ad).toBeGreaterThan(10);
    expect(counts.xr).toBeGreaterThan(10);
    // vejde se na 390 px široký telefon při zmenšení 0,62 (~ 300 px plochy)
    expect(maxW * 0.62).toBeLessThan(300);
  });

  it('první kvíz ukazuje typickou rodinu (nejvýš jeden přenašeč mezi partnery zvenčí)', () => {
    for (const compact of [false, true]) {
      const q = makeQuizCase(QUIZ_START_SEED, undefined, { compact });
      const outsiders = Object.values(q.ped.inds).filter((p) => p.role === 'partner');
      expect(outsiders.filter((p) => p.status === 'carrier').length).toBeLessThanOrEqual(1);
      expect(q.evidence.length).toBeGreaterThan(1);
    }
  });

  it('vysvětlení sedí na vygenerovaný rodokmen', () => {
    for (let seed = 1; seed <= 300; seed++) {
      const q = makeQuizCase(seed);
      const affected = Object.values(q.ped.inds).filter((p) => p.status === 'affected');
      if (q.mode === 'ad') {
        // text: „Postižení jsou v každé generaci a vždy mají postiženého rodiče.“
        expect(new Set(affected.map((p) => p.gen)).size).toBe(q.ped.generations);
        expect(affectedOfUnaffected(q.ped).length).toBe(0);
      }
      if (q.mode === 'xr') {
        expect(affected.every((p) => p.sex === 'M')).toBe(true);
        expect(fatherToSon(q.ped).length).toBe(0);
      }
      if (q.mode === 'ar') {
        expect(affectedOfUnaffected(q.ped).length).toBeGreaterThan(0);
        expect(q.evidence.some((e) => e.kind === 'daughter-unaff-father')).toBe(true);
      }
    }
  });
});

describe('rozvržení', () => {
  it('nepřekrývá symboly a čísluje zleva doprava', () => {
    for (let seed = 1; seed < 40; seed++) {
      const ped = simulatePedigree({ mode: 'ar', father: ['N', 'c'], mother: ['N', 'c'], seed, generations: 4 });
      const lay = layoutOf(ped);
      const rows = new Map<number, number[]>();
      for (const p of Object.values(lay.pos)) rows.set(p.gen, [...(rows.get(p.gen) ?? []), p.x]);
      for (const xs of rows.values()) {
        xs.sort((a, b) => a - b);
        for (let i = 1; i < xs.length; i++) expect(xs[i] - xs[i - 1]).toBeGreaterThanOrEqual(40);
      }
      const labels = generationLabels(lay);
      expect(labels.f).toMatch(/^I-/);
      expect(Object.keys(labels).length).toBe(Object.keys(ped.inds).length);
      expect(lay.width).toBeLessThan(1000);
    }
  });
});
