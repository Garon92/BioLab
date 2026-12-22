import { describe, expect, it } from 'vitest';
import { createRng } from '@/lib/random';
import { BODY, COLS, childChance, drawChildren, editedCells, germline } from './inherit';

const seeds = Array.from({ length: 400 }, (_, i) => i + 1);

describe('komu se předá úprava genu', () => {
  it('postava je souměrná mapa se všemi třemi druhy buněk', () => {
    expect(new Set(BODY.map((c) => c.tissue))).toEqual(new Set(['telo', 'krev', 'zarodecne']));
    expect(Math.max(...BODY.map((c) => c.x))).toBeLessThan(COLS);
  });

  it('úprava krvetvorných buněk se na děti nepřenese nikdy', () => {
    const edited = editedCells('krev', createRng(1));
    expect(germline(edited).edited).toBe(0);
    expect(childChance(edited, 2)).toBe(0);
    for (const seed of seeds) expect(drawChildren(edited, 2, createRng(seed)).some(Boolean)).toBe(false);
  });

  it('úprava první buňky embrya je v celém těle: jedna kopie = polovina dětí, obě = všechny', () => {
    const edited = editedCells('zygota', createRng(1));
    expect(edited.every(Boolean)).toBe(true);
    expect(childChance(edited, 1)).toBe(0.5);
    expect(childChance(edited, 2)).toBe(1);
    expect(drawChildren(edited, 2, createRng(5))).toEqual([true, true, true, true]);
  });

  it('úprava jedné ze čtyř buněk dá mozaiku: asi čtvrtina těla, k dětem se dostane jen někdy', () => {
    const runs = seeds.map((s) => editedCells('ctvrtina', createRng(s)));
    const body = runs.map((e) => e.filter(Boolean).length / BODY.length);
    expect(body.reduce((a, b) => a + b, 0) / runs.length).toBeCloseTo(0.25, 1);
    const reaches = runs.filter((e) => germline(e).edited > 0).length / runs.length;
    expect(reaches).toBeGreaterThan(0.33);
    expect(reaches).toBeLessThan(0.53);
  });
});
