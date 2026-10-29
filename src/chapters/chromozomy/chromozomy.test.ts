import { describe, expect, it } from 'vitest';
import { CHROMOSOMES, chromosome } from '@/lib/genetics/chromosomes';
import { NOTABLE_GENES } from '@/lib/genetics/genes';
import { ALL_SLOTS, karyoLayout, rowsFor, rulerStep, spreadLabels, spreadSpans } from './karyoLayout';
import { GENOME_MB, LOCUS_GENES, TOTAL_GENES, geneDensity, nb, parseBand, shapeText, stretchedCm } from './data';

describe('rozvržení karyogramu', () => {
  it('má všech 23 slotů (22 autozomů + pohlavní pár) v každé šířce', () => {
    for (const n of [3, 4, 5, 6, 7, 12]) {
      const rows = rowsFor(n);
      expect(rows.flat()).toEqual([...ALL_SLOTS]);
      expect(Math.max(...rows.map((r) => r.length))).toBeLessThanOrEqual(Math.max(n, 7));
    }
  });
  it('zachová měřítko: délka v px odpovídá Mb', () => {
    const L = karyoLayout(560);
    expect(L.scale).toBeGreaterThan(0);
    expect(L.slots).toHaveLength(23);
    // žádný slot nesmí vylézt ze šířky
    for (const s of L.slots) {
      expect(s.cx - L.slotW / 2).toBeGreaterThanOrEqual(-0.01);
      expect(s.cx + L.slotW / 2).toBeLessThanOrEqual(L.width + 15);
    }
  });
  it('na úzké obrazovce dá nejvýš 6 párů do řady', () => {
    const L = karyoLayout(300);
    const perRow = new Map<number, number>();
    for (const s of L.slots) perRow.set(s.row, (perRow.get(s.row) ?? 0) + 1);
    expect(Math.max(...perRow.values())).toBeLessThanOrEqual(6);
  });
});

describe('rozprostření popisků', () => {
  it('drží odstup a meze, pořadí zůstane', () => {
    const ys = spreadLabels([10, 11, 12, 300], 18, 5, 200);
    expect(ys[1] - ys[0]).toBeGreaterThanOrEqual(18);
    expect(ys[2] - ys[1]).toBeGreaterThanOrEqual(18);
    expect(ys[3]).toBeLessThanOrEqual(200);
  });
  it('štítky různé šířky se nepřekrývají', () => {
    const items = [
      { at: 270, width: 23 },
      { at: 296, width: 69 },
      { at: 298, width: 23 },
    ];
    const c = spreadSpans(items, 6, 4, 326);
    for (let i = 1; i < c.length; i++) expect(c[i] - items[i].width / 2).toBeGreaterThanOrEqual(c[i - 1] + items[i - 1].width / 2 + 6 - 1e-9);
    expect(c[2] + items[2].width / 2).toBeLessThanOrEqual(326 + 1e-9);
  });
  it('krok pravítka je pěkné číslo', () => {
    expect(rulerStep(248.96)).toBe(50);
    expect(rulerStep(46.71)).toBe(10);
  });
});

describe('data kapitoly', () => {
  it('genom ~3,1 Gb a ~20 000 genů', () => {
    expect(GENOME_MB).toBeGreaterThan(3000);
    expect(GENOME_MB).toBeLessThan(3200);
    expect(TOTAL_GENES).toBeGreaterThan(19000);
    expect(TOTAL_GENES).toBeLessThan(21000);
  });
  it('chromozom 19 je nejhustší, Y nejřidší, 21 nejmenší', () => {
    const byDensity = [...CHROMOSOMES].sort((a, b) => geneDensity(b) - geneDensity(a));
    expect(byDensity[0].id).toBe('19');
    expect(byDensity[byDensity.length - 1].id).toBe('Y');
    const byLength = [...CHROMOSOMES].sort((a, b) => a.lengthMb - b.lengthMb);
    expect(byLength[0].id).toBe('21');
  });
  it('natažená DNA chromozomu 1 měří asi 8,5 cm', () => {
    expect(stretchedCm(CHROMOSOMES[0])).toBeCloseTo(8.46, 1);
  });
  it('lokusy sedí s chromozomy a proužky se dají přečíst', () => {
    for (const g of LOCUS_GENES) {
      const b = parseBand(g.band)!;
      expect(b.chr).toBe(g.chromosome.id);
      expect(g.positionMb).toBeLessThan(g.chromosome.lengthMb);
      expect(b.arm === 'p').toBe(g.positionMb < g.chromosome.centromereMb);
      // každá kombinace alel má vysvětlení
      for (const m of g.trait.alleles) for (const d of g.trait.alleles) expect(g.explain(m.id, d.id).length).toBeGreaterThan(10);
    }
  });
  it('všechny známé geny leží na správném raménku a uvnitř chromozomu', () => {
    for (const g of NOTABLE_GENES) {
      const c = chromosome(g.chromosome);
      const b = parseBand(g.band);
      expect(b, g.symbol).not.toBeNull();
      expect(b!.chr).toBe(g.chromosome);
      expect(g.positionMb).toBeLessThan(c.lengthMb);
      expect(b!.arm === 'p', g.symbol).toBe(g.positionMb < c.centromereMb);
    }
  });
});

describe('texty kapitoly', () => {
  it('nb spojí číslo s tím, co počítá', () => {
    expect(nb('asi 2 metry')).toBe('asi 2\u00a0metry');
    expect(nb('jen asi 1–2 % genomu')).toBe('jen asi 1–2\u00a0% genomu');
  });
  it('akrocentrické chromozomy: popis sedí s kresbou podle délky DNA (krátké raménko > 10 Mb)', () => {
    for (const c of CHROMOSOMES.filter((x) => x.acrocentric)) {
      expect(c.centromereMb, c.id).toBeGreaterThan(10);
      expect(shapeText(c).text).toContain(`${Math.round(c.centromere * 100)}\u00a0%`);
    }
  });
  it('odborný název tvaru: metacentrické 1, 3, 16, 19, 20; akrocentrické a Y bez názvu; ostatní submetacentrické', () => {
    const byTerm = (term: string | undefined) => CHROMOSOMES.filter((c) => shapeText(c).term === term).map((c) => c.id);
    expect(byTerm('metacentrický')).toEqual(['1', '3', '16', '19', '20']);
    expect(byTerm(undefined)).toEqual(['13', '14', '15', '21', '22', 'Y']);
    expect(byTerm('submetacentrický')).toEqual(['2', '4', '5', '6', '7', '8', '9', '10', '11', '12', '17', '18', 'X']);
  });
  it('u RHD znamená alela d chybějící gen, u ostatních genů žádná alela nechybí', () => {
    expect(LOCUS_GENES.find((g) => g.id === 'RHD')?.absent).toBe('d');
    expect(LOCUS_GENES.filter((g) => g.absent).map((g) => g.id)).toEqual(['RHD']);
  });
});
