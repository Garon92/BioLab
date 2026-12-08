import { describe, expect, it } from 'vitest';
import { TYPES, label, plasma, redCells } from './model';

const t = (s: string) => TYPES.find((x) => label(x) === s)!;

describe('krevní skupiny a transfuze', () => {
  it('je osm skupin', () => {
    expect(TYPES.map(label)).toEqual(['0−', '0+', 'A−', 'A+', 'B−', 'B+', 'AB−', 'AB+']);
  });
  it('0− dá krvinky všem, AB+ přijme krvinky od všech', () => {
    for (const r of TYPES) expect(redCells(t('0−'), r).ok).toBe(true);
    for (const d of TYPES) expect(redCells(d, t('AB+')).ok).toBe(true);
  });
  it('0+ dá krvinky jen Rh+ příjemcům, A+ jen A+ a AB+', () => {
    expect(TYPES.filter((r) => redCells(t('0+'), r).ok).map(label)).toEqual(['0+', 'A+', 'B+', 'AB+']);
    expect(TYPES.filter((r) => redCells(t('A+'), r).ok).map(label)).toEqual(['A+', 'AB+']);
  });
  it('u plazmy je to obráceně: AB dá plazmu všem, 0 jen skupině 0', () => {
    for (const r of TYPES) expect(plasma(t('AB−'), r).ok).toBe(true);
    expect(TYPES.filter((r) => plasma(t('0+'), r).ok).map((x) => x.abo)).toEqual(['0', '0']);
  });
  it('důvod zmíní protilátku', () => {
    expect(redCells(t('A+'), t('0+')).reason).toContain('anti-A');
    expect(redCells(t('0+'), t('0−')).reason).toContain('anti-D');
  });
});
