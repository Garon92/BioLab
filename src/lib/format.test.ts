import { describe, expect, it } from 'vitest';
import { nbsp } from './format';

const NB = ' ';
const WJ = '⁠';

describe('nbsp – česká typografie', () => {
  it('váže jednopísmenné předložky a spojky, i dvě za sebou', () => {
    expect(nbsp('je v jádře')).toBe(`je v${NB}jádře`);
    expect(nbsp('a i k tomu')).toBe(`a${NB}i${NB}k${NB}tomu`);
    expect(nbsp('(s kohezinem)')).toBe(`(s${NB}kohezinem)`);
  });
  it('drží číslo u slova, jednotky a procent a nedělí tisíce', () => {
    expect(nbsp('46 chromozomů')).toBe(`46${NB}chromozomů`);
    expect(nbsp('asi 2 nm a 25 %')).toBe(`asi 2${NB}nm a${NB}25${NB}%`);
    expect(nbsp('20 000 genů')).toBe(`20${NB}000${NB}genů`);
    expect(nbsp('1 000 000')).toBe(`1${NB}000${NB}000`);
  });
  it('rozsah se nerozdělí za pomlčkou a pomlčka nezačne řádek', () => {
    expect(nbsp('60–70 mutací')).toBe(`60–${WJ}70${NB}mutací`);
    expect(nbsp('krátce – a pak')).toBe(`krátce${NB}– a${NB}pak`);
  });
  it('poměry a řadové číslovky drží pohromadě', () => {
    expect(nbsp('štěpí se 9 : 3 : 3 : 1')).toBe(`štěpí se 9${NB}:${NB}3${NB}:${NB}3${NB}:${NB}1`);
    expect(nbsp('od 3. kroku')).toBe(`od 3.${NB}kroku`);
    expect(nbsp('28. 10. 2026')).toBe('28. 10. 2026');
  });
  it('opakované použití už nic nezmění', () => {
    const once = nbsp('Asi v 1 % gamet a 60–70 nových mutací – zhruba 20 000 genů.');
    expect(nbsp(once)).toBe(once);
  });
});
