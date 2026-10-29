import { describe, expect, it } from 'vitest';
import type { DnaBase } from '@/lib/genetics/dna';
import {
  HELIX_PARTNER,
  HELIX_SEQ,
  countBases,
  duplexCounts,
  evaluatePair,
  isCorrectAnswer,
  makeQuiz,
  pickPositions,
} from './logic';
import { spreadAt, unzipFork } from './helix/unzip';

const BASES: DnaBase[] = ['A', 'C', 'G', 'T'];

describe('párování bází', () => {
  it('jen A–T a G–C jsou Watson–Crickovy páry', () => {
    const ok: string[] = [];
    for (const l of BASES) for (const r of BASES) if (evaluatePair(l, r).verdict === 'wc') ok.push(l + r);
    expect(ok.sort()).toEqual(['AT', 'CG', 'GC', 'TA']);
  });

  it('A–T má 2 můstky, G–C 3', () => {
    expect(evaluatePair('A', 'T').bonds).toBe(2);
    expect(evaluatePair('T', 'A').bonds).toBe(2);
    expect(evaluatePair('G', 'C').bonds).toBe(3);
    expect(evaluatePair('C', 'G').bonds).toBe(3);
  });

  it('dva puriny jsou moc široké, dva pyrimidiny moc úzké', () => {
    expect(evaluatePair('A', 'G').verdict).toBe('too-wide');
    expect(evaluatePair('G', 'G').verdict).toBe('too-wide');
    expect(evaluatePair('C', 'T').verdict).toBe('too-narrow');
    expect(evaluatePair('T', 'T').verdict).toBe('too-narrow');
  });

  it('A–C a G–T mají správnou šířku, ale nesedí můstky', () => {
    const ac = evaluatePair('A', 'C');
    expect(ac.verdict).toBe('bond-mismatch');
    expect(ac.clashes).toBe(2);
    const gt = evaluatePair('G', 'T');
    expect(gt.verdict).toBe('bond-mismatch');
    expect(gt.bonds).toBe(1);
  });
});

describe('Chargaff a sekvence', () => {
  it('model šroubovice je začátek HBB a partner je komplementární', () => {
    expect(HELIX_SEQ.startsWith('ATGGTGCAT')).toBe(true);
    expect(HELIX_SEQ.length).toBe(30);
    expect(HELIX_PARTNER.startsWith('TACCACGTA')).toBe(true);
  });

  it('v obou vláknech platí A = T a G = C, v jednom ne nutně', () => {
    const top = 'AAAGGT';
    const one = countBases(top);
    expect(one.A).not.toBe(one.T);
    const both = duplexCounts(top);
    expect(both.A).toBe(both.T);
    expect(both.G).toBe(both.C);
    expect(both.A + both.C + both.G + both.T).toBe(top.length * 2);
  });
});

describe('kvíz', () => {
  it('je opakovatelný a mezery jsou různé', () => {
    const a = makeQuiz(42);
    const b = makeQuiz(42);
    expect(a).toEqual(b);
    expect(new Set(a.blanks).size).toBe(a.blanks.length);
    expect(a.blanks.every((i) => i >= 0 && i < a.top.length)).toBe(true);
  });

  it('kontrola odpovědi', () => {
    expect(isCorrectAnswer('AG', 0, 'T')).toBe(true);
    expect(isCorrectAnswer('AG', 1, 'C')).toBe(true);
    expect(isCorrectAnswer('AG', 1, 'G')).toBe(false);
  });

  it('pickPositions nevrátí víc pozic, než je délka', () => {
    expect(pickPositions(1, 3, 10)).toEqual([0, 1, 2]);
  });
});

describe('rozplétání šroubovice (3D i náhradní žebřík)', () => {
  it('na 0 % je všechno spárované, na 100 % i poslední pár úplně rozestoupený', () => {
    const n = HELIX_SEQ.length;
    const closed = unzipFork(0, n);
    const open = unzipFork(1, n);
    for (let i = 0; i < n; i++) expect(spreadAt(closed, i)).toBe(0);
    for (let i = 0; i < n; i++) expect(spreadAt(open, i)).toBeCloseTo(1, 6);
  });

  it('vidlička jde shora dolů: horní páry se rozestoupí dřív', () => {
    const f = unzipFork(0.5, HELIX_SEQ.length);
    expect(spreadAt(f, 0)).toBe(1);
    const mid = spreadAt(f, 13);
    expect(mid).toBeGreaterThan(0);
    expect(mid).toBeLessThan(1);
    expect(spreadAt(f, 29)).toBe(0);
  });
});
