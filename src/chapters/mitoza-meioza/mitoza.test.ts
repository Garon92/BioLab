import { describe, expect, it } from 'vitest';
import { INITIAL_SIDE_STATE, PANEL_COMPACT, PANEL_WIDE, layoutSide, randomSideState, sideAllDistinct, sideAlleles, sideTrace } from './sideLayout';

describe('mitóza a meióza vedle sebe', () => {
  it('výchozí meióza dá 4 různé gamety se 4 různými kombinacemi alel', () => {
    const tr = sideTrace(INITIAL_SIDE_STATE);
    expect(sideAllDistinct(tr)).toBe(true);
    expect(new Set(sideAlleles(tr).map((a) => a.join(''))).size).toBe(4);
  });

  it('s jedním chiasmatem na pár jsou mozaiky gamet vždy různé', () => {
    for (let seed = 1; seed < 100; seed++) expect(sideAllDistinct(sideTrace(randomSideState(seed)))).toBe(true);
  });

  it('rozvržení: konečné hodnoty, jedinečná id, buňky uvnitř panelu', () => {
    for (const g of [PANEL_WIDE, PANEL_COMPACT]) {
      for (const kind of ['mitosis', 'meiosis'] as const) {
        for (let seed = 0; seed < 10; seed++) {
          const st = seed === 0 ? INITIAL_SIDE_STATE : randomSideState(seed);
          const tr = sideTrace(st);
          for (let step = 0; step < 5; step++) {
            const sc = layoutSide(kind, step, g, st, tr);
            const all = [...sc.chromatids, ...sc.knobs, ...sc.cells, ...sc.nuclei, ...sc.poles, ...sc.fibers, ...sc.equators, ...sc.markers, ...sc.labels];
            const ids = all.map((n) => n.id);
            expect(new Set(ids).size).toBe(ids.length);
            for (const n of all) for (const v of Object.values(n.to)) expect(Number.isFinite(v)).toBe(true);
            expect(sc.chromatids.length).toBe(8);
            for (const c of sc.cells) {
              expect(c.to.x - c.to.rx).toBeGreaterThanOrEqual(-1);
              expect(c.to.y - c.to.ry).toBeGreaterThanOrEqual(-1);
              expect(c.to.x + c.to.rx).toBeLessThanOrEqual(g.W + 1);
              expect(c.to.y + c.to.ry).toBeLessThanOrEqual(g.H + 1);
            }
          }
        }
      }
    }
  });
});
