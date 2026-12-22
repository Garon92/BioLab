import { describe, expect, it } from 'vitest';
import { ABO, RH, childOdds, origins, tell, whyNotAbo, type AboAllele } from './family';
import type { Abo } from './model';

const GROUPS: readonly Abo[] = ['0', 'A', 'B', 'AB'];
const total = (list: readonly { share: number }[]) => list.reduce((s, o) => s + o.share, 0);

describe('četnosti alel', () => {
  it('dají skupiny, jaké jsou v Česku: A 42 %, 0 32 %, B 18 %, AB 8 % a Rh− 15 %', () => {
    const { A, B, '0': r } = ABO.freq;
    expect(A + B + r).toBeCloseTo(1, 10);
    expect(A * A + 2 * A * r).toBeCloseTo(0.42, 2);
    expect(r * r).toBeCloseTo(0.32, 2);
    expect(B * B + 2 * B * r).toBeCloseTo(0.18, 2);
    expect(2 * A * B).toBeCloseTo(0.08, 2);
    expect(RH.freq.d ** 2).toBeCloseTo(0.15, 2);
    expect(RH.freq.D + RH.freq.d).toBeCloseTo(1, 10);
  });
});

describe('po kom mám skupinu', () => {
  it('rodiče A a B a dítě 0: oba předali skrytou alelu 0', () => {
    expect(origins(ABO, 'A', 'B', '0')).toEqual([{ mom: '0', dad: '0', momKept: 'A', dadKept: 'B', share: 1 }]);
  });

  it('dva Rh+ rodiče a Rh− dítě: oba předali d a sami mají ještě D', () => {
    expect(origins(RH, '+', '+', '−')).toEqual([{ mom: 'd', dad: 'd', momKept: 'D', dadKept: 'D', share: 1 }]);
  });

  it('rodič AB a rodič 0: dítě má vždy jednu alelu 0', () => {
    expect(origins(ABO, 'AB', '0', 'A')).toEqual([{ mom: 'A', dad: '0', momKept: 'B', dadKept: '0', share: 1 }]);
    expect(origins(ABO, 'AB', '0', '0')).toEqual([]);
    expect(origins(ABO, 'AB', '0', 'AB')).toEqual([]);
  });

  it('když rodiče neznám, jsou u skupiny A tři možnosti a obě strany jsou rovnocenné', () => {
    const list = origins(ABO, null, null, 'A');
    expect(list.map((o) => o.mom + o.dad).sort()).toEqual(['0A', 'A0', 'AA']);
    expect(total(list)).toBeCloseTo(1, 10);
    expect(list[0].share).toBeCloseTo(list[1].share, 10);
    expect(list[2].mom + list[2].dad).toBe('AA');
    expect(list[0].momKept).toBeNull();
  });

  it('odpovídá křížení genotypů pro všechny kombinace skupin', () => {
    const pairs = ABO.alleles.flatMap((a) => ABO.alleles.map((b) => [a, b] as [AboAllele, AboAllele]));
    for (const mom of GROUPS)
      for (const dad of GROUPS)
        for (const child of GROUPS) {
          const possible = pairs.some(([a, b]) => ABO.shows(a, b) === mom && pairs.some(([c, d]) => ABO.shows(c, d) === dad && [a, b].some((x) => [c, d].some((y) => ABO.shows(x, y) === child))));
          const list = origins(ABO, mom, dad, child);
          expect(list.length > 0, `${mom} × ${dad} → ${child}`).toBe(possible);
          if (possible) expect(total(list)).toBeCloseTo(1, 10);
          else expect(whyNotAbo(mom, dad, child)).toMatch(/nemá/);
        }
  });
});

describe('moje děti', () => {
  it('dva Rh− rodiče mají jen Rh− děti a dva rodiče 0 jen děti se skupinou 0', () => {
    expect(childOdds(RH, origins(RH, '−', '−', '−'), '−', ['+', '−'])).toEqual({ '+': 0, '−': 1 });
    expect(childOdds(ABO, origins(ABO, null, null, '0'), '0', GROUPS)).toEqual({ '0': 1, A: 0, B: 0, AB: 0 });
  });

  it('AB s partnerem 0 má napůl děti A a B, nikdy AB ani 0', () => {
    const odds = childOdds(ABO, origins(ABO, null, null, 'AB'), '0', GROUPS);
    expect(odds.A).toBeCloseTo(0.5, 10);
    expect(odds.B).toBeCloseTo(0.5, 10);
    expect(odds.AB + odds['0']).toBe(0);
  });
});

describe('vysvětlení', () => {
  it('řekne, že alelu nese rodič skrytě', () => {
    const [o] = origins(ABO, 'A', 'B', '0');
    expect(tell(o, { hidden: '0', mom: 'A', dad: 'B', certain: true })).toBe(
      'Jinak to být nemůže: od mámy i od táty máš alelu 0. Oba rodiče ji nesou skrytě, na jejich skupině se nepozná.',
    );
  });

  it('nemluví o skryté alele u rodiče, na kterém poznat je', () => {
    const [o] = origins(ABO, 'AB', '0', 'A');
    expect(tell(o, { hidden: '0', mom: 'AB', dad: '0', certain: true })).toBe(
      'Jinak to být nemůže: od mámy máš alelu A a od táty alelu 0. Ani na tobě alela 0 není poznat, dětem ji ale předat můžeš.',
    );
  });

  it('proč to nejde', () => {
    expect(whyNotAbo('AB', '0', '0')).toContain('Rodič se skupinou AB');
    expect(whyNotAbo('B', '0', 'A')).toContain('alelu A');
    expect(whyNotAbo('A', 'A', 'AB')).toContain('alelu B');
    expect(whyNotAbo('AB', '0', 'AB')).toContain('Rodič se skupinou 0');
  });
});
