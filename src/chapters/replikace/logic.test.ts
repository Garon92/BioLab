import { describe, expect, it } from 'vitest';
import {
  CHR1_BP,
  CHR1_MIN_ORIGINS_FOR_S,
  CHR1_ORIGINS_SHARE,
  GENOME_IDEAL_SECONDS,
  copiedFraction,
  densityBands,
  errorRates,
  expectedErrors,
  finalRate,
  formatBigCount,
  formatDuration,
  formatRate,
  moleculesAfter,
  replicationSeconds,
} from './logic';
import { FORK, forkState, stepTimes, timeline } from './forkModel';

describe('chyby při kopírování', () => {
  it('tři vrstvy dají 1 chybu na miliardu', () => {
    const all = { select: true, proof: true, mmr: true };
    expect(errorRates(all)[0]).toBeCloseTo(1e-5);
    expect(errorRates(all)[1]).toBeCloseTo(1e-7);
    expect(finalRate(all)).toBeCloseTo(1e-9);
    expect(expectedErrors(finalRate(all))).toBeCloseTo(6.2, 5);
    expect(expectedErrors(finalRate({ select: true, proof: false, mmr: false }))).toBeCloseTo(62000, 5);
    // bez kontrolního čtení nebo bez opravy párování: 100× víc chyb
    expect(expectedErrors(finalRate({ select: true, proof: false, mmr: true }))).toBeCloseTo(620, 5);
    expect(expectedErrors(finalRate({ select: true, proof: true, mmr: false }))).toBeCloseTo(620, 5);
  });

  it('naslepo: další vrstvy záplavu chyb nespraví', () => {
    expect(errorRates({ select: false, proof: true, mmr: true })).toEqual([0.75, 0.75, 0.75]);
  });

  it('formátování', () => {
    expect(formatRate(1e-5)).toBe('1 na 100 000');
    expect(formatRate(0.75)).toBe('3 ze 4');
    expect(formatBigCount(4.65e9)).toBe('4,7 miliardy');
    expect(formatBigCount(4.65e7)).toBe('47 milionů');
    expect(formatBigCount(6.2)).toBe('6,2');
  });
});

describe('počátky replikace', () => {
  it('jeden počátek na chromozomu 1 → asi 48 dní', () => {
    const days = replicationSeconds(CHR1_BP, 1) / 86400;
    expect(days).toBeGreaterThan(47);
    expect(days).toBeLessThan(49);
    expect(formatDuration(replicationSeconds(CHR1_BP, 1))).toBe('48 dní');
  });

  it('desítky tisíc počátků → necelá hodina v ideálu', () => {
    expect(GENOME_IDEAL_SECONDS / 60).toBeGreaterThan(40);
    expect(GENOME_IDEAL_SECONDS / 60).toBeLessThan(46);
    expect(Math.round(CHR1_ORIGINS_SHARE)).toBe(1606);
    expect(CHR1_MIN_ORIGINS_FOR_S).toBe(145);
  });

  it('podíl zkopírované DNA', () => {
    expect(copiedFraction(CHR1_BP, 1, 8 * 3600)).toBeCloseTo(0.00694, 4);
    expect(copiedFraction(CHR1_BP, 1606, 8 * 3600)).toBe(1);
  });

  it('české tvary času', () => {
    expect(formatDuration(41472)).toBe('12 hodin');
    expect(formatDuration(4.6 * 3600)).toBe('4,6 hodiny');
    expect(formatDuration(2583)).toBe('43 minut');
    expect(formatDuration(3 * 86400)).toBe('3 dny');
    expect(formatDuration(4.8 * 86400)).toBe('4,8 dne');
  });
});

describe('semikonzervativní replikace', () => {
  it('Meselson–Stahl: po 1. dělení jen hybridní, po 2. půl na půl', () => {
    expect(densityBands(moleculesAfter(0, 'semi'))).toEqual({ heavy: 1, hybrid: 0, light: 0 });
    expect(densityBands(moleculesAfter(1, 'semi'))).toEqual({ heavy: 0, hybrid: 1, light: 0 });
    expect(densityBands(moleculesAfter(2, 'semi'))).toEqual({ heavy: 0, hybrid: 0.5, light: 0.5 });
    expect(densityBands(moleculesAfter(1, 'cons'))).toEqual({ heavy: 0.5, hybrid: 0, light: 0.5 });
  });

  it('původní vlákna se zachovají – vždy právě dvě', () => {
    for (const g of [1, 2, 3, 4]) {
      const mols = moleculesAfter(g, 'semi');
      expect(mols.length).toBe(2 ** g);
      const old = mols.flatMap((m) => [m.a, m.b]).filter((s) => s.gen === 0);
      expect(old.length).toBe(2);
      const ids = mols.flatMap((m) => [m.a.id, m.b.id]);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });
});

describe('model vidličky', () => {
  it('fragment se dostaví dřív, než přijde další primer', () => {
    const tl = timeline();
    expect(tl.fragments.length).toBeGreaterThan(4);
    for (let i = 1; i < tl.fragments.length - 1; i++) {
      expect(tl.fragments[i].done).toBeLessThan(tl.fragments[i + 1].sigma);
    }
  });

  it('kroky jdou po sobě a na konci je všechno spojené', () => {
    const times = stepTimes();
    for (let i = 1; i < times.length; i++) expect(times[i]).toBeGreaterThan(times[i - 1]);
    const end = forkState(times[times.length - 1]);
    expect(end.lagPrimers.length).toBe(0);
    expect(end.nicks.every((n) => n.seal === 1)).toBe(true);
    expect(end.helicase).toBeNull();
    // v kroku „primery se nahrazují“ je vidět rozpracovaný primer, v kroku „ligáza“ ligáza
    expect(forkState(times[5]).lagPrimers.length).toBeGreaterThan(0);
    expect(forkState(times[6]).ligase).not.toBeNull();
    expect(forkState(times[2]).primases.length).toBe(2);
    expect(FORK.Xmax).toBeGreaterThan(FORK.W);
  });
});
