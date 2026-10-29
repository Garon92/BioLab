/**
 * Čistá logika kapitoly Oplození: rodiče jako „zakladatelé“ obarvení podle čtyř prarodičů,
 * gamety s volitelně změněným počtem crossing-overů (myšlenkový pokus), statistiky a porovnání sourozenců.
 */
import type { Rng } from '@/lib/random';
import { AUTOSOMES, AUTOSOME_SET_MB, chromosome, expectedCrossovers } from '@/lib/genetics/chromosomes';
import {
  breakpoints,
  fertilize,
  founderGenome,
  makeGamete,
  normalize,
  originAt,
  originShares,
  randomBivalent,
  siblingSharedFraction,
  type ChiasmaOptions,
  type Chromatid,
  type Gamete,
  type Genome,
  type Segment,
} from '@/lib/genetics/meiosis';

export const GRANDPARENTS = ['mgm', 'mgf', 'pgm', 'pgf'] as const;
export type Grandparent = (typeof GRANDPARENTS)[number];

/** Máma: její chromozomy od její mámy = babička z matčiny strany (mgm), od jejího táty = děda (mgf). */
export const MOTHER: Genome = founderGenome('F', 'mgm', 'mgf');
/** Táta: od své mámy = babička z otcovy strany (pgm), od svého táty = děda z otcovy strany (pgf). */
export const FATHER: Genome = founderGenome('M', 'pgm', 'pgf');

/** Původ pro úseky, kde se sourozenci neshodují. */
export const NO_MATCH = 'none';

/** 1 = skutečná genetická mapa; 0 a 10 jsou myšlenkové pokusy. */
export type CrossoverFactor = 0 | 1 | 10;

/**
 * Gameta s násobkem počtu crossing-overů. Pro factor 1 je to přesně `makeGamete` ze sdílené knihovny.
 * Factor 0 = žádný crossing-over (ve skutečnosti by meióza bez chiasmat selhávala – jen pokus).
 */
export function makeGameteScaled(rng: Rng, g: Genome, factor: CrossoverFactor): Gamete {
  if (factor === 1) return makeGamete(rng, g);
  const opts = (expected: number): ChiasmaOptions =>
    factor === 0 ? { count: 0, obligate: false } : { expected: expected * factor, minSpacing: 0.004 };
  const autosomes = AUTOSOMES.map((info, i) => {
    const [m, p] = g.autosomes[i];
    const biv = randomBivalent(rng, m, p, info.centromere, opts(expectedCrossovers(info.id, g.sex)));
    return biv.chromatids[rng.int(0, 3)];
  });
  if (g.sex === 'F') {
    const x = chromosome('X');
    const biv = randomBivalent(rng, g.xFromMother, g.fromFather.chromatid, x.centromere, opts(expectedCrossovers('X', 'F')));
    return { kind: 'egg', autosomes, sex: { kind: 'X', chromatid: biv.chromatids[rng.int(0, 3)] } };
  }
  const sex = rng.chance(0.5)
    ? { kind: 'X' as const, chromatid: g.xFromMother }
    : { kind: 'Y' as const, chromatid: g.fromFather.chromatid };
  return { kind: 'sperm', autosomes, sex };
}

export interface FamilySample {
  /** podíl autozomální DNA prvního dítěte od babičky z matčiny strany */
  mgm: number;
  /** podíl autozomální DNA, který sdílí dva sourozenci */
  sib: number;
}

/** Jedna rodina: dvě děti z nezávislých gamet týchž rodičů. */
export function simulateFamily(rng: Rng, factor: CrossoverFactor = 1): FamilySample {
  const a = fertilize(makeGameteScaled(rng, MOTHER, factor), makeGameteScaled(rng, FATHER, factor));
  const b = fertilize(makeGameteScaled(rng, MOTHER, factor), makeGameteScaled(rng, FATHER, factor));
  return { mgm: originShares(a).mgm ?? 0, sib: siblingSharedFraction(a, b) };
}

export interface Summary {
  n: number;
  mean: number;
  min: number;
  max: number;
  /** 2,5. a 97,5. percentil – mezi nimi leží 95 % hodnot */
  lo95: number;
  hi95: number;
}

function quantile(sorted: readonly number[], q: number): number {
  if (sorted.length === 0) return 0;
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
}

export function summarize(values: readonly number[]): Summary {
  if (values.length === 0) return { n: 0, mean: 0, min: 0, max: 0, lo95: 0, hi95: 0 };
  const sorted = [...values].sort((a, b) => a - b);
  const mean = values.reduce((s, v) => s + v, 0) / values.length;
  return {
    n: values.length,
    mean,
    min: sorted[0],
    max: sorted[sorted.length - 1],
    lo95: quantile(sorted, 0.025),
    hi95: quantile(sorted, 0.975),
  };
}

/**
 * Porovnání dvou chromatid po úsecích: kde mají stejný původ, nese úsek ten původ,
 * jinde `NO_MATCH`.
 */
export function sharedSegments(a: Chromatid, b: Chromatid): Segment[] {
  const cuts = Array.from(new Set([0, 1, ...breakpoints(a), ...breakpoints(b)])).sort((x, y) => x - y);
  const out: Segment[] = [];
  for (let i = 0; i < cuts.length - 1; i++) {
    const mid = (cuts[i] + cuts[i + 1]) / 2;
    const oa = originAt(a, mid);
    const ob = originAt(b, mid);
    out.push({ start: cuts[i], end: cuts[i + 1], origin: oa === ob ? oa : NO_MATCH });
  }
  return normalize(out);
}

/** Podíly autozomální DNA dítěte od čtyř prarodičů (součet 1). */
export function grandparentShares(g: Genome): Record<Grandparent, number> {
  const s = originShares(g);
  return { mgm: s.mgm ?? 0, mgf: s.mgf ?? 0, pgm: s.pgm ?? 0, pgf: s.pgf ?? 0 };
}

/** Jaderná DNA (Mb) od matky a od otce podle pohlaví dítěte – autozomy + X/Y (GRCh38). */
export function nuclearDnaFromParents(sex: 'F' | 'M'): { mom: number; dad: number; momShare: number } {
  const x = chromosome('X').lengthMb;
  const y = chromosome('Y').lengthMb;
  const mom = AUTOSOME_SET_MB + x;
  const dad = AUTOSOME_SET_MB + (sex === 'F' ? x : y);
  return { mom, dad, momShare: mom / (mom + dad) };
}

/** Podíl úseků daného původu v chromatidě (pro ověření, že je otcovský X celý od babičky). */
export function wholeFrom(c: Chromatid, origin: string): boolean {
  return c.length === 1 && c[0].origin === origin;
}
