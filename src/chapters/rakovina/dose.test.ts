import { describe, expect, it } from 'vitest';
import { ORGANS, extraMutations } from './dose';

describe('mutace z kouření', () => {
  it('krabička denně rok = tabulkový průměr, dvacet let = dvacetkrát tolik', () => {
    expect(ORGANS.map((o) => extraMutations(o.perYear, 20, 1))).toEqual([150, 97, 39, 23, 18, 6]);
    expect(extraMutations(150, 20, 20)).toBe(3000);
    expect(extraMutations(97, 20, 20)).toBe(1900);
  });

  it('bez cigaret nebo bez let nepřibude nic', () => {
    expect(extraMutations(150, 0, 40)).toBe(0);
    expect(extraMutations(150, 20, 0)).toBe(0);
  });
});
