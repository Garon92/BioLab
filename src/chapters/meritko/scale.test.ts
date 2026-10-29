import { describe, expect, it } from 'vitest';
import { formatLength, formatZoom, keepNum, niceFloor, printGenome, scaleBar, stuffing } from './scale';

describe('keepNum', () => {
  it('binds a number to the word after it', () => {
    expect(keepNum('asi 2 metry')).toBe('asi 2\u00a0metry');
    expect(keepNum('přes 6 miliard párů bází')).toBe('přes 6\u00a0miliard párů bází');
    expect(keepNum('1–2 % genomu')).toBe('1–2 % genomu');
  });
});

describe('niceFloor', () => {
  it('rounds down to 1, 2 or 5 × 10^n', () => {
    expect(niceFloor(0.756)).toBe(0.5);
    expect(niceFloor(27.5)).toBe(20);
    expect(niceFloor(5.16)).toBe(5);
    expect(niceFloor(1.72)).toBe(1);
    expect(niceFloor(206)).toBe(200);
    expect(niceFloor(2.75e-9)).toBe(2e-9);
    expect(niceFloor(1)).toBe(1);
    expect(niceFloor(0)).toBe(0);
  });
});

describe('formatLength', () => {
  it('picks a readable unit', () => {
    expect(formatLength(0.5)).toBe('50 cm');
    expect(formatLength(2e-5)).toBe('20 µm');
    expect(formatLength(5e-6)).toBe('5 µm');
    expect(formatLength(2e-7)).toBe('200 nm');
    expect(formatLength(3.4e-10)).toBe('0,34 nm');
    expect(formatLength(2000e3)).toBe('2 000 km');
    expect(formatLength(1.7)).toBe('1,7 m');
    expect(formatLength(7e-5)).toBe('70 µm');
    expect(formatLength(0.002)).toBe('2 mm');
  });
});

describe('scaleBar', () => {
  it('matches the drawing scale', () => {
    // člověk: záběr 2,2 m na 320 jednotek → 50 cm = 72,7 jednotky
    const b = scaleBar(2.2, 320, 110);
    expect(b.label).toBe('50 cm');
    expect(b.units).toBeCloseTo(72.73, 1);
    // dvoušroubovice: 8 nm na 320 jednotek → 2 nm = 80 jednotek
    const h = scaleBar(8e-9, 320, 110);
    expect(h.label).toBe('2 nm');
    expect(h.units).toBeCloseTo(80, 5);
  });
});

describe('formatZoom', () => {
  it('formats magnification', () => {
    expect(formatZoom(1)).toBe('1×');
    expect(formatZoom(27500)).toBe('28 000×');
    expect(formatZoom(733333333)).toBe('730 000 000×');
  });
});

describe('stuffing', () => {
  it('scales DNA length and nucleus by the same factor', () => {
    const spaghetti = stuffing(2e-3, 2e-9, 2, 6e-6);
    expect(spaghetti.factor).toBeCloseTo(1e6, 6);
    expect(spaghetti.lengthM).toBeCloseTo(2e6, 0); // 2 000 km
    expect(spaghetti.nucleusM).toBeCloseTo(6, 6); // 6 m
    const hair = stuffing(7e-5, 2e-9, 2, 6e-6);
    expect(hair.lengthM).toBeCloseTo(70e3, 0); // 70 km
    expect(hair.nucleusM).toBeCloseTo(0.21, 6); // 21 cm
    const rope = stuffing(2e-2, 2e-9, 2, 6e-6);
    expect(rope.lengthM).toBeCloseTo(2e7, 0); // 20 000 km
    expect(rope.nucleusM).toBeCloseTo(60, 6);
  });

  it('volume share does not depend on scaling (~5–6 %)', () => {
    const a = stuffing(2e-3, 2e-9, 2, 6e-6).volumeShare;
    const b = stuffing(7e-5, 2e-9, 2, 6e-6).volumeShare;
    expect(a).toBeCloseTo(b, 10);
    expect(a).toBeGreaterThan(0.05);
    expect(a).toBeLessThan(0.06);
  });
});

describe('printGenome', () => {
  it('counts pages and books', () => {
    const r = printGenome(3.1e9, 1800, 500);
    expect(Math.round(r.pages)).toBe(1722222);
    expect(Math.round(r.books)).toBe(3444);
  });
});
