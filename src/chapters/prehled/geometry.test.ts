import { describe, expect, it } from 'vitest';
import { easeInOut, roundedPath } from './geometry';
import { STATION_STOP, STOP_COUNT, TALL_LAYOUT, WIDE_LAYOUT } from './cycleLayout';

describe('roundedPath', () => {
  it('straight line has exact length and endpoints', () => {
    const p = roundedPath(
      [
        [0, 0],
        [100, 0],
      ],
      10,
    );
    expect(p.length).toBeCloseTo(100, 6);
    expect(p.at(0)).toMatchObject({ x: 0, y: 0 });
    expect(p.at(50).x).toBeCloseTo(50, 6);
    expect(p.at(100).x).toBeCloseTo(100, 6);
    expect(p.at(1e9).x).toBeCloseTo(100, 6); // ořízne se na konec
  });

  it('rounds a right-angle corner with a quarter circle', () => {
    const r = 20;
    const p = roundedPath(
      [
        [0, 0],
        [100, 0],
        [100, 100],
      ],
      r,
    );
    // 2 × (100 − r) rovně + čtvrtkruh
    expect(p.length).toBeCloseTo(2 * (100 - r) + (Math.PI * r) / 2, 6);
    const mid = p.at(p.length / 2);
    // střed oblouku leží na úhlopříčce rohu ve vzdálenosti r od středu kružnice (80, 20)
    expect(Math.hypot(mid.x - 80, mid.y - 20)).toBeCloseTo(r, 6);
    expect(p.at(p.length)).toMatchObject({ x: 100, y: 100 });
    expect(p.d).toContain(' A 20 20 0 0 1 ');
  });

  it('turns the other way with the opposite sweep', () => {
    const p = roundedPath(
      [
        [0, 0],
        [100, 0],
        [100, -100],
      ],
      20,
    );
    expect(p.d).toContain(' A 20 20 0 0 0 ');
    const end = p.at(p.length);
    expect(end.x).toBeCloseTo(100, 6);
    expect(end.y).toBeCloseTo(-100, 6);
  });
});

describe('easeInOut', () => {
  it('maps 0 → 0, 0.5 → 0.5, 1 → 1 and is monotonic', () => {
    expect(easeInOut(0)).toBe(0);
    expect(easeInOut(0.5)).toBeCloseTo(0.5, 6);
    expect(easeInOut(1)).toBe(1);
    let prev = -1;
    for (let t = 0; t <= 1; t += 0.05) {
      const v = easeInOut(t);
      expect(v).toBeGreaterThanOrEqual(prev);
      prev = v;
    }
  });
});

describe('cycle layouts', () => {
  for (const L of [WIDE_LAYOUT, TALL_LAYOUT]) {
    it(`${L.kind}: hops connect stations end to end`, () => {
      const close = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y) < 0.01;
      for (const lane of [L.mom, L.dad]) {
        expect(lane).toHaveLength(3);
        for (let i = 0; i < lane.length - 1; i++) expect(close(lane[i].geom.at(lane[i].geom.length), lane[i + 1].geom.at(0))).toBe(true);
      }
      // obě koleje končí v oplození, kde začíná trať dítěte
      const opl = L.child[0].geom.at(0);
      expect(close(L.mom[2].geom.at(L.mom[2].geom.length), opl)).toBe(true);
      expect(close(L.dad[2].geom.at(L.dad[2].geom.length), opl)).toBe(true);
      for (let i = 0; i < L.child.length - 1; i++) expect(close(L.child[i].geom.at(L.child[i].geom.length), L.child[i + 1].geom.at(0))).toBe(true);
      // návrat k výhybce a z ní k rodičům
      expect(close(L.child[3].geom.at(L.child[3].geom.length), L.ret.geom.at(0))).toBe(true);
      expect(close(L.ret.geom.at(L.ret.geom.length), L.forkMom.geom.at(0))).toBe(true);
      expect(close(L.forkMom.geom.at(L.forkMom.geom.length), L.mom[0].geom.at(0))).toBe(true);
      expect(close(L.forkDad.geom.at(L.forkDad.geom.length), L.dad[0].geom.at(0))).toBe(true);
    });

    it(`${L.kind}: every stop has a clickable card and cards stay inside the map`, () => {
      const stops = new Set(L.cards.map((c) => STATION_STOP[c.station]));
      expect(stops.size).toBe(STOP_COUNT);
      for (const c of L.cards) {
        expect(c.x).toBeGreaterThanOrEqual(0);
        expect(c.y).toBeGreaterThanOrEqual(0);
        expect(c.x + c.w).toBeLessThanOrEqual(L.w);
        expect(c.y + c.h).toBeLessThanOrEqual(L.h);
      }
    });

    it(`${L.kind}: cards do not overlap each other`, () => {
      const cs = L.cards;
      for (let i = 0; i < cs.length; i++) {
        for (let j = i + 1; j < cs.length; j++) {
          const a = cs[i];
          const b = cs[j];
          const overlap = a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
          expect(overlap, `${a.station} × ${b.station}`).toBe(false);
        }
      }
    });
  }
});
