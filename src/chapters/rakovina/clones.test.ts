import { describe, expect, it } from 'vitest';
import { createRng } from '@/lib/random';
import { CELLS, NEIGHBOURS, TUMOR, YEARS, levelCounts, risk80, riskPer100, simulateTissue, story } from './clones';

const all = [false, true].flatMap((smoking) => [false, true].map((inherited) => ({ smoking, inherited })));

describe('klony ve tkáni', () => {
  it('sousedství v mřížce je vzájemné a nejvýš šestičlenné', () => {
    NEIGHBOURS.forEach((near, i) => {
      expect(near.length).toBeLessThanOrEqual(6);
      expect(near.length).toBeGreaterThanOrEqual(2);
      for (const n of near) expect(NEIGHBOURS[n]).toContain(i);
    });
  });

  it('ukázkový člověk: změny v 15, 42 a 65 letech, poslední je nádor', () => {
    const t = simulateTissue(createRng(110), { smoking: false, inherited: false });
    expect(story(t).map((c) => c.year)).toEqual([15, 42, 65]);
    expect(t.tumorAt).toBe(65);
    expect(levelCounts(t, 0)).toEqual([CELLS, 0, 0, 0]);
    expect(levelCounts(t, 64)[TUMOR]).toBe(0);
    expect(levelCounts(t, 65)[TUMOR]).toBeGreaterThan(0);
  });

  it('zděděná změna je od narození ve všech buňkách a příběh klonu jde po jedné změně', () => {
    for (const seed of [1, 2, 3, 4]) {
      const t = simulateTissue(createRng(seed), { smoking: false, inherited: true });
      expect(levelCounts(t, 0)).toEqual([0, CELLS, 0, 0]);
      const chain = story(t);
      chain.forEach((c, i) => expect(c.level).toBe(i + 2));
      expect(levelCounts(t, YEARS).reduce((a, b) => a + b, 0)).toBe(CELLS);
    }
  });

  it.each(all)('riziko do 80 let odpovídá tabulce (kouření $smoking, zděděná $inherited)', (o) => {
    expect(Math.abs(riskPer100(o, 80, 16) - risk80(o))).toBeLessThanOrEqual(25);
  });
});
