import { describe, expect, it } from 'vitest';
import { createRng } from '@/lib/random';
import { originAt } from '@/lib/genetics/meiosis';
import {
  INITIAL_LAB_STATE,
  LAB_PAIRS,
  gameteInfos,
  labBivalents,
  labTrace,
  nearbyChiasma,
  placeChiasma,
  randomLabState,
  strandsFor,
  suggestChiasmaPos,
} from './labModel';
import { GEOM_MID, GEOM_TALL, GEOM_WIDE, flipRoles, layoutLab, posOnBivalent, bivalentPoint, type LabMode } from './labLayout';
import { produceGametes, ALL_COMBOS } from './factoryModel';

describe('model laboratoře', () => {
  it('výchozí stav: každý pár má chiasma a všechny 4 gamety jsou různé', () => {
    for (const c of INITIAL_LAB_STATE.chiasmata) expect(c.length).toBeGreaterThan(0);
    const infos = gameteInfos(labTrace(INITIAL_LAB_STATE));
    expect(new Set(infos.map((g) => g.key)).size).toBe(4);
  });

  it('náhodný stav má aspoň jedno chiasma na pár a chiasmata mimo centromeru a geny', () => {
    for (let seed = 1; seed < 200; seed++) {
      const st = randomLabState(seed);
      st.chiasmata.forEach((chs, i) => {
        expect(chs.length).toBeGreaterThanOrEqual(1);
        expect(chs.length).toBeLessThanOrEqual(LAB_PAIRS[i].maxChiasmata);
        for (const ch of chs) {
          expect(Math.abs(ch.pos - LAB_PAIRS[i].cen)).toBeGreaterThanOrEqual(0.06 - 1e-9);
          for (const l of LAB_PAIRS[i].loci) expect(Math.abs(ch.pos - l.pos)).toBeGreaterThanOrEqual(0.035 - 1e-9);
          expect([0, 1]).toContain(ch.a);
          expect([2, 3]).toContain(ch.b);
        }
      });
    }
  });

  it('bez chiasmat jsou gamety dvě a dvě stejné, alely odpovídají původu', () => {
    const st = { ...INITIAL_LAB_STATE, chiasmata: LAB_PAIRS.map(() => []) };
    const infos = gameteInfos(labTrace(st));
    expect(new Set(infos.map((g) => g.key)).size).toBe(2);
    for (const g of infos) {
      g.alleles.forEach((al, i) => {
        al.forEach((a, k) => {
          const l = LAB_PAIRS[i].loci[k];
          expect(a === l.mom ? 'mom' : 'dad').toBe(g.origins[i][k]);
        });
      });
    }
  });

  it('crossing-over mezi B a C vytvoří rekombinantní chromozom B c / b C', () => {
    const biv = labBivalents(INITIAL_LAB_STATE)[1];
    const alle = biv.chromatids.map((c) => LAB_PAIRS[1].loci.map((l) => (originAt(c, l.pos) === 'mom' ? l.mom : l.dad)).join(''));
    expect(alle).toEqual(['BC', 'Bc', 'bC', 'bc']);
  });

  it('přidávání chiasmat: centromera, okraje, rozestupy, plný pár', () => {
    expect(placeChiasma(0, [], LAB_PAIRS[0].cen).ok).toBe(false);
    expect(placeChiasma(0, [], 0.01).ok).toBe(false);
    const ok = placeChiasma(0, [], 0.2);
    expect(ok.ok).toBe(true);
    expect(placeChiasma(0, [{ pos: 0.2, a: 1, b: 2 }], 0.25).ok).toBe(false);
    const full = Array.from({ length: LAB_PAIRS[2].maxChiasmata }, (_, k) => ({ pos: 0.5 + k * 0.15, a: 1 as const, b: 2 as const }));
    expect(placeChiasma(2, full, 0.1)).toEqual({ ok: false, reason: 'full' });
    // pozice těsně u genu se posune mimo štítek alely
    const nearGene = placeChiasma(0, [], LAB_PAIRS[0].loci[0].pos + 0.01);
    expect(nearGene.ok && Math.abs(nearGene.pos - LAB_PAIRS[0].loci[0].pos)).toBeGreaterThanOrEqual(0.035 - 1e-9);
    expect(nearbyChiasma([{ pos: 0.3, a: 0, b: 2 }], 0.33)).toBe(0);
    expect(nearbyChiasma([{ pos: 0.3, a: 0, b: 2 }], 0.4)).toBe(-1);
  });

  it('klávesnice navrhne chiasma mezi centromerou a genem, a když se nevejde, nic', () => {
    LAB_PAIRS.forEach((p, i) => {
      const pos = suggestChiasmaPos(i, []);
      expect(pos).not.toBeNull();
      // výměna mezi centromerou a některým genem prohodí alelu
      expect(p.loci.some((l) => (pos! - p.cen) * (l.pos - pos!) > 0)).toBe(true);
      expect(placeChiasma(i, [], pos!).ok).toBe(true);
    });
    const full = Array.from({ length: LAB_PAIRS[2].maxChiasmata }, (_, k) => ({ pos: 0.5 + k * 0.15, a: 1 as const, b: 2 as const }));
    expect(suggestChiasmaPos(2, full)).toBeNull();
  });

  it('střídání dvojic chromatid', () => {
    expect(strandsFor('auto', 0)).toEqual({ a: 1, b: 2 });
    expect(strandsFor('auto', 1)).toEqual({ a: 0, b: 3 });
    expect(strandsFor('0-2', 5)).toEqual({ a: 0, b: 2 });
  });
});

describe('rozvržení laboratoře', () => {
  const modes: LabMode[] = ['sperm', 'egg'];
  for (const g of [GEOM_WIDE, GEOM_MID, GEOM_TALL]) {
    for (const mode of modes) {
      it(`${g.id}/${mode}: všechny kroky mají konečné hodnoty, jedinečná id a buňky ve scéně`, () => {
        for (let seed = 0; seed < 12; seed++) {
          const st = seed === 0 ? INITIAL_LAB_STATE : randomLabState(seed);
          const tr = labTrace(st);
          for (let step = 0; step < 10; step++) {
            const sc = layoutLab(step, mode, g, st, tr);
            const all = [...sc.chromatids, ...sc.knobs, ...sc.cells, ...sc.nuclei, ...sc.poles, ...sc.fibers, ...sc.equators, ...sc.markers, ...sc.labels];
            const ids = all.map((n) => n.id);
            expect(new Set(ids).size).toBe(ids.length);
            for (const n of all) for (const v of Object.values(n.to)) expect(Number.isFinite(v)).toBe(true);
            expect(sc.chromatids.length).toBe(12);
            for (const c of sc.cells) {
              const { x, y, rx, ry } = c.to;
              expect(x - rx).toBeGreaterThanOrEqual(-1);
              expect(y - ry).toBeGreaterThanOrEqual(-1);
              expect(x + rx).toBeLessThanOrEqual(g.W + 1);
              expect(y + ry).toBeLessThanOrEqual(g.H + 1);
            }
            for (const c of sc.chromatids) {
              expect(c.to.x).toBeGreaterThan(0);
              expect(c.to.x).toBeLessThan(g.W);
              expect(c.to.y).toBeGreaterThan(0);
              expect(c.to.y).toBeLessThan(g.H);
            }
          }
        }
      });
    }
  }

  it('otočení páru (metafáze I) a chromozomu (metafáze II) označí jen jeho uzly, a to existující', () => {
    const st = INITIAL_LAB_STATE;
    const flippedI = { ...st, orientI: st.orientI.map((o, i) => (i === 1 ? !o : o)) };
    const rolesI = flipRoles(4, st, flippedI, labTrace(flippedI));
    const sceneI = layoutLab(4, 'sperm', GEOM_WIDE, flippedI, labTrace(flippedI));
    const idsI = new Set([...sceneI.chromatids, ...sceneI.knobs, ...sceneI.markers].map((n) => n.id));
    expect(Object.keys(rolesI).length).toBe(6 + st.chiasmata[1].length);
    for (const id of Object.keys(rolesI)) expect(idsI.has(id)).toBe(true);
    expect(rolesI['c1-0']).toBe('back');
    expect(rolesI['c1-3']).toBe('front');
    // jinde než v metafázích se nic neotáčí
    expect(flipRoles(5, st, flippedI, labTrace(flippedI))).toEqual({});

    const next: [boolean[], boolean[]] = [[...st.orientII[0]], [...st.orientII[1]]];
    next[0][2] = !next[0][2];
    const flippedII = { ...st, orientII: next };
    const trace = labTrace(flippedII);
    const rolesII = flipRoles(7, st, flippedII, trace);
    const sceneII = layoutLab(7, 'sperm', GEOM_WIDE, flippedII, trace);
    expect(Object.values(rolesII).sort()).toEqual(['back', 'front']);
    // „vzadu“ je ta chromatida, kterou rozvržení dodá dřív (kreslí se pod druhou)
    const order = sceneII.chromatids.map((c) => c.id);
    const [back] = Object.keys(rolesII).filter((id) => rolesII[id] === 'back');
    const [front] = Object.keys(rolesII).filter((id) => rolesII[id] === 'front');
    expect(order.indexOf(back)).toBeLessThan(order.indexOf(front));
  });

  it('klik na bivalent se přepočte zpět na stejné místo chromozomu', () => {
    for (const g of [GEOM_WIDE, GEOM_MID, GEOM_TALL]) {
      const sc = layoutLab(3, 'sperm', g, INITIAL_LAB_STATE, labTrace(INITIAL_LAB_STATE));
      for (const b of sc.bivalents) {
        for (const pos of [0.1, 0.5, 0.9]) {
          const [x, y] = bivalentPoint(g, b, pos);
          expect(posOnBivalent(g, b, x, y)).toBeCloseTo(pos, 6);
        }
      }
    }
  });
});

describe('továrna na gamety', () => {
  it('bez crossing-overu nanejvýš 8 kombinací a žádná rekombinace B–C', () => {
    const gs = produceGametes(7, 200, false);
    expect(new Set(gs.map((g) => g.alleleKey)).size).toBeLessThanOrEqual(8);
    expect(new Set(gs.map((g) => g.mosaic)).size).toBeLessThanOrEqual(8);
    for (const g of gs) expect(g.recombinant.every((r) => !r)).toBe(true);
  });

  it('s crossing-overem vzniká rekombinace B–C a skoro každá mozaika je jiná', () => {
    const gs = produceGametes(11, 200, true);
    const recBC = gs.filter((g) => ALL_COMBOS.find((c) => c.key === g.alleleKey)?.recombinantBC).length;
    expect(recBC).toBeGreaterThan(20);
    expect(new Set(gs.map((g) => g.mosaic)).size).toBeGreaterThan(180);
    expect(ALL_COMBOS.length).toBe(16);
    expect(new Set(ALL_COMBOS.map((c) => c.key)).size).toBe(16);
  });

  it('náhodnost je opakovatelná se stejným semínkem', () => {
    expect(produceGametes(3, 20, true).map((g) => g.mosaic)).toEqual(produceGametes(3, 20, true).map((g) => g.mosaic));
    const rng = createRng(1);
    expect(rng.next()).toBe(createRng(1).next());
  });
});
