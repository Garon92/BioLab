import { describe, expect, it } from 'vitest';
import {
  CHROMATIDS,
  CW,
  GAMETE_K,
  HOMS,
  H,
  SHAPE,
  STEP_COUNT,
  W,
  gameteContents,
  gametePloidies,
  homOf,
  ploidyOf,
  sceneAt,
  typeOf,
  zygoteCopies,
  type NdjMode,
} from './ndjModel';

const MODES: NdjMode[] = ['ok', 'm1', 'm2'];

describe('nondisjunkce – obsah gamet', () => {
  it('každá chromatida skončí právě v jedné gametě', () => {
    for (const mode of MODES) {
      const all = gameteContents(mode).flat().sort();
      expect(all).toEqual([...CHROMATIDS].sort());
    }
  });

  it('velký chromozom A se rozdělí správně vždy (1 na gametu)', () => {
    for (const mode of MODES) {
      for (const g of gameteContents(mode)) expect(g.filter((c) => typeOf(c) === 'A')).toHaveLength(1);
    }
  });

  it('bez chyby: 4× n', () => {
    expect(gametePloidies('ok')).toEqual(['n', 'n', 'n', 'n']);
  });

  it('chyba v meióze I: všechny čtyři gamety chybné (2× n+1, 2× n−1)', () => {
    expect(gametePloidies('m1')).toEqual(['n+1', 'n+1', 'n-1', 'n-1']);
    // gameta n+1 má oba různé homology (jeden od mámy, jeden od táty rodiče)
    for (const g of gameteContents('m1').filter((c) => ploidyOf(c) === 'n+1')) {
      const homs = new Set(g.filter((c) => typeOf(c) === 'B').map(homOf));
      expect(homs).toEqual(new Set(['Bm', 'Bd']));
    }
  });

  it('chyba v meióze II: 2× n, 1× n+1, 1× n−1; v n+1 jsou dvě sesterské chromatidy', () => {
    const p = gametePloidies('m2');
    expect(p.filter((x) => x === 'n')).toHaveLength(2);
    expect(p.filter((x) => x === 'n+1')).toHaveLength(1);
    expect(p.filter((x) => x === 'n-1')).toHaveLength(1);
    const extra = gameteContents('m2').find((c) => ploidyOf(c) === 'n+1')!;
    const homs = new Set(extra.filter((c) => typeOf(c) === 'B').map(homOf));
    expect(homs.size).toBe(1);
  });

  it('po oplození normální gametou: trisomie / monosomie / 2 kopie', () => {
    expect(zygoteCopies('n+1')).toBe(3);
    expect(zygoteCopies('n-1')).toBe(1);
    expect(zygoteCopies('n')).toBe(2);
  });
});

describe('nondisjunkce – scéna', () => {
  it('v každém kroku má každá chromatida polohu uvnitř scény', () => {
    for (const mode of MODES) {
      for (let step = 0; step < STEP_COUNT; step++) {
        const sc = sceneAt(mode, step);
        for (const c of CHROMATIDS) {
          const p = sc.chrom[c];
          expect(p, `${mode} krok ${step} ${c}`).toBeDefined();
          expect(p.x).toBeGreaterThan(0);
          expect(p.x).toBeLessThan(W);
          expect(p.y).toBeGreaterThan(0);
          expect(p.y).toBeLessThan(H);
        }
        expect(sc.cells.length).toBeGreaterThan(0);
      }
    }
  });

  it('viditelné chromatidy leží uvnitř některé buňky', () => {
    for (const mode of MODES) {
      for (let step = 0; step < STEP_COUNT; step++) {
        const sc = sceneAt(mode, step);
        for (const c of CHROMATIDS) {
          const p = sc.chrom[c];
          if (p.opacity === 0) continue;
          const inside = sc.cells.some((cell) => ((p.x - cell.cx) / cell.rx) ** 2 + ((p.y - cell.cy) / cell.ry) ** 2 < 1);
          expect(inside, `${mode} krok ${step} ${c}`).toBe(true);
        }
      }
    }
  });

  it('sesterské chromatidy jsou spojené od replikace do anafáze II (u chyby v meióze II zůstanou spojené)', () => {
    for (const mode of MODES) {
      expect(Object.values(sceneAt(mode, 0).joined).every((j) => !j)).toBe(true);
      for (const step of [1, 2, 3, 4]) expect(Object.values(sceneAt(mode, step).joined).every(Boolean)).toBe(true);
      const ana2 = sceneAt(mode, 5).joined;
      for (const h of HOMS) expect(ana2[h]).toBe(mode === 'm2' && h === 'Bd');
    }
  });

  it('zygoty: partnerské chromozomy jsou vidět jen v posledním kroku', () => {
    for (const mode of MODES) {
      for (let step = 0; step < STEP_COUNT; step++) {
        const sc = sceneAt(mode, step);
        const visible = sc.partner.every((p) => p.A.opacity > 0 && p.B.opacity > 0);
        expect(visible).toBe(step === STEP_COUNT - 1);
        expect(sc.zygotes).toBe(step === STEP_COUNT - 1);
      }
    }
  });

  it('štítky gamet odpovídají obsahu', () => {
    for (const mode of MODES) {
      const sc = sceneAt(mode, 6);
      expect(sc.tags?.map((t) => t.ploidy)).toEqual(gametePloidies(mode));
    }
  });

  it('gamety a zygoty: zvětšené chromozomy se celé vejdou do své buňky, buňky se nepřekrývají', () => {
    for (const mode of MODES) {
      for (const step of [6, 7]) {
        const sc = sceneAt(mode, step);
        expect(sc.scale).toBe(GAMETE_K);
        const k = sc.scale;
        const glyphs = [
          ...CHROMATIDS.map((c) => ({ p: sc.chrom[c], type: typeOf(c) })),
          ...sc.partner.flatMap((pp) => (['A', 'B'] as const).map((type) => ({ p: pp[type], type }))),
        ].filter((g) => g.p.opacity > 0);
        for (const { p, type } of glyphs) {
          const { length, cen } = SHAPE[type];
          const hw = (k * CW) / 2;
          const top = p.y - k * length * cen;
          const bottom = p.y + k * length * (1 - cen);
          // rohy rovných okrajů (konce jsou zaoblené poloměrem hw) a oba konce chromozomu
          const pts: [number, number][] = [
            [p.x - hw, top + hw],
            [p.x + hw, top + hw],
            [p.x - hw, bottom - hw],
            [p.x + hw, bottom - hw],
            [p.x, top],
            [p.x, bottom],
          ];
          const cell = sc.cells.reduce((a, b) => (Math.abs(b.cx - p.x) < Math.abs(a.cx - p.x) ? b : a));
          for (const [x, y] of pts) {
            expect(((x - cell.cx) / cell.rx) ** 2 + ((y - cell.cy) / cell.ry) ** 2, `${mode} krok ${step} ${type}`).toBeLessThan(1);
          }
        }
        const cs = [...sc.cells].sort((a, b) => a.cx - b.cx);
        for (let i = 1; i < cs.length; i++) expect(cs[i].cx - cs[i].rx).toBeGreaterThan(cs[i - 1].cx + cs[i - 1].rx);
        for (const t of sc.tags ?? []) expect(t.top).toBeLessThan(H - 60);
      }
    }
    for (let step = 0; step < 6; step++) expect(sceneAt('m1', step).scale).toBe(1);
  });
});
