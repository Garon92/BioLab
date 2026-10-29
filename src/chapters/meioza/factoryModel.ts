/**
 * Továrna na gamety: stejná buňka (3 páry jako v laboratoři) projde meiózou mnohokrát.
 * Každá gameta pochází z vlastní meiózy (simulateMeiosis s novým semínkem).
 */
import { originAt, simulateMeiosis, solid, type Chromatid, type PairSpec } from '@/lib/genetics/meiosis';
import { createRng } from '@/lib/random';
import { LAB_PAIRS, allelesOn, isRecombinant, mosaicKey } from './labModel';

export interface FactoryGamete {
  chromatids: readonly Chromatid[];
  alleles: string[][];
  origins: string[][];
  recombinant: boolean[];
  /** např. „A BC d“ */
  alleleKey: string;
  mosaic: string;
}

export function factoryPairs(crossingOver: boolean): PairSpec[] {
  return LAB_PAIRS.map((p) => ({
    id: p.id,
    homologA: solid('mom'),
    homologB: solid('dad'),
    centromere: p.cen,
    ...(crossingOver ? { chiasmaOptions: { expected: p.expected, minSpacing: 0.1, centromereGap: 0.05 } } : { chiasmata: [] }),
  }));
}

export function produceGametes(seed: number, count: number, crossingOver: boolean): FactoryGamete[] {
  const pairs = factoryPairs(crossingOver);
  const out: FactoryGamete[] = [];
  for (let k = 0; k < count; k++) {
    const rng = createRng((seed * 7919 + k * 104729) >>> 0);
    const trace = simulateMeiosis(rng, pairs);
    const chroms = trace.gameteChromatids[rng.int(0, 3)];
    const alleles = chroms.map((c, i) => allelesOn(c, LAB_PAIRS[i]));
    out.push({
      chromatids: chroms,
      alleles,
      origins: chroms.map((c, i) => LAB_PAIRS[i].loci.map((l) => originAt(c, l.pos))),
      recombinant: chroms.map(isRecombinant),
      alleleKey: alleles.map((a) => a.join('')).join(' '),
      mosaic: chroms.map(mosaicKey).join('#'),
    });
  }
  return out;
}

export interface Combo {
  key: string;
  alleles: string[][];
  /** 2. chromozom nese rekombinantní kombinaci B c / b C */
  recombinantBC: boolean;
}

/** Všech 16 kombinací alel (A/a × B/b × C/c × D/d) v pevném pořadí. */
export const ALL_COMBOS: readonly Combo[] = (() => {
  const out: Combo[] = [];
  const [p1, p2, p3] = LAB_PAIRS;
  for (const rec of [false, true]) {
    for (const a of [p1.loci[0].mom, p1.loci[0].dad]) {
      for (const b of [p2.loci[0].mom, p2.loci[0].dad]) {
        const c = rec ? (b === p2.loci[0].mom ? p2.loci[1].dad : p2.loci[1].mom) : b === p2.loci[0].mom ? p2.loci[1].mom : p2.loci[1].dad;
        for (const d of [p3.loci[0].mom, p3.loci[0].dad]) {
          const alleles = [[a], [b, c], [d]];
          out.push({ key: alleles.map((x) => x.join('')).join(' '), alleles, recombinantBC: rec });
        }
      }
    }
  }
  return out;
})();
