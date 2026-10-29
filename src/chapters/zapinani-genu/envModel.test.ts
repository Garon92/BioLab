import { describe, expect, it } from 'vitest';
import {
  CZ_HEIGHT,
  DIET_START_DAY,
  HORIZON_DAYS,
  PHE,
  POT,
  ageLabel,
  ageToU,
  devLevel,
  dietStartDay,
  heightAt,
  makePotLayout,
  mean,
  normInv,
  pheLevel,
  pheZone,
  pkuTimeline,
  potsModel,
  timelineAt,
  uToAge,
  variance,
} from './envModel';

const days = (from: number, to: number, step: number) => {
  const out: number[] = [];
  for (let d = from; d <= to; d += step) out.push(d);
  return out;
};

describe('fenylketonurie – hladina fenylalaninu', () => {
  it('dítě se dvěma funkčními kopiemi i přenašeč mají běžnou hladinu po celou dobu', () => {
    for (const d of days(0, HORIZON_DAYS, 3)) {
      for (const g of ['healthy', 'carrier'] as const) {
        const p = pheLevel(g, 'none', d);
        expect(p).toBeGreaterThanOrEqual(PHE.normalLow);
        expect(p).toBeLessThanOrEqual(PHE.normalHigh);
        // dieta se zdravého dítěte netýká
        expect(pheLevel(g, 'early', d)).toBe(p);
      }
    }
  });

  it('přenašeč má v průměru o něco vyšší hladinu než dítě bez mutace', () => {
    const h = mean(days(0, 400, 1).map((d) => pheLevel('healthy', 'none', d)));
    const c = mean(days(0, 400, 1).map((d) => pheLevel('carrier', 'none', d)));
    expect(c).toBeGreaterThan(h);
    expect(c - h).toBeLessThan(30);
  });

  it('PKU: při narození skoro běžná hladina, při screeningu ve 48–72 h už pozitivní', () => {
    expect(pheLevel('pku', 'none', 0)).toBeLessThan(PHE.screenPositive);
    expect(pheLevel('pku', 'none', 2)).toBeGreaterThan(PHE.targetHigh);
    expect(pheLevel('pku', 'none', 3)).toBeGreaterThan(PHE.harmful);
  });

  it('PKU bez léčby: do dvou týdnů nad 1 200 µmol/l a pak tam zůstane', () => {
    for (const d of days(14, HORIZON_DAYS, 2)) expect(pheLevel('pku', 'none', d)).toBeGreaterThan(PHE.classic);
  });

  it('PKU s dietou od 9. dne: do 3 dnů v cílovém pásmu 120–360 a dál v něm', () => {
    const start = DIET_START_DAY.early;
    expect(start).toBeLessThan(10);
    for (const d of days(start + 3, HORIZON_DAYS, 0.5)) {
      const p = pheLevel('pku', 'early', d);
      expect(p).toBeGreaterThanOrEqual(PHE.targetLow);
      expect(p).toBeLessThanOrEqual(PHE.targetHigh);
    }
  });

  it('PKU s dietou až od 2 let: do té doby vysoko, pak v cílovém pásmu', () => {
    expect(pheLevel('pku', 'late', 700)).toBeGreaterThan(PHE.classic);
    expect(pheZone(pheLevel('pku', 'late', DIET_START_DAY.late + 4))).toBe('target');
  });

  it('dieta začíná jen u PKU', () => {
    expect(dietStartDay('healthy', 'early')).toBeNull();
    expect(dietStartDay('carrier', 'late')).toBeNull();
    expect(dietStartDay('pku', 'none')).toBeNull();
    expect(dietStartDay('pku', 'late')).toBe(730);
  });

  it('pásma hladin', () => {
    expect(pheZone(60)).toBe('normal');
    expect(pheZone(200)).toBe('target');
    expect(pheZone(480)).toBe('above');
    expect(pheZone(1500)).toBe('harmful');
  });
});

describe('fenylketonurie – vývoj mozku (kvalitativní model)', () => {
  const at = (g: 'healthy' | 'carrier' | 'pku', diet: 'none' | 'early' | 'late', day: number) => timelineAt(pkuTimeline(g, diet), day).dev;

  it('bez PKU je vývoj stejný jako u vrstevníků', () => {
    for (const d of [0, 30, 365, HORIZON_DAYS]) {
      expect(at('healthy', 'none', d)).toBe(1);
      expect(at('carrier', 'none', d)).toBe(1);
    }
  });

  it('dieta od prvních dnů: normální vývoj i v 6 letech', () => {
    expect(at('pku', 'early', HORIZON_DAYS)).toBeGreaterThan(0.97);
    expect(devLevel(at('pku', 'early', HORIZON_DAYS))).toBe('normal');
  });

  it('bez léčby: v prvních týdnech navenek nic, po měsících opoždění, v 6 letech těžké postižení', () => {
    expect(devLevel(at('pku', 'none', 28))).toBe('normal');
    expect(at('pku', 'none', 182)).toBeLessThan(0.85);
    expect(devLevel(at('pku', 'none', HORIZON_DAYS))).toBe('severe');
  });

  it('bez léčby vývoj jen klesá', () => {
    const tl = pkuTimeline('pku', 'none');
    for (let i = 1; i < tl.dev.length; i++) expect(tl.dev[i]).toBeLessThanOrEqual(tl.dev[i - 1] + 1e-12);
  });

  it('pozdní dieta: poškozování se zastaví, kousek se vrátí, ale vrstevníky dítě nedožene', () => {
    const atStart = at('pku', 'late', DIET_START_DAY.late);
    const end = at('pku', 'late', HORIZON_DAYS);
    expect(end).toBeGreaterThan(atStart);
    expect(end).toBeGreaterThan(at('pku', 'none', HORIZON_DAYS));
    expect(end).toBeLessThan(0.8);
  });
});

describe('časová osa a věk', () => {
  it('ageToU a uToAge jsou navzájem inverzní a rostou', () => {
    let prev = -1;
    for (const d of days(0, HORIZON_DAYS, 7)) {
      const u = ageToU(d);
      expect(u).toBeGreaterThan(prev);
      prev = u;
      expect(uToAge(u)).toBeCloseTo(d, 6);
    }
    expect(ageToU(0)).toBe(0);
    expect(ageToU(28)).toBeCloseTo(0.3, 9);
    expect(ageToU(365)).toBeCloseTo(0.58, 9);
    expect(ageToU(HORIZON_DAYS)).toBe(1);
  });

  it('věk česky', () => {
    expect(ageLabel(0.3)).toBe('pár hodin');
    expect(ageLabel(1)).toBe('1 den');
    expect(ageLabel(3)).toBe('3 dny');
    expect(ageLabel(9)).toBe('9 dní');
    expect(ageLabel(15)).toBe('2 týdny');
    expect(ageLabel(36)).toBe('5 týdnů');
    expect(ageLabel(182)).toBe('6 měsíců');
    expect(ageLabel(365)).toBe('1 rok');
    expect(ageLabel(400)).toBe('13 měsíců');
    expect(ageLabel(720)).toBe('2 roky');
    expect(ageLabel(730)).toBe('2 roky');
    expect(ageLabel(1278)).toBe('3 a půl roku');
    expect(ageLabel(HORIZON_DAYS)).toBe('6 let');
  });
});

describe('semínka ve dvou květináčích', () => {
  it('normInv odpovídá známým kvantilům', () => {
    expect(normInv(0.5)).toBeCloseTo(0, 9);
    expect(normInv(0.975)).toBeCloseTo(1.959964, 5);
    expect(normInv(0.01)).toBeCloseTo(-2.326348, 5);
  });

  it('oba květináče mají stejnou směs genů a úrodnost místa s geny nesouvisí', () => {
    for (const seed of [1, 7, 42, 2024]) {
      const lay = makePotLayout(12, seed);
      const sortedA = [...lay.genes[0]].sort((x, y) => x - y);
      const sortedB = [...lay.genes[1]].sort((x, y) => x - y);
      sortedA.forEach((v, i) => expect(v).toBeCloseTo(sortedB[i], 12));
      for (const k of [0, 1] as const) {
        expect(mean(lay.genes[k])).toBeCloseTo(0, 12);
        expect(variance(lay.genes[k])).toBeCloseTo(1, 12);
        expect(mean(lay.soil[k])).toBeCloseTo(0, 12);
        expect(variance(lay.soil[k])).toBeCloseTo(1, 12);
        const cov = lay.genes[k].reduce((s, g, i) => s + g * lay.soil[k][i], 0) / lay.n;
        expect(Math.abs(cov)).toBeLessThan(1e-12);
      }
    }
  });

  it('stejnoměrná půda: dědivost uvnitř květináče 100 %, rozdíl mezi květináči celý z půdy', () => {
    const r = potsModel(makePotLayout(10, 3), 0, 0.4);
    expect(r.a.h2).toBeCloseTo(1, 12);
    expect(r.b.h2).toBeCloseTo(1, 12);
    expect(r.gap).toBeCloseTo(POT.soilLossMax * 0.6, 9);
    expect(r.gapGenes).toBeCloseTo(0, 12);
  });

  it('dědivost = Var(G) / (Var(G) + Var(E)) a s flekatější půdou klesá', () => {
    const lay = makePotLayout(12, 11);
    let prev = 2;
    for (const p of [0, 0.25, 0.5, 0.75, 1]) {
      const r = potsModel(lay, p, 0.5);
      const sdE = p * POT.sdEMax;
      const expected = POT.sdG ** 2 / (POT.sdG ** 2 + sdE ** 2);
      expect(r.a.h2).toBeCloseTo(expected, 9);
      expect(r.b.h2).toBeCloseTo(expected, 9);
      expect(r.a.h2).toBeLessThan(prev);
      prev = r.a.h2;
    }
  });

  it('spojené skupiny: rozdíl půdy přidá rozptyl a dědivost klesne; při stejné půdě se nezmění', () => {
    const lay = makePotLayout(12, 5);
    const same = potsModel(lay, 0.3, 1);
    expect(same.gap).toBeCloseTo(0, 12);
    expect(same.h2Pooled).toBeCloseTo(same.a.h2, 9);
    const diff = potsModel(lay, 0.3, 0.2);
    const varE = (0.3 * POT.sdEMax) ** 2;
    const expected = POT.sdG ** 2 / (POT.sdG ** 2 + varE + (diff.gap / 2) ** 2);
    expect(diff.h2Pooled).toBeCloseTo(expected, 9);
    expect(diff.h2Pooled).toBeLessThan(diff.a.h2);
  });

  it('stejná půda v obou květináčích: rozdíl průměrů je přesně 0, ne „−0“', () => {
    for (const n of [7, 9, 12]) {
      for (let seed = 1; seed <= 80; seed++) {
        for (const p of [0, 0.05, 0.2, 0.5, 1]) {
          const r = potsModel(makePotLayout(n, seed), p, 1);
          expect(Object.is(r.gap, 0)).toBe(true);
          expect(Object.is(r.gapGenes, 0)).toBe(true);
        }
      }
    }
  });

  it('žádná rostlina nemá zápornou výšku ani v nejhorší kombinaci', () => {
    for (const n of [8, 10, 12]) {
      for (let seed = 1; seed <= 60; seed++) {
        const r = potsModel(makePotLayout(n, seed), 1, 0);
        for (const pl of [...r.a.plants, ...r.b.plants]) expect(pl.height).toBeGreaterThan(1);
      }
    }
  });
});

describe('výška v Česku za sto let (NCD-RisC)', () => {
  it('řady po pěti letech od 1896 do 1996, interval obsahuje průměr, muži vyšší než ženy', () => {
    for (const s of [CZ_HEIGHT.men, CZ_HEIGHT.women]) {
      expect(s.length).toBe(21);
      s.forEach((p, i) => {
        expect(p.year).toBe(1896 + 5 * i);
        expect(p.lo).toBeLessThanOrEqual(p.mean);
        expect(p.hi).toBeGreaterThanOrEqual(p.mean);
      });
    }
    CZ_HEIGHT.men.forEach((m, i) => expect(m.mean).toBeGreaterThan(CZ_HEIGHT.women[i].mean));
  });

  it('za sto let muži o 12 cm, ženy o téměř 16 cm', () => {
    const gain = (s: typeof CZ_HEIGHT.men) => s[s.length - 1].mean - s[0].mean;
    expect(gain(CZ_HEIGHT.men)).toBeCloseTo(12.1, 6);
    expect(gain(CZ_HEIGHT.women)).toBeCloseTo(15.7, 6);
  });

  it('heightAt interpoluje mezi body a drží se v rozsahu', () => {
    expect(heightAt(CZ_HEIGHT.men, 1896).mean).toBe(168.0);
    expect(heightAt(CZ_HEIGHT.men, 1898.5).mean).toBeCloseTo((168.0 + 168.6) / 2, 9);
    expect(heightAt(CZ_HEIGHT.women, 2010).mean).toBe(168.5);
    expect(heightAt(CZ_HEIGHT.women, 1800).mean).toBe(152.8);
  });
});
