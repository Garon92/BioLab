import { describe, expect, it } from 'vitest';
import { growMosaic, sunflower } from './xinact';

describe('model inaktivace X', () => {
  it('každá buňka tkáně patří právě jednomu klonu', () => {
    for (const n of [4, 16, 64]) {
      const m = growMosaic({ n, seed: n * 7, cols: 64, rows: 38 });
      expect(m.order.length).toBe(64 * 38);
      expect(new Set(m.order).size).toBe(64 * 38);
      const clones = new Set(Array.from(m.owner));
      expect(clones.size).toBe(n);
      expect(m.momShare).toBeGreaterThanOrEqual(0);
      expect(m.momShare).toBeLessThanOrEqual(1);
    }
  });

  it('s maskou vyplní jen tkáň', () => {
    const mask = (c: number, r: number) => (c - 20) ** 2 + (r - 20) ** 2 < 15 ** 2;
    const m = growMosaic({ n: 16, seed: 3, cols: 40, rows: 40, mask });
    let inside = 0;
    for (let r = 0; r < 40; r++) for (let c = 0; c < 40; c++) if (mask(c, r)) inside++;
    expect(m.order.length).toBe(inside);
    expect(Array.from(m.owner).filter((x) => x === -1).length).toBe(40 * 40 - inside);
  });

  it('méně buněk v době umlčení = větší rozptyl poměru', () => {
    const spread = (n: number) => {
      const xs = Array.from({ length: 300 }, (_, i) => growMosaic({ n, seed: 1000 + i, cols: 24, rows: 16 }).momShare);
      const mean = xs.reduce((a, b) => a + b, 0) / xs.length;
      return Math.sqrt(xs.reduce((a, b) => a + (b - mean) ** 2, 0) / xs.length);
    };
    expect(spread(4)).toBeGreaterThan(spread(64) * 2);
  });

  it('rozmístí buňky zárodku do kruhu', () => {
    for (const p of sunflower(64)) expect(Math.hypot(p.x, p.y)).toBeLessThanOrEqual(1);
  });
});
