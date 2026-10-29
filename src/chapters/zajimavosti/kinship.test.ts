import { describe, expect, it } from 'vitest';
import { createRng } from '@/lib/random';
import { REL_TARGETS, pathVia, relationship, sharedIbd, simulateFamily } from './kinship';

describe('očekávaná příbuznost', () => {
  it('odpovídá učebnicovým hodnotám', () => {
    const r = (id: string) => relationship('ty', id).expected;
    expect(r('t')).toBe(0.5);
    expect(r('m')).toBe(0.5);
    expect(r('s')).toBe(0.5);
    expect(r('hs')).toBe(0.25);
    expect(r('d')).toBe(0.25);
    expect(r('b')).toBe(0.25);
    expect(r('te')).toBe(0.25);
    expect(r('br')).toBe(0.125);
    expect(r('pd')).toBe(0.125);
    expect(r('ps')).toBe(0.125);
    expect(r('bt')).toBe(0.0625);
    expect(r('db')).toBe(1 / 32);
    expect(r('di')).toBe(0.5);
    expect(r('vn')).toBe(0.25);
    expect(r('th')).toBe(0);
    expect(r('typ')).toBe(0);
  });

  it('najde cestu přes společného předka', () => {
    expect(pathVia('ty', 'br', 'd')).toEqual(['ty', 't', 'd', 'te', 'br']);
    expect(pathVia('ty', 'vn', 'ty')).toEqual(['ty', 'di', 'vn']);
  });
});

describe('simulace sdílené DNA', () => {
  it('rodič přesně 50 %, ostatní v průměru podle teorie', { timeout: 30000 }, () => {
    const rng = createRng(3);
    const N = 600;
    const acc: Record<string, number[]> = {};
    for (let i = 0; i < N; i++) {
      const g = simulateFamily(rng);
      for (const id of REL_TARGETS) (acc[id] ??= []).push(sharedIbd(g.ty, g[id]));
    }
    const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
    for (const id of REL_TARGETS) {
      const xs = acc[id];
      expect(Math.abs(mean(xs) - relationship('ty', id).expected)).toBeLessThan(0.012);
    }
    for (const x of acc.t) expect(x).toBeCloseTo(0.5, 9);
    for (const x of acc.th) expect(x).toBe(0);
  });
});
